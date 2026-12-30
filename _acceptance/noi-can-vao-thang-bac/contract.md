---
schema_version: 1
feature: Tin S03 đã gắn đúng căn được tính vào thang bậc, nên báo cáo mỗi sáng đếm đúng số căn đạt chuẩn
slug: noi-can-vao-thang-bac
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli]
status: draft
approved_by:
approved_at:
design_doc: docs/superpowers/specs/2026-12-30-noi-can-vao-thang-bac-design.md
---

# Acceptance Contract: noi-can-vao-thang-bac

## Context

Hàng DO5 nối căn vào thang bậc, giám sát giao 30/12, mốc MSD4, hạn có số đúng 09/01/2027. Sáng 30/12 có 78 tin S03 gắn đúng vào 66 căn nhưng
báo cáo ngày ghi 0 căn, vì hai hàm tính bậc hỏi hàm `offer_unit_key()` luôn trả rỗng thay vì đọc view `offer_unit`. Migration 194 nối
lại. Chỉ DB máy thu. Các số đổi (đếm 08:33 30/12):

- Báo cáo ngày, «Đơn vị ở B3 trở lên»: 0 lên khoảng 38 căn hộ. 38 chưa trừ tin có loại nhà do máy ghi tạm; số ấy chưa đo, phải có trước khi trình thẻ.
- Báo cáo ngày, «Tin S03 đã gắn căn»: 0 lên 78 tin, vì đổi cách đếm (Hỏi-1).
- `/ops/quality`, dòng chuyển bậc của ngày áp: khoảng 47 tin rời, 38 căn mới, lý do «gắn căn»; khối này không có câu giải thích riêng.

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
  phép đếm, không phải dữ liệu tốt lên. Dòng «đạt bậc đích» giữ nguyên câu và cách đếm. Given DB chưa áp hoặc đã lùi 194, Then báo cáo vẫn chạy, ghi
  «chưa nối» và không có câu ngày nối; áp lại thì ngày nối là ngày áp lại.
- AC-6: Given bản chép DB máy thu, When đọc trọn `data_level_units()` ba lần, Then cả ba lần xong trong vòng 2 giây, trần đã ký ở hồ sơ dự án của tin.
- AC-7: Given thân hai hàm đang chạy, kể cả thân đã vá bởi 129, When áp 194, Then điều kiện loại nhà ghi tạm của 129 và điều kiện hai mốc giá còn
  nguyên từng chữ; áp lần hai không đổi gì; tệp lùi đưa hai hàm về đúng từng chữ trước khi áp. When đoạn cần thay vắng hoặc có hơn một lần,
  Then 194 dừng và không đổi gì. Không migration cũ nào đổi.
- AC-8: Given mười sáu lệnh kiểm cũ của các hồ sơ đã ký ở design doc §5.3, When chạy trên nhánh này, Then đều đạt với điều phải đạt giữ nguyên,
  mọi chỗ gọi hai hàm trong kho đều có tên trong danh sách ở §5, và bộ nào kiểm bậc căn thì đo thân hàm có dấu 194, không đo thân cũ vừa nạp lại.
- AC-9: Given hồ sơ áp, Then có đủ năm thứ: lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau; lệnh kiểm sau đọc
  số căn và phép đếm riêng của AC-3 ở cùng một thời điểm dữ liệu, in cạnh nhau, và đỏ khi hai số lệch.

## Coverage

Bảng phủ ca đầy đủ ở design doc §4; số trong ô đếm từ DB máy thu 08:33 30/12, ô chưa có số ghi «chưa đo».

| Trục | Giá trị | Thước đủ | AC |
|---|---|---|---|
| Mức gắn của tin | căn · trục · toà · xung đột · căn ngừng · chưa gắn | tám ô của view `offer_unit` (160) và bộ dữ liệu dựng có sẵn | AC-1, AC-2 |
| Trường lõi và nguồn loại nhà | đủ · thiếu · loại nhà ghi tạm | `offer_core_complete` (146) và điều kiện của 129 | AC-1, AC-2, AC-7 |
| Số tin mỗi căn | một · nhiều | view cho phép nhiều tin cùng căn | AC-1 |
| Thời điểm | trước áp · lượt đầu · lượt lại · gỡ gắn · lùi | vòng đời migration và lượt đêm | AC-1, AC-4, AC-5, AC-7, AC-9 |
| Bên đọc | ảnh chụp · dòng chuyển bậc (cũng là số trên `/ops/quality`) · báo cáo · phép đo cũ | tìm mọi chỗ gọi hai hàm và `offer_unit_key` trong kho: 37 tệp | AC-3, AC-4, AC-5, AC-8 |

## Out of scope

- Đổi câu và cách đếm dòng mục tiêu «đạt bậc đích» theo khung 08/11: chờ Mạnh trả lời câu 4 của thẻ ngày mốc.
- Gắn thêm tin vào căn, hay điền diện tích cho 31 tin đang thiếu.
- Gắn nhà phố, đất theo số nhà: danh bạ chưa có nhà thấp tầng đúng khuôn (DA12).
- Tách lát dự án, toà cho căn trong khối đo hằng ngày: hôm nay mọi đơn vị đều chưa có lát này.
- Đưa thang bậc lên cloud hay cổng Invest.

## Notes

- Ngày áp, số đúng là số của phép đếm riêng chạy cùng lúc, không phải 38.
- Hỏi-1 (dòng «Tin S03 đã gắn căn» đếm gì): xem `decisions.jsonl`.
- Căn mất tin vì bị gỡ gắn hiện lý do «biến mất», tin trở lại hiện «mới nhận», theo luật chuyển bậc đã ký ở DO1. Hàng này không đổi các lý do ấy.
