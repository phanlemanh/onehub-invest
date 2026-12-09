# Áp DA43 lên DB máy thu — năm thứ cho lời áp (ROADMAP §3 mục 50)

Chữ ký Cổng Bằng chứng của hồ sơ này kèm lời áp những gì dưới đây lên **DB máy thu** (`oneinvest` :5433, Mac mini):

- migration **144** (bảng mốc `danh_ba_moc` của bước dựng đêm; số do Phiên giám sát cấp 30/11);
- migration **150** (cột `dau` của `danh_ba_moc` — rào bước đêm theo dấu vân tay nội dung, S4 round 1; số GS cấp 01/12);
- **lượt dựng đầu căn cao tầng S09**: lệnh tay `--s09-can-lan-dau`. Lệnh đưa căn của view `v_s09_db_can_cao_tang` (130, DA56) vào
  `units` dưới toà DA42 đã có bí danh. Căn trùng căn S16, S08 có sẵn thành bí danh; căn không khớp ở toà có nguồn khác lên một thẻ
  mỗi toà; toà chỉ có S09 thì đúc trục và căn `mot_loi_khai`.

Cloud không đổi: `danh_ba_moc`, `stg_s09_danh_ba` và bảng vật thể danh bạ không nằm trong danh sách đẩy của `pipeline/sync-cloud.mjs`
(E9). Áp sau khi PR DA43 gộp, từ `main`, ở checkout chính `~/dev/onehub-invest`; GS chạy lệnh, báo số thật cạnh số diễn tập (mục 4).
Lệch thì DỪNG và báo, không tự sửa cho khớp.

**Lệnh tay mục 2 CHÍNH LÀ lượt áp sau gộp** (lời GS 30/11). Gộp `main` không ghi căn nào: bước đêm (`buocVatTheDem` → `dung()` →
`buocS09Can`, mọi job có `refresh-bait-gap`: 00:00 S03 hai kênh; 05:30, 14:00 S06; 06:00, 12:00, 18:00 S03) thấy danh bạ chưa có bí
danh căn S09 nào thì in «S09 căn bỏ qua — chưa dựng lần đầu» và không đọc view căn. Chỉ lệnh tay có `--s09-can-lan-dau` mới dựng lần
đầu, và trên DB máy thu lệnh đòi `--sao-luu <tệp pg_dump không rỗng>`. Từ sau lượt đầu, bước đêm giữ tươi: chỉ đọc lại view căn khi
có bản thu `can-cao-tang` mới hơn mốc hoặc có bí danh toà S09 mới hơn mốc (toà DA42 đúc sau thẻ luật).

**Điều kiện trước.** DA42 (115, 125), DA56 (130) và DA37 đã áp — đo 30/11 chỉ đọc: 130 có, 144 chưa có, 0 bí danh căn S09, 770 bí
danh toà S09. Lượt kiểm chuyển máy xanh. Chạy mục 0 → 2 liền một mạch trong khung **22:05–23:55 giờ VN** (ngoài các lượt đêm trên và
lượt nạp S03 15 phút 07:00–22:00); bộ dựng giữ khoá cố vấn của danh bạ nên lượt đêm chen vào chỉ chờ, không ghi xen.

Tệp của hồ sơ ở `_acceptance/nap-s09-can-cao-tang-vao-danh-ba/ap-may-thu/`: `dien-tap.sh` (chạy trọn chuỗi này trên bản chép rồi
lùi), `dau-van-tay.sh`, `ghi-khoa.sh`, `lui-dung.sh`, `lui-luoc-do.sql`. Chạy từ `~/dev/onehub-invest`:

```bash
cd ~/dev/onehub-invest; H=~/onehub-backups/db; A=_acceptance/nap-s09-can-cao-tang-vao-danh-ba/ap-may-thu; mkdir -p $H
P(){ docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -q; }
Q(){ docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc "$1"; }
URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest; G=$(date -u +%Y%m%dT%H%M%SZ)
```

## 0. Sao lưu trước (bắt buộc, trước mọi ghi)

```bash
Q "SELECT count(*) FROM registry_aliases WHERE source = 'S09' AND value LIKE 'danh-ba-can/%'"     # 0; khác 0 → DỪNG, báo GS
Q "SELECT coalesce(to_regclass('public.danh_ba_moc')::text, 'vang')"                              # vang
pg_dump -U oneinvest -h localhost -p 5433 -Fc oneinvest > $H/truoc-da43-$G.dump && ls -la $H/truoc-da43-$G.dump   # khác 0 byte
pg_dump -U oneinvest -h localhost -p 5433 -Fc --table=units --table=stacks --table=registry_aliases --table=review_queue oneinvest \
  > $H/truoc-da43-4-bang-$G.dump && ls -la $H/truoc-da43-4-bang-$G.dump                          # khác 0 byte
Q "COPY (SELECT * FROM project_links WHERE source = 'S09' ORDER BY source_project_id) TO STDOUT" > $H/project-links-s09-truoc-da43-$G.tsv
bash $A/dau-van-tay.sh oneinvest > $H/van-tay-truoc-da43-$G.txt
```

Tệp `project-links` là đầu vào của đường lùi mục 3b: bước DA42 chạy cùng giao dịch với lượt dựng có thể ghi `project_links`. Bản dump trọn là tệp `--sao-luu` của mục 2 và lối cuối của mục 3. Bản bốn bảng (`units`, `stacks`, `registry_aliases`, `review_queue`)
là bốn bảng lượt dựng ghi; nhỏ hơn, khôi phục riêng được.

## 1. Lệnh áp — 144 rồi 150, mỗi tệp hai lần

```bash
P < db/migrations/144_danh_ba_moc.sql; P < db/migrations/144_danh_ba_moc.sql
P < db/migrations/150_danh_ba_moc_dau.sql; P < db/migrations/150_danh_ba_moc_dau.sql
Q "SELECT count(*) FROM danh_ba_moc"                                                               # 0
Q "SELECT count(*) FROM information_schema.columns WHERE table_name = 'danh_ba_moc' AND column_name = 'dau'"   # 1
```

Lần hai không đổi lược đồ (diễn tập so băm lược đồ `public` giữa hai lần). Từ đây tới mục 2 bước đêm vẫn bỏ qua (chưa dựng lần đầu).

## 2. Lượt dựng đầu căn S09 — lệnh tay, NGAY sau mục 1

```bash
T0=$(Q "SELECT now()")
node pipeline/danh-ba-vat-the.mjs --db $URL --db-that --sao-luu $H/truoc-da43-$G.dump --s09-can-lan-dau 2>&1 | grep -E '^tong_ket|S09 căn'
T1=$(Q "SELECT now()")
bash $A/ghi-khoa.sh "$T0" "$T1" > $H/khoa-da43-$G.tsv
grep -v '^#' $H/khoa-da43-$G.tsv | cut -f1 | sort | uniq -c
Q "SELECT moc FROM danh_ba_moc WHERE buoc = 's09-can'"                                            # một dòng
```

Chép nguyên hai dòng `tong_ket` và «S09 căn …» vào báo cáo áp. `--khu` để mặc định: bước căn S09 không đọc khu, nó đi qua mọi toà S09
đã có bí danh. Bộ dựng chạy một giao dịch nên mọi dòng nó chèn mang cùng mốc `now()`; `ghi-khoa.sh` neo vào bí danh căn S09 mới (DA43
không đúc toà) và chỉ lấy dòng đúng mốc ấy — kể cả dòng do bước DA42, S16 chạy cùng lượt ghi. Tệp khoá ghi 0 dòng `field_assertions`
là điều kiện của đường lùi có đích (mục 3b).

## 3. Cách tắt và cách lùi

**3a. Tắt bước căn S09 của lượt đêm, không xoá gì.** Đặt mốc vào tương lai xa (quá một năm) thì lượt đêm in «bước đêm đang tắt» và bỏ qua,
kể cả khi có bản thu mới (dấu vân tay của 150 đổi cũng không bật lại); dữ liệu đã dựng giữ nguyên. Lệnh tay vẫn chạy được khi đang tắt
và không bật lại bước đêm. Bật lại bằng cách đặt mốc về giờ hiện tại: lượt đêm kế chạy nếu dữ liệu vào đã đổi từ lượt trước (hoặc chạy ngay `node pipeline/danh-ba-vat-the.mjs --db $URL --db-that` — không cờ `--s09-can-lan-dau`, không
`--sao-luu`: khi danh bạ đã có căn S09, lệnh tay bỏ qua mốc và dựng như lượt thường):

```bash
Q "UPDATE danh_ba_moc SET moc = '2999-01-01', cap_nhat = now() WHERE buoc = 's09-can'"          # tắt
Q "UPDATE danh_ba_moc SET moc = now(), cap_nhat = now() WHERE buoc = 's09-can'"                  # bật lại
```

**3b. Lùi trọn — CẦN lời Mạnh lúc đó** (tắt rào chỉ-thêm là sửa luật an toàn danh bạ). Chữ ký phủ việc ÁP; CHẠY đường lùi chỉ khi Mạnh
gõ lời lùi. `lui-dung.sh` chạy MỘT giao dịch:

1. đếm bí danh không có trong tệp khoá mà trỏ vào vật thể sắp xoá; có một cái thì DỪNG, không xoá gì (xem dưới);
2. đưa `project_links` nguồn S09 về bản chụp mục 0;
3. tắt rào hàng của `buildings`, `stacks`, `units`, `registry_aliases`;
4. gỡ đúng các khoá trong tệp khoá theo thứ tự thẻ → bí danh → căn → trục → toà → nút; mỗi bảng số xoá phải bằng số khoá, lệch thì
   lùi trọn;
5. xoá dòng mốc `s09-can`;
6. bật rào lại rồi mới COMMIT.

Từ chối, thoát 4 và không mở giao dịch, khi tệp khoá của DB khác. Có khẳng định (`field_assertions`) thì thoát 5 — khi đó dùng lối cuối.

```bash
bash $A/lui-dung.sh $H/khoa-da43-<G>.tsv $H/project-links-s09-truoc-da43-<G>.tsv oneinvest                                           # gỡ lượt dựng
P < $A/lui-luoc-do.sql                                                                       # bỏ cột 150 rồi bảng mốc 144 (lùi ngược)
bash $A/dau-van-tay.sh oneinvest | diff $H/van-tay-truoc-da43-<G>.txt -                       # phải không in gì
```

Dấu vân tay trùng chỉ khi không lượt nào khác ghi vào chín bảng ấy giữa lúc áp và lúc lùi; trên máy thu thật thường có (thẻ duyệt,
lượt đêm DA42) — khi đó `diff` lệch đúng ở các bảng ấy, đối chiếu tay với GS. Thẻ căn lệch đã có người duyệt giữa áp và lùi thì quyết
định mất cùng thẻ. Căn S16 về sau lượt áp mà khớp căn S09 (AC-8) mang bí danh S16 trên căn S09: `lui-dung.sh` thấy
bí danh không có trong tệp khoá trên căn sắp xoá thì dừng và không xoá gì — dùng lối cuối. (Bảng bí danh không có khoá ngoại, nên DB
không tự chặn; phép đếm ở bước 1 là rào duy nhất.) Cặp dự án được nối sau lúc áp (thẻ duyệt, lượt đêm DA42) cũng về bản chụp.

**Lối cuối** — khôi phục bản dump mục 0: `pg_restore -U oneinvest -h localhost -p 5433 -d oneinvest --clean --if-exists
$H/truoc-da43-<G>.dump` (hoặc chỉ bốn bảng từ `truoc-da43-4-bang-<G>.dump`). Giá: mất mọi dòng ghi sau lúc dump vào các bảng ấy (S03 15
phút, S06, thẻ đã duyệt), phải nạp lại từ raw bất biến.

## 4. Lệnh kiểm sau và số chạy thử

```bash
DATABASE_URL=$URL node pipeline/scripts/danh-ba-s09-can-that.mjs --dem          # dòng cuối «--dem: ĐẠT»
```

`--dem` là lệnh đếm chỉ đọc của hợp đồng (§Đường đo): giao dịch read-only, không áp, không dựng. Lệnh in:

- E2: mười hai ô đầu vào, hai cột — bước căn · đọc thẳng bản thu trên đĩa;
- E10: bảy phần, mỗi phần một câu SQL riêng, và tổng bằng số căn bản thu. Phần «toà chưa nối» tách ba nhóm (sửa đổi Mạnh 30/11
  «Đếm riêng»);
- số căn S09 trong danh bạ và dải 250.000–349.493;
- 0 căn hai khoá, 0 mã S09 trỏ hai căn;
- năm ngưỡng và mẫu năm khuôn mã.

Lượt đếm chỉ đọc trên DB máy thu đo 30/11: 6,4 phút.

**Số chạy thử** — `dien-tap.sh` chạy trọn mục 0 → 4 trên bản chép rồi đi trọn đường lùi 3b, so dấu vân tay. Dựng lại NGAY TRƯỚC khi
áp (`BAN=chep bash $A/dien-tap.sh`, bản chép mới của máy thu qua `db/db-thu.sh`) vì danh bạ đổi theo lượt đêm DA42; số thật sau áp
phải bằng số của lượt ấy (trừ phần lượt đêm đã đổi giữa hai lúc — đối chiếu với GS).

| | Diễn tập (bản mẫu) | Thật sau áp |
|---|---|---|
| Căn bản thu = bảy phần | _(điền sau lượt diễn tập)_ | |
| Nhận bí danh · đúc mới · chờ thẻ (thẻ/toà) | | |
| Toà chưa nối: DA42 chưa dựng · chờ thẻ toà · dự án chưa nối | | |
| Toà chưa trọn · trùng khoá · mã hỏng | | |
| Căn S09 trong danh bạ (dải 250.000–349.493) | | |
| Ô «Căn»: trước → sau | | |
| Ngưỡng: mã hỏng · trùng khoá · tầng mã ≠ item · chưa trọn+chưa nối · vào · khớp | | |
| Mẫu năm khuôn: sai/cặp | | |
| Tệp khoá (bảng · số) | | |
| Bước đêm sau lượt đầu · dựng lần hai | | |
| Lùi: dấu vân tay · rào | | |

**Giới hạn đã biết.**

- **Bản thu nạp muộn.** Từ 150, bản thu nạp muộn vẫn kích lượt đêm vì dấu vân tay đếm số dòng, không so giờ thu. Chỉ khi 150 chưa áp thì
  giới hạn cũ (sổ quyết định d-20261129T223141Z-29) mới còn.
- **Dự án chưa nối.** Căn ở toà của 30 dự án còn thẻ cặp (`/ops/review`) chưa vào danh bạ. Phần này đếm riêng, ngoài ngưỡng 5% theo
  lời Mạnh «Đếm riêng» 30/11, và tự vào ở lượt đêm sau khi thẻ được duyệt và DA42 đúc toà.
- **Căn ngoài phạm vi.** Căn thấp tầng, thuộc tính căn (S16, S08, S03, S02) và căn S09 trên cloud, cổng Invest nằm ngoài phạm vi.
