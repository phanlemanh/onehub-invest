# Áp HT76 giá một đêm S01 đúng số đêm lên DB máy thu — năm thứ cho lời áp (ROADMAP §3 mục 50)

Ghi: `listing_records.price_listed` và `nights.price` của căn S01, rồi tính lại `market_metrics`, `area_breakdowns`, `listing_stats`, thêm
dòng `dq_check_results` của ngày. Không migration, không DDL, không xoá căn hay đêm nào.

**Cloud:** đồng bộ chạy mỗi 15 phút và không có bước duyệt, nên áp xong là số mới lên Supabase, cổng Invest và API ở lượt kế. Lời áp của Mạnh phải nói
rõ cả hai: DB máy thu và cloud.

**Điều kiện lúc áp**

- Có lời áp của Mạnh cho DB máy thu và cloud TRƯỚC khi gộp PR. Gộp mà chưa có lời thì lượt tuần tự đổi một phần số.
- PR HT76 đã vào `main`, checkout chính đã kéo. Chạy dưới khoá `s4` của máy thu; giám sát chạy.
- Không trùng lượt tuần S01 (Chủ nhật 19:30 giờ VN) và các job đêm.
- PR HT76 vào `main` trước PR BT5: HT76 đổi `pipeline/test-nua.json`, nên BT5 ghim lại bằng chứng sau khi HT76 và HT69 đã vào (giám sát phán 22/12).
- **Áp HT76 trước khi bật sáu bảng danh bạ Người lên cloud (NG5).** Bật trước thì lượt đẩy cloud dài thêm (ước 975 giây, dài nhất 1.346 trên trần
  1.500 giây) và phải đo lại thời lượng trước khi áp HT76.
- Áp trong cùng ngày gộp. Để quá 19:30 Chủ nhật 27/12 thì lượt tuần tự đổi giá thẻ căn Hà Nội, còn ADR và TP.HCM giữ số cũ.

## 1. Lệnh áp

**Chạy mục 3 (sao lưu) trước**, thấy dòng `SAO LƯU ĐỦ` rồi mới chạy khối này.

```bash
cd ~/dev/onehub-invest/pipeline
export DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest
P(){ docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -h localhost -U oneinvest -d oneinvest -v ON_ERROR_STOP=1 -q; }
node ../_acceptance/gia-mot-dem-s01/ap-may-thu/ap-mot-giao-dich.mjs && P < sql/450_dq_checks.sql
```

Lệnh `node` làm trọn trong **một giao dịch**: giá căn đang sống từ bản thu cuối (hanoi thắng hcmc thắng vn) → giá đêm → 300, 400, 410 → so ADR, RevPAR ba
thị trường với mục 2 → ghi. Xong thì in `ĐÃ ÁP TRỌN`.

**Dừng giữa chừng thì không có gì để lùi.** Gặp lỗi, `CẢNH BÁO`, hay số khác mục 2 thì lệnh lùi hết và thoát 1: DB máy thu y như trước, cloud không
nhận gì. Báo giám sát, không chạy tiếp tay. Riêng 450 chạy sau khi đã ghi: 450 hỏng thì giá và chỉ số vẫn đúng, chỉ chạy lại dòng 450.

**Bắt đầu ngay sau dòng `sync xong` của `pipeline/logs/cloud-sync.log`.** Lượt đẩy cloud kế mở sau khoảng 18 phút (đo 22/12), đủ để áp và chạy mục 5
trước khi số mới rời máy. Không cần tạm dừng tác vụ đẩy cloud: lượt mở sau khi áp thấy trọn số mới. Chỉ lượt đẩy đã chụp DB ngay trước
lúc áp rồi mới đọc ba bảng chỉ số là thấy bảng rỗng; chốt chặn tụt dừng lượt ấy, lượt sau gửi đủ.

Ba bảng chỉ số bị khoá khoảng **1,3 giây** (đo 22/12 trên bản chép ở Mac mini, ba lần từ 0,9 tới 1,3), nên trang Ops và cổng chạy trên máy thu chỉ chờ chừng ấy. Đang có lượt
đẩy cloud đọc ba bảng ấy thì lệnh áp chờ tối đa hai phút rồi lùi; chạy lại sau.

Không chạy ba transform thay bước giá căn: transform `hcmc` tạo thêm 34 căn TP.HCM có bản thu ngày 07/11 mà chưa từng qua transform (đo 22/12 trên bản
chép), ngoài phạm vi của hàng.

## 2. Số chạy thử

Số tính trước bằng câu đo chỉ đọc (21/12, bản chép DB máy thu); lệnh áp trên bản chép ra đúng các số này. Lệnh áp tự đọc hai dòng ADR, RevPAR để so.

| | Hà Nội | TP.HCM | Hải Phòng |
|---|---|---|---|
| Căn có giá · căn đổi giá | 629 · 477 | 369 · 255 | 3 · 2 |
| Đêm đổi giá | 165.710 | 90.155 | 730 |
| ADR trước → sau | 2.021.469 → 1.338.530 | 3.561.195 → 2.237.362 | 1.475.518 → 1.120.176 |
| RevPAR trước → sau | 314.512 → 208.256 | 692.102 → 434.821 | 177.871 → 135.035 |

**Số này còn đúng tới đâu.** Lấy ở bản chép ngày 21/12; chạy lại ngày 22/12 trên bản chép máy thu lúc 14:45 và lúc 18:13 giờ VN vẫn khớp từng đồng. Ba tệp tính chỉ số không
phụ thuộc ngày chạy, nên số chỉ đổi khi máy thu nạp thêm bản thu S01, hay căn S01 đổi phường, đổi trạng thái.

**Lệnh áp đòi khớp sáu số:** ADR và RevPAR sau áp của ba thị trường, từng đồng. Số căn và số đêm đổi giá chỉ để đối chiếu bằng mắt, lệch thì lệnh không tự dừng.

**Ngày áp phải chạy thử lại, trước khi xin lời áp của Mạnh** và trước khi gộp PR. Chạy dưới khoá `s4`, ở worktree của PR, trên bản chép mới của máy thu (138 giây, đo 22/12):

```bash
bash db/db-thu.sh oneinvest_suite_ht76_ngay
DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest_suite_ht76_ngay node _acceptance/gia-mot-dem-s01/ap-may-thu/ap-mot-giao-dich.mjs --thu
bash db/db-thu.sh oneinvest_suite_ht76_ngay --xoa
```

- In `CHẠY THỬ XONG`: sáu số còn đúng, xin lời áp với bảng trên.
- In `LECH SO CHAY THU`: máy thu đã khác. Không xin lời áp, không áp. Tìm nguyên nhân, sửa bảng trên theo số mới, và Mạnh phải thấy số mới trước khi cho lời.
  Lời đã cho theo số cũ không phủ số mới.

## 3. Sao lưu trước

```bash
mkdir -p ~/onehub-backups/db
B=~/onehub-backups/db/truoc-ht76-$(date -u +%Y%m%dT%H%M%SZ)
Q(){ docker exec -e PGPASSWORD=oneinvest one-invest-db psql -h localhost -U oneinvest -d oneinvest -v ON_ERROR_STOP=1 -Atc "$1"; }
Q "COPY (SELECT id, price_listed FROM listing_records WHERE id LIKE 'abnb\_%') TO STDOUT" > $B-can.tsv \
  && Q "COPY (SELECT listing_id, night, price FROM nights WHERE listing_id LIKE 'abnb\_%') TO STDOUT" > $B-dem.tsv \
  && NC=$(Q "SELECT count(*) FROM listing_records WHERE id LIKE 'abnb\_%'") && ND=$(Q "SELECT count(*) FROM nights WHERE listing_id LIKE 'abnb\_%'") \
  && [ $(wc -l < $B-can.tsv) = $NC ] && [ $(wc -l < $B-dem.tsv) = $ND ] \
  && echo "$B $NC $ND" > ~/onehub-backups/db/truoc-ht76.du && echo "SAO LƯU ĐỦ: $B"
```

Không thấy dòng `SAO LƯU ĐỦ` thì không áp. Tệp `truoc-ht76.du` ghi tên và số dòng của bản sao lưu đủ gần nhất; mục 4 chỉ lùi theo tệp ấy. Đã áp rồi thì
không chạy lại khối này. Lỡ chạy lại thì sửa ngay `truoc-ht76.du` về đúng một dòng `<đường bản chụp trước khi áp> <số dòng -can.tsv> <số dòng -dem.tsv>`
(hai tệp cũ vẫn còn), nếu không mục 4 sẽ lùi về giá sau khi áp.

Ba bảng chỉ số không cần sao lưu: tính lại được trọn từ hai cột này.

## 4. Cách lùi

Cần lời Mạnh lúc lùi, vì cloud cũng đổi theo. **Hoàn PR trên `main` trước**, xong trước 19:30 Chủ nhật; còn mã mới trên `main` thì lượt tuần kế
đổi lại giá Hà Nội. Rồi nạp hai tệp vào bảng tạm, đặt lại giá và tính lại 300, 400, 410, cũng trong một giao dịch. Mục này chỉ dùng khi đã
in `ĐÃ ÁP TRỌN` mà phải quay về. Chạy được ở cửa sổ mới. Bắt đầu ngay sau dòng `sync xong` như mục 1: khối này không tự hết giờ chờ khoá như lệnh áp,
đang chờ thì để chờ, đừng ngắt cửa sổ, vì `psql` trong container có thể vẫn chạy tiếp. Lệnh tự dừng, không ghi gì,
khi bản sao lưu thiếu dòng (`SAO LƯU DỞ`) hay khi giá đang có đã bằng bản sao lưu (`KHONG CO GI DE LUI`, tức bản ấy chụp sau khi áp):

```bash
cd ~/dev/onehub-invest/pipeline
P(){ docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -h localhost -U oneinvest -d oneinvest -v ON_ERROR_STOP=1 -q; }
read -r B NC ND < ~/onehub-backups/db/truoc-ht76.du && echo "lùi từ: $B" \
  && { { [ $(wc -l < $B-can.tsv) = $NC ] && [ $(wc -l < $B-dem.tsv) = $ND ]; } || { echo "SAO LƯU DỞ: $B thiếu dòng, không lùi"; false; }; } \
  && docker cp $B-can.tsv one-invest-db:/tmp/ht76-can.tsv && docker cp $B-dem.tsv one-invest-db:/tmp/ht76-dem.tsv && {
cat <<'SQL'
BEGIN;
CREATE TEMP TABLE can(id text PRIMARY KEY, gia numeric) ON COMMIT DROP;
CREATE TEMP TABLE dem(id text, night date, gia numeric, PRIMARY KEY (id, night)) ON COMMIT DROP;
\copy can FROM '/tmp/ht76-can.tsv'
\copy dem FROM '/tmp/ht76-dem.tsv'
DO $ht$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM can c JOIN listing_records l ON l.id = c.id WHERE l.price_listed IS DISTINCT FROM c.gia)
     AND NOT EXISTS (SELECT 1 FROM dem d JOIN nights n ON n.listing_id = d.id AND n.night = d.night WHERE n.price IS DISTINCT FROM d.gia)
  THEN RAISE EXCEPTION 'KHONG CO GI DE LUI: giá đang có đã bằng bản sao lưu'; END IF;
END $ht$;
UPDATE listing_records l SET price_listed = c.gia FROM can c WHERE c.id = l.id AND l.price_listed IS DISTINCT FROM c.gia;
UPDATE nights n SET price = d.gia FROM dem d WHERE d.id = n.listing_id AND d.night = n.night AND n.price IS DISTINCT FROM d.gia;
SQL
sed -E '/^(BEGIN|COMMIT);$/d' sql/300_metrics.sql sql/400_breakdowns.sql sql/410_listing_stats.sql && printf 'COMMIT;\n\\echo ĐÃ LÙI TRỌN\n'
} | P
```

Không thấy dòng `ĐÃ LÙI TRỌN` thì lệnh lùi chưa ghi gì; báo, không chạy tiếp tay.

## 5. Lệnh kiểm sau

```bash
cd ~/dev/onehub-invest
export DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest
node _acceptance/gia-mot-dem-s01/do/do-gia-mot-dem.mjs --kiem-sau --so-ap _acceptance/gia-mot-dem-s01/ap-may-thu/ap.md
tail -40 pipeline/logs/cloud-sync.log
```

Dòng đầu phải ra 0 căn lệch bản thô chia số đêm, 0 đêm khác giá căn, ADR và RevPAR bằng mục 2. Nhật ký phải thấy lượt đồng bộ kế xong, không `JOB FAIL`.

Rồi kiểm cổng công khai, chỉ đọc: ADR và RevPAR trên trang Hà Nội, TP.HCM, Hải Phòng bằng mục 2; một căn 2 đêm và một căn 1 đêm ở mỗi thành phố có giá
bằng giá trên máy thu. Sau một giờ mà cổng còn số cũ thì báo, không tự sửa cloud. Lượt đẩy đầu không nặng hơn thường
lệ: mọi lượt đều gửi và tráo trọn 419.020 đêm dù giá có đổi hay không. Trần 1.500 giây; 741 lượt từ 05/12 tới 22/12 có trung vị 590 giây, lâu nhất 1.129 giây.
Lượt nào hỏng thì không ghi dở, lượt sau chạy lại.

Khi bộ thu v17 đã dựng, trước lượt tuần đầu của nó: thu thử vài căn, nạp, chạy transform, xem dòng đếm có căn ra giá từ khối đặt phòng.
Không ra giá thì báo làn thu trước 19:30 Chủ nhật.
