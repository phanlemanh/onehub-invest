#!/usr/bin/env bash
# data-api-docs-bat-dau-nhanh.sh — hồ sơ tai-lieu-data-api-bon-trang-vao-viec (PB29) AC-6, eval E7.
#
# Chứng lệnh «gọi lời gọi đầu tiên» trên trang /docs/quickstart chạy thật: dựng PostGIS DÙNG MỘT LẦN, áp
# data-api/db/schema.sql + data-api/seed.sql, tạo khoá thử bằng `npm run khoa:tao` (khoá KHÔNG in ra), chạy data-api ở
# DATA_API_AUTH=db trong container node cùng mạng (colima không chuyển cổng ra máy), rút lệnh curl ở khối
# data-step="first-call", thay YOUR_API_KEY bằng khoá thử → 200 + mảng data; tập khoá của kết quả mẫu trên trang ⊆ khoá của
# thân thật; cùng lệnh bỏ dòng khoá → 401 UNAUTHORIZED. Không đụng DB :5433 thật.
#
# Thoát: 0 đạt · 1 không đạt (thông điệp ghim «KHÔNG ĐẠT …») · 2 hạ tầng (PostGIS, cài gói, máy chủ không lên).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
N="pb29-pg-$$"
trap 'docker rm -f "$N" >/dev/null 2>&1 || true' EXIT
docker run -d --name "$N" -e POSTGRES_USER=oneinvest -e POSTGRES_PASS=oneinvest -e POSTGRES_DB=oneinvest kartoza/postgis:17-3.5 >/dev/null
# ảnh kartoza khởi động lại một lần sau khởi tạo: chờ «ready» lần hai rồi pg_isready
for _ in $(seq 1 180); do
  if [ "$(docker logs "$N" 2>&1 | grep -c 'ready to accept connections')" -ge 2 ] && docker exec "$N" pg_isready -h localhost -U oneinvest -d oneinvest >/dev/null 2>&1; then break; fi
  sleep 1
done
docker exec "$N" pg_isready -h localhost -U oneinvest -d oneinvest >/dev/null || { echo "data-api-docs-bat-dau-nhanh: PostGIS tạm không sẵn sàng sau 180 giây" >&2; exit 2; }
for f in data-api/db/schema.sql data-api/seed.sql; do
  docker exec -i -e PGPASSWORD=oneinvest "$N" psql -h localhost -U oneinvest -d oneinvest -v ON_ERROR_STOP=1 -q <"$ROOT/$f" >/dev/null \
    || { echo "data-api-docs-bat-dau-nhanh: áp $f lỗi" >&2; exit 2; }
done

# Phần chạy trong container node: chép data-api (bỏ node_modules), cài gói theo lockfile, tạo khoá, chạy máy chủ, đo.
read -r -d '' TRONG <<'SH' || true
set -eu
mkdir -p /tmp/d
cd "$ROOT/data-api" && tar --exclude=./node_modules -cf - . | tar -xf - -C /tmp/d
cd /tmp/d
npm ci --silent --no-audit --no-fund >/dev/null 2>&1 || { echo "data-api-docs-bat-dau-nhanh: npm ci lỗi" >&2; exit 2; }
# PB31: DB mẫu mang dấu bản mẫu (data_api_dataset = test) → khoá thử (--thu) và bản khai DATA_API_ENVIRONMENT=test.
KHOA="$(npx tsx scripts/tao-khoa.ts --org "PB29 bat dau nhanh" --kind internal --by pb29-e7 --layers L0 --thu 2>/dev/null)" \
  || { echo "data-api-docs-bat-dau-nhanh: tạo khoá thử lỗi" >&2; exit 2; }
[ -n "$KHOA" ] || { echo "data-api-docs-bat-dau-nhanh: khoá thử rỗng" >&2; exit 2; }
NODE_ENV=test DATA_API_AUTH=db DATA_API_ENVIRONMENT=test PORT=3477 LISTING_KEY_SECRET=pb29-thu npx tsx src/index.ts >/tmp/may-chu.log 2>&1 &
for _ in $(seq 1 60); do curl -sf http://localhost:3477/health >/dev/null 2>&1 && break; sleep 1; done
curl -sf http://localhost:3477/health >/dev/null || { echo "data-api-docs-bat-dau-nhanh: máy chủ không lên" >&2; tail -5 /tmp/may-chu.log >&2; exit 2; }
PB29_KHOA="$KHOA" node --input-type=module -e "$PB29_JS"
SH

read -r -d '' PB29_JS <<'JS' || true
import { execFileSync } from "node:child_process";
const GOC = "http://localhost:3477";
const KHOA = process.env.PB29_KHOA;
const khongDat = (m) => { console.log(`KHÔNG ĐẠT ${m}`); process.exit(1); };
const boThoat = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const html = await (await fetch(`${GOC}/docs/quickstart`)).text();
const khoi = [...html.matchAll(/<pre data-step="first-call"><code>([\s\S]*?)<\/code><\/pre>/g)];
if (khoi.length !== 1) khongDat(`rút lệnh: ${khoi.length} khối first-call`);
const lenh = boThoat(khoi[0][1]).replace(/\s*\\\n\s*/g, " ").trim();
const m = /^curl "([^"]+)"((?: -H "[^"]+")*)$/.exec(lenh);
if (!m) khongDat(`rút lệnh: lệnh không đúng dạng curl "<url>" -H "<đầu>"`);
const url = new URL(m[1]);
if (url.origin !== GOC) khongDat(`rút lệnh: gốc ${url.origin} ≠ ${GOC}`);
const dau = [...m[2].matchAll(/-H "([^"]+)"/g)].map((x) => x[1]);
if (!dau.some((d) => d.includes("YOUR_API_KEY"))) khongDat("rút lệnh: không có chỗ đặt YOUR_API_KEY");
console.log(`đường đã rút: GET ${url.pathname}${url.search} · ${dau.length} đầu`);
const goi = (dsDau) => {
  const args = ["-s", "-o", "/tmp/than.json", "-w", "%{http_code}", m[1]];
  for (const d of dsDau) args.push("-H", d);
  const ma = Number(execFileSync("curl", args, { encoding: "utf8" }));
  let than = null;
  try { than = JSON.parse(execFileSync("cat", ["/tmp/than.json"], { encoding: "utf8" })); } catch { than = null; }
  return { ma, than };
};
const co = goi(dau.map((d) => d.replace("YOUR_API_KEY", KHOA)));
if (co.ma !== 200 || !Array.isArray(co.than?.data)) khongDat(`bắt đầu nhanh: ${co.ma}`);
console.log(`ĐẠT bắt đầu nhanh: ${co.ma}`);
// Tập khoá đệ quy: đối tượng → "a.b", mảng → "a[]" (hợp khoá mọi phần tử).
const khoa = (v, p = "", ra = new Set()) => {
  if (Array.isArray(v)) { for (const x of v) khoa(x, `${p}[]`, ra); }
  else if (v && typeof v === "object") { for (const [k, x] of Object.entries(v)) { const q = p ? `${p}.${k}` : k; ra.add(q); khoa(x, q, ra); } }
  return ra;
};
const mau = /<pre data-sample="first-call"><code>([\s\S]*?)<\/code><\/pre>/.exec(html);
if (!mau) khongDat("kết quả mẫu: trang không có khối data-sample=\"first-call\"");
let mauJson;
try { mauJson = JSON.parse(boThoat(mau[1])); } catch { khongDat("kết quả mẫu: không đọc được JSON"); }
const that = khoa(co.than);
const kMau = [...khoa(mauJson)];
for (const k of kMau) if (!that.has(k)) khongDat(`kết quả mẫu: khoá ${k} không có trong thân thật`);
console.log(`ĐẠT kết quả mẫu: ${kMau.length} khoá`);
const khong = goi(dau.filter((d) => !d.includes("YOUR_API_KEY")));
if (khong.ma !== 401 || khong.than?.error?.code !== "UNAUTHORIZED") khongDat(`không khoá: ${khong.ma}`);
console.log(`ĐẠT không khoá: ${khong.ma}`);
JS

set +e
docker run --rm --network "container:$N" -v "$ROOT:$ROOT:ro" \
  -e ROOT="$ROOT" -e PB29_JS="$PB29_JS" \
  -e DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5432/oneinvest" \
  node:24 sh -c "$TRONG"
MA=$?
set -e
exit "$MA"
