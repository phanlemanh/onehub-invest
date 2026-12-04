---
schema_version: 1
feature: Phiếu model chỉ tính là độc lập khi phần lời nhắc ngoài chữ tin không mang giá trị luật đã đọc cho chính tin đó (toà, loại hình), kiểm theo giá trị thay vì theo danh sách nhãn
slug: phieu-doc-lap-theo-gia-tri
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-11-29
design_doc: docs/superpowers/specs/2026-11-29-phieu-doc-lap-theo-gia-tri-design.md
---

# Acceptance Contract: phieu-doc-lap-theo-gia-tri

## Context

Ghi tạm (NB10, ROADMAP §3 mục 63 QĐ3) chỉ cho máy tự ghi khi phiếu luật và phiếu model độc lập trùng nhau. Hôm nay phép kiểm
«model không thấy đáp án của luật» dò theo danh sách nhãn trong mã, và test lặp trên chính danh sách đó: đáp án đi dưới nhãn
khác, hay một nhãn bị bỏ, đều lọt mà test vẫn xanh (Ngoài-4 của NB10, Mạnh chọn «mở hợp đồng mới» 27/11).

Source input: Ngoài-4 `_acceptance/ghi-tam-do-sau-co-han/review-findings.md` · sổ `d-20261127T111218Z-28` · GS giao NB13 29/11.

## Criteria

- AC-1: Given lời nhắc mà phần ngoài chữ tin mang mã toà luật đã đọc cho tin, dưới bất kỳ nhãn nào (kể cả nhãn không có trong
  mã), When kiểm phiếu, Then phiếu không độc lập, lý do `gia_tri:block_raw`; cùng lời nhắc bỏ giá trị đó thì độc lập.
- AC-2: Given lời nhắc mà phần ngoài chữ tin mang mã loại hình hoặc cụm luật đã khớp (vd «chung cư») của tin, When kiểm phiếu,
  Then không độc lập, lý do `gia_tri:property_type`; cùng lời nhắc bỏ giá trị đó thì độc lập.
- AC-3: Given giá trị luật chỉ nằm trong chữ tin, When kiểm phiếu, Then độc lập.
- AC-4: Given giá trị luật nằm trong phần ngoài chữ tin như một mảnh của từ dài hơn (`S7` trong `S70`, `cc` trong `ccc`) hoặc
  khác hoa thường, khác dạng Unicode (NFC/NFD), When kiểm phiếu, Then mảnh của từ dài hơn không tính, khác hoa thường hay
  dạng Unicode vẫn tính.
- AC-5: Given lời nhắc rỗng, vắng, hoặc không chứa nguyên văn đoạn chữ tin đã đưa, When kiểm phiếu, Then không độc lập, lý do
  `rong` hoặc `khong-tach-duoc`; lời nhắc mang nhãn cũ của NB10 vẫn không độc lập, lý do `nhan`.
- AC-6: Given lượt làm giàu đêm với model giả trả cùng giá trị với luật, When lời nhắc thật mang giá trị luật ở phần bối cảnh
  (cấy) và khi không mang, Then ca cấy không có đề xuất ghi tạm và bằng chứng ghi `doc_lap: false` kèm `doc_lap_ly_do`, ca
  không cấy giữ hành vi ghi tạm của NB10; bằng chứng không chứa giá trị đáp án.
- AC-7: Given test của phép kiểm, When đọc tệp test, Then ma trận ca viết trong tệp test (không đọc danh sách nhãn hay hàm chuẩn
  hoá từ mã nguồn), và bỏ riêng vế giá trị khỏi hàm (đột biến) thì ít nhất một ca AC-1 và một ca AC-2 đỏ với thông điệp ghim.
- AC-8: Given DB máy thu (chỉ đọc), When chạy lệnh đo trên mọi tin bán S03/S05 tin cậy cao, vừa với lời nhắc thật, Then in số
  tin theo từng lý do (`nhan`, `gia_tri:*`, `khong-tach-duoc`, `rong`, độc lập) với `khong-tach-duoc` = 0 và `rong` = 0; số tin
  có đáp án luật mà vẫn độc lập bằng số độc lập theo phép NB10 trên cùng tập trừ số bị đánh vì giá trị (đo 29/11: 0 bị đánh vì
  giá trị); mọi `typeBasis` có loại hình cho ra cụm luật nằm trong danh sách cụm viết tay của lệnh đo; cấy giá trị luật vào bối
  cảnh của mọi tin có đáp án thì số bị đánh vì giá trị bằng đúng số tin có đáp án; và với các đề xuất đã mang `doc_lap` (29/11:
  2), dựng lại lời nhắc, in số khớp `loi_nhac_bam` và số rò theo giá trị trong số khớp.

## Coverage

Quét bốn trục (bảng phủ ca: design doc §2, số đếm từ DB máy thu 29/11):

- Trường đáp án {mã toà, mã loại hình, cụm luật loại hình}: AC-1, AC-2.
- Chỗ đặt giá trị {chỉ chữ tin, chỉ bối cảnh, cả hai, không đâu}: AC-1, AC-2, AC-3.
- Dạng so {biên chữ, hoa thường, Unicode}: AC-4.
- Dạng lời nhắc {chuẩn, rỗng, vắng, không chứa chữ tin, mang nhãn cũ}: AC-5.
- Đường thật {lượt đêm, dữ liệu máy thu}: AC-6, AC-8. Độc lập của thước: AC-7.

Later: lượt đọc toàn bộ nếu sau này dùng phiếu thứ hai. Never: soi giá trị trong cả chữ tin (giết 99% ghi tạm toà, bảng §2).

## Đường đo

- Bỏ — hồ sơ không có `opportunity.md`; thước của hàng là AC-7 (đột biến đỏ) và AC-8 (số trên DB máy thu).

## Out of scope

- Chấm lại các lô ghi tạm đã áp ngày 28/11 (110 toà, 187 loại hình): bảng phủ ca cho 0 lời nhắc rò qua bối cảnh; lô có hạn đo
  bù riêng của NB10.
- Lượt đọc toàn bộ (`doc-toan-bo.ts`): không dùng phiếu thứ hai.
- Đổi lời nhắc hay system prompt của model; đổi luật E1.
- Ghi DB máy thu: không có migration, không có lượt ghi; AC-8 chỉ đọc.

## Notes

- Vế nhãn cũ giữ làm lớp thứ hai (AC-5); thước của hồ sơ là vế giá trị.
- Known limits — chọn ở Cổng Bằng chứng 2026-11-29:
  - Ngoài-1: Tin «tòa 1» ở nhóm chưa rõ dự án có thể lên thẻ duyệt tay kèm lý do sai.
  - Ngoài-2: Đổi độ dài đoạn chữ tin ở bộ dựng mà quên chỗ kiểm thì ghi tạm lặng lẽ đóng.
  - Ngoài-3: Giá trị luật trùng chữ cố định của khuôn bối cảnh có thể làm phiếu bị chặn oan.
  - Ngoài-4: Bộ quét import của AC-7 xanh cả khi không đọc được import nào.
- Known limits — chọn ở Cổng Bằng chứng 2026-11-29 (lượt chấm vòng 3):
  - Ngoài-1: Lệnh đo E8 có thể báo đỏ nhầm khi chữ tin có sẵn chữ giống nhãn cũ; phiếu độc lập vẫn chấm đúng.
- Vòng 3 chạy hai lần trên cùng sha aa28a2f25: lần 1 PASS nhưng bước tổng hợp ghi `verifier: script` cho 7 eval mang sang nên recheck đỏ, kết quả bỏ (bản lưu ở M5 `~/onehub-soat/nb13-r3-lan-1/`); lần 2 `--no-carry`. GS phán 10:47Z 29/11; nêu trên thẻ để Mạnh thấy khi ký lại.
