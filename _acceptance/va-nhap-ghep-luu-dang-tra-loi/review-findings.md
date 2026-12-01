# Review findings: va-nhap-ghep-luu-dang-tra-loi

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **ghi_draft trong tệp --ghi-dang báo true cả khi không ghi nháp (--thu hoặc thẻ vừa có nhãn người)**
  Người dùng thấy gì: Tệp ghi lại dạng trả lời có thể báo đã ghi nháp trong khi thực tế chưa ghi (lượt chạy thử, hoặc thẻ vừa được người gắn nhãn). Nếu ai đếm số nháp từ tệp này thì sẽ ra số cao hơn thật; số trên màn nhãn không bị ảnh hưởng.
  Căn cứ: Nhẹ: chỉ là tệp chẩn đoán phụ, hiện chưa có chỗ nào đọc trường này, không mất hay lộ dữ liệu, và có thể ghi chú để người đọc đừng dùng nó làm số đếm.
  file: `pipeline/label-nhap-ghep.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 — fixture viết tay đúng khuôn bên đọc: chiều đỏ E6 dựng dang-sau.jsonl bằng tay, không đi qua dongGhiDang → --tom**
  Người dùng thấy gì: Kiểm tra tự động cho ca đỏ chỉ chứng minh thước bắt được lỗi do chính test cấy vào, chưa thử đường tạo tệp bằng chứng thật từ đầu đến cuối. Kết quả lần chấm này vẫn đúng vì thước chạy trên tệp thật.
  Căn cứ: Nhẹ: không có kết quả sai nào hiện hữu, người dùng cuối không bị ảnh hưởng, và bổ sung test vòng đầy đủ có thể làm sau với chi phí thấp nếu cần.
  file: `pipeline/scripts/label-nhap-ghep-dang.test.mjs`
  severity: low
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).

