# Review findings: noi-gan-doc-theo-mot-tin (vòng 1)

# Review findings: noi-gan-doc-theo-mot-tin (round 1)

## Trong hợp đồng

- **Probe E13 (test-cay-gan.mjs) đỏ trên cây hiện tại: tệp pipeline/sync-cloud-tang-dan-pg.test.mjs lọt vào diện AC-10 nhưng không có lời gọi làm tươi**
  AC: AC-10
  file: `_acceptance/noi-gan-doc-theo-mot-tin/probes/test-cay-gan.mjs:13`
  severity: medium
  source: bugs
  detail: Em chạy chính hàm `rutDanhSach()` và `thieuLamTuoi()` của probe trên HEAD. Danh sách ra 7 tệp, không phải 6 như evals.yaml E13 ghi «hôm nay 6 tệp». Tệp thừa là `pipeline/sync-cloud-tang-dan-pg.test.mjs`: nó khớp NGUON vì có `INSERT INTO asset_nodes` (dòng 377–379), và khớp DOC chỉ vì chuỗi `offer_registry_link` nằm trong comment ở dòng 89 và 91. Tệp này không gọi `lam_tuoi_offer_registry_link`, `lamTuoiNeuCo` hay `apGanTin`, nên `thieuLamTuoi` trả `['pipeline/sync-cloud-tang-dan-pg.test.mjs']`. Hệ quả: probe in `FAIL … không gọi làm tươi bảng gắn trước khi đọc` rồi `process.exit(1)` trước khi chạy bất kỳ test nào. Executor `ng1_test_cay_gan` (E13) vì thế đỏ chắc chắn, dù tệp kia thực ra không đọc nơi gắn sau khi cấy. Cách sửa: thu hẹp DOC cho khỏi khớp comment (hoặc loại tệp này ra khỏi diện), hoặc thêm lời gọi làm tươi vào tệp đó. Đồng thời sửa số đếm trong E13.
  rationale: AC-10 đòi mọi test trong diện rút bằng grep phải gọi làm tươi trong bước dựng, và danh sách tự cập nhật lúc chấm; tệp này lọt diện mà không gọi làm tươi nên AC-10 đỏ.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Đo CHỈ DẪN thay vì ĐẦU RA: ca (1) E14 chạy khối SQL rút từ văn bản db-thu.sh, không đo bản chép mà db-thu.sh thật dựng ra**
  Người dùng thấy gì: Phép kiểm khi dựng DB thử chỉ xác nhận đoạn làm tươi có trong script và chạy được, chưa chứng minh lượt dựng thật luôn đi qua đoạn đó. Nếu sau này ai đó làm đoạn ấy không còn chạy, phép kiểm vẫn báo xanh và trang tin trên máy thu có thể đọc nơi gắn cũ.
  Căn cứ: Rủi ro chỉ xảy ra khi script dựng DB bị sửa sai về sau, lỗi lộ ra ngay ở các phép kiểm sau áp nên không mất dữ liệu; ghi lại giới hạn là đủ, làm chặt hơn thì tốn công hơn nhiều so với hậu quả.
  file: `_acceptance/noi-gan-doc-theo-mot-tin/probes/dung-db-kiem.mjs`
  severity: medium
  Đề xuất: known-limits

- **Assert «chuỗi có mặt» thay cho QUAN HỆ thứ tự: AC-10 chỉ grep tên hàm làm tươi ở bất kỳ đâu trong tệp, mà apGanTin trong before() cũng được tính**
  Người dùng thấy gì: Phép kiểm chỉ xem test có nhắc tới việc làm tươi hay không, chưa kiểm nó có chạy đúng lúc trước khi đọc. Một test có thể bỏ bước làm tươi quan trọng mà vẫn qua, khiến lỗi nơi gắn cũ lọt qua mà không ai biết.
  Căn cứ: Hậu quả chỉ nằm ở bộ test chứ không chạm dữ liệu người dùng, và nếu test đọc sai nơi gắn thì kết quả của chính nó thường sẽ đỏ; sửa chặt thứ tự thì phức tạp, nên chấp nhận và ghi lại.
  file: `_acceptance/noi-gan-doc-theo-mot-tin/probes/test-cay-gan.mjs`
  severity: medium
  Đề xuất: known-limits

- **Assertion âm-tính tự-lọc theo chính chuỗi kỳ vọng: CG16-AC-1 không còn bắt được dòng log 121 thừa**
  Người dùng thấy gì: Một test về khoảng giá nay chỉ đếm đúng một câu thông báo cụ thể, nên nếu hệ thống sau này in thêm một dòng cảnh báo khác về cùng chủ đề thì test không còn báo đỏ. Người dùng cuối không thấy ảnh hưởng gì, chỉ là lưới an toàn của test hẹp đi một chút.
  Căn cứ: Ảnh hưởng rất nhẹ, chỉ ở lưới test và không chạm dữ liệu hay giao diện người dùng; sửa sau cũng rẻ nên ghi lại giới hạn rồi ship.
  file: `pipeline/scripts/khoang-gia-suy-ra.test.mjs`
  severity: low
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
