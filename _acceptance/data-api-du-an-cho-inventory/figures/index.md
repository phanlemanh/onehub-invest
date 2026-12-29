# Hình của hồ sơ

| Điểm | Đếm | Hình |
|---|---|---|
| Hỏi-3 triển khai phần đã có trước | 2 nhánh, mỗi nhánh từ 3 bước | `hai-chang-len-vnre.html` |
| Một mã dự án đi qua những trạng thái nào | 3 trạng thái, 5 lối chuyển | `vong-doi-ma-du-an.html` |
| Hỏi-1 trả tên khác | 1 bước, 2 lối | dưới ngưỡng |
| Hỏi-2 câu chữ điều khoản | 1 bước, 2 lối | dưới ngưỡng |

## Đề bài `hai-chang-len-vnre`

Luồng có hai chặng, trái sang phải, mỗi bước ghi ai làm (Mạnh / phiên). Chặng A «làm được ngay»: Mạnh đặt khoá trên Vercel → Mạnh gọi
/sync-public → bản mẫu áp lại dữ liệu mẫu → kết quả «Inventory có danh sách 706 dự án và ô tìm theo tên». Chặng B «sau khi PB41 gộp»:
áp sổ dự án trên máy thu → tạo bảng trên cloud → lượt đồng bộ đầu → /sync-public lần hai → kết quả «Inventory chỉ lấy phần đổi, có tỉnh, tên
khác, trạng thái». Nhấn: bảng trên cloud phải có TRƯỚC lần đẩy thứ hai. Phục vụ AC-10.

## Đề bài `vong-doi-ma-du-an`

Sơ đồ trạng thái: «Chưa công bố» → active (có hồ sơ hoặc có toà). active tự giữ khi hết tin rao. active → merged (nhập vào dự án khác, kèm mã
dự án nhận). active → retired (dự án nghỉ hoặc mất, không có dự án nhận). merged, retired → active (sống lại). Không có lối nào xoá mã.
Phục vụ AC-2, AC-8.
