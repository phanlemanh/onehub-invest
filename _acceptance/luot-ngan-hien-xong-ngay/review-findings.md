# Review findings: luot-ngan-hien-xong-ngay (round 2)

## Trong hợp đồng

Không có finding nào ánh xạ vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Phép quét app/src chỉ bỏ tệp ẩn: bản sao tạm «__ban_sao_*» và «_tam-*» của test khác vẫn lọt, nên ENOENT của lượt chấm 1 còn có thể tái diễn**
  Người dùng thấy gì: Người dùng Ops không thấy khác gì. Người làm sản phẩm có thể thỉnh thoảng gặp bộ kiểm tự động báo đỏ oan và phải chạy lại.
  Căn cứ: Hậu quả nhẹ, không chạm màn hình hay dữ liệu nào, chạy lại là qua và sửa sau tốn ít công, nên ghi thành hạn chế đã biết.
  file: `app/tests/luot-chay-thuan.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **`paths` của E2, E4, E5, E6 thiếu chính tệp mà phép đo chạy, nên bằng chứng không cũ đi khi thước đổi (r1)**
  Người dùng thấy gì: Về sau nếu công cụ đo hoặc khuôn nhật ký thay đổi, kết quả nghiệm thu cũ vẫn được coi là còn đúng dù chưa được đo lại.
  Căn cứ: Người dùng không thấy gì khác trên màn và không mất dữ liệu; rủi ro chỉ là lần đổi sau bị bỏ sót, bổ sung sau thì rẻ.
  file: `_acceptance/luot-ngan-hien-xong-ngay/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **`cay_sach` trong ban-chay.json không soi thư mục `rang/` và `probes/` đang dựng dữ liệu và chụp ảnh (r1)**
  Người dùng thấy gì: Người xem ảnh nghiệm thu không biết được dữ liệu dựng hay công cụ chụp có bị sửa mà chưa lưu vào kho lúc chụp.
  Căn cứ: Không ảnh hưởng người dùng hay dữ liệu; chỉ làm ảnh chứng yếu đi trong một tình huống hiếm, sửa sau rẻ.
  file: `_acceptance/luot-ngan-hien-xong-ngay/rang/man-chup.mjs`
  severity: low
  Đề xuất: known-limits

- **Chú thích mồ côi: «Đỉnh main lúc nhánh lấy về» nay đứng trên hằng `THU_MUC_NAP` (r1)**
  Người dùng thấy gì: Người dùng không gặp gì; chỉ người bảo trì có thể hiểu nhầm một dòng ghi chú trong bộ thử.
  Căn cứ: Không có hậu quả với người dùng hay dữ liệu, không đáng mở việc riêng.
  file: `pipeline/scripts/so-luot-chay-ket-luot.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Nhập thừa `copyFileSync` (r1)**
  Người dùng thấy gì: Người dùng không gặp gì; đây chỉ là một dòng thừa trong công cụ kiểm.
  Căn cứ: Không đổi kết quả đo hay hành vi sản phẩm, không đáng tốn một lượt sửa.
  file: `_acceptance/luot-ngan-hien-xong-ngay/rang/log-that.mjs`
  severity: low
  Đề xuất: wont-fix

- **Khai bước mới ở CUỐI chuỗi thì `oldSteps` mất tác dụng: lượt chuỗi cũ đã xong hiện «Dừng giữa chừng» (r1)**
  Người dùng thấy gì: Khi sau này một tác vụ được thêm bước mới ở cuối, các lượt cũ đã chạy xong có thể hiện «Dừng giữa chừng» và không tự đổi lại.
  Căn cứ: Hôm nay chưa tác vụ nào bị, nhưng khi xảy ra thì màn Ops báo sai kéo dài và người dùng không tự gỡ được, nên cần xử lý trước lần thêm bước kiểu này.
  file: `pipeline/so-luot-chay/gom.mjs`
  severity: medium
  Đề xuất: new-contract

- **Dấu kết tới muộn không bao giờ được nhận khi dòng cuối trong sổ là bước chưa khai (r1)**
  Người dùng thấy gì: Trong trường hợp hiếm có bước mới chưa khai và sổ được ghi đúng lúc lượt sắp kết, một lượt đã xong có thể hiện dở dang mãi.
  Căn cứ: Cần hai điều kiện trùng nhau trong khoảng thời gian rất hẹp và không mất dữ liệu, nhưng trạng thái sai không tự sửa nên đáng ghi lại.
  file: `pipeline/so-luot-chay/nap.mjs`
  severity: low
  Đề xuất: known-limits

- **Các lệnh test thuần trong chay.sh vẫn xanh khi không ca nào khớp mẫu tên (r1)**
  Người dùng thấy gì: Nếu sau này một ca thử bị đổi tên hay xoá, phần kiểm ấy có thể biến mất mà vẫn báo đạt.
  Căn cứ: Hiện các ca vẫn chạy đủ nên người dùng không bị ảnh hưởng; rủi ro nằm ở lần sửa sau và vá rẻ.
  file: `_acceptance/luot-ngan-hien-xong-ngay/rang/chay.sh`
  severity: low
  Đề xuất: known-limits

- **`paths` của E1–E7 không gồm kịch bản chấm trong rang/, nên sửa bộ đo không làm bằng chứng cũ đi (r1)**
  Người dùng thấy gì: Nếu sau này ai nới lỏng công cụ đo, kết quả đạt cũ vẫn được coi là còn hiệu lực mà không ai được nhắc đo lại.
  Căn cứ: Không ảnh hưởng màn hay dữ liệu của người dùng; chỉ giảm độ tin của bằng chứng khi công cụ đo bị sửa, bổ sung sau rẻ.
  file: `_acceptance/luot-ngan-hien-xong-ngay/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm-tính-một-mình): khẳng định «dấu kết không có căn cứ 0» của khối KIEM không có đối chứng dương, nhánh đo không chạy lần nào (r1)**
  Người dùng thấy gì: Bước kiểm sau khi áp lên máy thu có thể không phát hiện được lượt còn đang chạy mà đã hiện «Xong», vì chính phép kiểm ấy chưa từng được thử với ca sai.
  Căn cứ: Không tự gây lỗi cho người dùng nhưng là lưới đỡ lúc áp chưa được chứng minh; người áp nên đối chiếu tay hoặc bổ sung ca thử, chi phí thấp.
  file: `_acceptance/luot-ngan-hien-xong-ngay/rang/ho-so-ap.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm-tính-một-mình): các lệnh lọc ca thuần trong chay.sh xanh cả khi không ca nào khớp mẫu (r1)**
  Người dùng thấy gì: Nếu sau này ca thử bị mất hoặc đổi tên, nghiệm thu vẫn báo đạt dù không còn kiểm phần đó.
  Căn cứ: Người dùng chưa bị ảnh hưởng vì các ca hiện vẫn chạy; vá sau rẻ và không đụng dữ liệu.
  file: `_acceptance/luot-ngan-hien-xong-ngay/rang/chay.sh`
  severity: medium
  Đề xuất: known-limits

## Chi tiết kỹ thuật (lỗi mới của round 2)

### Phép quét app/src chỉ bỏ tệp ẩn
`app/tests/luot-chay-thuan.test.tsx:158`, medium, nguồn: conventions.

Commit 6b8897a6f sửa lỗi làm lượt chấm 1 bị trả lại (bộ test app mở trúng `.vh3-mut-*` vừa bị xoá) bằng bộ lọc `!path.basename(t).startsWith(".")`. Nhiều test khác trong cùng lệnh `npm test` (`--test-concurrency=8`, `tests/*.test.tsx`) ghi rồi xoá bản sao tạm KHÔNG bắt đầu bằng dấu chấm ngay trong app/src:

- `app/tests/so-ghep-nhan.test.tsx:162` ghi `src/lib/__ban_sao_sg_<pid>.ts`.
- `app/tests/so-ghep-nhan-giao-dien.test.tsx:175-176` ghi `src/components/listing/__ban_sao_lh_<pid>.tsx` và `__ban_sao_the_<pid>.tsx`.
- `app/tests/giai-thich-nhan-chua-xac-minh.test.tsx:118` ghi `src/components/listing/__ban_sao_gt_<pid>.tsx`.
- `app/tests/helpers/lenh-goi.ts:29` (`banSao`) ghi `_tam-<pid>-<rand>` cạnh tệp gốc. `tam-dung-nguon`, `tam-dung-nguon-ui` và `tam-dung-dau-cuoi` gọi hàm này với tệp trong `src/app/api/v1/ops/change-requests` và `src/components/ops/collections`.

Đã chạy đúng biểu thức lọc với các tên này: `__ban_sao_sg_1.ts`, `__ban_sao_gt_1.tsx` và `_tam-1-ab.ts` đều được giữ lại, chỉ `.vh3-mut-1.ts` bị loại. Phép quét liệt kê trọn app/src rồi mới `readFileSync` từng tệp, hai vòng, không chịu ENOENT. Tệp tạm bị xoá giữa hai bước thì ca LCO-AC-6 đỏ ngẫu nhiên, cùng cơ chế đã làm lượt 1 REJECT. Chưa dựng lại được cú đỏ với các tên này trong bộ test thật; kết luận dựa trên đọc mã và thử bộ lọc.

Kho đã có khuôn cho việc này: `matGiuaChung` (dùng trong `app/tests/api-surface-tep-an.test.tsx`) và `demQvMutThat` cùng tệp đều chịu mục biến mất giữa chừng, không chỉ dựa vào tên. Hướng sửa: bỏ qua ENOENT khi đọc, hoặc loại thêm tên bắt đầu bằng `_`. Chú thích dòng 157 nói test khác đặt bản sao tên «.…-mut-…» nên cũng chưa đủ.

Lý do xếp ngoài hợp đồng: đây là nguy cơ đỏ ngẫu nhiên của hạ tầng kiểm thử khi các ca chạy song song; không AC nào về trạng thái lượt chạy hay chữ trên màn bị sai, và AC-4 chỉ đòi bộ thử xanh.

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
