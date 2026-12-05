---
schema_version: 1
feature: Bản chiếu Danh bạ lên cloud gồm toà, trục, căn, bảng nối dự án và thuộc tính dự án đã phân xử, không mang tên nguồn thật, và trang Danh bạ trên Ops đọc được trên cloud
slug: danh-ba-len-cloud
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [ui, cli, db]
status: approved
approved_by: Mạnh
approved_at: 2026-12-05
design_doc: _acceptance/danh-ba-len-cloud/design.md
---

# Acceptance Contract: danh-ba-len-cloud

## Context

Hàng DN4 (`docs/plan/lo-trinh.json`), mốc MS5b (14/12). Trang `/ops/registry` trên cloud hôm nay chỉ vẽ màn «chỉ ở máy thu» vì cloud
thiếu toà, trục, căn, bí danh và bảng nối dự án. Đếm 04/12 trên DB máy thu, chỉ đọc (`design.md` §2): 912 toà, 3.471 trục, 96.510 căn,
104.213 bí danh vật thể, 747 + 150 + 0 dòng nối, 6 thẻ luật sẽ lên; 25 toà L4 (15.187 căn) và 97.580 bí danh người ở lại. T3 vì chạm
`pipeline/sync-cloud.mjs`, `db/migrations/**` và DDL cloud; DDL và ghi cloud cần lời riêng của Mạnh. Viết mã sau khi HT10 và DA15 vào
`main`. Thiết kế: `design_doc`.

## Criteria

- AC-1 (cross-layer): Given lược đồ cấy của lượt có đủ mọi ô của bảng phủ ca (toà thường, toà L4 có căn nhà riêng, toà có cả căn hộ và nhà
  riêng, trục, căn active, căn merged, bí danh `bld`/`stk`/`unt`/`node`, bí danh `pty_` bốn loại, nối S06/S08/S09 `noi` và `chua_noi`,
  thẻ luật), When chạy `syncOnce` với cloud giả ghi lại câu SQL, Then `FILL` chứa tám bảng danh bạ và ba bảng chiếu; payload có mọi dòng
  của ô thường; toà L4 cùng căn, trục, bí danh của nó không có trong `buildings`, `units`, `stacks`, `registry_aliases`, `toa_nut_vung`,
  `registry_buildings`; 0 bí danh `pty_`; toà có cả căn hộ lẫn nhà riêng bị lọc như L4 (theo Hỏi-6); tám bảng và `registry_buildings` đọc L4 từ đúng một view `v_toa_l4`;
  cloud giả có sẵn dòng của toà L4 trong `registry_buildings`, `buildings`, `units` trước lượt thì sau lượt còn 0 dòng ấy, kể cả toà
  thành L4 giữa hai lượt tăng dần (lượt hai gỡ).
- AC-2 (cross-layer): Given token tên nguồn đọc từ `source_registry` của lượt cấy vào `registry_aliases.value`, `project_links.ly_do`,
  `project_link_rules.can_cu` và một giá trị của `project_attributes`, When sync, Then payload mang mã `S0x`, không chứa token nào; tắt che
  thì lượt dừng ở pha soát, nêu `<bảng>.<cột>`, và cloud giả không nhận câu stage nào.
- AC-3: Given cloud giả có bảng `stg_*`, `field_assertions`, `source_registry`, `offer_project` hay một `v_*` mang dòng, When chạy bộ soát
  rò, Then mỗi bảng có dòng ra một vi phạm nêu tên bảng và số dòng, bảng vắng hay rỗng không ra; `leakGate` không nới so với `main`.
- AC-4 (cross-layer): Given lược đồ cấy, When đọc ba bảng chiếu trong payload, Then `toa_nut_vung` bằng `v_toa_nut_vung` trừ L4 (cột và
  dòng); `registry_catalog_counts` cho mỗi nút và mỗi nguồn danh mục bằng câu đếm thẳng viết lại từ đặc tả, chỉ có `node_id`, mã nguồn,
  số đếm, ngày — không cột nào của dòng thô nguồn.
- AC-5 (cross-layer): Given `v_project_attributes` của DA15 trên lược đồ cấy (dự án có phát biểu Complex, phân khu có phát biểu Subdivision,
  phát biểu đã rút, nút nghỉ), When sync, Then `project_attributes` trong payload bằng view (cột và dòng); không cột `evidence`, URL hay mã
  phát biểu thô; `field_assertions` không vào payload.
- AC-6 (cross-layer): Given app chạy với `VERCEL=1` trên lược đồ giống cloud (có bảng chiếu, không `stg_*`, không view máy thu), When mở
  `/ops/registry` và `/ops/registry/<nodeId>` của một dự án có toà, trục, căn, Then trang vẽ cây dự án → toà với số căn, số đã xác nhận,
  số có tin, lưới toà và quỹ căn như ở máy thu; số nút dự án và phân khu trên cây bằng đếm `asset_nodes` trừ nút nghỉ; không còn màn «chỉ ở máy thu»; ô danh mục đọc `registry_catalog_counts`; nút mở trang
  gốc không có; vùng trống, đang tải, lỗi giữ trạng thái có sẵn.
- AC-7: Given hai trang ở AC-6, When đọc HTML và dữ liệu gửi xuống trình duyệt, Then không có tên nguồn thật, tên miền nguồn, URL bài gốc;
  cấy một tên nguồn vào bí danh toà thì thước quét đỏ nêu trang.
- AC-8: Given tệp `docs/ops/cloud-schema-catchup-*-danh-ba.sql`, When áp hai lần liền lên lược đồ trống của lượt, Then không lỗi; cột và
  kiểu của 11 bảng bằng cột payload đọc từ máy thu; không FK; có `REVOKE` cho `anon`, `authenticated`; tệp không tạo quan hệ nào khác;
  `ap.md` có năm mục có tên: lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau.
- AC-9: Given bản chép DB máy thu trên M5 (chỉ đọc), When chạy lượt khô của sync (mọi đường cloud trỏ 127.0.0.1:1), Then số dòng mỗi bảng
  trong payload bằng câu đếm độc lập `probes/dem-danh-ba.sql` (lệch 0), số L4 bỏ ra bằng đếm thẳng (04/12: 25 toà, 15.187 căn, 15.237 bí
  danh), soát tên nguồn 0 vi phạm; lượt tăng dần thứ hai (không đổi dữ liệu) gửi 0 dòng cho tám bảng.
- AC-10 (cross-layer): Given cloud sau gộp, áp DDL và một lượt sync, When đếm hai phía và mở `/ops/registry` thật bằng tài khoản ops, Then
  số dòng 11 bảng trên cloud bằng máy thu cùng giờ (lệch 0 hay chỉ do dòng mới giữa hai lần đếm, in cả hai), 0 toà L4, 0 bảng `stg_*` có
  dòng; số nút dự án, phân khu trên cây trang cloud bằng `asset_nodes` trừ nút nghỉ (04/12: 660, 82; in hai số); số căn của một dự
  án đếm tay khớp.

## Câu hỏi ở Cổng Phạm vi

- Hỏi-1 (khó đảo, DDL và ghi cloud): tạo 11 bảng mới trên cloud và ghi danh bạ lên đó, chạy sau gộp với lời riêng của anh lúc áp.
  Khuyến nghị: duyệt phạm vi.
- Hỏi-2: tin sơ cấp (DA17) ra ngoài DN4 như lộ trình đặt lại 15/11. Khuyến nghị: cắt.
- Hỏi-3: ô đếm từ danh mục thô (danh mục S08 đã nạp, dự án mới S09, quỹ căn S09) trên cloud — chiếu số đếm theo nút, hay để «chỉ ở máy
  thu». Khuyến nghị: chiếu số đếm (thông tin dự án công khai từ 08/11, mục 38; không dòng thô).
- Hỏi-4: lọc 25 toà L4 khỏi `registry_buildings` đang có trên cloud từ VT1. Khuyến nghị: lọc (0 tin gắn vào 25 toà ấy).
- Hỏi-5 (khó đảo, chi tiết của Hỏi-1): nhóm nội dung lên cloud gồm cả phần ngoài thông tin chủ đầu tư công bố (mục 38), chỉ hiện ở
  `/ops/**`: 29 tên toà đọc từ tin S03, 341 mã dự án S06 và 349 dòng nối S06 (luật 6: nội dung bài gốc lên cloud cho vai ops), và tên
  người duyệt thẻ luật (`decided_by`, 1 người). Khuyến nghị: duyệt cả nhóm, chỉ hiện ở `/ops/**`.
- Hỏi-6 (khó đảo): định nghĩa toà L4 cho bộ lọc — rộng (toà có ít nhất một căn nhà riêng, đúng chữ L4) hay hẹp (nhà riêng và không căn
  hộ). Đếm 04/12: cả hai ra 25 toà, 15.187 căn; 0 toà hỗn hợp. Khuyến nghị: rộng.

## Coverage

Quét theo khuôn ma trận kiểm thử (`morphological-scan`, preset test-matrix). Số trong ô đếm 04/12 trên DB máy thu, chỉ đọc.

| Trục | Giá trị và số | Ai đọc đầu ra | AC |
|---|---|---|---|
| Bảng | 8 bảng danh bạ · 3 bảng chiếu · `registry_buildings` · bảng cấm (mọi `stg_*`, `field_assertions`, `source_registry`, `offer_project`, `v_*`) | sync, bộ soát | AC-1, AC-3, AC-4, AC-5 |
| Lọc vật | toà thường 912 · toà L4 25 (15.187 căn) · toà có cả căn hộ 0 · L4 có sẵn trên cloud 25 · thành L4 giữa hai lượt · căn merged 2 · bí danh vật thể 104.213 · bí danh người 97.580 | sync | AC-1, AC-9 |
| Nhóm nội dung | danh mục S08/S09/S16 (bí danh 119.080) · tin rao S03/S06 (bí danh 370, nối 349) · tên người duyệt 1 | Hỏi-1 | AC-1 |
| Tên nguồn | mã `S0x` trong `source` · tên trong `value` · chữ `ly_do`/`can_cu` · giá trị thuộc tính (đếm hôm nay 0 mọi ô) | bộ che, bộ soát | AC-2, AC-7 |
| Thuộc tính dự án | Complex · Subdivision · đã rút · nút nghỉ 7 | Trang dự án Ops | AC-5 |
| Danh mục thô | S08 đã nạp 732 · S09 dự án mới · quỹ S09 | Ô danh mục | AC-4, AC-6 |
| Màn | cây danh bạ · trang dự án · trống · tải · lỗi | Đội vận hành | AC-6, AC-7 |
| Nơi chạy | lược đồ cấy · bản chép M5 · cloud | sync, trang | AC-1–AC-9, AC-10 |
| Nhịp | lượt đầu chép cả bảng · lượt tăng dần (HT10) | sync | AC-9 |
| DDL | áp lần một · áp lần hai · lùi | Người áp | AC-8 |

Ô bỏ, ngoài phạm vi: bí danh người (hàng danh bạ người riêng); tin sơ cấp (Hỏi-2); `s10_project_links` có dòng (0 dòng hôm nay — giữ
trong câu đếm, không ca dữ liệu thật). `[GIẢ ĐỊNH]` không có dòng nào.

## Đường đo

- Ô trên màn: số dự án đọc được trên `/ops/registry` cloud. Trước 0 (màn «chỉ ở máy thu»); sau 660 dự án + 82 phân khu (đếm 04/12).
  Lệnh đo: E7 (hàm đọc chế độ cloud trên fixture) trước gộp; E11 sau gộp, áp DDL, triển khai, mở trang thật đăng nhập ops.
- Ô thứ hai: toà · trục · căn trên cloud 0 · 0 · 0 → 912 · 3.471 · 96.510; toà L4 trên cloud 25 → 0. Lệnh đo: `probes/dem-danh-ba.sql`
  hai phía (E10 bản chép M5 trước gộp, E11 cloud sau áp).
- Nửa cloud (E11) chạy SAU gộp và áp DDL: khai `status: not-run` trong evals; số ghi vào `ap.md` cạnh số chạy thử.

## Out of scope

- Tin sơ cấp từ quỹ căn chủ đầu tư (DA17) và lưới căn đầy đủ (DN3).
- Màn «Hồ sơ đối chiếu trường × nguồn» (DN2), độ đủ hồ sơ (DA20), tách 25 «toà» khu thấp tầng (DA12).
- `project_public_profiles` và trang dự án Invest (DA13); data-api đọc danh bạ trên cloud.
- Danh bạ người (`pty_`), phát biểu thô `field_assertions`, bảng `stg_*` nguyên bảng.
- Sửa luật nối dự án, thẻ luật hay bộ phân xử thuộc tính.

## Notes

- Tệp ngoài vùng hàng mà hàng phải chạm (xin `hang vung` khi S3 mở): `db/migrations/<số>_v_toa_l4.sql`, `pipeline/sync-cloud.mjs`
  (+ test mới), `docs/ops/cloud-schema-catchup-*-danh-ba.sql`, `app/src/lib/ops/registry/**`, `app/src/components/ops/registry/**`,
  `scripts/quet-ten-nguon-html.mjs`, `_acceptance/config.yaml` (khoá executor `dn4_*`).
- Thứ tự: S3 mở sau khi HT10 (`pipeline/sync-cloud.mjs`) và DA15 (`v_project_attributes`) vào `main`; số migration xin GS lúc đó.
- Đường cắt với DA13: `design.md` §3. P1 đã đổi AC-10/E14 của DA13 sang đo «DA13 không thêm vào FILL» (04/12); DN4 không sửa eval của DA13.
- Đường nền (phiên soát M5, `soat-m5 ket-qua`): lượt `58379d0d6-20261205T041802`, sha `58379d0d6101709d4c12deeb17a3fb1c5a07a3d9`,
  main nhân bản `f181dc3ed`, bắt đầu 2026-12-05T04:18:02+0700, kết thúc 2026-12-05T04:41:29+0700. app xanh (1375/1420, 0 đỏ,
  11 bỏ qua, 239 giây) · pipeline xanh (1320/1416, 0 đỏ, 34 bỏ qua, 589 giây) · agent xanh (421/432, 0 đỏ, 1 bỏ qua) · data-api
  xanh · scripts ĐỎ một ca: `scripts/chep-db-sang-m5.test.mjs` (798/826, 18 bỏ qua). Nhánh chỉ đổi `_acceptance/danh-ba-len-cloud/**`,
  nên ca đỏ có từ `main`, không do DN4: `scripts/chep-db-sang-m5.mjs` gọi `os.userInfo()` lúc nạp, container ci-test-local chạy uid
  không có dòng passwd nên cả tệp test sập lúc nạp. Ghi là nền đỏ có tên; hết khi HT58 (`chep-db-m5-nap-khong-can-passwd`) vào main.
