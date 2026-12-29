# AC7 ảnh cho tin mới: thiết kế

Hồ sơ: `_acceptance/anh-cho-tin-moi/`. Hạng T3: dữ liệu rời máy thu, có đường xoá tệp.

## 1. Vì sao

Mạnh, 29/12: «Khi tôi nói tin đăng nghĩa là bao gồm ảnh», «Xếp việc ảnh cho tin mới ngay sau PL22. Bên cạnh làm rõ lại cho những ảnh nào ko được đăng lên cloud», «Lên cloud là bao gồm API».

Lệnh dựng ảnh công khai chỉ chạy một lần, xong lúc 23:14 ngày 18/12 giờ VN. Không lịch nào gọi nó. Mọi tin vào sau giờ ấy lên API mà không có ảnh.

## 2. Số nền

Đếm trên bản chép DB máy thu ở M5, chụp 11:33 ngày 29/12 giờ VN. Lệnh: `_acceptance/anh-cho-tin-moi/probes/psql.mjs` với bốn tệp `dem-anh*.sql`, `dem-can-cu.mjs`, và `dem-dung-tin.mjs` (so theo nội dung ảnh, đúng luật ghép ảnh của bước nạp).
Mọi số là tin S03 có chữ, đang rao, trừ khi ghi khác.

| Số | Giá trị |
|---|---|
| Tin vào máy bảy ngày gần nhất, có tệp ảnh | 1.497 |
| trong đó có ảnh của chính mình ở bảng công khai | 2 |
| Tin vào máy sau lượt 18/12 | 3.150; có tệp ảnh 2.280; có ảnh của chính mình 4 |
| Mọi tin có tệp ảnh | 13.148 |
| trong đó có ảnh của chính mình | 6.971 |
| trong đó mọi ảnh đã xét đều bị loại | 3.189 |
| trong đó chưa ảnh nào được xét | 2.988: 1.994 tin mới, 994 tin cũ |
| Ảnh có tệp mỗi tin mới | trung bình 2,36; p50 1; p90 5; nhiều nhất 34; 102 tin quá 8 ảnh |
| Ảnh phải xét mỗi nhịp 15 phút | p50 7, p90 20, p99 33, nhiều nhất 41 |
| Dòng ảnh công khai trên máy thu | 7.628 |
| còn đúng khoá | 6.771 |
| đổi khoá, còn đúng nội dung | 200 |
| ảnh nay thuộc tin khác, tin cũ vẫn đang rao | 372 |
| của tin đã nghỉ, không lên cloud | 285 |
| Tệp ở thùng sẽ không còn tin nào dùng sau lần dọn đầu | 510 trên 6.396 |

Tin mới nào cũng có thể «có ảnh» mà là ảnh của tin khác: 56 tin sau 18/12 có dòng ảnh, chỉ 4 tin có ảnh của chính mình. Thước phải so nội dung, không đếm dòng.

Audit 29/12 ghi trung bình 4,75 ảnh mỗi tin. Lượt đếm này ra 2,36 bằng hai câu viết độc lập. Chưa đối chiếu được câu đếm của audit.

### Chỗ sai đang có trên API

372 tin đang rao mang ảnh nay thuộc tin khác. Đây là vế AC3 xét lại ảnh khi rời tin, gom vào hàng này. Chúng chỉ được sửa khi Mạnh cho bật.

### Ảnh bị loại vì «lộ nguồn»: 3.644

Câu hỏi gửi model viết «ảnh có logo, tên ứng dụng chat, …», nên logo nào cũng bị loại. Bản câu hỏi đọc tin trước đó ghi rõ «Tên dự án, chủ đầu tư, sàn môi giới không tính». Xếp nhóm theo từ khoá trên căn cứ model ghi, là số ước, chưa có người xem ảnh:

| Nhóm | Ảnh |
|---|---|
| Màn hình bài đăng, tin nhắn | 1.340 |
| Tên dự án, chủ đầu tư | 795 |
| Tên nguồn có trong sổ | 471 |
| Logo khác | 455 |
| Trang web, ứng dụng khác | 282 |
| Khác | 207 |
| Sàn, môi giới | 94 |

Có thể loại nhầm tối đa 1.344 ảnh: dự án, chủ đầu tư, sàn và logo khác.

### Tiền

Lượt 18/12: 10.160 lời gọi, 0,8164 USD, tức 0,00008 USD mỗi ảnh. Trần chung 20 USD một ngày.

| Việc | Cả bộ, tối đa 8 | Một ảnh đầu |
|---|---|---|
| Tin mới, mỗi tuần | 0,25 USD (3.144 nội dung của 1.834 tin) | từ 0,12 USD (1.523 nội dung) |
| Bù tin cũ, một lần | 1,3 USD (15.617 nội dung chưa xét trên 31.667 ảnh) | từ 0,24 USD (2.926 nội dung) |
| Hỏi lại ảnh bị loại theo câu hỏi mới, một lần | 0,26 USD (3.281 nội dung) | 0,26 USD |

Cột một ảnh đầu chỉ tính ảnh thứ nhất; khi ảnh ấy bị loại thì còn thử ảnh hai, ảnh ba.

## 3. Bảng ảnh nào được đăng

Đăng gồm cloud, API và cổng Invest. Cột cuối là việc của hàng này.

| Ảnh | Đăng | Căn cứ | Hàng này |
|---|---|---|---|
| S03, tin có chữ, ảnh sạch | có | Mạnh 02/11, 02/12 | tự chạy |
| S03, ảnh thứ hai trở đi | chưa | lời 02/11 chỉ cho ảnh đầu | lời Mạnh 29/12 «Cả bộ ảnh» |
| Có dấu app chat, mạng xã hội, trang rao, đường dẫn web | không | luật 6, tầng A | giữ |
| Logo chủ đầu tư, dự án, sàn môi giới | đang bị loại | luật không cấm | Hỏi-5 |
| Giấy tờ, chữ ký, con dấu, ảnh chụp tin nhắn | không | Cổng Phạm vi AC1 | giữ |
| Cạnh ngắn dưới 200 điểm ảnh | không | AC1 | giữ |
| In sẵn số điện thoại người bán | có | Mạnh nhận 19/12 | giữ |
| Tin chỉ có ảnh, không chữ (2.182 tin) | không, cả tin ở lại máy | ADR-0018, Mạnh 19/11 | giữ |
| S01 | cổng có, API không | mục 84 | Hỏi-2 |
| S06 | được, chưa có tệp nào | luật 6 | AC9 |
| S05 | không | mục 84 | giữ |
| Ảnh gốc cỡ lớn, video | không | luật 6 | giữ |

## 4. Bảng phủ ca

| Ca | Số thật | Kết quả đúng | Ai đọc phía sau | AC |
|---|---|---|---|---|
| Tin mới, có ảnh sạch | trong 1.497 | có ảnh ở API | API, cổng (AC8) | AC-1 |
| Tin mới, không ảnh gốc | 869 tin không có, 1 tin có dòng ảnh mà thiếu tệp | API trả không ảnh, đếm riêng | thước | AC-10 |
| Tin quá 8 ảnh | 909 tin | xét 8 ảnh đầu, đếm phần bỏ | API | AC-2 |
| Mọi ảnh bị loại | 3.189 tin | theo Hỏi-1 | API, thước | AC-2, AC-10 |
| Cùng nội dung ở nhiều tin | 804 tệp đứng ở từ hai tin | một lời gọi, một tệp | thùng ảnh | AC-2 |
| Ảnh sang tin khác | 372 dòng | gỡ ở tin cũ, xét lại tin cũ | đồng bộ, API | AC-5 |
| Ảnh rời hẳn | 0 dòng, thử bằng dữ liệu giả | gỡ | đồng bộ, API | AC-5 |
| Ảnh đổi khoá, cùng nội dung | 200 dòng | giữ, nối lại khoá | đồng bộ | AC-5, AC-6 |
| Ảnh đổi thứ tự | 87 dòng | sửa thứ tự | API | AC-5 |
| Tin nghỉ | 285 dòng | gỡ | đồng bộ | AC-5 |
| Tin chỉ có ảnh | 2.182 tin | không xét, không lên | lớp soát HT69 | AC-6 |
| Trả sai khuôn | 0 ở lượt 18/12 | hỏi tối đa ba lần | thước | AC-4 |
| Đường gọi model hỏng | 0 ở lượt 18/12 | không trừ lần, dừng lượt | cảnh báo | AC-4 |
| Người báo ảnh không được đăng | chưa có lối nào | gỡ ngay, không đăng lại | thùng ảnh, API | AC-12 |
| Ảnh bị loại theo câu hỏi cũ | 3.644 ảnh | hỏi lại một lần | API | AC-12 |
| Hết tiền trong ngày | 0; ngày cao nhất 6,09 USD | dừng gọn, hôm sau tiếp | cảnh báo | AC-4 |
| Đứt giữa lượt | chưa gặp | tin đã xong giữ, tin dở làm lại | thùng ảnh | AC-3 |

## 5. Cách làm

1. **Một tác vụ riêng, được gọi dậy ngay khi lượt nạp nhanh dựng xong tin,** trước cả bước đẩy chữ; 15 phút một lần nó tự chạy để vớt lời gọi lỡ. Cả ngày đêm. Khai lịch ở sổ lượt chạy cùng PR. Tiến trình và khoá riêng, nên model chậm không giữ lượt nạp nhanh. Chạy ngay trong lượt nạp bị loại: lượt nạp giữ khoá, một lời gọi treo làm tin mới chậm theo.
   Chỉ dựng lại dòng ảnh của tin vừa đổi. Bước dựng hôm nay đọc lại 51.024 ảnh, mất 64–65 giây mỗi lượt kể cả khi không ảnh nào đổi (nhật ký 29/12); bước trọn ấy giữ nhịp 15 phút làm lưới.
2. **Mỗi lượt:** dọn dòng rời tin trước, rồi tin mới nhất, rồi đẩy ngay dòng ảnh lên cloud, rồi mới bù tin cũ. Bù nhường ngay khi có tin mới; không nhận thêm ảnh sau 4 phút, cả lượt kết thúc trong 5 phút.
3. **Mỗi tin một giao dịch ngắn.** Đọc ảnh, hỏi model, đẩy tệp ở ngoài giao dịch; trước khi ghi thì kiểm lại ảnh còn thuộc tin. Sửa Ngoài-5 của AC1.
4. **Một tiến trình hỏi model cho cả lượt**, tối đa bốn lời cùng lúc. Bộ chạy nay làm tuần tự và mỗi ảnh khởi một tiến trình, 2,2 giây một ảnh.
5. **Một migration ở máy thu**, số do giám sát cấp; cloud không đổi lược đồ. Sổ kiểm thêm số lần hỏi, bản câu hỏi, giờ lên cloud lần đầu. Hai bảng mới: sổ chờ gỡ tệp (tệp, băm nội dung, cỡ, giờ rời, giờ xoá) và sổ nội dung bị cấm.
6. **So ảnh theo nội dung, không theo khoá.** Khoá ảnh đổi khi đường tệp đổi. Băm lấy từ bảng bài S03, nơi bước nạp đã ghi, không đọc lại tệp.
7. **Đồng bộ chỉ gửi dòng ảnh còn đúng nội dung của đúng tin, và chỉ khi công tắc bật.** Dọn ở máy thu là lớp một, điều kiện gửi là lớp hai. Giờ lên cloud ghi sau khi lượt đẩy đã xong. Dòng ảnh của tin mới đi bằng đường đẩy riêng của PL22: cùng khoá, cùng sổ băm, đủ mọi lớp soát; gặp lượt đồng bộ thường thì nhường, lượt ảnh kế gửi phần còn thiếu.
8. **Xoá tệp:** 7 ngày không ai dùng, sổ đồng bộ cho thấy cloud cũng đã bỏ, tối đa 200 tệp mỗi ngày. Đợt đầu 510 tệp mở bằng lệnh của người. Khoá cấp phiên, không chạy chồng lượt ảnh. Giữ các cửa HT69 đã ký ở `don-anh-tin-anh.mjs`.
9. **Cấm một nội dung ảnh:** một lệnh, gỡ khỏi mọi tin và khỏi thùng ngay. Bản đã nằm ở bộ nhớ đệm có thể còn mở được thêm một lúc.
10. **Lệnh thường kỳ khoá vào S03.** Không khoá thì khi làn thu đặt tệp S06 vào kho, ảnh S06 tự lên trước khi AC9 qua cổng.
11. **Một công tắc, tắt sẵn,** giữ cả lượt ảnh lẫn điều kiện đồng bộ. Xoá tệp có công tắc riêng.

Chữ lên trước, ảnh theo sau. Không giữ tin lại chờ ảnh, vì đích 10 phút của PL22 tính lúc tin hiện.

Ảnh thứ hai trở đi rủi ro hơn ảnh đầu. Ở lượt 18/12, ảnh đứng thứ hai bị loại vì giấy tờ 126 trên 817, ảnh đầu 118 trên 9.014. Hai nhóm không so thẳng được: ảnh thứ hai chỉ được xét khi ảnh đầu đã hỏng. Vì thế có mẫu 300 ảnh người xem trước khi bật, 200 trong đó từ vị trí thứ hai trở đi. 0 trên 200 vẫn có thể lọt tới khoảng 1,5%, tức vài trăm ảnh trong đợt bù; lối cấm một ảnh ở mục 9 là cho ca ấy.

## 6. Độ trễ

Đích của tin có ảnh gốc, theo lời Mạnh 29/12 19:18 «Ảnh cũng theo đích 10 và 30 phút»: từ lúc bài vào máy tới lúc tin đủ ảnh, p50 không quá 10 phút, p90 không quá 30 phút. Lời này thay đích 30 và 60 của bản nháp đầu.

**Đồng hồ dừng khi tin đủ ảnh:** mọi ảnh sạch trong 8 ảnh đầu đã ở cloud. Dừng ở ảnh đầu tiên thì tin tám ảnh mới lên một ảnh đã tính là đạt, trái lời «Cả bộ ảnh». Giờ ảnh đầu tiên in cạnh để tham khảo.

| Chặng | Ước |
|---|---|
| Từ lúc vào máy tới lúc chữ hiện (PL22 §3) | p50 khoảng 7, p90 khoảng 9 tới 13 phút |
| Dựng dòng ảnh của tin vừa đổi, hỏi model, đẩy tệp | dưới nửa phút cho 20 ảnh, bốn lời cùng lúc, 2,2 giây mỗi ảnh |
| Đẩy riêng dòng ảnh lên cloud | 30 tới 60 giây |
| **Tới lúc đủ ảnh** | **p50 khoảng 8 tới 10, p90 khoảng 10 tới 16 phút** |

Đây là số ghép từ các phép đo riêng, chưa chạy thử. p90 còn dư, p50 sát trần. Trượt p50 thì việc kế là rút lượt nạp nhanh, không nới đích.

Ba điều kiện để tới đích:
- Đường nhanh của PL22 đã bật và nạp 5 phút một lần. Đi theo lượt đồng bộ thường thì riêng chữ đã p50 14 phút (PL22 §3).
- Bước dựng dòng ảnh chỉ làm tin vừa đổi. Dựng trọn thì thêm hơn một phút.
- Cloud chịu được thêm lượt đẩy: tối đa 288 lượt một ngày ngoài 288 lượt của chữ, lượt không có ảnh mới thì không gọi. Phép soát sau ghi của lượt ảnh chỉ đọc bảng ảnh. Lượt bật đầu đo đĩa cloud cùng mức dừng của PL22; cạn thì dừng và hỏi, vì nâng cỡ máy là tiền.

## 7. Thứ tự với việc khác

- Sau [PL22 đường theo từng tin](https://github.com/phanlemanh/onehub-invest/pull/908) vào main: cùng sửa `sync-cloud.mjs` và chuỗi nạp.
- AC4 cổng ảnh không giữ dữ liệu, AC5 khuôn trả lời cổng ảnh, AC6 đọc JSON khoá không nháy: đã ký, đã ở main, không chặn.
- AC3 xét lại ảnh khi rời tin: chưa mở hồ sơ. Làm trong hàng này, hàng AC3 ghi trỏ sang.
- AC8 ảnh tin trên cổng Invest: hàng riêng. Cổng chưa có ô ảnh ở thẻ tin bán, thuê và không đọc bảng ảnh; cần bản mẫu ở Cổng Phạm vi riêng.
- AC9 ảnh S06 và S01: hàng riêng. Cả hai chỉ có địa chỉ ảnh ở máy chủ của nguồn, chưa có tệp; phải tải về rồi mới qua bước loại.
- Tệp lịch chạy là làn ZCode: hàng này giao lệnh, lịch cài qua điều phối liên làn.

## 8. Chữ phải sửa cùng lúc

Luật 6 trong `AGENTS.md`, ADR-0007, `.claude/rules/pii-spl.md`, `data-api/README.md` và DATA-CONTRACT còn chữ cũ về ảnh. Sửa theo lời Mạnh ở Cổng Phạm vi, chép nguyên văn; DATA-CONTRACT đi qua ZCode.

## 9. Phép đo của hồ sơ đã ký phải sửa theo

| Hồ sơ | Phép đo | Vì sao | Sửa thế nào |
|---|---|---|---|
| AC1 | `pipeline/scripts/anh-cong-khai.itest.mjs`, ca AC-2 và AC-5 | đòi không xét ảnh thứ tư, dừng tin khi ảnh lỗi | theo lời mới ở hợp đồng |
| AC1 | `_acceptance/anh-tin-cong-khai/probes/dot-bien.mjs`, năm bản phá | nhắm đúng đoạn mã sẽ đổi | viết lại bản phá trên mã mới |
| AC1 | `pipeline/lib/anh-cong-khai-mau.mjs` | đòi số tin bằng số ảnh | đếm theo ảnh |
| HT69 | `pipeline/sync-cloud.test.mjs`, ca AC-1 | so nguyên văn điều kiện gửi | so cả hai trạng thái công tắc |
| HT69 | `pipeline/tests/tin-anh-len-cloud.itest.mjs`, ca AC-3 | dữ liệu giả không có ảnh gốc | thêm ảnh gốc vào dữ liệu giả |
| AC2 | `pipeline/tests/che-chua-khoa-anh-ranh-gioi.mjs` | đòi đúng một tệp ghi bảng ảnh | khai thêm lệnh cấm ảnh |
| BT11 | `scripts/quet-quyen-nguon.test.mjs` | ghim số dòng của tệp dựng | ghim lại số dòng |
| PB40 | `buoc-4.mjs`, phép E6 | so với mọi dòng của tin sống | so với dòng còn đúng ảnh |
| HT93 (thêm 30/12) | `scripts/canh-bao-bo-lich-s16.test.mjs`, ca HT93-AC-1 | ghim bảng job đúng 19 dòng | thêm đúng dòng `anh-cong-khai`, ghim 20 |

Danh sách do phản biện 29/12 đọc mã mà ra, chưa chạy thử. Bước lập kế hoạch chạy trọn các ca này trên M5 rồi chốt.
