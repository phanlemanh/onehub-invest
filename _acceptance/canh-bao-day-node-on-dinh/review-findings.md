# Review findings: canh-bao-day-node-on-dinh (vòng 3)

Vòng 3, lượt kit wf_3ca966b0-36f ở 8af117031: không mục nào trong hợp đồng. Sáu mục ngoài hợp đồng của lượt kit và một mục của người chấm M5 (phép cấy «Node:», phán GS) để Mạnh định đoạt ở Cổng Bằng chứng.

## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Đường node đi vào plist mà không ép thành đường tuyệt đối (cờ --node và các mục PATH tương đối)**
  Người dùng thấy gì: Nếu người vận hành chỉ đường node kiểu tương đối khi cài, job cảnh báo có thể được báo là đã cài nhưng thực tế không chạy được khi hệ thống tự gọi. Trường hợp này hiếm vì thường gõ đường đầy đủ.
  Căn cứ: Chỉ xảy ra khi người cài tự gõ đường tương đối hoặc PATH có mục tương đối, hiếm; người vận hành cài lại bằng đường đầy đủ là xong, không mất dữ liệu.
  file: `scripts/canh-bao-day/cai.mjs`
  severity: medium
  Đề xuất: known-limits

- **Cờ dạng --node=<đường> bị bỏ qua mà không báo, bộ cài rơi về node trên PATH**
  Người dùng thấy gì: Nếu gõ cờ chỉ đường node theo kiểu có dấu bằng, bộ cài lặng lẽ bỏ qua và dùng node tìm được trên máy, có thể không phải node người gõ muốn.
  Căn cứ: Hậu quả nhẹ và người vận hành thấy ngay đường node in ra khi kiểm; cài lại với cách gõ đúng là sửa được, không mất dữ liệu.
  file: `scripts/canh-bao-day/cai.mjs`
  severity: low
  Đề xuất: known-limits

- **Probe E8 lấy origin/main động làm cơ sở, nên sau khi gộp nó tự so với chính nó**
  Người dùng thấy gì: Sau khi gộp, phép kiểm không lùi so với bản trước sẽ luôn xanh vì so bản với chính nó, nên không còn bắt được lùi về sau. Không ảnh hưởng người dùng cuối.
  Căn cứ: Chỉ làm yếu một phép kiểm nội bộ về sau, không ảnh hưởng chức năng hay dữ liệu, và có thể ghim lại bất cứ lúc nào.
  file: `_acceptance/canh-bao-day-node-on-dinh/probes/vh1b-khong-lui.mjs`
  severity: low
  Đề xuất: known-limits

- **chonNode nhận đường node tương đối (từ --node hay từ mục PATH tương đối), ghi vào plist; cai báo «đã cài» nhưng launchd không tìm thấy node**
  Người dùng thấy gì: Cài bằng đường node tương đối có thể báo đã cài và ổn định nhưng job cảnh báo không chạy khi hệ thống gọi, nên mất cảnh báo mà không hay.
  Căn cứ: Chỉ xảy ra khi gõ đường tương đối, hiếm; hậu quả là job không chạy nhưng cài lại bằng đường đầy đủ là khắc phục được, không mất dữ liệu.
  file: `scripts/canh-bao-day/cai.mjs`
  severity: medium
  Đề xuất: known-limits

- **Probe cay-node, vế «execPath», chỉ đỏ đúng tên khi node chạy probe nằm ở đường có số phiên bản; máy cài node ở đường không phiên bản sẽ ra đỏ giả «ĐỎ KHÔNG TÊN»**
  Người dùng thấy gì: Trên máy chấm có node cài ở đường không mang số phiên bản, phép thử cấy lỗi có thể báo đỏ giả dù bộ cài đúng. Người dùng cuối không bị ảnh hưởng.
  Căn cứ: Chỉ làm sai kết quả phép thử trên một số máy chấm, không đụng tới chức năng; chấm lại trên máy khác là ra kết quả đúng.
  file: `_acceptance/canh-bao-day-node-on-dinh/probes/cay-node.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm tính một mình): ca «VH15-AC-2 cai từ chối» đếm 0 lời gọi launchctl mà không có đối chứng dương, và không ghim câu từ chối**
  Người dùng thấy gì: Một ca kiểm tự động có thể vẫn xanh dù bộ cài từ chối vì lý do khác. Người dùng cuối không thấy gì.
  Căn cứ: Chỉ là độ chặt của một ca kiểm nội bộ, không ảnh hưởng chức năng hay dữ liệu, sửa sau rẻ.
  file: `scripts/canh-bao-day/node-on-dinh.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Khuôn vế «kiem bỏ xem node» khoá vào nhãn chữ thường: đổi nhãn `node:` thành `Node:` được tính là «kiem im về node»** (người chấm M5)
  Người dùng thấy gì: Không thấy gì. Đây là độ phân giải của phép thử cấy lỗi E6: một thay đổi chỉ đổi chữ hoa của nhãn trong câu kiem in ra được probe xếp cùng tên với lỗi «kiem bỏ xem node». Bản cấy ấy vẫn bị E5 bắt (bốn ca kiem đỏ vì AC-5 ghim nguyên văn dòng `node: <đường> — …`), nên không lỗi nào lọt.
  Căn cứ: Phán GS 09/12: câu «kiem im về node» dựng từ đầu ra thật của kiem, đổi nhãn đúng là làm mất dòng «node:»; E5 bắt được bản cấy nên E6 xanh theo chữ AC-6. Sửa (khuôn vế đòi thêm dấu hiệu kiem đã bỏ phép xem node, hay nới khớp nhãn) rẻ, làm sau được.
  file: `_acceptance/canh-bao-day-node-on-dinh/probes/cay-node.mjs`
  severity: low
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
