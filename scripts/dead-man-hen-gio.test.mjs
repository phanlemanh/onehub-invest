// HT114 (_acceptance/bao-may-thu-chet-dung-hen) E4–E8: lịch Vercel, canh chính bộ hẹn giờ, mức hẹn trên số liệu thật, lệnh đo
// nhịp. Thuần: không DB, không mạng ngoài, `gh` luôn là bản giả ghi sổ lời gọi. Chiều đỏ chạy trên bản chép.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

import { MSG, MUTATIONS, checkApiSurface, loadEntries, loadFiles } from "./check-api-surface.mjs";
import { chayLuot } from "./dead-man.mjs";
import { KHOA_DM, xet } from "./lib/dead-man.mjs";
import { docLuotGoi, xetHenGio } from "./lib/dead-man-hen-gio.mjs";
import { MODES } from "./check-mcp-tools.mjs";
import { evaluate } from "./smoke-api-matrix.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const GOC = path.join(HERE, "..");
const doc = (tep) => readFileSync(path.join(GOC, tep), "utf8");

// ================================================================= AC-4: lịch Vercel, sổ bề mặt API
const ROUTE_HEN = "v1/ops/dead-man-timer";

/** Lỗi có tên của app/vercel.json; rỗng = đạt. */
function soatVercel(vercel, { entries, files }) {
  const loi = [];
  if (JSON.stringify(vercel.regions) !== '["hnd1"]') loi.push(`vùng chạy đổi: ${JSON.stringify(vercel.regions)}`);
  const crons = vercel.crons ?? [];
  if (crons.length !== 1) loi.push(`${crons.length} cron, muốn đúng 1: ${crons.map((c) => c.path).join(", ")}`);
  for (const c of crons) {
    if (c.schedule !== "*/15 * * * *") loi.push(`lịch lạ của ${c.path}: ${c.schedule}`);
    const route = String(c.path).replace(/^\/api\//, "");
    if (!(`app/src/app/api/${route}/route.ts` in files)) loi.push(`cron trỏ route không có: ${c.path}`);
    if (entries.find((e) => e.route === route)?.mode !== "cron") loi.push(`route của cron không khai chế độ cron: ${c.path}`);
  }
  return loi;
}
const cheDoTrongSo = () => [...doc("app/src/lib/api-surface.ts").match(/export type ApiMode = ([^;]+);/)[1].matchAll(/"([\w-]+)"/g)].map((m) => m[1]);
/** Chế độ lệch giữa sổ bề mặt và bộ kiểm công cụ MCP. */
const lechCheDo = (modes) => {
  const so = cheDoTrongSo();
  return [...so.filter((m) => !modes.includes(m)).map((m) => `bộ kiểm MCP thiếu chế độ ${m}`), ...modes.filter((m) => !so.includes(m)).map((m) => `sổ không có chế độ ${m}`)];
};

test("HT114-AC-4 vercel.json: đúng một cron 15 phút trỏ route có thật khai chế độ cron, vùng chạy giữ nguyên", async () => {
  assert.deepEqual(soatVercel(JSON.parse(doc("app/vercel.json")), { entries: await loadEntries(), files: loadFiles() }), []);
});

test("HT114-AC-4 sổ bề mặt nhận route cron đúng khuôn, và chỉ một route khai chế độ ấy", async () => {
  const entries = await loadEntries();
  assert.deepEqual(entries.filter((e) => e.mode === "cron").map((e) => [e.route, ...e.methods]), [[ROUTE_HEN, "GET"]]);
  assert.deepEqual(checkApiSurface({ entries, files: loadFiles() }).violations, []);
});

test("HT114-AC-4 danh sách chế độ của bộ kiểm MCP bằng danh sách của sổ", () => {
  assert.ok(cheDoTrongSo().includes("cron"));
  assert.deepEqual(lechCheDo(MODES), []);
});

test("HT114-AC-4 ma trận hành vi: route cron từ chối khách và bearer chung (401, hay 503 khi máy chưa đặt khoá) là đúng sổ; cho qua là vi phạm", async () => {
  const entries = await loadEntries();
  const kq = (status, body) => ["khách", "bearer"].map((caller) => ({ route: ROUTE_HEN, method: "GET", caller, status, body }));
  assert.deepEqual(evaluate(kq(401, '{"error":"unauthorized"}'), entries), { violations: [], notes: [] });
  assert.deepEqual(evaluate(kq(503, '{"error":"not_configured"}'), entries), { violations: [], notes: [] });
  assert.equal(evaluate(kq(200, '{"ok":true}'), entries).violations.length, 2);
  assert.equal(evaluate(kq(502, '{"ok":false,"ma":"401"}'), entries).violations.length, 2, "đã gọi GitHub rồi mới hỏng vẫn là cho qua");
  // Chữ ấy ở route chế độ khác không phải là từ chối quyền.
  assert.equal(evaluate([{ route: "v1/ops/audit", method: "GET", caller: "khách", status: 503, body: '{"error":"not_configured"}' }], entries).violations.length, 1);
});

test("chiều đỏ HT114-AC-4: cron sai một chữ, cron thứ hai, ba đột biến của route cron, bộ kiểm MCP thiếu chế độ", async () => {
  const base = { entries: await loadEntries(), files: loadFiles() };
  const that = JSON.parse(doc("app/vercel.json"));
  const [c] = that.crons;
  const saiChu = `${c.path.slice(0, -1)}x`;
  assert.deepEqual(soatVercel({ ...that, crons: [{ ...c, path: saiChu }] }, base), [`cron trỏ route không có: ${saiChu}`, `route của cron không khai chế độ cron: ${saiChu}`]);
  assert.ok(soatVercel({ ...that, crons: [c, { path: "/api/v1/markets", schedule: c.schedule }] }, base).includes(`2 cron, muốn đúng 1: ${c.path}, /api/v1/markets`));
  for (const [id, msg] of [["M30", MSG.cron], ["M31", MSG.cronSession], ["M32", MSG.cronBearer]]) {
    const m = MUTATIONS.find((x) => x[0] === id);
    assert.ok(m, `thiếu đột biến ${id}`);
    const hong = m[3](base);
    assert.ok(hong, `${id} không áp được`);
    assert.deepEqual(checkApiSurface(hong).violations, [`${ROUTE_HEN}: ${msg}`], id);
  }
  assert.deepEqual(lechCheDo(MODES.filter((x) => x !== "cron")), ["bộ kiểm MCP thiếu chế độ cron"]);
});

// ================================================================= Đồ giả chung của AC-5, AC-6, AC-7
const CU = "80a754b1d"; // main trước HT114
const TAM = mkdtempSync(path.join(os.tmpdir(), "ht114-"));
after(() => rmSync(TAM, { recursive: true, force: true }));
const FIXTURE = JSON.parse(doc("scripts/fixtures/dead-man-than.json"));
const TOKEN = "dm-thu-token-0123456789abcdef";
const T = new Date("2026-12-04T00:00:00.000Z");
const sau = (phut, goc = T) => new Date(goc.getTime() + phut * 60000);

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
async function san() {
  const d = mkdtempSync(path.join(TAM, "san-"));
  const bin = path.join(d, "gh");
  writeFileSync(bin, GH_GIA);
  chmodSync(bin, 0o755);
  const tt = { status: 200, than: FIXTURE };
  const sv = http.createServer((_q, r) => r.writeHead(tt.status, { "content-type": "application/json" }).end(JSON.stringify(tt.than)));
  await new Promise((r) => sv.listen(0, "127.0.0.1", r));
  const doc = (f, md) => (existsSync(path.join(d, f)) ? readFileSync(path.join(d, f), "utf8") : md);
  const url = `http://127.0.0.1:${sv.address().port}/x`;
  const env = { ...process.env, FAKE_GH_DIR: d };
  const nk = [];
  return {
    d, bin, env, url, nk, tt,
    issues: () => JSON.parse(doc("issues.json", "[]")),
    mo: () => JSON.parse(doc("issues.json", "[]")).filter((i) => i.open).map((i) => i.body.match(/^canh-bao-khoa: (\S+)\n/)[1]).sort(),
    datMo: (khoa) => writeFileSync(path.join(d, "issues.json"), JSON.stringify([{ number: 1, body: `canh-bao-khoa: ${khoa}\n`, open: true, argv: [] }])),
    goi: () => doc("goi.log", "").split("\n").filter(Boolean).map((l) => JSON.parse(l)),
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
const thanVoi = ({ pushed, connected = true, down = null }) => ({ ...FIXTURE, pushed_at: pushed.toISOString(), s03: { ...FIXTURE.s03, connected, down_since: down ? down.toISOString() : null } });
const demApi = (s) => s.goi().filter((x) => x.argv[0] === "api").length;

const CAY = ["dead-man.mjs", "lib/dead-man.mjs", "lib/dead-man-hen-gio.mjs", "lib/canh-bao/gui.mjs"];
/** chayLuot của bản chép scripts/ trong thư mục tạm, sửa một chỗ — chỗ neo mất thì ném. */
async function banChep(tep, tu, thanh) {
  const d = mkdtempSync(path.join(TAM, "ban-"));
  for (const t of CAY) { mkdirSync(path.dirname(path.join(d, t)), { recursive: true }); cpSync(path.join(HERE, t), path.join(d, t)); }
  const src = readFileSync(path.join(d, tep), "utf8");
  assert.ok(src.includes(tu), `chỗ neo của bản chép không còn trong ${tep}: ${tu}`);
  writeFileSync(path.join(d, tep), src.replace(tu, () => thanh));
  return (await import(pathToFileURL(path.join(d, "dead-man.mjs")).href)).chayLuot;
}

// ================================================================= AC-6: canh chính bộ hẹn giờ (các ô viết trước)
const T5H = sau(300); // giờ chuẩn của các ô dưới
const cach = (...phut) => phut.map((p) => sau(-p, T5H));

test("HT114-AC-6 xetHenGio: bảng biên viết trước", () => {
  const O = [
    ["chưa từng có lượt gọi", [], "ngung"],
    ["gần nhất 59′, trước đó 74′", cach(59, 74), "song"],
    ["gần nhất đúng 60′", cach(60, 75), "song"],
    ["gần nhất 61′", cach(61, 76), "ngung"],
    ["một lượt duy nhất vừa gọi", cach(0), "chua-ro"],
    ["hai lượt cách 15′", cach(0, 15), "song"],
    ["hai lượt cách đúng 20′", cach(0, 20), "song"],
    ["hai lượt cách 21′", cach(0, 21), "chua-ro"],
    ["thứ tự đảo vẫn đọc đúng", cach(75, 0, 15), "song"],
  ];
  for (const [ten, luot, muon] of O) assert.equal(xetHenGio({ luot, bayGio: T5H }), muon, ten);
  assert.throws(() => docLuotGoi({}), /workflow_runs/);
  assert.throws(() => docLuotGoi({ workflow_runs: [{ created_at: "hôm qua" }] }), /created_at/);
});

test("HT114-AC-6 lượt gọi gần nhất 59′ → không mở; 61′ → mở đúng một issue, ba lượt sau vẫn một", async () => {
  const s = await san();
  try {
    await s.luot(T5H, { goi: cach(59, 74) });
    assert.deepEqual(s.mo(), []);
    for (const p of [2, 17, 32, 47]) assert.equal((await s.luot(sau(p, T5H), { goi: cach(59, 74) })).ma, 0);
    const i = s.issues();
    assert.equal(i.length, 1);
    assert.ok(i[0].body.startsWith("canh-bao-khoa: dm-hen-gio\n") && i[0].open);
    assert.equal(i[0].argv[i[0].argv.indexOf("--label") + 1], "canh-bao");
    assert.ok(!s.nk.concat(s.goi().map((x) => JSON.stringify(x))).join("\n").includes(TOKEN), "token lộ");
  } finally { await s.dong(); }
});

test("HT114-AC-6 chưa từng có lượt gọi nào → mở", async () => {
  const s = await san();
  try {
    await s.luot(T5H);
    assert.deepEqual(s.mo(), ["dm-hen-gio"]);
  } finally { await s.dong(); }
});

/** Lỗi có tên của ca lượt tay; rỗng = đạt. */
async function soatLuotTay(chay) {
  const s = await san();
  try {
    s.datMo("dm-hen-gio");
    const loi = [];
    const tay = [T5H, ...cach(200, 215)];
    await s.luot(T5H, { goi: tay, chay });
    if (!s.mo().includes("dm-hen-gio")) loi.push("lượt tay đóng nhầm ở chính lượt ấy");
    await s.luot(sau(30, T5H), { goi: tay, chay });
    if (!s.mo().includes("dm-hen-gio")) loi.push("lượt tay đóng nhầm ở lượt lịch cũ 30′ sau");
    if (s.issues().length !== 1) loi.push(`${s.issues().length} issue`);
    return [...new Set(loi)];
  } finally { await s.dong(); }
}

test("HT114-AC-6 issue đang mở, một lượt gọi tay: vẫn mở ở chính lượt ấy và ở lượt lịch cũ 30′ sau", async () => {
  assert.deepEqual(await soatLuotTay(chayLuot), []);
});

test("HT114-AC-6 bộ hẹn giờ ngừng 3 giờ rồi nhịp đầu tiên → không mở; hai nhịp cách 15′ → đóng; cách 21′ → giữ nguyên dù đang mở hay không", async () => {
  const s = await san();
  try {
    await s.luot(T5H, { goi: cach(0, 180, 195) });
    assert.deepEqual(s.mo(), [], "nhịp đầu tiên mở nhầm");
    await s.luot(T5H, { goi: cach(0, 21) });
    assert.deepEqual(s.mo(), [], "21′ khi chưa mở");
    s.datMo("dm-hen-gio");
    await s.luot(T5H, { goi: cach(0, 21) });
    assert.deepEqual(s.mo(), ["dm-hen-gio"], "21′ khi đang mở");
    const k = await s.luot(T5H, { goi: cach(0, 15) });
    assert.deepEqual(s.mo(), [], "15′ phải đóng");
    assert.deepEqual(k.viec.at(-1), { khoa: "dm-hen-gio", viec: "dong" });
  } finally { await s.dong(); }
});

test("HT114-AC-6 lượt gọi tính theo giờ tạo, kết cục nào cũng tính", async () => {
  const s = await san();
  try {
    for (const [status, conclusion] of [["completed", "failure"], ["completed", "cancelled"], ["completed", "skipped"], ["queued", null], ["in_progress", null]]) {
      s.datMo("dm-hen-gio");
      await s.luot(T5H, { goi: cach(1, 16).map((g) => ({ created_at: g.toISOString(), updated_at: T.toISOString(), event: "workflow_dispatch", status, conclusion })) });
      assert.deepEqual(s.mo(), [], `${status}/${conclusion}`);
    }
  } finally { await s.dong(); }
});

test("HT114-AC-6 route số liệu hỏng cùng lúc: vẫn canh, có cả hai issue", async () => {
  const s = await san();
  try {
    assert.equal((await s.luot(T5H, { status: 500, goi: cach(61) })).ma, 0);
    assert.deepEqual(s.mo(), ["dm-doc-hong", "dm-hen-gio"]);
  } finally { await s.dong(); }
});

test("HT114-AC-6 tắt: 0 lời đọc danh sách lượt chạy, 0 issue mới; issue còn mở thì đóng", async () => {
  const s = await san();
  try {
    await s.luot(T5H, { henGio: false });
    assert.deepEqual([demApi(s), s.issues().length], [0, 0]);
    s.datMo("dm-hen-gio");
    await s.luot(T5H, { henGio: false });
    assert.deepEqual([demApi(s), s.mo().length], [0, 0]);
  } finally { await s.dong(); }
});

test("HT114-AC-6 biến DEAD_MAN_HEN_GIO qua dòng lệnh: chỉ «1» là bật; vắng, trống, 0 là tắt; workflow lấy biến từ vars", async () => {
  for (const [v, muon] of [[undefined, 0], ["", 0], ["0", 0], ["true", 0], ["1", 1]]) {
    const s = await san();
    try {
      s.tt.than = thanVoi({ pushed: new Date() });
      const env = { ...s.env, PATH: `${s.d}:${process.env.PATH}`, DEAD_MAN_TOKEN: TOKEN, DEAD_MAN_URL: s.url };
      if (v === undefined) delete env.DEAD_MAN_HEN_GIO;
      else env.DEAD_MAN_HEN_GIO = v;
      const ma = await new Promise((r) => spawn(process.execPath, [path.join(HERE, "dead-man.mjs")], { env, stdio: "ignore" }).on("close", r));
      assert.deepEqual([ma, demApi(s), s.mo()], [0, muon, muon ? ["dm-hen-gio"] : []], `DEAD_MAN_HEN_GIO=${v}`);
    } finally { await s.dong(); }
  }
  assert.equal(buocChay().env.DEAD_MAN_HEN_GIO, "${{ vars.DEAD_MAN_HEN_GIO }}");
});
const yaml = createRequire(path.join(GOC, "app/package.json"))("js-yaml");
const buocChay = () => yaml.load(doc(".github/workflows/dead-man.yml")).jobs["dead-man"].steps.find((b) => String(b.run ?? "").includes("scripts/dead-man.mjs"));

/** Không đọc được danh sách lượt chạy: ba cảnh báo cũ vẫn phải xét đủ. Rỗng = đạt. */
async function soatDocHong(chay) {
  const loi = [];
  const than = thanVoi({ pushed: sau(-5, T5H), connected: false, down: sau(-61, T5H) }); // S03 phải mở, dm-doc-hong đang mở phải đóng
  for (const [ten, kb] of [["gh thoát 1", { thoat: 1 }], ["không phải JSON", { tho: "<html>" }], ["thiếu workflow_runs", { tho: "{}" }], ["giờ sai khuôn", { tho: '{"workflow_runs":[{"created_at":7}]}' }]]) {
    const s = await san();
    try {
      s.datMo("dm-doc-hong");
      const k = await s.luot(T5H, { than, kb, chay });
      if (JSON.stringify(s.mo()) !== '["dm-s03"]') loi.push(`mất cảnh báo cũ (${ten}): đang mở ${s.mo().join(", ")}`);
      if (k.ma !== 1) loi.push(`${ten}: mã ${k.ma}, muốn 1`);
      if (s.nk.filter((x) => /lượt gọi|gh api/.test(x)).length !== 1) loi.push(`${ten}: không đúng một dòng nêu lý do`);
    } finally { await s.dong(); }
  }
  return loi;
}

test("HT114-AC-6 đọc danh sách lượt chạy lỗi hay sai khuôn: thoát 1, một dòng lý do, ba cảnh báo cũ vẫn xét đủ", async () => {
  assert.deepEqual(await soatDocHong(chayLuot), []);
});

test("chiều đỏ HT114-AC-6: đóng khi có một lượt gọi mới → «lượt tay đóng nhầm»", async () => {
  const chay = await banChep("lib/dead-man-hen-gio.mjs", 'return "chua-ro";', 'return "song";');
  const loi = await soatLuotTay(chay);
  assert.ok(loi.length > 0 && loi.every((x) => x.startsWith("lượt tay đóng nhầm")), loi.join(" | "));
});

// ================================================================= AC-7: việc cũ không đổi
const cu = (tep) => execFileSync("git", ["show", `${CU}:${tep}`], { cwd: GOC, encoding: "utf8" });

test("HT114-AC-7 hai tệp test của VH4 giống từng byte bản trước HT114", () => {
  for (const tep of ["scripts/dead-man.test.mjs", "scripts/dead-man-workflow.test.mjs"]) assert.ok(doc(tep) === cu(tep), `${tep} đã đổi`);
});

// 12 giờ, mỗi 30′ một lượt: khoẻ → ngừng đẩy → hồi → S03 đứt → route hỏng → route lành, S03 còn đứt → S03 nối lại.
const CHUOI = Array.from({ length: 24 }, (_, i) => {
  const bayGio = sau(30 * (i + 1));
  const tuoi = (o = {}) => ({ than: thanVoi({ pushed: sau(-5, bayGio), ...o }) });
  if (i < 2) return tuoi();
  if (i < 8) return { than: thanVoi({ pushed: sau(55) }) };
  if (i < 10) return tuoi();
  const dut = { connected: false, down: sau(300) };
  if (i < 15) return tuoi(dut);
  if (i < 18) return { status: 500 };
  return i < 21 ? tuoi(dut) : tuoi();
});
async function chayChuoi(chay, { henGio = false } = {}) {
  const s = await san();
  try {
    const viec = [];
    for (const [i, o] of CHUOI.entries()) {
      const bayGio = sau(30 * (i + 1));
      viec.push(await s.luot(bayGio, { ...o, chay, henGio, goi: [bayGio, sau(-15, bayGio)] }));
    }
    return { goi: s.goi(), nk: s.nk, viec };
  } finally { await s.dong(); }
}

test("HT114-AC-7 biến tắt: chuỗi lời gọi gh, nhật ký và việc đã làm trong 12 giờ bằng mã trước HT114; biến bật và nhịp khoẻ: chỉ thêm một lời đọc mỗi lượt", async () => {
  const d = mkdtempSync(path.join(TAM, "cu-"));
  for (const t of CAY.filter((x) => x !== "lib/dead-man-hen-gio.mjs")) { mkdirSync(path.dirname(path.join(d, t)), { recursive: true }); writeFileSync(path.join(d, t), cu(`scripts/${t}`)); }
  const chayCu = (await import(pathToFileURL(path.join(d, "dead-man.mjs")).href)).chayLuot;
  const [a, b, c] = await Promise.all([chayChuoi(chayCu), chayChuoi(chayLuot), chayChuoi(chayLuot, { henGio: true })]);
  const loaiViec = new Set(a.viec.flatMap((v) => v.viec.map((x) => `${x.khoa} ${x.viec}`)));
  for (const v of ["dm-facts mo", "dm-facts dong", "dm-s03 mo", "dm-s03 dong", "dm-doc-hong mo", "dm-doc-hong giu", "dm-doc-hong dong"]) assert.ok(loaiViec.has(v), `chuỗi thử không đi qua «${v}»`);
  assert.deepEqual(b, a);
  assert.deepEqual(c.goi.filter((x) => x.argv[0] !== "api"), a.goi);
  assert.equal(c.goi.length - a.goi.length, CHUOI.length);
});

test("HT114-AC-7 workflow chỉ thêm đúng một dòng, trong env của bước chạy", () => {
  const moi = doc(".github/workflows/dead-man.yml").split("\n");
  const truoc = cu(".github/workflows/dead-man.yml").split("\n");
  const them = moi.filter((l) => l.includes("DEAD_MAN_HEN_GIO"));
  assert.deepEqual(them, ["          DEAD_MAN_HEN_GIO: ${{ vars.DEAD_MAN_HEN_GIO }}"]);
  assert.deepEqual(moi.filter((l) => !them.includes(l)), truoc);
  assert.deepEqual(Object.keys(buocChay().env).sort(), ["DEAD_MAN_HEN_GIO", "DEAD_MAN_TOKEN", "GH_TOKEN"]);
});

test("HT114-AC-7 mã mới chỉ nạp node:* hay đường tương đối (máy GitHub không cài gói)", () => {
  for (const tep of CAY) {
    const nap = [...doc(`scripts/${tep}`).matchAll(/^\s*import\s[^"']*["']([^"']+)["']/gm)].map((m) => m[1]);
    assert.deepEqual(nap.filter((x) => !x.startsWith("node:") && !x.startsWith(".")), [], tep);
  }
});

test("chiều đỏ HT114-AC-7: xét bộ hẹn giờ trước ba khoá cũ rồi thoát sớm khi lỗi → «mất cảnh báo cũ»", async () => {
  const chay = await banChep("dead-man.mjs", "    xetKhoaCu();\n    canhHenGio();", "    canhHenGio();\n    xetKhoaCu();");
  const loi = await soatDocHong(chay);
  assert.ok(loi.length > 0 && loi.every((x) => x.startsWith("mất cảnh báo cũ")), loi.join(" | "));
});

// ================================================================= AC-5: mức hẹn, trên phép tính đủ phút và trên số liệu thật
const PHUT = 60000;
const TRE_GOI_MS = 35000; // từ nhịp tới lúc job xét: số dài nhất đo thật ở các lượt gọi
const mau = (ten) => JSON.parse(doc(`scripts/fixtures/dead-man-${ten}-2912.json`));
const LAN_DAY = mau("lan-day").map((x) => new Date(x));
const S03 = mau("s03");
const LUOT_CHAY = mau("luot-chay");
const LICH_CU = LUOT_CHAY.filter((l) => l.event === "schedule").map((l) => new Date(l.created_at)).sort((a, b) => a - b);
const iso = (d) => `${new Date(d).toISOString().slice(0, 16)}Z`;
const giua = (a, q = 0.5) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * q))];

/** Số phút giữa hai nhịp, đọc từ lịch của app/vercel.json. */
const nhipCua = (vercel) => Number(vercel.crons[0].schedule.match(/^\*\/(\d+) \* \* \* \*$/)[1]);
const nhipTu = (tu, toi, nhip) => {
  const ra = [];
  for (let g = Math.ceil(tu / (nhip * PHUT)) * nhip * PHUT; g <= toi; g += nhip * PHUT) ra.push(new Date(g + TRE_GOI_MS));
  return ra;
};
const quaHan = (pushedAt, bayGio) => xet({ than: { pushedAt, connected: true, downSince: null }, bayGio }).do.has(KHOA_DM.facts);
/** Phút từ lần đẩy cuối tới lượt đầu tiên mở issue (hàm xet thật); `boDung` bỏ đúng lượt đáng lẽ mở. */
function treMo(cuoi, luot, { boDung = false } = {}) {
  let bo = boDung;
  for (let i = viTri(luot, cuoi); i < luot.length; i++) {
    if (!quaHan(cuoi, luot[i])) continue;
    if (bo) { bo = false; continue; }
    return (luot[i] - cuoi) / PHUT;
  }
  return null;
}
const viTri = (luot, d) => { // lượt đầu tiên không sớm hơn d
  let lo = 0;
  let hi = luot.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (luot[m] < d) lo = m + 1; else hi = m; }
  return lo;
};

/** Lỗi có tên của mức hẹn với một tệp vercel.json; rỗng = đạt. */
function soatMucHen(vercel) {
  const luot = nhipTu(+T, +sau(1440 + 300), nhipCua(vercel));
  // Mỗi phút của một ngày, ở giây 0 và ở đúng giây của lượt xét (ca xấu nhất: tuổi vừa đúng ngưỡng nên phải chờ thêm một nhịp).
  const cuoi = Array.from({ length: 1440 }, (_, p) => [sau(p), new Date(+sau(p) + TRE_GOI_MS)]).flat();
  const du = cuoi.map((d) => treMo(d, luot));
  const truot = cuoi.map((d) => treMo(d, luot, { boDung: true }));
  const hoi = cuoi.map((d) => (luot[viTri(luot, d)] - d) / PHUT);
  const loi = [];
  for (const [ten, a, tran] of [["đủ nhịp", du, 110], ["trượt một nhịp", truot, 125], ["đóng khi hồi", hoi, 20]]) {
    if (a.length !== 2880 || a.some((x) => !Number.isFinite(x))) loi.push(`${ten}: có phút không bao giờ ra kết quả`);
    if (Math.max(...a) > tran) loi.push(`${ten}: quá ${tran} phút (${Math.max(...a).toFixed(1)})`);
  }
  return { loi, chu: [["đủ nhịp", du], ["trượt một nhịp", truot], ["đóng khi hồi", hoi]].map(([t, a]) => `${t} giữa ${giua(a).toFixed(1)} dài nhất ${Math.max(...a).toFixed(1)}`).join(" · ") };
}

test("HT114-AC-5 chết ở từng phút của ngày: mở trong 110 phút, trượt một nhịp 125, hồi thì đóng trong 20", (t) => {
  const { loi, chu } = soatMucHen(JSON.parse(doc("app/vercel.json")));
  t.diagnostic(`HT114 phút từ lần đẩy cuối: ${chu}`);
  assert.deepEqual(loi, []);
});

test("HT114-AC-5 phát lại số liệu thật 11/12 16:00Z → 29/12 07:00Z qua job thật: đúng hai lần mở cho mỗi loại", async (t) => {
  const s = await san();
  try {
    const luot = nhipTu(Date.parse("2026-12-11T16:00:00Z"), Date.parse("2026-12-29T07:00:00Z"), nhipCua(JSON.parse(doc("app/vercel.json"))));
    const mo = new Set();
    const lanMo = { "dm-facts": [], "dm-s03": [] };
    let quaJob = 0;
    for (const [i, bayGio] of luot.entries()) {
      const pushed = LAN_DAY.findLast((d) => d <= bayGio);
      const tt = S03.findLast((x) => new Date(x.lan_day) <= pushed);
      const connected = { noi: true, dut: false, "chua-ro": null }[tt.s03];
      const downSince = tt.dut_tu ? new Date(tt.dut_tu) : null;
      const r = xet({ than: { pushedAt: pushed, connected, downSince }, bayGio, issueMo: mo });
      const doi = Object.keys(lanMo).some((k) => (mo.has(k) ? !r.do.has(k) && !r.khongXet.has(k) : r.do.has(k)));
      if (!doi && i % 100 !== 0) continue; // lượt không đổi trạng thái: hàm xet là đủ; cứ 100 lượt vẫn chạy job thật một lần
      quaJob++;
      const truoc = s.issues().length;
      const k = await s.luot(bayGio, { than: thanVoi({ pushed, connected, down: downSince }), henGio: false });
      assert.equal(k.ma, 0);
      for (const x of k.viec) if (x.viec === "mo") lanMo[x.khoa].push(iso(bayGio));
      if (!doi) assert.equal(s.issues().length, truoc, `lượt ${iso(bayGio)} mở ngoài dự tính`);
      mo.clear();
      for (const khoa of s.mo()) mo.add(khoa);
    }
    t.diagnostic(`HT114 phát lại: ${LAN_DAY.length} lần đẩy, ${luot.length} nhịp, ${quaJob} nhịp chạy job thật`);
    assert.equal(LAN_DAY.length, 820);
    assert.deepEqual(lanMo, { "dm-facts": ["2026-12-17T05:15Z", "2026-12-29T01:15Z"], "dm-s03": ["2026-12-27T16:15Z", "2026-12-29T05:00Z"] });
  } finally { await s.dong(); }
});

test("HT114-AC-5 khoảng đẩy dưới ngưỡng không mở: ba khoảng dài nhất đo thật, và biên 89,9 so với 90,1 phút", async (t) => {
  const khoang = LAN_DAY.slice(1).map((d, i) => (d - LAN_DAY[i]) / PHUT).filter((x) => x <= 90).sort((a, b) => b - a).slice(0, 3).map((x) => Number(x.toFixed(1)));
  t.diagnostic(`HT114 ba khoảng đẩy dài nhất dưới ngưỡng: ${khoang.join(" · ")} phút`);
  assert.deepEqual(khoang, [88.6, 85.5, 63.5]);
  const s = await san();
  try {
    await s.luot(T5H, { than: thanVoi({ pushed: sau(-89.9, T5H) }), henGio: false });
    assert.deepEqual(s.mo(), []);
    await s.luot(T5H, { than: thanVoi({ pushed: sau(-90.1, T5H) }), henGio: false });
    assert.deepEqual(s.mo(), ["dm-facts"]);
  } finally { await s.dong(); }
});

test("HT114-AC-5 đối chứng: cùng phép tính trên giờ của 62 lượt lịch GitHub thật ra trung vị 297 phút", (t) => {
  assert.equal(LICH_CU.length, 62);
  const tre = [];
  for (let g = +LICH_CU[0]; g < +LICH_CU.at(-1); g += PHUT) {
    const x = treMo(new Date(g), LICH_CU);
    if (x !== null) tre.push(x);
  }
  t.diagnostic(`HT114 lịch cũ: giữa ${giua(tre).toFixed(0)} · p90 ${giua(tre, 0.9).toFixed(0)} · dài nhất ${Math.max(...tre).toFixed(0)} phút`);
  assert.ok(Math.abs(giua(tre) - 297) <= 5, `trung vị ${giua(tre).toFixed(0)}`);
});

test("HT114-AC-5 mẫu thật chỉ có giờ và chữ trong danh sách đóng", () => {
  const DUOC = new Set(["noi", "dut", "chua-ro", "schedule", "workflow_dispatch", "completed", "success", "failure", "cancelled", "skipped"]);
  for (const ten of ["lan-day", "s03", "luot-chay"]) {
    for (const x of mau(ten)) for (const v of typeof x === "string" ? [x] : Object.values(x)) assert.ok(v === null || DUOC.has(v) || /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d{3})?Z$/.test(v), `chuỗi lạ trong ${ten}`);
  }
});

test("chiều đỏ HT114-AC-5: nhịp 30 phút → «quá 110 phút»", () => {
  const that = JSON.parse(doc("app/vercel.json"));
  const { loi } = soatMucHen({ ...that, crons: [{ ...that.crons[0], schedule: "*/30 * * * *" }] });
  assert.ok(loi.some((x) => x.startsWith("đủ nhịp: quá 110 phút")), loi.join(" | "));
});

// ================================================================= AC-8: lệnh đo nhịp thật
// `gh` giả của lệnh đo: chỉ nhận lời ĐỌC danh sách lượt chạy; không có --paginate thì chỉ trả trang đầu, như GitHub.
const GH_DO = `#!/usr/bin/env node
const fs = require("fs"), path = require("path");
const D = process.env.FAKE_GH_DIR;
const a = process.argv.slice(2);
fs.appendFileSync(path.join(D, "goi.log"), JSON.stringify(a) + "\\n");
const kb = JSON.parse(fs.readFileSync(path.join(D, "kb.json"), "utf8"));
if (kb.thoat) { process.stderr.write("HTTP 502: may chu loi"); process.exit(kb.thoat); }
const co = a.filter((x) => x.startsWith("-"));
const duong = a.filter((x) => !x.startsWith("-"));
const u = new URL("https://api.github.com/" + duong[1]);
if (duong.length !== 2 || duong[0] !== "api" || co.some((x) => !["--paginate", "--slurp"].includes(x)) || u.pathname !== "/repos/phanlemanh/onehub-invest/actions/workflows/dead-man.yml/runs") { process.stderr.write("lenh la"); process.exit(9); }
if (kb.tho !== undefined) { process.stdout.write(kb.tho); process.exit(0); }
const n = Number(u.searchParams.get("per_page") || 30);
const trang = [];
for (let i = 0; i < Math.max(1, kb.luot.length); i += n) trang.push({ total_count: kb.luot.length, workflow_runs: kb.luot.slice(i, i + n) });
process.stdout.write(JSON.stringify(co.includes("--paginate") ? trang : trang.slice(0, 1)));
`;
const DO = path.join(HERE, "do-nhip-dead-man.mjs");
async function chayDo(kb, thamSo = ["--tu", "2026-12-11", "--den", "2026-12-29"], tep = DO) {
  const d = mkdtempSync(path.join(TAM, "do-"));
  writeFileSync(path.join(d, "gh"), GH_DO);
  chmodSync(path.join(d, "gh"), 0o755);
  writeFileSync(path.join(d, "kb.json"), JSON.stringify(kb));
  const p = spawn(process.execPath, [tep, ...thamSo], { env: { ...process.env, PATH: `${d}:${process.env.PATH}`, FAKE_GH_DIR: d } });
  let ra = "";
  let loi = "";
  p.stdout.on("data", (x) => (ra += x));
  p.stderr.on("data", (x) => (loi += x));
  const ma = await new Promise((r) => p.on("close", r));
  const o = (nhan) => ra.split("\n").find((l) => l.startsWith(nhan))?.slice(nhan.length).split("|").map((x) => x.trim()).filter(Boolean) ?? null;
  return { ma, ra, loi, o, goi: existsSync(path.join(d, "goi.log")) ? readFileSync(path.join(d, "goi.log"), "utf8").trim().split("\n").map((l) => JSON.parse(l)) : [] };
}
const N0 = new Date("2026-12-20T00:00:00Z");
const nhip96 = (o = {}) => Array.from({ length: 96 }, (_, i) => ({ created_at: sau(15 * i, N0).toISOString(), event: "workflow_dispatch", status: "completed", conclusion: "success", ...o }));
const MOT_NGAY = ["--tu", "2026-12-20T00:00:00Z", "--den", "2026-12-21T00:00:00Z"];
const LICH = "lịch GitHub";
const HEN = "bộ hẹn giờ hay gọi tay";
const MOI = "mọi đường";

test("HT114-AC-8 trên 62 lượt lịch thật 11–29/12: giữa 6,1 giờ, dài nhất 18,0 giờ, 0% không quá 20 phút", async () => {
  const k = await chayDo({ luot: LUOT_CHAY });
  assert.equal(k.ma, 0, k.loi);
  const [so, giuaKhoang, , dai, tiLe] = k.o(LICH);
  assert.deepEqual([so, giuaKhoang, dai, tiLe], ["62", "6,1 giờ", "18,0 giờ", "0,0%"]);
  assert.match(k.ra, /^không tính: hỏng 2 · bị bỏ 0 · bị huỷ 0 · chưa xong 0 · khác 0$/m);
});

test("HT114-AC-8 96 nhịp 15 phút trượt hai nhịp rời nhau, một lượt theo lịch chen giữa: khớp bảng viết trước", async () => {
  // Bộ hẹn giờ: 94 lượt, 93 khoảng = 91 × 15′ + 2 × 30′ → 91/93. Mọi đường: khoảng ở phút 600–615 tách thành 7′ + 8′ → 92/94.
  const luot = nhip96().filter((_, i) => i !== 20 && i !== 60);
  luot.push({ created_at: sau(607, N0).toISOString(), event: "schedule", status: "completed", conclusion: "success" });
  const k = await chayDo({ luot }, MOT_NGAY);
  assert.equal(k.ma, 0, k.loi);
  assert.deepEqual(k.o(HEN), ["94", "15 phút", "15 phút", "30 phút", "97,8%"]);
  assert.deepEqual(k.o(MOI), ["95", "15 phút", "15 phút", "30 phút", "97,9%"]);
  assert.deepEqual(k.o(LICH), ["1", "—", "—", "—", "0,0%"]);
  assert.match(k.ra, /^lượt xanh cuối cách lúc cuối của khoảng đo: 15 phút$/m);
});

/** Lỗi có tên của bốn chuỗi kết cục; rỗng = đạt. */
async function soatKetCuc(tep) {
  const loi = [];
  for (const [o, nhan] of [[{ conclusion: "skipped" }, "bị bỏ"], [{ conclusion: "failure" }, "hỏng"], [{ conclusion: "cancelled" }, "bị huỷ"], [{ status: "queued", conclusion: null }, "chưa xong"]]) {
    const k = await chayDo({ luot: nhip96(o) }, MOT_NGAY, tep);
    if (k.ma !== 0) loi.push(`${nhan}: thoát ${k.ma} ${k.loi}`);
    if (k.o(MOI)?.[0] !== "0" || k.o(MOI)?.at(-1) !== "0,0%") loi.push(`tính cả lượt không chạy (${nhan}): ${k.o(MOI)?.join(" ")}`);
    else if (!k.ra.includes(`${nhan} 96`)) loi.push(`${nhan}: không đếm đủ 96`);
  }
  return loi;
}
test("HT114-AC-8 96 nhịp đều nhau mà mọi lượt bị bỏ, hỏng, bị huỷ hay còn chờ: 0% và đếm riêng đủ 96", async () => {
  assert.deepEqual(await soatKetCuc(DO), []);
});

async function soatNhieuTrang(tep) {
  const luot = Array.from({ length: 250 }, (_, i) => ({ created_at: sau(5 * i, N0).toISOString(), event: "workflow_dispatch", status: "completed", conclusion: "success" })).reverse();
  const k = await chayDo({ luot }, MOT_NGAY, tep);
  return k.o(MOI)?.[0] === "250" ? [] : [`thiếu lượt: đọc ${k.o(MOI)?.[0]}, có 250`];
}
test("HT114-AC-8 quá 100 lượt: đọc đủ các trang; mọi lời gọi gh là đọc", async () => {
  assert.deepEqual(await soatNhieuTrang(DO), []);
  const k = await chayDo({ luot: LUOT_CHAY });
  assert.equal(k.goi.length, 1);
  assert.deepEqual(k.goi[0].filter((x) => x.startsWith("-")).sort(), ["--paginate", "--slurp"]);
});

test("HT114-AC-8 gh lỗi, trả lời sai khuôn, khoảng ngày không có lượt nào, thiếu tham số: thoát 2 kèm lý do, không in bảng", async () => {
  const O = [
    [{ thoat: 1 }, undefined, /HTTP 502/],
    [{ tho: "<html>" }, undefined, /sai khuôn/],
    [{ tho: '[{"message":"x"}]' }, undefined, /sai khuôn/],
    [{ luot: LUOT_CHAY }, ["--tu", "2026-11-01", "--den", "2026-11-02"], /không có lượt nào/],
    [{ luot: LUOT_CHAY }, [], /--tu/],
    [{ luot: LUOT_CHAY }, ["--tu", "hôm qua"], /--tu/],
    [{ luot: LUOT_CHAY }, ["--tu", "2026-12-20", "--den", "2026-12-19"], /--den/],
  ];
  for (const [kb, ts, mau] of O) {
    const k = await chayDo(kb, ts);
    assert.equal(k.ma, 2, `${JSON.stringify(ts)} thoát ${k.ma}`);
    assert.match(k.loi, mau);
    assert.equal(k.ra, "");
  }
});

test("chiều đỏ HT114-AC-8: chỉ đọc trang đầu → «thiếu lượt»; không xét kết cục → «tính cả lượt không chạy»", async () => {
  const sua = (tu, thanh) => {
    const src = readFileSync(DO, "utf8");
    assert.ok(src.includes(tu), `chỗ neo không còn: ${tu}`);
    const tep = path.join(mkdtempSync(path.join(TAM, "do-hong-")), "do.mjs");
    writeFileSync(tep, src.replace(tu, () => thanh));
    return tep;
  };
  assert.deepEqual(await soatNhieuTrang(sua('"--paginate", ', "")), ["thiếu lượt: đọc 100, có 250"]);
  const loi = await soatKetCuc(sua('l.status === "completed" && l.conclusion === "success"', "true"));
  assert.ok(loi.length === 4 && loi.every((x) => x.startsWith("tính cả lượt không chạy")), loi.join(" | "));
});
