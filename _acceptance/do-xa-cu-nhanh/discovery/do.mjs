// HT98: hàm cũ và hàm mới trên cùng dữ liệu thật. Chạy qua do.sh (M5, bản chép riêng). Chỉ in số đếm và giây.
//   phần 1: trọn một lượt dựng tin, mỗi lần gọi thật chạy cả hai hàm và so;
//   phần 2: bốn lượt dựng tin trong giao dịch lùi lại, cũ và mới xen kẽ, so giây và so từng tin, từng phát biểu;
//   phần 3: mọi chữ bài khác nhau trong bảng bài (S03 và S05) nhân mọi thị trường có tên xã cũ, kèm ba bản cố ý làm hỏng.
import { createRequire, registerHooks } from "node:module";
import { createHash } from "node:crypto";
import os from "node:os";
import { performance } from "node:perf_hooks";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { matchXaCuCoTienTo as moi } from "./moi.mjs";

if (!isMainThread) {
  const { matchXaCuCoTienTo: cu } = await import("../../../pipeline/lib/dvhc.mjs");
  const GOI = /(?<![\p{L}\d])(?:phường|xã|thị trấn|p\.|x\.)\s*/gu;
  const tatCa = (text, bd, het) => { // mọi tên khớp, để dựng ba bản hỏng
    const chu = text.normalize("NFC").toLowerCase(), ra = [];
    for (const m of chu.matchAll(GOI)) for (const n of new Set([...bd.keys()].map((t) => t.length))) {
      const i = m.index + m[0].length, id = bd.get(chu.slice(i, i + n));
      if (id !== undefined && n >= 2 && (!het || !/^[\p{L}\d]/u.test(chu.slice(i + n)))) ra.push([n, id]);
    }
    return ra.sort((a, b) => b[0] - a[0]);
  };
  const hong = { "bỏ soát hết tên": (t, b) => moiTu(tatCa(t, b, false)), "lấy tên ngắn nhất": (t, b) => tatCa(t, b, true).at(-1)?.[1] ?? null, "không nhường khi hai xã cùng độ dài": (t, b) => tatCa(t, b, true)[0]?.[1] ?? null };
  const moiTu = (ds) => (!ds.length ? null : ds.some(([n, id]) => n === ds[0][0] && id !== ds[0][1]) ? null : ds[0][1]);
  const s = { goi: 0, co: 0, lech: 0, msCu: 0, msMoi: 0, hong: Object.fromEntries(Object.keys(hong).map((k) => [k, 0])) };
  parentPort.on("message", (lo) => {
    if (!lo) { parentPort.postMessage({ xong: s }); parentPort.close(); return; }
    for (const bd of workerData.values()) {
      let t = performance.now(); const a = lo.map((x) => cu(x, bd)); s.msCu += performance.now() - t;
      t = performance.now(); const b = lo.map((x) => moi(x, bd)); s.msMoi += performance.now() - t;
      s.goi += lo.length;
      for (let i = 0; i < lo.length; i++) { if (a[i]) s.co++; if (a[i] !== b[i]) s.lech++; for (const k in hong) if (hong[k](lo[i], bd) !== a[i]) s.hong[k]++; }
    }
    parentPort.postMessage({ can: true });
  });
} else {
  const u = process.env.DATABASE_URL;
  { const { BAN_CU } = await import("../probes/ham-cu.mjs"), { readFileSync } = await import("node:fs"); // thước 25/12 lấy hàm cũ từ cây
    if (!readFileSync(new URL("../../../pipeline/lib/dvhc.mjs", import.meta.url), "utf8").includes(BAN_CU)) { console.error("cây đã mang hàm mới, thước này so hai vế như nhau; dùng probes/may-thu.sh"); process.exit(2); } }
  if (!/\/oneinvest_ht98_do$/.test(u ?? "")) { console.error("sai DB"); process.exit(2); }
  const S = (globalThis.__HT98 = { che: "so", moi, goi: 0, co: 0, lech: 0, ms: 0 });
  registerHooks({ load(url, ctx, next) {
    const r = next(url, ctx);
    if (!url.endsWith("/pipeline/lib/dvhc.mjs")) return r;
    const goc = String(r.source), ten = "export function matchXaCuCoTienTo(";
    if (goc.split(ten).length !== 2) throw new Error("không thấy đúng một hàm để thay");
    return { ...r, source: goc.replace(ten, "function matchCu(") + `
export function matchXaCuCoTienTo(t, b) { const S = globalThis.__HT98; if (!S) return matchCu(t, b); const x = performance.now(); let a;
  if (S.che === "moi") a = S.moi(t, b); else a = matchCu(t, b);
  S.ms += performance.now() - x; S.goi++; if (a) S.co++; if (S.che === "so" && S.moi(t, b) !== a) S.lech++; return a; }` };
  } });
  const { runTransformZalo } = await import("../../../pipeline/transform-zalo.mjs");
  const { docBiDanhAnToan, docThiTruongCoXa } = await import("../../../pipeline/lib/osm.mjs");
  const pg = createRequire(new URL("../../../pipeline/package.json", import.meta.url))("pg");
  const c = new pg.Client({ connectionString: u }); await c.connect();
  const tai = () => os.loadavg().map((x) => x.toFixed(1)).join(" ");
  const log0 = console.log, warn0 = console.warn;
  const luot = async (che) => {
    Object.assign(S, { che, goi: 0, co: 0, lech: 0, ms: 0 }); console.log = () => {}; console.warn = () => {};
    const t = performance.now(), t0 = tai();
    try { await runTransformZalo(c, { bangDoi: "/tmp/ht98-bang-doi.tsv" }); } finally { console.log = log0; console.warn = warn0; }
    return { giay: (performance.now() - t) / 1000, ham: S.ms / 1000, goi: S.goi, co: S.co, lech: S.lech, tai: t0 };
  };
  const chup = async () => {
    const o = (await c.query(`SELECT offer_id k, md5((to_jsonb(o) - 'updated_at' - 'modification_timestamp' - 'field_provenance' - 'retired_at')::text || (retired_at IS NULL)::text) h FROM sale_offer_records o WHERE source = 'S03'`)).rows;
    const f = (await c.query(`SELECT subject_key k, md5(string_agg(concat_ws('|', field, value, method, rule_id), ',' ORDER BY field, value, method, rule_id)) h FROM field_assertions WHERE retracted_at IS NULL AND subject_key LIKE 'S03:%' GROUP BY 1`)).rows;
    return [new Map(o.map((r) => [r.k, r.h])), new Map(f.map((r) => [r.k, r.h]))];
  };
  const khac = (a, b) => [...new Set([...a.keys(), ...b.keys()])].filter((k) => a.get(k) !== b.get(k)).length;
  const g = (await c.query("SELECT count(DISTINCT post_id) FILTER (WHERE agent_id IS DISTINCT FROM 'apify-facebook')::int s03, count(DISTINCT post_id) FILTER (WHERE agent_id = 'apify-facebook')::int s05 FROM stg_zalo_posts")).rows[0];
  console.log(`bài S03 ${g.s03} · bài S05 ${g.s05} · ${os.cpus().length} nhân · node ${process.version}`);
  await c.query("ANALYZE"); await c.query("BEGIN");
  let r = await luot("so"); await c.query("COMMIT");
  console.log(`[1] lượt gọi thật: ${r.goi} lần gọi, ${r.co} lần ra xã, LỆCH ${r.lech}`);
  const anh = [];
  for (const che of ["cu", "moi", "cu", "moi"]) {
    await c.query("BEGIN"); r = await luot(che); anh.push(await chup()); await c.query("ROLLBACK");
    console.log(`[2] ${che === "cu" ? "hàm cũ" : "hàm mới"}: cả lượt dựng tin ${r.giay.toFixed(1)} s, riêng hàm ${r.ham.toFixed(1)} s, ${r.goi} lần gọi, ${r.co} ra xã · tải ${r.tai}`);
  }
  for (const [ten, i, j] of [["cũ và cũ (đối chứng)", 0, 2], ["cũ và mới", 0, 1], ["cũ và mới, lần hai", 2, 3]])
    console.log(`[2] so ${ten}: ${anh[i][0].size} tin, khác ${khac(anh[i][0], anh[j][0])}; ${anh[i][1].size} bài có phát biểu, khác ${khac(anh[i][1], anh[j][1])}`);
  const bd = await docBiDanhAnToan(c, await docThiTruongCoXa(c));
  const chu = (await c.query("SELECT DISTINCT text FROM stg_zalo_posts WHERE coalesce(text, '') <> ''")).rows.map((x) => x.text); await c.end();
  console.log(`[3] ${chu.length} chữ bài khác nhau × ${bd.size} thị trường, ${[...bd.values()].reduce((a, m) => a + m.size, 0)} tên xã cũ · băm tên ${createHash("sha256").update(JSON.stringify([...bd].map(([k, m]) => [k, [...m].sort()]).sort())).digest("hex").slice(0, 12)}`);
  let vi = 0; const lo = () => (vi < chu.length ? chu.slice(vi, (vi += 2000)) : null), t = performance.now();
  const kq = await Promise.all(Array.from({ length: 6 }, () => new Promise((ok, hong) => { const w = new Worker(new URL(import.meta.url), { workerData: bd }); w.on("error", hong); w.on("message", (m) => (m.xong ? ok(m.xong) : w.postMessage(lo()))); w.postMessage(lo()); })));
  const cong = (f) => kq.reduce((a, x) => a + f(x), 0);
  console.log(`[3] ${cong((x) => x.goi)} cặp, ra xã ${cong((x) => x.co)}, LỆCH ${cong((x) => x.lech)} · tổng giây hàm cũ ${(cong((x) => x.msCu) / 1000).toFixed(0)}, hàm mới ${(cong((x) => x.msMoi) / 1000).toFixed(1)} · ${((performance.now() - t) / 1000).toFixed(0)} s đồng hồ`);
  for (const k of Object.keys(kq[0].hong)) console.log(`[3] bản hỏng «${k}»: lệch ${cong((x) => x.hong[k])}`);
}
