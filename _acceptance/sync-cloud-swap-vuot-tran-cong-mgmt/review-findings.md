## Trong hợp đồng

- **Hình dạng 3 (assert chuỗi có mặt thay cho quan hệ): E1 không so câu đã gửi với nguyên văn buildSwapSql**
  file: `pipeline/sync-cloud-swap-pg.test.mjs:218`
  severity: medium
  AC: AC-1
  detail: evals.yaml E1 hứa một quan hệ bằng nhau: «thân giao dịch bằng nguyên văn buildSwapSql sau sửa (so chuỗi với hàm, cùng hàm đường mgmt dùng)». Nhưng dòng 218-222 chỉ kiểm câu `cloud.ghiPg[0]` có đúng một `^BEGIN;$`, một `^COMMIT;$`, có chứa `SET LOCAL statement_timeout = '300s';`, `pg_advisory_xact_lock` và `pg_sleep(110)`. Test không gọi buildSwapSql để lấy câu kỳ vọng, cũng không so với câu mgmt gửi trong ca đối chứng `doi`. Một câu tráo khác nguyên văn (bớt bước kiểm, đổi thứ tự DELETE/INSERT) mà vẫn còn năm mẩu chuỗi ấy thì E1 vẫn xanh.
  source: measurement

- **Hình dạng 2 (fixture viết tay đúng khuôn) và chiều đỏ tự kiểm chính nó: E2 quyenCan không rút từ câu buildSwapSql**
  file: `pipeline/sync-cloud-swap-pg.test.mjs:243`
  severity: medium
  AC: AC-2
  detail: Chú thích và evals.yaml E2 nói danh sách quyền «rút từ các câu buildSwapSql/planTables». Thực tế `quyenCan` gán cứng SELECT/INSERT/DELETE cho mọi bảng FILL, UPDATE cho bảng keep, `sync_stage.rows:SELECT,DELETE`, `sync_stage.swaps:SELECT,INSERT,DELETE`. Hàm không phân tích câu buildSwapSql sinh ra, nên nếu buildSwapSql cần thêm quyền (ví dụ UPDATE trên swaps, TRUNCATE) hoặc bớt quyền, thước vẫn xanh vì cả migration lẫn danh sách viết tay cùng một khuôn. Chiều đỏ ở dòng 274-275 chỉ gọi `lech(quyenCan([...FILL_CLOUD, 'bang_gia'], keep), co)` trên chính helper của test. Nó không thêm bảng vào FILL của sync-cloud, cũng không chạy buildSwapSql hay migration, nên là đối chứng hằng đúng cho bộ so tập, không cho lời hứa «thêm bảng vào FILL → đỏ».
  source: measurement

- **Hình dạng 5 (tuyên phủ cả lớp, chỉ có vài ca điểm): E7 nói gom mọi ca E1–E6 nhưng chỉ chạy 4 lượt riêng**
  file: `pipeline/sync-cloud-swap-pg.test.mjs:397`
  severity: low
  AC: AC-7
  detail: evals.yaml E7 hứa «mọi ca E1–E6 gom stdout/stderr/log/heartbeat: 0 lần chứa mật khẩu». Test E7 chỉ gom 4 lượt nó tự dựng (a: thường, b: sai mật khẩu, c: thiếu quyền, d: ClientNhac). Đầu ra của E1 (pause 110), E4 (cổng chết, khoá vắng), E5 (đứt giữa giao dịch), E6 (quá hạn statement timeout) không vào mảng `gom`. Test cũng không có ma trận viết trước liệt kê các nhánh lỗi cần soát. Nhánh đứt kết nối hay timeout của E5/E6 mà để lộ mật khẩu thì E7 không bắt được.
  source: measurement

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **ap.mjs dùng khuôn lối vào path.resolve đã bị cấm: chạy qua symlink ~/dev/one-invest thì main() không chạy và thoát 0 im lặng, E9 có thể qua giả**
  Người dùng thấy gì: Nếu chạy lệnh kiểm sau áp từ đường tắt cũ của máy thu, lệnh có thể im lặng và báo thành công dù chưa kiểm gì. Người áp có thể tin nhầm là cloud đã ổn.
  Căn cứ: Chỉ ảnh hưởng bước kiểm sau áp do người chạy tay, không làm mất hay lộ dữ liệu, và người áp tránh được bằng cách chạy từ đường gốc rồi đối chiếu log.
  file: `_acceptance/sync-cloud-swap-vuot-tran-cong-mgmt/ap-may-thu/ap.mjs`
  severity: medium
  Đề xuất: known-limits

- **thu-bypassrls.mjs không kiểm token trước khi gọi mgmt**
  Người dùng thấy gì: Nếu thiếu khoá truy cập, công cụ thử một lần này báo lỗi khó đọc thay vì nói rõ thiếu gì. Không ảnh hưởng người dùng cuối.
  Căn cứ: Công cụ chỉ chạy một lần bởi người vận hành, lỗi chỉ gây khó đọc chứ không hỏng dữ liệu, sửa tốn công hơn lợi ích.
  file: `_acceptance/sync-cloud-swap-vuot-tran-cong-mgmt/probes/thu-bypassrls.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hạn 300 s chỉ áp cho từng câu, không cho cả giao dịch tráo; đường pooler không có trần tổng nào**
  Người dùng thấy gì: Nếu bước cập nhật cloud chạy rất chậm từng phần, nó có thể kéo dài hơn 5 phút mà không bị cắt, làm các lượt đồng bộ kế tiếp phải chờ. Dữ liệu không mất, lượt kế sẽ chạy lại sau.
  Căn cứ: Chỉ làm đồng bộ chậm hoặc trễ chứ không mất hay lộ dữ liệu, tự hết khi giao dịch xong; hiếm xảy ra vì số đo thật chỉ khoảng 100 s.
  file: `pipeline/sync-cloud.mjs`
  severity: medium
  Đề xuất: known-limits

- **Ghi tệp trạng thái tráo lỗi thì bị nuốt im lặng, heartbeat giữ trạng thái cũ hoặc null**
  Người dùng thấy gì: Khi máy không ghi được tệp trạng thái, cảnh báo đồng bộ chậm có thể không hiện trên bảng theo dõi mà không ai biết. Đồng bộ dữ liệu vẫn chạy bình thường.
  Căn cứ: Chỉ mất tín hiệu cảnh báo trong tình huống máy hỏng quyền hoặc đầy đĩa, dữ liệu không bị ảnh hưởng, và các cảnh báo khác vẫn báo máy có vấn đề.
  file: `pipeline/sync-cloud.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/7 lỗi rơi vào file không bộ đo nào phủ (_acceptance/sync-cloud-swap-vuot-tran-cong-mgmt/ap-may-thu/ap.mjs, _acceptance/sync-cloud-swap-vuot-tran-cong-mgmt/probes/thu-bypassrls.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
