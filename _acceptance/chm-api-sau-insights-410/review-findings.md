# Review findings: chm-api-sau-insights-410 (round 2)

Soát mã ngữ cảnh mới trên 804e962de (một tác tử không đọc phiên làm, chỉ đọc diff so `98ffa91bb`, hợp đồng và evals).

## Trong hợp đồng

Năm lỗi dưới thuộc AC đã duyệt; sửa cả năm ở cac6bc40c (dòng sổ `d-20261204T135117Z-11`), chấm lại trên M5.

- **Chiều đỏ HT44 viết assert riêng thay vì gọi chính phép đo ô (AC-2)** — nới phép đo của ô insights 410 thì chiều đỏ
  vẫn xanh. Sửa: ma trận và ca «mã không đích» gọi `doO` / `doOGo`; chiều đỏ gọi đúng hàm đó trên bản route trả 200.
  file: `app/tests/chuyen-huong-ma-thi-truong.itest.tsx` · severity: medium
- **Cột khoá ngoại NOT NULL trỏ mã dài làm bước dựng trước 064 dừng (AC-4)** — DB hôm nay không có dòng như vậy, nhưng
  thêm số liệu cấp tỉnh sau này thì `UPDATE … = NULL` lỗi. Sửa: cột NOT NULL thì xoá dòng trên bản sao, log ghi «(xoá)».
  file: `scripts/chuyen-huong-ma-thi-truong/acceptance.mjs` · severity: medium
- **`kiemGhim` không đòi tiền tố khớp tên thị trường và 32 mã ngắn khác nhau (AC-4)** — danh sách ghim gõ lẫn
  `vn-tinh-` với `vn-thanh-pho-` vẫn qua. Sửa: đối chiếu tiền tố với tên («Tỉnh …» ↔ `vn-tinh-`, còn lại
  `vn-thanh-pho-`), đòi 32 mã ngắn khác nhau.
  file: `scripts/chuyen-huong-ma-thi-truong/acceptance.mjs` · severity: low
- **Nhánh bản gốc đã có 32 mã dài trả về không soát (AC-4)** — bản gốc dùng lại không được đếm lại. Sửa: `demSau` chạy
  ở cả hai nhánh (32 mã dài, 0 mã ngắn, 0 dòng khoá ngoại trỏ mã dài).
  file: `scripts/chuyen-huong-ma-thi-truong/acceptance.mjs` · severity: low
- **Thước phạm vi cho đổi cả tệp `_acceptance/config.yaml` (AC-3)** — Sửa: chỉ cho thêm đúng dòng `ht44_pham_vi:`, mọi
  dòng +/- khác đỏ; có chiều đỏ cấy dòng lạ.
  file: `_acceptance/chm-api-sau-insights-410/probes/pham-vi.mjs` · severity: low

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Bước dựng trước 064 không đảo ba cột ra đời sau 064 (data_level_change, data_level_unit, group_address_cards.province_area_id)**
  Người dùng thấy gì: Không ai thấy gì: đây là bản DB thử dùng một lần cho phép đo. Trên bản thử, vài dòng ở ba cột này vẫn mang mã ngắn trong khi bảng thị trường đã về mã dài, nên một phép đo sau này đọc ba cột đó trên bản thử sẽ thấy dữ liệu lệch.
  Căn cứ: Ba cột không có khoá ngoại và không có ô nào của HT44 hay hồ sơ đổi mã đọc chúng; DB thật không bị chạm. Sửa sau chỉ là thêm ba câu UPDATE vào bước dựng.
  file: `scripts/chuyen-huong-ma-thi-truong/acceptance.mjs`
  severity: low
  Đề xuất: known-limits

- **Bộ chấm `acceptance.mjs` dùng chung với hồ sơ đã ký `chuyen-huong-ma-thi-truong`, nay đổi cách dựng bản gốc**
  Người dùng thấy gì: Không đổi gì trên cổng. Lần sau ai chấm lại hồ sơ đổi mã đã ký, bộ chấm sẽ tự dựng bản gốc về trước 064 (danh sách 32 mã ghim) thay vì đòi DB còn mã dài; kết quả đo vẫn trên cùng ma trận ô.
  Căn cứ: Không tệp nào dưới `_acceptance/chuyen-huong-ma-thi-truong/` đổi (thước phạm vi E3 đỏ nếu đổi); hành vi mới chỉ thêm đường dựng, không bỏ ô đo nào. Ghi để người biết pin của hồ sơ kia chạy bộ chấm mới.
  file: `scripts/chuyen-huong-ma-thi-truong/acceptance.mjs`
  severity: low
  Đề xuất: known-limits
