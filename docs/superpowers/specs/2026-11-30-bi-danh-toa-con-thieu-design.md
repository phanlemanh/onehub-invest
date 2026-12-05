# DA75 bi-danh-toa-con-thieu — tin S03 ghi tên toà mà danh bạ đã có gắn được đúng toà

Hàng DA75 (mốc MS3, dựng trên PL20). Câu giao: «Tin căn hộ S03 ghi tên toà mà danh bạ đã có toà nhưng thiếu bí danh (Smart City;
H2, E1, E2) gắn được đúng toà». Cổng Đáng: build, Mạnh «Theo khuyến nghị» 30/11 08:21Z (câu 6, LUAT.md đợt).

## 1. Đo lại ở S1: lỗi không nằm ở bí danh

Đo 30/11 trên DB máy thu, chỉ đọc. Đã chạy khô luật gắn PL20 (`ghep-tin-danh-muc.mjs` + đầu vào `ghep-tin-danh-muc-doc.mjs`).
Bản nền khớp đúng hiện trạng `offer_building`: 3.501 tin gắn toà, 1.648 gắn vùng, 51 xung đột. Mỗi ca dưới đây có một nguyên
nhân khác với giả định «thiếu bí danh»:

| Ca của câu giao | Nguyên nhân đo được | Tin |
|---|---|---|
| Smart City «0 / 474» | Luật gắn chỉ nạp danh bạ của hai dự án trong `KHU_SLUG` (OP1, GP). Smart City nằm ngoài phạm vi, nên tin của nó không bao giờ được xét. 39 toà của nó đã có bí danh | 478 tin căn hộ S03 (474 ngày đo của bản lập lại lộ trình) |
| H2 (cùng H1, H3, M1–M3) ở OP1 | Toà có trong danh bạ, nhưng nằm dưới nút dự án riêng `Masteri Waterfront`. Nút ấy không có cha (0/344 dự án có cha), nên không nằm trong danh bạ của OP1 | H2 77 tin chưa gắn |
| E1, E2 ở GP | Danh bạ GP có hai toà E1 và hai toà E2: một bộ do S08 treo thẳng dưới dự án, một bộ dưới phân khu Lumière Boulevard. Nút dự án con Masteri Centre Point (S09) có thêm E1–E3. Tên trùng nên luật ra «nhiều toà» | E1 69, E2 58 tin chưa gắn |
| A1–A3 ở Smart City | Toà có trong danh bạ dưới nút dự án riêng `Lumière Evergreen`, cũng không có cha | 49 tin |
| G1–G3, I1–I5 ở Smart City | Danh bạ chưa có toà: `imperia-sola-park` có 0 toà, không có nút Imperia Smart City | 122 tin |
| M2, M3 | «m2», «m3» trong chữ bài thường là đơn vị diện tích («75 m2», «50tr/m2»). Nhận M2 làm tên toà thì gắn nhầm | — |

## 2. Bảng phủ ca

Số trong ô đếm từ DB máy thu 30/11, chỉ đọc. Cột cuối là ai đọc đầu ra phía sau. Ba lối được chạy khô:

- **r5**: chỉ nạp Smart City.
- **r6**: nạp Smart City; dự án con khai trong hệ vào danh bạ của dự án cha; chặn tên đứng sau chữ số.
- **r3**: r6 cộng hệ GP, tức Masteri Centre Point và Lumière Boulevard (310) vào GP.

| Chiều | Giá trị | Hiện trạng | r5 | r6 | r3 | Ai đọc phía sau |
|---|---|---:|---:|---:|---:|---|
| Phạm vi | Smart City, tin gắn toà | 0 | 95 | 133 | 133 | `offer_building` → CG11 hạng cấp toà, MS3 |
| Hệ dự án con | OP1 gắn toà | 1.483 | 1.483 | 1.663 | 1.663 | như trên |
| Hệ dự án con | OP1 H2 gắn toà / tin ghi H2 | 0 / 77 | 0 | 74 | 74 | như trên |
| Hệ dự án con | Smart City A1–A3 gắn toà | 0 | 0 | 41 | 41 | như trên |
| Hệ GP | GP gắn toà · gắn vùng | 2.018 · 1.385 | = | = | 2.022 · 1.140 | như trên |
| Hệ GP | GP tin gắn vùng rơi về chưa gắn | — | 0 | 0 | **283** | như trên |
| Tên trùng | GP E1 / E2 gắn toà | 0 / 0 | 0 | 0 | 0 | như trên |
| Tên trùng có ngữ cảnh | GP tin ghi E1/E2 kèm «Lumière/LBV», gắn toà | 0 / 54 | — | 0 | — | chạy khô r8 (luật phân xử §3.4, chữ bài + model): 0 — lý do thật «bài nêu nhiều toà» |
| Tên trùng có ngữ cảnh | GP tin ghi E1/E2 kèm «Masteri/MCP» | 27 | — | — | — | chờ DA19 gộp toà trùng S08↔S09 |
| Tên trùng không ngữ cảnh | GP tin ghi E1/E2 trơn | 35 | — | — | — | giữ chưa gắn |
| Không lùi | tin đang gắn vùng rời vùng (OP1 · GP · SC) | — | 0·0·0 | 0·0·0 | 0·283·0 | AC-5 |
| Đơn vị | OP1 tin đang gắn toà rời toà | — | 0 | 10 | 10 | 8 tin ghi «m2» chưa chặn hết («/m2»); AC-3 |
| Gắn nhầm | tin đổi từ toà X sang toà Y | — | 0 | 0 | 0 | AC-5 |
| Thiếu toà | Smart City G1–G3, I1–I5 | 122 chưa gắn | = | = | = | ngoài phạm vi (danh bạ chưa có toà) |

## 3. Thiết kế

1. **Phạm vi luật gắn có thêm Smart City.** Đầu vào luật gắn (`ghep-tin-danh-muc-doc.mjs`) đọc danh sách dự án của riêng nó,
   gồm OP1, GP và Smart City. `KHU_SLUG` của mẫu nhãn hai khu không đổi, vì mẫu nhãn PL35 cần đúng hai khu.
2. **Hệ dự án.** Danh bạ của một dự án cha nhận nút dự án con của hệ như một vùng con: tên và bí danh của dự án con là tên vùng,
   toà của nó là toà của vùng ấy. Tin của dự án cha khi đó gắn được toà của dự án con. Gộp lên tin vẫn theo luật cũ, nên toà của
   con chứa trong vùng con, và vùng con chứa trong cha.
   - Hệ đọc từ `asset_nodes.parent_id` (dự án → dự án) khi DA38 đã đúc cha. Khi chưa có, đọc từ một hằng khai trong mã, như
     `HE_DU_AN` của TG2: OP1 ← Masteri Waterfront; Smart City ← Lumière Evergreen nếu Hỏi-1 nhận.
   - GP không có hệ ở hàng này: lối r3 làm 283 tin đang gắn phân khu rơi về chưa gắn.
3. **Chặn tên giống đơn vị.** Tên toà đứng ngay sau chữ số hay «/» không tính là tên toà («75 m2», «50tr/m2», «3m2»).
   «toà M2», «M2-1508», «M2 tầng 12» vẫn khớp.
4. **E1/E2 ở GP không làm ở hàng này (Hỏi-2).** Đã chạy khô luật «tên vùng trong cùng bài phân xử toà trùng tên», cả trên chữ
   bài lẫn tên toà model đọc (r8): 0/127 tin lên toà. Tin E1/E2 phần lớn gồm nhiều bài, mỗi bài liệt kê nhiều toà (lý do
   `chu-nhieu-toa`), nên trùng tên không phải nút cổ chai. Luật đó không vào mã.
5. **Mẫu độ đúng.** Lệnh đo rút 30 tin mới gắn bằng hạt giống cố định, in đoạn khớp ±30 ký tự để chấm tay ở Cổng Bằng chứng
   (AC-4). Mẫu nhãn PL35 chỉ có OP1 và GP.
6. **Bước ghi không đổi.** `buocGhepToa` cuối mỗi lượt nạp S03 tự rút dòng không còn đúng và chèn dòng mới, nên không có migration.
   Cách lùi là hoàn lại mã: lượt nạp kế rút các dòng mới. Hồ sơ áp ở `_acceptance/bi-danh-toa-con-thieu/ho-so-ap.md` (S3).

### Câu chỉ người có (lên thẻ Cổng Phạm vi)

- **Hỏi-1.** Lumière Evergreen (dự án con) có nằm trong hệ Smart City không?
  - Khuyến nghị: có. Thêm 41 tin A1–A3 gắn toà; 8 tin ghi kèm chữ «Evergreen».
  - Lối khác: không. Smart City dừng ở 95 tin, và tin ghi A1–A3 giữ chưa gắn.
- **Hỏi-2.** E1/E2 ở GP (127 tin chưa gắn).
  - Khuyến nghị: ra ngoài phạm vi, ghi giới hạn đã biết. Lý do: luật phân xử đo được 0 tin. Cần thì mở hàng riêng cho «bài liệt kê
    nhiều toà».
  - Lối khác: giữ trong hàng và thiết kế luật mới chưa đo được. Giá: hàng to thêm; GCH1 (cùng tệp) chờ lâu hơn.
  - Chấp nhận khuyến nghị thì phần E1/E2 của câu giao đạt 0/127.
- **Hỏi-3.** Số chốt cho Smart City.
  - Khuyến nghị: ≥ 130 tin gắn toà nếu Hỏi-1 nhận, ≥ 95 nếu không.

## 4. Ngoài phạm vi

- Đúc toà cho Imperia Sola Park, Imperia Smart City (G1–G3, I1–I5; 122 tin): ngoài phạm vi, vì danh bạ chưa có toà, phải có nguồn
  danh mục (S16/S09).
- Đặt `parent_id` cho dự án con: ngoài phạm vi, đó là DA38 `du-an-con-tu-hau-to-khu`. Hàng này chỉ đọc cha khi đã có.
- Gộp toà trùng S08↔S09 ở GP (E1/E2 của Masteri Centre Point): ngoài phạm vi, đó là DA19.
- Gắn trục, căn: ngoài phạm vi, đó là PL36 và GCH1. GCH1 xếp sau DA75 vì cùng tệp `ghep-tin-danh-muc.mjs`.
