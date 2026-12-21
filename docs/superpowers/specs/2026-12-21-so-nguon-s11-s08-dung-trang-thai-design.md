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

Một migration dữ liệu `db/migrations/179_so_nguon_s08_s07.sql`, sửa đúng hai dòng `source_registry` (`S08`, `S07`), không đổi cột.

Dòng S08:

1. `stg_tables` từ rỗng thành `{stg_s08_inventory,stg_s08_project}`, chỉ khi còn rỗng.
2. `reason` về NULL, chỉ khi S08 đang `active` và chữ còn mở đầu bằng «Chưa thu — đổi active khi». Nguồn đang thu không mang lý do dừng: đường bật lại
   nguồn của `pipeline/lib/lenh.mjs` cũng đưa `reason` về NULL, và tám nguồn `active` còn lại đều NULL.
3. `note` thành «Thu mỗi tuần một lượt, chỉ đọc (AGENTS.md luật 5)», cùng điều kiện chữ cũ. Không ghi ngày hay số dòng vào chữ: số nằm trên thẻ, chữ
   mang số sẽ sai lại sau một tuần.

Dòng S07 (giám sát thêm 21/12). Mạnh chốt «S07 ngừng» 04/12, nhắc lại «Giữ S07 ngừng» 11/12 (kênh riêng, claudedp-0312-33, claudedp-1112-3); bản
thu cuối 03/12. Sổ còn `active` nên lưới độ tươi đỏ mỗi lượt: 436 giờ, SLO 48 (đo 21/12 12:02Z).

- `status` thành `paused`, `reason` «ngừng thu theo lời Mạnh 04/12/2026, nhắc lại 11/12/2026», `resume_when` «chỉ khi Mạnh có lời riêng cho thu lại S07».
- Chỉ khi S07 còn `active`, không có bản thu nào `collected_at >= '2026-12-05T00:00:00+07:00'`, và `change_request_applies` không có `source.resume` của S07 đã áp.
  Một trong hai dấu ấy nghĩa là S07 đã được cho thu lại sau lời trên, 179 không được dừng nó. Bản thu nhận theo hợp của hai cách: nguồn thuộc `source_ids`,
  hoặc snapshot có dòng ở bảng nạp; chỉ dùng một cách thì sót nguồn dùng chung hai mã, hoặc sót bản thu nạp 0 dòng.
- Giữ nhịp 48 giờ, bảng nạp và ghi chú, để bật lại là đo được ngay và thẻ vẫn hiện số cũ.

Kho đã có nút «Tạm dừng» trên trang Thu thập làm cùng việc cho S07 (`source.pause`, `pipeline/lib/lenh.mjs`). Đi trong 179 vì giám sát xếp vậy: cùng một
lượt áp, có lùi và có phép đo; bấm nút trước khi kiểm sau áp NK2 xong thì bảng số chạy thử của NK2 (S07 `pass`) lệch thật.

Áp lại không đổi ô nào; giá trị người vận hành đã sửa tay thì giữ. DB không có bảng `source_registry` (cloud) thì không làm gì; thiếu dòng S08 hay S07 (DB dựng từ
migration) thì bỏ riêng vế ấy; đều không lỗi. Tệp chỉ mang mã `S08`, tên bảng và chữ trên, không tên nguồn thật.

`db/migrations/lui/lui-179.sql` đưa ba ô của S08 và ba ô của S07 về giá trị trước áp, chỉ khi chúng còn đúng giá trị 179 đã ghi. Chữ cũ lấy nguyên văn từ dòng S08 thật, chụp ở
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

## 3b. Tạm dừng S07 có làm mất gì không

Tìm mọi tệp chạm `source_registry` trên `app pipeline scripts agent data-api collector db`, rồi lọc nơi đọc `status`:

| Nơi đọc | S07 sang tạm dừng thì |
|---|---|
| Độ tươi, bản CLI và bản `/ops` | hết hàng S07; đây là mục đích |
| Thẻ nguồn kho (NK2) | «Đạt» → «Tạm dừng», không chấm nữa; lần thu cuối và tổng 13.073 dòng vẫn hiện |
| Bảng nguồn trang Thu thập, trang Nguồn, ở máy thu | nhãn «Tạm dừng», ra khỏi số tổng độ tươi; nút đổi thành «Bật lại» cho quản trị viên |
| Bảng nguồn trang Thu thập, trên cloud (`ops-cloud.ts`) | **S07 rời bảng**: bảng dựng từ hàng độ tươi, nguồn tạm dừng không có hàng; S11 đang như vậy. Thẻ nguồn kho vẫn hiện S07 |
| Báo cáo ngày, ô «độ tươi quá hạn» (P1) | bớt một mục S07/vn |
| Gói đồng bộ cloud, `dq_check_results` | dòng `kho-luot-thu` của S07 và S08 đổi ở lượt đo kế |
| Bản tin vận hành lên cloud (`push-ops-facts.mjs`) | `sourceRuns` đổi `status` của S07; khối độ tươi mất hàng S07; bản tin không mang lý do |
| Quyết định chạy bộ thu (`vong-doi.mjs`) | không đổi: script thu S01, S02, S05, S06, S08 hỏi, không script nào của S07 hỏi; S07 đã tắt lịch từ 04/12 |
| Bộ che tên nguồn, soát tầng A | không đổi: đọc mọi dòng, không lọc trạng thái |
| `scripts/so-nguon-kho.test.mjs` | **đỏ mới nếu không sửa**: chỉ nhận nhịp 48 giờ khi S07 `active`, tạm dừng thì đòi nhịp trống |

Dữ liệu S07 cũ đọc theo mã hay theo bảng, không qua trạng thái: nối dự án (`ban-ghi-nguon.mjs`, `project_links` 6.074 dòng nguồn S07), danh bạ
(`registry_aliases` 344 tên còn hiệu lực), cây `/ops/registry` (`doc.ts`), đồng bộ cloud và cổng Invest. Ba bảng nạp có 411, 6.624 và 6.038 dòng.
179 không ghi vào bảng nào ngoài `source_registry`. AC-10 đo lại điều này trên bản chép thay cho lời khẳng định từ việc đọc mã.

`check-freshness` sau khi áp vẫn thoát 1 vì S16 quá hạn thật (568 giờ, SLO 192); ngoài phạm vi hàng này.

## 4. Bảng phủ ca

Số trong ô đếm từ DB máy thu 21/12. «Ai đọc phía sau»: thẻ NK2, trừ khi ghi khác.

| Chiều | Giá trị | Máy thu có | Phủ |
|---|---|---|---|
| Dòng S08 trong sổ | có, `active`, chữ cũ, bảng rỗng | 1 | AC-1, AC-3 |
| | có, người đã khai bảng khác | 0 | AC-2 |
| | có, người đã sửa chữ | 0 | AC-2 |
| | có, không `active` | 0 | AC-2 |
| | không có dòng (DB dựng từ migration) | — | AC-2 |
| Dòng S07 trong sổ | `active`, bản thu cuối 03/12 | 1 | AC-9, AC-10 |
| | có bản thu từ 05/12 (đã được cho thu lại) | 0 | AC-9 |
| | đã có lệnh bật lại, chưa có bản thu mới | 0 | AC-9 |
| | đã tạm dừng, lý do khác | 0 | AC-9 |
| | không có dòng | — | AC-9 |
| Bảng `source_registry` | có · không (cloud) | có | AC-1 · AC-2 |
| Số lần áp | một · hai | — | AC-1 · AC-2 |
| Dòng của mã khác | 15 dòng | 15 | AC-1 |
| Độ tươi trước và sau (đọc: CLI, `/ops`) | mọi mã `active` | 9 mã | AC-4 |
| Lùi | giá trị 179 còn nguyên · đã bị sửa tiếp | — | AC-6 |

## 5. Áp và lùi

Chữ ký Cổng Bằng chứng kèm lời áp lên DB máy thu, nên hồ sơ có `ap-may-thu.md` đủ năm thứ trước cổng ấy: lệnh áp, số chạy thử, sao lưu bảng
`source_registry`, cách lùi (`lui-179.sql`), lệnh kiểm sau. Bản sao lưu ở lại máy thu vì bảng mang tên nguồn thật. Không áp lên cloud: cloud không có bảng này.

Thứ tự: NK2 vào `main` → kiểm sau áp của NK2 xong → HT11 gộp → áp 179. Áp sớm hơn thì bảng số chạy thử của NK2 (S08 `warn`) lệch thật.

Nhánh HT11 lấy `main` sau khi NK2 gộp rồi mới viết mã: AC-3 và AC-7 gọi bước nguồn kho và khối «Nguồn kho» của NK2.

## 6. Giới hạn

- Thẻ đổi ở lượt đo kế sau khi áp (job đo mỗi giờ), cloud sau lượt đồng bộ kế; không đổi ngay lúc áp.
- 179 không khai `universe` của S08, và không đụng nguồn khác ngoài S07, S08.
- Ghi chú của S07 còn câu «Đổi active khi importer stg_s07 (migration 093) chạy»; không màn nào hiện ghi chú này, điều kiện bật lại đọc ở `resume_when`.
