# Review findings: dead-man-ngoai-may (round 2)

## Trong hợp đồng

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **VT-AC-8 kiểm kê route đỏ: thêm route dead-man vào KIEM_KE nhưng không nâng số điểm vào 36 → 37**
  Người dùng thấy gì: Bộ kiểm thử của ứng dụng sẽ báo đỏ trên máy kiểm và trên kiểm tự động vì danh sách cửa vào chưa tính thêm cổng mới. Người dùng không thấy lỗi gì, nhưng việc gộp bị chặn cho tới khi sửa.
  Căn cứ: Không ảnh hưởng người dùng cuối, chỉ làm đỏ kiểm tự động, và sửa rất rẻ bằng một việc riêng nhỏ.
  file: `app/tests/viewer-the-duyet.test.tsx`
  severity: high
  Đề xuất: new-contract

- **Workflow dead-man dùng actions/checkout@v4, setup-node@v4, node 22, lệch chuẩn @v7 và node 24 của kho**
  Người dùng thấy gì: Job canh máy thu chạy theo lịch dùng bản công cụ cũ hơn phần còn lại của kho. Nếu GitHub ngừng hỗ trợ bản cũ, job có thể hỏng mà không ai biết, và khi đó cảnh báo máy chết cũng im lặng.
  Căn cứ: Chưa gây hại bây giờ, nhưng nếu xảy ra thì mất lưới an toàn một cách im lặng; người dùng không tự phát hiện được, còn nâng phiên bản sau này thì rẻ.
  file: `.github/workflows/dead-man.yml`
  severity: medium
  Đề xuất: known-limits

- **Tệp trợ giúp chạy truy vấn DB nằm trong thư mục route, kèm điểm tiêm chỉ để test**
  Người dùng thấy gì: Đây chỉ là cách sắp xếp mã chưa theo thông lệ của kho; người dùng không thấy khác biệt nào.
  Căn cứ: Không ảnh hưởng người dùng và không mất dữ liệu; sửa chỉ là dọn gọn nên chi phí vượt lợi ích.
  file: `app/src/app/api/v1/ops/dead-man/chon-truong.ts`
  severity: low
  Đề xuất: wont-fix

- **cap-token-may: khối JSDoc của SCOPE_CHO_PHEP chen giữa JSDoc và hàm chay, làm hàm chay mất mô tả**
  Người dùng thấy gì: Một đoạn chú thích đặt sai chỗ khiến người đọc mã mất phần mô tả của một hàm. Người dùng không thấy gì.
  Căn cứ: Chỉ ảnh hưởng độ dễ đọc mã, không có hậu quả vận hành.
  file: `scripts/cap-token-may.mjs`
  severity: low
  Đề xuất: wont-fix

- **dm-s03 bị đóng «Đã hồi» khi trạng thái S03 trên cloud là chưa biết (connected null, hoặc false nhưng down_since null)**
  Người dùng thấy gì: Khi hệ thống không biết S03 đang nối hay đứt, cảnh báo S03 đứt đang mở có thể bị tự đóng kèm lời báo đã hồi sai. Người vận hành tưởng đã ổn trong khi S03 có thể vẫn đứt.
  Căn cứ: Làm mất một cảnh báo thật một cách lặng lẽ nên khá nặng, nhưng chỉ xảy ra ở ca dữ liệu thiếu và cảnh báo sẽ mở lại khi trạng thái rõ.
  file: `scripts/dead-man.mjs`
  severity: medium
  Đề xuất: new-contract

- **Hình dạng 2: fixture log heartbeat viết tay theo khuôn bên đọc, không theo bên ghi thật (zalo-heartbeat.sh)**
  Người dùng thấy gì: Bài thử dùng dòng log tự soạn chứ không chép từ bên ghi thật, nên chưa chứng minh trọn rằng hai bên đọc khớp với dòng thật. Nếu bên ghi đổi khuôn, cảnh báo S03 đứt có thể sai mà bài thử vẫn xanh.
  Căn cứ: Rủi ro thấp vì hai bên đọc hiện nhận cả hai khuôn và AC-3 còn đo trên log thật của máy thu.
  file: `pipeline/lib/ops-flow-down-since.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4: kiểm âm tính một mình. Token dead-man trên coverage chỉ kiểm 401/403, không có đối chứng dương**
  Người dùng thấy gì: Bài thử chỉ chứng minh cổng coverage từ chối token này, chưa chứng minh cổng ấy vẫn mở cho người được phép trong bài thử đó. Người dùng không bị ảnh hưởng trực tiếp.
  Căn cứ: Chỉ làm bài thử kém sắc, không đổi hành vi thật và cổng coverage đã được kiểm ở chỗ khác.
  file: `app/tests/dead-man-route.test.tsx`
  severity: low
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

⚠ Cụm ngoài vùng phủ: 2/7 lỗi rơi vào file không bộ đo nào phủ (app/tests/viewer-the-duyet.test.tsx, scripts/cap-token-may.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.

- **Route dead-man ghi machine_tokens.last_used_at mỗi lượt gọi qua kiemTokenMay, trong khi mục Never của hợp đồng ghi «route ghi bất cứ thứ gì» (người chấm soát, giữ từ vòng 1)**
  Người dùng thấy gì: Không ai thấy gì; trên cloud có thêm một câu UPDATE mỗi 30′ vào cột mốc dùng cuối của token dead-man.
  Căn cứ: app/src/lib/token-may.ts (UPDATE machine_tokens SET last_used_at), cùng hành vi với route ops:pull; kế hoạch đã khai kiemTokenMay là đầu vào. Chỉ là cột kiểm toán của chính token, không chạm dữ liệu sản phẩm.
  file: `app/src/lib/token-may.ts`
  severity: low
  Đề xuất: known-limits
