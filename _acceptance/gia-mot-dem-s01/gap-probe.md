---
slug: gia-mot-dem-s01
at: 2026-12-21T19:09:30Z
verdict: findings
p0: 2
p1: 2
p2: 1
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | decisions | Dòng «giá mọi đêm luôn theo giá mới nhất, kể cả đêm đã qua» ghi là máy quyết, câu trích chỉ nói lấp đêm trống | Mỗi lần chủ nhà đổi giá, ADR các tháng đã qua trên cổng đổi theo mà chưa ai được hỏi | Căn cứ quyết đúng câu này; ca giá căn đổi sau khi áp | fixed: bỏ lựa chọn ấy, chỉ đặt lại một lần lúc áp, luật hằng tuần giữ nguyên; E4 thêm ca đêm đã có giá không đổi, ghim DOI GIA DEM DA QUA |
| P0 | contract, decisions | Out of scope hứa chỉ ghi khi có lời Mạnh, trong khi gộp xong thì lượt tuần tự đổi một phần số | Gộp trước khi có lời áp: giá thẻ căn Hà Nội đổi, ADR và TP.HCM còn số cũ, cổng công khai lẫn hai cách tính | Điều kiện gộp ghi trong hợp đồng và hồ sơ áp; phần lùi có bước hoàn mã | human-gate1: Hỏi-2 mở rộng thành gộp và áp cùng buổi sau lời của Mạnh; hợp đồng, hồ sơ áp ghi không gộp khi chưa có lời; lùi phải hoàn PR trước |
| P1 | contract AC-2, design | Căn mất giá hàng loạt không cảnh báo; hình v17 chỉ chứng bằng mẫu | Lượt 27/12 thu lại căn cũ mà trang không có giá: căn rời mẫu trong im lặng [cloud-sync-hong-phai-bao#F1] | Ca căn đang có giá bị trống phải cảnh báo; đọc thử bản v17 thật trước lượt tuần | fixed: AC-2 và E2 thêm cảnh báo; hồ sơ áp thêm bước đọc thử v17; mẫu v17 lấy từ một phản hồi thật; giữ giá vẫn thuộc BT26, giá phải trả ghi lại trong sổ |
| P1 | contract AC-6, evals E6 | Không phép đo nào chạm cloud, nơi cổng công khai đọc | Máy thu đúng mà cổng còn số cũ | Bước kiểm sau trên cổng với giá trị viết trước | fixed: hồ sơ áp mục 5 kiểm ba thị trường và căn mẫu trên cổng; hợp đồng ghi rõ vế cloud chỉ kiểm được sau khi áp |
| P2 | evals E5 | Ngưỡng ≥ 900 căn nới hơn tiêu chí | Bộ đọc bỏ trống 100 căn mà phép đo vẫn xanh | Mẫu số là số căn câu SQL riêng đọc được từ bản thô | fixed: bỏ ngưỡng, giá trống khi bản thô có giá tính là lệch, in theo thị trường và tiền tố |
