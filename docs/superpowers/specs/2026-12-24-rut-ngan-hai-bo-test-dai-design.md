# HT83 rút ngắn hai bộ test dài — thiết kế

Hàng HT83, đợt `nen-ba-tang-1512`, hạng T2, hàng nền (miễn số trên màn). Gốc: main `59682201f`. Mọi số dưới đây đo trên M5 ngày 24/12, trên bản chép dữ liệu thật
(539.002 bài S03 và S05, 236.076 bài S06; 17.377, 30 và 225.233 tin sống).

## 1. Hai bộ test đang tốn giờ ở đâu

Một lượt nạp đủ mất khoảng 775 giây. S06 nặng gấp đôi S03, và lượt nạp thứ hai trong cùng giao dịch chậm hơn lượt đầu:

| Bước | Lượt đầu | Lượt hai | Phần nặng nhất |
|---|---|---|---|
| Nạp S03 | 258 giây | 239 giây | đọc chữ bài 157 giây, phân xử 47 giây |
| Nạp S05 | dưới 1 giây | dưới 1 giây | |
| Nạp S06 | 518 giây | 816 giây | phân xử 312 rồi 631 giây; ghi 225 nghìn tin 109 giây |

**KDM-AC-3** gọi ba lượt con, mỗi lượt một DB riêng: thường (nền + đo), không sửa (nền), mở lọc (nền + đo). Cộng lại là năm lượt nạp đủ, khoảng 4.435 giây theo bảng trên; HT78
đo được 4.596 giây.

**test-posts** có bảy ca chạm DB. Sáu ca nạp S03 từ một đến ba lần trên cả kho, dù ca chỉ thả vào kho một đến ba bài mồi rồi nhìn đúng các bài ấy:

| Ca | Số lần nạp S03 | Giờ cũ | Nguồn số |
|---|---|---|---|
| AC-2 từ chối bài thử | 3 | 971 giây | HT78, 23/12 |
| AC-4 rút tin giả | 2 | 581 giây | đường nền BT21, 24/12 |
| AC-5 lượt sạch, lượt toàn thử | 2 | 606 giây | như trên |
| AC-6 so giá với thước phường | 2 | 559 giây | như trên |
| AC-8 thước dư lượng | 3 | 984 giây | như trên |
| AC-9 bảng bài không đổi | 1 | 342 giây | như trên |
| AC-3 nguồn S05 | 0 (nạp S05 hai lần) | 1 giây | như trên |

## 2. Lối rút cho thước KDM

Thêm một chế độ vào `scripts/kiem-tin-rao-gan-khu-vuc.mjs`: `--thu --ba-chieu`. Một tiến trình, một DB, một giao dịch:

1. Băm sáu bảng, mở giao dịch, chạy **lượt nền đủ cả kho** và kiểm «không tin nào bị gỡ hay đổi khu vực», như hiện nay.
2. Thả sáu tin mồi, chụp trạng thái trước, đặt mốc.
3. Chạy lần lượt ba chiều. Sau mỗi chiều thì lùi về mốc, chụp lại và so băm với trạng thái trước; lệch thì chiều kế không chạy và lượt đỏ, nêu tên chiều.
4. Hoàn lại cả giao dịch, băm lại sáu bảng.

Mỗi chiều in khối của nó, mở đầu bằng tên chiều và đóng bằng kết luận riêng. Lượt con thoát 0 khi chiều thường đạt và hai chiều đỏ ra đỏ; ngược lại thoát 1. Test đọc từng khối và
giữ nguyên các câu kiểm cũ trên khối tương ứng.

Lượt đo của từng chiều:

| Chiều | S03, S05 | S06 |
|---|---|---|
| Thường | cả kho | tập S06 |
| Không sửa | không nạp | không nạp |
| Mở lọc | tập bài: mọi bài cùng nhóm với bài của tin mồi | tập S06 |

**Vì sao tập S06 đủ.** Bộ nạp S06 chọn khu vực bằng cách khớp tên phường. Khu vực mồi mang đúng tên của sáu phường, nên chỉ tin thuộc phường trùng tên mới rơi vào mồi được. Tập S06 gồm
mọi tin đang ở khu vực trùng tên với một phường mồi ở bất kỳ thị trường nào, hai tin mồi, và 5.000 tin rải đều để bắt lỗi ngoài dự đoán. Bộ nạp đã nhận sẵn danh sách tin
(`listIds`, việc PL38), không phải sửa. Lượt nền vẫn nạp đủ 225 nghìn tin S06.

Giữ `--thu`, `--thu --pha bo-099`, `--phan-xu` và chế độ chỉ đọc: lệnh `tin_rao_gan_do` và ba ca HT5 đang dùng. Hai chiều `--pha khong-sua`, `--pha mo-loc` gọi lẻ thì bỏ, vì chỉ KDM-AC-3 gọi
chúng; giữ lại là giữ một đường không phép đo nào chạy.

## 3. Lối rút cho test-posts

Dùng `pipeline/lib/luoc-do-rieng.mjs` đã có: trong giao dịch của ca, dựng một lược đồ riêng đứng trước `public`, chép rỗng đúng bảng `stg_zalo_posts` rồi đổ **tập bài** vào. Mọi câu đọc
bài của bộ nạp không ghi tên lược đồ, nên tự đọc bản riêng. Mã bộ nạp không đổi.

Tập bài gồm: mọi bài thử đang có trong kho · 2.000 bài thật của mỗi kênh, chọn theo băm mã bài nên lần nào cũng ra cùng tập · bài mồi của ca. Bản thử đầu lấy 2.000 bài chung hai kênh thì gần
như không có bài S05, bộ nạp S05 dừng vì «lượt nạp rỗng», và hai ca đỏ; nên phải lấy theo kênh.

**Phải cho nghỉ trước các tin ngoài tập.** Bộ nạp cho nghỉ tin không còn trong lượt, và với mỗi tin như vậy nó quét lại mọi tin sống để tìm tin kế. Khoảng 14 nghìn tin mất 431 giây, tức thu nhỏ bài mà
không làm bước này thì chỉ dời chỗ chậm. Khi dựng tập, một câu gộp cho nghỉ luôn các tin S03, S05 không có bài nào trong tập (dưới 2 giây), cùng lý do nghỉ như bộ nạp ghi.

Từng ca cần gì ở kho bài:

| Ca | Cần | Vì sao tập nhỏ đủ |
|---|---|---|
| AC-2 | hai bài mồi, một bài thử trùng tin | số đo của ca so hai lượt trên cùng tập |
| AC-4 | một bài mồi đổi thành bài thử | ca so số bài thử của hai lượt, lệch đúng một |
| AC-5 | mọi bài thử, và có bài thật | ca xoá hết bài thử, rồi biến mọi bài thành bài thử |
| AC-6 | mọi bài thử, hai bài mồi, thước giá phường | thước giá tính từ tin S06, tập này không đụng |
| AC-8 | mọi bài thử, một bài mồi | số đo so với mốc của chính lượt |
| AC-9 | bảng bài có dòng của cả hai kênh | thêm phép đếm: bảng bài thật trong `public` có 0 dòng thêm, sửa, xoá trong giao dịch (bộ đếm của DB) |
| AC-3 | một bài mồi S05, vài bài S05 thật | như AC-4 |

Hàm dựng tập nằm ở một tệp chung `pipeline/lib/tap-bai-nho.mjs`, hai bộ test cùng gọi.

Ca treo: mỗi giao dịch đặt giờ cắt câu lệnh ở máy chủ DB bằng trần của ca. Hiện nay ca hết trần thì `node:test` báo đỏ nhưng câu lệnh vẫn chạy và giữ khoá 33033, ca kế chờ theo.

## 4. Giờ đo được trên bản thử

Bản thử ở `_acceptance/rut-ngan-hai-bo-test-dai/probes/`, chạy trên M5 trong lúc các khe khác đang chấm (tải 7–11):

| Ca | Cũ | Bản thử | Tỉ lệ |
|---|---|---|---|
| test-posts AC-2 | 971 giây | 31 giây | 3% |
| test-posts AC-4 | 581 giây | 20 giây | 3% |
| test-posts AC-5 | 606 giây | 22 giây | 4% |
| test-posts AC-6 | 559 giây | 32 giây | 6% |
| test-posts AC-8 | 984 giây | 37 giây | 4% |
| test-posts AC-9 | 342 giây | chưa có: bản thử thiếu bài S05 nên ca dừng ở giây 14 | |
| KDM-AC-3, cả ba chiều | khoảng 4.435 giây | khoảng 1.290 giây | 29% |

Trong 1.290 giây ấy: lượt nền 869, chiều thường 298 (S06 theo tập 40), chiều không sửa dưới 1, chiều mở lọc 123. Chiều thường đưa cả sáu tin mồi về phường cũ và không tin nào khác đổi khu vực; chiều mở lọc
có tin S05 và S06 rơi vào khu vực mồi.

Số cũ và số bản thử đo ở các lượt khác nhau nên chỉ để chọn lối. Số nghiệm thu đo lại cả hai bản trong cùng một lượt (AC-6).

Nếu S06 vẫn nạp đủ ở chiều thường thì ba chiều mất khoảng 1.890 giây (43%), và cả tệp KDM quá trần 45 phút; đó là lý do dùng tập S06.

Cả tệp KDM sau vòng này khoảng 36 phút: KDM-AC-3 khoảng 21 phút, HT5-AC-3 khoảng 15 phút. Lượt nền tăng theo kho, nên trần 45 phút sẽ chật lại; lúc ấy phải xử HT5-AC-3.

## 5. Mười bản mã hỏng

Mỗi bản sửa đúng một chỗ trên bản sao cây mã, không đụng cây thật. Chạy với test cũ và test mới; bản nào cũ đỏ thì mới phải đỏ, đúng ca, cùng câu báo.

| Mã | Chỗ hỏng | Ca phải đỏ |
|---|---|---|
| H1 | bộ đọc bài thôi gạt bài thử của kênh S03 | AC-2, AC-4, AC-5, AC-6 |
| H2 | bộ đọc bài thôi gạt bài thử của kênh S05 | AC-3 nguồn S05 |
| H3 | bước cho nghỉ tin không chạy | AC-4 |
| H4 | luôn ghi dòng «từ chối bài thử», kể cả khi không có | AC-5 |
| H5 | lượt nạp rỗng không dừng | AC-5 |
| H6 | bộ nạp S03 sửa một dòng bài, viết không tên lược đồ và viết có `public.` | AC-9 |
| H7 | thước dư lượng không đếm người bán | AC-8 |
| H8 | bước so giá không chấm tin S03 | AC-6 |
| H9 | bộ đọc phường thôi lọc khu vực lạc và không hợp lệ | KDM-AC-3, chiều thường |
| H10 | thước KDM luôn coi khu vực là hợp lệ | KDM-AC-3, hai chiều đỏ |

H6 dạng `public.` là chỗ tập nhỏ có thể làm mù: bản cũ bắt được vì đọc thẳng `public`, bản mới chỉ bắt được nhờ phép đếm mới ở AC-9.

## 6. Điều mất đi

Sáu ca của test-posts trước đây vô tình nạp cả kho, nên một bài có chữ lạ làm bộ nạp chết thì chúng cũng đỏ. Điều ấy còn được bắt ở lượt nền của KDM-AC-3, ở SLT-DC, và ở job nạp mỗi 15 phút.

Lượt đo S06 của KDM-AC-3 không còn nạp lại toàn bộ 225 nghìn tin sau khi thả mồi; phần ngoài tập chỉ còn được kiểm ở lượt nền, lúc chưa có mồi.

## 7. Hồ sơ bị ảnh hưởng

- `do-khu-vuc-tu-dung-moi`, `do-san-sl1-kdm`, `canonical-khong-tin-gia` và HT78 `tran-ca-test-theo-so-do` đã ký và dùng hai tệp này. Vòng này đổi cách chạy phép đo đã ký, nên cần Mạnh đồng ý; tiền lệ là
  HT78 (Mạnh duyệt 23/12) và HT72.
- Trần theo luật HT78 là số lượt con nhân 2.700 giây. KDM-AC-3 còn một lượt con nên trần ca còn 2.700 giây. Trần của test-posts giữ nguyên.
- Trần bọc 45 phút ở E3 của `do-san-sl1-kdm` không phải sửa: tệp KDM từ khoảng 90 phút xuống khoảng 36 phút.
- `scripts/ci-bo-qua.json` và `pipeline/chay-that.mjs` nhận ca theo tên; tên ca không đổi nên hai tệp không đổi.

## 8. Bảng phủ

| Chiều | Giá trị | Ở đâu |
|---|---|---|
| Ca chạm DB của test-posts | 7 ca | AC-3, AC-4, AC-5, AC-6 |
| Ca chạm DB của tệp KDM | KDM-AC-3; HT5-AC-2, HT5-AC-3, KDM-PX1 giữ nguyên | AC-1, AC-2, AC-8 |
| Kết cục | xanh · đỏ do mã · treo | AC-4, AC-7 |
| Máy | M5 đo; Mac mini không chạy ca chạm DB; CI bỏ qua đúng các ca như trước | AC-6; ngoài phạm vi |
| Ai đọc đầu ra | `pipeline_that`, lệnh `tin_rao_gan_do`, `tin_rao_gan_do_test`, phép kiểm «không ghi DB chung» | AC-8 |
