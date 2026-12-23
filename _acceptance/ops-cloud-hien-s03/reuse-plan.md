## Screen: /ops/collections trên máy chủ — khung «Ống S03» và danh sách «Cần chú ý»
Pattern: @reui/solution-dev-ops-6

| Slot | Rung | Use | Reason |
|---|---|---|---|
| danh sách Cần chú ý | 2 | @reui/solution-dev-ops-6 | bản đã chuyển thể attention-list.tsx, trang máy thu đang dùng |
| danh sách rỗng, chưa kết luận được | 3 | ui/empty | — |
| khung Ống S03 | 2 | @reui/solution-dev-ops-6 | bản đã chuyển thể pipe-panels.tsx, thêm prop cloud |
| nhãn trạng thái kênh | 4 | reui/badge (variant=destructive-light) | xanh success-light, vàng warning-light, viền outline đều có sẵn |
| Alert kênh đứt | 4 | reui/alert (variant=destructive) | — |
| Alert dò trễ | 4 | reui/alert (variant=warning) | — |
| Alert số cũ, Alert phần còn lại | 1 | skip | trang đã có FactsStaleAlert và LocalOnlyAlert |
