# Review findings: s06-trang-hong-khong-mat-ca-muc (round 1)

## Trong hợp đồng

- **Bị 403/429 khi đang chia nhỏ trang 1 làm phần đối chiếu chạy bóng (BT7) phân loại sai lượt: nap-hong thành ngoai-lich** — `pipeline/collect-chotot.mjs:236` · low · AC: AC-5
  pipeline/hang-viec/doi-chieu.mjs đọc dòng «⛔ … page N: … — DỪNG CẢ LƯỢT» và tính `coTin: Number(chan[2]) > 1 || ...`. Luật ngầm của nó: bị chặn ở trang 1 của mục đầu thì vùng chưa có tin, nên không có bản thu dở. Trước vòng này luật ấy đúng vì mỗi trang chỉ có một lời gọi. Nay trang 1 có thể được chia nhỏ: đoạn 25 tin đầu đã qua `nhan` rồi đoạn sau mới bị 429. Lời lỗi vẫn ghi «page 1», còn bản thu dở vẫn được ghi ra đĩa. Khi đó `ganChan` bỏ qua đoạn này và `doiChieu` trả «ngoai-lich» (không lượt nào trong log thu ra đợt này) thay vì «nap-hong».  Đã chạy lại bằng bộ quét thật với nguồn giả. Mục nhà đất bán Hà Nội, tin hỏng ở trang 1, 429 ở nửa sau: thoát 3, bản thu có 25 tin, counts.failed 1, nhưng coTin=false và ganChan trả rỗng. Cùng kịch bản ở trang 2: coTin=true và ganChan nhận ra đợt.  Phạm vi hẹp: chỉ khi tin hỏng nằm ở trang 1 và các mục trước của vùng chưa có tin nào, rồi bị chặn giữa lúc chia. AC-5 đòi phần chạy bóng vẫn nhận ra lượt kể cả khi có tin hỏng. Ca «429 giữa lúc chia nhỏ» chỉ thử trang 3 của mục thứ ba nên không bắt được.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Bảng mã thoát job trong runtime-map chưa ghi mã 4 (thu dở) của chotot-daily.sh**
  Người dùng thấy gì: Khi lượt thu đêm báo hỏng chỉ vì có mục thu chưa đủ, người trực tra tài liệu vận hành sẽ không thấy trường hợp này và có thể đi tìm một lỗi cơ sở dữ liệu không có.
  Căn cứ: Hậu quả nhẹ, chỉ làm người trực mất thời gian, không mất hay lộ dữ liệu; nhật ký vẫn ghi rõ mục thu dở và bổ sung tài liệu sau rất rẻ.
  file: `scripts/chotot-daily.sh`
  severity: low
  Đề xuất: known-limits

- **chia() coi một lời gọi con rỗng là hết danh sách, nên có thể bỏ im lặng các tin lành cùng đoạn và chính tin hỏng mà mục vẫn báo trọn**
  Người dùng thấy gì: Nếu nguồn trả thiếu tin đúng ngay quanh một tin hỏng, vài tin bình thường có thể bị bỏ mà lượt thu vẫn báo là đủ.
  Căn cứ: Mỗi lần chỉ mất vài tin, cần hai sự cố của nguồn trùng nhau và chưa thấy bằng chứng nguồn thật từng trả thiếu, nhưng người dùng không được báo là đã thiếu; không lộ dữ liệu.
  file: `pipeline/lib/quet-muc-s06.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (đo tổng thay vì QUAN HỆ thứ tự): ca «mỗi lời gọi thêm đều nghỉ trước» chỉ đếm tổng số lần nghỉ**
  Người dùng thấy gì: Nếu sau này ai đó làm bộ thu gọi nguồn liền nhau không nghỉ, bài kiểm tự động sẽ không phát hiện, và nguồn có thể chặn lượt thu.
  Căn cứ: Hiện chưa gây hại cho người dùng và không mất hay lộ dữ liệu; đây là lỗ hổng phòng ngừa, bổ sung bài kiểm sau khá rẻ.
  file: `pipeline/scripts/quet-muc-s06.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét LỚP nhưng chỉ có điểm-case): «đúng từng tin như bản trước vòng» chỉ so bản ghi tin[0]**
  Người dùng thấy gì: Nếu một thay đổi sau này làm sai nội dung hay số trang của phần lớn tin thu về, bài kiểm tự động vẫn báo đạt.
  Căn cứ: Chưa thấy tin nào đang bị sai, đây là lỗ hổng phòng ngừa; không lộ dữ liệu và bổ sung bài kiểm sau khá rẻ.
  file: `pipeline/scripts/s06-thu-do-ca-luot.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét LỚP nhưng chỉ có điểm-case): «403/429 ném qua» chỉ thử 429, không ca nào có mã 403**
  Người dùng thấy gì: Nếu sau này bộ thu không còn dừng ngay khi nguồn từ chối truy cập, bài kiểm tự động không phát hiện và việc gọi tiếp có thể khiến bị chặn nặng hơn.
  Căn cứ: Hiện chưa gây hại cho người dùng và không mất hay lộ dữ liệu; đây là lỗ hổng phòng ngừa, thêm một ca kiểm sau rất rẻ.
  file: `pipeline/scripts/quet-muc-s06.test.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
