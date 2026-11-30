## Trong hợp đồng

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): trạng thái ST-khoang-gia-error đo bằng grep mã nguồn, không dựng HTML**
  AC: AC-8
  file: `app/tests/khoang-gia-m2-suy-ra.test.tsx:398`
  severity: medium
  source: measurement
  detail: E9 hứa «mỗi trạng thái ST-khoang-gia-* một ca trên HTML dựng thật … lỗi có «Thử lại»». Nhưng ca lỗi ở dòng 398-402 chỉ đọc tệp: `readFileSync(.../region-error.tsx).includes("Thử lại")` và `assert.match(readFileSync(page.tsx), /<RegionError[\s\S]*<Suspense/)` trên src/app/ops/deals/page.tsx và [offerId]/page.tsx. Không ca nào dựng RegionError hay trang khi getDealsTrang hoặc getDeal ném lỗi (ca AC-7 (4) chỉ kiểm lớp dữ liệu ném 40001). Mã nguồn còn chữ «Thử lại» và còn chuỗi `<RegionError … <Suspense` thì ca vẫn xanh, kể cả khi vùng lỗi không bọc đúng thành phần đọc bảng mới hoặc nút không hiện ra. Đó là đo chỉ dẫn trong mã, không đo đầu ra.
  Lý do vào hợp đồng: AC-8 đòi mỗi trạng thái ST-khoang-gia-* dựng ra màn và lỗi có «Thử lại»; ca lỗi chỉ đọc mã nguồn nên chưa chứng minh được AC.

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra) và chuỗi có mặt không gắn vị trí: dòng giá của sheet**
  AC: AC-5
  file: `app/tests/khoang-gia-m2-suy-ra.test.tsx:425`
  severity: medium
  source: measurement
  detail: Ca «cột Giá của bảng và dòng giá của sheet» rẽ theo `if (hs.includes("2,4 tỷ") || hs.includes("Căn thử"))`. Nhánh else (dòng 430-432, chú thích nói sheet dựng qua portal nên HTML tĩnh không có thân, tức nhánh này mới là nhánh chạy) bỏ hẳn đầu ra, chỉ regex mã nguồn deal-sheet.tsx `/\{trM2\(d\.pricePerm2\) \?\? \(d\.khoangSuyRa \? chuKhoangGiaM2…/`. Nhánh if cũng không đo được dòng giá: `hs.includes("29–39 tr/m² · suy ra")` khớp luôn chữ «Khoảng giá/m² 29–39 tr/m² · suy ra» trong khối «Vì sao giá tốt» do DealBody vẽ (deal-body.tsx dòng 75, 117), nên dòng giá không in khoảng thì ca vẫn xanh. Lời hứa là chữ ấy nằm ở dòng giá, còn assert chỉ kiểm chuỗi có mặt đâu đó trong HTML.
  Lý do vào hợp đồng: AC-5 đòi cột giá/m² ghi «a–b tr/m² · suy ra»; ca kiểm chữ có mặt ở chỗ khác trong HTML nên không chứng minh đúng cột giá.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **«Căn cùng tiêu chí»: số trên bảng tính có tin suy ra, còn danh sách trong sheet thì không**
  Người dùng thấy gì: Mở chi tiết một tin «Giá tốt · suy ra», tab «Căn cùng tiêu chí» có số đếm trên nhãn nhưng bên trong báo 0 căn hoặc thiếu căn. Người vận hành thấy hai con số lệch nhau.
  Căn cứ: Lỗi chỉ làm lệch số ở một tab phụ trên màn vận hành, không mất hay lộ dữ liệu, người dùng vẫn xem được căn ở chỗ khác; sửa nhỏ nhưng nên làm trong một hàng riêng.
  file: `app/src/lib/deals.ts`
  severity: medium
  Đề xuất: new-contract

- **Cột enum mới ly_do, kind của bảng 121 không có CHECK**
  Người dùng thấy gì: Bảng lưu khoảng giá chưa tự chặn được giá trị lạ ở hai cột phân loại. Hiện chỉ có bước chấm của hệ thống ghi vào nên người dùng chưa gặp ảnh hưởng nào.
  Căn cứ: Chưa có đường nào ghi giá trị sai và người dùng không thấy hậu quả; thêm ràng buộc sau này vẫn rẻ nên ghi lại là giới hạn đã biết.
  file: `db/migrations/121_offer_inferred_price_range.sql`
  severity: low
  Đề xuất: known-limits

- **«Căn cùng tiêu chí» của sheet bỏ tin «Giá tốt · suy ra», lệch với số đếm trên trang**
  Người dùng thấy gì: Badge của tab «Căn cùng tiêu chí» ghi N căn nhưng mở ra thì báo 0 căn với tin suy ra, hoặc thiếu các tin suy ra cùng phường. Người vận hành tưởng căn đã biến mất.
  Căn cứ: Gây hiểu nhầm trên màn vận hành nhưng không mất dữ liệu, tải lại không đổi được; gộp sửa cùng t1 trong một hàng riêng là gọn nhất.
  file: `app/src/lib/deals.ts`
  severity: medium
  Đề xuất: new-contract

- **lyDoRoi nói sai lý do khi tin «Giá tốt · suy ra» rời danh sách vì quá hạn hay vì giảm quá 50%**
  Người dùng thấy gì: Khi tin suy ra đã quá hạn hoặc giảm quá 50%, trang một căn báo «Thiếu giá hoặc diện tích» thay vì lý do thật. Người vận hành hiểu sai vì sao tin rời danh sách.
  Căn cứ: Chỉ sai câu giải thích ở trường hợp hiếm, số liệu và danh sách vẫn đúng; không gây mất dữ liệu nên ghi lại và sửa khi có dịp.
  file: `app/src/lib/deals-chi-tiet.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (thông điệp không ghim): đột biến «nuốt mọi lỗi» của AC-7 đỏ bằng một assert vô danh, thông điệp không nêu mã lỗi**
  Người dùng thấy gì: Bài kiểm tra bắt lỗi nuốt sai báo đỏ bằng thông điệp chung chung, khó đọc hơn. Người dùng cuối không bị ảnh hưởng.
  Căn cứ: Chỉ làm thông báo của bài kiểm tra kém rõ, sản phẩm vẫn chạy đúng; sửa không đáng công.
  file: `app/tests/khoang-gia-m2-suy-ra.test.tsx`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
