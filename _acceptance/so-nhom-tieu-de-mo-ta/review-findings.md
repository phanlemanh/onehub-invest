# Review findings: so-nhom-tieu-de-mo-ta (round 1)

## Trong hợp đồng

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Route source-groups/title không chặn khi chạy ngoài máy thu hoặc trước khi áp 142, nên GET ném lỗi không được bắt**
  Người dùng thấy gì: Nếu ai đó mở chức năng sửa tiêu đề nhóm trên bản cloud, hoặc trên máy thu trước khi áp bản cập nhật cơ sở dữ liệu, họ sẽ thấy lỗi máy chủ chung chung thay vì thông báo rõ ràng. Không có dữ liệu nào bị hỏng hay lộ.
  Căn cứ: Chức năng này chỉ dành cho máy thu và chỉ nằm ngắn hạn giữa lúc gộp và lúc áp, nên chỉ ít người gặp. Hậu quả chỉ là một thông báo lỗi kém rõ, không mất hay lộ dữ liệu, và hết khi áp xong bản cập nhật.
  file: `app/src/app/api/v1/ops/source-groups/title/route.ts`
  severity: medium
  Đề xuất: known-limits

- **Chú thích đầu thư viện nói set-title đi qua route source-groups, sai với code**
  Người dùng thấy gì: Người đọc mã sau này có thể hiểu nhầm thao tác sửa tiêu đề nằm ở nhóm quyền quản trị. Người dùng cuối không thấy gì khác.
  Căn cứ: Không ảnh hưởng người dùng, chức năng chạy đúng; chỉ là một dòng chú thích lệch, sửa lúc nào cũng rẻ khi đụng tới tệp này.
  file: `app/src/lib/so-nhom-tieu-de.ts`
  severity: low
  Đề xuất: wont-fix

- **dot-bien-app.mjs counts any failure as a caught mutant and never checks the pinned message**
  Người dùng thấy gì: Bộ kiểm tra tự động có thể báo đạt dù một lỗi cố ý chèn vào bị bắt vì lý do khác với lý do đã hứa. Người dùng không gặp gì trực tiếp, nhưng độ tin của bằng chứng nghiệm thu thấp hơn ghi.
  Căn cứ: Chỉ làm bằng chứng kiểm thử lỏng hơn công bố, không đụng dữ liệu hay người dùng cuối; người duyệt tự soi lại được và sửa bộ thử sau không tốn nhiều.
  file: `_acceptance/so-nhom-tieu-de-mo-ta/probes/dot-bien-app.mjs`
  severity: medium
  Đề xuất: known-limits

- **dot-bien-app.mjs --chi with an unknown mutant code passes with 0 mutants**
  Người dùng thấy gì: Nếu người chạy bộ thử gõ nhầm mã, nó báo đạt mà thực tế không thử gì. Người dùng cuối không bị ảnh hưởng.
  Căn cứ: Chỉ xảy ra khi chạy tay với tham số sai, người chạy thấy ngay con số 0 đột biến; sửa rất rẻ nhưng hậu quả gần như không có.
  file: `_acceptance/so-nhom-tieu-de-mo-ta/probes/dot-bien-app.mjs`
  severity: low
  Đề xuất: wont-fix

- **Assertion âm-tính-một-mình / không ghim thông điệp: probe đột biến app chỉ đòi 'ca đỏ', không kiểm thông điệp ghim mà evals hứa**
  Người dùng thấy gì: Bằng chứng cho thấy bộ kiểm tra bắt được lỗi cố ý có thể không chứng minh đúng từng lỗi bị bắt đúng chỗ. Người dùng cuối không thấy ảnh hưởng.
  Căn cứ: Chỉ làm giảm độ chắc của bằng chứng kiểm thử, không ảnh hưởng dữ liệu hay người dùng cuối; chức năng chính vẫn được các ca thử riêng kiểm.
  file: `_acceptance/so-nhom-tieu-de-mo-ta/probes/dot-bien-app.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
