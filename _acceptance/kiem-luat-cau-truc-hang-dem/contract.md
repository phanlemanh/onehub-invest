---
schema_version: 1
feature: "Người vận hành mở trang Chất lượng trên Ops và thấy tám kiểm luật cấu trúc danh bạ của đêm qua, mỗi kiểm một số vi phạm và đường theo ngày; có vi phạm mới thì kiểm đỏ"
slug: kiem-luat-cau-truc-hang-dem
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [ui, cli]
status: signed-off
approved_by: Mạnh
approved_at: 2027-01-02
design_doc: docs/superpowers/specs/2026-12-30-kiem-luat-cau-truc-hang-dem-design.md
lo_trinh_ma: LC3
---

# Acceptance Contract: kiem-luat-cau-truc-hang-dem

## Context

Ngày 02/12 Mạnh chốt mười hai luật cấu trúc danh bạ. Luật có trên giấy, nhưng không phép kiểm nào báo khi luật bị phá. Tám luật L1–L8 kiểm được bằng dữ liệu.

Ô đổi trên màn: số kiểm luật danh bạ có kết quả của đêm qua trên `/ops/quality`, từ 0 lên 8 trên 8. Lệnh đo: E10b.

**Từ dùng trong hồ sơ.** «Vi phạm»: một vật sai luật, đơn vị theo bảng phủ ca của thiết kế (nút, cặp nút, toà). «Vi phạm cũ»: đã có từ đêm đầu kiểm chạy và chưa hết; L8 và phần «trỏ nút nghỉ» của L7 không có vi phạm cũ, vì ngày 02/12 đã là 0. «Vi phạm mới»: mọi vi phạm khác. «Không đo được»: thiếu bảng, không có vật nào để xét, một dự án S16 mà lần thu mới nhất không dòng nào khai cao hay thấp tầng (L4), bảng phân khu của nguồn rỗng (L6), câu đếm hỏng hay hết giờ. Số của L7 là tổng số nút bị trỏ sai và số cặp phân khu, dự án lệch nhau. «Tin đã gỡ»: tin không còn trong `sale_offers`.

Source input: docs/plan/lo-trinh.json, hàng LC3; docs/architecture/mo-hinh-danh-ba-du-an.md §3.2; lời giám sát 30/12.

## Criteria

- AC-1 (cross-layer): Given bản chép DB máy thu, When chạy tám kiểm, Then mỗi số bằng số của câu đếm độc lập viết trước (`dem/dem-so.sql`), lệch 0; hồ sơ ghi số ấy cạnh mốc 02/12 và nêu lý do từng chỗ khác.
- AC-2 (cross-layer): Given DB thử có một danh bạ sạch, When cấy một vi phạm của một luật, Then đúng kiểm của luật ấy tăng một và nêu tên vật, bảy kiểm kia không đổi; bỏ điều kiện của luật trong mã thì ca ấy đỏ. Đủ tám luật, L3 cả gốc và phân khu, L7 đủ ba kiểu. Hai ca chồng khai trước: tin trỏ vào nút loại toà phạm cả L1 lẫn L7; gốc «X_CT» khi đã có gốc «X» phạm cả L2 lẫn L3.
- AC-3 (cross-layer): Given các vật giống vi phạm mà không phải (cột 4 của bảng phủ ca), When chạy, Then không kiểm nào đếm chúng.
- AC-4: Given lối được chọn ở Hỏi-1, When so với đêm trước, Then theo lối khuyến nghị: 0 vi phạm là «đạt», chỉ có vi phạm cũ là «còn vi phạm cũ», có vi phạm mới là «không đạt» và nêu số mới; còn đỏ chừng nào vi phạm mới còn có mặt. Một vi phạm cũ hết và một vi phạm mới sinh trong cùng đêm, tổng không đổi, vẫn đỏ. Vi phạm đã hết rồi quay lại là mới; riêng vi phạm cũ của L7 phải vắng bảy đêm đo được liền nhau mới coi là hết. Theo lối kia, đúng chữ bảng luật: L1, L4, L5, L6, L7, L8 còn vi phạm là «không đạt»; L2, L3 chỉ «không đạt» khi có vi phạm mới.
- AC-5 (cross-layer): Given chuỗi đo chạy nhiều lần mỗi ngày, When qua 06:00 giờ Việt Nam, Then mỗi luật có đúng một dòng cho ngày ấy; lượt sau trong ngày không đo lại; đo lại bằng tay thì thay đúng tám dòng của ngày ấy; dòng của ngày khác và kiểm khác giữ nguyên.
- AC-6 (cross-layer): Given một luật không đo được, When chạy, Then dòng của luật ấy là «không đo được» kèm lý do, không bao giờ là «đạt», và tập vi phạm cũ giữ nguyên; luật đã đếm xong vẫn có số, kể cả khi nhiều luật cùng hết giờ. Bước đo hỏng thì mã thoát của chuỗi không đổi, lượt đồng bộ kế vẫn chạy, và một ngày thử tối đa ba lần.
- AC-7: Given có dòng của ít nhất một ngày, When mở `/ops/quality`, Then khối «Luật cấu trúc danh bạ» có tám ô: tên luật bằng lời, số vi phạm, kết quả, số mới, tối đa năm ví dụ, đường theo ngày có mức 0; số bằng dòng đã lưu; ngày không đo để hở. Có trạng thái đang tải, chưa có số, đọc hỏng kèm «Thử lại», và «Chưa đo từ ngày …». Đọc được ở 375 và 1280 px, sáng và tối, bằng bàn phím và trình đọc màn hình.
- AC-8 (cross-layer): Given dòng đã đồng bộ, When mở trang trên máy chủ, Then thấy cùng số; dòng không có mã tin, mã dự án của nguồn, SĐT hay tên nguồn thật, có thì không ghi; bảng «Kiểm chất lượng» không lặp tám dòng này; báo cáo buổi sáng chỉ đếm kiểm «không đạt».
- AC-9 (cross-layer): Given lượt đo chạy trọn, When so trước và sau, Then danh bạ, phát biểu, tin và thẻ duyệt không đổi dòng nào; nhánh không thêm migration, không sửa đường gửi cloud, lịch chạy hay `450_dq_checks.sql`.
- AC-10: Given đã gộp, When qua lượt đo đầu trên máy thu, Then đủ tám dòng, số bằng câu đếm độc lập chạy ngay sau; `ap.md` có lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau, và chỗ nào tăng so với số ngày 30/12.

## Coverage

- Trục A, luật: L1 | L2 | L3 | L4 | L5 | L6 | L7 | L8 [thước CE: bảng §3.2 có mười hai luật; L9, L11, L12 không có kiểm dữ liệu; L10 kiểm bản khai của bộ nạp, thuộc LC1]
- Trục B, vật gặp: vi phạm | giống vi phạm mà không phải | không đo được [thước CE: bảng phủ ca ở thiết kế §2, 13 dòng, số đếm lúc 14:41 ngày 30/12 trên bản chép DB máy thu lấy lúc 13:27, `dem/ket-qua-3012.md`]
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

- Nháp cho giám sát, chưa trình Mạnh. Câu đếm đã chạy một lần ngày 30/12, chỉ đọc. Hồ sơ đã qua hai lượt soát độc lập.
- Hạng T2: giám sát phán 30/12, vì thiết kế gọi bước đo từ `pipeline/do-lam-giau.mjs` nên không chạm tệp nào trong `t3_paths`. Lúc viết mã phải chạm vùng ấy thì nâng T3 và báo giám sát.
- Theo số ngày 30/12, bảy trong tám kiểm có vi phạm; riêng L8 bằng 0. Năm hàng sửa DA8, DA12, DA19, DA38, DA62 chưa có lịch.
- L4 theo trường nguồn khai ra 41 toà, `v_toa_l4` ra 25 trên cùng DB; view ấy còn giữ việc khác ở đường cloud, không sửa ở đây.
- Bỏ điều kiện «0/660 dự án có cha» của lộ trình: ROADMAP §3 mục 81 (23/12) cho dự án đứng một mình, nên không có cha không còn là sai.
- Viết mã sau khi BT34 vào main, vì cùng sửa trang Chất lượng.
- Hình trên thẻ là phác tĩnh. Bản bấm được chưa có.
- Trang Ops của máy chủ hiện tối đa năm tên toà thấp tầng làm ví dụ ở L4. Tên toà là thông tin dự án công khai (ROADMAP §3 mục 38).
- Giới hạn của L7: khi danh bạ có dự án con, tin gắn dự án cha mà phân khu thuộc dự án con sẽ bị đếm là lệch. Đếm ngày 02/01/2027 trên bản chép DB máy thu lấy 13:27 ngày 30/12: 0 trong 802 dự án có dự án cha, 0 tin gắn vào. Phép đo của AC-1 đỏ khi số ấy khác 0; lúc đó sửa L7 theo cây dự án.
- Chạy ca DB: trong cụm dùng một lần, `pg_cron` giữ một phiên vào DB gốc và tự nối lại, nên `CREATE DATABASE … TEMPLATE <DB gốc>` bị từ chối (mã 55006). Cách chặn: cắt phiên ấy một lần bằng `pg_terminate_backend`, chép ngay ra một khuôn riêng, thử lại tối đa năm lần khi gặp 55006, rồi chép mọi ca từ khuôn riêng. Mẫu: hàm `before` của `pipeline/tests/luat-danh-ba.itest.mjs`.
- Câu đếm độc lập đổi một lần sau khi đã thấy số (Mạnh cho sửa 02/01/2027): gộp hai kiểu gõ dấu trước khi so ở L2 và L3. L2 từ 26 thành 27 vì hai dự án 246 và 875 cùng tên «The Sóng»; bảy số còn lại không đổi.
- Đường nền chưa chạy.
- Known limits — chọn ở Cổng Bằng chứng 2027-01-02:
  - Ngoài-1: Nếu sau này tên gọi nội bộ của thông tin phân khu đổi, kiểm thứ bảy có thể lặng lẽ bỏ sót các cặp phân khu và dự án lệch nhau mà không báo lỗi.
  - Ngoài-2: Nếu danh sách tên gọi dùng chung đổi, bằng chứng của các kiểm này không tự được đánh dấu là cần chạy lại.
  - Ngoài-4: Nếu phần đo đổi tên một con số phụ, dòng chú thích (số căn, số dự án chưa duyệt) có thể biến mất khỏi trang Chất lượng mà phép kiểm vẫn xanh.
  - Ngoài-5: Phép kiểm tờ áp có thể báo số chạy thử đã khớp dù lần đối chiếu gần nhất bị lệch hoặc cũ; sau khi áp phải đếm lại độc lập trên máy thu.
  - Ngoài-6: Phép kiểm phạm vi không phát hiện khi một thay đổi sau này đổi lịch chạy nền.
  - Ngoài-7: Phép kiểm không báo khi câu đếm đối chiếu bị sửa sau khi đã thấy kết quả; lần sửa 02/01 được Mạnh duyệt và ghi trong sổ.
