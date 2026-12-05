---
schema_version: 1
feature: Người vận hành mở trang đo hằng ngày và thấy phân bố tin theo sáu mức gắn (căn, trục, toà, phân khu, dự án, phường) theo nguồn × vùng × loại nhà, kèm cảnh báo khi một ô giảm
slug: chi-so-muc-gan
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [ui]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-01
veto_state:
veto_opened_at:
design_doc: docs/superpowers/specs/2026-12-01-chi-so-muc-gan-design.md
---

# Acceptance Contract: chi-so-muc-gan

## Context

Hàng DA14 (`docs/plan/lo-trinh.json`), gánh DF7 `phuong-that-trong-truong-loi` theo lần đặt lại 15/11. Cổng Đáng: Mạnh chốt gói danh
bạ dự án 09/11 (ô `opportunity.md`); Cổng Đáng của DF7 Mạnh duyệt 09/11. `pipeline/do-hang-ngay.mjs` ghi thêm một dòng
`do1-muc-gan` mỗi ngày VN vào `dq_check_results`; `/ops/quality` có khung «Mức gắn»; ô «Có phường» và «đủ trường lõi» của Dòng chảy
dữ liệu chỉ nhận khu cấp phường. Không migration, không đổi đường cloud. Số đo thật 01/12 ở design doc §2.

Căn cứ: CONTEXT.md mục «Mức gắn»; lo-trinh DA14 `bat_khi`, `ghi_chu` (ngưỡng 5 điểm %, trung bình 7 ngày); chan_troi DF7.

## Criteria

- AC-1: Given DB của riêng lượt có ma trận tin viết trước — mỗi ô một tin: gắn căn, gắn trục, gắn toà, gắn phân khu, một dự án, khu cấp
  phường, khu cấp tỉnh, không khu vực, tin gắn toà mang `xung_dot`, tin đã nghỉ có gắn căn, và tin vừa có dự án vừa có khu cấp tỉnh,
  When chạy `do-hang-ngay --write`, Then dòng `do1-muc-gan` đếm mỗi tin đang rao đúng một lần ở mức sâu nhất (xung đột không tính là
  gắn, tin nghỉ không đếm), tổng tám ô của mỗi ô bằng số tin của ô, dòng gộp bằng tổng các ô nhỏ nhất. Đột biến «đếm cả xung đột», «khu
  cấp tỉnh tính là phường», «đếm cả tin nghỉ» đều đỏ, thông điệp nêu tên mức.
- AC-2: Given ô lịch sử viết trước cho bảy ngày trước với tỉ lệ cộng dồn mức dự án 50%, When hôm nay tụt còn 44% (6 điểm), Then
  `canh_bao` có đúng một mục cho ô và mức đó, `giam` = 6,0, dòng mang `status = warn`; When hôm nay 46% (4 điểm), Then không cảnh
  báo và `status = pass`. Ngưỡng 5,0 điểm đúng mép: 45,0% cảnh báo. Cùng ca đi qua `do-hang-ngay --write` thật trên DB của riêng lượt
  với bảy dòng `do1-muc-gan` cấy sẵn cho D−7…D−1 và một dòng D−8 rất cao: dòng D mang `status = warn`, `tb7 = 50,0`, `so_ngay = 7`;
  lượt chạy lúc 17:30Z ghi vào ngày VN kế tiếp và dòng D−1 giữ nguyên `id`.
- AC-3: Given cùng lịch sử, When tin đi từ mức toà xuống mức trục và căn (tỉ lệ mức toà theo mức sâu nhất giảm 20 điểm), Then không cảnh
  báo; When thêm nhiều tin vào một vùng khác làm tỉ lệ dự án của dòng gộp cả nước giảm từ 5 điểm, Then không cảnh báo nào cho ô không
  đổi số. Đột biến «so theo mức sâu nhất thay vì cộng dồn» và «cảnh báo trên dòng gộp» đều đỏ.
- AC-4: Given ô hôm nay 29 tin tụt 20 điểm, và ô 200 tin tụt 20 điểm mà chỉ có 2 ngày lịch sử, When chạy, Then không cảnh báo, `bo_qua`
  đếm một ô `o-nho` và một ô `chua-du-ngay`; ô 30 tin với 3 ngày lịch sử thì cảnh báo. Trung bình chỉ lấy các ngày D−7…D−1 có số;
  dòng của ngày D−8 không vào trung bình.
- AC-5: Given đã ghi dòng ngày D, When chạy lại cùng ngày sau khi dữ liệu đổi, Then vẫn một dòng `do1-muc-gan` cho D với số mới; dòng
  ngày khác và dòng `do1-*` khác giữ nguyên `id`. Detail chỉ mang mã (S0x, id thị trường, mã loại) và đi qua `chanLo`: cấy tên nguồn
  thật vào một mã vùng thì lượt dừng, không ghi. Câu đọc thật của `sync-cloud` cho `dq_check_results` mang dòng `do1-muc-gan` đã cấy
  với `detail` nguyên vẹn (băm trước và sau bằng nhau). Nhánh không đổi `pipeline/push-ops-facts.mjs`, `pipeline/sync-cloud.mjs` và không thêm
  tệp dưới `db/migrations/`.
- AC-6: Given dòng `do1-muc-gan` sinh từ `mucGan` thật trên ma trận AC-2 (không viết tay), When dựng khung «Mức gắn», Then đủ bảy trạng thái của đặc tả UX (đang tải, trống có lệnh,
  lỗi có Thử lại, chưa đủ ngày, có cảnh báo, đủ, nguồn không có loại đã chọn), mỗi ô hiện phần trăm theo mức sâu nhất và số tin, dòng
  vùng có cảnh báo mang huy hiệu, Tabs ghi `?muc-gan=` và `?muc-gan-loai=`. Đột biến đổi mẫu số phần trăm làm ca đỏ.
- AC-7: Given ma trận tin của AC-1, When làm tươi `600_data_flow.sql`, Then `with_ward` và `complete` không đếm tin chỉ tới tỉnh, các ô
  khác của `offers_daily` không đổi so với bản 600 trên main; phiếu tin (`recordsSql`) trả `ward` rỗng cho tin chỉ tới tỉnh và `levelOf`
  xếp nó B0. Đột biến trả `area_id IS NOT NULL` đỏ.
- AC-8 (cross-layer): Given bản chép DB máy thu, When chạy bước mức gắn trong giao dịch ROLLBACK, Then mọi ô nhỏ nhất (nguồn × vùng ×
  loại, tám số) khớp một câu SQL đếm độc lập (lệch 0), mọi vùng khác `chua-ro` là khu cấp thị trường, «Có phường» S03 của 600 khớp đếm `region_type = 'submarket'`, in số trước/sau của DF7; và khung «Mức
  gắn» trên `/ops/quality` của bản chạy hiện đúng các số ấy ở khổ 1440 sáng, tối và 375; với lịch sử cấy làm một ô tụt, Alert và Badge
  hiện đúng ô ấy và Tabs giữ lựa chọn sau tải lại.

## Coverage

Quét tay theo khuôn entity-feature, không chạy skill quét (dòng sổ «bỏ coverage-scan»), bốn trục:

| Trục | Giá trị | AC |
|---|---|---|
| Mức của tin | căn · trục · toà · phân khu · dự án · phường · chỉ tới tỉnh · chưa có khu vực · xung đột · tin nghỉ | AC-1, AC-7, AC-8 |
| Hình dạng thay đổi | tụt thật ≥ 5 · tụt < 5 · mép 5 · chuyển sâu hơn · đổi cơ cấu · ô nhỏ · thiếu ngày · ngày ngoài cửa sổ | AC-2, AC-3, AC-4 |
| Ghi | lần đầu · chạy lại cùng ngày · ngày khác · dòng kiểm khác · rò tên nguồn · đường cloud | AC-5 |
| Màn | bảy trạng thái · lọc nguồn · lọc loại · khổ · sáng/tối | AC-6, AC-8 |

Later: gửi cảnh báo ra kênh ngoài Ops; B1 thang bậc theo phường thật (Hỏi-1). Never: dựng lại số ngày đã qua.

## Đường đo

- Ngưỡng «bảng có đủ sáu mức cho mỗi nguồn và khớp đếm SQL độc lập»: `probes/may-thu.mjs` so mọi ô nhỏ nhất với câu đếm độc lập trên bản chép DB máy thu — AC-1, AC-8.
- Ngưỡng «cấy một đêm giảm 6 điểm % thì có cảnh báo»: hàm cảnh báo trên lịch sử viết trước (E2) và lượt `do-hang-ngay --write` thật với bảy ngày lịch sử cấy (E13) — AC-2.
- Ngưỡng «lệch cơ cấu không bật đỏ»: ca tin đi sâu hơn và ca đổi cơ cấu vùng (E3) — AC-3.

## Out of scope

- Bậc B1 «đủ trường lõi» của thang bậc dữ liệu (`offer_core_complete`, `data_level_units()`) và cờ `area_id` của `CORE_SQL` trong DO1
  vẫn tính tin chỉ tới tỉnh — sửa cần migration (Hỏi-1).
- Tin thuê ngắn hạn S01: không có cột nguồn, không qua bảng gắn nào.
- Dựng lại số các ngày trước; gửi cảnh báo ra kênh ngoài Ops.

## Notes

- Hỏi-1, Hỏi-2: xem `decisions.jsonl` (dòng S1 dạng câu hỏi).
- Known limits — chọn ở Cổng Bằng chứng 2026-12-04:
  - Ngoài-1: sau khi chạy bù tay một ngày cũ, khung «Mức gắn» có thể hiện số của ngày cũ đó thay vì ngày mới nhất, tới lần chạy hằng ngày kế tiếp.
