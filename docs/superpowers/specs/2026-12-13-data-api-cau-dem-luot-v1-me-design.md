# PB35 câu đếm lượt /v1/me — thiết kế

Hàng PB35 (`docs/plan/lo-trinh.json`), slug `data-api-cau-dem-luot-v1-me`, T2. Hợp đồng mới cho mục Ngoài-4 của PB28
(`_acceptance/data-api-v1-me/decisions.jsonl` dòng `d-20261212T225224Z-31`, Mạnh chọn «mở hợp đồng mới» khi ký PB28 ngày 13/12).

## Vấn đề

Câu mô tả `usage.calls` của `GET /v1/me` (mô tả trong schema `Me` của `data-api/src/contract/openapi.ts` và mục `/v1/me` của
`data-api/README.md`) liệt điều kiện «the route's data layer in that agreement». Vế này sai cho hai ca mà mã vẫn đếm:

- đường lạ (không có trong `ROUTE_LAYERS`) trả 404 — `route-layer.ts` không đặt lớp khi không route xử lý nào khớp;
- đường lớp `none` đã gỡ trả 410: `/v1/deals/*`, `/v1/asset-stats/*`, `/v1/markets/:id/insights` — `layer-grant.ts` cho qua
  lớp `none` và lớp chưa đặt; `quota.ts` đếm cả hai.

Test PB15-N3 (`data-api/test/han-muc.test.ts`) ghim hành vi này. Khách đọc tài liệu sẽ tưởng gọi đường lạ hay đường đã gỡ
không tốn lượt.

## Cách làm

Chỉ sửa chữ, không đổi hành vi mã. Câu mới, cùng nghĩa ở hai chỗ:

> a request counts once it has passed every check — a valid key, an active agreement, for a route that carries a data
> layer, that layer in your agreement, and calls still below your daily cap — whatever its result after that (404 and 410
> included, also for unknown or retired paths).

Phần «không đếm» nói rõ nhóm bị từ chối trước HOẶC TẠI bước hạn mức (giám sát sửa quy tắc 13/12 sau khi phiên chấm soát
`quota.ts`): 429 `DAILY_QUOTA_EXCEEDED` khi chạm trần và 503 `USAGE_UNAVAILABLE` khi bộ đếm hỏng phát ra ngay tại bước hạn mức
và đều không đếm; viết «trước điểm ấy» thì 503 lọt khỏi danh sách. Cộng `/v1/me` và các đường không đọc khoá (`/health`,
`/openapi.json`, `/docs`). Câu mới thêm «before or at the quota check» và gọi tên hai mã ấy; ca PB35-AC-5 kiểm cả hai qua
`/v1/me`, có chiều đỏ.

Phép kiểm máy, cùng tệp `data-api/test/v1-me.test.ts`:

1. Ca PB28-AC-7 thêm khẳng định: mô tả `usage.calls` trong `/openapi.json` nêu «unknown or retired paths» và không còn vế cũ;
   mục `/v1/me` của README nêu «unknown or retired paths». Chiều đỏ: cấy lại câu cũ vào bản sao tài liệu → hàm soát báo đúng
   hai thông điệp ghim.
2. Ca mới PB35-AC-3: trên app thật (`app.ts`), một khoá có thoả thuận gọi lần lượt bốn đường không lớp (một đường lạ, ba đường
   đã gỡ), sau mỗi lời gọi đọc `usage.calls` qua `/v1/me` của cùng app: mã đúng 404/410 và `calls` tăng đúng 1 mỗi lần. Chiều
   đỏ: app dựng cùng chuỗi middleware nhưng bản quota chỉ đếm đường mang lớp (điều câu cũ ngụ ý) → mỗi ô đỏ với thông điệp
   ghim «PB35 <đường> không được đếm».

Không chạm `data-api/src/docs/**` (PB30), middleware, hay mã route.

## Đặc tả UX

Bỏ: việc không chạm giao diện người nhìn (chỉ chữ tài liệu API và test) — xem sổ quyết định.
