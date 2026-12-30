# Review findings: xuat-xu-nhan-lop-cho (round 1)

## Trong hợp đồng

- **Nộp lô ở lát có khai ô: String() biến giá trị sai kiểu thành nhãn hợp lệ thay vì từ chối thẻ** — `app/src/lib/labels-batches.ts:64` · medium · AC: AC-2
  `kiemThe` dựng ô cho lát có khai ô (`do2-tin-can`, `hai-khu-truc`, `hai-khu-ghep-b`) bằng `{ value: String(o?.value ?? "") }` trước khi gọi `luotRutGon` rồi `chuanHoaLuot`. Tệp nộp là JSON chưa kiểm kiểu, nên mảng hay object bị ép thành chuỗi và qua hết bộ kiểm.  Đã chạy lại đúng chuỗi lệnh này với lát `do2-tin-can`: `building: {value:["S1.01","S1.02"]}` và `stack: {value:{a:1}}`. `chuanHoaLuot` trả `ok: true`, với building = `s1.01,s1.02` và stack = `[object object]`.  Ở lát không khai ô, cùng mảng ấy bị chặn bằng câu «Ô này chỉ nhận một giá trị»; phép ép chuỗi làm mất phép chặn này. Hậu quả: thẻ sai vào lớp chờ và thành nhãn khi lô được chấp thuận, trái AC-2 («có một thẻ sai thì bị từ chối trọn»).  Hôm nay lỗi còn ẩn vì `LEVEL_2_CELLS` rỗng; nó có hiệu lực ngay khi một ô của các lát này được ký nấc 2. Cách sửa: giá trị khác chuỗi thì trả lỗi nêu mã thẻ và ô, không ép kiểu.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Test app mới cần agent/node_modules nhưng job `app` của CI không cài agent, nên ci-test sẽ đỏ**
  Người dùng thấy gì: Người dùng không thấy gì khác, nhưng lượt kiểm tự động trên kho sẽ báo đỏ và thay đổi này có thể chưa gộp được.
  Căn cứ: Không mất hay lộ dữ liệu và sửa rẻ, nhưng nó có thể chặn việc gộp nên người ký cần cân nhắc trước khi chấp nhận để nguyên.
  file: `app/tests/xuat-xu-nhan.test.tsx`
  severity: high
  Đề xuất: known-limits

- **nopLo không kiểm kiểu `value` ở biên tệp JSON: số thay vì chuỗi làm lệnh văng TypeError, không nêu thẻ hay ô sai**
  Người dùng thấy gì: Khi tệp lô máy nộp ghi số ở chỗ cần chữ, lô bị từ chối nhưng người nộp chỉ thấy một lỗi khó hiểu, không biết thẻ nào, ô nào sai.
  Căn cứ: Không ghi nhầm hay mất dữ liệu, chỉ tốn công dò lỗi, và hiện chưa có lô thật nào nên sửa sau vẫn kịp.
  file: `app/src/lib/labels-batches.ts`
  severity: low
  Đề xuất: known-limits

- **Giá trị kiểu số trong tệp lô làm lệnh nộp ném TypeError, không nêu thẻ hay ô sai**
  Người dùng thấy gì: Nộp một lô có ô ghi bằng số sẽ bị dừng với lỗi khó hiểu, người nộp không biết thẻ nào sai và không thấy các lỗi còn lại.
  Căn cứ: Không có dòng nào bị ghi, người nộp sửa tệp rồi nộp lại được, và hiện chưa có lô thật nào.
  file: `app/src/lib/labels-batches.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (assert có mặt thay cho quan hệ): E11 hứa «đúng số ghi trong hồ sơ» nhưng không đọc 9492, 105, 459 của mục «Số chạy thử»**
  Người dùng thấy gì: Vài con số chạy thử trong hồ sơ áp lên kho thật không được máy đối chiếu, nên nếu ghi sai thì người áp có thể so nhầm mà không ai báo.
  Căn cứ: Dữ liệu không bị ảnh hưởng bởi chính lỗ hổng này, người áp vẫn thấy số thật để so bằng mắt, nhưng nên biết là ba con số đó chưa được máy bảo đảm.
  file: `_acceptance/xuat-xu-nhan-lop-cho/rang/ho-so-ap.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính không có đối chứng dương): «số khớp hai người không đổi» chỉ được so trên dữ liệu không có cặp hai người nào**
  Người dùng thấy gì: Lời hứa rằng số khớp giữa hai người không đổi khi lô còn chờ chưa được thử trên dữ liệu có hai người gắn thật.
  Căn cứ: Chưa thấy con số nào sai, chỉ là bằng chứng mỏng ở một thước đo, và hiện chưa có lô thật nào để làm lệch số.
  file: `app/tests/xuat-xu-nhan.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 (đo hàm bên trong thay vì đầu ra): phần in giữ nháp theo xuất xứ của do-hang-ngay không ca nào chạy tới**
  Người dùng thấy gì: Dòng báo tỉ lệ giữ nháp theo từng nguồn gốc nhãn trong báo cáo ngày chưa được máy kiểm, nên nếu sau này in sai hay mất thì không ai được cảnh báo.
  Căn cứ: Chỉ ảnh hưởng con số đọc nội bộ, không đụng dữ liệu, và bổ sung kiểm sau thì rẻ.
  file: `pipeline/scripts/xuat-xu-nhan.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (kiểm một vế thay cho quan hệ): ca «gửi đúng nháp nó đang hiện» không đọc màn đang hiện gì**
  Người dùng thấy gì: Máy chưa kiểm rằng nháp đang hiện trên màn đúng là nháp được ghi kèm khi lưu; nếu sau này hai chỗ lệch nhau, nhãn có thể bị ghi nhầm là người tự gắn.
  Căn cứ: Hiện chưa thấy sai lệch, nhưng nếu xảy ra thì khó phát hiện vì làm lẫn nguồn gốc nhãn, nên cần ghi lại là hạn chế đã biết.
  file: `app/tests/xuat-xu-nhan.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, ma trận thiếu phần tử): ba tệp đọc nhãn NB2 thêm vào danh sách nhưng không bị soát bảng chờ và không nằm trong 16 chỗ đọc được đo**
  Người dùng thấy gì: Một vài chỗ đọc nhãn mới chưa được máy canh, nên nếu sau này chúng tính cả nhãn còn chờ duyệt thì số đo sai mà không ai được báo.
  Căn cứ: Hiện chưa thấy số nào sai và không lộ hay mất dữ liệu, bổ sung phép canh sau thì rẻ.
  file: `app/tests/xuat-xu-nhan.test.tsx`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
