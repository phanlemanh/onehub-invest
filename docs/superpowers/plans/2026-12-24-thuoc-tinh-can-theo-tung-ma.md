# DA80 thuộc tính căn theo từng mã — kế hoạch thi công

> Task 2 và Task 4 chờ DA81 (`ghi-thuoc-tinh-s16-con-thieu`) vào `main`: hai hàng sửa chung `thuoc-tinh-can-s16.mjs` và lớp đọc của trang. Task 1 và Task 3 không đụng tệp nào của DA81 nên làm trước (24/12); DA81 gộp
> xong thì merge `main` vào nhánh rồi làm tiếp.

**Goal:** Ô «Chưa vào danh bạ», lệnh S16 và lệnh bù đọc lần thu mới nhất của từng mã căn; căn rời bảng hàng không mất số; lượt ghi bất ngờ bị chặn.

**Architecture:** Mỗi nguồn chọn lần thu mới nhất của từng mã trước, rồi mới gộp dòng trùng trong lần thu ấy. Hai lệnh dùng chung một lõi đếm ô mới, đổi, mất bằng cách so `v_unit_thuoc_tinh` trước và sau câu ghi trong
cùng giao dịch, rồi so với mức 100 hay số đã khai.

**Tech Stack:** Node .mjs + pg, SQL PostgreSQL, Next.js (chỉ lớp đọc). Không migration, không thư viện mới.

**Spec:** `docs/superpowers/specs/2026-12-24-thuoc-tinh-can-theo-tung-ma-design.md` · hợp đồng và phép đo: `_acceptance/thuoc-tinh-can-theo-tung-ma/`

## Global Constraints

- Không sửa `sync-cloud.mjs`, view hay migration; số bù không lên cloud.
- Mức mặc định 100 ô mới, 100 ô đổi cộng mất. Số khai lệch tối đa 1% hay 5 ô, lấy số lớn hơn, cả thiếu lẫn thừa. Vượt thì không ghi, thoát 3. Cờ sai thì thoát 2 trước khi nối DB.
- Đầu ra và `--json` của lệnh bù không có mã căn; không lệnh nào in tên nguồn thật, tên lần thu.
- Giữ nguyên ngưỡng 90%, 30 căn, 0,5 m² của DA77.
- Test chạm DB chỉ chạy trên cụm dùng một lần hay bản chép ở M5; không trên `:5433`.

## Review Focus

- Mã viết khác dấu ở hai lần thu, kèm sửa số: ra số mới, không ra «mã trùng» (Task 3).
- Loại khối S10 vắng ở lần thu sau của dự án: không bị coi là căn rời (Task 3).
- Căn mang hai mã S16 ở hai lần thu: chạy lần hai không rút qua lại (Task 2).
- 200 căn thu lại y nguyên: ghi được, không bị mức 100 chặn (Task 1, 2).
- Rút vì mơ hồ toà nằm trong số ô mất (Task 1, 2).

## Task 1: Lõi mức ghi

**Files:** Create `pipeline/lib/muc-ghi-thuoc-tinh.mjs`, `pipeline/tests/muc-ghi-thuoc-tinh.test.mjs`

**Produces:**
- `MUC = 100`
- `docCo(argv): { moi, doi, mat }` — số nguyên không âm hoặc `null` cho `--du-kien-moi|doi|mat`; thiếu số, số âm, chữ thì ném lỗi `ma: 2`
- `chupO(c, unitKeys: string[]): Promise<Map<string, string>>` — khoá `unit_key|field`, giá trị chuẩn hoá từ `v_unit_thuoc_tinh`
- `soO(truoc, sau): { moi, doi, mat, chi_tiet }` — `chi_tiet` là danh sách `{ unit_key, field, loai }`
- `xetMuc({ moi, doi, mat }, duKien): string[]` — rỗng là được ghi; mỗi phần tử nêu loại, số thật, mức hay số đã khai, tên cờ

- [ ] Test thuần, viết trước, thấy đỏ vì thiếu module: 100 đạt, 101 dừng; đổi 60 cộng mất 41 dừng; khai 100 thì 95 và 105 đạt, 94 và 106 dừng; khai 1.000 thì 990 và 1.010 đạt, 989 và 1.011 dừng; khai 0 mà có 6 thì dừng;
  khai ô mới mà 101 ô mất không khai thì vẫn dừng; khai ô đổi thì ô mất xét riêng theo mức 100.
- [ ] Viết lõi, chạy `node --test pipeline/tests/muc-ghi-thuoc-tinh.test.mjs`, đạt. Commit.

## Task 2: Lệnh S16 theo từng mã

**Files:** Modify `pipeline/scripts/thuoc-tinh-can-s16.mjs`; Test `pipeline/tests/thuoc-tinh-can-tung-ma.itest.mjs` (ca `DA80-AC-3`, `DA80-AC-4`, phần S16 của `DA80-AC-6`)

**Consumes:** Task 1; `ghiGiuKhu`, `gopGiu`, `inGiu`, `demO` của DA81.
**Produces:** mỗi phần tử `phat`, `giu` của `tinh` mang `observed_at` của lần thu chứa mã; `ghiChiTiet` bỏ tham số giờ chung.

- [ ] `tinh`: không có `--snapshot` thì `DISTINCT ON (du_an, upper(btrim(ma_can)))` theo `collected_at DESC NULLS LAST, snapshot_id DESC`; mã hai toà xét trong lần thu ấy; mã chỉ có ở lần thu không giờ thì bỏ và đếm `khong_gio`; căn hai mã
  lấy mã có giờ mới hơn.
- [ ] `ghiChiTiet`: rút khi giờ của dòng sống cũ hơn giờ của chính căn ấy; ô mà lần thu mới bỏ trống rút với `nguon-bo-trong`; ô giữ của DA81 vẫn ngoài bước rút.
- [ ] `--snapshot` trỏ lần thu không giờ kèm `--ghi`: thoát 2.
- [ ] `gopGiu`, `inGiu`: tách `giữ trống` và `giữ giá trị cũ` theo dự án và lý do; `GHI_NOT` thành «ghi nốt sau DA12».
- [ ] `main`: `chupO` trước và sau `ghiGiuKhu`, gọi `xetMuc`; có lỗi thì ROLLBACK, in số từng loại và tên cờ, thoát 3; in riêng «xác nhận lại»; bảng ô theo dự án và trường.
- [ ] Chiều đỏ: bản sao rút theo một mốc chung; bản gộp hai số giữ; bản bỏ `xetMuc`; bản đếm theo dòng. Commit.

## Task 3: Lệnh bù theo từng mã

**Files:** Modify `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs`, `pipeline/lib/thuoc-tinh-can-chuan.mjs`; Test cùng tệp itest (`DA80-AC-5`, `DA80-AC-7`, phần bù của `DA80-AC-6`), `pipeline/tests/thuoc-tinh-can-chuan.test.mjs`

**Produces:** `chonLanThu(nguon, rows, cotMa): { dong, roi }` ở lõi thuần — `dong` là dòng của lần thu mới nhất có mã đã qua `khoaMa`, `roi` là mã vắng ở lần thu mới nhất của dự án S16 (S08) hay của dự án và loại khối (S10), kèm ngày thấy lần cuối.

- [ ] `docNguon` đọc mọi lần thu của các dự án đã nối; `chonLanThu` chạy theo dự án S16 trước `gopMaTrung`.
- [ ] `keHoach`: thêm lý do `nguon-bo-trong`; `khong-con-can-cu` in kèm một nguyên nhân: `trung-khac-so`, `chu-la`, `mo-ho`, `mat-lien-ket`, hay `cao-thap-doi` (nhà đổi giữa cao tầng và thấp tầng, hoặc không còn rõ, nên cột nguồn không còn
  ứng với trường ấy). Nguyên nhân thứ năm thêm lúc viết mã: bốn tên kia không tên nào nói đúng ca này.
- [ ] Ô loại nhà từ nhãn Shophouse, TMDV của S10 ở nhà thấp tầng: vẫn vào nhóm so, không vào `them`, đếm «giữ, chờ DA12».
- [ ] Căn S16 khai shophouse thấp tầng mà DA81 để trống: không nguồn nào điền thay loại nhà, vẫn vào nhóm so (`giu` của `tinh`, lõi `doiChieu`). Test thuần đã có; ca DB qua `tinh` viết sau khi DA81 vào main, vì trước đó `phatBieuTuDong` chưa trả lý do `shophouse`.
- [ ] In số căn, số ô giữ vì đã rời, theo ngày thấy lần cuối; cùng số ở `--json`. Mức ghi như Task 2.
- [ ] Chiều đỏ: bản đọc theo dự án, bản gộp chéo lần thu, bản chọn theo mã thô, bản bỏ bước giữ S10, bản chỉ so chiều thừa. Commit.

## Task 4: Trang Danh bạ

**Files:** Modify `app/src/lib/ops/thuoc-tinh-can.ts`; Test `app/tests/thuoc-tinh-can.test.tsx` (ca `DA80-AC-1`)

- [ ] Câu «Chưa vào danh bạ» lấy lần thu mới nhất của từng mã trong các dự án của trang, rồi loại mã đã có căn, hai toà, mơ hồ. Nhãn «Chưa chốt loại hình» dùng cùng cách chọn.
- [ ] Chiều đỏ: bản lớp đọc chỉ xét lần thu mới nhất của cả nguồn. `npx tsc --noEmit`, `npm run lint`. Commit.

## Task 5: Tài liệu, probe, tờ áp

**Files:** Modify `docs/architecture/quy-uoc-thuoc-tinh-can.md`, `pipeline/CLAUDE.md`, `ap.md` của hồ sơ; Create `probes/{db,app,may-thu,tai-lieu,khong-cloud}.sh`, `may-thu.mjs`, `tai-lieu.mjs`, `dung-db-gia.mjs`, theo mẫu của DA81

- [ ] `ap.md`: số dự kiến lấy từ hồ sơ đã ký; lùi theo `run_id`; có dòng rút ở lượt áp đầu thì không ghi.
- [ ] Phép đo đã ký của hai hồ sơ trước gọi lệnh thật với `--ghi` nên vướng mức 100: E9 của DA77 (723 ô, câu đếm độc lập còn đọc theo dự án) và phép đo bản chép của DA81 (hơn 12 nghìn dòng). Khi ghim lại, đổi phép đo cho
  khai số dự kiến và đếm theo từng mã, hoặc khai thay bởi AC-8 của hồ sơ này. Đổi phép đo đã ký thì nêu trên thẻ Cổng Bằng chứng để Mạnh duyệt.
- [ ] `may-thu.mjs`: đếm trước bằng `dem-doc-lap.sql`, ghi DA77 rồi DA81 trên bản chép nếu chưa có, rồi tới hai lệnh bản mới. Commit.

## Task 6: Đo trên M5

- [ ] Xin khe qua giám sát: đường nền, năm ca DB (`DA80-AC-3` tới `DA80-AC-7`), ca app, `may-thu.sh`. Cập nhật mốc trong hợp đồng chỉ khi số thật khác, có dòng sổ. Rồi xin lượt chấm.
