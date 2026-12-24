// luong-dev.mjs — BT6b AC-5 (E14), gọi từ luong-dev.sh. Mở trang thật trên bản `next dev` của man.sh, gom MỌI thứ máy chủ gửi về trình duyệt:
// HTML, thân các lời đáp, khung WebSocket /_next/hmr (kênh gỡ lỗi RSC), console; rồi đếm tên thô của sổ có mặt. Chỉ in số đếm, không in tên.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const url = process.env.DATABASE_URL ?? "";
if (!/@127\.0\.0\.1:(?!5433\/)\d+\/oneinvest_suite_lco_man$/.test(url)) { console.error("luong-dev: chỉ chạy trên cụm dùng một lần của man.sh"); process.exit(2); }
const pg = createRequire(path.join(GOC, "app/package.json"))("pg");
const { capture } = await import(pathToFileURL(path.join(GOC, "scripts/ui-capture-login.mjs")).href);
const tam = mkdtempSync(path.join(tmpdir(), "lco-luong-"));
const phien = `luong-${process.pid}`;
const cli = (a) => execFileSync("playwright-cli", [`-s=${phien}`, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 120_000 });
const node = (t, ...d) => execFileSync("node", [path.join(GOC, t), ...d], { cwd: GOC, stdio: "ignore" });

const db = new pg.Client({ connectionString: url });
await db.connect();
const ten = (await db.query("SELECT DISTINCT unnest(ARRAY[schedule, job, step]) AS t FROM job_step_runs")).rows.map((r) => r.t);
await db.end();

/** Gom luồng của MỘT lần tải trang, trả {html, dap, khung, console}. */
const gom = () => {
  const f = path.join(tam, `luong-${Date.now()}.json`);
  cli(["run-code", `async (page) => {
    const g = { html: "", dap: [], khung: [], console: [] };
    const cho = [];
    const chu = (p) => typeof p === "string" ? p : Buffer.from(p).toString("utf8");
    page.on("websocket", (ws) => ws.on("framereceived", (e) => g.khung.push(chu(e.payload))));
    page.on("console", (m) => g.console.push(m.text()));
    page.on("response", (r) => { if (!/\\/_next\\/static\\//.test(r.url())) cho.push(r.text().then((t) => g.dap.push(t), () => {})); });
    await page.goto("http://localhost:3465/ops/collections", { waitUntil: "load" });
    await page.locator("[data-luot-chay], [data-luot-chay-loi]").first().waitFor({ timeout: 60000 });
    await page.waitForTimeout(3000);
    await Promise.all(cho);
    g.html = await page.content();
    const d = await page.context().newPage();
    const [tai] = await Promise.all([d.waitForEvent("download"), d.evaluate((s) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([s])); a.download = "l.json"; a.click(); }, JSON.stringify(g))]);
    await tai.saveAs(${JSON.stringify(f)});
    await d.close();
  }`]);
  return JSON.parse(readFileSync(f, "utf8"));
};
// Tên ngắn như «nap» trùng chữ thường: so trọn từ. Tên tác vụ, lịch của kho viết kebab nên biên là ký tự không thuộc [\w-].
const mau = ten.map((t) => new RegExp(`(?<![\\w-])${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])`));
const dem = (chuoi) => mau.filter((r) => r.test(chuoi)).length;

let loi = 0;
let ra = null;
const ma = await capture({
  url: "http://localhost:3465/ops/collections", out: path.join(tam, "x.png"), env: process.env,
  run: (a) => {
    if (a[0] !== "screenshot") return cli(a);
    const lanh = gom();
    execFileSync("bash", [path.join(GOC, "_acceptance/luot-chay-tren-ops/probes/man.sh"), "hong-so"], { stdio: "ignore" });
    let hong;
    try { hong = gom(); } finally { execFileSync("bash", [path.join(GOC, "_acceptance/luot-chay-tren-ops/probes/man.sh"), "lanh-so"], { stdio: "ignore" }); }
    ra = { lanh, hong };
    return cli(a);
  },
  ensureAccount: () => node("scripts/dev-ops-account.mjs"),
  readCred: () => JSON.parse(readFileSync(path.join(GOC, ".claude/ops-test-account.json"), "utf8")),
  tierANames: (d) => { const f = path.join(d, "n.json"); node("scripts/ui-standards/tier-a-names.mjs", "--out", f); return JSON.parse(readFileSync(f, "utf8")); },
});
rmSync(tam, { recursive: true, force: true });
if (ma !== 0 || !ra) { console.error(`luong-dev: không mở được trang (mã ${ma})`); process.exit(2); }

const { lanh, hong } = ra;
// Vùng «Nguồn, tác vụ» có sẵn chỉ dẫn gõ tay «node pipeline/<tệp>.mjs»: tên tệp trong kho, không lấy từ sổ, mà trùng tên một bước.
const boLenh = (c) => c.replace(/pipeline\/[\w-]+\.mjs/g, "");
const khung = lanh.khung.join("\n");
console.log(`luong-dev: ${ten.length} tên trong sổ; nhận ${lanh.dap.length} lời đáp, ${lanh.khung.length} khung WebSocket (${khung.length} ký tự)`);
// Đối chứng dương: kênh phải thật sự mang dữ liệu gỡ lỗi của trang, không thì 0 không nói gì.
if (!khung.includes("LuotChay") && !khung.includes("docSoLuotChay")) { console.log("luong-dev: khung WebSocket không có dữ liệu gỡ lỗi của vùng lượt chạy, phép đo rỗng"); loi = 3; }
for (const [noi, c] of [["HTML", boLenh(lanh.html)], ["lời đáp", boLenh(lanh.dap.join("\n"))], ["khung WebSocket", khung], ["console", lanh.console.join("\n")]]) {
  const n = dem(c);
  console.log(`luong-dev: ${noi}: ${n} tên thô`);
  if (n) loi = 1;
}
const cauLoi = /job_runs|job_step_runs|does not exist|42703/;
for (const [noi, c] of [["HTML", hong.html], ["lời đáp", hong.dap.join("\n")], ["khung WebSocket", hong.khung.join("\n")], ["console", hong.console.join("\n")]]) {
  const co = cauLoi.test(c);
  console.log(`luong-dev: sổ hỏng, ${noi}: ${co ? "CÓ" : "không có"} câu lỗi của cơ sở dữ liệu`);
  if (co) loi ||= 1;
}
process.exit(loi);
