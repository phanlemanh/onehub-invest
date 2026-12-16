# Review findings: thuoc-vong-phut (round 2)

## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **E9 (eval mang long_running cho suite pipeline_that) không khai paths, nên hồ sơ sẽ bị tính là cũ khi có bất kỳ tệp nào đổi**
  Người dùng thấy gì: Mỗi lần lấy lại bản chính, bằng chứng của bước chấm dài này có thể bị coi là cũ và phải chạy lại hơn một giờ. Số đo của lệnh vẫn đúng, chỉ tốn thêm thời gian chấm.
  Căn cứ: Chỉ làm tốn thêm máy và thời gian chấm lại, không làm mất hay sai dữ liệu của người dùng, và sửa sau rất rẻ.
  file: `_acceptance/thuoc-vong-phut/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **that.mjs (E8) báo lệnh đo chạy quá 300 s là «không đo được» (thoát 2) thay vì đỏ «chậm»**
  Người dùng thấy gì: Nếu lệnh đo sau này chậm lại, phép chấm sẽ báo là chưa đo được ở máy này chứ không báo đỏ vì chậm. Người dùng vẫn thấy việc chấm bị chặn nên không lọt lỗi, chỉ khó đoán nguyên nhân.
  Căn cứ: Hậu quả chỉ là nhãn lý do kém rõ trong lúc chấm, không ảnh hưởng người dùng cuối, và người chấm tự suy ra được từ nhật ký.
  file: `scripts/thuoc-vong-phut/that.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm tính đứng một mình, không ghim thông điệp): ba ca CLI lỗi của E6 vẫn xanh dù nhánh mình muốn đo không chạy**
  Người dùng thấy gì: Bài thử các ca lỗi chỉ xác nhận lệnh dừng với mã lỗi, chưa xác nhận lý do in ra đúng. Một lỗi đọc nhật ký sau này có thể báo sai lý do mà vẫn không bị bắt.
  Căn cứ: Lệnh hiện vẫn dừng đúng ở các ca lỗi nên người dùng không nhận số sai, chỉ có nguy cơ lời báo lỗi lệch về sau.
  file: `scripts/thuoc-vong-phut/thuoc-vong-phut.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 (đo bản dựng lại trong test thay vì đầu ra thật): ca «--json cùng mã thoát» của E6 không chạy CLI --json**
  Người dùng thấy gì: Bài thử chưa chạy thật chế độ in dạng máy đọc, nên nếu chế độ này sau này in sai khuôn thì bài thử này không báo. Hiện chưa có bằng chứng nó sai.
  Căn cứ: Không có hại thật với người dùng hiện tại, chỉ là một lớp bảo vệ còn mỏng và có thể bù ở một phép kiểm khác.
  file: `scripts/thuoc-vong-phut/thuoc-vong-phut.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc, suy biến): ma trận phân vị E4 không phân biệt được «mốc kẹp liền trước»**
  Người dùng thấy gì: Bài thử chưa phân biệt được việc tính tuổi tin chưa tới từ mốc liền trước hay từ mốc khác. Nếu cách tính bị lệch, số «chưa tới» in ra có thể sai mà bài thử không bắt.
  Căn cứ: Chỉ ảnh hưởng con số tuổi của phần tin chưa tới trong một lệnh đo nội bộ, người dùng cuối không thấy, và dựng lại dữ liệu thử rẻ.
  file: `scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên ma trận viết trước nhưng thiếu ô): ma trận mốc model đọc E2 thiếu ca «phát biểu chỉ trước nhãn × chưa có lượt transform sau nhãn»**
  Người dùng thấy gì: Một tình huống hiếm, tin có phát biểu của model trước nhãn nhưng chưa có lượt xử lý nào sau nhãn, chưa được thử. Nếu lệnh xử lý sai, tin ấy có thể bị tính là đã đọc.
  Căn cứ: Ca rất hiếm, chỉ lệch một nhóm đếm trong số đo nội bộ, và thêm ca thử sau rất rẻ.
  file: `scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): E7 «không lời nối cloud nào» chỉ suy từ tệp log không đổi**
  Người dùng thấy gì: Bài thử chưa ghi nhận trực tiếp việc lệnh có thử nối ra ngoài hay không, chỉ suy từ việc nhật ký không đổi. Một lần nối thất bại bị nuốt lỗi thì không bị bắt.
  Căn cứ: Dữ liệu không rời máy trong các ca đã thử và lệnh chỉ đọc, nên rủi ro thực tế thấp; chỉ là bằng chứng chưa chặt.
  file: `scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs`
  severity: low
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
