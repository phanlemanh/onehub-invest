---
schema_version: 1
feature: "Câu hỏi và bộ đọc khuôn của cổng ảnh khớp nhau: ảnh sạch trả căn cứ rỗng không còn bị tính sai khuôn, nên tỉ lệ tin có ảnh công khai không bị ép xuống"
slug: khuon-tra-loi-cong-anh
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [agent, pipeline]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-17
design_doc: docs/superpowers/specs/2026-12-16-khuon-tra-loi-cong-anh-design.md
---

# Acceptance Contract: khuon-tra-loi-cong-anh

## Context

Hàng AC5 «khuôn trả lời cổng ảnh», đợt `ac1-ngoai-0812`; chặn lượt dựng thật của PB40 (ảnh tin chạy thật qua API). Lô thử 3a ngày
16/12 (200 tin S03, Haiku 5.5 qua Gateway): 164/200 tin `loi_model`, 35/200 công khai; 167/200 lời trả chạm đúng trần 200 token ra
vì Haiku 5.5 bật suy nghĩ mặc định; SDK báo `temperature` không được hỗ trợ; và câu hỏi không dạy ghi gì vào `quote` khi ảnh sạch
trong khi bộ đọc đòi `quote` khác rỗng (Ngoài-4 của AC1, Mạnh chọn «mở hợp đồng mới» 08/12). Mã: `agent/src/agents/cong-anh.ts`,
`pipeline/lib/anh-cong-khai.mjs`. Giữ nguyên cờ không giữ dữ liệu của AC4.

## Criteria

- AC-1: Given model giả trả `{"giay_to": false, "lo_nguon": false, "quote": ""}` (hay quote chỉ khoảng trắng), When `kiemCong` xét
  ảnh, Then kết quả là `cong_khai` và `quote` của dòng kiểm bằng hằng `CAN_CU_SACH` («không thấy giấy tờ hay dấu nguồn»); When model
  trả quote rỗng mà có cờ `true` (giấy tờ, hay lộ nguồn), Then kết quả là `loi_model` với căn cứ `CAN_CU_LOI.sai_khuon`; mọi ô sai
  khuôn khác của ma trận AC1 (thiếu khoá quote, khoá lạ, cờ là chuỗi, null, mảng) giữ nguyên `loi_model`.
- AC-2: Given `CAU_HOI_CONG`, When đọc câu hỏi, Then câu chứa nguyên văn dòng dạy luật «hai cờ đều false thì quote là chuỗi rỗng ""»
  và dòng «không thêm chữ nào ngoài object»; và object mẫu ảnh sạch đúng như câu dạy, đi qua `kiemCong`, ra `cong_khai`.
- AC-3: Given Gateway giả 127.0.0.1 ghi thân yêu cầu và `hoiCong` gọi không tiêm model, When cổng hỏi Haiku, DeepSeek, GLM, Then thân
  Haiku có `reasoning === "none"`, không có khoá `temperature`, `maxOutputTokens === 1024`; thân DeepSeek có `reasoning === "none"`,
  `temperature === 0`, `maxOutputTokens === 1024`; thân GLM không có `reasoning`, có `temperature === 0`, `maxOutputTokens === 1024`;
  `providerOptions` của cả ba vẫn bằng đúng cờ AC4 (`tuyChonGui` theo mã Gateway). (Hỏi-1 ở Cổng Phạm vi: vế Haiku đổi AC-2 của AC4;
  Hỏi-2: trần 1024.)
- AC-4: Given bộ mẫu lời trả dựng theo các dạng lời trả thật của model (rào ```` ```json ````, chữ trước object, chữ sau object có
  ngoặc nhọn không phải JSON, quote chứa `}` hay `{`, object trên nhiều dòng), When `docJson` bóc, Then trả đúng object duy nhất parse
  được; với lời trả có từ hai object parse được trở lên (kể cả object mẫu ảnh sạch rồi object có cờ true), không có object, chỉ có
  mảng, hay JSON hỏng (bị cắt giữa chừng), Then trả `null` (đóng khi lỗi — không đoán object nào là lời trả).
- AC-5: Given Gateway giả trả `finishReason` `length` (cả khi chữ đã có một object trọn rồi đuôi bị cắt, cả khi JSON dở), When
  `hoiCong` gọi, Then hàm trả `null` (đóng khi lỗi), không ném, và dòng sổ `ai_calls` (qua `recordCall` tiêm vào) mang `ok: false`,
  `loi: "het_token_ra"`; Given `finishReason` `stop` với object đúng, Then hàm trả object và dòng sổ `ok: true`, `loi: null`.
- AC-6: (cross-layer) Given Gateway giả trả lời ảnh sạch bọc rào ```` ```json ```` với quote rỗng, When `kiemCong` của pipeline gọi
  `hoiCong` thật của agent (không tiêm model), Then kết quả `cong_khai` với căn cứ `CAN_CU_SACH`; và When Gateway giả trả lời bị cắt
  (`finishReason` `length`, JSON dở), Then kết quả `loi_model` với căn cứ sai khuôn và sổ ghi `het_token_ra`. Mọi ca ACT-AC-4 (AC1)
  và AC4-AC-* (AC4) còn lại vẫn xanh.
- AC-7: (vòng 2, Ngoài-1 Mạnh chọn «nâng phạm vi sửa ngay» ở Cổng Bằng chứng 16/12) Given lời trả có một object parse được và một
  khối khác mở bằng ngoặc nhọn rồi nháy kép (dạng khoá JSON) mà không parse được — thừa dấu phẩy, thiếu ngoặc đóng, đứng trước hay
  sau object parse được, kể cả khi object parse được là mẫu ảnh sạch — When `docJson` bóc, Then trả `null` (đóng khi lỗi); và When
  `kiemCong` gọi `hoiCong` với Gateway giả trả lời trả ấy (finishReason `stop`), Then kết quả `loi_model`, không bao giờ `cong_khai`.
  Ngoặc nhọn của chữ thường (không có nháy kép ngay sau ngoặc mở, như «{ngoặc}», «{không phải json}») vẫn bỏ qua như AC-4.

## Coverage

Bỏ skill quét không gian (sổ: «bỏ coverage-scan»); không gian liệt kê bằng tay:

| Trục | Giá trị | AC |
|---|---|---|
| cờ × quote | (false,false,"") · (false,false,"  ") · (true,_,"") · (_,true,"") · (false,false,"phòng") · thiếu quote | AC-1 |
| câu hỏi | dòng luật quote rỗng · dòng «không thêm chữ» · mẫu đi qua bộ đọc | AC-2 |
| model × tham số | {haiku, deepseek, glm} × {reasoning, temperature, maxOutputTokens, providerOptions} | AC-3 |
| dạng lời trả | trần · rào · chữ trước · chữ sau có ngoặc · quote có ngoặc · nhiều dòng · hai object (→ null) · mẫu sạch rồi object cờ true (→ null) · không object · mảng · cắt dở | AC-4 |
| finishReason × lời trả | stop+object · length+JSON dở · length+object trọn | AC-5 |
| lớp | pipeline `kiemCong` → agent `hoiCong` → Gateway giả | AC-6 |
| khối JSON hỏng × vị trí | thừa phẩy sau mẫu sạch · thiếu ngoặc đóng sau mẫu sạch · hỏng trước object · ngoặc chữ thường (vẫn bỏ qua) | AC-7 |

Thước CE: mỗi ô của bảy trục có ít nhất một ca; ô đỏ (quote rỗng có cờ true, JSON cắt dở, length) đều có ca.

## Đường đo

- Ngưỡng ô cơ hội «tỉ lệ `loi_model` dưới 5% số tin đã xét»: số từ `node pipeline/scripts/do-anh-cong-khai.mjs --ban-chep` (cột
  «loại theo lý do», `loi_model`) trên lô thử nhỏ thật sau gộp, kèm đếm `ai_calls` có `loi = 'het_token_ra'` của lượt; lô do phiên
  PB40 chạy với lời của Mạnh. AC-1, AC-3, AC-4, AC-5 bảo đảm điều kiện máy; con số thật chỉ có sau lô ấy (Known limit: vòng không
  gọi model thật).
- Ngưỡng «lời trả bị cắt» `het_token_ra` ≤ 1% số lời gọi của lô: `SELECT loi, count(*) FROM ai_calls WHERE viec = 'cong-anh-cong-khai'
  AND created_at >= <giờ mở lô> GROUP BY loi` trên DB của lô; AC-5 bảo đảm phía agent ghi khoá `loi` (bộ ghi thật `taoRecordCallDb` đã
  chèn cột `loi` từ AC1 — vòng này không đo lại phía DB).
- Ngưỡng giá (Hỏi-2): giá dự tính lượt 3b = token ra trung bình mỗi lời gọi của lô × số lời gọi dự kiến × 0,50 USD/1M (giá ra Haiku 5.5)
  + phần vào ≤ 3 USD; vượt thì 3b không chạy. Số token ra lấy từ `ai_calls.output_tokens` của lô.

## Out of scope

- Nối dòng `ai_calls` với tin hay ảnh (trace): phải đổi thân ba khoá AC1 ghim và xét cột nào lên cloud.
- Tắt suy nghĩ của GLM, đổi model mặc định của cổng, đường Anthropic thẳng.
- Lượt dựng thật 3b và lô thử sau gộp — hàng PB40.
- Đổi cờ không giữ dữ liệu của AC4.

## Notes

- Không gọi model thật: mọi lời gọi tới Gateway giả 127.0.0.1 hay model giả; không DB (`recordCall` tiêm vào).
- Hồ sơ AC1 (`anh-tin-cong-khai`) và AC4 (`cong-anh-khong-giu-du-lieu`) có eval trỏ hai tệp test cũ: lượt chấm S4 ghim lại cả hai hồ sơ
  cùng một làn (re-pin), để lưới trước-gộp không báo cũ.
- Hai phép đo đã ký phải sửa cùng vòng: vế Haiku của ca `AC4-AC-2` (AC4 — Hỏi-1 ở Cổng Phạm vi) và ô «sai khuôn: quote rỗng»
  của ma trận ACT-AC-4 (AC1 — đúng việc câu giao của hàng đòi, đổi thành «quote rỗng khi có cờ true»).
- Known limits — chọn ở Cổng Bằng chứng 2026-12-16:
  - Ngoài-2: mẫu ảnh sạch trong test viết tay, không rút từ câu hỏi gửi model — đổi tên khoá trong câu hỏi mà quên bộ đọc thì test vẫn xanh, lệch chỉ lộ ở số đo lô thử.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-17:
  - Ngoài-3: mẫu ảnh sạch của test AC-2 vẫn viết tay (cùng giới hạn đã chọn ở vòng 1) — đổi tên khoá trong câu hỏi mà quên bộ đọc thì test vẫn xanh, chỉ lộ ở số đo lô thử.
