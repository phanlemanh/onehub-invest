# BT35 thêm bước cuối chuỗi không làm hỏng lượt cũ: thiết kế

Hồ sơ: `_acceptance/them-buoc-cuoi-khong-hong-luot-cu/`. Hạng T2: chỉ `pipeline/so-luot-chay/` và ca thử của nó, không migration, không đổi màn.
Nguồn: Ngoài-6 của hồ sơ BT33 lượt ngắn hiện «Xong» ngay; Mạnh chọn «mở hợp đồng mới» lúc ký 26/12.

## 1. Lỗi

Khi một tác vụ được thêm bước ở cuối, chuỗi cũ trở thành đoạn đầu của chuỗi mới. `hetDay` trong `gom.mjs` thấy lượt đứng ở đoạn đầu thì chờ một dòng
dấu trong nhật ký mới coi là đã kết. Chỉ Đồng bộ máy chủ có dòng dấu ấy, và chỉ ở lượt bốn bước. Lượt chạy trọn chuỗi cũ vì vậy hiện «Đang chạy», quá hai giờ
thành «Dừng giữa chừng», và không tự đổi lại. Thêm bước ở đầu hay giữa thì không bị, vì chuỗi cũ khi ấy không là đoạn đầu của chuỗi nào.

Dạng ngắn bị y như vậy, theo cách riêng: lịch S02 hằng ngày thường chạy dạng bốn bước. Thêm bước cuối thì dạng ấy cũng dài thêm một bước, mà khai báo chỉ giữ chuỗi
trước của dạng đủ, nên lượt bốn bước không khớp dạng nào.

## 2. Số đo

Nguồn: `probes/do-them-buoc-cuoi.mjs`, chỉ đọc nhật ký thật trên máy thu, 27/12 lúc 16:38 giờ VN; kết quả nguyên văn ở `discovery/do-2712.txt`. Không hỏi DB.

| Đo gì | Số |
|---|---|
| Lần đổi chuỗi bước của các tệp bọc từ 26/10 (đếm từ git) | 25 lần: 10 thêm ở cuối, 14 thêm ở đầu hay giữa, 1 bớt; lần thêm cuối gần nhất 15/11 |
| Lịch có sổ | 15 mục của 14 lịch; 11 mục đã có lượt, bốn mục chưa (S01 tuần, S06 thu số, S09, S10) |
| Khai giả thêm một bước cuối, lượt «Xong» gần nhất nạp sau khi khai báo mới về | 11 trên 11 mục: lượt ấy thành dở |
| Khai giả thêm một bước cuối, nạp lại sổ từ đầu, luật hôm nay | 4.861 trên 4.861 lượt «Xong» thành dở |
| Như trên, luật ở §3 | 264 còn dở: 5 lượt mới nhất chưa quá 100 phút, và 259 lượt S03 theo chuỗi cũ hơn một đời |
| Lượt dở hay hỏng hôm nay bị luật mới đổi nhãn | 0 trên 340 |
| Nhịp nạp sổ, 437 lần nạp trong 7 ngày | cách nhau 15,0 phút, dài nhất 15,1 |

Đọc số cho đúng: **hôm nay chưa lượt nào sai.** Lượt đã nằm trong sổ giữ số bước cũ nên vẫn «Xong». Mỗi lần thêm bước cuối, ca thường gặp là sai một tới vài
lượt mỗi tác vụ, đúng những lượt nạp quanh lúc đổi. Con số 4.861 chỉ xảy ra khi phải nạp sổ lại từ đầu.

Đổi so với bản soạn 26/12, sau khi ZC37 lịch thu ngoài kho vào kho và sổ vào main: thêm ba mục (S06 thu số, S09, S10), chưa có lượt nào trong sổ. Cả ba không khai chuỗi trước, nên luật
ở §3 không chạm tới; lượt S09, S10 chỉ có bước thu vẫn hiện dở như hồ sơ ZC37 đã chốt. HT98 dò xã cũ nhanh hơn không chạm `pipeline/so-luot-chay/`. Bản soạn ghi
«trừ S02 hằng ngày» là sai: phép thử lúc ấy quên kéo dài dạng ngắn của lịch này.

## 3. Luật

**Dạng cũ** của một tác vụ: `oldSteps`, cộng mỗi dạng ngắn có chứa bước mới sau khi bỏ các bước mới ấy đi. Bước mới là bước có trong `steps` mà không có trong `oldSteps`.
Dạng ngắn suy từ khai báo đang có, người sửa không phải khai thêm gì.

Dạng cũ nào là đoạn đầu của một dạng cũ khác thì hai điều dưới đây không áp cho nó: nó vẫn chỉ kết khi có dòng dấu, đúng luật BT33. Hôm nay chỉ có dạng bốn bước của Đồng bộ máy chủ
như vậy; bỏ câu này thì lượt chết sau bước bốn hiện «Xong».

Một lượt mà các bước đã khai đúng bằng một dạng cũ, và trước dòng cuối của nó chưa bước mới nào từng xuất hiện ở tác vụ ấy, là **đã kết** khi có một trong hai:

1. Lượt sau của cùng tác vụ đã mở.
2. Tới một lần nạp mà đã quá 100 phút kể từ bước cuối của nó, và không có bước nào tiếp.

Trước đó lượt vẫn hiện «Đang chạy»: nhìn nhật ký không phân biệt được với lượt đang chạy bước mới. Khi chuỗi cũ không là đoạn đầu của chuỗi nào thì luật cũ đã cho kết ngay, giữ nguyên.
Lượt đã ghi là kết thì không rút lại vì khai báo đổi.

«Trước dòng cuối của nó» tính theo thứ tự trong nhật ký, không theo lần nạp: bước mới chạy ở lượt SAU, dù nằm cùng lần nạp, không làm lượt trước mất luật này.

Cho kết không cắt lượt: bước mới tới sau đó vẫn vào đúng lượt ấy, và trạng thái cuối do bước ấy quyết. Nạp từng nhịp hay nạp gộp ra cùng mã lượt.

**Vì sao 100 phút, không phải hai giờ.** View `job_runs` đổi «Đang chạy» thành «Dừng giữa chừng» đúng ở mốc hai giờ, còn sổ nạp 15 phút một lần. Đặt đúng hai giờ thì mỗi lượt
hiện «Dừng giữa chừng» tới 15 phút rồi mới thành «Xong». 100 phút cộng một nhịp nạp là 115, còn dưới hai giờ.

| Lối | Vì sao không chọn |
|---|---|
| Coi là kết ngay khi trọn chuỗi cũ | Lượt đang chạy bước mới hiện «Xong» rồi mới chạy tiếp; BT33 đã đo và loại kiểu này |
| So giờ sửa tệp bọc với giờ lượt chạy | Giờ của tệp đổi theo mỗi lần kéo mã, không nói lên tệp bọc đổi lúc nào |
| Thêm dòng dấu kết vào mọi tệp bọc | Chạm lịch chạy nền và làn thu của ZCode |
| Sửa view `job_runs` | Cần migration và lần áp riêng, trong khi luật tính được ở chỗ ghi sổ |

## 4. Bảng phủ ca

Số trong ô đếm từ nhật ký thật ở §2; «dựng» là chưa xảy ra, thử bằng ca dựng. Người đọc phía sau của mọi ô: màn Ops «Lượt chạy 7 ngày» qua `app/src/lib/luot-chay-doc.ts`, và `nap.mjs --kiem` (chỉ đếm lượt).

| Lượt | Có gì phía sau | Số thật | Luật hôm nay | Sau vòng này |
|---|---|---|---|---|
| Trọn chuỗi cũ | lượt sau đã mở | 4.595 | Dừng giữa chừng | Xong |
| Trọn chuỗi cũ, mới nhất | chưa có gì, chưa quá 100 phút | 5 | Đang chạy | Đang chạy |
| Trọn chuỗi cũ, mới nhất | chưa có gì, quá 100 phút | tính trong hàng đầu | Đang chạy rồi Dừng giữa chừng | Xong |
| Dạng ngắn của chuỗi cũ (S02) | như ba hàng trên | 2 | Dừng giữa chừng | như ba hàng trên |
| Trọn chuỗi cũ | bước mới tới, cùng lượt, trước hay sau phút 100 | dựng | Xong, hay Hỏng nếu bước ấy hỏng | như hôm nay, một mã lượt |
| Trọn chuỗi cũ, bước mới đã từng xuất hiện | bất kỳ | dựng | Dừng giữa chừng | Dừng giữa chừng |
| Có bước hỏng | bất kỳ | 243 | Hỏng | Hỏng |
| Dở khác, gồm dạng bốn bước chưa có dấu | bất kỳ | 97 | như cũ | như cũ |
| Theo chuỗi cũ hơn một đời, nạp lại từ đầu | lượt sau đã mở | 259 | Dừng giữa chừng | Dừng giữa chừng (ngoài phạm vi, vì chưa lần nào phải nạp lại sổ từ đầu) |
| Trọn chuỗi cũ, dòng không ghi giờ | chưa có gì | dựng | Đang chạy | Đang chạy tới khi lượt sau mở |
| Trọn chuỗi cũ, dòng đã bị cắt khỏi nhật ký | lượt sau, hay quá 100 phút | dựng | Dừng giữa chừng | Xong |

Mỗi hàng thử với ba cách lượt vào sổ: trước khi khai báo mới về, sau khi khai báo mới về, và cùng một lần nạp với lượt kế.

## 5. Đổi gì

| Tệp | Đổi |
|---|---|
| `pipeline/so-luot-chay/gom.mjs` | luật ở §3 |
| `pipeline/so-luot-chay/nap.mjs` | ghi lại ô `ends_run` ở dòng cuối của lượt cuối trong sổ khi luật cho kết, kể cả khi dòng ấy không còn trong nhật ký |
| `pipeline/so-luot-chay/job-theo-lich.mjs`, `job.mjs`, `pipeline/CLAUDE.md` | chú thích: thêm bước thì ghi chuỗi trước đó vào `oldSteps`, cùng PR |
| `pipeline/scripts/so-luot-chay-thuan.test.mjs`, `so-luot-chay-moi-job-thuan.test.mjs` | câu báo lệch tệp bọc nhắc `oldSteps` |
| `pipeline/scripts/so-luot-chay-them-buoc{,-thuan}.test.mjs`, `pipeline/test-nua.json` | ca mới |

Áp: chỉ kéo mã về máy thu sau khi gộp; lịch nạp sổ dùng bản mới ở lần chạy kế. Trước và sau, đếm lượt theo trạng thái của từng lịch: phải bằng nhau. Lùi: hoàn lại commit; ô
`ends_run` đã ghi không cần trả lại, vì hôm nay chưa lịch nào khai bước cuối mới.

Hồ sơ đã ký cũng trỏ vào `pipeline/so-luot-chay/`: BT5, BT6, BT6b, BT7, BT33, ZC36, ZC37 và BT2. Không ghim lại, theo cách BT33 đã làm: lưới trước gộp chỉ soi hồ sơ có trong diff
của PR. E5 chạy lại mọi tệp thử có nhập mã sổ, dò bằng lệnh, hôm nay 12 tệp: gồm ca của BT5, BT6, BT6b, BT33, ZC36, ZC37, BT7 (`hang-viec-bong*`) và BT2 (`canh-bao-bang-job`).
Tệp thử còn lại của BT2, ZC36, ZC37 chỉ chạy tệp bọc và bộ cảnh báo, không nhập mã sổ.

## 6. Giới hạn còn lại

- Lượt đầu tiên theo chuỗi mới mà chết đúng trước bước mới sẽ hiện «Xong»: nhật ký không có gì để phân biệt. Tối đa một lượt mỗi lần đổi chuỗi.
- Bước mới chạy lâu hơn 100 phút ở lần đầu tiên: lượt hiện «Xong» trong lúc bước ấy chưa xong; bước ấy hỏng thì đổi thành «Hỏng». Hôm nay chỉ lượt đêm S03 có bước dài hơn 100 phút.
- Quên ghi `oldSteps`: ca thử chỉ đỏ khi chuỗi khai khác tệp bọc. Người sửa cả hai cùng lúc mà quên `oldSteps` thì không ai nhắc, và lỗi ở §1 trở lại.
- Chuỗi cũ hơn một đời: khai báo chỉ giữ một chuỗi trước.
