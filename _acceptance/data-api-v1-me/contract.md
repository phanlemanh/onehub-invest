---
schema_version: 1
feature: Lập trình viên của khách API gọi /v1/me bằng khoá của mình và thấy lớp dữ liệu được mở, hạn mức lượt gọi và tin có liên hệ mỗi ngày, lượt đã dùng hôm nay và hạn của khoá
slug: data-api-v1-me
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [api]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-12
design_doc: docs/superpowers/specs/2026-12-12-data-api-v1-me-design.md
---

# Acceptance Contract: data-api-v1-me

## Context

Hàng PB28, đợt `cong-nha-phat-trien-1212` (ROADMAP §3 mục 76 câu 2, Mạnh 12/12: «Thêm đường `/v1/me` để khách tự xem lớp, hạn
mức và lượt dùng hôm nay bằng khoá của mình»). Cổng Đáng của gói PB27–PB31: «build» (Mạnh, phiên U1, 05:01:05Z 12/12) — ghi ở
sổ, không ô cơ hội. Đứng trên khoá từ DB (PB14), hạn mức lượt gọi (PB15), hạn mức tin có liên hệ (PB18). Phụ thuộc PB27 (bộ dựng
`/openapi.json` ở `data-api/src/contract/openapi.ts`): viết mã sau khi PB27 gộp. Chưa phủ DDL, quyền role trên cloud, triển
khai, khoá thật (lời riêng của Mạnh).

## Criteria

### AC-1 — khoá còn dùng thấy đủ lớp, trần, lượt đã dùng và hạn khoá
Given khách có thoả thuận đang hiệu lực `layers` L0, L1, L2, `daily_call_quota` 5, `daily_contact_quota` 0, khoá hạn
`expires_at` = một thời điểm tương lai T, và khách đã được phục vụ 3 lượt gọi hôm nay (giờ VN),
When gọi `GET /v1/me` bằng khoá đó, một lần qua `Authorization: Bearer` và một lần qua `X-API-Key`,
Then cả hai trả 200 với `data.layers` = ["L0","L1","L2"], `data.quota` = {dailyCalls: 5, dailyContactListings: 0},
`data.usage` = {day: ngày VN hôm nay, timeZone: "Asia/Ho_Chi_Minh", calls: 3, contactListings: 0, callsRemaining: 2,
contactListingsRemaining: 0, resetsAt: 00:00 giờ VN kế tiếp dạng ISO UTC}, `data.key.expiresAt` = T dạng ISO; khoá không hạn
→ `expiresAt: null`.

### AC-2 — lượt dùng tính theo khách, không lẫn khách khác, đúng ngày VN, có trần liên hệ
Given khách A có thoả thuận L0, L1, L2, L3, trần lượt gọi 10, trần tin có liên hệ 10, và hai khoá: khoá A1 đã có 2 lượt gọi và 1
tin có liên hệ hôm nay, khoá A2 có 1 lượt gọi và 2 tin có liên hệ; khách B có 7 lượt hôm nay; khoá A1 có 9 lượt ngày hôm qua (giờ VN),
When gọi `/v1/me` bằng A2,
Then `usage.calls` = 3, `usage.contactListings` = 3 — đúng bằng tổng `api_usage_daily` của mọi khoá của A ở ngày VN hôm nay;
`layers` = ["L0","L1","L2","L3"], `usage.callsRemaining` = 7, `usage.contactListingsRemaining` = 7; không cộng lượt của B, không
cộng lượt hôm qua.

### AC-3 — đường /v1/me không ăn vào hạn mức lượt gọi và vẫn trả khi đã chạm trần (Hỏi-1)
Given khách có trần 5 lượt và đã dùng đủ 5 lượt hôm nay,
When gọi `/v1/me` 10 lần liên tiếp,
Then cả 10 lần trả 200 với `usage.calls` = 5, `usage.callsRemaining` = 0; tổng `calls` trong `api_usage_daily` của khách không
đổi sau 10 lần; một lời gọi `/v1/markets` ngay sau đó vẫn trả 429 như trước. Khi trần bị hạ dưới số đã dùng (trần 5, đã dùng 8
vì owner hạ trần giữa ngày), `callsRemaining` = 0 — không bao giờ âm; cùng luật cho `contactListingsRemaining`.

### AC-4 — khoá không dùng được thì 401 như mọi đường
Given lần lượt: không gửi khoá, khoá lạ, khoá đã thu hồi, khoá hết hạn, khoá của khách bị tắt — và riêng chế độ mở (NODE_ENV
test, `DATA_API_AUTH` vắng) gọi không khoá,
When gọi `/v1/me`,
Then mọi ca trả 401 `{error:{code:"UNAUTHORIZED"}}`, không ca nào trả 200 hay chạm câu đọc `api_usage_daily`.

### AC-5 — không lộ khoá, băm, mã hay dữ liệu của khách khác
Given khách có hai khoá và một khách khác có khoá, tên tổ chức, người liên hệ riêng,
When gọi `/v1/me` thành công,
Then tập đường lá của phản hồi (đường chấm từ gốc tới mọi giá trị không phải đối tượng; mảng tính là một lá) bằng ĐÚNG 11
đường viết trước: `data.layers`, `data.quota.dailyCalls`, `data.quota.dailyContactListings`, `data.usage.day`,
`data.usage.timeZone`, `data.usage.calls`, `data.usage.contactListings`, `data.usage.callsRemaining`,
`data.usage.contactListingsRemaining`, `data.usage.resetsAt`, `data.key.expiresAt`; quét đệ quy mọi giá trị không có khoá thô,
băm khoá, mã khách hay bất kỳ giá trị nào của khách kia (điều kiện của lộ trình) — và không có tiền tố khoá, mã khoá, mã khách,
mã thoả thuận, tên tổ chức, người liên hệ của chính khách đang gọi (Hỏi-4).

### AC-6 — khoá chưa có thoả thuận đang hiệu lực
Given khoá còn dùng của một khách không có thoả thuận nào đang hiệu lực (chưa có, hoặc thoả thuận đã đóng `valid_to` quá khứ),
và khách đã có 2 lượt hôm nay,
When gọi `/v1/me`,
Then 200 với `layers: []`, `quota.dailyCalls: null`, `quota.dailyContactListings: null`, `usage.calls: 2`,
`usage.callsRemaining: null`, `usage.contactListingsRemaining: null`.

### AC-7 — đường khai trong bảng lớp và trong tài liệu
Given bảng đường → lớp `data-api/src/contract/route-layers.ts` và `/openapi.json`,
When đọc bảng và tài liệu,
Then bảng có đúng một dòng `GET /v1/me` mang lớp `none` (Hỏi-2); `/openapi.json` có path `/v1/me` với schema `Me` có tập đường
lá bằng đúng 11 đường của AC-5, phản hồi 200, 401, 503, KHÔNG mang `security: []` (đòi khoá), không khai 403 và không khai 429; bảng đường
của `data-api/README.md` và `docs/api/openapi.yaml` có `/v1/me`; mọi test data-api cũ vẫn xanh.

### AC-8 — đọc lượt dùng hỏng thì đóng
Given khoá còn dùng và câu đọc `api_usage_daily` (hay `api_keys.expires_at`) lỗi,
When gọi `/v1/me`,
Then 503 `{error:{code:"USAGE_UNAVAILABLE"}}`, thân không lộ chữ lỗi Postgres; không trả 200 với số 0.

## Coverage

Quét hình thái preset test-matrix, chân sản phẩm `[SUY-TỪ-REPO: data-api/src/middleware/auth.ts]` (năm trạng thái khoá),
`[SUY-TỪ-REPO: db/migrations/141_khach_api.sql]` (thoả thuận, lượt dùng), chân ngành `[NGÀNH: GitHub REST API GET /rate_limit]`
(đường xem hạn mức không tính vào hạn mức — căn cứ khuyến nghị Hỏi-1).

- Trạng thái khoá: còn dùng không hạn · còn dùng có hạn (AC-1) · thu hồi · hết hạn · khách tắt · khoá lạ · không khoá · chế độ
  mở (AC-4). Thước CE: năm nhánh `null` của câu tra `traKhoa` + `docKhoa` + `authMode`.
- Lối gửi khoá: Bearer · X-API-Key (AC-1). Thước CE: `docKhoa` có đúng hai lối.
- Thoả thuận: L0–L2 không L3, trần liên hệ 0 (AC-1) · L0–L3, trần liên hệ 10 (AC-2) · không thoả thuận đang hiệu lực, đã đóng
  hay chưa tới (AC-6). Thước CE: `LEFT JOIN LATERAL` của `traKhoa` có hai kết cục.
- Lượt dùng: chưa gọi · dưới trần (AC-1, AC-2) · chạm trần · vượt trần vì trần bị hạ (AC-3) · nhiều khoá một khách · khách khác ·
  hôm qua (AC-2). Thước CE: khoá chính (key_id, day) và phép cộng theo khách của PB15, PB18.
- Lộ dữ liệu: danh sách khoá đóng + quét đệ quy (AC-5). Thước CE: cột của bốn bảng migration 141.
- Kho hỏng: đọc lượt dùng lỗi (AC-8); kho khoá hỏng đã phủ ở PB14-AC-5, không lặp.
- Tài liệu và bảng lớp (AC-7).
- Số trên DB máy thu: 0 dòng ở cả bốn bảng (đếm 2026-12-12T06:50:28Z) — mọi ô dựng trên DB thử bằng bên viết thật.

## Out of scope

- Bảng điều khiển có đăng nhập cho khách (giai đoạn 2, mục 76 câu 2 — cần lời riêng về cách đăng nhập).
- Liệt kê mọi khoá của khách, lượt từng khoá, lượt từng giờ, lịch sử nhiều ngày.
- Trả tên tổ chức, người liên hệ, loại khách (`internal`/`partner`), tiền tố khoá (Hỏi-4; thêm sau là đổi cộng thêm, không phá
  khách đang dùng).
- Đổi hành vi xác thực, lớp hay hạn mức của các đường khác; đổi độ trễ đệm 30 s của PB14.
- DDL, quyền role trên cloud, triển khai, cấp khoá thật, `/sync-public`.
- Giới hạn tần suất riêng cho `/v1/me` (nếu Hỏi-1 chọn không tính vào trần).

## Notes

- Lớp và trần lấy từ ngữ cảnh khoá đã tra của `auth`: đổi thoả thuận hiện ở `/v1/me` chậm nhất 30 s, cùng lúc với lúc các
  đường khác áp.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-13:
  - Ngoài-1: Bài kiểm «không có cách đọc khoá thứ hai» chưa có ca chứng nó báo đỏ khi có lỗi; các bài kiểm lộ khoá khác vẫn chặn.
  - Ngoài-2: Bài kiểm «lỗi 503 không lộ chữ lỗi cơ sở dữ liệu» chưa có ca chứng nó báo đỏ khi có lỗi.
  - Ngoài-3: Vài ca test dựng trạng thái hạ trần giữa ngày và khoá thứ hai bằng SQL chép tay, không qua đường ghi thật.
