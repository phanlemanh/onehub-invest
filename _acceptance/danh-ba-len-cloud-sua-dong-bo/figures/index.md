# Hình tại điểm quyết định — DN8 sửa đồng bộ danh bạ

| Điểm | Đếm | Hình |
|---|---|---|
| Hỏi-2 độ tươi bản chiếu (bảng tính sẵn 20 giờ · 6 giờ · view sống) | 3 nhánh rẽ, đường dữ liệu 5 bước | duong-ban-chieu.html |
| Hỏi-1 miễn mã số ở cột tầng (miễn hẹp ≤ N chữ số · miễn mọi mã số) | 2 nhánh rẽ | mien-ma-so-tang.html |
| Thay d-3 (dựng bảng tạm rồi đổi tên, giám sát phán) | nằm trong hình 1 | duong-ban-chieu.html |
| Các dòng sổ máy quyết còn lại (tên giữ nguyên, bước trong cloud-sync.sh, hệ số máy) | dưới ngưỡng: 1–2 bước | — |

## Đề bài

**duong-ban-chieu** — loại: sơ đồ luồng dữ liệu. Nút: «Danh bạ máy thu (bảng gốc)» → «View tính v_chieu_*» → «Bốn bảng _moi (dựng, không khoá bảng đang đọc)» →
«Đổi tên trong ≤ 5 s (lock_timeout)» → «Bốn bảng chiếu registry_*» → «sync-cloud mỗi ~30 phút» → «Cloud (bảng chiếu)» → «/v1/properties».
Nhánh ở sync: «còn là view (chưa áp 175)» / «bảng chưa làm tươi» → «bỏ qua có tên, cloud giữ dòng cũ». Ghi chú cạnh «Đổi tên»: «gác theo tuổi: cũ hơn 20 giờ
(Hỏi-2), chạy SAU sync trong job cloud-sync, lỗi chỉ ghi JOB WARN». Ô phụ «Lối khác Hỏi-2: viết lại view cho nhanh, bản chiếu sống mỗi lượt — chưa đo». AC-1..AC-4.

**mien-ma-so-tang** — loại: cây quyết định nhỏ. Gốc «Giá trị cột tầng trùng một mã nguồn sống?» → «mã có chữ cái → CHẶN» · «mã toàn chữ số, dài > N → CHẶN» ·
«mã toàn chữ số, dài ≤ N (N = số chữ số tầng lớn nhất trên DB) → cho qua (khuyên)». Ô bên: «Lối khác: miễn mọi mã số — 805/814 mã dự án là số, mã 3–6 chữ số rơi nhầm
vào tầng sẽ lọt lên cloud». Số: 15 mã, 107.180 giá trị tầng trùng (16/12). AC-5.
