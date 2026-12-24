---
slug: luot-chay-tren-ops
at: 2026-12-23T23:04:51Z
route: http://localhost:3464/proto-bt6b
material: real-components
context: static-frame
context_scenes: [day-du--desktop-1280--light.png, ngan-luot--desktop-1280--light.png]
reaction: nac-1 (gửi ảnh trong thẻ)
options:
divergence: skipped — khuôn lưới tác vụ và ngăn lượt có sẵn trong danh mục của kho (solution-dev-ops-1)
ds_skill: onehub-ui
states: [day-du, dang-tai, loi, trong, so-cu, may-chu, ngan-luot, tab-hong, chua-do]
breakpoints: [mobile-375, desktop-1280]
themes: [light, dark]
patched: 5
deferred: 1
---
# design-pass — luot-chay-tren-ops

Vật mẫu là chính `luot-chay.tsx` và `luot-chay-ngan.tsx` đặt trong khung Ops thật. Số lấy từ nhật ký máy thu lúc 05:52 ngày 24/12, không đọc DB.
Mã bản mẫu nằm ở nhánh cục bộ `proto/luot-chay-tren-ops`, vào nhánh của vòng ở bước viết mã. Trang mẫu không nằm trong cây; các vùng khác của trang Thu thập không dựng vì chúng đọc DB.
Đo ở 390 px: trang, thân trang và ngăn đều không cuộn ngang; không lỗi trang nào ở 36 ảnh.

## Ma trận capture

| state | breakpoint | theme | file |
|---|---|---|---|
| chua-do | desktop-1280 | dark | evidence/design-pass/chua-do--desktop-1280--dark.png |
| chua-do | desktop-1280 | light | evidence/design-pass/chua-do--desktop-1280--light.png |
| chua-do | mobile-375 | dark | evidence/design-pass/chua-do--mobile-375--dark.png |
| chua-do | mobile-375 | light | evidence/design-pass/chua-do--mobile-375--light.png |
| dang-tai | desktop-1280 | dark | evidence/design-pass/dang-tai--desktop-1280--dark.png |
| dang-tai | desktop-1280 | light | evidence/design-pass/dang-tai--desktop-1280--light.png |
| dang-tai | mobile-375 | dark | evidence/design-pass/dang-tai--mobile-375--dark.png |
| dang-tai | mobile-375 | light | evidence/design-pass/dang-tai--mobile-375--light.png |
| day-du | desktop-1280 | dark | evidence/design-pass/day-du--desktop-1280--dark.png |
| day-du | desktop-1280 | light | evidence/design-pass/day-du--desktop-1280--light.png |
| day-du | mobile-375 | dark | evidence/design-pass/day-du--mobile-375--dark.png |
| day-du | mobile-375 | light | evidence/design-pass/day-du--mobile-375--light.png |
| loi | desktop-1280 | dark | evidence/design-pass/loi--desktop-1280--dark.png |
| loi | desktop-1280 | light | evidence/design-pass/loi--desktop-1280--light.png |
| loi | mobile-375 | dark | evidence/design-pass/loi--mobile-375--dark.png |
| loi | mobile-375 | light | evidence/design-pass/loi--mobile-375--light.png |
| may-chu | desktop-1280 | dark | evidence/design-pass/may-chu--desktop-1280--dark.png |
| may-chu | desktop-1280 | light | evidence/design-pass/may-chu--desktop-1280--light.png |
| may-chu | mobile-375 | dark | evidence/design-pass/may-chu--mobile-375--dark.png |
| may-chu | mobile-375 | light | evidence/design-pass/may-chu--mobile-375--light.png |
| ngan-luot | desktop-1280 | dark | evidence/design-pass/ngan-luot--desktop-1280--dark.png |
| ngan-luot | desktop-1280 | light | evidence/design-pass/ngan-luot--desktop-1280--light.png |
| ngan-luot | mobile-375 | dark | evidence/design-pass/ngan-luot--mobile-375--dark.png |
| ngan-luot | mobile-375 | light | evidence/design-pass/ngan-luot--mobile-375--light.png |
| so-cu | desktop-1280 | dark | evidence/design-pass/so-cu--desktop-1280--dark.png |
| so-cu | desktop-1280 | light | evidence/design-pass/so-cu--desktop-1280--light.png |
| so-cu | mobile-375 | dark | evidence/design-pass/so-cu--mobile-375--dark.png |
| so-cu | mobile-375 | light | evidence/design-pass/so-cu--mobile-375--light.png |
| tab-hong | desktop-1280 | dark | evidence/design-pass/tab-hong--desktop-1280--dark.png |
| tab-hong | desktop-1280 | light | evidence/design-pass/tab-hong--desktop-1280--light.png |
| tab-hong | mobile-375 | dark | evidence/design-pass/tab-hong--mobile-375--dark.png |
| tab-hong | mobile-375 | light | evidence/design-pass/tab-hong--mobile-375--light.png |
| trong | desktop-1280 | dark | evidence/design-pass/trong--desktop-1280--dark.png |
| trong | desktop-1280 | light | evidence/design-pass/trong--desktop-1280--light.png |
| trong | mobile-375 | dark | evidence/design-pass/trong--mobile-375--dark.png |
| trong | mobile-375 | light | evidence/design-pass/trong--mobile-375--light.png |

## Cảnh ngữ-cảnh

- day-du--desktop-1280--light.png: vùng nằm trong khung Ops, vào từ thanh bên «Thu thập».
- ngan-luot--desktop-1280--light.png: bấm tên tác vụ mở ngăn; đóng thì về đúng chỗ.

## Findings

### Nhóm 1 — vá-được-trong-từ-vựng-token (đã vá tại chỗ)

- Trên điện thoại hàng có lượt hỏng nhìn vẫn «Xong» vì cột hỏng nằm ngoài khung: đưa dải 7 ngày lên cột hai.
- Ngăn trên điện thoại cắt mất cột Kết quả: đưa Kết quả lên trước Thời lượng.
- Hàng «Hệ thống» chen trước mã nguồn: xếp sau mọi S0x.
- Chú thích chỉ nêu nguồn chưa đo: thêm nhóm «Mới đo một phần» (S03, S06), theo phát hiện của người phản biện.
- Dải 7 ngày lệch lề so với tiêu đề cột: canh lại.

### Nhóm 2 — đòi-đổi-DS/component (chờ Gate 1)

- Nút đóng của Sheet có nhãn đọc màn tiếng Anh «Close» (thành phần gốc của ReUI, mọi ngăn của app đều vậy): đề xuất ghi hạn chế đã biết.
