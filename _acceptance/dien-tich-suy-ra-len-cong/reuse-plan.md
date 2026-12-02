## Screen: Thẻ tin (danh sách Bán, Cho thuê)
Pattern: none — sửa một ô chữ trên thẻ tin có sẵn (offer-card.tsx), không dựng màn mới

| Slot | Rung | Use | Reason |
|---|---|---|---|
| dòng diện tích của tin dải | 3 | ui/card | ô chữ có sẵn trong thẻ; đổi chuỗi thành «≈ a–b m² · suy ra», không thêm khối |
| nhãn suy ra | 1 | skip | nằm ngay trong chuỗi chữ, không cần huy hiệu riêng (cùng cách Ops CG16) |
| giá/m² tin bán dải | 3 | ui/card | ô priceNote có sẵn; chuỗi «a–b tr/m² · suy ra» |

## Screen: Trang tin
Pattern: none — sửa dòng Diện tích và Giá/m² của trang tin có sẵn (offer-body.tsx)

| Slot | Rung | Use | Reason |
|---|---|---|---|
| dòng Diện tích | 3 | ui/card | dòng có sẵn; thêm mức «theo trục/toà/phân khu» trong cùng dòng |
| Khoảng giá/m² | 3 | ui/card | dòng Giá/m² có sẵn đổi chữ cho tin dải bán |
| chú giải suy ra | 3 | ui/tooltip | giải thích ngắn «dựng từ tin cùng chỗ, cùng số phòng ngủ có ghi số» |
