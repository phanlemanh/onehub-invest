---
schema_version: 1
feature: Trang /ops/api-clients cho owner tạo khách API, cấp khoá (hiện đúng một lần), xoay, thu hồi khoá, sửa thoả thuận (lớp L0–L3, hai hạn mức) và xem lượt dùng hôm nay; admin xem và thu hồi; mọi thao tác ghi ops_audit (PB16)
slug: ops-khach-api
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [ui, api]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-02T09:53:34Z
design_doc: docs/superpowers/specs/2026-12-02-ops-khach-api-design.md
---

# Acceptance Contract: ops-khach-api

## Context

Hàng PB16 của lộ trình (đợt quản lý khách API, ROADMAP §3 mục 65 câu 3, 4; mốc MSA hạn 09/12). Sau PB14 khoá chỉ tạo được bằng
lệnh. Hàng này thêm trang Ops `/ops/api-clients` và route ghi `POST /api/v1/ops/api-clients` trên bốn bảng của PB13, khuôn khoá của
PB14. Không migration mới; không áp cloud, không cấp khoá thật trên cloud (lời riêng của Mạnh). Phương án: design §2, đặc tả UX.

## Criteria

- AC-1: Given DB thử có 141 (bảng khách rỗng) và phiên owner, When mở `/ops/api-clients` rồi gọi `POST /api/v1/ops/api-clients`
  `{action:"create", orgName, kind:"internal"}`, Then trước khi tạo ô «Khách API đang hoạt động» = 0, sau khi tạo = 1 (đọc lại trang,
  không khởi động lại máy chủ); thân trả về có `key` đúng khuôn `^ohk_[A-Za-z0-9_-]{43}$`; DB có một khách `internal`, một thoả
  thuận L0–L3 hạn mức 50.000 / 20.000, một khoá có `key_hash` = sha256 của `key` tính bằng `bamKhoa` của data-api (khuôn app và
  data-api là một); `create` khách `partner` nhận 5.000 / 2.000; ô đếm = 0 với khách chỉ có khoá quá hạn và với khách đã thu hồi hết
  khoá (đối chứng: khách có khoá còn dùng = 1); `orgName` rỗng hay `kind` lạ → 400 có mã, DB và `ops_audit` không đổi; thông điệp
  ghim «PB16 tạo khách sai: <gì>» / «PB16 ô đếm sai: <ca>».
- AC-2: Given ba khoá sinh bởi `create`, `issue_key`, `rotate_key`, When đọc trang (HTML), đọc `ops_audit` (mọi cột), console
  trong tiến trình, Then mỗi khoá thô có mặt đúng một lần — trong thân trả về của chính lời gọi sinh ra nó — và 0 lần ở HTML,
  audit, console; trang chỉ hiện `key_prefix`; trang không chứa `key_hash`; và mỗi thao tác ghi thành công trong bảy hành động
  (create, issue_key, rotate_key, revoke_key, agreement, disable, enable) thêm đúng một dòng `ops_audit` `api_client.<action>`
  (7 ô); thông điệp ghim «PB16 lộ khoá: <nơi>» / «PB16 audit sai: <action> <số dòng>».
- AC-3: Given ma trận vai {không đăng nhập, viewer, ops, admin, owner} × tám hành động {read, create, issue_key, rotate_key,
  revoke_key, agreement, disable, enable} (40 ô, bảng kỳ vọng viết tay theo design §2.1), When gọi trang (read) và route (bảy
  hành động ghi), Then mỗi ô khớp: không đăng nhập 401 / chuyển đăng nhập; viewer, ops 404 trang và 403 route; admin đọc, thu
  hồi, tắt được, bốn hành động còn lại 403; owner cả tám; ô bị từ chối không ghi DB, không ghi `ops_audit`; bearer `OPS_API_TOKEN`
  bị từ chối ở bảy hành động ghi, đối chứng dương: cùng header ấy gọi một route Ops khai `bearer: true` được 2xx; thông điệp ghim
  «PB16 quyền sai: <vai> <hành động> <mã>».
- AC-4: Given khách có khoá, When admin gọi `revoke_key` rồi owner gọi `rotate_key` trên khoá còn lại, rồi gọi `revoke_key` với
  `clientId` của khách A và `keyId` của khách B, Then khoá thứ nhất có `revoked_at`, `revoked_by` = email admin và `traKhoa` của
  data-api (PB14) trả `null`; xoay tạo khoá mới (trả một lần) và đặt hạn khoá cũ theo Hỏi-1 trong CÙNG giao dịch (khuyến nghị ân
  hạn: `expires_at` cách lúc xoay 24 giờ ± 1 phút, `traKhoa` còn trả khoá cũ; cắt ngay: `traKhoa` trả `null`; cắt lỗi giữa hai câu
  → DB không đổi); khoá của khách khác → 404 `KEY_NOT_FOUND`, DB của B không đổi; mỗi thao tác đúng một dòng
  `ops_audit` (`api_client.revoke_key`, `api_client.rotate_key`) có mã khoá và `key_prefix`, không khoá thô; thông điệp ghim
  «PB16 thu hồi sai: <gì>» / «PB16 xoay sai: <gì>».
- AC-5: Given khách có thoả thuận L0–L3, When owner gọi `agreement` với lớp {L0, L1} và hạn mức 1.000 / 0, rồi gọi với đầu vào
  sai (lớp rỗng, lớp «L4», hạn mức 0, khách không có), Then lần đúng: dòng cũ có `valid_to`, dòng mới hiệu lực đúng giá trị, đúng
  một dòng hiệu lực; `traKhoa` của data-api đọc lớp mới; một dòng `ops_audit` `api_client.agreement` mang lớp và hạn mức trước/sau;
  bốn lần sai trả 400 (khách không có: 404) có mã, không đổi DB, không ghi audit; thông điệp ghim «PB16 thoả thuận sai: <ô>».
- AC-6: Given khách có hai khoá và `api_usage_daily` hôm nay (giờ VN) có 7 + 5 lượt, 3 tin có liên hệ, cộng một dòng ngày hôm qua
  (100 lượt), When owner mở trang, Then hàng của khách hiện lượt hôm nay 12 / trần 50.000 và tin có liên hệ 3 (dòng hôm qua không
  tính); `disable` đưa ô «đang hoạt động» về 0 và `traKhoa` trả `null` cho mọi khoá của khách; `enable` (owner) đưa lại 1; thông
  điệp ghim «PB16 lượt dùng sai: <gì>» / «PB16 tắt khách sai: <gì>».
- AC-7: Given DB không có bốn bảng khách (cloud chưa áp 141), When owner mở trang và gọi route ghi, Then trang trả 200 với thông
  báo «Kho khách API chưa dựng ở đây» và không nút ghi nào; route ghi trả 503 `API_CLIENTS_NOT_SET_UP`, không ghi `ops_audit`;
  thông điệp ghim «PB16 kho chưa dựng sai: <gì>».
- AC-8 (ui-observed): Given dev server với tài khoản owner thử và DB thử, When chụp màn `/ops/api-clients` ở các trạng thái đang
  tải, lỗi đọc, kho chưa dựng, rỗng, có khách, Dialog thêm khách, Dialog thêm khách sau lỗi ghi, Dialog khoá mới, Sheet chi tiết,
  AlertDialog thu hồi, khổ 1440 và 390, và đăng nhập admin, Then ảnh cho thấy: đang tải là Skeleton theo bố cục; lỗi đọc có
  «Thử lại»; kho chưa dựng có thông báo, không nút ghi; lỗi ghi giữ chữ đã nhập trong Dialog; rỗng có lời và nút «Thêm khách»; Dialog khoá mới có khoá, nút Chép, câu «Khoá chỉ hiện lần này»; admin không thấy nút
  thêm khách, cấp, xoay, sửa thoả thuận; trang theo luật ReUI (token màu, badge mặc định cỡ, không kích thước tự đặt trên component).
- AC-9: Given cây sau hàng, When chạy test slug route (`route-slugs.test.mjs`), bộ soát bề mặt API (`check-api-surface.mjs`),
  typecheck app, và chạy phép đo trên bản chép tạm qua bảy ô phá — (goc) · (lo-khoa-audit) ghi khoá thô vào audit · (admin-cap)
  hạ quyền `issue_key` xuống admin · (xoay-hai-giao-dich) thu hồi khoá cũ ngoài giao dịch cấp khoá mới · (dem-ca-hom-qua) lượt
  dùng không lọc ngày · (bo-thuat-ngu) bỏ «Khách API» khỏi CONTEXT.md · (bearer-mo) bật `bearer: true` cho `issue_key` — Then ba lệnh xanh; goc xanh; lo-khoa-audit: AC-2 đỏ «PB16
  lộ khoá: ops_audit»; admin-cap: AC-3 đỏ «PB16 quyền sai: admin issue_key 200»; xoay-hai-giao-dich: AC-4 đỏ «PB16 xoay sai»;
  dem-ca-hom-qua: AC-6 đỏ «PB16 lượt dùng sai»; bearer-mo: AC-3 đỏ «PB16 quyền sai: bearer issue_key»; bo-thuat-ngu: test slug đỏ gọi tên `api-clients`.

## Coverage

- Bỏ quét hình thái: không gian liệt trọn ở design §3 — vai, hành động, trạng thái khách, khoá, thoả thuận, nơi chạy, đầu vào
  sai (sổ: `bỏ coverage-scan`).
- Trục A — tạo khách (nội bộ, đối tác, đầu vào sai) và ô đếm (khoá quá hạn, thu hồi hết) [AC-1]
- Trục B — khoá hiện một lần (ba lời gọi trả khoá), audit bảy hành động [AC-2]
- Trục C — vai × hành động 5 × 8 [AC-3]
- Trục D — thu hồi, xoay (Hỏi-1), khoá của khách khác [AC-4]
- Trục E — thoả thuận và đầu vào sai [AC-5]
- Trục F — lượt dùng, tắt/bật khách [AC-6]
- Trục G — nơi chạy chưa dựng kho [AC-7]
- Trục H — màn nhìn thấy [AC-8]
- Trục I — từ vựng, slug, bề mặt API, chiều đỏ [AC-9]

## Đường đo

- «Ô Khách API đang hoạt động 0 → 1 không triển khai lại»: ca AC-1 trên DB thử. Ngưỡng chốt nói «ở dev với DB máy thu»: đo trên
  máy thu sau khi 141 áp (hồ sơ PB13, áp sau gộp); 141 chưa áp trước Cổng Bằng chứng thì ngưỡng này ghi «chưa đo», không ghi
  «sống».
- «Thu hồi, xoay, sửa thoả thuận ghi ops_audit»: AC-4, AC-5.
- «Admin xem và thu hồi, chỉ owner cấp và mở lớp»: ma trận AC-3.

## Out of scope

- Áp 141 lên Supabase, cấp khoá thật đầu tiên trên cloud — cần lời riêng của Mạnh.
- Lịch sử lượt dùng nhiều ngày, biểu đồ — sau một tuần đo.
- Gửi khoá cho khách (người làm ngoài hệ thống; không qua kênh điều phối hay issue).
- Hạn mức tin có liên hệ khi trả tin (PB18) — trang chỉ hiện số đã ghi.
- Cập nhật `docs/ROADMAP.md` §2, §4 — GS làm lúc gộp.

## Notes

- Nhánh `feat/ops-khach-api` cắt từ `feat/data-api-kiem-khoa-khach-tu-db` (PB14, chưa gộp) để dùng chung khuôn khoá.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-05:
  - Ngoài-1: Ở khổ điện thoại 390, nút «Chi tiết», «Xoay», «Thu hồi» nằm ngoài màn, phải cuộn ngang mới thấy.
  - Ngoài-2: Thêm khách khi máy chủ lỗi thì hộp giữ chữ nhưng không hiện dòng báo lỗi.
  - Ngoài-3: Khách đã tắt vẫn xoay và cấp được khoá qua route; khoá ấy vẫn bị data-api từ chối.
  - Ngoài-4: Hộp xác nhận xoay luôn ghi khoá cũ còn dùng 24 giờ, kể cả khi khoá đang trong ân hạn ngắn hơn.
  - Ngoài-5: Viewer và ops thấy mục «Khách API» trên thanh bên, bấm vào gặp 404.
  - Ngoài-6: Mở Ops qua http không an toàn thì «Chép khoá» có thể không phản hồi; khoá vẫn chép tay được.
  - Ngoài-7: Máy chủ không kiểm khuôn thư điện tử, độ dài tên liên hệ, và cho hai khách trùng tên.
  - Ngoài-10: Chưa đo RLS của 141 trên cloud; áp 141 lên cloud phải đo lại đường đọc, ghi của app bằng role thật.
