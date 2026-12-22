# Review findings: pipeline-that-chia-phan (round 3)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **FORCE_COLOR trong môi trường làm phép đối chiếu tên ca báo đỏ oan cả lượt**
  Người dùng thấy gì: Nếu cửa sổ hoặc công cụ chạy bộ kiểm đang bật chế độ ép in màu, một lượt đạt thật có thể bị báo hỏng toàn bộ. Người chạy mất cả lượt dài và phải chạy lại.
  Căn cứ: Không mất dữ liệu và hiện chưa nơi nào trong dự án bật chế độ này, nhưng khi gặp thì tốn một lượt chạy rất lâu; tắt chế độ màu rồi chạy lại là qua.
  file: `pipeline/chay-that.mjs`
  severity: low
  Đề xuất: known-limits

- **E7 còn so HEAD với commit chốt, đúng khuôn đã phải sửa ở E8: lấy main về có thể làm E7 đỏ oan**
  Người dùng thấy gì: Nếu việc khác sửa hai bộ kiểm này và vào nhánh chính trước, hồ sơ này có thể bị báo hỏng dù chính nó không đổi gì. Người gộp phải xem lại và chấm thêm một lượt.
  Căn cứ: Chỉ ảnh hưởng việc chấm nội bộ trước khi gộp, không chạm người dùng hay dữ liệu, và hiện phép đo vẫn đạt.
  file: `_acceptance/pipeline-that-chia-phan/rang/e7-e8.mjs`
  severity: low
  Đề xuất: known-limits

- **Chú thích trần AC-8 ghi sai hệ số: 1.350 giây không phải 1,5 lần 842 giây**
  Người dùng thấy gì: Lời ghi cạnh giới hạn thời gian nêu sai hệ số, nên người nới giới hạn lần sau có thể tính theo con số sai.
  Căn cứ: Hành vi không đổi, không chạm dữ liệu, sửa sau rất rẻ.
  file: `pipeline/scripts/test-posts.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Thợ phụ không xoá được DB thì lượt vẫn xanh và không in dòng nào: cảnh báo «db-thu: chưa xoá được …» bị nuốt**
  Người dùng thấy gì: Nếu việc xoá bản dữ liệu tạm bị lỗi, lượt chạy vẫn báo đạt và không ai được cho biết còn bản sót. Bản sót chiếm đĩa và làm các lượt sau chạy chậm hơn cho tới khi được dọn.
  Căn cứ: Chỉ là bản chép tạm để thử, không mất hay lộ dữ liệu, và lượt chạy sau có cơ chế dọn bản bỏ lại; chỉ xảy ra khi lệnh xoá hỏng.
  file: `pipeline/chay-that.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay không theo hành vi bên ghi): docker giả của E5 trả số DB sống và đĩa trống cố định, nên hai ô biên «mở thợ» khẳng định một cảnh trái chính luật AC-5**
  Người dùng thấy gì: Bộ kiểm không phát hiện được nếu sau này bộ chạy mở quá số bản dữ liệu tạm cho phép hoặc mở khi đĩa không đủ. Lỗi loại đó chỉ lộ khi chạy thật.
  Căn cứ: Là khoảng hở của phép kiểm, chưa thấy lỗi ở bản đang dùng, không chạm dữ liệu người dùng và bổ sung sau được.
  file: `scripts/pipeline-that-chia.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): E6 hứa «đủ ca» nhưng chỉ kiểm vắng ba chuỗi và pass bằng tests, không đối chiếu danh sách ca**
  Người dùng thấy gì: Phép soát bằng chứng đo thật vẫn báo đạt nếu bản ghi bị thiếu một nhóm bài kiểm. Người ký không thể chỉ dựa vào nó để tin là đã chạy đủ.
  Căn cứ: Bộ chạy tự đối chiếu tên từng bài kiểm khi chạy, khoảng hở chỉ ở bước soát lại bằng chứng và đã được ghi là giới hạn.
  file: `_acceptance/pipeline-that-chia-phan/rang/e6.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): «0 DB của lượt còn lại» của E6 xanh cả khi không nhận ra DB nào của lượt**
  Người dùng thấy gì: Phép soát có thể kết luận không còn bản dữ liệu tạm nào sót lại ngay cả khi nó không nhận ra được bản nào của lượt đo.
  Căn cứ: Chỉ là bằng chứng nội bộ kém chắc, không mất hay lộ dữ liệu, đã được ghi là giới hạn.
  file: `_acceptance/pipeline-that-chia-phan/rang/e6.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm): ma trận E4 «vai × DATABASE_URL» khai 3 × 4 ô nhưng chỉ có 6 ô, và «ô một thợ» chỉ đo một ô**
  Người dùng thấy gì: Một số cách ghép loại máy với nơi chứa dữ liệu thử chưa được kiểm đầy đủ, nên nếu bộ chạy mở thêm bản dữ liệu ở chỗ không được phép thì có thể không ai bắt được.
  Căn cứ: Chưa thấy hành vi sai, là khoảng hở của phép kiểm đã ghi nhận và bổ sung sau rẻ.
  file: `scripts/pipeline-that-chia.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (không ghim thông điệp): các ô «bớt thợ» của E5 chỉ đếm dòng, không kiểm lý do**
  Người dùng thấy gì: Nếu sau này bộ chạy giảm số phần chạy song song vì một nguyên nhân khác, bộ kiểm vẫn báo đạt và người đọc có thể không được cảnh báo đúng.
  Căn cứ: Hậu quả chỉ là chạy chậm hơn, không bỏ bài kiểm nào và không chạm dữ liệu.
  file: `scripts/pipeline-that-chia.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (chuỗi có mặt thay cho quan hệ): «khe khác đang chạy lượt chấm» của E6 chỉ là một chuỗi không rỗng lúc khởi**
  Người dùng thấy gì: Phép soát không chứng minh được rằng lúc đo thời gian máy thật sự đang có việc khác chạy cùng. Con số thời gian có thể lạc quan hơn thực tế.
  Căn cứ: Bản ghi theo từng phút vẫn còn để người xem đối chiếu, chỉ phần soát tự động yếu, không chạm dữ liệu.
  file: `_acceptance/pipeline-that-chia-phan/rang/e6.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên nhiều ca, chỉ có một điểm): E7 khai chiều đỏ «bản sao còn 1.800.000» và «HEAD khác commit chốt» nhưng không chạy**
  Người dùng thấy gì: Hai trong ba tình huống mà phép kiểm giới hạn thời gian hứa sẽ bắt được chưa từng được thử, nên chưa chắc nó báo hỏng khi cần.
  Căn cứ: Giới hạn thời gian hiện đúng như đã duyệt, khoảng hở chỉ ở phép kiểm và đã được ghi nhận.
  file: `_acceptance/pipeline-that-chia-phan/rang/e7-e8.mjs`
  severity: low
  Đề xuất: known-limits

## Chi tiết kỹ thuật (theo đúng thứ tự các mục trên)

1. `pipeline/chay-that.mjs:169` · low · nguồn: conventions. `doiChieu` và `demTong` bóc đầu ra `node --test` bằng mẫu neo đầu dòng, còn env tiến trình con chuyển nguyên từ `process.env`. Thử trên ca giả (vai may-thu): có `FORCE_COLOR=1` thì ca đạt vẫn bị báo «ca không có kết quả» và lượt đỏ. Đường nhiều thợ chưa chạy thử. Hướng sửa: ép `FORCE_COLOR=0`, xoá biến, hoặc gạt mã ANSI trước khi bóc.

2. `_acceptance/pipeline-that-chia-phan/rang/e7-e8.mjs:52` · low · nguồn: conventions. `loiE7` vẫn chạy `git diff --quiet moc.chot HEAD` trên hai tệp test khi nhánh chưa vào main; E8 đã đổi sang so với merge-base (d-20261222T101854Z-21). `tuKiem` không có đối chứng «nhánh lấy main» cho E7. E7 hiện vẫn xanh. Sửa thì phải đổi cả lời `expected` của E7.

3. `pipeline/scripts/test-posts.test.mjs:324` · low · nguồn: conventions. Chú thích ghi 1.350 s bằng 1,5 lần 842 s; thực tế khoảng 1,6 lần (1,5 là tỉ lệ so với trần cũ 900 s). Design doc ghi đúng 1,6. Trần 1.350.000 ms đúng như AC-7.

4. `pipeline/chay-that.mjs:321` · medium · nguồn: bugs. Đầu ra của `db-thu.sh` thợ phụ chỉ được gom vào `out` và chỉ đọc khi dựng DB hỏng; kết quả `Promise.race` 60 giây không được xét. `dropdb` hỏng chỉ `echo` trong `db/db-thu.sh` (dòng 230), mã thoát không đổi. Dựng lại với docker giả: lượt xanh, không chữ nào về DB sót. Bản sót chiếm một suất trong trần 4 DB. Hướng sửa: in lại các dòng `db-thu:` sau lúc sẵn sàng, in tên DB chưa xác nhận đã xoá khi hết 60 giây, thêm ca E2 với `dropdb` hỏng.

5. `scripts/pipeline-that-chia.test.mjs:625` · medium · nguồn: measurement. `dockerGia` trả số DB sống và đĩa trống cố định, dù `xetCho` được gọi lại trước mỗi thợ phụ. Ô «3 DB đang sống → mở thợ» đòi ba thợ (thành 5 DB, trần 4); ô «đĩa còn đúng một bản cộng 25 GB» cũng đòi ba thợ. Cả hai xanh, nên E5 không bắt được lỗi bộ đếm không thấy DB vừa dựng. Chưa có trong so-gioi-han.tsv.

6. `_acceptance/pipeline-that-chia-phan/rang/e6.mjs:31` · medium · nguồn: measurement. Xoá trọn khối đơn vị 13/15 trên bản chép của `evidence/m5-ba-tho.txt` và chỉnh số tổng từ 37 xuống 30 thì E6 vẫn xanh. Trùng so-gioi-han.tsv #may-1.

7. `_acceptance/pipeline-that-chia-phan/rang/e6.mjs:48` · medium · nguồn: measurement. Để trống dòng `db_cua_luot` trên bản chép bằng chứng thì E6 vẫn xanh; không có đối chứng dương đã đếm đúng ba DB. Trùng so-gioi-han.tsv #may-7.

8. `scripts/pipeline-that-chia.test.mjs:531` · medium · nguồn: measurement. `MA_TRAN` có 7 dòng cho ma trận khai 12 ô; `loiMotTho` chỉ đo `VAI=may-thu` với DB lượt. Các ô may-phat-trien với DB CI, DB hồ sơ khác, không đặt chỉ đo bằng `--so-tho`. Trùng so-gioi-han.tsv #may-2.

9. `scripts/pipeline-that-chia.test.mjs:634` · low · nguồn: measurement. Ba ô bớt thợ chỉ `assert.equal(bot.length, 1)`, không ghim lý do. Trùng so-gioi-han.tsv #may-3.

10. `_acceptance/pipeline-that-chia-phan/rang/e6.mjs:30` · low · nguồn: measurement. Chỉ kiểm `khe_khac_db` không rỗng; thay bằng tên DB không xuất hiện ở dòng `tai_phut` nào thì E6 vẫn xanh. Trùng so-gioi-han.tsv #may-8.

11. `_acceptance/pipeline-that-chia-phan/rang/e7-e8.mjs:94` · low · nguồn: measurement. `tuKiem("E7")` chỉ dựng một bản hỏng và một đối chứng đã gộp; không có kho giả giữ trần cũ hay HEAD đi tiếp sau `chot`. Trùng so-gioi-han.tsv #may-9.

⚠ Cụm ngoài vùng phủ: 6/11 lỗi rơi vào file không bộ đo nào phủ (_acceptance/pipeline-that-chia-phan/rang/e7-e8.mjs, pipeline/scripts/test-posts.test.mjs, _acceptance/pipeline-that-chia-phan/rang/e6.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
