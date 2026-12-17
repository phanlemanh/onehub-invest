# Review findings: gia-tot-cap-toa (round 4)

## Trong hợp đồng

Không có finding.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Cột hạng/nhóm của lưới vẫn ghi phường cho hàng cấp toà và phân khu (lần sửa AC-6 chưa phủ) (r3)**
  Người dùng thấy gì: Trên danh sách căn theo toà hay phân khu, cột nhóm so sánh vẫn ghi tên phường và dòng lý do vẫn đọc «trong phường», dù giá thực ra được so trong toà hay phân khu. Số liệu và hạng đúng, chỉ có chữ nhãn dễ làm người xem hiểu sai phạm vi so sánh.
  Căn cứ: Chỉ sai chữ nhãn ở một cột, không mất hay lộ dữ liệu, trang một căn bên trong vẫn nói đúng; sửa sau không tốn nhiều và người dùng không bị thiệt hại về tiền hay dữ liệu.
  file: `app/src/components/ops/deals-cells.tsx`
  severity: medium
  Đề xuất: known-limits

- **Lỗi DB khi đọc tên toà/phân khu nằm ngoài RegionError: cả trang lỗi thay vì khối lỗi có Thử lại (r2)**
  Người dùng thấy gì: Khi cơ sở dữ liệu gặp sự cố thoáng qua, cả trang danh sách căn theo toà báo lỗi thay vì chỉ một khối lỗi có nút Thử lại. Người dùng tải lại trang là xem được.
  Căn cứ: Chỉ xảy ra khi hạ tầng trục trặc, không mất hay sai dữ liệu, và tải lại trang là khắc phục được.
  file: `app/src/app/ops/deals/page.tsx`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 — assertion âm tính một mình: đột biến «chia nhóm theo tầng» (CG11-AC-3) không ghim thông điệp hay mã tin (r2)**
  Người dùng thấy gì: Phép kiểm xác nhận tầng không làm đổi nhóm so sánh còn lỏng. Nếu có lệch khác trong nhóm thì ca vẫn xanh, nhưng người dùng không thấy gì khác đi.
  Căn cứ: Chỉ là phép kiểm chưa chặt, không ảnh hưởng số liệu người dùng thấy, sửa sau vẫn rẻ.
  file: `pipeline/scripts/gia-tot-toa.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 — fixture viết tay đúng khuôn bên đọc: bảng offer_price_rank_toa ba cột và dòng hạng chèn tay cho ô building_ranked (CG11-AC-5) (r2)**
  Người dùng thấy gì: Ca kiểm số «có hạng cấp toà» dùng dữ liệu mẫu viết tay nên chưa chứng minh riêng nó khớp dòng do bộ chấm thật tạo ra. Con số thật chỉ được kiểm khi đo trên máy thu.
  Căn cứ: Vòng ghi rồi đọc trên dữ liệu thật đã được kiểm ở bước đo máy thu, nên rủi ro con số sai trên màn thấp.
  file: `pipeline/tests/so-moc-s03.itest.mjs`
  severity: low
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
