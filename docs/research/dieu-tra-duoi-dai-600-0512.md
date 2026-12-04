# Điều tra đuôi dài của bước 600 trên máy thu (05/12)

Người làm: dãy P3, theo lời giao của giám sát đợt 05/12. Chỉ đọc: log `pipeline/logs/cloud-sync.log`, sổ đợt
(`su-kien.jsonl`), `run-log.jsonl` của các hồ sơ, `pg_settings` và `pg_stat_statements` (truy vấn ngắn, `statement_timeout` 10 s).
Không viết mã, không giữ giao dịch trên :5433.

Vì sao cần: TT3 (mốc 07/12) đặt ngưỡng 10 phút cho đường transform lô nhỏ; lượt dài nhất của 600 là 699 s, tức một mình nó
đã vượt ngưỡng ấy.

## 1. Số đo

Nguồn: dòng `JOB STEP [cloud-sync] bước refresh-data-flow mã <n> giây <s>` trong `cloud-sync.log`, từ 17/11 02:17Z tới 04/12 19:20Z.

| n | p50 | p90 | p95 | max | lượt > 300 s |
|---|---|---|---|---|---|
| 676 | 32 s | 65 s | 87 s | 699 s | 9 |

Lưu ý đo: con số của bước là thời gian của CẢ `refresh-data-flow.mjs`, gồm hai phần chưa từng được tách: (a) `napNhanhBai`
(`pipeline/lib/nhanh-bai-s03.mjs`) đọc toàn bộ bài S03 trong `stg_zalo_posts` lên Node, xếp nhánh từng bài bằng JS rồi nạp
bảng tạm; (b) thân `600_data_flow.sql`, bắt đầu bằng `pg_advisory_xact_lock(hashtext('s03-moc-ngay'))`.

Chín lượt dài (giờ bắt đầu = lúc `sync-cloud` của cùng lượt in «sync xong»):

| Bắt đầu (UTC) | Giây | Bốn lượt trước · lượt này · bốn lượt sau |
|---|---|---|
| 19/11 00:35 | 326 | 43 37 97 24 **326** 32 38 21 13 |
| 25/11 06:09 | 464 | 31 28 28 33 **464** 35 36 33 32 |
| 28/11 04:23 | 539 | 32 94 53 28 **539** 456 30 33 35 |
| 28/11 05:12 | 456 | 94 53 28 539 **456** 30 33 35 36 |
| 29/11 06:34 | 699 | 33 39 88 30 **699** 78 33 58 43 |
| 01/12 16:16 | 465 | 195 61 72 61 **465** 62 124 80 78 |
| 02/12 03:35 | 328 | 87 79 59 61 **328** 69 69 65 59 |
| 04/12 09:18 | 607 | 56 56 47 56 **607** 61 62 520 57 |
| 04/12 11:32 | 520 | 56 607 61 62 **520** 57 61 67 67 |

## 2. Đã loại được

- **Kế hoạch truy vấn đổi: không.** Mỗi lượt dài là một gai đơn lẻ: lượt ngay trước và ngay sau (cách 15–20 phút, cùng dữ liệu)
  về mức thường. Kế hoạch đổi do thống kê sẽ kéo dài nhiều lượt liên tiếp. Hai cặp 28/11 và 04/12 là hai gai cách nhau 50–130
  phút, giữa chúng có lượt thường.
- **Tăng dữ liệu: không giải thích đuôi.** Trung vị theo ngày tăng dần (17–24 s ở 17–22/11, 28–38 s ở 24–30/11, 54–65 s ở 01–04/12, theo số bài S03
  tăng), còn gai gấp 8–20 lần mức thường của chính ngày đó.
- **Việc theo lịch: không trùng.** Không có job pg_cron (`cron.job` rỗng). Lượt sao lưu ổ ngoài (`sao-luu-ssd.log`) không trùng
  gai nào. Giờ gai rải từ 07:35 tới 23:16 giờ VN, không theo lịch job nào.
- **Xếp hàng sau khoá `s03-moc-ngay` của bộ test: không áp được lên máy thu.** Khoá advisory chỉ có tác dụng trong một database.
  `pg_stat_statements` cho thấy các lần chờ khoá dài (tối đa 46 s, trung bình 1,9 s, 60 lần) đều nằm ở DB thử đã xoá, khớp chẩn
  đoán DC-AC-1. Trên DB `oneinvest`, chỉ 600 của cloud-sync và hai probe đã ký (`pipeline/scripts/offer-project-that.mjs` của DV7,
  `_acceptance/so-so-tren-man-theo-ngay/probes/do-may-thu.mjs`) chạy thân 600; không tìm thấy lượt nào của chúng trùng chín gai.
- **Bảng bị giữ khoá mạnh: không thấy đường.** 600 chỉ `DELETE` hay `INSERT` dòng trên `data_flow_snapshot` và `dq_check_results`.
  Không job nào khác giữ khoá bảng trên hai bảng đó. Các bản chép bằng `pg_dump` của `db/db-thu.sh` chỉ lấy `AccessShare`.

## 3. Còn lại: tranh tải với lượt chấm, chưa chứng được

Lượt ghim hay lượt chấm trên Mac mini chạy cùng cụm Postgres (container `one-invest-db`, 12 nhân):
`pg_dump` toàn bộ `oneinvest` để dựng DB thử, rồi bộ test chạy song song 8 luồng trên các DB thử. Chúng không khoá 600, nhưng tranh
CPU, đĩa và bộ đệm chung `shared_buffers`.

| Lượt 600 | Số lượt | Trùng một lượt ghim có ghi trong `run-log.jsonl` |
|---|---|---|
| > 300 s | 9 | 4 khi khớp chặt; 6 khi tính cả lượt mà giờ «sync xong» trước đó không chắc |
| 60–300 s | 80 | 25 (31 %) |
| ≤ 60 s | 544 | 121 (22 %) |

Ba gai còn lại (19/11, 25/11, 28/11 04:23) không có dòng `run-log` trùng, nhưng sổ đợt ghi khoá `s4` vừa cấp trong vòng 15–150 phút
trước gai (U1, P3, P3). Lượt chấm S4 không ghi `wall_s` vào `run-log`, nên em không dựng được khoảng chạy của chúng.

Kết luận: gai dài **hay đi cùng** tải của lượt chấm (tỉ lệ trùng gấp 2–3 lần mức thường). Nhưng tải ấy **không đủ** để gây gai:
121 lượt thường cũng trùng lượt ghim mà không chậm. Gốc chưa chứng được vì ba thứ không được ghi:

1. Thời gian tách giữa `napNhanhBai` (phía Node) và thân SQL, và thời gian chờ khoá advisory.
2. Ảnh `pg_stat_activity` lúc lượt chậm: `wait_event`, phiên nào khác đang chạy, trên DB nào.
3. `log_lock_waits` đang tắt. `pg_stat_statements` trên máy thu đã đẩy mất các câu của 600, vì DB thử tạo rồi xoá liên tục chiếm
   chỗ. Tải 1 phút của máy cũng không được ghi theo giờ.

Nghi vấn mạnh nhất cần đo trước: phần `napNhanhBai`. Nó nạp mọi bài S03, kèm chữ, lên một tiến trình Node mỗi 15 phút. Lúc Mac mini
đang chấm, phần này dễ bị kéo dài do bộ nhớ và CPU. Phần này cũng tăng tuyến tính theo số bài, tức lớn dần đúng trên đường TT3.

## 4. Đề xuất hàng (giám sát cắt)

**A. `do-duoi-600` (T1/T2 nền, làm trước, chỉ thêm đo).** `refresh-data-flow.mjs` in thêm một dòng tách ba phần: giây
`napNhanhBai`, giây chờ `pg_advisory_xact_lock`, giây thân SQL. Khi tổng vượt 120 s, nó chụp `pg_stat_activity` (datname, state,
wait_event, tuổi câu, 80 ký tự đầu câu, không kèm tham số) cùng `os.loadavg()` vào log.

- Ranh giới: `pipeline/refresh-data-flow.mjs`, `pipeline/lib/nhanh-bai-s03.mjs` (chỉ đo, không đổi logic), một tệp test mới cạnh
  đó, `_acceptance/do-duoi-600/**`.
- Bật `log_lock_waits` trên DB máy thu là cấu hình DB (`ALTER SYSTEM` cùng `pg_reload_conf`, không khởi động lại) và cần lời riêng.
  Có thể để ngoài hàng.
- Đo 3–5 ngày rồi mới chọn B hoặc C (luật «đo trước khi build»).

**B. (sau A, nếu phần Node là đuôi) Đẩy xếp nhánh bài S03 vào SQL, hoặc tính dần theo bài mới.** Ranh giới:
`pipeline/lib/nhanh-bai-s03.mjs`, `pipeline/sql/600_data_flow.sql`, `pipeline/refresh-data-flow.mjs`, test cạnh đó. Hàng này chạm
đường TT3, nên đi trước hay cùng TT3.

**C. (sau A, nếu tranh tải là đuôi) Giới hạn tải lượt chấm trên Mac mini.** Ví dụ hạ số luồng song song của bộ test khi cloud-sync
đang chạy, hoặc đưa thêm lượt chấm sang M5. Ranh giới: `db/db-thu.sh`, `scripts/suite-neu-doi.mjs` hoặc luật đợt. Chạm hàng #672 và
#677, nên giám sát xếp.

Ngoài phạm vi: khoá advisory theo lược đồ của 600, và đuôi của `sync-cloud` (thường 1000–2600 s, là việc riêng).
