# GCQ2 ghi-suy-ra-tu-quy-uoc-nhom — hồ sơ áp lên DB máy thu (Cổng Bằng chứng)

Áp SAU khi PR gộp (và SAU khi GCQ1 đã áp 152 và đo quy ước trên máy thu), từ checkout chính ở `main`, theo lời ký Cổng Bằng chứng.
Bước áp dựng lại view `offer_building` (155) và chạy bước ghi toà quy ước một lần; từ lượt nạp S03 kế tiếp, `transform-zalo.mjs` tự
chạy bước ấy sau ghép toà. Chỉ ghi `field_assertions` field `universal_property_id` rule `quy-uoc-nhom-toa`.

**Toà do GCQ2 suy ra sẽ lên cloud qua `offer_registry_link`** (view 148 của VT1, đọc `offer_building`) ở lượt `sync-cloud` sau bước
áp. GCQ2 không đổi `sync-cloud`, không DDL, không chạy lệnh ghi cloud nào. Số dòng ước: 21 tin theo quy ước đã duyệt trên máy thu
(mục 2b); lượt đo M5 với bản nháp ra 38. **Mạnh chưa nói được cho dòng này thì KHÔNG áp** (GS phán 04/12): chữ ký chung không tự phủ
nó. Năm thứ:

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

**Đổi thước 04/12 (GS phán lối a):** E9 từ nay đo bằng bản quy ước Mạnh đã duyệt, không tự dựng nháp. Số ở mục a là số của nháp, giữ
lại để đối chiếu; số của lượt E9 mới ghi ngay dưới đây khi phiên chấm đo xong. Trên thẻ: ước máy thu 3.707 → 3.728 (+21); số thật là số
đo sau khi áp.

**a. Lượt đo E9 trên M5** (M5.chấm-2, 04/12, mã c0a417b43, bản chép máy thu lúc 2026-12-02T12:41Z; chi tiết `cham-m5-0412-v1.md` ở nhánh
`cham/gcq2-s4-r1`). Bản chép chưa có quy ước nào, nên thước dựng và nạp bản NHÁP:

| | Trước | Lần một | Lần hai | Sau tắt |
|---|---:|---:|---:|---:|
| Tin S03 căn hộ `muc = 'toa'` | 3.698 | 3.736 | 3.736 | 3.698 |
| Chèn / rút (bài) | – | 221 / 0 | 0 / 0 | 0 / 221 |

Nhóm bật toà: 1 (TN-012, 18/18). Tin quy ước đè ghép toà: 0. Băm nhóm chưa bật: trước = sau. Tin nhóm chưa bật có dự án rule
`dia-chi-the-nhom`: 9.349.

**b. Số này KHÔNG phải số sẽ thấy khi áp.** Nháp có tên tắt «s1», «s2»; Mạnh đã bỏ chúng khi duyệt GCQ1 (03/12). Máy thu đang mang bản đã
duyệt (TN-012: 61 tên tắt, nháp 63). Đo chỉ đọc ngày 04/12 lúc 02:50Z, trên DB máy thu, cùng mã c0a417b43, không ghi gì:

| Bản quy ước TN-012 | Bài ghi | Tin nhận toà | Tin có toà trước → ước sau | trai-vung (bài) |
|---|---:|---:|---|---:|
| Đã duyệt (sẽ áp) | 53 | 21 | 3.707 → 3.728 | 0 |
| Nháp (có «s1», «s2») | 182 | 36 | 3.707 → 3.743 | 129 |

Phần chênh 129 bài ghi đều là bài khớp «s2». Số ước sau = trước + tin nhận toà: cả 21 tin trước đó chưa có dòng nào ở `offer_building`.

**c. Vì sao nhiều bài mà ít tin:** một tin gom nhiều bài đăng lại, mà `muc = 'toa'` đếm theo tin. Trên máy thu: 53 bài thuộc 21 tin (tin đông
nhất 15 bài, 13 tin một bài); bản nháp: 182 bài thuộc 36 tin (tin đông nhất 20 bài).

**d. Chưa giải thích được:** đúng 221 bài và mo-ho 115 bài của lượt M5. Bản chép máy thu 02/12 17:47Z (muộn hơn 5 giờ) với cùng nháp chỉ ra
172 bài, 37 tin, mo-ho 4. Nghi do lượt ghép toà trong 5 giờ ấy, CHƯA chứng minh; cần SELECT trên chính bản chép M5.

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
