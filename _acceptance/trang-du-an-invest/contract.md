---
schema_version: 1
feature: Người xem mở trang một dự án trên Invest và thấy tên, quy mô, chủ đầu tư, pháp lý, huy hiệu trạng thái, toà, giá chủ đầu tư, quỹ căn và tin đang rao; chỉ dự án đạt tiêu chí mục 39 mở được trang
slug: trang-du-an-invest
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [ui]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-05
design_doc: docs/superpowers/specs/2026-12-05-trang-du-an-invest-design.md
---

# Acceptance Contract: trang-du-an-invest

## Context

Hàng DA13 (`docs/plan/lo-trinh.json`), mốc MS5b (14/12), hàng cuối đường găng của MS5b. Invest hôm nay không có trang dự án
(ROADMAP §3 mục 45). Đếm 04/12 trên DB máy thu, chỉ đọc (`bang-phu-ca.md`): 660 nút dự án; tiêu chí chặt cho 101 dự án đạt, tính cả
thẻ luật S06 cho 417. Cloud có tên, phường, toà, nơi gắn tin; chủ đầu tư, pháp lý, quy mô, tiến độ, giá CĐT, quỹ căn chỉ có ở bảng
thô trên máy thu, và bảng nối dự án không lên cloud. Hàng dựng một view hồ sơ dự án công khai trên máy thu (migration mới, số do
giám sát cấp), sync-cloud chép thành bảng cùng tên (khuôn VT1, migration 148), trang Invest đọc bảng ấy. T3 vì chạm
`db/migrations/**` và `pipeline/sync-cloud.mjs`; DDL cloud cần lời Mạnh. Thiết kế: `design_doc`.

## Criteria

- AC-1 (cross-layer): Given lược đồ tạm dựng bằng chính migration của hàng và một tập dự án viết trước, mỗi ô một dự án (nối S08
  qua thẻ luật · nối S09 qua thẻ luật · nối `noi-tay` · `s08_project_links` noi · nối S06 qua thẻ luật · nút ứng viên S09 `ung-vien` · thẻ luật đã đảo ·
  không có xã · không tin không quỹ · chỉ có quỹ · chỉ có tin), When đọc `project_public_profiles`, Then đúng các dự án đạt ba vế
  §4 của thiết kế (theo biến thể chốt ở Hỏi-2) có một dòng, mỗi dự án đúng một dòng, `eligibility_basis` ghi vế (a) đã khớp; ô
  không đạt không có dòng.
- AC-2 (cross-layer): Given dự án có nhiều bản chụp S08 và S09 (cũ, mới; căn `notSold`, `sold`; giá có, giá thiếu) và căn có giá S16,
  When đọc dòng hồ sơ, Then `investor`, `legal_status`, `project_scale` lấy từ bản chụp S08 mới nhất (chuỗi rỗng và giá trị «KHÁC» thành NULL);
  `cdt_price_min_vnd`, `cdt_price_max_vnd`, `inventory_total`, `inventory_available` chỉ tính trên bản chụp mới nhất của một nguồn quỹ — dự án có cả
  S08 và S09 thì lấy nguồn có bản chụp mới hơn (cùng ngày thì S08), không cộng hai quỹ, vẫn một dòng; giá S16 không vào; `cdt_price_as_of`, `inventory_as_of` là ngày của bản chụp đó.
- AC-3 (cross-layer): Given bảng ánh xạ tiến độ và trạng thái bán trong `pipeline/mappings.yaml`, When dựng `status_badge`, Then
  quỹ mới nhất còn căn chưa bán → «Đang mở bán» (`OnSale`); không thế mà tiến độ thuộc {Đã bàn giao, Nhận sổ hồng ngay} → «Đã bàn
  giao» (`Complete`); còn lại NULL; mọi chữ tiến độ S08 và trạng thái bán S09 có trong DB máy thu đều có dòng ánh xạ (chữ lạ → NULL kèm cảnh báo
  đếm được; trên DB máy thu đếm bằng 0).
- AC-4 (cross-layer): Given dự án có dòng hồ sơ, When mở `/vn/<thị trường>/projects/<slug>`, Then trang dựng phía máy chủ hiện
  tên dự án, phường và thị trường, huy hiệu (nếu có), bốn ô số (Tin đang rao · Toà · Căn CĐT còn · Giá CĐT), khối Thông tin dự án
  (Chủ đầu tư, Pháp lý, Quy mô, Tình trạng, Phân khu) và khối Toà; ô không có giá trị ghi «Chưa có thông tin», không ẩn khối, không
  đoán; giá viết theo `lib/format.ts`; dòng nguồn «theo danh mục chủ đầu tư, cập nhật {ngày}» chỉ khi có giá hay quỹ.
- AC-5 (cross-layer): Given slug không có trong bảng hồ sơ (dự án không đạt, phân khu, slug lạ, slug rỗng hay ký tự lạ), When mở
  URL, Then trả 404 với trạng thái «Không tìm thấy dự án» và nút về thị trường; slug đạt mà thị trường trong URL sai → 308 sang
  URL đúng; trang mang `noindex` như Trang tin cho tới khi Mạnh mở chỉ mục.
- AC-6 (cross-layer): Given dự án có tin bán và tin thuê gắn ở mọi mức (dự án, phân khu, toà, căn) và tin S02, S08 gắn dự án,
  When mở khối Tin đang rao với `?kind=sale|rent` và `?page=n`, Then lưới `OfferCard` 24 tin mỗi trang, tổng trên tab bằng số tin
  hiện công khai gắn dự án theo `offer_registry_link.project_node_id` (đếm qua cùng bộ lọc công khai của trang Bán); tin S02, S08
  không bao giờ có; đổi tab về trang 1.
- AC-7 (cross-layer): Given mọi trang dự án đạt và 404, When đọc HTML và dữ liệu gửi xuống trình duyệt, Then không có mã `S0x`,
  tên nguồn thật, tên miền nguồn, URL bài gốc, SĐT; trang có trong danh sách `TRANG` của `scripts/quet-ten-nguon-html.mjs` và thước
  quét đỏ khi cấy một tên nguồn vào ô chủ đầu tư.
- AC-8: Given từng trạng thái `ST-*` của đặc tả UX, When dựng trang, Then đủ: thiếu CĐT, không toà, vùng tin đang tải (Skeleton),
  trống (nút sang loại kia), lỗi («Thử lại»), 404; 390 px không cuộn ngang; sáng và tối đọc được.
- AC-9: Given chữ và URL mới, When chạy thước slug và đọc CONTEXT.md, Then `projects` có trong `Slug URL` của thuật ngữ «Dự án»,
  thuật ngữ «Trang dự án» có nhãn · code · slug · định nghĩa · _Avoid_; `routes.md` có dòng route mới; thước slug URL xanh.
- AC-10 (cross-layer): Given `pipeline/sync-cloud.mjs`, When chạy chế độ chạy thử và bộ soát rò, Then `project_public_profiles`
  nằm trong `FILL`, ô chữ đi qua bộ che tên nguồn; DA13 không thêm `project_links`, `s08_project_links` hay bảng `stg_*` nào vào `FILL` (các bảng nối
  thuộc DN4); cấy một
  cột mang tên nguồn thì bộ soát đỏ; có tệp DDL catch-up và `ap.md` đủ năm thứ (lệnh áp, số chạy thử, sao lưu, cách lùi, lệnh kiểm).
- AC-11 (cross-layer): Given tin có tên dự án trên thẻ và Trang tin (CG7 AC-11), When dự án có dòng hồ sơ, Then tên dự án là liên
  kết tới trang dự án; dự án không có dòng hồ sơ thì giữ chữ thường như trước.
- AC-12 (cross-layer): Given bản chép DB máy thu trên M5 (READ ONLY) và (sau gộp, áp DDL, triển khai) cloud, When đếm, Then số dòng
  hồ sơ bằng câu đếm độc lập `probes/dem-du-an-dat.sql` (lệch 0) và bằng đích chốt ở Hỏi-2 (Rộng 417 hay Chặt 101, đo 04/12, ±5%
  do dữ liệu trôi), số dự án theo từng nguồn của vế (a) khớp Coverage; với mọi dự án, tổng tin trên trang bằng
  `probes/dem-tin-du-an.sql` (lệch 0). Cả hai câu đếm tự viết bộ lọc công khai và đường gắn tin từ đặc tả (bảng gắn gốc
  `offer_project`, `offer_building`, `offer_unit`), không đọc view của hàng, view 148 hay lib của app.

## Câu hỏi ở Cổng Phạm vi

- Hỏi-1 (khó đảo, DDL cloud): view hồ sơ công khai + sync-cloud + DDL cloud (đủ chín trường) hay lát 1 chỉ dữ liệu đã có trên cloud
  (tên, phường, toà, tin)? Khuyến nghị: view hồ sơ.
- Hỏi-2: thẻ luật S06 có tính là nguồn danh mục của tiêu chí? Khuyến nghị: có (Rộng, 417 trang, 335 có tin).
- Hỏi-3: tiêu chí tính trong view của DA13 thay cho bảng độ đủ hồ sơ của DA20 (chưa có). Khuyến nghị: đồng ý.
- Hỏi-4: slug `projects`. Khuyến nghị: đồng ý.
- Hỏi-5: giá CĐT S16 chưa lên Invest ở hàng này. Khuyến nghị: đồng ý.
- Hỏi-6: luật huy hiệu của AC-3. Khuyến nghị: đồng ý.

## Coverage

Quét theo khuôn ma trận kiểm thử (`morphological-scan`, preset test-matrix). Số trong ô đếm 04/12 trên DB máy thu, chỉ đọc.
Đối chiếu ngành: trang dự án kèm giá chủ đầu tư, quỹ căn, tin rao thứ cấp là mẫu trang «new development» [NGÀNH: Zillow New
Construction, PropertyGuru project page].

| Trục | Giá trị và số | Ai đọc đầu ra | AC |
|---|---|---|---|
| Vế (a) | S08 thẻ luật 154 nút · S09 thẻ luật 14 · S09 `noi-tay` 2 · S09 `ung-vien` 170 (loại) · S08 riêng 2 · S06 thẻ luật 334 | View | AC-1, AC-12 |
| Vế (b) | có xã · không xã (55 dự án qua (a)) | View | AC-1 |
| Vế (c) | chỉ tin · chỉ quỹ · cả hai · không gì (12) | View | AC-1 |
| Trường | chủ đầu tư 58 (90 có chữ, 32 là «KHÁC») · pháp lý 78 · quy mô 62 · tiến độ 24 · giá CĐT 91 · quỹ 91 · toà 15 (trên 417) | Khối Thông tin, ô số | AC-2, AC-4 |
| Bản chụp | cũ · mới · thiếu giá · quỹ cả S08 lẫn S09 (2 dự án) | View | AC-2 |
| Huy hiệu | Đang mở bán · Đã bàn giao · không · chữ lạ (tiến độ có 9 giá trị) | Đầu trang | AC-3 |
| URL | đạt · không đạt · phân khu · slug lạ · thị trường sai | Trình duyệt | AC-5 |
| Tin | mức gắn du_an · phan_khu · toa · can × Bán, Thuê × S02/S08 (loại) × trang 1, 2 | Khối Tin | AC-6, AC-12 |
| Màn | trang dự án · 404 · thẻ tin · Trang tin | Nhà đầu tư | AC-4, AC-5, AC-11 |
| Trạng thái vùng | tải · đủ · thiếu CĐT · không toà · trống · lỗi · 390 px · tối | Nhà đầu tư | AC-8 |
| Nơi chạy | lược đồ tạm · bản chép M5 · cloud | Trang, sync | AC-10, AC-12 |
| Ranh giới | HTML · dữ liệu trình duyệt · sync · bảng thô | Không ai | AC-7, AC-10 |

Ô bỏ, ngoài phạm vi: dự án con (0 nút có cha), quỹ S10 (0 nút) — giữ trong câu gom, không ca dữ liệu thật; «Sắp mở bán» (không
nguồn). `[GIẢ ĐỊNH]` không có dòng nào.

## Đường đo

- Ô trên màn: số trang dự án mở được trên Invest. Trước 0; sau theo Hỏi-2: 417 (Rộng) hay 101 (Chặt), đếm 04/12. Lệnh đo:
  `probes/dem-du-an-dat.sql` (viết lại ba vế từ đặc tả, không gọi view) trên bản chép M5 trước gộp; trên cloud sau gộp, áp DDL,
  triển khai (đọc bảng chỉ đọc qua Management API và mở trang thật không đăng nhập).
- Ô thứ hai: tổng tin trên trang dự án = `probes/dem-tin-du-an.sql` cho từng dự án (câu đếm tự viết từ đặc tả, xem AC-12).
- Nửa cloud của AC-12 chạy SAU gộp và áp DDL: khai `status: not-run` trong evals; số ghi vào hồ sơ áp cạnh số chạy thử.

## Out of scope

- Trang danh sách dự án (`/projects` không slug) và tìm kiếm dự án; bộ lọc «Dự án» trên trang Bán.
- Thuộc tính từ S07, S10–S16 và nguồn nhà nước (chờ DA3, DA15, DAZ3); độ đủ hồ sơ bảy nhóm và mức M0–M5 (DA20); dự án con.
- Giá CĐT, quỹ căn S08 thành tin sơ cấp hay vào thước giá (DA17, mục 39 Hỏi-3 giữ nguyên).
- Bản đồ, ảnh, mô tả, tiện ích, tải tài liệu (mục 46 QĐ9/10); điểm dự án (DA16).
- data-api; mở chỉ mục tìm kiếm (`noindex` giữ); sửa luật nối dự án hay thẻ luật.

## Notes

- Tệp ngoài vùng hàng mà hàng phải chạm (xin `hang vung`): `db/migrations/<số>_project_public_profiles.sql`,
  `pipeline/sync-cloud.mjs`, `pipeline/mappings.yaml`, `docs/ops/cloud-schema-catchup-*-trang-du-an.sql`,
  `app/src/lib/projects-public.ts` (mới), `app/src/lib/offers-filters.ts` + `app/src/lib/offers-public.ts` (một điều kiện lọc theo
  dự án, AC-6), `app/src/components/listing/offer-card.tsx` + `offer-body.tsx` (liên kết AC-11), `app/src/components/project/**`
  (mới; thêm glob vào `design.surface_globs`), `scripts/quet-ten-nguon-html.mjs`, `CONTEXT.md`, `.claude/skills/onehub-ui/routes.md`,
  `_acceptance/config.yaml` (khoá executor).
- Đường nền chưa chạy: cần khoá s4 trên Mac mini hoặc phiên soát M5.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-06:
  - Ngoài-3: Ô quỹ căn có thể ghi số căn chủ đầu tư còn bằng tổng quỹ (342 / 342); soát khi nạp bản chụp quỹ căn mới.
  - Ngoài-4: Trang có thể cùng lúc hiện huy hiệu «Đang mở bán» và ô «Tình trạng: Chưa có thông tin», vì chữ tiến độ của nguồn không lên cloud.
  - Ngoài-5: Quy mô dạng «12.5 m²» còn dấu chấm thay vì «12,5 m²»; hôm nay 0/62 dự án có dạng này, sửa khi chạm lại tệp.
