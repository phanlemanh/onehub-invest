---
schema_version: 1
feature: "Người vận hành mở trang Chất lượng trên Ops và thấy tám kiểm luật cấu trúc danh bạ của đêm qua, mỗi kiểm một số vi phạm và đường theo ngày; có vi phạm mới thì kiểm đỏ"
slug: kiem-luat-cau-truc-hang-dem
owner: phanlemanh@gmail.com
risk_tier: T3      # giám sát xếp 30/12; thiết kế không chạm t3_paths, xem Notes
surfaces: [ui, cli]
status: draft
approved_by:
approved_at:
design_doc: docs/superpowers/specs/2026-12-30-kiem-luat-cau-truc-hang-dem-design.md
lo_trinh_ma: LC3
---

# Acceptance Contract: kiem-luat-cau-truc-hang-dem

## Context

Ngày 02/12 Mạnh chốt mười hai luật cấu trúc danh bạ. Luật có trên giấy, nhưng không phép kiểm nào báo khi luật bị phá. Tám luật L1–L8 kiểm được bằng dữ liệu.

Ô đổi trên màn: số kiểm luật danh bạ có kết quả của đêm qua trên `/ops/quality`, từ 0 lên 8 trên 8. Lệnh đo: E10b.

**Từ dùng trong hồ sơ.** «Vi phạm»: một vật sai luật, đơn vị theo bảng phủ ca của thiết kế (nút, cặp nút, toà). «Vi phạm cũ»: đã có từ đêm đầu kiểm chạy và chưa hết; L8 và phần «trỏ nút nghỉ» của L7 không có vi phạm cũ, vì ngày 02/12 đã là 0. «Vi phạm mới»: mọi vi phạm khác. «Không đo được»: thiếu bảng, không có vật nào để xét, nguồn không còn khai cao hay thấp tầng, câu đếm hỏng hay hết giờ. «Tin đã gỡ»: tin không còn trong `sale_offers`.

Source input: docs/plan/lo-trinh.json, hàng LC3; docs/architecture/mo-hinh-danh-ba-du-an.md §3.2; lời giám sát 30/12.

## Criteria

- AC-1 (cross-layer): Given bản chép DB máy thu, When chạy tám kiểm, Then mỗi số bằng số của câu đếm độc lập viết trước (`dem/dem-so.sql`), lệch 0; hồ sơ ghi số ấy cạnh mốc 02/12 và nêu lý do từng chỗ khác.
- AC-2 (cross-layer): Given DB thử có một danh bạ sạch, When cấy một vi phạm của một luật, Then đúng kiểm của luật ấy tăng một và nêu tên vật, bảy kiểm kia không đổi; bỏ điều kiện của luật trong mã thì ca ấy đỏ. Đủ tám luật, L3 cả gốc và phân khu, L7 đủ ba kiểu. Một ngoại lệ khai trước: tin trỏ vào nút loại toà phạm cả L1 lẫn L7, nên cả hai kiểm tăng.
- AC-3 (cross-layer): Given các vật giống vi phạm mà không phải (cột 4 của bảng phủ ca), When chạy, Then không kiểm nào đếm chúng.
- AC-4: Given lối được chọn ở Hỏi-1, When so với đêm trước, Then theo lối khuyến nghị: 0 vi phạm là «đạt», chỉ có vi phạm cũ là «còn vi phạm cũ», có vi phạm mới là «không đạt» và nêu số mới; còn đỏ tới khi vi phạm mới hết. Một vi phạm cũ hết và một vi phạm mới sinh trong cùng đêm, tổng không đổi, vẫn đỏ. Vi phạm đã hết rồi quay lại là mới; riêng L7, L8 phải vắng bảy đêm đo được liền nhau mới coi là hết. Theo lối kia: còn vi phạm là «không đạt», số mới vẫn hiện.
- AC-5 (cross-layer): Given chuỗi đo chạy nhiều lần mỗi ngày, When qua 06:00 giờ Việt Nam, Then mỗi luật có đúng một dòng cho ngày ấy; lượt sau trong ngày không đo lại; đo lại bằng tay thì thay đúng tám dòng của ngày ấy; dòng của ngày khác và kiểm khác giữ nguyên.
- AC-6 (cross-layer): Given một luật không đo được, When chạy, Then dòng của luật ấy là «không đo được» kèm lý do, không bao giờ là «đạt», và tập vi phạm cũ giữ nguyên; luật đã đếm xong vẫn có số, kể cả khi nhiều luật cùng hết giờ. Bước đo hỏng thì mã thoát của chuỗi không đổi, lượt đồng bộ kế vẫn chạy, và một ngày thử tối đa ba lần.
- AC-7: Given có dòng của ít nhất một ngày, When mở `/ops/quality`, Then khối «Luật cấu trúc danh bạ» có tám ô: tên luật bằng lời, số vi phạm, kết quả, số mới, tối đa năm ví dụ, đường theo ngày có mức 0; số bằng dòng đã lưu; ngày không đo để hở. Có trạng thái đang tải, chưa có số, đọc hỏng kèm «Thử lại», và «Chưa đo từ ngày …». Đọc được ở 375 và 1280 px, sáng và tối, bằng bàn phím và trình đọc màn hình.
- AC-8 (cross-layer): Given dòng đã đồng bộ, When mở trang trên máy chủ, Then thấy cùng số; dòng không có mã tin, mã dự án của nguồn, SĐT hay tên nguồn thật, có thì không ghi; bảng «Kiểm chất lượng» không lặp tám dòng này; báo cáo buổi sáng chỉ đếm kiểm «không đạt».
- AC-9 (cross-layer): Given lượt đo chạy trọn, When so trước và sau, Then danh bạ, phát biểu, tin và thẻ duyệt không đổi dòng nào; nhánh không thêm migration, không sửa đường gửi cloud, lịch chạy hay `450_dq_checks.sql`.
- AC-10: Given đã gộp, When qua lượt đo đầu trên máy thu, Then đủ tám dòng, số bằng câu đếm độc lập chạy ngay sau; `ap.md` có lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau.

## Coverage

- Trục A, luật: L1 | L2 | L3 | L4 | L5 | L6 | L7 | L8 [thước CE: bảng §3.2 có mười hai luật; L9, L11, L12 không có kiểm dữ liệu; L10 kiểm bản khai của bộ nạp, thuộc LC1]
- Trục B, vật gặp: vi phạm | giống vi phạm mà không phải | không đo được [thước CE: bảng phủ ca ở thiết kế §2, 13 dòng, số đếm trên DB máy thu 02/12 và 23/12; đếm lại chờ giám sát xếp máy]
- Trục C, so với đêm trước: không có | chỉ cũ | mới | đổi chỗ | quay lại | đêm trước không đo được | đổi cách đếm [thước CE: mọi quan hệ giữa hai tập khoá, thiết kế §4] → AC-4, AC-6
- Trục D, bên đọc: khối mới | bảng chung | báo cáo sáng | cloud | các hàng sửa danh bạ [thước CE: tìm `dq_check_results` trên toàn kho ngày 30/12] → AC-7, AC-8

## Đường đo

- Thước: số kiểm luật danh bạ có kết quả của đêm qua, từ 0 lên 8 · số từ: đếm dòng `luat-danh-ba:%` của ngày trong `dq_check_results` có `status` khác `skip` · bảo đảm bởi: AC-5, AC-6, AC-10

## Out of scope

- Sửa bất kỳ vi phạm nào: việc của DA8, DA12, DA19, DA38, DA62. Kiểm chỉ báo.
- Chặn bộ nạp đúc thêm vật sai luật: LC1.
- Danh sách đầy đủ và nút xử từng vi phạm trên màn: chỉ có số và tối đa năm ví dụ.
- Miễn cho cặp «đã có thẻ» ở L2, L5: chưa có chỗ lưu thẻ; DA62 và DA19 thêm khi dựng.
- Gửi cảnh báo ra ngoài Ops (issue, tin nhắn): VH6 và các hàng vòng canh.
- L4 trên nguồn khác S16: S08 chỉ nạp cao tầng, S09 chưa nạp căn thấp tầng. Khi LC6 nạp thì LC6 thêm nguồn vào kiểm.
- Nút nhận một vi phạm mới là «đã biết» trên màn: kiểm đỏ tới khi sửa. Báo cáo sáng đã có chỗ khai «đã biết» kèm hạn.
- 64 toà cỡ dãy của S09 chưa có căn: hiện số kèm ở L4, không tính vi phạm.

## Notes

- Nháp cho giám sát, chưa trình Mạnh. Chưa chạy câu nào trên DB; câu đếm đã có một lượt đọc soát độc lập; bản sửa sau đó chưa có người thứ hai đọc.
- Hạng: lộ trình ghi T2, giám sát ghi T3 ngày 30/12. Thiết kế gọi bước đo từ `pipeline/do-lam-giau.mjs` nên không chạm tệp nào trong `t3_paths`. Giữ T3 tới khi giám sát phán.
- Bảy trong tám kiểm sẽ có vi phạm ngay đêm đầu. Năm hàng sửa chúng chưa có lịch.
- L4 theo trường nguồn khai nên ra số lớn hơn `v_toa_l4`; view ấy còn giữ việc khác ở đường cloud, không sửa ở đây.
- Viết mã sau khi BT34 vào main, vì cùng sửa trang Chất lượng.
- Hình trên thẻ là phác tĩnh. Bản bấm được dựng sau khi giám sát chốt hướng, trước khi trình Mạnh.
- Đường nền chưa chạy: giám sát chưa cần khe M5 cho bước này.
