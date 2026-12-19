## Trong hợp đồng

- **Hình dạng 3: lời hứa là quan hệ («superseded_by trỏ tin nhận nhiều bài nhất», «tin mới thừa kế offer_id của tin cũ chung nhiều bài nhất»), nhưng phép đo chỉ kiểm superseded_by có mặt**
  AC: AC-7
  file: `_acceptance/khoa-gom-hai-tang/probes/gt5-db.mjs:118`
  severity: high
  source: measurement
  detail: Lệnh con `treo` (E7 duong-noi.sh dòng 15, 28 và E10 chay-thu.sh dòng 64 đều dùng) chỉ coi offer_id cũ là «treo» khi `retired_at != null && superseded_by == null` (dòng 118–120). Theo AC-7, offer_id nghỉ phải có superseded_by trỏ tới một tin ĐANG SỐNG, và đó phải là tin nhận nhiều bài của nó nhất. Tin mới phải thừa kế offer_id của tin cũ chung nhiều bài nhất (PL14). Lệnh không truy superseded_by về sale_offer_records để kiểm tin đích còn sống hay không, và không so tin đích với tin nhận nhiều bài nhất. Không lệnh nào trong probes kiểm luật thừa kế theo đa số; `bang-doi` chỉ đối chiếu tệp TSV với hai bản chụp. Vì vậy một superseded_by trỏ tin đã nghỉ, trỏ tin không tồn tại, hay trỏ sai tin đều qua xanh. Chiều đỏ ở duong-noi.sh dòng 21 cũng chỉ đặt superseded_by=NULL, nên chỉ chứng được đúng phép kiểm có mặt, không chứng được quan hệ mà AC-7 hứa. E10 «mọi offer_id đổi giữa lát có đường nối» cũng kế thừa đúng chỗ hổng này.

- **Hình dạng 4: «tắt lại thì tin quay về khoá cũ» chỉ đo bằng một phép so «khác» đứng một mình, không đối chứng với đường chuẩn và không chặn kết quả**
  AC: AC-7
  file: `_acceptance/khoa-gom-hai-tang/probes/duong-noi.sh:29`
  severity: medium
  source: measurement
  detail: AC-7 hứa: tắt công tắc lại thì thành phần tin quay về khoá cũ. Dòng 29 chạy `so-sanh s4.json s5.json khac >/dev/null && echo ...`. Phép so này chỉ khẳng định thành phần sau khi tắt KHÁC lượt bật (một khẳng định âm). Nó không so s5 với đường chuẩn s1 (khoá cũ) bằng chế độ `bang`, thứ mà gt5-db.mjs đã có sẵn. Đầu ra bị đẩy vào /dev/null, và khi lệnh đỏ thì không có nhánh nào gán RC=1. Kết quả là một khoá thứ ba bất kỳ, hay thậm chí lượt tắt không đổi gì, đều không làm E7 đỏ. Phần «quay về khoá cũ» của AC-7 thực chất chưa được đo.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Gom tầng một bỏ qua loại tin: hai bài cùng chữ, khác bán/thuê vẫn vào một tin**
  Người dùng thấy gì: Nếu một người đăng cùng một nội dung vào nhóm bán và nhóm thuê mà bài không ghi rõ bán hay thuê, hai bài có thể bị gộp thành một tin, nên tin thuê nằm trong tin bán hoặc ngược lại.
  Căn cứ: Trường hợp hiếm và công tắc gom hai tầng còn tắt trên máy thu, nên chưa ai thấy tin sai; tắt công tắc là tách lại được và sửa sau không đắt.
  file: `pipeline/lib/gom-tin-hai-tang.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1: đo chữ của câu SQL thay vì đầu ra khi chạy câu đó**
  Người dùng thấy gì: Một ca kiểm tra chỉ đọc chữ của câu truy vấn từ điển phân khu, nên nếu câu đó lệch ý đồ mà vẫn còn các cụm chữ cần tìm thì ca vẫn báo xanh.
  Căn cứ: Việc đọc phân khu đã có lệnh kiểm riêng chạy trên dữ liệu thật nên rủi ro thấp, và sai sót nếu có chỉ làm tin gom lệch chứ không mất dữ liệu.
  file: `pipeline/scripts/gom-tin-phan-khu.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 1: grep mã nguồn mau-giu-rieng.mjs thay vì đo payload nó sinh ra**
  Người dùng thấy gì: Một ca kiểm tra việc che tên nguồn chỉ đọc chữ trong mã chứ không đo nội dung thật gửi đi, nên mã gọi sai chỗ vẫn có thể qua.
  Căn cứ: Đã có lệnh quét riêng trên nội dung gửi đi làm lớp chắc hơn, nên ca này chỉ là lớp phụ; sửa thêm tốn công mà ít thêm an toàn.
  file: `_acceptance/khoa-gom-hai-tang/probes/gt5-quet-ten.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 4: khẳng định âm đứng một mình cho đuôi căn S10.06**
  Người dùng thấy gì: Một ca kiểm tra mã căn dạng S10.06 chỉ khẳng định kết quả khác với S10 chứ không ghim đúng giá trị, nên bộ tìm mã trả sai vẫn có thể qua.
  Căn cứ: Ma trận chính đã kiểm đúng giá trị cho mã có đuôi tương tự, nên rủi ro còn lại nhỏ và sửa sau rất rẻ.
  file: `pipeline/scripts/gom-tin-ma.test.mjs`
  severity: low
  Đề xuất: wont-fix

⚠ Cụm ngoài vùng phủ: 3/6 lỗi rơi vào file không bộ đo nào phủ (_acceptance/khoa-gom-hai-tang/probes/gt5-db.mjs, _acceptance/khoa-gom-hai-tang/probes/duong-noi.sh, _acceptance/khoa-gom-hai-tang/probes/gt5-quet-ten.test.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
