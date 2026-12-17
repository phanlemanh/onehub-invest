# Kế hoạch dùng lại — trang-du-an-invest (DA13)

## Screen: Trang dự án
Pattern: @reui/product-detail-5

| Slot | Rung | Use | Reason |
|---|---|---|---|
| đầu trang | 3 | PageHeader | khung trang bắt buộc; breadcrumb thị trường → Dự án, huy hiệu ở actions |
| huy hiệu trạng thái | 4 | reui/badge (variant=success-light) | «Đang mở bán»; «Đã bàn giao» dùng variant=secondary |
| hàng số | 3 | StatTiles | bốn ô: Tin đang rao, Toà, Căn CĐT còn, Giá CĐT — cùng khuôn Trang tin |
| Thông tin dự án | 5 | reui/frame + ui/empty | lưới dl Chủ đầu tư, Pháp lý, Quy mô, Tình trạng, Phân khu như Thông số của Trang tin |
| Toà | 5 | reui/frame + ui/empty | lưới tên toà; không toà thì Empty |
| Bán / Cho thuê | 3 | ui/tabs | `?kind=sale` hoặc `?kind=rent` |
| lưới tin | 2 | @reui/product-grid-2 | thẻ `OfferCard` đã chuyển thể từ block này (catalog.md), như trang Bán |
| phân trang | 3 | ui/pagination | `?page=n`, 24 tin mỗi trang |
| tải tin | 3 | ui/skeleton | lưới thẻ đúng bố cục |
| tin trống | 3 | ui/empty | nút sang loại kia |
| lỗi tin | 3 | RegionError | «Thử lại» |
