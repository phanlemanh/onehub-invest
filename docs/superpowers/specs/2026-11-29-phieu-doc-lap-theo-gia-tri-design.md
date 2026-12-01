# Phiếu thứ hai độc lập kiểm theo giá trị (NB13) — thiết kế

Hàng NB13, mở từ Ngoài-4 của hồ sơ NB10 `ghi-tam-do-sau-co-han` (Mạnh chọn «mở hợp đồng mới» ở Cổng Bằng chứng 27/11, dòng sổ
`d-20261127T111218Z-28`). Hạng T2: chạm `agent/src/enrich/ghi-tam/doc-lap.ts`, `agent/src/enrich/run.ts` và test, không chạm
`t3_paths`, không migration, không ghi DB.

## 1. Vấn đề

Luật ghi tạm (ROADMAP §3 mục 63 QĐ3 điều kiện 1) chỉ cho máy tự ghi khi hai phiếu độc lập trùng nhau: phiếu luật E1 và phiếu
model. Model chỉ là phiếu thứ hai khi lời nhắc gửi đi không mang đáp án của luật. Hôm nay `phieuDocLap(prompt)` kiểm điều đó bằng
danh sách NHÃN `DAU_DAP_AN_LUAT` («loại hình từ nhóm», «mã toà phát hiện», «danh sách toà»…), và ca test E1 của NB10 lặp trên
chính danh sách ấy. Hai hở:

1. Đáp án đi vào lời nhắc dưới một nhãn khác (vd «Gợi ý: S7», «Loại: căn hộ») thì hàm vẫn trả «độc lập».
2. Ai bỏ một nhãn khỏi danh sách thì test vẫn xanh, vì test đọc danh sách từ mã (hình dạng 5: ma trận lấy từ bên viết).

## 2. Bảng phủ ca (DB máy thu, chỉ đọc, 29/11)

Lệnh: `_acceptance/phieu-doc-lap-theo-gia-tri/probes/phu-ca.mts` chạy luật E1 (`resolveContext`) và dựng lời nhắc thật
(`buildEnrichInput`) cho mọi tin bán S03/S05 tin cậy cao/vừa có chữ. Không gọi model, không ghi.

| Chiều | Giá trị | Số tin | Ai đọc đầu ra phía sau |
|---|---|---:|---|
| Tin trong tập | S03/S05 bán, confidence high/medium, chữ > 20 ký tự | 4.191 | lượt làm giàu đêm (`run.ts`) |
| Lời nhắc có phần bối cảnh | dòng dự án / ứng viên / khu vực | 2.336 | model |
| Luật đọc ra mã toà | `buildingHint` khác null | 1.692 | `congGhiTam` (trường `block_raw`) |
| ↳ mã toà có trong chữ tin | so theo biên chữ, không phân biệt hoa thường | 1.678 | — |
| ↳ mã toà có trong bối cảnh | | 0 | — |
| Luật đọc ra loại hình | apartment 2.582 · house 342 · commercial 6 · land 3 | 2.933 | `congGhiTam` (trường `property_type`) |
| ↳ loại hình khớp từ tên nhóm | tên nhóm không vào lời nhắc, chỉ tên dự án suy ra từ nó | 558 | — |
| ↳ mã loại hoặc cụm luật khớp có trong bối cảnh | | 0 | — |
| Nhãn cũ đánh «không độc lập» | `phieuDocLap` hiện hành trên lời nhắc thật | 0 | — |

Đọc bảng: (a) đáp án toà của luật gần như luôn có sẵn trong chính chữ tin (1.678/1.692) — model đọc chữ tin là đọc nguồn, không
phải chép đáp án; nên phép kiểm theo giá trị chỉ soi phần lời nhắc NGOÀI chữ tin. Soi cả lời nhắc thì 99% tin có toà bị đánh
không độc lập và ghi tạm toà chết hẳn. (b) Hôm nay 0 lời nhắc thật rò đáp án qua bối cảnh, nên đổi sang kiểm theo giá trị không
đổi tin nào đang ghi tạm; giá trị của việc là chặn rò ở lần sửa lời nhắc sau.

Ô bỏ: lượt đọc toàn bộ (`doc-toan-bo.ts`) — ngoài phạm vi, vì nó không dùng `phieuDocLap` (lô `doc-toan-bo-loai-hinh` là phiếu
đơn, đo bù riêng của NB10). System prompt — ngoài phạm vi, vì `prompt` mà bên gọi trả là phần người dùng; system prompt cố định
trong mã, chỉ có danh sách enum, không có đáp án riêng của tin.

## 3. Thiết kế

`phieuDocLap(prompt, { tin, dapAn })`:

- `tin` = đúng đoạn chữ tin mà `buildEnrichInput` đã nhét (`text.slice(0, 500)`); `dapAn` = các giá trị luật đã đọc cho tin này:
  `ctx.buildingHint`, `ctx.propertyType` (mã enum) và cụm luật khớp trong `ctx.typeBasis` (vd «chung cư»).
- Bỏ đúng một lần đoạn `tin` khỏi lời nhắc → phần còn lại là «ngoài chữ tin». Lời nhắc không chứa nguyên văn `tin` → không tách
  được → KHÔNG độc lập (đóng khi không biết).
- Không độc lập khi phần ngoài chữ tin chứa một giá trị trong `dapAn`, so sau NFC, không phân biệt hoa thường, theo biên chữ
  (`S7` không khớp `S70`, `S2.02` khớp `S2.02`).
- Giữ vế nhãn cũ (`DAU_DAP_AN_LUAT`) làm lớp thứ hai; lời nhắc rỗng, vắng vẫn không độc lập như NB10.
- `run.ts` truyền `{ tin: text.slice(0, 500), dapAn }` của chính tin; bằng chứng đề xuất ghi thêm `doc_lap_ly_do` (`nhan`,
  `gia_tri:<trường>`, `khong-tach-duoc`, `rong`) cạnh `doc_lap`, không ghi giá trị.

Test viết ma trận TRONG tệp test (không import `DAU_DAP_AN_LUAT`): mỗi trường đáp án × mỗi chỗ đặt (chữ tin, bối cảnh dưới nhãn
lạ, cả hai, không đâu), cộng ca biên chữ và ca không tách được. Mỗi ca âm có đối chứng dương cùng lời nhắc, thông điệp ghim.

## 4. Lựa chọn và căn cứ

- Soi giá trị chỉ ngoài chữ tin (một lối sống: soi cả lời nhắc giết 99% ghi tạm toà, bảng §2).
- Không tách được thì không độc lập (mục tiêu: NB10 AC-2 «không biết model đã thấy gì → không tính là độc lập»).
- Giữ vế nhãn: rẻ, không mất gì; vế giá trị mới là thước của AC.
- Không chấm lại lô ghi tạm đã có (110 toà, 187 loại hình): bảng §2 cho 0 rò qua bối cảnh, lô có hạn đo bù riêng của NB10.

## Đặc tả UX

Bỏ — việc không chạm giao diện (dòng sổ `bỏ đặc-tả-UX`).
