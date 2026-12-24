// may-thu.mjs <sync-cloud.mjs của mã đối chứng> — HT85 E7 (AC-7). Chạy trong cụm dùng một lần, gọi qua may-thu.sh. Chỉ in số đếm, giây, MB, tên bảng.
import { spawn, spawnSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { isDeepStrictEqual } from "node:util";
import * as SC from "../../../pipeline/sync-cloud.mjs";
import { khoaVaBam } from "../../../pipeline/lib/so-bam-cloud.mjs";
import { FILL_CLOUD, MK, nanCloud, q, urlDb } from "../../../pipeline/tests-lib/cum-cloud.mjs";
import { scramVerifier } from "../../../scripts/sync-swap-mat-khau.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MA_MOI = path.resolve(HERE, "../../../pipeline/sync-cloud.mjs");
const pg = createRequire(MA_MOI)("pg");
const MA_NEN = process.argv[2];
const CT = process.env.DB_THU_CONTAINER;
const TRAN_DOC = 75;
const HEAP_MB = 4288; // trần bộ nhớ mặc định của node trên Mac mini (v8.getHeapStatistics, 24/12): cloud-sync.sh gọi node không cờ, nên lượt đo chạy đúng trần ấy
const hong = [];
const ket = (ma, chu) => { console.log(chu); process.exit(ma); };
if (!CT || !MA_NEN) ket(2, "may-thu.mjs: chỉ chạy qua may-thu.sh");
const gio = async (ten, f) => { const t = Date.now(); const r = await f(); console.log(`${ten}: ${((Date.now() - t) / 1000).toFixed(0)} s`); return r; };
const mo = async (db, them = {}) => { const c = new pg.Client({ connectionString: urlDb(db), ...them }); await c.connect(); return c; };

/** Chép bằng ống pg_dump | psql giữa hai container; hỏng một đầu là hỏng. */
function chep(db, coDuLieu) {
  const r = spawnSync("bash", ["-c", `set -o pipefail; docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost --no-owner --no-acl \
    --exclude-extension=pg_cron --exclude-schema=cron ${coDuLieu ? "--exclude-table-data=stg_calendar --exclude-table-data=stg_abnb_nights" : "--schema-only"} oneinvest_may_thu \
    | docker exec -i -e PGPASSWORD=oneinvest "$1" psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 -d "$2" >/dev/null`, "_", CT, db], { encoding: "utf8" });
  if (r.status !== 0) ket(2, `may-thu: chép ${db} hỏng (mã ${r.status}): ${String(r.stderr).split("\n").filter(Boolean).slice(-2).join(" · ").slice(0, 300)}`);
}
const sys = await mo("postgres");
for (const d of ["may_that", "cloud_that"]) await sys.query(`CREATE DATABASE ${d} TEMPLATE template0`);
await gio("chép dữ liệu máy thu", async () => chep("may_that", true));
chep("cloud_that", false);
console.log(`chép xong ${new Date().toISOString()}: từ đây không còn kết nối nào tới oneinvest_may_thu`);
const M = await mo("may_that");
await gio("ANALYZE", () => M.query("ANALYZE"));
const C = await mo("cloud_that");
await C.query("INSERT INTO areas (id, region_type, name, country_code) VALUES ('vn-a', 'ward', 'A', 'VN')");
await nanCloud(C);
await C.query("DROP TABLE public.ref_thu");
// Bản nguồn cũ hơn một migration thì thiếu bảng của nó: vẫn đo hết các bảng đang có, cuối cùng thoát 3 và nêu bảng thiếu.
const coBang = new Set((await C.query("SELECT relname FROM pg_class WHERE relnamespace = 'public'::regnamespace AND relkind = 'r' AND relname = ANY($1)", [FILL_CLOUD])).rows.map((x) => x.relname));
const BANG_CO = FILL_CLOUD.filter((t) => coBang.has(t));
// Khoá chính của các bảng cloud mà máy thu là view, đúng docs/ops/cloud-schema-catchup-*.sql: thiếu khoá thì lượt tráo trọn bảng ấy.
for (const [b, cot] of [["registry_projects", "project_node_id"], ["offer_area_band", "offer_id"], ["registry_buildings", "building_key"], ["offer_registry_link", "offer_id"],
  ["project_public_profiles", "project_node_id"]]) if (coBang.has(b)) await C.query(`ALTER TABLE public.${q(b)} ADD PRIMARY KEY (${q(cot)})`);
await C.query(`TRUNCATE ${BANG_CO.map((t) => `public.${q(t)}`).join(", ")} CASCADE`);
await C.query(`ALTER ROLE sync_swap PASSWORD '${scramVerifier(MK)}'`);
// Bản chép có thể mang sổ băm của lượt thật: bỏ, cloud thử trống nên sổ phải dựng lại từ đầu. Gỡ trigger lịch sử khi đổi dữ liệu thử.
await M.query("TRUNCATE cloud_sync_ledger, cloud_sync_ledger_meta");
await M.query("SET session_replication_role = replica");

const u = new URL(process.env.DATABASE_URL);
const luot = (tep, kieu) => new Promise((ok) => {
  let ra = "", loi = "";
  const doi = { may: urlDb("may_that"), cloud: urlDb("cloud_that"), kieu, gio: "2026-12-24T03:00:00Z", swap: { host: u.hostname, port: Number(u.port), user: "sync_swap", password: MK, database: "cloud_that" } };
  const p = spawn(process.execPath, [`--max-old-space-size=${HEAP_MB}`, path.join(HERE, "may-thu-luot.mjs"), tep, JSON.stringify(doi)], { env: { PATH: process.env.PATH, HOME: "/khong-co" } });
  p.stdout.on("data", (d) => (ra += d));
  p.stderr.on("data", (d) => (loi += d));
  p.on("close", (code) => {
    const dong = ra.trim().split("\n").at(-1);
    try { ok(JSON.parse(dong)); } catch { ket(1, `lượt chết (mã ${code}): ${loi.split("\n").filter(Boolean).slice(0, 3).join(" · ").slice(0, 400)}`); }
  });
});
const inLuot = (ten, r) => {
  console.log(`${ten}: mã ${r.ma} · ${r.kieu} · ${r.giay.toFixed(1)} s · đỉnh bộ nhớ ${r.rssMB} MB · gửi ${r.gui} · xoá ${r.xoa} · tải máy ${os.loadavg().map((x) => x.toFixed(1)).join(" ")} trên ${os.cpus().length} nhân`);
  console.log(`  pha: ${Object.entries(r.timings ?? {}).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(" · ")}`);
  const g = Object.entries(r.soGui ?? {}).filter(([, n]) => n);
  if (g.length && g.length < 12) console.log(`  gửi theo bảng: ${g.map(([b, n]) => `${b} ${n}`).join(" · ")}`);
  for (const d of r.dau) console.log(`  ${d.trim()}`);
  if (r.ma !== 0) hong.push(`${ten}: lượt hỏng`);
};

const KHOA_CLOUD = {};
for (const x of (await C.query(`SELECT c.relname t, a.attname c FROM pg_index i JOIN pg_class c ON c.oid = i.indrelid JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum = ANY (i.indkey)
  WHERE i.indisprimary AND c.relnamespace = 'public'::regnamespace AND c.relname = ANY ($1) ORDER BY 1, array_position(i.indkey::int2[], a.attnum)`, [BANG_CO])).rows) (KHOA_CLOUD[x.t] ??= []).push(x.c);

// Cột hình học đi lên bằng hex EWKB (selectList: ::text), nên cloud cũng phải đọc như vậy, không phải GeoJSON mà row_to_json tự đổi.
const HINH = new Set((await C.query("SELECT table_name || '.' || column_name k FROM information_schema.columns WHERE table_schema = 'public' AND udt_name IN ('geometry', 'geography')")).rows.map((x) => x.k));
const cotCloud = (b, k) => (HINH.has(`${b}.${k}`) ? `${q(k)}::text AS ${q(k)}` : q(k));

/** So từng bảng theo dòng: dòng lượt khô sẽ gửi (đọc từ máy thu, đã che tên nguồn) với dòng cloud. Khác chữ mà cùng giá trị JSON (4.70 và 4.7)
 *  thì đếm riêng, không tính là lệch. Trả danh sách bảng lệch kèm tên cột, không kèm giá trị. */
async function soHaiPhia() {
  const L = await mo("may_that", { types: SC.localTypes });
  const r = await SC.syncOnce({ local: L, exec: SC.execKho, log: () => {}, kho: true, kieu: "tron", so: { trangThai: "rong", bang: new Map() }, env: {} });
  await L.end();
  const lech = [];
  let cachViet = 0;
  for (const [b, n] of Object.entries(r.counts)) {
    const { rows: [{ c }] } = await C.query(`SELECT count(*)::int c FROM public.${q(b)}`);
    if (c !== n) lech.push(`${b}: ${c} dòng, máy thu ${n}`);
    const khoa = KHOA_CLOUD[b];
    if (!khoa) { lech.push(`${b}: cloud thử không có khoá chính`); continue; }
    const boCot = SC.COT_GIO_CHUNG[b] ?? [];
    const may = new Map(r.data.get(b).map((j) => { const x = khoaVaBam(j, khoa, boCot); return [x.pk, { h: x.h, j }]; }));
    let khac = 0;
    const cot = new Set();
    for (const { j } of (await C.query(`SELECT row_to_json(x)::text j FROM (SELECT ${r.columns[b].map((k) => cotCloud(b, k)).join(", ")} FROM public.${q(b)}) x`)).rows) {
      const { pk, h } = khoaVaBam(j, khoa, boCot);
      const m = may.get(pk);
      if (m?.h === h) continue;
      const [x, y] = [JSON.parse(j), m ? JSON.parse(m.j) : null];
      const cotKhac = y ? r.columns[b].filter((k) => !boCot.includes(k) && !isDeepStrictEqual(x[k], y[k])) : ["(khoá không có ở máy thu)"];
      if (!cotKhac.length) { cachViet++; continue; }
      khac++;
      for (const k of cotKhac) cot.add(k);
    }
    if (khac) lech.push(`${b}: ${khac} dòng khác nội dung (${[...cot].join(", ")})`);
  }
  return { lech, cachViet };
}
const kiemHaiPhia = async (ten) => {
  const { lech, cachViet } = await soHaiPhia();
  console.log(`  hai phía sau ${ten}: ${lech.length ? `LỆCH ${lech.join(" · ")}` : "bằng nhau"}${cachViet ? ` (${cachViet} dòng chỉ khác cách viết số)` : ""}`);
  if (lech.length) hong.push(`${ten}: hai phía lệch`);
};

// Đỉnh bộ nhớ của lượt trọn, mã đối chứng trước, rồi mã mới, cùng dữ liệu, cùng cloud trống.
const nen = await luot(MA_NEN, "tron");
inLuot("trọn, mã đối chứng", nen);
await C.query(`TRUNCATE ${BANG_CO.map((t) => `public.${q(t)}`).join(", ")}, sync_stage.swaps, sync_stage.rows CASCADE`);
await M.query("TRUNCATE cloud_sync_ledger, cloud_sync_ledger_meta");
const tron = await luot(MA_MOI, "tang-dan");
inLuot("1 trọn", tron);
const phai = SC.FILL.filter((t) => !SC.BANG_NGUOI.includes(t)).map(SC.RENAME);
const thieu = phai.filter((b) => !(b in (tron.counts ?? {})));
console.log(`  ${phai.length - thieu.length} trên ${phai.length} bảng, ${Object.values(tron.counts).reduce((a, b) => a + b, 0)} dòng`);
if (tron.kieu !== "tron") hong.push("lượt 1 phải chép trọn");
if (tron.rssMB > nen.rssMB * 1.1) hong.push(`bộ nhớ lượt trọn ${tron.rssMB} MB, quá 110 % của ${nen.rssMB} MB`);
await kiemHaiPhia("lượt 1");

const khong = await luot(MA_MOI, "tang-dan");
inLuot("2 không đổi gì", khong);
const doc = ["read", "so", "che", "scan"].reduce((a, k) => a + (khong.timings?.[k] ?? 0), 0);
console.log(`  đọc, nạp sổ, so băm, che, soát tên: ${doc.toFixed(1)} s (trần ${TRAN_DOC})`);
if (khong.kieu !== "tang-dan" || khong.gui + khong.xoa !== 0) hong.push(`lượt 2 gửi ${khong.gui}, xoá ${khong.xoa}`);
if (!(doc <= TRAN_DOC)) hong.push(`phần đọc tới so băm ${doc.toFixed(1)} s, quá ${TRAN_DOC} s`);
await kiemHaiPhia("lượt 2");

// Đổi đúng số dòng: một phần tin rao (không cột nào phía sau đọc), phần còn lại là đêm.
let lan = 0;
for (const [ten, tin, tatCa] of [["3 đổi khoảng 10.000 dòng", 5000, 10000], ["4 đổi khoảng 130.000 dòng", 20000, 130000], ["5 đổi 200.000 dòng", 20000, 200000]]) {
  lan++;
  const a = await M.query("UPDATE sale_offer_records SET stories = $2 WHERE offer_id IN (SELECT offer_id FROM sale_offers ORDER BY offer_id LIMIT $1)", [tin, 80 + lan]);
  const b = await M.query(`UPDATE nights n SET available = NOT coalesce(n.available, false) FROM (SELECT listing_id, night FROM nights WHERE listing_id IN (SELECT id FROM listings)
    ORDER BY listing_id, night LIMIT $1) x WHERE n.listing_id = x.listing_id AND n.night = x.night`, [tatCa - a.rowCount]);
  if (a.rowCount + b.rowCount !== tatCa) hong.push(`${ten}: chỉ đổi được ${a.rowCount + b.rowCount} dòng`);
  const r = await luot(MA_MOI, "tang-dan");
  inLuot(ten, r);
  if (r.kieu !== "tang-dan") hong.push(`${ten}: không chạy tăng dần`);
  if (Math.abs(r.gui - tatCa) > tatCa * 0.05) hong.push(`${ten}: gửi ${r.gui}`);
  await kiemHaiPhia(`lượt ${ten[0]}`);
}
// Để đọc, không chấm: một listing đổi thì mọi đêm của nó gửi lại (cloud xoá đêm theo listing), nên một ngày thu S01 kéo theo bao nhiêu dòng.
const { rows: [d] } = await M.query(`SELECT count(DISTINCT l.id)::int listing, count(n.listing_id)::int dem FROM listings l LEFT JOIN nights n ON n.listing_id = l.id
  WHERE l.last_seen = (SELECT max(last_seen) FROM listings)`);
console.log(`ngày thu S01 gần nhất: ${d.listing} listing đổi, kéo theo ${d.dem} đêm`);
// Chiều đỏ: sửa một dòng ở cloud thử thì phép so phải nêu đúng bảng ấy.
await C.query("UPDATE public.nights SET available = NOT available WHERE (listing_id, night) IN (SELECT listing_id, night FROM public.nights WHERE available IS NOT NULL LIMIT 1)");
const { lech } = await soHaiPhia();
console.log(`chiều đỏ, sửa một dòng ở cloud thử: ${lech.join(" · ") || "phép so KHÔNG thấy"}`);
if (lech.length !== 1 || !/^nights: 1 dòng khác/.test(lech[0])) hong.push("phép so hai phía không thấy dòng bị sửa");
for (const c of [M, C, sys]) await c.end();
for (const h of hong) console.log(`ĐỎ ${h}`);
console.log("mạng và cloud thật: chưa đo");
if (!hong.length && thieu.length) ket(3, `thiếu ${thieu.length} trên ${phai.length} bảng của lượt thật: ${thieu.join(", ")}`);
process.exit(hong.length ? 1 : 0);
