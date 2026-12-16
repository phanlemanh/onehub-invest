---
schema_version: 1
feature: Cổng ảnh gửi ảnh tin rao qua Gateway kèm cờ không giữ dữ liệu, không huấn luyện, và khoá nhà cung cấp cho DeepSeek, như hai đường gửi ảnh tin rao khác
slug: cong-anh-khong-giu-du-lieu
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [agent]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-15T21:15:38Z
design_doc: docs/superpowers/specs/2026-12-15-cong-anh-khong-giu-du-lieu-design.md
---

# Acceptance Contract: cong-anh-khong-giu-du-lieu

## Context

Hàng AC4 «cổng ảnh không giữ dữ liệu», đợt `ac1-ngoai-0812`. `hoiCong` ở `agent/src/agents/cong-anh.ts` gửi ảnh thu nhỏ tin rao
qua Vercel AI Gateway tới Haiku 5.5, DeepSeek V4.1 Flash hay GLM-5.3 Flash mà không mang cờ nào, lệch điều kiện gửi đã chốt ở
`vlm-anh-s03.ts` và `doc-gop-s03/cau-hinh.ts`. Cổng ảnh là đường nhận lớp ảnh dễ là giấy tờ. Ngoài-3 của AC1; Mạnh chọn «mở hợp
đồng mới» ở Cổng Bằng chứng 08/12; Mạnh gõ «Duyệt cắt hai hàng» 15/12 để làm ngay, trước lượt dựng ảnh thật của PB40.

Hạng T3 theo hàng lộ trình (điều kiện gửi dữ liệu ra model ngoài, luật 6); máy suy theo đường dẫn là T2 vì `agent/src/agents/**`
không nằm trong `t3_paths`.

## Criteria

- AC-1: Given Gateway giả ghi thân yêu cầu và `hoiCong` gọi không tiêm model (đi trọn `moHinh` → `createGateway`), When cổng ảnh hỏi
  lần lượt Haiku, DeepSeek, GLM, Then mỗi thân yêu cầu Gateway nhận có `providerOptions.gateway.zeroDataRetention === true` và
  `providerOptions.gateway.disallowPromptTraining === true`, và `providerOptions` của mỗi model bằng đúng `tuyChonGui(<mã Gateway của
  model>)` của `agent/src/enrich/doc-gop-s03/cau-hinh.ts` (một nguồn cờ với bộ đọc gộp), đồng thời bằng giá trị chữ ghim trong test
  (không đọc từ module); mỗi yêu cầu đi tới Gateway giả với đúng mã model đã ghim, kể cả khi môi trường có `ANTHROPIC_API_KEY`.
- AC-2: (Hỏi-1 ở Cổng Phạm vi — Mạnh chốt «chỉ khoá DeepSeek») Given cùng Gateway giả, When cổng ảnh hỏi DeepSeek, Then thân yêu cầu có `providerOptions.gateway.only` bằng `["baseten"]` và
  `reasoning` bằng `"none"`; When hỏi Haiku hay GLM, Then thân không có khoá `only` và không có khoá `reasoning`.
- AC-3: Given thân yêu cầu đã ghi ở AC-1, AC-2, When bộ kiểm cờ chạy trên bản sao thân bị gỡ từng cờ (`zeroDataRetention`,
  `disallowPromptTraining`, `only` của DeepSeek, `reasoning` của DeepSeek) hay đặt cờ thành `false`, Then bộ kiểm ném lỗi ghim
  «AC4 <model> thiếu cờ <tên cờ>»; và When cùng tệp test chạy trên cây main trước vòng (worktree tạm, chỉ thay tệp test), Then test
  thoát khác 0 với dòng «AC4 haiku thiếu cờ zeroDataRetention» sau khi Gateway giả đã nhận yêu cầu của Haiku.
- AC-4: Given các ca ACT-AC-4 của hồ sơ AC1 (`anh-tin-cong-khai`) phía agent và phía pipeline, When chạy sau thay đổi, Then mọi ca
  vẫn xanh: thân chỉ gồm câu hỏi cố định và ảnh, model ngoài ba model bị từ chối trước khi gọi, ba tên trỏ đúng ba mã model, chữ
  `TEN_MODEL` ghi sổ `ai_calls` không đổi (ba chuỗi chữ của bản AC1).

## Coverage

Không gian liệt kê trọn bằng tay (bỏ skill quét — sổ d-…-descope coverage-scan): trục **model** {haiku, deepseek, glm} × trục **cờ**
{zeroDataRetention, disallowPromptTraining, only, reasoning} × trục **chiều** {xanh: cờ có mặt đúng giá trị · đỏ: cờ vắng hay sai}.

| model \ cờ | zeroDataRetention | disallowPromptTraining | only | reasoning |
|---|---|---|---|---|
| haiku | AC-1 xanh · AC-3 đỏ | AC-1 · AC-3 | AC-2 vắng | AC-2 vắng |
| deepseek | AC-1 · AC-3 | AC-1 · AC-3 | AC-2 `["baseten"]` · AC-3 | AC-2 `"none"` · AC-3 |
| glm | AC-1 · AC-3 | AC-1 · AC-3 | AC-2 vắng | AC-2 vắng |

Trục **hồi quy** (hành vi AC1 không đổi): AC-4. Thước CE: 12 ô của bảng đều có ca; ô «vắng» của Haiku/GLM đo bằng assert khoá vắng.

## Đường đo

- Ngưỡng ô cơ hội «mọi lời gọi của cổng ảnh mang cờ; DeepSeek có only baseten và reasoning none; bỏ cờ → test đỏ gọi tên»: số từ
  eval E1–E3 (ca test trên Gateway giả) và probe E4 (bản main cũ đỏ); AC-1, AC-2, AC-3 bảo đảm.

## Out of scope

- Lượt dựng ảnh thật, thùng ảnh Supabase, `MEDIA_PUBLIC_BASE_URL` trên vnre.io — hàng PB40.
- Khoá nhà cung cấp cho Haiku hay GLM — hai đường gửi ảnh/chữ kia chỉ khoá DeepSeek; đổi luật này là việc riêng.
- Đường API Anthropic thẳng — cổng ảnh không dùng đường ấy.
- Sửa `vlm-anh-s03.ts` hay gộp hai hàm cờ cũ làm một.

## Notes

- Không gọi model thật: mọi lời gọi tới Gateway giả 127.0.0.1; không DB (sổ `ai_calls` tiêm `recordCall` giả).
- Known limits — chọn ở Cổng Bằng chứng 2026-12-16:
  - Phép thử dòng 51 (lượt chấm r1, ngoài hợp đồng): phép thử «bản cũ phải đỏ» dùng `printf | grep -q` dưới `set -o pipefail`, nên có thể báo nhầm «bản cũ không đỏ» khi kết quả in ra quá dài; chỉ chạy lúc chấm, người dùng không gặp gì.
