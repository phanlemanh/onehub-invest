# Review findings: trang-tin-nhieu-ten-quet-toan-bang (round 1)

## Trong hợp đồng

- **Hình dạng 4 (một chiều) / 3: sellerName chỉ được kiểm ở nhánh nhiều tên, nhánh còn lại không so với định nghĩa gốc**
  AC: AC-2
  file: `app/tests/trang-tin-nhieu-ten.test.tsx:92`
  severity: low
  source: measurement
  detail: Điều kiện lỗi là `x.sellerManyNames !== mong || (mong && x.sellerName !== null)`. Nó chỉ đòi sellerName bằng null khi tài khoản có nhiều tên. Với ô một tên, không mã và tên «unknown» (mong = false), sellerName không được so với seller_name thật hay quy tắc ở offers-public.ts:137 (`r.many_names || mangDinhDanh(...) ? null : ten`). Nếu thay đổi làm sellerName về null cho mọi tin, hoặc trả tên sai, cả 8 ô của E2 vẫn xanh. Vậy câu trong evals.yaml E2 «sellerManyNames và sellerName bằng định nghĩa gốc» chỉ được đo một nửa. E2b khớp sâu với cây nền 8061db367 có thể bù chỗ này, nhưng riêng phép E2 không đo được lời nó hứa.
  rationale: AC-2 đòi sellerManyNames và sellerName của mọi phần tử bằng định nghĩa gốc ở cả 8 ô; phép kiểm chỉ so sellerName ở nhánh nhiều tên nên chưa đo đủ lời AC.

- **Hình dạng 5: tuyên quét mọi chỗ sinh nhieu_ten nhưng bộ dò chỉ bắt vài dạng chữ cụ thể**
  AC: AC-4
  file: `_acceptance/trang-tin-nhieu-ten-quet-toan-bang/probes/pham-vi.mjs:384`
  severity: low
  source: measurement
  detail: khongThuHep chỉ bắt ba dạng: `nhieuTen()` rỗng, hằng NHIEU_TEN, và `nhieuTen("...")` với đối số là chuỗi trong nháy kép. Câu HAVING count(DISTINCT seller_name) bị bỏ qua hẳn ở mọi tệp có hàm mẫu (`if (!mau && ...)`). Vì vậy các lời gọi `nhieuTen(bien)`, `` nhieuTen(`...`) `` hay `nhieuTen('...')` không lọt vào regex nào, và một câu gom toàn bảng viết lại tay trong chính offers-public.ts cũng không bị bắt. Ba ô cấy chiều đỏ (pha-db, pha-trong, pha-tep-khac) chỉ thử đúng các dạng mà regex đã phủ. Không có bảng liệt kê viết trước mọi dạng lời gọi, nên dòng «<k> nơi sinh nhieu_ten ... đều thu hẹp» của E4 rộng hơn những gì phép đo kiểm được.
  rationale: AC-4(a) đòi mọi chỗ sinh nhieu_ten hay HAVING count(DISTINCT seller_name) đều có điều kiện thu hẹp; bộ dò bỏ sót nhiều dạng nên không đo đủ AC này.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hồ sơ PB22 đang mở nhưng chưa có việc nào trong lo-trinh.json, nên LO-TRINH.html sinh lại có thêm một chỗ «Cần sửa trong kế hoạch» (60 lên 61)**
  Người dùng thấy gì: Trang lộ trình nội bộ hiện thêm một mục «cần sửa» vì việc sửa sự cố chưa được ghi vào kế hoạch. Người dùng cuối không bị ảnh hưởng.
  Căn cứ: Chỉ là sổ sách kế hoạch nội bộ, không ảnh hưởng người dùng hay dữ liệu, và thêm hàng vào kế hoạch sau rất rẻ.
  file: `LO-TRINH.html`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
