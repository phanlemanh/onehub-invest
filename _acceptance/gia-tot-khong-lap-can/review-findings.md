# Review findings: gia-tot-khong-lap-can (round 1)

## Trong hợp đồng

- **Dấu loại «hướng» không nhận «Đông - Nam», «Đông-Nam», «Tây/Bắc», nên hai tin trái hướng vẫn bị gộp một căn (trái AC-2)** — `pipeline/lib/nhom-cung-can.mjs:48` · medium · AC: AC-2
  Lớp ký tự của huongTrongChu cố ý cho phép `-`, `/`, `|`, `:` ([a-z \-/|:]{2,24}). Nhưng bảng HUONG chỉ khớp `dong\s*nam`, `tay\s*bac`…, nên hướng viết có gạch nối hay gạch chéo ra tập rỗng. Tập rỗng được coi là «thiếu trường» nên dấu loại không chặn, và không có cảnh báo nào.  Đã chạy thử trên hàm thật với hai tin bịa cùng dự án, loại nhà, phòng ngủ, giá, m², chữ bài giống nhau, chỉ khác hướng: - «Đông Nam» và «Tây Bắc»: traiNhau = ['huong'], không gộp (đúng). - «Đông - Nam» và «Tây - Bắc»: huong = [] ở cả hai, cungCan = 'chu', gomCungCan trả {a→a, b→a}, tức bị gộp. - «Đông-Nam»/«Tây-Bắc» và «Đông/Nam»/«Tây/Bắc»: cũng bị gộp.  Hậu quả: hai căn khác hướng (thường do một môi giới dùng chung mẫu bài) thành một dòng trên Căn giá tốt. Trường hợp này chỉ được cứu khi cột direction_faces của cả hai tin đã có giá trị. AC-2 ghi hai tin trái hướng nhà ghi trong chữ thì không bao giờ chung nhóm.  Phép kiểm «viết riêng» của E3 (probes/kiem-nhom.mjs, huongRieng) dùng `dong ?nam|tay ?bac` nên có cùng điểm mù, và sẽ báo 0 cặp trái. Test GT19-AC-2 chỉ thử dạng cách bằng dấu trắng. Cách sửa: cho phép dấu tách giữa hai chữ, ví dụ `dong[\s\-/]*nam`, ở cả hai chỗ và thêm ca thử. Sửa tệp luật sẽ đổi dauLuat, nên E4 đòi đọc tay lại.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Nhãn UI mới «Người rao» không có mục trong CONTEXT.md, trong khi khái niệm ấy đã có nhãn chuẩn «Người bán»**
  Người dùng thấy gì: Trên màn Căn giá tốt, cùng một người có lúc được gọi là «người rao», lúc là «người đăng», còn chỗ khác trong sản phẩm gọi là «người bán». Người dùng có thể phải dừng lại để hiểu đó là một.
  Căn cứ: Chỉ là chuyện gọi tên trên màn nội bộ, không sai số liệu, không lộ hay mất dữ liệu, và bổ sung sau rất rẻ.
  file: `app/src/components/ops/deal-cung-can.tsx`
  severity: low
  Đề xuất: known-limits

- **huongTrongChu cắt cứng 24 ký tự và nuốt từ khoá kế tiếp, làm mất hướng thứ hai và tách nhầm cùng một căn**
  Người dùng thấy gì: Khi bài đăng ghi liền cả hướng nhà và hướng ban công, máy có thể đọc sót một hướng và để cùng một căn hiện thành hai dòng.
  Căn cứ: Hậu quả nhẹ vì chỉ còn lặp dòng như hiện nay, không gộp nhầm căn và không mất tin, nên ghi là hạn chế đã biết.
  file: `pipeline/lib/nhom-cung-can.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): E3 báo «0 cặp trái nhau» ở 12 dấu nhưng chỉ dấu mã căn có đối chứng dương**
  Người dùng thấy gì: Con số «không có cặp tin nào trái nhau trong một nhóm» mới được chứng minh chắc chắn cho mã căn. Với toà, tầng, hướng, giá và các dấu khác, một nhóm gộp nhầm có thể không bị phép đo phát hiện.
  Căn cứ: Người dùng không bị ảnh hưởng trực tiếp và còn bước đọc tay các nhóm trước khi áp, nhưng người ký nên biết con số này yếu hơn vẻ ngoài.
  file: `_acceptance/gia-tot-khong-lap-can/probes/kiem-nhom.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): «từng ô lọc» chỉ đo một giá trị của ô Hướng**
  Người dùng thấy gì: Số đếm cạnh các lựa chọn lọc mới được thử ở ô Hướng. Nếu ô tầm nhìn, nội thất hay giấy tờ đếm một căn thành nhiều, sẽ không có phép thử nào báo.
  Căn cứ: Chưa thấy sai thật, hậu quả nếu có chỉ là số cạnh ô lọc lệch trên màn nội bộ, và thêm phép thử sau là rẻ.
  file: `app/tests/deals-nhom-cung-can.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): ca «tin S06 để trống» luôn đúng vì tin S06 của fixture không có dấu nhận nào**
  Người dùng thấy gì: Không có phép thử nào thật sự chặn việc tin từ nguồn khác bị gom chung vào nhóm. Nếu sau này ai đó nới phần gom, lỗi có thể lọt mà không ai được báo.
  Căn cứ: Hiện hành vi vẫn đúng, người dùng chưa gặp gì, và bổ sung phép thử sau là rẻ.
  file: `pipeline/scripts/xep-hang-nhom-cung-can.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): «mọi câu của màn chạy được» dùng danh sách tay, thiếu biến thể mà máy thu thật chạy**
  Người dùng thấy gì: Phép kiểm trên dữ liệu thật không chạy phần dành cho các tin «Giá tốt · suy ra» và phần đọc khi mở một tin. Nếu chỗ đó hỏng, người dùng có thể gặp lỗi khi mở màn mà phép kiểm vẫn báo đạt.
  Căn cứ: Bộ thử của ứng dụng đã đi qua một phần đường này nên rủi ro thấp, không đụng dữ liệu, và lỗi nếu có sẽ lộ ngay khi mở màn.
  file: `_acceptance/gia-tot-khong-lap-can/probes/dem-man.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (assert có mặt, lời hứa là quan hệ): lượt đẩy cloud chỉ kiểm có khoá cột, không kiểm giá trị bằng DB**
  Người dùng thấy gì: Phép kiểm việc đưa nhóm cùng căn lên bản cloud không xác nhận giá trị gửi đi có đúng không. Nếu gửi rỗng hoặc sai, màn Ops bản cloud có thể không gom hoặc gom nhầm mà không được báo trước.
  Căn cứ: Chỉ ảnh hưởng màn nội bộ, không mất dữ liệu, có thể đối chiếu số dòng trên cloud lúc áp và đẩy lại nếu sai.
  file: `_acceptance/gia-tot-khong-lap-can/probes/day-cloud.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
