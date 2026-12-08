# Review findings: s01-bat-lich-can-da-roi

## Trong hợp đồng

- **Bộ thu bỏ hẳn căn «đã rời»/«trống» khỏi bản thô, trái hợp đồng «căn đã rời đi tới transform kèm cờ» và luật diễn giải nằm ở pipeline**
  AC: AC-7
  file: `collector/src/collectors/airbnb-listing.ts:397`
  severity: high
  source: conventions
  detail: Ở lối chạy theo tệp ID, collectBatch phân loại trang trong bộ thu. Khi kết quả là daRoi hoặc trong, hàm chỉ tăng stats rồi `continue`, không `items.push`. Vì vậy căn đã rời không bao giờ có trong snapshot thô, cũng không vào stg_abnb_listings. Có ba hệ quả. (1) Luật bất biến 1 nói mọi diễn giải nằm ở pipeline, collector chỉ ghi. Ở đây collector tự kết luận rồi bỏ dữ liệu thô. (2) contract.md (mục «Ai đọc đầu ra này phía sau») ghi «Căn đã rời đi tới transform kèm cờ; transform lọc theo cờ «đã rời»». Lệnh đo AC-7 cũng đếm da_roi bằng `payload::text like '%Permission denied%'` trên stg_abnb_listings. Với mã mới, các dòng đó không còn, nên da_roi của lượt đo sau gộp luôn bằng 0. Số đã rời chỉ còn trong chú thích coverage, và AC-7 «số đã rời được đếm riêng» không đo được bằng lệnh đã ghi. Probe ban-tho.mjs chỉ chứng AC-4 trên snapshot cũ do mã cũ ghi, nên không bắt được lỗ này. (3) Căn đã rời hay trống không gọi onCaptured nên không vào doneIds. Mỗi lần chạy lại cùng tệp ID, bộ thu nạp lại các căn đó từ nguồn và tốn lượt gọi tới S01.
  rationale: AC-7 đòi số căn đã rời được đếm riêng bằng lệnh đo trên bảng căn; nếu bộ thu không ghi căn đã rời thì số đó luôn bằng 0 và AC-7 không đo được.

- **Theo tệp ID: checkpoint doneIds dùng chung với hàng đợi discovery nên căn trong tệp bị bỏ qua mà không báo, và số «còn» tính sai**
  AC: AC-5
  file: `collector/src/collectors/airbnb-listing.ts:96`
  severity: medium
  source: bugs
  detail: Checkpoint được đặt khoá theo `${city.id}__${collector.id}` (scheduler.ts:39), nên lối hàng đợi theo tệp ID (S01_LISTING_ID_FILE) và lối discovery cũ dùng chung một mảng `doneIds`. `todo = [...ids].filter(id => !doneIds.has(id))` vì vậy loại luôn những ID trong tệp đã thu ở một lượt discovery trước đó (chẳng hạn các lượt 22/11) hoặc ở một nấc trước. Không có dòng log nào báo việc này: lượt vẫn ghi «hàng đợi=N», nhưng số căn được thử ít hơn N. Điều này trái với ý đồ ghi trong chú thích, «danh sách đưa vào là phạm vi đã chọn, không cắt âm thầm». Cũng vì dùng chung, `remaining = ids.size - doneIds.size` ở dòng 255 trừ đi cả các ID discovery không có trong tệp, nên ghi chú coverage «còn X id» có thể sai, thậm chí ra số âm. Ngoài ra, căn đã rời, căn trống và căn bị chặn không bao giờ được thêm vào doneIds, nên mỗi lượt chạy lại cùng tệp sẽ gọi nguồn lại cho đúng những căn đó.
  rationale: AC-5 đòi lượt theo tệp ID thử đủ số ID trong tệp; việc bỏ qua âm thầm các ID đã nằm trong checkpoint làm AC này thất bại.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **firstWindow vẫn đọc cứng khoá lịch cũ nên lượt thử lại giá im lặng không chạy với tên truy vấn lịch mới**
  Người dùng thấy gì: Với một số căn, nếu nguồn trả lịch theo kiểu mới thì bước thử lại để lấy giá có thể không chạy, nên căn có lịch nhưng thiếu giá mà không có thông báo.
  Căn cứ: Chỉ ảnh hưởng phần giá của một số căn, không mất lịch, và lượt đo thật sau gộp sẽ cho biết có xảy ra thật không; sửa sau rẻ.
  file: `collector/src/collectors/airbnb-listing.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): ca «khoá node khác» của calendarMonthsOf dựng payload theo giả định, không rút từ phản hồi thật bộ thu ghi**
  Người dùng thấy gì: Bài kiểm tra cho kiểu lịch mới dùng dữ liệu tự dựng nên xanh chưa chứng minh được nguồn thật trả đúng dạng đó.
  Căn cứ: Giới hạn này đã được hợp đồng khai trước và sẽ được kiểm chứng bằng lượt đo thật, không làm mất dữ liệu của người dùng.
  file: `pipeline/tests/import-s01-lich.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): ca «hỏi lại với hai đêm trống» chỉ dựng lịch dưới đúng khoá cứng mà firstWindow đọc**
  Người dùng thấy gì: Bài kiểm tra bước thử lại tìm giá chỉ chạy với lịch kiểu cũ nên không báo trước nếu kiểu lịch mới làm bước này hỏng.
  Căn cứ: Chỉ là khoảng trống kiểm thử, không ảnh hưởng người dùng trực tiếp, và lượt đo thật sau gộp sẽ lộ ra nếu có vấn đề.
  file: `collector/src/test/s01-hang-doi-id.test.ts`
  severity: medium
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).

