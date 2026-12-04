# CG22 — «Căn cùng tiêu chí» gồm cả tin suy ra

Hàng CG22, đợt `no-cong-3011`, mốc MS5a. Cổng Đáng: Mạnh «Theo khuyến nghị» 30/11 16:43Z. Lỗi gốc là mục Ngoài-3 ở Cổng Bằng chứng
CG16 (30/11 14:32Z, Mạnh chọn «mở hợp đồng mới»).

## Vấn đề

Ở `/ops/deals` máy thu có bảng 121, mỗi dòng mang số «Căn cùng tiêu chí». `getDealsTrang` đếm số này trên tập nhẹ đã hợp tin
«Giá tốt · suy ra» (`dealsNheSql({ suyRa })`). Khi mở sheet, tab ấy gọi `getCanCungTieuChi`. Hàm này dựng lại tập nhẹ bằng
`dealsNheSql` nhưng **không truyền `suyRa`** (`app/src/lib/deals.ts:589`). Hệ quả:

1. Căn thường có căn suy ra cùng tiêu chí: tab ghi N, danh sách ít hơn N (số tab > số dòng).
2. Mở chính một căn suy ra: căn không có trong tập, nên hàm trả tổng 0 và danh sách rỗng, trong khi dòng ghi số khác 0.
3. Dòng suy ra trong tab (nếu có) không được gắn khoảng giá/m² (`ganKhoangSuyRa`), nên mức giảm khác với dòng ở bảng.

## Cách làm

`getCanCungTieuChi` dùng đúng một tập với bước đếm:

- Gọi `coBangSuyRa()` và truyền `suyRa` vào `dealsNheSql`, y như `getDealsTrang` và `trangCuaCan`. Cloud, hay máy thu chưa áp 121,
  vẫn ra `false` và đi đường cũ.
- Gắn khoảng suy ra cho các dòng đọc đầy đủ bằng `ganKhoangSuyRa(await ganMatBang(rows))`, cùng thứ tự với bảng.
- `locCungTieuChi`, `moTaCungTieuChi`, server action, `DealSheet` giữ nguyên. Số trên tab và danh sách nay cùng một hàm trên cùng
  một tập, nên bằng nhau theo cấu trúc.
- Một ô giao diện: hàng của bảng so trong tab (`deal-similar.tsx`, `Hang`) in giá/m² bằng `pricePerm2`, tin suy ra không có nên ra «—».
  Ô ấy in `chuKhoangGiaM2(khoangSuyRa)` khi tin không có giá/m² mà có khoảng — đúng luật cột «Giá» của bảng (`deals-grid.tsx:90`) và
  lời CG16 «Giá trên m2 sẽ thành Khoảng giá / m2». Ô mức giảm giữ nguyên (nay là mức ở đầu đắt, đã gắn ở lib).

Không thêm câu SQL mới, không đổi thứ tự, không đổi luật tiêu chí. Căn suy ra không có m², nên khi đang xem một căn có m² thì luật
CG17 vẫn loại nó khỏi tiêu chí diện tích. Phần thay đổi chỉ ảnh hưởng tới căn mà tập so đã có căn suy ra cùng tiêu chí (cùng phường,
cùng loại, hoặc «chỉ phường»), và tới chính căn suy ra.

## Lối đã loại

- Bỏ đếm suy ra ở `getDealsTrang` để số khớp danh sách cũ: lối chết, vì CG16 đã ký «tab đếm cả tin suy ra», và hàng này giao
  «gồm cả tin suy ra».
- Tách một hàm dựng tập dùng chung cho hai đường: đúng về lâu dài, nhưng đổi chữ ký ba hàm đã ký (CG3, CG16, CG17). Sửa một dòng
  truyền cờ là đủ cho lời giao. Ghi lại thành việc riêng nếu có đường thứ tư.

## Đo

- Trần 20 dòng của tab (CG17 Hỏi-1, đã ký) giữ nguyên: «số dòng» nghĩa là `min(tong, 20)`, kèm câu «Hiện 20 / N».
- Fixture CG16 (`pipeline/scripts/gia-tot-du-an-fixture.itest.mjs`) có 8 tin suy ra có nhãn, 3 tin không nhãn, căn hai tin
  (h-that, h-suy), hai phường. Ca mới đi hết mọi trang của danh sách. Với từng căn trên trang, ca so số tab với `tong`, với số dòng
  (bằng `min(tong, 20)`) và với tập mã viết tay, ở cả hai chế độ «cùng tiêu chí» và «chỉ phường».
- Đối chứng «số trước hàng»: bản chép `deals.ts` trước sửa (đột biến đảo lại đúng hai dòng) chạy song song. Căn mà tập so không có
  căn suy ra phải ra số và danh sách bằng nhau ở hai bản.
- Trên dữ liệu thật: DB máy thu hôm nay chưa áp 121, nên app chưa hợp tin suy ra và số căn lệch là 0. Số lệch thật đo trên DB thử
  chép từ máy thu, có áp 121 và chạy bước chấm (cùng cách với probe `do-may-thu.sh` của CG16). Probe đếm số căn có số tab ≠ số
  dòng, trước và sau sửa.

## Đặc tả UX

Tab «Căn cùng tiêu chí» của `DealSheet` giữ nguyên bố cục, cột, chữ và trạng thái (tải, trống, lỗi có Thử lại). Hai thứ đổi: danh
sách nay có thêm dòng tin suy ra, và ô giá/m² của dòng ấy in khoảng «a–b tr/m² · suy ra» thay vì «—». Ô mức giảm in mức ở đầu đắt.
Không thêm badge mới vào tab (chữ «· suy ra» trong ô đã gọi tên); badge «Giá tốt · suy ra» vẫn ở bảng và trang một căn như CG16.
