# PL22 tin P1 đi thẳng tới Invest: thiết kế

Trạng thái: nháp 25/12, chờ Mạnh ở Cổng Phạm vi. Chưa viết mã.

## 1. Đích

Tin S03 hiện trên cổng Invest và API trong khoảng 10 phút tính từ lúc bài vào máy (lời Mạnh 24/12 18:39). «Vào máy» là `stg_zalo_posts.posted_at` sớm nhất của tin: giờ máy
nhận bài, cùng cột với mốc đầu của BT22 thước vòng phút. Làm giàu báo riêng bằng BT22.

## 2. Hôm nay mất bao lâu, ở đâu

Tin vào máy 22–24/12, 559 tin chữ hiện được, bản chép DB máy thu chụp 03:15 ngày 25/12 (`discovery/do-chang-2512.txt`). Phút.

| Chặng | p50 | p90 |
|---|---:|---:|
| Gom bài thành lô | 0,5 | 0,9 |
| Chờ lượt nạp và dựng tin | 13,0 | 25,7 |
| Bổ sung trường (toà, dải diện tích) | 0,4 | 2,8 |
| Chờ và chạy đồng bộ lên cloud | 32,3 | 44,3 |
| **Từ lúc vào máy tới lúc hiện** | **48,2** | **92,0** |

Ban ngày (7–22 giờ) p50 47,5, p90 71,8. Bài vào 22–7 giờ, 36 tin: p50 120, p90 387, vì lượt nạp nhanh không chạy ban đêm và lượt 00:00 giữ khoá khoảng hai giờ để model đọc bài
(khoá giữ tới 02:04–02:13 trong ba đêm gần nhất).

> Sửa 26/12, khi đọc mã: tệp bọc đã nhả khoá nạp trước bước model từ 30/10 (`fc9483eb3`). Khoảng trống 22–7 giờ là do lịch, không do khoá. Máy thu cũng chậm hơn M5: 60 lượt tới sáng
> 26/12, riêng bước dựng tin mất 326 giây ở giữa, 407 ở mức 90%, lâu nhất 700.

Bước dựng tin trên máy thu: trung vị 374, 349, 355 giây các ngày 22, 23, 24/12. Trên M5, cùng dữ liệu, dưới tải 4–8 trên 18 nhân: 217 tới 262 giây, cộng 46 tới 52 giây cho
các bước gắn toà, gắn căn, dải diện tích. Lượt không có bài mới cũng mất chừng ấy, vì mỗi lượt đọc lại cả 558.467 bài và ghi lại cả 17.741 tin.

Thời gian ấy nằm ở (`discovery/do-ham-2512.txt`, `do-transform-2512.txt`):

| Phần | Giây trên M5 |
|---|---:|
| Dò phường, xã cũ của bài; riêng hàm dò xã cũ 104 | 128 |
| Phân xử lại trường của mọi tin | 41–47 |
| Ghi lại phát biểu của mọi bài | 24–29 |
| Ghi từng tin, đối soát tin nghỉ | 12–15 |
| Còn lại: đọc bài, đọc chữ, gom tin | khoảng 25 |

Hàm dò xã cũ dựng lại một biểu thức cho từng tên xã ở từng bài, kể cả bài không có chữ «phường» hay «xã».

Bài mới làm đổi rất ít tin: thả lại 194 bài của 15 phút thì 67 tin đổi; 1.766 bài của hai giờ thì 339 tin đổi. Mọi tin đổi đều có bài của người vừa đăng; 113 tin khác chỉ đổi cột nhật ký
xuất xứ, cột ấy không lên cloud.

## 3. HT85 rút được bao nhiêu, còn thiếu bao nhiêu

Mô phỏng trên đúng 559 tin ấy, theo giờ bài thật, phút từ lúc vào máy tới lúc hiện.

| Cách chạy | p50 | p90 | p95 | Còn tới 10 |
|---|---:|---:|---:|---:|
| Hôm nay | 48 | 92 | 155 | 38 |
| HT85, hẹn 15 phút, 60–130 giây mỗi lượt | 26–27 | 61–62 | 136–137 | 16–17 |
| HT85, hẹn 2 phút | 17–19 | 50–52 | 127–130 | 7–9 |
| Nạp nhanh 5 phút cả ngày đêm, cloud vẫn theo HT85 hẹn 15 phút | 14 | 20 | 36 | 4 |
| Nạp nhanh và đẩy riêng 15 phút, cả ngày đêm | 11 | 16 | 24 | 1 |
| Nạp nhanh và đẩy riêng 5 phút, chỉ 7–22 giờ | 5 | 57 | 136 | đạt p50, trượt p90 |
| **Nạp nhanh và đẩy riêng 5 phút, cả ngày đêm, chưa tính nhường** | **5–6** | **7–8** | **21–23** | **đạt** |

Dòng cuối: cận dưới là nạp 60 giây, đẩy 30 giây; cận trên là nạp 120, đẩy 60. Cộng thêm các lúc phải nhường, với thời lượng ước của máy thu (nạp tới sẵn sàng 150 giây, đẩy 60, đồng bộ
thường 130, chép trọn 800 lúc 03:00; bài rải đều trong ngày, `discovery/mo-phong-nhuong-2512.txt`):

| Cách xếp | p50 | p90 | Lâu nhất |
|---|---:|---:|---:|
| Bước ảnh, giá mồi, hạng giá không giữ khoá của lượt nhanh | 6,5–6,9 | 8,5–8,9 | 23 |
| Ba bước ấy chạy trong cùng lượt (khoảng 125 giây) | 6,9–7,8 | 8,9–12,6 | 23 |
| Đồng bộ tăng dần chưa bật | 24–26 | 30–32 | 34 |

Vì vậy số báo người ký là **p50 khoảng 7, p90 khoảng 9 tới 13**, p95 trên 20 vì 34 trên 559 tin phải chờ bổ sung trường. Hàng thứ ba cho thấy HT85 phải bật trước.

HT85 rút khoảng 21–22 phút ở p50 và còn thiếu 16–17. Hẹn 2 phút cũng chưa tới đích, nên hàng này không xin nhịp ấy.

## 4. Các lối đã cân

| Lối | Vì sao không, hay vì sao chọn |
|---|---|
| Chỉ rút hẹn đồng bộ xuống 2 phút | Còn 17–19 phút; mỗi ngày tới 720 lượt đọc toàn bộ bảng ở máy thu |
| Chỉ dựng lại tin của người vừa đăng | Không gọn: 38 người trong 15 phút có 152.559 bài cũ. Khoá gom tin còn đi theo nội dung, không chỉ theo người |
| Nhớ kết quả đọc của từng bài | Nhanh nhất về sau, nhưng thêm một bảng và một luật «khi nào kết quả cũ hết đúng». Chưa cần: số ở mục 2 cho thấy sửa một hàm và bớt ghi là đủ |
| Gửi từng tin ngay khi bài tới | Phải chạm đường nhận bài của làn ZCode; gửi theo lô 5 phút đã đủ đích |
| **Giữ nguyên cách tính, bỏ phần làm thừa, đẩy riêng tin vừa đổi** | Chọn. Kết quả bằng lượt hôm nay vì vẫn tính trên mọi bài; chỉ bớt dựng biểu thức và bớt ghi |

## 5. Cách làm

1. **Dò phường nhanh.** Danh sách tên phường hiện hành chuẩn hoá một lần mỗi lượt. Phần dò tên xã cũ (104 giây khi bật bộ ghi CPU, 83 giây khi không) tách thành HT98, vào main trước; hàng này không tính phần rút ấy. Kết quả
   so từng bài với cách cũ trên toàn bộ bài thật.
2. **Chỉ ghi cái đổi.** Lượt nhanh so tin, phát biểu và lịch sử giá vừa tính với bản đang có, chỉ ghi phần khác, chỉ phân xử lại tin bị chạm. Danh sách tin sống vẫn là danh sách đủ nên bước đối soát tin nghỉ
   không đổi nghĩa. Lượt đêm 00:00 vẫn ghi toàn bộ, làm lưới.
   Sửa 26/12: phát biểu còn do bước gắn toà, gắn căn, đọc gộp và người duyệt ghi sau lượt trước, nên lượt nhanh phân xử mọi tin có phát biểu mới hơn dấu mốc `s03_phan_xu`; mất dấu mốc thì phân xử lại mọi tin.
   Số người bán suy qua người đăng và phường kế thừa từ dự án được so với giá trị gốc trong nhãn xuất xứ, nếu không các tin ấy «đổi» ở mọi lượt.
3. **Đẩy riêng.** Sau bước dựng tin, tính băm của mọi tin S03 đang sống (khoảng 17.700) cùng dải diện tích và nơi gắn danh bạ của chúng, so sổ băm của HT85, gửi phần khác bằng chính câu hoán đổi tăng dần của HT85 với ba bảng ấy; tin nghỉ thì
   rút cùng dòng con. Dùng lại nguyên bộ che, bộ soát tên nguồn, danh sách cột, bộ lọc tin đọc từ ảnh, chặn xoá quá nửa và soát sau khi ghi. Ghi sổ băm và mã lượt như lượt thường.
   Khoá ngoại trên cloud của ba bảng: chỉ bảng tin trỏ tới bảng khu vực. Tin trỏ khu vực chưa có, hay nơi gắn trỏ toà chưa có, thì riêng phần ấy chờ lượt thường. Lượt phải rút quá 100 tin thì
   không gửi: 180 lượt nạp gần nhất rút tổng cộng 21 tin, lượt nhiều nhất 5.
4. **Khoá.** Một khoá ở máy thu chung cho lượt thường và đẩy riêng. Lượt thường đang chạy thì đẩy riêng bỏ qua, lượt nhanh kế so lại mọi tin S03 với sổ băm nên tự gửi và tự rút phần còn thiếu, không cần danh sách chờ. Đẩy riêng đang chạy thì lượt thường chờ.
   Lượt thường đọc dữ liệu trước khi đẩy riêng xong sẽ bị cloud từ chối theo giờ đọc, nên khoá phải bọc từ lúc đọc tới lúc ghi.
5. **Lịch.** (Sửa 26/12: launchd không chạy lượt mới khi lượt cũ của cùng tác vụ còn chạy, nên ba bước ảnh, giá mồi, hạng giá nằm ở tác vụ riêng `scripts/s03-nhip-15.sh`. Lượt 00:00 đã trả khoá sẵn, không phải sửa.)
    Nạp nhanh 5 phút một lần, cả ngày đêm. Ảnh, giá mồi và hạng giá giữ nhịp 15 phút, chạy sau bước đẩy và không giữ khoá của lượt nhanh. Lượt 00:00 trả khoá nạp trước bước model đọc bài; hai bước sau đó (đọc gộp, làm giàu) hôm nay không dựng lại tin, và ca kiểm giữ điều ấy. Phần này sửa tệp của làn ZCode, giao qua đầu mối liên làn;
   đổi lịch cần lời của Mạnh.
6. **Công tắc.** Mặc định tắt; bật đòi tăng dần đang bật. Tắt bằng một lệnh.
7. **Thước.** Lượt đẩy riêng ghi nhật ký như lượt thường, kèm danh sách mã tin chỉ ở máy thu; TT1 lấy đường nào đưa tin lên trước.

Mục tiêu thời gian trên M5: nạp khoảng 8, tính khoảng 45, ghi khoảng 15, gắn toà và dải khoảng 50, tổng khoảng 118 giây, sát trần 120. Đây là ước, đã gồm phần HT98 rút; AC-3 đo. Trượt thì việc kế là chỉ gắn lại toà và căn cho tin vừa đổi, không nới trần.

## 6. Tải và tiền trên cloud

- Hôm nay mỗi lượt gửi khoảng 2,28 triệu dòng, khoảng 45 lượt một ngày. Sau HT85, hai lượt liền nhau gửi khoảng 13 nghìn dòng, phần lớn là hạng giá.
- Đẩy riêng: tối đa 288 lượt một ngày, lượt không có gì đổi thì không gọi. Ước 2 tới 4 nghìn tin một ngày (tính từ 19–35 tin đổi trên 100 bài và khoảng 11.900 bài một ngày), kèm tối đa hai dòng con mỗi
  tin: 6 tới 12 nghìn dòng. Mỗi lượt cũng rút tin nghỉ và dòng con: khoảng 7 tin một ngày.
- Phần nặng nhất là lần soát sau khi ghi: 8,7 giây đọc trên cloud ở lượt gần nhất. Cả hai đường: tối đa 288 lượt đẩy riêng và 96 lượt thường, khoảng 56 phút đọc một ngày; hôm nay khoảng 7. Giữ nguyên phép soát, không
  nới; lượt bật đầu phải đo đĩa cloud.
- Tiền: bảng giá của nhà cung cấp tính theo cỡ máy, dung lượng và dữ liệu tải xuống; không thấy khoản nào tính theo số lượt ghi. Không đề nghị nâng cỡ máy. Cỡ Micro đang dùng có tốc độ đĩa nền 11 MB/giây, từng cạn
  phần dự trữ ngày 05/12; nếu lượt bật đầu cho thấy cạn thì dừng và hỏi lại, vì nâng cỡ là tiền.

Nguồn: https://supabase.com/docs/guides/platform/compute-and-disk và https://supabase.com/pricing, đọc 25/12.

## 7. Phụ thuộc

- HT85 bật lại đồng bộ tăng dần phải đã gộp, đã bật và chạy ổn. Chưa bật thì lượt thường chiếm khoảng 13 phút mỗi nửa giờ và đẩy riêng phải nhường.
- HT98 dò xã cũ nhanh hơn (đã vào main 27/12) và BT11 quyền dùng của nguồn một chỗ: PR của hàng này chỉ mở sau khi cả HT85 và BT11 đã gộp.
- Làn ZCode đổi lịch sau khi Mạnh cho; phần dưới mốc làn của `scripts/zalo-import-daily.sh` do làn Claude sửa, đầu mối liên làn soát trước lượt chấm.
- Migration: chưa thấy cần. Nếu bước đẩy riêng cần thêm cột trong sổ thì xin số của giám sát.
