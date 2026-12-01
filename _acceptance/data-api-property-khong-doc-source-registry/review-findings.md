# Review findings: data-api-property-khong-doc-source-registry (round 1)

## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **E6 expected không khớp đầu ra của pham-vi.mjs: ô cấy tệp khác, thông điệp ghim không bao giờ được in**
  Người dùng thấy gì: Người chấm đọc hồ sơ nghiệm thu sẽ không thấy đúng dòng thông báo mà hồ sơ đã hứa, dù phép kiểm phạm vi vẫn chạy và cho kết quả đúng. Người dùng cuối của API không bị ảnh hưởng.
  Căn cứ: Chỉ làm hồ sơ chấm khó đối chiếu, không ảnh hưởng dữ liệu hay người dùng, và có thể chỉnh lại câu chữ bất cứ lúc nào với chi phí rất thấp.
  file: `_acceptance/data-api-property-khong-doc-source-registry/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Chú thích khoá config ghi sai mã eval của hồ sơ**
  Người dùng thấy gì: Ghi chú trong tệp cấu hình nghiệm thu gán nhầm số thứ tự bài kiểm, nên người tra cứu có thể mở nhầm bài. Chạy kiểm và người dùng cuối không bị ảnh hưởng.
  Căn cứ: Chỉ là chú thích sai nhãn, không làm hỏng lượt chạy hay dữ liệu nào, nên chấp nhận và ghi vết là đủ.
  file: `_acceptance/config.yaml`
  severity: low
  Đề xuất: wont-fix

- **E6 yêu cầu chiều đỏ với pipeline/sync-cloud.mjs, nhưng pham-vi.mjs cấy data-api/src/app.ts và không in thông điệp ghim**
  Người dùng thấy gì: Bài kiểm phạm vi thử bằng một tệp khác với tệp hồ sơ nêu, nên bằng chứng không chứa dòng thông báo như đã hứa. Chức năng thật không đổi và người dùng không thấy gì.
  Căn cứ: Hai tệp thử đều cho cùng kết luận, nên hậu quả chỉ là hồ sơ chưa khớp chữ, không mất hay lộ dữ liệu.
  file: `_acceptance/data-api-property-khong-doc-source-registry/probes/pham-vi.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (thông điệp ghim lệch): chiều đỏ eval E6 hứa cấy pipeline/sync-cloud.mjs, nhưng probe cấy data-api/src/app.ts**
  Người dùng thấy gì: Hồ sơ nghiệm thu nêu một tệp thử, còn bài kiểm thật dùng tệp khác, nên người đối chiếu thấy hai bên không khớp. Người dùng cuối không bị ảnh hưởng.
  Căn cứ: Rủi ro thấp vì hai lần thử tương đương về kết quả, và chỉnh lại sau rất rẻ.
  file: `_acceptance/data-api-property-khong-doc-source-registry/evals.yaml`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
