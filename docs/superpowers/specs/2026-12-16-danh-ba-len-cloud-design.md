# DN4 danh bạ lên cloud — lát đầu: phần `/v1/properties` cần (thiết kế)

Hồ sơ: `_acceptance/danh-ba-len-cloud/` (T3). Hàng DN4 trong `docs/plan/lo-trinh.json`. Ngày 16/12.

## Vì sao bây giờ

Ngày 16/12 Mạnh cấp khoá API thật đầu tiên. Đo bằng khoá ấy, `/v1/properties` trên `vnre.io` trả 503
`DIRECTORY_UNAVAILABLE`: route đòi năm bảng `buildings`, `units`, `registry_aliases`, `field_assertions`, `asset_nodes`, mà cloud
chỉ có `asset_nodes` và bảng chiếu `registry_buildings` (938 mã). Mạnh trả lời «Cả 2»: đối tác đầu cần cả `/v1/listings` lẫn
`/v1/properties`. DN4 vào đường găng bàn giao API.

## Vướng chính: route đọc ba bảng mà luật cloud cấm

`registry_aliases`, `field_assertions`, `offer_building` nằm trong danh sách leakGate phải vắng hoặc 0 dòng trên cloud (VT1 AC-6,
`pipeline/sync-cloud.mjs` hàm `leakGate`). Lý do vẫn đúng: `registry_aliases` mang cả bí danh người (`sdt`, `tai_khoan_nguon`:
65.925 dòng S03, S05, S06), `field_assertions` mang bằng chứng nguồn (`evidence.nguon`, băm bản thu). Nên không đẩy bảng gốc.

## Lối chọn: máy thu là VIEW, cloud là BẢNG (tiền lệ VT1)

Cùng khuôn `registry_buildings`, `offer_registry_link` của VT1: máy thu dựng view chiếu chỉ mang đúng cột API cần, `sync-cloud`
chép trọn mỗi lượt thành bảng trên cloud. Route `/v1/properties` đọc **bảng chiếu ở mọi nơi** (máy thu đọc view, cloud đọc bảng):
một đường đọc, test trên máy thu chạy đúng đường cloud chạy.

| Bảng chiếu | Có sẵn? | Cột | Dòng (máy thu 16/12) |
|---|---|---|---|
| `registry_buildings` | có (VT1) — thêm lọc L4 (4 dự án Invest bớt một phần toà, 0 dự án mất hết) | khoá toà, UPI, nút vùng hiệu lực, tên toà, mã tỉnh, bậc | 938 → 913 |
| `registry_units` | mới | khoá căn, khoá toà, tầng, trạng thái, gộp vào, diện tích, phòng ngủ, WC, loại căn | 310.390 active + 2 gộp |
| `registry_code_hashes` | mới | băm mã nguồn (đủ mã) · khoá vật thể · khoá toà · băm phần số căn | 424.324 mã sống |
| `registry_building_listing_counts` | mới | khoá toà, số tin đang rao (luật PB6) | 151 |

- **Số tin đang rao theo toà** giữ luật PB6 đã ký (`offer_building`, mức toà, trạng thái gắn): thêm view chiếu
  `registry_building_listing_counts` chỉ gồm khoá toà và số đếm (151 dòng hôm nay), không mang `offer_id`.
- **Nút vùng hiệu lực**: `registry_buildings` dùng `v_toa_nut_vung` (phân khu hiệu lực, ROADMAP §3 DA36); route cũ đọc cột gốc. 173/938
  toà đổi nút — đây là sửa đúng theo DA36, không phải lệch.
- **Luật L4** (`docs/architecture/mo-hinh-danh-ba-du-an.md` §3.2): 25 «toà» chứa căn nguồn khai thấp tầng (10.787 căn `house`, tổng
  15.187 căn) không lên cloud. Lọc ngay ở view `registry_buildings` và `registry_units`; một phép soát trước khi gửi đỏ khi cấy được.
  0 tin gắn vào 25 toà này, nên trang Invest không mất tin.
- **Chặn mã nguồn làm đầu vào** (`SOURCE_CODE_NOT_ACCEPTED`) và **tra căn theo mã căn khách nhập** đi qua băm có khoá (HMAC-SHA256 của chữ
  đã chuẩn hoá: hoa, bỏ khoảng trắng hai đầu; khoá ở máy thu và biến môi trường data-api): cloud không giữ mã nguồn ở dạng đọc ngược
  được. Băm trơn thì dò ngược được bằng từ điển vì mã ngắn và cách chuẩn hoá nằm trên kho công khai.
- `503 DIRECTORY_UNAVAILABLE` đổi điều kiện: đủ ba bảng chiếu + `asset_nodes`, `areas`, `offer_registry_link`.

## Danh bạ dự án: `/v1/projects` (Mạnh sửa ở Cổng Phạm vi, 16/12)

Lát đầu chỉ có toà và căn thì đối tác phải biết sẵn mã hay tên dự án. Mạnh gõ «sửa: thêm danh bạ dự án (/v1/projects) vào lát đầu
DN4». Dữ liệu dự án đã nằm trên cloud: `asset_nodes` (660 dự án, 82 phân khu) và `project_public_profiles` (417 hồ sơ, DA13 áp 11/12).
Phần này chỉ là mã data-api cộng deploy, không thêm DDL cloud hay bảng sync.

- Đường: `GET /v1/projects?q=&limit=&offset=` (tìm theo tên và bí danh, gập dấu, hoa thường; liệt kê có trang) và `GET
  /v1/projects/:id` (một dự án theo mã nút).
- Tập dự án: 417 có hồ sơ công khai ∪ 147 chỉ có toà trong bản chiếu = 564 trên DB máy thu 16/12. 162 dự án có toà nhưng chỉ 15
  có hồ sơ; chỉ liệt kê dự án có hồ sơ thì 147 dự án có toà không tìm được.
- Trường trả: mã, tên, slug, phường, `buildingCount` (đếm từ `registry_buildings` qua nút vùng hiệu lực, cùng cách `/v1/properties`),
  và trường hồ sơ khi có (chủ đầu tư, pháp lý, quy mô, trạng thái, số phân khu, giá chủ đầu tư, quỹ căn kèm ngày). Không trả bí
  danh, `meta`, nguồn, `eligibility_basis`. Bí danh chỉ dùng để tìm.
- Mức đầy của hồ sơ thấp: chủ đầu tư 58/417, pháp lý 78, quy mô 62, giá chủ đầu tư 91. Đối tác thấy nhiều ô null — đó là dữ liệu
  thật hôm nay, không phải lỗi; tài liệu tra cứu ghi rõ.

## Hai câu chỉ Mạnh quyết (Hỏi trên thẻ)

- **Hỏi-1 — dữ liệu S16 lên cloud.** 100 % thuộc tính căn (70.073 căn ngoài toà L4) và 31.210 căn chỉ có mã S16 đến từ S16. Mạnh đã
  cho mở S16 qua API ở dạng tra từng căn (PB6 Hỏi-3, ký 27/11), nhưng PB6 ghi rõ đồng bộ cloud cần lời riêng, và ROADMAP §3 (Q-C,
  17/11) ghi «mã căn lấy bằng đăng nhập vẫn không lên cloud». Khuyến nghị: thuộc tính lên ở chữ rõ, mã căn S16 chỉ lên ở dạng băm có
  khoá (HMAC). Lối khác: băm trơn (rẻ hơn, dò ngược được 109.918 mã S16) · mã chữ rõ · S16 không lên (294.367 căn, 0 thuộc tính).
- **Hỏi-2 — lát đầu.** `/v1/projects` và phần `/v1/properties` cần. Trang Danh bạ trên Ops cloud, phát biểu thuộc tính dự án (DA15), trục, tin sơ
  cấp tách lát sau.

## Việc cần lời riêng của Mạnh lúc áp (không phải ở Cổng Phạm vi)

DDL cloud (tệp `docs/ops/cloud-schema-catchup-2026-12-16-danh-ba-api.sql` + grant `sync_swap`), lượt sync thật đầu, deploy data-api
(nếu route đổi chưa lên). Hồ sơ `_acceptance/danh-ba-len-cloud/ap.md` có đủ năm thứ: lệnh áp, số chạy thử, sao lưu trước, cách lùi,
lệnh kiểm sau.

## Vùng chạm

`db/migrations/173_danh_ba_len_cloud.sql` (view; số giám sát cấp 16/12) · `pipeline/sync-cloud.mjs` (FILL, BANG_TUY_CHON, cột cho phép, soát L4 —
giám sát phán 16/12: tệp thuộc DN4, PB40 chỉ chạy sync, không sửa mã) · test cạnh `sync-cloud` · `docs/ops/cloud-schema-catchup-2026-12-16-danh-ba-api.sql`
· `data-api/src/routes/properties.ts`, `data-api/src/routes/projects.ts` (mới), `data-api/src/app.ts`, `data-api/src/contract/openapi.ts`,
`data-api/src/lib/ten-toa.ts`, test data-api · `data-api/src/docs/tham-chieu.ts` (câu 503) ·
`_acceptance/config.yaml` (khoá `dn4_*`).

## Ngoài lát này

Trang Danh bạ trên Ops cloud (`app/src/app/ops/registry`) · phát biểu Subdivision/Complex (DA15) · trục · tin sơ cấp S08 (DA17) · toà
`merged` trên cloud (0 dòng hôm nay) · làm tươi theo phút (sync vẫn theo lịch hiện có).
