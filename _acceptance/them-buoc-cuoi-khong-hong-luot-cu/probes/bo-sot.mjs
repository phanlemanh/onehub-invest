// bo-sot.mjs — BT35: hai kiểu nhật ký mà ca ổn định của E5 bỏ sót (dòng không giờ; bước cuối CŨ hỏng), nạp gộp so với nạp từng dòng và nạp lại.
// Chạy trong bộ nhớ bằng pg-gia.mjs, không chạm DB; không phải lượt chấm. node <tệp này>. Thoát 1 khi lệch.
import { spawnSync } from "node:child_process"; import { appendFileSync, mkdtempSync, writeFileSync } from "node:fs"; import path from "node:path"; import os from "node:os";
import pg from "./pg-gia.mjs";
const W = path.resolve(import.meta.dirname, "../../..");
const { napJob } = await import(path.join(W, "pipeline/so-luot-chay/nap.mjs"));
const { MUC_THAT } = await import(path.join(W, "pipeline/scripts/so-luot-chay-tep-boc.mjs"));
const P = 60000, muc = (t) => MUC_THAT.find((m) => m.ten === t), [S06, S02] = ["s06-ngay", "s02-ngay"].map(muc);
const them = (m, moi, sf = m.khai.shortForms) => ({ ...m.khai, steps: [...m.khai.steps, ...moi], oldSteps: m.khai.steps, shortForms: sf });
const N = ["buoc-moi-mot", "buoc-moi-hai"], ng = S02.khai.shortForms[0];
const DANG = { mot: { m: S06, k: them(S06, [N[0]]), day: S06.steps, b: [N[0]] }, hai: { m: S06, k: them(S06, N), day: S06.steps, b: N }, ngan: { m: S02, k: them(S02, [N[0]], [[...ng, N[0]]]), day: S02.shortForms[0], b: [N[0]] } };
const inDong = (ds) => spawnSync("/bin/bash", ["-c", 'date() { echo "$GIO"; }; . "$0"; while read -r j b m s GIO; do job_step_ghi "$j" "$b" "$m" "$s"; done', path.join(W, "scripts/lib/job-step.sh")], { input: ds.map(([j, b, m, g]) => `${j} ${b} ${m} 1 ${new Date(g).toISOString().replace(/\.\d{3}Z$/, "Z")}\n`).join(""), encoding: "utf8" }).stderr;
const luot = (m, d, ket, hong) => inDong(d.map((b, i) => [m.job, b, b === hong ? 7 : 0, ket - (d.length - 1 - i) * 1000]));
const T = mkdtempSync(path.join(os.tmpdir(), "bt35s-")); let n = 0, lech = 0, o = 0;
const db = new pg.Client({ connectionString: "x?options=-c%20search_path%3Dsot" }); await db.connect();
const tt = async (t) => JSON.stringify((await db.query("SELECT r.run_key, r.status FROM job_runs r", [t])).rows);
const t0 = Math.floor((Date.now() - 400 * P) / 1000) * 1000;
for (const [ten, d] of Object.entries(DANG)) {
  const du = [...d.day, ...d.b];
  const ca = { "một lượt": [luot(d.m, d.day, t0)], "lượt sau bước đầu": [luot(d.m, d.day, t0), luot(d.m, d.day.slice(0, 1), t0 + 25 * P)], "lượt sau đủ": [luot(d.m, d.day, t0), luot(d.m, du, t0 + 25 * P)],
    "bước cuối cũ hỏng": [luot(d.m, d.day, t0, d.day.at(-1))], "bước cuối cũ hỏng + lượt sau": [luot(d.m, d.day, t0, d.day.at(-1)), luot(d.m, du, t0 + 25 * P)], "mới đã thấy": [luot(d.m, du, t0), luot(d.m, d.day, t0 + 20 * P), luot(d.m, d.day.slice(0, 1), t0 + 40 * P)] };
  for (const [tc, ds] of Object.entries(ca)) for (const gio of [true, false]) {
    const chu = gio ? ds.join("") : ds.join("").replace(/ luc \S+$/gm, ""); if (gio && !/hỏng/.test(tc)) continue;
    const dong = ds.join("").trimEnd().split("\n"), ghi = chu.trimEnd().split("\n"), k = `${ten}/${tc}/${gio ? "có giờ" : "không giờ"}`;
    const a = path.join(T, `${++n}`), b = path.join(T, `${++n}`); writeFileSync(a, chu); writeFileSync(b, "");
    await napJob(db, { ...d.k, schedule: `${k} gộp` }, { log: a }); const g = await tt(`${k} gộp`);
    const lai = (await napJob(db, { ...d.k, schedule: `${k} gộp` }, { log: a })).them, g2 = await tt(`${k} gộp`);
    for (let i = 0; i < ghi.length; i++) { appendFileSync(b, `${ghi[i]}\n`); await napJob(db, { ...d.k, schedule: `${k} từng` }, { log: b, luc: Date.parse(/ luc (\S+)$/.exec(dong[i])[1]) }); }
    await napJob(db, { ...d.k, schedule: `${k} từng` }, { log: b }); const s = await tt(`${k} từng`);
    o++; const dat = g === s && g === g2 && lai === 0; if (!dat) lech++;
    console.log(dat ? "KHỚP" : "LỆCH", k, JSON.parse(g).map((x) => x.status).join(","), dat ? "" : ` ≠ ${JSON.parse(s).map((x) => x.status).join(",")} lại+${lai}`);
  }
}
console.log({ o, lech }); process.exit(lech ? 1 : 0);
