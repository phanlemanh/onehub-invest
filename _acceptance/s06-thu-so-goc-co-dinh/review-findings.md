# Review findings — s06-thu-so-goc-co-dinh, vòng 1 (S4-r1)

Soát mã bởi một tác tử chỉ đọc, ngữ cảnh mới, trên M5 (làn tay theo phán của GS 05/12). Diff 1d0c61b07..d357c1942, chạy trên
bản chép `git archive HEAD` với HOME tạm, không DATABASE_URL, không mạng. Hai tệp test chạy chung 74/74. Phá thử: bỏ
`batch.length = 0` → đúng một ca «0512-4 … ghi raw đúng MỘT lần» đỏ; gốc trả `ROOT/state` → bốn ca đỏ gồm ca tĩnh 0512-10;
`linkSync` → `renameSync` → ba ca đỏ; đảo luật giờ khi ghép → một ca đỏ.

## Trong hợp đồng — ghi nhận, không làm AC nào sai

Không có lỗi làm AC-1..AC-6 sai. Bốn điểm mức thấp, ghi để người sau biết:

1. Luật ghép theo `at` có thể bỏ số (`pipeline/gom-state-thu-so-s06.mjs:76-79`): cũ có số 01/11, mới `timeout` không số 01/12 →
   ghép lấy bên mới không số, mất cả `lan_truoc` bên thua. Số đo thật: khoá chung 0; ngưỡng dừng «khoá chung khác 0» của tờ áp
   đã chặn ca này.
2. Tham số và mã thoát của công cụ ghép (`pipeline/gom-state-thu-so-s06.mjs:183-193`): `--dich` tương đối được nhận và ghi vào
   cwd; `--dich --ghi` (thiếu giá trị) sẽ lấy `--ghi` làm tên đích (suy từ mã, chưa chạy); thư mục đích không ghi được thì
   thoát 1 kèm stack, mã 1 không có trong bảng mã; tệp đích 0644 trong thư mục 0700; nhánh xoá tệp tạm khi EEXIST không có ca.
3. Batch có thể ghi hai lần khi SIGTERM tới đúng lúc «flush cuối» đang `await ghiSnapshot(batch)` và main treo quá 25 giây
   (`pipeline/thu-so-s06.mjs:816-820`, `flushTruocThoat`); chỉ khi ghi đĩa treo. Tên thư mục bản thu theo 10 ms nên hai lần ghi
   cùng 10 ms đè nhau (lớp cũ còn sót).
4. Chỉ đặt `S06_STATE_DIR` (không đặt `S06_SNAP_ROOT`) thì bản thu vẫn về `~/.oneinvest/thu-so-s06/seller-v5`; bộ test và itest
   đặt đủ cả hai nên không rò, chạy tay một biến thì ghi vào gốc thật.

Đã soát, không lỗi: nguồn hỏng thoát 2; nguồn đổi giữa chừng thoát 4; đích đã có (kể cả xuất hiện sau bước kiểm) thoát 3; ghép
một tệp với chính nó vô hại; ghi đích qua tệp tạm + fsync + link; lỗi giữa flush cuối giữ batch cho khối finally; cách lùi của tờ
áp (lùi bước 2 cần lời riêng của Mạnh, lùi bước 4 bằng revert).

## Ngoài hợp đồng — người quyết ở Gate 2

Các mục dưới đây nằm ngoài phép đo đã duyệt ở Cổng Phạm vi — người quyết, máy không sửa. GS phán 05/12: không sửa giữa vòng,
chấm tiếp ở d357c194; bước áp do GS chặn theo ghi chú dưới từng mục.

- **Runbook §4 ghi trình tự ngược với tờ áp: kéo main trước rồi mới ghép state**
  Người dùng thấy gì: Nếu ai áp theo runbook, lượt lịch 11:30 chạy trên gốc mới với state rỗng và tự tạo `~/.oneinvest/thu-so-s06/state.json`; khi đó lượt ghép `--ghi` thoát 3 nên 15.194 mục cũ không vào được gốc mới, muốn gỡ phải xoá tệp đích — việc cần lời riêng của Mạnh.
  Căn cứ: `collector/docs/runbook-thu-so-s06.md` §4 bước 1 «Kéo main» rồi bước 2–3 chạy thử, `--ghi`; `ap.md` «Thứ tự bốn bước» ghép ở bước 2, GS kéo main ở bước 4; AC-6 chỉ soát `ap.md`. GS đã ghi sổ: bước áp CHỈ theo ap.md. Máy khuyên tách việc sửa runbook thành hàng riêng của làn ZCode.
  file: `collector/docs/runbook-thu-so-s06.md`
  severity: medium
  Đề xuất: new-contract

- **Lệnh kiểm sau 1 của tờ áp không đọc tệp đích sau lượt ghi thật**
  Người dùng thấy gì: Sau lượt ghép thật, lệnh kiểm vẫn in «RAW OK» dù tệp đích có sai số mục, vì nó chỉ so nguồn trước và sau lần chạy thử của chính nó.
  Căn cứ: `_acceptance/s06-thu-so-goc-co-dinh/probes/do.mjs:132-170` chụp sha256 nguồn, tự chạy thử, chụp lại; không mở `~/.oneinvest/thu-so-s06/state.json`. AC-3 ghi «bốn chỗ» nhưng phép đo chỉ có ba (state chính bị loại vì tăng mỗi lượt). GS ghi sổ: lúc áp GS/LL đếm thêm số mục trong tệp đích sau `--ghi`, đặt cạnh 15.288, lệch thì dừng. Máy khuyên ghi giới hạn đã biết kèm bước đếm tay đó.
  file: `_acceptance/s06-thu-so-goc-co-dinh/probes/do.mjs`
  severity: medium
  Đề xuất: known-limits

- **Gốc mới đi kèm Chrome profile trống nên lượt lịch đầu dễ gặp thử thách của nguồn**
  Người dùng thấy gì: Lượt lịch đầu sau khi kéo main có thể thoát 2 vì captcha và ghi dấu dừng ngày; nếu Chrome cũ còn sống trên cổng 9230 thì lượt thoát 1.
  Căn cứ: `pipeline/thu-so-s06.mjs:571` `duongProfile(STATE_DIR)` trỏ `~/.oneinvest/thu-so-s06/chrome-profile` mới; chú thích dòng 567 tự nói «lượt đầu sẽ đi qua thử thách của nguồn lại»; tờ áp và runbook không nhắc. Out of scope đã khai «Lượt thật trên nguồn: ngoài phạm vi». GS ghi sổ: ZV canh lượt đó. Máy khuyên ghi giới hạn đã biết.
  file: `pipeline/thu-so-s06.mjs`
  severity: medium
  Đề xuất: known-limits
