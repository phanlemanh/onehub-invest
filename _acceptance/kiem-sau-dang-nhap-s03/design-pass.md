---
slug: kiem-sau-dang-nhap-s03
at: 2026-12-30T02:03:00Z
route: evidence/design-pass/ban-mau.html
material: static
context: static-frame
context_scenes: [evidence/design-pass/may-hang.png]
reaction: nac-1 (gửi bản mẫu và ảnh cùng thẻ Cổng Phạm vi)
options:
divergence: skipped — hộp và hàng tài khoản đã có sẵn, chỉ thêm nhãn và lời
ds_skill: onehub-ui
states: [cho-quet, chua-co-ma, chua-dang-nhap, cho-bai, co-bai, qua-han-10, qua-han-30-dem, khong-vao-kho, mat-noi, xin-ma, ma-het-han, khong-doc-duoc]
breakpoints: [mobile-375, desktop-1100]
themes: [light, dark]
patched: 3
deferred: 0
---
# design-pass — kiem-sau-dang-nhap-s03

Bản mẫu là trang HTML riêng dùng giá trị màu của kho, dữ liệu giả, không phải component thật. Trang thật chạy cần DB và openclaw giả nên dựng ở lúc viết mã; E10 so trang thật với bản mẫu này.

## Đo trên bản mẫu

Mười hai trạng thái × hai bề ngang × sáng, tối: 48 lượt, không lượt nào cuộn ngang; tương phản chữ thấp nhất 6,01.

## Findings

- Đã vá: nhãn nằm dưới lời giải thích nên đọc sau; chuyển lên trên.
- Đã vá: «Hết hạn quét» sai khi người dùng bấm từ chối trên điện thoại; đổi thành «Chưa đăng nhập được».
- Đã vá sau phản biện: «Mất kết nối» không còn mời quét lại; thêm lúc đang xin mã, mã hết hạn, không đọc được nhật ký.
