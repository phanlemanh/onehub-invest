# BT6 sổ lượt chạy mọi job — nháp thiết kế

Trạng thái: nháp, giám sát đã đồng ý hướng (23/12, 04:00), chưa qua Cổng Phạm vi. Dựng trên BT5 (`docs/superpowers/specs/2026-12-21-so-luot-chay-s06-design.md`,
migration 178). Số đếm: đọc launchd và log thật trên máy thu, khoảng 04:00 ngày 23/12/2026, chỉ đọc, không chạm DB. Bốn log gom ra 3.752 lượt.

## 1. Việc này làm ra cái gì

Một câu truy vấn trả lời «lượt nào của job nào hỏng ở bước nào, mất bao lâu» cho mọi job có in dòng `JOB STEP`, và một danh sách gọi tên
mọi lịch chưa in dòng ấy. Dùng lại bảng, view và bộ nạp của BT5; không có sổ thứ hai.

## 2. Bảng phủ lịch (25 lịch `com.oneinvest.*` đang nạp)

| Nhóm | Số lịch | Lịch | Xử lý ở BT6 |
|---|---|---|---|
| Đã có sổ | 1 | S06 hằng ngày | giữ |
| In `JOB STEP`, chưa khai | 5 | `cloud-sync` · `s03-nap-15phut` · `s03-nap-dem` · S05 hằng ngày · `so-luot-chay` | khai vào `job.mjs` |
| ZCode, theo lịch, chưa in | 11 | S02 hằng ngày · thu hằng tuần · smoke · S06 thu đuôi · S08 hằng tuần · S06 thu số, S09, S10, S16 (bốn tệp bọc nằm ngoài kho) · nhịp tim S03 · canh gateway S03 | liệt tên, lý do; lời giao ở §6 |
| ZCode, chạy liên tục | 1 | collector API | liệt tên; không có «lượt» |
| Làn Claude, chưa in | 4 | đẩy cảnh báo · tự lên DB · áp lệnh Ops · đo chỉ tiêu thu (tệp ở thư mục không commit) | liệt tên; không bọc ở vòng này, xem §4 |
| Làn LL, chưa in | 3 | ba lịch sao lưu ra SSD (tệp nằm ngoài kho, chưa có bản trong kho) | liệt tên; làn sửa: LL (LL xác nhận 23/12) |

Lịch mang tên nguồn thật chỉ ghi bằng mã `S0x` trong kho này; khớp với nhãn thật trên máy bằng băm.

## 3. Bảng phủ hình dạng lượt

Đếm bằng đúng `docLog` của BT5. Không dòng nào lệch khuôn.

| Log | Dòng | Bước hỏng có thật | Hình dạng phải xử |
|---|---|---|---|
| `cloud-sync` | 17.090 | có, ví dụ `sync-cloud` 200 lần | 1.553 trên 1.555 lượt đủ 11 bước, hai lượt còn lại chết giữa chừng. Tệp bọc còn cho hai dạng tốt chưa từng xảy ra: chỉ `sync-cloud` (dấu bước phụ còn mới), và bốn bước đầu (bảy bước đo đã có tác vụ riêng) |
| `s03-nap-15phut` | 11.853 | có, 87 dòng | chuỗi từng có 5 bước, nay 6 (thêm `phuong-tu-du-an`) |
| `s03-nap-dem` | 272 | có, 6 dòng | như trên, thêm hai bước cuối; lồng hai dòng của job con `doc-gop-hang-ngay` |
| S05 hằng ngày | 325 | có, 1 dòng | 80 trên 142 lượt chỉ có bước thu, vì chết ở chỗ chờ khoá nạp |
| `so-luot-chay` | 2 | không | một bước |

Ba điều rút ra:

1. **Luật «đủ bước» của BT5 đúng với S05, giữ nguyên.** 80 lượt chỉ có bước thu đều là lượt chết thật: tệp bọc chờ khoá nạp quá 5 phút rồi
   thoát 1, bước đổi dữ liệu không chạy. `incomplete` là câu trả lời đúng. Lượt chết ở đoạn không in `JOB STEP` nên sổ không nêu được lý do.
2. **Chuỗi bước đổi theo thời gian.** Lượt S03 cũ đủ 5 trên 5 bước không được thành thiếu bước vì nay chuỗi có 6. Bước thứ sáu thêm ngày 21/11, còn dòng
   ghim có giờ từ 22/12, nên giờ không dùng làm ranh giới được: chuỗi cũ chỉ áp cho lượt đứng trước
   lần đầu bước mới xuất hiện trong log hoặc trong sổ. Lượt sau đó mà thiếu bước ấy vẫn là `incomplete`.
3. **Hai lịch S03 cùng in một tên.** Dòng không trùng nhau (ô `nhanh` khác nhau, đo: 0 dòng chung), nhưng BT5 gom lượt theo
   tên job, nên nạp hai log xen kẽ sẽ trộn lượt. Sổ cần phân biệt theo lịch.

Đã đo và loại: đọc cả bốn log mất 0,14 giây, nên đọc trọn tệp mỗi 15 phút vẫn ổn.

## 4. Thiết kế

- **Khai báo theo lịch** (`job.mjs`): tên ngắn, băm nhãn, tên trong dòng ghim, mã nguồn, chuỗi bước nay, chuỗi cũ, các
  dạng ngắn hợp lệ. Sáu lịch cho bảy mục, vì log `s03-nap-dem` chứa thêm `doc-gop-hang-ngay`.
- **Đường log lấy từ lịch đang cài.** Cả sáu tệp lịch là XML và ghi hai đầu ra vào cùng một log. Bộ nạp tìm lịch theo băm nhãn rồi đọc đường log ở
  đó, nên kho không ghi đường mang tên nguồn. `--lich <thư mục>` trỏ sang chỗ khác khi thử.
- **«Chờ nạp» khác «thiếu».** Dòng ghim của chính lịch nạp sổ in ra sau khi nạp xong, nên luôn trễ một lượt. `--kiem` đếm riêng dòng in trong 30 phút
  gần nhất.
- **Migration 182** (số do giám sát cấp): hai bảng của BT5 thêm cột `schedule`; dòng cũ nhận lịch S06; khoá chống trùng thành
  (`schedule`, `job`, `line_hash`, `repeat_no`). Bảng bước thêm `ends_run`: bộ nạp đánh dấu bước mà tại đó dãy bước của lượt đúng bằng một
  dạng hợp lệ. Dòng cũ để trống ô ấy và giữ luật đếm bước của BT5.
- **Gom lượt** theo (`schedule`, `job`), nên `doc-gop-hang-ngay` lồng trong `s03-nap-dem` có lượt riêng. Dãy bước của lượt đang dở lấy từ sổ
  rồi nối dòng mới của log, nên cắt đầu log giữa lượt không làm mất phần đã nạp.
- **Dạng ngắn của `cloud-sync`.** Chuỗi đủ bắt đầu bằng `ha-bung-het-han`, rồi `sync-cloud`, `refresh-data-flow`, `push-ops-facts`, bảy bước đo. Dạng
  một bước là `sync-cloud` đứng một mình, nên lượt chết sau bước đầu không bao giờ giống nó. Dạng bốn bước còn có thể chạy tiếp, nên mọi dạng
  ngắn là `open` tới khi có lượt mới hơn hoặc quá hai giờ, rồi mới `ok`.
- **Lùi được mà không xoá.** Tệp lùi bỏ hai cột, trả khoá và view cũ, giữ mọi dòng. Mã BT5 chỉ hỏi theo tên tác vụ S06 nên vẫn chạy đúng. Hai lịch có
  dòng trùng khoá cũ thì tệp lùi dừng và nói số dòng; đo hôm nay là 0. Thứ tự: áp 182 ngay sau khi gộp; giữa hai bước, bộ nạp mới thoát mã 2 «chưa áp
  182» và log vẫn giữ đủ dòng.
- **Đọc trọn log mỗi lượt, không nhớ vị trí.** Giám sát đề nghị nạp từ vị trí cũ; số đo cho thấy chưa cần: log lớn nhất 46 MB đọc và tách
  dòng hết 0,07 giây. Nhớ vị trí thêm một trạng thái phải đúng khi log bị cắt hay thay. Trần 5 giây của AC-6 là chỗ biết khi nào phải đổi.
- **Lệnh `--phu`** so lịch đang cài với hai danh sách `JOBS` và `CHUA_IN` (19 lịch: lý do, làn phải sửa). In riêng ba số: lịch có sổ, lịch chưa
  đo, lịch chạy liên tục. Lịch lạ hoặc lịch khai mà không còn cài thì đỏ. Tên ngắn dùng đúng bảng
  `scripts/lib/canh-bao/job.mjs` (`s03-nap-dem`, `s06-ngay`, `s02-ngay`…), chỉ đọc bảng ấy làm mẫu, không nhập vì HT82 đang sửa. Nhãn lịch, tên trong dòng
  ghim và tên bước mang tên nguồn đều ghi SHA-256; bộ nạp băm chữ đọc được rồi so. Sổ ở máy thu giữ chữ gốc.
- **Số thứ nhất của ADR-0020**: `scripts/ranh-gioi/luat.json` khai tên bảng sổ. Thước ấy không nối DB, nên trạng thái đổi từ «0%, chưa có sổ»
  sang «chưa đo ở đây» kèm lý do «có sổ»; phần trăm thật do `nap.mjs --kiem` in trên máy thu.
- **Không bọc thêm tác vụ nào ở vòng này.** Bốn lịch của làn Claude nằm ở bốn tệp, mỗi tệp vướng một việc riêng: đẩy cảnh báo đang do HT82 sửa,
  tác vụ áp lệnh Ops chạy mỗi phút (1.440 dòng mỗi ngày), tác vụ tự lên DB chạy lúc DB chưa có, tệp đo chỉ tiêu thu không nằm trong kho.

**Giới hạn đã biết:** ghi ở Notes của hợp đồng.

## 5. «Chạy xong, không có dữ liệu mới» (giám sát đề nghị đưa vào)

Giám sát đã phán tách thành hàng riêng BT30 «lượt thu không có dòng mới» (23/12), chưa mở. Dòng `JOB STEP` không mang số dòng thu được; thông tin ấy nằm ở `manifest.json` của bản thu, và lịch S16
không in `JOB STEP`. Đưa vào đây là thêm một bộ đọc thứ hai. Ba kết quả hàng ấy phải tách: hàng đợi rỗng · thử mà hỏng hết · mất phiên
hay bị chặn. Lượt S16 ngày 06/12 và 22/12 là loại thứ hai (0 thu, 4 hỏng, mã thoát 0), nên không được làm nguồn trông tươi.

## 6. Lời giao cho làn thu (soạn sẵn để LL chuyển sau khi vòng này gộp)

Mười một lịch của ZCode ở §2 chưa in dòng `JOB STEP`. Đề nghị ZCode bọc các bước của từng tệp bằng `job_run` hoặc `job_step` trong
`scripts/lib/job-step.sh`, giữ nguyên thứ tự và mã thoát, rồi báo chuỗi bước để làn Claude khai vào `job.mjs`. Bốn tệp bọc nằm ngoài kho phải đưa vào
kho trước. Kiểm: sau một lượt thật, `nap.mjs --phu` hết liệt lịch ấy ở nhóm chưa đo.
