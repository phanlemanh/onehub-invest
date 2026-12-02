# Review findings: deals-cloud-tai-cham (round 2)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Test CG19 ghi fixture và chạy xepHangGia thẳng vào DB chung của bộ `npm test` app, lệch khuôn dbCa của các tệp CG10/CG16**
  Người dùng thấy gì: Khi chạy cả bộ kiểm thử, bài kiểm tra của tính năng này có thể ghi dữ liệu thử vào cơ sở dữ liệu dùng chung và làm các bài kiểm tra khác chạy song song đọc nhầm hoặc bị chặn. Người dùng cuối không bị ảnh hưởng, chỉ có thể làm bộ kiểm thử đôi khi đỏ thất thường.
  Căn cứ: Chỉ ảnh hưởng môi trường kiểm thử của đội, không chạm dữ liệu hay màn hình của người dùng, và chạy lại là hết; sửa sau vẫn rẻ.
  file: `app/tests/deals-cloud-tai-cham.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Probe ghi tạm bản deals.ts cũ vào app/src/lib (cây mã nguồn của app)**
  Người dùng thấy gì: Nếu công cụ đo bị ngắt giữa chừng, một tệp tạm có thể nằm lại trong mã nguồn và bị commit nhầm. Người dùng cuối không thấy gì.
  Căn cứ: Hiếm xảy ra, chỉ ảnh hưởng người phát triển, thấy ngay khi xem thay đổi và xoá tay được trong vài giây.
  file: `_acceptance/deals-cloud-tai-cham/probes/do-cloud-sau.ts`
  severity: low
  Đề xuất: wont-fix

- **Probe E3: crumb chỉ đo khoaCanTinSql, bỏ câu tra tin «Giá tốt · suy ra» mà evals E3 hứa đo**
  Người dùng thấy gì: Trang một căn khi tin thuộc nhánh «Giá tốt · suy ra» chưa có số đo tốc độ riêng, nên chưa chắc chắn nó nhanh như nhánh còn lại. Máy thu hiện chưa có dữ liệu cho nhánh này.
  Căn cứ: Nhánh này chưa có dữ liệu thật nên người dùng chưa gặp, và nếu chậm chỉ làm một trang tải lâu, tải lại được; ghi là giới hạn đã biết là đủ.
  file: `_acceptance/deals-cloud-tai-cham/probes/khop-khoa-can.ts`
  severity: medium
  Đề xuất: known-limits

- **--pha-thu min-max của khop-khoa-can không chạm được câu đọc nhẹ và cây vị trí**
  Người dùng thấy gì: Một phép thử cố ý làm sai để kiểm tra bộ kiểm có phát hiện được hay không lại không tác động tới các câu quan trọng nhất, nên bằng chứng «đã thử phá» yếu hơn lời mô tả. Người dùng cuối không bị ảnh hưởng.
  Căn cứ: Không đụng dữ liệu hay màn hình người dùng, chỉ làm bằng chứng kiểm thử kém thuyết phục hơn; ghi lại là đủ.
  file: `_acceptance/deals-cloud-tai-cham/probes/khop-khoa-can.ts`
  severity: low
  Đề xuất: known-limits

- **do-cloud-sau --pha-thu chỉ đo câu cũ một lượt, trong khi E4 hứa ba lượt**
  Người dùng thấy gì: Phép thử cố ý làm chậm chỉ đo một lần thay vì ba như mô tả, nhưng kết luận vẫn đúng. Người dùng không bị ảnh hưởng.
  Căn cứ: Kết quả không sai, chỉ lệch lời mô tả; sửa tốn công mà không đổi gì cho người dùng.
  file: `_acceptance/deals-cloud-tai-cham/probes/do-cloud-sau.ts`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 5, tuyên ma trận nhưng thiếu phần tử: E3 hứa đo 'hai câu tra một tin của trangCuaCan', probe chỉ đo một câu**
  Người dùng thấy gì: Phần đo tốc độ trang một căn bao phủ ít hơn mô tả trong tài liệu kiểm: một trong hai câu tra chưa được đo. Người dùng chỉ có thể gặp trang một căn chậm ở nhánh chưa đo.
  Căn cứ: Hợp đồng đã ký chỉ đòi một câu, nhánh còn lại chưa có dữ liệu thật; hậu quả nếu có chỉ là một trang chậm, tải lại được.
  file: `_acceptance/deals-cloud-tai-cham/probes/khop-khoa-can.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4, assertion âm tính đứng một mình: E5 kiểm 'diff không có db/migrations' bằng test -z, không có đối chứng dương và mất tác dụng sau khi gộp**
  Người dùng thấy gì: Phép kiểm «không đổi cấu trúc dữ liệu» có thể báo xanh vô điều kiện sau khi thay đổi đã vào nhánh chính, nên chạy lại về sau không còn giá trị. Người dùng không bị ảnh hưởng.
  Căn cứ: Chỉ ảnh hưởng độ tin cậy của lần kiểm lại sau này, không làm mất dữ liệu hay hỏng màn hình; lúc soát trước khi gộp vẫn đúng.
  file: `_acceptance/config.yaml`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4, chiều đỏ không bắn được: cờ --pha-thu min-max của khop-khoa-can.ts không chạm câu đọc nhẹ và cây vị trí**
  Người dùng thấy gì: Một phép thử cố ý làm sai không có tác dụng với hai câu chính, nên chưa chứng minh được bộ kiểm bắt được lỗi ở đó. Người dùng cuối không bị ảnh hưởng.
  Căn cứ: Chỉ làm bằng chứng kiểm thử yếu hơn quảng cáo, không đụng dữ liệu hay màn hình người dùng; ghi lại là đủ.
  file: `_acceptance/deals-cloud-tai-cham/probes/khop-khoa-can.ts`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
