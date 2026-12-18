# Điểm quyết định — cong-anh-khong-giu-du-lieu (Cổng Phạm vi)

| Điểm | Đếm | Hình |
|---|---|---|
| d-…-2 cờ lấy từ tuyChonGui (một nguồn) | 2 nhánh (hai hàm cờ cũ, chọn một) — dưới ngưỡng: một lựa chọn, không chuỗi bước | — |
| d-…-3 chỉ DeepSeek khoá Baseten | dưới ngưỡng: một luật rẽ theo tiền tố mã | — |
| d-…-4 đo trên dây bằng Gateway giả | 4 bước nối tiếp (hoiCong → moHinh → createGateway → thân yêu cầu ở Gateway giả) | `duong-do-tren-day` |
| d-…-5..7 bỏ quét, bỏ đặc tả UX, bỏ design-pass | dưới ngưỡng: không chuỗi | — |
| d-…-8 đường nền dời sang M5 | dưới ngưỡng: một ràng buộc | — |

## Đề bài `duong-do-tren-day`

- Loại: luồng ngang (flow), một làn.
- Nút: «test gọi hoiCong (không tiêm model)» → «moHinh(m) chọn model Gateway» → «generateText + providerOptions = tuyChonGui(mã), DeepSeek thêm reasoning none» → «Gateway giả 127.0.0.1 ghi thân yêu cầu» → «bộ kiểm cờ: thiếu cờ → lỗi «AC4 <model> thiếu cờ <tên>»».
- Nhánh phụ dưới nút cuối: «bản sao thân gỡ từng cờ → đỏ (AC-3)».
- Nhãn chữ tiếng Việt, không tên nguồn. AC liên quan: AC-1, AC-2, AC-3.
