# Review findings: lop-bai-dang-chung (round 6)

## Trong hợp đồng

- **E10, E11 đỏ: do-lan-dang đòi cả album cho tin GT9 đúc từ bài chỉ có ảnh, báo thiếu 24 ảnh ở nơi transform**
  AC: AC-8
  file: `pipeline/do-lan-dang.mjs:47`
  severity: high
  source: measurement
  detail: Lượt tay-r6-E10-20261209T112013Z và tay-r6-E11-20261209T112423Z thoát 1: do-lan-dang báo nơi transform 11995 tin S03, thừa 0, thiếu 24, post_id đầu cb90c345bf7cfcb7ffe8f1a66d4ebe9a; đọc ảnh và gắn nhãn lệch 0. Chẩn đoán chỉ đọc (evidence/E10-chan-doan-r6.txt): bài đầu thuộc album 8 bài đều chỉ có ảnh, lớp dựng một lần đăng không có bài chữ (chu_ref null, lan_id là một bài ảnh); bốn tin S03 mỗi tin post_ids chỉ một bài ảnh của album — tin GT9 đúc từ bài chỉ có ảnh, đã vào main và DB máy thu sau vòng 5. soLechTransform lấy ảnh mong đợi bằng kq.lan.get(id) cho mọi post_id, không lọc chu_ref, trong khi transform-media chỉ ghép ảnh vào bài chữ. Mới soi 1/24 ảnh thiếu.
  rationale: AC-8 hứa ba nơi đọc cùng một lớp lần đăng; thước báo lệch transform trên dữ liệu thật, và cách tính E trái chú thích của chính hàm — sửa thước hay chốt luật cho tin GT9 là việc của bên làm, người chấm không đổi thước.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **pipeline/CLAUDE.md chưa cập nhật cho lớp lần đăng: hai dòng ghi sai luật, thiếu lệnh đo mới**
  Người dùng thấy gì: Tài liệu hướng dẫn của module vẫn mô tả cách ghép ảnh cũ và chưa nhắc lệnh đo mới. Người hay agent đọc tài liệu có thể hiểu sai cách hệ thống đang ghép ảnh vào tin.
  Căn cứ: Chỉ làm sai lệch người đọc tài liệu, không ảnh hưởng dữ liệu hay màn hình của người dùng, và sửa lại sau chỉ tốn vài dòng chữ.
  file: `pipeline/CLAUDE.md`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2: fixture album_meta viết tay đúng khuôn bên đọc, không đi qua bộ nạp GT0**
  Người dùng thấy gì: Một phép thử về cách đếm ảnh cùng album dùng dữ liệu tự viết, nên nếu cách nguồn ghi mã album đổi thì phép thử này vẫn báo xanh dù số đếm có thể sai.
  Căn cứ: Chỉ làm một phép thử kém nhạy, các phép thử khác đã dùng dữ liệu thật; không làm mất hay lộ dữ liệu và bổ sung sau rất rẻ.
  file: `pipeline/tests/do-lan-dang.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3: probe E11 chỉ kiểm có chuỗi «chưa đủ mẫu» hoặc «Wilson 95%», không kiểm quan hệ với số thẻ n**
  Người dùng thấy gì: Bước kiểm báo cáo số trước và sau chỉ xem có in một trong hai dạng kết quả, chưa kiểm in đúng dạng theo số thẻ. Nếu ngưỡng 30 thẻ bị đảo, báo cáo có thể in sai kiểu mà vẫn qua.
  Căn cứ: Chỉ ảnh hưởng cách đọc con số trong báo cáo nội bộ, không mất dữ liệu, và có thể vá sau với chi phí thấp.
  file: `_acceptance/lop-bai-dang-chung/probes/so-truoc-sau.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4: «0 lần gọi ganBaiAnh» là assert âm đứng một mình, không có đối chứng dương**
  Người dùng thấy gì: Bước kiểm xác nhận bộ biến đổi ảnh không còn dùng cách ghép cũ chỉ đếm chữ trong mã, nên có thể báo đạt dù mã vẫn dùng cách ghép cũ qua đường khác.
  Căn cứ: Không ảnh hưởng người dùng trực tiếp, kết quả ghép ảnh thực tế vẫn được so riêng, và vá lại rẻ.
  file: `_acceptance/lop-bai-dang-chung/probes/ba-noi-truoc-sau.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 6: seed E9 lặng lẽ rơi về collector/dist của checkout chính ở đường dẫn cố định**
  Người dùng thấy gì: Khi chấm màn gắn nhãn, dữ liệu thử có thể được dựng bằng bản bộ ghi của thư mục chính thay vì bản đang kiểm mà không báo ra. Kết luận chấm có thể dựa trên bản mã khác bản đang xét.
  Căn cứ: Chỉ xảy ra ở môi trường chấm nội bộ, không chạm dữ liệu thật hay người dùng; thường hai bản giống nhau nên rủi ro thấp và sửa sau rẻ.
  file: `pipeline/scripts/gt2-ui-seed.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/5 lỗi rơi vào file không bộ đo nào phủ (_acceptance/lop-bai-dang-chung/probes/so-truoc-sau.sh, _acceptance/lop-bai-dang-chung/probes/ba-noi-truoc-sau.sh) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
