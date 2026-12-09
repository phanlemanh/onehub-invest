# Review findings: dead-man-ngoai-may (round 1)

## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Workflow dead-man dùng actions/checkout@v4, setup-node@v4 và Node 22, lệch với mọi workflow khác của kho (v7, Node 24)**
  Người dùng thấy gì: Job canh máy thu chạy bằng bản công cụ cũ hơn phần còn lại của kho. Nếu nền tảng gỡ bản cũ, job có thể hỏng lặng lẽ và không còn báo khi máy thu chết.
  Căn cứ: Hiện vẫn chạy được và người dùng chưa mất gì; khi hỏng thì chỉ mất cảnh báo, sửa sau rẻ (đổi số phiên bản).
  file: `.github/workflows/dead-man.yml`
  severity: low
  Đề xuất: known-limits

- **Module trợ giúp chon-truong.ts đặt ngay trong thư mục route API, có tham số tiêm chỉ để test và tự truy vấn ops_heartbeat riêng**
  Người dùng thấy gì: Không ảnh hưởng gì người dùng thấy; chỉ làm mã khó bảo trì hơn vì có hai chỗ cùng đọc một bản tin.
  Căn cứ: Không đổi hành vi nào người dùng gặp, và chi phí dọn lớn hơn lợi ích trước mắt.
  file: `app/src/app/api/v1/ops/dead-man/chon-truong.ts`
  severity: low
  Đề xuất: wont-fix

- **Issue dm-s03 đang mở bị đóng với lời «Đã hồi» khi facts cũ (S03 không được xét), rồi mở lại thành bản trùng cho cùng chuỗi đứt**
  Người dùng thấy gì: Khi máy thu chết lúc S03 đang đứt, cảnh báo S03 bị đóng kèm lời báo đã hồi sai, rồi khi máy sống lại có thể mở thêm một cảnh báo trùng. Người trực có thể tin rằng S03 đã ổn trong khi chưa.
  Căn cứ: Báo hồi sai làm người trực yên tâm nhầm đúng lúc sự cố nặng, nhưng cảnh báo facts vẫn đang mở nên không mất hẳn tín hiệu; nên sửa bằng một việc riêng.
  file: `scripts/dead-man.mjs`
  severity: high
  Đề xuất: new-contract

- **Hình dạng 4 (assertion âm tính một mình): ca «token dead-man không mở cửa khác» với coverage không có đối chứng dương**
  Người dùng thấy gì: Phép kiểm chưa chứng minh được là cổng khác vẫn mở cho người có quyền đúng, nên nếu môi trường kiểm hỏng thì vẫn báo xanh. Người dùng không gặp lỗi trực tiếp.
  Căn cứ: Chỉ làm bằng chứng kiểm yếu hơn, không ảnh hưởng dữ liệu hay người dùng; bổ sung ca đối chứng sau rất rẻ.
  file: `app/tests/dead-man-route.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): log heartbeat của E2 và chuỗi trọn E1 không rút từ bên ghi thật**
  Người dùng thấy gì: Phép kiểm dùng dòng log tự viết nên có thể bỏ sót khác biệt với log thật. Người dùng chưa thấy lỗi nào.
  Căn cứ: Rủi ro chỉ là bỏ sót lỗi đọc log; đã có phép đo trên log thật bù lại, nên chấp nhận ghi lại.
  file: `pipeline/lib/ops-flow-down-since.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (ma trận không ghim số phần tử): bộ đếm soAssert so với chính MA_TRAN.length**
  Người dùng thấy gì: Nếu sau này ai đó lỡ xoá một ô kiểm ngưỡng thì phép kiểm vẫn xanh. Hiện tại người dùng không bị ảnh hưởng.
  Căn cứ: Không có hậu quả tới khi bảng bị sửa nhầm; sửa chỉ là ghim một con số.
  file: `scripts/dead-man.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp nhưng chỉ điểm case): kiểm tĩnh «chỉ import node:* hay đường tương đối» liệt kê cứng ba tệp**
  Người dùng thấy gì: Nếu sau này job thêm phụ thuộc ngoài thì phép kiểm không bắt, job có thể hỏng lúc chạy thật và không báo máy chết.
  Căn cứ: Chỉ xảy ra khi mã đổi về sau, hiện đồ thị đúng; sửa sau không đắt.
  file: `scripts/dead-man.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên cùng định nghĩa nhưng chỉ có điểm case): mốc đẩy của probe đối chiếu factsCuoi của VH1 ở 3 giờ mẫu**
  Người dùng thấy gì: Kết luận «tuần khoẻ không có cảnh báo» dựa trên phép phát lại mà mới đối chiếu ở ba thời điểm mẫu, nên có khả năng nhỏ là lệch ở lượt khác mà chưa ai thấy.
  Căn cứ: Kết quả hiện đúng ở các mốc đã đo; chỉ là bằng chứng chưa kín, không gây mất dữ liệu hay lỗi người dùng.
  file: `_acceptance/dead-man-ngoai-may/probes/phat-lai.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).


- **Khuôn scope mới của cap-token-may.mjs nhận mọi scope có gạch ngang, không riêng ops:dead-man (người chấm soát theo GS)**
  Người dùng thấy gì: Không ai thấy gì trên cổng. Người cấp token gõ nhầm scope (vd ops:dead-mans) vẫn được cấp, token cấp ra không mở được cửa nào và job dead-man báo dm-doc-hong 403. Phía route khớp scope chính xác, đã đo trên DB thử: mọi scope cấy bị từ chối ở dead-man, change-requests/pull, ingest.
  Căn cứ: evidence/cham-r1-scope-cli.txt (CLI nhận ops:pull-all, admin:xoa-du-lieu, ops:dead-man-x…) và evidence/cham-r1-scope-route.txt (route chỉ mở ops:dead-man). Không mở quyền nào, khuôn cũ cũng chỉ kiểm dạng; sửa rẻ bằng danh sách cho phép nếu GS muốn khép.
  file: `scripts/cap-token-may.mjs`
  severity: low
  Đề xuất: known-limits

- **Route dead-man ghi machine_tokens.last_used_at mỗi lượt gọi qua kiemTokenMay, trong khi mục Never của hợp đồng ghi «route ghi bất cứ thứ gì» (người chấm soát)**
  Người dùng thấy gì: Không ai thấy gì; trên cloud có thêm một câu UPDATE mỗi 30′ vào cột mốc dùng cuối của token dead-man.
  Căn cứ: app/src/lib/token-may.ts (UPDATE machine_tokens SET last_used_at), cùng hành vi với route ops:pull; kế hoạch đã khai kiemTokenMay là đầu vào. Chỉ là cột kiểm toán của chính token, không chạm dữ liệu sản phẩm.
  file: `app/src/lib/token-may.ts`
  severity: low
  Đề xuất: known-limits
