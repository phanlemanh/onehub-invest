# NG1 tong-hop-theo-nguoi Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mỗi Người cuối có một dòng `party_activity_stats` và các dòng `party_activity_weeks` tính sẵn ở pipeline, khớp đếm độc lập trên toàn DB máy thu.

**Architecture:** Migration 151 tạo hai bảng local. `pipeline/sql/430_party_activity_stats.sql` là hai câu `SELECT` thuần (tham số `$1` = `as_of`
ngày VN). `pipeline/lib/tong-hop-nguoi.mjs` bọc giao dịch + khoá + `DELETE`/`INSERT … SELECT`, và CLI đối chiếu. `refresh-bait-gap.mjs` gọi bước sau
danh bạ Người, giao dịch riêng.

**Tech Stack:** Node ESM `.mjs`, `pg`, PostgreSQL 16 + PostGIS, `node --test`, `db/db-thu.sh --chay-trong`.

**Spec:** `docs/superpowers/specs/2026-12-01-tong-hop-theo-nguoi-design.md` · hợp đồng `_acceptance/tong-hop-theo-nguoi/contract.md` (approved) · `evals.yaml`.

## Global Constraints

- Viết mã CHỈ sau khi NG0 (`feat/gop-nguoi-dang-va-nguoi-mang-so-s06`) gộp vào main; trước Task 1 gộp `origin/main` vào nhánh (merge, không rebase, không force-push).
- Migration số **151** (`db/migrations/151_party_activity_stats.sql`), idempotent (`CREATE TABLE IF NOT EXISTS`), chỉ local, không FK.
- Người cuối = `parties.status <> 'merged'`; chuỗi `merged_into` đệ quy như `probes/dem-doc-lap.sql` của NG0.
- «Tin sống» = `retired_at IS NULL`; `n_offers_active` chỉ `offer_status = 'active'`. 30 ngày = `first_seen` ngày VN trong `(as_of − 30, as_of]`;
  13 tuần = tuần VN chứa `as_of` + 12 tuần trước. Tuần = `date_trunc('week', first_seen AT TIME ZONE 'Asia/Ho_Chi_Minh')`.
- Luật hoà khu/dự án: nhiều tin sống nhất → `last_seen` mới nhất → khoá nhỏ nhất. Dự án chỉ `offer_project.status = 'mot_du_an'`.
- Khoảng giá: `percentile_cont(0.25/0.5/0.75)` trên tin sống có giá, tách `kind` `sale` / `rent_lt` (Hỏi-2 đã chốt).
- Điểm `tiem-nang-v1` (Hỏi-1 đã chốt): `hoat_dong = 0,5·least(1, n_offers_new_30d/10) + 0,5·active_weeks_13/13`; `lien_he` 1/0,5/0;
  `potential_score = round(0,6·hoat_dong + 0,4·lien_he, 3)`; `potential_evidence` mang `luat`, `evidence_tier='inferred'`, `method='e1_rule'`.
- Khoá tư vấn `SELECT pg_advisory_xact_lock(hashtext('tong-hop-nguoi'))`. DB chưa có hai bảng → in `CHUA-AP-151`, thoát 0, không ghi.
- Enum lấy từ `pipeline/lib/vocab.generated.mjs` khi có (lint VL-AC-5); test DB là `*.itest.mjs`, không vào `npm test`.
- Không chạy suite DB không khoá trên Mac mini; `--doi-chieu` trên DB máy thu là chỉ đọc (`BEGIN READ ONLY`, `REPEATABLE READ`).

## Review Focus

- Người 0 tin và người chỉ có tin nghỉ: phải có dòng, đếm 0, khu/dự án/giá NULL (E1).
- Chuỗi gộp sau NG0 (~13,7 nghìn người merged): tin và bí danh `sdt` dồn đúng về người cuối (E2, E9).
- Hoà khu chính (3.991 người): kết quả không đổi theo thứ tự chèn (E3).
- Biên giờ VN ở tuần và cửa sổ 30 ngày (E1, E5).
- Lỗi giữa `DELETE` và `INSERT` không để bảng rỗng (E7).

---

### Task 1: Migration 151, câu 430, đếm độc lập, bộ ghi

**Files:**
- Create: `db/migrations/151_party_activity_stats.sql`, `pipeline/sql/430_party_activity_stats.sql`, `pipeline/lib/tong-hop-nguoi.mjs`,
  `_acceptance/tong-hop-theo-nguoi/probes/dem-doc-lap.sql`, `pipeline/tests/tong-hop-nguoi.itest.mjs`

**Interfaces:**
- Produces: `export async function buocTongHopNguoi(c, { asOf, runId, tiemLoi } = {}) → { stats: number, weeks: number } | { chuaAp: true }`;
  `export const SQL_430_STATS`, `SQL_430_WEEKS` (chuỗi, tham số `$1::date`); `export const KHOA_TONG_HOP`; `export function ngayVN(d) → 'YYYY-MM-DD'`.
- `tiemLoi` chỉ cho test: hàm gọi giữa `DELETE` và `INSERT`.

- Khung fixture theo NG0 (`pipeline/scripts/gop-nguoi-s06.test.mjs` trên nhánh NG0): `BEGIN…ROLLBACK`, `luocDoRieng(c, BANG, { tienTo: "ng1" })` +
  `khoaNguon`, chép view `sale_offers`/`sellers` và hàm `resolve_offer_fields` vào lược đồ riêng, `nap068`/`nap070`, dòng `phat-bieu:cat-chuyen`;
  tin S06 có số qua `stg_chotot_ads` + `ganSdtS06`; người và vai bằng `dungNguoi(c, { gop: true })` (sau NG0: `NGUON_GOP` gồm S06, công tắc
  theo nguồn). Thêm `offer_project` cần cho ca dự án: chép view hoặc cấy `field_assertions` như VT1.
- [ ] Viết `tong-hop-nguoi.itest.mjs` ca `NG1-AC-1/*`…`NG1-AC-7/*` (E1–E7): fixture tin vào `sale_offer_records`, người/vai do `dungNguoi` thật dựng; số kỳ vọng viết tay; chiều đỏ của từng eval bằng bản SQL đột biến thay chuỗi trong test.
- [ ] Chạy `bash db/db-thu.sh oneinvest_suite_ng1 --chay-trong node --test --test-concurrency=1 pipeline/tests/tong-hop-nguoi.itest.mjs` — đỏ (module chưa có).
- [ ] Viết migration 151, 430, `dem-doc-lap.sql` (viết lại độc lập, không đọc 430), `tong-hop-nguoi.mjs`.
- [ ] Chạy lại lệnh trên trên M5 hoặc dưới khoá s4 — xanh.
- [ ] Commit `feat(pipeline): NG1 bảng tổng hợp theo người (151, 430)`.

### Task 2: Gọi trong job đêm

**Files:** Modify `pipeline/refresh-bait-gap.mjs` (`main()`); Test: `pipeline/tests/tong-hop-nguoi.itest.mjs` ca `NG1-AC-8/*`.

**Interfaces:** Consumes `buocTongHopNguoi`. `main()` nhận `{ tongHop = buocTongHopNguoi }` để test tiêm lỗi (xuất `main`).

- [ ] Ca E8: tiêm lỗi → `process.exitCode` khác 0, stderr có `tong-hop-nguoi`, `parties` của lượt còn; bộ thật chạy sau `buocDem`.
- [ ] Sửa `main()`: sau `buocDem`, `try { await tongHop(c) } catch (e) { console.error(\`tong-hop-nguoi: ${e.message}\`); process.exitCode = 1 }` trước `buocVatTheDem`.
- [ ] Chạy itest — xanh. Commit `feat(pipeline): NG1 job đêm gọi bước tổng hợp theo người`.

### Task 3: Đối chiếu toàn DB và hồ sơ áp

**Files:** Modify `pipeline/lib/tong-hop-nguoi.mjs` (CLI); Create `_acceptance/tong-hop-theo-nguoi/ap.md`.

**Interfaces:** `export async function doiChieu(c, { asOf, bang = false, thuPha = false }) → { lech: {cot: n}, thieu: n, dong: n, nguoiCuoi: n, tiLeNoi: number, giay: number }`.

- [ ] CLI `--doi-chieu [--bang] [--thu-pha] [--as-of YYYY-MM-DD]`: `BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY`; FULL JOIN 430 với probe theo `party_key` (và `(party_key, week_start)`); numeric so sau `round(…, 3)`; neo `dong = count(parties status<>'merged')`, tỉ lệ khoá vai nối được tin ≥ 0,995; in bảng nguồn × `contact_level` × môi giới; `--thu-pha` chạy 430 bỏ chuỗi gộp và phải ra lệch, không thì thoát 1; thoát 1 khi lệch hay quá 60 s.
- [ ] Chạy `node pipeline/lib/tong-hop-nguoi.mjs --doi-chieu --thu-pha` trên DB máy thu (chỉ đọc) — 0 ô lệch, ghi số vào `ap.md` mục «Số chạy thử».
- [ ] `ap.md` năm mục: lệnh áp 151 + lượt đầu `buocTongHopNguoi`; số chạy thử; sao lưu trước (`pg_dump --schema-only` hai tên, rỗng là đúng); cách lùi (`DROP TABLE IF EXISTS party_activity_stats, party_activity_weeks` + bỏ lời gọi); lệnh kiểm sau `--doi-chieu --bang`.
- [ ] Commit `feat(pipeline): NG1 đối chiếu toàn DB và hồ sơ áp`.
