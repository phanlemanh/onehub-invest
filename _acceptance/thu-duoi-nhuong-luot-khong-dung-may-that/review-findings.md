# Review findings: thu-duoi-nhuong-luot-khong-dung-may-that (round 2)

## Trong hợp đồng

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Tiến trình giả khớp mẫu pgrep toàn máy làm wrapper thu đuôi thật trên máy thu nhường lượt (r1 · tệp đã đổi)**
  Người dùng thấy gì: Khi chạy kiểm thử trên máy thu, một tiến trình giả sống tới vài phút có thể khiến vòng thu đuôi thật bị bỏ qua mà không báo lỗi. Một lượt thu bị lỡ, vòng sau tự chạy lại.
  Căn cứ: Hậu quả nhẹ: chỉ lỡ một vòng thu 5 phút, không mất dữ liệu, vòng kế tiếp tự bù, còn sửa thì phải đổi cách máy thu nhận biết lượt nạp.
  file: `_acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/e2e-khi-quet-du-song.mjs`
  severity: medium
  Đề xuất: known-limits

- **Probe ghi tệp test tạm vào pipeline/scripts/ của cây thật (r1 · tệp đã đổi)**
  Người dùng thấy gì: Nếu lượt chấm bị ngắt giữa chừng, một tệp kiểm thử tạm có thể còn sót trong thư mục làm việc và bị nhặt nhầm hoặc vào commit. Người dùng thấy tệp lạ và xoá tay là xong.
  Căn cứ: Hậu quả nhẹ và hiếm, chỉ là một tệp thừa dễ thấy và dễ xoá, không ảnh hưởng dữ liệu hay người dùng cuối.
  file: `_acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/e2e-khi-quet-du-song.mjs`
  severity: low
  Đề xuất: known-limits

- **Assertion âm-tính-một-mình (hình 4): «tự kiểm» của soat.mjs không chạy qua bước rút danh sách (r1)**
  Người dùng thấy gì: Bước tự kiểm của bảng soát có thể báo ổn dù cách rút danh sách tệp bị hỏng, nên bảng có thể thiếu dòng mà không ai biết. Hậu quả chỉ là hồ sơ soát chưa đầy đủ.
  Căn cứ: Ảnh hưởng nhẹ vì chỉ là hồ sơ soát nội bộ, không chạm người dùng hay dữ liệu, và bảng hiện đã khớp số đếm đo ngày 28/11.
  file: `_acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/soat.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
