# GCQ1 Quy ước viết theo nhóm S03 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mỗi nhóm S03 có quy ước viết có phiên bản (bí danh toà, giá số trơn, che tầng, ngoại lệ), chạy thử trên nhãn người
không ghi dữ liệu, mỗi (nhóm × trường) chỉ bật khi đạt ngưỡng; sửa là phiên bản mới, phải đo lại.

**Architecture:** Migration 152 dựng hai bảng (phiên bản chỉ thêm, trạng thái theo phiên bản × trường). `pipeline/lib/quy-uoc-nhom.mjs`
giữ khuôn, băm, hàm áp thuần và luật ngưỡng. `khai-so-nhom.mjs --quy-uoc` nạp tệp đã duyệt; `scripts/do-quy-uoc-nhom.mjs` đo và
dựng nháp; `label-sample.mjs` thêm lát `quy-uoc-nhom`. Không đổi `transform-zalo.mjs` (GCQ2 đọc quy ước khi ghi).

**Tech Stack:** PostgreSQL 16, Node `.mjs` + `node:test`, DB của riêng lượt (`db/db-thu.sh … --chay`).

**Spec:** `_acceptance/quy-uoc-nhom-do-theo-nhom/design.md` + `contract.md` (AC-1…AC-9, đã ký 01/12) + `evals.yaml` (E1–E9).

## Global Constraints

- Migration số **152** (giám sát cấp 01/12): `db/migrations/152_group_writing_conventions.sql`, idempotent, dòng «KHÔNG sync cloud».
- Ngưỡng (Hỏi-2 chốt 01/12): bật khi cận dưới Wilson 95% (z = 1,96) trên bài quy ước đổi ≥ **0,80**, không cỡ mẫu riêng, VÀ
  0 bài chữ nêu bộ đọc đúng mà quy ước làm sai. Một hằng `NGUONG_QUY_UOC = { canDuoi: 0.8, z: 1.96 }`.
- Chữ bài thắng quy ước (Hỏi-3): ở bài chữ nêu, quy ước chỉ chuẩn hoá cách viết, không đè giá trị bộ đọc đọc ra.
- Ba lớp bài theo trường: `chu-neu` (bộ đọc đọc ra) · `chu-rieng` (bộ đọc rỗng, giá trị nhãn có trong chữ) · `chu-im`.
- Năm bảng không được ghi: `sale_offer_records`, `field_assertions`, `eval_labels`, `eval_label_items` (trừ câu chèn sẵn có của
  label-sample), `group_address_cards`. Stdout và tệp kho không mang khoá nhóm, tên nhóm, tên nguồn thật.
- Viết mã sau khi PL18 (`e1-e2-theo-lop`) gộp; bộ đọc dùng là bộ đọc trên `main` lúc đó.

## Review Focus

1. Bí danh trùng chuỗi con của mã toà khác («S1» trong «S10.05») — khớp nguyên cụm, không khớp chuỗi con; ca ở Task 2.
2. Giá số trơn có dấu phẩy thập phân («2,35») — đọc như «2.35»; ca ở Task 2.
3. Tệp quy ước rỗng mảng (`quy_uoc: []`) — nạp 0 dòng, không lỗi; ca ở Task 3.
4. Nhóm có thẻ địa chỉ bị bác hay nghỉ — coi như chưa duyệt, lỗi gọi tên ô; ca ở Task 3.
5. Đo hai lần trong cùng ngày — trạng thái giữ một dòng mỗi (phiên bản × trường), không nhân đôi; ca ở Task 4.

---

### Task 1: Migration 152

**Files:** Create `db/migrations/152_group_writing_conventions.sql`

**Interfaces — Produces:**
- `group_writing_conventions (card_code text, version int, content jsonb, content_hash text, created_at timestamptz, actor text,
  PRIMARY KEY (card_code, version))` — chỉ thêm (trigger chặn UPDATE/DELETE như 108).
- `group_writing_convention_status (card_code, version, truong CHECK IN ('building','price','floor'), trang_thai CHECK IN
  ('chua_do','dat','duoi_nguong','thieu_mau'), n_doi int, n_dung int, can_duoi numeric, lam_sai_chu_neu int, ly_do text,
  do_luc timestamptz, run_id text, PRIMARY KEY (card_code, version, truong))`.
- View `v_quy_uoc_dang_bat (card_code, version, truong, content)` = phiên bản mới nhất mỗi thẻ × trường `dat`.

- [ ] Viết migration (header theo `.claude/rules/migrations.md`, cách lùi `DROP VIEW …; DROP TABLE …`).
- [ ] Áp hai lần trên DB thử: `bash db/db-thu.sh oneinvest_suite_gcq1 --chay psql …` không lỗi.
- [ ] Commit `feat(db): GCQ1 migration 152 quy ước viết theo nhóm`.

### Task 2: Lõi thuần `pipeline/lib/quy-uoc-nhom.mjs`

**Files:** Create `pipeline/lib/quy-uoc-nhom.mjs`, `pipeline/tests/quy-uoc-nhom.test.mjs`

**Interfaces — Produces:**
- `NGUONG_QUY_UOC`, `TRUONG = ["building", "price", "floor"]`.
- `kiemMuc(muc, ctx) → string[]` lỗi gọi tên `<card_code>.<khoá>`; `ctx = { theDaDuyet: Map<card_code, { duAn: string[] }>,
  toaCuaDuAn: Map<duAnId, Set<building_key>> }`.
- `noiDungChuan(muc) → string` (khoá xếp, mảng xếp) · `bamMuc(muc) → string` sha256 hex.
- `apQuyUoc({ chu, kind }, boDoc: { building, price, floorBand }, qu) → { building, price, floorBand: { gia_tri, ly_do } }`,
  `ly_do ∈ {bi-danh, chuan-hoa, so-tron, che-tang, ngoai-le, chu-bai-thang, bo-doc}`.
- `lopBai(giaTriBoDoc, giaTriNhan, chu) → "chu-neu" | "chu-rieng" | "chu-im"`.
- `xetNguong({ doi, dung, lamSaiChuNeu }) → { trang_thai, can_duoi, thieu }` (`thieu` = số bài đúng còn cần khi đúng hết vẫn chưa qua).

- [ ] Test `GCQ1-AC-3` ma trận chín bài + ba đột biến (thông điệp nêu tên ô); thêm Review Focus 1, 2.
- [ ] Test `GCQ1-AC-5` ma trận sáu ô ở 0,80 (29/30 dat · 28/30 duoi_nguong · 16/16 dat · 15/15 thieu_mau thieu=1 ·
  30/30 + lam_sai 1 duoi_nguong `lam-sai-chu-neu` · 0 thieu_mau); test ghim `NGUONG_QUY_UOC.canDuoi === 0.8`; đột biến bỏ rào
  làm-sai đỏ ô 5, đột biến thêm cỡ mẫu 30 đỏ ô 3.
- [ ] `cd pipeline && node --test tests/quy-uoc-nhom.test.mjs` → FAIL → viết lõi → PASS.
- [ ] Commit `feat(pipeline): GCQ1 lõi quy ước nhóm — khuôn, băm, áp, ba lớp bài, ngưỡng`.

### Task 3: Nạp có phiên bản — `khai-so-nhom.mjs --quy-uoc`

**Files:** Modify `pipeline/khai-so-nhom.mjs`; Create `pipeline/tests/quy-uoc-nhom.itest.mjs`, `pipeline/tests/quy-uoc-nhom-fixture.mjs`

**Interfaces:** `khaiQuyUoc(client, tep, { ghi, out }) → { nhom, phien_ban_moi, giu_nguyen, loi }`; dòng in chỉ số đếm và mã thẻ.

- [ ] Test `GCQ1-AC-1` (tám ô sai + hai ô hợp lệ thẻ 0 dự án chỉ giá, thẻ hai dự án; stdout không chứa khoá nhóm fixture; đột
  biến bỏ kiểm toà đích đỏ «toà đích ngoài danh bạ») + Review Focus 3, 4.
- [ ] Test `GCQ1-AC-2` (v1, y nguyên 0 dòng, đổi thứ tự 0 dòng, sửa A → chỉ A v2, lịch sử còn v1, băm độc lập; chưa áp 152:
  không `--ghi` in «chưa áp 152» thoát 0, có `--ghi` thoát 2; đột biến băm không xếp khoá đỏ «đổi thứ tự sinh phiên bản»).
- [ ] `cd pipeline && bash ../db/db-thu.sh oneinvest_suite_gcq1 --chay node --test --test-concurrency=1 tests/quy-uoc-nhom.itest.mjs` → PASS.
- [ ] Commit `feat(pipeline): GCQ1 nạp quy ước nhóm có phiên bản qua khai-so-nhom`.

### Task 4: Chạy thử, trạng thái, nháp — `scripts/do-quy-uoc-nhom.mjs`

**Files:** Create `pipeline/scripts/do-quy-uoc-nhom.mjs`; Modify `pipeline/tests/quy-uoc-nhom.itest.mjs`

**Interfaces:** `doQuyUoc(client, { runId, log }) → { dong: [{ card_code, truong, lop, n_nhan, n_doi, n_dung, n_sai, can_duoi }],
trang_thai: [...] }`; ghi `dq_check_results` (`check_name = 'gcq1-quy-uoc'`, một dòng mỗi lượt) + upsert
`group_writing_convention_status` của phiên bản mới nhất; `--nhap --out <tệp>` dựng nháp (từ bài nhóm khớp toà danh bạ của dự án
thẻ, tần suất số trơn), từ chối `--out` trong cây kho ngoài `research-local/` (thoát 2).

- [ ] Test `GCQ1-AC-4` (sáu loại bài, số khớp đếm độc lập, băm năm bảng trước = sau, chạy hai lần cùng số + Review Focus 5;
  đột biến ghi field_assertions đỏ «chạy thử đã ghi dữ liệu»).
- [ ] Test `GCQ1-AC-6` (v1 dat → nạp v2 → mọi trường chua_do, `v_quy_uoc_dang_bat` rỗng cho A; đo v2 → theo kết quả v2; đột
  biến giữ trạng thái đỏ «phiên bản mới chưa đo mà đã bật»).
- [ ] Test `GCQ1-AC-7` phần nháp (tệp qua kiểm AC-1, bí danh bằng đếm độc lập, thẻ 0 dự án không bí danh toà, `--out` trong kho
  thoát 2, băm năm bảng không đổi).
- [ ] Chạy lệnh Task 3 → PASS; commit `feat(pipeline): GCQ1 chạy thử quy ước trên nhãn người, trạng thái theo trường, nháp`.

### Task 5: Lát mẫu `quy-uoc-nhom`

**Files:** Modify `pipeline/label-sample.mjs`, `pipeline/lib/eval-labels.mjs`

**Interfaces:** `--lat quy-uoc-nhom --the <card_code> --seed <s> [--thu]` phân tầng theo `lopBai` của trường toà và giá
(sáu tầng), đi qua câu chèn sẵn có của `layMau`; in số bài theo tầng.

- [ ] Test `GCQ1-AC-7` phần lát (`--thu` 0 dòng mới; bỏ `--thu` ghi đúng số in) → PASS; commit
  `feat(pipeline): GCQ1 lát mẫu quy-uoc-nhom cho nhóm thiếu nhãn`.

### Task 6: Rà ranh giới — `independent: true`

**Files:** Create `pipeline/scripts/quy-uoc-nhom-ranh-gioi.mjs` (khuôn `gia-tot-toa-ranh-gioi.mjs` của CG11)

- [ ] Luật: diff không thêm câu ghi nào nhắm năm bảng; `transform-zalo.mjs`, `sync-cloud.mjs` không đổi; 0 dòng tên nguồn thật.
  `--doi-chung` mỗi luật một cây tạm đỏ đúng tên.
- [ ] `node pipeline/scripts/quy-uoc-nhom-ranh-gioi.mjs --doi-chung && … --base origin/main` → thoát 0; commit.

### Task 7: Thước dữ liệu thật (AC-9)

**Files:** Create `pipeline/scripts/quy-uoc-nhom-db.sh`

- [ ] `do`: DB thử chép DB máy thu (M5), áp 152, nháp mọi thẻ đã duyệt, nạp, đo hai lần; in bảng (thẻ × trường × lớp), dòng cuối
  số ô dat/duoi_nguong/thieu_mau; DB không phải `oneinvest_*` thoát 2. Chạy trên M5 ở lượt S4.
- [ ] Ghi `_acceptance/quy-uoc-nhom-do-theo-nhom/ap-may-thu.md` (năm thứ); commit.

## Thứ tự

Task 1 → 2 → 3 → 4 → 5 → 7 nối tiếp; Task 6 độc lập. Chạy tuần tự trong phiên. Phục vụ eval: T2 → E3, E5 · T3 → E1, E2 ·
T4 → E4, E6, E7 · T5 → E7 · T6 → E8 · T7 → E9.

Che tầng: nhãn tầng là số (20/420), không có nhãn dải; trường `floor` vì thế luôn `thieu_mau` ở vòng này (đúng = số tầng nhãn
nằm trong dải chỉ đo được khi có biên dải — ngoài phạm vi, ghi ở Notes).
