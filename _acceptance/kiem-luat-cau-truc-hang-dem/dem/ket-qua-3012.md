# Kết quả câu đếm, 30/12

Chạy một lần trên M5, 14:41 giờ Việt Nam 30/12, bản chép DB máy thu lấy lúc 13:27 (`chep_luc` 2026-12-30T06:27:58.666Z). Chỉ đọc, 0 lỗi, cả lượt 7 giây, câu lâu
nhất 3,2 giây. Câu: `dem-so.sql`; cách chạy: `dem-m5.sh`.

| Luật | Đơn vị | Mốc 02/12 | 30/12 | Vì sao khác |
|---|---|---|---|---|
| L1 | nút | 3 | 3 | — |
| L2 | cặp dự án gốc | ít nhất 12 | 26 | mốc cũ là số tối thiểu, không đếm hết; số dự án gốc cũng tăng từ 660 lên 802 |
| L3 | nút | 4 | 4 | kèm 3 gốc cần xét và 7 phân khu ghi loại hàng, không tính |
| L4 | toà | 25 (15.187 căn) | 41 (18.054 căn) | khác cách đếm: 0 trong 41 toà tạo sau 02/12, view `v_toa_l4` hôm nay vẫn ra 25; 16 toà còn lại là khu mà view không thấy |
| L5 | cặp phân khu | 5 | 5 | — |
| L6 | toà | 17 (14 có căn) | 19 (17 có căn) | tăng 2, chưa tra nguyên nhân |
| L7 | nút, cặp | 3 nút (364 tin) · 0 · 7 tin | 5: 2 nút (707 tin) · 0 · 3 cặp (8 tin) | một nút không còn tin trỏ vào; số tin tăng vì có tin mới |
| L8 | nút | 0 | 0 | 170 dự án chưa qua thẻ luật, không dự án nào nhận tin |

- L5: Rainbow và The Rainbow (Grand Park); S2 và Sapphire 2 (Ocean Park 1); hai nút Little HongKong, Ktown và The K-town (Ocean Park 2); hai nút The Venice (Ocean Park 3).
- L6: Grand Park 10 toà, Ocean Park 1 7 toà, Smart City 2 toà.
- L7: Lumiere Boulevard và The Beverly (sai loại nút); The Paris (khác dự án của tin).
- 64 toà cỡ dãy của S09 vẫn chưa có căn nào.
- Lần thu S16 mới nhất trong bản chép: 27/11. Lần ấy mọi dòng đều có khai cao hay thấp tầng.
