# Điểm quyết định — dong-chuan-auth-fail (Cổng Phạm vi)

| Điểm | Đếm | Hình |
|---|---|---|
| Hỏi-1 ranh báo AUTH FAIL của S08 khi envelope lỗi | 2 nhánh rẽ | `ranh-s08.html` |
| Không đổi S02 sang hàm chung (descope) | dưới ngưỡng: 1 bước | — |
| Không gọi thử S08 thật để đo chữ ký lỗi (descope) | dưới ngưỡng: 1 bước | — |
| Không đổi cách VH1 đóng issue sau 26 giờ (descope) | dưới ngưỡng: 1 bước | — |
| Bỏ đặc tả UX (descope) | dưới ngưỡng: 1 bước | — |

## Đề bài `ranh-s08.html`
- Loại: dòng thời gian một lượt thu S08 (trục ngang = các lời gọi trong lượt: danh mục trang 1, trang 2…, chi tiết dự án, quỹ căn), hai làn A và B chồng dọc.
- Nút: lời gọi đầu (envelope lỗi), lời gọi giữa lượt sau khi đã nhận dữ liệu (envelope lỗi), HTTP 401 ở bất kỳ đâu, HTTP 403/429 (bị chặn).
- Nhãn làn A (khuyến nghị): «báo ở mọi envelope lỗi và 401 — tối đa 1 dòng mỗi lượt»; giá «báo nhầm tối đa 1 issue mỗi tuần».
- Nhãn làn B: «chỉ báo envelope lỗi ở lời gọi đầu»; giá «token hết hạn giữa lượt → im tới SLO tuần».
- Cả hai làn: 401 → báo; 403/429 → không báo (bị chặn, dòng CHAN khác). AC: AC-2, AC-6.
