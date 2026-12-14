# Áp PB37 đổi không gian tên mã nhà lên DB máy thu — năm thứ cho lời áp (ROADMAP §3 mục 50)

Hồ sơ `data-api-doi-khong-gian-ma-nha`. Việc áp: migration **172** (`db/migrations/172_doi_khong_gian_upi.sql`) lên **DB máy thu**
(`oneinvest` :5433), đổi tiền tố mã nhà `urn:onehub:upi:` → `urn:vnre:upi:` ở `buildings.upi`, `field_assertions.value` (field
`universal_property_id`, kể cả dòng đã rút; `value_key` tự sinh lại) và `sale_offer_records.field_provenance`; dựng lại hai CHECK
khuôn mới. Cloud không DDL.

**Lời áp máy thu cũng là lời ghi cloud.** Job launchd `com.oneinvest.cloud-sync` chạy `scripts/cloud-sync.sh` mỗi 15 phút
(`pipeline/cron/com.oneinvest.cloud-sync.plist`, `StartInterval` 900). Lượt sync định kỳ kế tiếp sau khi áp 172 tự mang giá trị mới
lên hai bảng FILL của cloud, `registry_buildings` và `offer_registry_link`: sổ băm từng dòng (HT10) thấy dòng có UPI đổi và gửi lại
theo khoá `building_key`, `offer_id` (khoá không đổi, nên không vướng chặn xoá 50 %). Không có cách áp máy thu mà không ghi cloud,
trừ khi tắt job sync — việc ấy là khởi động lại dịch vụ nền, cũng cần lời riêng. Vì vậy:

- Chữ ký Cổng Bằng chứng **không đủ** để áp. Ghi dữ liệu trên cloud (Supabase) nằm trong danh sách «vẫn cần lời riêng của Mạnh»
  (AGENTS.md). GS chỉ chạy khung áp (mục 1) khi Mạnh đã gõ lời riêng cho cả hai đích, ví dụ: «Áp PB37 lên máy thu và cloud».
- Cùng lời đó phủ một lượt sync tay ngay sau áp (bước 4 của mục 1), để thời gian cloud mang tiền tố cũ ngắn và đo được ngay.

**Điều kiện lúc áp.**

1. **Lời riêng của Mạnh** cho máy thu và cloud (trên).
2. **PR PB37 đã gộp trên GitHub**: `origin/main` chứa bộ đúc mới (`KHONG_GIAN_UPI = "urn:vnre:upi:"`) và tệp 172. Bộ đúc mới phải
   nằm trên `main` trước khi áp.
3. **Checkout chính `~/dev/onehub-invest` CHƯA kéo bản gộp ấy** cho tới bước 3 của khung áp: không ai chạy
   `git -C ~/dev/onehub-invest pull` giữa lúc gộp và lúc áp. Gọn nhất là gộp PR ngay trong khung áp, trước bước 2.
4. Số chạy thử ở mục 2 đã có, `--soat-ho-so` xanh.

## 1. Khung áp (lời phán của giám sát, bắt buộc theo thứ tự)

**Lý do thứ tự.** launchd chạy mã từ checkout chính (`~/dev/onehub-invest`, cả đường symlink `~/dev/one-invest`).
- Gộp xong và kéo `main` mà DB còn ở 171, thì launchd chạy bộ đúc mới: toà mới mang `urn:vnre:upi:` bị CHECK cũ của 088/082 từ
  chối, lượt nạp toà đỏ.
- Áp 172 trước mà checkout chính còn mã cũ, thì bộ đúc cũ đúc `urn:onehub:upi:`: CHECK mới của 172 từ chối, đỏ ngược lại.

Nên giữa bước 2 (áp 172) và bước 3 (kéo `main`) không được có lượt nào của các job dưới đây, và hai bước chạy liền nhau.

**Job launchd có chèn toà hay ghi phát biểu `universal_property_id`** — đọc từ máy thu ngày 14/12, chỉ đọc
(`launchctl list | grep -i oneinvest`, các plist `~/Library/LaunchAgents/com.oneinvest.*.plist`, không load/unload). Lần theo
script tới chỗ gọi `upiToa`, `INSERT INTO buildings` (`pipeline/danh-ba-vat-the.mjs` hàm `dung`, gồm `buocS09` của
`lib/s09-dung.mjs`, `buocS16` của `lib/s16-dung.mjs`) hay chỗ ghi phát biểu `universal_property_id`:

| Job (plist) | Giờ chạy (giờ máy thu) | Script | Bước chạm mã nhà |
|---|---|---|---|
| `com.oneinvest.zalo-import` | 00:00 hằng ngày | `scripts/zalo-import-daily.sh` | `transform-zalo.mjs`: ghép toà (`buocGhepToa`, `lib/ghep-tin-danh-muc-ghi.mjs`) và toà theo quy ước nhóm (`buocToaQuyUoc`, `lib/toa-quy-uoc-nhom.mjs`) ghi phát biểu `universal_property_id`; `refresh-bait-gap.mjs` → `buocVatTheDem` → `danh-ba-vat-the.mjs` `dung` (chèn toà qua `upiToa`, `buocS09`, `buocS16`) |
| `com.oneinvest.s03-nap-15phut` | mỗi 15 phút, 07:00 tới 22:00 | `scripts/zalo-import-daily.sh --luot-nhanh` | cùng hai bước trên (`transform-zalo.mjs`, `refresh-bait-gap.mjs`) |
| `com.oneinvest.chotot` | 05:30, 14:00 | `scripts/chotot-daily.sh` | `refresh-bait-gap.mjs` → `buocVatTheDem` |
| `com.oneinvest.apify-facebook` | 00:00, 06:00, 12:00, 18:00 | `scripts/apify-facebook-daily.sh` | `refresh-bait-gap.mjs` → `buocVatTheDem` |

Đã soát, không chạm mã nhà: `cloud-sync` (đọc máy thu, ghi cloud), `ops-apply` (`pipeline/ops-apply.mjs` → `lib/lenh.mjs`, không
ghi `buildings` hay `universal_property_id`), `s08-danh-muc` (Chủ nhật 06:30, thu rồi `import-airbnb.mjs` vào bảng staging),
`s09-danh-ba`, `s10-bang-hang`, `s16-thuoc-tinh` (thứ Tư, thứ Hai, thứ Ba 09:10, chỉ bộ thu của collector), `thu-duoi-s06`,
`thu-so-s06`, `collector`, `collector-api`, `airdna-daily`, `smoke`, `zalo-watchdog`, `zalo-heartbeat`, `sao-luu-ssd*`,
`canh-bao-day`, `do-chi-tieu-thu`. Lệnh tay `node pipeline/danh-ba-vat-the.mjs` (và các thước `pipeline/scripts/danh-ba-*-that.mjs`)
cũng chèn toà: không ai chạy tay trong khung. Danh sách đọc lại ngay trước khi áp bằng hai lệnh ở bước 1; job mới có `transform-zalo`,
`refresh-bait-gap` hay `danh-ba-vat-the` thì thêm vào bảng và dừng nếu nó có lịch trong khung.

**Khung: 22:15–23:55 giờ VN**, ngoài khung chạy đêm (job đêm `zalo-import` 00:00 và các lượt sáng 05:30–06:00) và ngoài lượt nạp S03 ban ngày — không job nào trong bảng có lịch (lượt nhanh cuối 22:00 đã xong, kiểm ở bước 1; job kế là 00:00).
Trong khung, `cloud-sync` vẫn chạy 15 phút một lượt: áp ngay sau một lượt sync vừa xong; DDL của 172 phải chờ lượt đọc dài của
sync nên áp kèm `lock_timeout=5s` (hết hạn thì cả giao dịch lùi; chờ lượt sync xong rồi thử lại). Thời gian giao dịch đo ở mục 2
(dòng «thời gian giao dịch 172»); trong thời gian ấy `buildings` và `field_assertions` bị khoá ghi.

Mọi lệnh chạy trên máy thu. `Q` đọc, `P` ghi:

```bash
cd ~/dev/onehub-invest
Q(){ docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -X -At -c "$1"; }
P(){ docker exec -i -e PGPASSWORD=oneinvest -e PGOPTIONS='-c lock_timeout=5s' one-invest-db psql -U oneinvest -h localhost -d oneinvest -X -q -v ON_ERROR_STOP=1; }
```

### Bước 1. Tạm dừng job ghi toà — mặc định bằng cách chọn khung không có job ấy

Mặc định không đụng launchd: vào khung 22:15–23:55 và kiểm không lượt nào của bảng trên đang chạy.

```bash
date '+%H:%M'                                                     # trong 22:15–23:55
launchctl list | grep -i oneinvest                                # đối chiếu bảng trên; PID của bốn job phải là «-»
pgrep -fl 'zalo-import-daily|chotot-daily|apify-facebook-daily|transform-zalo|refresh-bait-gap|danh-ba-vat-the' || echo "không lượt ghi toà nào"
tail -3 pipeline/logs/cloud-sync.log                              # lượt sync gần nhất đã xong
Q "SELECT count(*) FROM pg_stat_activity WHERE datname = 'oneinvest' AND state <> 'idle' AND pid <> pg_backend_pid()"   # 0
```

Phải áp ngoài khung này thì mới tạm dừng thật bốn job (`launchctl bootout gui/$(id -u)/com.oneinvest.<nhãn>`, bật lại bằng
`launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.oneinvest.<nhãn>.plist`). Đây là dừng và khởi động lại dịch vụ nền của
máy, cần lời riêng của Mạnh; không làm khi chưa có lời ấy.

### Bước 1a. Kiểm điều kiện (chỉ đọc)

```bash
git -C ~/dev/onehub-invest fetch origin
git -C ~/dev/onehub-invest status -sb | head -1                   # main, đứng sau origin/main (chưa kéo bản gộp PB37)
git -C ~/dev/onehub-invest show origin/main:pipeline/lib/danh-ba-vat-the.mjs | grep -c '^export const KHONG_GIAN_UPI = "urn:vnre:upi:";'   # 1: bộ đúc mới trên main
git -C ~/dev/onehub-invest show origin/main:db/migrations/172_doi_khong_gian_upi.sql | shasum -a 256   # ghi lại, so với tệp trên nhánh PR
Q "SELECT count(*) FROM buildings WHERE upi LIKE 'urn:onehub:upi:%'"   # > 0: 172 chưa áp
```

Thiếu một điều kiện thì dừng, không áp.

### Bước 1b. Sao lưu trước — xem mục 3, làm xong mới sang bước 2

### Bước 2. Áp 172 từ bản `main` đã gộp (một giao dịch tường minh)

```bash
time (git -C ~/dev/onehub-invest show origin/main:db/migrations/172_doi_khong_gian_upi.sql | P)
```

Câu nào lỗi (kể cả `lock_timeout`, hay khối tự kiểm cuối RAISE «PB37 còn tiền tố cũ: …» / «PB37 rào chỉ-thêm tắt sau migration»)
thì psql dừng, giao dịch lùi trọn, DB giữ nguyên như trước. Lỗi khoá thì chờ lượt sync kế xong rồi chạy lại; lỗi khác thì dừng, báo
GS, không sửa tay, không sang bước 3.

### Bước 3. Kéo `main` vào checkout chính — ngay sau bước 2

```bash
git -C ~/dev/onehub-invest pull --ff-only origin main
grep -c '^export const KHONG_GIAN_UPI = "urn:vnre:upi:";' ~/dev/onehub-invest/pipeline/lib/danh-ba-vat-the.mjs   # 1
```

### Bước 4. Bật lại job, một lượt sync

- Khung mặc định: không job nào bị dừng, không có gì để bật; lượt kế (00:00, `zalo-import` và `apify-facebook`) chạy mã mới trên DB
  đã ở 172. Đã tạm dừng thật ở bước 1 thì `launchctl bootstrap` lại đủ bốn job, rồi `launchctl list | grep -i oneinvest` thấy đủ.
- Một lượt sync-cloud (thuộc lời riêng của Mạnh):

```bash
bash ~/dev/onehub-invest/scripts/cloud-sync.sh; echo "mã $?"
```

Không chạy tay thì lượt launchd kế tiếp (tối đa 15 phút sau) làm đúng việc này.

### Bước 5. Lệnh kiểm

Chạy mục 5 ngay sau bước 4. Sau lượt 00:00 kế tiếp, kiểm thêm job đầu tiên chạy mã mới trên DB mới:

```bash
grep -E 'JOB FAIL|JOB WARN \[(ghep-toa|quy-uoc-nhom-toa)\]|danh-ba-vat-the: ' ~/dev/one-invest/pipeline/logs/zalo-import.log | tail -5
# không JOB FAIL; dòng «danh-ba-vat-the: đêm {…}» có mặt
Q "SELECT count(*) FROM buildings WHERE upi LIKE 'urn:onehub:upi:%'"   # vẫn 0
```

## Ca test tự áp 172 trên DB lượt

Các ca test chèn toà qua `upiToa` trên DB lượt chép từ máy thu (còn ở 171) và tự áp 172 vào DB lượt trước khi chèn (Review Focus 1
của kế hoạch). Lời phán của giám sát 14/12: một hàm chung `ap172NeuCu` (`pipeline/lib/ap-172-neu-cu.mjs`) — đọc CHECK
`buildings_upi_khuon` trước; khuôn đã mới thì bỏ qua với mọi tên DB (CI, `--chay-trong`); khuôn còn cũ thì chỉ áp khi tên DB khớp
`^oneinvest_suite_`, không thì ném; áp dưới `pg_advisory_xact_lock`, kiểm lại CHECK sau khi giữ khoá; in một dòng
`PB37 ap172NeuCu: <DB> da_ap=<…> <giây> s` ra stderr. Chín ca gọi hàm trước khi chèn toà:

- `agent/tests/ghi-tam.test.ts` — ca E8 AC-8
- `app/tests/registry-chi-doc.test.tsx` — `before()`
- `app/tests/registry-toa-hieu-luc.test.tsx` — `before()`
- `pipeline/tests/gan-tin-len-cloud.itest.mjs` — `before()`
- `pipeline/tests/trang-du-an.itest.mjs` — `before()`
- `pipeline/tests/toa-quy-uoc-nhom.itest.mjs` — `before()`
- `pipeline/scripts/danh-ba-vat-the-dem-khu-thieu-tinh.itest.mjs` — `before()`
- `pipeline/scripts/danh-ba-vat-the-iso.itest.mjs` — `before()`
- `pipeline/scripts/danh-ba-vat-the-xa.itest.mjs` — `before()`

Ca tự dựng DB từ migration hay chạy dưới `--chay-trong` không cần gọi (DB đã có 172). Rào này không gỡ khe giữa gộp và áp trên máy
thu thật — khe ấy do mục «Khung áp» lo.

## 2. Số chạy thử

Lượt chạy thử: `node pipeline/scripts/doi-khong-gian-upi-thu.mjs --ban-chep-m5` trên M5 (không có chốt máy: mục Known limits của hợp đồng). Script chép bản chép DB máy thu của M5
(`DB_THU_NGUON=oneinvest_may_thu*`, đường nội bộ Mac mini → M5) vào DB tạm `oneinvest_suite_pb37thu_*` qua `db/db-thu.sh --chay`,
đếm bảng phủ ca, áp 172 bằng psql, đếm lại và quét mọi cột text, jsonb, mảng của mọi bảng, áp `lui/lui.sql`, đếm và băm lại; DB tạm
xoá cuối lượt. Script từ chối (exit 2, «PB37 chạy thử: DATABASE_URL trỏ DB máy thu») khi tệp vai máy không phải `may-phat-trien` hay
`DATABASE_URL` trỏ `oneinvest` / `oneinvest_may_thu*`. Số ghi vào `probes/chay-thu.json`; bảng dưới do chính script viết từ tệp ấy.
`--soat-ho-so` dựng lại bảng từ json và đỏ «PB37 hồ sơ áp lệch số chạy thử: <ô>» khi lệch. Chiều đỏ `--pha-lui` (bản lùi bỏ bước
`field_provenance`) phải exit 1 «PB37 lùi lệch băm: sale_offer_records.field_provenance».

Số kỳ vọng theo bảng phủ ca của thiết kế (đếm 14/12 ~03:20Z): `buildings.upi` 938 → 0, `field_assertions.value` 79 132 → 0
(`value_key` cùng số), `sale_offer_records.field_provenance` 5 424 → 0; số dòng mọi bảng, ba view nối (`offer_building` 7 330,
`offer_registry_link` 31 024, `registry_buildings` 938) không đổi. Số thật là số tại lúc chép, ở bảng dưới.

<!-- PB37-SO-CHAY-THU -->
Máy viết từ `probes/chay-thu.json`, không sửa tay: sha `90f41875eb64c960219f8e0357074883e41db729`, lúc 2026-12-14T05:50:48Z, máy M5, DB tạm `oneinvest_suite_pb37thu_*` chép từ bản chép DB máy thu, xoá cuối lượt. «cũ» = `urn:onehub:upi:`, «mới» = `urn:vnre:upi:`.

| Nơi (bảng phủ ca) | Trước · cũ | Trước · mới | Sau áp · cũ | Sau áp · mới | Sau lùi · cũ | Sau lùi · mới |
|---|---:|---:|---:|---:|---:|---:|
| `buildings.upi` | 938 | 0 | 0 | 938 | 938 | 0 |
| `field_assertions.value` | 77 775 | 0 | 0 | 77 775 | 77 775 | 0 |
| `field_assertions.value_key` | 77 775 | 0 | 0 | 77 775 | 77 775 | 0 |
| `sale_offer_records.field_provenance` | 5 377 | 0 | 0 | 5 377 | 5 377 | 0 |

| Số dòng | Trước | Sau áp | Sau lùi |
|---|---:|---:|---:|
| view `offer_building` | 7 253 | 7 253 | 7 253 |
| view `offer_registry_link` | 30 745 | 30 745 | 30 745 |
| view `registry_buildings` | 938 | 938 | 938 |
| số bảng thường (kể cả `history_*`) | 363 | 363 | 363 |
| tổng số dòng mọi bảng | 11 702 525 | 11 702 525 | 11 702 525 |

| Phép kiểm | Kết quả |
|---|---|
| thời gian giao dịch 172 (giây) | 3.9 |
| thời gian giao dịch lùi (giây) | 3.4 |
| quét mọi cột text, jsonb, mảng trước áp: số ô mang tiền tố cũ | 4 |
| quét mọi cột text, jsonb, mảng sau áp: số ô mang tiền tố cũ | 0 |
| hai CHECK khuôn mới sau áp | có |
| hai rào chỉ-thêm bật sau áp · sau lùi | có · có |
| băm dòng đổi sau lùi = trước áp (`buildings` · `field_assertions` · `sale_offer_records`) | khớp · khớp · khớp |
| hai CHECK cũ trở lại sau lùi | có |
<!-- /PB37-SO-CHAY-THU -->

Số trên máy thu lúc áp có thể lớn hơn số chạy thử một chút (lượt nạp giữa lúc chép và lúc áp). Sau áp, cột «cũ» phải về 0 dù số
trước là bao nhiêu; cột «mới» sau áp phải bằng cột «cũ» trước áp đo ở mục 3.

## 3. Sao lưu trước

Ngay trước bước 2 của mục 1, trên máy thu. Nơi lưu: `~/.local/share/onehub/sao-luu/pb37-<ngày>/` (chỉ trên máy thu; có dữ liệu tin nên không
lên kho, cloud hay kênh nào). Băm: `shasum -a 256` từng tệp vào `SHA256SUMS` cùng thư mục; dán băm (không dán nội dung) vào báo áp.

```bash
D=~/.local/share/onehub/sao-luu/pb37-$(date +%Y%m%d); mkdir -p "$D" && chmod 700 "$D"
X(){ docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -X -q -v ON_ERROR_STOP=1 -c "$1"; }
docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest -Fc -t buildings > "$D/buildings.dump"
X "\copy (SELECT building_key, upi FROM buildings ORDER BY building_key COLLATE \"C\") TO STDOUT WITH (FORMAT csv)" > "$D/buildings-upi.csv"
X "\copy (SELECT id, value FROM field_assertions WHERE field = 'universal_property_id' AND value LIKE 'urn:onehub:upi:%' ORDER BY id) TO STDOUT WITH (FORMAT csv)" > "$D/field_assertions-upi.csv"
X "\copy (SELECT offer_id, field_provenance::text FROM sale_offer_records WHERE field_provenance::text LIKE '%urn:onehub:upi:%' ORDER BY offer_id COLLATE \"C\") TO STDOUT WITH (FORMAT csv)" > "$D/sale_offer_records-provenance.csv"
(cd "$D" && shasum -a 256 buildings.dump *.csv > SHA256SUMS && cat SHA256SUMS && wc -l *.csv)
test -s "$D/buildings.dump" || echo "SAO LƯU RỖNG — dừng"
```

`wc -l` phải xấp xỉ số «Trước · cũ» của mục 2 (938 · 79 132 · 5 424 theo thiết kế). Cùng lúc, đọc số trước của hai bảng cloud
(chỉ SELECT, qua Management API như các hồ sơ trước) và ghi lại để so ở mục 5:

```bash
CLOUD_DEM='SELECT $$registry_buildings$$ AS bang, count(*)::int AS so_dong, count(*) FILTER (WHERE universal_property_id LIKE $$urn:onehub:upi:%$$)::int AS cu, count(*) FILTER (WHERE universal_property_id LIKE $$urn:vnre:upi:%$$)::int AS moi FROM registry_buildings UNION ALL SELECT $$offer_registry_link$$, count(*)::int, count(*) FILTER (WHERE universal_property_id LIKE $$urn:onehub:upi:%$$)::int, count(*) FILTER (WHERE universal_property_id LIKE $$urn:vnre:upi:%$$)::int FROM offer_registry_link'
node -e 'import("./pipeline/sync-cloud.mjs").then(async (m) => { const t = (await import("node:fs")).readFileSync(process.env.HOME + "/.oneinvest/cloud.env", "utf8").match(/SUPABASE_MGMT_TOKEN=(.*)/)[1].trim(); console.log(JSON.stringify(await m.mgmtExec(t)(process.argv[1]))); })' "$CLOUD_DEM" | tee "$D/cloud-truoc.json"
```

## 4. Cách lùi

### Máy thu — `lui/lui.sql` (đã thử ở mục 2)

Một giao dịch: gỡ hai CHECK mới, tắt đúng hai rào chỉ-thêm (`buildings_chi_them_dong`, `field_assertions_guard`), đảo ba UPDATE của
172 (độ dài tiền tố mới 13 → `substr(x, 14)`; `replace` ngược cho `field_provenance`), bật lại rào, dựng lại hai CHECK cũ đúng chữ của
088 (`buildings_upi_khuon`) và 082 (`buildings_upi_khop_khoa`), tự kiểm 0 dòng tiền tố mới ở bốn cột. Lượt chạy thử đã đổi → lùi →
băm các dòng bị đổi khớp băm trước áp (mục 2).

```bash
P < _acceptance/data-api-doi-khong-gian-ma-nha/lui/lui.sql
```

Lùi dữ liệu phải đi cùng **lùi mã**, cùng lý do thứ tự với khung áp (mục 1), đảo chiều: DB về CHECK cũ mà checkout chính còn bộ
đúc mới thì lượt dựng toà đỏ, và ngược lại. Thứ tự, trong khung 22:15–23:55 (không job nào của bảng mục 1 có lịch; kiểm như bước 1):

1. Gộp PR revert PB37 (bộ đúc, data-api, test) trên GitHub; **chưa** kéo vào checkout chính.
2. `P < _acceptance/data-api-doi-khong-gian-ma-nha/lui/lui.sql` (tệp còn trong checkout chính lúc này).
3. Ngay sau đó `git -C ~/dev/onehub-invest pull --ff-only origin main`; kiểm `grep -c KHONG_GIAN_UPI` theo khuôn cũ của bộ đúc.
4. Một lượt sync (mục Cloud dưới).

Kiểm lùi: xuất lại ba tệp csv của mục 3 vào `$D/sau-lui/` bằng cùng lệnh; `shasum` phải trùng
`SHA256SUMS` (lệch chỉ được do dòng ghi giữa áp và lùi — `diff` hai tệp, dòng cũ phải còn nguyên). Đường cuối cùng khi `lui.sql`
không chạy được: khôi phục `buildings` từ `buildings.dump` và đổi lại `value`, `field_provenance` theo hai tệp csv — cần GS và Mạnh.

Lùi 088 sau PB37 (hồ sơ `nap-s16-vao-danh-ba`, `lui-088.sql`): chạy `lui.sql` của PB37 **trước**; `lui-088.sql` dựng khuôn cũ và
không chạy được khi toà còn mang tiền tố mới.

### Cloud — một lượt sync sau lùi

Cloud không có DDL nào của PB37 để lùi. Sau `lui.sql` trên máy thu, một lượt sync (`bash scripts/cloud-sync.sh`, hay lượt launchd kế
tiếp) mang giá trị cũ lên lại `registry_buildings`, `offer_registry_link`. Đây cũng là ghi cloud: cần lời riêng của Mạnh như khi áp.
Kiểm bằng `CLOUD_DEM` của mục 3: `cu` bằng số trước áp, `moi` 0.

## 5. Lệnh kiểm sau

### Máy thu

```bash
Q "SELECT (SELECT count(*) FROM buildings WHERE upi LIKE 'urn:onehub:upi:%') AS b_cu,
          (SELECT count(*) FROM buildings WHERE upi LIKE 'urn:vnre:upi:%') AS b_moi,
          (SELECT count(*) FROM field_assertions WHERE value LIKE 'urn:onehub:upi:%') AS fa_cu,
          (SELECT count(*) FROM field_assertions WHERE value_key LIKE 'urn:onehub:upi:%') AS fak_cu,
          (SELECT count(*) FROM field_assertions WHERE field = 'universal_property_id' AND value LIKE 'urn:vnre:upi:%') AS fa_moi,
          (SELECT count(*) FROM sale_offer_records WHERE field_provenance::text LIKE '%urn:onehub:upi:%') AS sor_cu,
          (SELECT count(*) FROM sale_offer_records WHERE field_provenance::text LIKE '%urn:vnre:upi:%') AS sor_moi,
          (SELECT count(*) FROM offer_building) AS v_ob,
          (SELECT count(*) FROM offer_registry_link) AS v_orl,
          (SELECT count(*) FROM registry_buildings) AS v_rb"
# phải: b_cu|… = 0, fa_cu 0, fak_cu 0, sor_cu 0; b_moi, fa_moi, sor_moi = số dòng của ba tệp csv mục 3; ba view bằng trước áp
Q "SELECT conname, pg_get_constraintdef(oid) FROM pg_constraint WHERE conrelid = 'buildings'::regclass AND conname LIKE 'buildings_upi_%'"
# hai CHECK mang urn:vnre:upi:
Q "SELECT tgname, tgenabled FROM pg_trigger WHERE tgname IN ('buildings_chi_them_dong', 'field_assertions_guard')"   # cả hai O
```

Quét rộng mọi cột (vài phút, chỉ đọc; chỉ dán số ô, không dán tên bảng):

```bash
DATABASE_URL='postgres://oneinvest:oneinvest@localhost:5433/oneinvest?options=-c%20default_transaction_read_only%3Don' \
  node -e 'import("./pipeline/lib/quet-tien-to-upi.mjs").then(async (m) => { const pg = (await import("node:module")).createRequire(process.cwd() + "/pipeline/package.json")("pg"); const c = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c.connect(); const o = await m.quetMoiCot(c, "urn:onehub:upi:%"); console.log("số ô còn tiền tố cũ:", o.length); await c.end(); })'
# phải in 0; pg mượn từ pipeline/node_modules (gốc kho không có node_modules)
```

### Cloud — hai bảng `registry_buildings`, `offer_registry_link` (chỉ SELECT)

Sau lượt sync của bước 4 mục 1 (hay lượt launchd kế tiếp), chạy lại `CLOUD_DEM` của mục 3:

```bash
node -e 'import("./pipeline/sync-cloud.mjs").then(async (m) => { const t = (await import("node:fs")).readFileSync(process.env.HOME + "/.oneinvest/cloud.env", "utf8").match(/SUPABASE_MGMT_TOKEN=(.*)/)[1].trim(); console.log(JSON.stringify(await m.mgmtExec(t)(process.argv[1]))); })' "$CLOUD_DEM" | tee "$D/cloud-sau.json"
```

Phải: `cu` = 0 ở cả hai bảng; `so_dong` bằng `cloud-truoc.json`; `moi` bằng `cu` của `cloud-truoc.json`. Lệch số dòng thì đối chiếu
số view máy thu cùng giờ (lượt nạp giữa hai lần đọc), không tự sửa.

Báo số thật cạnh số chạy thử ở mục 2 và cạnh `cloud-truoc.json`; lệch thì dừng và báo GS.
