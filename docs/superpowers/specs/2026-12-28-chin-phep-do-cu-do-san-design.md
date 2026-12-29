# HT99 chín phép đo cũ đỏ sẵn — thiết kế

Hồ sơ: `_acceptance/chin-phep-do-cu-do-san/`. Danh sách chín phép: `vi_sao` của HT99 trong `docs/plan/lo-trinh.json` (đo 24/12 trên main `6538f1d61`). Đọc lại trên main `fb61a2538`, 28/12.

## 1. Kết luận

Chín phép của hàng và hai phép kèm cùng nguyên nhân, không phép nào đỏ vì sản phẩm sai:

- **Phép lạc hậu (cả chín):** điều kiện mà phép so đã đổi sau khi hàng được ký và gộp. Năm phép so «nhánh với main» khi nhánh đã nằm trong main; hai trong số ấy còn đòi máy chưa cài một lịch mà sau đó anh cho cài; ba phép chạy
  script thu hôm nay trong khung dựng của ngày ký; một phép giữ danh sách tệp viết tay.
- **Dữ liệu mẫu cũ (thêm ở hai phép):** thư mục 231 bản thu của phép đo 24 giờ nằm ở một worktree đã bị dọn.

## 2. Từng phép

| # | Phép | Nguyên nhân | Căn cứ |
|---|---|---|---|
| 1 | s01-luat-tuan E11 | So `merge-base origin/main` với HEAD; trên main danh sách tệp rỗng nên năm lần báo thiếu tệp | Chạy lại: thoát 1, 6 lỗi. Trỏ vào `ef37bcc6a^1..ef37bcc6a` trên bản chép tạm: thoát 0 |
| 2 | s06-dung-som E6 | Như trên: 0 tệp, mà phép đòi lớn hơn 0 | Chạy lại: thoát 1. Trỏ vào `be9fc94cd`: 16 tệp, 0 trúng, thoát 0. Phải sửa cả `soat-manh.mjs`, tệp ấy cũng đọc HEAD |
| 3 | s06-thu-duoi-lich E9 | So nhánh, và đòi không có lịch `com.oneinvest.thu-duoi-s06` | Trỏ vào `c644f2a50`: chỉ còn hai dòng «đã cài lịch». Lịch cài 29/11 15:19 theo lời Mạnh ở Cổng Phạm vi của hồ sơ ấy (`d-20261127T012410Z-34`, «Hỏi-1 cài») |
| 4 | s06-thu-duoi-lich chọn-nạp | Từ `efa86e070` (05/12) script thu gọi `transform-chotot.mjs --phan-moi`; phép nối sang bước thật, bước này dừng khi DB chưa có dấu cắt chuyển. Và thư mục dữ liệu mẫu đã mất | Đọc mã; chưa chạy |
| 5 | s06-thu-duoi-snapshot-hong E8 | Như phép 3 | Trỏ vào `aaab1819e`: chỉ còn dòng «đã cài lịch» |
| 6 | s06-thu-duoi-snapshot-hong bỏ-qua-hỏng | Như phép 4 | Đọc mã; chưa chạy |
| 7 | sao-luu-ma-hoa-b2 E11 | Phép đo nhánh đang đứng, không đo hàng sao lưu | Bản chép tạm, `docker` giả: main sạch thoát 0; nhánh có chạm `collector/` và plist thoát 1; `8b4405212^1` tại `8b4405212` thoát 0; gài tên nguồn thoát 1; DB không đọc được thoát 2 |
| 8 | HT46 E6 | Bảng viết tay ngày 28/11, thiếu 14 tệp vào kho sau đó | Chạy lại: thoát 1, 14 dòng thiếu |
| 9 | HT46 E1 | Đối chứng chạy bản test ở `2beb7d6ba` với script thu hôm nay; khung của bản cũ không có `transform-chotot.mjs` | Đọc mã; chưa chạy |
| 10 (kèm) | HT46 E4 | So nhánh với main; trên main diff rỗng nên xanh mà không soát gì, ở nhánh khác thì đỏ | Đọc mã, dòng 22–26; phản biện độc lập chỉ ra 28/12 |
| 11 (kèm) | s01-luat-tuan E10 | Lấy mã cũ ở `merge-base` với main; main đã chứa mã mới nên «mã cũ» là mã mới | Chạy trên bản chép tạm của main: thoát 1, 0 ca đỏ. Ghim mã cũ vào cây hôm nay: vẫn đỏ, vì ZC34 đã đổi mã quanh đó nên bản ghép không biên dịch. Đứng hẳn ở `ef37bcc6a`: thoát 0, 10 đỏ, 4 xanh, 14/14 |
| 12 (thêm 29/12) | s01-luat-tuan E3 | Vế «không ghim» đọc bản danh sách mới nhất của thư mục thật | Chạy trên Mac mini 29/12: thoát 1, còn 4 thay vì 7, chín bản mới hơn 20/12. Chỉ cho thấy các bản tới lúc ấy: thoát 0, bốn dòng đạt |

Ba phép 4, 6, 9 cần DB dùng một lần. Bước đầu khi viết mã là chạy lại chúng nguyên trạng để xác nhận nguyên nhân; thấy khác thì dừng, xếp loại lại.

## 3. Cách sửa

**Khoảng so cố định (1, 2, 3, 5, 7, 10).** Lời hứa của các tiêu chí ấy là «hàng này chỉ chạm đúng các tệp đã khai». Hàng đã gộp nên lời hứa nằm trọn trong một commit gộp; phép so đúng commit ấy với cha đầu của nó. Khoảng rỗng thì đỏ.
Các câu đo trạng thái cây (số đợt, giờ ngủ, plist có `__ROOT__`, test cách ly) giữ nguyên, vẫn đọc cây đang đứng. Mỗi phép nhận khoảng khác qua một biến riêng chỉ để ca gài lỗi dùng; `soat-ten-chieu-do.mjs` của phép 2 dựng kho tạm không có commit ấy nên phải truyền biến này. Cái giá: phép không canh hàng về sau (nói ở Context của hợp đồng).
Phép 7 gọi công cụ sao lưu đang chạy thật, không sửa công cụ: một probe mới dựng bản chép tạm ở `8b4405212` rồi chạy công cụ của đúng commit đó. `evals.yaml` của hồ sơ sao lưu trỏ sang probe này; khoá cũ trong `config.yaml` để nguyên.

**Câu về lịch (3, 5).** Phép 3 có bước cài thử trong HOME giả và chạy test cài lịch; điều canh được là hai bước ấy không chạm lịch thật. Phép chụp trạng thái lịch (có hay không, băm của plist) trước và sau hai bước, khác nhau thì đỏ. Bỏ đòi hỏi «máy phải có một lịch com.oneinvest khác», thay bằng «đọc được danh sách lịch», để chạy được trên M5. Phép 5 không có bước nào chạm lịch nên bỏ hẳn câu này.

**Dữ liệu mẫu tự dựng (4, 6).** Gọi `ghiSnapshot` và `taoItemS06` mà `pipeline/collect-s06-duoi.mjs` đang xuất, không mạng, ghi vào thư mục tạm: đúng khuôn, đúng băm, cùng đường ghi như bộ thu. Nội dung tin là tin giả. Hồ sơ cũ dặn
«đừng chạy với dữ liệu viết tay»; điều phép này canh là chọn bản thu nào và bỏ qua bản hỏng nào, tức manifest, băm và tên tệp, không phải chữ trong tin. Đặt `S06_DUOI_DO` thì vẫn chạy được trên bản thu thật.
Bước chuyển đổi thay bằng bản giả ghi lại lời gọi, cùng mẫu với `vietTransformGia` ở `pipeline/scripts/thu-duoi-chon-nap-e2e.test.mjs`, và phép đếm đúng một lời gọi sau bước nạp.

Điều kiện của dữ liệu mẫu: phép 4 cần ít nhất 6 bản, phép 6 ít nhất 21 bản (bảy lớp hỏng × 2 + 7), tên khác nhau, mã tin không trùng giữa các bản (dòng đếm stg dựa vào đó), mỗi tin có `region_v2` (thiếu thì bộ nạp bỏ tin và thoát 2).

**Bảng soát (8).** Thêm 14 dòng ở §4.

**Đối chứng cùng commit (9, 11).** Phép 11: phần mã cũ dựng cả cây ở `ef37bcc6a` rồi thay hai tệp về bản cha đầu; phần mã mới giữ như cũ.
Phép 9: Lấy script thu và `pipeline/` ở `2beb7d6ba` bằng `git archive` vào thư mục tạm rồi chạy bản test cũ ở đó. Bản test ấy tự dựng bốn bảng tối thiểu nên không phụ thuộc migration hôm nay. Thư mục giải nén thiếu `pipeline/node_modules`, phải nối sang bản đang có.

**Chiều đỏ của phép 4.** Bản trước ZC18 (`7173fc21a`) không dùng được làm đối chứng cho câu «không nạp lại»: nó không nạp gì nên đỏ ở chỗ khác. Vì vậy ca đột biến sửa thẳng script hôm nay ở câu tra sổ nạp.

**Lối đã bỏ.** Cho các phép phạm vi thôi chạy (`status: not-run` trỏ sang hồ sơ này): kit cho phép, nhưng mất phép đo của sáu tiêu chí đã ký, và hồ sơ này phải ký xong thì con trỏ mới có hiệu lực. Sửa công cụ sao lưu để nhận hai đầu khoảng: chạm mã đang chạy
hằng ngày chỉ để phục vụ một phép đo.

## 4. Mười bốn dòng bảng soát

| Tệp | Chạm gì | Kết luận |
|---|---|---|
| `scripts/canh-bao-bang-job.test.mjs` | chỉ chữ trong ghi chú; dữ liệu chụp sẵn | an toàn |
| `scripts/canh-bao-day/goi-lenh.mjs` | gọi `launchctl` thật khi chạy lịch; test tiêm lệnh giả | an toàn |
| `scripts/canh-bao-day/node-on-dinh.test.mjs` | `launchctl` giả, PATH và HOME tạm | an toàn |
| `scripts/canh-bao-job.test.mjs` | `launchctl` giả trong bộ nhớ hay tệp sh | an toàn |
| `scripts/check-db-autostart.test.mjs` | HOME tạm, `launchctl` giả đầu PATH | an toàn |
| `scripts/colima-tu-len/cai.sh` | `launchctl` thật khi cài; test dùng bản giả trên PATH, HOME tạm | an toàn |
| `scripts/colima-tu-len/chay.sh` | như trên | an toàn |
| `scripts/in-gio-tung-buoc.test.mjs` | `pgrep` giả, PATH và HOME tạm | an toàn |
| `scripts/lib/canh-bao/job.mjs` | chỉ đọc chữ đã chụp, không gọi lệnh | an toàn |
| `scripts/lib/canh-bao/xet-job.mjs` | chỉ in câu cảnh báo có chữ `launchctl` | an toàn |
| `scripts/pipeline-that-chia.test.mjs` | `pgrep` thật, mẫu gắn thư mục tạm của chính ca | an toàn |
| `scripts/s09-danh-ba-run.sh` | chỉ chữ trong ghi chú | an toàn |
| `scripts/s10-bang-hang-run.sh` | chỉ chữ trong ghi chú | an toàn |
| `scripts/thu-duoi-s06-in-gio.test.mjs` | `pgrep` giả đầu PATH | an toàn |

## 5. Thứ tự làm và máy

1. Chạy nguyên trạng phép 4, 6, 9 trên DB dùng một lần để xác nhận nguyên nhân.
2. Sửa từng phép, mỗi phép một commit, chiều đỏ trước.
3. Chấm lại cả sáu hồ sơ một lượt (phép 10 của hồ sơ lịch thu đuôi dùng bộ test dài của pipeline), rồi chấm hồ sơ này.

Bước 1 và 3 cần khe chấm M5; phép 2 và 7 đọc bảng nguồn của DB máy thu nên cần khoá trên Mac mini. Phép E3 của hồ sơ s01 dựng lại lượt 20/12 bằng bản thu thật nên cũng chỉ chạy ở máy thu. Lịch do giám sát xếp.
