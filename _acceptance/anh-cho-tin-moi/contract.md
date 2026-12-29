---
schema_version: 1
feature: "Tin S03 mới có ảnh sạch thì ảnh tự lên API, không ai chạy tay; ảnh rời tin thì rời API"
slug: anh-cho-tin-moi
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [api]
status: approved
design_doc: docs/superpowers/specs/2026-12-29-anh-cho-tin-moi-design.md
lo_trinh_ma: AC7
approved_by: Mạnh
approved_at: 2026-12-29
---

# Acceptance Contract: anh-cho-tin-moi

## Context

Mạnh 29/12: tin đăng gồm cả ảnh, và lên cloud gồm cả API. Lệnh dựng ảnh chỉ chạy một lần, ngày 18/12, nên tin vào sau đó lên API không có ảnh.

**Số nào đổi:** trong tin S03 có chữ, có tệp ảnh, vào máy bảy ngày gần nhất: số tin có ảnh của chính mình trên API từ 2 trên 1.497 (đo 29/12) lên ít nhất 75%; phần còn lại đều đã có lý do. Số tin
đang mang ảnh của tin khác: từ 372 về 0. Lệnh đo: `node pipeline/scripts/do-anh-cong-khai.mjs --tin-moi 7`, thêm ở hàng này. Nền đếm bằng `probes/dem-dung-tin.mjs`.
Thời gian tới lúc tin đủ ảnh: hôm nay không có, vì không lượt nào tự chạy; đích p50 không quá 10 phút, p90 không quá 30 phút từ lúc bài vào máy, tính khi đường nhanh của PL22 đã bật.

Mạnh đã chọn cả bộ ảnh, tối đa 8 ảnh mỗi tin (29/12 19:13, phiên audit: «Cả bộ ảnh»). Năm câu còn lại trên thẻ soạn theo khuyến nghị. Câu nào trả lời khác thì tiêu chí mang câu ấy sửa trước khi duyệt.

**Duyệt phạm vi chưa phải lời bật.** Mọi thay đổi, kể cả điều kiện mới ở lượt đồng bộ, đứng sau một công tắc đang tắt: gộp mã thì không đổi lịch chạy, không đẩy ảnh, không gỡ dòng nào trên cloud.
Bật thật sau Cổng Bằng chứng, theo hồ sơ áp.

## Criteria

- AC-1 (cross-layer): Given bản chép DB, thùng ảnh giả và model giả, When tin mới có ảnh vào máy rồi lượt thường kỳ và lượt đồng bộ chạy, không ai gõ lệnh dựng, Then API trả đúng các ảnh sạch của tin theo thứ tự ảnh gốc, mỗi địa chỉ mở ra
  được ảnh thu nhỏ; ảnh bị loại không có ở thùng, ở cloud hay ở API; chạy lại lượt nữa thì không gọi model, không đẩy, không ghi gì.
- AC-2: Given tin có 0, 1, 3, 8 và 12 ảnh, với ảnh sạch, giấy tờ, dấu nguồn, quá nhỏ, thiếu tệp ở các vị trí khác nhau, When lượt chạy, Then xét tối đa 8 ảnh đầu có tệp (lời Mạnh 29/12 «Cả bộ ảnh»), ảnh sạch nào cũng lên, một ảnh bị loại hay lỗi không chặn ảnh khác; cùng một
  nội dung chỉ hỏi model một lần, đẩy một lần; tin có mọi ảnh bị loại vẫn hiện, API trả không ảnh (Hỏi-1).
- AC-3 (cross-layer): Given lượt bị ngắt ở từng bước (sau khi hỏi model, sau khi đẩy tệp, trước khi ghi), đẩy lỗi, hay bước nạp vừa dời ảnh đi giữa lượt, When lượt kế chạy, Then tin đã xong giữ nguyên, tin dở được làm nốt, không dòng nào trỏ tới tệp không có, không
  ghi ảnh đã rời tin; không giao dịch nào mở trong lúc chờ model hay chờ đẩy tệp.
- AC-4: Given model trả sai khuôn, đường gọi model hỏng nhiều lượt, tệp đang tải dở, hay hết trần chung trong ngày, When lượt chạy, Then ảnh bị trả sai khuôn được hỏi tối đa ba lần rồi đếm riêng; lỗi đường gọi hay tệp dở không trừ lần nào và lành thì ảnh vẫn lên; hết trần
  thì dừng gọn, ngày sau tiếp; lượt kết thúc trong 5 phút kể cả khi model treo; dọn ảnh rời tin và tin mới đi trước, tin cũ bù sau và nhường ngay khi có tin mới; mọi lời gọi có dòng tiền; chỉ ba model được phép.
- AC-5 (cross-layer): Given ảnh công khai của tin X nay sang tin Y, bị gỡ hẳn, đổi khoá mà cùng nội dung, đổi thứ tự, hay tin X đã nghỉ rồi sống lại, When lượt kế chạy, Then X không còn dòng của ảnh đã rời và được xét lại, Y được ảnh của mình với cùng tệp cũ, ảnh chỉ đổi
  khoá thì ở lại không gọi model, thứ tự khớp ảnh gốc; trên bản chép 29/12, số dòng không còn thuộc đúng tin từ 657 về 0, 200 dòng đổi khoá còn nguyên.
- AC-6 (cross-layer): Given công tắc đã bật, When lượt đồng bộ chạy trước khi lượt ảnh kịp dọn, Then dòng có ảnh đã sang tin khác, của tin chỉ có ảnh, tin nghỉ hay nguồn không có quyền ảnh không rời máy thu; dòng chỉ đổi khoá mà còn đúng nội dung vẫn ở lại cloud; bỏ
  từng điều kiện thì phép đo đỏ và gọi tên. Ảnh của tin mới đi bằng đường đẩy riêng của PL22, đủ mọi lớp soát của đường ấy. Công tắc tắt thì tập dòng gửi đi y như trước khi gộp.
- AC-7 (cross-layer): Given tệp ở thùng không còn dòng nào trỏ tới (Hỏi-4), When đủ 7 ngày và sổ đồng bộ cho thấy cloud cũng không còn dòng trỏ tới, Then tệp được xoá và ghi sổ; tệp còn tin dùng hay được dùng lại thì không bao giờ bị xoá; tối đa 200 tệp mỗi ngày, đợt đầu khoảng
  510 tệp chỉ mở bằng lệnh của người khai đúng số; đích thùng thật chỉ đi với DB máy thu; không chạy chồng lượt ảnh; ảnh gốc không bị đụng; tắt được riêng.
- AC-8 (judgment): Given câu hỏi mới của bước loại ảnh, logo chủ đầu tư, dự án, sàn môi giới không tính là dấu nguồn (Hỏi-5), When người xem 300 ảnh thật mà bước này vừa cho qua, gồm 200 ảnh từ vị trí thứ hai trở đi và 100 ảnh trước bị loại vì logo, Then 0 ảnh giấy tờ và 0 ảnh có dấu
  nguồn; có một ảnh thì không bật và sửa tiếp. 0 trên 200 vẫn có thể lọt tới khoảng 1,5%. Ảnh mẫu chỉ xem ở máy, không vào kho.
- AC-9 (cross-layer): Given công tắc đang tắt, When gộp mã, Then không lịch nào đổi, không ảnh nào được đẩy; bật thì lượt ảnh chạy ngay khi lượt nạp nhanh dựng xong tin, ở tiến trình và khoá riêng, chỉ nguồn S03, hai lượt không chồng nhau, lượt nạp nhanh không phải chờ nó; lỡ
  một lời gọi thì 15 phút sau nó tự chạy; tắt bằng một lệnh; lịch mới có dòng trong sổ lượt chạy; ba lượt hỏng liền, hay trên 20 tin vào sau giờ bật chờ ảnh quá một giờ, thì có cảnh báo.
- AC-10: Given tin của bảy ngày, When chạy thước, Then mỗi tin vào đúng một ô: đủ ảnh trên cloud, không có ảnh gốc, mọi ảnh bị loại (kèm lý do), đang chờ, lỗi; tin mới lên một phần ảnh hay mới ghi ở máy thu là đang chờ; ảnh của tin khác không tính; tổng các ô bằng số tin; in p50, p90
  từ lúc bài vào máy tới lúc tin đủ ảnh, đích 10 và 30 phút (lời Mạnh 29/12), cạnh giờ ảnh đầu tiên và số tin quá 30 phút chưa đủ; số khớp một câu đếm viết độc lập. Trên bản chép ở M5, lượt có 20 ảnh mới đi từ lúc tin dựng xong tới lúc dòng ảnh ở cloud không quá 2 phút.
- AC-11 (judgment): Given hồ sơ áp, When người ký đọc, Then có lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau; tách riêng phần chữ ký phủ (máy thu) và phần cần lời riêng của Mạnh (lịch mới, ghi thường kỳ, gỡ 372 dòng sai và xoá trên thùng cloud), kèm số phải đo ở 24 giờ
  đầu và mức dừng.
- AC-12 (cross-layer): Given 3.644 ảnh bị loại vì dấu nguồn theo câu hỏi cũ, và một ảnh đang công khai mà người báo là không được đăng, When câu hỏi đổi và lệnh cấm ảnh chạy, Then mỗi nội dung bị loại vì dấu nguồn được hỏi lại đúng một lần, ảnh giấy tờ và ảnh đã công khai không bị hỏi lại;
  ảnh bị cấm rời mọi tin và rời thùng ngay, không chờ 7 ngày, và không lượt nào đăng lại nội dung ấy.

## Lời đã ký đổi theo hàng này

| Hồ sơ | Lời cũ | Lời mới |
|---|---|---|
| AC1 ảnh tin công khai | mỗi tin một ảnh, xét tối đa 3 | theo lời Mạnh 29/12 «Cả bộ ảnh»: tối đa 8 ảnh, ảnh sạch nào cũng lên |
| AC1 ảnh tin công khai | ảnh lỗi thì dừng tin ở lượt ấy | ảnh lỗi thử lại sau, ảnh khác vẫn lên |
| AC1 ảnh tin công khai | giấy tờ, dấu nguồn, tệp không đọc được không xét lại | dấu nguồn xét lại khi câu hỏi đổi; tệp không đọc được thử lại |
| PB40 ảnh tin chạy thật qua API | số dòng cloud bằng mọi dòng của tin sống | bằng số dòng còn đúng ảnh của tin |

Phép đo phải sửa theo, liệt ở thiết kế §9: đổi cách đo cho khớp lời mới, không nới. Duyệt thẻ này là duyệt bốn dòng trên.

## Coverage

- Trục ảnh: sạch | giấy tờ | dấu nguồn | logo chủ đầu tư, sàn | quá nhỏ | thiếu tệp | trùng nội dung | người cấm → AC-2, AC-8, AC-12 [thước CE: 11.824 kết quả của lượt 18/12, bảng phủ ca §4]
- Trục số ảnh mỗi tin: 0 | 1 | 2–8 | quá 8 → AC-2 [thước CE: 13.148 tin có tệp, thiết kế §2]
- Trục vòng đời ảnh: mới | sang tin khác | gỡ hẳn | đổi khoá | đổi thứ tự | tin nghỉ → AC-5, AC-6, AC-7 [thước CE: 657 dòng sai tin và 200 dòng đổi khoá trên bản chép 29/12]
- Trục lượt chạy: trọn | đứt giữa chừng | model hỏng | hết giờ | hết tiền | gặp lượt nạp | gặp lượt đồng bộ | công tắc tắt → AC-3, AC-4, AC-6, AC-9
- Trục nơi tới: thùng ảnh → AC-3, AC-7 | cloud → AC-6 | API → AC-1 | cổng Invest: hàng AC8, ngoài phạm vi
- Trục nguồn: S03 → hàng này | S01, S06 → hàng AC9 | S05 và nguồn khác: không có quyền ảnh → AC-6

## Đường đo

- Tỉ lệ tin mới có ảnh, độ trễ tới lúc ảnh lên cloud, số dòng không đúng tin: `do-anh-cong-khai.mjs --tin-moi 7` trên máy thu (AC-10).
- Ảnh mở được từ ngoài: gọi API thật 20 tin mới, mở từng địa chỉ ảnh, ở 24 giờ đầu sau khi bật (AC-11).

## Out of scope

- OOS-1: Ô ảnh trên thẻ tin và trang tin ở cổng Invest: hàng AC8 ảnh tin trên cổng Invest, có bản mẫu riêng. Tới lúc ấy ảnh mới có ở API, chưa có ở cổng.
- OOS-2: Ảnh S06 và S01: hàng AC9. Hai nguồn này chưa có tệp ảnh ở máy, phải tải về trước.
- OOS-3: Tin chỉ có ảnh, không chữ: cả tin ở lại máy thu theo lời Mạnh 19/11.
- OOS-4: Che mờ dấu nguồn thay vì loại ảnh.
- OOS-5: Giữ tin lại chờ ảnh. Chữ hiện trước, ảnh theo sau.
- OOS-6: Ảnh gốc cỡ lớn, video.
- OOS-7: Bật đường nhanh của PL22 và đổi nhịp nạp sang 5 phút: việc của PL22, cần lời riêng của Mạnh. Chưa bật thì ảnh đi theo lượt đồng bộ thường và chưa tới được đích 10 và 30 phút.

## Notes

- Chưa viết mã trước khi PL22 đường theo từng tin vào main.
- Gom hàng AC3 xét lại ảnh khi rời tin: AC-5 và AC-6 phủ sáu tiêu chí của hàng ấy.
- Một migration chỉ ở máy thu, số do giám sát cấp: số lần hỏi, bản câu hỏi, giờ lên cloud; sổ chờ gỡ tệp; sổ nội dung bị cấm. Không đổi lược đồ cloud.
- Tệp lịch chạy thuộc làn ZCode, cài qua điều phối liên làn sau lời của Mạnh.
- Phép đo chạm cơ sở dữ liệu chỉ chạy trên M5.
