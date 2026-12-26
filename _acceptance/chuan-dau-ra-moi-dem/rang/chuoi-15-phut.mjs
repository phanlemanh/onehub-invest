// chuoi-15-phut.mjs <cây ở 1f98ef2bb> — E11 (AC-6). Chỉ chạy trên DB chép của lượt.
// Chạy do-lam-giau.mjs --write bản cũ hai lần cho tới điểm nghỉ (lượt lặp trong ngày không đổi gì), rồi bản mới từ đúng điểm ấy; so dòng, mã thoát.
import { spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { chotDbThu } from "../../../pipeline/lib/db-thu-chot.mjs";

const REPO = process.cwd(), CU = process.argv[2];
const DB = chotDbThu({ ten: "chuoi-15-phut" });
const pg = createRequire(path.join(REPO, "app/package.json"))("pg");
const c = new pg.Client({ connectionString: DB });
await c.connect();
const TAM = mkdtempSync(path.join(tmpdir(), "c2-e11-"));
let hong = 0;
const xet = (ten, dat, chu = "") => { if (!dat) hong++; console.log(`${dat ? "ĐẠT  " : "HỎNG "} ${ten}${chu ? `: ${chu}` : ""}`); };
const GIO = new Date();
const env = { ...process.env, NK2_NOW: GIO.toISOString() };

/** Cây chép của bản hiện tại; `moiDem` thay bước mới, `lenh` thay lệnh chuẩn đầu ra, `sua` đổi chữ của do-lam-giau.mjs. */
function cay({ moiDem, lenh } = {}) {
  const t = mkdtempSync(path.join(TAM, "cay-"));
  for (const [m, rieng] of [["scripts", ["chuan-dau-ra"]], ["pipeline", ["do-lam-giau.mjs", "logs"]]]) {
    mkdirSync(path.join(t, m));
    for (const x of readdirSync(path.join(REPO, m))) if (!rieng.includes(x)) symlinkSync(path.join(REPO, m, x), path.join(t, m, x));
  }
  mkdirSync(path.join(t, "pipeline/logs"));
  cpSync(path.join(REPO, "pipeline/do-lam-giau.mjs"), path.join(t, "pipeline/do-lam-giau.mjs"));
  cpSync(path.join(REPO, "scripts/chuan-dau-ra"), path.join(t, "scripts/chuan-dau-ra"), { recursive: true });
  for (const d of ["collector", "app"]) symlinkSync(path.join(REPO, d), path.join(t, d));
  if (moiDem === null) rmSync(path.join(t, "scripts/chuan-dau-ra/moi-dem.mjs"));
  else if (moiDem) writeFileSync(path.join(t, "scripts/chuan-dau-ra/moi-dem.mjs"), moiDem);
  if (lenh) writeFileSync(path.join(t, "scripts/chuan-dau-ra/chuan-dau-ra.mjs"), lenh);
  return t;
}
const chay = (t, them = [], bien = {}) => { const t0 = Date.now(); const r = spawnSync(process.execPath, [path.join(t, "pipeline/do-lam-giau.mjs"), "--write", ...them], { encoding: "utf8", env: { ...env, ...bien }, timeout: 400e3 }); return { ma: r.status, giay: (Date.now() - t0) / 1e3, out: r.stdout, err: r.stderr }; };
const dong = async () => JSON.stringify((await c.query(`SELECT check_name, entity, status, detail FROM dq_check_results WHERE check_name LIKE 'do3-%' OR check_name = 'kho-luot-thu' ORDER BY 1, 2, 4`)).rows);
const trangThai = async () => JSON.stringify((await c.query(`SELECT (SELECT md5(string_agg(x::text, '|' ORDER BY x::text)) FROM (SELECT duong, subject_key, value_key FROM enrichment_value_state) x) a,
  (SELECT md5(string_agg(x::text, '|' ORDER BY x::text)) FROM (SELECT snap_date, duong, subject_key, from_value, to_value, huong FROM enrichment_value_change) x) b`)).rows);
const canh = (r) => (r.err.match(/^JOB WARN \[chuan-dau-ra\]/gm) ?? []).length;

try {
  chay(CU); const a = chay(CU);
  const [d0, s0] = [await dong(), await trangThai()];
  chay(CU);
  xet("điểm nghỉ: bản cũ chạy lại không đổi gì", d0 === await dong() && s0 === await trangThai(), `${JSON.parse(d0).length} dòng`);
  xet("có dòng của cả hai bước", d0.includes("do3-thay-doi") && d0.includes("kho-luot-thu"));
  const nhu = async (ten, r, muon) => { xet(ten, r.ma === muon && d0 === await dong() && s0 === await trangThai(), `mã ${r.ma}, muốn ${muon}; ${r.giay.toFixed(1)} giây`); return r; };
  await nhu("bản mới, bước mới chạy", chay(cay({ lenh: "process.exit(2)" }), [], { C2_NOW: `${GIO.toISOString().slice(0, 10)}T10:00:00Z` }), a.ma)
    .then((r) => xet("bước mới hỏng in đúng một dòng cảnh báo", canh(r) === 1));
  await nhu("bước mới thoát 9", chay(cay({ moiDem: "process.exit(9)" })), a.ma);
  await nhu("tệp bước mới biến mất", chay(cay({ moiDem: null })), a.ma);

  // DO3 hỏng: mã thoát của bản cũ, và bước mới vẫn được gọi
  const goi = path.join(TAM, "goi");
  const b = chay(CU, ["--ngay", "khong-phai-ngay"]);
  const m = chay(cay({ moiDem: `import { writeFileSync } from "node:fs"; writeFileSync(${JSON.stringify(goi)}, "x"); process.exit(9);` }), ["--ngay", "khong-phai-ngay"]);
  xet("DO3 hỏng: mã thoát như bản cũ, bước mới vẫn chạy", b.ma !== 0 && m.ma === b.ma && existsSync(goi), `mã ${b.ma} và ${m.ma}`);

  // Phiên khác giữ bảng đúng lúc bước mới ghi: lệnh giả báo hiệu, phiên này khoá bảng, rồi lệnh trả kết quả.
  const hieu = path.join(TAM, "hieu"), tha = path.join(TAM, "tha");
  const ma = (await c.query("SELECT code FROM source_registry WHERE status = 'active' ORDER BY 1")).rows.map((x) => x.code);
  const o = { verdict: "dat", reasons: [], note: "", measures: [{ verdict: "dat", denominator: 1 }] };
  const j = { sources: ma.map((code) => ({ code, cells: { shape: o, freshness: o, completeness: o, pacing: o }, volume: { day: "x", channels: [{ channel: "scan" }] } })) };
  const t = cay({ lenh: `import { existsSync, writeFileSync } from "node:fs"; writeFileSync(${JSON.stringify(hieu)}, "x");
    while (!existsSync(${JSON.stringify(tha)})) await new Promise((x) => setTimeout(x, 100));
    console.log(JSON.stringify({ ...${JSON.stringify(j)}, now: process.argv[process.argv.indexOf("--now") + 1] }));` });
  const t0 = Date.now();
  const p = spawn(process.execPath, [path.join(t, "pipeline/do-lam-giau.mjs"), "--write"], { env: { ...env, C2_NOW: `${GIO.toISOString().slice(0, 10)}T10:00:00Z` }, stdio: ["ignore", "ignore", "pipe"] });
  let err = ""; p.stderr.on("data", (x) => (err += x));
  const xong = new Promise((x) => p.on("close", x));
  while (!existsSync(hieu) && p.exitCode === null) await new Promise((x) => setTimeout(x, 100));
  await c.query("BEGIN"); await c.query("LOCK TABLE dq_check_results IN ACCESS EXCLUSIVE MODE");
  writeFileSync(tha, "x");
  const mk = await xong, giay = (Date.now() - t0) / 1e3;
  await c.query("ROLLBACK");
  xet("bảng bị giữ: bước mới thôi chờ, chuỗi chạy tiếp", mk === a.ma && giay < 180 && /^JOB WARN \[chuan-dau-ra\].*55P03/m.test(err), `mã ${mk}, ${giay.toFixed(1)} giây`);
  xet("bảng bị giữ: không dòng nào của bước mới", (await c.query("SELECT 1 FROM dq_check_results WHERE check_name = 'scorecard:chuan-dau-ra'")).rowCount === 0 && d0 === await dong());

  // Trần 180 giây là chốt sau cùng: bước mới treo và lờ SIGTERM vẫn bị dừng.
  const treo = chay(cay({ moiDem: `process.on("SIGTERM", () => {}); setInterval(() => {}, 1e3);` }));
  await nhu("bước mới treo hẳn", treo, a.ma);
  xet("bước mới treo hẳn: dừng ở 180 giây, in một dòng", treo.giay >= 180 && treo.giay < 240 && canh(treo) === 1, `${treo.giay.toFixed(1)} giây`);
} finally { await c.query("ROLLBACK").catch(() => {}); await c.end(); rmSync(TAM, { recursive: true, force: true }); }

// Hai tệp test sẵn có, ở cây cũ rồi cây mới: đều xanh, số ca và số ca bỏ qua như nhau.
const boTest = (g) => { const e = { ...process.env }; delete e.NODE_TEST_CONTEXT; const r = spawnSync(process.execPath, ["--test", "--test-concurrency=1", "--test-reporter=tap", "scripts/do-lam-giau.test.mjs", "scripts/nguon-kho.test.mjs"], { cwd: path.join(g, "pipeline"), encoding: "utf8", env: e, maxBuffer: 1 << 27 });
  const so = (k) => Number(r.stdout.match(new RegExp(`^# ${k} (\\d+)`, "m"))?.[1]); const x = { ma: r.status, pass: so("pass"), fail: so("fail"), skipped: so("skipped") }; if (r.status) console.log(r.stdout.split("\n").filter((l) => /^\s*not ok/.test(l)).join("\n")); return x; };
const [cu, moi] = [boTest(CU), boTest(REPO)];
xet("hai tệp test sẵn có", moi.ma === 0 && moi.pass > 0 && JSON.stringify(cu) === JSON.stringify(moi), `cũ ${JSON.stringify(cu)}, mới ${JSON.stringify(moi)}`);
console.log(hong ? `CHƯA ĐẠT: ${hong} mục` : "ĐẠT: mọi mục");
process.exitCode = hong ? 1 : 0;
