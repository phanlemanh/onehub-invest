# Review findings: luot-ngan-hien-xong-ngay (round 1)

## Trong hợp đồng

Không có finding nào ánh xạ vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **`paths` của E2, E4, E5, E6 thiếu chính tệp mà phép đo chạy, nên bằng chứng không cũ đi khi thước đổi**
  Người dùng thấy gì: Về sau nếu công cụ đo hoặc khuôn nhật ký thay đổi, kết quả nghiệm thu cũ vẫn được coi là còn đúng dù chưa được đo lại.
  Căn cứ: Người dùng không thấy gì khác trên màn và không mất dữ liệu; rủi ro chỉ là lần đổi sau bị bỏ sót, bổ sung sau thì rẻ.
  file: `_acceptance/luot-ngan-hien-xong-ngay/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **`cay_sach` trong ban-chay.json không soi thư mục `rang/` và `probes/` đang dựng dữ liệu và chụp ảnh**
  Người dùng thấy gì: Người xem ảnh nghiệm thu không biết được dữ liệu dựng hay công cụ chụp có bị sửa mà chưa lưu vào kho lúc chụp.
  Căn cứ: Không ảnh hưởng người dùng hay dữ liệu; chỉ làm ảnh chứng yếu đi trong một tình huống hiếm, sửa sau rẻ.
  file: `_acceptance/luot-ngan-hien-xong-ngay/rang/man-chup.mjs`
  severity: low
  Đề xuất: known-limits

- **Chú thích mồ côi: «Đỉnh main lúc nhánh lấy về» nay đứng trên hằng `THU_MUC_NAP`**
  Người dùng thấy gì: Người dùng không gặp gì; chỉ người bảo trì có thể hiểu nhầm một dòng ghi chú trong bộ thử.
  Căn cứ: Không có hậu quả với người dùng hay dữ liệu, không đáng mở việc riêng.
  file: `pipeline/scripts/so-luot-chay-ket-luot.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Nhập thừa `copyFileSync`**
  Người dùng thấy gì: Người dùng không gặp gì; đây chỉ là một dòng thừa trong công cụ kiểm.
  Căn cứ: Không đổi kết quả đo hay hành vi sản phẩm, không đáng tốn một lượt sửa.
  file: `_acceptance/luot-ngan-hien-xong-ngay/rang/log-that.mjs`
  severity: low
  Đề xuất: wont-fix

- **Khai bước mới ở CUỐI chuỗi thì `oldSteps` mất tác dụng: lượt chuỗi cũ đã xong hiện «Dừng giữa chừng»**
  Người dùng thấy gì: Khi sau này một tác vụ được thêm bước mới ở cuối, các lượt cũ đã chạy xong có thể hiện «Dừng giữa chừng» và không tự đổi lại.
  Căn cứ: Hôm nay chưa tác vụ nào bị, nhưng khi xảy ra thì màn Ops báo sai kéo dài và người dùng không tự gỡ được, nên cần xử lý trước lần thêm bước kiểu này.
  file: `pipeline/so-luot-chay/gom.mjs`
  severity: medium
  Đề xuất: new-contract

- **Dấu kết tới muộn không bao giờ được nhận khi dòng cuối trong sổ là bước chưa khai**
  Người dùng thấy gì: Trong trường hợp hiếm có bước mới chưa khai và sổ được ghi đúng lúc lượt sắp kết, một lượt đã xong có thể hiện dở dang mãi.
  Căn cứ: Cần hai điều kiện trùng nhau trong khoảng thời gian rất hẹp và không mất dữ liệu, nhưng trạng thái sai không tự sửa nên đáng ghi lại.
  file: `pipeline/so-luot-chay/nap.mjs`
  severity: low
  Đề xuất: known-limits

- **Các lệnh test thuần trong chay.sh vẫn xanh khi không ca nào khớp mẫu tên**
  Người dùng thấy gì: Nếu sau này một ca thử bị đổi tên hay xoá, phần kiểm ấy có thể biến mất mà vẫn báo đạt.
  Căn cứ: Hiện các ca vẫn chạy đủ nên người dùng không bị ảnh hưởng; rủi ro nằm ở lần sửa sau và vá rẻ.
  file: `_acceptance/luot-ngan-hien-xong-ngay/rang/chay.sh`
  severity: low
  Đề xuất: known-limits

- **`paths` của E1–E7 không gồm kịch bản chấm trong rang/, nên sửa bộ đo không làm bằng chứng cũ đi**
  Người dùng thấy gì: Nếu sau này ai nới lỏng công cụ đo, kết quả đạt cũ vẫn được coi là còn hiệu lực mà không ai được nhắc đo lại.
  Căn cứ: Không ảnh hưởng màn hay dữ liệu của người dùng; chỉ giảm độ tin của bằng chứng khi công cụ đo bị sửa, bổ sung sau rẻ.
  file: `_acceptance/luot-ngan-hien-xong-ngay/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm-tính-một-mình): khẳng định «dấu kết không có căn cứ 0» của khối KIEM không có đối chứng dương, nhánh đo không chạy lần nào**
  Người dùng thấy gì: Bước kiểm sau khi áp lên máy thu có thể không phát hiện được lượt còn đang chạy mà đã hiện «Xong», vì chính phép kiểm ấy chưa từng được thử với ca sai.
  Căn cứ: Không tự gây lỗi cho người dùng nhưng là lưới đỡ lúc áp chưa được chứng minh; người áp nên đối chiếu tay hoặc bổ sung ca thử, chi phí thấp.
  file: `_acceptance/luot-ngan-hien-xong-ngay/rang/ho-so-ap.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm-tính-một-mình): các lệnh lọc ca thuần trong chay.sh xanh cả khi không ca nào khớp mẫu**
  Người dùng thấy gì: Nếu sau này ca thử bị mất hoặc đổi tên, nghiệm thu vẫn báo đạt dù không còn kiểm phần đó.
  Căn cứ: Người dùng chưa bị ảnh hưởng vì các ca hiện vẫn chạy; vá sau rẻ và không đụng dữ liệu.
  file: `_acceptance/luot-ngan-hien-xong-ngay/rang/chay.sh`
  severity: medium
  Đề xuất: known-limits

## Chi tiết kỹ thuật từng lỗi

### 1. `paths` thiếu tệp mà phép đo chạy
`_acceptance/luot-ngan-hien-xong-ngay/evals.yaml:18`, medium, nguồn: conventions.
Kho đặt `stale_scope: paths` và `repin_scope: diff`, nên làn ghim lại chỉ chạy eval có `paths` giao phần đổi. E2 thiếu `so-luot-chay-ket-luot-thuan.test.mjs`, `so-luot-chay-cloud-sync-gia.mjs` và `scripts/lib/job-step.sh`; tệp cuối không có ở eval nào (`staleByPaths` xếp nó vào `skipped`). E4 khai `probes/**` nhưng lệnh chạy `rang/log-that.mjs` và `rang/dem-rieng.py`. E5 thiếu `rang/bo-thu-cu.mjs`. E6 thiếu `rang/ho-so-ap.mjs` và `rang/kiem-ap.mjs`. Chỉ E8 khai `rang/**`.

### 2. `cay_sach` không soi `rang/` và `probes/`
`_acceptance/luot-ngan-hien-xong-ngay/rang/man-chup.mjs:131`, low, nguồn: conventions.
Lệnh kiểm chỉ là `git status --porcelain -- app pipeline db scripts`. Dữ liệu trên màn do `_acceptance/luot-chay-tren-ops/probes/man-nap.mjs` và `rang/man-them.mjs` nạp, ảnh do `man-chup.mjs` chụp. Sửa ba tệp ấy mà chưa commit thì `cay_sach` vẫn true.

### 3. Chú thích mồ côi
`pipeline/scripts/so-luot-chay-ket-luot.test.mjs:23`, low, nguồn: conventions.
Commit 17240398c chuyển mã commit gốc sang `SHA_GOC` nhưng để lại chú thích «Đỉnh main lúc nhánh lấy về: bộ nạp trước vòng này», nay gắn vào `THU_MUC_NAP` (bộ nạp hiện tại), nói ngược nghĩa.

### 4. Nhập thừa `copyFileSync`
`_acceptance/luot-ngan-hien-xong-ngay/rang/log-that.mjs:8`, low, nguồn: conventions.
Nhập từ `node:fs` nhưng không dùng.

### 5. `oldSteps` mất tác dụng khi thêm bước ở cuối
`pipeline/so-luot-chay/gom.mjs:21`, medium, nguồn: bugs.
`hetDay` đòi dòng dấu với mọi dạng còn là đoạn đầu của dạng dài hơn, kể cả `oldSteps`. Bước mới nối vào cuối thì `oldSteps` luôn là đoạn đầu của `steps`, nên lượt đủ chuỗi cũ có `endsRun` false; view 186 trả `open` rồi `incomplete`. Đã chạy thử với cloud-sync thêm bước 12: `gom.mjs` của 1f98ef2bb ra «11/12 endsRun=true», bản của nhánh ra «11/12 endsRun=false». Hai mục đang khai `oldSteps` (s03-nap-15phut, s03-nap-dem) chèn bước ở giữa nên chưa dính.

### 6. Dấu kết tới muộn sau bước chưa khai
`pipeline/so-luot-chay/nap.mjs:55`, low, nguồn: bugs.
`ketCuoi` thoát sớm khi `!dang.steps.includes(cuoi.step)`, trong khi ở `ganLuot` bước chưa khai đứng cuối vẫn có thể làm lượt đã kết. Đã chạy `napJob` với client giả: nạp gộp ra `ends_run = true`, dấu tới ở lần nạp sau ra `ends_run = false`.

### 7. Lệnh test thuần xanh khi không ca nào khớp
`_acceptance/luot-ngan-hien-xong-ngay/rang/chay.sh:25`, low, nguồn: bugs.
Hàm `du` chỉ canh các lệnh đi qua `ca` và LCO-AC-3. Ba lệnh `^BT33-AC-2 `, `^BT33-AC-3 `, `^LCO-AC-6 ` chỉ dựa vào mã thoát; `node --test` với mẫu không khớp ca nào vẫn thoát 0.

### 8. `paths` của E1–E7 không gồm kịch bản chấm
`_acceptance/luot-ngan-hien-xong-ngay/evals.yaml:37`, low, nguồn: bugs.
Nới bộ đếm riêng, thêm dòng vào `CHO_PHEP` hay sửa `kiem-ap.mjs` không bị phép soát bằng chứng cũ gọi tên. Hồ sơ BT6 khai đúng thư mục chứa kịch bản chấm. Cùng gốc với mục 1.

### 9. «dấu kết không có căn cứ 0» không có đối chứng dương
`_acceptance/luot-ngan-hien-xong-ngay/rang/ho-so-ap.mjs:108`, medium, nguồn: measurement.
`kiem-ap.mjs` (dòng 49–54) chỉ đo khi dòng cuối của cloud-sync có `ends_run` và `step_no` bằng 4. Sổ `ho-so-ap.mjs` dựng luôn kết bằng lượt một bước `sync-cloud` (`step_no` = 2), nên nhánh so với nhật ký không chạy, số 0 là giá trị khởi tạo. Chiều đỏ duy nhất của khối KIEM chỉ cấy `exit_code`. Dòng 53 dùng `Boolean(d) && !coDauKet(...)`, nên không tìm thấy dòng trong nhật ký cũng ra 0.

### 10. Lệnh lọc ca thuần xanh khi mất ca
`_acceptance/luot-ngan-hien-xong-ngay/rang/chay.sh:23`, medium, nguồn: measurement.
Các dòng 23, 26, 56 chỉ có `|| exit 1`. Trên node v24.21.0, mẫu không khớp ca nào vẫn in «tests 1, pass 1, fail 0». Đổi tên hay xoá ca thì ma trận 24 ô của E3, các ca dấu kết thuần của E2 và phép quét của E7 biến mất mà ô vẫn xanh. Cùng gốc với mục 7.

⚠ Cụm ngoài vùng phủ: 2/10 lỗi rơi vào file không bộ đo nào phủ (_acceptance/luot-ngan-hien-xong-ngay/evals.yaml) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
