---
schema_version: 1
feature: S06 gặp một tin hỏng ở phía nguồn thì chỉ bỏ đúng tin ấy; mục thu dở thì lượt báo hỏng
slug: s06-trang-hong-khong-mat-ca-muc
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: verified
approved_by: Mạnh
approved_at: 2026-12-31
design_doc: docs/superpowers/specs/2026-12-30-s06-trang-hong-khong-mat-ca-muc-design.md
---

# Acceptance Contract: s06-trang-hong-khong-mat-ca-muc

## Context

Ba lượt quét S06 gần nhất (từ 05:35 ngày 29/12) mất gần hết tin thuê Hà Nội: căn hộ thuê 3.955 còn 50, 100, 300; nhà đất thuê 7.468 còn 150, 250, 600.
Một tin mang mã mà nguồn không có nhãn làm nguồn trả 404 cho cả trang chứa nó; bộ quét bỏ hết phần còn lại của mục mà lượt vẫn thoát 0.

Hàng nền. Con số đổi: số tin mỗi lượt của hai mục trên, từ 300 và 600 (lượt 05:35 ngày 30/12) về mức trước sự cố, khoảng 3.900 và 7.400. Đo ở lượt đầu sau khi
gộp và kéo `main`: `grep -E "hanoi (nhà đất|căn hộ) thuê" pipeline/logs/chotot.log | tail -2`.

Source input: giám sát giao ngày 30/12/2026 (ZC43), kèm lời «mục thu dở phải được ghi là dở».

## Criteria

- AC-1: Given một hay nhiều tin làm nguồn từ chối cả trang chứa nó (404 kèm lời «entity not found»), When quét mục ấy, Then mọi tin khác của mục được thu, kể
  cả các tin cùng trang và mọi trang sau; chỉ các tin hỏng bị bỏ, vị trí của chúng in ra nhật ký và ghi vào manifest; lượt thoát 0. Điều này đúng trong trần lời
  gọi thêm của AC-2, tức tới năm tin căn hộ hay mười tin nhà đất hỏng cùng lúc; quá mức ấy là AC-3.
- AC-2: Given trang hỏng đang được đọc lại, When bộ quét gọi thêm, Then trước mỗi lời gọi thêm có nghỉ như giữa hai trang; cả lượt gọi thêm không quá 120 lần,
  không kể thử lại vì lỗi mạng; 3 trang liền không đọc được tin nào thì dừng mục; gặp 403 hay 429 ở bất kỳ lời gọi nào thì dừng cả lượt ngay với mã 3 như trước.
- AC-3: Given một mục dừng giữa chừng (lỗi mạng, 5xx, 404 khác, 3 trang liền hỏng) hay còn tin chưa đọc vì hết lời gọi thêm, When lượt xong, Then phần đã thu
  vẫn thành bản thu; manifest của đúng vùng ấy mang `counts.failed` khác 0 và ghi chú «DỞ» kèm lý do, vùng khác mang 0; nhật ký nêu tên mục; bộ quét thoát mã 4.
  And vùng không thu được tin nào thì không có bản thu, chỉ nhật ký và mã 4 báo; And mục bị 403 hay 429 cắt ngang cũng tính vào `counts.failed` của bản thu dở.
- AC-4: Given bộ quét thoát mã 4, When lịch hằng ngày chạy tiếp, Then bản thu vẫn được nạp và mọi bước sau vẫn chạy, cả lượt kết thúc bằng mã 4 kèm dòng JOB FAIL;
  bước sau hỏng thì mã của bước ấy thắng; mã 0, 1 và 3 cho kết quả như trước.
- AC-5: Given không trang nào hỏng, When quét, Then số lời gọi, địa chỉ, tham số, thứ tự trang và nội dung từng tin giống hệt bản trước vòng; And phần chạy bóng S06
  (BT7) đọc ghi chú manifest và dòng nhật ký «… ads» vẫn nhận ra lượt hằng ngày và đếm đủ mục, kể cả khi có tin hỏng hay mục dở.

## Coverage

Trục: nguồn trả gì × ở lời gọi nào. Số lần thật đếm từ `pipeline/logs/chotot.log`, từ dòng đầu tới 30/12.

| Ô | Số lần thật | Ca kiểm |
|---|---|---|
| Trang thường × 200 | mọi lượt | AC-5 |
| Trang thường × 404 vì một tin | 3 lượt, 6 mục | AC-1 |
| Hai tin hỏng cùng trang; tin hỏng ở trang cuối | 0 | AC-1 |
| Ba tin căn hộ hỏng ở ba trang khác nhau | 0 | AC-1 |
| Mọi trang đều 404 vì một tin | 0 | AC-2, AC-3 |
| Vùng không thu được tin nào | 0 | AC-3 |
| Trang thường × 404 khác, 5xx, đứt mạng | 0 trong nhật ký còn giữ | AC-3 |
| Lời gọi thêm × 403, 429 | 0 | AC-2, AC-3 |
| Lời gọi thêm × lỗi khác | 0 | AC-3 |
| Hết 120 lời gọi thêm | 0 | AC-3 |
| 200 mà thân không phải JSON | 0 | như lỗi mạng: AC-3 |
| 200, 0 tin ở giữa mục do nguồn trả thiếu | không nhận ra được | ngoài phạm vi: vẫn hiểu là hết trang |

Ai đọc đầu ra này phía sau: bước nạp S06 (đọc tin, chép nguyên manifest vào sổ bản thu), cảnh báo máy thu (đọc mã thoát launchd), sổ lượt chạy (đọc dòng
JOB STEP; không có bước thu nên không thấy mã 4), và phần chạy bóng S06 đang đo (đọc ghi chú manifest cùng nhật ký).

## Out of scope

- Luật ngừng rao sau 21 ngày chưa biết mục nào dở: cần migration, tách hàng riêng, xong trước 18/01/2027.
- Bộ thu đuôi S06 (cùng kiểu gọi, nay chỉ chạy vùng hcmc).
- Thêm bước thu vào sổ lượt chạy của S06.
- Thu bù ba lượt đã hụt: lượt đủ kế tiếp tự lấy lại các tin còn đăng.
- 50 tin mới nhất của mỗi mục có vẻ bị bỏ ở mỗi lượt, vì bộ quét bắt đầu từ vị trí 50: chưa kiểm, giữ nguyên.

## Notes

- Vòng này chạm hai phép đo đã ký của hồ sơ khác. (1) Phần chạy bóng S06 (`hang-viec-chay-bong-s06`): hai dòng kiểm đòi bộ thu thoát 0 khi một vùng lỗi, nay
  đòi 4, đúng luật mới của AC-3; các phép so khác giữ nguyên. (2) Sổ nhóm thu (`so-nhom-mot-noi`): danh sách tệp nhắc bảng nhóm thêm một tên tệp test mới.
- Một tin hỏng tốn 12 lời gọi thêm mỗi mục; tin căn hộ nằm ở hai mục nên 24. Lượt thường gọi khoảng 1.570 lần; 120 lần là thêm chưa tới 8%, chỉ khi có
  trang hỏng.
- Đã gọi thử nguồn 7 lần ngày 30/12, một luồng, đúng nhịp, không bị chặn: cỡ trang 50, 25, 5 và 1 đều được nhận, cùng vị trí thì cùng tin đầu. Chưa thử đọc
  tới đúng tin hỏng bằng cỡ 5 và 1; lượt thật đầu tiên sẽ in «bỏ 1 tin hỏng» ở mỗi mục thuê Hà Nội nếu đúng.
- Vùng không có bản thu mới thì lịch hằng ngày nạp lại bản gần nhất của vùng ấy, như trước vòng này; nạp lại không đổi dữ liệu.
- Mục dở nhiều ngày thì cảnh báo S06 đỏ liên tục; một lỗi khác ở bước sau trong những ngày ấy nằm chung cảnh báo, phải đọc nhật ký mới phân biệt được.
- Có hiệu lực: launchd chạy tệp ở checkout chính, nên từ lượt kế sau khi gộp và kéo `main`. Không migration, không ghi DB, không đổi launchd.
- Lùi: hoàn lại commit gộp trên `main` rồi kéo.
- Làn: phiên ZT chưa mở, giám sát giao phiên LL tự sửa hai tệp của làn ZCode; đã báo ZV không chạm trong lúc này.
- Ngoài-1 (máy định tuyến 2027-01-01, đề xuất S4 known-limits): Khi lượt thu đêm bị dở, người trực tra bảng hướng dẫn vận hành không thấy trường hợp này và có thể đi tìm lỗi cơ sở dữ liệu không có thật. — `scripts/chotot-daily.sh`
- Ngoài-2 (máy định tuyến 2027-01-01, đề xuất S4 known-limits): Nếu nguồn trả về danh sách trống đúng lúc đang đọc lại đoạn có tin hỏng, một số tin lành có thể bị thiếu trong lượt đó mà mục vẫn được báo là đủ. — `pipeline/lib/quet-muc-s06.mjs`
- Ngoài-3 (máy định tuyến 2027-01-01, đề xuất S4 known-limits): Người dùng hiện không thấy khác gì; rủi ro là một lần sửa sau làm bộ thu gọi nguồn dồn dập mà phép kiểm không phát hiện, dễ bị nguồn chặn. — `pipeline/scripts/quet-muc-s06.test.mjs`
- Ngoài-4 (máy định tuyến 2027-01-01, đề xuất S4 known-limits): Người dùng hiện không thấy khác gì; rủi ro là một lần sửa sau làm sai nội dung tin ở các trang sau mà phép kiểm vẫn báo đạt. — `pipeline/scripts/s06-thu-do-ca-luot.test.mjs`
- Ngoài-5 (máy định tuyến 2027-01-01, đề xuất S4 known-limits): Người dùng hiện không thấy khác gì; rủi ro là một lần sửa sau khiến bộ thu tiếp tục gọi khi nguồn đã từ chối truy cập mà phép kiểm không phát hiện. — `pipeline/scripts/quet-muc-s06.test.mjs`
- Vòng chấm 1 dừng không kết luận: tác tử chấm tự ngắt bộ kiểm dài ở phút 35, trước trần 180 phút của kho; không lệnh nào đỏ. Soát vòng ấy nêu một lỗi mức
  thấp trong hợp đồng (AC-5): bị chặn khi đang chia nhỏ trang 1 thì phần chạy bóng không nhận ra bản thu dở. Đã sửa trước vòng 2: dòng dừng lượt nêu số tin đã
  nhận, bộ đối chiếu đọc số ấy; nhật ký cũ không có số thì đọc như trước.
- Điều kiện gộp (giám sát chốt 2027-01-01): gộp SAU lần đọc cuối của phần chạy bóng S06, 16:00 ngày 03/01/2027, để không đổi mã đối chiếu giữa kỳ đọc. Trước
  khi gộp phải ghim lại hồ sơ `hang-viec-chay-bong-s06`, vì vòng này đổi một tệp trong `pipeline/hang-viec/`.
