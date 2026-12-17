# AC4 cổng ảnh không giữ dữ liệu — thiết kế

Hàng AC4 (`cong-anh-khong-giu-du-lieu`, T3), đợt `ac1-ngoai-0812`. Mạnh gõ «Duyệt cắt hai hàng» 15/12 ở phiên giám sát: làm AC4
ngay vì nó đứng trước lượt dựng ảnh thật đầu tiên của PB40 (ảnh tin chạy thật qua API).

## Vấn đề

`agent/src/agents/cong-anh.ts` `hoiCong` gửi ảnh thu nhỏ của tin rao qua Vercel AI Gateway tới một trong ba model được phép
(Haiku 5.5, DeepSeek V4.1 Flash, GLM-5.3 Flash) mà không mang cờ nào. Hai đường gửi ảnh, chữ tin rao khác đã chốt điều kiện gửi:

- `agent/src/agents/vlm-anh-s03.ts` `tuyChonGateway`: `zeroDataRetention`, `disallowPromptTraining`; DeepSeek `only: ["baseten"]`,
  `reasoning: "none"`.
- `agent/src/enrich/doc-gop-s03/cau-hinh.ts` `tuyChonGui(maGateway)`: cùng cờ, khoá Baseten theo tiền tố `deepseek/`.

Cổng ảnh lại là đường nhận lớp ảnh dễ là giấy tờ (nó được hỏi «ảnh này có phải giấy tờ không»). Đây là Ngoài-3 của AC1, Mạnh chọn
«mở hợp đồng mới» ở Cổng Bằng chứng 08/12.

## Cách làm

1. `hoiCong` thêm vào `generateText`:
   - `providerOptions: tuyChonGui(<mã Gateway của model>)` — dùng đúng hàm của bộ đọc gộp, khoá theo mã Gateway. Không chép khuôn
     cờ thứ ba. Mã Gateway lấy từ một bảng `MA_GATEWAY` (haiku → `anthropic/claude-haiku-5.5`, deepseek → `DEEPSEEK_MODEL`,
     glm → `GLM_MODEL`); `TEN_MODEL` dựng lại từ bảng ấy nên sổ `ai_calls` không đổi chữ.
   - `reasoning: "none"` khi model là DeepSeek (như `vlm-anh-s03.ts`).
2. Không đổi gì khác: thân vẫn đúng một tin người dùng gồm câu hỏi cố định và ảnh; ba model; `maxRetries: 0`; ghi sổ `ai_calls`.

## Đo

`agent/tests/cong-anh.test.ts` thêm một Gateway giả (máy chủ HTTP 127.0.0.1, như VLM-AC-3 của `vlm-anh-s03.test.ts`) và gọi
`hoiCong` KHÔNG tiêm model, để lời gọi đi trọn đường `moHinh` → `createGateway` → dây. Với từng mã model, test đọc thân yêu cầu
Gateway nhận và assert `providerOptions.gateway` cùng trường lập luận. Bộ kiểm cờ là một hàm nêu tên model và tên cờ thiếu; ca chiều
đỏ chạy nó trên chính thân đã ghi với từng cờ bị gỡ. Một probe chạy cùng tệp test trên bản `cong-anh.ts` của main trước vòng và phải
thấy test đỏ gọi tên cờ.

Không gọi model thật: mọi lời gọi tới Gateway giả; không DB (sổ `ai_calls` tiêm `recordCall` giả).

## Ngoài phạm vi

- Lượt dựng ảnh thật, thùng Supabase, cấu hình vnre.io: hàng PB40.
- Khoá nhà cung cấp cho GLM hay Haiku: hai đường kia chỉ khoá DeepSeek; đổi luật này là việc riêng.
- Đường API Anthropic thẳng (không cờ theo lời gọi): cổng ảnh không dùng đường ấy (`getModel("haiku")` đi Gateway).
