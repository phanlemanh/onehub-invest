# Tờ áp — DN8 sửa đồng bộ danh bạ

Chạy SAU khi PR gộp, từ checkout chính ở `main` (có `sync-cloud.mjs` bỏ qua view chiếu, có bước `lam-tuoi-ban-chieu` trong
`scripts/cloud-sync.sh`), theo đúng thứ tự dưới. Mỗi bước có năm thứ: lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau.
Lệch số thì dừng và báo, không tự sửa cho khớp. Mọi lệnh chạm DB máy thu chạy khi giám sát giữ khoá máy thu cho lượt áp.

Số chạy thử lấy từ `evidence/do-sync-m5.txt` (run `20261217031327-7d3ac9`, bản chép DB máy thu trên M5, 17/12 03:15Z); số nào lấy
chỗ khác thì ghi nguồn ngay cạnh: tờ áp DN4 `_acceptance/danh-ba-len-cloud/ap.md` (số toà, số dự án), hoặc câu dò chỉ đọc trên bản chép M5 (ghi rõ «không nằm trong tệp đo»). Dòng nào chỉ là bối cảnh, không phải số chạy thử, thì ghi «bối cảnh». Hồ sơ DN4 đã
ký giữ nguyên; tờ áp cũ `_acceptance/danh-ba-len-cloud/ap.md` không sửa.

## Lời nào còn phủ, lời nào cần mới

| Bước | Việc | Lời |
|---|---|---|
| — | Cloud: DDL bốn bảng, quyền `sync_swap` | **đã áp 16/12** theo lời riêng của Mạnh (tờ áp DN4 bước 2, 3), giữ nguyên sau lùi — không làm lại, không cần lời mới |
| 1 | Máy thu: khoá danh bạ, 173, 174, 175, làm tươi đầu | chữ ký Cổng Bằng chứng của hồ sơ này (áp lên DB máy thu) **cộng lời của bước 3** — xem ràng buộc dưới |
| 2 | Đếm chặn trước lượt sync thật (`sync-cloud.mjs --kho`) | chỉ đọc máy thu — trong chữ ký Cổng Bằng chứng |
| 3 | Lượt sync thật đầu tiên chở bốn bảng chiếu | **lời riêng mới của Mạnh** — ghi dữ liệu cloud. Lần 16/12 dừng trước khi gửi; nội dung gửi nay khác (bảng tính sẵn, 2,06 triệu dòng mỗi lượt) |
| 4 | Vercel: `DANH_BA_HMAC_KEY` cho data-api | **lời riêng mới của Mạnh** — Mạnh bấm |
| 5 | Deploy data-api (`/sync-public` rồi Vercel dựng) | **lời riêng mới của Mạnh** — `/sync-public` chỉ Mạnh gọi |

**Bước 1 kéo theo bước 3.** Sau làm tươi đầu, lượt `cloud-sync` kế của launchd (nhịp 15′, các lượt nối nhau) tự chở bốn bảng lên
cloud — không có công tắc tắt nào không đổi plist. Vì vậy lời của bước 3 phải có TRƯỚC khi chạy bước 1. Không có lời ấy thì chỉ
được áp 173, 174, 175 mà KHÔNG làm tươi, và đặt `CLOUD_SYNC_CHIEU_TUOI_GIAY` thì phải sửa plist (lời riêng) — nên đường đúng là chờ lời.

**Thứ tự bước 4 trước bước 5**: data-api bản mới thiếu `DANH_BA_HMAC_KEY` trả 503 `DIRECTORY_UNAVAILABLE` ở `/v1/properties` và
`/v1/projects` — không tệ hơn hôm nay, nhưng không đạt đích.

## Bước 1 — Máy thu: khoá danh bạ + 173, 174, 175 + làm tươi đầu

**Lệnh áp.** Chạy ngay sau một dòng `sync xong` trong `pipeline/logs/cloud-sync.log`. Khoá dùng lại tệp 600 có sẵn, chưa có thì
sinh; không in khoá ra màn. 175 đổi bốn view của 173/174 thành view tính `v_chieu_*` rồi dựng bốn bảng cùng tên — áp đúng thứ tự,
không áp lại 173/174 sau 175.

```bash
umask 077; test -f ~/.oneinvest/danh-ba.env || printf 'DANH_BA_HMAC_KEY=%s\n' "$(openssl rand -hex 32)" > ~/.oneinvest/danh-ba.env
. ~/.oneinvest/danh-ba.env
# khoá đi qua stdin (printf là lệnh dựng sẵn của shell), không nằm trong dòng lệnh của tiến trình nào
printf "ALTER DATABASE oneinvest SET onehub.danh_ba_khoa = '%s';\n" "$DANH_BA_HMAC_KEY" | \
  docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -q
for f in 173_danh_ba_len_cloud 174_ma_du_an_truc_len_cloud 175_ban_chieu_tinh_san; do
  docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/$f.sql || break
done
node pipeline/lam-tuoi-ban-chieu.mjs --neu-cu 0
```

Dòng cuối in `lam-tuoi-ban-chieu: xong <giây> s · <bảng> <số dòng> · …`. Nó in `bỏ qua — đang có lượt làm tươi khác` khi bước
`lam-tuoi-ban-chieu` của launchd đang làm tươi — chờ lượt ấy xong rồi đọc kết quả bằng lệnh kiểm sau. Lỗi `lock_timeout` (một lượt sync đang đọc bảng lúc đổi tên):
bốn bảng giữ bản cũ, chạy lại dòng cuối.

**Số chạy thử** (M5; số máy thu sẽ lệch theo dữ liệu từ 17/12 03:15Z, lệch quá 1 % thì dừng):

| Bảng | Dự kiến |
|---|---:|
| `registry_building_names` | 949 |
| `registry_units` | 310.392 (310.390 active + 2 gộp) |
| `registry_code_hashes` | 409.110 |
| `registry_building_listing_counts` | 150 |
| `registry_buildings` (view, không đổi bởi 175) | 913 (không nằm trong tệp đo; tờ áp DN4, bảng số chạy thử: «913 (938 active − 25 toà L4)») |
| làm tươi | 627,3 s trên M5; ước **13,84 phút** trên máy thu (× hệ số máy 1,32) |

**Sao lưu trước.** 173, 174, 175 chỉ tạo view, bảng chiếu, hàm, bảng phiên; không đổi dòng của bảng nào có sẵn. Ghi định nghĩa
`registry_buildings` (bản 148, 173 thay nó) và xác nhận năm tên mới còn vắng:

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest --schema-only -t registry_buildings > ~/.oneinvest/dn8-truoc-173.sql
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At -c \
  "SELECT count(*) FROM pg_class WHERE relname IN ('registry_units','registry_code_hashes','registry_building_names','registry_building_listing_counts','danh_ba_chieu_phien')"
```

Số thứ hai phải là 0 (hiện trạng sau lùi 16/12).

**Cách lùi** (chặn thì lượt sync kế thấy bốn tên vắng và bỏ qua chúng; cloud giữ dòng đã gửi — xem cách lùi bước 3):

```sql
DROP FUNCTION IF EXISTS lam_tuoi_ban_chieu();
DROP TABLE IF EXISTS danh_ba_chieu_phien, registry_building_names, registry_units, registry_code_hashes, registry_building_listing_counts;
DROP VIEW IF EXISTS v_chieu_listing_counts, v_chieu_code_hashes, v_chieu_units, v_chieu_building_names;
-- rồi áp lại khối registry_buildings của db/migrations/148_gan_tin_len_cloud.sql (hay ~/.oneinvest/dn8-truoc-173.sql)
DROP VIEW IF EXISTS v_toa_l4;
ALTER DATABASE oneinvest RESET onehub.danh_ba_khoa;
```

Sau lùi, bước `lam-tuoi-ban-chieu` của `cloud-sync.sh` in `bỏ qua — máy thu chưa áp db/migrations/175` và thoát 0.

**Lệnh kiểm sau.**

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At -c \
  "SELECT (SELECT count(*) FROM registry_buildings), (SELECT count(*) FROM registry_units),
          (SELECT count(*) FROM registry_code_hashes WHERE code_hmac IS NULL),
          (SELECT count(*) FROM registry_code_hashes WHERE object_key LIKE 'node:%'),
          (SELECT count(*) FROM pg_class WHERE relname ~ '^registry_.*_(moi|cu)$'),
          (SELECT so_dong FROM danh_ba_chieu_phien)"
```

Sáu số: hai số đầu bằng dòng `registry_buildings` và `registry_units` của bảng trên (lệch quá 1 % thì dừng); số ba = 0 (khoá có
mặt); số bốn > 0 (174 có mã nút dự án, phân khu); số năm = 0 (không bảng tạm sót); `so_dong` khớp bốn dòng của bảng trên.

## Bước 2 — Đếm chặn trước lượt sync thật

**Lệnh áp** (chỉ đọc: phiên `default_transaction_read_only`, không lời gọi cloud nào). Chạy ngay sau bước 1:

```bash
node pipeline/sync-cloud.mjs --kho
```

**Số chạy thử.** M5 lượt B (31 bảng, có bốn bảng chiếu): 2.062.523 dòng; đọc 14,3 s · so 15,8 s · che 33,7 s · soát 39,8 s; `kho bộ
chặn: 0`. Ước trên máy thu khoảng 2,3 phút (104 s tổng bốn pha × hệ số máy 1,323 = 137,1 s, đúng phần máy thu của `tong-uoc`). Bộ soát bản chiếu nay so cả mã dự án viết trần (bỏ `du_an/`) và chỉ
miễn số trơn ≤ N chữ số ở cột tầng, N tính trên bảng `units` — thay cho câu đếm tay của tờ áp DN4. Câu dò chỉ đọc trên bản chép
M5 17/12 (không nằm trong tệp đo): N = 2; 107.180 căn có tầng trùng một mã trước miễn, 0 sau miễn.

**Sao lưu trước.** Không cần — không ghi gì.

**Cách lùi.** Không có gì để lùi. Đạt khi in `kho bộ chặn: 0 (mọi bảng, sau che)`, `kho đếm thô độc lập trên payload đã che: 0` và
thoát 0. In `KHO FAIL [ban-chieu] … mã nguồn ở chữ rõ trong bản chiếu: <bảng.cột> <n> dòng` hay thoát khác 0 → **lùi bước 1 ngay**
(trước lượt launchd kế), báo giám sát số dòng và tên cột, không in giá trị.

Nếu lượt launchd kế bắt đầu trước khi bước 2 xong: lượt ấy chạy cùng hàm soát trong pha đọc — chặn thì nó dừng `SYNC FAIL
[ban-chieu]` trước khi gửi, cloud không đổi; nhưng mọi lượt sau cũng dừng như vậy, nên vẫn lùi bước 1 ngay.

**Lệnh kiểm sau.** Chính đầu ra trên; dòng `kho xong: <dòng>, 31 bảng; …` cho số dòng để so với bước 3.

## Bước 3 — Lượt sync thật đầu tiên chở bốn bảng chiếu (lời riêng của Mạnh)

**Lệnh áp.** Lượt `cloud-sync` kế của launchd tự chở (không cần lệnh). Chạy tay thì `node pipeline/sync-cloud.mjs` khi không có
lượt launchd nào đang chạy.

**Số chạy thử.**

| Thước | Dự kiến |
|---|---|
| Tổng một lượt (ước) | **817,0 s ≤ 1.500 s**: phần máy thu 137,1 s (đọc, so, che, soát 104 s × 1,32) + phần cloud 679,9 s (2.062.523 dòng × 303 µs + 55 s, suất từ tám lượt thật 16/12 19:25Z–22:52Z) |
| Lượt hiện nay (bối cảnh, không phải số chạy thử; tám lượt 16/12 có run id ở dòng `he-so-may` của tệp đo) | lượt A của M5 (27 bảng, như lượt thật): 1.341.922 dòng |
| Số dòng bốn bảng trên cloud | bằng `so_dong` của bước 1 (949 · 310.392 · 409.110 · 150 trên M5) |

**Sao lưu trước.** Bốn bảng cloud rỗng từ 16/12. Chụp số dòng trước qua Management API (cùng khoá `~/.oneinvest/cloud.env`, không in
khoá): `SELECT count(*) FROM registry_building_names` (và ba bảng kia), cùng `SELECT count(*) FROM registry_buildings` (938 dòng bản
VT1; lượt này thay bằng khoảng 913). Lưu vào ghi chú phiên áp.

**Cách lùi.** Cloud (ghi dữ liệu cloud — lời riêng của Mạnh):
`TRUNCATE registry_building_names, registry_units, registry_code_hashes, registry_building_listing_counts;` rồi lùi bước 1 trên máy
thu để lượt kế không chở lại. `registry_buildings` về bản VT1 (938 toà) ở lượt kế sau khi lùi bước 1.

**Lệnh kiểm sau.**

```bash
grep -E '^sync xong|SYNC FAIL|bỏ qua bốn bảng chiếu|cảnh báo: bản chiếu cũ' pipeline/logs/cloud-sync.log | tail -3
node pipeline/sync-cloud.mjs --kiem-anon
```

Đạt khi dòng `sync xong … tổng <s>s; leak gate PASS` của lượt có `tổng` dưới 1.500 s và 31 bảng, không có dòng `bỏ qua bốn bảng
chiếu` cho lượt ấy, `--kiem-anon` sạch. Qua Management API: bốn số đếm bằng `so_dong` của bước 1; `SELECT count(*) FROM
registry_code_hashes WHERE code_hmac !~ '^[0-9a-f]{64}$'` = 0; mọi bảng `stg_*` 0 dòng hay không có (leakGate). Báo số thật cạnh
817,0 s ước và cạnh số dòng M5.

## Bước 4 — Vercel: `DANH_BA_HMAC_KEY` (lời riêng của Mạnh, Mạnh bấm)

**Lệnh áp.** Trên máy thu chép khoá vào bộ nhớ tạm (không ra màn): `. ~/.oneinvest/danh-ba.env && printf %s "$DANH_BA_HMAC_KEY" | pbcopy`.
Vercel → project `vnre-data-api` → Settings → Environment Variables → `DANH_BA_HMAC_KEY` (Production), dán (có sẵn thì thay
giá trị — phải trùng khoá trong tệp, vì bước 1 có thể đã sinh khoá mới). Bản mẫu `vnre-data-api-sandbox` đặt ĐÚNG khoá mẫu công
khai `vnre-sample-directory-key` (README data-api), KHÔNG dùng khoá máy thu. Xoá bộ nhớ tạm sau khi dán: `printf '' | pbcopy`.

**Số chạy thử.** Bước này không có dòng trong `evidence/do-sync-m5.txt`: nó không đổi dữ liệu, chỉ đặt một biến môi trường, nên lệnh đo sync không đo được nó. Biến chỉ có hiệu lực ở lần deploy kế (bước 5). Test `DN4-AC-5/khoa-vang` và `DN4-AC-10/do-503` (bộ `dn4_api`,
`dn4_do`, xanh trên bản chép M5 ở `32960740f`, phiên chấm M5 báo 17/12): thiếu biến thì hai đường danh bạ trả 503, có biến thì 200.

**Sao lưu trước.** Ghi tên các biến hiện có của hai project (chỉ tên, không giá trị) vào ghi chú phiên áp.

**Cách lùi.** Xoá biến ở hai project rồi Redeploy — hai đường danh bạ về 503 như hôm nay. Lộ khoá: xoá `~/.oneinvest/danh-ba.env`,
chạy lại khối khoá của bước 1 và `node pipeline/lam-tuoi-ban-chieu.mjs --neu-cu 0` (bản chiếu băm theo khoá mới), chờ một lượt sync,
dán khoá mới, Redeploy.

**Lệnh kiểm sau.** Lệnh kiểm của bước 5.

## Bước 5 — Deploy data-api (lời riêng của Mạnh)

**Lệnh áp.** Mạnh gọi `/sync-public` (đẩy `data-api/` sang kho công khai `vnre-data-api`); Vercel dựng hai project từ nhánh `main`
của kho công khai. Vòng này không đổi mã `data-api/src` (chỉ test), nên bản dựng là bản của DN4.

**Số chạy thử.** Bước này không có dòng trong `evidence/do-sync-m5.txt`: deploy không đổi dữ liệu, chỉ đổi bản dựng. Số đích lấy từ tờ áp DN4 (đoạn «Đích sau deploy»: 564 dự án, 913 toà). Bộ `dn4_api` (route trên DB chỉ có bảng chiếu, bộ PB6) và `dn4_do` (lệnh đo dưới chạy trên một data-api thật dựng
từ `src/index.ts`) xanh trên bản chép M5 ở `32960740f`. Đích sau deploy (số dự án, toà theo tờ áp DN4):
`/v1/properties` 503 → 200; `/v1/projects` → 200, khoảng 564 dự án; khoảng 913 toà; tra căn mẫu ra 1.

**Sao lưu trước.** Ghi mã deployment đang chạy của `vnre-data-api` (Vercel → Deployments, dòng «Current») vào ghi chú phiên áp.

**Cách lùi.** Vercel → Deployments → deployment đã ghi → «Promote to Production» (Instant Rollback). Kho công khai không cần lùi.

**Lệnh kiểm sau** (khoá API thử của Mạnh trong `VNRE_KHOA_DO`, không in; `DATABASE_URL` là chuỗi đọc cloud, chỉ đọc):

```bash
node pipeline/scripts/do-danh-ba-cloud.mjs --base https://vnre.io --mau-du-an '<tên một dự án có toà>' \
  --mau-can '<dự án>|<toà>|<số căn đã biết>' --dem-db
bash data-api/scripts/kiem-ban-mau.sh https://sandbox.vnre.io
```

Đạt khi: `du-an-tong 200` khoảng 564 (±1 %), bốn dòng `200`, dòng `so du_an=… toa=… can=…` với toà, căn bằng số đếm cloud của bước
3, lệnh thoát 0; bản mẫu bốn dòng `ĐẠT`. Gặp 503 thì lệnh in `DIRECTORY_UNAVAILABLE` và thoát 1 — xem lại bước 4. Báo số thật cạnh
số chạy thử.

## Known limits

- **Làm tươi quá 10 phút.** Ước 13,84 phút trên máy thu (627,3 s trên M5 × 1,32). Bước làm tươi chạy sau lượt sync trong cùng tác
  vụ `cloud-sync`, mỗi 20 giờ một lần, nên tác vụ ấy dài thêm khoảng 14 phút; lượt sync không chờ nó. Lỗi hay quá trần 30 phút
  chỉ in `JOB WARN [cloud-sync] bước lam-tuoi-ban-chieu`, mã thoát của tác vụ giữ mã của lượt sync.
- **Bản chiếu trên cloud chậm tới khoảng 20 giờ** so với danh bạ máy thu (ngưỡng `CLOUD_SYNC_CHIEU_TUOI_GIAY` 72.000 s); quá 48 giờ
  thì nhật ký sync có dòng cảnh báo.
- **Không tạo view nào dựa trên bốn bảng chiếu ở máy thu.** View phụ thuộc làm bước đổi tên của làm tươi lỗi (không xoá được bảng
  cũ), bản chiếu đứng yên ở bản cũ.
- **Lượt sync nặng hơn khoảng 43 %** (1,44 → 2,06 triệu dòng); ước 817 s, còn dư khoảng 680 s tới trần.
