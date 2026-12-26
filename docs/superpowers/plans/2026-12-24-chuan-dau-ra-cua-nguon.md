# BT21 lệnh kiểm chuẩn đầu ra từng nguồn — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Một lệnh chỉ đọc in cho từng nguồn đang thu bốn ô chuẩn (đúng khuôn, tươi, đủ, nhịp và trần) theo mức Mạnh duyệt 24/12.

**Architecture:** `xet.mjs` là luật thuần (số đo + mức → kết luận); `ban-thu.mjs` đọc đĩa và gọi bộ kiểm khuôn như tiến trình riêng; `470` đếm trong DB; `chuan-dau-ra.mjs` nối bốn nguồn số, che tên, in và thoát mã.

**Tech Stack:** Node .mjs, `pg` mượn từ `app/`, SQL Postgres 17, `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-24-chuan-dau-ra-cua-nguon-design.md`; hợp đồng và phép đo ở `_acceptance/chuan-dau-ra-cua-nguon/`.

## Global Constraints

- Lệnh không ghi gì: giao dịch READ ONLY, tiến trình con mang `default_transaction_read_only=on`; máy chủ DB phải là máy này.
- `scripts/` không nhập mã của `collector/` (bảng luật ranh giới). Tệp test được nhập.
- Đầu ra chỉ mang mã S0x: mọi dòng, kể cả lỗi và stderr, qua `maskSourceNames`; sổ rỗng thì không in chữ thô.
- Mức chỉ ở `muc-chuan.json`. Mức thiếu hay chưa ghi lời duyệt → «chưa khai chuẩn».
- Không chạy test chạm DB trên Mac mini khi không giữ khoá `s4`; chạy ở M5 bằng `db/db-thu.sh … --chay-trong`.

## Review Focus

- Thư mục có tên giờ là giờ xong (S06 quét đủ) chứ không phải giờ bắt đầu → nhịp phải lấy `startedAt` của tệp mô tả.
- Bản `.partial` hay thiếu tệp mô tả → đếm riêng ở ô khuôn, vẫn là một lần thu ở ô nhịp.
- Sai chính tả một khoá trần trong tệp mức chuẩn → phải đỏ gọi tên, không lặng lẽ thành «không có trần».
- Bộ canh S03 dừng hẳn (nhật ký đứng) → «không đo được», không «0 lần dừng».
- DB không nối được giữa lúc chạy kiểm khuôn → bản «bỏ qua» không được tính là đạt.

### Task 1: Luật xét thuần

**Files:** Create `scripts/chuan-dau-ra/xet.mjs`, `scripts/chuan-dau-ra/muc-chuan.json`; Test `scripts/chuan-dau-ra.test.mjs`

**Produces:**
- `KET_LUAN = {DAT:"dat", LECH:"lech", CHUA_KHAI:"chua-khai", KHONG_DO:"khong-do-duoc"}`; một ô là `{verdict, reasons: string[], note}`.
- `kiemMucChuan(json, maTrongSo) → {muc, loi: [{code, field, text}]}`
- `xetDu(khoi, soDo) → ô` với `soDo: [{code, measure, run_at, value, total}]`
- `xetNhip(code, khoi, kenh) → ô` với `kenh: {[channel]: {days:[{day, runs, items, snapshots}]} | {watchdog} | {missing}}`
- `xetTuoi(hang) → ô`, `xetKhuon(ketQua) → ô`, `gopO(cacO) → verdict`, `KENH = {S06:["scan","tail","seller"], S03:["watchdog"]}`, mặc định `["scan"]`.

- [ ] Test `BT21-AC-4 đủ` (9 ô + chuỗi 37,20,20 · một lượt · bốn lượt 0 · thước lạ), `BT21-AC-9 tệp thật bằng bảng duyệt`, `BT21-AC-9 tệp sai`; thấy đỏ; viết; xanh; commit.

### Task 2: Đọc bản thu trên đĩa và nhật ký bộ canh

**Files:** Create `scripts/chuan-dau-ra/ban-thu.mjs`

**Produces:** `lietKe(goc) → [{dir, name, source, at, manifest: bool}]`; `docNhip(ds, {now}) → {days}` (bảy ngày lịch giờ VN, bản cách ≤ 60 phút là một lượt); `chonBanKiem(ds, {now}) → dirs` (mới nhất mỗi loại + 24 giờ); `kiemKhuon(dirs, {env, song: 4}) → [{dir, verdict, reasons}]`; `docBoCanh({log, alerts}, {now}) → {stops, lastOkMin, unknown, missing}`.

- [ ] Test `BT21-AC-5 nhịp và trần` (6 ô · 59/61 phút · 288/289 · ngày VN · 0 mục · S03 năm ca bằng chính hai lệnh echo của `zalo-watchdog.sh`); đỏ; viết; xanh; commit.
- [ ] Test `BT21-AC-2 đúng khuôn` (chín ca, bản dựng từ `hop-dong.mjs`, kết luận trùng `kiemSnapshot`); đỏ; viết; xanh; commit.

### Task 3: Câu đếm và lệnh

**Files:** Create `pipeline/sql/470_chuan_dau_ra.sql`, `scripts/chuan-dau-ra/chuan-dau-ra.mjs`

- 470: một câu SELECT, tham số `$1` = giờ hiện tại, trả `(code, measure, run_at, value, total)`; tám thước: `listings_seen_35d`, `markets_updated_8d`, `new_offers_per_day_7d`, `regions_36h`, `sale_ads_36h`, `units_per_run`, `units_vs_published`, `projects_per_run`.
- Cờ: `--json --now <ISO> --goc <thư mục gốc> --goc-so <thư mục số S06> --muc-chuan <tệp>`. Lược đồ thử qua `PGOPTIONS`.
- [ ] Test DB qua chính CLI: AC-1, AC-3, AC-4 (mỗi thước một câu đếm), AC-6, AC-7, AC-8, AC-9 (đổi mức); mỗi AC có chiều đỏ bằng bản sao mã bị phá; đỏ; viết; xanh trên M5; commit.

### Task 4: Phép đo của hồ sơ và tài liệu

**Files:** Create `_acceptance/chuan-dau-ra-cua-nguon/rang/{chay.sh,do-that.mjs}`; Modify `pipeline/CLAUDE.md` (một dòng 470), ROADMAP §2 as-built.

- [ ] `chay.sh E1…E10`; E1–E9 chạy đúng ca theo tên và đòi đủ số ca, không skip; E10 đo máy thu thật.
- [ ] `/verify` phần scripts, bốn bộ quét CI, soát tên nguồn, commit, đẩy.
