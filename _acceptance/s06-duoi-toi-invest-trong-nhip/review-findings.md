## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Phép kiểm 'khoá chép không trùng khoá có sẵn' luôn đạt, không đo được gì**
  Người dùng thấy gì: Trong báo cáo đo trên bản chép dữ liệu thật có một dòng 'đạt' luôn đạt dù có sự cố hay không. Kết quả tin được ghi vẫn đúng; chỉ là dòng đó không chứng minh thêm điều gì.
  Căn cứ: Nhẹ: chỉ làm một dòng bằng chứng phụ kém giá trị, không làm mất hay ghi sai tin nào của người dùng, và các phép kiểm chính vẫn đo đủ.
  file: `pipeline/scripts/so-luot-nho-s06.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 — Fixture viết tay theo khuôn bên đọc: snapshot thu đuôi tự dựng, không đi qua writer thật ghiSnapshot/taoItemS06**
  Người dùng thấy gì: Test của lệnh đo độ trễ dùng dữ liệu mẫu tự viết, nên nếu sau này bộ thu đổi khuôn tệp thì test vẫn xanh trong khi lệnh đo có thể đọc sai. Hiện tại số đo trên máy thật không bị ảnh hưởng.
  Căn cứ: Vừa phải: rủi ro chỉ xuất hiện khi khuôn dữ liệu thu đổi về sau, người dùng không mất dữ liệu và sửa sau không đắt.
  file: `pipeline/tests/do-s06-cho-thanh-tin.itest.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
