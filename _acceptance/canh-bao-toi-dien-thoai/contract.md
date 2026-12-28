---
schema_version: 1
feature: "S03 mất phiên thì điện thoại của người nhận rung ngay, và thước vòng canh đo tới lúc người biết"
slug: canh-bao-toi-dien-thoai
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: approved
design_doc: docs/superpowers/specs/2026-12-28-canh-bao-toi-dien-thoai-design.md
lo_trinh_ma: HT111
approved_by: Mạnh
approved_at: 2026-12-28
---

# Acceptance Contract: canh-bao-toi-dien-thoai

## Context

S03 mất phiên lúc 22:02 ngày 27/12. Máy mở issue lúc 22:10 và nhắc lúc 04:13, nhưng tới 07:16 mới có người thấy. Issue không gán ai và không nhắc tên ai, nên app GitHub trên điện
thoại không đẩy thông báo. Cả 7 issue từ trước tới nay đều như vậy.

«Mất phiên» là S03 đứt mà lý do heartbeat là `session`: chỉ người quét mã đăng nhập lại mới xử được. «Gọi» là gán người nhận vào issue, hoặc nhắc tên người nhận trong bình
luận. «Người nhận» là tài khoản GitHub lấy từ cấu hình của kho cảnh báo.

Chưa chắc: không tài liệu nào của GitHub nói việc gán hay nhắc tên do workflow tự làm có đẩy tới điện thoại. Chỉ phép thử trên điện thoại thật (AC-5) trả lời được, và nó chạy sau khi viết mã.

Source input: lời giao của giám sát đợt `msd-nam-vong`, 28/12.

## Criteria

- AC-1: Given S03 mất phiên và kho chưa có issue S03 nào mở, When máy báo lên kho cảnh báo, Then có đúng một issue mở và người nhận được gán vào issue đó đúng một lần; người nhận lấy từ cấu
  hình của kho cảnh báo, chưa cấu hình thì là chủ kho, và không tên tài khoản nào ghi cứng trong bộ xử lý hay workflow.
- AC-2: Given S03 đang mất phiên, When tới mỗi lượt nhắc 6 giờ, Then bình luận nhắc có tên người nhận. S03 đứt vì lý do khác rồi máy mới thấy mất phiên thì gọi ngay ở lượt đó, đúng một
  lần, và từ đó mọi lượt nhắc đều gọi tới khi đóng. Issue mở sẵn mà chưa gán ai thì cũng gọi bằng nhắc tên. Issue bị đóng tay khi S03 còn mất phiên thì lượt nhắc sau mở issue mới có gán
  người nhận. Lúc hồi và đóng thì không gọi.
- AC-3: Given mọi loại cảnh báo khác, gồm cả S03 đứt vì lý do khác, When mở, nhắc và đóng, Then không gán ai, không nhắc tên ai, và số issue, số bình luận, nội dung giống
  trước hàng này; khác biệt duy nhất là issue S03 có thêm dòng giờ hỏng.
- AC-4: Given việc gọi bị hỏng (tên trống, sai khuôn, tên không gán được trong kho, hay lời gọi lỗi), When máy báo hoặc nhắc S03 mất phiên, Then issue hay bình luận vẫn vào đủ nội dung và lượt
  workflow đỏ kèm lý do. Máy thu bản cũ với kho cảnh báo bản mới, và ngược lại, đều vẫn mở, nhắc, đóng như trước.
- AC-5 (judgment): Given workflow mới đã ở kho cảnh báo và điện thoại đang khoá ở cả hai lượt, When gửi cảnh báo thử rồi gửi lượt nhắc thử, Then Mạnh xác nhận điện thoại hiện thông báo ở cả hai
  lượt. Issue ghi rõ là thử, không đụng issue S03 đang mở hay trạng thái của bộ đẩy, và đóng sau khi thử.
- AC-6: Given các issue của kho cảnh báo trong một khoảng ngày, When chạy lệnh đo, Then mỗi lần S03 mất phiên có một dòng nêu số phút từ lúc hỏng tới lúc người nhận thả 👍. Không có
  👍 thì ghi «chậm nhất» theo giờ hồi, «chưa ai biết», hoặc «đóng tay, không rõ lúc hồi»; không bao giờ lấy giờ mở hay giờ đóng issue làm giờ người biết.
- AC-7 (judgment): Given sổ tay cảnh báo và hồ sơ áp, When người vận hành đọc, Then thấy đủ: năm chỗ phải kiểm trên điện thoại, cách báo đã thấy, cách đổi người nhận, thứ tự đẩy và cách lùi;
  và câu cấm phiên máy thả 👍 ở kho cảnh báo.

## Coverage

- Trục loại cảnh báo: 11 loại trong bảng tên của bộ đẩy: S03 đứt, Postgres không nghe, facts không lên cloud, model hỏng, nguồn hỏng đăng nhập, job nền hỏng, khoá lượt hỏng, và bốn loại tiền model. S03 tách theo lý do heartbeat: mất phiên (AC-1, AC-2), lý do khác và không có lý do (AC-3), đổi từ lý do khác sang mất phiên
  (AC-2). Mười loại còn lại ở AC-3.
- Trục việc: mở · nhắc · đóng. Mỗi loại đủ ba việc (AC-1, AC-2, AC-3). Issue mở sẵn chưa gán ai, và issue bị đóng tay (AC-2).
- Trục đường gọi: gọi được (AC-1, AC-2) · gọi hỏng bốn kiểu (AC-4) · điện thoại thật (AC-5).
- Trục bản mã hai đầu: cũ và mới, đủ bốn cặp. Cả hai mới ở AC-1; một cũ một mới ở AC-4; cả hai cũ là hôm nay.
- Trục dấu của người: 👍 ở issue · 👍 ở bình luận nhắc · chỉ bình luận · 👍 của tài khoản khác · không dấu đã hồi · không dấu chưa hồi · đóng tay · issue cũ không có giờ hỏng · đã đổi người nhận
  (AC-6).

## Out of scope

- Gọi điện thoại cho loại cảnh báo khác. Trong đó nguồn hỏng đăng nhập (S02, S16) cũng cần người, và chiếm 2 trong 7 issue, 8 trong 12 lượt nhắc của hai tuần qua.
- Thả 👍 thì ngừng nhắc. Lượt nhắc 6 giờ vẫn chạy tới khi hồi.
- Giữ yên lặng ban đêm, hay vượt qua chế độ ngủ của điện thoại. Đêm mà điện thoại ở chế độ ngủ và không cho app GitHub báo thì vẫn không rung.
- Kênh khác GitHub (tin nhắn, cuộc gọi). Chỉ xét khi thử AC-5 mà điện thoại không rung.
- Máy thu chết hẳn, workflow của kho cảnh báo không chạy, hay việc gọi bị hỏng: vẫn không ai được báo, chỉ thấy khi mở trang Actions.
- Rút ngắn thời gian từ lúc hỏng tới lúc mở issue (27/12 là 8 phút).

## Notes

- Hàng nền, miễn số trên màn. Số của vòng canh sau hàng này: phút từ lúc hỏng tới lúc người biết, đọc bằng lệnh đo. Mốc so: 27/12 là hơn 9 giờ, theo lời giám sát.
- Đẩy workflow lên kho cảnh báo và gửi cảnh báo thử cần một câu riêng của Mạnh ở phiên này: «HT111 đẩy workflow và thử: đồng ý». Câu duyệt phạm vi không gồm việc ấy. Từ lúc đẩy, mọi cảnh báo thật đi
  qua bộ xử lý mới.
- Điện thoại không rung ở một trong hai lượt thử thì AC-5 không đạt, dừng và báo, không trình ký.
- Issue S03 mở từ 27/12 còn mở lúc mã mới lên máy thu thì điện thoại rung một lần ngay ở lượt đầu.
- Mẫu trả lời của GitHub chép từ kho cảnh báo riêng phải lọc và soát tầng A trước khi vào kho mã công khai.
- Không sửa `scripts/canh-bao-day.test.mjs`, `doc-nguon.mjs`, `dieu-kien.mjs`. Test mới ở `scripts/canh-bao-dien-thoai.test.mjs` để CI chạy.
- Chữ ký các hồ sơ cảnh báo đã giao sẽ thành cũ với tệp vừa đổi; lưới trước khi gộp chỉ xét hồ sơ có tệp trong PR.
