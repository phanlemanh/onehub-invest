---
schema_version: 1
feature: "Một script chung kiểm đường lùi, không báo trùng oan: câu truy vấn hỏng thì script dừng và nêu bảng, hai lượt hỏng không bao giờ so ra trùng"
slug: kiem-duong-lui-khong-bao-trung-oan
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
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

Mạnh đã duyệt bản đầu ngày 23/12: sửa thẳng bốn script và phép đo của HT80. Sửa xong mới thấy hai giá chưa nêu trên thẻ. Lưới trước khi
gộp đòi chấm lại hồ sơ nào có tệp bị sửa: bốn hồ sơ cũ đã cũ sẵn vì mã đường ống đổi (lượt ghim gần nhất của ba hồ sơ mất 38 tới 86 phút mỗi
hồ sơ, và phép đo so với số tháng 11, 12 nên có thể đỏ), và HT80 cũng phải chấm lại vì cả bốn phép đo của nó nằm trong tệp cần sửa. Bản
này đổi cách làm: không sửa tệp nào của hồ sơ đã ký, chỉ thêm dòng vào sổ quyết định của chúng.

Phần hai là hai chỗ hở của phép quét HT80 (E4) mà Mạnh cho ghi giới hạn: quét sót vài cách viết, và bảng đem đo là danh sách gõ tay.

## Criteria

- AC-1: Given bản chép DB máy thu có `field_assertions` dài hơn 1 GiB chữ, When chạy `scripts/dau-van-tay-db.sh` với danh sách bảng của từng hồ sơ trong bốn, Then thoát 0; mỗi bảng có số dòng đúng bằng số đếm riêng và băm 32 ký tự, `0 -` chỉ khi bảng rỗng, `vang` chỉ khi DB trả lời là không có bảng và người gọi đã khai bảng ấy được phép vắng. Mọi câu chạy trong phiên chỉ đọc.
- AC-2: Given bản chép ấy đã có dấu vân tay, When đổi một ô, thêm hay bớt một dòng của `field_assertions`, Then so trước với sau lệch ở đúng dòng của bảng ấy, không dòng nào khác; trả dữ liệu về như cũ thì so ra trùng. Cột khai bỏ qua mà đổi thì vẫn trùng.
- AC-3: Given một câu bất kỳ của script bị hỏng (câu băm, câu hỏi bảng có hay không, lệnh lấy lược đồ), hỏng trọn, hỏng giữa chừng hay trả rỗng, hoặc người gọi khai sai (thiếu tên DB, không có bảng nào, tên bảng hay tên cột gõ sai), When chạy script hai lần rồi so bằng `diff`, có hay không có `pipefail`, Then script thoát khác 0, nêu tên phần hỏng, và phép so vẫn báo lệch.
- AC-4: Given danh sách bảng của từng hồ sơ trong bốn, When so script chung với script cũ của hồ sơ ấy, Then tên dòng, thứ tự dòng, băm lược đồ và số dòng từng bảng giống nhau, chỉ băm nội dung bảng khác; riêng `field_assertions` script cũ để trống nên so với số đếm riêng. Hai dòng đếm `# du` của `danh-ba-s16-thang-cau-truc` không có trong script chung.
- AC-5: Given người sắp viết hay chạy một đường lùi, When mở `docs/ops/runtime-map.md` hoặc sổ quyết định của bốn hồ sơ cũ, Then thấy script chung, cách gọi, và lời báo đừng dùng bản cũ khi bảng vượt 1 GiB; sổ của HT80 trỏ tới phép quét mới.
- AC-6: Given phép quét mới, When gặp câu băm trọn dòng viết qua truy vấn con, xuống nhiều dòng, bí danh dài, `UNION ALL`, hay các dạng HT80 đã nhận, Then đều bị quét thấy; câu băm từng dòng, câu ghép vài cột và câu ép chữ một cột thì không.
- AC-7: Given mọi tệp phép quét thấy, When đo trên bản chép DB máy thu, Then bảng cần đo lấy từ chính mã của tệp (và tệp khai danh sách bảng mà nó đọc), gồm cả view; cỡ là số lớn hơn giữa dạng chữ và dạng `to_jsonb`; bảng quá 80% của 1 GiB, hay bảng để rỗng trên bản chép, thì đỏ và nêu tên, trừ khi có lý do ghi sẵn gắn với đúng những dòng nhắc tới bảng và mọi dòng băm của tệp. Một trong các dòng ấy đổi thì lý do hết hiệu lực.

## Coverage

Trục là mọi chỗ trong script chung có thể hỏng mà không ai thấy × cách người ta so kết quả. Chỗ hỏng: lời gọi khai sai, lệnh lấy lược đồ, câu hỏi
bảng có hay không, câu băm. Cách so: script gọi script (có `pipefail`) và lệnh gõ tay (không có). E3 cho hỏng lần lượt từng câu theo ba
kiểu, câu lấy từ chính lượt chạy. Đủ vì tập câu là hữu hạn và máy tự đếm.

## Out of scope

- Sửa bốn script `dau-van-tay.sh` cũ. Chúng vẫn báo trùng oan nếu ai chạy lại trên DB hôm nay; bốn hồ sơ đã áp xong, bản lưu đi kèm không còn dùng được vì DB đã đi tiếp. Sổ quyết định của từng hồ sơ có lời báo.
- Sửa phép đo của HT80. Chạy lại E3 của HT80 sau khi gộp vẫn đỏ oan. Lúc Mạnh ký, hợp đồng HT80 ghi «HT81 sửa»; bản này bỏ lời hẹn ấy với E3, và chữa E4 bằng phép quét mới ở đây.
- Các script lùi khác trong hồ sơ cũ: `bang-noi-ma-du-an`, `ghep-tin-vao-truc-can`, `nap-s09-quy-can-va-can-cao-tang`. Chúng không băm bảng nào gần trần; `chay-thu-lui.sh` của `ghep-tin-vao-truc-can` có thể cũng nuốt lỗi theo cách khác, suy từ mã, chưa tái hiện.
- Biến phép quét thành bộ test chạy ở mọi PR, và cho nó quét thêm thư mục `_acceptance`.

## Known limits

- Bản lưu dấu vân tay làm bằng script cũ không so được với script chung, vì giá trị băm khác.
- Lệnh `s37_that` của `danh-ba-s16-thang-cau-truc` vẫn gọi script cũ của hồ sơ ấy. Script `dien-tap.sh` của hai hồ sơ `nap-s09-toa-tang-vao-danh-ba` và `nap-s09-can-cao-tang-vao-danh-ba` cũng vậy. Ai chạy lại chúng trên bản chép mới phải đổi sang script chung trước.
- Phép quét đọc tên bảng trong mã; tên bảng ghép từ nhiều mảnh lúc chạy thì nó không thấy.

## Notes

- Known limits — chọn ở Cổng Bằng chứng 2026-12-23:
  - Ngoài-1: phép đo cỡ bảng E7 không tự chạy lại khi 13 trong 15 tệp được miễn thay đổi.
  - Ngoài-4: bằng chứng E6, E7 không bị coi là cũ khi một số tệp chúng đọc thay đổi, như `db/db-thu.sh`.
  - Ngoài-5: phép quét không thấy câu ghép cả dòng qua một biến trung gian; ca lành «script chung» của E6 vì thế không chứng được gì.
  - AC-6: phép quét sót hai dạng câu băm trọn bảng mà HT80 thấy: bí danh nằm ở chuỗi khác (`pipeline/scripts/check-cloud-sync.mjs`) và phần trừ cột là biến (`pipeline/scripts/don-nhom-hai-lan.itest.mjs`). Hai tệp ấy vẫn được quét thấy nhờ câu khác; tệp mới chỉ dùng một trong hai dạng thì bị bỏ qua.
