# Áp 160 lên DB máy thu — năm thứ cho lời áp (ROADMAP §3 mục 50)

Chữ ký Cổng Bằng chứng của hồ sơ này kèm lời áp **đúng một việc** lên DB máy thu (`oneinvest` :5433): migration **160**, thay định
nghĩa view `offer_unit` bằng bản thêm chữ `MATERIALIZED` cho bước gom. Không bảng, không chỉ mục, không đổi hay xoá dòng dữ liệu
nào. View không lên cloud.

**Điều kiện lúc áp.** PR đã gộp, checkout chính `~/dev/onehub-invest` đã kéo `main`. GS chạy lệnh, báo số thật cạnh số chạy thử.

**Khung giờ áp.** Bước làm tươi `refresh-data-flow` của cloud-sync đọc view này, chạy mỗi 15 phút (launchd `StartInterval` 900).
Áp ngay sau khi một lượt cloud-sync vừa xong: bước 0 dưới đây chờ tới lúc log có dòng «xong trong» mới và không còn tiến trình
`refresh-data-flow` nào chạy. `CREATE OR REPLACE VIEW` chỉ giữ khoá trong khoảnh khắc thay định nghĩa; áp trùng lúc làm tươi thì
lệnh chờ khoá chứ không làm hỏng dữ liệu.

Mọi lệnh chạy ở `~/dev/onehub-invest`. `Q` đọc, `P` ghi:

```bash
cd ~/dev/onehub-invest
Q(){ docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc "$1"; }
P(){ docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -q; }
LOG=pipeline/logs/cloud-sync.log
SAO=~/onehub-backups/db/offer_unit-truoc-160-$(date -u +%Y%m%dT%H%M%SZ).sql
# L600: chạy EXPLAIN ANALYZE câu chính của 600 trong BEGIN … ROLLBACK (không để lại dòng nào), in số lần chạy bước gom trong hai
# CTE gan_can_link, truc_link. Đo bên trong câu 600 chứ không đọc view đứng riêng: đọc riêng ra «1» với cả bản 138.
L600(){ { echo 'BEGIN;'
          echo 'CREATE TEMP TABLE IF NOT EXISTS flow_s03_branch (post_id text PRIMARY KEY, branch text NOT NULL);'
          echo 'DELETE FROM data_flow_snapshot;'
          echo 'EXPLAIN (ANALYZE, FORMAT JSON)'
          awk '/^WITH$/{p=1} p{print} p && /^JOIN short_by_win ss USING \(time_window\);$/{exit}' pipeline/sql/600_data_flow.sql
          echo 'ROLLBACK;'; } \
        | docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -qAt \
        | node _acceptance/offer-unit-gom-mot-lan/probes/loops-600.mjs; }
```

`L600` giữ khoá ghi trên `data_flow_snapshot` chừng nửa phút rồi trả lại; chạy nó trong khung áp (bước 0), không chạy giữa lượt
làm tươi.

**Đính chính 2026-12-04T23:58:18Z** (sau lượt chấm S4 vòng 1; chữ cũ ở trên giữ nguyên). Ghi chú `L600` ngầm cho rằng bên trong câu
600 bản 138 chạy bước gom nhiều lần. Số đo trên bản chép M5 cho `loops` = 1, 1 ở **cả hai bản** (run_id
`offer-unit-gom-mot-lan-E4-20261204-lai3`). Khác biệt đo được nằm ở thời gian hai CTE: 9843 / 9359 ms với bản 138, 730 / 729 ms với
bản 160. Vì vậy `L600` (bước 1 và bước 4a) không phân biệt được «đã áp 160» với «chưa áp». Lệnh phân biệt là bước 4d.

## 0. Chờ khung áp

```bash
tail -n 400 "$LOG" | /usr/bin/grep "refresh-data-flow: 600_data_flow.sql" | tail -5   # thời gian làm tươi TRƯỚC áp (ghi lại)
until pgrep -f '^node .*refresh-data-flow\.mjs' >/dev/null; do sleep 5; done            # chờ lượt kế bắt đầu
while pgrep -f '^node .*refresh-data-flow\.mjs' >/dev/null; do sleep 5; done            # rồi chờ nó xong
tail -n 3 "$LOG" | /usr/bin/grep "xong trong"                                           # phải thấy dòng vừa ghi
Q "SELECT detail FROM dq_check_results WHERE check_name = 's03-moc-ngay' ORDER BY id DESC LIMIT 1" > /tmp/moc-truoc-160.json
```

## 1. Sao lưu — bản định nghĩa view cũ

```bash
mkdir -p ~/onehub-backups/db
Q "SELECT 'CREATE OR REPLACE VIEW offer_unit AS ' || pg_get_viewdef('public.offer_unit'::regclass)" > "$SAO"
/usr/bin/grep -c "can_pb" "$SAO"                                                          # phải ≥ 1 (đang là bản 138)
/usr/bin/grep -c "MATERIALIZED" "$SAO"                                                    # phải là 1 (chỉ CTE toa)
L600 | tee /tmp/gom-truoc-160.txt                                                         # ghi lại: số lần gom chạy TRƯỚC áp
```

## 2. Lệnh áp (hai lần — lần hai phải sạch, không lỗi)

```bash
P < db/migrations/160_offer_unit_gom_mot_lan.sql
P < db/migrations/160_offer_unit_gom_mot_lan.sql
Q "SELECT pg_get_viewdef('public.offer_unit'::regclass) LIKE '%gom AS MATERIALIZED%'"   # phải in t
```

Tệp có chốt đầu: DB chưa có 138 thì dừng với «160: cần áp 138 trước» và không đổi gì.

## 3. Số chạy thử (bản chép DB máy thu ở M5)

Số chép nguyên văn từ `evidence-report.md` của lượt chấm S4 vòng 1 (chấm-2, M5, nhánh `cham/oug-s4-9738792`), khối «Bằng chứng E7
đòi». Bản chép DB máy thu ở M5: `localhost:5433/oneinvest_suite_oug0412`. Hai lượt nguồn:
- tốc độ (`that.sh toc-do`, số thô `.acceptance-runs/offer-unit-gom-mot-lan/toc-do.json`): run_id
  `offer-unit-gom-mot-lan-E4-20261204-lai3`, 23:13Z–23:21Z 04/12, tải 3.2–3.9;
- số mốc (`that.sh so-600`): run_id `minted-offer-unit-gom-mot-lan-E3-r1`, lượt 12:48Z 04/12.

| Số đo | Bản 138 | Bản 160 |
|---|---:|---:|
| Trung vị 600 đủ (5 vòng) | 25030 ms | 11541 ms |
| Trung vị 600 nền | 17548 ms | 11127 ms |
| Aggregate dưới gom, `loops` (gan_can_link, truc_link) | 1, 1 (CTE chạy 9843 / 9359 ms) | 1, 1 (CTE chạy 730 / 729 ms) |
| Số mốc S03 ngày 2026-12-04: `unit_linked` / `stack_linked` | 65 / 701 | 65 / 701 (bằng bản 138; facts 7d/30d/all và detail `s03-moc-ngay` bằng nhau) |

## 4. Lệnh kiểm sau

```bash
# a. Bước gom chạy một lần, ở cả hai CTE của 600 đọc view — KHÔNG phân biệt trước/sau áp (xem Đính chính: bản 138 cũng ra 1);
#    giữ để ghi thời gian CTE trước | sau
L600 | tee /tmp/gom-sau-160.txt                                                           # cả hai dòng phải in «gom loops = 1»
paste /tmp/gom-truoc-160.txt /tmp/gom-sau-160.txt                                         # trước | sau, đặt cạnh nhau

# b. Chờ lượt cloud-sync kế xong rồi đọc thời gian làm tươi SAU áp, so với dòng ghi ở bước 0
until pgrep -f '^node .*refresh-data-flow\.mjs' >/dev/null; do sleep 5; done
while pgrep -f '^node .*refresh-data-flow\.mjs' >/dev/null; do sleep 5; done
tail -n 400 "$LOG" | /usr/bin/grep -E "refresh-data-flow: 600_data_flow.sql|JOB FAIL \[cloud-sync\] bước refresh-data-flow" | tail -3

# c. Số mốc S03 hôm nay giữ nguyên
Q "SELECT detail FROM dq_check_results WHERE check_name = 's03-moc-ngay' ORDER BY id DESC LIMIT 1" > /tmp/moc-sau-160.json
node -e 'const r=f=>JSON.parse(require("fs").readFileSync(f,"utf8"));const [a,b]=[r("/tmp/moc-truoc-160.json"),r("/tmp/moc-sau-160.json")];for(const k of ["unit_linked","stack_linked","building_linked","project_linked"])console.log(k,a[k],b[k],a[k]===b[k]?"bằng":"KHÁC")'

# d. Phân biệt «đã áp 160» với «chưa áp» bằng định nghĩa view, không đo giờ
Q "SELECT (pg_get_viewdef('public.offer_unit'::regclass) LIKE '%gom AS MATERIALIZED%')::int"      # trước áp: 0 · sau áp: 1
Q "SELECT (length(pg_get_viewdef('public.offer_unit'::regclass)) - length(replace(pg_get_viewdef('public.offer_unit'::regclass), 'MATERIALIZED', ''))) / length('MATERIALIZED')"
                                                                                          # trước áp: 1 (chỉ toa) · sau áp: 2 (toa, gom)
Q "SELECT (pg_get_viewdef('public.offer_unit'::regclass) LIKE '%can_pb%')::int"           # trước áp: 1 · sau áp: 1 (thân 138 giữ nguyên)
# cộng (c): unit_linked, stack_linked trước = sau («bằng» ở cả hai dòng)
```

Lệnh (d) đọc đúng dấu mà phép đo `db-ap.mjs` (E6, run_id `offer-unit-gom-mot-lan-E6-20261204-lai2`, «view sau 160 có gom AS
MATERIALIZED») và `that-chung.mjs` (E4, đổi qua lại 138 ↔ 160) đã kiểm trên bản chép M5. Ba dòng `Q` nguyên văn ở trên đã chạy thử
trên M5, khớp kỳ vọng: DB `oneinvest_suite_oug0412` (bản chép DB của M5), lúc 2026-12-04T23:59:11Z, người chạy M5.chấm-2. Bản 138
ra 0 · 1 · 1; bản 160 ra 1 · 2 · 1. Sau lượt thử, DB thử được trả về bản 160.

**Mức đạt:** (d) ra 1 · 2 · 1 sau áp (0 · 1 · 1 trước áp), (c) bằng ở cả hai dòng, và bước làm tươi ở (b) xong không chậm hơn thời gian ghi ở bước 0.

**Mức phải lùi (làm ngay bước 5):** số mốc S03 của hôm nay ở (c) khác trước khi áp, hoặc bước làm tươi lỗi (log có
`JOB FAIL [cloud-sync] bước refresh-data-flow`). Lưu ý ở (c): lượt nạp S03 chạy mỗi 15 phút (07:00–22:00) có thể thêm tin mới giữa
hai lần đọc; áp sau 22:00 thì không có lượt nạp chen giữa. Nếu số khác, chạy lại (c) với `that.sh so-600` trên bản chép mới để tách
phần do tin mới.

## 5. Cách lùi — áp lại khối view của 138

```bash
awk '/^CREATE OR REPLACE VIEW offer_unit AS/{p=1} p' db/migrations/138_offer_unit_can_tu_phat_bieu.sql | P
Q "SELECT pg_get_viewdef('public.offer_unit'::regclass) LIKE '%gom AS MATERIALIZED%'"   # phải in f
```

Lệnh lùi đưa view về đúng bản 138 (phép đo `db.sh ap`, ca `lui`, chứng điều này). Bản sao lưu ở bước 1 là đường dự phòng thứ hai:
`P < "$SAO"`.
