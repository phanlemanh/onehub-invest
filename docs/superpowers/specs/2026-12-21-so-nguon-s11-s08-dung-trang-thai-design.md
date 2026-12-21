# HT11 thẻ S08 có số thật — thiết kế

Hồ sơ `_acceptance/so-nguon-s11-s08-dung-trang-thai` · hàng HT11 của `docs/plan/lo-trinh.json` · hạng T3 (chạm `db/migrations/**`) ·
đứng trên NK1 (migration 122, đã áp) và NK2 (`thuoc-van-hanh-nguon-kho`, PR 816, chưa gộp).

## 1. Hiện trạng đo được

Đọc chỉ-đọc trên DB máy thu ngày 21/12/2026, khoảng 11:50Z; mã theo `origin/main` 69343d2d6.

| Vế của câu giao gốc (24/11) | Hiện trạng | Nguồn số |
|---|---|---|
| Sổ nguồn S11 ở trạng thái tạm dừng | xong từ NK1: `paused`, lý do «hoãn nạp S11 — ROADMAP §3 mục 53», có điều kiện bật lại | `source_registry` |
| Đo độ tươi không còn dòng S11 | xong từ NK1: bộ đo chỉ lấy nguồn `active` (`scripts/lib/freshness.mjs`, `REGISTRY_SQL`); chưa chạy chính lệnh, AC-5 chạy | mã + sổ |
| Chữ lý do S08 đúng hiện trạng | chưa: `reason` và `note` cùng ghi «Chưa thu — đổi active khi…» dù S08 đang `active` | `source_registry` |

Phần còn thiếu mà người vận hành nhìn thấy: S08 có `stg_tables` rỗng, nên thẻ S08 của NK2 vàng với câu «chưa khai bảng nạp trong sổ nguồn»,
0 dòng. Dữ liệu thật thì có:

| Lần thu S08 (giờ VN) | 25/10 | 01/11 | 08/11 | 15/11 | 22/11 | 29/11 | 06/12 | 13/12 | 20/12 |
|---|---|---|---|---|---|---|---|---|---|
| Dòng hai bảng nạp | 19.669 | 20.219 | 20.420 | 20.520 | 20.875 | 21.474 | 21.759 | 22.073 | 21.821 |

9 lần thu, tổng 188.830 dòng (`stg_s08_inventory` 187.518 + `stg_s08_project` 1.312). Cả 9 bản thu đều nằm trong `source_ids` của S08.

## 2. Việc làm

Một migration dữ liệu `db/migrations/179_so_nguon_s08_bang_nap.sql`, sửa đúng một dòng `source_registry` (`code = 'S08'`), không đổi cột:

1. `stg_tables` từ rỗng thành `{stg_s08_inventory,stg_s08_project}`, chỉ khi còn rỗng.
2. `reason` về NULL, chỉ khi S08 đang `active` và chữ còn mở đầu bằng «Chưa thu — đổi active khi». Nguồn đang thu không mang lý do dừng: đường bật lại
   nguồn của `pipeline/lib/lenh.mjs` cũng đưa `reason` về NULL, và tám nguồn `active` còn lại đều NULL.
3. `note` thành «Thu mỗi tuần một lượt, chỉ đọc (AGENTS.md luật 5)», cùng điều kiện chữ cũ. Không ghi ngày hay số dòng vào chữ: số nằm trên thẻ, chữ
   mang số sẽ sai lại sau một tuần.

Áp lại không đổi ô nào; giá trị người vận hành đã sửa tay thì giữ. DB không có bảng `source_registry` (cloud) hay không có dòng S08 (DB dựng từ
migration): không làm gì, không lỗi. Tệp chỉ mang mã `S08`, tên bảng và chữ trên, không tên nguồn thật.

`db/migrations/lui/lui-179.sql` đưa ba ô về giá trị trước áp, chỉ khi chúng còn đúng giá trị 179 đã ghi. Chữ cũ lấy nguyên văn từ dòng S08 thật, chụp ở
`_acceptance/so-nguon-s11-s08-dung-trang-thai/probes/s08-truoc.json` kèm md5; test dùng cùng tệp ấy, không gõ tay. Bước áp so md5 trước khi chạy 179: lệch
(ai đã sửa sổ sau 21/12) thì dừng và báo, vì 179 sẽ bỏ qua chữ và lui-179 sẽ trả sai.

Không sửa mã đo hay giao diện: NK2 đọc `stg_tables` nên thẻ tự có số ở lượt đo kế.

## 3. Ai đọc `stg_tables`, và có đỏ mới không

| Bên đọc | S08 đổi thế nào khi khai bảng nạp |
|---|---|
| Bước nguồn kho NK2 (`605_kho_luot_thu.sql`, `nguon-kho.mjs`) | vàng → đạt; 9 lần thu, lần gần nhất 21.821 dòng, −252 (−1,1%) so lần trước, dưới ngưỡng co rút 5% |
| Độ tươi, bản CLI và bản `/ops` (`freshness.mjs`, `freshness.ts`) | không đổi: S08 có câu đo riêng trong `PROBES`, `stg_tables` chỉ dùng cho mã không có câu riêng |
| Báo cáo ngày | không đổi: NK2 loại `kho-luot-thu` khỏi Q1, và thẻ S08 không đỏ |
| Migration 149 khi áp lại | đọc bảng nạp của mọi mã, nhưng chỉ ghi `source_ids` của S07, S09, S16 |
| `scripts/so-nguon-kho.test.mjs` | **đỏ mới nếu không sửa**: bảng mong đợi đòi S08 có `stg_tables` rỗng. Ca này chạy trên bản chép DB máy thu, nên sẽ đỏ ngay sau khi áp |

Dòng cuối là lý do vùng của hàng có thêm tệp test ấy và hợp đồng có AC-8: bảng mong đợi nhận S08 rỗng (chưa áp 179) hoặc đúng hai bảng (đã áp), theo khuôn đã dùng cho 149.

Trên 8 cặp lần thu liền nhau của S08, lần giảm duy nhất là −1,1%, nên thẻ không đỏ co rút trên lịch sử đang có. Lần thu sau giảm quá 5% thì thẻ đỏ:
đó là việc của thước NK2, không phải đỏ giả.

## 4. Bảng phủ ca

Số trong ô đếm từ DB máy thu 21/12. «Ai đọc phía sau»: thẻ NK2, trừ khi ghi khác.

| Chiều | Giá trị | Máy thu có | Phủ |
|---|---|---|---|
| Dòng S08 trong sổ | có, `active`, chữ cũ, bảng rỗng | 1 | AC-1, AC-3 |
| | có, người đã khai bảng khác | 0 | AC-2 |
| | có, người đã sửa chữ | 0 | AC-2 |
| | có, không `active` | 0 | AC-2 |
| | không có dòng (DB dựng từ migration) | — | AC-2 |
| Bảng `source_registry` | có · không (cloud) | có | AC-1 · AC-2 |
| Số lần áp | một · hai | — | AC-1 · AC-2 |
| Dòng của mã khác | 16 dòng | 16 | AC-1 |
| Độ tươi trước và sau (đọc: CLI, `/ops`) | mọi mã `active` | 9 mã | AC-4 |
| Lùi | giá trị 179 còn nguyên · đã bị sửa tiếp | — | AC-6 |

## 5. Áp và lùi

Chữ ký Cổng Bằng chứng kèm lời áp lên DB máy thu, nên hồ sơ có `ap-may-thu.md` đủ năm thứ trước cổng ấy: lệnh áp, số chạy thử, sao lưu bảng
`source_registry`, cách lùi (`lui-179.sql`), lệnh kiểm sau. Bản sao lưu ở lại máy thu vì bảng mang tên nguồn thật. Không áp lên cloud: cloud không có bảng này.

Thứ tự: NK2 vào `main` → kiểm sau áp của NK2 xong → HT11 gộp → áp 179. Áp sớm hơn thì bảng số chạy thử của NK2 (S08 `warn`) lệch thật.

Nhánh HT11 lấy `main` sau khi NK2 gộp rồi mới viết mã: AC-3 và AC-7 gọi bước nguồn kho và khối «Nguồn kho» của NK2.

## 6. Giới hạn

- Thẻ đổi ở lượt đo kế sau khi áp (job đo mỗi giờ), cloud sau lượt đồng bộ kế; không đổi ngay lúc áp.
- 179 không khai `universe` của S08, và không đụng nguồn kho khác.
