## Trong hợp đồng

- **Probe E6 không xét tong của tab, nên với căn có hơn 20 căn cùng tiêu chí thì lệch số không bao giờ bị đếm**
  AC: AC-6
  file: `_acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doi-chieu.mjs:20`
  severity: medium
  source: bugs
  detail: xetCan chỉ so `kq.rows.length === Math.min(so, 20)`, bỏ hẳn `kq.tong`. Căn có số trên dòng lớn hơn 20 luôn nhận 20 dòng, nên luôn ra «khop» dù tong của tab khác số trên dòng. Test doi-chieu.test.mjs:25 còn ghim chính ca này là đúng: `xetCan(48, {tong: 47, rows: 20})` → khop. Hệ quả: CG22 sửa đúng lỗi tab bỏ sót căn suy ra, tức tong của tab nhỏ hơn số trên dòng. Với mọi căn mà probe tự đếm vào ô «Lượt tab có số > 20», cả bản trước hàng lẫn bản sau hàng đều ra 20 dòng, nên E6 không thấy lỗi ở bản trước hàng (lech.truoc bị đếm thiếu) và cũng không bắt được hồi quy ở bản sau hàng. Kết quả «0 căn lệch sau hàng» trên DB máy thu vì thế không chứng được AC-6 cho các căn đông. Sửa: so cả `kq.tong === so`, với kq2 thì so `kq2.tong === moi`.
  rationale: AC-6 đòi probe đếm căn có số dòng khác min(số tab, 20) ở cả bản trước và sau hàng; probe bỏ qua số tab của tab nên không đếm được ca số tab nhỏ hơn số trên dòng với căn đông.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **E6 khai long_running 200 phút, chỉ dư khoảng 12% so với số đo 10703 s (178 phút) trên M5**
  Người dùng thấy gì: Lượt chấm dữ liệu thật có thể bị ngắt giữa chừng nếu máy chạy chậm hơn bình thường, khiến phải chạy lại. Người dùng cuối không bị ảnh hưởng.
  Căn cứ: Chỉ làm lượt kiểm chậm hoặc phải chạy lại, không mất hay lộ dữ liệu, không chạm người dùng cuối; chạy lại là xong và nới trần sau rất rẻ.
  file: `_acceptance/can-cung-tieu-chi-gom-tin-suy-ra/evals.yaml`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
