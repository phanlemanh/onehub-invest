---
slug: bieu-do-chuan-dau-ra-theo-ngay
at: 2026-12-26T05:13:00Z
route: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/discovery/ban-mau.html
material: static
context: static-frame
context_scenes: []
reaction: nac-2 (bản mẫu bấm được gửi kèm thẻ Cổng Phạm vi)
options: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/discovery/ban-mau.html
divergence: opened
ds_skill: onehub-ui
states: [dem-dau, khong-ngay-cu, sau-30-dem, huong-b]
breakpoints: [mobile-375, desktop-1280]
themes: [light, dark]
patched: 6
deferred: 1
---
# design-pass — bieu-do-chuan-dau-ra-theo-ngay

Bản mẫu là một tệp tĩnh dùng token màu của app, không phải trang thật: lời giao của giám sát là chưa viết mã và không truy vấn DB ở bước này, mà trang thật cần
cả hai. Số ở cột là số thật đếm từ tệp bản thu ngày 26/12; số «đủ» và bốn chuẩn của ngày 26/12 là kết quả thật của lệnh BT21. Cảnh «sau 30 đêm» có đường
và dấu là số minh hoạ, ghi rõ trên hình.

## Hướng

| Tên | Trục | Động cơ | Đánh đổi |
|---|---|---|---|
| A: mọi nguồn cùng lúc (khuyên) | nhìn quét | mở trang là thấy nguồn nào khác thường, không phải bấm | khối dài, khoảng 1.800 px ở màn máy tính |
| B: chọn từng nguồn | nhìn sâu | khối gọn trong một màn, hình to | phải bấm sáu lần mới xem hết |

## Ma trận capture

| state | breakpoint | theme | file |
|---|---|---|---|
| dem-dau, 60 ngày | desktop-1280 | light | evidence/design-pass/dem-dau--desktop-1280--light.png |
| dem-dau, 30 ngày | desktop-1280 | light | evidence/design-pass/dem-dau-30-ngay--desktop-1280--light.png |
| dem-dau, 60 ngày | mobile-375 | light | evidence/design-pass/dem-dau--mobile-375--light.png |
| khong-ngay-cu | desktop-1280 | light | evidence/design-pass/khong-ngay-cu--desktop-1280--light.png |
| sau-30-dem | desktop-1280 | light | evidence/design-pass/sau-30-dem--desktop-1280--light.png |
| sau-30-dem | desktop-1280 | dark | evidence/design-pass/sau-30-dem--desktop-1280--dark.png |
| huong-b | desktop-1280 | light | evidence/design-pass/huong-b--desktop-1280--light.png |

## Cảnh ngữ-cảnh

- Không cần: `context: static-frame`, khối nằm trong khung trang Thu thập, chỗ của các vùng khác vẽ bằng ô nét đứt.

## Findings

### Nhóm 1 — vá-được-trong-từ-vựng-token (đã vá tại chỗ)

- Chữ số cuối đè lên đường: bỏ, số đã có ở dòng dưới tiêu đề.
- Trục ghi «13 N»: đổi thành số đầy đủ, vạch chia tròn.
- Chữ giữa hình đè lên chữ mức ở 375 px: đưa lên dòng dưới tiêu đề.
- Thanh chọn cảnh tràn ngang ở 375 px: cho xuống dòng.
- Cảnh minh hoạ chỉ ghi chú ở đường, không ghi ở dấu: đưa một câu lên đầu khối.
- Mặc định 30 ngày giấu mất đợt S03 đứt giữa tháng 11: đổi mặc định sang 60 ngày.

### Nhóm 2 — đòi-đổi-DS/component (chờ Gate 1)

- Danh mục chưa có dải trạng thái theo ngày; đề xuất tạo một thành phần nhỏ trong thư mục của trang và ghi vào `catalog.md`.
