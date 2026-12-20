# Kế hoạch dùng lại — NK2 thước vận hành nguồn kho

## Screen: /ops/collections · khối Nguồn kho

Pattern: @reui/solution-dev-ops-6

| Slot | Rung | Use | Reason |
|---|---|---|---|
| Khung vùng + tiêu đề | 3 | reui/frame + SectionHeader (ops/collections/section.tsx) | khung chung các vùng của trang Thu thập |
| Thẻ một nguồn | 5 | ui/card + reui/badge | thẻ chỉ đọc; Card trong Frame như lưới mục tiêu của dev-ops-5/6 |
| Badge trạng thái | 4 | reui/badge (variant=success-light · destructive-light · warning-light · secondary) | luật ReUI: trạng thái bằng Badge mặc định cỡ |
| Câu lý do cảnh báo | 3 | ui/card (CardDescription) | một dòng chữ text-xs dưới số |
| Trống | 3 | ui/empty | catalog: «Trống» dùng Empty, một hành động |
| Lỗi | 3 | states/region-error.tsx | catalog: lỗi một vùng dữ liệu, có Thử lại |
| Đang tải | 3 | ui/skeleton | trang dựng phía máy chủ; skeleton cho Suspense của vùng |
