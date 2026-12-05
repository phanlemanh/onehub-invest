## Screen: Danh bạ người
Pattern: none — ghép theo khuôn Table-backed management của /ops/deals (Frame + filters + data-grid + sheet); block @reui/solution-crm-3 không cài được lúc soạn (MCP ReUI từ chối khoá 05/12)

| Slot | Rung | Use | Reason |
|---|---|---|---|
| đầu trang | 3 | PageHeader | — |
| hàng số Sẵn sàng gọi | 3 | StatTiles | — |
| khung bảng | 3 | reui/frame | họ Frame của Ops |
| lọc khu, dự án, hoạt động, liên hệ, nguồn | 3 | reui/filters | khuôn chip của /ops/deals, /ops/registry |
| ô tìm | 3 | ui/input-group | giữ như trang hiện nay |
| bảng người | 3 | reui/data-grid | — |
| nhãn số xác minh, số suy ra, môi giới | 4 | reui/badge (variant=info-light) | — |
| lời giải thích điểm | 3 | ui/tooltip | — |
| sheet xem nhanh | 5 | ui/sheet + DealBody | khuôn DealSheet của /ops/deals; thân thay bằng PersonBody của NG2 |
| PersonBody | 7 | ds-new: PersonBody | NG2 tạo và thêm vào catalog; NG3 chỉ dùng |
| chưa có số tổng hợp | 3 | reui/alert | — |
| phân trang | 4 | ui/button (variant=outline) | giữ như trang hiện nay |
| trống | 3 | ui/empty | — |
| lỗi vùng | 3 | RegionError | — |
| đang tải | 3 | ui/skeleton | — |
| ở cloud | 3 | reui/alert | qua LocalOnlyAlert của Ops, giữ như trang hiện nay |
| sparkline nhịp tin | 1 | skip | ngoài câu giao NG3 |
| ô có Zalo | 1 | skip | thuộc NG4 |
