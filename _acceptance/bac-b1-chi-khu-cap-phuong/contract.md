---
schema_version: 1
feature: Bậc B1 «đủ trường lõi» của thang bậc dữ liệu và cờ area_id của CORE_SQL trong DO1 chỉ nhận khu cấp phường; tin chỉ tới tỉnh hay thành phố xếp B0
slug: bac-b1-chi-khu-cap-phuong
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [config]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-01
design_doc: docs/superpowers/specs/2026-12-01-bac-b1-chi-khu-cap-phuong-design.md
---

# Acceptance Contract: bac-b1-chi-khu-cap-phuong

## Context

Hàng DA14b, tách từ Hỏi-1 của DA14 `chi-so-muc-gan` (Mạnh duyệt tách 01/12); Cổng Đáng là ô của DF7 (Mạnh duyệt 09/11). Migration 146
thay thân `offer_core_complete` (056): vế phường chỉ đúng khi khu cấp phường. Mọi hàm bậc của 056/087/105/129 gọi hàm này lúc chạy
nên theo luật mới mà không sửa migration cũ. Cờ `area_id` của `CORE_SQL` trong DO1 cùng luật. Đo 01/12: 56 tin S03, 56 đơn vị bậc
về B0. Chỉ máy thu, không cloud.

## Criteria

- AC-1: Given DB của riêng lượt đã áp 146, When gọi `offer_core_complete` với ma trận vế phường viết trước — khu cấp phường, khu cấp
  thị trường, khu cấp quốc gia, mã khu không tồn tại, chuỗi rỗng, NULL — và bốn vế còn lại đủ, Then chỉ khu cấp phường trả đúng; mỗi
  vế cũ (loại tin, loại hình, giá, diện tích) thiếu thì vẫn sai. Chữ ký năm tham số giữ nguyên, hàm `STABLE`; `offer_data_level` (bên
  gọi duy nhất khai `IMMUTABLE`) cũng thành `STABLE`; không chỉ mục biểu thức, cột sinh, view vật hoá nào dùng các hàm bậc.
- AC-2: Given ma trận tin (phường đủ trường, tỉnh đủ trường, tỉnh đủ trường có dự án, phường thiếu giá), When đọc `offer_data_level`,
  `data_level_units()` và `property_data_level`, Then tin chỉ tới tỉnh ở B0 với chỗ kẹt `truong-loi` dù có dự án; tin phường đủ ở
  B1 (B2 khi có dự án). Không tệp nào của 056, 087, 105, 129 đổi.
- AC-3: Given đã áp 146, When chạy `610_data_level.sql`, Then `data_level_snapshot` hôm nay không còn đơn vị B1/B2 nào có khu không
  phải cấp phường; tổng đơn vị không đổi (chỉ chuyển bậc).
- AC-4: Given ma trận của AC-2, When `do-hang-ngay` dựng đơn vị (`donViHienTai`), Then cờ `core.area_id` chỉ đúng với khu cấp phường,
  khớp vế phường của `offer_core_complete` từng tin; khu cấp tỉnh hay không khu vực thì cờ sai. Đột biến trả luật cũ (`area_id <> ''`)
  đỏ.
- AC-5: Given DB của riêng lượt, When áp 146 hai lần, Then lần hai không lỗi và định nghĩa hàm không đổi; When áp tệp lùi, Then hàm
  về đúng thân 056 (`IMMUTABLE`, vế `p_area_id <> ''`), `offer_data_level` về `IMMUTABLE`, và AC-1 cho kết quả luật cũ. Nhánh chỉ
  thêm `146_*` dưới `db/migrations/`.
- AC-6 (cross-layer): Given DB máy thu, dưới khoá s4, `lock_timeout` và `statement_timeout`, When áp 146, chạy 610 rồi áp tệp lùi
  trong một giao dịch rồi ROLLBACK, Then số đơn vị về B0 và số tin S03 đủ lõi theo luật mới khớp câu đếm độc lập theo bảng giá trị
  `region_type` (đo 01/12: 56 đơn vị, 56 tin S03; S05, S06 không đổi), định nghĩa hàm sau tệp lùi giống hệt trước khi áp, trung vị ba
  lần đo xen kẽ của 610, `data_level_units()` và câu đơn vị DO1 không chậm hơn bản 056 quá 60% và quá 1,5 giây mỗi câu, riêng câu đơn vị DO1 chỉ giữ trần 60%, không có trần giây (việc chạy đêm, không ai ngồi chờ; Mạnh duyệt sửa 2026-12-01, lối A; trần giây của DO1 Mạnh duyệt sửa 2026-12-03 rồi bỏ 2026-12-08, «Bỏ trần 2.500 ms»); số in vào
  `ap-may-thu/so-chay-thu.md`.
- AC-7 (cross-layer): Given bản chép DB máy thu đã áp 146, When so `offer_core_complete` từng tin với đoạn COMPLETE của 600 và với
  `levelOf` của app trên phiếu tin, Then ba bên khớp từng tin (lệch 0); với thân 056 thì tin chỉ tới tỉnh lệch (đối chứng không xảy ra
  khi luật cũ).
- AC-8: Hồ sơ áp `ap-may-thu/` có đủ năm tệp — sao lưu trước, lệnh áp, số chạy thử, tệp lùi, lệnh kiểm sau —, `sao-luu.sh` và
  `kiem-sau.sql` chạy được (sao lưu ra thư mục tạm, kiểm sau trên DB của riêng lượt đã áp 146), và README nêu trước số dòng DO1 ngày áp
  theo lối chọn ở Hỏi-1.

## Coverage

Quét tay ba trục theo khuôn risk-premortem (dòng sổ «bỏ coverage-scan»):

| Trục | Giá trị | AC |
|---|---|---|
| Vế phường | phường · thị trường · quốc gia · mã lạ · rỗng · NULL | AC-1 |
| Bên gọi hàm | offer_data_level · data_level_units · property_data_level · 610 · CORE_SQL DO1 · 600 · levelOf | AC-2, AC-3, AC-4, AC-7 |
| Vòng đời migration | áp · áp lại · lùi · chạy thử trên máy thu · thời gian | AC-5, AC-6, AC-8 |

## Đường đo

- Ngưỡng «số tin S03 đủ lõi sau đổi khớp đếm SQL độc lập»: `probes/may-thu.mjs` áp 146 + 610 trong giao dịch lùi trên DB máy thu — AC-6.
- Ngưỡng «S06 không đổi số»: cùng probe in số đủ lõi S06 trước/sau — AC-6.
- Ngưỡng «tin chỉ tới tỉnh không còn được tính có phường»: ma trận AC-1, AC-2 và đối chiếu ba bên AC-7.

## Out of scope

- Không sửa `area_id` của tin nào; gán phường cho tin chỉ tới tỉnh là việc DA9 và bộ đọc.
- Không đưa thang bậc lên cloud (056/087 chỉ máy thu).
- Không giao diện mới; nhãn «đủ trường lõi» trên Ops giữ nguyên chữ. Vế «nhãn trên /ops/data-flow ghi rõ lý do chỉ tới tỉnh» của ô
  DF7 (ngưỡng còn đề xuất): DA14 đã hiện «Chỉ tới tỉnh» thành ô riêng ở khung «Mức gắn».

## Notes

- Hỏi-1 (thang ngày áp): xem `decisions.jsonl`.
- Giới hạn đề xuất cho Cổng Bằng chứng (GS định đoạt sau vòng 3, chưa phải Known limits — Mạnh chọn ở thẻ):
  - E7 lấy phường của phiếu tin bằng câu riêng của probe, chưa qua `recordsSql` của `app/src/lib/data-flow-queries.ts`: nếu
    `recordsSql` đổi cách lấy phường thì E7 không thấy. Rủi ro thấp vì AC-7 của DA14 đã ghim luật phường của `recordsSql`; không sửa
    trong vòng này để không đổi cách đo của một eval đã duyệt.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-05:
  - Ngoài-1: chú thích đầu migration 146 còn gọi property_data_level là bên gọi đang sống dù 087 đã gỡ hàm này; chỉ là chữ, không đổi dữ liệu.
  - Ngoài-2: biên trần thời gian AC-6 mỏng (câu DO1 thêm 2224 ms trên trần 2500 ms, hai câu kia khoảng +50% trên trần 60%), lượt đo sau có thể đỏ oan.
  - Ngoài-3: khoảng 71 tin chỉ tới tỉnh hay thành xếp B0 trên Ops nhưng vẫn hiện trên cổng Invest như tin đủ trường lõi (điều kiện VISIBLE chưa theo luật B1 mới).
  - Ngoài-4: câu 5 của kiem-sau.sql lọc theo current_date của DB, áp trong khoảng 0–7 giờ sáng giờ Việt Nam thì có thể không thấy dòng DO1 vừa ghi.
  - Ngoài-5: E6 đếm nhiều lần trong giao dịch READ COMMITTED, bộ nạp ghi giữa các câu thì báo LỆCH oan.
  - Ngoài-6: E7 lấy phường của phiếu tin bằng câu riêng của probe, chưa qua recordsSql của trang dòng chảy Ops.
  - Ngoài-7: so-chay-thu.md ghi tên máy và tệp này lên kho công khai.
