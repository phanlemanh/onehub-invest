# Review findings: chan-tin-anh-len-cloud (vòng 3)

## Trong hợp đồng

Không có finding nào.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Lệnh xoá không lùi được đòi nguyên văn lời Mạnh nhưng không ghi lời ấy ở đâu**
  Người dùng thấy gì: Sau khi dọn ảnh công khai, không còn chỗ nào ghi việc xoá được làm theo lời cho phép nào. Muốn tra lại về sau thì không có gì để đối chiếu.
  Căn cứ: Không lộ hay mất thêm dữ liệu, chỉ thiếu dấu vết kiểm tra; lệnh dọn còn cần lời cho phép riêng trước khi chạy thật nên có thể ghi tay lời ấy lúc đó.
  file: `pipeline/scripts/don-anh-tin-anh.mjs`
  severity: medium
  Đề xuất: known-limits

- **Test mới của pipeline đọc `.github/workflows/ci-test.yml` nhưng tệp ấy không có trong vùng `LOI_PIPELINE`**
  Người dùng thấy gì: Nếu sau này có người gỡ phần dựng cơ sở dữ liệu thử của bước kiểm tự động, lượt chấm trên máy có thể báo bỏ qua thay vì báo đỏ. Người dùng sản phẩm không thấy gì khác.
  Căn cứ: Không chạm dữ liệu người dùng, bước kiểm trên GitHub vẫn bắt được lỗi, và bổ sung sau rất rẻ.
  file: `scripts/suite-neu-doi.mjs`
  severity: low
  Đề xuất: known-limits

- **Sổ giới hạn vẫn ghi may-1, may-2 là `song` dù AC-10 đã sửa cả hai**
  Người dùng thấy gì: Thẻ cho người ký có thể vẫn liệt kê hai lỗi đã sửa như còn tồn tại, làm người ký hiểu sai rủi ro còn lại. Chỉ giới hạn thứ ba là còn đúng.
  Căn cứ: Sản phẩm chạy đúng và không lộ dữ liệu, chỉ sổ ghi chép lệch; người ký đọc kèm ghi chú này là đủ, sửa sổ cũng rất rẻ.
  file: `_acceptance/so-gioi-han.tsv`
  severity: low
  Đề xuất: known-limits

- **Lượt `--tiep` với tên thùng sai nhưng có thật vẫn thoát 0 và không báo lỗi dù không xoá tệp nào**
  Người dùng thấy gì: Nếu chạy tiếp lệnh dọn với tên kho ảnh đặt sai, lệnh báo thành công trong khi ảnh cần xoá vẫn mở được công khai. Người chạy chỉ nhận ra khi để ý số ảnh được báo là không có trong kho.
  Căn cứ: Hậu quả đáng kể vì ảnh đáng lẽ đã gỡ vẫn công khai, nhưng chỉ xảy ra khi cấu hình sai, có bước đối chiếu số lượng bằng mắt, và có thể chạy lại với đúng kho.
  file: `pipeline/scripts/don-anh-tin-anh.mjs`
  severity: low
  Đề xuất: known-limits

- **Sổ giới hạn vẫn ghi may-1 và may-2 là `song` dù mã ở HEAD đã sửa cả hai**
  Người dùng thấy gì: Danh sách giới hạn còn tính hai lỗi đã được sửa, nên ai đọc sẽ tưởng rủi ro nhiều hơn thực tế.
  Căn cứ: Chỉ là ghi chép lệch, không ảnh hưởng người dùng hay dữ liệu, và chỉnh lại rất rẻ.
  file: `_acceptance/so-gioi-han.tsv`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): sổ băm đồng bộ của cửa (c) lệnh dọn không đi qua bộ ghi thật**
  Người dùng thấy gì: Nếu cách ghi sổ đồng bộ đổi sau này, chốt chặn không cho xoá ảnh khi trên cloud còn tin có thể mất tác dụng mà bài kiểm không báo.
  Căn cứ: Hiện chưa gây sai, đã được ghi nhận là giới hạn từ vòng trước, và lệnh xoá còn cần lời cho phép riêng trước khi chạy thật.
  file: `pipeline/tests/tin-anh-len-cloud.itest.mjs`
  severity: medium
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Không có.

⚠ Cụm ngoài vùng phủ: 3/6 lỗi rơi vào file không bộ đo nào phủ (scripts/suite-neu-doi.mjs, _acceptance/so-gioi-han.tsv) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
