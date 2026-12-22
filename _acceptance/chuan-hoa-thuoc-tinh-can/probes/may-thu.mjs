// may-thu.mjs — E9 (AC-8), chạy trong may-thu.sh trên BẢN CHÉP DB máy thu (tên oneinvest_suite_*): đối chiếu, --ghi, --ghi lần hai, --rut, so từng
// bước với dem-doc-lap.sql (SQL viết riêng, không gọi thư viện của hàng). Gom mọi lỗi rồi mới thoát 1. Không in mã căn, tên nguồn, tên snapshot.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const pg = createRequire(new URL("../../../pipeline/package.json", import.meta.url))("pg");

const URL_DB = process.env.DATABASE_URL ?? "";
const DB = URL_DB.split("?")[0].split("/").pop();
if (!/^oneinvest_suite_/.test(DB)) { console.error(`may-thu: chỉ chạy trên bản chép oneinvest_suite_*, có «${DB}»`); process.exit(2); }
const SAN = 650;
// Trần = 105% số ô đếm trên DB máy thu 22/12 (bang-phu-ca.md §6: 85 · 85 · 26 · 527), làm tròn xuống; trường bằng 0 giữ 0
const TRAN = { living_area: 89, building_area_total: 0, lot_size_area: 89, direction_faces: 27, property_type: 0, bedrooms: 553, bathrooms: 0 };
const loi = [];
const kiem = (dung, chu) => { console.log(`${dung ? "ok" : "ĐỎ"} ${chu}`); if (!dung) loi.push(chu); };
const LENH = new URL("../../../pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs", import.meta.url).pathname;
// lệnh của hàng chạy với môi trường tối thiểu, HOME trỏ chỗ không có: không khoá cloud nào tới được nó
const MT = { PATH: process.env.PATH, DATABASE_URL: URL_DB, HOME: "/khong-co", ...(process.env.TZ ? { TZ: process.env.TZ } : {}) };
const lenh = (...a) => { const ra = execFileSync("node", [LENH, ...a, "--json"], { env: MT, encoding: "utf8", maxBuffer: 1 << 26 }).trim().split("\n"); return { json: JSON.parse(ra.pop()), chu: ra.join("\n") }; };
const demDocLap = () => {
  const ra = execFileSync("docker", ["exec", "-i", "-e", "PGPASSWORD=oneinvest", process.env.DB_THU_CONTAINER ?? "one-invest-db", "psql", "-U", "oneinvest", "-h", "localhost", "-At",
    "-d", DB, "-v", "ON_ERROR_STOP=1", "-v", "nguong=0.9", "-v", "mau=30", "-v", "lech=0.5", "-f", "-"], { input: readFileSync(new URL("dem-doc-lap.sql", import.meta.url)), encoding: "utf8", maxBuffer: 1 << 26 });
  return ra.split("\n").map((l) => l.trim().split(" | ")).filter((x) => x[0] === "O").map(([, can, du_an, field, phan, n]) => ({ can, du_an, field, phan, n: Number(n) }));
};
const c = new pg.Client({ connectionString: URL_DB });
await c.connect();
const q = async (s, p) => (await c.query(s, p)).rows;
const bamView = async () => (await q(`SELECT md5(coalesce(string_agg(v::text, ',' ORDER BY unit_key), '')) AS b FROM v_unit_thuoc_tinh v`))[0].b;
const bamS16 = async () => (await q(`SELECT md5(coalesce(string_agg(o.unit_key || '|' || o.truong || '|' || (to_jsonb(v) ->> o.truong), ',' ORDER BY o.unit_key, o.truong), '')) AS b FROM o_s16 o LEFT JOIN v_unit_thuoc_tinh v USING (unit_key)`))[0].b;
const giay = (t) => ((Date.now() - t) / 1000).toFixed(1);

const COT = ["living_area", "building_area_total", "lot_size_area", "direction_faces", "property_sub_type", "bedrooms_total", "bathrooms_total_integer"];
await q(`CREATE TEMP TABLE o_s16 AS SELECT v.unit_key, k.key AS truong FROM v_unit_thuoc_tinh v CROSS JOIN LATERAL jsonb_each_text(to_jsonb(v)) k
          WHERE k.key = ANY($1) AND k.value IS NOT NULL AND k.value NOT IN ('[]', '{}') AND v.nguon <@ ARRAY['S16']`, [COT]);
await q(`ANALYZE o_s16`);
const co = (await q(`SELECT (SELECT count(*) FROM o_s16)::int AS o, (SELECT count(*) FROM (SELECT unit_key FROM o_s16 GROUP BY 1 HAVING count(*) < 5) x)::int AS mot_phan,
  (SELECT count(*) FROM field_assertions WHERE rule_id LIKE 'ttc-%' AND retracted_at IS NULL)::int AS cu`))[0];
console.log(`trước khi ghi: ${co.o} ô S16 có số, ${co.mot_phan} căn chỉ có một phần số (dưới 5 trường), ${co.cu} phát biểu ttc- đang sống`);
const coHet = (await q(`SELECT array_agg(DISTINCT column_name::text) AS a FROM information_schema.columns WHERE table_name = 'v_unit_thuoc_tinh'`))[0].a;
kiem(COT.every((x) => coHet.includes(x)), "view có đủ bảy cột thuộc tính");
kiem(co.o > 100_000 && co.mot_phan > 0, "tập ô S16 đủ lớn và có căn chỉ có một phần số");
const viewTruoc = await bamView(), s16Truoc = await bamS16();

// Bản chiếu lên cloud (AC-7): chụp cùng câu ở ba mốc — thân 173 (trước 181), sau 181, sau --ghi. Áp 181 trên chính bản chép; máy thu chỉ áp theo ap.md.
let t = Date.now();
const MIG = (ten) => readFileSync(new URL(`../../../db/migrations/${ten}`, import.meta.url), "utf8");
const than173 = (view, ten) => { const m = MIG("173_danh_ba_len_cloud.sql"); const i = m.indexOf(`CREATE OR REPLACE VIEW ${view} AS`); return m.slice(i, m.indexOf("\n;\n", i)).replace(`VIEW ${view} AS`, `VIEW ${ten} AS`); };
const boLoc = async () => { await c.query(than173("v_toa_l4", "v_toa_l4")); await c.query(than173("registry_units", "v_chieu_units")); };
const chup = async (ten) => {
  await c.query(`CREATE TEMP TABLE ${ten} AS SELECT 'can' AS bang, v::text AS d FROM v_chieu_units v UNION ALL SELECT 'toa', b::text FROM registry_buildings b`);
  return (await q(`SELECT count(*) FILTER (WHERE bang = 'can')::int AS can, count(*) FILTER (WHERE bang = 'toa')::int AS toa FROM ${ten}`))[0];
};
const thua = async (x, y) => (await q(`SELECT count(*)::int AS n FROM (TABLE ${x} EXCEPT ALL TABLE ${y}) z`))[0].n;
const lechChieu = async (x, y) => (await thua(x, y)) + (await thua(y, x));
if (co.cu === 0) await boLoc();
const c1 = await chup("chieu_truoc_181"); console.log(`chụp bản chiếu ${giay(t)} s: ${c1.can} căn, ${c1.toa} toà`);
if (co.cu === 0) {
  let tuChoi = 0; try { lenh("--ghi"); } catch (e) { tuChoi = e.status; }
  kiem(tuChoi === 2, "chưa áp 181 thì --ghi từ chối (thoát 2)");
}
await c.query(MIG("181_ban_chieu_bo_so_bu.sql"));
await chup("chieu_sau_181");
const l1 = co.cu === 0 ? await lechChieu("chieu_truoc_181", "chieu_sau_181") : 0;
kiem(c1.can > 50_000 && c1.toa > 0 && l1 === 0, `bản chiếu trước và sau migration 181 khi chưa có số bù: ${l1} dòng lệch`);

t = Date.now();
const dl = demDocLap();
console.log(`dem-doc-lap.sql ${giay(t)} s`); t = Date.now();
const kho = lenh();
console.log(kho.chu); console.log(`đối chiếu ${giay(t)} s`);
kiem((await bamView()) === viewTruoc, "đối chiếu không ghi gì");
t = Date.now(); const g1 = lenh("--ghi").json; console.log(`--ghi ${giay(t)} s: thêm ${g1.da_ghi.them}, rút ${g1.da_ghi.rut}`);

// Số căn bù trong DB, theo dự án × trường, so với SQL viết riêng
const db = await q(`SELECT regexp_replace(split_part(a.value, '/', 1), '^[a-z0-9]+-', '') AS du_an, f.field, f.evidence ->> 'nguon' AS nguon, count(DISTINCT f.subject_key)::int AS n
    FROM field_assertions f JOIN registry_aliases a ON a.object_key = f.subject_key AND a.source = 'S16' AND a.kind = 'ma_nguon' AND a.retired_at IS NULL
   WHERE f.rule_id LIKE 'ttc-%' AND f.retracted_at IS NULL GROUP BY 1, 2, 3 ORDER BY 1, 2, 3`);
console.log("ĐÃ GHI: dự án | trường | nguồn | số căn"); for (const x of db) console.log(`  ${x.du_an} | ${x.field} | ${x.nguon} | ${x.n}`);
const gop = (ds) => { const m = {}; for (const x of ds) m[`${x.du_an}.${x.field}`] = (m[`${x.du_an}.${x.field}`] ?? 0) + x.n; return m; };
const a = gop(db), b = gop(dl.filter((x) => x.can === "CO-CAN" && x.phan === "dat"));
for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) kiem(a[k] === b[k], `${k}: DB ${a[k] ?? 0}, SQL độc lập ${b[k] ?? 0}`);
const cho = dl.filter((x) => x.can === "CHUA-CO-CAN" && x.phan === "dat").reduce((s, x) => s + x.n, 0);
kiem(kho.json.cho_can.tong === cho, `ô chờ căn: lệnh ${kho.json.cho_can.tong}, SQL độc lập ${cho}`);
const theoTruong = {}; for (const x of db) theoTruong[x.field] = (theoTruong[x.field] ?? 0) + x.n;
for (const f of new Set([...Object.keys(kho.json.bu.truong), ...Object.keys(theoTruong)])) {
  if (TRAN[f] === undefined) { kiem(false, `trường ${f} không có trần`); continue; }
  const tran = TRAN[f];
  kiem((theoTruong[f] ?? 0) <= tran, `${f}: ${theoTruong[f] ?? 0} căn, trần ${tran}`);
}
const tong = Object.values(theoTruong).reduce((s, n) => s + n, 0);
kiem(tong >= SAN, `tổng ${tong} ô, sàn ${SAN}${tong < SAN ? ` — dưới sàn, theo dự án ${JSON.stringify(a)}` : ""}`);

// Giá trị đã ghi có thật trong lần thu mới nhất của bảng nạp, đúng cột khai ở evidence (diện tích, phòng ngủ)
const soGiaTri = async () => (await q(`WITH kh AS (
    SELECT f.field, f.value, f.evidence ->> 'truong_nguon' AS cot, f.evidence ->> 'nguon' AS nguon, f.observed_at,
           btrim(regexp_replace(translate(upper(split_part(a.value, '/', 2)), 'Đ', 'D'), '[^A-Z0-9]+', '-', 'g'), '-') AS k
      FROM field_assertions f JOIN registry_aliases a ON a.object_key = f.subject_key AND a.source = 'S16' AND a.kind = 'ma_nguon' AND a.retired_at IS NULL
     WHERE f.rule_id LIKE 'ttc-%' AND f.retracted_at IS NULL AND f.field IN ('living_area', 'building_area_total', 'lot_size_area', 'bedrooms')),
  r AS MATERIALIZED (
    SELECT 'S08' AS nguon, btrim(regexp_replace(translate(upper(product_code), 'Đ', 'D'), '[^A-Z0-9]+', '-', 'g'), '-') AS k, coalesce(fetched_at, captured_at) AS luc, payload || (to_jsonb(s) - 'payload') AS j FROM stg_s08_inventory s
    UNION ALL SELECT 'S10', btrim(regexp_replace(translate(upper(unit_number), 'Đ', 'D'), '[^A-Z0-9]+', '-', 'g'), '-'), captured_at, to_jsonb(s) FROM stg_s10_stock s)
  SELECT kh.field, count(*)::int AS n, count(*) FILTER (WHERE EXISTS (SELECT 1 FROM r WHERE r.nguon = kh.nguon AND r.k = kh.k AND r.luc = kh.observed_at
      AND (r.j ->> kh.cot) ~ '^[0-9.]+$' AND (r.j ->> kh.cot)::numeric = kh.value::numeric))::int AS dung FROM kh GROUP BY 1 ORDER BY 1`));
const saiGiaTri = (ds) => ds.filter((x) => x.n !== x.dung).map((x) => `${x.field} ${x.dung}/${x.n}`);
const gt = await soGiaTri();
kiem(gt.length > 0 && !saiGiaTri(gt).length, `giá trị đã ghi có trong bảng nạp: ${gt.map((x) => `${x.field} ${x.dung}/${x.n}`).join(", ")}`);
await c.query("BEGIN");
await q(`UPDATE stg_s08_inventory s SET land_area = land_area + 7 WHERE (product_code, coalesce(fetched_at, captured_at)) IN (
    SELECT split_part(a.value, '/', 2), f.observed_at FROM field_assertions f JOIN registry_aliases a ON a.object_key = f.subject_key AND a.source = 'S16' AND a.kind = 'ma_nguon'
     WHERE f.rule_id = 'ttc-s08' AND f.field = 'lot_size_area' AND f.retracted_at IS NULL ORDER BY f.id LIMIT 1)`);
const hong = saiGiaTri(await soGiaTri());
await c.query("ROLLBACK");
kiem(hong.length === 1 && hong[0].startsWith("lot_size_area"), `chiều đỏ: đổi một diện tích đất thì phép so đỏ đúng trường (${hong.join(", ") || "không đỏ"})`);

kiem((await bamS16()) === s16Truoc, `băm ${co.o} ô S16 có số không đổi sau khi ghi`);
await c.query("BEGIN");
const ch = (await q(`SELECT o.unit_key FROM o_s16 o WHERE o.truong = 'living_area' AND o.unit_key IN (SELECT unit_key FROM o_s16 GROUP BY 1 HAVING count(*) < 5) ORDER BY 1 LIMIT 1`))[0];
if (ch) {
  await q(`INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, rule_id, evidence, observed_at, changed_by)
           VALUES ('Unit', $1, 'living_area', '1.5', 'fact', 'source_field', 'ttc-s10', '{"nguon":"S10"}', '2099-01-01', 'probe-da77')`, [ch.unit_key]);
}
const doi = (await bamS16()) !== s16Truoc;
await c.query("ROLLBACK");
kiem(Boolean(ch) && doi, "chiều đỏ: dòng S10 lớp fact mới hơn ở ô S16 của căn có một phần số thì băm đổi");

t = Date.now();
await chup("chieu_sau_ghi");
const l2 = await lechChieu("chieu_sau_181", "chieu_sau_ghi");
kiem(l2 === 0, `bản chiếu lên cloud sau --ghi: ${l2} dòng lệch`);
await c.query("BEGIN"); await boLoc(); await chup("chieu_khong_loc");
const l3 = await thua("chieu_khong_loc", "chieu_sau_181");
await c.query("ROLLBACK");
kiem(l3 > 0, `chiều đỏ: bỏ lớp lọc thì ${l3} căn của bản chiếu mang số bù (${giay(t)} s)`);

const g2 = lenh("--ghi").json;
kiem(g2.da_ghi.them === 0 && g2.da_ghi.rut === 0, `--ghi lần hai: thêm ${g2.da_ghi.them}, rút ${g2.da_ghi.rut}`);
const r08 = lenh("--rut", "S08").json.rut, r10 = lenh("--rut", "S10").json.rut;
kiem(r08 + r10 === g1.da_ghi.them + co.cu - g1.da_ghi.rut, `--rut: S08 ${r08}, S10 ${r10}, bằng số dòng đang sống`);
if (co.cu === 0) kiem((await bamView()) === viewTruoc, "sau --rut băm view bằng trước khi ghi");
else console.log("bỏ so băm view: trước lượt đo đã có phát biểu ttc-");
await c.end();
if (loi.length) { console.error(`may-thu: ${loi.length} lỗi\n  ${loi.join("\n  ")}`); process.exit(1); }
console.log(`may-thu: đạt · ${tong} ô bù · ${cho} ô chờ căn`);
