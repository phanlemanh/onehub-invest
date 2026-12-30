# GT22 tin S03 ngừng rao sau 21 ngày không thấy lại: thiết kế

Ngày 30/12/2026. Hồ sơ `_acceptance/tin-s03-ngung-rao/`. Luật gốc: V6, `docs/superpowers/specs/2026-11-08-tin-ngung-rao-khong-thay-lai-design.md`.

## 1. Mục đích

Người mở Căn giá tốt chỉ thấy căn S03 có khả năng còn rao. Trung vị giá của nhóm so sánh thôi tính tin S03 ngừng rao;
tin S06 cũ vẫn góp giá, vì S06 chưa có luật.

## 2. Hôm nay

- Migration 085 có đủ luật nhưng chưa áp lên máy thu. `trang-thai-chao.mjs` tự chạy luật khi thấy hàm của 085, nên áp migration là bật.
- 085 áp cho S03, S05 và S06, và không trừ ngày kênh đứt. Kênh S03 đứt 34 giờ hồi 13/11 và đứt lại ngày 27/12.
- Các câu chấm hạng (420, 422, 424, 425) đọc mọi tin trong kho, không nhìn trạng thái. Trang Căn giá tốt lọc theo ngày thấy cuối 45 ngày; danh sách tin Invest
  lọc 30 ngày; API tin rao không lọc theo ngày.
- `offer_status` không lên cloud. Bảng hạng `offer_price_rank` thì có, kèm cột `ly_do`.

## 3. Chọn cách

| Cách | Được | Mất |
|---|---|---|
| **A. Ghi lý do `ngung-rao` vào bảng hạng lúc chấm** (chọn) | tin tự rời mọi màn Căn giá tốt, trung vị đúng, không đổi lược đồ cloud | tin về lại hạng sau lượt trạng thái và lượt chấm kế |
| B. Đưa `offer_status` lên cloud rồi lọc ở từng trang | đúng tên gọi | đổi lược đồ Supabase, sửa từng trang, trung vị vẫn sai |
| C. Rút hạn ngày thấy cuối ở các trang xuống 21 ngày | ít mã | kênh đứt là tin rụng oan hàng loạt, trung vị vẫn sai |

## 4. Phần làm

1. **Migration 192**, chỉ hàm, `CREATE OR REPLACE`:
   - `ngung_rao_sau_ngay` trả 21 cho S03, trống cho nguồn khác. Nguồn trống thì luật không đụng tới.
   - `s03_quang_dut()`: hai bài S03 liền nhau của cả nguồn cách nhau từ 6 giờ là một quãng đứt. Bài thử và bài S05 không tính.
   - `bang_chung_khong_thay_lai`: thân của 085, điều kiện thành `mốc > lần thấy cuối + 21 ngày + thời gian đứt nằm trong quãng ấy`.
   - Hàm ghi, hàm rút, hàm phân xử giữ nguyên bản 085.
2. **Câu chấm hạng** 420, 422, 424: tin `withdrawn` nhận lý do `ngung-rao` ở bước loại ra, đứng trước mọi lý do khác. Câu 425 thêm lý do ấy vào danh sách không
   suy khoảng giá. Câu 421 (dải diện tích) giữ nguyên.
3. **Danh sách tin** Invest và API: ẩn tin có lý do `ngung-rao` ở bảng hạng và ngày thấy cuối quá 21 ngày. Vế thứ hai làm tin đăng lại hiện ngay, không chờ
   lượt trạng thái. DB không có bảng hạng thì không thêm điều kiện.
4. **Chữ**: lý do «Ngừng rao — quá 21 ngày không thấy đăng lại» ở Ops; `CONTEXT.md` hai mục.
5. **Bước trạng thái chào**: câu đếm cuối của `trang-thai-chao.mjs` chạy quá 5 phút ngay sau lượt ghi đầu (đo 30/12 trên M5), nên bật luật
   mà không sửa thì job mỗi giờ kẹt. Đổi câu đếm cho không phải ghép chuỗi trên mọi tin.
6. **Bộ kiểm cũ**: ca «chưa áp 085» của V6 đòi DB chưa có luật. Áp xong, mọi bản chép đều có luật, nên ca ấy phải tự bỏ qua có ghi lý do.

## 5. Vì sao trừ kênh đứt theo cả nguồn

Khi kênh đứt, không nhóm nào có bài, và bài trong lúc đứt không thu bù được. Người bán có thể đã đăng lại mà ta không thấy. Trừ đúng thời gian ấy thì tin chờ thêm
bấy nhiêu ngày. Ngày im chỉ tăng khi có bài mới của nhóm, nên phép trừ không làm trạng thái nhảy qua lại. Một nhóm ngừng thu hẳn đã được 085 lo: mốc của tin là bài
mới nhất của nhóm nó. Trường hợp còn sót là một nhóm im rồi có lại trong khi kênh vẫn sống; số đo ở mục 6.

## 6. Số đo

Bản chép kho lúc 11:33 ngày 29/12 (giờ VN), DB dùng một lần ở M5, `_acceptance/tin-s03-ngung-rao/probes/do.mjs`.

| Đo | Trước | Sau |
|---|---|---|
| Tin S03 đang rao | 23.374 | 11.067 |
| Tin S05, S06 ngừng rao | 0 | 0 |
| Tin S03 mang nhãn giá tốt, mọi tuổi (thuê / bán) | 2.562 / 877 | 1.004 / 390 |
| Tin nguồn khác mang nhãn giá tốt (thuê / bán) | 28.908 / 17.768 | 28.873 / 17.723 |
| Tin có nhãn cấp toà (thuê / bán) | 1.433 / 435 | 505 / 174 |
| Dòng bảng hạng cấp toà (chỉ máy thu) | 9.604 | 4.119 |
| Dòng khoảng giá suy ra (chỉ máy thu) | 12.138 | 4.699 |
| Dòng bảng hạng (có trên cloud) | 265.993 | 265.993 |
| Nhóm dự án đủ 10 tin (thuê / bán) | 539 / 390 | 536 / 384 |
| Invest, danh sách tin S03 (thuê / bán) | 3.073 / 3.045 | 2.387 / 2.380 |
| Invest, «Chỉ căn giá tốt», S03 (thuê / bán) | 539 / 542 | 418 / 366 |
| Invest, «Chỉ căn giá tốt», nguồn khác (thuê / bán) | 841 / 375 | 835 / 366 |
| Ops, Căn giá tốt, S03 (thuê / bán) | 1.764 / 703 | 968 / 370 |
| API tin rao, S03 | 23.374 | 11.067 |
| API tra căn, số tin theo toà cộng lại | 7.137 | 2.962 |
| API tra căn, số toà còn ít nhất một tin | 153 | 138 |

- Kênh đứt: 5 quãng từ 6 giờ trở lên, cộng 120,7 giờ, ngắn nhất 16,5 giờ; mốc 12 giờ ra đúng 5 quãng ấy; mốc 3 giờ ra 7 quãng.
- Ngày im sau khi trừ kênh đứt: tới 7 ngày 4.790 tin, 8–14 ngày 3.263, 15–21 ngày 2.927, 22–30 ngày 2.863, 31–45 ngày 4.642, trên 45 ngày 4.889.
- Nhãn mất vì chính tin ngừng rao: 1.555 thuê, 415 bán. Tin còn rao mất nhãn vì nhóm so đổi: 16 thuê, 91 bán ở S03; 38 thuê, 46 bán ở nguồn khác. Tin mới có
  nhãn: 32 ở S03, 4 ở nguồn khác.
- 153 tin từng im quá 21 ngày rồi đăng lại; ở mốc 30 ngày là 52 tin.
- Nhóm hổng riêng: 14 trên 89 nhóm có lần hổng quá 7 ngày, trong đó một nhóm đông. 14 tin nằm ở nhóm im quá 21 ngày, chưa bị coi là ngừng rao.
- 996 người bán có số trên tin S03; 282 người hết tin S03 đang rao. Ô «Tin đang rao» ở hồ sơ người bán không đổi, vì ô ấy cộng mọi tin chưa nghỉ.
- 12 dự án có tin S03, 9 dự án còn tin S03 đang rao; trong 473 dự án có tin đủ diện tích trên Invest, không dự án nào hết tin.
- Lượt ghi đầu 15 giây, lượt lùi 15 giây. Câu đếm cuối của bước trạng thái chạy quá 60 giây khi bảng phát biểu chưa có thống kê mới, còn 0,3 giây sau `ANALYZE`.
- Phiên audit đo kho thật sáng 30/12, chưa trừ kênh đứt: 23.705 tin, 13.097 tin im quá 21 ngày, 720 tin bán ở Căn giá tốt; cùng cỡ với số trên.
- Cả 12.307 tin ngừng rao có ngày thấy cuối bằng ngày bài mới nhất của chính nó.

## 7. Đường đi của một tin đăng lại

Bài mới vào kho → ngày thấy cuối mới → danh sách tin hiện ngay. Lượt trạng thái (mỗi giờ) rút phát biểu ngừng rao → lượt chấm hạng (15 phút) cho hạng lại → lượt đẩy
cloud. Hạng về lại chậm nhất khoảng 75 phút ở máy thu.

## 8. Áp và lùi

- Trước: sao lưu bằng `scripts/db-sao-luu.sh`, chụp số trước.
- Áp: 085 và 192 trong **một** giao dịch, dưới khoá máy thu, để không lượt nào chạy khi mới có 085 (khi ấy S06 cũng bị ngừng rao). Rồi chạy tay một lượt
  trạng thái, một lượt chấm hạng.
- Lùi: một lệnh cho hàm `ngung_rao_sau_ngay` trả trống với mọi nguồn, chạy lại lượt trạng thái và chấm hạng. Luật tự rút mọi phát biểu của nó, tin về đang rao.
  Không phải khôi phục bản sao lưu.
- Kiểm sau: so số ngừng rao, số Căn giá tốt với số chạy thử; 0 tin S05, S06 đổi trạng thái; 0 tin ngừng rao có nhãn.

## 9. Ngoài phạm vi

S06, S05, trung vị giá ở trang khu vực, tin đã cọc hay đã bán. Lý do ở hợp đồng.
