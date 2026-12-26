# BT33 lượt ngắn hiện «Xong» ngay: thiết kế

Hồ sơ: `_acceptance/luot-ngan-hien-xong-ngay/`. Hạng T3 (chạm `db/migrations/**`). Dựng trên BT6 sổ lượt chạy mọi job và BT6b xem lượt chạy
trên Ops, cả hai đã áp ở máy thu 24/12.

## 1. Hai chỗ BT6 để lại

1. Tệp bọc Đồng bộ máy chủ có hai lối kết sớm: một bước, và bốn bước, thay cho 11 bước. Sổ để lượt mới nhất của hai dạng ấy là «đang chạy» tới
   khi có lượt sau hoặc quá hai giờ. Màn Ops phải nói vòng: «đã chạy 1/11 bước, có thể đã xong».
2. Bước chưa khai không có số thứ tự, nên luôn bị gắn vào lượt đang có. Khi nó đứng đầu chuỗi, nó rơi vào lượt TRƯỚC: bước ấy hỏng thì lượt
   trước, vốn đã xong, hiện «Hỏng».

Lần đổi này thay một câu của AC-4 trong hồ sơ BT6 đã ký: «lượt đúng một dạng ngắn hợp lệ là `open` cho tới khi có lượt mới hơn hoặc quá hai giờ
rồi mới `ok`». Mọi câu khác của AC-4 giữ nguyên. Hồ sơ BT6 không bị sửa; hợp đồng này nói câu nào hết hiệu lực.

## 2. Số đo

Nguồn: `probes/do-hinh-luot.mjs`, chỉ đọc nhật ký trên máy thu, 25/12 lúc 09:59 giờ VN. Không hỏi DB.

| Lịch | Lượt | Đủ chuỗi nay | Đủ chuỗi cũ | Dạng ngắn | Dở | Bước chưa khai |
|---|---|---|---|---|---|---|
| S06 hằng ngày | 76 | 76 | – | – | 0 | 0 |
| Đồng bộ máy chủ | 1.657 | 1.653 | – | một bước: 1 (09/12) · bốn bước: 0 | 3 | 0 |
| S03 nạp 15 phút | 2.152 | 1.894 | 256 | – | 2 | 0 |
| S03 nạp đêm | 37 | 31 | 4 | – | 2 | 0 |
| S03 đọc gộp | 36 | 35 | – | – | 1 | 0 |
| S05 | 151 | 63 | – | – | 88 | 0 |
| Sổ lượt chạy | 218 | 218 | – | – | 0 | 0 |

Hai điều rút ra:

- **Lượt ngắn rất hiếm.** Một lần trong 1.657 lượt. Nó chỉ xảy ra khi lượt sau bắt đầu dưới 15 phút sau bước thứ tư của lượt trước, tức khi có người chạy tay
  hoặc máy khởi động lại. Nó sẽ thành thường ngày nếu nhịp Đồng bộ máy chủ xuống 2 phút (việc ấy chờ lời riêng của Mạnh). Vì hiếm, sau khi áp phải
  chủ động tạo một lượt mới thấy được trên màn (§7, Hỏi-1).
- **Bốn bước là đoạn đầu của mọi lượt đủ.** Nhìn nhật ký mỗi phút trong 4.483 phút có ghi giờ: 36 phút lượt mới nhất đang ở đúng bốn bước, và cả 36 phút ấy lượt vẫn chạy
  tiếp. Nói «Xong» chỉ vì thấy bốn bước là sai cả 36.

Khoảng nghỉ (giây), dùng cho luật ở §4:

| Khoảng | Số khoảng | Nhỏ nhất | Lớn nhất |
|---|---|---|---|
| Giữa hai bước liền nhau trong một lượt, trừ hai chỗ dưới | 2.264 | 0 | 1 |
| S05, bước 1 sang 2 (có việc không in giờ ở giữa) | 3 | 10 | 15 |
| Đồng bộ máy chủ, bước 2 sang 3 (hai việc làm tươi không in giờ) | 139 | 0 | 1.001 |
| Giữa hai lượt, mọi lịch | 568 | 13 | 79.359 |

Dưới 60 giây giữa hai lượt chỉ có 2 lần, đều của S03 nạp 15 phút.

## 3. Khi nào một lượt ngắn là đã kết

Hai loại dạng ngắn, máy tự suy từ khai báo:

- **Dạng không phải đoạn đầu của dạng dài hơn.** `sync-cloud` đứng một mình: lượt đủ luôn mở bằng `ha-bung-het-han`, nên lượt mở bằng
  `sync-cloud` chỉ có thể là lượt một bước. Tới dòng ấy là kết.
- **Dạng là đoạn đầu của dạng dài hơn.** Bốn bước: phải có dấu. Tệp bọc đã in sẵn dấu ở cả hai lối kết sớm, ngay sau bước thứ tư: dòng mở bằng «bước đo: »
  và kết bằng «, bỏ trong lượt này». Bộ nạp đọc dòng ấy; không sửa tệp bọc.

| Lối | Vì sao không chọn |
|---|---|
| Thêm một dòng ghim «hết lượt» vào tệp bọc | Đổi `scripts/`, chạm lịch đang chạy; dấu cần đã có sẵn trong nhật ký |
| Quá N phút không thấy bước thứ năm thì coi là xong | Sổ nạp 15 phút một lần nên màn không phân biệt được «chưa chạy» với «chưa nạp»; sẽ có lượt hiện «Xong» rồi rút lại |
| Rút mốc hai giờ xuống ngắn hơn | Vẫn đợi, và làm lượt có bước dài hiện «Dừng giữa chừng» oan |

Cạnh sắc phải giữ:

- Dòng «bước phụ: …, bỏ trong lượt này» in ở ĐẦU lượt một bước, tức đứng ngay sau dòng cuối của lượt trước. Nó không phải dấu kết của lượt trước. Nhận bằng chữ mở đầu «bước đo: ».
- Bộ nạp có thể đọc nhật ký đúng lúc dòng bước thứ tư đã có mà dòng dấu chưa có (cách nhau vài lệnh, dưới một giây). Lần nạp sau thấy dấu thì tính
  lại ô `ends_run` của đúng dòng ấy, cả hai chiều, chỉ ở dòng cuối của lượt cuối trong sổ. Chiều tắt cần cho dòng do bản mã cũ ghi: bản ấy bật ô ở bước bốn mà không cần dấu.
- Bốn bước mà không có dấu: đang chạy tiếp, hoặc đã chết. Trong hai giờ là «Đang chạy», sau đó là «Dừng giữa chừng». Trước vòng này nó thành «Xong»; đây là giới hạn BT6 đã ghi,
  nay hết.
- Lượt một bước hiện «Xong» khi hai việc làm tươi phía sau có thể còn chạy (dài nhất từng đo 1.001 giây). Hai việc ấy không in giờ, sổ không biết tới chúng; trạng thái
  không bị rút lại.

So dạng thì bỏ qua bước chưa khai: lượt đủ 11 bước cộng một bước lạ vẫn là đã kết. Không có câu này thì từ lượt thứ hai trở đi luật ở §4 mất tác dụng.

## 4. Bước chưa khai thuộc lượt nào

Bước chưa khai không có số thứ tự. Hôm nay nó luôn nối vào lượt đang có. Luật mới, xét từ trên xuống, luật đầu khớp thì dừng:

1. Nghỉ quá hai giờ, hoặc bước đã khai quay lại số nhỏ hơn hay bằng: mở lượt mới (giữ nguyên hôm nay).
2. Lượt đang có chỉ gồm bước chưa khai: mở lượt mới khi bước này đã có trong lượt, hoặc nghỉ quá 60 giây; không thì vào cùng lượt. Luật này áp cho cả bước đã khai tới sau.
3. Bước chưa khai, nghỉ quá 60 giây: mở lượt mới khi lượt đang có đã kết, hoặc khi bước đã khai kế tiếp trong lần nạp quay về đầu chuỗi.
4. Bước chưa khai, nghỉ từ 60 giây trở xuống, bước đã khai kế tiếp quay về đầu chuỗi: theo bên gần giờ hơn.
5. Mọi ca còn lại, gồm cả dòng thiếu giờ: ở lại lượt đang có, như hôm nay.

Trong một lần nạp, dấu kết tới muộn (§3) được ghi nhận TRƯỚC khi xét bước chưa khai đầu tiên; không thì lượt bốn bước vừa kết bị coi là còn dở.

Vì sao 60 giây: ở mọi chỗ in giờ từng bước, hai bước liền nhau cách tối đa 1 giây, riêng S05 15 giây; còn 566 trên 568 khoảng nghỉ giữa hai lượt dài hơn 60 giây.

`probes/thu-luat.mjs` chạy thử luật này ở bước phạm vi: trên khoảng 32 nghìn dòng nhật ký thật của bảy mục, 0 ranh giới lượt đổi so với hôm nay và 0 dấu kết cuối lượt đổi.

Giới hạn còn lại, đều là ca chưa từng xảy ra:

- Bước lạ đứng đầu lượt sau rồi dừng, khi lượt trước chết giữa chừng: ở lại lượt trước.
- Bước lạ đứng đầu một lượt bắt đầu chưa tới 60 giây sau lượt trước, mà lần nạp chưa thấy bước nào phía sau: ở lại lượt trước. Đo được 2 trên 568 khoảng nghỉ như vậy, đều của S03.
- Bước lạ có việc không in giờ dài quá 60 giây đứng ngay trước nó, ở cuối một lượt đã kết: tách thành lượt riêng. Chỗ duy nhất hôm nay là cuối lượt một bước của Đồng bộ máy chủ, sau hai việc làm tươi (tới 1.001 giây).

## 5. Bảng phủ ca

Số trong ô là số lượt thật ở §2; «dựng» là chưa từng xảy ra, chỉ thử bằng ca dựng.

| Hình dạng lượt mới nhất | Số thật | Hôm nay | Sau vòng này | Ai đọc phía sau |
|---|---|---|---|---|
| Đủ chuỗi nay | 3.970 | Xong | Xong | màn Ops, `nap.mjs --kiem` (đếm lượt) |
| Đủ chuỗi cũ, trước khi có bước mới | 260 | Đang chạy rồi Xong | Xong ngay (không là đoạn đầu của chuỗi nay) | màn Ops |
| Một bước đã kết | 1 | Đang chạy tới 2 giờ | Xong ngay | màn Ops |
| Bốn bước, có dấu kết | dựng | Đang chạy tới 2 giờ | Xong ngay | màn Ops |
| Bốn bước, chưa có dấu, đang chạy tiếp | 36 phút nhìn thấy | Đang chạy | Đang chạy | màn Ops |
| Bốn bước, không dấu, đã chết | dựng | Xong sau 2 giờ | Dừng giữa chừng sau 2 giờ | màn Ops |
| Dở khác | 96 | Đang chạy rồi Dừng giữa chừng | như cũ | màn Ops |
| Có bước hỏng, mọi dạng | xem AC-4 của BT6 | Hỏng | như cũ | màn Ops |

| Bước chưa khai | Nạp gộp | Nạp từng dòng |
|---|---|---|
| Đầu lượt sau, lượt trước đã kết, nghỉ trên 60 giây, có bước sau | lượt sau | lượt sau |
| Đầu lượt sau, lượt trước đã kết, hỏng rồi dừng; lượt kế có hay không có bước ấy | lượt riêng | lượt riêng |
| Như trên, hai lượt liền cùng hỏng ở bước ấy | hai lượt riêng | hai lượt riêng |
| Đầu lượt sau, lượt trước đã kết, nghỉ 13 giây, có bước sau | lượt sau | ở lại lượt trước (giới hạn) |
| Đầu lượt sau, lượt trước đã kết, nghỉ 13 giây, hỏng rồi dừng | ở lại lượt trước (giới hạn) | ở lại lượt trước (giới hạn) |
| Đầu lượt sau, lượt trước còn dở, có bước sau | lượt sau | ở lại lượt trước (giới hạn) |
| Đầu lượt sau, lượt trước còn dở, hỏng rồi dừng | ở lại lượt trước (giới hạn) | ở lại lượt trước (giới hạn) |
| Hai bước lạ liền nhau đầu lượt sau | lượt sau | lượt sau |
| Giữa chuỗi | lượt đang có | lượt đang có |
| Cuối chuỗi, liền sau bước cuối | lượt đang có | lượt đang có |
| Cuối lượt một bước, sau 300 giây không in giờ | lượt riêng (giới hạn) | lượt riêng (giới hạn) |
| Dòng không ghi giờ | lượt đang có | lượt đang có |

Cả bảng thứ hai là ca dựng: nhật ký chưa có bước chưa khai nào. Đọc nó phía sau: view `job_runs`, rồi màn Ops.

Ai đọc sổ (dò cả kho): màn Ops qua `app/src/lib/luot-chay-doc.ts`; `nap.mjs --kiem`; BT7 hàng việc chạy bóng cho S06 đọc `job_step_runs` theo băm dòng, không đọc trạng thái hay mã lượt.
`sync-cloud.mjs` không đọc.

## 6. Đổi gì

| Tệp | Đổi |
|---|---|
| `pipeline/so-luot-chay/doc.mjs` | mỗi dòng bước mang thêm cờ: có dấu kết giữa nó và dòng bước kế tiếp của cùng tác vụ hay không |
| `pipeline/so-luot-chay/gom.mjs` | luật kết ở §3, luật bước lạ ở §4 |
| `pipeline/so-luot-chay/nap.mjs` | truyền dấu kết; tính lại ô `ends_run` ở dòng cuối của lượt cuối khi khác với nhật ký |
| `pipeline/so-luot-chay/job-theo-lich.mjs` | khai chữ của dấu kết cho Đồng bộ máy chủ |
| `db/migrations/186_*.sql`, `lui-186.sql` | view `job_runs`: `ends_run` xét TRƯỚC «đang chạy»; không đổi cột, bảng, dữ liệu |
| `app/src/lib/luot-chay-doc.ts`, `luot-chay.ts` | bỏ `coTheXong` và câu «có thể đã xong»: không còn ca nào sinh ra nó |
| ca thử của BT6, BT6b | chỉ các khẳng định nói câu cũ của AC-4 và câu «có thể đã xong» |
| `pipeline/scripts/so-luot-chay-ket-luot{,-thuan}.test.mjs`, `pipeline/test-nua.json` | ca mới |

Số 186 là dự kiến (main có tới 184, BT7 giữ 185); giám sát cấp số thật trước khi viết mã. Hai tệp trong `app/src/lib/` nằm ngoài vùng khai của hàng, cần
giám sát thêm vào vùng.

**Trùng tệp với việc đang mở.**

- BT7 hàng việc chạy bóng cho S06: chỉ trùng `pipeline/test-nua.json` (mỗi bên thêm hai dòng). Không trùng mã, không phụ thuộc trạng thái lượt. Các phép đo E5, E10, E13 của nó khai `pipeline/so-luot-chay/**`, nên hàng nào gộp
  sau phải ghim lại.
- ZC36 lịch thu trong kho in giờ từng bước (đã ký, chưa gộp): trùng `job-theo-lich.mjs`, ba tệp ca thử của BT6 và BT6b. BT33 viết mã sau khi ZC36 vào main. Lịch S02 mới của nó có dạng ngắn thiếu bước đầu, không là đoạn đầu
  của chuỗi đủ, nên tự hưởng luật «kết ngay» ở §3.

Hồ sơ đã ký sẽ thành cũ vì tệp đổi: BT5, BT6, BT6b. Ghim lại cùng một làn với vòng này.

## 7. Áp lên máy thu

Sau gộp, dưới khoá do giám sát cấp: sao lưu định nghĩa view, áp 186, chạy `nap.mjs`, so số lượt theo trạng thái của từng lịch trước và sau. Chạy thử dự kiến trên bản chép nhật ký: không lượt nào đổi
trạng thái, trừ lượt mới nhất nếu nó là lượt ngắn. Thứ tự bắt buộc: kéo mã mới, chạy `nap.mjs` một lần, rồi mới áp view.
Mã mới với view cũ thì an toàn, lượt ngắn còn «Đang chạy» như hôm nay. View mới với mã cũ thì KHÔNG: mã cũ coi bốn bước là kết, nên lượt đang chạy hiện «Xong» sớm. Vì vậy khi lùi thì lùi view trước, mã
sau. Hồ sơ áp có câu kiểm: không lượt cuối nào mang `ends_run` ở bước bốn mà nhật ký thiếu dấu.

Vì lượt ngắn hiếm, lần áp cần một lượt thật để thấy trên màn. **Hỏi-1**: chạy tay lịch Đồng bộ máy chủ một lần ngay sau khi một lượt định kỳ vừa xong; nó tự ra lượt một bước. Lượt ấy
đẩy dữ liệu lên máy chủ đúng như lịch vẫn làm mỗi 15 phút, không thêm loại dữ liệu nào.

## 8. Nhìn thấy khi đo, ngoài vòng

Lịch Đồng bộ máy chủ chạy khoảng 17 phút rồi nghỉ 15 phút, còn sổ nạp 15 phút một lần. Ghép giờ của 218 lần nạp thật với giờ của 140 lượt: khoảng 45% thời gian màn nói về lượt gần nhất khác với thực tế lúc ấy
(23% nói «Xong» khi lượt mới đang chạy, 22% nói «Đang chạy» khi lượt đã xong). Đó là độ trễ của nhịp nạp, không phải lỗi luật; màn có ghi giờ nạp. Vòng này không đổi nhịp.
