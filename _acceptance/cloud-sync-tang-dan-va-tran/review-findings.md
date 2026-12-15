## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Lượt tăng dần chỉ soát S16 trên dòng sắp gửi, mà tập token S16 không nằm trong băm từ điển nên không ép lượt trọn khi nó đổi**
  Người dùng thấy gì: Nếu dữ liệu S16 mới nạp làm một dòng đã có trên cloud chứa mã S16, dòng đó có thể nằm trên cloud tới gần 24 giờ rồi lượt đối soát ban đêm mới dọn.
  Căn cứ: Khoảng hở chỉ xảy ra với dòng đã lên cloud từ trước, kéo dài tối đa một ngày rồi tự hết, và lượt đối soát hằng ngày đã được chọn làm mức lệch chấp nhận.
  file: `pipeline/sync-cloud.mjs`
  severity: medium
  Đề xuất: known-limits

- **Lượt tăng dần không có đường tự rơi về lượt trọn sau lỗi quá trần hay chặn xoá; cloud đứng yên tới lượt đối soát 03:00 hôm sau**
  Người dùng thấy gì: Sau một đợt đổi dữ liệu rất lớn giữa ngày, các lượt đồng bộ có thể hỏng liên tục và tin mới không lên cổng Invest cho tới 3 giờ sáng hôm sau, hoặc tới khi có người chạy lượt trọn bằng tay.
  Căn cứ: Dữ liệu trên cloud chỉ cũ chứ không mất hoặc sai, mỗi lượt hỏng đều báo lỗi rõ và có cách chạy lượt trọn bằng tay, nhưng chờ cả ngày làm tin mới chậm lên cổng.
  file: `pipeline/lib/so-bam-cloud.mjs`
  severity: medium
  Đề xuất: known-limits

- **Lỗi ghi cờ sổ hỏng sau khi ghi sổ hỏng bị nuốt im lặng**
  Người dùng thấy gì: Hiếm khi kết nối máy thu đứt đúng lúc đó, hệ thống không ghi lại là sổ đã lệch nên vài dòng trên cloud có thể không đúng cho tới lượt đối soát ban đêm.
  Căn cứ: Điều kiện hiếm, chỗ lệch phần lớn tự lành ở lượt kế và lượt đối soát hằng ngày kéo về đúng, nên không mất dữ liệu.
  file: `pipeline/sync-cloud.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2: fixture viết tay đúng khuôn bên đọc — cheCotNguoiBan chỉ được thử trên dòng JSON soạn tay, không round-trip từ row_to_json của Postgres**
  Người dùng thấy gì: Bài thử tự động cho phần che tên và số người bán chưa chạy trên đúng dạng dữ liệu do cơ sở dữ liệu thật sinh ra, nên có thể bỏ sót một lỗi che sai về sau.
  Căn cứ: Lần đo trên toàn bộ dữ liệu thật đã xác nhận kết quả che đúng, nên rủi ro chỉ là bài thử bắt lỗi chậm hơn khi mã đổi, và bổ sung sau rẻ.
  file: `pipeline/lib/che-nguoi-ban.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4: assertion âm tính một mình không ghim thông điệp — ca S16 chỉ khớp «SYNC FAIL [scan]»**
  Người dùng thấy gì: Bài thử chặn mã S16 có thể vẫn xanh dù lớp chặn S16 bị hỏng, nếu lượt dừng vì một lý do khác cùng giai đoạn.
  Căn cứ: Không ảnh hưởng người dùng hiện tại, chỉ làm bài thử bắt lỗi kém nhạy về sau, và siết lại bài thử rất rẻ.
  file: `pipeline/sync-cloud-tang-dan-pg.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4: chiều đỏ của ca tự trỏ ghim thông điệp bằng nhánh hoặc gần như luôn khớp («asset_nodes»)**
  Người dùng thấy gì: Bài thử kiểm tra lỗi khoá ngoại có thể báo đúng ngay cả khi lượt dừng vì lỗi khác, nên bài thử kém chính xác khi dùng để dò lỗi.
  Căn cứ: Chỉ ảnh hưởng độ nhạy của bài thử, dữ liệu người dùng không bị đụng tới, và siết lại thông điệp rất rẻ.
  file: `pipeline/sync-cloud-tang-dan-pg.test.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
