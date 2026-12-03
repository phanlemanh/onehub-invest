---
schema_version: 1
feature: Nhà đầu tư mở một tin căn hộ S03 mà toà hoặc phân khu chưa đối chiếu với Danh bạ và thấy tên toà, phân khu đúng như bài viết dưới nhãn «theo tin đăng», thay cho không có gì
slug: hien-toa-phan-khu-nguyen-van
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [ui, db, cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-02T08:32:00Z
design_doc: docs/superpowers/specs/2026-12-02-hien-toa-phan-khu-nguyen-van-design.md
---

# Acceptance Contract: hien-toa-phan-khu-nguyen-van

## Context

Hàng PL37, mốc MS5a. VT0 (#646) đã hiện «Toà · theo tin đăng» từ `sale_offers.block_raw`. Đọc gộp S03 đọc ra toà, phân khu cho
nhiều tin mà `block_raw` trống nhưng kết quả chỉ ở máy thu. Đo bản chép M5 (28/11): 945 tin căn hộ S03 chưa gắn nút, không
`block_raw`, có toà hoặc phân khu đọc gộp đạt ba điều kiện. Hàng này đưa phần đó lên Trang tin dưới cùng nhãn VT0, mỗi tin tối
đa một dòng toà và một dòng phân khu. Không đổi bộ phân xử, không gắn nút. Bảng phủ ca: design doc mục 3.

## Criteria

### AC-1 — Chỉ giá trị nằm trong câu trích có thật mới được điền
Given DB của riêng lượt với ma trận bài viết trước: căn cứ {chu_bai, kien_thuc_nghe, ngu_canh_nhom, anh} × trich_ok {đúng, sai}
× câu trích {có trong chữ bài, không có} × giá trị {nằm trong câu trích, khác câu trích} cho toà và cho phân khu,
When chạy bước điền nguyên văn,
Then `building_name_post` / `subdivision_name_post` mang đúng giá trị nguyên văn chỉ ở ô căn cứ chu_bai · trich_ok · trích có
trong bài · giá trị trong trích; mọi ô khác NULL — kể cả ô cấy có câu trích thật mà giá trị khác câu trích.

### AC-2 — Một tin một giá trị, bài mâu thuẫn thì không điền
Given tin nhiều bài: các bài đạt cùng một toà (khác hoa thường, dấu chấm), các bài đạt hai toà khác nhau, một bài đạt và một bài
trượt; cùng ma trận cho phân khu,
When chạy bước điền,
Then cùng một toà → một giá trị (nguyên văn của bài mới nhất); hai toà khác nhau → NULL; bài trượt không ảnh hưởng bài đạt.

### AC-3 — Tin đã gắn nút không mang giá trị nguyên văn, không gắn thêm, không vào so giá
Given tin đã gắn nút (offer_building status gan, mức toà và mức vùng), tin xung đột, tin chưa gắn,
When chạy bước điền rồi đọc `offer_building`, `offer_registry_link`, `field_assertions` và danh sách so giá theo toà,
Then tin đã gắn nút có hai cột NULL; tin xung đột được xét như tin chưa gắn (điền khi đạt AC-1, AC-2); băm của `offer_building`, `offer_registry_link`, `field_assertions` và nhóm so giá theo toà
trước và sau bước điền bằng nhau; `block_raw` không đổi trên mọi tin.

### AC-4 — Lên cloud không mang tên nguồn, không tự áp DDL
Given hai cột mới trong `CLOUD_ALLOW.sale_offers` và một tin có giá trị chứa tên nguồn thật trong bảng nguồn thử,
When dựng mẻ sync (chạy khô) và soát diff,
Then mẻ có hai cột; giá trị chứa tên nguồn thật về NULL; diff không có lời gọi DDL hay ghi cloud ngoài `ap.md`; `ap.md` có đủ
năm thứ (lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau) và ghi rõ chờ lời riêng của Mạnh.

### AC-5 — Trang tin hiện đúng một dòng toà và một dòng phân khu theo tin đăng
Given tập tin viết trước trên lược đồ tạm: chưa gắn có `block_raw`; chưa gắn không `block_raw` có toà nguyên văn; có cả
`block_raw` lẫn toà nguyên văn; chỉ phân khu; toà và phân khu; không gì,
When dựng HTML thật của Trang tin qua loader thật,
Then mỗi tin đúng như bảng viết trước: dòng «Toà · theo tin đăng» mang `block_raw` khi có, toà nguyên văn khi `block_raw` trống;
dòng «Phân khu · theo tin đăng» khi có phân khu; không tin nào có hai dòng toà; tin không gì không có dòng nào và không chữ
«chưa biết».

### AC-6 — Tin đã gắn nút hiện tên Danh bạ, không hiện nhãn «theo tin đăng» (theo Hỏi-2)
Given lược đồ tạm có `offer_registry_link` và `registry_buildings` với tin gắn mức toà và mức vùng, và lược đồ tạm không có hai
bảng ấy,
When dựng HTML Trang tin,
Then có bảng: dòng «Toà» (hay «Phân khu») mang tên Danh bạ, không dòng «theo tin đăng»; không bảng: trang như trước hàng (dòng VT0).

### AC-7 — Cột mới vắng trên cloud thì trang không lỗi
Given lược đồ tạm không có hai cột mới,
When dựng Trang tin và trang Bán, Cho thuê,
Then trang trả 200, Thông số như trước hàng; loader dò cột một lần, không truy vấn lỗi.

### AC-8 — Nhãn trong CONTEXT.md, không chữ tên nguồn trên cổng
Given CONTEXT.md và HTML dựng thật,
When soát thuật ngữ và quét HTML,
Then CONTEXT.md có «Phân khu · theo tin đăng» (code `subdivision_name_post`) và dòng «Toà · theo tin đăng» có thêm code
`building_name_post`; nhãn trên HTML lấy từ hằng dùng chung; HTML không có mã nguồn S0x hay tên nguồn của bảng nguồn thử.

### AC-9 — Số tin hiện toà hoặc phân khu trên dữ liệu máy thu tăng, báo trước và sau
Given bản chép DB máy thu ở M5, chỉ đọc, sau khi chạy bước điền trên một bản sao lược đồ,
When đếm qua loader và `offerFacts` thật, so câu đếm độc lập,
Then in số tin căn hộ S03 có dòng toà hoặc phân khu trước và sau, tách phần tăng từ đọc bài (toà, phân khu riêng) và phần tên Danh
bạ (khi `offer_registry_link`, `registry_buildings` có mặt — thiếu thì dựng trong cùng giao dịch ROLLBACK từ migration VT1), số tin
đã gắn nút còn mang nhãn «theo tin đăng», và dải ngưỡng của ô (sống ≥ 1.000 · iterate · chết < 500); lệch 0 giữa hai cách đếm;
phần tăng toà > 0 và phần tăng phân khu > 0; tin đã gắn nút còn nhãn = 0 khi hai bảng có mặt; 20 giá trị điền mẫu mỗi cột qua
câu SQL độc lập đều nằm trong câu trích và câu trích nằm trong chữ bài.

### AC-10 — Màn nhìn thấy (ui-observed)
Given dev server của worktree trên bản chép DB máy thu,
When mở Trang tin của một tin mỗi ca (toà theo tin, phân khu theo tin, cả hai, không gì, đã gắn nút có tên Danh bạ) ở 1280 px sáng và 390 px tối,
Then thấy đúng dòng như bảng trạng thái của design doc; 390 px không cuộn ngang.

## Coverage

Trục (đếm trên bản chép M5, design doc mục 3): gắn nút {đã gắn, xung đột, chưa gắn} [AC-3, AC-6] · `block_raw` {có, trống}
[AC-5] · đọc gộp toà {một giá trị đạt, hai giá trị đạt, trượt điều kiện, không} [AC-1, AC-2] · phân khu {đạt, không} [AC-1, AC-5]
· căn cứ × trich_ok × trích-trong-bài × giá-trị-trong-trích [AC-1] · cloud {có cột, chưa có cột} [AC-4, AC-7] · bảng VT1 trên
cloud {có, không} [AC-6] · đầu ra phía sau {Trang tin, so giá theo toà, gắn nút, sync} [AC-3, AC-4, AC-5].
Thước CE: mỗi ô có ≥ 1 AC. `[CE chưa kiểm chứng]` ô «bảng VT1 có trên cloud»: chỉ lược đồ tạm, cloud chưa áp VT1.

## Đường đo

- «Số tin hiện toà hoặc phân khu tăng ≥ 1.000» ← AC-9 (máy thu); trên cloud đo sau DDL và sync (lời Mạnh), cùng thước.
- «0 tin hiện giá trị ngoài câu trích» ← AC-1 (ma trận cấy) và AC-9 (đếm thật đi qua cùng luật).
- «0 tin nguyên văn vào so giá theo toà hay tạo liên kết nút» ← AC-3.
- «0 tin đã gắn nút mang nhãn theo tin đăng» ← AC-3, AC-6.

## Out of scope

- Đổi bộ phân xử, gắn thêm tin vào nút (PL20, MS3).
- Nhãn «theo danh bạ» kèm địa chỉ toà (VT2).
- S05, S06 và thẻ trang danh sách.
- Tự áp DDL hay tự ghi lên cloud: chỉ theo `ap.md` sau lời riêng của Mạnh.

## Notes

- Known limits — chọn ở Cổng Bằng chứng 2026-12-03:
  - Ngoài-2: Nếu mã lên trước khi 159 được áp lên máy thu, log mỗi đêm in một cảnh báo lỗi giả; dữ liệu không hỏng.
  - Ngoài-3: Cảnh báo của lượt đồng bộ không đếm tên toà, phân khu bị che vì chứa tên nguồn; việc che vẫn đúng.
  - Ngoài-5: Phép đối chứng của số đo E9 có thể báo đạt dù luật kiểm giá trị trong câu trích bị bỏ; các kiểm tra khác vẫn chặn.
- Hỏi-1 (DDL cloud) và Hỏi-2 (tên Danh bạ ở PL37 hay VT2): sổ quyết định.
- Ngưỡng «0 tin đã gắn nút mang nhãn theo tin đăng» trên cloud chỉ đạt được khi bảng VT1 đã áp trên cloud: thiếu bảng, trang giữ
  dòng VT0 cho tin đã gắn (AC-6 nhánh dự phòng). Câu này đi cùng Hỏi-2 ở Cổng Phạm vi.
- Ngoài-2 (máy định tuyến 2026-12-03, đề xuất S4 known-limits): Nếu mã lên trước khi cấu trúc dữ liệu được áp lên máy thu, mỗi đêm log sẽ in một cảnh báo lỗi giả thay vì dòng báo chưa áp. Dữ liệu không bị hỏng. — `pipeline/transform-zalo.mjs`
- Ngoài-3 (máy định tuyến 2026-12-03, đề xuất S4 known-limits): Người vận hành không thấy trong dòng cảnh báo của lượt đồng bộ có bao nhiêu tên toà hay phân khu bị che vì chứa tên nguồn. Việc che vẫn diễn ra đúng. — `pipeline/sync-cloud.mjs`
- Ngoài-5 (máy định tuyến 2026-12-03, đề xuất S4 known-limits): Phép thử đối chứng của số liệu trên máy thu có thể vẫn báo đạt dù luật kiểm giá trị trong câu trích bị bỏ, nên bằng chứng này yếu hơn vẻ ngoài. Các kiểm tra khác của hợp đồng vẫn chặn lỗi đó. — `_acceptance/hien-toa-phan-khu-nguyen-van/probes/do-may-thu.mts`
