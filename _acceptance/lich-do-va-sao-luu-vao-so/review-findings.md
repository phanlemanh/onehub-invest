# Review findings: lich-do-va-sao-luu-vao-so (round 1)

## Trong hợp đồng

- **do_tuoi nuốt lỗi của câu đo S09 và của nhịp S03: phép đo không chạy được mà bước vẫn mã 0, lịch thoát 0** — `scripts/do-chi-tieu-thu.sh:59` · medium · AC: AC-2
  Bước `do-tuoi` có ba phép đo, nhưng `return "$ma"` chỉ mang mã của bộ đọc JSON (`PIPESTATUS[1]`). Hai phép đo kia hỏng thì không để lại mã nào.  (1) `s09=$("${PSQL[@]}" -t -c ...)` không ai xét mã thoát. Câu này lỗi (bảng hay cột đổi tên, quyền) thì `s09` rỗng, và `if (x.code === "S09" && process.env.S09_THAT)` lặng lẽ rơi về số của thước chính. Chính chú thích trong mã nói số ấy «lệch bảng». Dòng S09 khi đó không có ghi chú nào.  (2) Không đọc được dòng «Nhịp sống S03 ... N phút» thì tệp ngày in «không đo được / 3h|ĐỎ», bước vẫn trả 0. `check-freshness.mjs` cũng không đổi mã thoát ở ca này (chú thích dòng 30). Bộ hậu xử lý lại đọc chữ ĐỎ ấy thành ô dưới sàn và báo làn S03, dù đây là lỗi đo.  Đã chạy thử tệp bọc thật trong nhà giả: docker giả trả lỗi `relation stg_s09_danh_ba does not exist` cho câu S09 và trả bình thường cho câu đếm; thước giả in «Nhịp sống S03: không đo được». Kết quả: `JOB STEP [do-chi-tieu-thu] bước do-tuoi mã 0`, tệp ngày có `S09|độ tươi vn|300h / 800h|xanh` và `S03|độ tươi thu|không đo được / 3h|ĐỎ`, tệp bọc `exit 0`.  Việc này trái với lời ở đầu tệp («Phép đo không chạy được thì ... cuối lượt thoát bằng mã hỏng đầu tiên») và AC-2. Sổ lượt chạy ghi «ok», bộ cảnh báo không báo. Cách rơi về số cũ có sẵn ở tệp bọc cũ, nhưng vòng này mới hứa mã thoát nói thật và bỏ sót hai nhánh này. Ca «không nối được DB» của test không lộ lỗi vì khi ấy `check-freshness` cũng chết và bộ đọc JSON hỏng theo.  Hướng sửa: giữ mã của câu S09 (`s09=$(...) || ma_s09=$?`) và ca `phut` rỗng, rồi trả khác 0 khi một trong hai hỏng; thêm hai cảnh vào test và `canh.tsv`.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hình dạng 3 (assert «khác 0» trong khi lời hứa là mã thoát giả BẰNG mã thật): ca «không nối được DB, hai thước thật» vẫn xanh khi thước trễ vỡ lúc nạp**
    Người dùng thấy gì: Người dùng chưa gặp gì hôm nay. Nếu sau này công cụ đo độ trễ bị hỏng vì lý do khác mất kết nối dữ liệu, bài kiểm tự động vẫn báo đạt và không báo trước.
    Căn cứ: Chỉ là bài kiểm chưa đủ chặt, không mất hay lộ dữ liệu, và khi chạy thật công cụ hỏng vẫn làm lịch bị ghi là hỏng.
    file: `scripts/do-chi-tieu-thu.test.mjs`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có sáu phần tử): soát tên nguồn thật chỉ dò S01 tới S06, trong khi AC-5 hứa không mang tên nguồn thật nào**
    Người dùng thấy gì: Phép dò tự động chỉ bắt tên của sáu nguồn đầu. Tên thật của các nguồn sau có thể lọt lên kho công khai mà máy vẫn báo sạch, phải trông vào người đọc.
    Căn cứ: Chưa thấy tên nào bị lộ và hai tệp cũ đã được đọc trọn để soát; nếu sau này lọt tên thì khó gỡ khỏi kho công khai, nên cần ghi rõ giới hạn này.
    file: `_acceptance/lich-do-va-sao-luu-vao-so/probes/soat-chu.mjs`
    severity: low
    Đề xuất: known-limits

- **Hình dạng 2 (fixture chép tay, không rút từ nguồn thật): noi-ghi.json quyết định hai luồng gộp hay tách mà không phép đo nào đối chiếu với tệp lịch**
    Người dùng thấy gì: Hôm nay lượt chạy được ghi đúng. Nếu sau này cách một lịch ghi nhật ký thay đổi, lượt chạy có thể biến mất khỏi trang Thu thập mà bài kiểm vẫn báo đạt.
    Căn cứ: Chưa có lỗi đang xảy ra, không mất hay lộ dữ liệu, và kế hoạch đo sau khi áp yêu cầu xem lượt thật của từng lịch trong sổ.
    file: `_acceptance/lich-do-va-sao-luu-vao-so/probes/vao-so.mjs`
    severity: low
    Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
