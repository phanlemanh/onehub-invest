# Review findings: s06-thu-so-hong-phai-bao (vòng 1)

## Trong hợp đồng

- **DB đứt kết nối giữa lượt làm bộ thu sập ngay: số đã thu không vào sổ chờ, lượt sau thoát 0 mà không nạp bù (trái AC-3)** — `pipeline/thu-so-s06.mjs:659` · high · AC: AC-3
  main() mở một pg.Client từ đầu lượt và để nó rảnh suốt thời gian mở trang, nhưng không gắn client.on('error'). Khi Postgres khởi động lại hay đứt kết nối lúc client đang rảnh, thư viện pg phát sự kiện 'error' không ai nghe. Node thoát 1 ngay, không qua try/finally, nên flushTruocThoat và ghiSnapshot không chạy.  Trong khi đó xuLyKetQua ghi state.json (có phone) sau mỗi tin, còn bản ghi chỉ nằm trong mảng `batch` ở bộ nhớ tới cuối lượt (lượt lịch trần 460 tin, không chạm ngưỡng flush 500). Tên bản thu chỉ vào cho-nap.json bên trong ghiSnapshot, nên lúc sập chưa có bản thu và chưa có sổ chờ. Lượt sau docViec coi các tài khoản ấy là đã có số nên không mở lại, sổ chờ rỗng nên không nạp bù, và lượt thoát 0. Số nằm ngoài DB trong khi sổ lượt chạy ghi «xong».  Đã kiểm bằng hai phép thử: 1. pg.Client thật nối máy chủ TCP giả, máy chủ cắt kết nối lúc client rảnh: tiến trình chết với «Unhandled 'error' event», mã 1. 2. main() thật với DB và trình duyệt giả, phát lỗi ấy trong lúc mở trang thứ 4: exit 1, 0 số vào DB, state có 3 số, không có cho-nap.json, không có thư mục bản thu. Lượt kế với DB lành: exit 0, chỉ nạp 2 số mới, dòng đối chiếu in «lệch 3», không nạp bù 3 số kia.  Thiếu listener là lỗi có từ trước vòng, nhưng AC-3 hứa «mọi số còn nằm chờ được nạp đủ» khi DB hỏng. itest và E3 chỉ giả lỗi bằng trigger chặn UPDATE nên không thấy dạng hỏng này. Lối bù mà dòng đối chiếu gợi ý (bu-seller-v5.mjs) đọc <kho>/state/thu-so-s06/state.json, không phải gốc cố định ~/.oneinvest/thu-so-s06 mà bộ thu đang dùng.  Hướng sửa: gắn client.on('error') để ghi nhận hỏng và để lượt đi tiếp tới ghiSnapshot, rồi nạp hỏng thì thoát 4; hoặc ghi bền bản ghi cùng lúc với state.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Test ghi bản đột biến của bộ thu thẳng vào pipeline/ thay vì thư mục tạm**
  Người dùng thấy gì: Người dùng không thấy gì khác. Nếu một lượt kiểm bị ngắt giữa chừng, người làm kỹ thuật có thể thấy một tệp rác trong kho mã và phải xoá tay.
  Căn cứ: Hậu quả nhẹ, chỉ chạm người làm kỹ thuật, không mất hay lộ dữ liệu, xoá tay được và sửa sau rẻ.
  file: `pipeline/scripts/thu-so-s06-hong.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Chú thích của maThoatLuot ghi lượt hỏng «thoát 3», mã thật thoát 7, còn 3 là mã «nghi treo» của tệp bọc**
  Người dùng thấy gì: Người dùng không bị ảnh hưởng. Người đi tìm nguyên nhân một lượt thu hỏng có thể bị một dòng ghi chú cũ dẫn sang hướng sai.
  Căn cứ: Không đổi cách hệ thống chạy và không động tới dữ liệu; ghi nhận là đủ, sửa sau rất rẻ.
  file: `pipeline/thu-so-s06.mjs`
  severity: low
  Đề xuất: known-limits

- **Khoá «itest» trong test-nua.json bị chay-nua.mjs hiểu là một nửa bộ test**
  Người dùng thấy gì: Người dùng không bị ảnh hưởng. Người làm kỹ thuật có thể hiểu nhầm danh sách một bài kiểm chạy riêng là danh sách đầy đủ.
  Căn cứ: Chỉ là chuyện sắp xếp bài kiểm nội bộ, không ảnh hưởng dữ liệu hay lượt thu, không đáng mở việc.
  file: `pipeline/test-nua.json`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 5 (quét lớp nhưng chỉ có điểm-case): nhánh trang chuyển hướng (pathOk sai) không có ca nào cho 404/410/5xx trơn**
  Người dùng thấy gì: Hiện chưa gây hại. Nếu sau này ai đó làm hỏng phần nhận ra tin bị chuyển sang trang lỗi, lượt thu có thể lại báo xong mà không bài kiểm nào phát hiện.
  Căn cứ: Đây là khoảng trống của bài kiểm chứ chưa phải lỗi đang xảy ra, bổ sung sau rẻ.
  file: `pipeline/scripts/thu-so-s06-hong.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm-tính-một-mình): «chạy lại không thêm dòng» không hề nạp lần nữa**
  Người dùng thấy gì: Chưa thấy dữ liệu nào sai. Lời hứa nạp lại không sinh dòng trùng chưa được kiểm thật, nên nếu có trùng thì không bài kiểm nào báo.
  Căn cứ: Chưa có bằng chứng dữ liệu bị trùng; là điểm yếu của bài kiểm, bổ sung sau rẻ, nhưng người ký nên biết vế này chưa được chứng minh.
  file: `pipeline/scripts/thu-so-s06-hong.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (chiều đỏ không ghim thông điệp): bản phá «chỉ nạp bản cuối» đỏ vì lý do khác với lời khai**
  Người dùng thấy gì: Người dùng không thấy gì khác. Bằng chứng rằng nhiều lượt nạp hỏng dồn lại đều được nạp bù yếu hơn lời khai.
  Căn cứ: Không cho thấy sản phẩm chạy sai, chỉ là phép thử ngược chưa đúng lý do; siết sau rẻ.
  file: `_acceptance/s06-thu-so-hong-phai-bao/probes/nap-bu.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): nhịp nghỉ chỉ đo bằng chữ của dòng khai `jitter`, không đo bộ thu có nghỉ**
  Người dùng thấy gì: Hiện nhịp nghỉ không đổi theo như finding mô tả. Nếu sau này quãng nghỉ giữa hai tin bị bỏ, không phép kiểm nào báo và nguồn dễ chặn hơn.
  Căn cứ: Chưa có hành vi sai, là khoảng trống của phép đo; bổ sung sau rẻ, song đáng theo dõi vì liên quan việc bị nguồn chặn.
  file: `_acceptance/s06-thu-so-hong-phai-bao/probes/pham-vi.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): «trang tin thật đã gỡ nút» là ba thẻ HTML tự gõ**
  Người dùng thấy gì: Chưa rõ một trang thật mất nút có được tính là hỏng hay bị xếp nhầm thành tin đã hết. Nếu xếp nhầm, lượt thu vẫn báo xong dù nguồn đã đổi giao diện.
  Căn cứ: Rủi ro chưa được chứng minh; có thể đối chiếu bằng các số đếm mới sau khi chạy thật rồi mới quyết có cần sửa.
  file: `_acceptance/s06-thu-so-hong-phai-bao/probes/lich.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm-tính-một-mình): mã thoát nạp hỏng chỉ đòi «khác 0 khác 2», main() ném lỗi cũng đạt**
  Người dùng thấy gì: Người dùng không thấy gì khác. Bài kiểm có thể chấp nhận cả trường hợp lượt thu sập giữa chừng như một lượt báo hỏng bình thường.
  Căn cứ: Chỉ là độ chặt của bài kiểm, chưa có hành vi sai, siết sau rẻ.
  file: `pipeline/scripts/thu-so-s06-hong.itest.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (chiều đỏ không ghim thông điệp): E4 nhận bất kỳ dòng «not ok» nào làm bằng chứng cho dấu dừng ngày**
  Người dùng thấy gì: Người dùng không bị ảnh hưởng. Bằng chứng rằng bộ kiểm cũ canh được việc dừng thu trong ngày kém rõ ràng hơn lời khai.
  Căn cứ: Chỉ ảnh hưởng độ rõ của một phép thử ngược dùng cho vòng này, không chạm dữ liệu hay cách chạy, sửa thêm ít giá trị.
  file: `_acceptance/s06-thu-so-hong-phai-bao/probes/test-truoc-vong.sh`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
