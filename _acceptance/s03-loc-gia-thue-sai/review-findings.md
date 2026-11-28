# Review findings: s03-loc-gia-thue-sai (round 2)

## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hàm của transform-zalo mặc định không cùng một luật, nên thước SV1 và chấm PL9 không còn đo đúng đường S03 đang chạy**
  Người dùng thấy gì: Hai công cụ đo chất lượng đọc tin (bộ kiểm đọc tin và phép chấm độ chính xác của bộ đọc) có thể đang chấm theo bộ luật giá cũ chứ không phải bộ luật đang chạy thật. Tin rao trên cổng không bị ảnh hưởng, nhưng con số đo chất lượng có thể lệch so với thực tế.
  Căn cứ: Chỉ làm số đo nội bộ có thể không phản ánh đúng luật mới, không làm mất hay sai dữ liệu người dùng, và sửa sau không tốn kém vì không đụng tới tin đã lên cổng.
  file: `pipeline/transform-zalo.mjs`
  severity: medium
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Không có.

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
