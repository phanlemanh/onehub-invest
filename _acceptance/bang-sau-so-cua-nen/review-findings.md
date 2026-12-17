# Review findings: bang-sau-so-cua-nen (round 2)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **CI summary and baseline diff print «so 2/so 4» instead of «số 2/số 4»**
  Người dùng thấy gì: Trong bản tóm tắt của CI và phần so với mốc, tên số được in không dấu («so 4» thay vì «số 4»). Số liệu vẫn đúng, chỉ là chữ khó nhìn hơn.
  Căn cứ: Chỉ sai chữ hiển thị, không mất hay lệch số liệu; người đọc vẫn hiểu, và sửa sau rất rẻ.
  file: `scripts/ranh-gioi/sau-so.mjs`
  severity: low
  Đề xuất: known-limits

- **probes/ca.sh tính ca bị đánh skip là ca xanh**
  Người dùng thấy gì: Tập lệnh đếm ca của hồ sơ nghiệm thu có thể báo xanh cho một ca bị bỏ qua. Hiện chưa có ca nào bị bỏ qua nên số báo vẫn đúng.
  Căn cứ: Chỉ ảnh hưởng công cụ phụ của người nghiệm thu, không chạm người dùng; lỗi chỉ xuất hiện khi sau này ai đó cố ý bỏ qua một ca.
  file: `_acceptance/bang-sau-so-cua-nen/probes/ca.sh`
  severity: low
  Đề xuất: known-limits

- **Số 6 lặng lẽ bỏ tệp mà lịch chạy khi không đọc được tệp, không ghi cảnh báo**
  Người dùng thấy gì: Nếu một tệp mà lịch chạy bị xoá hay hỏng liên kết, số 6 sẽ giảm đi mà không có cảnh báo, trông như vấn đề đã được sửa. Chỉ xảy ra khi cây làm việc lệch với danh sách tệp của git.
  Căn cứ: Hiếm gặp và chỉ làm một con số chỉ-đo lệch nhẹ; không mất dữ liệu, chạy lại trên cây sạch là ra số đúng.
  file: `scripts/ranh-gioi/sau-so.mjs`
  severity: low
  Đề xuất: known-limits

- **Phép thử --ghi-moc ghi đè moc-nen.json thật khi thước hồi quy, không khôi phục**
  Người dùng thấy gì: Nếu luật «ghi mốc cần chỉ gốc» bị hỏng sau này, bài test có thể ghi đè tệp mốc nền thật rồi mới báo đỏ. Hiện bài test đang xanh nên chưa xảy ra.
  Căn cứ: Chỉ rủi ro cho người phát triển trong tình huống hồi quy; git khôi phục được tệp mốc ngay nên không mất gì.
  file: `scripts/ranh-gioi.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (chỉ có kiểm âm, không đối chứng dương): ca «cạnh được phép» không phân biệt được với ca «không giải được đường»**
  Người dùng thấy gì: Bài test cho trường hợp nhập mã hợp lệ chưa chứng minh được là thước đã nhận ra đúng tệp đích. Nếu phần nhận đường hỏng riêng ở đó, bài test vẫn xanh.
  Căn cứ: Là lỗ hổng độ phủ test, không phải lỗi đang xảy ra; các ca khác của số 4 đã chạm phần nhận đường nên rủi ro thấp.
  file: `scripts/ranh-gioi.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (kiểm chuỗi có mặt trong khi lời hứa là quan hệ): thứ tự sáu số chỉ so với danh sách chép tay, không so với ADR**
  Người dùng thấy gì: Nếu sau này bảng sáu số trong ADR đổi thứ tự, bài test vẫn xanh dù lệnh in lệch thứ tự so với tài liệu. Hiện hai bên đang khớp.
  Căn cứ: Chỉ là rủi ro lệch tài liệu trong tương lai, hiện chưa lệch; người dùng không bị ảnh hưởng và sửa sau rẻ.
  file: `scripts/ranh-gioi.test.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
