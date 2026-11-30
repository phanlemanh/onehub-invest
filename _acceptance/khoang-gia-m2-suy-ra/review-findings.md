# Review findings — khoang-gia-m2-suy-ra (round 3)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Bằng chứng E8 (khung sheet) cũ hơn HEAD: vẫn in câu chứng minh «căn rộng nhất» đã bị sửa**
  Người dùng thấy gì: Ảnh minh hoạ trong hồ sơ nghiệm thu còn ghi câu chứng minh cũ («căn rộng nhất»), trong khi màn thật đã ghi «căn nhỏ nhất». Người ký có thể thấy chữ không khớp màn thật.
  Căn cứ: Màn người dùng đã đúng, chỉ ảnh trong hồ sơ cũ; chụp lại rẻ và không mất dữ liệu nên chỉ cần ghi nhận trước khi ký.
  file: `_acceptance/khoang-gia-m2-suy-ra/evidence/E8-step3.png`
  severity: medium
  Đề xuất: known-limits

- **«Mức giảm ở đầu đắt» viết số thập phân bằng dấu chấm (soPct), lệch với soPctVi dùng ở chỗ khác của tính năng**
  Người dùng thấy gì: Trong khối «Vì sao giá tốt», mức giảm hiện «14.1%» với dấu chấm, còn chỗ khác trên cùng màn dùng dấu phẩy như «−9,1%». Người vận hành thấy cách viết số không thống nhất.
  Căn cứ: Chỉ là lệch cách viết số, số liệu vẫn đúng và không ảnh hưởng quyết định; sửa sau rất rẻ.
  file: `app/src/components/ops/deal-body.tsx:119`
  severity: low
  Đề xuất: known-limits

- **Tab «Căn cùng tiêu chí» bỏ sót tin «Giá tốt · suy ra», số trên tab không khớp danh sách mở ra**
  Người dùng thấy gì: Trong khung xem chi tiết một căn, số ghi trên tab «Căn cùng tiêu chí» có thể lớn hơn số căn thật sự hiện ra khi bấm vào, và mở chính một căn «suy ra» có thể ra danh sách rỗng dù tab báo có căn.
  Căn cứ: Gây nhầm lẫn nhìn thấy được cho người vận hành nhưng không mất dữ liệu, tải lại không hết; sửa nằm gọn một chỗ nên đáng làm thành việc riêng.
  file: `app/src/lib/deals.ts:589`
  severity: medium
  Đề xuất: new-contract

- **Câu «Nhãn suy ra đang tắt» luôn ghi «x% < 90%», kể cả khi nhãn tắt vì số gắn dưới 30**
  Người dùng thấy gì: Khi nhãn bị tắt vì có quá ít tin để kiểm (dưới 30) dù độ đúng vẫn cao, màn vẫn ghi «kiểm ngược 95% < 90%», một câu sai. Hiện số mẫu thật là 93 đến 105 nên chưa gặp.
  Căn cứ: Chỉ xảy ra khi mẫu nhỏ đi, hiện chưa gặp, và hậu quả là một dòng giải thích sai chứ không sai nhãn hay số liệu.
  file: `app/src/lib/deals-chi-tiet.ts:370`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2: fixture VIẾT TAY đúng khuôn bên đọc. HTML, badge và khối «Vì sao giá tốt» chỉ được đo trên object `hang()` tự dựng, không đi vòng getDealsTrang/getDeal rồi qua renderer**
  Người dùng thấy gì: Bài kiểm tra chưa nối phần lấy dữ liệu với phần vẽ màn, nên nếu sau này một bên đổi hình dạng dữ liệu, bài kiểm tra vẫn xanh dù màn có thể thiếu chữ hay thiếu dải diện tích.
  Căn cứ: Màn hiện tại chạy đúng, rủi ro chỉ ở lần sửa sau có thể lọt mà không bị bắt; không ảnh hưởng người dùng hôm nay.
  file: `app/tests/khoang-gia-m2-suy-ra.test.tsx:303`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1: đo CHỈ DẪN thay vì ĐẦU RA. Ca «chiều hai đầu» kiểm hằng số của chính test và grep CONTEXT.md, không kiểm mã tính đầu đắt**
  Người dùng thấy gì: Bài kiểm tra mang tên «chiều hai đầu» thực ra không chạm tới phép tính, nên nếu ai đảo chiều khoảng giá thì bài này vẫn báo xanh; chiều đúng hiện chỉ được giữ ở bài kiểm tra khác.
  Căn cứ: Số trên màn hôm nay đúng và có một bài kiểm tra khác giữ chiều thật, nên chỉ là tên bài kiểm tra hứa nhiều hơn nó đo.
  file: `app/tests/khoang-gia-m2-suy-ra.test.tsx:37`
  severity: low
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

(không có)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
