# Review findings: hien-toa-phan-khu-nguyen-van (round 5)

## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Bước ghi PL37 thiếu khoá tư vấn và trần thời gian mà hai bước cùng chuỗi (PL20, PL36) đều có**
  Người dùng thấy gì: Nếu một lượt chạy đêm bị chậm, nó có thể giữ khoá trên bảng tin rao quá lâu và làm các bước khác như đồng bộ lên cloud phải đứng chờ. Hai lượt nạp chạy chồng nhau cũng có thể ghi đè lẫn nhau.
  Căn cứ: Chỉ xảy ra khi lượt chạy đêm bị chậm hoặc chạy chồng, không làm sai dữ liệu hiện có và tự hết khi lượt kết thúc; sửa sớm rẻ vì đã có mẫu ở hai bước bên cạnh.
  file: `pipeline/lib/nguyen-van-theo-tin-ghi.mjs`
  severity: medium
  Đề xuất: new-contract

- **Bước chạy đêm không dò migration 159 trước khi ghi, khác mẫu CHUA-AP của các bước bên cạnh**
  Người dùng thấy gì: Nếu mã lên trước khi cấu trúc dữ liệu được áp lên máy thu, mỗi đêm log sẽ in một cảnh báo lỗi giả thay vì dòng báo chưa áp. Dữ liệu không bị hỏng.
  Căn cứ: Chỉ gây nhiễu log trong khoảng giữa lúc gộp mã và lúc áp, không mất hay lộ dữ liệu, và hết hẳn sau khi áp.
  file: `pipeline/transform-zalo.mjs`
  severity: low
  Đề xuất: known-limits

- **Số đếm che tên nguồn của sync bỏ sót hai cột mới đưa vào MASKED_COLS**
  Người dùng thấy gì: Người vận hành không thấy trong dòng cảnh báo của lượt đồng bộ có bao nhiêu tên toà hay phân khu bị che vì chứa tên nguồn. Việc che vẫn diễn ra đúng.
  Căn cứ: Chỉ thiếu một con số quan sát, không lộ dữ liệu vì bộ soát cuối vẫn chặn; có thể bổ sung bất cứ lúc nào.
  file: `pipeline/sync-cloud.mjs`
  severity: low
  Đề xuất: known-limits

- **Migration 159 làm vỡ hai ca EN-AC-5 trong enrich-nguoi-s03.itest: dựng lại view 070 lên view đã có cột của 159**
  Người dùng thấy gì: Hai ca kiểm của một tính năng khác sẽ báo đỏ khi chạy tay trên DB đã áp migration mới, dù tính năng đó không hỏng. Nó có thể làm người kiểm hiểu nhầm là có lỗi thật.
  Căn cứ: Không ảnh hưởng người dùng cuối và CI không chạy tệp này, nhưng sẽ làm mất thời gian của người kiểm nếu không sửa.
  file: `pipeline/scripts/enrich-nguoi-s03.itest.mjs`
  severity: medium
  Đề xuất: new-contract

- **Hình dạng 4 (đối chứng không ghim được điều kiện): đối chứng đỏ của E9 «bỏ giá-trị-trong-trích phải lệch» vẫn đạt khi luật thật cũng bỏ điều kiện đó**
  Người dùng thấy gì: Phép thử đối chứng của số liệu trên máy thu có thể vẫn báo đạt dù luật kiểm giá trị trong câu trích bị bỏ, nên bằng chứng này yếu hơn vẻ ngoài. Các kiểm tra khác của hợp đồng vẫn chặn lỗi đó.
  Căn cứ: Chỉ làm bằng chứng đo kém sắc hơn, không làm sai dữ liệu hiển thị, và ma trận cấy ở AC-1 cùng 20 mẫu độc lập vẫn bắt được lỗi thật.
  file: `_acceptance/hien-toa-phan-khu-nguyen-van/probes/do-may-thu.mts`
  severity: medium
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
