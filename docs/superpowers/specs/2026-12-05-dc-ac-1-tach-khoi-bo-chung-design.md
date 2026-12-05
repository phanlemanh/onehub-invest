# Thiết kế: tách ca DC-AC-1 thời gian thật khỏi bộ app chung (dc-ac-1-tach-khoi-bo-chung)

Ngày 2026-12-05 · dãy P3 · T2 (hạ tầng test) · GS giao 05/12, thay hàng `dc-ac-1-thoi-gian-that-chay-rieng`.

## Vấn đề (soát chỉ đọc 05/12)

Ca «DC-AC-1 thời gian thật — 600 trên DB local thật trong giao dịch ROLLBACK» (app/tests/dong-chay-cloud.test.tsx:322) đo ba lần
600 trên DB lượt. Trần là 45 s, lấy trung vị ba lần (Mạnh duyệt 01/12). Ca đỏ giả ở năm lượt ngày 04–05/12, trên cả hai máy.

Bốn nhật ký app_ui ngày 04/12 trên Mac mini, tải 4,8–7,3, đều xanh:

| Lượt | Lần 1 | Lần 2 | Lần 3 |
|---|---|---|---|
| a333bd31 | 24,5 | 198,4 | 31,7 |
| f38971d3 | 24,1 | 209,7 | 33,8 |
| 5a18a325 | 24,3 | 194,9 | 36,7 |
| 5ccb9378 | 26,3 | 218,7 | 33,0 |

Lần hai luôn khoảng 200 s, ngay cả ở lượt xanh. Lượt đỏ là khi lần ba cũng vượt 45 s vì tải.

Gốc (suy luận từ số và mã):
- Đồng hồ của ca bọc cả câu `pg_advisory_xact_lock(hashtext('s03-moc-ngay'))` ở đầu thân 600. Khoá này có hiệu lực trên toàn DB.
- Bộ app chạy `--test-concurrency=8` trên MỘT DB lượt. Có 12 chỗ gọi `refreshFlow` (600 trên lược đồ nháp) trong 7 tệp.
- Trong ~24 s lần một giữ khoá, các tệp khác xếp hàng. Lần hai vào hàng sau chúng; tới lần ba thì hàng đã hết.
- Kế hoạch truy vấn lật thì lần ba cùng phiên cũng phải chậm, nhưng lần ba lại bình thường.
- Trong bộ chung, `localDbUrl()` đọc `TEST_DATABASE_URL_ADMIN` do db-thu.sh đặt, nên ca không đụng DB thật.

## Lối chọn

Bộ chung bỏ ĐÚNG ca này bằng cờ `--test-skip-pattern` của node (v24.21.0). Ca chạy riêng trên DB lượt riêng bằng executor mới, và
executor ấy có trong `suite_keys` nên làn ghim lại vẫn chạy nó mỗi lượt. Không sửa tệp ca, nên trần 45 s và luật trung vị ba lần giữ
nguyên. Kho đã dùng `--test-skip-pattern` cho CI (`scripts/lib/ci-can-du-lieu.mjs`).

Tệp chạm:
- `app/package.json`: lệnh `test` thêm `--test-skip-pattern="^DC-AC-1 thời gian thật"`, đặt sau `env ONEHUB_SUITE_CHUNG=1`. Phép soát
  `^bash ../db/db-thu.sh \S+ --chay env ONEHUB_SUITE_CHUNG=1 ` của SCB-AC-1 vẫn khớp.
- `_acceptance/config.yaml`:
  - `executors.test.dc1_thoi_gian_that: "cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern=\"^DC-AC-1 thời gian thật\" tests/dong-chay-cloud.test.tsx"`;
  - `executors.suite.dc1_thoi_gian_that`: cùng lệnh, trần, không bọc suite-neu-doi (GS 05/12: không sửa scripts/suite-neu-doi.mjs vì
    #677, #672 đang chạm). Chạy mọi lượt, khoảng hai phút;
  - `suite_keys` thêm `executors.suite.dc1_thoi_gian_that`.
- `app/tests/suite-chung-bo-ca.test.tsx`: ca mới — mẫu bỏ qua trong `scripts.test` khớp đúng một tên test trong dong-chay-cloud.test.tsx
  (đọc tệp lúc chạy). Đối chứng: mẫu khớp 0 ca và mẫu khớp 2 ca đều đỏ. Executor riêng có trong config với cùng mẫu.
- `scripts/suite-neu-doi.test.mjs` (GS duyệt ranh giới 05/12): ca S4V-AC-6 so `suite_keys` với tám key cứng, nên thêm key thứ chín thì ca
  này đỏ. Sửa: danh sách chín key, key mới miễn vế «bọc suite-neu-doi» kèm lý do ngay trong ca; thiếu key mới hay thừa key lạ đều đỏ. Không chạm scripts/suite-neu-doi.mjs.

## Phép đo chứng gốc

Lượt đầu của executor riêng in ba lần đo. Gốc đúng thì lần hai xấp xỉ lần một: lần hai ≤ 2 × lần một và ≤ 45 s, không còn ~200 s.
Lần hai vẫn ~200 s thì gốc sai: dừng, báo GS, không ký.

## Ai trông vào ca này (bảng phủ, grep 05/12)

- Eval nhắc DC-AC-1 hay dong-chay-cloud: 8 hồ sơ, 19 eval.
  - Chỉ một eval đo ca thời gian thật: `dong-chay-len-cloud` E1 [signed-off], executor `dong_chay_cloud`, chạy tệp TRỰC TIẾP bằng
    node (không qua `npm test`), nên không bị mẫu bỏ qua → vẫn đo ca.
  - `df4_cu`, `df4_app`, `ggc_app`, `viewer_the_duyet`, `dc_tu_don`, `app-moc.sh` không đi qua `npm test` → không đổi.
- Eval trỏ `executors.test|suite.app_ui`: 84 hồ sơ (81 signed-off, 3 machine-cleared), kỳ vọng «exit 0» của cả bộ. Ca DC-AC-1 thời gian
  thật ra khỏi bộ ấy nhưng chạy ở suite riêng trong cùng làn, nên không eval nào mất phép đo lặng.
  - Có hai eval app_ui nêu dong-chay-cloud trong kỳ vọng: can-cung-tieu-chi-gom-tin-suy-ra E9, phat-bieu-db-do-tren-main E9. Cả hai
    không nêu ca thời gian thật.
- CI (`.github/workflows/ci-test.yml`) chạy `npm test` trên DB trống, nên cũng bỏ ca này. Trên DB trống ca chỉ soát hình (ba dòng, khoá
  đọc); hình đã có ca «DC-AC-1 bảng tính sẵn» giữ. Ghi Known limit, không thêm bước CI.

## Ngoài phạm vi (GS ghi nợ thành hàng riêng)

- Khoá tư vấn theo lược đồ trong pipeline/sql/600 (gốc sâu của việc xếp hàng giữa các lược đồ nháp).
- Đuôi dài của 600 thật trên máy thu: 674 lượt refresh-data-flow, trung vị 32 s, p95 87 s, 9 lượt trên 300 s, chậm nhất 699 s.
- Executor `dong_chay_cloud` không đi qua db-thu.sh, nên `localDbUrl()` của ca thời gian thật rơi về DB :5433 chung khi chấm E1 của
  dong-chay-len-cloud (ghi để GS biết, không sửa ở đây).

## Số đo gốc (GS 05/12, bổ sung sau Cổng Phạm vi)

Nguồn: sổ tải của P2 (`tai-lan-20261204T230023Z.txt`, lượt cloud-sync-tang-dan-va-tran của HT10). Ca trong suite app_ui (song song 8),
hai lượt: 33,6 · 339,9 · 51,8 s và 34,9 · 332,6 · 46,4 s. Chạy lẻ: 32,9 · 31,1 s ở tải khoảng 5.

| Nguồn nhiễu | Số đo | Phủ |
|---|---|---|
| Cùng DB lượt `oneinvest_suite_app_<pid>`: câu 600 chạy ~303 s đúng lúc tệp test khác chạy `CREATE TABLE "<lược đồ>".sale_offers AS SELECT * FROM public.sale_offers` (~264 s; lặp với lược đồ `gio_vn_test_`, `hg1_`, `pl37_`, 200–266 s) | lần hai 332–340 s | Hàng này gỡ: ca ra khỏi bộ chung (AC-1, AC-2), chạy trên DB lượt riêng `oneinvest_suite_dc1` (AC-3). E5 chứng bằng lần hai ≤ 2 × lần một |
| Job cloud-sync thật của máy thu trên DB `oneinvest` chạy trùng 23:07–23:23Z, tải 1 phút 18–28 | tải máy, không phải khoá | Ngoài phạm vi, vì: DB lượt riêng vẫn chung cụm Postgres và CPU với máy thu, hàng này không đổi lịch job. E5 in tải máy trước và sau để người đọc tách được; lượt chấm chạy trên M5, nơi không có job này. Nếu lượt ghim trên Mac mini còn đỏ vì tải: hàng riêng (ca tự nhận biết tải, hoặc chạy tuần tự có đối chứng) |
