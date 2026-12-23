# Review findings: thuoc-tt1-theo-chu-giu-cho (round 1)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Đổi phần chiếu của 460 làm vỡ ca E2 của thước BT22 (thuoc-vong-phut): cả ba chỗ vá chuỗi không còn khớp**
  Người dùng thấy gì: Phép kiểm đã ký của một thước khác (đo từng phút của đường đi tin) sẽ không còn chạy đúng sau thay đổi này, mà kiểm tra tự động không báo. Người vận hành có thể tưởng thước ấy vẫn đang được canh.
  Căn cứ: Không mất hay lộ dữ liệu và người dùng cổng không thấy gì, nhưng một phép canh đã ký bị hỏng âm thầm nên cần một việc sửa riêng sớm; sửa rẻ.
  file: `pipeline/sql/460_thuoc-do-tre.sql`
  severity: high
  Đề xuất: new-contract

- **461 vẫn khai m2 «= san_sang của 460» và tính theo dữ kiện đầu tiên, nay lệch với mốc mới của 460 ở tin S03 có dải**
  Người dùng thấy gì: Hai thước đo độ trễ có thể cho hai mốc «tin đã đủ thông tin» khác nhau với tin chưa có diện tích mà chỉ có khoảng diện tích. Người đọc số dễ so nhầm hai con số không cùng định nghĩa.
  Căn cứ: Chỉ ảnh hưởng số đo nội bộ, không chạm tin trên cổng; việc chọn một định nghĩa chung cho hai thước là quyết định của một việc riêng.
  file: `pipeline/sql/461_thuoc-vong-phut.sql`
  severity: medium
  Đề xuất: new-contract

- **Phép đo E7 thoát 1 (nghĩa là «đỏ») thay vì 2 khi không đo được ở phần 2 và 3**
  Người dùng thấy gì: Khi máy không đo được (ví dụ không nối được kho dữ liệu), phép kiểm có thể báo như thể số đo sai. Người chạy phải đọc dòng lỗi mới phân biệt được.
  Căn cứ: Hậu quả nhẹ, chỉ người vận hành gặp, lỗi vẫn hiện ra chứ không bị giấu và chạy lại được; không mất dữ liệu.
  file: `scripts/thuoc-dang-den-invest-that.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): ba luật dải dtsr-* của 460 chỉ được thử một luật, dtsr-toa**
  Người dùng thấy gì: Nếu sau này thước bỏ sót một trong hai kiểu khoảng diện tích ít được thử, số độ trễ có thể thấp hơn thật mà các phép kiểm thử vẫn xanh.
  Căn cứ: Hiện số đo chưa sai, rủi ro chỉ đến khi có người đổi luật; phép đo trên dữ liệu thật bắt được một phần và bổ sung sau thì rẻ.
  file: `scripts/thuoc-dang-den-invest.db.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): dải diện tích chèn bằng INSERT gõ tay, không đi qua ghiDai**
  Người dùng thấy gì: Nếu cách hệ thống ghi khoảng diện tích đổi đi, phép kiểm thử vẫn kiểm theo kiểu cũ và có thể không báo rằng thước đã đo lệch.
  Căn cứ: Chưa có gì sai lúc này, chỉ là phép canh yếu hơn khi có thay đổi về sau; phép đo trên dữ liệu thật che được một phần.
  file: `scripts/thuoc-dang-den-invest.db.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): E4 soi chuỗi của bước test GitHub nhưng không chạy lệnh ấy, bỏ bộ lọc ca qua NODE_OPTIONS**
  Người dùng thấy gì: Nếu về sau có người đưa một ca kiểm của thước vào danh sách bỏ qua trên kiểm tra tự động, phép nghiệm thu này vẫn báo là đủ.
  Căn cứ: Hiện không ca nào bị bỏ qua và trước khi gộp đã phải đọc nhật ký lượt kiểm thật; người dùng không bị ảnh hưởng.
  file: `_acceptance/thuoc-tt1-theo-chu-giu-cho/rang/noi-chay.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (thiếu đối chứng bắt buộc): chiều đỏ của E7 tự bỏ qua mà phép đo vẫn in ĐẠT**
  Người dùng thấy gì: Ở một số kỳ dữ liệu, phép kiểm vẫn báo đạt dù chưa chứng minh được rằng nó sẽ báo hỏng khi mốc thời gian tính sai.
  Căn cứ: Chỉ làm yếu bằng chứng ở một số kỳ, không làm sai số đang in, không mất dữ liệu; việc bỏ qua có in ra cho người chạy thấy.
  file: `scripts/thuoc-dang-den-invest-that.mjs`
  severity: low
  Đề xuất: known-limits

## Chi tiết kỹ thuật của các mục trên

t1 (nguồn: conventions), `pipeline/sql/460_thuoc-do-tre.sql:60`. Diff thêm `offer_id` vào ba câu SELECT (CTE s06, s03, t) và đổi `fa.fa AS san_sang` thành CASE. Hàm `sql460TungTin()` trong `scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs` (dòng 365-379) vá đúng ba chuỗi cũ và assert mỗi chuỗi xuất hiện đúng một lần. Ở 284b1ff4d mỗi chuỗi có một lần, ở HEAD cả ba không còn lần nào. Chưa chạy ca này trên DB; kết luận từ phép đếm và đọc mã. Eval E2 của hồ sơ đã ký `_acceptance/thuoc-vong-phut` (lệnh bt22_e2) khai tệp 460 trong paths nên cũng thành stale. CI không báo vì tệp nằm ngoài glob `scripts/*.test.mjs` và tự thoát khi thiếu DB_THU_CONTAINER. Gợi ý: cập nhật `sql460TungTin()` theo phần chiếu mới, có thể bỏ hẳn ba chỗ vá.

t2 (nguồn: conventions), `pipeline/sql/461_thuoc-vong-phut.sql:15`. 460 nay lấy `greatest(fa.fa, dai.luc)` cho tin S03 thiếu m², còn 461 vẫn tính `min(f.created_at)` trên phát biểu chưa rút (dòng 37). Theo design HT86 §2, nhóm này lệch trung vị tới 7.240 phút với tin đăng 16/12. Phép so BT22 sẽ không lộ chỗ lệch nếu đồ thử không có tin mang dải. Chọn một: cho 461 theo cùng định nghĩa, hoặc ghi rõ hai thước cố ý khác nhau.

t3 (nguồn: bugs), `scripts/thuoc-dang-den-invest-that.mjs:209`. Phần 2 và 3 await ở mức tệp, khối try chỉ có finally, nên lỗi hạ tầng thành lỗi không bắt và trùng mã với chiều đỏ của `--cay-sql-cu`, `--cay-moc-cu`. Đã thử với cổng đóng. Cách sửa: bọc catch, in lý do, trả mã «không đo được».

t4 (nguồn: measurement), `scripts/thuoc-dang-den-invest.db.test.mjs:113`. CTE `moc_dai` (dòng 49 của 460) liệt kê tay `dtsr-truc`, `dtsr-toa`, `dtsr-phan-khu`; đồ thử AC-1 và AC-2 chỉ ghim `RULE.toa`, dù bên ghi đã export `TAT_CA_RULE`. Câu nền E7 chép tay cùng danh sách (`LUAT_DAI`, dòng 30).

t5 (nguồn: measurement), `scripts/thuoc-dang-den-invest.db.test.mjs:109`. `caiDai` và vòng rút rồi suy lại dùng INSERT, UPDATE gõ tay; không ca nào gọi `ghiDai` hay `dongPhatBieu` rồi đọc lại bằng 460.

t6 (nguồn: measurement), `_acceptance/thuoc-tt1-theo-chu-giu-cho/rang/noi-chay.mjs:34`. E4 chỉ soi chuỗi lệnh của bước test rồi tự spawn `node --test`, không mang `NODE_OPTIONS` sinh từ `scripts/ci-bo-qua.json`. Hai tệp `ci-bo-qua.json` và `lib/ci-can-du-lieu.mjs` cũng không nằm trong paths của E4; env cấp workflow không được xét.

t7 (nguồn: measurement), `scripts/thuoc-dang-den-invest-that.mjs:192`. `chieuDo` chỉ in «không phân biệt được ở kỳ này» rồi return khi không ngày S03 nào thoả `phanBiet`; lệnh tt1_e9 chạy không cờ nên hai chế độ `--cay-*` không được chạy riêng.

⚠ Cụm ngoài vùng phủ: 2/7 lỗi rơi vào file không bộ đo nào phủ (pipeline/sql/461_thuoc-vong-phut.sql, _acceptance/thuoc-tt1-theo-chu-giu-cho/rang/noi-chay.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
