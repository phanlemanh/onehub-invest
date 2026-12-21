# Áp HT76 giá một đêm S01 đúng số đêm lên DB máy thu — năm thứ cho lời áp (ROADMAP §3 mục 50)

Ghi: `listing_records.price_listed` và `nights.price` của căn S01, rồi tính lại `market_metrics`, `area_breakdowns`, `listing_stats`, thêm
dòng `dq_check_results` của ngày. Không migration, không DDL, không xoá căn hay đêm nào.

**Cloud:** đồng bộ chạy mỗi 15 phút và không có bước duyệt, nên áp xong là số mới lên Supabase, cổng Invest và API ở lượt kế. Lời áp của Mạnh phải nói
rõ cả hai: DB máy thu và cloud.

**Điều kiện lúc áp**

- Có lời áp của Mạnh cho DB máy thu và cloud TRƯỚC khi gộp PR. Gộp mà chưa có lời thì lượt tuần tự đổi một phần số.
- PR HT76 đã vào `main`, checkout chính đã kéo. Chạy dưới khoá `s4` của máy thu; giám sát chạy.
- Không trùng lượt tuần S01 (Chủ nhật 19:30 giờ VN) và các job đêm.
- Áp trong cùng ngày gộp. Để quá 19:30 Chủ nhật 27/12 thì lượt tuần tự đổi giá thẻ căn Hà Nội, còn ADR và TP.HCM giữ số cũ.

## 1. Lệnh áp

```bash
cd ~/dev/onehub-invest/pipeline
export DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest
P(){ docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -h localhost -U oneinvest -d oneinvest -v ON_ERROR_STOP=1 -q; }
mkdir -p ~/onehub-backups/db; L=~/onehub-backups/db/ap-ht76-$(date -u +%Y%m%dT%H%M%SZ).log
# vn trước, rồi tới hai thành phố: căn có ở cả hai tiền tố thì bản của thành phố thắng
for tp in vn hcmc hanoi; do node transform-airbnb.mjs $tp 2>&1 | tee -a $L; done
if grep -q 'CẢNH BÁO' $L; then echo "DỪNG: transform in CẢNH BÁO — báo trước khi đặt lại giá đêm (nhật ký $L)"; exit 1; fi
P < ../_acceptance/gia-mot-dem-s01/ap-may-thu/dat-lai-gia-dem.sql
for f in 300_metrics 400_breakdowns 410_listing_stats 450_dq_checks; do P < sql/$f.sql; done
```

Lượt transform có dòng `CẢNH BÁO` thì khối tự dừng trước câu đặt lại giá đêm; báo, không chạy tiếp tay. Ba lượt transform đã ghi giá căn mới:
muốn trả lại như trước thì đi mục 4.

## 2. Số chạy thử

Số dưới là số tính trước bằng câu đo chỉ đọc (21/12, bản chép DB máy thu). Trước Cổng Bằng chứng thay bằng số của chính lệnh áp trên bản chép mới nhất.

| | Hà Nội | TP.HCM | Hải Phòng |
|---|---|---|---|
| Căn có giá · căn đổi giá | 629 · 477 | 369 · 255 | 3 · 2 |
| Đêm đổi giá | 165.710 | 90.155 | 730 |
| ADR trước → sau | 2.021.469 → 1.338.530 | 3.561.195 → 2.237.362 | 1.475.518 → 1.120.176 |
| RevPAR trước → sau | 314.512 → 208.256 | 692.102 → 434.821 | 177.871 → 135.035 |

## 3. Sao lưu trước

```bash
mkdir -p ~/onehub-backups/db
B=~/onehub-backups/db/truoc-ht76-$(date -u +%Y%m%dT%H%M%SZ)
Q(){ docker exec -e PGPASSWORD=oneinvest one-invest-db psql -h localhost -U oneinvest -d oneinvest -v ON_ERROR_STOP=1 -Atc "$1"; }
Q "COPY (SELECT id, price_listed FROM listing_records WHERE id LIKE 'abnb\_%') TO STDOUT" > $B-can.tsv
Q "COPY (SELECT listing_id, night, price FROM nights WHERE listing_id LIKE 'abnb\_%') TO STDOUT" > $B-dem.tsv
wc -l $B-can.tsv $B-dem.tsv      # phải bằng count(*) của hai câu trên
```

Ba bảng chỉ số không cần sao lưu: tính lại được trọn từ hai cột này.

## 4. Cách lùi

Cần lời Mạnh lúc lùi, vì cloud cũng đổi theo. **Hoàn PR trên `main` trước**, xong trước 19:30 Chủ nhật; còn mã mới trên `main` thì lượt tuần kế
đổi lại giá Hà Nội. Rồi nạp hai tệp vào bảng tạm, đặt lại giá trong một giao dịch, rồi chạy lại 300, 400, 410:

```bash
docker cp $B-can.tsv one-invest-db:/tmp/ht76-can.tsv && docker cp $B-dem.tsv one-invest-db:/tmp/ht76-dem.tsv
P <<'SQL'
BEGIN;
CREATE TEMP TABLE can(id text PRIMARY KEY, gia numeric) ON COMMIT DROP;
CREATE TEMP TABLE dem(id text, night date, gia numeric, PRIMARY KEY (id, night)) ON COMMIT DROP;
\copy can FROM '/tmp/ht76-can.tsv'
\copy dem FROM '/tmp/ht76-dem.tsv'
UPDATE listing_records l SET price_listed = c.gia FROM can c WHERE c.id = l.id AND l.price_listed IS DISTINCT FROM c.gia;
UPDATE nights n SET price = d.gia FROM dem d WHERE d.id = n.listing_id AND d.night = n.night AND n.price IS DISTINCT FROM d.gia;
COMMIT;
SQL
for f in 300_metrics 400_breakdowns 410_listing_stats; do P < sql/$f.sql; done
```

## 5. Lệnh kiểm sau

```bash
cd ~/dev/onehub-invest
node _acceptance/gia-mot-dem-s01/do/do-gia-mot-dem.mjs --kiem-sau     # 0 căn lệch bản thô chia số đêm, 0 đêm khác giá căn; in ADR, RevPAR để so mục 2
tail -40 pipeline/logs/cloud-sync.log                                 # lượt đồng bộ kế xong, không JOB FAIL
```

Rồi kiểm cổng công khai, chỉ đọc: ADR và RevPAR trên trang Hà Nội, TP.HCM, Hải Phòng bằng mục 2; một căn 2 đêm và một căn 1 đêm ở mỗi thành phố có giá
bằng giá trên máy thu. Sau một giờ mà cổng còn số cũ thì báo, không tự sửa cloud. Lượt đồng bộ đầu nặng hơn thường lệ vì khoảng 257 nghìn dòng đêm đổi giá; hỏng
thì không ghi dở, lượt sau chạy lại.

Khi bộ thu v17 đã dựng, trước lượt tuần đầu của nó: thu thử vài căn, nạp, chạy transform, xem dòng đếm có căn ra giá từ khối đặt phòng.
Không ra giá thì báo làn thu trước 19:30 Chủ nhật.
