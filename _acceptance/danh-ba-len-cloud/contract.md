---
schema_version: 1
feature: Bản chiếu Danh bạ lên cloud — lát đầu là danh bạ dự án (/v1/projects) và phần /v1/properties cần, để đối tác tìm dự án rồi tra toà và căn theo mã nhà trên vnre.io
slug: danh-ba-len-cloud
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [api, cli, db]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-16
design_doc: docs/superpowers/specs/2026-12-16-danh-ba-len-cloud-design.md
---

# Acceptance Contract: danh-ba-len-cloud

## Context

Đo bằng khoá API thật cấp 16/12: `/v1/properties` trên `vnre.io` trả 503 `DIRECTORY_UNAVAILABLE`, vì route đòi `buildings`, `units`,
`registry_aliases`, `field_assertions`, `asset_nodes` mà cloud chỉ có `asset_nodes` và bảng chiếu `registry_buildings`. Ba bảng gốc
`registry_aliases`, `field_assertions`, `offer_building` bị leakGate cấm trên cloud (VT1 AC-6) và luật ấy giữ nguyên. Lát này dựng
bảng chiếu theo khuôn VT1 (máy thu là VIEW, cloud là BẢNG) và đổi route đọc bảng chiếu ở mọi nơi. Theo lời sửa của Mạnh ở Cổng Phạm vi
(16/12), lát này thêm đường `/v1/projects` đọc `asset_nodes` và `project_public_profiles` đã có trên cloud (DA13 áp 11/12), để đối tác
tìm được dự án trước khi tra toà, căn. DDL cloud, lượt sync thật đầu và
deploy là lời riêng của Mạnh lúc áp (`ap.md`). Thiết kế: `design_doc`.

## Bảng phủ ca (đếm 16/12 trên DB máy thu `oneinvest`, chỉ đọc)

| Ô | Số đếm | Ai đọc đầu ra này phía sau | AC |
|---|---|---|---|
| Dự án trong danh bạ | 660 nút dự án, 82 phân khu; 0 tên trùng | đối tác qua `/v1/projects` | AC-11 |
| Dự án có hồ sơ công khai (DA13) | 417, đã trên cloud; có chủ đầu tư 58, pháp lý 78, quy mô 62, giá chủ đầu tư 91, quỹ căn 91 | đối tác (trường hồ sơ) | AC-11 |
| Dự án có toà ngoài L4 | 162; trong đó có hồ sơ 15, không hồ sơ 147 | đối tác (tìm dự án → toà) | AC-11, AC-12 |
| Dự án lên `/v1/projects` | 564 = 417 có hồ sơ ∪ 147 chỉ có toà | đối tác | AC-11 |
| Toà active | 938 (VN-HN 640, VN-SG 194, VN-66 80, tỉnh khác 24) | API `/v1/properties` | AC-1, AC-5 |
| Toà vi phạm L4 (chứa căn nguồn khai thấp tầng) | 25 toà, 15.187 căn; 0 tin gắn | không ai — ở lại máy thu tới DA12 | AC-8 |
| Toà lên cloud sau lọc L4 | 913; 865 nằm dưới dự án (162 dự án), 48 không dưới dự án | đối tác qua `?project=` và `/<UPI>` | AC-1, AC-10 |
| Dự án Invest bớt toà khi lọc L4 | 4 dự án bớt một phần toà, 0 dự án mất hết | trang dự án Invest (`projects-public.ts`) — chỉ liệt tên toà | ngoài phạm vi eval, sổ `revisit` |
| Toà đổi nút vùng khi theo phân khu hiệu lực | 173/938 | đối tác (`complexName`, `subdivisionName`) | AC-6 |
| Căn active · gộp | 325.577 · 2 | API tra căn | AC-1 |
| Căn lên cloud (ngoài toà L4) | 310.390 + 2 gộp | API `/lookup`, `/<UPI>/units/<unitKey>` | AC-1, AC-7 |
| Căn theo nguồn mã | chỉ S09 213.879 · S09+S16 78.708 · chỉ S16 31.210 · có S08 1.780 | Hỏi-1 | AC-1, AC-7 |
| Căn có thuộc tính (ngoài L4) | 70.073, 100 % từ S16 | đối tác (diện tích, phòng ngủ, WC, loại) | AC-1, Hỏi-1 |
| Mã nguồn sống (mọi vật thể) | 424.324; mã căn trùng số trong cùng toà: 0 | chặn `SOURCE_CODE_NOT_ACCEPTED`, tra theo mã căn | AC-7 |
| Bí danh người trong `registry_aliases` | 65.925 (`sdt`, `tai_khoan_nguon`) | không ai — không lên cloud | AC-2, AC-3 |
| Tin đang rao gắn toà | `offer_building` 5.442 / 151 toà (luật PB6 đã ký) · `offer_registry_link` 5.445 — không dùng | đối tác (`activeListingCount`) | AC-9 |
| Toà `merged` | 0 | ngoài phạm vi, vì 0 dòng | — |
| Danh bạ trên cloud hôm nay | `registry_buildings` 938, không `registry_units`, không bảng mã | đường đo | AC-10 |

## Criteria

- AC-1 (bảng chiếu máy thu): Given DB máy thu sau migration của hàng, When đếm ba view `registry_buildings`, `registry_units`,
  `registry_code_hashes`, Then số dòng bằng đúng số tính từ bảng gốc theo cùng luật (toà active ngoài L4; căn active ngoài toà L4
  cộng căn gộp; mã nguồn sống của vật thể còn trong bản chiếu), và thuộc tính căn trong `registry_units` bằng luật thắng của route
  hiện nay (bậc bằng chứng, rồi mới nhất) trên mẫu ≥ 200 căn rút từ DB thật.
- AC-2 (không chữ rõ mã, không tên nguồn): Given ba bảng chiếu, When soát cột và giá trị trước khi gửi, Then không cột nào mang mã
  nguồn ở chữ rõ, không cột ngoài danh sách cho phép của bảng chiếu; trên bản chép DB máy thu, 0 giá trị text nào của các view trùng một mã
  nguồn sống (so 424.324 mã đã chuẩn hoá); cấy tên nguồn thật vào `building_name` của một dòng → bộ soát
  cửa ra đỏ và lượt dừng trước khi tráo; cấy một mã nguồn sống vào `building_name` → lượt dừng trước khi
  tráo; cấy một cột mới mang chữ mã → kiểm cột đỏ.
- AC-3 (sync-cloud): Given `sync-cloud` với cloud giả, When chạy một lượt, Then hai bảng mới chép trọn như bảng FILL; cloud chưa có
  bảng thì lượt bỏ qua đúng bảng ấy kèm một dòng (BANG_TUY_CHON) và các bảng khác chép như cũ; leakGate vẫn đỏ khi
  `registry_aliases`, `field_assertions`, `offer_building` hay một bảng `stg_*` có dòng trên cloud.
- AC-4 (DDL cloud): Given tệp `docs/ops/cloud-schema-catchup-2026-12-16-danh-ba-api.sql` và tệp grant `sync_swap`, When áp hai lần
  lên DB thử dựng như cloud, Then lần hai không lỗi, cột khớp đúng cột view máy thu, `anon`/`authenticated` không đọc được, có chỉ
  mục cho mọi câu route dùng.
- AC-5 (route đọc bảng chiếu): Given DB thử CHỈ có bảng chiếu cùng `asset_nodes`, `areas` (không `buildings`,
  `units`, `registry_aliases`, `field_assertions`, `offer_building`), When gọi `/v1/properties?project=`, `/lookup`, `/<UPI>`,
  `/<UPI>/units/<unitKey>`, Then cả bốn trả 200 đúng khoá của tệp hợp đồng `data-api/src/contract/property.ts`; thiếu một bảng chiếu
  → 503 `DIRECTORY_UNAVAILABLE` như cũ; bộ test PB6 (`properties.test.ts`, `dong-ba-route.test.ts`) vẫn xanh.
- AC-6 (đúng dữ liệu): Given DB máy thu thật (bản chép), When gọi route mới cho mẫu ≥ 50 toà và ≥ 200 căn, Then mỗi trường bằng đầu ra
  của route PB6 cũ (bản `origin/main`, đọc bảng gốc) trên cùng mẫu; chỉ được lệch ở danh sách khai trước: nút vùng của 173 toà
  (theo `v_toa_nut_vung`) và 25 toà L4 vắng; mọi lệch khác in tên trường và chặn.
- AC-7 (mã nguồn qua băm): Given DB thử chỉ có bảng chiếu, When gọi với `project`, `building` hay `unitNumber` trùng một mã nguồn
  sống, Then 400 `SOURCE_CODE_NOT_ACCEPTED`; tên dự án, tên toà và mã căn khách nhập thường thì không 400; `/lookup` tìm đúng căn
  theo phần số căn qua băm có khoá (HMAC, khoá ở biến môi trường, theo Hỏi-1); 0 cột bảng chiếu chứa mã ở chữ rõ.
- AC-8 (luật L4): Given cấy một toà chứa căn nguồn khai thấp tầng vào DB thử, When đọc view và chạy soát trước khi gửi, Then toà và
  căn của nó vắng trong `registry_buildings`, `registry_units`; route trả 404 cho UPI của nó; cấy thẳng dòng ấy vào bảng chiếu thì
  soát L4 của sync đỏ.
- AC-9 (số tin theo toà): Given view chiếu `registry_building_listing_counts` (khoá toà, số đếm — luật PB6 đã ký: tin `active` gắn toà qua
  `offer_building`, `muc = toa`, `status = gan`), When route dựng `activeListingCount` trên DB chỉ có bảng chiếu, Then số bằng số
  tính từ `offer_building` trên cùng fixture; tin không đang rao, tin gắn mức dự án không được đếm; view không có cột `offer_id`.
- AC-11 (danh bạ dự án): Given DB thử chỉ có bảng chiếu cùng `asset_nodes`, `areas`, `project_public_profiles`, When gọi
  `/v1/projects?q=<tên>` (gập dấu, hoa thường, gồm bí danh để tìm), `/v1/projects?limit&offset` và `/v1/projects/<mã dự án>`, Then trả
  đúng tập dự án có hồ sơ công khai hoặc có toà trong bản chiếu (564 trên DB máy thu 16/12), mỗi dự án mang tên, phường, các trường hồ
  sơ (null khi không có hồ sơ) và số toà; không trả bí danh, `meta`, nguồn hay `eligibility_basis`; mã nguồn làm đầu vào → 400
  `SOURCE_CODE_NOT_ACCEPTED`; dự án ngoài tập → 404.
- AC-12 (dự án khớp toà): Given cùng DB, When so mỗi dự án của `/v1/projects` với `/v1/properties?project=<mã>`, Then `buildingCount`
  bằng `meta.total` của `/v1/properties` cho cùng dự án ở mọi dự án trong tập, và mọi dự án có toà đều tìm được qua `/v1/projects`.
- AC-10 (hồ sơ áp và đường đo, judgment): Given `ap.md`, When người ký đọc, Then có đủ năm thứ (lệnh áp, số chạy thử, sao lưu
  trước, cách lùi, lệnh kiểm sau) cho DDL cloud, lượt sync đầu và deploy; và lệnh đo `pipeline/scripts/do-danh-ba-cloud.mjs` chạy
  được trên data-api máy thu, in số dự án, số toà, số căn trên cloud và mã HTTP của bốn lời gọi mẫu (tìm dự án, toà theo dự án, một toà, tra căn).

## Coverage

Trục (liệt kê tay từ bảng phủ ca, không gọi skill quét — sổ `bỏ coverage-scan`):
- Đối tượng: dự án (AC-11, AC-12) · toà · căn · mã nguồn · thuộc tính căn · số tin theo toà · nút vùng → AC-1, AC-6, AC-7, AC-9.
- Chặng: view máy thu → soát trước khi gửi → sync → DDL cloud → route → lời gọi trên vnre.io → AC-1, AC-2/AC-8, AC-3, AC-4, AC-5,
  AC-10.
- Ca: bình thường · bảng chiếu vắng · cấy tên nguồn thật · cấy cột mã chữ rõ · cấy toà L4 · mã nguồn làm đầu vào · căn gộp → AC-5,
  AC-2, AC-8, AC-7, AC-1.
- Nguồn: S09 · S16 · S08 · S03 (tên toà) → AC-1, AC-6, Hỏi-1.
- `[CE chưa kiểm chứng]` toà gộp: 0 dòng hôm nay nên không có ca.

## Đường đo

| Thước (ô cơ hội) | Số từ đâu | AC bảo đảm |
|---|---|---|
| `/v1/projects` trên vnre.io: chưa có đường → 200, 564 dự án | cùng lệnh đo, đếm `meta.total` | AC-10, AC-11 |
| `/v1/properties` trên vnre.io: 503 → 200 | `pipeline/scripts/do-danh-ba-cloud.mjs` gọi ba đường bằng khoá thật sau lượt áp | AC-10, AC-5 |
| Số mã nhà trả về: toà 0 → 913, căn tra được 0 → 310.390 | cùng lệnh, đếm bảng chiếu trên cloud | AC-10, AC-1 |
| Cấy tên nguồn thật → bộ soát đỏ | test sync | AC-2 |
| 0 bảng `stg_*` có dòng trên cloud | leakGate | AC-3 |
| Toà L4 không lên cloud | soát L4 + view | AC-8 |
| Trang Danh bạ trên cloud; phát biểu Subdivision, Complex | tách lát sau (Hỏi-2) | — |

## Out of scope

- Trang Danh bạ trên Ops cloud (`app/src/app/ops/registry`), phát biểu thuộc tính dự án (DA15), trục, tin sơ cấp S08 (DA17) — lát
  sau (Hỏi-2).
- Đẩy bảng gốc `buildings`, `units`, `registry_aliases`, `field_assertions`, `offer_building` lên cloud; nới leakGate.
- Toà `merged` trên cloud (0 dòng); liệt kê căn trong một toà (PB6 Hỏi-2 giữ: chỉ tra).
- Chạy DDL cloud, lượt sync thật, deploy trong vòng này — mỗi việc lời riêng của Mạnh theo `ap.md`.

## Notes

- Hỏi-1 đổi số: chọn «S16 không lên cloud» thì AC-1 bỏ 31.210 căn chỉ S16 và mọi thuộc tính (căn tra được 294.367, có thuộc
  tính 0); chọn «mã căn S16 chữ rõ» thì AC-7 đổi phép kiểm 0 cột chữ rõ thành chỉ áp cho mã không phải căn; chọn «băm trơn» thì AC-7 bỏ vế khoá và E7 bỏ ca «băm
  không tính lại được khi thiếu khoá».
- Known limits — chọn ở Cổng Bằng chứng 2026-12-16:
  - Ngoài-1: Người chạy bản mẫu theo hướng dẫn khởi động nhanh gặp lỗi «danh bạ chưa sẵn sàng» ở phần tra dự án và toà; chú thích tệp cấu hình nói sai giá trị khoá phải đặt.
  - Ngoài-2: Một đoạn mã cũ về tên toà không còn dùng vẫn nằm trong kho công khai, và một bài kiểm tra mô tả nó như luật đang chạy.
  - Ngoài-3: Người thử bản mẫu đặt khoá danh bạ tuỳ ý thì tra căn luôn ra rỗng và việc chặn mã nguồn không chạy, không báo lỗi.
  - Ngoài-4: Chạy lại phép so với bản API đã ký sau khi gộp thì nó so bản mới với chính nó và luôn xanh.
  - Ngoài-5: Phép thử cố ý làm sai của phép so chỉ chứng minh bắt được một lệch cấy sẵn, chưa chứng minh bắt được lỗi thật của cách chọn tên toà.
  - Ngoài-6: Phép thử chặn toà thấp tầng ở lượt đồng bộ dùng dữ liệu dựng tay, nên cách nhận diện toà thấp tầng sai thì nó vẫn xanh.
  - Ngoài-7: Phép kiểm tốc độ tra cứu dùng câu hỏi chép tay; câu thật của API đổi thì tra cứu có thể chậm đi mà phép kiểm vẫn xanh.
  - Ngoài-8: Phép thử thay tên nguồn thật bằng mã chỉ kiểm mã có mặt đâu đó, chưa kiểm đúng ô tên toà đã được thay.
  - AC-6: Phép so với bản API đã ký lấy danh sách toà thấp tầng được phép vắng từ chính dữ liệu đang chấm; một toà thường bị nhận nhầm là thấp tầng sẽ trả «không thấy» mà phép so vẫn xanh.
  - AC-2: Bước soát trước khi đồng bộ và phép đếm mã nguồn bỏ sót mã dự án viết trần; trước lượt đồng bộ thật đầu tiên đếm một lần trên máy thu (hồ sơ áp bước 5), khác 0 thì không đồng bộ.
