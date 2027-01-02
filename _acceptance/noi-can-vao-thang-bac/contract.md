---
schema_version: 1
feature: Tin S03 đã gắn đúng căn được tính vào thang bậc, nên báo cáo mỗi sáng đếm đúng số căn đạt chuẩn
slug: noi-can-vao-thang-bac
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli]
status: approved
approved_by: Mạnh
approved_at: 2027-01-02
design_doc: docs/superpowers/specs/2026-12-30-noi-can-vao-thang-bac-design.md
---

# Acceptance Contract: noi-can-vao-thang-bac

## Context

Hàng DO5 nối căn vào thang bậc, giám sát giao 30/12, mốc MSD4, hạn có số đúng 09/01/2027. Sáng 30/12 có 78 tin S03 gắn đúng vào 66 căn nhưng
báo cáo ngày ghi 0 căn, vì hai hàm tính bậc hỏi hàm `offer_unit_key()` luôn trả rỗng thay vì đọc view `offer_unit`. Migration 194 nối
lại. Chỉ DB máy thu. Các số đổi (đếm 08:33 30/12):

- Báo cáo ngày, «Đơn vị ở B3 trở lên»: 0 lên 38 căn hộ. Đã trừ tin có loại nhà do máy ghi tạm (0 tin, đo 09:24).
- Báo cáo ngày, «Tin S03 đã gắn căn»: 0 lên 78 tin, vì đổi cách đếm.
- `/ops/quality`, dòng chuyển bậc của ngày áp: khoảng 47 tin rời, 38 căn mới, lý do «gắn căn»; khối này không có câu giải thích riêng.
- Báo cáo ngày, «đạt bậc đích»: 0 lên khoảng 1.458 đơn vị, vì đổi cách đếm theo câu 4 của thẻ ngày mốc (Mạnh đồng ý 01/01/2027). Gồm 1.180 tin căn hộ
  gắn tới trục và 278 tin nhà phố không số nhà ở B2; căn hộ gắn đúng căn vẫn 0 trên 38.

## Criteria

- AC-1: Given DB dựng từ migration, có tin gắn căn thật qua phát biểu của bộ gắn (tám ô của view `offer_unit`, thêm hai tin cùng một căn và
  tin gắn căn thiếu diện tích), When đọc `unit_data_level()` và `data_level_units()`, Then chỉ căn có ít nhất một tin đủ trường lõi thành
  đơn vị căn, ở đúng bậc; tin gắn tới trục, tới toà hay xung đột vẫn là tin. When rút phát biểu gắn của một tin, Then lượt đọc sau căn chỉ
  có tin ấy rời thang và tin trở lại là tin; căn còn tin khác thì ở lại.
- AC-2: Given mọi tin sống của S03, S05, S06, When đọc `data_level_units()`, Then mỗi tin nằm trong đúng một đơn vị, không mất và không đếm
  hai lần, kể cả tin gắn căn có loại nhà do máy ghi tạm (vẫn là tin) và tin gắn căn thiếu trường lõi. Giữ trên dữ liệu dựng và trên bản
  chép DB máy thu.
- AC-3: Given bản chép DB máy thu đã áp 194, When chụp ảnh bậc của ngày, Then số căn theo từng bậc và loại nhà khớp một phép đếm viết riêng,
  không gọi hàm bậc nào và không đọc view `offer_unit`; số căn lớn hơn 0; trước khi áp là 0.
- AC-4: Given ảnh bậc và dòng chuyển bậc của ngày trước khi áp, When áp 194 rồi chạy lượt đêm, Then mỗi tin vào căn có một dòng rời và mỗi căn có một
  dòng mới, cùng lý do «gắn căn»; số ô «nghi tụt bậc» không tăng vì việc nối; chạy lại lượt đêm không thêm dòng nào.
- AC-5: Given DB đã áp 194, When chạy báo cáo ngày, Then «Đơn vị ở B3 trở lên» bằng số căn của ảnh chụp; «Tin S03 đã gắn căn» đếm từ `offer_unit`;
  có dòng nói bao nhiêu tin gắn căn chưa được tính và thiếu trường nào; trong bảy ngày từ ngày áp có câu ghi ngày nối và nói đây là nối
  phép đếm, không phải dữ liệu tốt lên. Given DB chưa áp hoặc đã lùi 194, Then báo cáo vẫn chạy, ghi
  «chưa nối» và không có câu ngày nối; áp lại thì ngày nối là ngày áp lại.
- AC-6: Given bản chép DB máy thu đã ANALYZE, When đọc trọn `data_level_units()` ít nhất năm vòng, mỗi vòng đo cả bản đang chạy lẫn bản mới và đổi
  thứ tự sau mỗi vòng, Then trung vị bản mới chậm hơn bản đang chạy không quá 2 giây, và lần chậm nhất của bản mới không quá 10 giây.
- AC-7: Given thân hai hàm đang chạy, kể cả thân đã vá bởi 129, When áp 194, Then điều kiện loại nhà ghi tạm của 129 và điều kiện hai mốc giá còn
  nguyên từng chữ; áp lần hai không đổi gì; tệp lùi đưa hai hàm về đúng từng chữ trước khi áp. When đoạn cần thay vắng hoặc có hơn một lần,
  Then 194 dừng và không đổi gì. Không migration cũ nào đổi.
- AC-8: Given mười sáu lệnh kiểm cũ của các hồ sơ đã ký ở design doc §5.3, When chạy trên nhánh này, Then đều đạt với điều phải đạt giữ nguyên,
  mọi chỗ gọi hai hàm trong kho đều có tên trong danh sách ở §5, và bộ nào kiểm bậc căn thì đo thân hàm có dấu 194, không đo thân cũ vừa nạp lại.
- AC-9: Given hồ sơ áp, Then có đủ năm thứ: lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau; lệnh kiểm sau đọc
  số căn và phép đếm riêng của AC-3 ở cùng một thời điểm dữ liệu, in cạnh nhau, và đỏ khi hai số lệch.
- AC-10: Given DB đã áp 194, When chạy báo cáo ngày, Then dòng «đạt bậc đích» chỉ đếm S03 theo khung 08/11 và in số đạt cạnh tổng số của từng loại:
  căn hộ gắn đúng căn đạt khi căn ở B5; căn hộ gắn tới trục đạt khi tin ở B2; nhà phố, đất không có số nhà đạt khi tin ở B2; nhà phố, đất có số nhà
  đòi B4 nên tin ở B2 chưa đạt. Tin căn hộ mới tới dự án hay toà không đạt, ghi «chưa tới trục». Loại nhà khung không đặt bậc và tin S06 in riêng, không
  cộng. Dòng không có đích hay hạn cho tới khi Mạnh đặt đích mới. Trong bảy ngày từ ngày nối có câu nói số nhảy vì đổi cách đếm, và số mới không
  đem so với số đếm theo cách cũ của hôm trước. Given DB chưa áp hoặc đã lùi 194, Then dòng ghi «chưa nối», không in số.

## Coverage

Bảng phủ ca đầy đủ ở design doc §4; số trong ô đếm từ DB máy thu 08:33 và 09:24 30/12.

| Trục | Giá trị | Thước đủ | AC |
|---|---|---|---|
| Mức gắn của tin | căn · trục · toà · xung đột · căn ngừng · chưa gắn | tám ô của view `offer_unit` (160) và bộ dữ liệu dựng có sẵn | AC-1, AC-2 |
| Trường lõi và nguồn loại nhà | đủ · thiếu · loại nhà ghi tạm | `offer_core_complete` (146) và điều kiện của 129 | AC-1, AC-2, AC-7 |
| Số tin mỗi căn | một · nhiều | view cho phép nhiều tin cùng căn | AC-1 |
| Thời điểm | trước áp · lượt đầu · lượt lại · gỡ gắn · lùi | vòng đời migration và lượt đêm | AC-1, AC-4, AC-5, AC-7, AC-9 |
| Loại đích theo khung 08/11 | căn hộ đúng căn · căn hộ tới trục · căn hộ chưa tới trục · nhà phố, đất không số nhà · có số nhà · loại khác | FRAMING §3.4 và `VOCAB.property_type` | AC-10 |
| Nguồn | S03 · S05 · S06 | ba nguồn của `data_level_units()` | AC-2, AC-10 |
| Bên đọc | ảnh chụp · dòng chuyển bậc (cũng là số trên `/ops/quality`) · báo cáo · phép đo cũ | tìm mọi chỗ gọi hai hàm và `offer_unit_key` trong kho: 37 tệp | AC-3, AC-4, AC-5, AC-8 |

## Out of scope

- Đặt đích số mới cho dòng «đạt bậc đích»: có số đúng rồi mới trình Mạnh (câu 4 của thẻ ngày mốc).
- Gắn thêm tin vào căn, hay điền diện tích cho 31 tin đang thiếu.
- Gắn nhà phố, đất theo số nhà: danh bạ chưa có nhà thấp tầng đúng khuôn (DA12).
- Tách lát dự án, toà cho căn trong khối đo hằng ngày: hôm nay mọi đơn vị đều chưa có lát này.
- Đưa thang bậc lên cloud hay cổng Invest.

## Notes

- Ngày áp, số đúng là số của phép đếm riêng chạy cùng lúc, không phải 38.
- Hỏi-1 (đổi cách giả việc gắn căn ở bốn bộ kiểm đã ký): xem `decisions.jsonl`. Trả lời «không» thì bốn bộ ấy đỏ khi 194 vào.
- Câu 4 của thẻ ngày mốc là lời về cách đếm, không phải chữ duyệt Cổng Phạm vi của hồ sơ này.
- AC-6 đổi sau Cổng Phạm vi, Mạnh gõ «AC-6: đồng ý ngưỡng mới» ngày 02/01/2027. Ngưỡng đặt SAU khi thấy số đo (trung vị 4,6 giây ở bản đang chạy, 5,8 giây
  ở bản nháp). Nó chỉ dùng cho hồ sơ này, không đổi trần 2 giây của hồ sơ dự án của tin; DO6 đọc thang bậc nhanh lại đưa hàm về dưới 2 giây.
- Hỏi-2 (một ca kiểm đã ký chốt cách đếm cũ của dòng «đạt bậc đích»): xem `decisions.jsonl`.
- Giới hạn đã biết, thêm 02/01/2027 sau lượt thử trên M5 (không đổi tiêu chí nào): trong báo cáo của ngày áp, ô nào vừa có tin gắn căn vừa có tin tụt bậc
  thật thì nằm ở mục «rời ô», không ở «nghi tụt», theo luật sẵn có của báo cáo. Ngày áp đếm riêng những ô có cả hai loại tin (câu lệnh ở `ap.md` mục 4),
  để tụt thật không lẫn vào «rời ô».
- Căn mất tin vì bị gỡ gắn hiện lý do «biến mất», tin trở lại hiện «mới nhận», theo luật chuyển bậc đã ký ở DO1. Hàng này không đổi các lý do ấy.
