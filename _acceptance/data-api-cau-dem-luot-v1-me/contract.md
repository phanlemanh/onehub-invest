---
schema_version: 1
feature: Mô tả usage.calls của /v1/me nói đúng lời gọi nào được đếm, kể cả đường lạ 404 và đường đã gỡ 410, có phép kiểm máy
slug: data-api-cau-dem-luot-v1-me
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [api]
status: machine-cleared
approved_by: Mạnh
approved_at: 2026-12-12T23:30:26Z
design_doc: docs/superpowers/specs/2026-12-13-data-api-cau-dem-luot-v1-me-design.md
---

# Acceptance Contract: data-api-cau-dem-luot-v1-me

## Context

Hàng PB35 «câu đếm lượt /v1/me», đợt `cong-nha-phat-trien-1212`, mốc MSA-sau. Hợp đồng mới cho mục Ngoài-4 của PB28
(`_acceptance/data-api-v1-me/decisions.jsonl` dòng `d-20261212T225224Z-31`: «Ngoài-4: mở hợp đồng mới», Mạnh ký 13/12). Giám sát
cấp mã và xếp hạng T2 ngày 13/12. Chỉ sửa chữ tài liệu công khai của data-api, kèm phép kiểm máy; hành vi đếm giữ nguyên như
PB15 đã ký (test PB15-N3).

Mã đã viết trước Cổng Phạm vi (commit `5089eb8e5` và một commit thêm ca hành vi, trên nhánh soạn từ đầu PR #764): sửa hai câu
chữ, thêm khẳng định vào ca PB28-AC-7 và ca mới PB35-AC-3. Duyệt hợp đồng này là duyệt cả phần mã ấy; sửa phạm vi thì mã sửa
theo. Chờ PB28 gộp rồi mới cắt nhánh từ `main` và mở PR.

## Criteria

### AC-1 — mô tả trong /openapi.json nói đúng lời gọi nào được đếm
Given tài liệu `/openapi.json` mà data-api dựng,
When đọc mô tả của `components.schemas.Me.properties.data.properties.usage.properties.calls`,
Then mô tả bằng đúng câu chuẩn: «Requests counted today, all your keys together. A request counts once it has passed every
check (a valid key, an active agreement, for a route that carries a data layer, that layer in your agreement, and calls still
below dailyCalls), whatever its result after that, 404 and 410 included, also for unknown or retired paths. Not counted: any
request refused before or at the quota check (for example every request made with no active agreement, a 429
DAILY_QUOTA_EXCEEDED once the cap is reached, or a 503 USAGE_UNAVAILABLE when usage cannot be counted), this endpoint, and the
endpoints that never read a key (/health, /openapi.json, /docs).» Chiều đỏ: câu cũ, hay câu chuẩn rơi một vế, thì phép kiểm đỏ với thông
điệp ghim.

### AC-2 — mục /v1/me của README nói cùng nghĩa
Given `data-api/README.md`, mục «Your key: `GET /v1/me`»,
When đọc câu «What `usage.calls` counts»,
Then câu bằng đúng câu chuẩn cùng nghĩa với AC-1 (bản README: «…for a route that carries a data layer, that layer in your
agreement, and calls still below your daily cap — whatever its result after that (`404` and `410` included, also for unknown or
retired paths). Not counted: any request refused before or at the quota check (…, a `429 DAILY_QUOTA_EXCEEDED` once the cap is
reached, or a `503 USAGE_UNAVAILABLE` when usage cannot be counted), `/v1/me` itself, and the endpoints that never read a key (`/health`, `/openapi.json`,
`/docs`).»). Chiều đỏ: câu cũ, hay câu đảo nghĩa, thì phép kiểm đỏ với thông điệp ghim.

### AC-3 — đường lạ 404 và đường đã gỡ 410 được đếm, /v1/me thấy đúng số
Given một khoá có thoả thuận hiệu lực (L0–L2, trần 10), chưa gọi lượt nào hôm nay, trên DB thử dựng từ migration,
When khoá gọi lần lượt qua chuỗi middleware thật của `app.ts`: `/v1/khong-co-duong-nay`, `/v1/deals/x`, `/v1/asset-stats/x`,
`/v1/markets/vn-hanoi/insights`, và sau mỗi lời gọi đọc `/v1/me`,
Then mã trả lần lượt 404, 410, 410, 410 và `usage.calls` của `/v1/me` lần lượt 1, 2, 3, 4 (lúc đầu 0); ba đường 410 là đúng
mọi đường `/v1` lớp `none` của `ROUTE_LAYERS` trừ `/v1/me` (bảng thêm đường gỡ mới thì phép kiểm đỏ). Chiều đỏ: cùng chuỗi
middleware với bản quota chỉ đếm đường mang lớp → cả bốn ô đỏ với thông điệp ghim «PB35 <đường> không được đếm».

### AC-5 — lời gọi bị từ chối tại bước hạn mức không đếm
Given một khoá trần 1 đã dùng 1 lượt, và một khoá trần 10 chưa dùng lượt nào,
When khoá thứ nhất gọi `/v1/markets` lần nữa, và khoá thứ hai gọi `/v1/markets` khi bộ đếm lượt hỏng (kết nối DB ném lỗi),
Then lời gọi thứ nhất trả 429 `DAILY_QUOTA_EXCEEDED` và `/v1/me` của khoá ấy vẫn thấy `calls` 1; lời gọi thứ hai trả 503
`USAGE_UNAVAILABLE` và `/v1/me` của khoá ấy thấy `calls` 0. Chiều đỏ: bản quota bỏ qua trần → «PB35 lời gọi chạm trần bị đếm:
calls 2 ≠ 1»; bản quota mở cửa khi đếm hỏng → «PB35 lời gọi 503 bị đếm: calls 1 ≠ 0».

### AC-4 — hành vi mã không đổi
Given nhánh của việc này so với `main` lúc cắt,
When liệt các tệp đổi và chạy typecheck cùng mọi test data-api trên DB thử,
Then không tệp nào dưới `data-api/src/` đổi ngoài chuỗi mô tả trong `data-api/src/contract/openapi.ts`; không tệp nào dưới
`data-api/src/docs/**`, `data-api/src/middleware/**`, `data-api/src/routes/**` đổi; typecheck xanh, mọi test data-api xanh
(gồm PB15-N3).

## Coverage

Không chạy quét hình thái: bài một chiều (một câu chữ ở hai chỗ, một luật đếm đã có) — dòng `descope` «bỏ coverage-scan» trong
sổ. Trục tự kê:

- Chỗ mang câu: `/openapi.json` (AC-1) · README (AC-2). Thước: hai chỗ `grep` của câu cũ trong `data-api/` (README, openapi.ts).
- Ca đếm không lớp: đường lạ 404 · ba đường lớp `none` đã gỡ 410 (AC-3). Thước: mọi khoá `none` của `ROUTE_LAYERS` trừ
  `GET /v1/me` (ba đường) cộng nhánh `notFound` của `app.ts`.
- Ca không đếm tại bước hạn mức: 429 chạm trần · 503 bộ đếm hỏng (AC-5). Thước: hai nhánh từ chối của `taoQuota` trong
  `data-api/src/middleware/quota.ts`.
- Ca không đếm trước bước hạn mức (401, 403, /v1/me, đường không khoá): đã phủ ở PB15 và PB28-AC-3, AC-6, không lặp.
- Hành vi mã: AC-4.

## Out of scope

- Đổi hành vi đếm (vd thôi đếm đường lạ hay đường đã gỡ): hành vi PB15 đã ký; muốn đổi là việc riêng có lời của Mạnh.
- Trang tài liệu `/docs` (PB29, PB30, `data-api/src/docs/**`): PB30 tự dẫn chữ từ README/openapi khi viết trang Lớp dữ liệu và
  hạn mức.
- `/sync-public` và triển khai lên vnre.io: lời riêng của Mạnh.

## Notes
