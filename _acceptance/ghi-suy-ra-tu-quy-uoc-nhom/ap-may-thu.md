# GCQ2 ghi-suy-ra-tu-quy-uoc-nhom — hồ sơ áp lên DB máy thu (Cổng Bằng chứng)

Áp SAU khi PR gộp (và SAU khi GCQ1 đã áp 152 và đo quy ước trên máy thu), từ checkout chính ở `main`, theo lời ký Cổng Bằng chứng.
Bước áp dựng lại view `offer_building` (155) và chạy bước ghi toà quy ước một lần; từ lượt nạp S03 kế tiếp, `transform-zalo.mjs` tự
chạy bước ấy sau ghép toà. Chỉ ghi `field_assertions` field `universal_property_id` rule `quy-uoc-nhom-toa`.

**Toà do GCQ2 suy ra sẽ lên cloud qua `offer_registry_link`** (view 148 của VT1, đọc `offer_building`) ở lượt `sync-cloud` sau bước
áp. GCQ2 không đổi `sync-cloud`, không DDL, không chạy lệnh ghi cloud nào. Số dòng ước: tối đa bằng số tin lên `muc = 'toa'` ở mục 2
(«sau lần một» trừ «trước») — CHỜ lượt đo trên M5. **Mạnh chưa nói được cho dòng này thì KHÔNG áp** (GS phán 04/12): chữ ký chung
không tự phủ nó. Năm thứ:

## 1. Lệnh áp

```bash
cd ~/dev/onehub-invest
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/155_offer_building_quy_uoc.sql
cd pipeline
export DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest
# Bước ghi một lần (cùng hàm lượt đêm gọi; giao dịch riêng, khoá tư vấn quy-uoc-nhom-toa, trần 60 giây, không ném).
node --input-type=module -e '
import pg from "pg"; import { buocToaQuyUoc } from "./lib/toa-quy-uoc-nhom.mjs";
const c = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c.connect();
try { await buocToaQuyUoc(c); } finally { await c.end(); }'
```

Trước khi áp, 152 phải có trên máy thu (hồ sơ GCQ1); thiếu thì bước in một dòng «bỏ qua — chưa áp migration 152», không ghi gì.

## 2. Số chạy thử

Điền sau lượt S4 trên M5: `bash pipeline/scripts/toa-quy-uoc-db.sh do` trên bản chép `oneinvest_may_thu`, bản in ở
`.acceptance-runs/ghi-suy-ra-tu-quy-uoc-nhom/do-may-thu.md` của lượt chấm. Chép ở đây: số nhóm bật toà kèm n và tỉ lệ điểm; số tin S03
căn hộ `muc = 'toa'` trước / sau lần một / sau lần hai / sau tắt; số tin quy ước đè ghép toà (phải 0); băm nhóm chưa bật trước = sau;
số tin nhóm chưa bật có dự án rule `dia-chi-the-nhom` — CHỜ lượt S4.

Số thật sau bước áp so với «sau lần một» của chạy thử. Được phép lệch phần do lượt nạp giữa hai thời điểm (tin mới, ghép toà mới) và do
quy ước trên máy thu khác nháp của bản chép; lệch không giải thích được thì dừng và báo, không tự sửa cho khớp.

## 3. Sao lưu trước

```bash
mkdir -p ~/backups
T=$(date +%Y%m%dT%H%M)
docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest -s -t offer_building -t offer_unit > ~/backups/gcq2-truoc-155-view-$T.sql
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc \
  "SELECT count(*) FROM offer_building b JOIN sale_offers o USING (offer_id) WHERE o.source = 'S03' AND o.property_type = 'apartment' AND b.muc = 'toa'" > ~/backups/gcq2-truoc-155-muc-toa-$T.txt
```

Bước áp không sửa, không xoá dòng có sẵn: chỉ thay thân view và chèn dòng rule mới (trước bước áp có 0 dòng rule này). Sao lưu là định
nghĩa view cũ và số «trước» để so ở mục 5.

## 4. Cách lùi

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 <<'SQL'
UPDATE field_assertions SET retracted_at = now(), retract_reason = 'lui-155'
 WHERE rule_id = 'quy-uoc-nhom-toa' AND retracted_at IS NULL;
SQL
# Dựng lại thân offer_building của 131 (khối «4. offer_building» của 131_ghep_truc_can_tren_tin.sql):
sed -n '/^CREATE OR REPLACE VIEW offer_building AS/,/^  FROM xet;/p' db/migrations/131_ghep_truc_can_tren_tin.sql \
  | docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1
```

Rút là ghi `retracted_at` (không xoá dòng). Sau khi lùi, lượt nạp kế in một dòng «bỏ qua — chưa áp migration 155», không ghi gì. Mã
lượt đêm không cần gỡ.

Phần cloud: `offer_registry_link` trên cloud chép từ view, nên lùi ở máy thu chỉ tới cloud sau một lượt `sync-cloud`; trước lượt ấy cloud
vẫn giữ toà suy ra. Chưa đo lượt lùi này trên cloud.

## 5. Lệnh kiểm sau

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc \
  "SELECT count(*) FROM offer_building b JOIN sale_offers o USING (offer_id) WHERE o.source = 'S03' AND o.property_type = 'apartment' AND b.muc = 'toa'"
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc \
  "SELECT evidence->>'the', count(*) FROM field_assertions WHERE rule_id = 'quy-uoc-nhom-toa' AND retracted_at IS NULL GROUP BY 1 ORDER BY 1"
# Đè (phải 0): cùng câu SQL_DE của pipeline/scripts/toa-quy-uoc-do.mjs
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc \
  "SELECT count(DISTINCT o.offer_id) FROM sale_offers o CROSS JOIN LATERAL unnest(o.post_ids) AS p(post_id)
     JOIN field_assertions q ON q.subject_key = 'S03:' || p.post_id AND q.rule_id = 'quy-uoc-nhom-toa' AND q.retracted_at IS NULL
    WHERE o.source = 'S03' AND EXISTS (SELECT 1 FROM unnest(o.post_ids) AS r(post_id) JOIN field_assertions g
      ON g.subject_key = 'S03:' || r.post_id AND g.retracted_at IS NULL AND g.field = 'universal_property_id' AND g.rule_id LIKE 'ghep-toa-%')"
```

Đạt khi: số `muc = 'toa'` lớn hơn số ở mục 3 (có ít nhất một nhóm bật toà), đè = 0, mỗi thẻ in ra là thẻ đang bật toà ở
`v_quy_uoc_dang_bat` với tỉ lệ điểm ≥ 0,95. Báo số thật cạnh số chạy thử ở mục 2.
