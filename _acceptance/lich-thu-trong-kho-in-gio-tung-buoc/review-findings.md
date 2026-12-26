# Review findings: lich-thu-trong-kho-in-gio-tung-buoc (round 2)

## Trong hợp đồng

Không có finding nào map vào AC ở vòng này.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Chú thích đầu tệp test chỉ sai chỗ của ca thử thu đuôi S06**
    Người dùng thấy gì: Người dùng không thấy gì khác; chỉ người bảo trì sau này có thể bị dẫn tới sai chỗ khi muốn thêm ca thử cho lịch thu đuôi S06.
    Căn cứ: Hậu quả nhẹ, không chạm dữ liệu hay lịch thu đang chạy, sửa sau rất rẻ.
    file: `scripts/in-gio-tung-buoc.test.mjs`
    severity: low
    Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): cờ BO-QUA-MOI của bước chọn-nạp S06 do lệnh giả in, không rút từ đoạn mã thật ghi nó**
    Người dùng thấy gì: Hiện chưa thấy sai, nhưng nếu sau này ai đổi dấu hiệu báo bản hỏng bị bỏ qua thì sổ lượt chạy có thể thôi ghi bước ấy là hỏng mà không phép thử nào báo.
    Căn cứ: Không mất hay lộ dữ liệu, lịch thu vẫn chạy như cũ; rủi ro chỉ ở lần sửa sau nên ghi lại làm hạn chế đã biết.
    file: `_acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/truoc-sau.mjs`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình, không ghim thông điệp): hai ca cổng vòng đời vẫn xanh khi tệp bọc chỉ còn một dòng exit**
    Người dùng thấy gì: Người dùng không thấy gì khác; hai ca thử không phân biệt được lịch bị chặn đúng cách với lịch hỏng ngay từ đầu.
    Căn cứ: Đã có phép so hành vi khác che phần này nên hậu quả nhẹ, sửa sau rẻ.
    file: `scripts/thu-duoi-s06-in-gio.test.mjs`
    severity: low
    Đề xuất: known-limits

- **Hình dạng 3 (lời hứa là quan hệ giữa hai giá trị): E8 báo «trạng thái khớp mã thoát» nhưng không so với mã thoát đo được**
    Người dùng thấy gì: Nếu sau này một lịch kết thúc khác với dự tính, phép kiểm sổ vẫn có thể báo đạt, và sổ lượt chạy trên Ops có thể ghi một lượt hỏng là tốt.
    Căn cứ: Mã kết thúc vẫn được một phép kiểm khác đối chiếu nên khả năng lọt thấp, không chạm dữ liệu người dùng, sửa sau rẻ.
    file: `_acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/vao-so.mjs`
    severity: low
    Đề xuất: known-limits

- **Hình dạng 6 (đo cây cố định thay vì cây đang kiểm): ca «không mang tên nguồn thật» luôn đọc REPO, bỏ qua IN_GIO_TEP_BOC**
    Người dùng thấy gì: Lượt kiểm hiện tại vẫn soát đúng; chỉ khi dùng bộ thử để soát một bản lịch ở nơi khác thì tên nguồn thật trong bản ấy có thể lọt mà không bị báo.
    Căn cứ: Kết quả nghiệm thu lần này không bị ảnh hưởng và chưa lộ tên nguồn nào, sửa sau rất rẻ.
    file: `scripts/in-gio-tung-buoc.test.mjs`
    severity: low
    Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
