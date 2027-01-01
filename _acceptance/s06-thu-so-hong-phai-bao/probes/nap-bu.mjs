// nap-bu.mjs — ZC40-AC-3: chạy tệp test có DB của vòng trên bộ thu của vòng (phải đạt), trên bản trước vòng và trên ba bản phá
// (phải đỏ đúng ca): chỉ nạp bản cuối, không nghe sự kiện DB đứt, không nghe ở kết nối đối chiếu. Mỗi bản một DB riêng trong cụm dùng một lần, chạy cùng lúc.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { dungMau, taoDb } from "./db-mau.mjs";

const GOC = path.resolve(import.meta.dirname, "../../..");
const TRUOC = "9ea91f1cd"; // main ngay trước vòng
const TEST = "pipeline/scripts/thu-so-s06-hong.itest.mjs";
const TAM = realpathSync(mkdtempSync(path.join(os.tmpdir(), "zc40-nap-")));
process.on("exit", () => rmSync(TAM, { recursive: true, force: true }));

const moi = readFileSync(path.join(GOC, "pipeline/thu-so-s06.mjs"), "utf8");
const cu = execFileSync("git", ["show", `${TRUOC}:pipeline/thu-so-s06.mjs`], { cwd: GOC, encoding: "utf8", maxBuffer: 1 << 26 });
const NAP_BU = "for (const d of choDau.slice()) {";
const pha = (chu, thay) => { assert.equal(moi.split(chu).length, 2, `bản phá: không thấy đúng một chỗ «${chu}»`); return moi.replace(chu, thay); };
const BAN = {
  moi, cu, "chi-ban-cuoi": pha(NAP_BU, "for (const d of choDau.slice(-1)) {"),
  "khong-nghe": pha('client.on("error", (e) => {', '((_, f) => f)("error", (e) => {'),
  "khong-nghe-doi-chieu": pha('c2.on?.("error", () => {});', ""),
};

await dungMau();

/** Cây kho giả: bộ thu và tệp test là tệp riêng, còn lại trỏ về kho thật. */
function cay(ten, ma) {
  const d = path.join(TAM, ten);
  mkdirSync(path.join(d, "pipeline/scripts"), { recursive: true });
  symlinkSync(path.join(GOC, "collector"), path.join(d, "collector"));
  for (const t of readdirSync(path.join(GOC, "pipeline"))) if (!["thu-so-s06.mjs", "scripts"].includes(t)) symlinkSync(path.join(GOC, "pipeline", t), path.join(d, "pipeline", t));
  writeFileSync(path.join(d, "pipeline/thu-so-s06.mjs"), ma);
  copyFileSync(path.join(GOC, TEST), path.join(d, TEST));
  return d;
}
const chay = async (ten, ma) => {
  const [url, d] = [await taoDb(ten.replaceAll("-", "_")), cay(ten, ma)];
  return new Promise((r) => {
    const c = spawn(process.execPath, ["--test", "--test-force-exit", "--test-reporter=tap", TEST], { cwd: d, stdio: ["ignore", "pipe", "pipe"],
      env: { PATH: process.env.PATH, HOME: d, TMPDIR: d, CI: "true", DATABASE_URL: url } });
    let chu = ""; for (const o of [c.stdout, c.stderr]) o.setEncoding("utf8").on("data", (x) => { chu += x; });
    const h = setTimeout(() => c.kill("SIGKILL"), 240_000);
    c.on("close", (ma) => { clearTimeout(h); r({ ma, chu, dat: [...chu.matchAll(/^(not ok|ok) \d+ - (.*)$/gm)].map((m) => [m[1] === "ok", m[2]]) }); });
  });
};
const [a, b, c, d, e] = await Promise.all(Object.entries(BAN).map(([ten, ma]) => chay(ten, ma)));
for (const [ten, r] of Object.entries({ a, b, c, d, e })) console.log(`${ten}: mã ${r.ma} · ${r.dat.map((x) => (x[0] ? "đạt" : "đỏ")).join(" ")}`);
if (process.env.ZC40_XEM) { console.log(a.chu, "\n=====cu", b.chu, "\n=====cuoi", c.chu, "\n=====nghe", d.chu, "\n=====doichieu", e.chu); }
const D = true, X = false;
const kq = (r) => r.dat.map((x) => x[0]);
assert.deepEqual([a.ma, kq(a)], [0, [D, D, D, D, D, D, D]], `ZC40-AC-3 bản của vòng không đạt\n${a.chu}`);
for (const [, ten] of a.dat) console.log(`đạt: ${ten}`);
const do_ = (ten, r, cho, ...chu) => {
  assert.deepEqual(kq(r).slice(0, cho.length), cho, `ZC40-AC-3 chiều đỏ không ra như chờ: ${ten}\n${r.chu}`);
  assert.equal(r.dat.length, 7, `ZC40-AC-3 ${ten} không chạy đủ bảy ca\n${r.chu}`);
  for (const m of chu) assert.match(r.chu, m, `ZC40-AC-3 ${ten} đỏ vì lý do khác\n${r.chu}`);
};
do_("bản trước vòng", b, [X, X, X, X, X, X, X], /lượt một nạp hỏng → thoát 4 — nhận \[0\]/, /đủ 5 số nạp bù vào DB/, /terminating connection due to administrator command/);
console.log("bản trước vòng: ZC40-AC-3 số đã thu không vào DB");
do_("bản chỉ nạp bản cuối", c, [D, D, X, D, D, X, D], /đủ 8 số dồn vào DB/, /đứt lúc nạp bù: lượt sau đủ 11 số trong DB/);
console.log("bản phá chỉ nạp bản cuối: đỏ đúng hai ca có hai bản chờ");
// ca thứ bảy không xét ở bản này: lượt của ca trước chết dở dang còn chạy lẫn vào
do_("bản không nghe DB đứt", d, [D, D, D, X, X, X], /terminating connection due to administrator command/);
console.log("bản phá không nghe DB đứt: đỏ đúng ba ca đứt kết nối chính");
do_("bản không nghe ở kết nối đối chiếu", e, [D, D, D, D, D, D, X], /terminating connection due to administrator command/);
console.log("bản phá không nghe ở kết nối đối chiếu: đỏ đúng ca đối chiếu");
console.log("ZC40-AC-3 đạt");
