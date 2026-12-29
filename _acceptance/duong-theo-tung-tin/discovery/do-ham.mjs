// PL22: phần tính trong máy của lượt dựng tin nằm ở hàm nào (thời gian gộp cả hàm con). Chạy qua do.sh trên bản chép riêng; giao dịch lùi lại, không ghi.
import { createRequire } from "node:module";
import inspector from "node:inspector/promises";
import os from "node:os";
import { performance } from "node:perf_hooks";
import { runTransformZalo } from "../../../pipeline/transform-zalo.mjs";
const pg = createRequire(new URL("../../../pipeline/package.json", import.meta.url))("pg");
const u = process.env.DATABASE_URL;
if (!/\/oneinvest_pl22_do$/.test(u ?? "")) { console.error("sai DB"); process.exit(2); }
const c = new pg.Client({ connectionString: u }); await c.connect();
await c.query("ANALYZE"); await c.query("BEGIN");
const s = new inspector.Session(); s.connect();
await s.post("Profiler.enable"); await s.post("Profiler.setSamplingInterval", { interval: 5000 }); await s.post("Profiler.start");
const log0 = console.log, warn0 = console.warn; console.log = () => {}; console.warn = () => {};
const t = performance.now(); let loi = null;
try { await runTransformZalo(c, { bangDoi: "/tmp/pl22-bang-doi.tsv" }); } catch (e) { loi = e; }
const giay = (performance.now() - t) / 1000;
console.log = log0; console.warn = warn0;
const { profile } = await s.post("Profiler.stop");
await c.query("ROLLBACK"); await c.end();
if (loi) { console.error(loi.message.slice(0, 200)); process.exit(1); }
const nut = new Map(profile.nodes.map((n) => [n.id, n])), rieng = new Map();
profile.samples.forEach((id, i) => rieng.set(id, (rieng.get(id) ?? 0) + (profile.timeDeltas[i] ?? 0) / 1e6));
const ten = (n) => `${n.callFrame.functionName || "(không tên)"} ${n.callFrame.url.split("/").pop()}:${n.callFrame.lineNumber + 1}`;
const gop = new Map(), tu = new Map();
const di = (id, tren) => { const n = nut.get(id), k = ten(n); let tong = rieng.get(id) ?? 0; tu.set(k, (tu.get(k) ?? 0) + tong);
  const moi = !tren.has(k); if (moi) tren.add(k); for (const x of n.children ?? []) tong += di(x, tren); if (moi) { tren.delete(k); gop.set(k, (gop.get(k) ?? 0) + tong); } return tong; };
di(profile.nodes[0].id, new Set());
console.log(`dựng tin ${giay.toFixed(1)} s · tải máy ${os.loadavg().map((x) => x.toFixed(1)).join(" ")} trên ${os.cpus().length} nhân`);
console.log("gộp cả hàm con:"); for (const [k, v] of [...gop].sort((a, b) => b[1] - a[1]).slice(0, 45)) console.log(`  ${v.toFixed(1)} s · ${k}`);
console.log("riêng hàm:"); for (const [k, v] of [...tu].sort((a, b) => b[1] - a[1]).slice(0, 15)) console.log(`  ${v.toFixed(1)} s · ${k}`);
