---
schema_version: 1
feature: DB máy thu tự lên sau khi Mac mini khởi động lại đột ngột và có người đăng nhập, không cần ai bật tay
slug: db-tu-len-sau-khoi-dong
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli, docs]
status: draft
approved_by:
design_doc: docs/superpowers/specs/2026-12-21-db-tu-len-sau-khoi-dong-design.md
---

# Acceptance Contract: db-tu-len-sau-khoi-dong

## Context

17/12 Mac mini khởi động lại đột ngột, DB nằm chết 2 giờ 8 phút: 1 giờ 43 phút chờ người đăng nhập, 25 phút do Lima 2.2.0 đọc nhầm số tiến trình cũ.
Lima 2.3.1 đã sửa lỗi thứ hai. Nguyên nhân, chứng cứ: `docs/research/db-khong-tu-len-1712.md`.

«Dấu vết 17/12» nghĩa là `ha.pid` và `vz.pid` cùng ghi số của một tiến trình lạ còn sống, và không ai nghe ở `ha.sock`.

Vai nền: miễn «con số trên màn đổi». Source input: hàng HT73 của `docs/plan/lo-trinh.json`.

## Criteria

### AC-1 — Lima 2.3.1 lên được từ dấu vết 17/12
Given một máy ảo thử tách riêng, dựng bằng Lima 2.2.0, bị giết đột ngột, mang dấu vết 17/12,
When khởi động colima,
Then với 2.2.0 thì hỏng đúng dòng lỗi 17/12; với 2.3.1 thì lên, container `unless-stopped` tự chạy, và tiến trình lạ còn sống. Hai tệp số trỏ tiến
trình đã chết thì 2.3.1 cũng lên.

### AC-2 — Dữ liệu còn nguyên và lùi được
Given máy ảo thử ấy có một bảng PostgreSQL 100.000 dòng,
When lên bằng 2.3.1, rồi dừng và lên lại bằng 2.2.0,
Then cả hai lần số dòng và tổng băm của bảng bằng lúc đầu.

### AC-3 — Lệnh áp từ chối khi chưa đủ điều kiện
Given lệnh áp cho Mac mini,
When thiếu một trong các điều: đúng máy, cờ cho phép, khoá `s4` do chính lượt áp giữ, không container nào chạy ngoài `one-invest-db`, không lượt sao lưu hay nạp nào đang
chạy, bản sao lưu DB dưới 24 giờ, gói 2.3.1 đã tải, còn ít nhất 200 GB trống,
Then lệnh thoát khác 0, nêu điều thiếu, và chưa gọi lệnh nào làm đổi máy. Không cờ thì chỉ in kế hoạch.

### AC-4 — Trên Mac mini DB tự lên từ dấu vết 17/12
Given Mac mini trong khung giờ Mạnh cho, Lima đã nâng, máy ảo đã dừng, mang dấu vết 17/12,
When launchd nạp lại tác vụ colima, không ai gõ thêm lệnh,
Then DB trả lời trong 3 phút; tiến trình lạ còn sống; launchd giữ colima; số dòng của mọi bảng `public` bằng lúc trước; tổng thời gian DB không trả lời dưới 10
phút. Quá 10 phút thì lùi. Đo khi áp, sau chữ ký.

### AC-5 — Tài liệu vận hành nói đúng
Given `docs/ops/runtime-map.md`, mục «DB local tự khởi động»,
When DB không lên sau khi máy khởi động lại,
Then mục ấy cho biết: phải có người đăng nhập trước; cách nhận ra lỗi số tiến trình cũ; cách gỡ mà không giết nhầm chương trình lạ; bản Lima tối
thiểu 2.3.0. (judgment)

## Coverage

Quét tay theo bảng phủ ca của thiết kế mục 4:

- Trục A — hai tệp số: tiến trình lạ còn sống · đã chết · không có [thước CE: ba nhánh của `ReadPIDFile` trong mã Lima 2.2.0] → AC-1, AC-2
- Trục B — bản Lima: 2.2.0 · 2.3.1 · 2.3.1 rồi lùi 2.2.0 [thước CE: bản đang cài và bản Homebrew hôm nay] → AC-1, AC-2
- Trục C — nơi chạy: máy ảo thử · Mac mini · lần khởi động máy thật [thước CE: ba nấc tăng dần độ thật] → AC-1, AC-4; lần khởi động máy thật ngoài phạm vi, xem Đường đo

## Đường đo

- Thước: DB tự lên sau lần máy khởi động lại · số từ: giờ đăng nhập trong `last` so với giờ `one-invest-db` khởi động trong `docker inspect`, ở lần khởi động lại đột ngột kế tiếp · bảo đảm bởi: AC-4

## Out of scope

- Đoạn chờ người đăng nhập sau khi máy khởi động lại (FileVault): hàng không đổi, trừ khi Hỏi-2 chọn khác.
- Khởi động lại Mac mini để thử.
- Lima và colima của M5: chỉ dùng máy ảo thử tách riêng.
- Tìm lý do máy khởi động lại 17/12: có dấu hiệu mất nguồn điện, chưa chắc chắn.
- Đổi plist của Homebrew hay thêm tác vụ launchd mới.

## Notes

- Nguyên nhân gốc đã biết nên các câu «chưa xác định» trong hồ sơ HT7 phải sửa theo.
- Bước áp cần lời riêng của Mạnh. Đủ năm thứ của việc áp: `ap-may-thu.md`.
- Cần tải một tệp về M5: `lima-2.3.1-Darwin-arm64.tar.gz`, 52,8 MB, từ trang phát hành GitHub của lima-vm/lima, SHA-256 `79d2b6c3…4198bc1`. Mac mini nhận gói qua Homebrew.
- Dưới mục tiêu cỡ: không gộp với HT7 vì HT7 chỉ sửa lệnh kiểm.
- Đường nền hạ tầng chưa chạy.
