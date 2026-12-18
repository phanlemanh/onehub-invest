# AC5 khuôn trả lời cổng ảnh — thiết kế

Hàng AC5 (`khuon-tra-loi-cong-anh`, T2, đợt `ac1-ngoai-0812`). Mở vì lượt dựng thật PB40 (ảnh tin chạy thật qua API) bị hoãn: lô thử
3a ngày 16/12 (200 tin S03, Haiku 5.5 qua Gateway) cho 164/200 tin `loi_model`, chỉ 35/200 (17,5%) công khai.

## Vấn đề — ba nguyên nhân chồng nhau

| # | Nguyên nhân | Chứng | Chỗ |
|---|---|---|---|
| N1 | Haiku 5.5 bật suy nghĩ mặc định; trần `maxOutputTokens: 200` bị phần suy nghĩ ăn hết, lời trả bị cắt giữa chừng | 167/200 lời trả chạm đúng 200 token ra (sổ `ai_calls`); 164 tin `loi_model` (khớp theo số đếm, sổ không nối lời gọi với tin) | `agent/src/agents/cong-anh.ts` |
| N2 | `temperature: 0` gửi cho Haiku 5.5 — model không nhận giá trị lấy mẫu khác mặc định; SDK báo «không hỗ trợ» | cảnh báo SDK ở lô 3a; luật đã ghi ở `doc-gop-s03/doc.ts`, `cham-bong/doc.ts` | `cong-anh.ts` |
| N3 | Câu hỏi không dạy ghi gì vào `quote` khi ảnh sạch, còn bộ đọc khuôn đòi `quote` khác rỗng → ảnh sạch trả `""` bị tính sai khuôn | Ngoài-4 của AC1; 158/200 «sai khuôn» ở lượt E8 ngày 08/12 | `pipeline/lib/anh-cong-khai.mjs` (`dungKhuon`, `CAU_HOI_CONG`) |

Ngoài ra bộ bóc JSON `docJson` lấy từ dấu `{` đầu tới dấu `}` cuối: lời trả có chữ chứa ngoặc nhọn sau object (hay trước nó) thì
bóc hỏng dù object đúng.

## Cách làm

1. **Tắt suy nghĩ của Haiku**: gửi `reasoning: "none"` (tuỳ chọn chuẩn của AI SDK 7 — «`'none'` to disable reasoning») cho Haiku như
   DeepSeek đang có. GLM giữ nguyên (ngoài phạm vi: lô 3a không dùng GLM). Haiku 5.5 nhận tắt suy nghĩ ở mức effort mặc định
   (`medium`, ≤ `high`).
2. **Bỏ `temperature` cho Haiku**; DeepSeek, GLM giữ `temperature: 0`.
3. **Nâng trần token ra lên 1024** (Hỏi-2) (hằng `MAX_TOKEN_RA` xuất từ `cong-anh.ts`), một trần cho ba model. Object đúng khuôn dài
   khoảng 40–60 token; 1024 là đệm khi Gateway không tắt hẳn suy nghĩ. Giá trần xấu nhất ở lượt 3b (~14.086 ảnh × 1024 token ×
   0,50 USD/1M, giá ra Haiku 5.5) ≈ 7,2 USD nếu mọi lời trả chạm trần; khi suy nghĩ tắt, ~60 token ra mỗi lời gọi ≈ 0,42 USD, cộng
   phần vào ~500 token × 0,10 USD/1M ≈ 0,70 USD. Bảng lối (cùng đơn giá, trần xấu nhất phần ra): 512 → 3,6 USD · 1024 → 7,2 USD ·
   4096 → 28,8 USD. Chặn giá nằm ở Đường đo: lô thử đo token ra trung bình, giá dự tính 3b vượt 3 USD thì 3b không chạy.
4. **Chạm trần thì đóng và ghi sổ**: `finishReason === "length"` → `hoiCong` trả `null` (pipeline tính sai khuôn → `loi_model`, đóng
   khi lỗi) kể cả khi chữ đã có một object trọn, và dòng `ai_calls` mang `ok: false`, `loi: "het_token_ra"`. Lô thử sau gộp đếm được
   trực tiếp số lời trả bị cắt, không phải khớp theo số đếm nữa.
5. **Bộ bóc JSON chịu được lời trả thật**: duyệt từng dấu `{`, tìm `}` khớp theo độ sâu (bỏ qua ngoặc trong chuỗi JSON), gom mọi
   object `JSON.parse` được (không phải mảng); đúng một object → trả nó; không có hay từ hai trở lên → `null` (đóng khi lỗi: model
   nhắc lại mẫu ảnh sạch rồi mới trả object có cờ true thì không được lấy object đầu). Nhận: rào ```` ```json ````, chữ trước, chữ sau
   có ngoặc nhọn không phải JSON, quote chứa `}`.
6. **Luật quote rỗng**: hai cờ đều `false` và `quote` là chuỗi rỗng (hay chỉ khoảng trắng) → đúng khuôn, kết luận `cong_khai`, căn
   cứ ghi vào sổ là chữ cố định `CAN_CU_SACH` = «không thấy giấy tờ hay dấu nguồn». Có cờ `true` mà `quote` rỗng → vẫn sai khuôn
   (kết luận loại phải có căn cứ — luật 7). Thiếu khoá `quote` vẫn sai khuôn (khuôn có ba khoá).
7. **Câu hỏi dạy luật ấy**: `CAU_HOI_CONG` thêm dòng «quote = chữ hay vật nhìn thấy làm căn cứ cho cờ true (≤ 80 ký tự); hai cờ đều
   false thì quote là chuỗi rỗng ""» và «không thêm chữ nào ngoài object».

## Hai phép đo đã ký phải sửa (Hỏi ở Cổng Phạm vi)

- AC4 (`cong-anh-khong-giu-du-lieu`) AC-2 ghi «Haiku hay GLM: thân không có khoá `reasoning`». Bước 1 làm thân Haiku có
  `reasoning: "none"`. Ca `AC4-AC-2` trong `agent/tests/cong-anh.test.ts` đổi vế Haiku thành `reasoning === "none"`; vế GLM giữ.
  Cờ không giữ dữ liệu, không huấn luyện, khoá Baseten của DeepSeek không đổi.
- AC1 (`anh-tin-cong-khai`) AC-4 có ô ma trận «sai khuôn: quote rỗng» (hai cờ false, quote "  ") → `loi_model`. Bước 6 đảo đúng ô
  này. Ô đổi thành «sai khuôn: quote rỗng khi có cờ true» để vẫn bắt việc bỏ phép kiểm quote rỗng; ca ảnh sạch quote rỗng chuyển
  sang tệp test mới.

Ca AC5 nằm ở hai tệp test mới (`agent/tests/cong-anh-khuon.test.ts`, `pipeline/lib/anh-cong-khai-khuon.test.mjs`) để không thêm ký hiệu
import vào `cong-anh.test.ts` — probe E4 của AC4 chép tệp ấy lên cây cũ và đòi nó chỉ import ký hiệu cây cũ có.

## Đường đo

Không gọi model thật trong vòng. Đích trên màn (tỉ lệ `loi_model` từ 82% xuống dưới 5% số tin đã xét, tỉ lệ công khai tăng tương ứng)
đo bằng lô thử nhỏ thật sau gộp, do phiên PB40 chạy với lời của Mạnh, bằng lệnh đo có sẵn `pipeline/scripts/do-anh-cong-khai.mjs
--ban-chep` (cột «loại theo lý do» có `loi_model`), cộng số dòng `ai_calls` `loi = 'het_token_ra'` của lượt.

## Không làm

- Nối `ai_calls` với tin (trace = khoá ảnh): phải đổi thân ba khoá mà AC1 ghim và xét lại cột nào lên cloud — không rẻ.
- Tắt suy nghĩ của GLM; đổi model mặc định; đổi đường Anthropic thẳng.
- Lượt dựng thật 3b và lô thử sau gộp — hàng PB40.
