# HT85 bật lại đồng bộ tăng dần: thiết kế

Trạng thái: nháp 23/12, chờ giám sát soát, chưa trình Mạnh. Giám sát chốt hướng 23/12: bật lại đường chỉ gửi dòng đổi của HT10. Bật thật trên cloud và mức lùi mới là
lời riêng của Mạnh.

## Vì sao làm

Mỗi lượt đồng bộ chép lại trọn 32 bảng, 2.265.343 dòng, trung vị 805 giây (41 lượt ngày 23/12), trong đó gửi và ghi 616 giây. Phần lớn dòng ấy không đổi: từ 14:30 tới
22:20 ngày 23/12 chỉ 130.747 dòng đổi. Lượt dài làm tin mới chờ lâu và ép trần của NG5.

HT10 (`_acceptance/cloud-sync-tang-dan-va-tran`) đã có đường chỉ gửi dòng đổi, đã ký, đang tắt bằng công tắc.

## Dòng đổi thật là bao nhiêu

So sổ băm giữa các lần chụp (giờ VN, 22–23/12). «Đứng yên»: không dòng nào đổi.

| Cặp | Gửi | Trong đó hạng giá | Xoá | Bảng đáng chú ý |
|---|---:|---:|---:|---|
| 01:17 → 02:30 | 66 | 0 | 43 | |
| 02:30 → 02:42 | 0 | 0 | 0 | |
| 02:42 → 06:00 | 64 | 0 | 43 | |
| 06:00 → 10:00 | 112.500 | 107.604 | 43 | tin rao 1.475 · căn 1.412 · tin–căn 1.322 |
| 10:00 → 14:30 | 75.204 | 73.407 | 43 | tin rao 1.022 |
| 14:30 → 22:20 | 130.747 | 121.817 | 44 | tin rao 2.492 · tin–căn 1.329 · căn 1.379 · tham chiếu S02 1.467 |
| 22:20 → 22:28 (hai lượt đồng bộ liền nhau) | 13.486 | 13.320 | 43 | tin rao 76 |

- Đêm ở máy thu, danh bạ căn, mã căn và ảnh đứng yên ở mọi cặp. Tham chiếu S02 đổi một lần trong ngày, 1.479 dòng, tức hơn 1%.
- Ba lần chụp 18:35–18:55 và bốn lần 21:00–21:45 bỏ vì khoá máy bận, nên **không có cặp sát 19 giờ**; cặp 14:30 → 22:20 phủ qua giờ đó.
- **Hạng giá tính lại khoảng 60 lượt mỗi ngày**, từ 6 giờ tới 22 giờ, sau mỗi lượt nạp S03 (61 lượt ngày 22/12, 58 là của S03). Mỗi lượt trung vị 23 tin mới, p90 45. Tin mới đổi số mẫu và trung vị của cả nhóm nên mọi
  tin trong nhóm đổi theo.
- Các dòng hạng đổi là thay đổi thật ở cột cổng Invest và API có đọc, nhưng nhỏ: vị trí lệch trung vị 0,2 điểm, p90 0,8 (cặp cuối); 514 trên 119.175 dòng đổi nhãn. Không bỏ qua
  được bằng cách khai thêm cột giờ chung.
- **Giữa hai lượt đồng bộ liền nhau** (bắt đầu 21:39 và 22:12 ngày 23/12, cách 33 phút): 13.486 dòng gửi, 43 xoá, trong đó hạng giá 13.320 qua hai lượt tính. Chỉ một cặp,
  vào buổi tối; chưa có cặp ban ngày cùng cỡ. Mô phỏng từ dữ liệu ngày 23/12: 20 tin mới đổi trung vị 8.697 dòng hạng, 40 tin đổi 16.235.

## Vì sao lượt 05/12 vượt 70 giây

Bảy lượt tăng dần ngày 05/12, thời gian tới lúc cloud nhận xong: 38,5 · 38,5 · 64 · 40 · 49 · 96 · 89 giây.

- Lượt 96 giây gửi 93.321 dòng, 92% là hạng giá (số của phiên FX, tôi chưa đo lại). Gửi 22,7 giây và ghi 23,5 giây, so với 3 và 2 giây ở các lượt chỉ vài nghìn dòng.
- Giá gửi khớp lượt chép trọn (khoảng 0,2 giây mỗi nghìn dòng). Giá ghi đắt gấp khoảng ba, vì phải tìm đúng dòng để xoá trước.
- Lúc ấy còn một phép đo dài đang đọc cloud. **Chưa tách được** phần nào do dòng đổi, phần nào do cloud bận. Hai lượt trước đó cũng chạy cùng phép đo mà gửi và ghi chỉ 6–7 giây.

## Thời gian một lượt hôm nay (ước, chưa đo tới cloud thật)

| Phần | Giây | Căn cứ |
|---|---:|---|
| Mở lượt, đọc 32 bảng, so băm | trung vị 67 · p90 84 · lớn nhất 172 | 70 lượt xong ngày 22–23/12 |
| Nạp sổ băm | khoảng 5 | ngày 05/12 dài hơn lượt trọn 0–6 giây ở 1,2 triệu dòng; đo lại ở AC-7 |
| Mỗi nghìn dòng đổi (che, soát, gửi, ghi) | 0,6 | lượt 93.321 dòng ngày 05/12: 53,3 giây, làm tròn lên |

Ghép 70 lượt ấy với số dòng đổi:

| Dòng đổi | Trung vị | p90 | Lớn nhất | Quá 240 giây |
|---|---:|---:|---:|---:|
| 13.500 (hai lượt liền nhau) | 80 | 97 | 186 | 0/70 |
| 130.700 (đợt lớn nhất đo được) | 150 | 167 | 256 | 1/70 |
| 200.000 | 192 | 209 | 297 | 3/70 |

Ngưỡng lùi 70 giây của HT10 đặt lúc có 1,2 triệu dòng. Nay lượt không có gì đổi đã khoảng 72 giây, nên giữ ngưỡng ấy thì lượt đầu tiên đã phải lùi.

## Việc phải viết mã

**(a) Đổi quá nhiều thì chính lượt ấy chép trọn.** Sau bước so băm, đếm dòng sẽ gửi cộng khoá sẽ xoá, gồm cả dòng con kéo theo. Chuyển sang chép trọn khi một trong hai:

- quá **N = 200.000** dòng;
- thời gian đã chạy cộng 0,6 giây mỗi nghìn dòng vượt trần của lượt. Vế này đỡ lượt mở chậm: mở 172 giây thì từ khoảng 113.000 dòng đã chép trọn, thay vì chạy tới 240 giây rồi huỷ.

Lượt dùng lại đúng dòng vừa đọc; đổi kiểu và trần sau khi kéo dòng con, trước khi thay dữ liệu bằng phần gửi. Nhật ký in số dòng đổi và lý do. Vì sao 200.000: trên đợt lớn nhất đã gặp
(130.747), trên cỡ máy tắt hai ngày (khoảng 190.000 dòng hạng giá), và dưới một phần ba thời gian chép trọn. Thêm một cột vào bảng tin rao (242.771 tin và dòng con) hay lượt đẩy đầu của
NG5 (khoảng 600.000 dòng) thì tự thành chép trọn.

**(b) Số dòng cloud khác số dòng trong sổ thì chép trọn.** Lượt nào cũng đã đếm dòng từng bảng trên cloud ở đầu lượt. Với bảng có khoá, số ấy phải bằng số dòng sổ. Khác thì in tên bảng, hai số, và
chép trọn. Không thêm lời gọi cloud nào. Luật này bắt ba ca:

- bảng bị bỏ qua ở lượt trọn trước nên mất sổ (sổ dự án khi có tên trùng mã nguồn, bảng NG5 khi công tắc tắt). Không có luật này thì dòng đã bỏ ở máy thu nằm lại trên cloud tới 03:00;
- lượt trước bị giết sau khi cloud nhận mà chưa kịp ghi sổ, khi số dòng đổi;
- dòng thêm hay xoá tay trên cloud.

Bảng không có khoá không vào sổ và vẫn được chép trọn riêng như HT10. Lượt khô không gọi cloud nên bỏ luật này.

**(c) Lượt tăng dần hỏng thì lượt kế chép trọn**, theo phán của giám sát. Cờ ghi kèm pha hỏng, ở một chỗ duy nhất, sau bước ghi sổ, cho cả hai kiểu lượt. Lượt trọn xong thì cờ hết.

- **Ngoại lệ phải giữ:** lớp chặn «xoá quá nửa số dòng của một bảng» (HT10 AC-7) chỉ có ở lượt tăng dần. Nếu nó dừng rồi lượt kế tự chép trọn thì đúng 15 phút sau thay đổi bị chặn lên cloud mà không ai xem. Vì
  vậy lớp chặn chạy trước khi chuyển kiểu ở (a), và lượt bị nó dừng không mở đường chép trọn: lượt kế soát lại và dừng tiếp, tới khi người trực gõ `ep-tron` hay tới lượt 03:00 như HT10.
- **Giới hạn nêu với giám sát:** 26 trên 49 lượt hỏng từ 07/12 là lỗi mạng hay cổng quản trị của cloud lúc gửi. Với loại này giao dịch chưa mở, sổ còn đúng, và chép trọn gửi nhiều hơn hàng trăm lần đúng lúc
  cloud nghẽn. Đề nghị: loại này thử lại tăng dần, ba lượt liền mới chép trọn. Chưa có phán thì làm theo phán cũ.

**(d) Báo khi đường tăng dần hỏng đi hỏng lại.** Kho cảnh báo chỉ kêu khi hai lượt đỏ liền nhau. Với (c), chuỗi thành đỏ, trọn xanh, đỏ, trọn xanh, không bao giờ kêu. Thước «Đồng bộ cloud» sẵn có đếm thêm:
từ hai lượt tăng dần hỏng trong 24 giờ, không tính lỗi mạng lúc gửi, thì đỏ. Không thêm tác vụ hay kênh báo mới.

**(e) Trần một lượt tăng dần 240 giây**, thay 100, đặt ở tệp cấu hình máy thu. Hôm nay lệnh đồng bộ chỉ đọc công tắc kiểu lượt từ tệp ấy; phải viết thêm để nó đọc cả trần và N. Mặc định 100 giây trong
mã giữ nguyên. Giá trị sai khuôn thì lượt dừng ngay và nói tên biến; `tat` gỡ được cả hai dòng nên cứu được.

**(f) Bật, tắt bằng một lệnh.** `node scripts/cloud-sync-kieu.mjs bat|tat|xem|ep-tron`. `bat` và `tat` sửa đúng hai dòng của tệp cấu hình, giữ quyền 600, sao lưu trước. `xem` in kiểu đang đặt, trần, trạng
thái sổ, lượt gần nhất, số lượt tăng dần hỏng trong 24 giờ. `ep-tron` đặt một khoá riêng trong sổ; lượt nào đã đọc khoá ấy ở đầu lượt mới được xoá nó, nên gõ giữa một lượt đang chạy vẫn có hiệu lực ở lượt
kế. Không lệnh nào in nội dung tệp.

**(g) Tách mẫu tên cột cấm** ra `pipeline/lib/cot-cam-cloud.mjs`, để lệnh đo của NG5 không phải nạp tệp đồng bộ. `sync-cloud.mjs` xuất lại đúng tên cũ.

**(h) Thước nhịp nhận ngưỡng ở dòng lệnh.** `do-nhip-cloud-sync.mjs --khoang-giay 1200 --tran-giay 240`; không khai thì giữ ngưỡng cũ (120 và 100) của HT10. Hẹn giờ vẫn 15 phút.

## Khoá bảng và tải cloud

Số 70 giây không gắn với lý do nào trong sổ HT10. Hai lý do có thể có, xét bằng đọc mã:

- **Khoá:** câu ghi tăng dần chỉ xoá và thêm theo khoá trong một giao dịch, không `LOCK TABLE`; người đọc cổng và API vẫn thấy bản cũ tới lúc xong. Khoá tư vấn chỉ chặn một lượt đồng bộ khác.
  Lượt chép trọn hôm nay giữ giao dịch 180 giây; lượt tăng dần 200.000 dòng ước khoảng 50 giây.
- **Tải:** mỗi ngày khoảng 41 lượt chép trọn ghi gần 93 triệu dòng. Tăng dần ước 1 tới 2 triệu dòng cộng một lượt trọn lúc 03:00.

Vậy nới trần không làm cổng hay cloud chịu hơn hôm nay. Đây là suy từ mã và số dòng, chưa đo trên cloud thật.

## Lùi khi nào (xin Mạnh)

Người trực tắt tăng dần, về chép trọn, bằng một lệnh khi xảy ra một trong hai:

- từ hai lượt tăng dần quá trần 240 giây trong 24 giờ;
- số dòng cloud khác sổ ở một lượt mà lượt trước không hỏng và không bảng nào bị bỏ qua.

Phép so số dòng không thấy dòng đủ số mà sai nội dung. Loại ấy chỉ được sửa ở lượt chép trọn 03:00, không ai được báo.

## Không giảm được

- Mỗi ngày vẫn có ít nhất một lượt chép trọn lúc 03:00, và mỗi đợt đổi quá N thêm một lượt.
- Lượt trọn không nhẹ đi. NG5 làm nó nặng thêm, ước 950 giây, xấu nhất 1.310; mức dừng của NG5 là 1.200 giây.
- Trong ngày, dòng bị sửa tay trên cloud chỉ được kéo về ở lượt trọn.
- Lượt bị giết đúng lúc giữa «cloud đã nhận» và «ghi sổ» mà số dòng không đổi thì sổ cũ hơn cloud tới lượt trọn kế (giới hạn HT10 đã nhận).

## Lợi ích cho người xem (ước)

Theo mô phỏng của phiên FX trên 1.151 tin S03 tuần 16–22/12: tin có diện tích hiện trên cổng sau trung vị 26 phút thay vì 39, p90 33 thay vì 68, khi giữ hẹn 15 phút và một lượt dài 130 giây.
