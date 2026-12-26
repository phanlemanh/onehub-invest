// do-truoc.mjs — DA80, phép đo TRƯỚC khi chốt phạm vi: phát lại các lần thu S08 theo ba luật đọc, và số giây của ô «Chưa vào danh bạ».
// Chỉ đọc (giao dịch READ ONLY) trên bản chép DB máy thu ở M5. Máy thu thì thoát 2: bài này không chạy trên Mac mini, kể cả khi khe phụ hỏng.
//   A dòng của lần thu mới nhất của từng dự án (lệnh hôm nay) · B dòng mới nhất của từng mã · C số mới nhất của từng ô (ô trống giữ số cũ)
// Chỉ in số đếm và tên ngắn dự án; không in mã căn, tên lần thu, tên nguồn.
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const GOC = resolve(import.meta.dirname, "../../..");
const vai = join(homedir(), ".config/onehub/hai-may.env");
if (!existsSync(vai) || !/^VAI=.?may-phat-trien/m.test(readFileSync(vai, "utf8"))) { console.error("do-truoc: chỉ chạy trên M5 (VAI=may-phat-trien)"); process.exit(2); }
const pg = createRequire(join(GOC, "pipeline/package.json"))("pg");
const DB = "postgres://oneinvest:oneinvest@localhost:5433/oneinvest_may_thu";

// Bản sao tạm của lệnh, chỗ đọc nguồn thay bằng hàm của bài đo; mọi phần còn lại là mã đang chạy.
const TAM = mkdtempSync(join(tmpdir(), "da80-"));
process.on("exit", () => rmSync(TAM, { recursive: true, force: true }));
cpSync(join(GOC, "pipeline/lib"), join(TAM, "lib"), { recursive: true });
symlinkSync(join(GOC, "pipeline/node_modules"), join(TAM, "node_modules"));
const goc = readFileSync(join(GOC, "pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs"), "utf8");
const CHO = "const dong = await docNguon(c, nguon, noi);";
if (goc.split(CHO).length !== 2) throw new Error("do-truoc: lệnh đổi khuôn, không thay được chỗ đọc nguồn");
cpSync(join(GOC, "pipeline/package.json"), join(TAM, "package.json"));
const TEP = join(TAM, "scripts-ttnk.mjs");
writeFileSync(TEP, goc.replace(CHO, "const dong = await globalThis.__DOC(c, nguon, noi);").replaceAll('"../lib/', '"./lib/'));
const { tinh } = await import(pathToFileURL(TEP).href);
const c = new pg.Client({ connectionString: DB }); await c.connect();
await c.query("BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY");
const COT = ["project_type","land_area","construction_area","base_direction_name","number_of_room","number_of_wc","carpet_area","built_up_area"];
await c.query("SET LOCAL statement_timeout = '180s'");
const { rows: tat } = await c.query(`SELECT project_id, snapshot_id AS snap, coalesce(fetched_at,captured_at) AS luc, upper(btrim(product_code)) AS mm, product_code, project_type, land_area, construction_area,
  base_direction_name, number_of_room, number_of_wc, payload->>'carpet_area' AS carpet_area, payload->>'built_up_area' AS built_up_area FROM stg_s08_inventory`);
const lucSnap = new Map(); for (const r of tat) { const l = lucSnap.get(r.snap); if (!l || r.luc > l) lucSnap.set(r.snap, r.luc); }
const lan = [...lucSnap].sort((a, b) => a[1] - b[1]).map(([s]) => s); const thu = new Map(lan.map((s, i) => [s, i])); const ngay = (i) => lucSnap.get(lan[i]).toISOString().slice(0, 10);
const co = (v) => v !== null && v !== undefined && String(v).trim() !== "" && !(Number(v) === 0);
const gom = (ds, k) => { const m = new Map(); for (const r of ds) { const x = k(r); if (!m.has(x)) m.set(x, []); m.get(x).push(r); } return m; };
let noiS08 = new Map(); // luật và lần thu đang phát lại nằm trên chính kết nối (c.che, c.T), nên ba luật chạy song song được
globalThis.__DOC = async (ket, nguon, noi) => {
  const CHE = ket.che, T = ket.T;
  if (nguon !== "S08") return new Map();
  noiS08 = noi;
  let ds = tat.filter((r) => thu.get(r.snap) <= T && noi.has(r.project_id)), ra = [];
  if (CHE === "A") for (const v of gom(ds, (r) => r.project_id).values()) { const m = Math.max(...v.map((r) => thu.get(r.snap))); ra.push(...v.filter((r) => thu.get(r.snap) === m)); }
  else for (const v of gom(ds, (r) => r.project_id + "|" + r.mm).values()) {
    const m = Math.max(...v.map((r) => thu.get(r.snap)));
    if (CHE === "B") { ra.push(...v.filter((r) => thu.get(r.snap) === m)); continue; }
    const moi = {}; for (const k of COT) { const w = v.filter((r) => co(r[k])); moi[k] = w.length ? Math.max(...w.map((r) => thu.get(r.snap))) : -1; }
    for (const r of v) { const x = { ...r }; let g = 0; for (const k of COT) if (thu.get(r.snap) !== moi[k]) x[k] = null; else g++; if (g || thu.get(r.snap) === m) ra.push(x); }
  }
  const kq = new Map(); for (const r of ra) { const d = noi.get(r.project_id); if (!kq.has(d)) kq.set(d, []); kq.get(d).push(r); } return kq;
};
const cuoi = {};
const ngan = (d) => d.replace(/^[a-z0-9]+-/i, "");
async function phatLai(che, c) {
  c.che = che; const ra = []; const in_ = (...x) => ra.push(x.join(" ")); let cu = null, T; in_(`== luat ${che}: lan | o | them | rut mat | rut doi gia tri | nhom doi phan`); let ph = null;
  for (T = 0; T < lan.length; T++) {
    c.T = T; const kq = await tinh(c); 
    const o = new Map(kq.o.filter((x) => x.unit_key && x.phan === "dat").map((x) => [x.unit_key + "|" + x.field, [ngan(x.du_an), x.field, String([x.chon.gt].flat()), x.chon.dong.luc]]));
    const p = new Map(kq.nhom.filter((x) => x.n >= 20).map((x) => [`${ngan(x.du_an)}/${x.cao ? "cao" : "thap"}/${x.field}`, [x.phan, x.k, x.n]]));
    let them = 0, mat = 0, doi = 0; if (cu) { for (const [k, v] of o) if (!cu.has(k)) them++; else if (cu.get(k)[2] !== v[2]) doi++; for (const k of cu.keys()) if (!o.has(k)) mat++; }
    const lat = ph ? [...p].filter(([k, v]) => ph.has(k) && ph.get(k)[0] !== v[0]).map(([k, v]) => `${k} ${ph.get(k)[0]}→${v[0]} ${v[1]}/${v[2]}`) : [];
    in_(`${ngay(T)} | ${o.size} | ${cu ? them : "-"} | ${cu ? mat : "-"} | ${cu ? doi : "-"} | ${lat.join("; ")}`);
    if (T === lan.length - 1) {
      cuoi[che] = o;
      const m = new Map(); for (const v of o.values()) { const k = `${v[0]} ${v[1]}`; m.set(k, (m.get(k) ?? 0) + 1); } in_("  o:", JSON.stringify([...m]));
      const tu = new Map(); for (const v of o.values()) { const k = v[3].toISOString().slice(0, 10); tu.set(k, (tu.get(k) ?? 0) + 1); } in_("  o theo lan thay cuoi:", JSON.stringify([...tu].sort()));
      in_("  nhom:", [...p].map(([k, v]) => `${k} ${v[1]}/${v[2]} ${v[0]}`).join("; "));
      const cho = new Map(); for (const x of kq.o) if (x.unit_key && x.phan === "duoi-nguong") { const k = `${ngan(x.du_an)} ${x.field}`; cho.set(k, (cho.get(k) ?? 0) + 1); } in_("  o duoi nguong:", JSON.stringify([...cho]));
    }
    cu = o; ph = p;
  }
  return ra;
}
const ketQua = await Promise.all(["A", "B", "C"].map(async (che) => {
  const k = new pg.Client({ connectionString: DB }); await k.connect();
  await k.query("BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY"); await k.query("SET LOCAL statement_timeout = '180s'");
  try { return await phatLai(che, k); } finally { await k.query("ROLLBACK").catch(() => {}); await k.end(); }
}));
for (const ra of ketQua) console.log(ra.join("\n"));
for (const che of ["B", "C"]) {
  let t = 0, m = 0, d = 0; for (const [k, v] of cuoi[che]) if (!cuoi.A.has(k)) t++; else if (cuoi.A.get(k)[2] !== v[2]) d++;
  for (const k of cuoi.A.keys()) if (!cuoi[che].has(k)) m++;
  console.log(`chạy lại theo luật ${che} sau lượt ghi theo luật A: thêm ${t}, rút mất ${m}, đổi giá trị ${d}`);
}
console.error(`phát lại xong sau ${Math.round(performance.now() / 1000)} giây`);
// Vòng đời mã và sửa số
const noi = noiS08;
const ma = gom(tat.filter((r) => noi.has(r.project_id)), (r) => r.project_id + "|" + r.mm);
const lanDA = new Map(); for (const r of tat) { if (!lanDA.has(r.project_id)) lanDA.set(r.project_id, new Set()); lanDA.get(r.project_id).add(thu.get(r.snap)); }
let roi = 0, quay = 0, nhieu = 0; const doi = {}; for (const k of COT) doi[k] = { cap: 0, sua: 0, thanhTrong: 0, thanhCo: 0, quayLai: 0 };
const xh = (r, k) => (co(r[k]) ? (typeof r[k] === "number" || /^[0-9.]+$/.test(String(r[k])) ? Number(r[k]) : String(r[k]).trim().toUpperCase()) : null);
for (const v of ma.values()) { const t = gom(v, (r) => thu.get(r.snap)); const l = [...t.keys()].sort((a, b) => a - b); const da = [...lanDA.get(v[0].project_id)].sort((a, b) => a - b);
  if (l.at(-1) < da.at(-1)) roi++; if (da.filter((x) => x > l[0] && x < l.at(-1)).some((x) => !t.has(x))) quay++; if (l.length > 1) nhieu++;
  for (const k of COT) { const day = l.map((i) => xh(t.get(i)[0], k)); for (let i = 1; i < day.length; i++) { const a = day[i - 1], b = day[i]; const d = doi[k]; d.cap++; if (a === b) continue; if (a !== null && b !== null) { d.sua++; if (day.slice(0, i - 1).includes(b)) d.quayLai++; } else if (b === null) d.thanhTrong++; else d.thanhCo++; } } }
console.log("== vong doi ma (du an da noi): ma | thay >1 lan | roi ban moi nhat | roi roi quay lai", ma.size, nhieu, roi, quay); console.log(JSON.stringify(doi));
// Lần thu hụt: dự án có số mã tụt quá nửa so với lần trước, rồi lần sau có lại
let hut = 0, hutLai = 0; for (const [d, s] of lanDA) { if (!noi.has(d)) continue; const l = [...s].sort((a, b) => a - b); const dem = l.map((i) => new Set(tat.filter((r) => r.project_id === d && thu.get(r.snap) === i).map((r) => r.mm)).size); for (let i = 1; i < l.length; i++) if (dem[i - 1] >= 20 && dem[i] < dem[i - 1] / 2) { hut++; if (dem[i + 1] >= dem[i - 1] / 2) hutLai++; } }
console.log("== du an tut qua nua so ma | lan sau co lai", hut, hutLai);
const ts = readFileSync(join(GOC, "app/src/lib/ops/thuoc-tinh-can.ts"), "utf8"); const cu = ts.match(/const SQL_GOP = `([\s\S]*?)`/)[1].replaceAll("\\\\", "\\");
const a = cu.indexOf("snap AS ("), b = cu.indexOf("mo_ho AS MATERIALIZED"); if (a < 0 || b < 0) throw new Error("khuôn");
const moi = cu.slice(0, a) + `khoa AS MATERIALIZED (
  SELECT du_an || '/' || ma AS gia_tri FROM (
    SELECT c.du_an, upper(btrim(c.ma_can)) AS ma, c.toa, dense_rank() OVER (PARTITION BY c.du_an, upper(btrim(c.ma_can)) ORDER BY s.collected_at DESC NULLS LAST, c.snapshot_id DESC) AS r
      FROM stg_s16_can_chi_tiet c JOIN airbnb_snapshots s USING (snapshot_id) WHERE c.du_an IN (SELECT du_an FROM da)) x
   WHERE r = 1 GROUP BY du_an, ma HAVING count(DISTINCT toa) = 1
),
` + cu.slice(b);
console.log("== ô «Chưa vào danh bạ»: dự án | số toà | câu hôm nay, câu theo từng mã, dự án trên 40 toà đo hai lượt");
const { rows: toa } = await c.query(`SELECT split_part(a.value,'/',1) d, array_agg(DISTINCT a.object_key) k FROM registry_aliases a WHERE a.source='S16' AND a.kind='ma_nguon' AND a.retired_at IS NULL AND a.object_key LIKE 'bld\\_%' GROUP BY 1 ORDER BY 1`);
for (const t of toa) { const ra = [t.d.replace(/^[a-z0-9]+-/i, ""), t.k.length];
  for (const [n, q] of [["cu", cu], ["moi", moi], ...(t.k.length > 40 ? [["cu", cu], ["moi", moi]] : [])]) { const x = Date.now(); const { rows } = await c.query(q, [t.k]); ra.push(`${n}=${rows[0].chua_vao_danh_ba} (${((Date.now() - x) / 1000).toFixed(1)}s, ${rows.length} dong, co_tt ${rows[0].co_thuoc_tinh})`); }
  console.log(ra.join(" | ")); }
console.log("== đếm độc lập (dem-doc-lap.sql)");
for (const q of readFileSync(join(import.meta.dirname, "dem-doc-lap.sql"), "utf8").split(/;\s*\n/).map((x) => x.replace(/^\s*(--.*\n)+/, "").trim()).filter((x) => /^WITH/.test(x))) for (const r of (await c.query({ text: q, rowMode: "array" })).rows) console.log("  " + r.join(" | "));
await c.query("ROLLBACK"); await c.end();
