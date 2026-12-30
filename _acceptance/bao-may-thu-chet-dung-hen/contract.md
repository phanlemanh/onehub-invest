---
schema_version: 1
feature: "Máy thu chết hay mất mạng thì cảnh báo mở trong 120 phút sau lần đẩy số liệu cuối, và đóng trong 20 phút sau khi số liệu đẩy lại, nhờ bộ hẹn giờ ngoài máy thu và ngoài lịch của GitHub"
slug: bao-may-thu-chet-dung-hen
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli, api]
status: signed-off
design_doc: docs/superpowers/specs/2026-12-29-bao-may-thu-chet-dung-hen-design.md
lo_trinh_ma: HT114
approved_by: Mạnh
approved_at: 2026-12-29
---

# Acceptance Contract: bao-may-thu-chet-dung-hen

## Context

Job dead-man (VH4) chạy ở GitHub để báo khi máy thu chết. Lịch khai 30 phút, thật ra 62 lượt trong 17,4 ngày, khoảng cách giữa 6,1 giờ. Tính từ lần đẩy số liệu cuối tới lúc issue mở thì trung vị là 297 phút, chỉ 7,3% trong 120 phút.
Sáng 29/12 số liệu ngừng từ 06:44, issue mở 09:46.

«Bộ hẹn giờ» là một cron của Vercel, 15 phút một lần, gọi một route nhỏ; route ấy gọi GitHub chạy job dead-man. «Lịch cũ» là lịch `*/30` của GitHub, giữ làm dự phòng. «Nhịp» là một lần Vercel gọi route.

Chưa chắc: Vercel chỉ chạy cron ở production, nên trước khi gộp chỉ thử được bằng đồ giả. Nhịp thật chỉ đọc được sau khi gộp và sau khi Mạnh đặt hai khoá.

Source input: lời giao của giám sát đợt `msd-nam-vong`, 29/12.

## Criteria

- AC-1: Given hai khoá đã đặt và lời gọi mang đúng khoá cron, When Vercel gọi route, Then GitHub nhận đúng một lời gọi chạy `dead-man.yml` trên `main` của kho này, route trả 200, và không câu nào đọc cơ sở dữ liệu.
- AC-2: Given lời gọi thiếu khoá, sai khoá, mang phiên đăng nhập của người hay khoá Ops chung, hoặc môi trường thiếu một trong hai khoá, When gọi route, Then bị từ chối (401, hay 503 khi môi trường thiếu khoá), không lời gọi nào ra ngoài, và không
  khoá nào có trong trả lời hay nhật ký.
- AC-3: Given GitHub từ chối, lỗi hay không trả lời, When route gọi, Then route trả 502 kèm mã lỗi trong 15 giây, không gọi lại, không lộ khoá.
- AC-4: Given tệp cấu hình Vercel và sổ bề mặt API, When kiểm tĩnh, Then có đúng một cron 15 phút trỏ tới đúng route này, vùng chạy giữ nguyên, và một route khai chế độ `cron` mà thiếu cổng khoá, hay nhận phiên người, thì bộ kiểm đỏ nêu tên route.
- AC-5: Given nhịp 15 phút và độ trễ gọi đo thật, When máy thu chết ở bất kỳ phút nào trong ngày, Then issue mở trong 110 phút sau lần đẩy cuối, trượt một nhịp thì trong 125 phút, và đóng trong 20 phút sau lần đẩy
  đầu tiên khi hồi. Phát lại số liệu thật 11–29/12 thì cảnh báo số liệu ngừng mở đúng hai lần, cho hai lần đứt thật ngày 17/12 và 29/12.
- AC-6: Given canh bộ hẹn giờ đang bật, When lượt gọi gần nhất cũ hơn 60 phút, Then có đúng một issue nói bộ hẹn giờ đã ngừng; issue chỉ đóng khi có hai lượt gọi liền nhau cách không quá 20 phút, nên một lượt chạy tay không đóng nó, và nhịp đầu tiên
  sau khi sống lại không mở nó. Chưa bật thì không mở issue và không gọi GitHub thêm lần nào. Không đọc được danh sách lượt chạy thì lượt ấy đỏ, còn ba cảnh báo cũ vẫn được xét đủ.
- AC-7: Given job dead-man hôm nay, When đổi xong, Then ba cảnh báo cũ mở, giữ, đóng y như trước; hai bộ test của VH4 về job và workflow vẫn xanh mà không sửa chữ nào; workflow chỉ thêm đúng một dòng biến.
- AC-8: Given các lượt chạy trong một khoảng ngày, When chạy lệnh đo, Then thấy số lượt theo từng đường, khoảng cách giữa, p95, dài nhất và tỉ lệ không quá 20 phút, chỉ tính lượt đã chạy xong và xanh; lượt hỏng, bị bỏ, bị huỷ đếm riêng; lệnh chỉ đọc, và không đọc được thì báo lỗi, không in bảng rỗng.
- AC-9 (judgment): Given sổ tay và hồ sơ áp, When người vận hành đọc, Then thấy đủ: hai khoá tạo ở đâu và quyền nào, thứ tự đặt khoá, gộp, bật canh; số phải thấy sau hai giờ, ngay sau khi bật canh, và sau bảy ngày; khoá hết hạn thì thấy gì; cách lùi; và việc nào chỉ Mạnh làm.

## Coverage

- Trục chỗ hỏng: máy thu chết hay mất mạng (AC-5) · bộ hẹn giờ ngừng hay hết hạn khoá (AC-6) · GitHub từ chối lời gọi (AC-3) · cơ sở dữ liệu cloud hỏng (AC-1, AC-7: route không đọc DB, job mở issue «không đọc được route») · Vercel và GitHub cùng hỏng (ngoài phạm vi).
- Trục người gọi route: Vercel đúng khoá (AC-1) · không khoá, sai khoá, phiên người, khoá Ops chung (AC-2) · Vercel gọi trùng hay bỏ nhịp (AC-5, AC-7: nhóm chạy tuần tự, không mở trùng).
- Trục môi trường: đủ hai khoá · thiếu từng khoá · thiếu cả hai (AC-1, AC-2) · bản xem thử của PR (Vercel không chạy cron).
- Trục thời gian: 1.440 phút trong ngày nhân đủ nhịp, trượt một nhịp (AC-5) · chết rồi hồi (AC-5) · bộ hẹn giờ ngừng rồi có lại (AC-6) · 18 ngày số liệu thật (AC-5).
- Trục kết cục của lượt canh: xanh · hỏng · bị bỏ · bị huỷ · đang chạy (AC-6, AC-8).

## Out of scope

- Điện thoại rung khi có cảnh báo này. Job mở issue bằng khoá của chính Mạnh nên GitHub không báo cho Mạnh.
- Bộ hẹn giờ ngừng hay khoá hết hạn thì chỉ lịch cũ phát hiện: giữa 4,5 giờ, dài nhất 19 giờ.
- Đổi ngưỡng 90 phút của số liệu và 60 phút của S03. Từ 11/12 có một khoảng đẩy 88,6 phút dù máy vẫn sống, nên một lượt đồng bộ chậm thêm vài phút là có cảnh báo báo nhầm, tự đóng sau đó.
- Chống báo nhầm khi đọc số liệu hỏng đúng một lần. 55 lượt cũ đọc được nhật ký thì 0 lượt hỏng, nhưng nay đọc 96 lần mỗi ngày.
- Khoá mở issue của VH4 hết hạn thì không cảnh báo nào mở được; giới hạn có sẵn từ VH4.
- Vercel và GitHub cùng hỏng thì không có cảnh báo.
- Đổi phút cron của lịch GitHub.

## Notes

- Hàng nền, miễn số trên màn. Số phải đổi: khoảng cách giữa hai lượt canh, từ giữa 6,1 giờ xuống không quá 20 phút, đọc bằng lệnh đo của AC-8.
- Mạng có lại thì số liệu chưa đẩy ngay: ngày 29/12 mạng về 11:24, lần đẩy đầu 11:59. Cảnh báo đóng tính từ lần đẩy đầu.
- Thêm route làm bảng kiểm kê route của bộ test app (`app/tests/viewer-the-duyet.test.tsx`) đổi từ 40 lên 41; bộ app chấm ở lượt chung.
- Tệp của VH4 đổi nên hồ sơ VH4 thành cũ. Trước Cổng Bằng chứng chạy lại phép phát lại của VH4 trên máy thu, chỉ đọc nhật ký; phần còn lại ghim lại khi lưới trước lúc gộp đòi.
- PR chạm `.github/workflows` nên Mạnh bấm gộp. Gộp là deploy lên production.
- Chữ duyệt phạm vi gồm việc Mạnh sẽ tự tạo và đặt hai khoá vào Vercel. Agent không tạo, không đọc, không giữ khoá nào.
- Không chạy tay workflow, không đóng issue nào trong lúc làm.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-30:
  - Ngoài-1: lệnh đo nhịp không tính khoảng trống ở đầu khoảng ngày, nên bộ hẹn giờ ngừng vắt qua mốc đầu vẫn có thể báo đạt; lúc đọc số phải đối chiếu thêm số lượt chạy.
  - Ngoài-2: mức đóng cảnh báo trong 20 phút mới được suy từ lịch hẹn giờ, chưa được đo trên việc đóng cảnh báo thật.
  - Ngoài-3: câu trả lời khi máy chưa đặt khoá được gõ tay trong phép kiểm; đổi chữ ấy về sau thì phép kiểm trên hệ thống thật báo vi phạm nhầm.
  - Ngoài-4: khi không đọc được danh sách lượt chạy, cảnh báo máy thu ngừng đẩy số liệu chưa có ca thử mở hay đóng.
