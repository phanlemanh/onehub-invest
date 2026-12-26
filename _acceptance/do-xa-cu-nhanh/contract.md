---
schema_version: 1
feature: Bước dựng tin S03 dò tên xã cũ nhanh hơn, mọi kết quả giữ nguyên
slug: do-xa-cu-nhanh
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: verified
approved_by: Mạnh
approved_at: 2026-12-25
design_doc: docs/superpowers/specs/2026-12-25-do-xa-cu-nhanh-design.md
---

# Acceptance Contract: do-xa-cu-nhanh

## Context

HT98 dò xã cũ nhanh hơn, giám sát tách khỏi PL22 tin P1 đi thẳng tới Invest ngày 25/12. Khi bài S03 không nêu tên phường hiện hành, bước dựng tin dò tên xã, phường cũ
(trước sáp nhập) bằng hàm `matchXaCuCoTienTo`. Hàm dựng lại một biểu thức cho từng tên ở từng bài, nên chiếm khoảng 36% cả bước dựng tin (đo trên M5).

**Số nào đổi:** giây của bước dựng tin mỗi lượt nạp S03 trên máy thu. Hôm nay trung vị 359 giây trên 60 lượt gần nhất. Lệnh đo: đọc dòng `JOB STEP … bước transform-zalo` ở
`pipeline/logs/s03-nap-15phut.log`. Trên M5: 228 xuống 145 giây (trung bình hai lượt mỗi bên), riêng hàm từ 83 xuống 0,3.
Máy thu chậm hơn M5, ước bớt khoảng 80 tới 130 giây mỗi lượt; đây là ước, đo thật sau khi gộp.

**Số nào không được đổi:** nơi gắn khu vực của mọi bài, mọi tin, mọi phát biểu trường.

**Gộp chính là áp.** Lượt nạp 15 phút chạy mã ở checkout chính, nên lượt kế sau khi kéo main dùng hàm mới. Vì vậy hàng này vào main sau buổi áp GT17 tối 25/12, theo lời giám sát.

## Criteria

- AC-1 (cross-layer): Given bản chép DB máy thu trên M5, When một lượt dựng tin chạy trọn và mỗi lần gọi thật chạy cả hàm cũ lẫn hàm mới, Then số lần lệch là 0 trên mọi lần gọi (đo nháp: 351.044 lần). Số lần ra xã được in; đo nháp là 0, nên tiêu chí này chỉ chứng nửa «không ra xã», nửa kia do AC-3 chứng.
- AC-2 (cross-layer): Given mọi chữ bài khác nhau trong bảng bài của S03 và S05, When dò với danh sách tên xã cũ của từng thị trường có tên xã cũ, Then hàm mới cho đúng kết quả của hàm cũ ở mọi cặp, 0 lệch. Đo nháp: 7.648.028 cặp, 170 cặp ra xã. Các bản cố ý làm hỏng chạy
  cùng, in số lệch; bản nào dữ liệu thật không phân biệt được thì AC-3 phải bắt.
- AC-3: Given chuỗi dựng sẵn theo từng luật của hàm cũ (tiền tố viết hoa, viết tắt, dính liền, nhiều khoảng trắng, xuống dòng; dấu tổ hợp; biểu tượng đứng sát; tên đứng sát chữ hay số khác; tên này là đầu của tên kia; một bài gọi hai hay ba tên: ngắn trước dài sau, dài trước ngắn sau, cùng độ dài trỏ hai xã, lặp một tên; chữ kiểu 𝗔 đứng sát tên hay tiền tố; một chữ cái; chữ rỗng;
  danh sách rỗng hay vắng; tên có ký tự đặc biệt), When gọi cả hai hàm trên mọi tên xã cũ thật (8.572 tên, 34 thị trường), Then kết quả bằng nhau ở từng chuỗi, đúng giá trị viết trước, và cả sáu bản
  cố ý làm hỏng đều bị bắt.
- AC-4 (cross-layer): Given cùng một bản chép, When dựng tin bằng hàm cũ rồi bằng hàm mới, Then mọi tin S03 và mọi phát biểu trường bằng nhau, chỉ trừ giờ ghi và nhật ký xuất xứ; phép so ấy đỏ khi một bài bị gắn sai khu vực.
- AC-5: Given hai lượt cũ và hai lượt mới xen kẽ trên cùng máy, When đo giây, Then hàm mới tốn không quá 5 giây một lượt và cả lượt dựng tin nhanh hơn ít nhất 60 giây (đo nháp 83); in tải máy cạnh từng số.
- AC-6 (cross-layer): Given tám phép kiểm đã ký của PX1 danh bạ phường xã toàn quốc có khai tệp `pipeline/lib/dvhc.mjs`, When chạy lại trên mã mới, không sửa câu kiểm nào, Then sáu phép (E1–E4, E7, E8 của PX1) đạt.
  Hai phép còn lại, bộ thử `px1_cu` (E10) và thước `px1_do` (E9), đã đỏ sẵn từ trước vòng, nên chạy trên cả hai cây, mã trước vòng và mã mới, cùng một bản chép DB: kết quả phải giống nhau từng ca, từng dòng, chỗ đỏ sẵn được in ra gọi đúng tên,
  ca đỏ nào khác thì không đạt; cây cấy hàm dò hỏng phải cho kết quả khác. (Mạnh duyệt đổi lời 26/12: trước đó `px1_cu` phải đạt.)
- AC-7 (cross-layer): Given vòng xong, When đọc `ap.md`, Then có lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau; nói rõ gộp là áp và thời điểm được gộp. Có lệnh kiểm sau, chỉ đọc: chụp khu vực của mọi tin S03 ngay trước khi kéo main, so lại sau lượt nạp đầu,
  tin nào đổi thì chạy cả hai hàm trên chữ các bài của nó; hai hàm khác nhau ở một bài là lùi. Lệnh ấy đã chạy trên bản chép: không đổi gì ra 0, cấy một tin đổi vì hàm sai thì đỏ, tin đổi vì việc khác thì không đỏ.

## Coverage

- Trục chữ của bài: một chỗ gọi tên | nhiều chỗ gọi tên | có tiền tố, không tên | có tên, không tiền tố | không gì | rỗng [thước CE: mọi chữ bài thật ở AC-2, bảng phủ ca §2]
- Trục danh sách tên: đủ | rỗng | thị trường không có | tên trùng độ dài | tên lồng nhau [thước CE: 34 thị trường của danh bạ, bảng phủ ca §2]
- Trục nơi gọi: bước dựng tin S03 là nơi gọi duy nhất trong mã; S06 tra thẳng tên, không qua hàm này [thước CE: tìm chữ trong app, agent, pipeline, scripts, data-api, collector, bảng phủ ca §1]

## Đường đo

- Giây của bước dựng tin trên máy thu: dòng `JOB STEP` của bước `transform-zalo` ở nhật ký lượt nạp 15 phút, trung vị các lượt sau khi áp GT17 và trước khi gộp, so với 60 lượt sau khi gộp; ghi số lượt thật có. Bớt từ 60 giây là đạt; ít hơn thì báo là trượt mức chờ, không lùi vì lý do ấy.

## Out of scope

- OOS-1: Dò phường hiện hành (khoảng 22 giây một lượt), bớt ghi lại tin không đổi, đổi nhịp nạp: ở PL22.
- OOS-2: Đổi luật nhận tên xã cũ: vẫn chỉ nhận khi bài gọi đích danh, vẫn không đoán khi hai xã cùng khớp.
- OOS-3: Gắn lại tin cũ. Kết quả không đổi nên không có gì để gắn lại.

## Notes

- Phần giây hàng này rút không tính vào số của PL22.
- Hồ sơ đã ký khai `pipeline/lib/dvhc.mjs` trong phạm vi bằng chứng: PX1 danh bạ phường xã toàn quốc (8 phép). Hồ sơ DV1 nút dự án trỏ xã mới có nêu tệp này trong chữ nhưng không khai trong phạm vi.
- Giới hạn đã biết: CI không chạy `pipeline/lib/do-xa-cu.test.mjs`. Lệnh `npm test` của pipeline không gồm thư mục `lib/`, tệp test của PX1 (`dvhc.test.mjs`) cũng vậy. Phép kiểm này chạy ở lượt chấm và khi ghim lại hồ sơ.
- Ngoài-1 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Nếu phần dựng tin liên quan bị đổi trước hoặc sau khi gộp, kết quả nghiệm thu cũ vẫn được coi là còn đúng dù đã đo trên mã khác. Người vận hành có thể gộp mà không biết cần đo lại. — `_acceptance/do-xa-cu-nhanh/evals.yaml`
- Ngoài-2 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Phép kiểm sau gộp không soi lại một số bài thu trong khoảng giữa lần chép dữ liệu thử và lúc chụp, dù tờ áp nói đã soi. Một tin bị sai phường ở nhóm bài này có thể không bị báo. — `_acceptance/do-xa-cu-nhanh/probes/sau-gop.mjs`
- Ngoài-3 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Với bài viết bằng kiểu chữ trang trí, phép so cũ và mới chưa thử đúng dạng chữ mà hệ thống thật sự đọc. Nếu hai cách dò lệch nhau ở các bài này thì nghiệm thu không phát hiện. — `_acceptance/do-xa-cu-nhanh/probes/may-thu.mjs`
- Ngoài-4 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Phép thử chưa bảo vệ trường hợp lượt dựng tin đang chạy dở khi mã mới về máy. Nếu phần loại lượt này hỏng về sau, người áp có thể được báo đạt dựa trên lượt chạy bằng mã cũ. — `_acceptance/do-xa-cu-nhanh/probes/may-thu.mjs`
- Ngoài-6 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Nghiệm thu chỉ xác nhận một phần dữ liệu không bị lệnh kiểm sau gộp thay đổi. Nếu về sau lệnh lỡ ghi vào chỗ khác, phép thử không báo. — `_acceptance/do-xa-cu-nhanh/probes/may-thu.mjs`
