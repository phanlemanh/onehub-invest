# Review findings: phieu-doc-lap-theo-gia-tri (round 2)

## Trong hợp đồng

Không có finding.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Mã toà luật dạng số trùng chữ cố định của bộ dựng lời nhắc nên phiếu bị loại oan và ghi sai lý do**
  Người dùng thấy gì: Với tin ghi «tòa 1» ở nhóm chưa rõ thuộc dự án nào, hệ thống sẽ không tự ghi tạm mà đẩy tin lên thẻ chờ người duyệt, và lý do ghi kèm là sai. Không có dữ liệu nào bị ghi sai, chỉ là người duyệt phải làm thêm vài tin.
  Căn cứ: Hậu quả nhẹ: tin vẫn được giữ và đưa lên thẻ cho người duyệt, không mất hay ghi sai dữ liệu, chỉ thêm việc tay cho một nhóm tin hẹp; sửa sau vẫn rẻ.
  file: `agent/src/enrich/ghi-tam/doc-lap.ts`
  severity: low
  Đề xuất: known-limits

- **run.ts tự chép lại cách cắt chữ tin (text.slice(0, 500)) của buildEnrichInput thay vì dùng chung một hằng hay hàm (r1)**
  Người dùng thấy gì: Nếu sau này ai đổi độ dài đoạn chữ tin đưa cho model mà quên sửa chỗ kiểm, cửa tự ghi tạm sẽ lặng lẽ đóng lại và các đề xuất đều đi vào thẻ chờ người duyệt. Hiện nay chưa xảy ra.
  Căn cứ: Hậu quả nhẹ: nếu lệch thì chỉ chậm ghi tự động, không ghi sai dữ liệu, và sửa sau rẻ khi có người đụng tới đoạn này.
  file: `agent/src/enrich/run.ts`
  severity: low
  Đề xuất: known-limits

- **Value check flags rule values that are only in the listing text when they also appear in the fixed context template, such as areaHint 'Quận 7' or '1' in the candidates line (r1 · tệp đã đổi)**
  Người dùng thấy gì: Một số ít tin có mã toà là số đơn giản (như 1 hay 7) có thể bị coi nhầm là không độc lập và chuyển sang thẻ chờ duyệt, kèm lý do ghi chưa đúng. Không có dữ liệu nào bị ghi sai.
  Căn cứ: An toàn: tin chỉ bị chuyển cho người duyệt thay vì tự ghi, người dùng không mất gì, và số đo thật hiện là 0 ca nên chưa đáng sửa ngay.
  file: `agent/src/enrich/ghi-tam/doc-lap.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm tính một mình): bộ quét import của AC-7 vẫn xanh khi không bắt được import nào (r1)**
  Người dùng thấy gì: Bộ kiểm tra bảo đảm test không mượn danh sách nhãn từ mã nguồn có thể báo xanh dù không soi được, nếu sau này ai viết import theo kiểu khác. Người dùng cuối không thấy ảnh hưởng nào.
  Căn cứ: Chỉ là độ tin cậy của công cụ kiểm tra nội bộ, hiện kết quả đúng, và gia cố sau rất rẻ khi có người sửa tệp test.
  file: `_acceptance/phieu-doc-lap-theo-gia-tri/probes/dot-bien.mjs`
  severity: medium
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
