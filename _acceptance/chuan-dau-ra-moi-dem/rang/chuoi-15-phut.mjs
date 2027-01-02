// chuoi-15-phut.mjs <cây ở 1f98ef2bb> — E11 (AC-6). Chỉ chạy trên DB chép của lượt.
// Xoá dòng của kỳ này rồi chạy do-lam-giau.mjs --write bản cũ hai lần cho tới điểm nghỉ (lượt lặp trong ngày không đổi gì). Từ đúng điểm ấy: bản mới phải tự ghi lại
// được các dòng ấy, và mọi kiểu hỏng của bước mới không đổi dòng nào, không đổi mã thoát. Dòng của ngày khác trên DB chép giữ nguyên.
import { spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { chotDbThu } from "../../../pipeline/lib/db-thu-chot.mjs";
import { ngayVn, tuanIso } from "../../../pipeline/lib/do-hang-ngay.mjs";

const REPO = process.cwd(), CU = process.argv[2];
const DB = chotDbThu({ ten: "chuoi-15-phut" });
// Kỳ đang đo chốt một lần. Qua nửa đêm thì hai bước cũ ghi sang ngày khác, so không còn nghĩa: không đo được, không phải hỏng.
const NGAY = ngayVn(Date.now()), TUAN = tuanIso(NGAY);
const QUA_NGAY = "KHÔNG ĐO ĐƯỢC: lượt vắt qua nửa đêm, chạy lại";
class QuaNgay extends Error {}
class DungSom extends Error {}
const conNgay = () => { if (ngayVn(Date.now()) !== NGAY) throw new QuaNgay(); };
if (Date.parse(`${NGAY}T00:00:00+07:00`) + 864e5 - Date.now() < 60 * 60e3) { console.log(QUA_NGAY); process.exit(2); }
console.log(`đo ngày ${NGAY}, tuần ${TUAN}`);
const pg = createRequire(path.join(REPO, "app/package.json"))("pg");
const c = new pg.Client({ connectionString: DB });
await c.connect();
const TAM = mkdtempSync(path.join(tmpdir(), "c2-e11-"));
let hong = 0;
const T0 = Date.now();
const xet = (ten, dat, chu = "") => { conNgay(); if (!dat) hong++; console.log(`${Math.round((Date.now() - T0) / 1e3)}s ${dat ? "ĐẠT  " : "HỎNG "} ${ten}${chu ? `: ${chu}` : ""}`); };
const GIO = new Date();
const env = { ...process.env, NK2_NOW: GIO.toISOString() };
const C2_NOW = `${NGAY}T10:00:00Z`; // 17:00 giờ VN của ngày đang đo

/** Cây chép của bản hiện tại; `moiDem` thay bước mới, `lenh` thay lệnh chuẩn đầu ra, `sua` = [chữ cũ, chữ mới] đổi đúng một chỗ của do-lam-giau.mjs. */
function cay({ moiDem, lenh, sua } = {}) {
  const t = mkdtempSync(path.join(TAM, "cay-"));
  for (const [m, rieng] of [["scripts", ["chuan-dau-ra"]], ["pipeline", ["do-lam-giau.mjs", "logs"]]]) {
    mkdirSync(path.join(t, m));
    for (const x of readdirSync(path.join(REPO, m))) if (!rieng.includes(x)) symlinkSync(path.join(REPO, m, x), path.join(t, m, x));
  }
  mkdirSync(path.join(t, "pipeline/logs"));
  const chu = readFileSync(path.join(REPO, "pipeline/do-lam-giau.mjs"), "utf8");
  if (sua && chu.split(sua[0]).length !== 2) throw new Error(`thay ${chu.split(sua[0]).length - 1} chỗ «${sua[0]}» trong do-lam-giau.mjs, phải đúng một`);
  writeFileSync(path.join(t, "pipeline/do-lam-giau.mjs"), sua ? chu.replace(sua[0], () => sua[1]) : chu);
  cpSync(path.join(REPO, "scripts/chuan-dau-ra"), path.join(t, "scripts/chuan-dau-ra"), { recursive: true });
  for (const d of ["collector", "app"]) symlinkSync(path.join(REPO, d), path.join(t, d));
  if (moiDem === null) rmSync(path.join(t, "scripts/chuan-dau-ra/moi-dem.mjs"));
  else if (moiDem) writeFileSync(path.join(t, "scripts/chuan-dau-ra/moi-dem.mjs"), moiDem);
  if (lenh) writeFileSync(path.join(t, "scripts/chuan-dau-ra/chuan-dau-ra.mjs"), lenh);
  return t;
}
const chay = (t, them = [], bien = {}) => { conNgay(); const t0 = Date.now(); const r = spawnSync(process.execPath, [path.join(t, "pipeline/do-lam-giau.mjs"), "--write", ...them], { encoding: "utf8", env: { ...env, ...bien }, timeout: 400e3 }); return { ma: r.status, giay: (Date.now() - t0) / 1e3, out: r.stdout, err: r.stderr }; };
// Dòng của hai bước cũ; `ky`: dòng ấy thuộc ngày hay tuần đang đo.
const TEN_CU = ["do3-thay-doi", "do3-kiem-nguoc", "kho-luot-thu"];
const KY = `CASE check_name WHEN 'do3-thay-doi' THEN detail::jsonb ->> 'ngay' = '${NGAY}' WHEN 'do3-kiem-nguoc' THEN detail::jsonb ->> 'tuan' = '${TUAN}'
  WHEN 'kho-luot-thu' THEN (checked_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = '${NGAY}'::date ELSE false END`;
const dong = async () => JSON.stringify((await c.query(`SELECT check_name, entity, status, detail, ${KY} ky FROM dq_check_results WHERE check_name LIKE 'do3-%' OR check_name = 'kho-luot-thu' ORDER BY 1, 2, 4`)).rows);
const xoaKy = () => { conNgay(); return c.query(`DELETE FROM dq_check_results WHERE ${KY}`); };
// Dòng của bước mới: chỉ ngày đang đo là của lượt này.
const MOI = `check_name = 'scorecard:chuan-dau-ra' AND detail::jsonb ->> 'day'`;
const xoaMoi = async () => { conNgay(); return (await c.query(`DELETE FROM dq_check_results WHERE ${MOI} = $1`, [NGAY])).rowCount; };
const ngayKhac = async () => JSON.stringify((await c.query(`SELECT * FROM dq_check_results WHERE ${MOI} IS DISTINCT FROM $1 ORDER BY id`, [NGAY])).rows);
const trangThai = async () => JSON.stringify((await c.query(`SELECT (SELECT md5(string_agg(x::text, '|' ORDER BY x::text)) FROM (SELECT duong, subject_key, value_key FROM enrichment_value_state) x) a,
  (SELECT md5(string_agg(x::text, '|' ORDER BY x::text)) FROM (SELECT snap_date, duong, subject_key, from_value, to_value, huong FROM enrichment_value_change) x) b`)).rows);
const canh = (r) => (r.err.match(/^JOB WARN \[chuan-dau-ra\]/gm) ?? []).length;

try {
  const khac0 = await ngayKhac();
  console.log(`đã xoá ${await xoaMoi()} dòng của bước mới, ngày ${NGAY}`);
  await xoaKy();
  chay(CU); const a = chay(CU);
  const [d0, s0] = [await dong(), await trangThai()];
  chay(CU);
  xet("điểm nghỉ: bản cũ chạy lại không đổi gì", d0 === await dong() && s0 === await trangThai(), `${JSON.parse(d0).length} dòng`);
  xet("có dòng của cả hai bước", d0.includes("do3-thay-doi") && d0.includes("kho-luot-thu"));

  // Ghi lại: xoá dòng của kỳ này, chạy một bản, so với điểm nghỉ. Bản bỏ một bước phải thiếu đúng dòng của bước ấy, nếu không thì phép so này không thấy gì.
  const ghiLai = async (ten, t, thieu = []) => {
    await xoaKy();
    const dem = (rows) => TEN_CU.map((x) => rows.filter((r) => r.ky && r.check_name === x).length);
    const sauXoa = dem(JSON.parse(await dong())).reduce((x, y) => x + y, 0);
    const r = chay(t);
    const co = JSON.parse(await dong()), muon = JSON.parse(d0).filter((x) => !(x.ky && thieu.includes(x.check_name)));
    const cua = (rows, x) => JSON.stringify(rows.filter((r) => r.check_name === x));
    const lech = TEN_CU.filter((x) => cua(co, x) !== cua(muon, x)), so = dem(co);
    const dat = sauXoa === 0 && r.ma === a.ma && !lech.length && s0 === await trangThai() && TEN_CU.every((x, i) => (so[i] > 0) !== thieu.includes(x));
    xet(`ghi lại, ${ten}`, dat, `${TEN_CU.map((x, i) => `${x} ${so[i]}`).join(", ")}; sau khi xoá ${sauXoa}; mã ${r.ma}${lech.length ? `; lệch điểm nghỉ ở ${lech.join(", ")}` : ""}`);
    return dat;
  };
  const RONG = "// phép ghi lại chỉ xét hai bước cũ";
  if (!(await ghiLai("bản hiện tại", cay({ moiDem: RONG })))) throw new DungSom();
  await ghiLai("bản bỏ NK2", cay({ moiDem: RONG, sua: ["await nguonKhoAnToan(ghi);", ""] }), ["kho-luot-thu"]);
  await ghiLai("bản bỏ DO3", cay({ moiDem: RONG, sua: ["await mainDo3();", ""] }), ["do3-thay-doi", "do3-kiem-nguoc"]);
  await ghiLai("bản cũ", CU);

  const nhu = async (ten, r, muon) => { xet(ten, r.ma === muon && d0 === await dong() && s0 === await trangThai(), `mã ${r.ma}, muốn ${muon}; ${r.giay.toFixed(1)} giây`); return r; };
  const ma = (await c.query("SELECT code FROM source_registry WHERE status = 'active' ORDER BY 1")).rows.map((x) => x.code);
  const o = { verdict: "dat", reasons: [], note: "", measures: [{ verdict: "dat", denominator: 1 }] };
  const j = { sources: ma.map((code) => ({ code, cells: { shape: o, freshness: o, completeness: o, pacing: o }, volume: { day: "x", channels: [{ channel: "scan" }] } })) };
  const cuaMoi = async () => (await c.query(`SELECT entity FROM dq_check_results WHERE ${MOI} = $1 ORDER BY 1`, [NGAY])).rows.map((x) => x.entity);
  const truoc = await cuaMoi();
  await nhu("bản mới, bước mới xong và ghi", chay(cay({ lenh: `console.log(JSON.stringify({ ...${JSON.stringify(j)}, now: process.argv[process.argv.indexOf("--now") + 1] }));` }), [], { C2_NOW }), a.ma)
    .then(async (r) => { const co = await cuaMoi(); xet("bước mới ghi đủ mỗi nguồn đang thu một dòng, không cảnh báo", !truoc.length && ma.length > 0 && co.join() === ma.join() && canh(r) === 0, `${co.length} dòng, ${ma.length} nguồn`); });
  await xoaMoi();
  await nhu("bản mới, lệnh chuẩn đầu ra hỏng", chay(cay({ lenh: "process.exit(2)" }), [], { C2_NOW }), a.ma)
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
  const t = cay({ lenh: `import { existsSync, writeFileSync } from "node:fs"; writeFileSync(${JSON.stringify(hieu)}, "x");
    while (!existsSync(${JSON.stringify(tha)})) await new Promise((x) => setTimeout(x, 100));
    console.log(JSON.stringify({ ...${JSON.stringify(j)}, now: process.argv[process.argv.indexOf("--now") + 1] }));` });
  const t0 = Date.now();
  const p = spawn(process.execPath, [path.join(t, "pipeline/do-lam-giau.mjs"), "--write"], { env: { ...env, C2_NOW }, stdio: ["ignore", "ignore", "pipe"] });
  let err = ""; p.stderr.on("data", (x) => (err += x));
  const xong = new Promise((x) => p.on("close", x));
  while (!existsSync(hieu) && p.exitCode === null) await new Promise((x) => setTimeout(x, 100));
  await c.query("BEGIN"); await c.query("LOCK TABLE dq_check_results IN ACCESS EXCLUSIVE MODE");
  writeFileSync(tha, "x");
  const mk = await xong, giay = (Date.now() - t0) / 1e3;
  await c.query("ROLLBACK");
  xet("bảng bị giữ: bước mới thôi chờ, chuỗi chạy tiếp", mk === a.ma && giay < 180 && /^JOB WARN \[chuan-dau-ra\].*55P03/m.test(err), `mã ${mk}, ${giay.toFixed(1)} giây`);
  xet("bảng bị giữ: không dòng nào của bước mới", (await cuaMoi()).length === 0 && d0 === await dong());

  // Trần 180 giây là chốt sau cùng: bước mới treo và lờ SIGTERM vẫn bị dừng.
  const treo = chay(cay({ moiDem: `process.on("SIGTERM", () => {}); setInterval(() => {}, 1e3);` }));
  await nhu("bước mới treo hẳn", treo, a.ma);
  xet("bước mới treo hẳn: dừng ở 180 giây, in một dòng", treo.giay >= 180 && treo.giay < 240 && canh(treo) === 1, `${treo.giay.toFixed(1)} giây`);
  xet("dòng của bước mới ở ngày khác không đổi", khac0 === await ngayKhac(), `${JSON.parse(khac0).length} dòng`);
} catch (e) {
  if (e instanceof QuaNgay) { console.log(QUA_NGAY); process.exitCode = 2; } else if (!(e instanceof DungSom)) throw e;
} finally { await c.query("ROLLBACK").catch(() => {}); await c.end(); rmSync(TAM, { recursive: true, force: true }); }

if (process.exitCode !== 2) {
  console.log(hong ? `CHƯA ĐẠT: ${hong} mục` : "ĐẠT: mọi mục");
  process.exitCode = hong ? 1 : 0;
}
