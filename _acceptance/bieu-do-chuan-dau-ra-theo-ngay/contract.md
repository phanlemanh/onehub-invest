---
schema_version: 1
feature: Người vận hành mở Ops và thấy mỗi nguồn đang thu một hình số thu theo ngày, kèm mức phải có và ngày nào lệch chuẩn nào
slug: bieu-do-chuan-dau-ra-theo-ngay
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [ui, ops, cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-26
design_doc: docs/superpowers/specs/2026-12-26-bieu-do-chuan-dau-ra-theo-ngay-design.md
---

# Acceptance Contract: bieu-do-chuan-dau-ra-theo-ngay

## Context

Ở phiên nghiệm thu BT21 ngày 26/12, Mạnh nói bảng chữ của một thời điểm không cho biết số đúng hay sai: «Tôi nhìn trên ops và có biểu đồ mới dùng
được… tôi phải có cảm nhận số đó đúng hay sai diễn biến theo thời gian». Hàng C2 lưu số mỗi ngày; vòng này vẽ số ấy lên Ops.

Ô đổi trên màn: số nguồn đang thu có hình theo ngày kèm mức trên Ops máy thu, từ 0 lên 7 trên 7 (sáu ở trang Thu thập, S02 ở trang Chất lượng). Lệnh đo: E10.

Source input: hàng BT34 của `docs/plan/lo-trinh.json`; lời Mạnh 26/12/2026 08:13 và 08:16 («BT21 quyết: lặp thêm»); khuôn dòng C2 chốt với API3 cùng ngày.

## Criteria

- AC-1: Given C2 đã ghi dòng cho nguồn đang thu, When mở trang Thu thập, Then mỗi nguồn đang thu trừ S02 có một hình cột số thu theo ngày và một
  đường số đo của chuẩn «đủ»; mỗi điểm bằng đúng số trong dòng đã lưu; cột đứng ở ngày trọn mà số ấy thuộc về (dòng đo ngày hôm sau), dấu và đường đứng ở ngày đo.
- AC-2: Given dòng có mức, When hình dựng, Then mức «đủ» và trần số mục một ngày là đường kẻ có chữ mang đúng số trong dòng; đổi mức ở tệp mức
  chuẩn thì đường kẻ đổi theo mà không sửa mã giao diện; nguồn không có trần, chưa khai mức, hay mức
  chưa ghi ai duyệt thì không kẻ và nói đúng tình trạng nào bằng chữ.
- AC-3: Given một ngày không có số, When hình dựng, Then ngày chưa đo để hở, đường không nối qua, nhãn ghi «chưa đo»; lượt chạy ra 0 mục hiện «0»; ngày nguồn hằng
  ngày không có lượt nào hiện «0», nguồn hằng tuần để trống; bản không đọc được số mục có dấu riêng, phần đọc được vẫn vẽ; hôm nay chưa trọn thì không có
  cột. Luật này áp như nhau cho ngày cũ dựng lại.
- AC-4: Given bốn kết luận có thể có của mỗi chuẩn, When nhìn một ngày, Then thấy chuẩn nào đạt, lệch, không đo được, chưa khai bằng dấu khác hình chứ
  không chỉ khác màu; số đã quá cũ không
  vẽ như số mới; rê chuột hay phím mũi tên hiện tên chuẩn, số đo và mức bằng tiếng Việt; nhãn đầu mỗi nguồn nêu tên chuẩn đang lệch.
- AC-5: Given bản thu cũ còn trên máy thu, When chạy lệnh dựng lại số thu (Hỏi-2), Then mỗi nguồn đang thu có đúng một dòng tối đa 60 ngày, số mỗi ngày
  bằng số đếm từ tệp mô tả; chạy lại không nhân dòng, không đụng dòng nào của kiểm khác; chế độ thử không ghi gì; ngày có cả hai thì số của C2 được vẽ.
- AC-6: Given S02 là nguồn hiệu chuẩn, When mở trang Thu thập ở máy thu hay máy chủ, Then không số S02 nào có trong HTML, dữ liệu gửi xuống trình
  duyệt hay API của trang ấy; hình của S02 chỉ ở trang Chất lượng (Hỏi-3).
- AC-7: Given chưa có dòng nào, bước đo đã đứng nhiều ngày, đọc DB hỏng, một dòng hỏng JSON, một nguồn vừa tạm dừng hay một nguồn mới, When mở trang, Then
  khối nói rõ chưa có số, «Chưa đo từ ngày …», hay không đọc được kèm «Thử lại»; bước đo đứng thì hình cũ còn nguyên và nhãn mang ngày đo; nguồn khác và phần
  còn lại của trang vẫn dựng; nguồn tạm dừng mất hình từ lượt đo kế tiếp; nguồn mới tự có hình.
- AC-8: Given máy chủ chỉ có bảng đã đồng bộ, When mở trang Thu thập trên máy chủ, Then thấy cùng hình với máy thu; ở mọi nơi chỉ có mã S0x, không tên
  nguồn thật; bảng «Kiểm chất lượng» không có thêm dòng của số thu cũ.
- AC-9: Given màn 375 và 1280 px, sáng và tối, When mở trang, Then mọi hình đọc được, không cuộn ngang, chữ không đè nhau; chọn 14, 30, 60 ngày đổi hình
  tại chỗ.
- AC-10: Given máy thu thật sau khi áp, When mở Ops, Then hai trang thật có đủ 7 trên 7 nguồn đang thu có hình, số ở mỗi điểm trùng dòng đã lưu.

## Coverage

Quét bằng morphological-scan, preset ma trận kiểm (design doc mục «Không gian đã quét»).

- Trục một ngày của một nguồn, 6 giá trị × nguồn hằng ngày và hằng tuần, 12 ô → AC-1, AC-3.
- Trục kết luận: đạt · lệch · không đo được · chưa khai chuẩn, ở cả bốn ô → AC-4. Sáng 26/12 trên máy thu có 26 ô đạt, 2 lệch, hai loại kia 0 nên dựng bằng dữ
  liệu giả.
- Trục nguồn: hằng ngày (S02, S03, S06) · hằng tuần (S01, S08, S09, S10) · vừa tạm dừng · mới → AC-1, AC-6, AC-7.
- Trục chỗ đọc: Thu thập ở máy thu · Thu thập ở máy chủ · Chất lượng → AC-6, AC-8.
- Ai đọc dòng mới phía sau: khối này · bảng «Kiểm chất lượng» (loại ra) · báo cáo buổi sáng (chỉ đếm dòng đỏ, dòng này luôn «đạt») · gửi cloud (7 dòng) → AC-8.
- Chân ngành: để hở khi thiếu số, dải trạng thái theo thời gian [NGÀNH: Grafana].

## Đường đo

- Thước: số nguồn đang thu có hình theo ngày kèm mức, từ 0 lên mọi nguồn đang thu · số từ: E10 đọc trang thật trên máy thu · bảo đảm bởi: AC-1, AC-6, AC-10.
- Thước: mỗi điểm trùng dòng C2 của ngày ấy · số từ: E1 trên dữ liệu giả, E10 trên máy thu · bảo đảm bởi: AC-1, AC-10.
- Thước: ngày không có số hiện là trống; ngày lệch có dấu và tên chuẩn · số từ: E3, E4 · bảo đảm bởi: AC-3, AC-4.
- Thước: Mạnh nhìn bản mẫu ở Cổng Phạm vi · số từ: `design-pass.md` và chữ duyệt.

## Out of scope

- Dựng lại bốn chuẩn và đường «đủ» của những ngày trước đêm đầu C2: S06 và S02 không còn số cũ trong bảng.
- Tách số thu theo từng lịch của S01 và S09: C2 không tách, nên cột của hai nguồn này lên xuống theo lịch.
- Hình riêng cho kênh đuôi và kênh số người bán của S06; kết luận của hai kênh ấy vẫn nằm trong dấu «nhịp, trần».
- Sửa hay bỏ «Luồng 7 ngày»; đưa khối này vào API của trang Thu thập.
- Đổi mức chuẩn; báo động từ hình; sửa khuôn dòng C2; migration; đường gửi cloud.

## Notes

- Đứng trên C2: viết mã theo khuôn dòng đã chốt, chỉ gộp sau khi C2 vào main và có dòng thật.
- Lệnh dựng lại số cũ ghi DB máy thu nên cần khoá máy và hồ sơ áp đủ năm mục trước Cổng Bằng chứng. Số ấy lên cloud theo đường gửi sẵn có của bảng, trong đó
  có số thu theo ngày của S02, chỉ hiện ở trang Chất lượng.
- Known limits đã biết trước: ngày cũ chỉ có cột, không có dấu bốn chuẩn; S01 và S09 cao thấp theo hai lịch thu; C2 lỡ một ngày thì cột của ngày liền trước
  để hở cho tới khi chạy lại lệnh dựng số cũ.
- Lệnh kiểm sau áp là E10 chạy lại sau khi có dòng số cũ, ghi trong hồ sơ áp.
- Hồ sơ đã ký khai `components/ops/collections/**`, `ops/quality/**`, `lib/dq-checks.ts` trong `paths` sẽ cũ theo; danh sách thật chốt bằng lưới trước gộp ở bước
  kế hoạch. Lệnh mới nằm ngoài `scripts/chuan-dau-ra/` nên BT21 và C2 không phải ghim lại vì hàng này.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-30:
  - Trong-1 (AC-2): Mức chưa ai duyệt in như mức đã duyệt ở dòng chữ nhỏ dưới tiêu đề và ở nhãn ngày, thiếu chữ «đang chờ duyệt»; hôm nay mọi mức đều đã duyệt.
  - Trong-2 (AC-4): Nguồn mới chưa khai mức và chưa có số đo thì nhãn ngày in tên kỹ thuật «completeness.limit»; 7 nguồn hôm nay không rơi vào ca này.
  - Ngoài-1: Đổi cách dựng bản chạy thử hay dữ liệu giả của hai phép đo màn hình (E9, E10) không làm bằng chứng cũ đi.
  - Ngoài-2: Số đo của một ngày lưu thiếu một phần thì hình báo ngày đó thu 0, thay vì báo không đọc được.
  - Ngoài-3: Câu chỉ sang trang Chất lượng dữ liệu của S02 không bấm được, và chỉ nhắc S02 khi sau này có thêm nguồn hiệu chuẩn.
  - Ngoài-4: Đầu khối có thể ghi «không nguồn nào lệch» khi có nguồn không đọc được số đo mới nhất; nhãn riêng của nguồn ấy vẫn báo đúng.
  - Ngoài-5: Chữ cho ngày không đo được hay chưa khai chuẩn mới được thử trên số liệu dựng tay.
  - Ngoài-6: Với nguồn mới hay thước đổi tên, phép đối chiếu có thể báo khớp dù đường «đủ» chưa được so với số đã lưu.
  - Ngoài-7: Độ cao của đường trần trên hình chưa có phép kiểm, chỉ kiểm chữ của nhãn.
