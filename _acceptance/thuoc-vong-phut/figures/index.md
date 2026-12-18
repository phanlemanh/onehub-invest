# Hình tại điểm quyết định — thuoc-vong-phut (Cổng Phạm vi)

| Điểm | Đếm | Hình |
|---|---|---|
| Hỏi-2 ranh chặng 1/2 | năm mốc nối tiếp, hai nhánh đặt ranh → cần hình | `bon-chang.html` / `.png` |
| Hỏi-1 đích đầu cuối | hai nhánh (phán đỏ / chỉ in số), một bước → dưới ngưỡng: 1 bước, 2 nhánh không nối tiếp; ghép vào hình trên (dải đích) | `bon-chang` |
| Cổng Đáng gom vào Cổng Phạm vi | một bước → dưới ngưỡng: 1 | — |
| Dựng trên TT1 | một bước → dưới ngưỡng: 1 | — |
| Mẫu theo vị từ lên cloud | một bước → dưới ngưỡng: 1 | — |
| Mốc model đọc xong trên tin | hai nhánh (có phát biểu model / không) → cần hình; ghép vào hình trên (nhánh ở mốc M3) | `bon-chang` |
| Tin chưa xong ở lại mẫu | một bước → dưới ngưỡng: 1 | — |

## Đề bài `bon-chang`

- Loại: dòng thời gian ngang (timeline), một tin S03.
- Nút theo thứ tự: «vào máy» (giờ bộ thu nhận tin) → «đóng snapshot» → «thành tin» (dữ kiện trường đầu tiên) → «model đọc xong trên tin» → «có trên API» (lượt sync xong đầu tiên sau đó).
- Bốn đoạn giữa các nút ghi tên chặng + số gần nhất + ngân sách đề nghị: thu (gom 60 giây) · nạp và thành tin (p50 19′ chờ nạp + 1,6–3,0′ transform; ngân sách 3′+3′) · model đọc (lượt đêm 00:00, 1–3 ngày; ngân sách 2′) · lên cloud (1–2′; ngân sách 2′).
- Hỏi-2: đánh dấu hai vị trí ranh chặng 1/2 — «khuyến nghị: lúc đóng snapshot (đo được ngay)» và «lối khác: lúc vào bảng nạp (cần thêm cột giờ nạp — việc riêng)».
- Mốc «model đọc xong trên tin»: nhánh nhỏ — «có phát biểu do model sau nhãn → giờ phát biểu» / «không → phát biểu đầu của lượt transform kế sau nhãn».
- Dải đích (Hỏi-1): đầu cuối p50 ≤ 10′, p90 ≤ 30′ — đề nghị, Mạnh chốt.
- AC liên quan: AC-1, AC-2, AC-3, AC-6.

## Kết quả

- `bon-chang.html` vẽ bằng bộ khuôn vẽ; `bon-chang.png` xuất bằng trình duyệt không giao diện (bộ xuất của khuôn cần một gói chưa cài trên máy này). Đã nhìn ảnh: chữ có dấu đủ, không chồng chữ.
