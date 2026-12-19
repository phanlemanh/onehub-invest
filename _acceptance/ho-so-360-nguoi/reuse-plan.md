## Screen: Hồ sơ một người
Pattern: none — ghép theo khuôn Record detail của /ops/deals/[offerId], không block nào phủ trọn

| Slot | Rung | Use | Reason |
|---|---|---|---|
| đầu trang | 3 | PageHeader | — |
| hàng số hồ sơ | 3 | StatTiles | — |
| khung từng vùng | 3 | reui/frame | họ Frame của Ops |
| thẻ liên hệ | 5 | reui/frame + reui/badge | avatar bỏ: không ảnh, chữ tắt không thêm thông tin |
| nút gọi | 4 | ui/button (variant=link) | `tel:` cho vai được xem số, như trang hiện nay |
| bản đồ vùng hoạt động | 3 | ChoroplethMap | tô phường theo số tin của một người (Hỏi-1) |
| bảng phường, bảng dự án | 3 | reui/data-grid | — |
| danh sách tin | 3 | reui/data-grid | lọc trạng thái + phân trang qua URL |
| lọc trạng thái tin | 3 | ui/button-group | ba nút tất cả, đang rao, đã nghỉ |
| biểu đồ tuần | 3 | ui/chart | palette chung của /ops/data-flow |
| dòng sự kiện | 3 | reui/timeline | block @reui/solution-crm-5 chưa cài được lúc soạn (MCP ReUI từ chối khoá) |
| chân dung | 5 | reui/frame + reui/badge | các số NG1 và phân bố loại nhà |
| bằng chứng bí danh, liên lạc | 3 | reui/data-grid | thay `ui/table` hiện tại cho đồng nhất |
| huy hiệu suy luận, đã nghỉ, đã rút | 4 | reui/badge (variant=outline) | — |
| trống | 3 | ui/empty | — |
| đang tải | 3 | ui/skeleton | mỗi vùng một khung |
| lỗi vùng | 5 | reui/alert + ui/button | mỗi vùng tự bắt lỗi đọc rồi hiện Thử lại; RegionError chỉ bắt lỗi phía client (sổ S2) |
| người đã gộp | 3 | reui/alert | thẻ «Đã gộp vào …» + liên kết người cuối (Hỏi-3) |
| thân dùng chung | 7 | ds-new: PersonBody | thân một người dùng chung cho trang và sheet NG3, cùng lý do DealBody |
| ngày sinh, giới tính, ảnh Zalo | 1 | skip | NG4, không thuộc vòng này |
| màu tô phường | 6 | color.chart-1, color.muted-foreground | qua palette chung của bản đồ |
