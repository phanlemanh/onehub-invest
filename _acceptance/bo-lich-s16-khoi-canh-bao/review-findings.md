# Review findings: bo-lich-s16-khoi-canh-bao (round 2)

## Trong hợp đồng

Không có mục nào ở vòng này.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Test HT93-AC-1 chép cứng cả bảng job, tạo bảng viết tay thứ hai mà quy ước «thêm job sửa ba chỗ» không nhắc: job mới hay đổi ngưỡng hợp lệ sẽ làm CI đỏ**
  Người dùng thấy gì: Lần sau ai thêm job hay đổi ngưỡng cảnh báo cho đúng quy trình thì kiểm tra tự động vẫn báo đỏ, dưới tên của việc gỡ lịch S16, và thay đổi đó bị kẹt cho tới khi sửa thêm một chỗ không được hướng dẫn.
  Căn cứ: Không ảnh hưởng cảnh báo đang chạy và không mất dữ liệu, nhưng người làm việc sau sẽ vấp; lỗi hiện ra rõ ngay và sửa rẻ.
  file: `scripts/canh-bao-bo-lich-s16.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Sổ tay «Bật lại một lịch đã bỏ» không dặn khôi phục ca VH5-AC-3 mã 40 của S16 mà diff này đã gỡ**
  Người dùng thấy gì: Nếu bật lại lịch S16 theo đúng sổ tay thì cảnh báo vẫn làm việc, nhưng không còn phép kiểm nào bảo đảm rằng lượt kết thúc theo kiểu được bỏ qua sẽ không gây báo động giả.
  Căn cứ: Chỉ có tác dụng nếu lịch được bật lại, cấu hình vẫn được giữ đúng, không mất dữ liệu và bổ sung sau rất rẻ.
  file: `docs/ops/canh-bao-day.md`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1 (đo CHỈ DẪN thay vì ĐẦU RA): ca HT93-AC-3 thứ ba chỉ so chữ của lệnh kiểm trong sổ tay, không chạy lệnh ấy trên trạng thái mà bộ đẩy ghi**
  Người dùng thấy gì: Nếu sau này lệnh kiểm ghi trong sổ tay bị viết sai, kiểm tra tự động không phát hiện, và người bật lại lịch có thể bỏ sót lượt chạy hỏng đầu tiên.
  Căn cứ: Đây là lỗ hổng của phép kiểm chứ chưa có lỗi nào người dùng đang gặp; chỉ đáng kể khi lịch được bật lại và sổ tay bị sửa.
  file: `scripts/canh-bao-bo-lich-s16.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 6 (đo cây cố định của tác giả thay vì cây đang kiểm): pham-vi.mjs đứng ở HEAD tách rời hay nhánh tên khác thì chỉ so hai commit ghi cứng, vẫn in ĐẠT**
  Người dùng thấy gì: Khi chạy phép kiểm phạm vi ở chỗ khác với nhánh của việc này, nó vẫn báo đạt dù có thể đã có tệp ngoài phạm vi bị sửa, khiến người duyệt yên tâm nhầm.
  Căn cứ: Không ảnh hưởng sản phẩm đang chạy và không mất dữ liệu; trên đúng nhánh của việc này phép kiểm vẫn bắt được tệp ngoài phạm vi.
  file: `_acceptance/bo-lich-s16-khoi-canh-bao/rang/pham-vi.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm tính thiếu đối chứng cho phần bị lọc): «0 dòng nhắc s16-thuoc-tinh» chỉ soi bản tóm tắt của chay-kho, không soi đầu ra thô của lượt khô**
  Người dùng thấy gì: Phép kiểm trên máy thu có thể không thấy một dòng cảnh báo còn nhắc lịch S16 đã gỡ, và báo đạt trong khi nhật ký vẫn còn dòng thừa.
  Căn cứ: Hậu quả nhẹ, cùng lắm còn một dòng nhật ký thừa, không mất hay lộ dữ liệu, và đã được ghi nhận từ vòng soát trước.
  file: `_acceptance/bo-lich-s16-khoi-canh-bao/rang/may-thu.sh`
  severity: low
  Đề xuất: known-limits

## Chi tiết kỹ thuật của các mục ngoài hợp đồng

### Bảng job chép cứng trong test HT93-AC-1

Vị trí `scripts/canh-bao-bo-lich-s16.test.mjs:52`, nguồn conventions. Quy ước hiện có chỉ một bảng viết tay làm mỏ neo (`scripts/canh-bao-job.test.mjs:287`: thêm job thì sửa ba chỗ). Diff thêm `TRUOC`, bản chép 20 dòng; test đòi `lech(BANG_JOB)` rỗng và `BANG_JOB.length === 19`. Tệp chạy ở mọi PR qua `.github/workflows/ci-test.yml:232`. Người soát đã thử trên bản chép tạm: thêm dòng `job-moi` thì HT93-AC-1 đỏ, ba ca còn lại xanh. Hướng sửa: test thường trực chỉ giữ phần «S16 không ở bảng nào» và các ca AC-3, chuyển phép so bảng cũ vào `rang/` trên commit cố định.

### Sổ tay không dặn khôi phục ca mã 40

Vị trí `docs/ops/canh-bao-day.md:261`, nguồn conventions. Diff bỏ cặp `["s16-thuoc-tinh", 40]` khỏi ca «VH5-AC-3 mã không tính». Bước 2 của sổ tay dặn xoá `scripts/canh-bao-bo-lich-s16.test.mjs`, tệp chứa ca duy nhất còn thử hành vi mã 40. Hướng sửa: thêm vào bước 2 việc trả cặp ấy về vòng lặp. Mục này đã có ở vòng 1 và vẫn còn ở HEAD.

### Lệnh kiểm trong sổ tay chỉ được so chữ

Vị trí `scripts/canh-bao-bo-lich-s16.test.mjs:130`, nguồn measurement. Ca khớp regex trên chữ sổ tay, không chạy lệnh, không kiểm đường khoá `.job.job[...]`. Người soát đã thử trên bản chép tạm: đổi đường khoá thành `.SAI[...]` và đổi giá trị mong đợi `0` thành `7`, cả 4 ca HT93 vẫn xanh. Hướng sửa: rút lệnh từ sổ tay rồi chạy trên trạng thái do `xetJob` sinh.

### Phép kiểm phạm vi khi đứng ngoài nhánh của hàng

Vị trí `_acceptance/bo-lich-s16-khoi-canh-bao/rang/pham-vi.mjs:97`, nguồn measurement. HEAD chỉ được xét khi tên nhánh đúng bằng hằng `NHANH`; còn lại so hai commit của `moc.json`. Người soát đã thử trên bản clone tạm có commit sửa `scripts/dead-man.test.mjs` và thêm dòng vào `job.mjs`: HEAD tách rời và nhánh tên khác đều báo đạt, đúng tên nhánh thì bắt được cả hai tệp. `evals.yaml` E4 có khai chế độ so hai commit cố định.

### Lượt khô chỉ được soi qua bản tóm tắt

Vị trí `_acceptance/bo-lich-s16-khoi-canh-bao/rang/may-thu.sh:63`, nguồn measurement. `grep` soi stdout của `chay-kho.mjs`, tệp này không in đầu ra thô của lượt khô, nên một dòng WARN khác nhắc S16 có thể bị bỏ trước khi tới phép kiểm. Mục này đã ghi ở vòng 1 và mã chưa đổi.

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
