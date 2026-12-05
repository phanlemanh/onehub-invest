# Review findings: trang-du-an-invest (round 1)

Người chấm: M5.chấm-2, làn tay, run-log ghi lúc chạy. Đo trên bản chép DB máy thu ở M5 (DB riêng lượt `oneinvest_suite_da13ui`
chép từ `oneinvest_may_thu` lúc 08:07:45Z, đã xoá sau lượt).

## Trong hợp đồng

- **AC-4 / E4: dòng nguồn «cập nhật {ngày}» ra «cập nhật —» trên dữ liệu thật, và ca E4 xanh vì lấy đáp án từ chính hàm lỗi**
  Người dùng thấy gì: Mọi trang dự án có giá hay quỹ căn chủ đầu tư (91 trên 417) ghi «Giá và quỹ căn theo danh mục chủ đầu tư, cập
  nhật —.» thay vì ngày bản chụp. Người đọc không biết số giá CĐT cũ hay mới. Thấy trên ảnh E9-step1 và E9-step5.
  Căn cứ: Trang chỉ đọc, không lộ hay mất dữ liệu; nhưng hợp đồng nói rõ dòng nguồn phải có ngày, và ca máy không bắt được lỗi.
  Nguyên nhân: `cdt_price_as_of`, `inventory_as_of` kiểu `date` (view 164 dòng 115, DDL cloud dòng 25, 28); `projects-public.ts:111`
  đọc `::text` ra «2026-12-03» không có múi; `fmtVnDate` (`lib/format.ts:111`) qua `toInstant` đòi chuỗi có múi nên trả «—».
  Ca E4 (`app/tests/trang-du-an-invest.test.tsx:317`) so với `cập nhật ${fmtVnDate(NGAY)}` với `NGAY = "2026-12-01"` — đáp án
  tự tính bằng chính hàm lỗi, nên ca khẳng định «cập nhật —» và xanh.
  file: `app/src/lib/projects-public.ts`, `app/tests/trang-du-an-invest.test.tsx`
  severity: high
  Đề xuất: sửa trong vòng (đáp án viết tay «2026-12-01», định dạng ngày không qua `toInstant`)

- **AC-3 / E17: hai chữ tiến độ S08 có trong DB máy thu mà chưa có dòng ánh xạ**
  Người dùng thấy gì: Hai dự án có tiến độ ghi bằng câu dài thì huy hiệu, ô «Tình trạng» xử như chữ lạ (NULL). Hợp đồng đòi chữ lạ
  trên DB máy thu đếm bằng 0.
  Căn cứ: Không sai số, chỉ thiếu nhãn; sửa rẻ (thêm hai dòng `pipeline/mappings.yaml`), nhưng là tiêu chí đã ký.
  Hai chữ (nguyên văn ở log E17, đã che mã nhà): «Hiện đang hoàn thiện mặt ngoài biệt thự <mã>, thi công hạ tầng và cảnh quan nội
  khu» · «Đã hoàn thiện hạ tầng, cảnh quan».
  file: `pipeline/mappings.yaml`
  severity: medium
  Đề xuất: sửa trong vòng

- **AC-12 / E17: thước đếm tin mỗi dự án tự lệch vì mốc «30 ngày» trôi trong lượt đo 88 phút**
  Người dùng thấy gì: Không ảnh hưởng người dùng; thước báo 22 dự án lệch (đầu tiên nút 183: bộ nạp 3 ≠ câu đếm 4 tin bán) dù bộ nạp
  đúng.
  Căn cứ: Đã soát chỉ đọc sau lượt: đếm lại nút 183 bằng cả hai đường (bộ lọc của bộ nạp và câu `dem-tin-du-an.sql`) đều ra 3, không
  tin nào chỉ có ở một bên; có 43 dự án mang tin có `last_seen` rơi qua mốc `now() - 30 ngày` giữa 08:08Z và 09:37Z. Câu đếm chạy
  một lần đầu lượt, bộ nạp gọi từng dự án sau đó — hai bên dùng `now()` khác nhau.
  file: `_acceptance/trang-du-an-invest/probes/do-may-thu.mts`
  severity: medium
  Đề xuất: sửa thước trong vòng (một mốc thời gian chung, hoặc đo cả hai trong một giao dịch REPEATABLE READ), rồi đo lại

- **AC-12 / E17: đối chứng đột biến «bỏ tin gắn mức toà» không chạy được**
  Người dùng thấy gì: Không; nhưng chiều đỏ của thước chưa được chứng.
  Căn cứ: Log E17: «KHÔNG ĐO ĐƯỢC: bind message supplies 2 parameters, but prepared statement "" requires 1» — câu đột biến bỏ một
  tham số mà lời gọi vẫn truyền hai.
  file: `_acceptance/trang-du-an-invest/probes/do-may-thu.mts`
  severity: medium
  Đề xuất: sửa thước trong vòng

## Ngoài hợp đồng — người quyết ở Gate 2

- **E17 chạy 88 phút trên M5** (5310 giây, phần lớn là ~1700 câu đếm từng dự án, mỗi câu vài giây khi DB bận). Lượt sau dễ vượt trần
  làn và làm trôi mốc thời gian như trên. Đề xuất: đếm bộ nạp theo lô hoặc song song có trần. severity: low. Đề xuất: known-limits.
- **Danh sách toà dài và có toà hiện hai lần** (một bản tên thường, một bản viết hoa không dấu) — tác tử chấm E19 thấy trên E9-step1;
  khối Toà đẩy lưới tin xuống dưới 1100 px ở 1280 px. severity: low. Đề xuất: new-contract (gộp bí danh toà thuộc dãy danh bạ).
- **«Căn chủ đầu tư còn 342 — Trên 342 căn trong quỹ»** trên dự án đủ nhất: số còn bằng tổng quỹ, đọc như chưa bán căn nào; chưa
  soát là dữ liệu bản chụp hay cách tính. severity: low. Đề xuất: soát ở vòng sau.
- **Quy mô in «423.6 ha»** dấu chấm thập phân, khác lối viết số của cổng. severity: low.

## Không do hàng này

- Suite `app_ui` đỏ một ca: `ON12-AC-5 bảng kiểm chất lượng trên DB local diễn giải đủ` — «DB local cần ≥ 2 loại kiểm trong 7
  ngày»; log in «0 dòng, 0 loại kiểm trong 7 ngày». Ca phụ thuộc dữ liệu: M5 không chạy pipeline đêm nên bảng kiểm DQ không có dòng mới.
  Nhánh không chạm `app/tests/ops-nhan-theo-context.test.tsx`. Không chạy lại vì kết quả theo dữ liệu, chạy lại sẽ đỏ y vậy.
- Ô scripts `chep-db-sang-m5.test.mjs` đỏ có sẵn trên main (ghi chú chấm) — sửa ở HT58, PR phanlemanh/onehub-invest#684, đã gộp.

Cụm ngoài vùng phủ: cluster: n-a.
