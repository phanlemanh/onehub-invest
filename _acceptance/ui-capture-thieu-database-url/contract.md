---
schema_version: 1
feature: Chụp màn hình trang /ops mà quên đặt DATABASE_URL thì công cụ dừng với lời rõ, không ghi vào DB chung
slug: ui-capture-thieu-database-url
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: draft
approved_by:
approved_at:
---

# Acceptance Contract: ui-capture-thieu-database-url

## Context

`scripts/ui-capture.sh` chụp trang `/ops` bằng tài khoản thử do `scripts/dev-ops-account.mjs` tạo. Script đó đọc DATABASE_URL, thiếu thì
rơi về DB chung :5433, đã xảy ra hai lần ngày 03/12. Mã đã viết trước hồ sơ này theo lời giao của GS 04/12. Rào nằm ở
`scripts/ui-capture-rao-db.mjs`, do `ui-capture.sh` gọi trước mọi bước khác. `ui-capture.sh` là tệp của kho, không chép từ kit.

## Criteria

- AC-1: Given URL có đường `/ops` hoặc `/ops/**` (kể cả `?tab=1`, `/vn/../ops/x`) và DATABASE_URL vắng, rỗng hay chỉ khoảng trắng, When chạy `ui-capture.sh`, Then thoát 8, lời lỗi nêu «thiếu DATABASE_URL — dừng», bước chụp không được gọi, không tạo thư mục ảnh.
- AC-2: Given URL `/ops/**` và DATABASE_URL có giá trị, When chạy, Then bước chụp được gọi với đúng URL và đúng DATABASE_URL.
- AC-3: Given URL ngoài `/ops` (kể cả `/opsx`) và không có DATABASE_URL, When chạy, Then bước chụp vẫn được gọi; Given URL không đọc được, Then thoát 2 và bước chụp không được gọi.
- AC-4: Given bản chép bỏ lời gọi rào, bỏ mã thoát 8, hay rào không nhận `/ops`, When chạy ca thiếu DATABASE_URL, Then bước chụp bị gọi — chứng tỏ phép đo của AC-1 thấy được lỗi.

## Coverage

- Loại trang × trạng thái biến: `/ops` và ngoài `/ops` × vắng, rỗng, khoảng trắng, có giá trị (AC-1, AC-2, AC-3).
- Cấy lỗi ở cả hai tệp (AC-4).

## Out of scope

- Gọi thẳng `ui-capture-login.mjs` hay `dev-ops-account.mjs`: không qua rào này; đường dùng chung khai trong `capture.ui` là `ui-capture.sh`.
- DATABASE_URL người gọi đặt rõ trỏ :5433 vẫn được đi; hàng này chỉ chặn việc rơi về mặc định.

## Notes

- Ca kiểm kín: chép hai tệp vào thư mục tạm, bước chụp là tệp giả. Không DB, không app, không trình duyệt.
