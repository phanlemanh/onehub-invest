# HT10 cloud-sync-tang-dan-va-tran Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Lượt `sync-cloud` chỉ gửi dòng đổi so với sổ băm, xong tới COMMIT trong ≤ 100 s, mỗi ngày một lượt trọn đối soát; tin mới lên cloud ≤ 2′ khi nhịp launchd đổi.

**Architecture:** Sổ băm local `cloud_sync_ledger` (migration 153). `syncOnce` có hai kiểu: `tron` (đường tráo hiện có, che bằng JS, dựng lại sổ) và `tang-dan` (đọc thô, băm, so sổ, che + soát chỉ dòng gửi, tráo xoá/chèn theo khoá trong một khối `DO`, ghi sổ sau COMMIT). Trần thời gian bọc cả lượt. `cloud-sync.sh` giữ bốn bước phụ nhịp 15′ bằng dấu thời gian. Lệnh đo nhịp đọc nhật ký.

**Tech Stack:** Node ESM, `pg`, PostgreSQL 16 (máy thu, cụm thử) và Supabase (cloud, qua mgmt + pooler `sync_swap`), `node --test`, `db/db-thu.sh --chay-trong`, bash.

**Spec:** `docs/superpowers/specs/2026-12-01-cloud-sync-tang-dan-va-tran-design.md` · `_acceptance/cloud-sync-tang-dan-va-tran/contract.md` (approved 01/12) · `evals.yaml`.

## Global Constraints

- Migration local **153** `db/migrations/153_cloud_sync_ledger.sql`, idempotent; bảng KHÔNG vào `FILL` (test ghim).
- Không DDL cloud; tráo chỉ dùng quyền `sync_swap` của 139: SELECT, INSERT, DELETE mọi bảng FILL, UPDATE chỉ `areas` (bảng giữ-chỗ).
- Trần: tăng dần 100 s tới COMMIT (`CLOUD_SYNC_TRAN_GIAY`), trọn 1.500 s (`CLOUD_SYNC_TRAN_TRON_GIAY`), leak gate 45 s riêng.
- Đối soát: lượt đầu sau 03:00 giờ VN mỗi ngày (`CLOUD_SYNC_TRON_GIO`, mặc định `03`); `--tron` ép trọn; `CLOUD_SYNC_KIEU=tron` ép mọi lượt trọn (đường lùi).
- Cột giờ chung không vào băm: `offer_price_rank.computed_at`, `offer_price_rank.run_id`, `listing_stats.computed_at`, `market_asset_stats.updated_at`; bảng khai mà local > 1 giá trị → dừng nêu bảng.
- Sổ ghi băm từ điển che (`source_registry` + biến thể); khác → sổ hỏng → lượt trọn.
- Dòng nhật ký `sync xong <ISO> (run <YYYYMMDDHHMMSS>-<hex>)…` giữ nguyên phần đầu, thêm `; kieu tang-dan|tron` cuối dòng.
- Mọi bộ chặn giữ nguyên nghĩa: `kiemBangDay`, `gateAnon`, `gatePii`, soát tên nguồn fail-closed, S16, chặn tụt, `leakGate`.
- Suite chạm DB chỉ chạy trên M5 hoặc dưới khoá `s4`; Mac mini chỉ chạy test không DB.
- `ap.md` ghi bước đổi plist (Hỏi-2) và bật đường tăng dần trên cloud thật (Hỏi-3) là «cần câu rõ của Mạnh trước khi chạy» (GS 01/12).

## Review Focus

- Tráo lỗi hay đứt sau khi gửi: sổ không được tiến; lượt kế phải trọn khi không rõ (E4).
- Tin nghỉ kéo dòng con theo cha: xoá con trước cha, không vi phạm khoá ngoại; bảng giữ-chỗ `areas` không bị xoá dòng đang được tham chiếu (E2).
- Che JS lệch SQL ở biến thể ngắn, cụm nhiều từ, dấu tiếng Việt (E3).
- Tính lại trọn `offer_price_rank` không làm nổ 168.590 dòng gửi (E1, E10).
- Nhiều câu ngắn trong tráo vượt trần vẫn COMMIT nếu không gói `DO` (E6).

---

### Task 1: Che người bán bằng JS + bỏ câu đếm SQL (E3, phần E10)

**Files:** Create `pipeline/lib/che-nguoi-ban.mjs`, `pipeline/lib/che-nguoi-ban.test.mjs`; Modify `pipeline/sync-cloud.mjs` (`selectList`, `MASKED_COLS`, `countMaskedSeller` gọi ở `syncOnce`).

**Interfaces:** `export function cheNguoiBan(giaTri: string|null, entries) → string|null` (NULL khi trúng, cùng luật `maskedSourceExpr`); `export async function doiChieu(c, entries) → { tong, lech: { ten: n, so: n }, biChe: { ten, so } }`; CLI `--doi-chieu` (BEGIN READ ONLY, REPEATABLE READ).

- [ ] Test viết trước: bảng ca biên (biến thể ≥ 4 giữa chữ; biến thể ngắn đứng riêng / dính chữ; cụm nhiều từ nối `-`, `_`, hai khoảng trắng; chữ có dấu, NFD) — mỗi ca so `cheNguoiBan` với `maskedSourceExpr` chạy trên Postgres (`SELECT … FROM (VALUES …)`; ca DB bỏ qua khi thiếu `DATABASE_URL`, ca thuần so với bảng kỳ vọng viết tay). Chiều đỏ: biến thể ngắn không cần đứng riêng → ca biên đỏ nêu giá trị mẫu.
- [ ] Viết `cheNguoiBan` từ `nameVariants`, `fold` (cùng nguồn với `maskedSourceExpr`), `doiChieu` + CLI.
- [ ] `selectList` thôi bọc hai cột bằng `maskedSourceExpr`; `syncOnce` che hai cột bằng `cheNguoiBan` trên dòng sẽ gửi, đếm từ đó; bỏ lời gọi `countMaskedSeller` (giữ export cho test cũ).
- [ ] `node --test pipeline/lib/che-nguoi-ban.test.mjs pipeline/sync-cloud.test.mjs pipeline/scripts/sync-cloud-pii.test.mjs` xanh; `node pipeline/lib/che-nguoi-ban.mjs --doi-chieu` trên DB máy thu (chỉ đọc) 0 lệch.
- [ ] Commit `feat(pipeline): HT10 che người bán bằng JS, bỏ câu đếm SQL 360 s`.

### Task 2: Sổ băm, lượt tăng dần, lượt trọn, trần (E1, E2, E4, E5, E6, E7, E10)

**Files:** Create `db/migrations/153_cloud_sync_ledger.sql`, `pipeline/lib/so-bam-cloud.mjs`, `pipeline/sync-cloud-tang-dan-pg.test.mjs`; Modify `pipeline/sync-cloud.mjs`.

**Interfaces:**
- 153: `cloud_sync_ledger(tbl text, pk text, h bytea, run_id text, PRIMARY KEY (tbl, pk))`, `cloud_sync_ledger_meta(k text PRIMARY KEY, v text)` (khoá `tu_dien`, `hong`, `tron_ngay`).
- `so-bam-cloud.mjs`: `bamDong(json: string, boCot: string[]) → Buffer`; `docSo(c) → { trangThai: 'rong'|'tot'|'hong', tuDien, tronNgay }`; `soSanh(rows, pks, so) → { gui: rows[], xoa: pk[] }`; `ghiSo(c, { runId, bam, xoa, tuDien, tron })` (một giao dịch); `danhDauHong(c, lyDo)`.
- `sync-cloud.mjs`: `syncOnce({ …, kieu })` với `kieu = 'tron'|'tang-dan'` do `chonKieu({ so, now, env, co })` trả; `buildDeltaSwapSql({ runId, readAt, plan, columns, gui, xoa, timeoutS }) → string` (một khối `DO`); `COT_GIO_CHUNG`; `runMain` in `; kieu <k>`, trần qua `AbortSignal` thời gian + `statement_timeout` của khối `DO` = phần trần còn lại; ghi `cloud-sync-swap.json` `ket_cuc: 'qua-tran'`.

- [ ] Test viết trước trong bộ đồ thử HT47 (`db/db-thu.sh oneinvest_suite_ht10 --chay-trong`, catalog ghim của HT47, tráo bằng role `sync_swap` của 139): ca `HT10-AC-1/*` (trọn rồi đổi N = 3 thêm, 2 sửa, 1 nghỉ → staging đúng 5 dòng + 1 khoá xoá, băm hai phía bằng nhau; lượt lặp 0 dòng; tính lại `offer_price_rank` đổi `computed_at` → 0 dòng; đổi từ điển → kiểu tron), `HT10-AC-2/*`, `HT10-AC-4/*` (móc thử ném sau BEGIN; móc đứt kết nối sau gửi), `HT10-AC-5/*` (đồng hồ tiêm 03:00 VN; `--tron`; dòng «cloud» sửa tay được kéo về), `HT10-AC-6/*` (trần nhỏ ở pha đọc; móc `pg_sleep` trong khối; K câu ngắn tổng vượt trần, đối chứng tổng dưới trần COMMIT; đột biến bỏ khối `DO` đỏ), `HT10-AC-7/*` (cấy tên nguồn / mã S16 vào dòng đổi; cột ngoài `CLOUD_ALLOW`; anon đọc được; xoá > 50 % sổ; đếm lời gọi `leakGate`). Số kỳ vọng viết tay; dòng đổi dựng bằng câu ghi thật của pipeline trên DB lượt, không viết tay JSON.
- [ ] Chạy trên M5 (hoặc dưới `s4`) — đỏ.
- [ ] Viết 153, `so-bam-cloud.mjs`, các hàm của `sync-cloud.mjs`. `--kho --do-toc`: lượt khô trọn dựng sổ trong thư mục tạm (`mkdtemp`, không ghi bảng sổ thật), rồi lượt khô tăng dần trên sổ ấy, in số dòng đổi theo bảng + thời lượng từng pha, ngưỡng 120 s / 60 s.
- [ ] Chạy lại trên M5 — xanh; `node pipeline/sync-cloud.mjs --kho --do-toc` trên DB máy thu (chỉ đọc) trong ngưỡng.
- [ ] Commit `feat(pipeline): HT10 sync-cloud tăng dần theo sổ băm, lượt trọn đối soát, trần thời gian (153)`.

### Task 3: Nhật ký, nhịp cloud-sync.sh, lệnh đo nhịp (E8, E9, E11)

**Files:** Modify `scripts/cloud-sync.sh`, `scripts/thuoc-dang-den-invest.test.mjs` (thêm ca), `pipeline/sync-cloud.test.mjs` (ca khuôn dòng); Create `scripts/cloud-sync-nhip.test.mjs`, `scripts/do-nhip-cloud-sync.mjs`, `scripts/do-nhip-cloud-sync.test.mjs`.

**Interfaces:** `cloud-sync.sh`: dấu `pipeline/logs/cloud-sync-phu.last`, ngưỡng `CLOUD_SYNC_PHU_TUOI_GIAY` (900); `do-nhip-cloud-sync.mjs [--gio 24] [--log <tệp>] [--json]` → thoát 0/1/2; `export function docLuot(text) → { kieu, batDau, xong, giay }[]`.

- [ ] Test viết trước: ca TT1 trên đoạn log thật cắt từ `pipeline/logs/cloud-sync.log` (như test TT1 hiện có) nối dòng `kieu tang-dan` / `kieu tron` sinh bằng `runMain` thật; `cloud-sync-nhip.test.mjs` với `node` giả ghi thứ tự gọi (dấu mới / cũ / vắng / rác; một bước hỏng → mã hỏng đầu tiên); `do-nhip` trên đoạn log hôm nay (thoát 1 nêu p50 khoảng cách) và đoạn 2′ (thoát 0), đếm đối chứng bằng `grep` độc lập.
- [ ] Đỏ → sửa `runMain` (đuôi `; kieu`), `cloud-sync.sh` (bọc bốn bước phụ + khối đo bằng dấu), viết `do-nhip-cloud-sync.mjs` → xanh (`node --test scripts/cloud-sync-nhip.test.mjs scripts/job-exit.test.mjs scripts/cloud-sync-do.test.mjs scripts/do-nhip-cloud-sync.test.mjs scripts/thuoc-dang-den-invest.test.mjs pipeline/sync-cloud.test.mjs`).
- [ ] Commit `feat(ops): HT10 cloud-sync.sh giữ bước phụ 15′, lệnh đo nhịp`.

### Task 4: Hồ sơ áp

**Files:** Create `_acceptance/cloud-sync-tang-dan-va-tran/ap.md`.

- [ ] Năm mục:
  - **Lệnh áp:** (1) 153 lên máy thu; (2) lượt trọn đầu `node pipeline/sync-cloud.mjs --tron` từ `main`; (3) bật đường tăng dần trên cloud thật — **cần câu rõ của Mạnh trước khi chạy (Hỏi-3)**; (4) đổi `StartInterval` 900 → 120, nạp lại plist — **cần câu rõ của Mạnh trước khi chạy (Hỏi-2)**, chỉ sau khi (2) xanh.
  - **Số chạy thử:** `--kho --do-toc` trên DB máy thu, số dòng đổi theo bảng, thời lượng từng pha.
  - **Sao lưu trước:** `pg_dump --schema-only -t cloud_sync_ledger -t cloud_sync_ledger_meta` (rỗng là đúng); bản sao `com.oneinvest.cloud-sync.plist`.
  - **Cách lùi:** `CLOUD_SYNC_KIEU=tron`; đặt lại 900 + nạp lại plist; revert PR; bảng sổ để nguyên.
  - **Lệnh kiểm sau:** `node scripts/do-nhip-cloud-sync.mjs --gio 24`, `node scripts/thuoc-dang-den-invest.mjs --so-ngay 1`, `node pipeline/sync-cloud.mjs --kiem-anon`.
- [ ] Commit `docs(acceptance): HT10 hồ sơ áp`.
