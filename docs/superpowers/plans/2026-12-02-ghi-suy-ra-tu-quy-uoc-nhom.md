# GCQ2 Ghi toà suy ra từ quy ước nhóm — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tin S03 của nhóm có trường toà quy ước đã bật nhận toà (UPI) thành phát biểu suy ra; chữ bài thắng; tắt, đổi phiên bản
hay thẻ bác/nghỉ thì rút; ô Định vị toà S03 (3.648 ngày 02/12) tăng trên dữ liệu thật.

**Architecture:** Migration 155 sửa view `offer_building` cho nhận rule `quy-uoc-nhom-toa`, xếp dưới bốn rule ghép toà.
`pipeline/lib/toa-quy-uoc-nhom.mjs` giữ hàm thuần `toaTuQuyUoc` (dùng `apQuyUoc` của GCQ1 rồi đổi tên toà → UPI qua danh bạ
dự án của PL20), bộ đọc đầu vào, bộ ghi + rút theo khuôn `ghiGan` của PL20. `transform-zalo.mjs` gọi bước mới giữa ghép toà và
ghép căn.

**Tech Stack:** PostgreSQL 16, Node `.mjs` + `node:test`, DB của riêng lượt (`db/db-thu.sh … --chay`).

**Spec:** `_acceptance/ghi-suy-ra-tu-quy-uoc-nhom/design.md` + `contract.md` (AC-1…AC-9, Mạnh duyệt 02/12) + `evals.yaml` (E1–E9).

## Global Constraints

- Migration **155** (giám sát cấp 02/12): `db/migrations/155_offer_building_quy_uoc.sql`, idempotent, «KHÔNG sync cloud».
- Đứng trên GCQ1: nhánh này gộp `feat/quy-uoc-nhom-do-theo-nhom` (bảng 152, `apQuyUoc`, `khaiQuyUoc`, `doQuyUoc`,
  `docBoDoc`); PR mở sau khi GCQ1 vào `main`.
- Bật (Hỏi-2): trường `building` ở `v_quy_uoc_dang_bat` (dat, phiên bản mới nhất) VÀ `n_dung / n_doi ≥ 0.95` của dòng trạng thái
  ấy. Một hằng `TI_LE_DIEM_TOI_THIEU = 0.95`.
- Phát biểu: field `universal_property_id`, resource `Property`, `evidence_tier = inferred`, `method = e1_rule`,
  `rule_id = 'quy-uoc-nhom-toa'`, `method_version = 'quy-uoc-nhom-toa@1'`, `evidence = {the, version, content_hash, viet}`.
- Lý do (một hằng `LY_DO`): `ghi`, `chu-bai-thang`, `trai-vung`, `tat-quy-uoc`, `duoi-95`, `mo-ho`, `khong-khop`, `ngoai-le`,
  `toa-nghi`, `ngoai-du-an`; lý do rút: `tat-quy-uoc`, `doi-phien-ban`, `chu-bai-thang`.
- Bộ đọc toà = `docBoDoc` của GCQ1 (cùng bộ đọc đã đo), để giá trị ghi trùng giá trị đã chạy thử.
- Không ghi cột chuẩn, thẻ, quy ước, nhãn; không đổi `sync-cloud.mjs`; không khoá nhóm, tên nhóm, tên nguồn thật ra log/tệp.

## Review Focus

1. Tên toà trùng ở hai dự án của một thẻ nhiều dự án → `mo-ho`, không ghi; ca ở Task 2.
2. Tin nhiều bài thuộc hai thẻ khác nhau, một thẻ bật một thẻ không → chỉ bài của thẻ bật nhận phát biểu; ca ở Task 3.
3. Toà có trong `buildings` nhưng `merged_into` khác rỗng → coi như nghỉ (`toa-nghi`); ca ở Task 2.
4. Lượt khác giữ khoá tư vấn → bỏ lượt, không rút; ca ở Task 3.
5. Đầu vào rỗng bất thường (0 quy ước bật vì lỗi đọc) không được rút trọn phát biểu khi bảng 152 vẫn còn dòng bật — tách «không bật»
   với «đọc lỗi»; ca ở Task 3.

---

### Task 1: Migration 155 — view nhận quy ước, chữ bài thắng

**Files:** Create `db/migrations/155_offer_building_quy_uoc.sql`; Test `pipeline/tests/toa-quy-uoc-nhom.itest.mjs` (khung)

**Interfaces — Produces:** `offer_building` cùng cột như 131; `phat_bieu` nhận thêm rule `quy-uoc-nhom-toa` chỉ cho bài (post)
không có phát biểu sống nào của bốn rule ghép toà.

- [ ] Viết ca `GCQ2-AC-6` (chỉ quy ước → gan/toa/upi; toà nghỉ → không toa; áp hai lần; không áp → không gắn) và `GCQ2-AC-5`
  phần view (Y có ghép toà T2 + quy ước T1 → T2 gan; đột biến bỏ rào → xung_dot, thông điệp «quy ước đè chữ bài»).
- [ ] Viết migration (chép thân view của 131, thêm nhánh quy ước có điều kiện NOT EXISTS ghép toà theo post).
- [ ] Commit `feat(db): GCQ2 migration 155 offer_building nhận toà từ quy ước nhóm, xếp dưới ghép toà`.

### Task 2: Lõi thuần `toaTuQuyUoc`

**Files:** Create `pipeline/lib/toa-quy-uoc-nhom.mjs`, `pipeline/tests/toa-quy-uoc-nhom.test.mjs`

**Interfaces — Produces:**
- `RULE_ID`, `METHOD_VERSION`, `LY_DO`, `TI_LE_DIEM_TOI_THIEU`.
- `toaTuQuyUoc({ chu, kind, coGhepToa, vungNode }, { muc, trangThai: { trang_thai, n_doi, n_dung }, version, content_hash },
  danhBa: { duAn: string[], upiTheoTen: Map<duAnId, Map<tenChuan, { upi, status, merged_into, chuoiVung: number[] }>> })
  → { ghi: boolean, upi?: string, viet?: string, ly_do: string }`.
- Thứ tự xét: tắt (`trang_thai ≠ dat` → `tat-quy-uoc`; tỉ lệ < 0,95 → `duoi-95`) → `coGhepToa` (`chu-bai-thang`) → `apQuyUoc`
  (`ngoai-le`, không bí danh → `khong-khop`) → tên → UPI trong các dự án thẻ (0 → `ngoai-du-an`, ≥ 2 → `mo-ho`) → nghỉ/gộp
  (`toa-nghi`) → `vungNode` có mà toà không thuộc chuỗi vùng (`trai-vung`) → `ghi`.

- [ ] Test `GCQ2-AC-1`: ma trận mọi ô của contract + Review Focus 1, 3; số assert = số ô; bốn đột biến (bỏ ghép toà, bỏ dat, bỏ
  vùng, bỏ dự án) đỏ đúng ô; đối chứng dương xanh.
- [ ] `cd pipeline && node --test tests/toa-quy-uoc-nhom.test.mjs` → FAIL → viết lõi → PASS.
- [ ] Commit `feat(pipeline): GCQ2 lõi toaTuQuyUoc — bật, chữ bài thắng, tên toà ra UPI`.

### Task 3: Đọc, ghi, rút — `buocToaQuyUoc`

**Files:** Modify `pipeline/lib/toa-quy-uoc-nhom.mjs`; Modify `pipeline/tests/toa-quy-uoc-nhom.itest.mjs`

**Interfaces — Produces:**
- `docDauVao(client) → { quyUoc: Map<card_code, …>, bai: [...], danhBa }` — bài S03 đang sống theo thẻ (cùng đường thẻ của
  TG2 `dia-chi-the-nhom`), phát biểu ghép toà theo post, vùng gắn, danh bạ từ `docDauVao` của PL20.
- `ghiToaQuyUoc(client, dong) → { chen, rut, bo_luot? }` — khuôn `ghiGan`: khoá `pg_try_advisory_xact_lock(hashtext('quy-uoc-nhom-toa'))`,
  `statement_timeout 60s`, rút dòng không còn muốn với lý do đúng, chèn qua `writeAssertions`.
- `buocToaQuyUoc(client, { log }) → void` — không bao giờ ném; thiếu 152 hay 155 → một dòng «bỏ qua» có lý do.

- [ ] Fixture: quy ước nạp bằng `khaiQuyUoc(…, { ghi: true })`, trạng thái bằng `doQuyUoc` trên nhãn fixture — không INSERT tay
  vào hai bảng 152 (ca dò SQL fixture đỏ nếu có).
- [ ] Test `GCQ2-AC-2` (ghi, chạy lại 0, không lộ khoá nhóm; đối chứng cấy khoá nhóm đỏ «lộ khoá nhóm»), `GCQ2-AC-3` (a–d +
  đột biến «tắt quy ước mà phát biểu còn sống»), `GCQ2-AC-4` (băm C, D không đổi + đối chứng nhạy), `GCQ2-AC-5` phần ghi (ghép toà
  đến muộn → rút `chu-bai-thang`), Review Focus 2, 4, 5.
- [ ] Commit `feat(pipeline): GCQ2 đọc, ghi, rút phát biểu toà từ quy ước nhóm`.

### Task 4: Gọi trong lượt nạp

**Files:** Modify `pipeline/transform-zalo.mjs` (sau khối `buocGhepToa`, trước `buocGhepCan`); Modify itest

- [ ] Test `GCQ2-AC-7` (thiếu 152, thiếu 155 → một dòng «bỏ qua»; lỗi giả lập → `JOB WARN [quy-uoc-nhom-toa]`, thoát 0; dò thứ tự
  gọi, đột biến đảo thứ tự đỏ «chạy trước ghép toà»).
- [ ] Commit `feat(pipeline): GCQ2 bước toà quy ước trong lượt nạp S03, sau ghép toà`.

### Task 5: Rà ranh giới — `independent: true`

**Files:** Create `pipeline/scripts/toa-quy-uoc-ranh-gioi.mjs` (khuôn `quy-uoc-nhom-ranh-gioi.mjs` của GCQ1)

- [ ] Luật: không câu ghi nhắm `sale_offer_records`, `group_address_cards`, `group_writing_conventions*`, `eval_labels`;
  `sync-cloud.mjs` không đổi; không tên nguồn thật; bước ghi chỉ field `universal_property_id`. `--doi-chung` mỗi luật một cây tạm.
- [ ] Commit `test(pipeline): GCQ2 rà ranh giới toà quy ước`.

### Task 6: Thước dữ liệu thật (AC-9)

**Files:** Create `pipeline/scripts/toa-quy-uoc-db.sh`, `pipeline/scripts/toa-quy-uoc-do.mjs`, `_acceptance/ghi-suy-ra-tu-quy-uoc-nhom/ap-may-thu.md`

- [ ] `do`: chép DB máy thu (khuôn `chon_nguon` của `gia-tot-toa-db.sh`), áp 152 + 155, nháp → nạp → đo quy ước GCQ1, bước ghi
  hai lần, tắt mọi quy ước, chạy lại; in số `muc = 'toa'` bốn mốc, nhóm bật kèm n và tỉ lệ, đè = 0 (SQL độc lập), băm nhóm chưa bật,
  số tin nhóm chưa bật có dự án rule `dia-chi-the-nhom`; đỏ theo AC-9. Chạy trên M5 ở S4.
- [ ] `ap-may-thu.md` đủ năm thứ; commit.

## Thứ tự

Task 1 → 2 → 3 → 4 → 6 nối tiếp; Task 5 độc lập. Phục vụ eval: T1 → E5, E6 · T2 → E1 · T3 → E2, E3, E4, E5 · T4 → E7 · T5 → E8 ·
T6 → E9. Test chạm DB chỉ chạy trên M5 (luật GS); trên Mac mini chỉ test thuần.
