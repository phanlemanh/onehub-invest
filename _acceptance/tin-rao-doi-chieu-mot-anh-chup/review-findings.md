## Trong hợp đồng

- **Hình dạng 5 (bảng phủ áp lên bản chép, rào thật chỉ có một điểm): TRMA-AC-5 chạy bảng năm URL trên laDbThu, một regex khai lại, không chạy trên DB_THU hay TRMA_SKIP**
  AC: AC-6
  file: `app/tests/tin-rao-doi-chieu.test.tsx:545`
  severity: medium
  source: measurement
  detail: Dòng 545 khai lại regex `const laDbThu = (url) => /\/oneinvest_[a-z0-9_]+$/.test(url)`, và vòng `for (const [url, mong] of BANG) assert.equal(laDbThu(url), mong, …)` chỉ kiểm bản chép này. Rào thật là `DB_THU` ở dòng 345, cùng `TRMA_SKIP` (dòng 410) dựng từ nó. Rào thật chỉ được nối với bảng qua một điểm: `assert.equal(laDbThu(DB), DB_THU === false)` trên đúng URL đang chạy. Dưới tir_mot_anh, URL đó là oneinvest_suite_trma, nên cả hai vế đều là true. Giả sử ai đó nới DB_THU, ví dụ thành /\/oneinvest/ để nó nhận cả DB chung :5433/oneinvest. Khi đó bảng năm dòng vẫn xanh vì nó kiểm bản chép, và điểm duy nhất cũng xanh vì URL suite_trma khớp cả hai regex. Vậy lời hứa của E6 («DB chung và DB máy thu bị chặn», «rào trùng mẫu DB_THU») không được đo trên chính rào chặn ghi. Ma trận cần chạy trên hàm hay giá trị mà DB_THU và TRMA_SKIP thật sự dùng, không chạy trên một bản viết lại.
  rationale: AC-6 hứa rào của các ca ghi trùng mẫu với rào thật của tệp trên bảng năm URL, mà phép đo lại chạy trên một bản regex viết lại nên lời hứa chưa được chứng minh.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Các trần mới thêm vào tin-rao-doi-chieu.test.tsx làm SCB-AC-2 (suite-chung-bo-ca) đỏ «TRAN BI DOI»**
  Người dùng thấy gì: Bộ kiểm tra chung của ứng dụng sẽ báo đỏ khi chạy trên máy dù tính năng đối chiếu không hỏng. Người vận hành có thể tưởng bản gộp bị lỗi thật và mất thời gian dò.
  Căn cứ: Chỉ làm bộ kiểm tra đỏ, không mất hay lộ dữ liệu người dùng, nhưng chặn mọi lượt chạy bộ chung cho đến khi sửa, nên cần việc riêng có hồ sơ.
  file: `app/tests/tin-rao-doi-chieu.test.tsx`
  severity: high
  Đề xuất: new-contract

- **Hình dạng 1 và 4 (đo chữ trong mã nguồn thay vì hành vi; vế âm chỉ bắt đúng một cách viết): TRMA-AC-4 grep thân E4b**
  Người dùng thấy gì: Phép kiểm chỉ soi cách viết mã, nên nếu ai đó sau này viết lại phép đếm theo kiểu khác thì bài kiểm vẫn xanh. Đối chiếu có thể lại lệch giả mà không ai biết sớm.
  Căn cứ: Rủi ro thấp vì dòng đo thời gian ở đầu ra vẫn bắt được phần lớn thay đổi, không ảnh hưởng dữ liệu người dùng, và có thể ghi lại làm han chế đã biết.
  file: `app/tests/tin-rao-doi-chieu.test.tsx`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
