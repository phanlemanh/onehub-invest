---
schema_version: 1
feature: Nhà đầu tư mở Trang tin S06 trên Invest và thấy nội thất, pháp lý, hướng, tầng lấy từ trường nguồn, kèm nhãn nguồn
slug: thuoc-tinh-nguon-s06
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [db, cli, web]
status: signed-off
design_doc: docs/superpowers/specs/2026-12-05-thuoc-tinh-nguon-s06-design.md
veto_state:
veto_opened_at:
approved_by: Mạnh
approved_at: 2026-12-05
---

# Acceptance Contract: thuoc-tinh-nguon-s06

## Context

96.219 tin S06 đang hiện. Bản thô của các tin này có nội thất (44.509 tin), pháp lý (37.905), hướng cửa (12.177) và tầng (3.713), nhưng
không trường nào qua được bước transform: `floor_raw` của S06 bằng 0, và Trang tin không hiện cả bốn trường. Bảng phủ ca:
`_acceptance/thuoc-tinh-nguon-s06/bang-phu-ca.md`, đếm 05/12.

Cổng Đáng: Mạnh «Làm TS1», 2026-12-05T10:57:46Z (Hỏi-1 theo khuyến nghị). Hạng T3, vì hàng chạm `db/migrations/**` và
`pipeline/sync-cloud.mjs`.

## Criteria

### AC-1 — Tầng từ trường nguồn
- Given: tin S06 có `payload.floornumber`.
- When: `docDacTrungS06` đọc tin.
- Then: số nguyên 1–100 thành phát biểu `floor_raw` (chữ số không đệm, `rule_id = payload.floornumber`). Số 0, số trên 100 và giá trị
  không phải số không thành phát biểu.

### AC-2 — Hướng nhà, đất, mặt bằng từ chữ nguồn
- Given: tin S06 không thuộc nhóm căn hộ của nguồn, có `payload.direction`, và chữ nguồn của tin là «Hướng Đông» … «Hướng Tây Nam».
- When: bộ đọc chạy.
- Then: phát biểu `direction_faces` đúng một trong tám mã `east`…`southwest`, `rule_id = payload.direction`. Chữ nguồn lạ hay vắng thì không
  phát biểu.

### AC-3 — Hướng căn hộ là hướng ban công
- Given: tin S06 thuộc nhóm căn hộ của nguồn.
- When: bộ đọc chạy.
- Then:
  - `payload.balconydirection` mã 1–8 → phát biểu `direction_faces` theo bảng mã của hướng cửa (1 Đông · 2 Tây · 3 Nam · 4 Bắc ·
    5 Đông Bắc · 6 Đông Nam · 7 Tây Bắc · 8 Tây Nam), `rule_id = payload.balconydirection`;
  - căn hộ chỉ có hướng cửa thì không phát biểu hướng.

### AC-4 — Nội thất từ chữ nguồn
- Given: tin S06 có `furnishing_sell` hay `furnishing_rent`.
- When: bộ đọc chạy.
- Then:
  - chữ nguồn của tin quyết mã nội thất, theo bảng «Giá trị viết trước» (năm mã local, Hỏi-3 «giữ năm mã»);
  - bộ đọc không suy giá trị từ mã số. Mã 3 mang chữ khác nhau ở tin bán và tin thuê, và hai ca ấy cho hai mã khác nhau;
  - chữ lạ hay vắng thì không phát biểu.

### AC-5 — Pháp lý từ chữ nguồn
- Given: tin S06 có `property_legal_document`.
- When: bộ đọc chạy.
- Then:
  - chữ nguồn là một trong chín chữ của bảng «Giá trị viết trước» → phát biểu pháp lý mang đúng mã của chữ ấy (trường `documents_available`, Hỏi-4);
  - chín mã khác nhau từng đôi;
  - chữ nguồn trùng mã số («1», «3»), chữ lạ hay vắng → không phát biểu.

### AC-6 — Lược đồ máy thu
- Given: migration mới áp lên DB lượt trống.
- When: ghi phát biểu và chạy `resolve_offer_fields`.
- Then:
  - `field_assertions` nhận trường nội thất và trường pháp lý đúng miền của bảng «Giá trị viết trước» (`furnished` năm mã local,
    `documents_available` chín mã; lời trả Hỏi-3, Hỏi-4), và từ chối mã ngoài miền;
  - `sale_offers` có ba cột mới (hướng `direction_faces`, nội thất, pháp lý), đọc từ phát biểu đã phân xử;
  - cột cũ của view giữ nguyên tên và thứ tự;
  - chạy migration lần hai không đổi gì.

### AC-7 — Chạy thử trên bản chép DB máy thu, kèm tờ áp máy thu
- Given:
  - bản chép DB máy thu trên M5, đã áp migration và chạy lại transform S06 (số chạy thử);
  - tờ áp máy thu `_acceptance/thuoc-tinh-nguon-s06/ap-may-thu/` có đủ năm thứ: lệnh áp, số chạy thử, sao lưu trước, cách lùi,
    lệnh kiểm sau.
- When: probe chỉ đọc, ghim DB đích bằng biến môi trường, đếm cột chuẩn `sale_offers` và đếm độc lập trên bản thô cùng ảnh chụp.
- Then:
  - hai số khớp từng trường;
  - `floor_raw` của S06 khác 0;
  - mỗi trường nằm trong khoảng đích viết trước, đếm 05/12:

    | Trường | Đích | Khoảng ±5% |
    |---|---:|---|
    | tầng | 3.669 | 3.486–3.852 |
    | hướng (9.785 cửa + 3.012 ban công) | 12.797 | 12.158–13.436 |
    | nội thất | 44.509 | 42.284–46.734 |
    | pháp lý | 37.900 | 36.005–39.795 |

  - Việc áp lên DB máy thu thật làm sau khi PR gộp, từ main, đúng tờ áp; áp xong báo số thật cạnh số chạy thử.

### AC-8 — Trang tin hiện bốn dòng kèm nhãn nguồn
- Given: một tin có đủ bốn trường.
- When: mở Trang tin.
- Then:
  - khối «Thông số» có bốn dòng «Tầng · theo tin đăng», «Hướng · theo tin đăng», «Nội thất · theo tin đăng», «Pháp lý · theo tin đăng»;
  - giá trị ghi đúng cột «Hiện» của bảng «Giá trị viết trước», với mọi mã của bảng;
  - tin thiếu trường nào thì bỏ dòng ấy, không in «chưa có».

### Giá trị viết trước (chữ nguồn → mã → hiện)

Hướng (trục `direction_faces` đã có): Hướng Đông → `east` → «Đông» · Hướng Tây → `west` → «Tây» · Hướng Nam → `south` → «Nam» ·
Hướng Bắc → `north` → «Bắc» · Hướng Đông Bắc → `northeast` → «Đông Bắc» · Hướng Đông Nam → `southeast` → «Đông Nam» · Hướng Tây Bắc →
`northwest` → «Tây Bắc» · Hướng Tây Nam → `southwest` → «Tây Nam». Mã ban công 1–8 đi qua cùng tám mã.

Pháp lý, trường `documents_available` (hiện nguyên văn chữ nguồn): Đã có sổ → `da_co_so` · Đang chờ sổ → `dang_cho_so` · Sổ hồng riêng → `so_hong_rieng` · Hợp đồng
đặt cọc → `hop_dong_dat_coc` · Hợp đồng mua bán → `hop_dong_mua_ban` · Không có sổ → `khong_co_so` · Sổ chung / công chứng vi bằng →
`so_chung_vi_bang` · Giấy tờ viết tay → `giay_to_viet_tay` · Giấy tờ khác → `giay_to_khac`.

Nội thất, trường `furnished` (Hỏi-3 «giữ năm mã»: giữ năm chữ, hiện nguyên văn): Nội thất cao cấp → `noi_that_cao_cap` · Nội thất đầy đủ →
`noi_that_day_du` · Hoàn thiện cơ bản → `hoan_thien_co_ban` · Bàn giao thô → `ban_giao_tho` · Nhà trống → `nha_trong`.

Tầng: số nguyên 1–100, hiện như cột `floor_raw` sẵn có.

### AC-9 — Đường lên cloud
- Given: nhánh của hàng.
- When: đọc `CLOUD_ALLOW.sale_offers` và tệp DDL cloud của hồ sơ.
- Then:
  - ba cột mới có trong danh sách cho phép, tệp DDL chỉ thêm đúng ba cột, có tờ áp đủ năm thứ;
  - bộ soát rò rỉ của `sync-cloud` vẫn xanh;
  - không lệnh nào trên cloud chạy trong vòng này.

### AC-10 — Không đụng nguồn khác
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
- Known limits — chọn ở Cổng Bằng chứng 2026-12-06:
  - Ngoài-1: Năm tin S06 ghi pháp lý bằng chữ chưa có trong bảng chín chữ nên Trang tin của chúng không có dòng «Pháp lý»; các dòng khác vẫn hiện.
  - Ngoài-2: Bộ nạp lại view của test và phép đo chưa có ca riêng trên DB đã áp 169; đường chạy thật không dùng nó.
