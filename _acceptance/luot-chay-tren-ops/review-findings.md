# Review findings: luot-chay-tren-ops (round 3)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Sổ giới hạn còn ghi «song» cho bảy mục may-8 tới may-14 dù mã trong cùng diff đã sửa**
  Người dùng thấy gì: Người ký duyệt đọc thấy bảy hạn chế còn treo dù theo phát hiện này chúng đã được sửa. Người dùng trang Thu thập không bị ảnh hưởng.
  Căn cứ: Chỉ làm sổ theo dõi đọc thừa nợ, không mất hay lộ dữ liệu, và đóng sổ sau khi xác nhận thì rẻ.
  file: `_acceptance/so-gioi-han.tsv`
  severity: low
  Đề xuất: known-limits

- **man.sh xoa xoá mất tệp tài khoản thử có sẵn khi `dung` dừng vì cổng 3465 bận**
  Người dùng thấy gì: Người phát triển chạy công cụ chụp màn khi cổng đang bận có thể mất tệp mật khẩu tài khoản thử trên máy mình mà không được báo. Người dùng trang Ops không bị ảnh hưởng.
  Căn cứ: Chỉ mất thông tin của tài khoản thử trên máy phát triển, không lộ ra ngoài và tạo lại được.
  file: `_acceptance/luot-chay-tren-ops/probes/man.sh`
  severity: medium
  Đề xuất: known-limits

- **E14 vẫn thoát 0 «sạch» khi có lời đáp không đọc được thân**
  Người dùng thấy gì: Phép kiểm tên nguồn có thể báo sạch dù một phần nội dung trang gửi về chưa được soát. Chưa thấy lượt nào thật sự bị hụt.
  Căn cứ: Rủi ro nằm ở độ tin của phép kiểm chứ chưa có lộ dữ liệu nào được thấy, và siết sau này rẻ.
  file: `_acceptance/luot-chay-tren-ops/probes/luong-dev.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình, đối chứng không cùng đường dựng): LCO-AC-8 «không câu nào đọc sổ» trên máy chủ không thể thấy câu đọc của vùng nằm trong Suspense**
  Người dùng thấy gì: Hiện chưa thấy trang trên máy chủ làm sai. Nhưng nếu sau này nó lỡ đọc sổ lượt chạy, một phần bộ thử sẽ không phát hiện ra.
  Căn cứ: Người dùng chưa gặp gì, không lộ hay mất dữ liệu, một lớp kiểm khác vẫn bắt trường hợp vùng bị hiện ra.
  file: `app/tests/luot-chay-may-chu.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): E14 tuyên 0 tên thô ở cả năm nơi nhưng chỉ khung WebSocket có đối chứng dương; lời đáp không đọc được chỉ in số rồi vẫn báo sạch**
  Người dùng thấy gì: Kết luận không lộ tên nguồn được chứng minh chắc ở một kênh, còn các kênh khác có thể được tính là sạch dù chưa thu được gì. Chưa có bằng chứng tên nguồn bị lộ.
  Căn cứ: Chỉ làm bằng chứng yếu hơn lời tuyên, chưa thấy lộ dữ liệu, và bổ sung đối chứng sau này rẻ.
  file: `_acceptance/luot-chay-tren-ops/probes/luong-dev.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
