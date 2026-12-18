# Review findings: khoa-gom-hai-tang (vòng 5)

## Trong hợp đồng

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): ô AC-8 dùng trường `dangBai` với giá trị `ro_hang`/`mot_can`, nhưng không chỗ nào trong pipeline sinh ra trường này**
  file: `pipeline/scripts/gom-tin-hai-tang.test.mjs:179`
  severity: high
  AC: AC-8
  source: measurement
  detail: Ba ô AC-8 (dòng 179–181) tự gắn `bai({ dangBai: "ro_hang" })` và `bai({ dangBai: "mot_can" })` vào bài đầu vào. Bộ dựng `bai()` ở dòng 15–17 đặt sẵn khoá `dangBai` đúng tên mà `gomHaiTang` đọc ở gom-tin-hai-tang.mjs:73. Bên ghi thật thì không bao giờ tạo trường này. Grep toàn bộ pipeline/lib, transform-zalo.mjs và db/migrations: `dangBai`, `mot_can`, `ro_hang` chỉ xuất hiện ở gom-tin-hai-tang.mjs và tệp test này. Nhãn GT8 thật là `nhanBaiS03` trả `"ro"|"quang-cao"|"tim"|null`. Bước 2+3 của transform-zalo.mjs (khoảng dòng 1127–1129) bỏ các bài đó bằng `continue` trước khi `parsed.push`, nên chúng không tới được `gomHaiTang`. Vì vậy E8 («dạng khác đứng riêng», đột biến «bỏ chặn dạng bài» ở ham-gom.sh) chỉ đo một nhánh mã chạy trên dữ liệu viết tay. Không có lượt nào rút bài từ đầu ra thật của transform hay nhanBai rồi đưa vào bộ gom. Đột biến xoá hẳn nhánh `dangBai` vẫn không đổi gì trên dữ liệu thật, còn ô AC-8 thì vẫn xanh hay đỏ theo fixture. Ô E8 khai «test gọi khoá với bài có và không có silver_labels ra cùng kết quả» cũng không có test nào tương ứng.
  rationale: AC-8 đòi bài có nhãn dạng bài khác mot_can không gộp; test chỉ chạy trên trường tự đặt không có ở đầu ra thật nên AC-8 chưa được chứng minh.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Bảng đổi theo bài (TSV) được ghi ra đĩa trước khi giao dịch COMMIT, nên lượt bị ROLLBACK vẫn để lại bảng đổi**
  Người dùng thấy gì: Khi một lượt nạp bị hoàn tác, bảng đổi mã tin vẫn còn trên đĩa và có thể ghi những lần đổi chưa từng xảy ra. Người soát có thể đọc nhầm số liệu không có thật.
  Căn cứ: Chỉ ảnh hưởng tệp phụ cho người vận hành, không mất hay lộ dữ liệu, xoá tệp là gỡ được; công tắc đang tắt nên chưa ai gặp.
  file: `pipeline/transform-zalo.mjs`
  severity: low
  Đề xuất: known-limits

- **Lượt bật công tắc gọi bảng asset_nodes/registry_aliases mà không kiểm bảng có tồn tại, lệch nếp «chưa áp N thì bỏ qua» của transform**
  Người dùng thấy gì: Trên một cơ sở dữ liệu cũ thiếu bảng danh bạ, bật công tắc gom sẽ làm cả lượt nạp tin báo lỗi và dừng. Máy thu thật đã có đủ bảng nên người dùng không gặp.
  Căn cứ: Chỉ xảy ra trên bản chép cũ hoặc DB thử, lỗi hiện rõ và không làm hỏng dữ liệu; chạy lại sau khi áp đủ bảng là xong.
  file: `pipeline/lib/gom-tin-phan-khu.mjs`
  severity: low
  Đề xuất: wont-fix

- **Gộp hai tầng: tin gộp lấy diện tích, giá/m², độ tin cậy từ một bài tuỳ ý theo thứ tự post_id, có thể là bài thiếu trường**
  Người dùng thấy gì: Khi bật gom hai tầng, một tin gồm nhiều bài có thể bị trống diện tích và giá trên m² nếu bài thiếu thông tin đứng trước. Tin đó mất khỏi xếp hạng giá và chỉ số theo m².
  Căn cứ: Hậu quả thật và âm thầm với số liệu hiển thị, nhưng chỉ xuất hiện khi bật công tắc, mà công tắc hiện tắt; nên sửa trước khi bật, thành việc riêng.
  file: `pipeline/transform-zalo.mjs`
  severity: high
  Đề xuất: new-contract

- **Bảng đổi theo bài được ghi ra đĩa ngay giữa giao dịch, trước COMMIT, nên lượt ROLLBACK hoặc lượt lỗi vẫn để lại tệp**
  Người dùng thấy gì: Lượt nạp lỗi hoặc bị hoàn tác vẫn để lại bảng đổi mã tin ghi những thay đổi chưa xảy ra. Người truy vết có thể đọc phải số không có thật.
  Căn cứ: Chỉ là tệp phụ cho người vận hành, không đụng dữ liệu thật, xoá đi là xong; công tắc đang tắt.
  file: `pipeline/transform-zalo.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): bộ dựng `bai()` đặt tay mọi trường đã đọc, trái với lời khai «bài rút từ bài thật» của evals.yaml**
  Người dùng thấy gì: Phần kiểm tự động của bộ gom dùng bài dựng tay, nên lệch tên trường giữa bộ đọc và bộ ghi có thể không bị bắt. Việc kiểm trên dữ liệu thật vẫn chạy ở bước khác.
  Căn cứ: Chỉ làm lưới kiểm tự động yếu hơn lời khai, không làm sai dữ liệu người dùng; bổ sung ca kiểm sau rẻ.
  file: `pipeline/scripts/gom-tin-hai-tang.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): test AC-5 grep chuỗi SQL.tuDien thay vì chạy câu và kiểm từ điển trả về**
  Người dùng thấy gì: Một lỗi logic trong câu lấy từ điển phân khu có thể lọt qua phần kiểm nhanh. Việc kiểm trên bản chép dữ liệu thật vẫn bắt được.
  Căn cứ: Chỉ là lớp kiểm phụ yếu, còn đường kiểm chính trên dữ liệu thật; không ảnh hưởng người dùng.
  file: `pipeline/scripts/gom-tin-phan-khu.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): test GT5-A3 đọc mã nguồn mau-giu-rieng.mjs bằng regex thay vì đo payload nó sinh ra**
  Người dùng thấy gì: Phần kiểm che tên nguồn thật khi gửi mẫu cho model chỉ soát mã nguồn, chưa chạy trên nội dung thực sự gửi đi. Một sơ suất trong cách che có thể lọt.
  Căn cứ: Chưa gọi model nào cho mẫu này và hợp đồng cấm gọi trước lời Mạnh; cần đo payload thật trước khi gửi, nhưng chưa có gì rời máy.
  file: `_acceptance/khoa-gom-hai-tang/probes/gt5-quet-ten.test.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
