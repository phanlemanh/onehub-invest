# Review findings: phep-do-cu-theo-so-tien-moi (vòng 1)

## Trong hợp đồng

- **Hình dạng 5 (tuyên quét LỚP, chỉ có điểm-case): E5 tuyên mọi phép đo PL29 chỉ ghi DB oneinvest_p4_sca_*, nhưng bỏ sót probes/migration.mjs, tệp này mặc định ghi vào DB oneinvest** — `_acceptance/phep-do-cu-theo-so-tien-moi/rang/do.mjs:277` · high · AC: AC-5
  AC-5 trong contract.md hứa cho cả lớp: «Phép đo của PL29 chỉ ghi vào DB tên oneinvest_p4_sca_*». e5ChonDb (dòng 277-317) chỉ thử năm tệp viết tay: ops-facts-moc.test.mjs, seed.mjs, _db.mjs, trang.mjs, facts.mjs. evals.yaml E5 cũng ghi «Năm script có ghi DB». Không có bước nào liệt kê thư mục probes/ hay các lệnh E1-E13 của PL29 để đối chiếu số phần tử.  Phần tử bị sót là _acceptance/so-cuoc-goi-ai/probes/migration.mjs, chính là E1 của PL29 (executors.script.sca_migration = `node .../migration.mjs`, không đặt DATABASE_URL). Tệp này có `const DB_URL = process.env.DATABASE_URL ?? "postgres://…/oneinvest"`, rồi chạy BEGIN, CREATE SCHEMA, áp 052 hai lần, ROLLBACK. Nó không dùng _db.mjs và không có chốt tên DB. Vậy câu lệnh ghi vẫn chạy trên DB oneinvest (có ROLLBACK), trái lời hứa của AC-5, trong khi E5 in «ĐẠT AC-5» (đã chạy lại và thấy đúng như vậy). E1 cũng nằm trong 12 phép đo mà AC-6 ghim lại.  Cần ma trận lấy từ danh sách tệp hoặc lệnh thật của probes, mỗi tệp có nối DB một assert.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **E5 nối thật vào Postgres localhost:5433 dù cây giả hứa «không chạm máy chủ nào»; ca «chạy qua chốt» in ok khi 2/3 ca test đỏ**
  Người dùng thấy gì: Một bước kiểm nội bộ nói là không chạm kho dữ liệu nào nhưng thật ra có thử nối vài lần, và vẫn báo đạt dù phần lớn ca bên trong hỏng. Người dùng sản phẩm không thấy gì khác, nhưng người đọc báo cáo có thể tin bước kiểm này chặt hơn thực tế.
  Căn cứ: Không mất hay lộ dữ liệu vì kho được gọi tới không tồn tại, hậu quả chỉ là một dòng báo đạt đáng tin ít hơn vẻ ngoài, nên ghi lại hạn chế là đủ.
  file: `_acceptance/phep-do-cu-theo-so-tien-moi/rang/do.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (assert chuỗi có mặt trong khi lời hứa là quan hệ giá trị): AC-2 hứa «số trên trang = số của hàm tổng hợp», nhưng phép đo so data.nhom, còn HTML chỉ được dò chuỗi**
  Người dùng thấy gì: Nếu trang Cuộc gọi AI hiện nhầm cột, sai chi phí hoặc sai đơn vị tiền, bước kiểm tự động vẫn có thể báo đạt. Người vận hành khi đó đọc số sai mà không được cảnh báo.
  Căn cứ: Chưa có dấu hiệu trang đang hiện sai và giao diện này đã được chấm ở hồ sơ trước, không mất hay lộ dữ liệu; người ký nên biết bước kiểm chưa canh từng con số trên màn.
  file: `_acceptance/so-cuoc-goi-ai/probes/trang.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm tính, không ghim thông điệp): dòng «canh bao so cu» mà E3 đòi chỉ dựa vào `s.html !== t.html`**
  Người dùng thấy gì: Nếu cảnh báo «số đã cũ» biến mất khỏi trang, bước kiểm tự động vẫn báo đạt. Người vận hành có thể tưởng số cũ là số mới.
  Căn cứ: Lỗ hổng có từ trước và chỉ ở bước kiểm, chưa cho thấy cảnh báo đang hỏng, không mất hay lộ dữ liệu, siết lại sau thì rẻ.
  file: `_acceptance/so-cuoc-goi-ai/probes/facts.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình, không đối chứng dương): «không còn DB thử nào của lượt» ở E2 chỉ assert danh sách rỗng**
  Người dùng thấy gì: Bước kiểm việc dọn kho dữ liệu thử có thể luôn báo sạch kể cả khi còn sót. Hậu quả nếu có chỉ là kho thử nằm lại trên máy chấm.
  Căn cứ: Chỉ ảnh hưởng chỗ chứa trên máy chấm, không đụng dữ liệu thật hay người dùng và dọn tay được, nên không đáng mở việc riêng.
  file: `_acceptance/phep-do-cu-theo-so-tien-moi/rang/do.mjs`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
