---
schema_version: 1
feature: "Mỗi Người có một dòng tổng hợp tính sẵn ở pipeline: số tin theo trạng thái, khu và dự án chính, khoảng giá, tuần hoạt động, điểm tiềm năng"
slug: tong-hop-theo-nguoi
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [db, pipeline]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-01T12:46:12Z
design_doc: docs/superpowers/specs/2026-12-01-tong-hop-theo-nguoi-design.md
---

# Acceptance Contract: tong-hop-theo-nguoi

## Context

Hàng NG1, đợt `danh-ba-moi-gioi-2811`, mốc MSB (ROADMAP §3 mục 66; Cổng Đáng theo lời Mạnh 28/11 06:51Z, như NG0). NG2 hồ sơ 360
và NG3 danh sách chế độ Môi giới chỉ đọc bảng tổng hợp theo người tính sẵn ở pipeline (luật 10). Hôm nay `/ops/people` đếm lúc mở trang
và không có khu, dự án, giá, tuần, điểm. Lộ trình ghi T2; máy suy T3 vì chạm `db/migrations/**`. Thiết kế: `design_doc`.

## Criteria

- AC-1 (cross-layer): Given DB của riêng lượt có người cấy (S03, S05, S06) với tin sống `active`, sống `unknown`, nghỉ, bán và thuê,
  When chạy `buocTongHopNguoi`, Then mỗi người cuối có đúng một dòng `party_activity_stats` (kể cả người 0 tin), người `merged` không
  có dòng, và `n_offers_active`, `n_offers_unknown`, `n_offers_retired`, `n_sale_active`, `n_rent_active`, `n_offers_new_30d`,
  `first_seen`, `last_seen` bằng số viết tay của fixture; người và vai do `dungNguoi` thật dựng từ tin cấy (không viết tay
  `party_roles`); «tin sống» gồm `unknown` trừ `n_offers_active`; tin đúng biên 30 ngày VN (vào) và quá một giây (ra).
- AC-2 (cross-layer): Given người A có người B `merged_into` A (chuỗi hai bậc C → B → A), When tổng hợp, Then tin của B, C đếm vào A,
  bí danh `sdt` sống của C làm A thành `contact_level = xac_minh`; một khoá tin có hai người được đếm cho cả hai.
- AC-3 (cross-layer): Given người có tin ở nhiều phường và dự án, có hoà số tin, có tin không phường, When tổng hợp, Then
  `main_area_id`/`main_project_node_id` theo luật hoà (nhiều tin sống nhất → `last_seen` mới nhất → khoá nhỏ nhất), `n_areas`,
  `n_projects` đếm đúng; người không có tin có phường hay dự án ra NULL (chưa biết), không 0; dự án chỉ lấy `offer_project.status =
  'mot_du_an'`.
- AC-4 (cross-layer): Given tin sống bán và thuê có giá, có tin thiếu giá và giá cực trị, When tổng hợp, Then `sale_price_p25/p50/p75`,
  `rent_price_p25/p50/p75` bằng `percentile_cont` tính tay trên tin sống có giá theo loại; người không có tin của loại ra NULL.
- AC-5 (cross-layer): Given tin có `first_seen` rải qua 14 tuần quanh nửa đêm giờ VN, When tổng hợp với `as_of` cố định, Then
  `party_activity_weeks` có một dòng mỗi (người, tuần VN có tin mới) với `n_new_offers`, `n_new_sale`, `n_new_rent` đúng, tuần không
  có tin mới không có dòng, `active_weeks_13` đếm tuần trong 13 tuần trước `as_of`; tin 23:30 Chủ nhật giờ VN vào tuần đó, không tuần sau.
- AC-6 (cross-layer): Given ba mức liên hệ và các mức hoạt động, When tổng hợp, Then `potential_score` = round(0,6·hoạt động +
  0,4·liên hệ, 3) theo luật `tiem-nang-v1` của design doc, trong [0, 1]; `potential_evidence` mang `luat`, `evidence_tier =
  inferred`, `method = e1_rule` và các thành phần; không cột hay thành phần nào mang khu hay dự án cố định.
- AC-7 (cross-layer): Given đã tổng hợp một lượt, When chạy lại cùng `as_of` trên cùng dữ liệu, Then mọi cột của hai bảng trừ
  `run_id` không đổi (băm theo `party_key`); bước giữ khoá tư vấn `tong-hop-nguoi`, lỗi giữa chừng thì lùi trọn (người đọc không
  thấy bảng rỗng); DB chưa áp migration thì in `CHUA-AP-151`, thoát 0, không ghi.
- AC-8 (cross-layer): Given job đêm `refresh-bait-gap.mjs`, When chạy, Then bước tổng hợp chạy SAU khi danh bạ Người commit, trong
  giao dịch riêng; bước tổng hợp lỗi thì job thoát khác 0 nêu tên bước và danh bạ Người không bị lùi.
- AC-9 (cross-layer): Given DB máy thu (chỉ đọc), When `node pipeline/lib/tong-hop-nguoi.mjs --doi-chieu`, Then câu `SELECT` của
  `pipeline/sql/430_party_activity_stats.sql` so với đếm độc lập `probes/dem-doc-lap.sql` trên toàn bộ người cuối cho 0 ô lệch ở mọi
  cột của hai bảng (gồm phần theo người × tuần), số dòng bằng số người cuối đếm thẳng từ `parties`, tỉ lệ khoá vai nối được tin
  ≥ 99,5 %, in số theo nguồn × mức liên hệ × môi giới; chạy trong ≤ 60 giây; sau khi áp, `--bang` so hai bảng đã ghi cũng 0 ô lệch.
  Chiều đỏ: đột biến bỏ chuỗi gộp ở 430 (`--thu-pha`) thì lệnh thoát 1 nêu cột lệch.

## Coverage

Bảng phủ ca đếm trên DB máy thu 01/12, chỉ đọc (luật phủ ca mục 66):

| Chiều | Giá trị | Số | Ai đọc phía sau | AC |
|---|---|---|---|---|
| Nguồn người cuối | S03 · S05 · S06 | 1.764 · 37 · 51.535 | NG2, NG3 | AC-1, AC-9 |
| Số tin sống | 0 · 1 · 2–4 · 5–19 · 20–99 · 100+ | 14.404 · 24.283 · 8.035 · 4.705 · 1.815 · 48 | NG3 ẩn 0 tin | AC-1 |
| | 0 tin sống, có tin nghỉ | 46 | NG2 | AC-1 |
| Trạng thái tin | sống active · sống unknown · nghỉ | 168.527 · 4 · 699 | NG2 hàng số | AC-1 |
| Khoá tin nhiều người | 2–11 người | 77 khoá | NG2 | AC-2 |
| Chuỗi gộp | merged trỏ người cuối · hai bậc | 6 · 0 hôm nay (~13,7 nghìn sau NG0) | mọi bên | AC-2 |
| Khu | tin không phường · người 0 khu · hoà khu chính | 3.399 tin · 1.133 · 3.991 | NG3 lọc khu | AC-3 |
| Dự án | người có dự án · hoà | 4.787 · 447 | NG3 lọc dự án | AC-3 |
| Loại giao dịch | bán · thuê · cả hai | 18.255 · 23.976 · 3.345 người | NG2 | AC-1, AC-4 |
| Giá | thiếu · cực trị | 13 tin · có | NG2 khoảng giá | AC-4 |
| Tuần (giờ VN) | 14 tuần 03/09 → 30/11; S03 từ 19/10 | — | NG2 lịch sử | AC-5 |
| Liên hệ môi giới S06 | xác minh · chỉ suy · không | 0 · 5.279 · 923 | NG3 «Sẵn sàng gọi» | AC-2, AC-6 |
| Liên hệ môi giới S03 | xác minh · chỉ suy · không | 5 · 301 · 60 | NG3 | AC-6 |
| Loại nhà `unknown` | — | 663 tin | NG2 chân dung | ngoài phạm vi (bảng không tách loại nhà, NG2 đọc tin) |
| Thị trường không tin | 29 / 34 | 0 dòng | NG3 rỗng có lời | ngoài phạm vi (không có người) |
| Trọng số khu/dự án đợt mời | — | — | NG3 | ngoài phạm vi (mục 66 câu 2: tính lúc lọc) |
| Môi giới (≥ 5 tin sống) | S03 · S06 | 366 · 6.202 | NG3 | AC-9 (in) |
| Lượt lặp, khoá, lỗi giữa chừng | — | — | job đêm | AC-7, AC-8 |

## Đường đo

- «Bảng tổng hợp khớp phép đếm SQL độc lập trên toàn bộ DB máy thu»: AC-9 (`--doi-chieu` trước áp; `--doi-chieu --bang` sau áp, là lệnh
  kiểm sau của hồ sơ áp).
- «Chạy lại lần hai không đổi số»: AC-7.
- «Điểm tiềm năng là phát biểu suy luận, không gắn khu cố định»: AC-6.
- Số trên màn: hàng nền; ô đổi ở NG2, NG3.

## Out of scope

- Màn `/ops/people` (NG2, NG3); lên cloud (NG5); Zalo (NG4); trạng thái tiếp cận (NG7).
- Gộp người (NG0); trọng số khu/dự án đợt mời (NG3).
- Lượt áp migration lên DB máy thu: đi cùng chữ ký Cổng Bằng chứng theo hồ sơ áp, sau khi PR gộp, từ `main`.

## Câu hỏi ở Cổng Phạm vi

- Hỏi-1 — trọng số điểm tiềm năng `tiem-nang-v1` (0,6 hoạt động + 0,4 liên hệ; hoạt động = 0,5 tin mới 30 ngày/10 + 0,5 tuần có tin
  mới/13). Khuyến nghị: duyệt v1, chỉnh sau khi đội gọi thử. Chọn lối khác thì AC-6, E6 đổi bảng giá trị viết tay, không đổi cột.
- Hỏi-2 — khoảng giá hiện trên hồ sơ: p25–p75 (khuyến nghị, kèm trung vị) hay p10–p90. Chọn lối khác thì đổi tên cột và AC-4, E4.

## Known limits

## Notes

- Viết mã chỉ sau khi NG0 gộp (GS 01/12). Migration số 151 (GS cấp 01/12). Vùng thêm ngoài hàng: `pipeline/lib/tong-hop-nguoi.mjs`,
  `pipeline/refresh-bait-gap.mjs` (chỗ gọi), `db/migrations/151_party_activity_stats.sql`, `pipeline/tests/tong-hop-nguoi*.itest.mjs`.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-06:
  - Ngoài-1: bộ kiểm phụ của phép đối chiếu số liệu theo người (`pipeline/tests/tong-hop-nguoi-doi-chieu.test.mjs`) chưa nối vào eval hay suite nào, nên không tự chạy; phép đối chiếu chính vẫn chạy bằng lệnh riêng.
  - Ngoài-3: cùng giới hạn với Ngoài-1 — sửa nhầm ngưỡng hay cờ lệnh của phép đối chiếu có thể lọt mà không có gì báo đỏ sớm.
  - Ngoài-4: bài kiểm khoá khi tổng hợp (AC-7) chưa đủ chặt — nó thấy khoá do lượt một giữ, chưa đo khoá của chính lượt bị lỗi.
