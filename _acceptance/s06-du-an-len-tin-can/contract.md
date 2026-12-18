---
schema_version: 1
feature: Căn (properties) nhận dự án từ các tin sống của nó, theo nút dự án gần nhất, có nhật ký và hoàn tác, và đi lên cloud qua lượt đồng bộ thường
slug: s06-du-an-len-tin-can
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli, db]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-05
design_doc: _acceptance/s06-du-an-len-tin-can/design.md
---

# Acceptance Contract: s06-du-an-len-tin-can

## Context

Hàng DS2, mốc MS5b 14/12. Câu giao (03/11): dự án của tin S06 đi tới tin và căn. Từ đó DA32, DV7, VT1 đã gộp: tin S06 căn hộ đọc
dự án qua `offer_project` (16.004/47.043 = 34,0% ngày 05/12) và dự án của tin đã lên cloud qua `offer_registry_link`. Còn trống:
`properties.project_node` có từ 027 mà 0/142.454 căn mang giá trị, vì chưa bộ nào ghi. Số đo và bảng phủ ca: `design.md` §1, §4.

## Criteria

- AC-1: Given DB thử (`db/db-thu.sh`), công tắc `danh-ba:du-an-can` bật, cấy ma trận căn với «tin sống» = dòng `sale_offers` có
  `offer_status = 'active'`: (a) một tin sống một dự án; (b) hai tin sống cùng dự án; (c) hai tin sống hai dự án; (d) tin mà
  `offer_project` ra `xung_dot`; (e) tin không dự án; (f) tin rời kho mang dự án, căn không còn tin sống nào khác; (g) ô đã do bộ
  này điền, tin nay chỉ một dự án khác; (h) ô có giá trị không do bộ này ghi; (i) bí danh trỏ nút dự án con có cha; (j) ô đã điền
  mà mọi tin đã rời kho; (k) tin S03 có dự án; (l) ô đã điền, tin còn sống mà bí danh đã rút; (m) ô đã điền, nay tin sống ra hai
  dự án; (n) hai tin trỏ hai dự án con cùng một gốc; (o) bí danh trỏ phân khu, When chạy `resolve-properties` thật, Then lần lượt:
  (a) điền; (b) điền; (c) để trống, đếm xung đột; (d) để trống; (e) để trống; (f) để trống; (g) đổi sang dự án mới; (h) giữ;
  (i) ghi nút dự án con, không ghi gốc; (j) giữ; (k) không ghi căn nào; (l) rút về trống; (m) rút về trống, đếm xung đột;
  (n) để trống, đếm xung đột; (o) ghi dự án chứa phân khu. Mỗi ô đổi có đúng một mục `enrichment_log` (`src`,
  `field = project_node`, `value`, `prev`, `at`); lượt thứ hai liền sau không đổi ô nào và không thêm mục. (cross-layer)
- AC-2: Given DB của AC-1 qua hai lượt có đổi ô (lượt hai đổi ô (g) lần nữa) và một ô bị sửa tay sau lượt điền, When chạy
  `resolve-properties --hoan-tac-du-an`, Then mọi ô bộ này đổi lùi theo thứ tự ngược về giá trị trước lượt đầu, ô (h) và ô sửa tay
  không bị đụng, số bước lùi được in ra và bằng số mục log hợp lệ. (cross-layer)
- AC-3: Given resolve chạy trên DB thử, When đọc stdout, Then có đúng một dòng «Stage A: điền dự án N căn · đổi M · rút R · xung đột K»
  với N, M, R, K bằng câu đếm SQL độc lập; cấy lỗi vào view mà bước thật đọc (`s06_offer_project`) thì có dòng
  `JOB WARN [du-an-can]`, dòng điền đường trước đó và dòng Stage B sau đó vẫn in.
- AC-4: Given diff của nhánh so với `origin/main`, When quét, Then bộ này chỉ UPDATE `properties` (cột `project_node`,
  `enrichment_log`) và chỉ INSERT `ops_audit` cho công tắc; không ghi `sale_offer_records`, `field_assertions`, `registry_aliases`,
  `project_links`; không đổi `pipeline/sync-cloud.mjs`; không thêm view hay bảng lên cloud. Chiều đỏ: cây tạm thêm một câu ghi
  `field_assertions` thì phép quét nêu đúng tệp và bảng.
- AC-5: Given bản chép DB máy thu trên M5, When chạy `resolve-properties` thật một lượt công tắc tắt (mốc), bật công tắc, hai lượt, rồi
  hoàn tác, Then: lượt công tắc tắt không đổi `project_node`; số căn có `project_node` bằng câu đếm SQL độc lập viết từ đặc tả (mốc
  05/12: khoảng 10.497 trừ 77 xung đột); tin S06 căn hộ sống có dự án ≥ 30%; năm cột khác của `properties` (`street`, `bedrooms`,
  `bathrooms`, `area_id`, `property_type`) có băm sau lượt bật bằng băm sau lượt mốc; lượt hai đổi 0 ô; hoàn tác trả về 0 căn có
  `project_node`; in thời gian bước, số xung đột, số căn theo `catalog_tier`. (cross-layer)
- AC-6: Given DB của AC-1 sau lượt chạy, When dựng payload của `syncOnce` thật với cloud giả, Then bảng `properties` chở
  `project_node` đúng giá trị đã ghi cho từng căn đã điền, mọi `project_node` trong gói có mặt ở `asset_nodes` của cùng gói, không
  có cột mới, bộ soát tên nguồn không đỏ. (cross-layer)
- AC-7: Given cloud sau khi Mạnh bật công tắc và một lượt đồng bộ thường, When đếm chỉ-đọc, Then trước khi bật đã đọc được cột
  `project_node` trên bảng `properties` cloud, và sau lượt đó số căn có `project_node` trên cloud bằng máy thu ở cùng mốc. Ô này đo
  sau gộp, ngoài lượt chấm, theo `ap.md` đủ năm phần.
- AC-8: Given DB thử chưa có dòng công tắc, When chạy resolve, Then bước in «Stage A: dự án căn — công tắc tắt» và không đổi ô nào;
  When `resolve-properties --cong-tac-du-an bat --ly-do «x»` rồi resolve, Then bước chạy; When `--cong-tac-du-an tat` rồi resolve,
  Then không đổi thêm ô nào và giá trị đã điền giữ nguyên; thiếu `--ly-do` thì thoát 2, không ghi dòng công tắc. (cross-layer)

## Câu hỏi ở Cổng Phạm vi

- Hỏi-1: Tin S06 không thêm phát biểu hay cột dự án; dự án của tin giữ ở view `offer_project`. Khuyến nghị: đồng ý.
- Hỏi-2 (khó đảo): Cho khoảng 10.400 căn mang `project_node` lên cloud qua lượt đồng bộ thường, không DDL; khoảng 88% gắn nút hạng
  `mot_loi_khai`; ghi chỉ bắt đầu khi Mạnh bật công tắc sau gộp. Khuyến nghị: duyệt phạm vi; bật công tắc là lời riêng lúc áp.
- Hỏi-3: Căn mà mọi tin đã rời kho giữ dự án đã điền. Khuyến nghị: giữ.

## Coverage

| Trục | Giá trị | AC |
|---|---|---|
| Số dự án từ tin sống của căn | 0 · 1 · ≥ 2 · tin xung đột | AC-1 (a–e) |
| Trạng thái ô căn | trống · bộ này điền · nguồn khác · sửa tay sau điền | AC-1 (g, h), AC-2 |
| Vòng đời tin | sống · rời kho · bí danh đổi · bí danh rút · thành xung đột | AC-1 (f, g, j, l, m) |
| Tầng nút | gốc · dự án con · hai con cùng gốc · phân khu | AC-1 (i, n, o) |
| Công tắc | tắt · bật · tắt lại · thiếu lý do | AC-8 |
| Nguồn tin | S06 · S03 | AC-1 (k), AC-5 |
| Nơi chạy | DB thử · bản chép máy thu · cloud | AC-1, AC-5, AC-7 |
| Người đọc | stdout job đêm · payload sync | AC-3, AC-6 |
| Ranh giới | chỉ ghi `properties` · không sửa sync-cloud · nút có trong gói | AC-4, AC-6 |

## Đường đo

| Ngưỡng (`opportunity.md`) | Đo bằng |
|---|---|
| Dự án có mặt ở tin | Đã có từ DV7 + VT1; AC-5 in lại tỉ lệ |
| Dự án có mặt ở căn | AC-5 (bản chép), AC-7 (cloud) |
| Các trường khác không giảm quá 1 điểm % | AC-5 (băm năm cột, chặt hơn ngưỡng) |
| Tin căn hộ S06 sống có dự án ≥ 30% | AC-5 |

## Out of scope

- OOS-1: Nối 100 + 8 mã S06 còn lại (≥ 10 tin) — DA7, DA32 chạy lại; mỗi mã nối thêm tự chảy vào căn.
- OOS-2: Phát biểu `project_node_id` cho tin S06 (theo Hỏi-1).
- OOS-3: Phân khu, toà của căn — DN4, GC.
- OOS-4: Đọc `properties.project_node` trên app hay data-api — chưa có chỗ đọc, mở hàng riêng khi cần.
- OOS-5: Sửa `pipeline/sync-cloud.mjs` (của HT10).

## Notes

- Phụ thuộc: DA32, DV7, VT1 đã gộp. DA7 (P3) không chặn ngưỡng. HT10 chỉ chặn nếu S3 buộc sửa sync-cloud — khi đó DS2 dừng chờ.
- Migration: dự kiến không cần; cần thì xin số GS lúc S3 mở.
- Khoá executor `ds2_*` thêm vào `_acceptance/config.yaml` ở S3.
- Hồ sơ áp `ap.md` (năm phần) viết ở S3; số chạy thử lấy từ AC-5.
- Đường nền chưa chạy lúc trình Cổng Phạm vi.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-18:
  - Ngoài-2: Lệnh đối chiếu số căn hai phía máy thu và cloud chỉ chạy khi máy có tệp khoá cloud; khoá đặt trong biến môi trường không được dùng.
  - Ngoài-3: Bài thử chiều đỏ của luật chọn dự án chỉ ghim một trong hai ô đỏ đã hứa; ô còn lại chỉ được kiểm ở ca xuôi.
  - Ngoài-4: Ca đối chứng của bọc cảnh báo lỗi xanh cả khi tiến trình dừng vì lý do khác, nên chưa ghim đúng nguyên nhân.
