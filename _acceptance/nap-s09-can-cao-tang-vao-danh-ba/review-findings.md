## Trong hợp đồng

- **Hai mã toà S09 cùng một toà danh bạ: căn cùng tầng/số bị đúc thành hai căn cùng trục, cùng tầng**
  file: `pipeline/lib/s09-can-dung.mjs:492`
  severity: medium
  AC: AC-5
  source: bugs
  detail: docCoSan cho mọi mã toà S09 của cùng một building_key dùng chung MỘT đối tượng trạng thái (theoBk). Nhưng gomDauVaoCan chỉ khử trùng theo khoaCan(toa_id, tang, so), tức là theo từng mã toà S09, không theo building_key. Ở nhánh duc_moi, buocS09Can chỉ ghi vào co.truc và co.daCo; nó không thêm căn vừa đúc vào co.theoKhoa. Vì vậy với toà chỉ có S09 (coNguonKhac=false) mang hai mã toà, khi căn của mã thứ hai có cùng tầng/số với căn của mã thứ nhất, xepCan không tìm được căn có sẵn và đi lại nhánh duc_moi. Nó dùng lại cùng skey (co.truc.get(so)) và cùng tầng, nên chèn căn thứ hai có cùng stack_key:floor. units không có ràng buộc duy nhất trên sub_id, nên không có lỗi hay thẻ nào hiện ra. Kết quả là đúng loại căn hai khoá mà ô can_hai_khoa của bàn đo đòi phải bằng 0. Lời chú thích (dòng 79–82) nói ca này «đi đường căn hai khoá sẵn có, không gộp lặng», nhưng thực tế bước dựng tự đúc căn trùng vào bảng chỉ-thêm, không có thẻ duyệt.
  rationale: Hai căn S09 cùng toà, cùng khoá (tầng, số căn) phải chỉ còn một căn đi tiếp, còn finding cho thấy sinh ra hai căn hai khoá.

- **Rào mốc bước đêm bỏ sót dữ liệu vào: so theo fetched_at (giờ thu) chứ không theo giờ nạp, và không tính căn nguồn khác mới vào toà**
  file: `pipeline/lib/s09-can-dung.mjs:595`
  severity: medium
  AC: AC-8
  source: bugs
  detail: SQL_VAO_MOI_NHAT lấy greatest(max(stg_s09_danh_ba.fetched_at), max(first_seen) của bí danh toà S09); bước đêm bỏ qua khi giá trị này <= mốc. Có hai lỗ hổng. (1) fetched_at là giờ thu, có thể NULL (115), và bộ nạp có thể ghi stg sau giờ thu. Mốc lại có thể bằng now() của giao dịch, khi bước toà DA42 cùng lượt vừa chèn bí danh toà. Một bản thu có fetched_at trước mốc mà nạp sau lượt đêm sẽ không bao giờ đẩy được max lên, hay bản có fetched_at NULL cũng vậy, nên bị bỏ qua lặng lẽ cho tới khi có bản thu khác mới hơn. (2) Kết quả xếp căn còn phụ thuộc trạng thái danh bạ của toà (docCoSan: căn S16/S08 mới, coNguonKhac). Bước S16 chạy ngay trước, trong cùng giao dịch, có thể thêm căn khớp với các căn S09 đang ở phần cho_the. Nhưng vì không có bản thu hay toà mới, bước đêm trả 'khong-co-gi-moi', nên những căn đó không bao giờ nhận bí danh và không có tín hiệu nào báo.
  rationale: AC-8 đòi tập căn và bí danh không đổi theo thứ tự nguồn, mà căn S09 đang chờ không nhận bí danh khi S16 đến sau.

- **Hình dạng 5 (tuyên ma trận nhưng chỉ có điểm-case): AC-5 thiếu ô «trùng khoá ở toà chỉ S09» và thiếu phép đo «mã S09 trỏ hai căn = 0»**
  file: `pipeline/scripts/danh-ba-s09-can.itest.mjs:225`
  severity: medium
  AC: AC-5
  source: measurement
  detail: E5 khai hai ô trùng khoá: một ô ở toà chỉ có S09, một ô khớp căn S16 có sẵn. E5 cũng hứa «bộ đếm trùng khoá bằng 1 mỗi ô». Fixture chỉ có ô S16, là cặp b1/b9 (B.07.05 và X_07_05) ở toà coS16. Toà chiS09 (dòng 100-103) không có cặp trùng khoá nào: A.03.01, A.03.02, A.04.01, A.1+2.05. Dòng 225 `assert.equal(lan1.trung_khoa, 1)` là một con số tổng, không phải mỗi ô một assert, nên đột biến «chọn theo thứ tự đọc» ở nhánh đúc toà chỉ S09 không có ô nào để đỏ. E5 còn hứa «mã S09 trỏ hai căn bằng 0», nhưng test chỉ đo chiều ngược lại ở dòng 227-229 (GROUP BY object_key HAVING count(*)>1). Không có câu GROUP BY value HAVING count(DISTINCT object_key)>1.
  rationale: AC-5 nêu rõ không mã S09 nào trỏ hai căn và quy tắc trùng khoá, mà bài thử không đo hai điều đó.

- **Hình dạng 3 (đo có mặt thay vì quan hệ): ô «thẻ căn lệch (một thẻ mỗi toà)» của bàn đo E10 luôn đạt**
  file: `pipeline/scripts/danh-ba-s09-can-that.mjs:556`
  severity: medium
  AC: AC-6
  source: measurement
  detail: `o("thẻ căn lệch (một thẻ mỗi toà)", p.the_toa, true)` truyền hằng `true` làm cờ đạt. Nhãn tuyên một quan hệ: số thẻ bằng số toà có căn chờ thẻ, và không toà nào có hai thẻ. Bàn đo chỉ in số thẻ `count(*)` (dòng 412) và không so với số toà phân biệt có căn chờ thẻ, cũng không đếm toà có hơn một thẻ. Lời hứa «mỗi toà đúng một thẻ» (AC-6) vì thế không bao giờ làm lượt E10 thoát khác 0, dù thẻ nhân đôi hay thiếu.
  rationale: AC-6 đòi mỗi toà đúng một thẻ, mà ô đo này truyền hằng true nên không bao giờ bắt được thẻ nhân đôi hay thiếu.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Đánh dấu đột biến DOT-BIEN nhúng thẳng vào mã sản phẩm, có cả nhánh chết `if (true)`, lệch khuôn banChep sẵn có**
  Người dùng thấy gì: Mã sản phẩm có lẫn vài chú thích phục vụ kiểm thử. Người dùng không thấy gì khác, nhưng ai dọn chú thích thì bài thử đột biến lặng lẽ mất tác dụng.
  Căn cứ: Không ảnh hưởng dữ liệu hay màn hình của người dùng, chỉ làm bài kiểm thử khó bảo trì, và dọn sau rất rẻ.
  file: `pipeline/lib/s09-can-cao-tang.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm tính một mình): AC-6 soát thẻ không mang mã căn/tên toà nhưng không có đối chứng dương**
  Người dùng thấy gì: Bài thử chưa chứng minh được là nó sẽ bắt được khi thẻ duyệt lỡ mang mã căn hay tên toà. Hiện sản phẩm chưa được chỉ ra là sai.
  Căn cứ: Chỉ là độ chặt của bài kiểm thử, không làm lộ hay mất dữ liệu, và bổ sung sau rất rẻ.
  file: `pipeline/scripts/danh-ba-s09-can.itest.mjs`
  severity: medium
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
