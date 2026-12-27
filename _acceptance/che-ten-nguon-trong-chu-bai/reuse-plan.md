## Screen: Bốn trang Ops đang có (Dòng chảy dữ liệu, Gắn nhãn, Căn giá tốt, Thu thập)
Pattern: none — không màn mới và không ô mới, chỉ đổi chữ trong ô đang có

| Slot | Rung | Use | Reason |
|---|---|---|---|
| bài gốc và tên nhóm trong hồ sơ tin | 3 | ui/sheet | giữ nguyên, chỉ đổi chữ truyền vào |
| bảng theo nhóm thu, bảng nhóm S03 | 3 | reui/data-grid | giữ nguyên, chỉ đổi chữ truyền vào |
| khối lỗi khi thiếu sổ tên | 3 | RegionError | khối đang bọc trang, có sẵn nút Thử lại |
