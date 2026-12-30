---
schema_version: 1
feature: Trợ lý gắn nhãn nộp nhãn bằng một danh tính riêng, chỉ ghi được vào lớp chờ và thu hồi được
slug: danh-tinh-rieng-tro-ly-gan-nhan
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [api, cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-29
design_doc: docs/superpowers/specs/2026-12-29-danh-tinh-rieng-tro-ly-gan-nhan-design.md
---

# Acceptance Contract: danh-tinh-rieng-tro-ly-gan-nhan

## Context

Trợ lý gắn nhãn hôm nay muốn lưu thì phải mượn phiên Ops của Mạnh, nên kho ghi «người» cho việc của máy. NB2 đã dựng lớp chờ, nhưng lệnh nộp lô chưa
xưng danh. Hàng này cho trợ lý một khoá riêng chỉ mở đúng cửa nộp lô, ghi ai nộp, và thu hồi được. Hàng nền: không ô nào trên màn đổi, miễn số trên màn.

Source input: hàng NB6 trong `docs/plan/lo-trinh.json`; ROADMAP §3 mục 61, câu còn mở về trợ lý thao tác qua phiên Ops của người.

## Criteria

- AC-1: Given khoá trợ lý còn hiệu lực và một lô hợp lệ ở ô đã ký nấc 2, When trợ lý nộp lô qua cửa nộp, Then lô nằm ở lớp chờ, bảng nhãn không thêm dòng nào, sổ kiểm toán ghi đúng tên danh tính, mã lô, lát, model và số thẻ; When người chấp thuận lô ấy, Then nhãn ghi người lưu là máy kèm đúng model, người duyệt là người ấy. (cross-layer)
- AC-2: Given khoá trợ lý còn hiệu lực, When gọi từng cặp route và phương thức khác trong sổ bề mặt API, kể cả lưu nhãn, chấp thuận, trả, rút lô, quyết thẻ ở Hàng duyệt và mọi route đọc của Ops, Then mọi cửa của Ops từ chối bằng 401 hoặc 403, cửa công khai trả như với khách, và không dòng nào trong DB đổi, kể cả giờ dùng của khoá; route thêm sau này tự vào phép đo.
- AC-3: Given một lô hợp lệ, When gọi cửa nộp mà không xưng danh, bằng phiên người ở bất kỳ vai nào, bằng mật khẩu chung của máy, bằng khoá máy có phạm vi khác, bằng khoá lạ hay header sai dạng, Then bị từ chối bằng 401 hoặc 403 và không ghi dòng nào; khoá trợ lý đi kèm phiên người thì vẫn ghi là máy.
- AC-4: Given khoá trợ lý đã nộp được một lô, When thu hồi khoá, Then lần nộp kế bị từ chối bằng 401 và không ghi gì, lô đã nộp trước đó còn nguyên; cấp lại cùng tên thì khoá mới nộp được, khoá cũ vẫn bị từ chối.
- AC-5: Given lệnh cấp khoá, When cấp phạm vi của trợ lý, Then khoá chỉ nằm trong một tệp quyền 0600 ở thư mục riêng của máy, DB chỉ giữ băm, màn không in khoá; cấp qua cloud, vào tệp cấu hình cloud, trên DB không ở chính máy ấy, hoặc gộp với phạm vi khác thì bị từ chối và không ghi gì.
- AC-6: Given app chạy ở chế độ cloud, When gọi cửa nộp bằng một khoá hợp lệ trong DB của nó, Then trả 503 và không ghi lô nào; bảng khoá máy không nằm trong danh sách bảng lên cloud.
- AC-7: Given lệnh nộp lô ở máy thu, When chạy không có tệp khoá, với khoá đã thu hồi, và với khoá còn hiệu lực, Then hai ca đầu thoát khác 0, nêu lý do, không ghi gì; ca cuối cho đúng kết quả như gọi cửa nộp; không ca nào in khoá; trong mã app không còn chỗ nào gọi hàm nộp mà không qua cửa nộp.
- AC-8: Given lô bị từ chối, lô nộp lại y hệt, hoặc sổ kiểm toán ghi hỏng, When nộp, Then lô bị từ chối và lô nộp lại không sinh dòng kiểm toán; sổ kiểm toán ghi hỏng thì lô cũng không vào lớp chờ.
- AC-9: Given phiên người vai Vận hành, When lưu một thẻ và chấp thuận, trả, rút lô như trước hàng này, Then kết quả và các cột xuất xứ giống hệt trước; cả chín nhóm ca đo của NB2 ở hai tệp test vẫn đạt sau khi thêm danh tính vào lời gọi nộp. (cross-layer)
- AC-10: Given luật dùng và hồ sơ áp, When đọc `AGENTS.md`, `CONTEXT.md` và hồ sơ áp, Then luật 7 đúng theo câu trả lời của Mạnh ở câu hỏi 1 (chọn đặt luật thì có nguyên văn câu ở thiết kế §3.4, chọn không đặt thì không có), mục Token máy nêu phạm vi mới, và chạy trọn hồ sơ áp trên DB dùng một lần cho đúng các con số nó khai: khoá được nhận, lô bị từ chối vì ô chưa ký nấc 2, sau thu hồi thì 401, còn một dòng khoá đã thu hồi, 0 lô, 0 nhãn thêm.

## Coverage

- Trục người gọi: khoá trợ lý | khoá trợ lý đã thu hồi | khoá máy phạm vi khác | mật khẩu chung | phiên người bốn vai | không xưng danh [thước CE: các nhánh của `kiemTokenMay` và `kiemQuyen`]
- Trục cửa gọi: cửa nộp | ghi nhãn và quyết lô | ghi Ops khác | đọc Ops | công khai [thước CE: `app/src/lib/api-surface.ts`, 29 route và 39 cặp ngày 29/12]
- Trục vòng đời khoá: cấp | dùng | thu hồi | cấp lại cùng tên [thước CE: các nhánh của `scripts/cap-token-may.mjs`]
- Trục nơi chạy: máy thu | cloud | lệnh trong tiến trình | qua HTTP [thước CE: `docs/ops/runtime-map.md` và ba route nhãn đang có]
- Trục kết quả nộp: nhận | từ chối | nộp lại y hệt | hỏng giữa chừng [thước CE: các nhánh trả về của `nopLo`]
- Bảng phủ ca kèm số ở §4 tài liệu thiết kế.

## Câu chờ Mạnh quyết

- Hỏi-1: có đặt luật cấm trợ lý bấm Lưu, Chấp thuận, Trả, Rút nhãn trong phiên Ops của người không. Khuyên: có. Hệ quả: ở ô chưa ký nấc 2, Mạnh tự bấm Lưu từng thẻ; lối duyệt bảng lô trong chat rồi trợ lý bấm Lưu, đã dùng cho 564 thẻ, dừng lại. Lối thứ ba là chặn bằng mã, màn đòi mật khẩu khi lưu: phải mở thêm một hàng có giao diện.
- Hỏi-2: khoá dùng thật cấp lúc nào. Khuyên: khi ký ô nấc 2 đầu tiên; sau khi gộp chỉ cấp một khoá thử, đo xong thu hồi.

## Out of scope

- Ký ô nấc 2 nào: danh sách còn rỗng, nên sau hàng này trợ lý vẫn chưa nộp được lô thật nào.
- Chặn bằng mã việc trợ lý bấm Lưu trong trình duyệt của Mạnh: máy chủ không phân biệt được hai bên. Hàng này chỉ đặt luật dùng, theo câu hỏi 1.
- Chặn người hay trợ lý có quyền dòng lệnh ở máy thu ghi thẳng DB.
- Cho danh tính trợ lý đọc thẻ, đọc trang Ops hay dùng màn gắn nhãn.
- Kiểm model trợ lý khai trong lô có đúng model đã chạy: nhật ký quyết định của model là BT10.
- Màn bảng lô và màn quản lý khoá: bảng lô là NB7, khoá quản lý bằng lệnh.
- Sửa lỗi lát có khai ô nhận giá trị sai kiểu của NB2: hàng riêng, trước khi ký ô nấc 2 đầu tiên.

## Notes

- Không có migration: ai nộp ghi ở `ops_audit`, khoá ở `machine_tokens`, hai bảng đã có trên máy thu.
- Bảng quyền `app/src/lib/ops-access.ts` không đổi. Vùng thật rộng hơn vùng khai ở lộ trình: thêm `labels-batches.ts`, `api-surface.ts`, lệnh nộp, lệnh cấp khoá, `CONTEXT.md`, `AGENTS.md`.
- Chỉ viết mã sau khi NB2 đã áp xong trên máy thu (giám sát giao 28/12).
- Phép đo chạm DB chạy ở M5 trên DB dùng một lần. Bước áp trên DB máy thu chỉ chạy sau khi gộp, dưới khoá máy, đúng hồ sơ áp đã ký.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-30:
  - Ngoài-1: lô có ô ghi sai kiểu thì cửa nộp báo lỗi chung của máy chủ, không nói thẻ nào sai; lô không được ghi.
  - Ngoài-3: lùi lúc mất kết nối kho thì bước lùi vẫn báo xong và xoá tệp khoá, trong khi khoá còn hiệu lực trong kho; phải đếm lại khoá sống rồi thu hồi lần nữa.
  - Ngoài-4: phép kiểm «ca đo cũ không bị nới» chỉ so dòng có chữ assert, có thể lọt một kỳ vọng bị sửa ở dòng nối.
  - Ngoài-5: phép kiểm «nhãn cũ còn nguyên» sau khi áp chưa được thử với một nhãn cũ bị đổi thật.
  - Ngoài-6: phép kiểm «không chạm công cụ Zalo» chưa có đối chứng; việc từ chối ở cửa vẫn được đo riêng.
  - Trong hợp đồng, AC-2: cửa xem ảnh tin chưa được chứng là từ chối khoá trợ lý, vì ảnh thử không có thật nên ai gọi cũng nhận 404.
