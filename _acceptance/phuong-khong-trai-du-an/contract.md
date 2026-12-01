---
schema_version: 1
feature: DV5 — tin S03 có dự án mà khu vực đọc từ chữ bài hay tỉnh gán theo nhóm nằm ở tỉnh khác tỉnh của dự án thì cột khu vực không giữ giá trị ấy (lấy phường kế thừa, hay tỉnh của dự án), lý do ghi lại và đếm được trên Ops
slug: phuong-khong-trai-du-an
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [db, pipeline]
status: signed-off
approved_by: Mạnh
approved_at: 2026-11-30
design_doc: docs/superpowers/specs/2026-11-30-phuong-khong-trai-du-an-design.md
---

# Acceptance Contract: phuong-khong-trai-du-an

## Context

Đo 29/11 (DB máy thu, `bang-phu-ca.md`): 28 tin S03 có dự án mà cột `area_id` ở tỉnh khác tỉnh dự án — 20 phường chữ bài (đều có
đúng một phường kế thừa), 8 tỉnh nhóm trên Ocean Park 3. Gốc: luật 102 của `resolve_offer_area_du_an` «G là phường thì giữ». Hàng
định nghĩa lại hàm này bằng migration 143 (GS cấp số 29/11; T3 vì chạm `db/migrations/**`; lộ trình ghi T2) và thêm kiểm `s03-phuong-trai-du-an`.

## Criteria

- AC-1: Given DB thử dựng từ chuỗi migration của nhánh, tin S03 có một dự án gốc D (mã vùng trong tỉnh P), cột là phường G thuộc tỉnh
  Q ≠ P, bài có đúng một phường kế thừa W1 (sinh bằng `phuong-tu-du-an --ghi`), When chạy `resolve_offer_fields`, Then cột = W1 và
  `field_provenance->'area_id'` = {method `registry_inherit`, tier `inferred`, nguon `du-an-trai-tinh`, goc G, v W1, ly_do `trai-tinh-du-an`} (thẻ sửa 1, Mạnh đồng ý 30/11).
- AC-2: Given tin S03 trái tỉnh không có đúng một phường kế thừa (không có, hay có hai), When phân xử, Then dự án nằm trọn một tỉnh
  P → cột = P, nhãn như AC-1 với v = P; dự án nhiều tỉnh mà G ngoài mọi tỉnh → cột trống, nhãn với v rỗng và goc = G; G là tỉnh
  (tỉnh nhóm) hay phường đều đi cùng luật.
- AC-3: Given tin có G cùng tỉnh dự án (phường khác phường kế thừa, hay tỉnh đúng), tin có G trống (không, một hay hai phường kế thừa), tin không có dự án, tin hai dự án gốc, dự án không
  khai mã vùng, dự án trải hai tỉnh mà G thuộc một trong hai, và một tin S06 khác tỉnh dự án, When phân xử, Then cột và `field_provenance` của mọi tin ấy giống hệt kết quả của
  thân hàm 102 trên cùng dữ liệu.
- AC-4: Given tin đã xử ở AC-1 và AC-2, When gỡ dự án của tin (thu hồi phát biểu `project_node_id`, `retracted_at`) hay đổi mã vùng dự án sang tỉnh của G rồi phân
  xử lại, Then cột trở về G và nhãn `du-an` bị gỡ — kể cả tin đã để trống (nhãn v rỗng); chạy phân xử lần hai trên dữ liệu không đổi thì
  0 tin đổi và nhãn (goc, v, ly_do) của mọi tin đã xử giữ nguyên.
- AC-5: Given DB thử có tin trái tỉnh chưa xử và đã xử, When chạy `pipeline/sql/450_dq_checks.sql`, Then có đúng một dòng
  `dq_check_results` `s03-phuong-trai-du-an` · `S03` với `detail.con_trai_tinh` bằng đếm độc lập của test, `detail.da_xu` đếm theo
  dạng cột mới, status `pass` khi 0 và `fail` khi lớn hơn; chạy lại không nhân dòng; chữ hiển thị của kiểm có trong `dq-labels.ts`.
- AC-6: Given bộ test của hàng, When thay thân hàm mới bằng thân 102 (đột biến) hay bỏ phép quy phường về tỉnh cha, Then các ca
  của AC-1 và của AC-3 đỏ với thông điệp ghim; ma trận ca viết trong tệp test, không đọc từ mã nguồn.
- AC-7: Given DB đã áp migration mới, When áp lần hai, hay áp lại 099 rồi 102 sau nó, Then không lỗi, thân `resolve_offer_fields`,
  hàm mới và hàm của 102 không đổi, lời gọi hàm mới đứng trước lời gọi 102; ca của DA9 (`phuong-tu-du-an.test.mjs`) và bộ test
  `cd pipeline && npm test` xanh không sửa (thẻ sửa 1, Mạnh đồng ý 30/11).
- AC-8: Given hồ sơ `ap-may-thu/` của hàng, When đọc, Then có đủ năm thứ (lệnh áp, số chạy thử ROLLBACK trên DB máy thu gồm số trái
  tỉnh trước và sau, số tin có khu vực trước và sau, ô Định vị trước và sau, thời gian phân xử toàn S03 trước và sau; sao lưu trước;
  cách lùi đã chạy trên DB thử; lệnh kiểm sau) và số chạy thử cho trái tỉnh sau = 0, thời gian phân xử toàn S03 sau không quá thời
  gian trước cộng 25%.

## Coverage

Trục (bảng phủ ca `bang-phu-ca.md`, số đếm từ DB máy thu 29/11):
- Dự án của tin {một, không, xung đột, không khai vùng, nhiều tỉnh}: AC-1, AC-2, AC-3.
- Quan hệ G ↔ dự án {cùng phường, khác phường cùng tỉnh, khác tỉnh, G trống}: AC-1, AC-2, AC-3.
- Nguồn G {phường chữ bài, tỉnh nhóm, nhãn du-an cũ}: AC-1, AC-2, AC-4.
- Phường kế thừa {một, hai, không}: AC-1, AC-2, AC-3.
- Nguồn tin {S03, S06}: AC-3. Thời gian {lượt đầu, gỡ dự án, dự án đổi tỉnh, chạy lại}: AC-4.
- Lý do trên Ops: AC-5. Độc lập của thước: AC-6. Áp lại, luật cũ: AC-7. Máy thu: AC-8.

Later: khác phường cùng tỉnh (Hỏi-3, 43 tin). Never: sửa bộ đọc phường của transform hay `market_codes` của nhóm.

## Đường đo

- Kiểm `s03-phuong-trai-du-an` trên /ops/quality: chưa có → `con_trai_tinh` 0 (đếm độc lập hôm nay: 28) ← AC-5, AC-8. Lệnh đo:
  `probes/dem-phu-ca.sql` (dòng `khac_tinh` về 0).
- 28 tin đổi khu vực: 20 tin phường chữ bài → phường kế thừa của dự án (`da_xu.doi_phuong` = 20); 8 tin tỉnh nhóm Hà Nội trên Ocean
  Park 3 → tỉnh Hưng Yên của dự án (`da_xu.ve_tinh` = 8, theo Hỏi-2); 20 tin theo Hỏi-1; `de_trong` = 0 ← AC-1, AC-2, AC-8. Lệnh đo: `probes/dem-phu-ca.sql`
  và `detail` của kiểm.
- Tin chưa biết dự án (529) và tin cùng tỉnh giữ nguyên khu vực ← AC-3, AC-8.
- Ô «Định vị» S03 không đổi (9.610 / 10.139) ← AC-8.

## Câu hỏi (chỉ người có — Cổng Phạm vi)

- Hỏi-1 — 20 tin phường chữ bài trái tỉnh, có đúng một phường kế thừa: khuyên cột = phường kế thừa (nhãn «suy ra từ dự án»). Lối
  khác: để trống. Chọn lối khác thì đổi AC-1, E1, `da_xu.doi_phuong` của AC-5 và số chạy thử AC-8 (20 tin vào `de_trong`).
- Hỏi-2 — 8 tin trái tỉnh không có phường kế thừa (Ocean Park 3): khuyên cột = tỉnh của dự án khi dự án nằm trọn một tỉnh. Lối khác:
  để trống. Chọn lối khác thì đổi AC-2, E2 (cột {P, P, …} thành trống), `da_xu.ve_tinh` của AC-5 và số chạy thử AC-8.
- Hỏi-3 — 43 tin phường chữ bài khác phường dự án nhưng cùng tỉnh: khuyên ngoài phạm vi (giữ). Lối khác: gộp vào, đổi sang phường kế
  thừa — thêm một AC và đổi AC-3, E3 (ô «phường cùng tỉnh khác W1»).

## Out of scope

- Áp lên DB máy thu trước khi gộp; mọi DDL cloud (hàm chỉ ở máy thu, cột `area_id` đi sync thường).
- Nguồn khác S03; khác phường cùng tỉnh (Hỏi-3).
- Sửa bộ đọc phường của `transform-zalo`, `market_codes` của nhóm, giao diện /ops/quality.

## Notes

- Hạng nâng T2 → T3 vì chạm `db/migrations/**` (t3_paths).
- Known limits — chọn ở Cổng Bằng chứng 2026-11-30:
  - Ngoài-1: Lệnh chạy thử hẹp bị dừng cưỡng bức theo cách hiếm có thể để sót một DB thử trên máy kiểm tới lượt dọn kế.
  - Ngoài-2: Chữ chi tiết của kiểm «Phường S03 trái tỉnh dự án» trên /ops/quality phụ thuộc bộ đọc detail JSON; bộ đọc hỏng thì hiện «(chưa diễn giải)», số liệu không đổi.
  - Ngoài-4: Thứ tự «hàm mới chạy trước 102» được kiểm bằng vị trí chữ trong thân hàm, không bằng kết quả trên dữ liệu.
  - Ngoài-5: Ca tin có hai phường kế thừa dùng phát biểu chèn tay; chưa chứng bằng dữ liệu do bộ ghi thật sinh ra.
