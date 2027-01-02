# HT130 chừa bộ nhớ cho lượt đồng bộ: kế hoạch thi công

> **Người thi công:** REQUIRED SUB-SKILL: superpowers:executing-plans, một phiên làm lần lượt, một phiên mới đọc soát trọn nhánh ở Việc 7. Bước đánh dấu `- [ ]`.

Mạnh duyệt phạm vi 02/01/2027. Hạng T3: kế hoạch này chờ Mạnh duyệt ở Cổng 1.5 rồi mới viết mã.

**Mục tiêu:** bật danh bạ Người và ảnh cho tin mới thì lượt đồng bộ vẫn đủ bộ nhớ; mỗi lượt in số đã dùng; sắp hết chỗ thì có cảnh báo.

**Cách làm:** tệp bọc đặt `NODE_OPTIONS` chỉ quanh bước `sync-cloud`: trần 8 GB và một tệp đo nạp trước. Tệp đo in một dòng `BO NHO` lúc tiến trình thoát. Bộ đẩy cảnh báo đọc dòng ấy. Không sửa `pipeline/sync-cloud.mjs`, không migration, không DDL, không đổi lịch.

**Công cụ:** bash 3.2, Node 24.21.0 (`v8.GCProfiler`), `node --test`, cụm PostGIS dùng một lần ở M5.

**Thiết kế:** `docs/superpowers/specs/2027-01-02-chua-bo-nho-cho-luot-dong-bo-design.md` · **Hợp đồng:** `_acceptance/chua-bo-nho-cho-luot-dong-bo/contract.md` (8 tiêu chí), `evals.yaml` (11 phép đo).

## Người dùng thấy gì khác

| Người dùng thấy gì khác | Đụng đâu | Phục vụ tiêu chí |
|---|---|---|
| Lượt đồng bộ có chỗ gấp đôi, nên bật danh bạ Người không làm nó tràn | `scripts/cloud-sync.sh` | AC-1 (trần 8 GB), AC-6 (đo trên dữ liệu thật) |
| Nhật ký mỗi lượt có một dòng nói đã dùng bao nhiêu phần trăm | `scripts/lib/do-bo-nho.cjs` | AC-2, AC-4 (dòng đo và độ sai) |
| Dữ liệu lên cloud y như trước | không đụng mã gửi | AC-3 (gói giống từng byte) |
| Từ 70%, hay tràn, thì mở cảnh báo «Bộ nhớ đồng bộ cloud» ngay lượt đó | `scripts/lib/canh-bao/` | AC-5 (cảnh báo sớm) |

## Ràng buộc chung

- Mốc so: `c6bdddee2673be0f6801fd19abfc3496f0bee43e`, ghi ở `probes/khoang.txt`, đổi mỗi lần lấy main.
- Không đổi một byte: `pipeline/sync-cloud.mjs`, `pipeline/lib/**`, `scripts/check-freshness.mjs`, `scripts/lib/job-step.sh`, `_acceptance/config.yaml`, lịch launchd. Chỉ sửa tệp ở thiết kế §9.
- Dòng `job_run cloud-sync sync-cloud node "$ROOT/pipeline/sync-cloud.mjs"` giữ nguyên từng chữ.
- Dòng đo chỉ có chữ cố định và số: `BO NHO [cloud-sync] ma <n> giu <n> MB tran <n> MB ti-le <n> rss <n> MB don <n>`.
- Không chụp heap, không bật báo cáo lỗi của Node, không ép dọn rác trong mã chạy thật.
- Trên Mac mini chỉ chạy ca thuần; ca chạm DB, và `scripts/canh-bao-job.test.mjs` (nạp `sync-cloud.mjs`), chạy ở M5 hay CI. Không gõ tay lệnh nạp `sync-cloud.mjs`.
- Ca mới mang tên `HT130-AC-<n>/<tên>`, nằm ở `scripts/do-bo-nho.test.mjs`. `probes/thuan.sh <mã>` có danh sách ca viết trước: thiếu hay bỏ qua một ca là đỏ.

## Đọc mã mới thấy, khác thiết kế

1. **Không phải sửa dòng nào trong test đã ký.** Thiết kế §9 xin hai ngoại lệ, và làm theo cách ấy thì có dòng thứ ba cũng phải sửa: một ca đòi mọi tên trong `TEN_JOB` mang tiêu đề «Job nền thất bại», trong khi cảnh báo này cần tiêu đề riêng. Vì vậy tên mới đứng ở danh sách riêng `TEN_RIENG`, ngoài `TEN_JOB`. Phép đo ranh giới đòi 0 dòng test đã ký bị sửa, chặt hơn hợp đồng.
2. **Lần đọc đầu, hay sau khi mất tệp trạng thái**, bộ đẩy đọc lại 2 MB nhật ký cũ, trong đó mọi lượt trước HT130 đều thiếu dòng đo. Không chặn thì nó mở oan «không đo được». Sửa: lần đọc không có vạch cũ thì không đếm lượt thiếu dòng đo (Việc 3).
3. **Bản nháp tệp đo đã thử lại ngày 02/01:** năm kết cục ra đúng mã và đúng một dòng; tràn thật thoát 134, không có dòng đo, nhật ký có chữ `JavaScript heap out of memory`.

## Dễ sai mà ít ai thử

| Tình huống | Phải ra | Việc |
|---|---|---|
| Biến trần rỗng, `08192`, `8192MB`, `81920` | rỗng ra 8192 im lặng; ba giá trị sau ra 8192 và một dòng báo | 1 |
| Đường kho có dấu cách | tệp đo vẫn nạp được | 1 |
| Người chạy đã đặt sẵn `NODE_OPTIONS` | giá trị cũ trả lại nguyên sau bước đồng bộ | 1 |
| Đầu ra lỗi đã đóng lúc tiến trình thoát | mất dòng đo, mã thoát không đổi | 1 |
| Bị ngắt bằng SIGKILL (137) | không mở, không đóng cảnh báo | 3 |
| Hai lượt giữa hai lần đẩy, lượt đầu 85% và lượt sau tăng dần | vẫn mở | 3 |

### Việc 1: phép đo và trần quanh bước đồng bộ (AC-1, AC-2, AC-3)

**Tệp:** tạo `scripts/lib/do-bo-nho.cjs`, `scripts/do-bo-nho.test.mjs`, `probes/thuan.sh`, `probes/khoang.txt`; sửa `scripts/cloud-sync.sh`.

**Giao diện:** biến `CLOUD_SYNC_HEAP_MB` (mặc định 8192, nhận số nguyên 4096 tới 16384, không số 0 đứng đầu). `giu` là số lớn nhất của `afterGC.heapStatistics.usedHeapSize` qua mọi lần dọn rác; `tran` là `heap_size_limit`; `ti-le` làm tròn số nguyên; `rss` là `maxRSS`.

- [ ] **Bước 1:** viết ca AC-1, AC-2, AC-3 theo E1, E2, E3, cộng bốn dòng đầu của bảng trên. Tệp bọc chạy NGUYÊN trong cây tạm với `node` giả, khuôn của `scripts/cloud-sync-nhip.test.mjs`. Chạy: đỏ vì chưa có tệp đo và chưa có trần.
- [ ] **Bước 2:** viết `do-bo-nho.cjs`. Mọi lỗi của nó bị nuốt, trừ lỗi cú pháp; in bằng `fs.writeSync(2, …)` trong sự kiện `exit`; không đổi `process.exitCode`.
- [ ] **Bước 3:** trong `cloud-sync.sh`, ngay trên dòng gọi: soát biến trần, kiểm tệp đo có thật, xuất `NODE_OPTIONS`; ngay dưới: trả lại như cũ. Tệp đo vắng thì in một dòng `BO NHO [cloud-sync] mất phép đo: …` và vẫn đặt trần.
- [ ] **Bước 4:** ca xanh, rồi ba tệp đã ký không chạm DB về tệp bọc vẫn xanh: `cloud-sync-nhip`, `cloud-sync-do`, `job-exit`. Chiều đỏ của từng eval. Commit.

### Việc 2: độ sai của số đo (AC-4)

**Tệp:** tạo `probes/do-dung.sh`, `probes/do-dung.mjs`.

- [ ] **Bước 1:** chạy `mo-hinh.mjs` hai kiểu (`tron`, `doi-kieu`), có và không có NG5, ở năm trần (480, 600, 819, 1000, 1400): hai mươi lượt, tối đa bốn lượt một lúc. Mức thật lấy từ lượt `--expose-gc` cùng kịch bản. Mỗi cặp phải nằm trong 80% tới 125%.
- [ ] **Bước 2:** chiều đỏ: bản sao tệp đo chỉ nhận lần dọn lớn phải có ít nhất một lượt dưới 80%.
- [ ] **Bước 3:** lượt nào ngoài khoảng thì dừng, tìm vì sao ở cách đo; **không nới khoảng**. Cần nới là đổi lời tiêu chí, phải hỏi Mạnh. Commit.

### Việc 3: cảnh báo «Bộ nhớ đồng bộ cloud» (AC-5)

**Tệp:** sửa `scripts/lib/canh-bao/{job,nhat-ky-luot,xet-job,soan}.mjs`, `docs/ops/canh-bao-day.md`; ca ở `scripts/do-bo-nho.test.mjs`. `scripts/canh-bao-job.test.mjs` không sửa.

**Giao diện:**
- `job.mjs`: `TEN_BO_NHO = "cloud-sync-bo-nho"`, `BO_NHO_MO = 70`, `TEN_RIENG = [TEN_BO_NHO]`.
- `nhat-ky-luot.mjs`: `docBoNho(chu) → {tron, ma, do: {tiLe, giu, tran}|null, tran: boolean}[]`, mỗi lượt đã kết bằng dòng `JOB STEP [cloud-sync] bước sync-cloud` một phần tử, theo thứ tự. `do` là null khi thiếu dòng đo hay `don 0`. Kiểu lấy từ dòng `kiểu lượt` hay `đổi kiểu` sau cùng; dòng `kiểu đặt` không tính.
- Trạng thái `boNho: {tu, lyDo: "ti-le"|"tran"|"tu-huy"|"khong-do"|null, tiLe, mat, biet}`; khoá `job-fail:cloud-sync-bo-nho`; từ tín hiệu `BO-NHO`.
- `soan.mjs`: tiêu đề `[canh-bao] Bộ nhớ đồng bộ cloud`; bốn dòng lý do có khuôn đóng trong `KHUON_DONG`.

Luật, xét từng lượt theo thứ tự:

| Lượt | Làm gì |
|---|---|
| Đo được, từ 70% | mở, nêu tỉ lệ |
| Mã 134 | mở; có chữ `heap out of memory` trong lượt thì nói «đã tràn», không có thì «tự huỷ, chưa rõ lý do» |
| Chép trọn, mã 0, đo được, dưới 70% | đóng, đặt `mat` về 0 |
| Chép trọn, mã 0, không đo được | `mat` thêm một; từ hai thì mở «không đo được»; không đóng gì |
| Mọi lượt khác | không đổi gì |

- [ ] **Bước 1:** viết bảng ca của E5 và ca «lần đọc đầu»; dòng `BO NHO` trong ca do chính tệp đo in. Chạy: đỏ vì chưa có tên mới.
- [ ] **Bước 2:** viết bốn tệp theo giao diện trên. Mất trạng thái mà cảnh báo đang mở thì giữ, theo khuôn `chanXoa.biet`.
- [ ] **Bước 3:** thêm dòng bảng ở `canh-bao-day.md`: tên, nghĩa, ngưỡng, việc phải làm. Ca xanh; chiều đỏ: cho lượt tăng dần đóng được thì đỏ. Commit. `canh-bao-job.test.mjs` chạy ở CI khi có PR nháp.

### Việc 4: không đổi gì ngoài phạm vi (AC-7)

**Tệp:** tạo `probes/ranh-gioi.mjs`, `probes/da-ky.sh`; ca AC-7 ở `scripts/do-bo-nho.test.mjs`.

- [ ] **Bước 1:** bảy bên đọc nhật ký (E7b) cho cùng kết quả trên một đoạn nhật ký thật có và không có dòng `BO NHO`. Bên đọc nào chỉ nạp được cùng `sync-cloud.mjs` thì chạy trong tệp test, không gõ tay. Danh sách tệp nhắc `cloud-sync.log` trong `scripts/` và `pipeline/` viết trước, tệp lạ thì đỏ.
- [ ] **Bước 2:** `ranh-gioi.mjs` chỉ đọc chữ qua git, theo khuôn `pham-vi.mjs` của HT115: danh sách tệp §9, năm vật không đổi, khối duy nhất trong `cloud-sync.sh`, 0 dòng test đã ký bị sửa; bản cấy đỏ có tên.
- [ ] **Bước 3:** `da-ky.sh`: tám tệp đã ký của E7c, số ca không ít hơn mốc, và danh sách bước của phép quét `truong-nhan-s03-081` còn `sync-cloud`. Commit.

### Việc 5: đo trên dữ liệu thật ở M5 (AC-3, AC-6)

**Tệp:** tạo `probes/tai.sh`, `probes/tai.mjs`, `probes/tai-luot.mjs`, theo khuôn `_acceptance/bat-lai-dong-bo-tang-dan/probes/may-thu*`. Chỉ nhận DB ở 127.0.0.1; không đọc khoá cloud; canh ổ DB như khuôn.

- [ ] **Bước 1:** `giong-goi`: dữ liệu nhỏ đứng yên, tắt quét song song và quét ghép; chạy lượt trọn và lượt tăng dần theo lệnh gọi cũ rồi mới, khối `NODE_OPTIONS` rút từ chính `cloud-sync.sh`. So băm từng gói, mã thoát, nhật ký sau khi bỏ giờ và mã lượt.
- [ ] **Bước 2:** `tai-that`: bốn lượt theo thứ tự của E6 trên bản chép DB máy thu không quá ba ngày tuổi, rồi ba lượt ở trần 4.096 để ghi kết cục, rồi chiều đỏ ở trần 2.048. In bảng lượt, dòng, giữ, tỉ lệ, RSS, giây, và số dòng sáu bảng Người.
- [ ] **Bước 3:** xin khe M5 một lần cho cả hai. Tỉ lệ từ 70% thì dừng, báo giám sát và Mạnh: lối 1 không đủ, phải xét lối 2a. Commit.

### Việc 6: tờ áp và chữ cho người trực (AC-8)

**Tệp:** tạo `ap.md`, `probes/tai-lieu.mjs`; sửa `docs/ops/runtime-map.md`.

- [ ] `ap.md` đủ năm mục. Áp: gộp, kéo main ngay sau một lượt vừa xong; có hiệu lực ở lượt kế. Lùi: hoàn lại commit gộp; không đổi plist. Kiểm sau: lệnh đọc dòng `BO NHO` của lượt chép trọn đầu; ghim lại hồ sơ `do-mot-can-nha`.
- [ ] Hai điều kiện trước khi bật NG5 hay AC7: lượt chép trọn ấy xong dưới 60%; thời gian của nó được so với ngưỡng dừng 1.350 giây của NG5.
- [ ] `runtime-map.md` thêm một mục về dòng `BO NHO` và biến trần. Chiều đỏ xoá từng mục. Commit.

### Việc 7: đọc soát, PR nháp, chấm

- [ ] Một phiên mới đọc soát trọn nhánh, chú ý ba chỗ: phép đo có thể làm hỏng lượt không, cảnh báo có thể im khi phải mở không, `NODE_OPTIONS` có rò sang bước khác không.
- [ ] Soát tên nguồn, đẩy nhánh, PR nháp `fix(ops): HT130 chừa bộ nhớ đồng bộ (chua-bo-nho-cho-luot-dong-bo)`, chờ CI.
- [ ] Đặt `status: implemented`, xin khoá chấm trên M5, chấm 11 phép đo. Thẻ Cổng Bằng chứng gửi Mạnh.

## Thứ tự với hàng khác

- Viết mã Việc 1 tới 4 được ngay; không chờ HT115. Việc 5 và lượt chấm xin khe sau khi giám sát cho.
- HT115 sửa `sync-cloud.mjs`, nên hàng nào gộp sau phải lấy main và đo lại phần chạm tệp ấy. Giám sát xếp thứ tự.
- Gộp và có số thật ở Mac mini trước khi bật NG5 và AC7.

## Điểm khó đảo và đường lùi

- Kéo main về máy thu là có hiệu lực ở lượt kế. Lùi bằng một commit hoàn lại; không dữ liệu nào phải sửa.
- Rủi ro lớn nhất: tệp đo làm Node không khởi được thì đồng bộ đứng. Chặn bằng ca chạy tệp bọc thật với Node thật, CI, và việc xem lượt đầu sau khi kéo. Cảnh báo `cloud-sync` sẵn có vẫn mở sau hai lượt hỏng liền.
- Lượt chấm đỏ thì sửa trong nhánh, chấm lại; trần ba vòng của kit.
