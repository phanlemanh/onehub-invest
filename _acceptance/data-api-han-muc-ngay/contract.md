---
schema_version: 1
feature: Mỗi khoá khách có hạn mức lượt gọi theo ngày giờ VN, đếm nguyên tử trong Postgres theo khách; vượt trần nhận 429 kèm Retry-After tới 0h giờ VN; mọi phản hồi có khoá mang X-RateLimit-Limit/Remaining; đếm hỏng thì đóng 503 (PB15)
slug: data-api-han-muc-ngay
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [api]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-02T09:52:48Z
design_doc: docs/superpowers/specs/2026-12-02-data-api-han-muc-ngay-design.md
---

# Acceptance Contract: data-api-han-muc-ngay

## Context

Hàng PB15 của lộ trình (đợt quản lý khách API, ROADMAP §3 mục 65 câu 5; mốc MSA hạn 09/12). Sau PB14 khoá hợp lệ gọi không giới
hạn. Hàng này đếm lượt gọi mỗi ngày của khách vào `api_usage_daily` (PB13) bằng một câu nguyên tử, chặn ở trần `daily_call_quota`
của thoả thuận đang hiệu lực. Nhánh đứng trên PB14 (chưa gộp). Không migration mới. Phương án: design §2.

## Criteria

- AC-1: Given DB thử dựng từ migration (có 141), một khoá có thoả thuận `{L0}` trần `daily_call_quota = 5`, When gọi `/v1/markets`
  sáu lần tuần tự, Then lượt 1–5 trả đúng mã của handler, lượt 6 trả 429 `DAILY_QUOTA_EXCEEDED` với `Retry-After` bằng số giây tới
  00:00 giờ VN kế tiếp (sai lệch ≤ 2 s, ≥ 1), handler không chạy ở lượt 6 (0 truy vấn dữ liệu, đếm qua bộ đếm `pool.query`; đối
  chứng: lượt 1–5 có truy vấn dữ liệu); sau sáu lượt `api_usage_daily.calls` của khoá hôm nay = 5; thông điệp ghim «PB15 trần sai:
  lượt <n> <mã>» / «PB15 Retry-After sai: <giây>» / «PB15 đếm sai: calls=<n>».
- AC-2: Given cùng DB, When gọi bằng khoá trần 5 rồi gọi không khoá ở chế độ mở, `/health`, `/openapi.json`, và gọi bằng khoá thiếu
  lớp (403) và khoá lạ (401), Then mọi phản hồi của lời gọi có khoá hợp lệ mang `X-RateLimit-Limit: 5` và `X-RateLimit-Remaining`
  lần lượt 4, 3, 2, 1, 0 rồi 0 ở lời gọi 429; lời gọi không khoá không mang hai header; lời gọi 401 và 403 không tăng `calls` (đọc
  DB trước và sau); khoá không có thoả thuận hiệu lực gọi `/v1/deals/x` → 410, không header, không đếm; hạ trần thoả thuận từ 5
  xuống 2 sau ba lượt (xoá đệm khoá) → lời gọi kế 429 với `X-RateLimit-Limit: 2`, `Remaining: 0`, `calls` giữ 3; thông điệp ghim
  «PB15 header sai: <lời gọi> <header>» / «PB15 đếm lời gọi bị chặn: <mã>» / «PB15 hạn mức rỗng sai: <gì>» / «PB15 hạ trần sai: <gì>».
- AC-3: Given cùng DB, When (a) 20 lời gọi đồng thời bằng một khoá trần 10, (b) một khách có hai khoá, trần 5, gọi tuần tự khoá
  một ba lần rồi khoá hai ba lần, (c) một khách có hai khoá, trần 10, 20 lời gọi đồng thời chia đều hai khoá, Then (a) đúng 10 lời
  gọi qua, đúng 10 lời gọi 429, `calls` = 10; (b) lượt thứ sáu (khoá hai, lần ba) trả 429, tổng `calls` hai khoá = 5; (c) đúng 10
  lời gọi qua, tổng `calls` hai khoá = 10 (trần theo khách chính xác, không biên vượt); thông điệp ghim «PB15 đồng thời vượt trần:
  qua=<n> calls=<n>» / «PB15 trần theo khách sai: lượt <n> <mã>» / «PB15 vượt trần khác khoá: qua=<n> tong=<n>».
- AC-4: Given middleware dựng với đồng hồ giả, When gọi tới trần lúc 23:59:59 giờ VN rồi gọi lúc 00:00:00 ngày kế, Then lúc
  23:59:59 lời gọi vượt trần trả 429 với `Retry-After: 1`; lúc 00:00:00 lời gọi qua, `X-RateLimit-Remaining` = trần − 1, và DB có
  dòng mới cho ngày kế (ngày cũ giữ nguyên số); ngày ghi là ngày giờ VN, không phải ngày UTC (đối chứng: 07:30 giờ VN = 00:30 UTC
  cùng ngày VN, 06:30 giờ VN là ngày VN hôm đó dù UTC là hôm trước); thông điệp ghim «PB15 ngày sai: <giờ VN> <ngày ghi>».
- AC-5: Given cùng DB, When (a) đổi tên `api_usage_daily` (đổi lại trong `finally`) rồi gọi bằng khoá hợp lệ đã đệm, (b) middleware hạn
  mức dựng với pool trỏ cổng không có máy chủ (khoá đã qua xác thực), Then cả hai trả 503 `USAGE_UNAVAILABLE`, handler không chạy,
  thân không chứa chữ lỗi pg (`relation`, `api_usage_daily`, `ECONNREFUSED`); không ô nào 200; thông điệp ghim «PB15 đếm hỏng mà
  mở: <ô> <mã>».
- AC-6: Given cây sau hàng, When (a) chạy mọi test data-api (`test/*.test.ts`) trên cụm dùng một lần có 141 và typecheck, (b) chạy
  cùng phép đo trên bản chép ở thư mục tạm qua tám ô phá — (goc) · (bo-tran) luôn tăng đếm và cho qua · (doc-roi-ghi) bỏ khoá khách,
  đọc tổng rồi ghi ở hai câu riêng · (bo-khoa-khach) bỏ khoá tư vấn theo khách · (mo-khi-loi) lỗi đếm cho qua · (gio-utc) ngày theo UTC · (bo-header) không gắn header hạn mức · (dem-ca-429)
  lời gọi 429 vẫn tăng `calls`, Then (a) tất cả xanh; (b) goc xanh; bo-tran: AC-1 đỏ «PB15 trần sai: lượt 6 200»; doc-roi-ghi: AC-3
  đỏ «PB15 đồng thời vượt trần»; bo-khoa-khach: AC-3 đỏ «PB15 vượt trần khác khoá»; mo-khi-loi: AC-5 đỏ «PB15 đếm hỏng mà mở: thieu-bang 200»; gio-utc: AC-4 đỏ «PB15 ngày sai»;
  bo-header: AC-2 đỏ «PB15 header sai»; dem-ca-429: AC-1 đỏ «PB15 đếm sai: calls=6».

## Coverage

- Bỏ quét hình thái: không gian liệt trọn ở design §3 (lượt so với trần, số khoá, đồng thời, ranh ngày, kết cục lời gọi, kho đếm,
  không khoá) — các chiều là tập đóng của lược đồ 141 và luật mục 65 (sổ: `bỏ coverage-scan`).
- Trục A — lượt so với trần [AC-1]
- Trục B — header, lời gọi không đếm, hạn mức rỗng, hạ trần giữa ngày [AC-2]
- Trục C — đồng thời một khoá, hai khoá tuần tự, hai khoá đồng thời [AC-3]
- Trục D — ranh ngày giờ VN [AC-4]
- Trục E — kho đếm hỏng [AC-5]
- Trục F — không lan, chiều đỏ bảy ô [AC-6]

## Đường đo

- «Trần 5 lượt: lượt thứ 6 → 429 kèm Retry-After tới 0h giờ VN»: ca AC-1.
- «Mọi phản hồi mang X-RateLimit-Limit/Remaining»: ca AC-2.
- «Số trong api_usage_daily khớp số lời gọi»: theo Hỏi-1 (design §2.3). Khuyến nghị: `calls` = số lời gọi ĐÃ PHỤC VỤ (khác 429) —
  ca AC-1 (calls = 5 sau sáu lời gọi) và AC-3 (đồng thời). Nếu Mạnh chọn lối khác (đếm cả 429), AC-1 đổi thành calls = 6.

## Out of scope

- Hạn mức tin có liên hệ `contact_listings` và khối `listAgent` (PB18); trang xem lượt dùng `/ops/api-clients` (PB16).
- Chỉnh con số hạn mức sau một tuần đo (mục 65 câu 5) — việc vận hành; đổi role đăng nhập (AH2); áp cloud (lời riêng của Mạnh).
- Cập nhật `docs/ROADMAP.md` §2, §4 — GS làm lúc gộp.

## Notes

- Nhánh `feat/data-api-han-muc-ngay` cắt từ `feat/data-api-kiem-khoa-khach-tu-db` (PB14, chưa gộp).
- Known limits — chọn ở Cổng Bằng chứng 2026-12-05:
  - Ngoài-1: Một khách gọi dồn có thể giữ hết kết nối của bản chạy tới 2 giây, khách khác trên cùng bản chạy phải chờ hoặc nhận 503.
  - Ngoài-2: Lời gọi của cùng một khách xếp hàng tuần tự; bắn nhiều lời gọi song song thì một phần nhận 503 dù còn hạn mức.
  - Ngoài-5: Khi mạng tới DB treo (không từ chối), lời gọi có khoá treo tới hạn của hàm thay vì nhận 503 ngay.
  - Ngoài-6: Test hạn mức chạy bằng chủ bảng, chưa đo bằng role đăng nhập riêng của data-api; đổi role (hàng AH2) phải đo lại.
