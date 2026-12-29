# Review findings: so-luot-chay-moi-job (round 1)

## Trong hợp đồng

- **`--kiem` in 100% và thoát 0 khi log đang có dòng JOB STEP mới mang tên tác vụ chưa khai** — `pipeline/so-luot-chay/kiem.mjs:44` · low · AC: AC-2
  Vòng này thêm phép dò `tenLa` (dòng ghim cuối mang tên không khai) vào napJob, vì sau khi tệp bọc đổi tên tác vụ thì dòng tên cũ vẫn còn trong log. Đường `--kiem` không có phép dò ấy: kiem() lọc bỏ mọi dòng có tên không khớp `job`, và motJob trả về `k.ma` mà không gọi tenCuoi hay tenTrongLog.  Đã chạy thử kiem() với client giả, trên log có một dòng `[cloud-sync]` đã vào sổ và hai dòng `[cloud-sync-moi]` chưa vào sổ. Kết quả: trongLog 1, trongSo 1, thieu [], ma 0, tức in «(100%)» và thoát 0. Trên cùng log ấy tenCuoi() trả `cloud-sync-moi`, nên lượt nạp thường sẽ thoát 3.  Hậu quả: hợp đồng lấy `nap.mjs --kiem` làm thước cho «mọi dòng JOB STEP của sáu lịch có trong sổ» (mục Đường đo) và «thoát 0 chỉ khi không thiếu dòng nào» (AC-2). Khi một tệp bọc đổi tên tác vụ, sổ ngừng nhận lượt mới của lịch đó mà thước vẫn báo 100%. Chỉ khi log không còn dòng tên cũ nào thì --kiem mới thoát 1. Lượt nạp định kỳ có báo mã 3, nên lỗi không mất dấu hoàn toàn.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **`paths` của E6, E8, E10, E11 (và các eval dùng tệp rút tên chung) bỏ sót tệp mà phép đo phụ thuộc, nên làn ghim lại có thể mang kết quả xanh cũ sang**
  Người dùng thấy gì: Lần sửa sau, vài phép kiểm có thể không được chạy lại mà vẫn hiện kết quả đạt cũ. Lỗi mới ở sổ lượt chạy khi ấy có thể lọt qua.
  Căn cứ: Sổ hôm nay không sai vì chuyện này và không mất dữ liệu, rủi ro chỉ đến ở lần sửa sau và sửa phần khai báo thì rẻ.
  file: `_acceptance/so-luot-chay-moi-job/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Probe E11 nuốt mã thoát của `nap.mjs --kiem` trong khối KIEM rồi vẫn in «đạt»**
  Người dùng thấy gì: Sau khi áp lên máy thu, bước kiểm có thể báo thiếu dòng mà cả khối lệnh vẫn trông như đã thành công. Người áp phải tự đọc các dòng in ra mới biết.
  Căn cứ: Không mất dữ liệu, người áp nhìn đầu ra hoặc chạy riêng lệnh kiểm là thấy, và sửa rất rẻ nên người ký có thể yêu cầu sửa trước khi áp.
  file: `_acceptance/so-luot-chay-moi-job/probes/ho-so-ap.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (khẳng định không ghim thông điệp): khối KIEM chỉ xét mã thoát, mà mã thoát ấy không mang kết quả của --kiem**
  Người dùng thấy gì: Phép nghiệm thu báo đạt cả khi bước kiểm sau khi áp thật ra thất bại. Người duyệt không nên coi chữ đạt ấy là bằng chứng sổ đã đủ dòng.
  Căn cứ: Không làm hỏng dữ liệu và người áp vẫn đọc được kết quả kiểm trên màn hình, sửa rẻ và nên gộp chung một lần với mục cùng nội dung.
  file: `_acceptance/so-luot-chay-moi-job/probes/ho-so-ap.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (chiều đỏ không ghim thông điệp): «khối AP không nạp khi bước thử hỏng» nhận mọi lỗi làm bằng chứng**
  Người dùng thấy gì: Chưa có bằng chứng chắc rằng khi bước chạy thử phát hiện dòng hỏng thì việc nạp thật bị chặn lại. Phép kiểm có thể đạt vì một lỗi khác.
  Căn cứ: Đây là độ chắc của bằng chứng chứ chưa thấy sổ sai, không mất dữ liệu và siết lại sau này rẻ.
  file: `_acceptance/so-luot-chay-moi-job/probes/ho-so-ap.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture dựng từ chính khai báo của bên đọc): ca «danh sách thật» thay mọi nhãn bằng nhãn tự chế rồi khớp với chính nó**
  Người dùng thấy gì: Nếu một lịch được khai sai tên, phép kiểm tự động không phát hiện. Người chạy lệnh đo độ phủ trên máy thu mới thấy lịch ấy bị báo là lạ.
  Căn cứ: Sai tên sẽ lộ rõ ngay lần chạy lệnh trên máy thật, không mất dữ liệu và sửa chỉ là chỉnh một dòng khai.
  file: `pipeline/scripts/so-luot-chay-moi-job-thuan.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 (đo chữ mã nguồn thay vì đầu ra): tìm chuỗi «{ MUC, CHUA_IN }» trong nap.mjs**
  Người dùng thấy gì: Một phép kiểm chỉ nhìn chữ trong chương trình nên không chắc lệnh đo độ phủ thật sự dùng đúng danh sách. Người dùng chưa gặp hậu quả nào.
  Căn cứ: Hậu quả rất nhẹ, không chạm dữ liệu, và lệnh chạy thật trên máy thu đã cho thấy ngay nó dùng danh sách nào.
  file: `pipeline/scripts/so-luot-chay-moi-job-thuan.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 4 (âm tính một mình): ma trận AC-4 không ghim trạng thái sau từng dòng như E4 tuyên**
  Người dùng thấy gì: Trạng thái của một lượt đang chạy dở có thể hiện sai mà phép kiểm không bắt được. Trạng thái cuối của lượt vẫn được kiểm.
  Căn cứ: Sai nếu có chỉ là tạm thời và tự đúng lại khi lượt xong, không mất dữ liệu, và có thể siết phép kiểm sau khi màn theo dõi được dựng.
  file: `pipeline/scripts/so-luot-chay-moi-job.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp nhưng chỉ có điểm-case): «mọi thứ tự nạp» chỉ thử 3 trong 6 hoán vị**
  Người dùng thấy gì: Phép kiểm mới thử một nửa số thứ tự nạp. Chưa thấy thứ tự nào làm số lượt bị sai.
  Căn cứ: Hậu quả nhẹ, không chạm dữ liệu, ba thứ tự đã thử gồm cả thứ tự đảo ngược nên rủi ro còn lại thấp.
  file: `pipeline/scripts/so-luot-chay-moi-job.test.mjs`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).

