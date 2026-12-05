---
schema_version: 1
feature: Nâng Next.js của app lên 16.4.6 để hết cảnh báo bảo mật đã biết và hết lỗi next build xen kẽ dưới agent
slug: nang-nextjs-16-4-2
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [app, cli]
status: implemented
design_doc: docs/superpowers/specs/2026-11-19-nang-nextjs-16-4-2-design.md
veto_state:
veto_opened_at:
approved_by: Mạnh
approved_at: 2026-12-05
---

# Acceptance Contract: nang-nextjs-16-4-2

## Context

Mạnh chốt 18/11 ở phiên N1: mở hàng riêng nâng Next.js. `main` đang ở 16.4.2, bản dính cảnh báo bảo mật; bản vá là 16.4.5, mới
nhất cùng nhánh là 16.4.6, đích khuyến nghị (slug giữ tên cũ theo lời giao của giám sát). Dưới agent, `next build` của 16.4.2 chặn lần đầu bằng
`SecurityFatalError` rồi cho lần chạy lại qua, nên kết quả xen kẽ: đo 18/11 được 3/6 lần lỗi; bỏ biến agent 2/2 lần đạt.

Vùng: `app/package.json`, `app/package-lock.json`, `app/next.config.ts`, `.claude/launch.json`, `_acceptance/nang-nextjs-16-4-2/**`. Nâng mà buộc sửa
`app/src/proxy.ts` hay auth thì dừng và báo giám sát (t3_paths).

## Criteria

### AC-1 — Build đạt 10 lần liên tiếp dưới biến agent
Given bản đã nâng và biến `CLAUDECODE=1`, `AI_AGENT=claude-code`,
When xoá `.next` rồi chạy `next build` 10 lần liên tiếp,
Then cả 10 lần thoát 0 và không có dòng cảnh báo lỗ hổng; một lượt build thêm không có hai biến ấy cũng thoát 0; đối chứng
trong cùng lượt: app tối giản dùng `next@16.4.2` dưới cùng biến phải thoát khác 0 ở lần đầu với `SecurityFatalError`, không
thì lượt đo không có giá trị.

### AC-2 — Đúng bản đích, hết cảnh báo của next
Given `app/`,
When đọc `package.json`, `package-lock.json`, bản cài và chạy `npm audit`,
Then `next` và `eslint-config-next` cùng là 16.4.6 ở cả ba chỗ (sáu cặp), `npm audit` và `npm audit --omit=dev` chạy thành công
và không còn dòng `next`; đối chứng: lock của `main` trước khi nâng phải bị cả hai lệnh báo mục `next`.

### AC-3 — Route handler tự nén không làm sai phản hồi
Given bản dựng đang chạy bằng `next start`,
When gọi `/api/v1/markets`, `/api/v1/listings?limit=50`, `/api/v1/asset-stats?market=vn-hanoi` với `identity`, `gzip`, `br`,
`gzip, deflate, br`,
Then cả ba API trả 200 và có dữ liệu; khách `identity` không bị nén; khách chỉ nhận `br` nhận bản không nén, đúng JSON; khách
`gzip` và khách giống trình duyệt (`gzip, deflate, br`) nhận `gzip`, giải nén một lần ra đúng JSON; `content-length` nếu có khớp số
byte; `/api/zalo-media` chưa đăng nhập vẫn 404. «Đúng JSON» là so nội dung, bỏ `generatedAt` và thứ tự dòng.
(Sửa ở Cổng Phạm vi duyệt lại — Mạnh «HT14 AC-3: duyệt» 2026-12-05: bộ nén của `next start` ở 16.4.6 chỉ có gzip, deflate, identity.)

### AC-4 — Proxy và chuyển hướng giữ nguyên
Given bản dựng đang chạy,
When gọi `/ops`, `/ops/review`, `/ops/sources?x=1` không phiên, API ops không phiên, ba đường chuyển hướng cũ, trang chủ, rồi
đăng nhập tài khoản ops thử ở DB local và gọi lại,
Then trang ops không phiên về 307 `/login`; `/api/v1/ops/audit` không phiên trả đúng mã đã đo trên 16.4.2; có phiên thì
`/ops/review` và `/api/v1/ops/audit` trả 200; `/deals` 307 `/ops/deals`; `/so-sanh` 301 `/compare` giữ query;
`/phuong-phap` 301 `/methodology`; `/` 200.

### AC-5 — Bản đồ MapLibre chạy trên bản dựng
Given bản dựng đang chạy và trình duyệt thật,
When mở `/vn/hanoi`,
Then `/maplibre-gl-worker.mjs` trả 200 kiểu JS, đúng từng byte tệp `public/`; bản đồ vẽ canvas; trình duyệt tải worker; console
không có lỗi worker.

### AC-6 — Hồi quy
Given cây sau khi nâng,
When chạy `feature_loop.suite_keys` phần app (`app`, `app_ui`, `ui_lint_rules`),
Then tất cả thoát 0.

### AC-7 — Cấu hình chạy data-api trên DB local
Given `.claude/launch.json`,
When khởi động cấu hình `data-api-local` trong môi trường không có `DATABASE_URL`,
Then data-api lên và `/health` trả `{"status":"ok"}`; đối chứng: cấu hình `data-api` cũ trong cùng môi trường phải dừng với
«DATABASE_URL environment variable is required».

## Coverage

Trục (thước CE: ghi chú phát hành 16.4.3–16.4.6, `npm audit`, luồng của `app/src/proxy.ts` và `app/next.config.ts`):

- Môi trường build: dưới biến agent · không biến agent. [AC-1. Rào `agentUpgrade` vẫn còn, chỉ không kích hoạt khi 16.4.6 chưa có lỗ hổng được công bố]
- Bề mặt có thể đổi hành vi: route handler · proxy và chuyển hướng · tài nguyên tĩnh và worker bản đồ · trang render. [AC-3, AC-4, AC-5, AC-6]
- Cách khách gọi API: `identity` · `gzip` · `br` · `gzip, deflate, br` (trình duyệt). [AC-3]
- Quyền: chưa đăng nhập · đã đăng nhập vai ops. [AC-3, AC-4]
- Chỗ khai phiên bản: `package.json` · `package-lock.json` · bản cài. [AC-2]
- Phạm vi audit: cả cây phụ thuộc · chỉ production (`--omit=dev`). [AC-2]
- Cấu hình chạy máy local: data-api có DB · thiếu DB. [AC-7]

Core → AC-1…AC-7. Later: tắt rào `agentUpgrade` (chờ câu Cổng Phạm vi). Never: nâng bản chính, dọn 25 cảnh báo của gói khác.

## Quyết định của Mạnh

Mạnh trả lời hai câu trong `cau-cong-pham-vi.md` ngày 19/11 bằng lời «theo khuyến nghị cả ba»: nâng lên 16.4.6 và giữ nguyên rào
`experimental.agentUpgrade`.

## Khác gì so với lúc Mạnh trả 19/11

- Nhánh đã gộp `main` mới `5a418983c` (33 commit sau `fa182946c`, gồm MH1, HT3, HT5). Hai câu Mạnh trả 19/11 giữ nguyên hiệu
  lực (giám sát xác nhận 24/11).
- Main không đổi `app/package.json`, `app/package-lock.json`, `app/next.config.ts`, `app/src/proxy.ts` hay bản đồ; 60 tệp `app/`
  đổi, trong đó một route API (`/api/v1/ops/labels/[itemId]/review`) nằm ngoài ba API AC-3 đo. Tiêu chí, eval, đích 16.4.6 không đổi.
- Gộp thêm `main` `caadfbb1c` (25/11, gồm HT6 #539); vẫn không đổi bốn tệp trên.
- Giám sát giao thêm 25/11 (HT14): cấu hình `data-api-local` của `.claude/launch.json` (AC-7) và tiêu chí `npm audit --omit=dev`
  không còn dòng `next` (AC-2). Không chạm hai câu Mạnh đã chốt.
- Gộp thêm `main` `10be50c3f` (05/12, 139 commit); vẫn không đổi `app/package.json`, `app/package-lock.json`, `app/next.config.ts`,
  `app/src/proxy.ts`, `.claude/launch.json`. `main` vẫn ở 16.4.2.
- Soát lại cảnh báo 05/12 (`npm audit` trên lock `main`): bảy cảnh báo `next`, tất cả phủ đến `<=16.4.4`, nên 16.4.6 vẫn sạch;
  đích không đổi. Next đã ra 16.5.0 (bản phụ mới), không đổi đích vì Mạnh chốt 16.4.6 và 16.5 thêm thay đổi hành vi chưa đo.
- Đường nền đo lại trên cây mới (soát M5, lượt `e4cbb020a-20261205T052850`, cây `e4cbb020a` = nhánh gộp `main` `f181dc3ed`, Next
  vẫn 16.4.2): job app xanh, 1375/1420 đạt, 0 đỏ, 11 bỏ qua, 221 s (giờ M5 05:28:50–05:32:39 +0700).

## Out of scope

Khởi động lại dev server Ops :3456 sau khi gộp (việc của giám sát). 25 cảnh báo `npm audit` của các gói khác. Nâng bản chính.
