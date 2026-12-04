## Trong hợp đồng

- **E7 gom thêm 6 kịch bản nhưng không kiểm kịch bản nào thật sự xảy ra; 'đủ chín kịch bản' chỉ đếm số lượt**
  file: `pipeline/sync-cloud-swap-pg.test.mjs:444`
  severity: medium
  AC: AC-7
  source: conventions
  detail: Vòng này E7 có thêm các lượt ve/cc/dg/ch/qh/tr để phép soát lộ mật khẩu phủ đủ kịch bản của E1–E6. Nhưng chỉ ca `ch` có assert (dòng WARN chậm). Phép `assert.equal(gom.length / 3, 9)` chỉ đếm số lần gọi `them()`, không xác nhận kịch bản nào đã thật sự xảy ra. Ca đáng lo nhất là `dg` (đứt giữa giao dịch). Bộ hẹn giờ 4 s dùng cùng mẫu với E5, nhưng `swapPause` chỉ là 12 thay vì 20 như E5, và không có `assert.equal(code, 1)` hay `/SYNC FAIL \[swap\]/`. Nếu bộ hẹn bắn trước khi lệnh tráo chạy, hoặc sau khi giao dịch đã COMMIT, lượt đó trở thành một lượt thành công bình thường. E7 vẫn xanh trong khi tuyên bố đã soát cả nhánh lỗi sau BEGIN, tức là bằng chứng cho AC-7 phủ ít hơn lời khai. Các ca `ve` (WARN 'swap qua mgmt'), `cc` (lùi về mgmt), `qh` (quá hạn, SYNC FAIL) và `tr` (524) cũng thiếu assert về kết cục tương tự. Nên assert kết cục mong đợi của từng ca trước khi gom.
  rationale: AC-7 đòi mật khẩu không lộ khi hỏng ở mọi pha; nếu các ca không chứng minh kịch bản đã xảy ra thì bằng chứng cho AC-7 không phủ đúng như hợp đồng khai.

- **E7: phép «đủ chín kịch bản» luôn đúng; các ca mới không kiểm là kịch bản có thật sự xảy ra**
  file: `pipeline/sync-cloud-swap-pg.test.mjs:456`
  severity: medium
  AC: AC-7
  source: bugs
  detail: Vòng này thêm sáu ca vào E7 (ve, cc, dg, ch, qh, tr) để phép soát mật khẩu phủ đủ các kịch bản của E1–E6. Nhưng phép `assert.equal(gom.length / 3, 9)` chỉ đếm số lần gọi `them()`. Mã gọi `them()` đúng 9 lần cố định (a, b, c, ve, cc, dg, ch, qh, tr), nên phép này luôn xanh, bất kể từng lượt đi đường nào hay kết thúc ra sao. Trong sáu ca mới, chỉ ca `ch` có kiểm kết quả (dòng `WARN swap chậm`). Các ca còn lại không kiểm `code` hay log. Rõ nhất là ca `dg` (đứt giữa giao dịch): lệnh ngắt phiên chạy theo `setTimeout` 4000 ms, còn `swapPause` chỉ 12 s (E5 dùng 20 s). Nếu các pha nạp và catalog qua mgmt chạy lâu hơn khoảng 4 s, lúc lệnh ngắt chạy chưa có phiên `sync_swap` nào ở trạng thái active; lệnh ngắt không trúng gì, lượt tráo xong bình thường. E7 vẫn gom log của một lượt thành công và vẫn đếm đủ 9, nên kịch bản «đứt sau BEGIN», đúng chỗ thông điệp lỗi của pg dễ nhắc lại chuỗi kết nối, có thể không bao giờ được soát mà thước không báo. Tương tự với ca `cc` (cổng chết), `ve` (khoá vắng), `qh` (quá hạn), `tr` (mgmt 524): không ca nào kiểm mã thoát 1 hay dòng `SYNC FAIL [swap]` / `WARN swap qua mgmt`. Cách sửa: thay phép đếm bằng phép kiểm theo từng ca; `dg` có `code === 1` và log khớp `/SYNC FAIL \[swap\]/`; `cc` và `ve` có `WARN swap qua mgmt`; `qh` có `statement timeout`; `tr` có 524. Ca `dg` nên dùng cùng mức pause như E5 (20 s) hoặc ngắt theo điều kiện có phiên active thay vì hẹn giờ cố định.
  rationale: Cùng gốc với mục trên: ca đứt giữa giao dịch có thể không xảy ra mà phép kiểm vẫn xanh, nên AC-7 phần mọi pha chưa được chứng minh.

- **Hình dạng 5 (tuyên quét lớp, chỉ đếm lời gọi): E7 «đủ chín kịch bản đã gom» đếm số lần push, không đếm kịch bản đã thật sự xảy ra**
  file: `pipeline/sync-cloud-swap-pg.test.mjs:456`
  severity: medium
  AC: AC-7
  source: measurement
  detail: Phép `assert.equal(gom.length / 3, 9, "đủ chín kịch bản đã gom")` chỉ đếm số lần gọi `them(...)`. Mỗi lần gọi push đúng 3 phần tử, nên phép này luôn đúng khi mã chạy tới đây, kể cả khi kịch bản không xảy ra. Trong các ca mới thêm, chỉ ca chậm (`rch`) có ghim kết cục (`assert.match(rch.log, /WARN swap chậm: /)`). Ca đứt giữa giao dịch (`dg`, một setTimeout 4 s gọi pg_terminate_backend với state = 'active') không kiểm đã có kết nối bị ngắt hay đã có SYNC FAIL [swap]. Ca quá hạn (`qh`) không kiểm có statement timeout. Ca trần mgmt (`tr`, tranS: 3) không kiểm có mgmt 524. Ca khoá vắng và ca cổng chết không kiểm có dòng WARN swap qua mgmt. Nếu bộ hẹn giờ bắn trước hay sau giao dịch, ca dg âm thầm thành một lượt xong bình thường, mà phép đếm vẫn bằng 9. Lời hứa «mọi ca E1–E6 gom stdout/stderr/log/heartbeat» vì thế chưa được chứng minh: muốn chứng minh, mỗi phần tử của ma trận cần một assert kết cục riêng.
  rationale: Cùng một lỗi với hai mục trên: phép đếm lời gọi không chứng minh kịch bản xảy ra, làm yếu bằng chứng AC-7 cho mọi pha hỏng.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra) và hình dạng 2 (tập viết tay): selectTheoHopDong chỉ grep câu hợp đồng rồi dựng tay SELECT trên mọi bảng FILL**
  Người dùng thấy gì: Công cụ kiểm quyền có thể không báo nếu tài khoản tráo dữ liệu được cấp quyền đọc thừa trên một bảng mà bước tráo không dùng đến. Quyền thừa này chỉ là quyền đọc, không làm hỏng việc đồng bộ.
  Căn cứ: Hậu quả nhẹ: chỉ là quyền đọc dư trên bảng đã thuộc nhóm đồng bộ, không mất hay lộ dữ liệu ngoài phạm vi, và có thể rà lại sau với chi phí thấp.
  file: `pipeline/sync-cloud-swap-pg.test.mjs`
  severity: low
  Đề xuất: known-limits

- **ap.mjs dùng khuôn lối vào path.resolve đã bị cấm: chạy qua symlink ~/dev/one-invest thì main() không chạy và thoát 0 im lặng, E9 có thể qua giả (r1)**
  Người dùng thấy gì: Nếu chạy lệnh kiểm sau áp từ đường tắt cũ của máy thu, lệnh có thể im lặng và báo thành công dù chưa kiểm gì. Người áp có thể tin nhầm là cloud đã ổn.
  Căn cứ: Chỉ ảnh hưởng bước kiểm sau áp do người chạy tay, không làm mất hay lộ dữ liệu, và người áp tránh được bằng cách chạy từ đường gốc rồi đối chiếu log.
  file: `_acceptance/sync-cloud-swap-vuot-tran-cong-mgmt/ap-may-thu/ap.mjs`
  severity: medium
  Đề xuất: known-limits

- **thu-bypassrls.mjs không kiểm token trước khi gọi mgmt (r1)**
  Người dùng thấy gì: Nếu thiếu khoá truy cập, công cụ thử một lần này báo lỗi khó đọc thay vì nói rõ thiếu gì. Không ảnh hưởng người dùng cuối.
  Căn cứ: Công cụ chỉ chạy một lần bởi người vận hành, lỗi chỉ gây khó đọc chứ không hỏng dữ liệu, sửa tốn công hơn lợi ích.
  file: `_acceptance/sync-cloud-swap-vuot-tran-cong-mgmt/probes/thu-bypassrls.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hạn 300 s chỉ áp cho từng câu, không cho cả giao dịch tráo; đường pooler không có trần tổng nào (r1 · tệp đã đổi)**
  Người dùng thấy gì: Nếu bước cập nhật cloud chạy rất chậm từng phần, nó có thể kéo dài hơn 5 phút mà không bị cắt, làm các lượt đồng bộ kế tiếp phải chờ. Dữ liệu không mất, lượt kế sẽ chạy lại sau.
  Căn cứ: Chỉ làm đồng bộ chậm hoặc trễ chứ không mất hay lộ dữ liệu, tự hết khi giao dịch xong; hiếm xảy ra vì số đo thật chỉ khoảng 100 s.
  file: `pipeline/sync-cloud.mjs`
  severity: medium
  Đề xuất: known-limits

- **Ghi tệp trạng thái tráo lỗi thì bị nuốt im lặng, heartbeat giữ trạng thái cũ hoặc null (r1 · tệp đã đổi)**
  Người dùng thấy gì: Khi máy không ghi được tệp trạng thái, cảnh báo đồng bộ chậm có thể không hiện trên bảng theo dõi mà không ai biết. Đồng bộ dữ liệu vẫn chạy bình thường.
  Căn cứ: Chỉ mất tín hiệu cảnh báo trong tình huống máy hỏng quyền hoặc đầy đĩa, dữ liệu không bị ảnh hưởng, và các cảnh báo khác vẫn báo máy có vấn đề.
  file: `pipeline/sync-cloud.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
