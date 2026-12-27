# Review findings: bo-lich-s16-khoi-canh-bao (round 1)

## Trong hợp đồng

- **Quy trình «Bật lại một lịch đã bỏ» không nhắc trạng thái cũ của job: lượt S16 hỏng đầu tiên có thể không được báo** — `docs/ops/canh-bao-day.md:251` · low · AC: AC-3
  Hàng này bỏ dòng S16 khỏi BANG_JOB, nhưng `xetJob` chép nguyên `trangThai.job` (`trangThaiJobRong`) nên mục của job đã bỏ còn mãi trong `state/canh-bao-day.json`. Đọc tệp trạng thái thật của máy thu: `s16-thuoc-tinh` đang là `{lien:0, ma:0, xong:1}`. Lịch nạp lại thì launchd đếm `runs` từ 0. Nếu lịch đã chạy xong một lượt hỏng trước khi dòng bảng vào `main`, và máy chưa khởi động lại từ lúc gỡ lịch (khởi động lại thì `nhanPhienMoi` đưa `xong` về 0), thì `ketCuc(xongCu=1, xong=1)` trả null. Lượt hỏng ấy không được tính dù ngưỡng của S16 là 1; phải chờ lượt hỏng kế tiếp mới báo.  Đã chạy thử `xetJob` với đúng trạng thái ấy và runs=1, mã 1: không có khoá đỏ nào. Cùng đầu vào mà không có trạng thái cũ thì ra `job-fail:s16-thuoc-tinh`. Ca HT93-AC-3 «thêm dòng theo sổ tay» luôn bắt đầu với `trangThai = null` nên không thấy cảnh này. Sổ tay nên dặn thêm dòng bảng trước khi nạp lại lịch, hoặc xoá mục trạng thái cũ của job.
- **Bật lại S16 đúng theo sổ tay vẫn có thể nuốt im lượt hỏng đầu tiên, vì mốc số lượt cũ còn trong state/canh-bao-day.json** — `docs/ops/canh-bao-day.md:253` · low · AC: AC-3
  Diff bỏ dòng S16 khỏi BANG_JOB, nhưng trạng thái job cũ không bị xoá: `trangThaiJobRong` ở scripts/lib/canh-bao/xet-job.mjs chép nguyên `job` cũ rồi ghi lại mỗi lượt, kể cả job không còn ở bảng. Đọc tệp trạng thái thật trên máy thu lúc này: `job.job["s16-thuoc-tinh"] = {lien:0, ma:0, xong:1, ...}`.  Kịch bản hỏng: cài lại plist S16 thì launchd đếm `runs` từ 0. Lượt đầu xong cho `runs = 1`, bằng `xong = 1` cũ. `ketCuc(1, {xong:1, ma:1})` trả null («chưa có lượt mới»), nên lượt hỏng mã 1 không vào chuỗi đỏ, không mở issue và không có dòng WARN nào cho lượt hỏng ấy.  Đã chạy `xetJob` với đúng trạng thái đó và dòng chép từ sổ tay: - có `xong = 1` cũ, `runs = 1`, mã 1: tập đỏ rỗng; - không có trạng thái cũ, cùng đầu vào: có `job-fail:s16-thuoc-tinh`.  Việc này trái với AC-3 (đã thêm dòng theo sổ tay thì lượt mã 1 báo đỏ). Ca HT93-AC-3 không bắt được vì hàm `chay()` luôn khởi đầu với `trangThai = null`.  Giới hạn: chỉ xảy ra khi có người bật lại lịch và phiên launchd chưa dựng lại từ lúc gỡ (`nhanPhienMoi` đưa mọi `xong` về 0 khi máy khởi động lại). Lượt hỏng kế tiếp (`runs = 2`) vẫn báo. Vòng chấm 1 đã ghi lỗi này ở mục ngoài hợp đồng; lần này xác nhận bằng trạng thái thật và chạy thử.  Hướng sửa: thêm vào sổ tay bước xoá khoá `job.job["s16-thuoc-tinh"]` trong state/canh-bao-day.json khi bật lại, hoặc cho bộ đẩy bỏ trạng thái của job không còn ở bảng.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Bước 2 của quy trình bật lại sót ca «mã không tính» của S16 mà chính diff này đã gỡ**
  Người dùng thấy gì: Nếu sau này bật lại lịch thu S16 và làm đúng sổ tay, sẽ không còn phép thử tự động nào canh việc một kiểu kết thúc đã biết của lịch này không bị báo động. Một thay đổi sau đó làm hỏng điều ấy có thể lọt qua mà không ai hay.
  Căn cứ: Hôm nay người dùng không bị ảnh hưởng và không mất hay lộ dữ liệu; chỉ đáng kể khi có người bật lại lịch, lúc đó bổ sung rất rẻ.
  file: `docs/ops/canh-bao-day.md`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm tính thiếu đối chứng cho phần bị lọc): «0 dòng nhắc s16-thuoc-tinh» chỉ soi bản tóm tắt của chay-kho, không soi đầu ra thô của lượt khô**
  Người dùng thấy gì: Phép kiểm trên máy thu chỉ soi bản tóm tắt của lượt chạy thử, nên một dòng cảnh báo khác còn nhắc lịch S16 có thể không bị phát hiện. Kết quả đạt vì thế chắc ở phần báo động chính, chưa chắc ở mọi dòng nhật ký.
  Căn cứ: Khả năng xảy ra thấp khi máy thu không còn lịch này, không mất hay lộ dữ liệu, và nếu còn sót thì người vận hành vẫn thấy trong nhật ký.
  file: `_acceptance/bo-lich-s16-khoi-canh-bao/rang/may-thu.sh`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
