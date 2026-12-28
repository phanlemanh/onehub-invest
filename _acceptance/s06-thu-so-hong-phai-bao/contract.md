---
schema_version: 1
feature: Lượt thu số S06 phải báo hỏng khi nguồn trả trang lỗi, trang rỗng, trang đổi nút, hay khi nạp số vào DB hỏng; số chưa nạp được thì lượt sau nạp bù
slug: s06-thu-so-hong-phai-bao
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: verified
approved_by: Mạnh
approved_at: 2026-12-27
---

# Acceptance Contract: s06-thu-so-hong-phai-bao

## Context

Lượt thu số S06 mở từng trang tin và bấm nút hiện số. Trang 404, 500, 503, trang rỗng và trang đổi nút hiện đều ghi chung một loại «không có
nút» và không tính là lỗi. Thử 26/12: 25 trên 25 tin như vậy mà lượt thoát 0, sổ ghi «xong». Nạp số vào DB hỏng thì chỉ có một dòng nhật ký
rồi cũng thoát 0; tài khoản ấy đã bị coi là có số nên không lượt nào thu lại, số nằm ngoài DB cho tới khi có người chạy bù tay.

Số nền, 14 lượt cuối tới 26/12 (8 tới 280 tin mỗi lượt): «không có nút» 0 tới 2 tin mỗi lượt, cao nhất 2 trên 33. Nạp hỏng: 0 lần trong 33
lượt có dòng tổng kết. Hàng nền: không con số nào trên màn đổi.

Source input: bảng dạng hỏng của ZC37 lịch thu ngoài kho vào kho và sổ; giám sát cấp mã ZC40 ngày 26/12/2026. Làn ZV viết mã, LL soát.

## Criteria

- AC-1: Given lượt có từ ba tin trở lên và mọi tin cùng rơi vào một loại (404 hay 410; 5xx; trang rỗng; trang không còn nút), When lượt lịch S06 chạy, Then
  lượt thoát khác 0, sổ lượt chạy ghi «hỏng», và dòng tổng kết của lượt đếm riêng từng loại: trang mất, lỗi máy chủ, trang rỗng, không có nút.
- AC-2: Given bốn loại trên cộng lại, When có ba tin liền nhau rơi vào, hoặc quá nửa số tin của lượt từ năm tin trở lên, Then lượt báo hỏng;
  dưới mức ấy thì lượt thoát 0, kể cả lượt chỉ có một hay hai tin. Trang nói rõ tin không còn, hết hạn hay đã bán là tin đã rời danh sách:
  không cộng vào mức này, kể cả khi trang trả 404. Lượt chạy hết phần việc của nó và số đã lấy được vẫn nạp, dù kết luận là hỏng.
- AC-3: Given nạp số vào DB hỏng, When lượt kết thúc, Then lượt thoát khác 0; And When lượt sau chạy lúc DB đã lành, Then mọi số còn nằm chờ, của
  một hay nhiều lượt hỏng trước đó, được nạp đủ mà không mở lại trang tin nào, và nạp lần nữa không thêm dòng. DB vẫn hỏng thì lượt sau cũng
  thoát khác 0, dù không có tin mới.
- AC-4: Given lượt lành, lượt bị chặn (403, 429, xác minh người), lượt có tin đã rời danh sách, hay lượt bị dừng bằng tín hiệu, When chạy, Then mã
  thoát, dấu dừng ngày và số trang mở y như trước vòng này; lượt hỏng theo AC-1 tới AC-3 không ghi dấu dừng ngày.
- AC-5: Given phần mã của vòng, When liệt kê tệp đổi, Then chỉ có bộ thu số S06, test của nó, tệp bọc lịch S06 và bảng chia bài kiểm. Trần tin,
  ngưỡng xác minh, nhịp nghỉ, địa chỉ và tài khoản không đổi.

## Coverage

Hai trục: trang tin trả gì × nạp DB ra sao. Số đếm từ nhật ký lượt S06 trên máy thu, 14 lượt cuối tới 26/12.

| Ô | Số thật | Ca kiểm |
|---|---|---|
| Có số × nạp lành | mọi lượt | AC-4 |
| Vài tin không có nút (0 tới 2) × nạp lành | 14 trên 14 lượt | AC-2, AC-4 |
| Ba tin liền hay quá nửa rơi vào bốn loại × nạp lành | 0 | AC-1, AC-2 |
| Có số × nạp hỏng | 0 trên 33 lượt | AC-3 |
| Rơi vào bốn loại × nạp hỏng | 0 | AC-3: một mã hỏng là đủ, số vẫn nằm chờ |
| 403, 429, xác minh người | có, chặn ngày 25 và 26/12 | AC-4 |
| Còn nút mà bấm không ra số | 0 trong 14 lượt cuối | đã dừng lượt và báo hỏng từ trước vòng; AC-4 giữ nguyên |
| Không tải được trang (hết giờ, đứt kết nối) | 1 tin trong 14 lượt cuối | như trên |
| Tin đã rời danh sách | 18 trên 33 lượt | AC-4 |
| Lượt sau không chạy vì có dấu dừng ngày | 4 lượt trong hai ngày 25 và 26/12 | ngoài phạm vi: số nằm chờ tới lượt chạy kế tiếp |

Ai đọc đầu ra này phía sau: tệp bọc lịch S06 (dấu dừng ngày, mã thoát), sổ lượt chạy và trang lượt chạy trên Ops, bước gắn số vào tin S06.

## Out of scope

- Vượt hay né bước xác minh người; đổi trần tin, ngưỡng xác minh, nhịp nghỉ, địa chỉ, tài khoản.
- Dừng lượt sớm khi gặp ba tin liền rơi vào bốn loại: lượt vẫn chạy hết phần việc như hiện nay. Lịch đang đặt 25 tin mỗi lượt, ba lượt mỗi
  ngày, nên ngày nguồn hỏng thì mở tối đa 75 trang vô ích.
- Báo tới điện thoại: sổ ghi «hỏng» là đủ ở vòng này.
- Thu lại các tin rơi vào bốn loại trong cùng ngày: lượt sau tự thử lại, như hiện nay.

## Notes

- Các lượt 41 tới 280 tin ở số nền là trước khi hạ trần xuống 25 tin (26/12). Log cũ không ghi mã trang nên chưa biết bao nhiêu tin «không có
  nút» là 404; bốn số đếm mới sẽ cho biết.
- Không chạm tệp của lượt S06 tới khi xong ba lượt đo ngày 27, 28 và 29/12.
- Triển khai chỉ là gộp vào `main` rồi kéo checkout chính. Không khởi động lại dịch vụ, không ghi DB ngoài lượt thu thường ngày.
- Kiểm sau khi áp: lượt S06 kế tiếp vẫn thoát 0 nếu nguồn không chặn, dòng tổng kết có bốn số đếm mới.
- Lời duyệt ở Cổng Phạm vi, Mạnh gõ 06:09 ngày 27/12/2026, nguyên văn: «/acceptance-gate:approve s06-thu-so-hong-phai-bao duyệt». Lời ấy nhận cả hai khuyến nghị trên thẻ: mức báo hỏng (Hỏi-1) và chạy tiếp hết lượt (Hỏi-2).
- Ngoài-1 (máy định tuyến 2026-12-28, đề xuất S4 known-limits): Người vận hành gặp lượt thu số báo hỏng kiểu mới thì không tìm được hướng dẫn nào nói nó nghĩa là gì. Nếu danh sách số chờ nạp bị hỏng, mọi lượt sau đều dừng cho tới khi có người tự mò ra cách sửa. — `pipeline/thu-so-s06.mjs`
- Ngoài-2 (máy định tuyến 2026-12-28, đề xuất S4 known-limits): Nếu sau này có thay đổi làm hỏng việc nhận ra trang trắng, bộ kiểm chạy hằng ngày sẽ không phát hiện. Khi đó lượt thu có thể không báo đúng là nguồn đang trả trang trống. — `pipeline/scripts/thu-so-s06-hong.test.mjs`
- Ngoài-3 (máy định tuyến 2026-12-28, đề xuất S4 known-limits): Việc phát hiện trang tin đã mất nút hiện số mới được thử trên trang mẫu tự viết, chưa thử trên trang thật. Trang thật có thể bị xếp nhầm sang loại tin hết hạn hay bị chặn, khiến đợt hỏng không được báo đúng. — `_acceptance/s06-thu-so-hong-phai-bao/probes/lich.mjs`
