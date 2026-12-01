## Trong hợp đồng

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Cột ai_calls.loi nhận giá trị ngoài quy ước «tên lớp lỗi» của 052 và ai-call-log.ts**
  Người dùng thấy gì: Trên màn theo dõi lời gọi AI, cột lỗi của nháp nhãn ghép dùng nhãn kiểu khác với các lời gọi khác, nên ai lọc hoặc gom theo lỗi sẽ thấy hai kiểu nhãn lẫn nhau. Số đếm lỗi vẫn đúng.
  Căn cứ: Hậu quả nhẹ, chỉ gây rối mắt khi lọc, không mất hay lộ dữ liệu, và sửa sau rất rẻ.
  file: `pipeline/label-nhap-ghep.mjs`
  severity: low
  Đề xuất: known-limits

- **Script hồi quy E8 lặng lẽ cho qua khi git diff hỏng (mất sha gốc, clone nông)**
  Người dùng thấy gì: Phép kiểm xem test cũ có bị xoá dòng hay không có thể báo đạt mà thực ra không so sánh gì khi máy chấm thiếu lịch sử git. Người dùng cuối không bị ảnh hưởng, nhưng một thay đổi làm mất test cũ có thể lọt qua.
  Căn cứ: Chỉ ảnh hưởng độ tin cậy của khâu chấm trong tình huống hiếm, không đụng dữ liệu người dùng, và sửa rất rẻ.
  file: `pipeline/scripts/label-nhap-ghep-hoi-quy.sh`
  severity: medium
  Đề xuất: known-limits

- **Thước E6 (--kiem) sẽ đỏ trên main sau khi squash-merge: sha đo không còn là tổ tiên của HEAD**
  Người dùng thấy gì: Sau khi gộp vào nhánh chính, phép kiểm bằng chứng chẩn đoán có thể báo đỏ dù bằng chứng không đổi, làm người chấm lại tưởng có lỗi. Người dùng cuối không thấy gì.
  Căn cứ: Chỉ gây báo đỏ giả ở khâu chấm lại, không mất dữ liệu, người chấm tự nhận ra được và sửa sau không đắt.
  file: `pipeline/scripts/label-nhap-ghep-chan-doan.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): chiều đỏ E6 tự viết dang-sau.jsonl theo khuôn của kiem(), không đi qua nhapLat --ghi-dang → --tom**
  Người dùng thấy gì: Nếu sau này cách ghi tệp bằng chứng đổi khuôn, phép kiểm vẫn có thể báo xanh dù hai bên đã lệch nhau. Tính năng nháp nhãn cho người dùng không bị ảnh hưởng.
  Căn cứ: Rủi ro chỉ nằm ở khâu kiểm tra nội bộ, không ảnh hưởng người dùng, và có thể bổ sung ca test sau với chi phí thấp.
  file: `pipeline/scripts/label-nhap-ghep-dang.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (assert chuỗi/số có mặt trong khi lời hứa là quan hệ trước→sau): --kiem chỉ đối chiếu cột «Sau», cột «Trước» và dang-truoc.jsonl không được đo**
  Người dùng thấy gì: Con số «trước khi sửa» trong báo cáo chẩn đoán là số chép tay, máy không tự kiểm lại được. Hiện số khớp nên người ký không bị đưa thông tin sai.
  Căn cứ: Số hiện đúng, chỉ là chưa có máy kiểm lại phần trước, không ảnh hưởng người dùng và thêm kiểm sau này không đắt.
  file: `pipeline/scripts/label-nhap-ghep-chan-doan.mjs`
  severity: low
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).

