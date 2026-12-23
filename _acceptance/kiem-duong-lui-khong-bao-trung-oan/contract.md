---
schema_version: 1
feature: "Script kiểm đường lùi không báo trùng oan: câu truy vấn hỏng thì script dừng và nêu bảng, hai lượt hỏng không bao giờ so ra trùng"
slug: kiem-duong-lui-khong-bao-trung-oan
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: approved
approved_by: Mạnh
approved_at: 2026-12-23
---

# Acceptance Contract: kiem-duong-lui-khong-bao-trung-oan

## Context

Hàng HT81, đợt `msd-nam-vong`, đứng trên HT80. Sau khi lùi một lượt áp, người chạy `dau-van-tay.sh` rồi so với bản lưu trước khi áp;
không in gì nghĩa là DB đã về đúng chỗ cũ. Bốn script ấy băm trọn `field_assertions`, bảng nay dài 1,028 GiB chữ, quá mức 1 GiB của một
chuỗi Postgres. Câu băm lỗi, nhưng lệnh `echo` bọc ngoài nuốt lỗi: script vẫn thoát 0 và in dòng trống. Trước và sau cùng trống thì so ra
trùng, dù đường lùi có thể đã hỏng. Đã tái hiện 22/12, bằng chứng ở `_acceptance/bam-tung-dong-bang-lon/bang-co.md`.

Các kết luận đã ghi không dính lỗi: bốn bản lưu trước khi áp (17/11, 18/11, 27/11, 06/12) đều có số dòng và băm thật cho
`field_assertions`, lúc ấy từ 1,2 đến 2,95 triệu dòng; nay là 4,46 triệu.

| Bản lưu | Lúc | Số dòng `field_assertions` | Băm |
|---|---|---:|---|
| DA33 | 17/11 | 1.200.674 | `b401e146711e1534628b04dd20b5ec47` |
| DA37 | 18/11 | 1.415.440 | `a26774c989ef44b5d00aa7f0c766dc22` |
| DA42 | 27/11 | 2.473.438 | `fc24b331cd05f197bda4f306580e46d0` |
| DA43 | 06/12 | 2.949.466 | `071571ec0c0c0d4e2ab1ee282f3c0381` |

Phần hai là nợ của HT80, do soát mã ở lượt chấm 22/12 nêu: hai phép đo E3, E4 của hồ sơ ấy còn hở. Thứ tự: HT80 được ký và gộp trước, rồi
HT81 mới sửa phép đo của nó.

## Criteria

- AC-1: Given bản chép DB máy thu có `field_assertions` dài hơn 1 GiB chữ, When chạy từng script trong bốn script, Then thoát 0; mỗi bảng có số dòng đúng bằng số đếm riêng và băm 32 ký tự, `0 -` chỉ khi bảng rỗng, `vang` chỉ khi DB trả lời là không có bảng.
- AC-2: Given bản chép ấy đã có dấu vân tay, When đổi một ô, thêm hay bớt một dòng của `field_assertions`, Then so trước với sau lệch ở đúng dòng của bảng ấy, không dòng nào khác; trả dữ liệu về như cũ thì so ra trùng. Riêng script của `danh-ba-s16-thang-cau-truc` vẫn bỏ qua hai cột `retracted_at`, `retract_reason` như trước.
- AC-3: Given một câu bất kỳ của script bị hỏng (câu băm, câu hỏi bảng có hay không, câu đếm phần dư, lệnh lấy lược đồ), hỏng trọn, hỏng giữa chừng hay trả rỗng, When chạy script hai lần và so bằng đúng lệnh ghi trong hồ sơ áp, Then script thoát khác 0, nêu tên phần hỏng, và phép so vẫn báo lệch.
- AC-4: Given mọi câu đều chạy được, When so với script cũ, Then tên dòng, thứ tự dòng, băm lược đồ và số dòng từng bảng giữ nguyên; chỉ băm nội dung bảng đổi.
- AC-5: Given HT80 đã vào `main`, When chạy lại phép đo E3 của HT80 sau khi việc khác sửa hợp lệ ba tệp test và sau khi máy ghi thêm tệp sổ, Then vẫn đạt; phần đã gộp của HT80 mà kèm một tệp mã khác, hay một chữ ngoài câu băm, thì đỏ.
- AC-6: Given phép quét E4 của HT80, When gặp câu băm trọn dòng viết qua truy vấn con, xuống nhiều dòng, bí danh dài, `UNION ALL`, hay các dạng cũ, Then đều bị quét thấy; câu băm từng dòng, câu ghép vài cột và câu ép chữ một cột thì không.
- AC-7: Given một tệp còn băm trọn dòng, When E4 chạy, Then bảng cần đo lấy từ chính mã của tệp (và tệp khai danh sách bảng mà nó đọc), gồm cả view; bảng quá 80% của 1 GiB, hay bảng để rỗng trên bản chép, thì đỏ và nêu tên, trừ khi có lý do ghi sẵn gắn với đúng những dòng mã nhắc tới nó. Dòng ấy đổi thì lý do hết hiệu lực.
- AC-8: Given bản chép mới của DB máy thu, When chạy lại cả bốn phép đo của HT80 bằng bản đã sửa, Then đều đạt, sổ của HT80 có một dòng trỏ về kết quả này; lời của bốn tiêu chí HT80 không đổi một chữ.

## Coverage

Trục là mọi chỗ trong bốn script có thể hỏng mà không ai thấy × cách người ta so kết quả. Chỗ hỏng: câu băm, câu hỏi bảng có hay không,
lệnh lấy lược đồ, câu đếm phần dư. Cách so: script gọi script (có `pipefail`), lệnh gõ tay trong hồ sơ áp (không có, và một hồ sơ còn
lọc dòng `# du`). E3 cho hỏng lần lượt từng câu của từng script theo ba kiểu, câu lấy từ chính lượt chạy, lệnh so rút từ bốn
`ap-may-thu.md`. Đủ vì tập câu là hữu hạn và máy tự đếm.

## Out of scope

- Các script lùi khác trong hồ sơ cũ: `bang-noi-ma-du-an`, `ghep-tin-vao-truc-can`, `nap-s09-quy-can-va-can-cao-tang`. Chúng không băm bảng nào gần trần; `chay-thu-lui.sh` của `ghep-tin-vao-truc-can` có thể cũng nuốt lỗi theo cách khác, suy từ mã, chưa tái hiện.
- Tạo lại bốn bản lưu cũ. DB đã đi tiếp nhiều lượt áp sau đó nên không còn dùng để so được, với script cũ hay mới.
- Chạy lại diễn tập trọn đường áp và lùi của bốn hồ sơ: chúng đã áp xong, số kỳ vọng ghi theo dữ liệu tháng 11 và 12.
- Biến E4 thành bộ test chạy ở mọi PR, và cho nó quét thêm thư mục `_acceptance`.

## Known limits

- Bản lưu dấu vân tay làm bằng script cũ không so được với script mới, vì giá trị băm đổi.
- E4 đọc tên bảng trong mã; tên bảng ghép từ nhiều mảnh lúc chạy thì nó không thấy.

## Notes

