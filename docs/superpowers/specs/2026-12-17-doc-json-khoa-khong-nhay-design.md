# AC6 đọc JSON khoá không nháy — thiết kế

Hàng AC6, đợt `ac1-ngoai-0812`. Nguồn: Ngoài-1 và Ngoài-2 ở Cổng Bằng chứng vòng 2 của AC5 (`khuon-tra-loi-cong-anh`), Mạnh chọn
«mở hợp đồng mới» ngày 17/12 (sổ `khuon-tra-loi-cong-anh#d-20261217T011717Z-23`, `-24`). Giám sát cấp mã AC6 ngày 17/12.

## Vấn đề

`docJson` (`agent/src/agents/cong-anh.ts`) bóc object JSON duy nhất trong lời trả của model cổng ảnh. Vòng 2 của AC5 thêm luật đóng:
khối mở bằng `{` rồi nháy kép (dạng khoá JSON) mà không đóng hay không parse được → trả `null`, không lấy object đọc được bên cạnh.

Luật ấy chỉ nhận ra khoá bọc nháy kép. Khối hỏng viết khoá kiểu khác — khoá trần (`{giay_to: true, …}`) hay nháy đơn
(`{'giay_to': true, …}`) — rơi vào nhánh «ngoặc của chữ thường»: bị bỏ qua, và object mẫu ảnh sạch đứng cạnh nó được trả về. Pipeline
nhận object sạch → `cong_khai`. Ảnh model đã đánh dấu giấy tờ ra công khai. Dạng lời trả hiếm, hậu quả nặng.

## Cách sửa (bản nháp theo khuyến nghị Hỏi-1, lối c)

Một khối mở bằng `{` mà không đóng được, hay đóng được mà `JSON.parse` lỗi, làm `docJson` trả `null` khi MỘT trong hai điều đúng:

1. **Dạng khoá** ở đầu khối: `{ <khoảng trắng> ( " | ' | <định danh> <khoảng trắng> : )`, định danh = `[\p{L}_$][\p{L}\p{N}_$]*`
   (chữ Unicode, kể cả có dấu, không khoảng trắng). Đóng `{giay_to: …}`, `{'giay_to': …}`, `{giấy_tờ: …}`.
2. **Tên khoá của khuôn** trong khối đã đóng ngoặc được: chuỗi `giay_to` hay `lo_nguon` có mặt. Đóng khối khoá backtick, khoá số đứng
   đầu, hay dạng lạ khác mà vẫn mang tên khoá của câu hỏi.

Các phần còn lại giữ nguyên: không đổi `dongNgoac`; khối không đóng được chỉ xét điều 1 (đuôi lời trả có thể là chữ thường dài).

- Khối nháy đơn có `}` trong chuỗi bị cắt sớm → parse lỗi → dạng khoá → `null`: vẫn đóng.
- Không nhận khuôn lỏng (JSON5): một object khoá trần đứng một mình, cú pháp JSON5 đúng, vẫn ra `null` (không có object JSON nào
  parse được) → `loi_model`. Nhận nó sẽ mở cổng cho một khuôn câu hỏi không dạy; giá là tỉ lệ `loi_model` nếu model hay trả khoá trần —
  lô thử của PB40 đo.
- Ngoặc của chữ thường vẫn bỏ qua: `{ngoặc}`, `{không phải json}`, `{phòng khách}` (định danh không nối `:`), `{lưu ý: …}` (định danh
  «lưu» gặp khoảng trắng, không nối `:`). Chữ dạng `{note: …}` hay `{ý: …}` sẽ đóng — chấp nhận, vì đóng khi lỗi (luật cổng ảnh từ AC1).

### Hỏi-1 — dạng khoá nào còn được để mở

| Lối | Đóng thêm | Còn mở | Giá |
|---|---|---|---|
| a | khoá trần ASCII, nháy đơn | khoá có dấu (`{giấy_tờ: …}`), backtick, khoá số | rẻ nhất; ảnh giấy tờ còn đường ra công khai khi model viết khoá tiếng Việt |
| b | a + khoá Unicode không khoảng trắng | backtick, khoá số | thêm chữ dạng `{ý: …}` thành `loi_model` |
| c (khuyên) | b + khối hỏng chứa `giay_to`/`lo_nguon` | khối hỏng không dạng khoá và không mang tên khoá khuôn | như b; khối chữ thường nhắc tên khoá cũng đóng |

Lối c đóng mọi khối hỏng mang tên khoá của câu hỏi, bất kể cách viết khoá — đó là thứ model đã trả cờ. Giá của b và c như nhau trên
ma trận cũ: soát trước dưới đây cho 0 ô đổi.

### Soát trước ô test cũ

Mọi chuỗi có ngoặc nhọn trong ma trận AC5-AC-4, AC5-AC-7 (`agent/tests/cong-anh-khuon.test.ts`) và lời trả giả của
`agent/tests/cong-anh.test.ts`; hai tệp test pipeline không gọi `docJson`.

| Ô | Khối không phải JSON | Điều 1 | Điều 2 | Kết quả đổi? |
|---|---|---|---|---|
| chữ sau object có {ngoặc} | `{phòng khách}` | không (không nối `:`) | không | không |
| chữ trước có {không phải json} | `{không phải json}` | không | không | không |
| ngoặc chữ thường rồi object | `{ngoặc}` | không | không | không |
| quote chứa } và { · quote chứa {\" | ngoặc trong chuỗi của object hợp lệ (bị nhảy qua) | — | — | không |
| các ô còn lại | chỉ có object JSON hay khối nháy kép | đã đóng từ AC5 | — | không |

Kỳ vọng: 0 ô đổi. E7 ghim bốn tệp test cũ không đổi trong vòng.

## Ngoài phạm vi

- Khối hỏng không có dạng khoá và không chứa tên khoá của khuôn (theo lối c).
- Đổi câu hỏi `CAU_HOI_CONG`, trần token, cờ gửi.
- Lô thử thật (hàng PB40).

## Ghi lại hồ sơ cũ

`agent/src/agents/cong-anh.ts` nằm trong `paths` của eval AC1 (`anh-tin-cong-khai`), AC4 (`cong-anh-khong-giu-du-lieu`) và AC5
(`khuon-tra-loi-cong-anh`). Lượt chấm S4 của vòng này ghim lại ba hồ sơ ấy cùng một làn, trên M5 theo khe giám sát cấp.
