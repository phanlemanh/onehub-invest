# PL44 s03-loc-gia-thue-sai — kế hoạch thi công

> For agentic workers: thực thi tại phiên (Native), task tuần tự — cả bốn phần cùng sửa `pipeline/transform-zalo.mjs`.

**Goal:** tin bán S03 thôi bị đọc thành tin thuê 100 triệu–1 tỷ; «6tr5,», «1tỷ480 Nội…» đọc đúng; câu tìm «khách 1 nữ …» là Yêu cầu.

**Architecture:** bốn phần luật bật riêng bằng cờ trong `LUAT_PL44 = { ...LUAT_PL43, giaTrLe, giaTyLe, thueTren100, khachNuNam }`,
cùng nếp `LUAT_PL43`: tắt hết thì ra đúng luật PL43 (thước và test tiêm luật PL43 làm gốc). Đường S03 thật
(`runTransformZalo`, `suyLoai` mặc định, `tangLoai`, `nhanh-bai-s03`) dùng `LUAT_PL44`; `parsePost`/`laYeuCau` mặc định vẫn luật cũ
(S05, đọc ảnh, `yeu-cau.mjs` không đổi).

**Spec:** `docs/superpowers/specs/2026-11-28-s03-loc-gia-thue-sai-design.md` · hợp đồng `_acceptance/s03-loc-gia-thue-sai/contract.md`.

## Global Constraints

- Giữ nguyên văn mọi chuỗi mà test cũ đột biến (`banDot` ở test loại tin, dòng `if (YEU_CAU.test(so))…`, dòng nhánh của
  `nhanh-bai-s03.mjs` cho DF6-AC-1). Biểu thức cũ `GIA_TR_LE`, `GIA_TY_LE` giữ y nguyên; bản PL44 là hằng mới.
- Không thêm khoá `NGUON_LOAI` (SLT-AC-8 ghim bảy khoá). Lý do giá phi lý mới `thue-tren-100-trieu` thêm vào bộ đếm `loaiGiaPhiLy`.
- Không tệp thử cạnh mã trong `pipeline/` (TRG-AC-7). Test mới vào `pipeline/test-nua.json` nửa nhẹ hơn.
- Test cũ không đổi kỳ vọng so với `edb8a9cb9` (AC-7): chỉ thêm ca.

## Review Focus

1. «/thang» không dấu, «1 thang», «/ tháng» có cách: phải còn là tin thuê (AC-3 ghim bốn dạng; biểu thức tháng của luật nhận `th(?:áng|ang)?`).
2. Bài thuê 100tr–1 tỷ trong nhóm THUÊ có thẻ đã duyệt (`the-nhom`): vẫn đi qua bậc P3 (bậc nằm sau suyLoai, áp mọi nguồn loại).
3. Giá đúng 100 triệu không tháng: giữ (cận dưới mở, `> 1e8`).
4. «nhận khách 1 nữ», «ưu tiên khách 1 nữ», «cho khách 1 nữ»: vẫn tin rao (ca đối chứng AC-4 + đột biến bỏ phần loại).
5. Thước PL42 (`do-yeu-cau-lot-tin --kiem`) chạy transform mặc định nên số tin thuê lượt sau sẽ lệch ghim cũ khi chạy lại — không phải eval
   của hàng này; ghi vào mô tả PR.

---

### Task 1: P1–P4 trong transform + test đơn vị (E1–E4)

**Files:** sửa `pipeline/transform-zalo.mjs`, `pipeline/lib/nhanh-bai-s03.mjs`; tạo `pipeline/scripts/s03-loc-gia-thue-sai.test.mjs`;
sửa `pipeline/test-nua.json`, `_acceptance/config.yaml` (`pl44_unit`).

**Interfaces — Produces:**
- `export const LUAT_PL44` (đông cứng).
- `GIA_TR_LE_PL44` đuôi `(?!\d|[.,]\d)`; `GIA_TY_LE_PL44` thay `n\b` bằng `n(?![\p{L}])`; `parsePost` chọn theo `luat.giaTrLe`/`luat.giaTyLe`.
- `chinhLoaiThueTy(pr, text, luat = LUAT_PL44)`: `luat.thueTren100` ∧ thuê ∧ `1e8 < giá < 1e9` ∧ không «N tr/triệu + đơn vị tháng»
  → `pr.giaPhiLy = "thue-tren-100-trieu"`. `lyDoGiaPhiLy(pr)` trả `pr.giaPhiLy` trước các luật cũ.
- `YEU_CAU_KHACH` (mẫu P4 hẹp của design) ghép vào biểu thức Yêu cầu khi `luat.khachNuNam`; khoá bảng `YEU_CAU_THEO` thêm chiều thứ ba.

- [ ] Viết test: AC-1 (3 câu + 3 đối chứng ghim, đột biến đuôi cũ đỏ gọi tên «6tr5,»), AC-2 (3 + 3, đột biến `n\b` đỏ), AC-3 (3 bỏ +
  8 đối chứng ghim qua `suyLoai`→`chinhLoaiThueTy`→`lyDoGiaPhiLy`, đột biến bỏ điều kiện tháng đỏ gọi tên «Villa»), AC-4 (3 yeu-cau +
  2 rent_lt, đột biến bỏ phần loại «nhận/ưu tiên» đỏ). Đối chứng ghim giá trị luật PL43 bằng hằng, và kiểm luật PL43 cho cùng kết quả.
- [ ] Chạy `node --test pipeline/scripts/s03-loc-gia-thue-sai.test.mjs` → đỏ (chưa có `LUAT_PL44`).
- [ ] Viết mã; chạy lại → xanh.
- [ ] Chạy test luật cũ (`pl43_unit`, `pl43_loai_tin`, `gia-ty-*`, `va-doc-tin.test`, `cam-mau-s03.test`) → xanh không sửa.
- [ ] Commit `fix(pipeline): PL44 bốn luật giá thuê sai S03`.

### Task 2: AC-5 itest qua transform thật (E5)

**Files:** tạo `pipeline/scripts/s03-loc-gia-thue-sai.itest.mjs`; config `pl44_ac5` (khuôn `pl43_ac4`, DB `oneinvest_suite_pl44`).

- [ ] Ca `PL44-AC-5`: bốn bài tổng hợp trong ROLLBACK; pha `luatPl43: LUAT_PL43` (chiều đỏ: «cắt 700tr» là thuê 700 triệu, «6tr5,»
  giá 6 triệu); pha mặc định hai lần; so dòng `sale_offers` lần hai bằng lần một.
- [ ] Chạy executor `pl44_ac5` → pass ≥ 1, fail 0, skipped 0. Chạy lại `pl43_ac4` → xanh.
- [ ] Commit.

### Task 3: thước `do-gia-thue-sai.mjs` (E6) + test chiều đỏ

**Files:** tạo `pipeline/scripts/do-gia-thue-sai.mjs`, `pipeline/scripts/do-gia-thue-sai.test.mjs`; config `pl44_do_that` (khuôn
`pl43_do_that`, DB `oneinvest_suite_pl44_that`); `test-nua.json`; `scripts/suite-neu-doi.test.mjs` hai dòng `NGOAI_LE` cho tệp mẫu
evidence chỉ khi tệp đã có trong kho.

**Interfaces:** `NGUONG = { roTran: 90, giaTotThueRoTran: 17, giamTran: 80, mauRoiKho: 20 }`; `THANG_THUOC` (biểu thức tháng riêng
của thước, viết khác luật); `xet({ truoc, sau, mau }) → string[]`; `maThoat`; tái dùng `docNhan`, `khoi`, `cheSo`, `chonNgauNhien`
của `do-yeu-cau-lot-tin.mjs`.

- [ ] Test: mỗi ngưỡng vượt thì `xet` trả đúng tên ngưỡng (ô một ≠ 0, ô hai đổi, rò > 90, giá tốt thuê rò > 17, giảm > 80, mẫu thiếu);
  đủ thì rỗng; `THANG_THUOC` nhận sáu dạng tháng của AC-3, không nhận «cắt 700tr».
- [ ] Viết thước: không cờ chỉ đọc; `--kiem` chỉ DB `oneinvest_<…>`: lượt `LUAT_PL43` → ROLLBACK TO SAVEPOINT → lượt `LUAT_PL44`, mỗi
  lượt transform + 420; in tin đổi giá, giá tốt thuê hai lượt, 20 tin rời kho (hạt giống `pl44-roi-kho`, chữ che); ghi
  `.acceptance-runs/s03-loc-gia-thue-sai/mau-roi-kho.md`, `--ghi-evidence` thêm bản `_acceptance/…/evidence/`.
- [ ] Chạy test → xanh. Thước `--kiem` chỉ chạy ngoài vòng dưới khoá s4 (CHUNG điểm 16), không chạy ở bước này.
- [ ] Commit.

### Task 4: hồi quy (E7–E9) + soát M5

**Files:** config `pl44_hoi_quy`: `git diff edb8a9cb9 -- <test luật loại tin, PL42, PL43> | grep -q "^-[^-]" && exit 1; node --test …`.

- [ ] Chạy `pl44_hoi_quy`, `/verify` pipeline (hai nửa) → xanh. Test app DF6 (`app/tests/data-flow-bai-chi-anh.test.tsx`) chạy local.
- [ ] Đẩy nhánh; soát M5 `soat-m5 soat <sha>`; đọc `ket-qua`.
- [ ] Commit config, đẩy.
