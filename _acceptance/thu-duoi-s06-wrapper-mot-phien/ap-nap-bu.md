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

Vòng dừng ngay ở lỗi đầu tiên (tra sổ hay nạp) và in đúng lỗi ấy — không in «bỏ qua» thay cho lỗi. Nạp TỪNG snapshot chưa có trong sổ nạp, cũ trước mới sau (stg không lùi nội dung — bộ nạp giữ bản mới hơn), bằng chính bộ
nạp `pipeline/import-chotot.mjs`; bản nào đã có trong `airbnb_snapshots` thì bỏ qua (NOT IN sổ nạp):

```bash
cd ~/dev/onehub-invest/pipeline && export DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest
for id in $(ls ../state/thu-duoi-s06/snapshots/hcmc | grep '^hcmc__chotot-ads__' | sort); do
  da=$(node --input-type=module -e 'import pg from "pg"; const c = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c.connect(); const r = await c.query("SELECT 1 FROM airbnb_snapshots WHERE snapshot_id = $1", [process.argv[1]]); await c.end(); console.log(r.rowCount);' "$id") \
    || { echo "❌ tra sổ nạp lỗi cho $id — DỪNG, không nạp tiếp"; exit 1; }
  if [ "$da" = "0" ]; then
    node import-chotot.mjs "../state/thu-duoi-s06/snapshots/hcmc/$id" \
      || { echo "❌ nạp $id lỗi — DỪNG, không nạp tiếp; báo số đã nạp tới đây"; exit 1; }
  elif [ "$da" = "1" ]; then
    echo "bỏ qua $id (đã có trong sổ nạp)"
  else
    echo "❌ tra sổ nạp cho $id trả «$da» — DỪNG"; exit 1
  fi
done
```

Không chạy transform ở đây: chuỗi ngày (`chotot-daily.sh`) transform đủ stg mỗi lượt.

## Cách lùi

Lùi CÓ ĐÍCH, chỉ đụng đúng các snapshot vừa nạp — KHÔNG `pg_restore` đè cả hai bảng (bảng dùng chung: lượt nạp ngày sau mốc
sao lưu sẽ mất). Trước khi áp, ghi danh sách id sẽ nạp vào `~/onehub-backup/zc27-ids.txt` (đầu ra khối «Số chạy thử»), và chép
riêng các dòng stg mà các tin của chúng đang có (để trả lại nội dung cũ nếu bộ nạp đã cập nhật dòng ấy):

```bash
# trước áp — chép dòng stg sẽ bị chạm sang bảng riêng của lượt (không đụng bảng thật)
docker exec one-invest-db psql -U oneinvest -d oneinvest -c "CREATE TABLE zc27_stg_truoc AS SELECT * FROM stg_chotot_ads WHERE list_id IN (<list_id của các snapshot trong zc27-ids.txt>)"
# lùi — (1) gỡ dòng sổ nạp của đúng các id; (2) xoá dòng stg mang đúng các snapshot_id ấy; (3) trả lại dòng cũ đã chép
docker exec one-invest-db psql -U oneinvest -d oneinvest -v ON_ERROR_STOP=1 -c "BEGIN;
  DELETE FROM airbnb_snapshots WHERE snapshot_id = ANY('{<id1>,<id2>,…}');
  DELETE FROM stg_chotot_ads WHERE snapshot_id = ANY('{<id1>,<id2>,…}');
  INSERT INTO stg_chotot_ads SELECT * FROM zc27_stg_truoc ON CONFLICT (list_id) DO NOTHING;
  COMMIT;"
```

Dòng stg mà một lượt khác (mới hơn) đã đè `snapshot_id` sau áp thì không mang id của hồ sơ này nên không bị xoá — đúng ý.
Bản dump ở mục «Sao lưu trước» chỉ để đối chiếu thủ công, không dùng để lùi. Snapshot thô không bị đụng (raw bất biến).
Xoá `zc27_stg_truoc` sau khi kiểm sau xong và không cần lùi.

## Lệnh kiểm sau

Chạy lại khối «Số chạy thử»: kỳ vọng `chua nap: 0`, `da nap` = số chạy thử cộng số đã nạp trước đó. Thêm đếm stg:

```bash
docker exec one-invest-db psql -U oneinvest -d oneinvest -tAc \
  "SELECT count(*) FROM stg_chotot_ads WHERE snapshot_id LIKE 'hcmc__chotot-ads__2026-11-28T16%'"
```

Báo cả hai số cạnh số chạy thử. Số tin trong stg có thể nhỏ hơn tổng tin của các snapshot (tin trùng giữa các phiên, hay bị
lượt quét đủ đè `snapshot_id` về bản mới hơn) — sổ nạp mới là thước chính.

## Đã áp — 2026-11-29 08:11Z

Áp từ checkout chính `~/dev/onehub-invest` ở `main` 7db1e86fc (sau #602), do U2 chạy theo lời GS. Trước áp: `launchctl list`
không có job `com.oneinvest.thu-duoi-s06`, không có tiến trình `collect-s06-duoi.mjs`, `scripts/chotot-daily.sh` không chạy
(rào thêm của GS: cùng ghi `stg_chotot_ads`).

| Thước | Số chạy thử (08:10Z) | Số thật sau áp |
|---|---|---|
| Snapshot đuôi chưa có trong sổ nạp | 7 | 0 |
| Snapshot đã có trong sổ nạp | 0 | 7 |
| Tin trong các snapshot chưa nạp | 65 (50+4+1+1+2+5+2) | 65 ads bộ nạp báo vào stg, 7/7 lượt thoát 0 |
| Dòng stg mang `snapshot_id` `…2026-11-28T16%` | — | 0 |
| Dòng stg đổi so bảng chép trước áp (`zc27_stg_truoc`, 65 dòng) | — | 0 đổi `snapshot_id`, 0 đổi nội dung |

Snapshot nạp: `hcmc__chotot-ads__2026-11-28T162344`, `T162841`, `T163341`, `T163841`, `T164339`, `T164840`, `T165839` — bảy
bản, một bản nhiều hơn lúc đo 16:53Z (bộ thu treo ghi thêm `T165839` trước khi ZV dừng nó). Đếm stg bằng 0 không phải lệch: cả 65
`list_id` đã có trong stg từ lượt quét đủ `hcmc__chotot-ads__2026-11-29T072818` (bản mới hơn), bộ nạp giữ bản mới — đúng ca đã
ghi ở đoạn trên. Sổ nạp khớp số chạy thử. Không lùi.

Lệch cách gọi so với hồ sơ: `docker exec one-invest-db pg_dump …` và `psql` theo nguyên văn hỏng vì xác thực peer qua socket
trong container. Chạy lại qua TCP trong container (`docker exec -e PGPASSWORD=… one-invest-db pg_dump -h 127.0.0.1 …`), cùng bảng,
cùng định dạng. Tệp rỗng của lần hỏng đầu đã xoá.

- Sao lưu: `~/onehub-backup/zc27-truoc-nap-bu-20261129T081108Z.dump` (260 MB, đủ dữ liệu hai bảng).
- Danh sách lùi: `~/onehub-backup/zc27-ids.txt` (7 snapshot_id), `~/onehub-backup/zc27-list-ids.txt` (65 list_id).
- Bảng `zc27_stg_truoc` và tệp sao lưu giữ tới hết 2026-11-29 theo lời GS, chưa DROP.
