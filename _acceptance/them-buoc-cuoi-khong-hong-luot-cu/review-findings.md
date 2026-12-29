# Review findings: them-buoc-cuoi-khong-hong-luot-cu (round 1)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **ganLuot sửa tại chỗ đối số `cuoi`, trái cam kết «Hàm thuần» của gom.mjs**
    Người dùng thấy gì: Hôm nay người dùng không thấy gì khác. Rủi ro là lần sửa sau dễ làm một lượt đã chạy xong không được ghi là đã xong mà không có báo lỗi nào.
    Căn cứ: Chưa gây sai trạng thái nào và không chạm tới dữ liệu gốc, chỉ làm việc bảo trì dễ nhầm hơn, nên ghi lại là đủ.
    file: `pipeline/so-luot-chay/gom.mjs`
    severity: low
    Đề xuất: known-limits

- **`paths` của E1-E5 thiếu migration 186 và job-step.sh dù phép đo phụ thuộc trực tiếp**
    Người dùng thấy gì: Sau này nếu phần ghi nhật ký hoặc phần đọc trạng thái lượt đổi, hệ thống có thể không nhắc chấm lại tính năng này. Trang Thu thập hiện tại không bị ảnh hưởng.
    Căn cứ: Chỉ ảnh hưởng việc nhắc chấm lại về sau, không mất hay lộ dữ liệu, và bổ sung sau rất rẻ.
    file: `_acceptance/them-buoc-cuoi-khong-hong-luot-cu/evals.yaml`
    severity: low
    Đề xuất: known-limits

- **Hằng NHAC chen giữa JSDoc và hàm kiemChuoi**
    Người dùng thấy gì: Người dùng không gặp gì. Chỉ người đọc mã kiểm thử thấy một dòng giải thích nằm lệch chỗ.
    Căn cứ: Thuần trình bày, không đổi kết quả nào, không đáng mở việc hay chấm lại.
    file: `pipeline/scripts/so-luot-chay-moi-job-thuan.test.mjs`
    severity: low
    Đề xuất: wont-fix

- **Hình dạng 5 (tuyên quét LỚP, chỉ có điểm-case): BT35-AC-5 nói «mọi nhật ký dựng của E1 tới E3» nhưng danh sách bỏ sót các nhật ký của AC-2**
    Người dùng thấy gì: Một vài kiểu nhật ký, như dòng không ghi giờ, chưa được kiểm là cho cùng trạng thái dù nạp một lần hay nhiều lần. Nếu có sai ở đó, trang Thu thập có thể hiện trạng thái lượt khác nhau tuỳ thời điểm nạp.
    Căn cứ: Chưa thấy sai thật, chỉ là phép kiểm hẹp hơn lời hứa; không mất dữ liệu và bổ sung ca kiểm sau được, người ký nên biết khi đọc kết quả.
    file: `pipeline/scripts/so-luot-chay-them-buoc.test.mjs`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét LỚP, chỉ có điểm-case): chiều đỏ của E4 hứa «thiếu bản chép hay mục nào rỗng thì thoát 3» nhưng chỉ thử ca thiếu cả thư mục**
    Người dùng thấy gì: Người dùng không gặp gì trực tiếp. Phép đo trên nhật ký thật chưa được thử cho trường hợp một mục bị trống, nên chưa chắc nó sẽ báo thiếu khi điều đó xảy ra.
    Căn cứ: Hậu quả nhẹ, chỉ liên quan độ tin của công cụ đo ở trường hợp hiếm, không chạm dữ liệu và bổ sung sau rẻ.
    file: `_acceptance/them-buoc-cuoi-khong-hong-luot-cu/rang/log-that.mjs`
    severity: low
    Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
