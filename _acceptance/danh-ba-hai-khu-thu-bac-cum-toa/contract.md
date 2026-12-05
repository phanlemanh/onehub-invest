---
schema_version: 1
feature: Danh bạ dựng hai khu theo thứ bậc cụm toà, toà con nằm dưới cụm thay vì ngang hàng
slug: danh-ba-hai-khu-thu-bac-cum-toa
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [db, cli]
status: approved
approved_by: Mạnh
approved_at: 2026-12-05T01:03:15Z
design_doc: docs/superpowers/specs/2026-12-04-danh-ba-hai-khu-thu-bac-cum-toa-design.md
---

# Acceptance Contract: danh-ba-hai-khu-thu-bac-cum-toa

## Context

Hai phân khu The Rainbow và The Origami của Vinhomes Grand Park có chín nút cụm (S1, S2, S3, S5, S6–S10), nhưng 38/38 toà của hai
phân khu treo thẳng dưới phân khu. Lý do: view `v_toa_nut_vung` từ migration 111 đặt phân khu S16 trước cụm. Hàng này đặt lại
cụm lên trước, chỉ khi cụm là con của chính phân khu ấy. Chỉ thay view, không ghi dòng dữ liệu nào.

## Criteria

- AC-1: Given DB máy thu (bản chép trên M5) sau khi áp migration, When chạy lệnh đo `danh-ba-cum-toa-that.mjs`, Then 38/38 toà
  active của The Rainbow và The Origami có nút hiệu lực là đúng một cụm con khớp tiền tố tên toà, và 0 toà có tiền tố treo dưới
  phân khu (mốc 04/12: 0/38).
- AC-2: Given toà có khu S16 trỏ phân khu P và mã S09 mang tiền tố T, When P có đúng một nút cụm con, không nghỉ, `s09_cum` = T,
  Then nút hiệu lực là cụm ấy, nguồn ghi `s09_cum`.
- AC-3: Given cùng toà, When cụm khớp T nằm dưới phân khu khác, hoặc cụm đã nghỉ, hoặc P có hai cụm cùng T, hoặc mã S09 không có
  tiền tố, Then nút hiệu lực vẫn là P, nguồn `s16_phan_khu`.
- AC-4: Given bản chụp `(building_key, region_node_id, region_node_id_goc, nguon)` của mọi toà trước khi áp, When áp migration, Then
  mọi toà ngoài 38 toà của AC-1 giữ nguyên bốn cột; 38 toà chỉ đổi `region_node_id` và `nguon`.
- AC-5: Given view sau áp, When đọc cấu trúc, Then tên, kiểu, thứ tự cột bằng view của 114; migration chạy hai lần không lỗi; tệp lùi
  áp lại view của 114 và trả bản chụp AC-4 về đúng như trước.
- AC-6: Given `offer_building` sau áp, When so với trước áp trên cùng bản chép, Then đúng các tin của 38 toà (mốc 04/12: 815) đổi
  `subzone_node_id` sang cụm của toà (theo Hỏi-1), mọi tin khác không đổi; số tin vi phạm luật L7 (§3.2: tin trỏ nút không phải
  `subzone` hay nút nghỉ), tính bằng một truy vấn viết theo lời luật, trước áp bằng sau áp. Kho chưa có bộ kiểm máy cho L6, L7.
- AC-7: Given bản chép DB máy thu, When đếm `offer_building` sau áp, Then xong ≤ 1,0 giây (mốc 04/12: 0,67 giây).
- AC-8: Given ma trận bên đọc `ben-doc.txt` (22 tệp mã ngoài test đọc `v_toa_nut_vung` hay `offer_building`, sinh bằng lệnh dò ghi ở
  Đường đo), When chạy bộ test bên đọc trên DB của lượt có migration, Then tập bên đọc trong test bằng đúng tập lệnh dò trả lúc chạy;
  mỗi bên đọc hoặc có một ca «toà trong cụm C dưới phân khu P vẫn được tìm khi hỏi theo P», hoặc có một assert tĩnh rằng nó không lọc
  theo nút vùng; bên nào lọc `= <phân khu>` được sửa để trèo cha.
- AC-9: Given bản chép sau áp, When dựng tập tin lên cloud bằng chính truy vấn của `sync-cloud` cho `offer_registry_link` và
  `registry_buildings`, Then mọi `subzone_node_id` và nút vùng của 38 toà có trong tập `asset_nodes` được đồng bộ, và truy vấn tên
  của Invest (`offers-public.ts`, nối `asset_nodes`) trả tên khác rỗng cho cả 815 tin; số tin theo dự án Vinhomes Grand Park trước bằng sau.

## Coverage

Trục (một toà × một lượt đọc view):
- Đường chọn nút: cụm-trong-phân-khu-S16 · phân khu S16 · cụm S09 · phân khu S09 · cột gốc → AC-2, AC-3 (mỗi nhánh một ca cấy), AC-4.
- Ca cụm: khớp một · khác cha · nghỉ · trùng hai · không tiền tố → AC-2, AC-3.
- Dữ liệu thật: hai khu thử · phần còn lại của danh bạ · tin của toà → AC-1, AC-4, AC-6.
- Vận hành: cấu trúc view · chạy lại · lùi · thời gian → AC-5, AC-7.
- Bên đọc phía sau: registry · offer_building · 22 bên đọc của ma trận dò · đường lên cloud và tên trên Invest → AC-6, AC-8, AC-9.
- Thước CE: mỗi nhánh của `COALESCE` mới có ít nhất một ca cấy ở AC-2/AC-3 và một số đếm thật ở AC-4.

## Đường đo

- «Mọi toà con của khu thử nằm dưới đúng một cụm toà» → AC-1, lệnh `pipeline/scripts/danh-ba-cum-toa-that.mjs`, mốc 0/38, đích 38/38.
  SỐNG = 38/38 trên DB máy thu sau áp; CHẾT = dưới 38/38 khi tới 2026-12-11.
- Ma trận bên đọc (AC-8): `git grep -l -E 'v_toa_nut_vung|offer_building' -- app/src data-api/src pipeline scripts`, bỏ tệp test,
  fixture, `CLAUDE.md`, `mappings.yaml`; mốc 04/12 ra 22 tệp, lưu ở `ben-doc.txt`.

## Out of scope

- 16 toà Vinhomes Smart City có tiền tố cụm nhưng chưa có nút cụm: đúc nút là ghi dữ liệu, hàng riêng.
- Ba nút loại `building` ở Grand Park (L1, L4), phân khu trùng «Rainbow»/«The Rainbow» (L5), toà treo dưới dự án (L6).
- Đổi cột `buildings.region_node_id` (rào chỉ-thêm của 082).
- Hiện «phân khu · cụm» trên Invest: việc giao diện riêng.
- Áp lên cloud: dữ liệu `registry_buildings`, `offer_registry_link` đổi theo lượt sync thường; không DDL cloud.

## Notes

- Hỏi-1 (Mạnh): 815 tin của 38 toà trỏ cụm («S1») thay vì phân khu («The Rainbow»), và Invest hiện tên nút ấy — giống Ocean Park 1
  hôm nay (30 toà trỏ cụm R1, S1, S2). Khuyến nghị: theo cụm. Lối khác: giữ phân khu cho tin, thêm sửa `offer_building` (thêm một AC).
- Cần DDL: một migration thay view. Số do LL cấp ở đầu S3 (GS 04/12: 132 đã mất).
- Hạng T3 vì thiết kế có migration (`db/migrations/**` thuộc `t3_paths` của `_acceptance/config.yaml`): thêm Cổng 1.5 duyệt kế hoạch
  sau S2. Tờ áp lên DB máy thu soạn ở S3, đủ năm thứ: lệnh áp, số chạy thử (từ E1, E4, E6 trên bản chép), sao lưu trước (định nghĩa
  view 114 hiện hành, `pg_get_viewdef`), cách lùi (tệp lùi của AC-5), lệnh kiểm sau (`danh-ba-cum-toa-that.mjs`); trình ở Cổng Bằng chứng.
- Thứ tự gộp với hàng `noi-gan-doc-theo-mot-tin` (P3, T3; dựng bảng tính sẵn `offer_registry_link` đọc `offer_building` và
  `registry_buildings`, tức đọc `v_toa_nut_vung` mà DA59 thay): DA59 gộp trước, P3 đo lại số của mình sau khi DA59 vào main. Nếu P3
  vào main trước thì DA59 thêm bảng tính sẵn của P3 vào `ben-doc.txt` (E8 đỏ tới khi thêm) và E9 đo trên bảng ấy.
  Khi ấy bảng `offer_registry_link` của P3 chỉ thấy 815 tin đổi nút sau lần làm tươi kế (cloud-sync ≤15′): E9 và lệnh kiểm sau áp
  gọi `lam_tuoi_offer_registry_link()` rồi mới đếm; `registry_buildings` vẫn là view nên đổi ngay (P3 xác nhận 04/12).
- Đường nền hạ tầng chưa chạy: chạm DB :5433, trên Mac mini chỉ chạy khi giữ s4. Chạy trên M5 trước S2.
