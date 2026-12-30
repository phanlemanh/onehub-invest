---
schema_version: 1
feature: "Phép đo E11 của C2 chạy đúng khi DB đã có số thật, và báo đỏ khi chuỗi 15 phút mất một bước đo cũ"
slug: sua-phep-do-e11
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: machine-cleared
design_doc: docs/superpowers/specs/2026-12-29-sua-phep-do-e11-design.md
approved_by: Mạnh
approved_at: 2026-12-29
---

# Acceptance Contract: sua-phep-do-e11

## Context

C2 ghi chỉ số thu thập mỗi đêm đã chạy thật từ 11:09 ngày 29/12. Từ lúc ấy phép đo E11 của hồ sơ C2 sẽ báo đỏ trên mọi bản chép DB mới, dù sản phẩm đúng: nó đòi DB chưa có
dòng nào của C2. E11 cũng bỏ lọt một ca: chuỗi 15 phút mất hẳn một bước đo cũ thì nó vẫn báo đạt. Ngoài ra ba ca test của C2 lấy hai dòng «đã biết» của S02 và S09
làm dữ liệu thử; hai dòng hết hạn 05/01/2027, gỡ đi là ba ca ấy đỏ.

Đây là đổi phép đo của một hồ sơ Mạnh đã ký ngày 27/12, nên cần lời riêng của Mạnh ở cổng này. Khi ký, Mạnh đã ghi cả hai điều trên vào giới hạn đã biết (Ngoài-2 «sửa ở
BT36 ngay sau khi gộp», Ngoài-5); điều về ba ca test là mới. Không đổi mã sản phẩm. Hàng nền, miễn số trên màn.

Source input: hàng BT36 của `docs/plan/lo-trinh.json`; giám sát giao soạn 29/12.

## Criteria

- AC-1: Given bản chép DB máy thu đã có dòng thật của C2, kể cả của nhiều ngày, hay chưa có dòng nào, When chạy phần chuỗi thật của E11, Then nó báo đạt ở cả hai; bản E11
  đang ký chạy trên bản chép có dòng thì đỏ ở đúng một mục. E11 mới đo khi dòng của các ngày trước còn nguyên, và không làm đổi chúng.
- AC-2: Given dòng của kỳ này của hai bước đo cũ đã bị xoá trên DB của lượt, When chuỗi 15 phút bản hiện tại chạy, Then hai bước ghi lại trùng khớp dòng cũ; When bản chạy
  bỏ lời gọi NK2 hay bỏ lời gọi DO3, Then phép «ghi lại» của E11 không trùng và nêu đúng tên kiểm bị thiếu.
- AC-3: Given danh sách «đã biết» thật còn cả hai dòng S02 và S09, còn một, hết cả hai, hay còn mà quá hạn, When chạy bộ test của C2, Then mọi ca đều xanh và số ca không
  đổi; nguồn mất số vẫn đỏ ở báo cáo sáng trong mọi trường hợp; nguồn đo được mà lệch, có tên trong danh sách còn hạn, vẫn ở mục «đã biết».
- AC-4: Given nhánh của việc này, When so với main lúc tách, Then mười tiêu chí và mười bốn phép đo của C2 không đổi một byte; không tệp nào của sản phẩm, migration, cấu hình
  hay `muc-tieu.json` đổi; sổ giới hạn ghi bốn hàng của Ngoài-2 và Ngoài-5 đã đóng, các hàng khác của C2 giữ nguyên.

## Coverage

Bảng phủ ca: design doc §4.

- Trục A — dòng C2 trên bản chép: không có | ngày đang đo và ba ngày trước [thước CE: hai trạng thái mà bước C2 phân biệt, `hangNgay` trong moi-dem.mjs]
- Trục B — bản chạy trong chuỗi: hiện tại | bỏ NK2 | bỏ DO3 | bản cũ [thước CE: hai lời gọi có trước C2 trong `main()` của do-lam-giau.mjs]
- Trục C — hai dòng «đã biết»: còn cả hai | chỉ S02 | chỉ S09 | hết | còn mà quá hạn [thước CE: mọi tập con của hai dòng, cộng trường `den`]
- Trục D — tệp nhánh đổi: trong danh sách cho phép | ngoài | nhánh của việc khác sau khi gộp [thước CE: git diff từ điểm tách]

## Out of scope

- Ngoài-1 (gõ tay lệnh ghi lại với mức chuẩn lạ), Ngoài-3 và Ngoài-4 của C2: giữ là giới hạn đã biết.
- Gỡ hay gia hạn hai dòng «đã biết» của S02 và S09, và việc S01 không đạt ở lần ghi đầu.
- Đổi điểm so của E11 (bản cũ `1f98ef2bb`): khi một việc khác cố ý đổi số của DO3 hay NK2 thì E11 đỏ, và việc ấy phải tự xử lý.

## Notes

- Câu kỳ vọng của E11 trong hồ sơ C2 không đổi chữ nào và vẫn đúng: «chạy do-lam-giau.mjs --write bản ở commit 1f98ef2bb và bản mới từ cùng một điểm xuất phát, cùng
  đồng hồ. Dòng `do3-*` và `kho-luot-thu` trùng nhau bỏ cột id và giờ ghi». Phần thêm chỉ làm phép đo bắt được nhiều lỗi hơn.
- Giá: mỗi lần đo E11 chạy chuỗi thêm bốn lượt.
- Điều kiện gộp ngoài bốn tiêu chí: hồ sơ C2 ghim lại xanh trong chính PR này, vì nhánh sửa tệp mà mười hai phép đo của C2 theo dõi. Lượt ghim ấy chạy trọn E11 mới và
  E12 trên máy thu, dưới khoá.
- Không migration, không lịch chạy, không cloud. Gộp xong máy thu không phải áp gì.
- Ngoài-1 (máy định tuyến 2026-12-30, đề xuất S4 known-limits): Nếu lượt kiểm chạy sau 23 giờ hoặc vắt qua nửa đêm, kết quả hiện «chưa đạt» thay vì «không đo được», dù sản phẩm không lỗi. — `_acceptance/chuan-dau-ra-moi-dem/rang/chuoi-15-phut.sh`
- Ngoài-2 (máy định tuyến 2026-12-30, đề xuất S4 known-limits): Lượt kiểm chạy khuya có thể báo hỏng dù mã đúng, làm người đọc kết quả tưởng có lỗi thật. — `_acceptance/sua-phep-do-e11/rang/chuoi-mot.mjs`
- Ngoài-3 (máy định tuyến 2026-12-30, đề xuất S4 known-limits): Khi máy chấm cạn bộ nhớ, bộ canh có thể dừng nhầm một việc khác đang chạy trên cùng máy, tuy khả năng rất thấp. — `_acceptance/sua-phep-do-e11/rang/chay.sh`
- Ngoài-4 (máy định tuyến 2026-12-30, đề xuất S4 known-limits): Kiểm vào khoảng 23 giờ tới nửa đêm, hoặc lượt kiểm kéo qua ngày mới, sẽ báo đỏ dù sản phẩm đúng. — `_acceptance/sua-phep-do-e11/rang/chuoi-mot.mjs`
- Ngoài-5 (máy định tuyến 2026-12-30, đề xuất S4 known-limits): Một nửa số lượt kiểm danh sách «đã biết» chỉ lặp lại nửa kia, nên trông như kiểm thêm một trường hợp mà thực ra không. — `_acceptance/sua-phep-do-e11/rang/da-biet.mjs`
- Ngoài-6 (máy định tuyến 2026-12-30, đề xuất S4 known-limits): Sau này khi một việc khác sửa xong một giới hạn còn lại, một phép kiểm của việc này sẽ báo đỏ dù việc kia làm đúng. — `_acceptance/sua-phep-do-e11/rang/pham-vi.mjs`
- Ngoài-7 (máy định tuyến 2026-12-30, đề xuất S4 known-limits): Khi máy chấm cạn bộ nhớ, hệ thống báo đã dừng lượt kiểm nhưng phần nặng nhất vẫn chạy thêm một lúc và để lại tệp tạm, việc khác trên máy chưa được trả bộ nhớ ngay. — `_acceptance/sua-phep-do-e11/rang/chay.sh`
- Ngoài-8 (máy định tuyến 2026-12-30, đề xuất S4 known-limits): Nếu sau này bước đo vẫn ghi dòng kết quả nhưng thôi lưu ảnh chụp trạng thái, phép kiểm có thể vẫn báo đạt. — `_acceptance/chuan-dau-ra-moi-dem/rang/chuoi-15-phut.mjs`
