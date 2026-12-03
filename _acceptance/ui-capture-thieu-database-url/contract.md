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

`scripts/ui-capture.sh` gọi `scripts/ui-capture-login.mjs`; trang `/ops` được chụp bằng tài khoản thử do `scripts/dev-ops-account.mjs` tạo.
Script đó đọc DATABASE_URL, thiếu thì rơi về DB chung :5433, đã xảy ra hai lần ngày 03/12. Mã viết trước hồ sơ này theo lời giao của GS
04/12; GS duyệt cách làm và bảo đặt rào vào `ui-capture-login.mjs` để gọi thẳng cũng bị chặn. Hai tệp là của kho, không chép từ kit.

## Criteria

Mỗi tiêu chí chạy ở cả hai lối vào: `ui-capture.sh` và gọi thẳng `ui-capture-login.mjs`.

- AC-1: Given URL có đường `/ops` hoặc `/ops/**` (kể cả `?tab=1`, `/vn/../ops/x`) và DATABASE_URL vắng, rỗng hay chỉ khoảng trắng, When chụp, Then thoát 8, lời lỗi nêu «thiếu DATABASE_URL — dừng», và không bước nào được gọi: tạo tài khoản, đọc danh sách tên, trình duyệt.
- AC-2: Given URL `/ops/**` và DATABASE_URL có giá trị, When chụp, Then bước tạo tài khoản chạy với đúng DATABASE_URL đó.
- AC-3: Given URL ngoài `/ops` (kể cả `/opsx`) và không có DATABASE_URL, When chụp, Then trình duyệt mở đúng URL và không tạo tài khoản; Given URL không đọc được, Then thoát khác 0 và không bước nào được gọi.
- AC-4: Given bản chép bỏ xét rào, rào không nhận `/ops`, hay rào luôn cho đi khi biến vắng, When chạy ca thiếu DATABASE_URL, Then bước tạo tài khoản bị gọi — phép đo của AC-1 thấy được lỗi.
- AC-5: Given các ca chụp đã ký ở `scripts/ui-capture-login.test.mjs`, When chạy lại, Then xanh hết, tệp test không đổi.

## Coverage

- Lối vào × loại trang × trạng thái biến: hai lối × `/ops` và ngoài `/ops` × vắng, rỗng, khoảng trắng, có giá trị (AC-1, AC-2, AC-3).
- Cấy lỗi ba kiểu vào bản chép (AC-4); hành vi chụp cũ giữ nguyên (AC-5).

## Out of scope

- Gọi thẳng `dev-ops-account.mjs` vẫn mặc định về :5433: đó là lệnh ghi có chủ ý của người gõ, hồ sơ `dev-ops-account` đã ký hành vi này.
- DATABASE_URL người gọi đặt rõ trỏ :5433 vẫn được đi; hàng này chỉ chặn việc rơi về mặc định.

## Notes

- Ca kiểm kín: chép hai tệp thật vào thư mục tạm; trình duyệt, bước tạo tài khoản, bước đọc tên là tệp giả. Không DB, không app.
