---
schema_version: 1
feature: Bước dựng tin S03 dò tên xã cũ nhanh hơn, mọi kết quả giữ nguyên
slug: do-xa-cu-nhanh
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: draft
approved_by:
approved_at:
design_doc: docs/superpowers/specs/2026-12-25-do-xa-cu-nhanh-design.md
---

# Acceptance Contract: do-xa-cu-nhanh

## Context

HT98 dò xã cũ nhanh hơn, giám sát tách khỏi PL22 tin P1 đi thẳng tới Invest ngày 25/12. Khi bài S03 không nêu tên phường hiện hành, bước dựng tin dò tên xã, phường cũ
(trước sáp nhập) bằng hàm `matchXaCuCoTienTo`. Hàm dựng lại một biểu thức cho từng tên ở từng bài, nên chiếm phần lớn thời gian tính của mỗi lượt nạp S03.

**Số nào đổi:** giây của bước dựng tin mỗi lượt nạp S03 trên máy thu. Hôm nay trung vị 359 giây trên 60 lượt gần nhất. Lệnh đo: đọc dòng `JOB STEP … bước transform-zalo` ở
`pipeline/logs/s03-nap-15phut.log`. Trên M5: @@TRUOC@@ xuống @@SAU@@ giây.

**Số nào không được đổi:** nơi gắn khu vực của mọi bài, mọi tin, mọi phát biểu trường.

**Gộp chính là áp.** Lượt nạp 15 phút chạy mã ở checkout chính, nên lượt kế sau khi kéo main dùng hàm mới. Vì vậy hàng này vào main sau buổi áp GT17 tối 25/12, theo lời giám sát.

## Criteria

- AC-1 (cross-layer): Given bản chép DB máy thu trên M5, When một lượt dựng tin chạy trọn và mỗi lần gọi thật chạy cả hàm cũ lẫn hàm mới, Then số lần lệch là 0 và số lần gọi, số lần ra xã đều lớn hơn 0.
- AC-2 (cross-layer): Given mọi chữ bài khác nhau trong bảng bài của S03 và S05, When dò với danh sách tên xã cũ của từng thị trường có tên xã cũ, Then hàm mới cho đúng kết quả của hàm cũ ở mọi cặp, 0 lệch; ba bản cố ý làm hỏng thì phép so phải thấy lệch, bản nào
  dữ liệu thật không phân biệt được thì nói rõ và AC-3 bắt bản ấy.
- AC-3: Given chuỗi dựng sẵn theo từng luật của hàm cũ (tiền tố viết hoa, viết tắt, dính liền, nhiều khoảng trắng, xuống dòng; dấu tổ hợp; tên đứng sát chữ hay số khác; tên này là đầu của tên kia; hai tên cùng độ dài trỏ hai xã hay cùng một xã; một chữ cái; chữ rỗng;
  danh sách rỗng hay vắng; tên có ký tự đặc biệt), When gọi cả hai hàm trên mọi tên xã cũ thật, Then kết quả bằng nhau ở từng chuỗi và đúng giá trị viết trước.
- AC-4 (cross-layer): Given cùng một bản chép, When dựng tin bằng hàm cũ rồi bằng hàm mới, Then mọi tin S03 và mọi phát biểu trường bằng nhau, chỉ trừ giờ ghi và nhật ký xuất xứ; phép so ấy đỏ khi một bài bị gắn sai khu vực.
- AC-5: Given hai lượt cũ và hai lượt mới xen kẽ trên cùng máy, When đo giây, Then hàm mới tốn không quá 10 giây một lượt và cả lượt dựng tin nhanh hơn ít nhất 70 giây; in tải máy cạnh từng số.
- AC-6 (cross-layer): Given các phép kiểm đã ký của PX1 danh bạ phường xã toàn quốc, When chạy lại trên mã mới, Then tất cả đạt như trước, không sửa câu kiểm nào.
- AC-7: Given vòng xong, When đọc `ap.md`, Then có lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau; nói rõ gộp là áp, thời điểm được gộp, và mức dừng: sau gộp mà số tin đổi khu vực không do bài mới lớn hơn 0 thì lùi.

## Coverage

- Trục chữ của bài: có tiền tố và tên | có tiền tố, không tên | có tên, không tiền tố | không gì | rỗng [thước CE: mọi chữ bài thật ở AC-2, bảng phủ ca §2]
- Trục danh sách tên: đủ | rỗng | thị trường không có | tên trùng độ dài | tên lồng nhau [thước CE: 34 thị trường của danh bạ, bảng phủ ca §2]
- Trục nơi gọi: bước dựng tin S03 là nơi gọi duy nhất trong mã; S06 tra thẳng tên, không qua hàm này [thước CE: tìm chữ trong app, agent, pipeline, scripts, data-api, collector, bảng phủ ca §1]

## Đường đo

- Giây của bước dựng tin trên máy thu: dòng `JOB STEP` của bước `transform-zalo` ở nhật ký lượt nạp 15 phút, trung vị 60 lượt trước và 60 lượt sau khi gộp.

## Out of scope

- OOS-1: Dò phường hiện hành (khoảng 22 giây một lượt), bớt ghi lại tin không đổi, đổi nhịp nạp: ở PL22.
- OOS-2: Đổi luật nhận tên xã cũ: vẫn chỉ nhận khi bài gọi đích danh, vẫn không đoán khi hai xã cùng khớp.
- OOS-3: Gắn lại tin cũ. Kết quả không đổi nên không có gì để gắn lại.

## Notes

- Phần giây hàng này rút không tính vào số của PL22.
- Hồ sơ đã ký khai `pipeline/lib/dvhc.mjs` trong phạm vi bằng chứng: PX1 danh bạ phường xã toàn quốc (8 phép). Hồ sơ DV1 nút dự án trỏ xã mới có nêu tệp này trong chữ nhưng không khai trong phạm vi.
