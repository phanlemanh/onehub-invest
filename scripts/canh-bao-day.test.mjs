// VH1 canh-bao-day-toi-nguoi — test thuần + đầu-cuối với `gh` GIẢ (ghi sổ lời gọi, giữ sổ issue). Không gọi GitHub thật,
// không Zalo/OpenClaw. Tên test mang tiền tố «VH1-AC-<n> » để khoá config:executors.test.vh1_* lọc đúng.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { DB_MAC_DINH, chayLuot, dbUrlCuaLuot } from "./canh-bao-day.mjs";
import { KHUON_AUTH_FAIL, NGUONG, laGioNgayVN, xet } from "./lib/canh-bao/dieu-kien.mjs";
import { docTinHieu } from "./lib/canh-bao/doc-nguon.mjs";
import { docGoiTin } from "./lib/canh-bao/gui.mjs";
import { KHUON_DONG, soan } from "./lib/canh-bao/soan.mjs";
import { docEntries, soat } from "./lib/canh-bao/soat.mjs";
import { docTrangThai, lapViec } from "./lib/canh-bao/so-viec.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const Z = (s) => new Date(s);

const TRONG = () => ({
  heartbeat: { chuoiDownTu: null, upCuoi: null, reason: null },
  l6: { a: null, b: null, d: null },
  coSong: null,
  l5b: { canhBaoCuoi: null, dbOkCuoi: null },
  factsCuoi: null,
  authFail: new Map(),
  jobFail: new Map(),
  aiCalls: null,
  vang: [],
});
const voi = (sua) => Object.assign(TRONG(), sua);
const coKhoa = (t, bayGio, khoa, o) => xet(t, Z(bayGio), o).do.has(khoa);

// ---------------------------------------------------------------- gh giả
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
if (kb.treoMs) { const t = Date.now() + kb.treoMs; while (Date.now() < t) {} }
if (kb.thoat) { process.stderr.write(kb.stderr || "loi gia"); process.exit(kb.thoat); }
if (a[0] === "repo" && a[1] === "view") { process.stdout.write(String(kb.isPrivate !== false) + "\\n"); process.exit(0); }
if (a[0] === "issue" && a[1] === "list") {
  process.stdout.write(JSON.stringify(issues.filter((i) => i.open).map((i) => ({ body: i.body })))); process.exit(0);
}
if (a[0] === "api" && /dispatches$/.test(a[1])) {
  const p = JSON.parse(stdin).client_payload;
  if (p.viec === "mo") issues.push({ khoa: p.khoa, body: p.than, open: true });
  if (p.viec === "dong") for (const i of issues) if (i.khoa === p.khoa) i.open = false;
  fs.writeFileSync(ISS, JSON.stringify(issues)); process.exit(0);
}
process.stderr.write("gh gia: lenh la " + a.join(" ")); process.exit(9);
`;

function hopCat(kb = {}) {
  const d = mkdtempSync(path.join(os.tmpdir(), "vh1-"));
  const bin = path.join(d, "gh");
  writeFileSync(bin, GH_GIA);
  chmodSync(bin, 0o755);
  writeFileSync(path.join(d, "kich-ban.json"), JSON.stringify(kb));
  const goc = path.join(d, "goc");
  const home = path.join(d, "home");
  mkdirSync(path.join(goc, "pipeline/logs"), { recursive: true });
  mkdirSync(path.join(home, ".openclaw/logs"), { recursive: true });
  process.env.FAKE_GH_DIR = d;
  const nguon = {
    heartbeat: path.join(home, ".openclaw/logs/oneinvest-zalo-pipe.log"),
    alerts: path.join(goc, "pipeline/logs/zalo-watchdog-alerts.log"),
    songState: path.join(goc, "pipeline/logs/zalo-watchdog-song-state"),
    watchdog: path.join(goc, "pipeline/logs/zalo-watchdog.log"),
    cloudSync: path.join(goc, "pipeline/logs/cloud-sync.log"),
    jobLogs: [path.join(goc, "pipeline/logs/job-mau.log")],
  };
  const ghi = (k, s) => writeFileSync(nguon[k] ?? k, s);
  const goi = () => (existsSync(path.join(d, "goi.log")) ? readFileSync(path.join(d, "goi.log"), "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []);
  const ghiDispatch = () => goi().filter((g) => g.argv[0] === "api");
  const kichBan = (k) => writeFileSync(path.join(d, "kich-ban.json"), JSON.stringify(k));
  const chay = (o = {}) => chayLuot({ goc, home, nguon, ghBin: bin, trangThai: path.join(d, "trang-thai.json"), docAiCalls: null, ...o });
  return { d, goc, home, nguon, ghi, goi, ghiDispatch, kichBan, chay };
}
const goiTinCua = (g) => docGoiTin(g.stdin);

// ================================================================= AC-1
test("VH1-AC-1 bảng điều kiện: s03 theo tín hiệu L6 và heartbeat DOWN ngày/đêm ở biên", () => {
  const b = "2026-11-13T03:00:00Z"; // 10:00 VN
  assert.equal(coKhoa(voi({ l6: { a: null, b: Z(b), d: null } }), b, "s03"), true, "L6(b) mới → mở ngay");
  assert.equal(coKhoa(voi({ l6: { a: Z(b), b: null, d: null } }), b, "s03"), true, "L6(a) mới → mở ngay");
  assert.equal(coKhoa(voi({ l6: { a: null, b: null, d: Z(b) } }), b, "s03"), true, "L6(d) mới → mở ngay");
  const down = (tu) => voi({ heartbeat: { chuoiDownTu: Z(tu), upCuoi: null, reason: "stopped" } });
  assert.equal(coKhoa(down("2026-11-13T03:00:00Z"), "2026-11-13T03:30:00Z", "s03"), true, "ngày: DOWN 30′00″ → mở");
  assert.equal(coKhoa(down("2026-11-13T03:00:00Z"), "2026-11-13T03:29:59Z", "s03"), false, "ngày: DOWN 29′59″ → không");
  assert.equal(coKhoa(down("2026-11-13T15:00:00Z"), "2026-11-13T15:59:59Z", "s03"), false, "đêm 22:59 VN: DOWN 59′59″ → không");
  assert.equal(coKhoa(down("2026-11-13T15:00:00Z"), "2026-11-13T16:00:00Z", "s03"), true, "đêm 23:00 VN: DOWN 60′00″ → mở");
  assert.equal(laGioNgayVN(Z("2026-11-12T23:59:00Z")), false, "06:59 VN là đêm");
  assert.equal(laGioNgayVN(Z("2026-11-13T00:00:00Z")), true, "07:00 VN là ngày");
  assert.equal(laGioNgayVN(Z("2026-11-13T14:59:00Z")), true, "21:59 VN là ngày");
  assert.equal(laGioNgayVN(Z("2026-11-13T15:00:00Z")), false, "22:00 VN là đêm");
  const r = xet(down("2026-11-13T03:00:00Z"), Z("2026-11-13T03:30:00Z")).do.get("s03");
  assert.equal(r.reason, "stopped");
  // heartbeat up mà cờ a còn → không hồi (đang đỏ); cờ hết và up mới hơn → không đỏ
  const up = Z("2026-11-13T04:00:00Z");
  assert.equal(coKhoa(voi({ heartbeat: { chuoiDownTu: null, upCuoi: up, reason: null }, l6: { a: Z(b), b: null, d: null }, coSong: new Set(["a"]) }), "2026-11-13T04:05:00Z", "s03"), true, "cờ a còn → vẫn đỏ");
  assert.equal(coKhoa(voi({ heartbeat: { chuoiDownTu: null, upCuoi: up, reason: null }, l6: { a: Z(b), b: null, d: null }, coSong: new Set() }), "2026-11-13T04:05:00Z", "s03"), false, "cờ hết, up mới hơn → hồi");
});

test("VH1-AC-1 bảng điều kiện: facts, model, l5b, job ở biên", () => {
  const f = (phutGiay) => voi({ factsCuoi: new Date(Z("2026-11-13T03:00:00Z").getTime() - phutGiay * 1000) });
  assert.equal(coKhoa(f(120 * 60), "2026-11-13T03:00:00Z", "facts-cu"), false, "facts 120′00″ → không");
  assert.equal(coKhoa(f(120 * 60 + 1), "2026-11-13T03:00:00Z", "facts-cu"), true, "facts 120′01″ → mở");
  const m = (goi, loi, dangMo) => coKhoa(voi({ aiCalls: { goi, loi } }), "2026-11-13T03:00:00Z", "model-hong", { dangMo: new Set(dangMo ? ["model-hong"] : []) });
  assert.equal(m(20, 18), true, "20/18 = 90% → mở");
  assert.equal(m(19, 19), false, "19/19 dưới sàn 20 → không");
  assert.equal(m(20, 17), false, "20/17 = 85% → không");
  assert.equal(m(20, 17, true), true, "đang mở, 85% ≥ 50% → giữ");
  assert.equal(m(20, 9, true), false, "đang mở, 45% < 50% → hồi");
  assert.equal(m(0, 0, true), false, "đang mở, 60′ không lời gọi → hồi");
  const l5 = (canh, ok) => coKhoa(voi({ l5b: { canhBaoCuoi: Z(canh), dbOkCuoi: ok ? Z(ok) : null } }), "2026-11-13T03:10:00Z", "l5b-db");
  assert.equal(l5("2026-11-13T03:00:00Z"), true, "L5b 10′ trước → mở");
  assert.equal(l5("2026-11-13T03:00:00Z", "2026-11-13T03:05:00Z"), false, "db:ok mới hơn → hồi");
  const j = voi({ jobFail: new Map([["job-x", { moi: true, okSau: false }]]) });
  const r = xet(j, Z("2026-11-13T03:00:00Z"), { jobBat: [] });
  assert.equal(r.do.has("job-fail:job-x"), false, "job chưa bật → không việc mở");
  assert.match(r.warn[0], /job-x/);
  assert.equal(xet(j, Z("2026-11-13T03:00:00Z"), { jobBat: ["job-x"] }).do.has("job-fail:job-x"), true, "job bật → mở");
  const a = voi({ authFail: new Map([["S02", Z("2026-11-13T03:00:00Z")]]) });
  assert.equal(coKhoa(a, "2026-11-14T04:59:59Z", "auth-fail-S02"), true, "AUTH FAIL 25h59′ → còn đỏ");
  assert.equal(coKhoa(a, "2026-11-14T05:00:00Z", "auth-fail-S02"), false, "AUTH FAIL 26h → hồi");
});

test("VH1-AC-1 luật hồi hai lượt liền: một dòng up lẻ không đóng", () => {
  const cu = { s03: { mo: true, moLuc: "2026-11-13T01:00:00.000Z", baoCuoi: "2026-11-13T01:00:00.000Z", hoiLien: 0, nguon: "S03" } };
  const l1 = lapViec({ do: new Map(), trangThaiCu: cu, issueMo: new Set(["s03"]), bayGio: Z("2026-11-13T02:00:00Z") });
  assert.equal(l1.viec.length, 0, "hồi 1 lượt → chưa đóng");
  const l1b = lapViec({ do: new Map([["s03", { nguon: "S03", tinHieu: ["heartbeat-DOWN"] }]]), trangThaiCu: l1.trangThaiMoi, issueMo: new Set(["s03"]), bayGio: Z("2026-11-13T02:05:00Z") });
  assert.equal(l1b.viec.length, 0, "đỏ lại sau up lẻ → không mở trùng");
  assert.equal(l1b.trangThaiMoi.s03.hoiLien, 0);
  const l2 = lapViec({ do: new Map(), trangThaiCu: l1.trangThaiMoi, issueMo: new Set(["s03"]), bayGio: Z("2026-11-13T02:05:00Z") });
  assert.deepEqual(l2.viec.map((v) => v.viec), ["dong"], "hồi 2 lượt liền → đóng");
});

// ================================================================= AC-2
test("VH1-AC-2 khử trùng: lặp, mất tệp trạng thái, hai điều kiện", async () => {
  const h = hopCat({ isPrivate: true });
  h.ghi("heartbeat", "2026-11-13T01:09:00.000Z heartbeat zalouser DOWN accs=0/1 reason=stopped\n");
  h.ghi("alerts", "2026-11-13T08:00:30+07:00 WARN S03-SỐNG [b]: auto-restart ...\n");
  const bayGio = Z("2026-11-13T01:05:00Z");
  for (let i = 0; i < 3; i++) assert.equal((await h.chay({ bayGio: new Date(bayGio.getTime() + i * 300000) })).ma, 0);
  const mo = () => h.ghiDispatch().map(goiTinCua).filter((p) => p.viec === "mo");
  assert.equal(mo().filter((p) => p.khoa === "s03").length, 1, "ba lượt → đúng 1 việc mở s03");
  // mất tệp trạng thái: issue đang mở mang khoá → không mở trùng khoá s03
  writeFileSync(path.join(h.d, "trang-thai.json"), "{}");
  await h.chay({ bayGio: new Date(bayGio.getTime() + 15 * 60000) });
  assert.equal(mo().filter((p) => p.khoa === "s03").length, 1, "mở trùng khoá s03 sau khi mất tệp trạng thái");
  // thêm điều kiện thứ hai
  h.ghi("alerts", "2026-11-13T08:00:30+07:00 WARN S03-SỐNG [b]: x\n2026-11-13T08:20:00+07:00 WARN: Postgres :5433 KHÔNG NGHE — x\n");
  await h.chay({ bayGio: Z("2026-11-13T01:22:00Z") });
  assert.deepEqual(new Set(mo().map((p) => p.khoa)), new Set(["s03", "l5b-db"]), "hai điều kiện → hai khoá");
});

// ================================================================= AC-3
test("VH1-AC-3 vòng đời: nhắc ở 6:00 không ở 5:59, đóng khi hồi, tái phát mở mới", () => {
  const doMap = new Map([["s03", { nguon: "S03", tinHieu: ["L6(b)"] }]]);
  const t0 = Z("2026-11-13T01:00:00Z");
  const a = lapViec({ do: doMap, trangThaiCu: {}, bayGio: t0 });
  assert.deepEqual(a.viec.map((v) => v.viec), ["mo"]);
  const b = lapViec({ do: doMap, trangThaiCu: a.trangThaiMoi, bayGio: new Date(t0.getTime() + 6 * 3600e3 - 1000) });
  assert.equal(b.viec.length, 0, "5:59:59 → chưa nhắc");
  const c = lapViec({ do: doMap, trangThaiCu: b.trangThaiMoi, bayGio: new Date(t0.getTime() + 6 * 3600e3) });
  assert.deepEqual(c.viec.map((v) => v.viec), ["nhac"], "6:00:00 → nhắc đúng 1");
  let s = c.trangThaiMoi;
  const dongs = [];
  for (let i = 1; i <= 2; i++) {
    const r = lapViec({ do: new Map(), trangThaiCu: s, bayGio: new Date(t0.getTime() + 7 * 3600e3 + i * 300e3) });
    dongs.push(...r.viec.map((v) => v.viec));
    s = r.trangThaiMoi;
  }
  assert.deepEqual(dongs, ["dong"], "hồi → một việc đóng");
  assert.deepEqual(lapViec({ do: doMap, trangThaiCu: s, bayGio: Z("2026-11-13T10:00:00Z") }).viec.map((v) => v.viec), ["mo"], "tái phát → mở mới");
});

test("VH1-AC-3 tệp trạng thái hỏng không làm chết lượt", () => {
  const d = mkdtempSync(path.join(os.tmpdir(), "vh1-tt-"));
  writeFileSync(path.join(d, "t.json"), "{oops");
  const r = docTrangThai(path.join(d, "t.json"));
  assert.deepEqual(r.trangThai.dieuKien, {});
  assert.match(r.warn, /hỏng/);
});

// ================================================================= AC-4
test("VH1-AC-4 nội dung khuôn đóng, không chép log thô", () => {
  const thoKill = "2026-11-13T08:01:00+07:00 KILL: L3b: group:123456789 requireMention=false";
  const thoDrift = "2026-11-13T01:05:00.000Z alert drift nhom=987654321 thieu";
  const cac = [];
  for (const khoa of ["s03", "l5b-db", "facts-cu", "model-hong", "auth-fail-S02", "job-fail:job-x"]) {
    for (const viec of ["mo", "nhac", "dong"]) {
      cac.push({ khoa, viec, trang_thai: viec === "dong" ? "hoi" : "do", nguon: khoa === "auth-fail-S02" ? "S02" : khoa === "s03" ? "S03" : null, tinHieu: ["L6(b)", thoKill, thoDrift], reason: "stopped", luc: "2026-11-13T01:05:00.000Z" });
    }
  }
  for (const v of cac) {
    const { tieu_de, than } = soan(v);
    for (const l of [tieu_de, ...than.split("\n")]) assert.ok(KHUON_DONG.some((re) => re.test(l)), `dòng không khớp khuôn: «${l}» (${v.khoa} ${v.viec})`);
    const tat = `${tieu_de}\n${than}`;
    for (const nhay of ["123456789", "987654321", "KILL", "group:"]) assert.ok(!tat.includes(nhay), `chép mảnh log thô «${nhay}» vào ${v.khoa}`);
    // đối chứng dương: giờ UTC trùng ngày giờ dòng drift vẫn hợp lệ
    assert.ok(tat.includes("2026-11-13T01:05:00.000Z"));
  }
});

// ================================================================= AC-5
test("VH1-AC-5 soát tầng A chặn trước khi gửi", async () => {
  const entries = docEntries(ROOT);
  assert.ok(entries.length > 0);
  const viec = { khoa: "s03", viec: "mo", trang_thai: "do", nguon: "S03", tinHieu: ["L6(b)"], luc: "2026-11-13T01:05:00.000Z" };
  const sach = { client_payload: { ...soan(viec) } };
  assert.deepEqual(soat([sach], entries).chan, [], "đối chứng dương: nội dung khuôn không bị chặn");
  const ten = entries[0].realName;
  const cay = soat([{ client_payload: { than: `x ${ten} y` } }], entries).chan;
  assert.ok(cay.length > 0, "gửi khi còn tên nguồn");
  assert.ok(cay.every((c) => !c.code.includes(ten) && !c.path.includes(ten)), "dòng chặn không mang tên");
  for (const tk of ["account=abc123", "group:4455667788", "0912345678", "ai@vi.du"]) assert.ok(soat([{ t: tk }], entries).chan.length > 0, `không chặn ${tk.slice(0, 4)}…`);
  assert.equal(soat([sach], []).chan[0].code, "khong-co-danh-sach-ten", "danh sách rỗng → chặn");

  // đầu-cuối: cấy tên vào entries-soát qua một tín hiệu giả không được → cấy vào gói tin bằng entries có token trùng khuôn
  const h = hopCat({ isPrivate: true });
  h.ghi("alerts", "2026-11-13T08:00:30+07:00 WARN S03-SỐNG [b]: x\n");
  const r = await h.chay({ bayGio: Z("2026-11-13T01:05:00Z"), entries: [{ code: "S99", realName: "Kênh", wholeOnly: false }] });
  assert.equal(r.ma, 3, "cấy → thoát 3");
  assert.equal(h.ghiDispatch().length, 0, "0 lời gọi ghi");
  assert.ok(r.dong.some((l) => /^CHẶN \[tầng A\] .+ S99$/.test(l)));
  const r2 = await h.chay({ bayGio: Z("2026-11-13T01:05:00Z") });
  assert.equal(r2.ma, 0);
  assert.equal(h.ghiDispatch().length, 1, "không cấy → gửi");
});

// ================================================================= AC-6
test("VH1-AC-6 khuôn AUTH FAIL và đọc từ log job", async () => {
  assert.ok(KHUON_AUTH_FAIL.test("[bo-thu/vn] AUTH FAIL [S02] 2026-11-27T12:05:08.196Z"));
  for (const sai of ["AUTH FAIL [S2] 2026-11-27T12:05:08.196Z", "AUTH FAIL [S02]", "AUTH FAIL [XX2] 2026-11-27T12:05:08Z"]) assert.ok(!KHUON_AUTH_FAIL.test(sai), sai);
  const h = hopCat({ isPrivate: true });
  h.ghi(h.nguon.jobLogs[0], "[bo-thu/vn] AUTH FAIL [S02] 2026-11-27T12:05:08.196Z\nAUTH FAIL [S2] 2026-11-27T12:05:08.196Z\n");
  await h.chay({ bayGio: Z("2026-11-27T12:10:00Z") });
  let mo = h.ghiDispatch().map(goiTinCua).filter((p) => p.viec === "mo");
  assert.deepEqual(mo.map((p) => p.khoa), ["auth-fail-S02"]);
  h.ghi(h.nguon.jobLogs[0], "[bo-thu/vn] AUTH FAIL [S02] 2026-11-27T12:05:08.196Z\n[b/vn] AUTH FAIL [S05] 2026-11-27T12:11:00.000Z\n");
  await h.chay({ bayGio: Z("2026-11-27T12:15:00Z") });
  mo = h.ghiDispatch().map(goiTinCua).filter((p) => p.viec === "mo");
  assert.deepEqual(mo.map((p) => p.khoa).sort(), ["auth-fail-S02", "auth-fail-S05"]);
});

test("VH1-AC-6 đọc đuôi tệp lớn và vạch nước khi log xoay", async () => {
  const h = hopCat();
  const dongs = [];
  for (let i = 0; i < 10000; i++) dongs.push(`2026-11-13T00:00:00.000Z heartbeat zalouser up accs=1/1 ${"x".repeat(200)}`);
  dongs.push("2026-11-13T01:09:00.000Z heartbeat zalouser DOWN accs=0/1 reason=session");
  h.ghi("heartbeat", `${dongs.join("\n")}\n`);
  const { tinHieu } = await docTinHieu(h.nguon, { bayGio: Z("2026-11-13T02:00:00Z"), duoiByte: 64 * 1024 });
  assert.equal(tinHieu.heartbeat.chuoiDownTu?.toISOString(), "2026-11-13T01:09:00.000Z");
  assert.equal(tinHieu.heartbeat.reason, "session");
  const job = h.nguon.jobLogs[0];
  h.ghi(job, "JOB FAIL [job-x] bước a mã 1\n".repeat(50));
  const lan1 = await docTinHieu(h.nguon, { bayGio: Z("2026-11-13T02:00:00Z"), vachNuoc: {} });
  assert.equal(lan1.tinHieu.jobFail.size, 0, "lần đầu: quá khứ không phải mới");
  h.ghi(job, "JOB FAIL [job-y] bước a mã 1\n"); // ngắn hơn vạch → xoay
  const lan2 = await docTinHieu(h.nguon, { bayGio: Z("2026-11-13T02:00:00Z"), vachNuoc: lan1.vachNuocMoi });
  assert.equal(lan2.tinHieu.jobFail.get("job-y")?.moi, true, "log xoay → vạch về 0, thấy dòng đầu tệp");
});

// ================================================================= AC-9
test("VH1-AC-9 kênh duy nhất: kho riêng tư, gói tin dispatch round-trip, kiểm tĩnh", async () => {
  const h = hopCat({ isPrivate: false });
  h.ghi("alerts", "2026-11-13T08:00:30+07:00 WARN S03-SỐNG [b]: x\n");
  const r = await h.chay({ bayGio: Z("2026-11-13T01:05:00Z") });
  assert.equal(r.ma, 4, "kho công khai → thoát 4");
  assert.equal(h.ghiDispatch().length, 0, "0 lời gọi ghi");
  h.kichBan({ isPrivate: true });
  const bam = createHash("sha256").update(readFileSync(h.nguon.alerts)).digest("hex");
  await h.chay({ bayGio: Z("2026-11-13T01:05:00Z") });
  const ghiG = h.ghiDispatch();
  assert.equal(ghiG.length, 1);
  assert.deepEqual(ghiG[0].argv.slice(0, 2), ["api", "repos/phanlemanh/onehub-coord/dispatches"]);
  const p = docGoiTin(ghiG[0].stdin);
  assert.equal(p.khoa, "s03");
  assert.equal(p.viec, "mo");
  assert.equal(p.trang_thai, "do");
  assert.equal(p.nguon, "S03");
  assert.deepEqual({ tieu_de: p.tieu_de, than: p.than }, soan({ ...p, tinHieu: ["L6(b)"], luc: "2026-11-13T01:05:00.000Z" }));
  assert.throws(() => docGoiTin(JSON.stringify({ event_type: "canh-bao", client_payload: { v: 1, khoa: "s03", viec: "xoa" } })));
  assert.equal(createHash("sha256").update(readFileSync(h.nguon.alerts)).digest("hex"), bam, "tệp log bị ghi");
  // kiểm tĩnh trên chính tệp của bộ đẩy
  assert.deepEqual(kiemTinh([path.join(ROOT, "scripts/canh-bao-day.mjs"), ...readdirSync(path.join(ROOT, "scripts/lib/canh-bao")).map((f) => path.join(ROOT, "scripts/lib/canh-bao", f))]), []);
  const d = mkdtempSync(path.join(os.tmpdir(), "vh1-tinh-"));
  cpSync(path.join(ROOT, "scripts/lib/canh-bao/gui.mjs"), path.join(d, "gui.mjs"));
  writeFileSync(path.join(d, "gui.mjs"), `${readFileSync(path.join(d, "gui.mjs"), "utf8")}\nspawnSync("openclaw", ["send"]);\n`);
  const vp = kiemTinh([path.join(d, "gui.mjs")]);
  assert.equal(vp.length, 1);
  assert.match(vp[0], /gui\.mjs:\d+ spawn «openclaw»/);
});

/** Kiểm tĩnh: import chỉ node:* hoặc đường tương đối; spawn chỉ ghBin/'gh'. Trả danh sách «tệp:dòng lý do». */
function kiemTinh(teps) {
  const vp = [];
  for (const t of teps) {
    readFileSync(t, "utf8").split("\n").forEach((l, i) => {
      const im = l.match(/^\s*import\b.*?from\s+["']([^"']+)["']/);
      if (im && !im[1].startsWith("node:") && !im[1].startsWith(".")) vp.push(`${path.basename(t)}:${i + 1} import «${im[1]}»`);
      for (const m of l.matchAll(/\b(?:spawn|spawnSync|execFile|execFileSync|exec|execSync|fork)\(\s*([^,)]+)/g)) {
        const a = m[1].trim();
        if (a !== "ghBin" && a !== '"gh"' && a !== "'gh'") vp.push(`${path.basename(t)}:${i + 1} spawn «${a.replace(/["']/g, "")}»`);
      }
    });
  }
  return vp;
}

// ================================================================= AC-10
test("VH1-AC-10 gh hỏng: thoát 4, lượt sau gửi lại", async () => {
  for (const kb of [{ thoat: 1, stderr: "server error" }, { treoMs: 3000 }, { thoat: 4, stderr: "not logged in" }]) {
    const h = hopCat({ isPrivate: true });
    h.ghi("alerts", "2026-11-13T08:00:30+07:00 WARN S03-SỐNG [b]: x\n");
    // gh hỏng ở bước gửi: repo view/issue list ok, dispatch hỏng — kịch bản áp cho mọi lệnh nên mô phỏng bằng ghBin bọc
    const bin = path.join(h.d, "gh-hong");
    writeFileSync(bin, `#!/bin/sh\ncase "$1" in api) ${kb.treoMs ? "sleep 3" : `echo '${kb.stderr}' >&2; exit ${kb.thoat}`} ;; *) exec "${path.join(h.d, "gh")}" "$@" ;; esac\n`);
    chmodSync(bin, 0o755);
    const r = await h.chay({ bayGio: Z("2026-11-13T01:05:00Z"), ghBin: bin, tranGiay: 1 });
    assert.equal(r.ma, 4, `kịch bản ${JSON.stringify(kb)}`);
    assert.ok(r.dong.some((l) => l.startsWith("canh-bao: LỖI GỬI")));
    const r2 = await h.chay({ bayGio: Z("2026-11-13T01:10:00Z") });
    assert.equal(r2.ma, 0);
    assert.equal(h.ghiDispatch().map(goiTinCua).filter((p) => p.viec === "mo").length, 1, "lượt sau gửi lại đúng 1 việc mở");
  }
});

test("VH1-AC-10 nguồn vắng và DB chết: WARN, không issue giả, điều kiện khác vẫn xét", async () => {
  const h = hopCat({ isPrivate: true });
  h.ghi("cloudSync", "sync bắt đầu 2026-11-13T00:00:00.000Z\nJOB STEP [cloud-sync] bước push-ops-facts mã 0 giây 3 nhanh 0\n");
  const r = await h.chay({ bayGio: Z("2026-11-13T02:05:00Z") });
  assert.ok(r.dong.some((l) => /«heartbeat» vắng/.test(l)));
  const p = h.ghiDispatch().map(goiTinCua);
  assert.deepEqual(p.map((x) => x.khoa), ["facts-cu"], "facts vẫn xét, không s03 giả");

  const h2 = hopCat({ isPrivate: true });
  h2.ghi("alerts", "2026-11-13T08:00:00+07:00 WARN: Postgres :5433 KHÔNG NGHE — x\n");
  const { docAiCallsPg } = await import("./lib/canh-bao/doc-nguon.mjs");
  const r2 = await h2.chay({ bayGio: Z("2026-11-13T01:05:00Z"), docAiCalls: () => docAiCallsPg("postgres://x:x@127.0.0.1:1/x", ROOT) });
  assert.equal(r2.ma, 0);
  assert.ok(r2.dong.some((l) => /«ai_calls»/.test(l)), "WARN gọi tên ai_calls");
  assert.deepEqual(h2.ghiDispatch().map(goiTinCua).map((x) => x.khoa), ["l5b-db"], "đúng 1 mở l5b-db, không model-hong");
});

test("VH1-AC-10 hai lượt chồng nhau: lượt sau nhường", async () => {
  const h = hopCat({ isPrivate: true });
  writeFileSync(path.join(h.d, "trang-thai.json.lock"), "");
  const r = await h.chay({ bayGio: Z("2026-11-13T01:05:00Z") });
  assert.equal(r.ma, 0);
  assert.match(r.dong[0], /lượt trước còn chạy/);
  assert.equal(h.goi().length, 0);
});

test("VH1-AC-1 ngưỡng là bản duy nhất", () => {
  assert.equal(NGUONG.s03NgayPhut, 30);
  assert.equal(NGUONG.hoiLuotLien, 2);
});

test("VH1-AC-10 lối vào chạy qua symlink (launchd gọi qua ~/dev/one-invest) không câm", () => {
  const d = mkdtempSync(path.join(os.tmpdir(), "vh1-link-"));
  const link = path.join(d, "repo");
  symlinkSync(ROOT, link);
  mkdirSync(path.join(d, "goc/pipeline/logs"), { recursive: true });
  mkdirSync(path.join(d, "home"), { recursive: true });
  const r = spawnSync(process.execPath, [path.join(link, "scripts/canh-bao-day.mjs"), "--thu", "--gio-gia", "2026-11-13T01:05:00Z", "--goc", path.join(d, "goc"), "--home", path.join(d, "home"), "--trang-thai", path.join(d, "tt.json")], { encoding: "utf8", env: { ...process.env, DATABASE_URL: "" } });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /nguồn «heartbeat» vắng/, "chạy qua symlink mà không in gì — lối vào câm");
});

// ================================================================= vòng 2 (S4-r1)
test("VH1-AC-1 job-fail có ca hồi: job bật đỏ rồi lượt kế thoát 0 → đóng sau hai lượt", () => {
  const t0 = Z("2026-11-13T03:00:00Z");
  const r1 = xet(voi({ jobFail: new Map([["job-x", { moi: true, okSau: false }]]) }), t0, { jobBat: ["job-x"] });
  assert.equal(r1.do.has("job-fail:job-x"), true);
  const a = lapViec({ do: r1.do, trangThaiCu: {}, bayGio: t0 });
  assert.deepEqual(a.viec.map((v) => v.viec), ["mo"]);
  let s = a.trangThaiMoi;
  const vs = [];
  for (let i = 1; i <= 2; i++) {
    const r = xet(voi({ jobFail: new Map([["job-x", { moi: false, okSau: true }]]) }), new Date(t0.getTime() + i * 300e3), { jobBat: ["job-x"], dangMo: new Set(Object.keys(s)) });
    assert.equal(r.do.has("job-fail:job-x"), false, "job đã có lượt thoát 0 mà còn đỏ");
    const l = lapViec({ do: r.do, trangThaiCu: s, bayGio: new Date(t0.getTime() + i * 300e3) });
    vs.push(...l.viec.map((v) => v.viec));
    s = l.trangThaiMoi;
  }
  assert.deepEqual(vs, ["dong"], "job-fail hồi → đóng");
});

test("VH1-AC-10 thiếu DATABASE_URL: dùng DB máy thu mặc định, không tắt im model-hong", async () => {
  assert.equal(dbUrlCuaLuot({}), DB_MAC_DINH);
  assert.equal(DB_MAC_DINH, "postgres://oneinvest:oneinvest@localhost:5433/oneinvest");
  assert.equal(dbUrlCuaLuot({ DATABASE_URL: "postgres://x@h:1/y" }), "postgres://x@h:1/y");
  const h = hopCat({ isPrivate: true });
  const cu = process.env.DATABASE_URL;
  process.env.DATABASE_URL = "postgres://x:x@127.0.0.1:1/x";
  try {
    const r = await h.chay({ bayGio: Z("2026-11-13T01:05:00Z"), docAiCalls: undefined });
    assert.ok(r.dong.some((l) => /«ai_calls»/.test(l)), "DB không đọc được mà không có WARN ai_calls");
  } finally {
    if (cu === undefined) delete process.env.DATABASE_URL; else process.env.DATABASE_URL = cu;
  }
});

test("VH1-AC-10 nguồn vắng không đóng issue đang mở như «đã hồi»", () => {
  const cu = { s03: { mo: true, moLuc: "2026-11-13T01:05:00.000Z", baoCuoi: "2026-11-13T01:05:00.000Z", hoiLien: 0, nguon: "S03" } };
  let s = cu;
  const vs = [];
  for (let i = 1; i <= 3; i++) {
    const bg = new Date(Z("2026-11-13T02:00:00Z").getTime() + i * 300e3);
    const r = xet(voi({ vang: ["heartbeat", "alerts"] }), bg);
    assert.ok(r.khongXet.has("s03"));
    const l = lapViec({ do: r.do, khongXet: r.khongXet, trangThaiCu: s, issueMo: new Set(["s03"]), bayGio: bg });
    vs.push(...l.viec.map((v) => v.viec));
    s = l.trangThaiMoi;
  }
  assert.deepEqual(vs, [], "nguồn vắng mà issue s03 bị đóng");
  assert.ok(s.s03, "trạng thái s03 bị bỏ khi nguồn vắng");
  // đối chứng dương: nguồn có mặt và sạch → đóng sau hai lượt
  let s2 = cu;
  const vs2 = [];
  for (let i = 1; i <= 2; i++) {
    const bg = new Date(Z("2026-11-13T02:00:00Z").getTime() + i * 300e3);
    const r = xet(voi({ heartbeat: { chuoiDownTu: null, upCuoi: Z("2026-11-13T01:59:00Z"), reason: null } }), bg);
    const l = lapViec({ do: r.do, khongXet: r.khongXet, trangThaiCu: s2, bayGio: bg });
    vs2.push(...l.viec.map((v) => v.viec));
    s2 = l.trangThaiMoi;
  }
  assert.deepEqual(vs2, ["dong"]);
});

test("VH1-AC-10 không biết dòng up: dòng L6 cũ không mở s03, dòng L6 trong 60′ thì mở", () => {
  const bg = "2026-11-13T05:00:00Z";
  const cu = (phut) => voi({ l6: { a: null, b: new Date(Z(bg).getTime() - phut * 60e3), d: null } });
  assert.equal(coKhoa(cu(180), bg, "s03"), false, "dòng L6(b) 3 giờ trước mở s03 khi không có dòng up");
  assert.equal(coKhoa(cu(61), bg, "s03"), false, "61′ → không");
  assert.equal(coKhoa(cu(60), bg, "s03"), true, "60′ → mở");
  assert.equal(coKhoa(cu(5), bg, "s03"), true, "5′ → mở");
});

test("VH1-AC-5 đầu-cuối từng ca cấy: thoát 3, 0 lời gọi ghi, dòng chặn không mang tên", async () => {
  const entries = docEntries(ROOT);
  const ten = entries.find((e) => e.realName && e.realName.length >= 4)?.realName;
  assert.ok(ten, "sổ nguồn của kho không có tên nào dài ≥ 4 ký tự");
  const cay = [
    { nhan: "tên nguồn thật (sổ nguồn)", chuoi: `Nguồn: ${ten}` },
    { nhan: "account=", chuoi: "account=abc123" },
    { nhan: "group:<số>", chuoi: "group:4455667788" },
    { nhan: "SĐT", chuoi: "liên hệ 0912345678" },
    { nhan: "email", chuoi: "ai@vi.du" },
  ];
  for (const c of cay) {
    const h = hopCat({ isPrivate: true });
    h.ghi("alerts", "2026-11-13T08:00:30+07:00 WARN S03-SỐNG [b]: x\n");
    const r = await h.chay({ bayGio: Z("2026-11-13T01:05:00Z"), soanThu: (v) => { const n = soan(v); return { ...n, than: `${n.than}\n${c.chuoi}` }; } });
    assert.equal(r.ma, 3, `${c.nhan}: không thoát 3`);
    assert.equal(h.ghiDispatch().length, 0, `${c.nhan}: gửi khi còn nội dung cấy`);
    const chan = r.dong.filter((l) => l.startsWith("CHẶN [tầng A]"));
    assert.ok(chan.length > 0, `${c.nhan}: không có dòng chặn`);
    assert.ok(chan.every((l) => !l.includes(ten)), `${c.nhan}: dòng chặn mang tên nguồn`);
  }
  // đối chứng dương cùng hộp cát, không cấy
  const h = hopCat({ isPrivate: true });
  h.ghi("alerts", "2026-11-13T08:00:30+07:00 WARN S03-SỐNG [b]: x\n");
  const r = await h.chay({ bayGio: Z("2026-11-13T01:05:00Z"), soanThu: soan });
  assert.equal(r.ma, 0);
  assert.equal(h.ghiDispatch().length, 1);
});
