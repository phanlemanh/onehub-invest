# Review findings: luot-chay-tren-ops (round 1)

## Trong hợp đồng

- **Bước chưa khai thật sự mất số thứ tự: màn hiện «bước (chưa có nhãn)», không phải «bước n/N (chưa có nhãn)» như AC-5 và thiết kế §4** — `app/src/lib/luot-chay.ts:78` · medium · AC: AC-5
  `chuBuoc` bỏ cả phần « n/N» khi `so === null`. Bên ghi sổ (pipeline/so-luot-chay/gom.mjs:21, `steps.indexOf(r.step) + 1 || null`) ghi `step_no` NULL cho đúng những bước chưa khai. Ca LCO-AC-6 giữ danh mục app bằng danh mục bên ghi, nên với bảy tác vụ đã đo, bước chưa có nhãn trên thực tế cũng là bước chưa khai, tức `step_no` NULL. Kịch bản: tệp bọc thêm một bước mà job.mjs chưa kịp khai, bước ấy hỏng. Màn chỉ ghi «hỏng ở bước (chưa có nhãn)», người vận hành không biết là bước thứ mấy. AC-5 và chú thích ở luot-chay.ts:74 đều hứa «bước 3/6 (chưa có nhãn)». Ca LCO-AC-5 vẫn xanh vì bước «buoc-chua-nhan» được khai trong `steps` của bên ghi nên có `step_no`; ca chưa cấy bước vắng mặt trong `steps`. Cần suy số thứ tự từ vị trí trong lượt, hoặc nêu ít nhất tổng số bước, và thêm ca cho `step_no` NULL.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Tab chấm đỏ «Có lượt hỏng» và cột «Lượt hỏng» gom cả tác vụ chỉ có lượt «Dừng giữa chừng», lệch từ vựng vừa thêm vào CONTEXT.md**
  Người dùng thấy gì: Mục «Có lượt hỏng» liệt kê cả tác vụ chỉ bị dừng giữa chừng mà không hỏng lần nào, nên số trên mục lớn hơn số tác vụ thật sự hỏng.
  Căn cứ: Người vận hành có thể hiểu nhầm mức độ hỏng nhưng mở hàng ra vẫn thấy đúng loại của từng lượt, không mất hay lộ dữ liệu, và đổi chữ sau này rất rẻ.
  file: `app/src/components/ops/collections/luot-chay.tsx`
  severity: low
  Đề xuất: known-limits

- **E11 thiếu `app/src/lib/luot-chay*.ts` trong `paths`, nên đổi nhãn hay câu đọc không làm bằng chứng màn hình cũ đi**
  Người dùng thấy gì: Nếu về sau chữ hay cách đọc trên màn bị đổi, ảnh chụp nghiệm thu cũ vẫn được coi là còn đúng, nên có thể không ai chụp lại để kiểm.
  Căn cứ: Người dùng hiện tại không bị ảnh hưởng, các phép đo khác cùng phần này vẫn được chạy lại khi mã đổi, và bổ sung khai báo sau này rất rẻ.
  file: `_acceptance/luot-chay-tren-ops/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Chú thích «chỉ ghi giờ từ …» lấy mốc sớm nhất của mọi tác vụ, sai với tác vụ bắt đầu ghi giờ muộn hơn**
  Người dùng thấy gì: Câu chú thích nói nhật ký ghi giờ từ một ngày chung, nhưng tác vụ bắt đầu ghi muộn hơn vẫn có ô trống sau ngày đó, và có lúc chú thích biến mất dù còn ô chưa ghi giờ.
  Căn cứ: Từng ô ngày vẫn hiện đúng trạng thái, chỉ câu giải thích gây khó hiểu, không mất hay lộ dữ liệu, và sửa sau rẻ.
  file: `app/src/components/ops/collections/luot-chay.tsx`
  severity: low
  Đề xuất: known-limits

- **Ngăn ghi «11 bước mỗi lượt» cho Đồng bộ máy chủ, trong khi lượt chỉ 1 hoặc 4 bước vẫn được tính «Xong»**
  Người dùng thấy gì: Phần chi tiết của Đồng bộ máy chủ ghi mỗi lượt có 11 bước, nên người vận hành có thể tưởng lượt «Xong» đã chạy đủ, trong khi có lượt đã bỏ qua các bước đo.
  Căn cứ: Có thể làm người đọc tin nhầm rằng việc đo vừa chạy, nhưng chỉ ở một tác vụ, không làm sai hay mất dữ liệu, và đổi câu chữ rất rẻ.
  file: `app/src/components/ops/collections/luot-chay-ngan.tsx`
  severity: low
  Đề xuất: known-limits

- **Client lấy bằng db.connect() không có listener 'error': DB đứt giữa câu đọc sinh uncaughtException ngoài try/catch**
  Người dùng thấy gì: Khi kho dữ liệu đứt giữa lúc đọc, màn vẫn báo lỗi và cho thử lại, chỉ có thêm một dòng lỗi lạ trong nhật ký máy chủ; công cụ chạy ngoài màn hình thì có thể bị tắt ngang.
  Căn cứ: Người dùng màn hình không thấy khác biệt và tự thử lại được, không mất hay lộ dữ liệu, và cùng kiểu này đã có sẵn ở vài chỗ khác.
  file: `app/src/lib/luot-chay-doc.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (assert mất QUAN HỆ giữa các giá trị): E10 so đa tập «nguồn:lượt:hỏng» đã sắp xếp, bỏ tên tác vụ, trong khi hứa «số lượt TỪNG TÁC VỤ» bằng câu đếm độc lập**
  Người dùng thấy gì: Phép kiểm trên bản chép dữ liệu thật không phát hiện được trường hợp số lượt của hai tác vụ cùng nguồn bị đổi chỗ cho nhau.
  Căn cứ: Chưa thấy số nào hiển thị sai, đây là khoảng hở của phép kiểm chứ không phải của màn, không lộ dữ liệu; người ký cần biết bằng chứng cho lời hứa theo từng tác vụ còn yếu.
  file: `_acceptance/luot-chay-tren-ops/probes/ban-chep.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 (đo khâu trung gian thay vì ĐẦU RA): E1 tuyên «Trang dựng ra: số lượt, giờ, thời lượng, kết quả từng lượt» bằng SQL độc lập, nhưng ca chỉ so đối tượng của bộ đọc; trên màn chỉ đếm số hàng**
  Người dùng thấy gì: Nếu giờ, thời lượng hay kết quả của từng lượt bị hiển thị sai trên màn, bộ kiểm tự động hiện tại có thể vẫn báo đạt.
  Căn cứ: Chưa thấy lỗi hiển thị nào, đây là khoảng hở của phép kiểm và thêm sau được; người ký nên biết riêng cột thời lượng chưa được kiểm tự động trên màn.
  file: `app/tests/luot-chay.test.tsx`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
