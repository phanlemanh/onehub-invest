# Review findings: danh-sach-moi-gioi (round 4)

## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **?page= quá lớn làm câu danh sách lỗi thay vì về trang 1 (thiếu chặn ở ranh giới)**
  Người dùng thấy gì: Nếu ai đó gõ số trang cực lớn lên địa chỉ, vùng danh sách báo lỗi và bấm «Thử lại» vẫn lỗi mãi; phải bỏ tham số trang mới xem lại được.
  Căn cứ: Chỉ xảy ra khi tự gõ số trang phi thực tế vào địa chỉ, không mất dữ liệu, người dùng tự gỡ bằng cách bỏ tham số trang, sửa sau rẻ.
  file: `app/src/lib/ops/people-loc.ts`
  severity: medium
  Đề xuất: known-limits

- **Nhãn/khái niệm mới «Chưa biết khu» (area=unknown) chưa có mục từ vựng trong CONTEXT.md**
  Người dùng thấy gì: Nhãn «Chưa biết khu» hiện trên bộ lọc nhưng chưa có mục giải thích riêng trong bảng từ vựng, nên người đọc tài liệu có thể hiểu mỗi nơi một kiểu.
  Căn cứ: Chỉ là thiếu một dòng tài liệu, không ảnh hưởng người dùng trên màn và thêm sau rất rẻ.
  file: `CONTEXT.md`
  severity: low
  Đề xuất: known-limits

- **?page= rất lớn làm vùng danh sách báo lỗi thay vì về trang 1 (lùi so với đường cũ)**
  Người dùng thấy gì: Gõ số trang cực lớn vào địa chỉ khiến danh sách báo lỗi và nút «Thử lại» không cứu được, trong khi bản cũ tự về trang 1.
  Căn cứ: Hiếm gặp, không mất dữ liệu, người dùng tự gỡ bằng cách bỏ tham số trang, sửa sau rẻ.
  file: `app/src/lib/ops/people-loc.ts`
  severity: low
  Đề xuất: known-limits

- **DBN-DC quét tên nguồn trên trang danh sách vẫn đạt khi vùng danh sách NG3 lỗi**
  Người dùng thấy gì: Phép kiểm tên nguồn thật không lọt ra trang có thể báo đạt dù bảng danh sách lỗi và trống, nên có lúc không kiểm được gì.
  Căn cứ: Người dùng không thấy gì sai, chỉ làm lưới an toàn kiểm thử yếu đi trong ca lỗi hiếm, bổ sung một phép kiểm là rẻ.
  file: `app/tests/danh-ba-nguoi-doi-chieu.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3: «chưa biết» đếm cả hàng (>= 2), không kiểm từng ô Khu chính và Dự án chính**
  Người dùng thấy gì: Nếu ô khu chính hoặc dự án chính hiển thị sai cho người thiếu thông tin, phép kiểm hiện tại có thể không phát hiện.
  Căn cứ: Màn hình hiện không sai, chỉ là lưới kiểm thử lỏng, người dùng không bị ảnh hưởng, siết lại sau rẻ.
  file: `app/tests/danh-sach-moi-gioi.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3: lời giải điểm chỉ kiểm có «hoạt động <chữ số>», «liên hệ <chữ số>», không đối chiếu với potential_evidence**
  Người dùng thấy gì: Lời giải thích điểm tiềm năng có thể in nhầm nhãn hoặc số mà phép kiểm vẫn không phát hiện.
  Căn cứ: Chưa có bằng chứng lời giải sai trên màn, ảnh hưởng nhẹ và chỉ là lưới kiểm thử, siết sau rẻ.
  file: `app/tests/danh-sach-moi-gioi.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4: dò tên nguồn trên HTML trang chỉ có vế âm, không đối chứng rằng HTML thật có hàng danh sách**
  Người dùng thấy gì: Phép kiểm tên nguồn không lộ có thể xanh dù trang không có hàng nào để quét.
  Căn cứ: Không ảnh hưởng người dùng trực tiếp, chỉ làm lưới kiểm thử yếu, bổ sung phép đối chứng rẻ.
  file: `app/tests/danh-ba-nguoi-doi-chieu.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4: «people-loc.ts phải chỉ đọc» là doesNotMatch trên mã nguồn, không có đối chứng dương**
  Người dùng thấy gì: Phép kiểm chỉ đọc quét chữ trong mã nên một lệnh ghi đi đường vòng có thể lọt, dù hiện chưa có lệnh ghi nào.
  Căn cứ: Không có hậu quả thấy được cho người dùng, màn chỉ đọc và đã được rào ở chỗ khác, nên chi phí siết không đáng.
  file: `app/tests/danh-sach-moi-gioi.test.tsx`
  severity: low
  Đề xuất: wont-fix

⚠ Cụm ngoài vùng phủ: 2/8 lỗi rơi vào file không bộ đo nào phủ (app/tests/danh-ba-nguoi-doi-chieu.test.tsx) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
