# Review findings: thu-muc-tam-rieng-ca-moc-s06 (round 1)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **E3 quét 771/815 tệp test ngoài collector, nhưng AC-3 và dòng ok nói là mọi tệp**
  Người dùng thấy gì: Phép kiểm báo đã soát mọi tệp kiểm thử ngoài phần thu thập, nhưng thực ra sót một phần nhỏ (44 trên 815). Hiện phần sót không có lỗi, nên người dùng không bị ảnh hưởng.
  Căn cứ: Hậu quả nhẹ: không mất hay lộ dữ liệu, không đổi gì trên màn, chỉ là lời ghi trong bằng chứng rộng hơn phạm vi đã soát, nên ghi lại làm hạn chế đã biết.
  file: `_acceptance/thu-muc-tam-rieng-ca-moc-s06/rang/do.mjs`
  severity: low
  Đề xuất: known-limits

- **E3 quét thiếu 44 tệp test ngoài collector nhưng vẫn in và hứa là đã quét mọi tệp**
  Người dùng thấy gì: Bằng chứng nói đã soát hết các tệp kiểm thử ngoài phần thu thập, trong khi 44 tệp chưa được soát tự động. Soát tay các tệp đó hiện không thấy lỗi.
  Căn cứ: Hậu quả nhẹ và không chạm người dùng hay dữ liệu; rủi ro duy nhất là người đọc tưởng phép soát rộng hơn thực tế, ghi rõ hạn chế là đủ.
  file: `_acceptance/thu-muc-tam-rieng-ca-moc-s06/rang/do.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 — Tuyên quét LỚP «mọi tệp test ngoài collector/» nhưng E3 chỉ liệt kê năm thư mục, bỏ sót 44/815 tệp**
  Người dùng thấy gì: Phép soát tự động chỉ đọc một số khu vực trong kho dù ghi là đọc tất cả. Nếu khu vực bị bỏ qua có lỗi cùng loại thì sẽ không được phát hiện, nhưng hiện chưa thấy lỗi nào.
  Căn cứ: Không ảnh hưởng người dùng, không mất hay lộ dữ liệu; cùng lắm một lượt chấm nội bộ đỏ oan và chạy lại được, nên chấp nhận và ghi lại.
  file: `_acceptance/thu-muc-tam-rieng-ca-moc-s06/rang/do.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 — Phép quét chiTheoGio chỉ bắt vài dạng viết trên cùng một dòng, chiều đỏ là ba điểm-case, trong khi lời hứa là cả lớp «đặt tên chỉ theo giờ»**
  Người dùng thấy gì: Phép soát chỉ nhận ra vài cách viết phổ biến của lỗi đặt tên thư mục tạm theo giờ, nên cách viết khác có thể lọt. Chưa thấy tệp nào đang mắc theo các cách đó.
  Căn cứ: Hậu quả nhẹ, chỉ có thể làm một lượt chấm nội bộ đỏ oan và chạy lại được; hợp đồng chỉ soát một lần tại thời điểm chấm và không dựng luật canh lâu dài.
  file: `_acceptance/thu-muc-tam-rieng-ca-moc-s06/rang/do.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
