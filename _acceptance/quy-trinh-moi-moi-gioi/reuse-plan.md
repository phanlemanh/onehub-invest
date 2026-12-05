## Screen: Bảng tiếp cận
Pattern: none — khuôn board của bản phạm vi (block @reui/solution-crm-2) không cài được lúc soạn (MCP ReUI từ chối khoá 05/12); ghép reui/frame + kanban + sheet theo /ops/deals

| Slot | Rung | Use | Reason |
|---|---|---|---|
| đầu trang | 3 | PageHeader | — |
| hàng số tuần | 3 | StatTiles | — |
| lọc người phụ trách, khu, dự án | 3 | reui/filters | khuôn chip của /ops/deals, /ops/people |
| khung bảng | 3 | reui/frame | họ Frame của Ops |
| bảng kéo thả năm cột | 7 | ds-new: kanban | luật chủ của ReUI: boards → @reui/kanban; chưa cài, cài ở S3 rồi sinh lại registry — không vẽ tay |
| menu «Chuyển sang…» trên thẻ | 3 | ui/popover | đường bàn phím thay cho kéo |
| nhãn hẹn gọi lại, người phụ trách | 4 | reui/badge (variant=info-light) | — |
| xem thêm trong cột | 4 | ui/button (variant=ghost) | — |
| dòng «N người không liên hệ» | 3 | reui/alert | — |
| sheet một người | 3 | ui/sheet | khuôn sheet của NG3; thân là PersonBody của NG2 (ds-new ở màn Hồ sơ) |
| thông báo 409 | 3 | ui/sonner | luật chủ: toasts → sonner |
| trống | 3 | ui/empty | — |
| chưa có bảng | 3 | reui/alert | kèm lệnh áp migration |
| lỗi vùng | 3 | RegionError | — |
| đang tải | 3 | ui/skeleton | — |
| ở cloud | 3 | reui/alert | qua LocalOnlyAlert của Ops, như /ops/people |

## Screen: Danh bạ người (thêm giao hàng loạt)
Pattern: none — thêm vào màn của NG3 (reui/data-grid), không đổi khuôn

| Slot | Rung | Use | Reason |
|---|---|---|---|
| cột chọn | 3 | ui/checkbox | — |
| chọn cả tập lọc | 3 | ui/checkbox | — |
| chọn người phụ trách | 3 | ui/select | — |
| nút giao | 3 | ui/button | — |
| xác nhận giao cả tập | 3 | ui/alert-dialog | luật chủ: xác nhận → AlertDialog |
| nhãn «Không liên hệ» | 4 | reui/badge (variant=destructive-light) | — |
| nhóm nút thao tác | 3 | ui/button-group | — |

## Screen: Hồ sơ một người (vùng Tiếp cận)
Pattern: none — một vùng mới trong PersonBody của NG2, cùng họ Frame

| Slot | Rung | Use | Reason |
|---|---|---|---|
| khung vùng | 3 | reui/frame | — |
| trạng thái, người phụ trách | 4 | reui/badge (variant=info-light) | — |
| form ghi cuộc gọi | 5 | ui/field + ui/select + ui/textarea + ui/input | — |
| hẹn gọi lại | 4 | ui/input (type=date) | registry chưa có lịch chọn ngày |
| nút lưu | 3 | ui/button | — |
| dòng thời gian nhật ký | 3 | reui/timeline | — |
| đánh dấu, gỡ không liên hệ | 3 | ui/alert-dialog | lý do bắt buộc |
| lỗi ghi | 3 | reui/alert | form giữ chữ đã gõ |
| PersonBody | 7 | ds-new: PersonBody | NG2 tạo và thêm vào catalog; NG7 chỉ thêm một vùng |
| nút gọi | 1 | skip | nút tel: là của NG2; NG7 không thêm đường liên lạc nào |
| gửi Zalo, SMS, email | 1 | skip | luật 8: không có đường gửi tin nào |
