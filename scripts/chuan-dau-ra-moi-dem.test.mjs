// node --test scripts/chuan-dau-ra-moi-dem.test.mjs — C2 ghi chỉ số thu thập mỗi đêm (hồ sơ chuan-dau-ra-moi-dem).
// Thế giới thử dùng chung với BT21 (chuan-dau-ra/fixtures/the-gioi-thu.mjs), thêm bảng dq_check_results. Mỗi ca chạy trên CÂY CHÉP có pipeline/logs riêng, nên tệp
// đếm lần thử thật không bị chạm; ca về lịch và về lần hỏng thay lệnh chuẩn đầu ra bằng lệnh giả ghi sổ mỗi lần bị gọi. Chiều đỏ phá một chỗ trên cây chép.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { test as testThuan } from "node:test";

import { findSourceNames } from "../pipeline/lib/mask-source-names.mjs";
import { docSoThu, lietKe } from "./chuan-dau-ra/ban-thu.mjs";
import { TEN_KIEM, chuoiNgay, dungDong, ngayTruoc } from "./chuan-dau-ra/dong-ngay.mjs";
import { DB_URL, HERE, KHO_DIR, NOW, REPO, SO, TAM, TEN, chay, db, ghiBan, iso, pg, sach, test, theGioi, themNguon, truoc } from "./chuan-dau-ra/fixtures/the-gioi-thu.mjs";
import * as xet from "./chuan-dau-ra/xet.mjs";

const BON = ["shape", "freshness", "completeness", "pacing"];
const MA = SO.map((r) => r.code);
const vn = (ngay, gio) => Date.parse(`2026-12-${ngay}T${gio}:00+07:00`);
const TEN_DB = () => new URL(DB_URL).pathname.slice(1);

// ---------- cây chép ----------

/** Cây chép của kho: chuan-dau-ra và do-lam-giau.mjs là tệp thật, phần còn lại trỏ về kho. `pha`: [tệp, chữ cũ, chữ mới], chữ cũ có đúng một lần. */
function cay(...pha) {
  const t = mkdtempSync(path.join(TAM, "cay-"));
  for (const [m, rieng] of [["scripts", ["chuan-dau-ra"]], ["pipeline", ["do-lam-giau.mjs", "logs"]]]) {
    mkdirSync(path.join(t, m));
    for (const x of readdirSync(path.join(REPO, m))) if (!rieng.includes(x)) symlinkSync(path.join(REPO, m, x), path.join(t, m, x));
  }
  mkdirSync(path.join(t, "pipeline/logs"));
  cpSync(path.join(REPO, "pipeline/do-lam-giau.mjs"), path.join(t, "pipeline/do-lam-giau.mjs"));
  cpSync(path.join(HERE, "chuan-dau-ra"), path.join(t, "scripts/chuan-dau-ra"), { recursive: true });
  for (const d of ["collector", "app"]) symlinkSync(path.join(REPO, d), path.join(t, d));
  for (const [tep, cu, moi] of pha) {
    const f = path.join(t, "scripts/chuan-dau-ra", tep), chu = readFileSync(f, "utf8");
    assert.equal(chu.split(cu).length, 2, `chỗ phá phải có đúng một lần trong ${tep}: ${cu}`);
    writeFileSync(f, chu.replace(cu, () => moi));
  }
  return t;
}
const GIA = `import { appendFileSync, readFileSync, writeSync } from "node:fs";
const goc = new URL("../../", import.meta.url), a = process.argv, now = a[a.indexOf("--now") + 1];
appendFileSync(new URL("goi.log", goc), now + " " + process.pid + "\\n");
const { kieu, j } = JSON.parse(readFileSync(new URL("gia.json", goc), "utf8"));
const chu = JSON.stringify({ ...j, now });
if (kieu === "cham") await new Promise((x) => setTimeout(x, 40e3));
if (kieu === "cut") writeSync(1, chu.slice(0, -40)); else if (kieu !== "cam") writeSync(1, chu);
if (kieu === "giet") process.kill(process.pid, "SIGKILL");
process.exit(typeof kieu === "number" ? kieu : kieu === "cam" ? 2 : 0);
`;
/** Thay lệnh chuẩn đầu ra của cây chép bằng lệnh giả. Trả { t, dat(kieu, j), goi() }. */
function giaLenh(t, kieu = "tot", j = ketQua()) {
  writeFileSync(path.join(t, "scripts/chuan-dau-ra/chuan-dau-ra.mjs"), GIA);
  const dat = (k, x = ketQua()) => writeFileSync(path.join(t, "gia.json"), JSON.stringify({ kieu: k, j: x }));
  dat(kieu, j);
  const so = path.join(t, "goi.log");
  return { t, dat, goi: () => (existsSync(so) ? readFileSync(so, "utf8").trim().split("\n").map((l) => l.split(" ")) : []) };
}
/** Kết quả giả của lệnh: `doi` = { mã: { ô: kết luận } }, ô không nêu là đạt. */
function ketQua(ma = MA, doi = {}, chu = "x") {
  return { now: iso(NOW), sources: ma.map((code) => ({ code, status: "active",
    cells: Object.fromEntries(BON.map((o) => {
      const verdict = doi[code]?.[o] ?? "dat";
      return [o, { verdict, reasons: verdict === "dat" ? [] : [chu], note: "", measures: [{ measure: "m", key: null, value: 1, limit: 1, bound: "max", unit: "count", verdict, as_of: null, numerator: 0, denominator: 1 }] }];
    })),
    volume: { day: "2026-12-23", channels: [{ channel: "scan", runs: 1, items: 1, snapshots: 1, unreadable: 0 }] } })) };
}

// ---------- thế giới và cách gọi ----------

async function theGioiC2(ts) {
  const w = await theGioi(ts);
  await db.query(`CREATE TABLE "${w.s}".dq_check_results (LIKE public.dq_check_results INCLUDING ALL)`);
  w.tepMuc = path.join(w.goc, "muc-c2.json");
  return w;
}
const moiTruong = (w, them = {}) => {
  const env = { ...process.env, DATABASE_URL: DB_URL, PGOPTIONS: `-c search_path=${w.s}`, ...them };
  for (const [k, v] of Object.entries(env)) if (v === undefined) delete env[k];
  return env;
};
const KHO = (w) => {
  writeFileSync(w.tepMuc, JSON.stringify(w.muc));
  return ["--goc", w.goc, "--goc-so", path.join(w.goc, KHO_DIR.so), "--muc-chuan", w.tepMuc];
};
const lenh = (t, args, env) => { const r = spawnSync(process.execPath, args.map((a, i) => (i ? a : path.join(t, a))), { encoding: "utf8", env, timeout: 200e3, maxBuffer: 1 << 26 }); return { ma: r.status, out: r.stdout, err: r.stderr }; };
/** Gõ tay (`--thu`, `--ghi-lai`) với lệnh thật hay giả của cây `t`. */
const goTay = (w, t, co, now = NOW, env) => lenh(t, ["scripts/chuan-dau-ra/moi-dem.mjs", co, "--now", iso(now), ...KHO(w)], moiTruong(w, env));
/** Một nhịp của chuỗi 15 phút, đồng hồ giả. */
const nhip = (w, t, now, env) => lenh(t, ["scripts/chuan-dau-ra/moi-dem.mjs", ...KHO(w)], moiTruong(w, { C2_NOW: iso(now), ...env }));
const doc = async (w, dk = "true") => (await db.query(`SELECT * FROM "${w.s}".dq_check_results WHERE ${dk} ORDER BY id`)).rows;
const cua = async (w) => (await doc(w, `check_name = '${TEN_KIEM}'`)).map((r) => ({ ...r, d: JSON.parse(r.detail) }));
const datTrangThai = (w, code, status) => db.query(`UPDATE "${w.s}".source_registry SET status = $2, reason = 'x' WHERE code = $1`, [code, status]);
/** Dòng của ngày `ngay` ghi thẳng vào bảng, đo lúc 11:00. */
async function ghiNgay(w, ngay, ma, doi = {}) {
  for (const d of dungDong({ ...ketQua(ma, doi), now: `${ngay}T04:00:00.000Z` }, ma)) {
    await db.query(`INSERT INTO "${w.s}".dq_check_results (checked_at, check_name, entity, status, detail) VALUES ($1,$2,$3,$4,$5)`, [d.detail.measured_at, d.check_name, d.entity, d.status, JSON.stringify(d.detail)]);
  }
}
const canhBao = (r) => (r.err.match(/^JOB WARN \[chuan-dau-ra\]/gm) ?? []).length;
const thieuMa = (dong, ma) => ma.filter((m) => dong.filter((r) => r.entity === m).length !== 1);
/** Báo cáo buổi sáng trên lược đồ của thế giới, thiếu bảng nào thì đọc bảng trống của public. */
async function baoCao(w, now, daBietCfg = []) {
  const { gom } = await import("./bao-cao-ngay.mjs");
  const c = new pg.Client({ connectionString: DB_URL, options: `-c search_path=${w.s},public` });
  await c.connect();
  try { const k = await gom(c, { now: new Date(now), daBietCfg }); return { q1: k.so.Q1, chuan: k.ngu.dqDo.filter((x) => x.startsWith(TEN_KIEM)), daBiet: k.ngu.daBiet }; } finally { await c.end(); }
}

// ---------------------------------------------------------------- AC-1 --

test("C2-AC-1 mỗi nguồn đang thu một dòng, 28 ô trùng lệnh chuẩn đầu ra", async () => {
  const them = [["S04", "paused"], ["S05", "paused"], ["S07", "paused"], ["S11", "paused"], ["S12", "draft"], ["S13", "completed"]].map(([code, status]) => ({ code, status, reason: "x" }));
  const t = cay();
  for (const kieu of ["mọi ô đạt", "mỗi ô một nguồn lệch"]) {
    const w = await theGioiC2({ so: [...SO, ...them] });
    if (kieu !== "mọi ô đạt") {
      ghiBan(w.goc, "S10", truoc(1), { sua: (m, i) => { delete i[0].sourceId; } });
      await db.query(`UPDATE "${w.s}".source_registry SET cadence_hours = 1 WHERE code = 'S08'`);
      w.muc.S01.completeness[0].min = 99;
      ghiBan(w.goc, "S02", truoc(1), { n: 9 });
    }
    const r = goTay(w, t, "--ghi-lai");
    assert.equal(r.ma, 0, r.err);
    const dong = await cua(w), goc = chay(w);
    if (kieu === "mọi ô đạt") sach(goc);
    assert.deepEqual(dong.map((x) => x.entity), MA);
    assert.deepEqual([...new Set(dong.map((x) => x.d.day))], ["2026-12-24"]);
    let o = 0; const lech = [];
    for (const x of dong) for (const k of BON) { o++; if (x.d.cells[k].verdict !== goc.o(x.entity, k).verdict) lech.push(`${x.entity}/${k}`); }
    console.log(`${kieu}: ${o} ô, lệch ${lech.length}`);
    assert.deepEqual([o, lech], [28, []]);
    for (const x of dong) assert.equal(x.status, BON.every((k) => x.d.cells[k].verdict === "dat") ? "pass" : "fail", x.entity);
    if (kieu !== "mọi ô đạt") for (const [c, k] of [["S10", "shape"], ["S08", "freshness"], ["S01", "completeness"], ["S02", "pacing"]]) assert.equal(dong.find((x) => x.entity === c).d.cells[k].verdict, "lech", `${c}/${k}`);
  }
});
test("C2-AC-1 chiều đỏ: bỏ sót nguồn cuối", async () => {
  const w = await theGioiC2();
  const g = giaLenh(cay(["dong-ngay.mjs", "return maDangThu.map((code) => {", "return maDangThu.slice(0, -1).map((code) => {"]));
  assert.equal(goTay(w, g.t, "--ghi-lai").ma, 0);
  assert.deepEqual(thieuMa(await cua(w), MA), ["S10"]);
});

// ---------------------------------------------------------------- AC-2 --

const TEN_COT = ["measure", "key", "value", "limit", "bound", "unit", "verdict", "numerator", "denominator"];
const gon = (ds) => ds.map((m) => TEN_COT.map((k) => m[k]));
const dongDo = (measure, ds, total = null) => ds.map((value, i) => ({ measure, value, total, run_at: iso(truoc(i * 24)) }));
const nay7 = (sua = {}) => Array.from({ length: 7 }, (_, i) => ({ day: `2026-12-${18 + i}`, runs: 0, items: 0, snapshots: 0, ...(i === 6 ? sua : {}) }));
const tuoi = (x) => ({ code: "S01", city: "hanoi", last: iso(truoc(x.ageHours ?? 0)), ageHours: null, sloHours: 192, status: "fresh", ...x });
const kq = (...ds) => ds.map((verdict) => ({ verdict, reasons: verdict === "dat" ? [] : ["câu"] }));
/** Bốn kết luận ở mỗi trong bốn ô: [tên, ô, kết luận, phần đo], viết trước theo khuôn của bản thiết kế. */
const BANG_DO = () => {
  const thuoc = (kind, min, approved = "x", measure = "units_per_run") => ({ completeness: [{ measure, kind, min, approved }] });
  const tran = (x) => ({ pacing: [{ channel: "scan", approved: "x", ...x }] });
  const canh = (x) => ({ watchdog: { stops: 0, lastOkMin: 5.4, ...x } });
  const mucCanh = { pacing: [{ channel: "watchdog", max_emergency_stops_7d: 0, approved: "x" }] };
  const c = "count", p = "percent", g = "hours", u = "minutes";
  return [
    ["khuôn đạt", xet.xetKhuon({ results: kq("dat", "dat") }), "dat", [["bad_snapshots", null, 0, 0, "max", c, "dat", 0, 2]]],
    ["khuôn lệch", xet.xetKhuon({ results: kq("dat", "hong", "hong", "khong-ro") }), "lech", [["bad_snapshots", null, 2, 0, "max", c, "lech", 2, 4]]],
    ["khuôn không kiểm được bản nào", xet.xetKhuon({ results: kq("khong-ro") }), "khong-do-duoc", [["bad_snapshots", null, null, 0, "max", c, "khong-do-duoc", 0, 1]]],
    ["khuôn không có bản", xet.xetKhuon({ results: [] }), "khong-do-duoc", [["bad_snapshots", null, null, 0, "max", c, "khong-do-duoc", 0, 0]]],
    ["tươi đạt", xet.xetTuoi([tuoi({ ageHours: 0 })]), "dat", [["newest_age_hours", "hanoi", 0, 192, "max", g, "dat", null, null]]],
    ["tươi lệch một thành phố", xet.xetTuoi([tuoi({ ageHours: 2 }), tuoi({ city: "hcmc", ageHours: 200, status: "stale" })]), "lech",
      [["newest_age_hours", "hanoi", 2, 192, "max", g, "dat", null, null], ["newest_age_hours", "hcmc", 200, 192, "max", g, "lech", null, null]]],
    ["tươi chưa khai", xet.xetTuoi([tuoi({ city: null, sloHours: null, status: "no-slo" })]), "chua-khai", [["newest_age_hours", null, null, null, "max", g, "chua-khai", null, null]]],
    ["tươi chưa có dữ liệu", xet.xetTuoi([tuoi({ city: null, status: "none" })]), "khong-do-duoc", [["newest_age_hours", null, null, 192, "max", g, "khong-do-duoc", null, null]]],
    ["S02 lỡ nhịp", xet.xetTuoi([tuoi({ city: "vn", ageHours: 40, sloHours: 36, cadenceHours: 24, newestAgeHours: 40, oldestAgeHours: 100, status: "stale", reason: "lỡ nhịp: x" })], { hanQuay: 192 }), "lech",
      [["newest_age_hours", "vn", 40, 36, "max", g, "lech", null, null], ["oldest_age_hours", "vn", 100, 192, "max", g, "dat", null, null]]],
    ["S02 vòng quay cũ", xet.xetTuoi([tuoi({ city: "vn", ageHours: 300, cadenceHours: 24, newestAgeHours: 5, oldestAgeHours: 300, status: "stale" })], { hanQuay: 192 }), "lech",
      [["newest_age_hours", "vn", 5, 36, "max", g, "dat", null, null], ["oldest_age_hours", "vn", 300, 192, "max", g, "lech", null, null]]],
    ["đủ đạt, thước sàn", xet.xetDu(thuoc("floor", 3), dongDo("units_per_run", [3])), "dat", [["units_per_run", null, 3, 3, "min", c, "dat", null, null]]],
    ["đủ lệch, làm tròn xuống", xet.xetDu(thuoc("recent_best", 95), dongDo("units_per_run", [9496, 10000, 9000])), "lech", [["units_per_run", null, 94.9, 95, "min", p, "lech", 9496, 10000]]],
    ["đủ: 0 thật là 0", xet.xetDu(thuoc("published_total", 100), dongDo("units_per_run", [0], 50)), "lech", [["units_per_run", null, 0, 100, "min", p, "lech", 0, 50]]],
    ["đủ không có mức", xet.xetDu(undefined, dongDo("la_1", [7])), "chua-khai", [["completeness.limit", "la_1", 7, null, "min", c, "chua-khai", null, null]]],
    ["đủ không có gì", xet.xetDu(undefined, []), "chua-khai", [["completeness.limit", null, null, null, "min", c, "chua-khai", null, null]]],
    ["đủ mức chưa ai duyệt", xet.xetDu(thuoc("floor", 3, ""), dongDo("units_per_run", [8])), "chua-khai", [["units_per_run", null, 8, 3, "min", c, "chua-khai", null, null]]],
    ["đủ không có dòng", xet.xetDu(thuoc("floor", 3), []), "khong-do-duoc", [["units_per_run", null, null, 3, "min", c, "khong-do-duoc", null, null]]],
    ["đủ số quá cũ giữ số", xet.xetDu(thuoc("floor", 3), dongDo("units_per_run", [9]), { now: NOW + 200 * 3600e3, hanGio: 192 }), "khong-do-duoc", [["units_per_run", null, 9, 3, "min", c, "khong-do-duoc", null, null]]],
    ["nhịp đạt", xet.xetNhip("S01", tran({ max_runs_per_day: 2, max_items_per_day: 600 }), { scan: { days: nay7({ runs: 1, items: 600, snapshots: 1 }) } }), "dat",
      [["scan.max_runs_per_day", null, 1, 2, "max", c, "dat", null, null], ["scan.max_items_per_day", null, 600, 600, "max", c, "dat", null, null]]],
    ["nhịp lệch số ngày", xet.xetNhip("S08", tran({ max_days_per_week: 0 }), { scan: { days: nay7({ snapshots: 3 }) } }), "lech", [["scan.max_days_per_week", null, 1, 0, "max", c, "lech", null, null]]],
    ["nhịp thiếu trần", xet.xetNhip("S01", undefined, { scan: { days: nay7() } }), "chua-khai", [["scan.limit", null, null, null, "max", c, "chua-khai", null, null]]],
    ["nhịp chưa ai duyệt", xet.xetNhip("S01", tran({ max_runs_per_day: 2, approved: "" }), { scan: { days: nay7({ runs: 1, snapshots: 1 }) } }), "chua-khai", [["scan.max_runs_per_day", null, 1, 2, "max", c, "chua-khai", null, null]]],
    ["bộ canh đạt", xet.xetNhip("S03", mucCanh, canh()), "dat", [["watchdog.max_emergency_stops_7d", null, 0, 0, "max", c, "dat", null, null], ["watchdog.silent_minutes", null, 5, 30, "max", u, "dat", null, null]]],
    ["bộ canh im giữ số", xet.xetNhip("S03", mucCanh, canh({ lastOkMin: 44.2 })), "khong-do-duoc", [["watchdog.max_emergency_stops_7d", null, 0, 0, "max", c, "khong-do-duoc", null, null], ["watchdog.silent_minutes", null, 45, 30, "max", u, "khong-do-duoc", null, null]]],
    ["bộ canh không có nhật ký", xet.xetNhip("S03", mucCanh, { watchdog: { missing: true } }), "khong-do-duoc", [["watchdog.max_emergency_stops_7d", null, null, 0, "max", c, "khong-do-duoc", null, null], ["watchdog.silent_minutes", null, null, 30, "max", u, "khong-do-duoc", null, null]]],
  ];
};
testThuan("C2-AC-2 bảng phần đo: bốn ô × bốn kết luận", () => {
  const thay = new Set();
  for (const [ten, o, verdict, muon] of BANG_DO()) {
    assert.equal(o.verdict, verdict, `${ten}: ${JSON.stringify(o)}`);
    assert.deepEqual(gon(o.measures), muon, ten);
    assert.equal(xet.gopKetLuan(o.measures.map((m) => m.verdict)), o.verdict, `${ten}: gộp phần đo phải ra kết luận của ô`);
    thay.add(`${ten.startsWith("bộ canh") ? "nhịp" : ten.startsWith("S02") ? "tươi" : ten.split(" ")[0].replace(":", "")}/${verdict}`);
  }
  // Ô thứ 16, khuôn × chưa khai, không xảy ra: mức của ô khuôn cố định là 0. Thử mọi tổ hợp tới ba bản.
  const loai = ["dat", "hong", "mien", "khong-ro"], toHop = [[]];
  for (let i = 0; i < 3; i++) toHop.push(...toHop.slice(-(4 ** i)).flatMap((x) => loai.map((l) => [...x, l])));
  assert.equal(new Set(toHop.map(String)).size, 1 + 4 + 16 + 64);
  assert.ok(toHop.every((x) => xet.xetKhuon({ results: kq(...x) }).verdict !== "chua-khai"));
  thay.add("khuôn/chua-khai: không xảy ra");
  assert.equal(thay.size, 16, [...thay].join(" "));
});
const KHO_THU = (ds) => { const goc = mkdtempSync(path.join(TAM, "thu-")); for (const d of Object.values(KHO_DIR)) mkdirSync(path.join(goc, d), { recursive: true }); ds(goc); return (kho = "chinh") => docSoThu(lietKe(path.join(goc, KHO_DIR[kho]), { now: NOW }), { now: NOW }); };
const vo = (dir) => writeFileSync(path.join(dir, "manifest.json"), "{ vỡ");
testThuan("C2-AC-2 số thu của ngày trước", () => {
  const so = KHO_THU((g) => {
    ghiBan(g, "S01", vn("23", "08:00"), { n: 3 }); ghiBan(g, "S01", vn("23", "15:00"), { n: 2 });
    ghiBan(g, "S01", vn("24", "00:30"), { n: 7 }); ghiBan(g, "S01", vn("22", "23:30"), { n: 7 }); // ngày kề hai bên
    for (const [gio, n] of [["08:00", 4], ["12:00", 5], ["16:00", 6]]) { const d = ghiBan(g, "S06", vn("23", gio), { kho: "duoi", n }); if (gio === "12:00") vo(d); }
    for (const gio of ["08:00", "12:00", "16:00"]) vo(ghiBan(g, "S06", vn("23", gio), { kho: "so" }));
  });
  assert.deepEqual(so(), { day: "2026-12-23", runs: 2, items: 5, snapshots: 2, unreadable: 0 });
  assert.deepEqual(so("duoi"), { day: "2026-12-23", runs: 3, items: 10, snapshots: 3, unreadable: 1 });
  assert.deepEqual(so("so"), { day: "2026-12-23", runs: 3, items: null, snapshots: 3, unreadable: 3 });
  assert.deepEqual(KHO_THU(() => {})(), { day: "2026-12-23", runs: 0, items: 0, snapshots: 0, unreadable: 0 });
});
test("C2-AC-2 dòng ghi mang số đo thật, chỗ không có số là null", async () => {
  const w = await theGioiC2();
  ghiBan(w.goc, "S06", vn("23", "12:00"), { n: 3 });
  const t = cay();
  assert.equal(goTay(w, t, "--ghi-lai").ma, 0);
  const o = Object.fromEntries((await cua(w)).map((x) => [x.entity, x.d]));
  const gt = (c, k) => o[c].cells[k].measures.map((m) => [m.measure, m.value, m.limit]);
  assert.deepEqual(gt("S02", "freshness"), [["newest_age_hours", 2, 36], ["oldest_age_hours", 2, 192]]);
  assert.deepEqual(gt("S06", "completeness"), [["regions_36h", 2, 2], ["sale_ads_36h", 4, 4]]);
  assert.deepEqual(gt("S01", "completeness"), [["listings_seen_35d", 3, 3]]);
  assert.deepEqual(gt("S03", "pacing"), [["watchdog.max_emergency_stops_7d", 0, 0], ["watchdog.silent_minutes", 5, 30]]);
  const tiLe = (c) => { const [m] = o[c].cells.completeness.measures; return [m.measure, m.value, m.numerator, m.denominator, m.as_of]; };
  assert.deepEqual(tiLe("S08"), ["units_per_run", 100, 20, 20, iso(truoc(2))]);
  assert.deepEqual(tiLe("S10"), ["projects_per_run", 100, 4, 4, iso(truoc(2))]);
  assert.deepEqual(tiLe("S09"), ["units_vs_published", 100, 9, 9, iso(truoc(2))]);
  assert.deepEqual(tiLe("S01").slice(2), [null, null, null], "thước cửa sổ không có lượt, không có tỉ lệ");
  for (const c of MA) for (const k of BON) assert.equal(xet.gopKetLuan(o[c].cells[k].measures.map((m) => m.verdict)), o[c].cells[k].verdict, `${c}/${k}`);
  assert.deepEqual(o.S06.volume, { day: "2026-12-23", channels: [{ channel: "scan", runs: 1, items: 3, snapshots: 1, unreadable: 0 }, { channel: "tail", runs: 0, items: 0, snapshots: 0, unreadable: 0 }, { channel: "seller", runs: 0, items: 0, snapshots: 0, unreadable: 0 }] });
  assert.deepEqual(o.S01.volume.channels.map((x) => x.channel), ["scan"]);
  assert.ok(o.S01.measured_at === iso(NOW) && o.S01.version === 1);
});
test("C2-AC-2 chiều đỏ: ghi 0 thay cho «không có số»", async () => {
  const chuan = async (t) => {
    const w = await theGioiC2();
    for (const f of ["zalo-watchdog.log", "zalo-watchdog-alerts.log"]) rmSync(path.join(w.goc, "pipeline/logs", f));
    assert.equal(goTay(w, t, "--ghi-lai").ma, 0);
    return (await cua(w)).find((x) => x.entity === "S03").d.cells.pacing.measures.map((m) => m.value);
  };
  assert.deepEqual(await chuan(cay()), [null, null]);
  assert.notDeepEqual(await chuan(cay(["xet.mjs", "value: laSo(value) ? value : null", "value: laSo(value) ? value : 0"])), [null, null]);
});

// ---------------------------------------------------------------- AC-3 --

const KIEM_KHAC = ["kho-luot-thu", "freshness", "do3-thay-doi"];
/** Dòng của ba kiểm khác, detail cùng khuôn ngày: câu xoá thiếu điều kiện tên kiểm sẽ cuốn cả chúng. */
const gieoKhac = async (w, ngay) => { for (const k of KIEM_KHAC) await db.query(`INSERT INTO "${w.s}".dq_check_results (check_name, entity, status, detail) VALUES ($1,'S08','pass',$2)`, [k, JSON.stringify({ day: ngay, measured_at: `${ngay}T04:00:00Z` })]); };
test("C2-AC-3 đo lại thay đúng dòng của hôm nay", async () => {
  const w = await theGioiC2();
  await ghiNgay(w, "2026-12-23", MA); await gieoKhac(w, "2026-12-24"); await gieoKhac(w, "2026-12-23");
  const cu = await doc(w), g = giaLenh(cay());
  assert.equal(goTay(w, g.t, "--ghi-lai").ma, 0);
  g.dat("tot", ketQua(MA, { S06: { shape: "lech" } }));
  assert.equal(goTay(w, g.t, "--ghi-lai", NOW + 60e3).ma, 0);
  const nay = (await cua(w)).filter((x) => x.d.day === "2026-12-24");
  assert.deepEqual([nay.length, thieuMa(nay, MA)], [7, []]);
  assert.equal(nay.find((x) => x.entity === "S06").status, "fail", "phải mang số của lần hai");
  assert.deepEqual((await doc(w)).slice(0, cu.length), cu, "dòng ngày khác, kiểm khác không đổi");
});
test("C2-AC-3 hai lượt cùng lúc, lặp mười lần", async () => {
  const w = await theGioiC2(), g = giaLenh(cay());
  const mot = () => new Promise((x) => spawn(process.execPath, [path.join(g.t, "scripts/chuan-dau-ra/moi-dem.mjs"), "--ghi-lai", "--now", iso(NOW)], { env: moiTruong(w), stdio: "ignore" }).on("close", x));
  for (let i = 0; i < 10; i++) {
    assert.deepEqual(await Promise.all([mot(), mot()]), [0, 0]);
    assert.deepEqual([(await cua(w)).length, thieuMa(await cua(w), MA)], [7, []], `lần ${i + 1}`);
  }
});
const BIEN_NGAY = async (t) => {
  const w = await theGioiC2();
  for (const z of ["2026-12-24T16:59:00Z", "2026-12-24T17:01:00Z"]) assert.equal(goTay(w, t, "--ghi-lai", Date.parse(z)).ma, 0);
  return [...new Set((await cua(w)).map((x) => x.d.day))];
};
test("C2-AC-3 ranh giới ngày là nửa đêm giờ VN", async () => {
  const g = giaLenh(cay());
  assert.deepEqual(await BIEN_NGAY(g.t), ["2026-12-24", "2026-12-25"]);
  const w = await theGioiC2();
  assert.equal(goTay(w, g.t, "--ghi-lai", vn("24", "23:59")).ma, 0);
  assert.equal(nhip(w, g.t, vn("25", "11:00")).ma, 0);
  assert.deepEqual([...new Set((await cua(w)).map((x) => x.d.day))], ["2026-12-24", "2026-12-25"], "dòng của 23:59 không chiếm ngày sau");
});
test("C2-AC-3 chết giữa lúc chèn thì dòng cũ còn nguyên", async () => {
  const w = await theGioiC2(), g = giaLenh(cay());
  assert.equal(goTay(w, g.t, "--ghi-lai").ma, 0);
  const cu = await doc(w);
  await db.query(`CREATE FUNCTION "${w.s}".cham() RETURNS trigger LANGUAGE plpgsql AS $f$ BEGIN IF NEW.entity = 'S08' THEN PERFORM pg_sleep(20); END IF; RETURN NEW; END $f$`);
  await db.query(`CREATE TRIGGER cham BEFORE INSERT ON "${w.s}".dq_check_results FOR EACH ROW EXECUTE FUNCTION "${w.s}".cham()`);
  const p = spawn(process.execPath, [path.join(g.t, "scripts/chuan-dau-ra/moi-dem.mjs"), "--ghi-lai", "--now", iso(NOW)], { env: moiTruong(w), stdio: "ignore" });
  const xong = new Promise((x) => p.on("close", (_, tin) => x(tin)));
  let pid;
  for (let i = 0; i < 100 && !pid; i++) { await new Promise((x) => setTimeout(x, 100)); pid = (await db.query("SELECT pid FROM pg_stat_activity WHERE wait_event = 'PgSleep' AND query LIKE 'INSERT INTO dq_check%' AND datname = current_database()")).rows[0]?.pid; }
  assert.ok(pid, "không bắt được lúc đang chèn");
  p.kill("SIGKILL");
  assert.equal(await xong, "SIGKILL");
  await db.query("SELECT pg_terminate_backend($1)", [pid]);
  assert.deepEqual(await doc(w), cu);
});
test("C2-AC-3 chiều đỏ: ngày theo UTC, xoá không xét tên kiểm", async () => {
  const utc = giaLenh(cay(["dong-ngay.mjs", "day: ngayVn(mocMs)", "day: new Date(mocMs).toISOString().slice(0, 10)"]));
  assert.notDeepEqual(await BIEN_NGAY(utc.t), ["2026-12-24", "2026-12-25"]);
  const w = await theGioiC2(); await gieoKhac(w, "2026-12-24");
  const xoa = giaLenh(cay(["dong-ngay.mjs", "WHERE check_name = $1 ORDER BY id", "WHERE $1::text IS NOT NULL ORDER BY id"]));
  assert.equal(goTay(w, xoa.t, "--ghi-lai").ma, 0);
  assert.equal((await doc(w, `check_name <> '${TEN_KIEM}'`)).length, 0, "bản phá phải cuốn mất dòng của kiểm khác");
});

// ---------------------------------------------------------------- AC-4 --

const BA_HONG = { S01: { completeness: "lech" }, S06: { pacing: "chua-khai" }, S09: { freshness: "khong-do-duoc" } };
const SANG_SAU = vn("25", "07:00");
test("C2-AC-4 nguồn chưa đạt ghi fail, bước vẫn xong, báo cáo sáng đếm đúng ba", async () => {
  const w = await theGioiC2(), g = giaLenh(cay());
  assert.equal(nhip(w, g.t, vn("24", "11:00")).ma, 0);
  const lanh = await baoCao(w, SANG_SAU);
  assert.deepEqual(lanh.chuan, []);
  g.dat("tot", ketQua(MA, BA_HONG));
  const r = goTay(w, g.t, "--ghi-lai", vn("24", "12:00"));
  assert.deepEqual([r.ma, canhBao(r)], [0, 0], r.err);
  assert.deepEqual((await cua(w)).filter((x) => x.status === "fail").map((x) => x.entity), ["S01", "S06", "S09"]);
  const hong = await baoCao(w, SANG_SAU);
  assert.equal(hong.q1 - lanh.q1, 3);
  assert.deepEqual(hong.chuan, ["S01", "S06", "S09"].map((c) => `${TEN_KIEM}:${c}`));
  const biet = (den) => [{ id: "Q1", o: `${TEN_KIEM}:S09`, ly_do: "chờ", den }];
  const con = await baoCao(w, SANG_SAU, biet("2026-12-25"));
  assert.equal(con.q1 - lanh.q1, 2);
  assert.ok(con.daBiet.some((x) => x.includes(`${TEN_KIEM}:S09`)), "ô đã biết vẫn phải được nêu");
  assert.equal((await baoCao(w, SANG_SAU, biet("2026-12-24"))).q1 - lanh.q1, 3, "hết hạn thì tính lại");
  await datTrangThai(w, "S06", "paused");
  assert.deepEqual((await baoCao(w, SANG_SAU)).chuan, ["S01", "S09"].map((c) => `${TEN_KIEM}:${c}`), "nguồn tạm dừng sau lượt đo không bị đếm");
});
test("C2-AC-4 chiều đỏ: coi «không đo được» là đạt", async () => {
  const w = await theGioiC2();
  const g = giaLenh(cay(["dong-ngay.mjs", "c.verdict === KET_LUAN.DAT) ?", "[KET_LUAN.DAT, KET_LUAN.KHONG_DO].includes(c.verdict)) ?"]), "tot", ketQua(MA, BA_HONG));
  assert.equal(goTay(w, g.t, "--ghi-lai").ma, 0);
  assert.equal((await cua(w)).find((x) => x.entity === "S09").status, "pass");
});

// ---------------------------------------------------------------- AC-5 --

const tepLan = (t) => path.join(t, "pipeline/logs/chuan-dau-ra-moi-dem.json");
test("C2-AC-5 kết cục hỏng nào cũng không ghi, không xoá", async () => {
  const thieuO = ketQua(); delete thieuO.sources[3].cells.pacing;
  const khongBan = ketQua(); for (const s of khongBan.sources) s.cells.shape.measures[0].denominator = 0;
  const w = await theGioiC2(), g = giaLenh(cay());
  assert.equal(goTay(w, g.t, "--ghi-lai").ma, 0); // đo tay lúc 10:00
  const cu = await doc(w);
  for (const [ten, kieu, j, env] of [["thoát 2", 2], ["thoát 7", 7], ["bị giết", "giet"], ["quá giờ", "cham", undefined, { C2_TRAN_GIAY: "2" }], ["JSON cụt", "cut"], ["im lặng thoát 2", "cam"],
    ["thiếu một ô", "tot", thieuO], ["thiếu một nguồn", "tot", ketQua(MA.slice(0, -1))], ["mọi nguồn không có bản nào", "tot", khongBan]]) {
    g.dat(kieu, j); rmSync(tepLan(g.t), { force: true });
    const r = nhip(w, g.t, vn("24", "11:00"), env);
    assert.deepEqual([r.ma, canhBao(r)], [1, 1], `${ten}: ${r.out}${r.err}`);
    assert.deepEqual(await doc(w), cu, ten);
    if (kieu === "cham") assert.throws(() => process.kill(Number(g.goi().at(-1)[1]), 0), { code: "ESRCH" }, "lệnh quá giờ phải bị dừng hẳn");
  }
  g.dat("tot"); rmSync(tepLan(g.t), { force: true });
  await db.query(`ALTER TABLE "${w.s}".source_registry RENAME TO so_cat`);
  const r = nhip(w, g.t, vn("24", "11:00"));
  assert.deepEqual([r.ma, canhBao(r)], [1, 1], `sổ nguồn không đọc được: ${r.err}`);
  assert.deepEqual(await doc(w), cu);
});
// Danh sách «đã biết» mẫu: hai nguồn, hạn đúng ngày báo cáo sáng của ca. Danh sách thật đổi theo việc đang xử lý, nên chỉ dùng để chứng nó không che nguồn mất số.
const DA_BIET_MAU = ["S02", "S09"].map((c) => ({ id: "Q1", o: `${TEN_KIEM}:${c}`, ly_do: "chờ", den: "2026-12-25" }));
const DA_BIET_THAT = JSON.parse(readFileSync(path.join(HERE, "bao-cao-ngay/muc-tieu.json"), "utf8")).da_biet;
/** Chạy nhịp 15 phút từ `tu` tới hết ngày. Trả số dòng JOB WARN. */
const caNgay = (w, t, ngay, env) => { let n = 0; for (let k = vn(ngay, "11:00"); k <= vn(ngay, "23:45"); k += 15 * 60e3) n += canhBao(nhip(w, t, k, env)); return n; };
test("C2-AC-5 hỏng cả ngày: ba lần, cách nhau một giờ, một dòng cảnh báo; ngày sau đếm lại", async () => {
  const w = await theGioiC2(), g = giaLenh(cay(), 2);
  assert.equal(caNgay(w, g.t, "24"), 1);
  const gio = g.goi().map(([x]) => Date.parse(x));
  assert.equal(gio.length, 3);
  for (const i of [1, 2]) assert.ok(gio[i] - gio[i - 1] >= 3600e3);
  const sang = await baoCao(w, SANG_SAU);
  assert.deepEqual(sang.chuan, MA.map((c) => `${TEN_KIEM}:${c} (không có số)`));
  // danh sách «đã biết» chỉ che nguồn đo được mà lệch, không che nguồn mất số
  for (const [ten, ds] of [["mẫu", DA_BIET_MAU], ["thật", DA_BIET_THAT]]) assert.deepEqual((await baoCao(w, SANG_SAU, ds)).chuan, sang.chuan, `danh sách ${ten}: nguồn đã biết mà mất số vẫn phải đỏ`);
  assert.equal(canhBao(nhip(w, g.t, vn("25", "11:00"))), 1);
  g.dat("tot");
  assert.equal(nhip(w, g.t, vn("25", "12:00")).ma, 0);
  assert.deepEqual([g.goi().length, thieuMa(await cua(w), MA)], [5, []], "hỏng lần một, xong lần hai");
});
test("C2-AC-5 tệp đếm lần thử", async () => {
  const w = await theGioiC2();
  for (const chu of ["{ vỡ", "[]", "null", `{"${TEN_DB()}":5}`]) {
    const g = giaLenh(cay(), 2);
    writeFileSync(tepLan(g.t), chu);
    for (let k = 11; k < 17; k++) nhip(w, g.t, vn("24", `${k}:00`));
    assert.equal(g.goi().length, 3, `tệp «${chu}»`);
  }
  const khoa = giaLenh(cay(), 2);
  chmodSync(path.join(khoa.t, "pipeline/logs"), 0o555);
  const r = nhip(w, khoa.t, vn("24", "11:00"));
  chmodSync(path.join(khoa.t, "pipeline/logs"), 0o755);
  assert.deepEqual([khoa.goi().length, r.ma, canhBao(r)], [0, 0, 0], r.err);
  assert.match(r.out, /không ghi được tệp đếm lần thử/);

  const khac = giaLenh(cay(), 2);
  const cuaDbKhac = { ngay: "2026-12-24", lan: 3, luc: iso(vn("24", "10:59")), bao: true };
  writeFileSync(tepLan(khac.t), JSON.stringify({ oneinvest: cuaDbKhac }));
  nhip(w, khac.t, vn("24", "11:00"));
  assert.equal(khac.goi().length, 1, "lượt của DB khác không ăn lượt của DB này");
  assert.deepEqual(JSON.parse(readFileSync(tepLan(khac.t), "utf8")).oneinvest, cuaDbKhac);

  const giet = giaLenh(cay(), "cham");
  const p = spawn(process.execPath, [path.join(giet.t, "scripts/chuan-dau-ra/moi-dem.mjs"), ...KHO(w)], { env: moiTruong(w, { C2_NOW: iso(vn("24", "11:00")) }), stdio: "ignore" });
  for (let i = 0; i < 100 && !giet.goi().length; i++) await new Promise((x) => setTimeout(x, 100));
  p.kill("SIGKILL"); process.kill(Number(giet.goi()[0][1]), "SIGKILL");
  assert.equal(JSON.parse(readFileSync(tepLan(giet.t), "utf8"))[TEN_DB()].lan, 1, "lần bị giết vẫn được đếm");
});
for (const ma of ["S02", "S09"]) test(`C2-AC-5 ${ma} đang trong danh sách đã biết mà mất số cả ngày thì báo cáo sáng đỏ`, async () => {
  const nhan = `${TEN_KIEM}:${ma}`;
  const du = await theGioiC2(); await ghiNgay(du, "2026-12-24", MA);
  const lech = await theGioiC2(); await ghiNgay(lech, "2026-12-24", MA, { [ma]: { freshness: "lech" } });
  const mat = await theGioiC2(); await ghiNgay(mat, "2026-12-24", MA.filter((m) => m !== ma));
  const [d, l, m] = [await baoCao(du, SANG_SAU, DA_BIET_MAU), await baoCao(lech, SANG_SAU, DA_BIET_MAU), await baoCao(mat, SANG_SAU, DA_BIET_MAU)];
  assert.deepEqual([d.chuan, l.chuan, m.chuan], [[], [], [`${nhan} (không có số)`]]);
  assert.deepEqual([l.q1 - d.q1, m.q1 - d.q1], [0, 1]);
  assert.ok(l.daBiet.some((x) => x.includes(nhan)), "đo được mà lệch thì vẫn ở mục đã biết");
  assert.ok(!m.daBiet.some((x) => x.includes(nhan)), "mất số thì không nằm ở mục đã biết");
  assert.deepEqual((await baoCao(mat, SANG_SAU, DA_BIET_THAT)).chuan, m.chuan, "danh sách thật cũng không che nguồn mất số");
});
test("C2-AC-5 chiều đỏ: coi thoát 2 như thoát 1", async () => {
  const w = await theGioiC2(), g = giaLenh(cay(["moi-dem.mjs", "code !== 0 && code !== 1", "code === null"]), 2);
  assert.equal(nhip(w, g.t, vn("24", "11:00")).ma, 0);
  assert.equal((await cua(w)).length, 7);
});

// ---------------------------------------------------------------- AC-6 --

/** Đúng bước của chuỗi 15 phút: do-lam-giau.mjs. Bảng thế giới không có thì đọc bảng trống của public. */
const buocChuoi = (w, t, now, args = ["--write"], env = {}) => lenh(t, ["pipeline/do-lam-giau.mjs", ...args], moiTruong(w, { PGOPTIONS: `-c search_path=${w.s},public`, C2_NOW: iso(now), ...env }));
test("C2-AC-6 chuỗi 15 phút chỉ đo một lần từ giờ mốc", async () => {
  const w = await theGioiC2(), g = giaLenh(cay());
  assert.equal(goTay(w, g.t, "--ghi-lai", vn("24", "00:30")).ma, 0);
  const so = () => g.goi().length;
  assert.equal(so(), 1);
  buocChuoi(w, g.t, vn("24", "10:59")); assert.equal(so(), 1, "một phút trước giờ mốc");
  const r = buocChuoi(w, g.t, vn("24", "11:00")); assert.equal(so(), 2, `đúng giờ mốc, dòng gõ tay lúc 00:30 không chiếm lượt: ${r.out}${r.err}`);
  assert.deepEqual([...new Set((await cua(w)).map((x) => x.d.measured_at))], [iso(vn("24", "11:00"))]);
  buocChuoi(w, g.t, vn("24", "11:15")); assert.equal(so(), 2, "15 phút sau");
  await themNguon(w.s, { code: "S05" }); g.dat("tot", ketQua([...MA, "S05"].sort()));
  buocChuoi(w, g.t, vn("24", "15:00")); assert.equal(so(), 3, "nguồn bật lại thì lượt kế đo lại");
  assert.equal((await cua(w)).length, 8);
  const w2 = await theGioiC2();
  buocChuoi(w2, g.t, vn("24", "11:00"), []);
  assert.deepEqual([so(), (await cua(w2)).length], [3, 0], "không có --write thì không đo");
});
testThuan("C2-AC-6 đồng hồ giả bị từ chối ngoài DB thử", () => {
  const g = giaLenh(cay());
  const r = lenh(g.t, ["scripts/chuan-dau-ra/moi-dem.mjs"], { ...process.env, DATABASE_URL: "postgres://x:x@localhost:1/oneinvest", C2_NOW: iso(NOW) });
  assert.deepEqual([r.ma, g.goi().length], [2, 0], r.err);
  assert.match(r.err, /C2_NOW chỉ nhận khi DB là DB thử/);
  const s = lenh(g.t, ["scripts/chuan-dau-ra/moi-dem.mjs", "--ghi-lai", "--now", iso(NOW)], { ...process.env, DATABASE_URL: "postgres://x:x@localhost:1/oneinvest", C2_NOW: undefined });
  assert.deepEqual([s.ma, g.goi().length], [2, 0], "không ghi số của giờ khác lên DB thật");
});
test("C2-AC-6 chiều đỏ: bỏ bước hỏi «hôm nay đã có dòng»", async () => {
  const w = await theGioiC2(), g = giaLenh(cay(["moi-dem.mjs", "if (du) return", "if (false) return"]));
  nhip(w, g.t, vn("24", "11:00")); nhip(w, g.t, vn("24", "11:15"));
  assert.equal(g.goi().length, 2);
});

// ---------------------------------------------------------------- AC-7 --

const lui = (ngay, n) => Array.from({ length: n }).reduce((a) => [...a, ngayTruoc(a.at(-1))], [ngay]).slice(0, n);
const HOM_NAY = "2026-12-24";
/** Tám chuỗi viết trước: mã → [các ngày có dòng, { ngày: ô hỏng }, số ngày liền, câu lý do]. */
const TAM_CHUOI = {
  S01: [lui(HOM_NAY, 7), {}, 7, "đứt ngày 17/12: không có số"],
  S02: [lui(HOM_NAY, 6), {}, 6, "đứt ngày 18/12: không có số"],
  S03: [lui("2026-12-23", 7), {}, 7, "đứt ngày 16/12: không có số"],
  S05: [lui(HOM_NAY, 7).filter((d) => d !== "2026-12-21"), {}, 3, "đứt ngày 21/12: không có số"],
  S06: [lui(HOM_NAY, 7), { "2026-12-23": { freshness: "lech", pacing: "lech" } }, 1, "đứt ngày 23/12: tươi lệch, nhịp và trần lệch"],
  S08: [lui(HOM_NAY, 7), { "2026-12-24": { completeness: "chua-khai" } }, 0, "đứt ngày 24/12: đủ chưa khai chuẩn"],
  S09: [lui(HOM_NAY, 7), { "2026-12-22": { shape: "khong-do-duoc" } }, 2, "đứt ngày 22/12: đúng khuôn không đo được"],
  S10: [[], {}, 0, "chưa có dòng nào"],
};
async function theGioiChuoi() {
  const w = await theGioiC2({ so: [...SO, { code: "S05" }] });
  for (const [ma, [ngay, hong]] of Object.entries(TAM_CHUOI)) for (const d of ngay) await ghiNgay(w, d, [ma], { [ma]: hong[d] ?? {} });
  return w;
}
const dem = (w, t = REPO, them = [], env) => lenh(t, ["scripts/chuan-dau-ra/chuoi-dat.mjs", "--now", iso(vn("24", "15:00")), ...them], moiTruong(w, env));
const dongDem = (ma, n, chu) => `${ma}  ${n} ngày liền · ${chu}`;
test("C2-AC-7 đếm ngày liền theo bảng viết trước", async () => {
  const w = await theGioiChuoi();
  const muon = Object.entries(TAM_CHUOI).map(([ma, [, , n, chu]]) => dongDem(ma, n, chu));
  const r = dem(w);
  assert.equal(r.ma, 0, r.err);
  assert.deepEqual(r.out.trim().split("\n"), [...muon, "đạt từ 7 ngày liền: 2/8 nguồn đang thu"]);
  const j = JSON.parse(dem(w, REPO, ["--json"]).out);
  assert.deepEqual([j.reached, j.total, j.sources.find((x) => x.code === "S06").cells], [2, 8, ["freshness", "pacing"]]);
  await db.query(`DELETE FROM "${w.s}".dq_check_results WHERE entity = 'S01' AND detail::jsonb ->> 'day' = '2026-12-20'`);
  const sau = dem(w).out.trim().split("\n");
  assert.equal(sau[0], dongDem("S01", 4, "đứt ngày 20/12: không có số"));
  assert.equal(sau.at(-1), "đạt từ 7 ngày liền: 1/8 nguồn đang thu");
  await db.query(`UPDATE "${w.s}".dq_check_results SET detail = '{ vỡ' WHERE entity = 'S01' AND detail::jsonb ->> 'day' = '2026-12-23'`);
  assert.equal(dem(w).out.split("\n")[0], dongDem("S01", 1, "đứt ngày 23/12: không có số"), "dòng hỏng JSON coi như thiếu ngày");
});
test("C2-AC-7 chỉ đọc; DB chết thì thoát 2, không in số 0", async () => {
  const w = await theGioiChuoi(), n = (await doc(w)).length;
  const r = dem(w, cay(["dong-ngay.mjs", "SELECT id, entity, detail FROM dq_check_results WHERE check_name = $1 ORDER BY id", "DELETE FROM dq_check_results WHERE check_name = $1 RETURNING id, entity, detail"]));
  assert.deepEqual([r.ma, r.out], [2, ""]); assert.match(r.err, /25006/);
  assert.equal((await doc(w)).length, n);
  const chet = dem(w, REPO, [], { DATABASE_URL: "postgres://x:x@localhost:1/oneinvest_suite_chet" });
  assert.deepEqual([chet.ma, chet.out], [2, ""]);
  const xa = dem(w, REPO, [], { DATABASE_URL: "postgres://db.example.invalid/oneinvest" }), la = dem(w, REPO, ["--foo"]);
  assert.deepEqual([xa.ma, xa.err.trim(), la.ma, la.err.trim()], [2, "chuoi-dat: DATABASE_URL phải trỏ máy này", 2, "chuoi-dat: tham số không hợp lệ, xem đầu tệp lệnh"]);
});
test("C2-AC-7 chiều đỏ: bỏ qua ngày thiếu dòng", async () => {
  const w = await theGioiChuoi();
  const t = cay(["dong-ngay.mjs", "if (!x) return { ngay, dut: d, thieu: true, oHong: [] };", "if (!x && [...cua.keys()].every((k) => k > d)) return { ngay, dut: d, thieu: true, oHong: [] }; if (!x) { ngay--; continue; }"]);
  assert.match(dem(w, t).out, /^S05  6 ngày liền/m);
});

// ---------------------------------------------------------------- AC-8 --

const mauSo = (r) => r.out.trim().split("\n").at(-1).match(/(\d+)\/(\d+)/).slice(1).map(Number);
async function tamDung(t) {
  const w = await theGioiC2(), g = giaLenh(t);
  const hom = (ngay) => { const r = goTay(w, g.t, "--ghi-lai", vn(ngay, "11:00")); assert.equal(r.ma, 0, r.err); };
  const xem = (ngay) => lenh(g.t, ["scripts/chuan-dau-ra/chuoi-dat.mjs", "--now", iso(vn(ngay, "15:00"))], moiTruong(w));
  for (const n of ["17", "18", "19"]) hom(n);
  await datTrangThai(w, "S06", "paused"); g.dat("tot", ketQua(MA.filter((m) => m !== "S06")));
  hom("20");
  return { w, g, hom, xem };
}
test("C2-AC-8 nguồn tạm dừng không có dòng mới, không vào mẫu số; bật lại đếm từ một", async () => {
  const { w, g, hom, xem } = await tamDung(cay());
  const dong = await cua(w);
  assert.equal(dong.filter((x) => x.d.day === "2026-12-20").length, 6);
  assert.ok(!dong.some((x) => x.d.day === "2026-12-20" && x.entity === "S06"));
  const r = xem("20");
  assert.deepEqual([mauSo(r), r.out.includes("S06"), (r.out.match(/^S\d\d  4 ngày liền/gm) ?? []).length], [[0, 6], false, 6], r.out);
  hom("21");
  await datTrangThai(w, "S06", "active"); g.dat("tot"); hom("22");
  assert.match(xem("22").out, /^S06  1 ngày liền · đứt ngày 21\/12: không có số$/m);
  for (const s of ["draft", "completed", "retired"]) {
    await datTrangThai(w, "S06", s); hom("23");
    assert.deepEqual((await cua(w)).filter((x) => x.d.day === "2026-12-23" && x.entity === "S06"), [], s);
  }
  await db.query(`UPDATE "${w.s}".source_registry SET status = 'paused', reason = 'x'`);
  const truocKhi = (await cua(w)).length, k = nhip(w, g.t, vn("24", "11:00"));
  assert.deepEqual([k.ma, canhBao(k), (await cua(w)).length], [1, 1, truocKhi], "không nguồn nào đang thu");
});
test("C2-AC-8 chiều đỏ: mẫu số lấy từ dòng đã ghi", async () => {
  const { xem } = await tamDung(cay(["chuoi-dat.mjs", "ma = await docDangThu(c);\n    dong = await docDong(c);", "dong = await docDong(c);\n    ma = [...new Set(dong.map((d) => d.code))].sort();"]));
  assert.deepEqual(mauSo(xem("20")), [0, 7]);
});

// ---------------------------------------------------------------- AC-9 --

const TEN_CANH = "Kho Canh Tím", ID_CANH = "canhtimkho";
const SO_CANH = [{ code: "S08", realName: TEN_CANH }, { code: "S08", realName: ID_CANH }, ...Object.entries(TEN).filter(([c]) => c !== "S08" && c !== "S09" && c !== "S10").map(([code, realName]) => ({ code, realName }))];
/** Tên canh nằm ở tên tệp khai trong tệp mô tả: bộ kiểm khuôn nhắc lại tên tệp trong câu lệch, nên nó đi tới lý do của ô «đúng khuôn». */
async function theGioiCanh() {
  const w = await theGioiC2({ so: SO.map((r) => (r.code === "S08" ? { ...r, real: TEN_CANH, ids: [TEN.S08, ID_CANH] } : r)) });
  ghiBan(w.goc, "S01", truoc(1), { sua: (m, i) => { delete i[0].sourceId; i[0].payload[ID_CANH] = TEN_CANH; } });
  ghiBan(w.goc, "S08", truoc(1), { sua: (m) => { m.error = `lỗi ở ${TEN_CANH} ${ID_CANH}`; m.files = [{ name: `${TEN_CANH} ${ID_CANH}.json` }]; } });
  return w;
}
const BO_CHE = ["chuan-dau-ra.mjs", "ketQua: cheSau(kq2, db.ten)", "ketQua: kq2"], BO_SOAT = ["moi-dem.mjs", "if (dong.some((d) => conTen(d, ten)))", "if (false)"];
test("C2-AC-9 không tên nguồn thật ở dòng ghi, nhật ký, --thu, lệnh đếm", async () => {
  const w = await theGioiCanh(), t = cay();
  const thu = goTay(w, t, "--thu"), ghi = goTay(w, t, "--ghi-lai"), d = dem(w, t);
  assert.deepEqual([thu.ma, ghi.ma, d.ma], [0, 0, 0], thu.err + ghi.err + d.err);
  assert.equal(thu.out.trim().split("\n").length, 7);
  const chu = [thu.out, thu.err, ghi.out, ghi.err, d.out, d.err, ...(await doc(w)).flatMap((r) => [r.check_name, r.entity, r.detail])];
  assert.deepEqual(chu.flatMap((x) => findSourceNames(x, SO_CANH)), []);
  assert.match((await cua(w)).find((x) => x.entity === "S08").d.cells.shape.reasons.join("\n"), /manifest\.files 'S08/, "câu lệch mang tên tệp phải tới được dòng ghi, tên đã thành mã");
});
test("C2-AC-9 đối chứng: bỏ bộ che thì tên canh tới đúng đầu ra và dòng ghi, còn bước soát thì không dòng nào", async () => {
  const w = await theGioiCanh(), ho = cay(BO_CHE, BO_SOAT);
  const thu = goTay(w, ho, "--thu"); assert.equal(thu.ma, 0, thu.err);
  assert.ok(findSourceNames(thu.out, SO_CANH).length > 0, "--thu");
  assert.equal(goTay(w, ho, "--ghi-lai").ma, 0);
  assert.ok((await cua(w)).some((x) => findSourceNames(x.detail, SO_CANH).length > 0), "dòng ghi");
  const w2 = await theGioiCanh(), chan = cay(BO_CHE);
  for (const co of ["--thu", "--ghi-lai"]) {
    const r = goTay(w2, chan, co);
    assert.notEqual(r.ma, 0, co);
    assert.deepEqual(findSourceNames(r.out + r.err, SO_CANH), [], co);
  }
  assert.equal((await cua(w2)).length, 0);
});
const RO = async (t) => {
  const w = await theGioiC2({ so: SO.map((r) => (r.code === "S08" ? { ...r, real: TEN_CANH, ids: [TEN.S08, ID_CANH] } : r)) });
  const g = giaLenh(t, "tot", ketQua(MA, { S08: { shape: "lech" } }, `bản \n${TEN_CANH} lệch`));
  const r = nhip(w, g.t, vn("24", "11:00"));
  return { r, n: (await cua(w)).length };
};
test("C2-AC-9 kết quả còn tên thật thì không ghi, cảnh báo không nhắc lại tên", async () => {
  const { r, n } = await RO(cay());
  assert.deepEqual([r.ma, canhBao(r), n], [1, 1, 0], r.err);
  assert.deepEqual(findSourceNames(r.out + r.err, SO_CANH), []);
});
test("C2-AC-9 chiều đỏ: bỏ bước soát", async () => {
  assert.equal((await RO(cay(BO_SOAT))).n, 7);
});

testThuan("C2 bản thu nạp xong sau giờ mốc: tuổi 0, không bao giờ âm", () => {
  const h = (them) => xet.xetTuoi([{ code: "S06", city: "hcmc", last: null, ageHours: -1, sloHours: 36, status: "fresh", ...them }], { hanQuay: 192 });
  assert.deepEqual([h().measures.map((m) => m.value), h().note, h().verdict], [[0], "0/36 giờ", "dat"]);
  assert.deepEqual(h({ newestAgeHours: -1, oldestAgeHours: 5, cadenceHours: 24 }).measures.map((m) => m.value), [0, 5]);
  assert.equal(h({ ageHours: null, status: "none" }).measures[0].value, null);
});
testThuan("C2 chuỗi ngày không vỡ khi nguồn chỉ có dòng của ngày mai", () => {
  assert.deepEqual(chuoiNgay([{ code: "S01", day: "2026-12-25", cells: {} }], "S01", HOM_NAY), { ngay: 0, dut: null, thieu: true, oHong: [] });
});
