# Review findings: s01-bat-gia-khoi-dat-phong (vòng 8)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **DATA-CONTRACT tự mâu thuẫn về số phiên bản: đầu tệp vẫn ghi «Số cao nhất đã khai: 16» và «S17 lấy số kế tiếp sau 16» trong khi diff đã dùng 17 cho S01**
  Người dùng thấy gì: Tài liệu giao kèo dữ liệu nói hai điều khác nhau về số phiên bản mới nhất. Người làm bộ thu kế tiếp có thể lấy trùng số đã dùng, và bước nạp không tự chặn được.
  Căn cứ: Hiện chưa mất hay lộ dữ liệu nào và sửa rất rẻ, nhưng cần được ghi nhớ để sửa trước khi có bộ thu khác lấy số mới.
  file: `collector/docs/DATA-CONTRACT.md`
  severity: medium
  Đề xuất: known-limits

- **evals.yaml không khai fixture và cay-tam.mjs trong `paths` của eval nào, nên đổi chúng sau khi chấm không làm bằng chứng cũ**
  Người dùng thấy gì: Nếu sau khi ký có người đổi dữ liệu mẫu hay cách đếm bài kiểm, hệ thống không tự đòi chấm lại. Kết quả đã ký có thể không còn đúng mà không ai biết.
  Căn cứ: Người dùng cuối không bị ảnh hưởng và không lộ dữ liệu; rủi ro chỉ là niềm tin vào bằng chứng cũ, sửa rẻ khi mở lại hồ sơ.
  file: `_acceptance/s01-bat-gia-khoi-dat-phong/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Chú thích executor s01_gia_* trong config.yaml còn số của vòng cũ, lệch với evals.yaml và các probe**
  Người dùng thấy gì: Ghi chú kèm các phép đo còn nêu số bài kiểm của vòng cũ, nên người đọc có thể tưởng kết quả bị lệch.
  Căn cứ: Không ảnh hưởng bộ thu hay dữ liệu, chỉ gây nhầm khi đọc, sửa rất rẻ.
  file: `_acceptance/config.yaml`
  severity: low
  Đề xuất: known-limits

- **chay-eval.sh bỏ qua mã thoát của bước ghi sổ: ghi run-log.jsonl hỏng mà vẫn in __EXIT=0 và thoát 0**
  Người dùng thấy gì: Nếu việc ghi sổ lượt kiểm bị hỏng, công cụ vẫn báo thành công, nên có thể thiếu dấu vết cho một lượt kiểm.
  Căn cứ: Chỉ chạm sổ bằng chứng, hiếm khi xảy ra, không mất dữ liệu người dùng và chạy lại được.
  file: `_acceptance/s01-bat-gia-khoi-dat-phong/probes/chay-eval.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): lớp «thân báo lỗi không có data.node.pdpPresentation.bookIt» chỉ thử hai mức nông nhất**
  Người dùng thấy gì: Bài kiểm chỉ thử hai dạng trả lời báo lỗi. Nếu sau này ai sửa sai phần này, căn gặp lỗi có thể bị coi là đã thu xong và không được thu lại mà bài kiểm vẫn báo đạt.
  Căn cứ: Hành vi hiện tại chưa được chỉ ra là sai; đây là lưới bảo vệ còn mỏng, bổ sung rẻ nhưng làm sau được.
  file: `collector/src/test/s01-bat-gia-khoi-dat-phong.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (assert có mặt thay cho quan hệ): khẳng định «khớp đúng một URL» nhưng `phanLoai` chỉ lấy URL khớp đầu tiên**
  Người dùng thấy gì: Nếu sau này bộ thu bị sửa cho nhận nhầm phản hồi khác của trang, giá có thể mất lại mà bài kiểm vẫn báo đạt.
  Căn cứ: Hiện giá vẫn được đọc đúng theo hợp đồng và số đo sau triển khai sẽ cho thấy nếu mất giá; siết bài kiểm làm sau được.
  file: `collector/src/test/s01-bat-gia-khoi-dat-phong.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (đồ giả viết tay che bên đọc): ca «không tới» tự hết giờ sau 5 ms, bỏ qua `timeout` mà bộ thu truyền vào**
  Người dùng thấy gì: Bài kiểm không giữ chặt thời hạn chờ tối đa của mỗi trang. Nếu sau này ai nới nó lên, lượt thu sẽ chậm hơn mà bài kiểm vẫn báo đạt.
  Căn cứ: Hậu quả nhẹ, chỉ làm lượt thu chậm khi phản hồi không tới, không mất hay lộ dữ liệu, sửa rẻ.
  file: `collector/src/test/s01-bat-gia-khoi-dat-phong.test.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): «cùng một lần nạp» khai cho bốn khoá, ca nạp lại theo cửa sổ chỉ đo hai khoá**
  Người dùng thấy gì: Bài kiểm chưa bảo đảm giá và đường dẫn trang của một căn luôn đến từ cùng một lần tải. Nếu sau này bị sửa sai, giá có thể bị ghi kèm ngày ở của lần tải khác.
  Căn cứ: Mã hiện tại chưa được chỉ ra là sai; đây là thiếu độ phủ bài kiểm, bổ sung rẻ và làm sau được.
  file: `collector/src/test/s01-bat-gia-khoi-dat-phong.test.ts`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 3/8 lỗi rơi vào file không bộ đo nào phủ (_acceptance/s01-bat-gia-khoi-dat-phong/evals.yaml, _acceptance/config.yaml, _acceptance/s01-bat-gia-khoi-dat-phong/probes/chay-eval.sh) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
