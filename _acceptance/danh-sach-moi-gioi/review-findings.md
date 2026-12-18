# Review findings: danh-sach-moi-gioi (round 1)

## Trong hợp đồng

- **parseLocMoiGioi bỏ qua trường hợp tham số URL lặp: ?q=a&q=b làm sập cả trang /ops/people**
  file: `app/src/lib/ops/people-loc-url.ts:53`
  severity: medium
  AC: AC-2
  source: conventions
  detail: Next 16 trả mỗi giá trị searchParams kiểu `string | string[] | undefined`. page.tsx (dòng 23) khai hẹp lại thành `Record<string, string | undefined>`, nên `parseLocMoiGioi` tin mọi giá trị đều là chuỗi. Gặp `?q=a&q=b`, `sp.q` là mảng, và `(sp.q ?? "").trim()` ném TypeError. Lỗi xảy ra ngay trong PeopleRoute, trước `<RegionError>`, nên hỏng cả trang chứ không chỉ một vùng. Nó trái luật ghi ở đầu tệp: «giá trị lạ bỏ lọc ấy (không lỗi)», và lệch khuôn ở /ops/deals/page.tsx (khai `Record<string, string | string[] | undefined>` và soát `typeof sp.x === "string"`). Các trường khác (source, area, project, contact, person, page) chỉ thoát nhờ `RegExp.test`/tra bảng ép mảng về chuỗi rồi không khớp, không do soát kiểu. Gợi ý: khai đúng kiểu ở page.tsx, chỉ nhận giá trị khi `typeof v === "string"`, giá trị khác thì bỏ lọc ấy.
  lý do vào hợp đồng: AC-2 đòi tham số lạ chỉ bỏ lọc ấy; tham số lặp làm sập cả trang nên trái đúng điều đó.

- **Không chọn được thị trường trong ô lọc Khu: Cascader chỉ cho chọn nút lá**
  file: `app/src/components/ops/people/people-filters.tsx:86`
  severity: medium
  AC: AC-3
  source: bugs
  detail: `cayKhu` (dòng 54) ghi «chọn được cả hai cấp», và AC-3 có lọc theo thị trường (`?area=<mã thị trường>`). Nhưng `ChonCay` dựng `<Cascader>` mà không truyền `selectable`. Mặc định của Cascader là `selectable = "leaf"` (cascader.tsx:734); `isCascaderSelectable` trả false cho mọi nhánh (cascader-lib.tsx:514). Thị trường nào trong `mucLocKhu` cũng có ít nhất một phường con (chỉ sinh từ `theo_phuong`) nên luôn là nhánh. Bấm vào thị trường chỉ mở cấp phường, không gọi `onValueChange`. Hệ quả: người dùng không chọn được lọc thị trường từ giao diện, chỉ tới được khi gõ tay lên URL. Test phía máy chủ (danh-sach-moi-gioi.test.tsx:326, 452) gọi thẳng `danhSachMoiGioi` với mã thị trường nên không bắt được. Sửa: truyền `selectable="any"` hoặc hàm chỉ cho phép nút thị trường và phường vào `<Cascader>` trong `ChonCay`.
  lý do vào hợp đồng: AC-3 đòi lọc được theo một thị trường, nhưng giao diện không cho chọn cấp thị trường.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Mục lọc khu đọc lỗi thì ô chỉ tắt, không báo lỗi, không có Thử lại (lệch luật ReUI 5 và ô dự án ngay cạnh)**
  Người dùng thấy gì: Khi danh sách khu không tải được, ô chọn khu chỉ xám đi, không báo lỗi và không có nút thử lại. Người dùng không biết là lỗi hay chưa có dữ liệu.
  Căn cứ: Nhẹ: không mất hay lộ dữ liệu, người dùng tải lại trang là thử lại được, và các ô lọc khác vẫn dùng bình thường.
  file: `app/src/components/ops/people/people-filters.tsx`
  severity: low
  Đề xuất: known-limits

- **Sheet ?person= biến mất lặng lẽ khi câu đọc hồ sơ lỗi**
  Người dùng thấy gì: Khi mở link xem nhanh một người mà đọc hồ sơ gặp lỗi tạm thời, khung xem nhanh không hiện ra và không có thông báo. Link trông như hỏng hoặc người ấy không tồn tại.
  Căn cứ: Nhẹ: chỉ xảy ra khi có lỗi đọc tạm thời, không mất dữ liệu, và người dùng tải lại trang là mở được lại.
  file: `app/src/components/ops/people/people-content.tsx`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm tính đứng một mình): ca «viewer không thấy bí danh» dò những chuỗi mà trang không bao giờ in ra dưới dạng chữ hiển thị**
  Người dùng thấy gì: Phép kiểm tự động việc vai Người xem không thấy tên và số điện thoại có thể không bắt được trường hợp số hiện dưới dạng chữ có dấu cách. Nếu về sau lộ số, bài kiểm vẫn có thể xanh.
  Căn cứ: Trung bình: sản phẩm hiện chưa lộ gì, chỉ là lưới an toàn yếu, và bổ sung kiểm sau không ảnh hưởng người dùng.
  file: `app/tests/danh-sach-moi-gioi.test.tsx`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
