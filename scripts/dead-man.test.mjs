// VH4 E3 (AC-4, AC-5, AC-6): bảng điều kiện dead-man và lượt chạy với route giả, gh giả, đồng hồ giả. Thuần, không DB.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { KHOA_DM, LoiKhuon, NGUONG_DM, docThan, xet } from "./lib/dead-man.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const T0 = new Date("2026-12-04T12:00:00.000Z");
const truoc = (phut) => new Date(T0.getTime() - phut * 60000).toISOString();
const than = ({ tuoi = 10, connected = true, s03 = null } = {}) =>
  docThan({ pushed_at: tuoi === null ? null : truoc(tuoi), s03: { connected, down_since: s03 === null ? null : truoc(s03) } });

// ---- AC-4: ma trận viết trước ----
const MA_TRAN = [
  { ten: "tuổi 89", than: than({ tuoi: 89 }), do: [], boQua: [] },
  { ten: "tuổi 90", than: than({ tuoi: 90 }), do: [], boQua: [] },
  { ten: "tuổi 91", than: than({ tuoi: 91 }), do: ["dm-facts"], boQua: [] },
  { ten: "vắng pushed_at", than: than({ tuoi: null }), do: ["dm-facts"], boQua: [] },
  { ten: "S03 false 59′", than: than({ connected: false, s03: 59 }), do: [], boQua: [] },
  { ten: "S03 false 61′", than: than({ connected: false, s03: 61 }), do: ["dm-s03"], boQua: [] },
  { ten: "S03 null", than: than({ connected: null, s03: 120 }), do: [], boQua: [] },
  { ten: "S03 true", than: than({ connected: true, s03: 120 }), do: [], boQua: [] },
  { ten: "facts 91′ + S03 false 61′", than: than({ tuoi: 91, connected: false, s03: 61 }), do: ["dm-facts"], boQua: [] },
  { ten: "VH1 facts-cu mở + tuổi 91", than: than({ tuoi: 91 }), mo: ["facts-cu"], do: ["dm-facts"], boQua: ["dm-facts"] },
  { ten: "VH1 s03 mở + S03 61′", than: than({ connected: false, s03: 61 }), mo: ["s03"], do: ["dm-s03"], boQua: ["dm-s03"] },
];

test("AC-4 xet: ma trận viết trước", () => {
  let soAssert = 0;
  for (const o of MA_TRAN) {
    const r = xet({ than: o.than, bayGio: T0, issueMo: new Set(o.mo ?? []) });
    assert.deepEqual({ do: [...r.do], boQua: [...r.boQua] }, { do: o.do, boQua: o.boQua }, `ô «${o.ten}»`);
    soAssert++;
  }
  assert.equal(soAssert, MA_TRAN.length);
});

test("AC-4 ngưỡng một chỗ: số 90, 60 chỉ trong khối NGUONG_DM", () => {
  assert.deepEqual({ ...NGUONG_DM }, { factsPhut: 90, s03Phut: 60 });
  for (const tep of ["lib/dead-man.mjs", "dead-man.mjs"]) {
    const nguon = readFileSync(path.join(HERE, tep), "utf8")
      .split("\n")
      .filter((l) => !/^\s*(\/\/|\*|\/\*\*)/.test(l) && !l.includes("export const NGUONG_DM"))
      .map((l) => l.replace(/\/\/.*$/, ""))
      .join("\n");
    assert.doesNotMatch(nguon, /(?<![\w.])(90|60)(?![\w.])/, `${tep} viết ngưỡng ngoài NGUONG_DM`);
  }
});

test("AC-4 docThan: thừa khoá, sai kiểu thì ném gọi tên", () => {
  const lanh = { pushed_at: truoc(1), s03: { connected: true, down_since: null } };
  assert.deepEqual(Object.keys(docThan(lanh)), ["pushedAt", "connected", "downSince"]);
  assert.throws(() => docThan({ ...lanh, payload: {} }), (e) => e instanceof LoiKhuon && /payload/.test(e.message));
  assert.throws(() => docThan({ ...lanh, s03: { connected: "false", down_since: null } }), (e) => e instanceof LoiKhuon && /connected/.test(e.message));
  assert.throws(() => docThan({ pushed_at: "hôm qua", s03: lanh.s03 }), (e) => e instanceof LoiKhuon && /pushed_at/.test(e.message));
  assert.throws(() => docThan({ pushed_at: null }), (e) => e instanceof LoiKhuon && /s03/.test(e.message));
  assert.equal(KHOA_DM.docHong, "dm-doc-hong");
});

// ================================================================= AC-5, AC-6: chuỗi lượt với route giả, gh giả
import { chmodSync, existsSync, mkdtempSync, writeFileSync } from "node:fs";
import http from "node:http";
import os from "node:os";

import { che, chayLuot } from "./dead-man.mjs";

const TOKEN = "dm-thu-token-0123456789abcdef";
const FIXTURE = JSON.parse(readFileSync(path.join(HERE, "fixtures", "dead-man-than.json"), "utf8"));

const GH_GIA = `#!/usr/bin/env node
const fs = require("fs"), path = require("path");
const D = process.env.FAKE_GH_DIR;
const kb = JSON.parse(fs.readFileSync(path.join(D, "kich-ban.json"), "utf8"));
const a = process.argv.slice(2);
let stdin = "";
try { stdin = fs.readFileSync(0, "utf8"); } catch {}
fs.appendFileSync(path.join(D, "goi.log"), JSON.stringify({ argv: a, stdin }) + "\\n");
const ISS = path.join(D, "issues.json");
const issues = fs.existsSync(ISS) ? JSON.parse(fs.readFileSync(ISS, "utf8")) : [];
if (kb.thoat) { process.stderr.write(kb.stderr || "loi gia"); process.exit(kb.thoat); }
if (a[0] === "repo" && a[1] === "view") { process.stdout.write(String(kb.isPrivate !== false) + "\\n"); process.exit(0); }
if (a[0] === "issue" && a[1] === "list") {
  process.stdout.write(JSON.stringify(issues.filter((i) => i.open).map((i) => ({ number: i.number, body: i.body })))); process.exit(0);
}
if (a[0] === "issue" && a[1] === "create") {
  issues.push({ number: issues.length + 1, body: stdin, open: true, argv: a });
  fs.writeFileSync(ISS, JSON.stringify(issues)); process.exit(0);
}
if (a[0] === "issue" && a[1] === "close") {
  for (const i of issues) if (i.number === Number(a[2])) i.open = false;
  fs.writeFileSync(ISS, JSON.stringify(issues)); process.exit(0);
}
process.stderr.write("gh gia: lenh la " + a.join(" ")); process.exit(9);
`;

/** Route giả: trả `tt.than` (mặc định fixture) với `tt.status`; `tt.treoMs` treo trước khi trả. */
async function routeGia() {
  const tt = { status: 200, than: FIXTURE, treoMs: 0, tho: null };
  const sv = http.createServer((req, res) => {
    const tra = () => {
      res.writeHead(tt.status, { "content-type": "application/json" });
      res.end(tt.tho ?? JSON.stringify(tt.than));
    };
    tt.auth = req.headers.authorization;
    if (tt.treoMs) setTimeout(tra, tt.treoMs);
    else tra();
  });
  await new Promise((r) => sv.listen(0, "127.0.0.1", r));
  return { tt, url: `http://127.0.0.1:${sv.address().port}/api/v1/ops/dead-man`, dong: () => new Promise((r) => { sv.closeAllConnections?.(); sv.close(r); }) };
}

function hopGh(kb = {}) {
  const d = mkdtempSync(path.join(os.tmpdir(), "vh4-"));
  const bin = path.join(d, "gh");
  writeFileSync(bin, GH_GIA);
  chmodSync(bin, 0o755);
  writeFileSync(path.join(d, "kich-ban.json"), JSON.stringify(kb));
  const goi = () => (existsSync(path.join(d, "goi.log")) ? readFileSync(path.join(d, "goi.log"), "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []);
  const issues = () => (existsSync(path.join(d, "issues.json")) ? JSON.parse(readFileSync(path.join(d, "issues.json"), "utf8")) : []);
  const kichBan = (k) => writeFileSync(path.join(d, "kich-ban.json"), JSON.stringify(k));
  return { d, bin, goi, issues, kichBan, env: { ...process.env, FAKE_GH_DIR: d } };
}

const gio = (t0, phut) => new Date(t0.getTime() + phut * 60000);
const thanVoi = ({ pushed, connected = true, down = null }) => ({
  ...FIXTURE,
  pushed_at: pushed ? pushed.toISOString() : null,
  s03: { ...FIXTURE.s03, connected, down_since: down ? down.toISOString() : null },
});

/** Lỗi của «đúng một issue»: số issue mở đúng một lần mỗi khoá, ở đúng lượt, đóng ở đúng lượt. Rỗng = đúng. */
function loiMotIssue(issues, khoa, { moLuot, dongLuot, luotMo, luotDong }) {
  const loi = [];
  const cua = issues.filter((i) => i.body.startsWith(`canh-bao-khoa: ${khoa}\n`));
  if (cua.length !== 1) loi.push(`${khoa}: mở ${cua.length} issue, muốn đúng 1`);
  if (moLuot !== luotMo) loi.push(`${khoa}: mở ở lượt ${moLuot}, muốn ${luotMo}`);
  if (dongLuot !== luotDong) loi.push(`${khoa}: đóng ở lượt ${dongLuot}, muốn ${luotDong}`);
  const argv = cua[0]?.argv ?? [];
  if (argv[argv.indexOf("--label") + 1] !== "canh-bao" || !argv.includes("--label")) loi.push(`${khoa}: thiếu nhãn canh-bao`);
  return loi;
}

/** Chạy chuỗi lượt; `thanLuot(i, bayGio)` dựng thân. Trả lượt mở/đóng đầu tiên của `khoa`. */
async function chuoiLuot({ khoa, soLuot, t0, thanLuot, boDocMo = false }) {
  const r = await routeGia();
  const g = hopGh();
  const ra = [];
  let moLuot = null;
  let dongLuot = null;
  try {
    for (let i = 0; i < soLuot; i++) {
      const bayGio = gio(t0, 30 * (i + 1));
      r.tt.than = thanLuot(i, bayGio);
      const k = await chayLuot({ url: r.url, token: TOKEN, ghBin: g.bin, bayGio, ghEnv: g.env, ghi: (s) => ra.push(s), _boDocMo: boDocMo });
      assert.equal(k.ma, 0);
      if (moLuot === null && k.viec.some((v) => v.khoa === khoa && v.viec === "mo")) moLuot = i;
      if (dongLuot === null && k.viec.some((v) => v.khoa === khoa && v.viec === "dong")) dongLuot = i;
    }
  } finally {
    await r.dong();
  }
  return { moLuot, dongLuot, issues: g.issues(), goi: g.goi(), ra };
}

// dm-facts: đẩy cuối lúc T; lượt T+30′…T+240′ (8 lượt) rồi facts tươi ở lượt 9. Tuổi > 90′ đầu tiên ở T+120′ = lượt 3.
const T = new Date("2026-12-04T00:00:00.000Z");
const thanFacts = (i, bayGio) => (i < 8 ? thanVoi({ pushed: T }) : thanVoi({ pushed: gio(bayGio, -5) }));

test("AC-5 dm-facts: mở đúng một lần ở lượt đầu tuổi > 90′, lượt tươi đầu đóng; thân mở đầu khoá, nhãn canh-bao", async () => {
  const k = await chuoiLuot({ khoa: "dm-facts", soLuot: 9, t0: T, thanLuot: thanFacts });
  assert.deepEqual(loiMotIssue(k.issues, "dm-facts", { ...k, luotMo: 3, luotDong: 8 }), []);
  assert.equal(k.issues.length, 1, "chỉ dm-facts được mở");
});

test("AC-5 dm-s03: facts tươi, S03 DOWN từ D; mở ở lượt đầu chuỗi > 60′, đóng khi nối lại", async () => {
  // Chuỗi DOWN bắt đầu D = T; lượt T+30′…T+240′. Tuổi chuỗi > 60′ đầu tiên ở T+90′ = lượt 2; lượt 8 nối lại.
  const thanS03 = (i, bayGio) => thanVoi({ pushed: gio(bayGio, -5), connected: i < 8 ? false : true, down: i < 8 ? T : null });
  const k = await chuoiLuot({ khoa: "dm-s03", soLuot: 9, t0: T, thanLuot: thanS03 });
  assert.deepEqual(loiMotIssue(k.issues, "dm-s03", { ...k, luotMo: 2, luotDong: 8 }), []);
  assert.equal(k.issues.length, 1, "chỉ dm-s03 được mở");
});

test("AC-5 đối chứng: bỏ bước đọc issue đang mở thì «đúng một issue» đỏ", async () => {
  const k = await chuoiLuot({ khoa: "dm-facts", soLuot: 9, t0: T, thanLuot: thanFacts, boDocMo: true });
  const loi = loiMotIssue(k.issues, "dm-facts", { ...k, luotMo: 3, luotDong: 8 });
  assert.ok(loi.some((l) => /mở \d+ issue, muốn đúng 1/.test(l)), `đối chứng không đỏ: ${loi.join(" | ")}`);
});

test("AC-5 kho không riêng tư → mã 2, không issue create", async () => {
  const r = await routeGia();
  const g = hopGh({ isPrivate: false });
  try {
    r.tt.than = thanVoi({ pushed: T });
    const k = await chayLuot({ url: r.url, token: TOKEN, ghBin: g.bin, bayGio: gio(T, 200), ghEnv: g.env, ghi: () => {} });
    assert.equal(k.ma, 2);
    assert.equal(g.goi().filter((x) => x.argv.at(1) === "create").length, 0);
  } finally {
    await r.dong();
  }
});

const HONG = [
  { ma: "401", dat: (tt) => Object.assign(tt, { status: 401, tho: '{"error":"unauthorized"}' }) },
  { ma: "403", dat: (tt) => Object.assign(tt, { status: 403, tho: '{"error":"forbidden"}' }) },
  { ma: "500", dat: (tt) => Object.assign(tt, { status: 500, tho: "loi" }) },
  { ma: "het-gio", dat: (tt) => Object.assign(tt, { treoMs: 1500 }) },
  { ma: "sai-khuon", dat: (tt) => Object.assign(tt, { tho: JSON.stringify({ ...FIXTURE, payload: {} }) }) },
];

for (const h of HONG) {
  test(`AC-6 route hỏng ${h.ma}: đúng một dm-doc-hong nêu mã, không đụng dm-facts/dm-s03, lượt lành đóng; không lộ token`, async () => {
    const r = await routeGia();
    const g = hopGh();
    const ra = [];
    try {
      const chay = (bayGio) => chayLuot({ url: r.url, token: TOKEN, ghBin: g.bin, bayGio, ghEnv: g.env, ghi: (s) => ra.push(s), tranMs: 300 });
      h.dat(r.tt);
      for (const p of [30, 60]) assert.equal((await chay(gio(T, p))).ma, 0);
      const mo = g.issues();
      assert.equal(mo.length, 1, `hai lượt hỏng mở ${mo.length} issue`);
      assert.ok(mo[0].body.startsWith("canh-bao-khoa: dm-doc-hong\n"));
      assert.match(mo[0].body, new RegExp(`mã ${h.ma}\\b`));
      Object.assign(r.tt, { status: 200, tho: null, treoMs: 0, than: thanVoi({ pushed: gio(T, 85) }) });
      const lanh = await chay(gio(T, 90));
      assert.deepEqual(lanh.viec.filter((v) => v.viec !== "giu"), [{ khoa: "dm-doc-hong", viec: "dong" }]);
      assert.equal(g.issues().filter((i) => i.open).length, 0);
      assert.equal(r.tt.auth, `Bearer ${TOKEN}`, "route nhận đúng token");
      const tatCa = [...ra, ...g.goi().map((x) => JSON.stringify(x))].join("\n");
      assert.ok(!tatCa.includes(TOKEN), "token lộ ra đầu ra hay lời gọi gh");
    } finally {
      await r.dong();
    }
  });
}

test("AC-6 gh hỏng in token vào stderr → mã 1, đầu ra đã che", async () => {
  const r = await routeGia();
  const g = hopGh({ thoat: 1, stderr: `auth that bai voi ${TOKEN}` });
  const ra = [];
  try {
    r.tt.than = thanVoi({ pushed: T });
    const k = await chayLuot({ url: r.url, token: TOKEN, ghBin: g.bin, bayGio: gio(T, 200), ghEnv: g.env, ghi: (s) => ra.push(s) });
    assert.equal(k.ma, 1);
    assert.ok(ra.some((s) => s.includes("***")), "thông điệp gh hỏng không qua che");
    assert.ok(![...ra, ...g.goi().map((x) => JSON.stringify(x))].join("\n").includes(TOKEN), "token lộ");
    assert.equal(che(`a${TOKEN}b`, TOKEN), "a***b");
  } finally {
    await r.dong();
  }
});

test("AC-6 kiểm tĩnh: dead-man.mjs và lib/dead-man.mjs chỉ import node:* hay đường tương đối", () => {
  for (const tep of ["dead-man.mjs", "lib/dead-man.mjs", "lib/canh-bao/gui.mjs"]) {
    const nguon = readFileSync(path.join(HERE, tep), "utf8");
    const nap = [...nguon.matchAll(/^\s*import\s[^"']*["']([^"']+)["']/gm)].map((m) => m[1]);
    const la = nap.filter((x) => !x.startsWith("node:") && !x.startsWith("./") && !x.startsWith("../"));
    assert.deepEqual(la, [], `${tep} nạp gói ngoài`);
  }
});

test("AC-5 dm-s03 đang mở, facts quá 90′ rồi tươi lại: giữ nguyên issue, không mở bản trùng (Ngoài hợp đồng vòng 1)", async () => {
  // Chuỗi DOWN từ T, không nối lại tới lượt 9. Facts tươi lượt 0–3, cũ dần lượt 4–7 (đẩy cuối T+115′), tươi lại lượt 8–9;
  // lượt 10 S03 nối lại.
  const thanLuot = (i, bayGio) =>
    thanVoi({
      pushed: i >= 4 && i <= 7 ? gio(T, 115) : gio(bayGio, -5),
      connected: i < 10 ? false : true,
      down: i < 10 ? T : null,
    });
  const k = await chuoiLuot({ khoa: "dm-s03", soLuot: 11, t0: T, thanLuot });
  const s03 = k.issues.filter((i) => i.body.startsWith("canh-bao-khoa: dm-s03\n"));
  assert.equal(s03.length, 1, `một chuỗi đứt mở ${s03.length} issue dm-s03`);
  assert.equal(k.moLuot, 2);
  assert.equal(k.dongLuot, 10, "dm-s03 đóng trước khi S03 nối lại");
  const facts = k.issues.filter((i) => i.body.startsWith("canh-bao-khoa: dm-facts\n"));
  assert.equal(facts.length, 1, "dm-facts phải mở đúng một lần khi facts cũ");
});

test("AC-4 xet: facts cũ thì dm-s03 vào khongXet (trạng thái S03 trên cloud đã cũ)", () => {
  const r = xet({ than: than({ tuoi: 91, connected: false, s03: 61 }), bayGio: T0 });
  assert.deepEqual([...r.khongXet], ["dm-s03"]);
  assert.deepEqual([...xet({ than: than({ tuoi: 10, connected: false, s03: 61 }), bayGio: T0 }).khongXet], []);
});

test("AC-4 xet: dm-s03 chỉ hết khi connected === true; null, false chưa quá 60′, thiếu down_since là chưa biết (Ngoài hợp đồng vòng 2)", () => {
  const kx = (o) => [...xet({ than: than(o), bayGio: T0 }).khongXet];
  assert.deepEqual(kx({ connected: true }), [], "nối lại thật");
  assert.deepEqual(kx({ connected: null }), ["dm-s03"], "connected null");
  assert.deepEqual(kx({ connected: false, s03: 59 }), ["dm-s03"], "false chưa quá 60′");
  assert.deepEqual(kx({ connected: false, s03: null }), ["dm-s03"], "false thiếu down_since");
  assert.deepEqual(kx({ connected: false, s03: 61 }), [], "đang trong do — không được nuốt lệnh mở");
});

test("AC-5 dm-s03 đang mở, facts tươi mà connected null: giữ issue, không mở bản trùng", async () => {
  // Chuỗi DOWN từ T; lượt 3–7 bản tin mang connected null, down_since null; lượt 8–9 lại false; lượt 10 nối lại.
  const thanLuot = (i, bayGio) =>
    thanVoi({
      pushed: gio(bayGio, -5),
      connected: i >= 3 && i <= 7 ? null : i < 10 ? false : true,
      down: i >= 3 && i <= 7 ? null : i < 10 ? T : null,
    });
  const k = await chuoiLuot({ khoa: "dm-s03", soLuot: 11, t0: T, thanLuot });
  const s03 = k.issues.filter((i) => i.body.startsWith("canh-bao-khoa: dm-s03\n"));
  assert.equal(s03.length, 1, `một chuỗi đứt mở ${s03.length} issue dm-s03`);
  assert.equal(k.moLuot, 2);
  assert.equal(k.dongLuot, 10, "dm-s03 đóng trước khi S03 nối lại");
});
