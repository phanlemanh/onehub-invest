# Review findings: tong-hop-theo-nguoi (round 1)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Test thuần AC-9 (tong-hop-nguoi-doi-chieu.test.mjs) không được nối vào eval, executor hay suite nào**
  Người dùng thấy gì: Một bộ kiểm phụ cho phép đối chiếu số liệu theo người không tự chạy ở đâu cả. Nếu sau này ai đó nới ngưỡng hay làm thước đo mù đi, sẽ không có gì báo đỏ sớm. Phép đối chiếu chính vẫn chạy được bằng lệnh riêng.
  Căn cứ: Số liệu người dùng thấy không sai ngay; chỉ mất một lớp báo động sớm khi có người sửa nhầm sau này, và nối thêm lúc nào cũng được.
  file: `pipeline/tests/tong-hop-nguoi-doi-chieu.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Đổi main() của refresh-bait-gap làm hỏng ca DBM-AC-6 đang có (executor dbv_db): regex thay khối main không còn khớp**
  Người dùng thấy gì: Một bài kiểm của tính năng danh bạ toà/căn sẽ báo đỏ dù tính năng thật không hỏng, vì cách bài kiểm tìm đoạn mã của job đêm đã lệch sau khi job được sửa. Việc này có thể làm kẹt cổng của tính năng kia.
  Căn cứ: Không ảnh hưởng dữ liệu hay màn hình người dùng, nhưng làm đỏ một cổng đang có nên cần được sửa trong việc riêng của tính năng kia.
  file: `pipeline/scripts/danh-ba-vat-the.itest.mjs`
  severity: medium
  Đề xuất: new-contract

- **Test thuần tong-hop-nguoi-doi-chieu.test.mjs không thuộc suite hay eval nào nên không bao giờ chạy tự động**
  Người dùng thấy gì: Bộ kiểm phụ của phép đối chiếu số liệu theo người không bao giờ chạy tự động, nên các sửa nhầm về ngưỡng hay cờ lệnh có thể lọt mà không ai thấy. Số liệu hiện tại không bị sai vì thế.
  Căn cứ: Chỉ là thiếu một lớp bảo vệ sau này, không mất hay lộ dữ liệu, và bổ sung sau rẻ.
  file: `pipeline/tests/tong-hop-nguoi-doi-chieu.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm tính có đối chứng đặt sai chỗ): «khoá tư vấn đang giữ» ở lượt hai thực ra do lượt một giữ, không đo khoá của lượt bị lỗi**
  Người dùng thấy gì: Bài kiểm việc khoá khi tổng hợp số liệu theo người chưa đủ chặt: nếu sau này ai đó đặt khoá sai chỗ thì bài kiểm vẫn xanh, và hai lần chạy chồng nhau có thể đọc thấy số lẫn lộn. Hiện chưa có bằng chứng lỗi thật.
  Căn cứ: Rủi ro chỉ xuất hiện nếu có sửa sai trong tương lai, tự hết khi chạy lại, và làm bài kiểm chặt hơn sau này không tốn nhiều.
  file: `pipeline/tests/tong-hop-nguoi.itest.mjs`
  severity: medium
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 3/4 lỗi rơi vào file không bộ đo nào phủ (pipeline/tests/tong-hop-nguoi-doi-chieu.test.mjs, pipeline/scripts/danh-ba-vat-the.itest.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
