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
```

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
```

## 2. Lệnh áp (hai lần — lần hai phải sạch, không lỗi)

```bash
P < db/migrations/160_offer_unit_gom_mot_lan.sql
P < db/migrations/160_offer_unit_gom_mot_lan.sql
Q "SELECT pg_get_viewdef('public.offer_unit'::regclass) LIKE '%gom AS MATERIALIZED%'"   # phải in t
```

Tệp có chốt đầu: DB chưa có 138 thì dừng với «160: cần áp 138 trước» và không đổi gì.

## 3. Số chạy thử (bản chép DB máy thu ở M5)

Lượt chấm S4 điền mục này từ `.acceptance-runs/offer-unit-gom-mot-lan/toc-do.json` và đầu ra `that.sh so-600`:

| Số đo | Bản 138 | Bản 160 |
|---|---:|---:|
| Trung vị 600 đủ (5 vòng) | 25.536 ms | 12.268 ms |
| Trung vị 600 nền | 18.564 ms | 12.031 ms |
| Aggregate dưới gom, `loops` (gan_can_link, truc_link) | 1, 1 (hợp đồng mong > 1.000 — xem chú dưới) | 1, 1 |
| Số mốc S03 hôm nay: `unit_linked` / `stack_linked` | 64 / 691 | 64 / 691 (bằng bản 138) |

Lượt chấm M5 ngày 04/12 (chấm-2) ở `1c2fe5cc`, bản chép `oneinvest_suite_oug0412` lấy từ DB máy thu chép lúc
2026-12-04T03:45:26.988Z (sha256 `0a074c01…`), `flow_now` ghim 2026-12-04 06:26:17Z. Năm vòng đảo thứ tự, tải một phút trước
từng vòng 4,62–5,26, không vòng nào bị bỏ. Tỉ lệ 600 đủ 160/138 = 0,480; 600 đủ − 600 nền với 160 = 208 ms (1,7% của nền).
Số thô: `.acceptance-runs/offer-unit-gom-mot-lan/toc-do.json` trên M5.

Chú về dòng `loops`: hai câu `EXPLAIN` đọc thẳng `offer_unit` ra `loops=1` với CẢ HAI bản view, nên lệnh kiểm 4a không phân biệt
được bản 138 với bản 160. Giả thuyết, chưa đo: bước gom lặp 3.698 lần (Context của hợp đồng) chỉ hiện khi view được đọc bên
trong câu 600, nên phải đo `EXPLAIN` trên chính hai CTE của 600. E4 đỏ đúng điều kiện này.

## 4. Lệnh kiểm sau

```bash
# a. Bước gom chạy một lần, ở cả hai câu 600 đọc view
for q in "muc = 'can'" "muc IN ('truc', 'can')"; do
  Q "EXPLAIN (ANALYZE, FORMAT JSON) SELECT offer_id FROM offer_unit WHERE status = 'gan' AND $q" \
    | node -e 'const p=JSON.parse(require("fs").readFileSync(0,"utf8"));const f=n=>n["Subplan Name"]==="CTE gom"?n:(n.Plans||[]).map(f).find(Boolean);const g=f(p[0].Plan);const a=n=>n["Node Type"]==="Aggregate"?n:(n.Plans||[]).map(a).find(Boolean);console.log("gom loops =",a(g)["Actual Loops"])'
done                                                                                       # cả hai dòng phải in «gom loops = 1»

# b. Chờ lượt cloud-sync kế xong rồi đọc thời gian làm tươi SAU áp, so với dòng ghi ở bước 0
until pgrep -f '^node .*refresh-data-flow\.mjs' >/dev/null; do sleep 5; done
while pgrep -f '^node .*refresh-data-flow\.mjs' >/dev/null; do sleep 5; done
tail -n 400 "$LOG" | /usr/bin/grep -E "refresh-data-flow: 600_data_flow.sql|JOB FAIL \[cloud-sync\] bước refresh-data-flow" | tail -3

# c. Số mốc S03 hôm nay giữ nguyên
Q "SELECT detail FROM dq_check_results WHERE check_name = 's03-moc-ngay' ORDER BY id DESC LIMIT 1" > /tmp/moc-sau-160.json
node -e 'const r=f=>JSON.parse(require("fs").readFileSync(f,"utf8"));const [a,b]=[r("/tmp/moc-truoc-160.json"),r("/tmp/moc-sau-160.json")];for(const k of ["unit_linked","stack_linked","building_linked","project_linked"])console.log(k,a[k],b[k],a[k]===b[k]?"bằng":"KHÁC")'
```

**Mức đạt:** cả hai dòng ở (a) in `gom loops = 1`, và bước làm tươi ở (b) xong không chậm hơn thời gian ghi ở bước 0.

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
