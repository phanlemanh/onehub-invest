---
schema_version: 1
feature: "Bộ đọc JSON của cổng ảnh đóng khi gặp khối hỏng viết khoá không có nháy kép (khoá trần, nháy đơn), để ảnh model đã đánh dấu giấy tờ không ra công khai nhờ một object mẫu ảnh sạch đứng cạnh"
slug: doc-json-khoa-khong-nhay
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [agent, pipeline]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-17
design_doc: docs/superpowers/specs/2026-12-17-doc-json-khoa-khong-nhay-design.md
---

# Acceptance Contract: doc-json-khoa-khong-nhay

## Context

Hàng AC6 «đọc JSON khoá không nháy», đợt `ac1-ngoai-0812`. Nguồn: Ngoài-1 và Ngoài-2 ở Cổng Bằng chứng vòng 2 của AC5
(`khuon-tra-loi-cong-anh`), Mạnh chọn «mở hợp đồng mới» ngày 17/12. `docJson` (`agent/src/agents/cong-anh.ts`) chỉ đóng khi khối hỏng
mở bằng `{` rồi nháy kép; khối hỏng viết khoá trần hay nháy đơn bị coi là ngoặc của chữ thường, bỏ qua, và object mẫu ảnh sạch bên cạnh
được trả về → `cong_khai`. Chặn PB40 (ảnh tin chạy thật qua API). Phạm vi đóng theo Hỏi-1 (bản nháp theo lối c khuyên dùng): khối
hỏng có dạng khoá — nháy kép, nháy đơn, định danh chữ Unicode nối `:` — hay khối hỏng đã đóng ngoặc mà chứa tên khoá `giay_to`,
`lo_nguon`.

## Criteria

- AC-1: Given lời trả có một object mẫu ảnh sạch parse được và một khối mở bằng `{` rồi khoá trần (định danh chữ nối `:`, kể cả
  có khoảng trắng hay xuống dòng sau ngoặc mở, kể cả định danh có `_`, `$` hay chữ có dấu như `giấy_tờ`) không parse được bằng
  `JSON.parse`, đứng trước hay sau object sạch, When `docJson` bóc, Then trả `null` (đóng khi lỗi).
- AC-2: Given cùng dạng như AC-1 nhưng khoá bọc nháy đơn (`{'giay_to': true, …}`), kể cả khi chuỗi nháy đơn chứa `}`, đứng trước hay
  sau object sạch, When `docJson` bóc, Then trả `null`.
- AC-3: Given lời trả có object mẫu ảnh sạch và một khối hỏng đã đóng ngoặc, không có dạng khoá ở đầu nhưng chứa tên khoá `giay_to`
  hay `lo_nguon` (khoá bọc backtick, khoá số đứng đầu), When `docJson` bóc, Then trả `null`; và Given lời trả chỉ có một object viết khoá trần hay nháy đơn đúng cú pháp lỏng (như `{giay_to: false, lo_nguon: false,
  quote: ""}`), không có object JSON nào parse được, When `docJson` bóc, Then trả `null` — bộ đọc không nhận khuôn lỏng.
- AC-4: Given ngoặc của chữ thường không có dạng khoá — `{ngoặc}`, `{không phải json}`, `{lưu ý: xem ảnh}` (định danh dừng ở chữ có
  dấu) — đứng cạnh đúng một object JSON, When `docJson` bóc, Then vẫn trả object ấy; mọi ô ma trận AC5-AC-4 và AC5-AC-7 của
  `agent/tests/cong-anh-khuon.test.ts` giữ kết quả cũ.
- AC-5: (cross-layer) Given Gateway giả 127.0.0.1 trả (finishReason `stop`) lời trả «object mẫu ảnh sạch rồi khối khoá trần cờ true
  hỏng», và lời trả «khối nháy đơn cờ true hỏng rồi object mẫu ảnh sạch», When `kiemCong` của pipeline gọi `hoiCong` thật của agent
  (không tiêm model), Then kết quả `loi_model` với căn cứ `CAN_CU_LOI.sai_khuon`, không bao giờ `cong_khai`.
- AC-6: Given vòng chỉ đổi `docJson`, When chạy test cổng ảnh của AC1, AC4, AC5 (`pipeline/lib/anh-cong-khai.test.mjs`,
  `pipeline/lib/anh-cong-khai-khuon.test.mjs`, `agent/tests/cong-anh.test.ts`, `agent/tests/cong-anh-khuon.test.ts`), Then mọi ca xanh;
  và When so bốn tệp ấy với đầu nhánh AC5 (`91de1e89`), Then không tệp nào đổi — không ca nào bị sửa kỳ vọng cho khớp luật mới.

## Coverage

Bỏ skill quét không gian (sổ: «bỏ coverage-scan»); không gian liệt kê bằng tay:

| Trục | Giá trị | AC |
|---|---|---|
| dạng khoá của khối hỏng | khoá trần · khoá trần sau xuống dòng · định danh có `_`/`$` · khoá có dấu · nháy đơn · nháy đơn có `}` trong chuỗi | AC-1, AC-2 |
| tên khoá khuôn trong khối hỏng | khoá backtick · khoá số đứng đầu | AC-3 |
| vị trí khối hỏng | trước object sạch · sau object sạch | AC-1, AC-2 |
| khuôn lỏng một mình | khoá trần · nháy đơn (không object JSON nào) | AC-3 |
| ngoặc chữ thường (không đóng) | `{ngoặc}` · `{không phải json}` · `{phòng khách}` · `{lưu ý: …}` · ô AC5-AC-4, AC5-AC-7 | AC-4 |
| lớp | pipeline `kiemCong` → agent `hoiCong` → Gateway giả | AC-5 |
| hồi quy | test cổng ảnh AC1, AC4, AC5 xanh · bốn tệp test không đổi | AC-6 |

Thước CE: mỗi ô của bảy trục có ít nhất một ca; ô đóng (AC-1, AC-2, AC-3) và ô mở (AC-4) chạy trên cùng một bộ đọc.

## Out of scope

- Khối hỏng không có dạng khoá ở đầu và không chứa `giay_to`, `lo_nguon` (theo Hỏi-1 lối c).
- Đổi `CAU_HOI_CONG`, trần token, cờ gửi của AC4.
- Nhận khuôn lỏng (JSON5) làm lời trả hợp lệ.
- Lô thử thật và lượt dựng — hàng PB40.

## Notes

- Không gọi model thật: Gateway giả 127.0.0.1 hay hàm thuần; không DB.
- `agent/src/agents/cong-anh.ts` nằm trong `paths` eval của AC1 (`anh-tin-cong-khai`), AC4 (`cong-anh-khong-giu-du-lieu`), AC5
  (`khuon-tra-loi-cong-anh`): lượt chấm S4 ghim lại ba hồ sơ cùng một làn, trên M5 theo khe giám sát cấp.
- Chữ dạng `{note: …}`, `{ý: …}` trong lời trả sẽ đóng (`loi_model`) — chấp nhận theo luật đóng khi lỗi của cổng ảnh.
- Hỏi-1 ở Cổng Phạm vi: dạng khoá nào còn để mở (a: chỉ ASCII và nháy đơn · b: thêm khoá có dấu · c: thêm khối hỏng mang tên khoá
  khuôn). Bản nháp theo c; chọn a hay b thì bỏ ô tương ứng ở AC-1, AC-3.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-17:
  - Ngoài-1: Phép kiểm của AC5 không nối câu hỏi gửi model với bộ đọc kết quả; nếu hai bên lệch thì ảnh sạch bị giữ lại (không lộ) tới khi số đo lô thử báo.
