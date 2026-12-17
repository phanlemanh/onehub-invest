---
schema_version: 1
feature: data-api có bản deploy chạy được trên Vercel — sửa vercel.json (bỏ runtime thiếu phiên bản, ghim preset Hono), lệnh dựng thử tại máy, lệnh kiểm bản chạy và lệnh lùi (AH2)
slug: data-api-co-ban-chay
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [api]
status: signed-off
veto_state: mo
veto_opened_at: 2026-12-07T23:12:36Z
approved_by:
approved_at:
design_doc: docs/superpowers/specs/2026-12-08-data-api-co-ban-chay-design.md
---

# Acceptance Contract: data-api-co-ban-chay

## Context

Hàng AH2 của lộ trình (đợt cam-mau-2310, mốc MSA Pha 1 09/12, `bat_khi` năm vế). Project Vercel của data-api chưa có bản
nào chạy: ba lần triển khai (21/10 ×2, 07/12 22:57Z) đỏ sau ~1 giây vì `data-api/vercel.json` khai runtime
`@vercel/node@5` (thiếu phiên bản đủ). Phương án: design §2. Hàng nền API: không ô nào trên màn Invest đổi. Đẩy kho công
khai là việc của GS sau khi PR gộp; khoá khách thật cần lời riêng của Mạnh.

## Criteria

- AC-1: Given bản chép `data-api/` (gốc kho công khai) với `vercel.json` của nhánh và cấu hình dự án preset «Other», When
  chạy `vercel build`, Then thoát 0; đầu ra có đúng lối vào Hono `functions/index.func` với handler `src/app.js` và route
  bắt mọi đường `/(.*) → /`.
- AC-2: Given hàm đã dựng ở AC-1 nạp với môi trường như production Vercel (`VERCEL=1`, `DATA_API_AUTH` vắng — khớp bảng
  cấu hình project đo 07/12 ở design §1), When GET `/health`, Then 200 với thân `{status:"ok", version:<API_VERSION>}`, trong
  đó `API_VERSION` đọc từ `src/app.ts` lúc chạy và đưa cho `kiem-ban-chay.sh` làm phiên bản kỳ vọng.
- AC-3: Given cùng hàm và môi trường như AC-2, When GET `/v1/markets` không khoá, Then 401 `UNAUTHORIZED` — đo bằng
  `kiem-ban-chay.sh`.
- AC-4: Given cùng bản chép, When (a) đặt lại khối `functions` runtime `@vercel/node@5`, (b) bỏ ghim `framework` với preset
  «Other», (c) cho `kiem-ban-chay.sh` gọi hàm khi xác thực cấu hình sai và khi xác thực mở, (d) cho lệnh kiểm một phiên bản
  kỳ vọng khác `API_VERSION`, (e) cấy `server.ts` nhập `hono` ở gốc bản chép, Then (a) `vercel build` đỏ «Function Runtimes
  must have a valid version», (b) không có lối vào Hono, (c) lệnh kiểm thoát 1 với «KHÔNG ĐẠT /health: mã 503» và «KHÔNG ĐẠT
  /v1/markets không khoá trả …, cần 401», (d) lệnh kiểm thoát 1 với «KHÔNG ĐẠT /health: version <v>, cần …», (e) thước lối
  vào đỏ «lối vào Hono phải là src/app.js, thấy server.js».
- AC-5: Given nhánh so với `origin/main`, When soát, Then `vercel.json` không có runtime thiếu phiên bản đủ và ghim
  `framework: "hono"`; README data-api có mục «Vercel» nêu lệnh dựng thử, lệnh kiểm bản chạy, `vercel rollback`,
  `vercel promote`; mọi tệp đổi nằm trong ranh giới (không đổi `data-api/src`, `api`, `test`); tệp data-api đổi không mang
  tên miền `*.vercel.app` hay mã tài khoản, mã dự án Vercel; data-api typecheck xanh. Mỗi luật có chiều đỏ trên bản hỏng.
- AC-6: Given PR đã gộp, GS đã đẩy data-api sang kho công khai, và cấu hình project trên Vercel còn khớp bảng design §1,
  When Vercel dựng bản production A, dựng lại thành bản B (`vercel redeploy`), lùi về A (`vercel rollback`) rồi gỡ lùi
  (`vercel promote` B), Then A và B ở trạng thái Ready và `kiem-ban-chay.sh <tên miền production> <API_VERSION>` thoát 0 ở cả
  bốn bước — lệnh lùi đã chạy thử thật, không bỏ qua. (cloud — chờ cổng)
- AC-7: Given bản production chạy và một khoá khách cấp ở trang Khách API trên Ops, When gọi một đường của lớp được mở và
  một đường của lớp không mở, Then lần đầu 200, lần sau 403 `LAYER_NOT_GRANTED`. (cloud — chờ lời riêng của Mạnh để tạo bảng
  và cấp khoá đầu tiên)

## Coverage

- Trục A — preset dự án khi dựng: «Other» (AC-1, AC-4b) · Hono (AC-4a dựng với preset Hono như project thật).
- Trục B — đường gọi: `/health` (AC-2) · đường dữ liệu không khoá (AC-3) · khoá thật, lớp mở/không mở (AC-7).
- Trục C — chế độ xác thực trên Vercel: mặc định `db` (AC-2, AC-3) · cấu hình sai (AC-4c) · mở (AC-4c, chỉ để đỏ lệnh kiểm).
- Trục D — vòng đời: dựng (AC-1) · chạy (AC-2, AC-3, AC-6) · lùi (AC-5 lệnh, AC-6 chạy thử).
- Trục E — nơi đo: máy (AC-1..AC-5) · cloud (AC-6, AC-7 — không đo trong vòng này, ghi rõ chờ cổng).

## Out of scope

- Đẩy data-api sang kho công khai, chạy `sync-public`, bấm triển khai — GS làm sau khi PR gộp (lời Mạnh «chỉ data-api»).
- Tạo bảng `api_keys`/khách trên Supabase, cấp khoá thật đầu tiên, đặt biến môi trường Vercel (`LISTING_KEY_SECRET`…) —
  mỗi việc cần lời riêng của Mạnh (ROADMAP §3 mục 65).
- Đổi mã `data-api/src`, `api/`, `test/`; thêm mã commit vào thân `/health`.
- Bản Preview của Vercel: `DATABASE_URL` chỉ đặt cho Production nên hàm Preview hỏng khi nạp — không sửa ở vòng này.

## Đường đo

- Ô «bản chạy» của mốc MSA: số bản production Ready của project data-api, đo bằng `vercel ls onehub-data-api` — hôm nay 0/3
  Ready. Vòng này bảo đảm AC-1..AC-5 trên máy; số đổi khi AC-6 chạy sau gộp (GS đẩy).

## Notes

- Known limits — chọn ở Cổng Bằng chứng 2026-12-08:
  - Ngoài-1: Hướng dẫn triển khai trong README chỉ nhắc DATABASE_URL, thiếu LISTING_KEY_SECRET; làm đúng hướng dẫn thì tin thuê ngắn hạn trả lỗi 503.
  - Ngoài-2: Ô kiểm «chế độ mở» của lệnh dựng thử dùng mẫu chữ khớp nhầm cả dòng «KHÔNG ĐẠT /health», nên có thể báo đạt khi máy chủ thử đã hỏng.
  - Ngoài-3: Ô kiểm bỏ cấu hình khung coi mọi lần vercel build đỏ là đạt, kể cả khi đỏ vì lý do khác như mạng hỏng.
  - Ngoài-5: Vercel có thể dựng thêm một hàm phụ từ api/[...route].ts ngoài lối vào Hono chính; người gọi API không thấy khác biệt.
  - Ngoài-6: Cùng lỗi mẫu chữ của Ngoài-2, ghi ở một lượt soát khác.
  - Ngoài-7: Cùng lỗi thiếu LISTING_KEY_SECRET của Ngoài-1; lệnh kiểm bản chạy vẫn báo đạt khi tin ngắn hạn trả 503.
  - Ngoài-8: Cùng lỗi đối chứng dương rỗng của ô «chế độ mở» (Ngoài-2), ghi theo hình mẫu «khẳng định âm một mình».
