#!/usr/bin/env node
// may-thu.mjs — NG1 E5 (AC-5) trên bản chép do may-thu.sh dựng (DATABASE_URL trỏ bản chép oneinvest_suite_*).
//   ap       → chỉ áp migration qua apGanTin, in thời gian (bước đầu của ca-tap).
//   mot-tin  → áp + đo: thời gian áp và lần làm tươi đầu (≤ 60 s); bảng = view; câu postAndRegistryNames rút NGUYÊN VĂN từ
//              app/src/lib/offers-public.ts lúc chạy, chạy trên bảng cho mẫu ≥ 1.000 tin (mọi tin có building_key + ngẫu nhiên hạt
//              giống 20261204), max < 300 ms, in p50/p95/max; tên toà/phân khu trùng câu đổi sang v_offer_registry_link (0 lệch);
//              đọc trọn hai đường; do-gan-tin-cloud.mjs --chi-may-thu --doi-chieu thoát 0.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const GOC = fileURLToPath(new URL("../../../", import.meta.url));
const TRAN_MS = 300, TRAN_LAM_TUOI_S = 60, MAU_TOI_THIEU = 1000, HAT = 20261204;

/** Rút câu đọc nơi gắn của postAndRegistryNames (chuỗi template chứa `FROM offer_registry_link l`). */
export function rutCau(ts) {
  const than = /async function postAndRegistryNames[\s\S]*?\n}\n/.exec(ts)?.[0] ?? "";
  const cau = [...than.matchAll(/`([^`]*)`/g)].map((m) => m[1]).find((s) => /FROM offer_registry_link l\b/.test(s));
  if (!cau) throw new Error("không rút được câu offer_registry_link trong postAndRegistryNames");
  return cau;
}
const cauTapHop = (cau) => cau.replace(/SELECT /, "SELECT l.offer_id, ").replace(/WHERE l\.offer_id = \$1/, "WHERE l.offer_id = ANY ($1)");
const doiSangView = (cau) => cau.replace(/FROM offer_registry_link l\b/, "FROM v_offer_registry_link l");

function tronHat(ds, hat) { // mulberry32 trên danh sách đã sắp
  let a = hat >>> 0;
  const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const x = [...ds];
  for (let i = x.length - 1; i > 0; i -= 1) { const j = Math.floor(r() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; }
  return x;
}
const phanVi = (xs, p) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };

async function main(cheDo) {
  const pg = createRequire(GOC + "pipeline/package.json")("pg");
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  const loi = [];
  try {
    const { rows: [{ db }] } = await c.query("SELECT current_database() AS db");
    if (!/^oneinvest_suite_[a-z0-9_]+$/.test(db)) throw new Error(`DB đích ${db} không phải bản chép dùng một lần`);
    const { apGanTin } = await import(pathToFileURL(GOC + "pipeline/lib/gan-tin-tinh-san.mjs").href);
    const t0 = performance.now();
    await apGanTin(c);
    const ap = (performance.now() - t0) / 1000;
    console.log(`may-thu: áp migration (gồm làm tươi lần đầu) trên ${db}: ${ap.toFixed(1)} s`);
    if (cheDo === "ap") return 0;

    const t1 = performance.now();
    const { rows: [lt] } = await c.query("SELECT * FROM lam_tuoi_offer_registry_link()");
    const lamTuoi = (performance.now() - t1) / 1000;
    console.log(`may-thu: một lần làm tươi: ${lamTuoi.toFixed(1)} s (them ${lt.them} · sua ${lt.sua} · xoa ${lt.xoa}; trần ${TRAN_LAM_TUOI_S} s)`);
    if (ap > TRAN_LAM_TUOI_S || lamTuoi > TRAN_LAM_TUOI_S) loi.push(`làm tươi quá ${TRAN_LAM_TUOI_S} s`);

    const [d] = (await c.query(`SELECT (SELECT count(*) FROM offer_registry_link)::int AS bang, (SELECT count(*) FROM v_offer_registry_link)::int AS view,
        (SELECT count(*) FROM (SELECT * FROM offer_registry_link EXCEPT SELECT * FROM v_offer_registry_link) a)::int
      + (SELECT count(*) FROM (SELECT * FROM v_offer_registry_link EXCEPT SELECT * FROM offer_registry_link) a)::int AS lech`)).rows;
    console.log(`may-thu: bảng ${d.bang} dòng · view ${d.view} dòng · lệch hai chiều ${d.lech}`);
    if (d.bang !== d.view || d.lech !== 0) loi.push("bảng khác view");

    const cau = rutCau(readFileSync(GOC + "app/src/lib/offers-public.ts", "utf8"));
    const coToa = (await c.query(`SELECT offer_id FROM offer_registry_link WHERE building_key IS NOT NULL ORDER BY offer_id`)).rows.map((r) => r.offer_id);
    const tatCa = (await c.query(`SELECT offer_id FROM sale_offers ORDER BY offer_id`)).rows.map((r) => r.offer_id);
    const coToaSet = new Set(coToa);
    const them = tronHat(tatCa.filter((o) => !coToaSet.has(o)), HAT).slice(0, Math.max(0, MAU_TOI_THIEU - coToa.length) + 200);
    const mau = [...coToa, ...them];
    const ms = [];
    for (const o of mau) { const t = performance.now(); await c.query(cau, [o]); ms.push(performance.now() - t); }
    const max = Math.max(...ms);
    console.log(`may-thu: câu postAndRegistryNames trên bảng, mẫu ${mau.length} tin (${coToa.length} có toà, ${them.length} ngẫu nhiên hạt ${HAT}): p50 ${phanVi(ms, 0.5).toFixed(1)} · p95 ${phanVi(ms, 0.95).toFixed(1)} · max ${max.toFixed(1)} ms (trần ${TRAN_MS})`);
    if (mau.length < MAU_TOI_THIEU) loi.push(`mẫu ${mau.length} < ${MAU_TOI_THIEU}`);
    if (max >= TRAN_MS) loi.push(`max ${max.toFixed(1)} ms ≥ ${TRAN_MS}`);

    const theo = async (sql) => new Map((await c.query(cauTapHop(sql), [mau])).rows.map((r) => [r.offer_id, JSON.stringify([r.muc, r.building_name, r.subzone_name])]));
    const [mb, mv] = [await theo(cau), await theo(doiSangView(cau))];
    const lechTen = mau.filter((o) => mb.get(o) !== mv.get(o));
    console.log(`may-thu: tên toà/phân khu bảng so view trên mẫu: ${lechTen.length} lệch${lechTen.length ? ` (vd ${lechTen.slice(0, 3).join(", ")})` : ""}`);
    if (lechTen.length) loi.push(`${lechTen.length} tin lệch tên toà/phân khu`);

    for (const ten of ["v_offer_registry_link", "offer_registry_link"]) {
      const t = performance.now();
      const { rows: [{ n }] } = await c.query(`SELECT count(*)::int AS n FROM (SELECT * FROM ${ten}) x`);
      console.log(`may-thu: đọc trọn ${ten}: ${((performance.now() - t) / 1000).toFixed(2)} s · ${n} dòng`);
    }
  } finally { await c.end(); }

  const r = spawnSync(process.execPath, ["scripts/do-gan-tin-cloud.mjs", "--chi-may-thu", "--doi-chieu"], { cwd: GOC + "pipeline", encoding: "utf8", env: process.env });
  console.log((r.stdout + r.stderr).trim().split("\n").slice(-6).join("\n"));
  console.log(`may-thu: do-gan-tin-cloud --chi-may-thu --doi-chieu mã ${r.status}`);
  if (r.status !== 0) loi.push("đối chiếu do-gan-tin-cloud đỏ");
  for (const l of loi) console.log(`FAIL ${l}`);
  if (!loi.length) console.log("may-thu: mot-tin đạt");
  return loi.length ? 1 : 0;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main(process.argv[2]).then((rc) => process.exit(rc), (e) => { console.error(e); process.exit(1); });
