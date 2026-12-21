# Review findings: thuoc-van-hanh-nguon-kho (round 4)

## Trong hợp đồng

- **Lần thu mới nạp 0 dòng không được tính là lần thu: co rút 100% không bật cảnh báo, thẻ vẫn «Đạt» với số của lần cũ** — `pipeline/lib/nguon-kho.mjs:37` · medium · AC: AC-4
  Lần thu chỉ dựng từ `kho_dem`, tức `SELECT ... FROM <bảng nạp> GROUP BY snapshot_id` ở `pipeline/sql/605_kho_luot_thu.sql`. Một snapshot có dòng trong `airbnb_snapshots` nhưng nạp 0 dòng ở mọi bảng nạp thì không xuất hiện trong `dem`. `tinhNguonKho` cũng chỉ tra `airbnb_snapshots` cho các snapshot_id đã có trong `dem`, nên lần thu ấy mất hẳn, không để lại dấu vết.  Trạng thái này có đường tạo ra thật: - `pipeline/import-s07-danh-muc.mjs` chèn `airbnb_snapshots` rồi COMMIT kể cả khi `ra.the`, `ra.duAn`, `ra.sitemap` đều rỗng, ví dụ mọi item bị bỏ vì `dang_nhap`, `kind_la` hoặc `trang_rong`. - `pipeline/import-s09.mjs` chèn snapshot rồi COMMIT với `dong` rỗng khi mọi item bị bỏ (`kind-la`, `chi-tiet-loi`). - `pipeline/import-s09-danh-ba.mjs` và `pipeline/import-s16-chi-tiet.mjs` cùng khuôn: chèn dòng snapshot trước, item hỏng chỉ đếm vào `bo`.  Kịch bản: S07 có lần 1 và lần 2 mỗi lần 1000 dòng; lần 3 nguồn đổi khuôn trang, bộ nạp bỏ hết item và ghi 0 dòng. Kết quả là `lan_gan` vẫn là lần 2 (1000 dòng), biến động ±0, `canh_bao` rỗng, status `pass`. Tôi đã chạy `gomLanThu` + `tinhThe` với `gio` có cả snapshot thứ ba không có dòng và nhận đúng `pass`, `lan_gan` 2026-12-02.  `nap-0-dong` không cứu được vì nó chỉ xét tổng mọi lần bằng 0. Vậy lần co 6% thì đỏ, còn lần co 100% thì xanh. Điều này ngược với AC-4 (lần thu mới ít hơn N quá 5% phải bật `co-rut`) và với lý do mở hàng (nạp 0 dòng mà không màn nào báo). Các ca E5, E6 chỉ cấy lần mới còn dòng (949, 30) nên không bắt được. Probe `may-thu.mjs` cũng dựng lần thu từ bảng nạp nên mù cùng một chỗ.  Hướng sửa: lấy thêm các snapshot trong `airbnb_snapshots` có `source` thuộc `source_registry.source_ids` của nguồn, đưa vào danh sách lần thu với 0 dòng.
- **Hình dạng 4 (phép «bằng nhau» không thể đỏ): dòng do3-* của lượt lỗi so với chính dòng lượt lành còn để lại** — `pipeline/tests/nguon-kho.itest.mjs:229` · medium · AC: AC-6
  Ca NK2-AC-6 (E9): sau `job()` lành ở dòng 223, d1 = do3(). Dòng 228 chạy `job(..., { NK2_DOT_BIEN: 'loi' })`, rồi dòng 229 so `await do3()` với d1. Giữa hai lượt không xoá dòng do3-* nào. `do3()` (dòng 221-222) chỉ đọc `check_name, entity, status` của hôm nay, không đọc id, checked_at hay detail.  Hệ quả: nếu bước nguồn kho lỗi làm giao dịch DO3 bị rollback, hoặc DO3 không ghi gì mà job vẫn thoát 0 kèm một JOB WARN, thì các dòng của lượt lành vẫn nằm trong bảng và phép so vẫn bằng. Đây đúng là hồi quy AC-6 phải chặn («các dòng do3-* giống hệt»). Dòng 226-227 đã thêm chỉ ghim lượt lành, không ghim việc lượt lỗi có ghi.  Thêm nữa, `detail` không được so nên «bằng nhau» chỉ là bằng nhau về khoá và trạng thái. Cần xoá dòng do3-* trước lượt lỗi, hoặc khẳng định id/checked_at đã đổi, và so cả detail.
- **Hình dạng 3 (in ra thay vì so quan hệ): E12 không so «lần thu gần nhất» với bản đếm độc lập dù AC-9 đòi khớp** — `_acceptance/thuoc-van-hanh-nguon-kho/probes/may-thu.mjs:79` · medium · AC: AC-9
  AC-9 ghi «số trên thẻ (lần thu gần nhất, dòng nạp, tổng dòng) khớp câu đếm độc lập trên bản chép». `soThe` (dòng 79-85) chỉ so hai ô: `lan_gan.dong` và `tong_dong`. Giờ thu độc lập đã tính sẵn ở `ds.at(-1).luc` (dòng 44, 49) nhưng không dòng nào so nó với `td.lan_gan.luc`. Giá trị của thẻ chỉ được in vào bảng ở dòng 116.  Thẻ mang giờ thu sai (lấy giờ của snapshot khác, lệch múi giờ, null) mà số dòng đúng thì probe vẫn in «Khớp hết» và thoát 0. `expected` của E12 trong evals.yaml cũng chỉ nêu lan_gan.dong và tong_dong, nên vế này của AC-9 không eval nào đo trên dữ liệu thật.
- **Hình dạng 5 (tuyên bốn số trên thẻ, chỉ đo ba): E10 không khẳng định chữ «Lần thu gần nhất»** — `app/tests/nguon-kho.test.tsx:120` · medium · AC: AC-7
  AC-7 và E10 đòi «chữ lần thu, dòng nạp, biến động (dấu + phần trăm), tổng dòng đúng số». Các assert trên thẻ K91 (dòng 121-126) phủ Badge, dòng nạp 30, biến động −10 (−25,0%), tổng 70 và câu lý do. Không assert nào nhắc giờ lần thu gần nhất. Tìm «Lần thu gần nhất», «07:00», «lanGan» trong tệp test không ra dòng nào.  Fixture có giá trị xác định: K91 lần gần là 2026-12-02T00:00Z. Component vẽ ô này bằng `fmtVnDateTime(t.lanGan.luc)` (nguon-kho.tsx dòng 50). Vẽ nhầm `lanTruoc.luc`, sai múi giờ hoặc luôn «chưa có» thì ca vẫn xanh. NK2-AC-8 so cloud với máy thu qua cùng bộ đọc nên cũng không bắt lỗi ở chỗ vẽ.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Khối «Nguồn kho» vẫn hiện «Đạt» xanh khi chính số đo đã cũ: `stale` lấy theo tuổi bản tin ops_heartbeat, không theo `doLuc` (trái ADR-0014)**
  Người dùng thấy gì: Nếu bước đo nguồn kho hỏng nhiều ngày mà công việc vẫn chạy xanh, trang Thu thập vẫn hiện thẻ «Đạt» xanh của những ngày trước; người xem chỉ thấy dòng giờ đo nhỏ để nhận ra.
  Căn cứ: Số cũ vẫn hiện kèm giờ đo nên không mất dữ liệu, và độ tươi nguồn đã có màn khác theo dõi; sửa sau không đắt.
  file: `app/src/components/ops/collections/collections-view.tsx`
  severity: medium
  Đề xuất: known-limits

- **Dòng `kho-luot-thu` status=fail tự lọt vào chỉ số Q1 «Dòng kiểm DQ đỏ (26 giờ)» (đích 0) của báo cáo ngày**
  Người dùng thấy gì: Báo cáo ngày sẽ đếm thêm cảnh báo kho co rút vào chỉ số kiểm dữ liệu đỏ, nên chỉ số này khó về 0 dù không có lỗi chất lượng mới.
  Căn cứ: Chỉ làm con số báo cáo nhiễu và sinh thêm việc cho điều phối, không mất hay lộ dữ liệu; có thể chỉnh sau bằng một thay đổi nhỏ.
  file: `scripts/bao-cao-ngay.mjs`
  severity: low
  Đề xuất: known-limits

- **Dòng `kho-luot-thu` fail lọt vào chỉ số Q1 «Dòng kiểm DQ đỏ (26 giờ)» của báo cáo ngày, S10 đỏ lặp lại mỗi ngày**
  Người dùng thấy gì: Mỗi ngày báo cáo sẽ lại tính nguồn kho đang co rút là một dòng kiểm đỏ, làm điều phối nhận việc lặp dù không có sự cố mới.
  Căn cứ: Gây nhiễu báo cáo chứ không ảnh hưởng người dùng cuối hay dữ liệu; chỉnh sau rẻ.
  file: `scripts/bao-cao-ngay.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (đối chứng không ghim thông điệp, không đi qua đường đo thật): đối chứng của pham-vi.sh chỉ thử regex trên danh sách gõ tay**
  Người dùng thấy gì: Phép kiểm xác nhận không ai sửa đường đồng bộ lên cloud có thể báo sạch sai khi nhánh đã trùng nhánh gốc; người dùng không thấy ảnh hưởng trực tiếp.
  Căn cứ: Chỉ là chốt an toàn của quy trình, không đụng dữ liệu người dùng; sai sót sẽ lộ ở bước xem diff khi gộp.
  file: `_acceptance/thuoc-van-hanh-nguon-kho/probes/pham-vi.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên mà không có ca): E2 không đo «luc null» và «vẫn xếp theo chuỗi» của snapshot thiếu airbnb_snapshots**
  Người dùng thấy gì: Ca lần thu thiếu giờ chưa được kiểm chặt, nên nếu sai thì thẻ có thể hiện giờ thu trống hoặc xếp lần thu lệch mà không ai biết sớm.
  Căn cứ: Tình huống hiếm, chỉ ảnh hưởng nhãn giờ trên thẻ, không mất dữ liệu và dễ vá sau.
  file: `pipeline/tests/nguon-kho.itest.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (so tập mã nguồn thay vì tập bảng): vế bang-thieu của E12 không so tên bảng thiếu**
  Người dùng thấy gì: Nếu thẻ nêu thiếu hoặc sai tên bảng nhưng đúng nguồn, người vận hành có thể nhận lý do chưa đủ chính xác.
  Căn cứ: Nguồn đỏ vẫn được nhận ra đúng nên người vận hành vẫn biết cần xử lý; chỉ lệch chi tiết lý do, tự kiểm tra lại được.
  file: `_acceptance/thuoc-van-hanh-nguon-kho/probes/may-thu.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 3/10 lỗi rơi vào file không bộ đo nào phủ (scripts/bao-cao-ngay.mjs, _acceptance/thuoc-van-hanh-nguon-kho/probes/pham-vi.sh) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.

