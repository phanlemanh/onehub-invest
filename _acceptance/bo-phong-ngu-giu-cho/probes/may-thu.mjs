// may-thu.mjs — E2, E5, E8, E13 (AC-2, AC-5, AC-7, AC-10), chạy trong may-thu.sh trên BẢN CHÉP DB máy thu (tên oneinvest_suite_*). Thứ tự: đưa bản chép về nền của máy
// thu sau DA77, DA81 bằng lệnh bản trước vòng · đếm độc lập (dem-doc-lap.sql) · chiều đỏ · chạy thử · --ghi · --ghi lần hai · lệnh bù · làm tươi bản chiếu · soát diện tích
// danh mục · lùi bằng câu của ap.md · rút lại. Gom mọi lỗi rồi mới thoát 1. Không in mã căn, tên nguồn, tên lần thu.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { doiChieuDanhMuc } from "../../../pipeline/lib/dien-tich-suy-ra.mjs";
import { cauLui, coAp, lechBangThu } from "./tai-lieu.mjs";

const GOC = resolve(import.meta.dirname, "../../..");
const pg = createRequire(join(GOC, "pipeline/package.json"))("pg");
const URL_DB = process.env.DATABASE_URL ?? "";
const DB = URL_DB.split("?")[0].split("/").pop();
if (!/^oneinvest_suite_/.test(DB)) { console.error(`may-thu: chỉ chạy trên bản chép oneinvest_suite_*, có «${DB}»`); process.exit(2); }
// Đầu main lúc nhánh tách: lệnh S16 và lệnh bù trước vòng.
const COMMIT_GOC = "df5dabcc1";
const TRAN_THE = 30;
const loi = [];
const kiem = (dat, chu) => { console.log(`${dat ? "ok" : "ĐỎ"} ${chu}`); if (!dat) loi.push(chu); return dat; };
const giay = (t) => ((Date.now() - t) / 1000).toFixed(1);
const dung = (chu) => { console.error(`may-thu: ${chu}`); process.exit(1); };

const TAM = realpathSync(mkdtempSync(join(tmpdir(), "da84-goc-")));
process.on("exit", () => rmSync(TAM, { recursive: true, force: true }));
execFileSync("tar", ["-x", "-C", TAM], { input: execFileSync("git", ["archive", COMMIT_GOC, "pipeline/lib", "pipeline/scripts", "pipeline/sql", "pipeline/package.json", "pipeline/mappings.yaml"], { cwd: GOC, maxBuffer: 1 << 28 }) });
symlinkSync(join(GOC, "pipeline/node_modules"), join(TAM, "pipeline/node_modules"));

const S16 = "pipeline/scripts/thuoc-tinh-can-s16.mjs", BU = "pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs";
// lệnh chạy với môi trường tối thiểu, HOME trỏ chỗ không có: không khoá cloud nào tới được nó
const MT = { PATH: process.env.PATH, DATABASE_URL: URL_DB, HOME: "/khong-co" };
const goi = (goc, tep, ...a) => spawnSync("node", [join(goc, tep), ...a, "--json"], { env: MT, encoding: "utf8", maxBuffer: 1 << 28 });
function lenh(ten, goc, tep, ...a) {
  const t = Date.now(), r = goi(goc, tep, ...a);
  if (r.status !== 0) dung(`${ten} thoát ${r.status}: ${r.stderr.trim()}`);
  const ra = r.stdout.trim().split("\n");
  console.log(`  ${ten}: ${giay(t)} s`);
  return { json: JSON.parse(ra.pop()), chu: ra.join("\n") };
}
const DO = readFileSync(new URL("dem-doc-lap.sql", import.meta.url), "utf8");
const doc = () => {
  const ra = execFileSync("docker", ["exec", "-i", "-e", "PGPASSWORD=oneinvest", process.env.DB_THU_CONTAINER ?? "one-invest-db", "psql", "-U", "oneinvest", "-h", "localhost", "-q", "-At", "-d", DB, "-v", "ON_ERROR_STOP=1", "-f", "-"],
    { input: DO, encoding: "utf8" }).trim().split("\n").map((l) => l.split("|"));
  return { o: Object.fromEntries(ra.filter((x) => x[0] === "1").map((x) => [x.slice(1, 4).join("|"), Number(x[4])])), tong: Number(ra.find((x) => x[0] === "2")[4]), chieu: Number(ra.find((x) => x[0] === "3")[4]) };
};
const lech = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => (a[k] ?? 0) !== (b[k] ?? 0)).map((k) => `${k}: ${a[k] ?? 0} khác ${b[k] ?? 0}`);
/** Cộng số của SQL theo dự án, hoặc theo «cao · kiểu» như lệnh in. */
const gom = (o, ten) => Object.entries(o).reduce((m, [k, n]) => { const t = ten(k.split("|")); m[t] = (m[t] ?? 0) + n; return m; }, {});
const cuaLenh = (ds) => Object.fromEntries(ds.filter((x) => x.rut).map((x) => [x.ten, x.rut]));

const c = new pg.Client({ connectionString: URL_DB });
await c.connect();
const q = async (s, p) => (await c.query(s, p)).rows;
const mot = async (s, p) => Object.values((await q(s, p))[0])[0];
const bam = (cau) => mot(`SELECT count(*) || ' ' || md5(coalesce(string_agg(z::text, ',' ORDER BY z::text), '')) FROM (${cau}) z`);

// ---- Nền của máy thu sau DA77 và DA81 ----
if (!/ttc-%/.test(await mot(`SELECT pg_get_viewdef('v_toa_l4'::regclass)`))) { await c.query(readFileSync(join(GOC, "db/migrations/181_ban_chieu_bo_so_bu.sql"), "utf8")); console.log("nền: đã áp 181 trên bản chép"); }
/** Ghi nốt bằng lệnh trước vòng, khai đúng số nó vừa tính: đây là dựng lại hiện trạng, không phải phép đo. */
function ghiNen(ten, tep) {
  const { moi, doi, mat } = lenh(`${ten}, chạy thử`, TAM, tep).json.o_ghi;
  if (moi + doi + mat === 0) { console.log(`nền: bản chép đã đủ ${ten}`); return; }
  lenh(`${ten}, --ghi`, TAM, tep, "--ghi", "--du-kien-moi", String(moi), "--du-kien-doi", String(doi), "--du-kien-mat", String(mat));
  console.log(`nền: ${ten} ghi thêm ${moi} ô, đổi ${doi}, mất ${mat}`);
}
ghiNen("lệnh S16 trước vòng", S16);
ghiNen("lệnh bù trước vòng", BU);

// ---- Mốc trước ----
let t = Date.now();
await c.query(`CREATE TEMP TABLE do_gc AS WITH ${DO.split(/^-- <GC>.*$/m)[1].split(/^-- <\/GC>/m)[0]} SELECT * FROM giu_cho`);
await c.query(`CREATE TEMP TABLE do_can AS WITH ${DO.split(/^-- <GC>.*$/m)[1].split(/^-- <\/GC>/m)[0]} SELECT unit_key FROM can_moi`);
await c.query("CREATE UNIQUE INDEX ON do_gc (unit_key)");
await c.query("ANALYZE do_gc");
const CUA_GC = `f.resource_name = 'Unit' AND f.field = 'bedrooms' AND f.method = 'source_field' AND f.evidence ->> 'nguon' = 'S16' AND f.subject_key IN (SELECT unit_key FROM do_gc)`;
const songGc = () => mot(`SELECT count(*)::int FROM field_assertions f WHERE f.retracted_at IS NULL AND ${CUA_GC}`);
const bamKhac = () => bam(`SELECT id FROM field_assertions f WHERE f.retracted_at IS NULL AND NOT (${CUA_GC})`);
const bamDong = () => bam(`SELECT subject_key, field, value, observed_at, evidence_tier, method, evidence, run_id FROM field_assertions f WHERE f.retracted_at IS NULL AND f.resource_name = 'Unit'`);
await c.query("CREATE TEMP TABLE do_truoc AS SELECT * FROM v_chieu_units");
const khacTruoc = await bamKhac(), dongTruoc = await bamDong(), toaTruoc = await bam("SELECT * FROM registry_buildings");
const nhomCua = async () => new Set((await doiChieuDanhMuc(c, {})).nhom.map((x) => `${x.toa}|${x.pn}`));
const nhomTruoc = await nhomCua();
const dl = doc();
console.log(`mốc trước ${giay(t)} s · SQL độc lập: ${dl.tong} dòng sẽ rút · ${await mot("SELECT count(*)::int FROM do_truoc")} căn ở bản chiếu`);
for (const [k, n] of Object.entries(dl.o)) console.log(`  ${k.replaceAll("|", " | ")} | ${n}`);
const chieuTruoc = await mot("SELECT count(*)::int FROM do_truoc r JOIN do_gc USING (unit_key) WHERE r.bedrooms IS NOT NULL");
kiem(chieuTruoc > 0, `chiều đỏ: trước khi rút, ${chieuTruoc} căn giữ chỗ đang có phòng ngủ ở bản chiếu`);
kiem(dl.tong > 0 && (await songGc()) === dl.tong, `SQL độc lập và phép đếm của probe cùng thấy ${dl.tong} dòng`);
const ap = readFileSync(new URL("../ap.md", import.meta.url), "utf8");
const khai = coAp(ap);
if (!khai) dung("ap.md không có lệnh áp kèm số dự kiến");
const soKhai = Number(khai[khai.indexOf("--du-kien-mat") + 1]);
kiem(Math.abs(dl.tong - soKhai) <= soKhai / 100, `tổng ${dl.tong}, ap.md ${soKhai}, trong mức 1%`);

// ---- Chiều đỏ: bản sao lệnh bỏ bước rút riêng ----
const src = readFileSync(join(GOC, S16), "utf8"), RUT = "const rutGc = await rutGiuCho(c, kq.giu_cho, runId);";
if (!src.includes(RUT)) dung("chỗ phá không còn trong mã");
const pha = join(GOC, "pipeline/scripts", `.da84-mt-${process.pid}.mjs`);
writeFileSync(pha, src.replace(RUT, "const rutGc = new Map();"));
try { lenh("bản bỏ bước rút riêng, --ghi", "/", pha, "--ghi"); } finally { rmSync(pha, { force: true }); }
kiem((await songGc()) > 0, `chiều đỏ: bỏ bước rút riêng thì còn ${await songGc()} dòng giữ chỗ sống`);

// ---- Chạy thử, ghi, ghi lần hai ----
const tatCa = () => bam("SELECT id, retracted_at FROM field_assertions WHERE resource_name = 'Unit'");
const tatCaTruoc = await tatCa();
const thu = lenh("chạy thử", GOC, S16);
console.log(thu.chu.slice(thu.chu.indexOf("PHÒNG NGỦ GIỮ CHỖ")));
kiem((await tatCa()) === tatCaTruoc, "chạy thử không để lại dòng nào");
const saiAp = lechBangThu(ap, thu.json.giu_cho);
kiem(!saiAp.length, `bảng của lượt chạy thử ở ap.md khớp đầu ra của lệnh, từng dự án từng cột${saiAp.map((x) => ` · ${x}`).join("")}`);
const dich = lechBangThu(ap.replace("| 4.599 | 4.599 | 4.599 | 4.599 |", "| 3.599 | 3.599 | 3.599 | 3.599 |"), thu.json.giu_cho);
kiem(dich.length === 3 && dich.every((x) => x.startsWith("ocean-park-3")), `chiều đỏ: bớt 1.000 ở một dòng của bảng thì phép so nêu ${dich.length} ô của dòng ấy`);
const quaMuc = goi(GOC, S16, "--ghi");
kiem(quaMuc.status === 3 && (await tatCa()) === tatCaTruoc, `không khai số thì thoát ${quaMuc.status}, không ghi gì`);
const ghi = lenh("--ghi theo lệnh áp của ap.md", GOC, S16, "--ghi", ...khai);
kiem(JSON.stringify(ghi.json.giu_cho) === JSON.stringify(thu.json.giu_cho), "chạy thử và --ghi cùng bộ số");
const g = ghi.json.giu_cho;
const saiDa = lech(cuaLenh(g.du_an), gom(dl.o, (k) => k[0])), saiKieu = lech(cuaLenh(g.kieu), gom(dl.o, (k) => `${k[1]} · ${k[2]}`));
kiem(g.tong.rut === dl.tong && !saiDa.length && !saiKieu.length, `lệnh in rút ${g.tong.rut} dòng, theo dự án và kiểu nhà bằng SQL độc lập${[...saiDa, ...saiKieu].map((x) => ` · ${x}`).join("")}`);
const demRut = async (run) => Object.fromEntries((await q(`SELECT g.du_an || '|' || g.cao || '|' || g.kieu AS k, count(*)::int AS n FROM field_assertions f JOIN do_gc g ON g.unit_key = f.subject_key WHERE f.retract_reason = $1 GROUP BY 1`, [`so-giu-cho:${run}`])).map((x) => [x.k, x.n]));
const saiDb = lech(await demRut(ghi.json.run_id), dl.o);
kiem(!saiDb.length, `dòng rút trong DB theo dự án × cao thấp tầng × mã kiểu nhà bằng SQL độc lập${saiDb.map((x) => ` · ${x}`).join("")}`);
console.log(`  dòng phòng ngủ S16 còn sống ở căn mà không lần thu có giờ nào chứa mã (lệnh không xét): ${await mot("SELECT count(*)::int FROM field_assertions f WHERE f.retracted_at IS NULL AND f.resource_name = 'Unit' AND f.field = 'bedrooms' AND f.method = 'source_field' AND f.evidence ->> 'nguon' = 'S16' AND f.subject_key NOT IN (SELECT unit_key FROM do_can)")}`);
kiem((await songGc()) === 0, `còn ${await songGc()} dòng phòng ngủ S16 sống ở căn giữ chỗ`);
kiem((await bamKhac()) === khacTruoc && ghi.json.dong_moi.tong === 0, "mọi dòng sống khác giữ nguyên, không thêm dòng nào");
const ghi2 = lenh("--ghi lần hai", GOC, S16, "--ghi").json;
kiem(ghi2.giu_cho.tong.rut === 0 && ghi2.dong_moi.tong === 0 && ghi2.rut === 0, `--ghi lần hai: rút ${ghi2.giu_cho.tong.rut}, thêm ${ghi2.dong_moi.tong}`);
const bu = lenh("lệnh bù sau khi rút, xem trước", GOC, BU).json;
kiem(bu.o_ghi.moi + bu.o_ghi.doi + bu.o_ghi.mat === 0, `lệnh bù không đổi ô nào: mới ${bu.o_ghi.moi}, đổi ${bu.o_ghi.doi}, mất ${bu.o_ghi.mat}; ô phòng ngủ giữ chỗ có số ở nguồn khác: có căn ${bu.giu_cho.co_can}, chờ căn ${bu.giu_cho.cho_can}`);

// ---- Bản chiếu lên cloud ----
t = Date.now();
await c.query("SELECT set_config('onehub.danh_ba_khoa', 'khoa-do', false)");
await c.query("SELECT lam_tuoi_ban_chieu()");
console.log(`lam_tuoi_ban_chieu ${giay(t)} s`);
const HITL = "EXISTS (SELECT 1 FROM field_assertions f WHERE f.subject_key = r.unit_key AND f.resource_name = 'Unit' AND f.field = 'bedrooms' AND f.method = 'hitl' AND f.retracted_at IS NULL)";
const con = (await q(`SELECT count(*) FILTER (WHERE NOT ${HITL})::int AS nguon, count(*) FILTER (WHERE ${HITL})::int AS nguoi FROM registry_units r JOIN do_gc USING (unit_key) WHERE r.bedrooms IS NOT NULL`))[0];
kiem(con.nguon === 0, `sau khi làm tươi: ${con.nguon} căn giữ chỗ còn phòng ngủ ở registry_units, ngoài ${con.nguoi} căn có số do người ghi`);
kiem((await bam("SELECT * FROM registry_buildings")) === toaTruoc, "tập toà không đổi");
for (const [cot, ten] of [["unit_key, building_key, floor, status, merged_into", "tập khoá căn"], ["unit_key, living_area", "diện tích"], ["unit_key, bathrooms", "WC"], ["unit_key, property_type", "loại nhà"]]) kiem((await bam(`SELECT ${cot} FROM registry_units`)) === (await bam(`SELECT ${cot} FROM do_truoc`)), `${ten} ở registry_units trùng trước`);
const pnKhac = (bang) => bam(`SELECT unit_key, bedrooms FROM ${bang} WHERE unit_key NOT IN (SELECT unit_key FROM do_gc)`);
kiem((await pnKhac("registry_units")) === (await pnKhac("do_truoc")), "phòng ngủ của căn ngoài diện giữ chỗ trùng trước");

// ---- Soát diện tích danh mục ----
const nhomSau = await nhomCua();
const moThem = (truoc, sau) => [...sau].filter((k) => !truoc.has(k)).length;
const them = moThem(nhomTruoc, nhomSau), dong = [...nhomTruoc].filter((k) => !nhomSau.has(k)).length;
const quaTran = (n, tran) => n > tran;
kiem(nhomTruoc.size > 0, `câu soát diện tích danh mục có ra thẻ: ${nhomTruoc.size}`);
kiem(!quaTran(them, TRAN_THE), `soát diện tích danh mục: ${nhomTruoc.size} → ${nhomSau.size} thẻ, mở thêm ${them}, đóng lại ${dong}, trần mở thêm ${TRAN_THE}`);
kiem(quaTran(them, -1) && !quaTran(TRAN_THE, TRAN_THE) && quaTran(TRAN_THE + 1, TRAN_THE), "chiều đỏ: trần âm một thì đỏ; mở thêm đúng 30 thì đạt, 31 thì đỏ");
const gia = (n) => new Set([...nhomTruoc, ...Array.from({ length: n }, (_, i) => `gia|${i}`)]);
kiem(!quaTran(moThem(nhomTruoc, gia(TRAN_THE)), TRAN_THE) && quaTran(moThem(nhomTruoc, gia(TRAN_THE + 1)), TRAN_THE), "chiều đỏ: cấy 30 thẻ lạ vào tập sau thì đạt, cấy 31 thẻ thì phép so hai tập đỏ");

// ---- Lùi bằng câu của ap.md, rồi rút lại ----
const LUI = cauLui(ap);
if (!LUI) dung("ap.md không có câu lùi");
const lui = async (id) => (await c.query(LUI.replaceAll("<run_id>", id))).rowCount;
kiem((await lui("ttc-0")) === 0 && (await bamDong()) !== dongTruoc, "chiều đỏ: câu lùi với run_id khác chèn 0 dòng, phép so thấy lệch");
const nLui = await lui(ghi.json.run_id);
kiem(nLui === dl.tong && (await bamDong()) === dongTruoc, `câu lùi chèn ${nLui} dòng; căn, trường, giá trị, giờ thu, lớp, phương pháp của mọi dòng sống trùng trước khi ghi`);
const lai = lenh("rút lại sau khi lùi", GOC, S16, "--ghi", ...khai).json;
kiem(lai.giu_cho.tong.rut === dl.tong && !lech(await demRut(lai.run_id), dl.o).length, `rút lại sau khi lùi: ${lai.giu_cho.tong.rut} dòng, cùng bộ số lượt đầu`);
await c.end();
if (loi.length) { console.error(`may-thu: ${loi.length} lỗi\n  ${loi.join("\n  ")}`); process.exit(1); }
console.log(`may-thu: đạt · rút ${dl.tong} dòng · ${chieuTruoc} căn trên bản chiếu thành trống · thẻ soát diện tích mở thêm ${them}`);
