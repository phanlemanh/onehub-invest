# BT5 sổ lượt chạy S06 — thiết kế

Hồ sơ: `_acceptance/so-luot-chay-s06/`. Hàng BT5 của `docs/plan/lo-trinh.json` (mốc MSD3), dựng trên ZC29. Số trong tài liệu này đếm
ngày 21/12/2026 trên tệp log thật của máy thu; chưa câu nào chạy trên DB.

## 1. Kết quả

Người vận hành hỏi «lượt S06 nào hỏng, ở bước nào» bằng một câu truy vấn trên DB máy thu, thay cho đọc log 1,4 MB. Không job nào
đổi một dòng.

## 2. Vật đang có

- Job S06 in dòng `JOB STEP` là `scripts/chotot-daily.sh`, chạy 05:30 và 14:00 giờ VN, đổ cả hai luồng vào `pipeline/logs/chotot.log`.
- Dòng do `job_step_ghi` của `scripts/lib/job-step.sh` in, là bộ in duy nhất. ZC29 thêm giờ UTC lúc bước xong:
  `JOB STEP [<job>] bước <nhãn> mã <n> giây <s> nhanh <c>[ luc <ISO UTC>]`.
- Bộ đẩy cảnh báo VH1 (`scripts/lib/canh-bao/doc-nguon.mjs`) đã đọc `JOB FAIL` và `JOB STEP` ở log của mọi plist `com.oneinvest.*`.
- Hai job S06 khác, `thu-duoi-s06.sh` và bộ thu số, không in `JOB STEP`: phần của BT6.

| Đếm trên `chotot.log` 21/12 | Số |
|---|---|
| Dòng `JOB STEP` | 345 (69 lượt × 5 bước, dòng đầu là lượt 17/11) |
| Lượt, dòng trong 7 ngày 14–20/12 | 14 lượt, 70 dòng |
| Dòng `JOB STEP` mã khác 0 | 0 |
| Dòng `JOB FAIL` | 1, từ trước khi có `JOB STEP`, nên không có dòng ghim đi kèm |
| Dòng có trường `luc` | 0 (ZC29 chưa gộp) |
| Dòng có chữ `JOB STEP` mà lệch khuôn hay không đứng đầu dòng | 0 |
| Lượt thu bắt đầu từ 17/11 mà không tới bước đầu tiên có `JOB STEP` | 0 trên 69 |

Hai hệ quả. Dữ liệu thật chưa có ca hỏng, nên mọi ca hỏng phải do `job_step` thật sinh ra trong test, không viết tay dòng log. Dòng
trước ZC29 không có giờ, nên sổ để trống giờ thay vì suy đoán.

## 3. Thiết kế

### 3.1 Bảng `job_step_runs`, bảng `job_step_rejects`, view `job_runs`

Migration mới, số do sổ số migration cấp ở bước viết mã. Chỉ ở máy thu, không vào `FILL` của `sync-cloud`. Đây là dữ liệu vận hành,
không phải dữ liệu tin hay căn, nên không có trường RESO tương ứng.

| Cột của `job_step_runs` | Nghĩa |
|---|---|
| `id` | số tăng dần, theo thứ tự nạp (cũng là thứ tự trong log) |
| `job`, `source_code`, `step` | tên trong ngoặc vuông; mã nguồn `S06` (kiểm khuôn `S` + hai số, để trống được cho job liên nguồn của BT6); nhãn bước |
| `step_no`, `steps_expected` | thứ tự của bước và số bước của chuỗi lúc nạp; bước lạ thì `step_no` trống |
| `exit_code`, `duration_seconds`, `fast_run` | chép từ dòng |
| `started_at`, `ended_at` | `luc` trừ `giây`, và `luc`; dòng cũ thì cả hai trống, không bao giờ trống một nửa |
| `run_key` | khoá lượt, §3.3 |
| `log_file`, `log_offset` | tên tệp log (không kèm đường dẫn) và vị trí byte lúc nạp, chỉ để lần lại |
| `line_hash`, `repeat_no` | khoá chống trùng, §3.3 |
| `loaded_at` | giờ nạp |

`job_step_rejects` giữ mỗi dòng ghim không đọc được một lần: job, tên log, 120 ký tự đầu, giờ thấy lần đầu, cùng khoá (`job`,
`line_hash`, `repeat_no`) như bảng chính, nên hai dòng cụt giống hệt nhau là hai dòng.

View `job_runs` cho một dòng mỗi lượt: `job`, `source_code`, `run_key`, giờ bắt đầu và kết thúc, số bước, `status`, `failed_step`,
`failed_exit_code`, `last_step`. Bước hỏng là bước hỏng ĐẦU TIÊN, cùng luật với `JOB_RC` của tệp bọc.

| `status` | Khi nào |
|---|---|
| `failed` | có bước mã khác 0 (kể cả khi lượt còn bị cắt sau đó) |
| `ok` | không bước nào hỏng, và số bước đã khai có mặt bằng `steps_expected` của dòng đầu lượt |
| `incomplete` | không bước nào hỏng nhưng thiếu bước, và job ấy đã có lượt sau hoặc bước cuối xong quá 2 giờ |
| `open` | thiếu bước, là lượt mới nhất, bước cuối xong chưa quá 2 giờ (hoặc dòng cũ không có giờ): coi là đang chạy |

Thiếu bước gồm cả lượt bị giết lẫn lượt mất một dòng ở giữa: không đủ bằng chứng thì không gọi là `ok`. Ngưỡng 2 giờ lấy từ log thật:
trên 69 lượt, bước dài nhất 934 giây, cả chuỗi dài nhất 1.109 giây. Lượt 05:30 bị giết hiện `incomplete` trước 08:00, không phải chờ
lượt 14:00.

Câu «lượt nào hỏng ở bước nào»: `SELECT * FROM job_runs WHERE status IN ('failed', 'incomplete')`.

### 3.2 Bộ nạp `pipeline/so-luot-chay/`

- `job.mjs` khai mỗi job một mục: tên, mã nguồn, tệp log, chuỗi bước. BT5 có một mục; BT6 thêm mục.
- `doc.mjs` là hàm thuần: nội dung log vào, dòng đã tách ra.
- `nap.mjs` đọc trọn tệp (chỉ mở để đọc), chèn bằng một giao dịch, `ON CONFLICT DO NOTHING`. `--thu` chạy trong ROLLBACK;
  `--kiem` so sổ với log (§3.5); `--log <tệp>` thay đường log.
- `chay.sh` gọi `nap.mjs` qua `job_step so-luot-chay nap`, nên lượt nạp hỏng tự thành dòng `JOB FAIL` trong log. Bộ
  cảnh báo VH1 đọc được dòng ấy nhưng CHƯA báo người: `JOB_BAT` ở `scripts/canh-bao-day.mjs` rỗng tới khi VH5 xong, job ngoài danh
  sách chỉ thành dòng WARN trong nhật ký. BT5 không sửa tệp ấy; VH5 bật `so-luot-chay` cùng các job khác.

Đọc trọn tệp mỗi lần: 1,4 MB. Không giữ dấu «đã đọc tới đâu», nên chết giữa chừng thì lượt kế nạp bù.

### 3.3 Khoá

- **Dòng:** duy nhất theo (`job`, `line_hash`, `repeat_no`). `repeat_no` là lần xuất hiện thứ mấy của đúng dòng ấy trong log. Dòng có
  giờ gần như luôn khác nhau; dòng cũ giống hệt nhau qua nhiều ngày thì `repeat_no` tách chúng. Khoá không dựa vào vị trí, nên cắt hay
  thay log không sinh dòng trùng, và hai dòng cùng bước cùng giây khác mã là hai dòng.
- **Lượt:** lượt đang mở là lượt của dòng nạp sau cùng của job, đọc từ sổ. Dòng mới mở lượt mới khi `step_no` không lớn hơn `step_no`
  trước nó trong lượt đang mở, hoặc khi nó bắt đầu muộn hơn lúc dòng trước xong quá 2 giờ (thêm ở bước kế hoạch, sau bản soát độc lập); bước lạ nối vào lượt đang mở. Cắt log giữa một lượt không làm lượt ấy tách đôi. Giới hạn: tệp bọc thêm
  một bước ở ĐẦU chuỗi mà chưa khai thì dòng ấy bị nối nhầm vào lượt trước. CI chặn trước khi gộp: phép so chuỗi bước (AC-7) nằm ở
  `pipeline/scripts/so-luot-chay-thuan.test.mjs`, tệp mà `npm test` của pipeline chạy.
- `run_key` là giờ bắt đầu của bước đầu lượt (hoặc `log:<vị trí>` khi không có giờ), thêm `#2`, `#3` khi đã có lượt khác cùng giờ ấy.
- Hai lượt nạp cùng lúc xếp hàng bằng khoá tư vấn trong giao dịch.

Giới hạn: log bị cắt đầu trong lúc job vẫn in dòng không giờ thì một dòng mới giống hệt dòng cũ có thể bị coi là đã nạp. Điều kiện áp
ở §7 đòi ZC29 chạy trước, nên từ ngày áp không còn dòng mới nào không có giờ.

### 3.4 Lỗi nói to, mỗi lỗi một lần

| Ca | Ứng xử | Mã thoát |
|---|---|---|
| Tệp log vắng, không đọc được | in tên tệp, không ghi | 2, mọi lượt tới khi có log |
| Chưa áp migration | in «chưa áp <số>», không ghi | 2, mọi lượt tới khi áp |
| Dòng chứa `JOB STEP [<job>]` của job đang nạp, ở bất kỳ vị trí nào, mà cả dòng không khớp khuôn | nạp phần còn lại, ghi vào `job_step_rejects`, in số dòng và 120 ký tự đầu | 3 ở lượt thấy lần đầu, các lượt sau 0 |
| Bước không có trong chuỗi đã khai | vẫn nạp, `step_no` trống, in tên bước | 3 ở lượt chèn dòng ấy, các lượt sau 0 |
| Dòng cuối chưa có ký tự xuống dòng | bỏ qua, lượt sau nạp | 0 |

Bộ nạp đọc trọn log mỗi 15 phút, nên lỗi cũ không được kêu lại: nếu kêu, một dòng hỏng thành 96 cảnh báo mỗi ngày. Hai ca mã 2 vẫn ghi
`JOB FAIL` mỗi lượt vì lỗi còn nguyên; khi VH5 bật job này, issue có thể mở rồi đóng lặp theo nhịp 15 phút. Chuyển cho VH5 xử.

### 3.5 Kiểm 100%

`nap.mjs --kiem` đếm mọi dòng chứa `JOB STEP [<job>]` ở bất kỳ vị trí nào, trừ dòng cuối chưa xuống dòng, bằng phép đếm riêng (không
gọi `doc.mjs`), so với hai bảng theo nội dung dòng và số lần xuất hiện. Hồ sơ áp gọi bộ nạp ngay trước lệnh này, để dòng vừa in không
thành báo thiếu oan. Lệnh in ba số: dòng trong log, dòng có trong sổ (kèm phần trăm), dòng đã ghi là không đọc được. Thoát 0 khi mọi
dòng thuộc một trong hai nhóm sau; dòng không thuộc nhóm nào thì đỏ và được gọi tên. Phần trăm chỉ tính dòng trong sổ, nên dòng không
đọc được luôn kéo số xuống dưới 100. Đếm cả tệp chứ không chỉ 7 ngày: dòng trước ZC29 không có giờ nên không cắt được theo ngày, và cả
tệp bao trọn 7 ngày.

### 3.6 Ai gọi bộ nạp — Hỏi-1

Job không được đổi, nên bộ nạp cần nhịp riêng. Khuyến nghị một lịch launchd `com.oneinvest.so-luot-chay`, 15 phút một lần. AGENTS.md
đòi lời riêng của Mạnh cho plist mới. Tệp mẫu nằm ở `pipeline/so-luot-chay/`, vì `pipeline/cron/` thuộc làn thu. VH1 tìm log qua mọi plist `com.oneinvest.*` ở cả
`~/Library/LaunchAgents` lẫn `pipeline/cron/`, nên dòng hỏng của lịch đã cài được đọc dù mẫu không nằm ở `pipeline/cron/` (báo người thì chờ VH5, §3.2). Cài đặt là bước
triển khai sau gộp, do phiên ZV làm (launchd chỉ ZV chạm).

## 4. Bảng phủ ca

Cột «số thật» đếm từ `chotot.log`, 345 dòng, 69 lượt.

| Chiều | Giá trị | Số thật | Xử lý | Ai đọc đầu ra này phía sau |
|---|---|---|---|---|
| Dạng dòng | cũ, không `luc` | 345 | AC-2 | `job_runs`, BT6b |
| | mới, có `luc` | 0 (chờ ZC29) | AC-2 | `job_runs`, BT6b, BT24 |
| | lệch khuôn, dính vào giữa dòng khác | 0 | AC-3, AC-6 | nhật ký VH1 |
| | hai dòng lệch khuôn giống hệt nhau | 0 | AC-3, AC-6 | nhật ký VH1 |
| | đang ghi dở, chưa xuống dòng | thoáng qua | AC-4 | không ai |
| Kết cục bước | mã 0 | 345 | AC-2 | `job_runs` |
| | mã khác 0 | 0 | AC-5 | BT6b, BT20 |
| Kết cục lượt | đủ 5 bước, xanh | 69 | AC-5 | BT6b |
| | hỏng một bước, chuỗi chạy tiếp | 0 | AC-5 | BT6b, BT20 |
| | hỏng nhiều bước | 0 | AC-5 (bước đầu tiên) | BT6b, BT20 |
| | cắt giữa chừng rồi lượt mới bắt đầu | 0 | AC-5 (`incomplete`) | BT6b, BT20 |
| | đang chạy | tối đa 1 | AC-5 (`open`) | BT6b |
| | là lượt mới nhất và đã chết quá 2 giờ | 0 | AC-5 (`incomplete`) | BT6b, BT20 |
| | mất dòng của một bước ở giữa, các bước khác xanh | 0 | AC-5 (`incomplete`) | BT6b, BT20 |
| | hai lượt khởi cùng một giây | 0 | AC-5 | — |
| | hỏng ở bước thu hay nạp tệp, trước `JOB STEP` đầu tiên | 0 từ 17/11 | ngoài phạm vi, vì hai bước ấy không in `JOB STEP` và job không được đổi | BT6 liệt tên |
| Trạng thái log | nối thêm | mọi lượt | AC-4 | — |
| | bị cắt đầu, bị thay tệp | 0 | AC-8 | — |
| | vắng | 0 | AC-6 | VH1 |
| | bị cắt đầu giữa một lượt đang chạy | 0 | AC-8 | `job_runs` |
| Lượt nạp | lần đầu, lần hai, hai lượt cùng lúc | — | AC-4 | — |
| | chạy lại trên log còn dòng lỗi cũ | — | AC-6 | VH1 |
| Chuỗi bước | khớp `chotot-daily.sh` | 5 / 5 | AC-7 | — |
| | job thêm bước mà `job.mjs` chưa khai | 0 | AC-6, AC-7 | VH1 |
| Job S06 | `chotot-daily` | 69 lượt | phủ | — |
| | `thu-duoi-s06`, thu số | 0 dòng `JOB STEP` | ngoài phạm vi, vì là phần của BT6 | BT6 |

Câu cần DB máy thu, chưa chạy (chỉ đọc, chạy khi có lượt):

```sql
SELECT to_regclass('public.job_step_runs'), to_regclass('public.job_step_rejects'), to_regclass('public.job_runs');  -- mong ba ô trống
SELECT code, status FROM source_registry WHERE code = 'S06';                        -- mong một dòng
```

## 5. Lối đã loại

- Job tự ghi DB: câu giao cấm, và DB chết thì job thu hỏng theo.
- Nạp nhờ vào `cloud-sync.sh`: là đổi một job, tệp ấy nằm trong `t3_paths`, và sổ sẽ ngừng khi sync hỏng.
- Đọc log ngay lúc hỏi: BT6b chạy trong app, không đọc được tệp log một cách ổn định, và cắt log là mất lịch sử.
- Lưu giờ suy từ tên snapshot cho dòng cũ: là số đoán đặt cạnh số đo.

## 6. Vùng tệp

Trong hàng: `db/migrations/<số mới>`, `pipeline/so-luot-chay/**`. Khai thêm ở Cổng Phạm vi: `pipeline/scripts/so-luot-chay.test.mjs` và
`pipeline/scripts/so-luot-chay-thuan.test.mjs` (CI chạy theo glob này), `pipeline/test-nua.json` (hai dòng), `pipeline/CLAUDE.md` (một dòng), `_acceptance/config.yaml` (khoá lệnh).

## 7. Áp lên DB máy thu

Hồ sơ `ap-may-thu.md` viết ở bước mã, đủ năm thứ: lệnh áp, số chạy thử, `pg_dump` lược đồ trước, cách lùi (`DROP VIEW`, `DROP TABLE`:
bảng mới, dựng lại được từ log), lệnh kiểm sau (`--kiem` = 100%). Điều kiện trước: ZC29 đã gộp và đã có ít nhất một lượt S06 in `luc`.

## 8. Việc giao lại và mục bắt buộc soi

Bước duyệt kế hoạch (T3) phải soi hai chỗ sửa sau lượt soát 2, vì chưa ai đọc lại độc lập: cách tính sha gốc của phép đo «job không
đổi» (AC-7, E11), và điều kiện `ok` đòi đủ số bước cùng ngưỡng 2 giờ của `incomplete` (AC-5, E6).

Giao cho VH5 (`don-bao-dong-gia`), khi bật kênh báo của bộ cảnh báo: thêm `so-luot-chay` vào `JOB_BAT`, và chống issue mở rồi đóng lặp
khi bộ nạp thoát 2 mỗi 15 phút (log vắng, chưa áp migration).
