# Hồ sơ áp — nạp bù snapshot đuôi S06 đã thu mà chưa nạp (ZC27)

Không chạy trên máy thu trước chữ ký. Chỉ áp sau khi PR gộp, từ `main` của checkout chính `~/dev/onehub-invest`, và sau khi
ZV đã lùi lịch: không còn job `com.oneinvest.thu-duoi-s06` trong `launchctl list`, không còn tiến trình `collect-s06-duoi.mjs`.
Áp xong báo số thật cạnh số chạy thử; lệch thì dừng và báo, không tự sửa cho khớp.

Đo 28/11 16:53Z (chỉ đọc): `state/thu-duoi-s06/snapshots/hcmc/` có 6 snapshot (`hcmc__chotot-ads__2026-11-28T162344` …
`T164840`), 0 có trong sổ nạp `airbnb_snapshots`. Bộ thu treo có thể đã ghi thêm trước khi ZV dừng nó — số áp là số lúc chạy thử.

## Số chạy thử

Chỉ đọc. Liệt snapshot chưa có trong sổ nạp và kiểm mỗi bản đọc được bằng chính `readSnapshot` của bộ nạp:

```bash
cd ~/dev/onehub-invest/pipeline && export DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest
node --input-type=module -e '
import pg from "pg"; import { readdirSync } from "node:fs"; import { readSnapshot } from "./import-chotot.mjs";
const muc = "../state/thu-duoi-s06/snapshots/hcmc";
const ids = readdirSync(muc).filter((n) => n.startsWith("hcmc__chotot-ads__")).sort();
const c = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c.connect();
const co = new Set((await c.query("SELECT snapshot_id FROM airbnb_snapshots WHERE snapshot_id = ANY($1)", [ids])).rows.map((r) => r.snapshot_id));
await c.end(); let tin = 0;
for (const id of ids.filter((i) => !co.has(i))) { const s = await readSnapshot(`${muc}/${id}`); tin += s.items.length; console.log(id, s.items.length); }
console.log("chua nap:", ids.filter((i) => !co.has(i)).length, "· tin:", tin, "· da nap:", co.size);'
```

Phạm vi áp là MỌI snapshot đuôi chưa có trong sổ nạp tại lúc áp — không ghim số: bộ thu còn sống thì số còn tăng tới khi ZV lùi xong. Số `chua nap` và `tin` in ở đây là số chạy thử, báo cạnh số thật sau áp. (Để đối chiếu: lúc đo 28/11 16:53Z là 6 snapshot, 63 tin.)

## Sao lưu trước

```bash
docker exec one-invest-db pg_dump -U oneinvest -d oneinvest -t stg_chotot_ads -t airbnb_snapshots -Fc \
  > ~/onehub-backup/zc27-truoc-nap-bu-$(date -u +%Y%m%dT%H%M%SZ).dump
```

Kiểm tệp sao lưu khác rỗng (`ls -l`) trước khi đi tiếp.

## Lệnh áp

Nạp TỪNG snapshot chưa có trong sổ nạp, cũ trước mới sau (stg không lùi nội dung — bộ nạp giữ bản mới hơn), bằng chính bộ
nạp `pipeline/import-chotot.mjs`; bản nào đã có trong `airbnb_snapshots` thì bỏ qua (NOT IN sổ nạp):

```bash
cd ~/dev/onehub-invest/pipeline && export DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest
for id in $(ls ../state/thu-duoi-s06/snapshots/hcmc | grep '^hcmc__chotot-ads__' | sort); do
  da=$(node --input-type=module -e 'import pg from "pg"; const c = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c.connect(); const r = await c.query("SELECT 1 FROM airbnb_snapshots WHERE snapshot_id = $1", [process.argv[1]]); await c.end(); console.log(r.rowCount);' "$id")
  [ "$da" = "0" ] && node import-chotot.mjs "../state/thu-duoi-s06/snapshots/hcmc/$id" || echo "bỏ qua $id (đã có trong sổ nạp)"
done
```

Không chạy transform ở đây: chuỗi ngày (`chotot-daily.sh`) transform đủ stg mỗi lượt.

## Cách lùi

Khôi phục hai bảng từ bản sao lưu vừa tạo (stg upsert có thể đã đè dòng cũ nên xoá theo `snapshot_id` là không đủ):

```bash
docker exec -i one-invest-db pg_restore -U oneinvest -d oneinvest --clean --if-exists -t stg_chotot_ads -t airbnb_snapshots \
  < ~/onehub-backup/zc27-truoc-nap-bu-<mốc>.dump
```

Snapshot thô không bị đụng (raw bất biến) — lùi xong có thể nạp lại sau.

## Lệnh kiểm sau

Chạy lại khối «Số chạy thử»: kỳ vọng `chua nap: 0`, `da nap` = số chạy thử cộng số đã nạp trước đó. Thêm đếm stg:

```bash
docker exec one-invest-db psql -U oneinvest -d oneinvest -tAc \
  "SELECT count(*) FROM stg_chotot_ads WHERE snapshot_id LIKE 'hcmc__chotot-ads__2026-11-28T16%'"
```

Báo cả hai số cạnh số chạy thử. Số tin trong stg có thể nhỏ hơn tổng tin của các snapshot (tin trùng giữa các phiên, hay bị
lượt quét đủ đè `snapshot_id` về bản mới hơn) — sổ nạp mới là thước chính.
