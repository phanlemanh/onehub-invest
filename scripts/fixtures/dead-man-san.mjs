// dead-man-san.mjs — sân thử của job dead-man (HT114): route giả, `gh` giả giữ trạng thái issue, bản chép script để đột biến.
// Dùng chung cho scripts/dead-man-hen-gio.test.mjs và _acceptance/bao-may-thu-chet-dung-hen/rang/. Không mạng ngoài, không DB.
import assert from "node:assert/strict";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { chayLuot } from "../dead-man.mjs";

const HERE = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
export const GOC = path.join(HERE, "..");
export const doc = (tep) => readFileSync(path.join(GOC, tep), "utf8");

export const TAM = mkdtempSync(path.join(os.tmpdir(), "ht114-"));
process.on("exit", () => rmSync(TAM, { recursive: true, force: true }));
const FIXTURE = JSON.parse(doc("scripts/fixtures/dead-man-than.json"));
export const TOKEN = "dm-thu-token-0123456789abcdef";
export const T = new Date("2026-12-04T00:00:00.000Z");
export const sau = (phut, goc = T) => new Date(goc.getTime() + phut * 60000);

// `gh` giả của VH4 thêm lệnh `api`: chỉ nhận lời đọc danh sách lượt chạy của dead-man.yml, lệnh hay đường khác thoát 9.
const GH_GIA = `#!/usr/bin/env node
const fs = require("fs"), path = require("path");
const D = process.env.FAKE_GH_DIR;
const doc = (f, md) => fs.existsSync(path.join(D, f)) ? JSON.parse(fs.readFileSync(path.join(D, f), "utf8")) : md;
const a = process.argv.slice(2);
let stdin = "";
try { stdin = fs.readFileSync(0, "utf8"); } catch {}
fs.appendFileSync(path.join(D, "goi.log"), JSON.stringify({ argv: a, stdin }) + "\\n");
const issues = doc("issues.json", []);
const ghi = () => fs.writeFileSync(path.join(D, "issues.json"), JSON.stringify(issues));
const xong = (s) => { if (s !== undefined) process.stdout.write(s); process.exit(0); };
if (a[0] === "repo" && a[1] === "view") xong("true\\n");
if (a[0] === "issue" && a[1] === "list") xong(JSON.stringify(issues.filter((i) => i.open).map((i) => ({ number: i.number, body: i.body }))));
if (a[0] === "issue" && a[1] === "create") { issues.push({ number: issues.length + 1, body: stdin, open: true, argv: a }); ghi(); xong(); }
if (a[0] === "issue" && a[1] === "close") { for (const i of issues) if (i.number === Number(a[2])) i.open = false; ghi(); xong(); }
if (a[0] === "api" && a.length === 2) {
  const u = new URL("https://api.github.com/" + a[1]);
  if (u.pathname === "/repos/phanlemanh/onehub-invest/actions/workflows/dead-man.yml/runs" && u.searchParams.get("event") === "workflow_dispatch") {
    const kb = doc("luot.json", { goi: [] });
    if (kb.thoat) { process.stderr.write("HTTP 403: khong duoc doc"); process.exit(kb.thoat); }
    if (kb.tho !== undefined) xong(kb.tho);
    const n = Number(u.searchParams.get("per_page") || 30);
    xong(JSON.stringify({ total_count: kb.goi.length, workflow_runs: kb.goi.slice(0, n) }));
  }
}
process.stderr.write("gh gia: lenh la " + a.join(" ")); process.exit(9);
`;

/** Một sân thử: route giả, `gh` giả giữ trạng thái issue, danh sách lượt gọi đặt tay. */
export async function san() {
  const d = mkdtempSync(path.join(TAM, "san-"));
  const bin = path.join(d, "gh");
  writeFileSync(bin, GH_GIA);
  chmodSync(bin, 0o755);
  const tt = { status: 200, than: FIXTURE };
  const sv = http.createServer((_q, r) => r.writeHead(tt.status, { "content-type": "application/json" }).end(JSON.stringify(tt.than)));
  await new Promise((r) => sv.listen(0, "127.0.0.1", r));
  const docSan = (f, md) => (existsSync(path.join(d, f)) ? readFileSync(path.join(d, f), "utf8") : md);
  const url = `http://127.0.0.1:${sv.address().port}/x`;
  const env = { ...process.env, FAKE_GH_DIR: d };
  const nk = [];
  return {
    d, bin, env, url, nk, tt,
    issues: () => JSON.parse(docSan("issues.json", "[]")),
    mo: () => JSON.parse(docSan("issues.json", "[]")).filter((i) => i.open).map((i) => i.body.match(/^canh-bao-khoa: (\S+)\n/)[1]).sort(),
    datMo: (khoa) => writeFileSync(path.join(d, "issues.json"), JSON.stringify([{ number: 1, body: `canh-bao-khoa: ${khoa}\n`, open: true, argv: [] }])),
    goi: () => docSan("goi.log", "").split("\n").filter(Boolean).map((l) => JSON.parse(l)),
    /** Chạy một lượt lúc `bayGio`; `goi` là các lượt workflow_dispatch, mới nhất trước. */
    async luot(bayGio, { than = thanVoi({ pushed: sau(-5, bayGio) }), status = 200, goi = [], kb = {}, henGio = true, chay = chayLuot } = {}) {
      Object.assign(tt, { than, status });
      const dang = goi.map((g) => (g instanceof Date ? { created_at: g.toISOString(), event: "workflow_dispatch", status: "completed", conclusion: "success" } : g));
      writeFileSync(path.join(d, "luot.json"), JSON.stringify({ goi: dang, ...kb }));
      return chay({ url, token: TOKEN, ghBin: bin, bayGio, ghEnv: env, ghi: (x) => nk.push(x), henGio });
    },
    dong: () => new Promise((r) => { sv.closeAllConnections(); sv.close(r); }),
  };
}
export const thanVoi = ({ pushed, connected = true, down = null }) => ({ ...FIXTURE, pushed_at: pushed.toISOString(), s03: { ...FIXTURE.s03, connected, down_since: down ? down.toISOString() : null } });
export const demApi = (s) => s.goi().filter((x) => x.argv[0] === "api").length;

export const CAY = ["dead-man.mjs", "lib/dead-man.mjs", "lib/dead-man-hen-gio.mjs", "lib/canh-bao/gui.mjs"];
/** chayLuot của bản chép scripts/ trong thư mục tạm, sửa một chỗ — chỗ neo mất thì ném. */
export async function banChep(tep, tu, thanh) {
  const d = mkdtempSync(path.join(TAM, "ban-"));
  for (const t of CAY) { mkdirSync(path.dirname(path.join(d, t)), { recursive: true }); cpSync(path.join(HERE, t), path.join(d, t)); }
  const src = readFileSync(path.join(d, tep), "utf8");
  assert.ok(src.includes(tu), `chỗ neo của bản chép không còn trong ${tep}: ${tu}`);
  writeFileSync(path.join(d, tep), src.replace(tu, () => thanh));
  return (await import(pathToFileURL(path.join(d, "dead-man.mjs")).href)).chayLuot;
}
