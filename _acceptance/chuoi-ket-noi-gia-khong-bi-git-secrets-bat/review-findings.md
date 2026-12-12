# Review findings: chuoi-ket-noi-gia-khong-bi-git-secrets-bat

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Probe E3 bỏ lại worktree git tạm khi đỏ: process.exit trong loi() bỏ qua khối finally**
  Người dùng thấy gì: Khi lượt chấm này báo đỏ, nó để lại một bản kho tạm chưa dọn trên máy. Người chạy phải dọn tay trước khi chạy lại. Kết quả chấm không sai.
  Căn cứ: Chỉ để rác trên máy chấm ở đúng lượt đỏ, không mất dữ liệu và không ảnh hưởng người dùng; tự dọn được bằng một lệnh, sửa sau cũng rẻ.
  file: `_acceptance/chuoi-ket-noi-gia-khong-bi-git-secrets-bat/probes/mat-khau-lo.mjs`
  severity: medium
  Đề xuất: known-limits

- **Probe E2 bỏ lại bản chép cây trong thư mục tạm khi đỏ (cùng lỗi process.exit trong try/finally)**
  Người dùng thấy gì: Khi lượt chấm đỏ, một bản chép tạm của mã nguồn còn nằm lại trên máy chấm. Chỉ tốn chỗ, không làm sai kết quả.
  Căn cứ: Hậu quả nhẹ: rác tạm trên máy chấm ở lượt đỏ, người dùng không thấy, xoá tay được, sửa sau không đắt.
  file: `_acceptance/chuoi-ket-noi-gia-khong-bi-git-secrets-bat/probes/dot-bien-thuan.mjs`
  severity: low
  Đề xuất: known-limits

- **E6: kiem-quet-m5 cho phép đổi mọi tệp của hồ sơ sau lượt quét M5, lỏng hơn điều evals.yaml E6 đã hứa**
  Người dùng thấy gì: Sau khi máy M5 quét xong, vẫn có thể sửa vài tệp của hồ sơ nghiệm thu mà bước kiểm vẫn báo đạt. Phần sửa đó có thể chưa được quét bằng bộ quét khoá của M5, nên vẫn có nguy cơ bị chặn lúc đẩy.
  Căn cứ: Nguy cơ chỉ là bị chặn khi đẩy mã, không lộ dữ liệu và không đến tay người dùng cuối; người làm thấy ngay và quét lại được.
  file: `_acceptance/chuoi-ket-noi-gia-khong-bi-git-secrets-bat/probes/kiem-quet-m5.mjs`
  severity: medium
  Đề xuất: known-limits

- **Luật bỏ qua mọi máy localhost bất kể tài khoản, trong khi danh sách cho phép của M5 chỉ nhận đúng tài khoản oneinvest:oneinvest ở localhost:5433**
  Người dùng thấy gì: Một dòng địa chỉ cơ sở dữ liệu giả trỏ về máy cục bộ với tài khoản lạ có thể qua được bước kiểm tự động của kho nhưng vẫn bị máy M5 chặn khi đẩy mã. Người làm sẽ gặp lỗi muộn hơn mong muốn.
  Căn cứ: Chỉ gây chậm trễ lúc đẩy mã, không lộ dữ liệu hay ảnh hưởng người dùng; người làm tự sửa dòng đó được, và hợp đồng đã chủ ý để ngoài phạm vi.
  file: `scripts/lib/chuoi-ket-noi-gia.mjs`
  severity: low
  Đề xuất: known-limits

- **Probe E3 và E2: loi() gọi process.exit(1) bên trong try nên khối finally không chạy, worktree git tạm còn đăng ký trong kho**
  Người dùng thấy gì: Khi lượt chấm đỏ, máy chấm giữ lại bản kho tạm và bản chép mã chưa dọn. Chỉ gây bừa bộn, không làm sai kết quả.
  Căn cứ: Rác tạm ở lượt đỏ trên máy chấm, không ảnh hưởng người dùng, dọn tay được; sửa sau không đắt.
  file: `_acceptance/chuoi-ket-noi-gia-khong-bi-git-secrets-bat/probes/mat-khau-lo.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): CKNG-2 gọi là «mười ba dòng gốc» nhưng thực ra là bản chép lại bằng tay, không lấy từ cây gốc**
  Người dùng thấy gì: Bài kiểm tự động của kho dùng bản viết lại của 13 dòng cũ chứ không phải đúng nguyên văn. Nó vẫn chứng minh bộ kiểm bắt được dạng dòng này, nhưng chưa chứng minh trên đúng dòng gốc.
  Căn cứ: Rủi ro thực tế thấp vì phần địa chỉ giữ nguyên và đã có một phép kiểm khác quét dòng gốc thật; không ảnh hưởng người dùng, chỉ là mô tả hơi quá.
  file: `scripts/chuoi-ket-noi-gia.test.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
