---
schema_version: 1
feature: Nhà đầu tư mở Trang tin S06 trên Invest và thấy nội thất, pháp lý, hướng, tầng lấy từ trường nguồn, kèm nhãn nguồn
slug: thuoc-tinh-nguon-s06
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [db, cli, web]
status: draft
design_doc: docs/superpowers/specs/2026-12-05-thuoc-tinh-nguon-s06-design.md
veto_state:
veto_opened_at:
approved_by:
approved_at:
---

# Acceptance Contract: thuoc-tinh-nguon-s06

## Context

96.219 tin S06 đang hiện. Bản thô của các tin này có nội thất (44.509 tin), pháp lý (37.905), hướng cửa (12.177) và tầng (3.713), nhưng
không trường nào qua được bước transform: `floor_raw` của S06 bằng 0, và Trang tin không hiện cả bốn trường. Bảng phủ ca:
`_acceptance/thuoc-tinh-nguon-s06/bang-phu-ca.md`, đếm 05/12.

Cổng Đáng: Mạnh «Làm TS1», 2026-12-05T10:57:46Z (Hỏi-1 theo khuyến nghị). Hạng T3, vì hàng chạm `db/migrations/**` và
`pipeline/sync-cloud.mjs`.

## Criteria

AC-1 Tầng từ trường nguồn
- Given: tin S06 có `payload.floornumber`.
- When: `docDacTrungS06` đọc tin.
- Then: số nguyên 1–100 thành phát biểu `floor_raw` (chữ số không đệm, `rule_id = payload.floornumber`). Số 0, số trên 100 và giá trị
  không phải số không thành phát biểu.

AC-2 Hướng nhà, đất, mặt bằng từ chữ nguồn
- Given: tin S06 không thuộc nhóm căn hộ của nguồn, có `payload.direction`, và chữ nguồn của tin là «Hướng Đông» … «Hướng Tây Nam».
- When: bộ đọc chạy.
- Then: phát biểu `direction_faces` đúng một trong tám mã `east`…`southwest`, `rule_id = payload.direction`. Chữ nguồn lạ hay vắng thì không
  phát biểu.

AC-3 Hướng căn hộ là hướng ban công
- Given: tin S06 thuộc nhóm căn hộ của nguồn.
- When: bộ đọc chạy.
- Then:
  - `payload.balconydirection` mã 1–8 → phát biểu `direction_faces` theo bảng mã của hướng cửa (1 Đông · 2 Tây · 3 Nam · 4 Bắc ·
    5 Đông Bắc · 6 Đông Nam · 7 Tây Bắc · 8 Tây Nam), `rule_id = payload.balconydirection`;
  - căn hộ chỉ có hướng cửa thì không phát biểu hướng.

AC-4 Nội thất từ chữ nguồn
- Given: tin S06 có `furnishing_sell` hay `furnishing_rent`.
- When: bộ đọc chạy.
- Then: chữ nguồn của tin quyết giá trị `furnished`:
  - «Nội thất cao cấp», «Nội thất đầy đủ» → `furnished`;
  - «Hoàn thiện cơ bản» → `partially`;
  - «Nhà trống», «Bàn giao thô» → `unfurnished`.
  Bộ đọc không suy giá trị từ mã số. Riêng mã 3 mang chữ khác nhau ở tin bán và tin thuê, và hai ca ấy cho hai giá trị khác nhau.

AC-5 Pháp lý từ chữ nguồn
- Given: tin S06 có `property_legal_document`.
- When: bộ đọc chạy.
- Then:
  - chữ nguồn là một trong chín chữ của bảng phủ ca → phát biểu `legal_documents` mang đúng mã local của chữ ấy;
  - chữ nguồn trùng mã số («1», «3»), chữ lạ hay vắng → không phát biểu.

AC-6 Lược đồ máy thu
- Given: migration mới áp lên DB lượt trống.
- When: ghi phát biểu và chạy `resolve_offer_fields`.
- Then:
  - `field_assertions` nhận `furnished` (bốn mã DD `Furnished`) và `legal_documents` (chín mã), và từ chối mã ngoài miền;
  - `sale_offers` có ba cột mới `direction_faces`, `furnished`, `legal_documents`, đọc từ phát biểu đã phân xử;
  - cột cũ của view giữ nguyên tên và thứ tự;
  - chạy migration lần hai không đổi gì.

AC-7 Chạy thật trên máy thu
- Given: migration đã áp, và transform S06 đã chạy lại trên DB máy thu.
- When: probe chỉ đọc đếm cột chuẩn `sale_offers` và đếm độc lập trên bản thô, cùng một ảnh chụp.
- Then:
  - hai số khớp từng trường;
  - `floor_raw` của S06 khác 0;
  - số tin có nội thất, pháp lý, hướng, tầng nằm trong ±5% của bảng phủ ca.

AC-8 Trang tin hiện bốn dòng kèm nhãn nguồn
- Given: một tin có đủ bốn trường.
- When: mở Trang tin.
- Then:
  - khối «Thông số» có bốn dòng «Tầng · theo tin đăng», «Hướng · theo tin đăng», «Nội thất · theo tin đăng», «Pháp lý · theo tin đăng»;
  - giá trị ghi bằng chữ tiếng Việt của sổ từ vựng;
  - tin thiếu trường nào thì bỏ dòng ấy, không in «chưa có».

AC-9 Đường lên cloud
- Given: nhánh của hàng.
- When: đọc `CLOUD_ALLOW.sale_offers` và tệp DDL cloud của hồ sơ.
- Then:
  - ba cột mới có trong danh sách cho phép, tệp DDL chỉ thêm đúng ba cột, có tờ áp đủ năm thứ;
  - bộ soát rò rỉ của `sync-cloud` vẫn xanh;
  - không lệnh nào trên cloud chạy trong vòng này.

AC-10 Không đụng nguồn khác
- Given: tin S03 và S05.
- When: chạy transform của chúng và `resolve_offer_fields`.
- Then: phát biểu và cột cũ của chúng không đổi. Ba cột mới để trống, trừ khi nguồn ấy tự phát biểu.

## Coverage

- Trục trường × nhóm danh mục nguồn × loại tin: phủ bằng bảng phủ ca. Ô bỏ ghi «ngoài phạm vi, vì» ở đó (hướng ban công riêng, phòng
  trọ không có hướng, căn hộ chỉ có hướng cửa).
- Trục giá trị: AC-2 (tám hướng), AC-3 (bảng mã ban công), AC-4 (năm chữ nội thất, mã 3 hai chữ), AC-5 (chín chữ pháp lý cộng chữ trùng
  mã), AC-1 (1–100, 0, trên 100).
- Trục tầng hệ thống: bộ đọc (AC-1–5) → lược đồ (AC-6) → chạy thật (AC-7) → màn (AC-8) → cloud (AC-9) → nguồn khác (AC-10).

## Đường đo

- Ngưỡng ở ô cơ hội: số tin hiện được có từng trường trên màn đi từ 0 lên, và khớp đếm cột chuẩn ở máy thu.
  - Số máy thu: probe của AC-7 (cột chuẩn so với bản thô).
  - Số trên màn Invest thật: đếm cột cloud sau khi Hỏi-2 có lời và cloud có cột. Trước đó, ô số trên cloud là «chưa đo».

## Out of scope

- Nguồn S03 (hàng SV2).
- Bộ lọc Ops theo bốn trường (CG12, dựng trên TS1).
- data-api.
- Hướng ban công thành trường riêng, kiểu căn, tình trạng bàn giao.
- Thẻ tin trong danh sách (`offer-card.tsx`).
- Áp DDL và ghi dữ liệu trên cloud khi chưa có lời riêng của Mạnh (Hỏi-2).

## Notes

- Số migration xin ở sổ số migration của giám sát trước khi viết tệp.
- Mọi ca chạm DB máy thu chạy dưới khoá s4 hay trên M5.
