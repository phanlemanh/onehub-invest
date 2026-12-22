# BT6 sổ lượt chạy mọi job — nháp thiết kế

Trạng thái: NHÁP cho giám sát đọc, chưa có hợp đồng, chưa qua Cổng Phạm vi. Dựng trên BT5 (`docs/superpowers/specs/2026-12-21-so-luot-chay-s06-design.md`,
migration 178). Số đếm: đọc launchd và log thật trên máy thu, khoảng 04:00 ngày 23/12/2026, chỉ đọc, không chạm DB.

## 1. Việc này làm ra cái gì

Một câu truy vấn trả lời «lượt nào của job nào hỏng ở bước nào, mất bao lâu» cho mọi job có in dòng `JOB STEP`, và một danh sách gọi tên
mọi lịch chưa in dòng ấy. Dùng lại bảng, view và bộ nạp của BT5; không có sổ thứ hai.

## 2. Bảng phủ lịch (25 lịch `com.oneinvest.*` đang nạp)

| Nhóm | Số lịch | Lịch | Xử lý ở BT6 |
|---|---|---|---|
| Đã có sổ | 1 | S06 hằng ngày | giữ |
| In `JOB STEP`, chưa khai | 5 | `cloud-sync` · `s03-nap-15phut` · `zalo-import` · S05 hằng ngày · `so-luot-chay` | khai vào `job.mjs` |
| Làn thu, chưa in | 9 | S02 hằng ngày · S06 thu đuôi · S06 thu số · S08, S09, S10, S16 hằng tuần · thu hằng tuần · đo chỉ tiêu thu | liệt tên, lý do, làn sửa: ZCode |
| Vận hành trong kho, chưa in | 7 | cảnh báo · colima tự lên · áp lệnh Ops · smoke · nhịp tim S03 · canh gateway S03 · collector API | liệt tên; collector API chạy liên tục nên không có «lượt» |
| Tệp chạy nằm ngoài kho, chưa in | 3 | ba lịch sao lưu SSD | liệt tên |

Lịch mang tên nguồn thật chỉ ghi bằng mã `S0x` trong kho này; khớp với nhãn thật trên máy bằng băm.

## 3. Bảng phủ hình dạng lượt

Đếm bằng đúng `docLog` của BT5. Không dòng nào lệch khuôn.

| Log | Dòng | Bước hỏng có thật | Hình dạng phải xử |
|---|---|---|---|
| `cloud-sync` | 17.090 | có, ví dụ `sync-cloud` 200 lần | đủ 11 bước ở 1.553 trên 1.556 lượt; mã cho phép lượt chỉ chạy một bước khi dấu bước phụ còn mới, log chưa có lượt xanh nào như vậy |
| `s03-nap-15phut` | 11.853 | có, 87 dòng | chuỗi từng có 5 bước, nay 6 (thêm `phuong-tu-du-an`) |
| `zalo-import` | 272 | có, 6 dòng | như trên, thêm hai bước cuối; lồng hai dòng của job con `doc-gop-hang-ngay` |
| S05 hằng ngày | 325 | có, 1 dòng | 80 trên 142 lượt chỉ có bước thu, vì chết ở chỗ chờ khoá nạp |
| `so-luot-chay` | 2 | không | một bước |

Ba điều rút ra:

1. **Luật «đủ bước» của BT5 đúng với S05, giữ nguyên.** 80 lượt chỉ có bước thu đều là lượt chết thật: tệp bọc chờ khoá nạp quá 5 phút rồi
   thoát 1, bước đổi dữ liệu không chạy. `incomplete` là câu trả lời đúng. Lượt chết ở đoạn không in `JOB STEP` nên sổ không nêu được lý do.
2. **Chuỗi bước đổi theo thời gian.** Lượt S03 cũ đủ 5 trên 5 bước không được thành thiếu bước vì nay chuỗi có 6.
3. **Hai lịch S03 cùng in tên job `zalo-import-daily`.** Dòng không trùng nhau (ô `nhanh` khác nhau, đo: 0 dòng chung), nhưng BT5 gom lượt theo
   tên job, nên nạp hai log xen kẽ sẽ trộn lượt. Sổ cần phân biệt theo lịch.

Đã đo và loại: đọc cả bốn log mất 0,14 giây, nên đọc trọn tệp mỗi 15 phút vẫn ổn.

## 4. Hướng đề xuất

- `job.mjs` khai theo LỊCH: nhãn lịch, tên job trong log, tệp log, chuỗi bước hiện hành, các chuỗi cũ; riêng `cloud-sync` thêm dạng một bước khi bước phụ còn mới.
- Một danh sách `CHUA_IN` cho 19 lịch còn lại: mã, lý do, làn phải sửa.
- Lệnh `nap.mjs --phu` so launchd thật với hai danh sách; lịch lạ thì đỏ và gọi tên. In hai số tách nhau: phần trăm lượt tra được của job
  có in giờ, và số lịch chưa đo. Không gộp thành một con số 100%.
- Không sửa tệp bọc nào của làn thu. Cần thì ghi lời giao để LL chuyển.

## 5. «Chạy xong, không có dữ liệu mới» (giám sát đề nghị đưa vào)

Khuyến nghị tách thành hàng riêng. Dòng `JOB STEP` không mang số dòng thu được; thông tin ấy nằm ở `manifest.json` của bản thu, và lịch S16
không in `JOB STEP`. Đưa vào đây là thêm một bộ đọc thứ hai. Ba kết quả hàng ấy phải tách: hàng đợi rỗng · thử mà hỏng hết · mất phiên
hay bị chặn. Lượt S16 ngày 06/12 và 22/12 là loại thứ hai (0 thu, 4 hỏng, mã thoát 0), nên không được làm nguồn trông tươi.

## 6. Còn phải làm trước khi có hợp đồng

- Quyết cách phân biệt lịch trong sổ: thêm cột bằng migration mới, hay ghi tên lịch vào ô `job`. Lối đầu đổi hạng thành T3 như BT5.
- Tra tri thức của kho, đường nền, quét hình thái tiêu chí.
