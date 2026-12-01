---
slug: can-gia-tot-tren-invest
at: 2026-11-30T10:38:37Z
route: http://localhost:3460/vn/hanoi/listings/sale?deal=1
material: real-components
context: host-embedded
context_scenes: []
reaction: nac-1 (ghim — ảnh gửi kèm thẻ Cổng Phạm vi, Mạnh phản ứng lúc rảnh)
options:
divergence: skipped — trang Bán/Cho thuê đã có khuôn từ TR1, hàng chỉ thêm công tắc và hàng nhãn; chỗ hiện (công tắc hay bật sẵn hay trang riêng) là Hỏi-1 trên thẻ
ds_skill: onehub-ui
states: [ST-offers-loading, ST-offers-deal-list, ST-offers-deal-empty, ST-offers-error, ST-offer-deal, chế độ thường, Cần xác minh cuối, +N mở]
breakpoints: [mobile-390, desktop-1280]
themes: [light, dark]
patched: 1
deferred: 3
---
# design-pass — can-gia-tot-tren-invest

Dữ liệu: bản chép DB máy thu trên M5 (28/11). Dev server của worktree :3460 (Turbopack).

## Ma trận capture

| state | breakpoint | theme | file |
|---|---|---|---|
| ST-offers-deal-list (Hà Nội Bán, 193) | desktop-1280 | light | evidence/design-pass/deal-list--desktop-1280--light.png |
| ST-offers-deal-list | mobile-390 | light | evidence/design-pass/deal-list--mobile-390--light.png |
| ST-offers-deal-list | mobile-390 | dark | evidence/design-pass/deal-list--mobile-390--dark.png |
| Cần xác minh cuối (HCM thuê, trang 36) | desktop-1280 | light | evidence/design-pass/deal-suspect-last--desktop-1280--light.png |
| Cần xác minh cuối | desktop-1280 | dark | evidence/design-pass/deal-suspect-last--desktop-1280--dark.png |
| +N tin tương tự mở | desktop-1280 | light | evidence/design-pass/deal-similar-open--desktop-1280--light.png |
| ST-offers-deal-empty (Hải Phòng Bán) | desktop-1280 | light | evidence/design-pass/deal-empty--desktop-1280--light.png |
| ST-offers-loading | desktop-1280 | dark | evidence/design-pass/loading--desktop-1280--dark.png |
| chế độ thường | desktop-1280 | light | evidence/design-pass/normal-list--desktop-1280--light.png |
| ST-offer-deal (Trang tin) | desktop-1280 | light | evidence/design-pass/offer-deal--desktop-1280--light.png |

390 px: scrollWidth = clientWidth = 390 (không cuộn ngang).

## Cảnh ngữ-cảnh

- Không cần: host-embedded, route thật của trang Bán/Cho thuê.

## Findings

### Nhóm 1 — vá-được-trong-từ-vựng-token (đã vá tại chỗ)

- Dòng đếm ở trạng thái trống đọc «0 căn giá tốt · 0 căn có số · tin cần xác minh xếp cuối» → rút còn «0 căn giá tốt cấp dự án».

### Nhóm 2 — đòi-đổi-DS/component (chờ Gate 1)

- Thẻ có thể mang hai Badge chữ «Chưa xác minh» khác nghĩa: hàng nhãn (giá tốt chưa gọi xác minh) và cạnh «Xem số» (số suy ra — nhãn có sẵn của TR1). Thuộc Hỏi-2; đề xuất giữ, mỗi nhãn có lời giải thích riêng.
- Nhiều môi giới rao cùng một căn (cùng giá, m², dự án, khác người bán — ví dụ HCM thuê 4,5 tr 59 m² 2 PN) vẫn hiện thành nhiều thẻ: gom chỉ theo cùng người bán đúng lời Mạnh; «một căn một dòng» là mốc MS4.
- Nút «+N tin tương tự» (Button variant link, size sm) thụt vào so với chữ lý do vì đệm của nút; không đặt px trên Button theo luật ReUI.
