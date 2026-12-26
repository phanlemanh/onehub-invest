// luong-dev.mjs — BT6b AC-5 (E14), gọi từ luong-dev.sh. Mở trang thật trên bản `next dev` của man.sh, gom MỌI thứ máy chủ gửi về trình duyệt:
// HTML, thân các lời đáp, khung WebSocket /_next/hmr (kênh gỡ lỗi RSC), console; rồi đếm tên thô của sổ có mặt. Chỉ in số đếm, không in tên.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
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
// React chỉ đẩy chừng mười đối tượng đầu của mỗi giá trị: cho lượt mới nhất hỏng, để tên lịch, tác vụ, bước hỏng của nó nằm ngay dòng đầu.
await db.query("UPDATE job_step_runs SET exit_code = 1 WHERE id = (SELECT id FROM job_step_runs WHERE started_at IS NOT NULL ORDER BY started_at DESC, id DESC LIMIT 1)");
const dau = (await db.query("SELECT schedule, job, failed_step FROM job_runs WHERE started_at IS NOT NULL ORDER BY started_at DESC, run_key DESC LIMIT 1")).rows[0];
if (!dau?.failed_step) { console.error("luong-dev: lượt mới nhất của sổ mẫu không hỏng, không đo được bước hỏng"); process.exit(2); }
const bam = (c) => `sha256:${createHash("sha256").update(c).digest("hex")}`;
const ten = (await db.query("SELECT DISTINCT unnest(ARRAY[schedule, job, step]) AS t FROM job_step_runs")).rows.map((r) => r.t);
await db.end();

/** Gom luồng của MỘT lần tải trang, chờ tới khi thấy `cho`; trả {html, dap, tinh, khung, console, hut}. */
const gom = (thay) => {
  const f = path.join(tam, `luong-${Date.now()}.json`);
  cli(["run-code", `async (page) => {
    const g = { html: "", dap: [], tinh: [], khung: [], console: [], hut: 0 };
    const cho = [];
    const chu = (p) => typeof p === "string" ? p : Buffer.from(p).toString("utf8");
    page.on("websocket", (ws) => ws.on("framereceived", (e) => g.khung.push(chu(e.payload))));
    page.on("console", (m) => g.console.push(m.text()));
    page.on("response", (r) => { // gói mã .js quét riêng; phông, CSS, ảnh tĩnh không mang dữ liệu
      const tinh = /\\/_next\\/static\\//.test(r.url());
      if (tinh && !/\\.js(\\?|$)/.test(r.url())) return;
      cho.push(r.text().then((t) => (tinh ? g.tinh : g.dap).push(t), () => { if (r.status() < 300) g.hut += 1; }));
    });
    await page.goto("http://localhost:3465/ops/collections", { waitUntil: "load" });
    await page.locator("${thay}").first().waitFor({ timeout: 60000 });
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
let ma = 2;
try {
ma = await capture({
  url: "http://localhost:3465/ops/collections", out: path.join(tam, "x.png"), env: process.env,
  run: (a) => {
    if (a[0] !== "screenshot") return cli(a);
    const lanh = gom("[data-luot-chay]");
    execFileSync("bash", [path.join(GOC, "_acceptance/luot-chay-tren-ops/probes/man.sh"), "hong-so"], { stdio: "ignore" });
    let hong;
    try { hong = gom("[data-luot-chay-loi]"); } finally { execFileSync("bash", [path.join(GOC, "_acceptance/luot-chay-tren-ops/probes/man.sh"), "lanh-so"], { stdio: "ignore" }); }
    ra = { lanh, hong };
    return cli(a);
  },
  ensureAccount: () => node("scripts/dev-ops-account.mjs"),
  readCred: () => JSON.parse(readFileSync(path.join(GOC, ".claude/ops-test-account.json"), "utf8")),
  tierANames: (d) => { const f = path.join(d, "n.json"); node("scripts/ui-standards/tier-a-names.mjs", "--out", f); return JSON.parse(readFileSync(f, "utf8")); },
});
} catch (e) { console.error(`luong-dev: lượt đo hỏng: ${e.message.split("\n")[0].slice(0, 160)}`); process.exitCode = 2; } finally { rmSync(tam, { recursive: true, force: true }); }
if (ma !== 0 || !ra) { console.error(`luong-dev: không mở được trang (mã ${ma})`); process.exit(2); }

const { lanh, hong } = ra;
// Vùng «Nguồn, tác vụ» có sẵn chỉ dẫn gõ tay «node pipeline/<tệp>.mjs»: tên tệp trong kho, không lấy từ sổ, mà trùng tên một bước.
const boLenh = (c) => c.replace(/pipeline\/[\w-]+\.mjs/g, "");
const khung = lanh.khung.join("\n");
console.log(`luong-dev: ${ten.length} tên trong sổ; nhận ${lanh.dap.length} lời đáp, ${lanh.khung.length} khung WebSocket (${khung.length} ký tự), ${lanh.tinh.length} gói mã; không đọc được ${lanh.hut + hong.hut} lời đáp`);
// Đối chứng dương: kênh phải mang đúng dòng đầu của câu đọc (băm của lịch, tác vụ, bước hỏng) và, ở lượt hỏng, lỗi đã thay chữ; không thì 0 không nói gì.
const thieu = Object.entries(dau).filter(([, v]) => !khung.includes(bam(v))).map(([k]) => k);
console.log(`luong-dev: đối chứng: khung mang ${3 - thieu.length}/3 băm của lượt hỏng mới nhất`);
if (thieu.length || !hong.khung.join("\n").includes("cơ sở dữ liệu báo lỗi, xem nhật ký máy chủ")) { console.log("luong-dev: kênh gỡ lỗi không mang dữ liệu của câu đọc, phép đo rỗng"); loi = 3; }
for (const [noi, c] of [["HTML", boLenh(lanh.html)], ["lời đáp", boLenh(lanh.dap.join("\n"))], ["gói mã", boLenh(lanh.tinh.join("\n"))], ["khung WebSocket", khung], ["console", lanh.console.join("\n")]]) {
  const n = dem(c);
  console.log(`luong-dev: ${noi}: ${n} tên thô`);
  if (n) loi = 1;
}
const cauLoi = /job_runs|job_step_runs|does not exist|42703/;
for (const [noi, c] of [["HTML", hong.html], ["lời đáp", hong.dap.join("\n")], ["khung WebSocket", hong.khung.join("\n")], ["console", hong.console.join("\n")]]) {
  const co = cauLoi.test(c);
  console.log(`luong-dev: sổ hỏng, ${noi}: ${co ? "CÓ" : "không có"} câu lỗi của cơ sở dữ liệu`);
  if (co) loi = 1;
}
process.exit(loi);
