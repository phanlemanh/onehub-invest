---
slug: chi-so-muc-gan
at: 2026-12-01T08:10:00Z
route: http://localhost:3462/ops/quality?muc-gan=S03
material: real-components
context: host-embedded
context_scenes: []
reaction: nac-1 (ghim)
options:
divergence: skipped — khung theo đúng khuôn bảng lát của khối DO1 ngay trên cùng trang, một khuôn khả dĩ
ds_skill: onehub-ui
states: [canh-bao, du, chua-du-ngay, loai-trong, trong]
breakpoints: [mobile-375, desktop-1280]
themes: [light, dark]
patched: 1
deferred: 1
---
# design-pass — chi-so-muc-gan

Bản bấm được: route thật `/ops/quality` trên dev server :3462 của worktree, DB máy thu chỉ đọc; số của khung lấy từ một lượt
`mucGan()` chỉ đọc trên DB máy thu ngày 01/12 (cờ dev `MUC_GAN_PROTO_FILE`, gỡ ở S3). Hai cảnh báo trong trạng thái «canh-bao» là
số cấy để duyệt hình, không phải số thật — hôm nay chưa có ngày lịch sử nào nên số thật rơi vào «chua-du-ngay».

## Ma trận capture

| state | breakpoint | theme | file |
|---|---|---|---|
| canh-bao | desktop-1280 | light | evidence/design-pass/canh-bao--desktop-1280.png |
| canh-bao | desktop-1280 | dark | evidence/design-pass/canh-bao--desktop-1280--dark.png |
| canh-bao | mobile-375 | light | evidence/design-pass/canh-bao--mobile-375.png |
| du | desktop-1280 | light | evidence/design-pass/du--desktop-1280.png |
| chua-du-ngay | desktop-1280 | light | evidence/design-pass/chua-du-ngay--desktop-1280.png |
| loai-trong | desktop-1280 | light | evidence/design-pass/loai-trong--desktop-1280.png |
| trong | desktop-1280 | light | evidence/design-pass/trong--desktop-1280.png |

Đang tải (Skeleton) và lỗi (RegionError có Thử lại) dùng sẵn của trang, không chụp riêng — AC-6 đo bằng test dựng.

## Cảnh ngữ-cảnh

- host-embedded: khung nằm trên route thật, ngay dưới khối «Đo hằng ngày»; không cần cảnh riêng.

## Findings

### Nhóm 1 — vá-được-trong-từ-vựng-token (đã vá tại chỗ)

- Mô tả khung ghi «Số ngày …» dễ đọc nhầm thành «số ngày lịch sử» → đổi thành «Ngày đo: …».

### Nhóm 2 — đòi-đổi-DS/component (chờ Gate 1)

- Khổ 375 px: bảng chín cột cuộn ngang trong khung (trang không tràn), chỉ thấy ba cột đầu. Ops dùng trên máy tính (thẻ việc), nên giữ cuộn ngang; muốn khổ điện thoại đọc được cả tám ô thì cần một dạng thẻ dọc riêng — việc khác.
