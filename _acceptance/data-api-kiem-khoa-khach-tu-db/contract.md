---
schema_version: 1
feature: data-api nhận khoá của khách từ bốn bảng PB13 (khoá băm, thu hồi, hạn, khách tắt, lớp của thoả thuận) thay cho so chuỗi DATA_API_KEYS; khoá thu hồi hết tác dụng trong 60 giây, khoá thiếu lớp bị chặn 403 ở đúng lớp, kho khoá hỏng thì đóng 503 (PB14)
slug: data-api-kiem-khoa-khach-tu-db
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [api]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-02T09:51:25Z
design_doc: docs/superpowers/specs/2026-12-02-data-api-kiem-khoa-khach-tu-db-design.md
---

# Acceptance Contract: data-api-kiem-khoa-khach-tu-db

## Context

Hàng PB14 của lộ trình (đợt quản lý khách API, ROADMAP §3 mục 65; mốc MSA hạn 09/12). Hôm nay `data-api` so khoá với chuỗi
`DATA_API_KEYS`; mọi khoá đúng gọi được mọi đường. Hàng này cho `data-api` tra khoá đã băm trong `api_keys` (PB13), cùng khách và
thoả thuận đang hiệu lực, rồi chặn theo lớp của bảng đường PB12. Nhánh đứng trên PB13 (chưa gộp). Không migration mới. Không áp
cloud, không cấp khoá thật (lời riêng của Mạnh). Phương án: design §2.

## Criteria

- AC-1: Given DB thử dựng từ migration của kho (có 141), một khách `active` có thoả thuận hiệu lực `{L0, L1, L2}` và một khoá tạo
  bằng `taoKhoa()` của `data-api/src/lib/khoa-khach.ts` ghi qua lệnh `khoa:tao`, `DATA_API_AUTH` vắng, `NODE_ENV=production`, When
  gọi lần lượt 16 đường của bảng `ROUTE_LAYERS` (danh sách đọc từ bảng, không kê tay), mỗi đường hai lần — một bằng
  `Authorization: Bearer`, một bằng `X-API-Key`, Then không đường nào trả 401, 403 hay 503 vì xác thực (mã của handler giữ nguyên
  như ở chế độ mở — 200, 404 hay 410 theo đường); DB chỉ có `key_hash` 64 hex và `key_prefix` 12 ký tự, không cột hay dòng nào
  chứa khoá thô; số ô assert = 32.
- AC-2: Given cùng DB và sáu khoá thật có thoả thuận lần lượt `{L0}`, `{L0, L1}`, `{L0, L1, L2}`, `{L2}`, `{L3}`, và `{}` (khách
  không có thoả thuận hiệu lực), When mỗi khoá gọi 16 đường, Then ma trận 6 × 16 = 96 ô khớp bảng viết trước: đường lớp `none` không xét
  lớp; đường L0/L1/L2 trả 403 `LAYER_NOT_GRANTED` khi lớp không nằm trong thoả thuận, ngược lại không bị chặn; ô 403 không chạy
  handler (0 truy vấn dữ liệu, đếm qua bộ đếm `pool.query` ngoài câu tra khoá), đối chứng dương: mọi ô đường L0/L1/L2 được
  trao lớp có bộ đếm > 0; khoá chỉ `{L0}` gọi `/v1/listings` → 403
  `LAYER_NOT_GRANTED` (ô của bắt-khi); thông điệp ghim khi đỏ «PB14 lớp sai: <khoá> <đường> <mã>».
- AC-3: Given cùng DB, When gọi một đường L0 bằng: khoá lạ (đúng khuôn, không có trong DB) · khoá đã thu hồi · khoá quá hạn ·
  khoá có `expires_at` tương lai (đối chứng dương) · khoá của khách `disabled` · không header · `Authorization: Bearer ` rỗng ·
  `Authorization: Basic …`, Then bảy ô bị từ chối 401 `UNAUTHORIZED` với đúng một thông điệp chung «Invalid or missing API key»
  (không nói lý do), ô `expires_at` tương lai không bị 401; thoả thuận đã đóng (`valid_to` quá khứ) hay chưa hiệu lực
  (`valid_from` tương lai) → 403 `LAYER_NOT_GRANTED` ở đường có lớp; khi khách có thoả thuận đóng trong tương lai và dòng mới đã
  hiệu lực thì lớp lấy theo dòng có `valid_from` muộn nhất; thông điệp ghim «PB14 khoá không dùng được vẫn qua: <ô>».
- AC-4: Given cùng DB, khoá hợp lệ vừa gọi thành công (mục đệm đã có), When ghi `revoked_at` cho khoá rồi gọi lại mỗi 1 s bằng
  đồng hồ thật, Then lời gọi 401 đầu tiên tới trong ≤ 60 s kể từ lúc ghi (in số giây đo được); dưới ngưỡng: lời gọi ngay sau khi
  ghi (trong hạn đệm) vẫn qua — chứng đệm thật có chạy, không phải tra DB mỗi lời gọi; hằng `KHOA_DEM_MS` ≤ 60.000; cùng
  phép đo cho khách chuyển `disabled` và thoả thuận đóng (`valid_to = now()`) — mỗi ô đổi kết quả trong ≤ 60 s; thông điệp ghim
  «PB14 thu hồi quá 60 s: <ô> <giây>».
- AC-5: Given DB thử, When (a) đổi tên bảng `api_keys` (đổi lại cuối ca) rồi gọi bằng khoá chưa đệm, (b) chạy app trong tiến trình con với `DATABASE_URL` trỏ cổng
  không có máy chủ, Then (a) → 503 `AUTH_NOT_CONFIGURED`, (b) → 503 `AUTH_UNAVAILABLE`; ở cả hai: không handler nào chạy, thân trả
  về không chứa chữ SQL, tên bảng hay thông điệp gốc của pg (`relation`, `api_keys`, `ECONNREFUSED`), không ô nào trả 200;
  thông điệp ghim «PB14 kho khoá hỏng mà mở: <ô> <mã>».
- AC-6: Given ma trận môi trường `NODE_ENV` ∈ {development, test, production, vắng} × `VERCEL` ∈ {vắng, 1} × `DATA_API_AUTH` ∈
  {vắng, db, off, lạ} × `DATA_API_KEYS` ∈ {vắng, có} (64 ô), When ở mỗi ô gọi `authMode()`, gọi đường dữ liệu không khoá và
  `/health`, và khởi động `src/index.ts` ở sáu ô đại diện (ba lý do cấu hình sai, kho khoá vắng, hai đối chứng khởi động được),
  Then mỗi ô khớp bảng viết trước: môi trường mở (development|test, VERCEL vắng) với `DATA_API_AUTH` vắng hay
  `off` và `DATA_API_KEYS` vắng → mở không khoá (như PB3); `db`, hoặc vắng ngoài môi trường mở, với `DATA_API_KEYS` vắng → đòi
  khoá (401 không khoá, `/health` 200, Node khởi động khi có bảng khoá); mọi ô còn lại (`off` ngoài môi trường mở, giá trị lạ,
  `DATA_API_KEYS` có) → đường dữ liệu 503 `AUTH_NOT_CONFIGURED` với thông điệp gọi tên biến — kể cả lời gọi mang đúng giá trị
  `DATA_API_KEYS` làm Bearer, `/health` 503 `misconfigured`, 0 truy
  vấn DB, `src/index.ts` thoát ≠ 0 trước khi nghe cổng; thêm một ô khởi động: chế độ tra DB trên DB thiếu bảng `api_keys` →
  `src/index.ts` thoát ≠ 0 với thông điệp kho khoá; thông điệp ghim «PB14 môi trường sai: <ô> <mã>».
- AC-7: Given chuỗi canh ngẫu nhiên dùng làm khoá thật (ghi băm vào DB) và làm khoá sai, When chạy các ca AC-1..AC-6 và gom mọi
  thân trả về, mọi dòng `console.*` trong tiến trình, stdout/stderr của `src/index.ts` và của `khoa:tao` sau dòng in khoá, Then
  chuỗi canh không xuất hiện ở đâu ngoài đúng một dòng in khoá của `khoa:tao`; `taoKhoa()` sinh khoá khuôn `^ohk_[A-Za-z0-9_-]{43}$`,
  1.000 khoá không trùng, `bamKhoa()` khớp `sha256` hex của Node; thông điệp ghim «PB14 lộ khoá: <nơi>».
- AC-8: Given cây sau hàng, When chạy mọi test data-api trên DB thử (`test/*.test.ts`), typecheck, và probe PB8 (mọi đường của
  `/openapi.json` trên DB dựng từ lược đồ mẫu `data-api/db/schema.sql`, probe của hồ sơ đã ký không sửa), Then tất cả xanh, PB8 0 đường
  trả 500; không tệp nào dưới `_acceptance/*/probes` của hồ sơ khác đổi; ngữ cảnh Hono của lời gọi hợp lệ (đọc qua một handler dò gắn sau middleware thật) mang `apiKey` với `keyId`,
  `clientId`, `layers`, `dailyCallQuota`, `dailyContactQuota` bằng dòng DB, và đổi `daily_call_quota` trên DB thì sau hạn đệm
  giá trị trong ngữ cảnh đổi theo (PB15, PB18 đọc); README, `.env.example`, `docker-compose.yml`, `data-api/CLAUDE.md` có mọi dòng
  còn nhắc `DATA_API_KEYS` đều nói biến đã bỏ, có `DATA_API_AUTH` và `npm run khoa:tao`.
- AC-9: Given bản chép cây ở thư mục tạm (không ghi cây nguồn), When chạy cùng phép đo ở mười một ô phá — (goc) không đổi;
  (bo-thu-hoi) bỏ điều kiện `revoked_at IS NULL`; (bo-het-han) bỏ điều kiện `expires_at`; (bo-hieu-luc) bỏ điều kiện `valid_from`,
  `valid_to` của thoả thuận; (bo-lop) `layerGrant` luôn cho qua; (chan-sau) `layerGrant` gọi `next()` trước rồi mới đổi phản hồi
  thành 403; (nuot-loi) lỗi tra khoá rơi về cho qua; (dem-lau) hằng đệm = 120.000; (so-chuoi) nhánh so `DATA_API_KEYS` chạy trước
  kiểm cấu hình; (bo-khach-tat) bỏ điều kiện `c.status = 'active'`; (in-khoa) middleware `console.log` khoá — Then goc xanh;
  bo-thu-hoi: AC-3 đỏ «PB14 khoá không dùng được vẫn qua: thu-hoi»; bo-het-han: AC-3 đỏ «PB14 khoá không dùng được vẫn qua:
  qua-han»; bo-hieu-luc: AC-3 đỏ «PB14 thoả thuận sai: dong»; bo-lop: AC-2 đỏ «PB14 lớp sai: L0 GET /v1/listings 200»;
  chan-sau: AC-2 đỏ «PB14 handler chạy khi 403»; nuot-loi: AC-5 đỏ «PB14 kho khoá hỏng mà mở: thieu-bang 200»; dem-lau: AC-4 đỏ «PB14 thu
  hồi quá 60 s»; so-chuoi: AC-6 đỏ «PB14 môi trường sai: production/VERCEL-vắng/AUTH-vắng/KEYS=có Bearer 200»; bo-khach-tat: AC-3
  đỏ «PB14 khoá không dùng được vẫn qua: khach-disabled»; in-khoa: AC-7 đỏ «PB14 lộ khoá: console.log trong tiến trình».

## Coverage

- Bỏ quét hình thái: không gian liệt trọn ở design §3 (bảng phủ ca) — đường × lớp, trạng thái khoá, thoả thuận, lối mang khoá,
  kho khoá, môi trường, đệm (sổ: `bỏ coverage-scan`).
- Trục A — đường × lớp của thoả thuận: 16 × 6 [AC-1, AC-2]
- Trục B — trạng thái khoá và thoả thuận: 6 + 4 ô [AC-3]
- Trục C — thời gian hiệu lực thay đổi: thu hồi, khách tắt, thoả thuận đóng [AC-4]
- Trục D — kho khoá hỏng: thiếu bảng, DB không tới [AC-5]
- Trục E — môi trường × biến: NODE_ENV 4 × VERCEL 2 × DATA_API_AUTH 4 × DATA_API_KEYS 2 = 64 [AC-6]
- Trục F — không lộ khoá [AC-7]
- Trục G — không lan + ngữ cảnh cho PB15/PB18 + tài liệu [AC-8]
- Trục H — chiều đỏ: tám ô phá [AC-9]

## Đường đo

- «Khoá đã thu hồi → 401 trong ≤ 60 s» (ô cơ hội): số giây in bởi ca AC-4 trên DB thử — AC-4.
- «Khoá chỉ L0 gọi /v1/listings → 403 LAYER_NOT_GRANTED»: ô của ma trận AC-2.
- «Mất bảng khoá → 503 AUTH_NOT_CONFIGURED»: ca AC-5 (a).
- «Ca chiều đỏ cho từng nhánh»: AC-9.

## Out of scope

- Đếm lượt gọi, 429, header hạn mức (PB15); khối `listAgent` và hạn mức tin có liên hệ (PB18); trang `/ops/api-clients` (PB16).
- Đổi user đăng nhập DB của data-api sang role `onehub_data_api` (AH2).
- Áp 141 lên Supabase, triển khai data-api, cấp khoá thật đầu tiên — cần lời riêng của Mạnh (mục 65 «Lời này KHÔNG phủ»).
- Cập nhật `docs/ROADMAP.md` §2, §4 — GS làm lúc gộp.

## Notes

- Nhánh `feat/data-api-kiem-khoa-khach-tu-db` cắt từ `feat/khach-api-bon-bang-va-quyen` ＠ef56eeddf (PB13 signed-off, chưa gộp).
- Known limits — chọn ở Cổng Bằng chứng 2026-12-05:
  - Ngoài-2: Khi DB treo (không từ chối), lời gọi API chờ tới khi máy khách tự ngắt thay vì nhận 503 ngay; không mở cửa cho khoá sai.
  - Ngoài-3: Ca PB12 «khoá sai → 401 trước khi tra bảng lớp» nay đo ca không gửi khoá; ca khoá sai chỉ còn được đo ở test PB14.
