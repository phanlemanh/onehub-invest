## Trong hợp đồng

- **Hình dạng 3 — VH1C-AC-2 chỉ đếm «có 1 việc đóng», không đo việc đóng xảy ra ở lượt lành thứ hai**
  file: `scripts/canh-bao-day.test.mjs:592`
  severity: medium
  AC: AC-2
  source: measurement
  detail: AC-2 hứa: khoá phải lành hai lượt liền thì issue khoa-luot-hong mới đóng. Test chạy cả r3 và r4 rồi mới đếm một lần (dòng 592). Không có assert «sau r3 còn 0 việc đóng». Nếu issue bị đóng sớm ngay ở r3 thì số đếm vẫn là 1 và test vẫn xanh. Mã mới trong chayLuot gieo hoiLien: 0 chính là chỗ giữ luật này. Đã thử trên bản sao: đổi thành hoiLien: 1 thì cả hai ca VH1C-AC-2 vẫn xanh (pass 2, fail 0).
  rationale: AC-2 đòi issue chỉ đóng sau hai lượt lành liền, mà test vẫn xanh khi issue đóng sớm ở lượt đầu nên chưa chứng minh được AC.

- **Hình dạng 4 — VH1C-AC-5 (b) chỉ chặn «không quá một lượt giữ», không kiểm rằng lượt C đã thật sự chạy**
  file: `scripts/canh-bao-day.test.mjs:682`
  severity: medium
  AC: AC-5
  source: measurement
  detail: Ca ba bên chỉ có ý nghĩa khi móc trongChiem được gọi và C đã gọi layKhoa trong lúc A đang chiếm. Test lọc [A, B, C].filter((k) => k?.giu), nên C = undefined bị bỏ qua mà không báo. Hai assert giu.length <= 1 và === 1 đều đạt chỉ nhờ B. Không có đối chứng dương như assert.equal(C?.ly_do, 'dang-chay'). Đã thử trên bản sao: xoá dòng o.trongChiem?.() trong khoa-luot.mjs thì ca (b) vẫn xanh (pass 1, fail 0). Khi đó nó chỉ lặp lại ca hai bên (a) mà vẫn mang tên ba bên.
  rationale: AC-5(b) đòi xen kẽ ba bên có lượt C thật sự mở khoá, mà test xanh kể cả khi C không chạy nên chưa chứng minh được ca này.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Trạng thái đọc được nhưng không ghi được: lời nhắc 24 giờ bị gửi lại ở mọi lượt**
  Người dùng thấy gì: Khi máy không lưu được sổ trạng thái, cùng một lời nhắc có thể bị gửi lặp ở mọi lượt 5 phút, tối đa khoảng 288 tin một ngày cho mỗi điều kiện, làm ngập kênh cảnh báo.
  Căn cứ: Gây phiền chứ không làm mất cảnh báo và chỉ xảy ra khi thư mục trạng thái hỏng, mà lỗi đó đã được báo riêng; sửa sau rẻ.
  file: `scripts/canh-bao-day.mjs`
  severity: medium
  Đề xuất: known-limits

- **Khi trạng thái không ghi được, khoa-luot-hong không bao giờ được nhắc lại**
  Người dùng thấy gì: Nếu cơ chế khoá hỏng kéo dài nhiều ngày, người trực chỉ nhận một tin lúc đầu rồi không được nhắc lại.
  Căn cứ: Mức nhẹ vì lỗi đã được báo một lần và issue vẫn nằm mở; người dùng thấy được khi xem danh sách issue.
  file: `scripts/canh-bao-day.mjs`
  severity: low
  Đề xuất: known-limits

- **Khoá chiếm .chiem cũ bị xoá mù, trái cam kết ghi ở đầu tệp**
  Người dùng thấy gì: Trong tình huống rất hiếm với bốn lượt chạy sát nhau, hai lượt có thể cùng gửi một cảnh báo, nên người trực nhận tin trùng.
  Căn cứ: Hậu quả chỉ là tin trùng và gần như không xảy ra với lịch 5 phút; chi phí sửa vượt xa lợi ích.
  file: `scripts/lib/canh-bao/khoa-luot.mjs`
  severity: low
  Đề xuất: wont-fix

- **Không ghi được trạng thái thì tin «nhắc» bị gửi lại mỗi 5 phút**
  Người dùng thấy gì: Khi sổ trạng thái không ghi được, tin nhắc và tin đóng của điều kiện cũ có thể lặp lại mỗi lượt, gây ngập kênh cảnh báo.
  Căn cứ: Chỉ gây phiền, không làm mất cảnh báo, và lỗi gốc đã được báo riêng; sửa sau rẻ.
  file: `scripts/canh-bao-day.mjs`
  severity: medium
  Đề xuất: known-limits

- **Không ghi được trạng thái thì khoa-luot-hong không bao giờ được nhắc**
  Người dùng thấy gì: Khi khoá hỏng và sổ không lưu được, chỉ có một tin đầu rồi im lặng dù lỗi kéo dài nhiều ngày.
  Căn cứ: Lỗi đã được báo một lần và issue còn mở; hậu quả nhẹ, người dùng tự thấy được và sửa sau rẻ.
  file: `scripts/canh-bao-day.mjs`
  severity: medium
  Đề xuất: known-limits

- **Tệp .chiem cũ không xoá được thì mọi lượt nhường mãi, thoát 0**
  Người dùng thấy gì: Trong ca hiếm là một lượt chết đúng lúc đang giữ khoá rồi thư mục mất quyền ghi, bộ cảnh báo sẽ im lặng mãi và không báo lỗi.
  Căn cứ: Hậu quả nặng hơn là câm, nhưng cần hai sự cố hiếm chồng nhau; người dùng chỉ gỡ được bằng cách xoá tệp khoá tay.
  file: `scripts/lib/canh-bao/khoa-luot.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
