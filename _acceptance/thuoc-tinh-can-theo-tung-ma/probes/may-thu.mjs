// may-thu.mjs — E1, E2, E8 (AC-1, AC-2, AC-8), chạy trong may-thu.sh trên BẢN CHÉP DB máy thu (tên oneinvest_suite_*). Thứ tự: trang Danh bạ (chỉ đọc) · đưa bản
// chép về đúng nền của máy thu sau DA77 và DA81 · lệnh S16 bản mới · lệnh bù bản mới, ghi hai lần · lùi bằng câu của ap.md · chiều đỏ bằng lệnh ở commit gốc.
// Đếm độc lập bằng dem-doc-lap.sql, dem-bu.sql (SQL viết riêng). Gom mọi lỗi rồi mới thoát 1. Không in mã căn, tên nguồn, tên lần thu.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { doiChieuDanhMuc } from "../../../pipeline/lib/dien-tich-suy-ra.mjs";
import { SHOPHOUSE_S16 } from "../../../pipeline/lib/thuoc-tinh-can-s16.mjs";
import { cauLui, coAp } from "./tai-lieu.mjs";

const GOC = resolve(import.meta.dirname, "../../..");
const pg = createRequire(join(GOC, "pipeline/package.json"))("pg");
const URL_DB = process.env.DATABASE_URL ?? "";
const DB = URL_DB.split("?")[0].split("/").pop();
if (!/^oneinvest_suite_/.test(DB)) { console.error(`may-thu: chỉ chạy trên bản chép oneinvest_suite_*, có «${DB}»`); process.exit(2); }
// Đầu nhánh DA81: lệnh bù của DA77, lệnh S16 của DA81 và lớp đọc trước hàng này đều nằm ở đây.
const COMMIT_GOC = "2ca95a415801e5be9609ef9a7a47c8320517ecb3";
const MOC = { trang: { "ocean-park": 821, "ocean-park-3": 1262 }, moi: 67, can: 42, giuTrong: 2258, giuCu: 3845, ma: [5369, 101167], nhomLech: 32 };
const TRAN_NHOM = 30, TRAN_CHAM = 0.5;
const loi = [];
const kiem = (dung, chu) => { console.log(`${dung ? "ok" : "ĐỎ"} ${chu}`); if (!dung) loi.push(chu); return dung; };
const giay = (t) => ((Date.now() - t) / 1000).toFixed(1);
const dung = (chu) => { console.error(`may-thu: ${chu}`); process.exit(1); };
const git = (...a) => execFileSync("git", a, { cwd: GOC, maxBuffer: 1 << 28 });

// Bản lệnh ở commit gốc, trong thư mục tạm.
const TAM = realpathSync(mkdtempSync(join(tmpdir(), "da80-goc-")));
process.on("exit", () => rmSync(TAM, { recursive: true, force: true }));
execFileSync("tar", ["-x", "-C", TAM], { input: git("archive", COMMIT_GOC, "pipeline/lib", "pipeline/scripts", "pipeline/sql", "pipeline/package.json", "pipeline/mappings.yaml") });
symlinkSync(join(GOC, "pipeline/node_modules"), join(TAM, "pipeline/node_modules"));
writeFileSync(join(TAM, "lop-doc.ts"), git("show", `${COMMIT_GOC}:app/src/lib/ops/thuoc-tinh-can.ts`));

const S16 = "pipeline/scripts/thuoc-tinh-can-s16.mjs", BU = "pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs";
// lệnh chạy với môi trường tối thiểu, HOME trỏ chỗ không có: không khoá cloud nào tới được nó
const MT = { PATH: process.env.PATH, DATABASE_URL: URL_DB, HOME: "/khong-co" };
function lenh(ten, goc, tep, ...a) {
  const t = Date.now();
  const r = spawnSync("node", [join(goc, tep), ...a, "--json"], { env: MT, encoding: "utf8", maxBuffer: 1 << 28 });
  if (r.status !== 0) dung(`${ten} thoát ${r.status}: ${r.stderr.trim()}`);
  const ra = r.stdout.trim().split("\n");
  console.log(`  ${ten}: ${giay(t)} s`);
  return { json: JSON.parse(ra.pop()), chu: ra.join("\n") };
}
const sql = (tep, ...bien) => execFileSync("docker", ["exec", "-i", "-e", "PGPASSWORD=oneinvest", process.env.DB_THU_CONTAINER ?? "one-invest-db", "psql", "-U", "oneinvest", "-h", "localhost", "-q", "-At",
  "-d", DB, "-v", "ON_ERROR_STOP=1", ...bien.flatMap((x) => ["-v", x]), "-f", "-"], { input: readFileSync(new URL(tep, import.meta.url)), encoding: "utf8", maxBuffer: 1 << 26 }).trim().split("\n");

const c = new pg.Client({ connectionString: URL_DB });
await c.connect();
const q = async (s, p) => (await c.query(s, p)).rows;
const mot = async (s, p) => Object.values((await q(s, p))[0])[0];
const bam = (cau) => mot(`SELECT count(*) || ' ' || md5(coalesce(string_agg(z::text, ',' ORDER BY z::text), '')) FROM (${cau}) z`);

// ---- E1, E2: trang Danh bạ, trước khi ghi gì ----
const trungVi = (ds) => [...ds].sort((a, b) => a - b)[Math.floor(ds.length / 2)];
/** AC-2: câu mới chậm hơn câu cũ quá trần thì trả câu nêu hai trung vị, không thì null. */
const chamHon = (ten, cu, moi) => (trungVi(moi) - trungVi(cu) > TRAN_CHAM + 1e-9 ? `${ten}: trung vị câu cũ ${trungVi(cu).toFixed(2)} s, câu mới ${trungVi(moi).toFixed(2)} s, quá ${TRAN_CHAM} s` : null);
const lechSo = (co, dl) => Object.keys({ ...co, ...dl }).filter((k) => (co[k] ?? 0) !== (dl[k] ?? 0)).map((k) => `${k} ${co[k] ?? 0}, SQL độc lập ${dl[k] ?? 0}`);
let t = Date.now();
const dongDl = sql("dem-doc-lap.sql").map((l) => l.split("|"));
const dlMoi = {}, dlCu = {};
for (const [muc, cu, moi] of dongDl) if (muc.startsWith("1 ô ")) { dlMoi[muc.slice(4)] = Number(moi); dlCu[muc.slice(4)] = Number(cu); }
console.log(`dem-doc-lap.sql ${giay(t)} s`); t = Date.now();
const rTrang = spawnSync("node", ["--import", "tsx", join(import.meta.dirname, "may-thu-trang.mts"), join(TAM, "lop-doc.ts")], { cwd: join(GOC, "app"), env: MT, encoding: "utf8", maxBuffer: 1 << 26 });
if (rTrang.status !== 0) dung(`phần trang thoát ${rTrang.status}: ${rTrang.stderr.trim().slice(0, 800)}`);
const trang = JSON.parse(rTrang.stdout.trim().split("\n").pop());
console.log(`phần trang ${giay(t)} s · dự án | số toà | «Chưa vào danh bạ» trước | sau | mốc | dòng lưới`);
for (const x of trang) console.log(`  ${x.ten} | ${x.toa} | ${x.goc} | ${x.moi} | ${MOC.trang[x.ten] ?? 0} | ${x.dong}`);
const theo = (k) => Object.fromEntries(trang.map((x) => [x.ten, x[k]]));
const sai = lechSo(theo("moi"), dlMoi);
kiem(!sai.length && trang.some((x) => x.moi > 0) && trang.length >= 5, `«Chưa vào danh bạ» của ${trang.length} dự án bằng SQL độc lập${sai.length ? `: ${sai.join("; ")}` : ""}`);
const saiGoc = lechSo(theo("goc"), dlMoi);
kiem(saiGoc.length > 0 && !lechSo(theo("goc"), dlCu).length, `chiều đỏ: lớp đọc ở commit gốc thì phép so nêu ${saiGoc.join("; ") || "không dự án nào"}`);
kiem(trang.every((x) => x.cung_noi_dung) && trang.some((x) => x.dong > 1000), `các số khác của ô phủ và mọi dòng lưới giữ nguyên${trang.filter((x) => !x.cung_noi_dung).map((x) => ` · lệch ở ${x.ten}`).join("")}`);
const doGiay = trang.filter((x) => x.giay.moi.length);
for (const x of doGiay) console.log(`  giây ${x.ten}: câu cũ ${x.giay.goc.map((s) => s.toFixed(2)).join(" ")} · câu mới ${x.giay.moi.map((s) => s.toFixed(2)).join(" ")}`);
const cham = doGiay.map((x) => chamHon(x.ten, x.giay.goc, x.giay.moi)).filter(Boolean);
kiem(doGiay.length === 2 && !cham.length, `hai dự án lớn nhất: câu mới không chậm hơn quá ${TRAN_CHAM} giây${cham.length ? `: ${cham.join("; ")}` : ""}`);
const gia = (s) => [s, s, s, s, s];
kiem(chamHon("giả", gia(3), gia(3.5)) === null && chamHon("giả", gia(3), gia(2)) === null && /3\.00 s.*3\.51 s/.test(chamHon("giả", gia(3), gia(3.51)) ?? ""), "chiều đỏ: chậm hơn 0,50 giây thì đạt, 0,51 giây thì đỏ nêu hai trung vị, nhanh hơn thì đạt");

// ---- E8: nền của máy thu sau DA77 và DA81 ----
const { rows: [ngay] } = await c.query(`SELECT (SELECT max(s.collected_at)::date::text FROM airbnb_snapshots s WHERE EXISTS (SELECT 1 FROM stg_s16_can_chi_tiet x WHERE x.snapshot_id = s.snapshot_id)) AS s16,
  (SELECT max(coalesce(fetched_at, captured_at))::date::text FROM stg_s08_inventory) AS s08, (SELECT max(captured_at)::date::text FROM stg_s10_stock) AS s10`);
console.log(`lần thu mới nhất: S16 ${ngay.s16} · S08 ${ngay.s08} · S10 ${ngay.s10}`);
if (!/ttc-%/.test(await mot(`SELECT pg_get_viewdef('v_toa_l4'::regclass)`))) { await c.query(readFileSync(join(GOC, "db/migrations/181_ban_chieu_bo_so_bu.sql"), "utf8")); console.log("nền: đã áp 181 trên bản chép"); }
const soTtc = () => mot(`SELECT count(*)::int FROM field_assertions WHERE rule_id LIKE 'ttc-%' AND retracted_at IS NULL`);
if ((await soTtc()) === 0) console.log(`nền: ghi DA77 trên bản chép, thêm ${lenh("DA77 --ghi", TAM, BU, "--ghi").json.da_ghi.them}`);
else console.log(`nền: bản chép đã có ${await soTtc()} dòng DA77, không ghi lại`);
const soS16Moi = await mot(`SELECT count(*)::int FROM field_assertions f WHERE f.resource_name = 'Unit' AND f.evidence ->> 'nguon' = 'S16' AND f.retracted_at IS NULL
   AND f.observed_at = (SELECT max(s.collected_at) FROM airbnb_snapshots s WHERE EXISTS (SELECT 1 FROM stg_s16_can_chi_tiet x WHERE x.snapshot_id = s.snapshot_id))`);
if (soS16Moi === 0) {
  const thu = lenh("lượt DA81 bằng lệnh bản mới, chạy thử", GOC, S16).json;
  console.log(`  chưa ghi DA81 mà dùng lệnh bản mới: ${thu.o_ghi.moi} ô mới, ${thu.o_ghi.doi} ô đổi, ${thu.o_ghi.mat} ô mất, ${thu.dong_moi.tong} dòng, giữ trống ${thu.de_trong.du_an.reduce((n, x) => n + x.trong, 0)} (số dự kiến cho ap.md)`);
  console.log(`nền: ghi DA81 trên bản chép, thêm ${lenh("DA81 --ghi", TAM, S16, "--ghi").json.ghi}`);
} else console.log(`nền: bản chép đã có ${soS16Moi} dòng DA81, không ghi lại`);

// ---- Lệnh S16 bản mới ----
const view = () => bam("SELECT * FROM v_unit_thuoc_tinh");
const GIA_TRI = "SELECT unit_key, living_area, building_area_total, lot_size_area, bedrooms_total, bathrooms_total_integer, direction_faces, property_sub_type FROM v_unit_thuoc_tinh";
const cuS16 = lenh("S16 bản DA81, chạy thử", TAM, S16).json;
const giaTriTruoc = await bam(GIA_TRI);
const moiS16 = lenh("S16 bản mới --ghi", GOC, S16, "--ghi").json;
const oS16 = moiS16.o_ghi;
kiem(oS16.moi === 0 && oS16.doi === 0 && oS16.mat === 0 && (await bam(GIA_TRI)) === giaTriTruoc, `lệnh S16 bản mới --ghi: ${oS16.moi} ô mới, ${oS16.doi} ô đổi, ${oS16.mat} ô mất, xác nhận lại ${oS16.xac_nhan_lai}; băm giá trị mọi căn không đổi`);
console.log(`  mã S16 ở lần thu mới nhất ${moiS16.ma.moi_nhat} trên ${moiS16.ma.tong} (mốc ${MOC.ma.join(" trên ")}) · bỏ vì không giờ thu ${moiS16.ma.khong_gio} · mã thứ hai của cùng căn ${moiS16.ma.hai_ma}`);
const tong = (k) => moiS16.de_trong.du_an.reduce((s, x) => s + x[k], 0);
const cuGiu = cuS16.de_trong.du_an.reduce((s, x) => s + x.o, 0);
kiem(tong("trong") === cuGiu && cuGiu > 0, `«giữ trống» ${tong("trong")} bằng số ô DA81 để trống ${cuGiu} (mốc ${MOC.giuTrong})`);
const giuCuDl = await mot(`SELECT count(*)::int FROM (
    SELECT DISTINCT ON (a.object_key) a.object_key, upper(btrim(t.property_type)) AS loai, t.height_type, a.value FROM stg_s16_can_chi_tiet t JOIN airbnb_snapshots s USING (snapshot_id)
      JOIN registry_aliases a ON a.value = t.du_an || '/' || upper(btrim(t.ma_can)) AND a.source = 'S16' AND a.kind = 'ma_nguon' AND a.retired_at IS NULL AND a.object_key LIKE 'unt\\_%'
     WHERE s.collected_at IS NOT NULL ORDER BY a.object_key, s.collected_at DESC, t.snapshot_id DESC) x
   WHERE x.height_type = 'LOW_RISE' AND x.loai = ANY($1) AND NOT EXISTS (SELECT 1 FROM v_s16_can v WHERE v.mo_ho AND v.du_an || '/' || v.ma_can = x.value)
     AND EXISTS (SELECT 1 FROM field_assertions f WHERE f.resource_name = 'Unit' AND f.subject_key = x.object_key AND f.field = 'property_type' AND f.evidence ->> 'nguon' = 'S16' AND f.retracted_at IS NULL)`, [SHOPHOUSE_S16]);
const giuCu = moiS16.de_trong.du_an.filter((x) => x.ly_do === "shophouse").reduce((s, x) => s + x.dang_co, 0);
kiem(giuCu === giuCuDl && giuCu > 0, `«giữ giá trị cũ» của shophouse ${giuCu}, SQL độc lập ${giuCuDl} (mốc ${MOC.giuCu})`);
for (const x of moiS16.de_trong.du_an) console.log(`  ${x.du_an} | ${x.ly_do} | giữ trống ${x.trong} | giữ giá trị cũ ${x.dang_co}`);

// ---- Mốc trước lệnh bù ----
// v_chieu_listing_counts chạy nguyên câu mất khoảng 15 phút: tính riêng hai view vào bảng tạm rồi nối, thân câu phải trùng định nghĩa view trong DB (khuôn DA81).
const THAN_TIN = (ob, rb) => `SELECT ob.building_key, count(DISTINCT ob.offer_id)::int AS active_listing_count
  FROM ${ob} ob JOIN sale_offers o ON o.offer_id = ob.offer_id JOIN ${rb} rb ON rb.building_key = ob.building_key
 WHERE ob.muc = 'toa' AND ob.status = 'gan' AND o.offer_status = 'active' GROUP BY ob.building_key`;
await c.query(`CREATE TEMP VIEW doi_tin AS ${THAN_TIN("offer_building", "registry_buildings")}`);
if (!(await mot("SELECT pg_get_viewdef('doi_tin'::regclass) = pg_get_viewdef('v_chieu_listing_counts'::regclass)"))) dung("thân v_chieu_listing_counts trong DB khác câu của phép đo");
await c.query("SELECT set_config('onehub.danh_ba_khoa', 'khoa-do', false)");
async function chieu() {
  await c.query("DROP TABLE IF EXISTS do_ob, do_rb; CREATE TEMP TABLE do_ob AS SELECT offer_id, building_key, muc, status FROM offer_building; CREATE TEMP TABLE do_rb AS SELECT building_key FROM registry_buildings; ANALYZE do_ob; ANALYZE do_rb");
  const ra = {};
  for (const [k, cau] of Object.entries({ can: "SELECT * FROM v_chieu_units", toa: "SELECT * FROM registry_buildings", ten: "SELECT * FROM v_chieu_building_names", ma: "SELECT * FROM v_chieu_code_hashes", tin: THAN_TIN("do_ob", "do_rb"), gia: "SELECT * FROM v_s16_gia_cdt" })) ra[k] = await bam(cau);
  return ra;
}
t = Date.now();
const chieuTruoc = await chieu(), viewTruoc = await view(), nhomTruoc = (await doiChieuDanhMuc(c, {})).nhom_lech;
console.log(`chụp bản chiếu, giá chủ đầu tư, view thuộc tính, nhóm lệch: ${giay(t)} s; ${chieuTruoc.can.split(" ")[0]} căn, ${chieuTruoc.toa.split(" ")[0]} toà`);
const rong = Object.keys(chieuTruoc).filter((k) => chieuTruoc[k].startsWith("0 "));
kiem(!rong.length, `sáu câu của bản chiếu đều có dòng: ${Object.entries(chieuTruoc).map(([k, v]) => `${k} ${v.split(" ")[0]}`).join(" · ")}${rong.length ? `; rỗng: ${rong.join(", ")}` : ""}`);
const idCuoi = async () => mot("SELECT coalesce(max(id), 0)::text FROM field_assertions");

// ---- Đếm độc lập và lệnh bù ----
t = Date.now();
const dlBu = sql("dem-bu.sql", "nguong=0.9", "mau=30", "lech=0.5").map((l) => l.trim().split(" | "));
console.log(`dem-bu.sql ${giay(t)} s`);
const lay = (ten) => dlBu.filter((x) => x[0] === ten).map((x) => x.slice(1));
const noi = dlBu.find((x) => x[0] === "NOI")?.[1] ?? "";
kiem(/^S10 0 /.test(noi), `số dự án S10 đã nối: ${noi.split(" ")[1]} (khác 0 thì câu đếm phải thêm luật chờ DA12 của S10)`);
const moiDl = Object.fromEntries(lay("BU").map(([d, f, n]) => [`${d} | ${f}`, Number(n)]));
const tongDl = Object.values(moiDl).reduce((s, n) => s + n, 0), canDl = Number(lay("BU-CAN")[0]?.[0] ?? 0);
const roiDl = lay("ROI").map(([d, can, o]) => `${d} ${can} ${o}`).sort();
const xem = lenh("bù bản mới, xem trước", GOC, BU);
console.log(xem.chu);
const bangO = Object.fromEntries([...xem.chu.split("Ô DỰ TÍNH NẾU GHI")[1].matchAll(/^ {2}(\S+ \| \S+) \| (\d+) \| (\d+) \| (\d+)$/gm)].map((m) => [m[1], Number(m[2])]));
const saiBu = lechSo(bangO, moiDl);
kiem(tongDl > 0 && xem.json.o_ghi.moi === tongDl && !saiBu.length, `ô mới ${xem.json.o_ghi.moi}, SQL độc lập ${tongDl} ô của ${canDl} căn (mốc ${MOC.moi} ô, ${MOC.can} căn)${saiBu.length ? `: ${saiBu.join("; ")}` : ""}`);
const roi = xem.json.giu_da_roi.map((x) => `${x.ngay} ${x.can} ${x.o}`).sort();
kiem(roi.length > 0 && roi.join("|") === roiDl.join("|"), `căn đã rời bảng hàng: ${roi.join(" · ")}; SQL độc lập ${roiDl.join(" · ")} (ngày, căn, ô)`);
kiem(xem.json.o_ghi.doi === 0 && xem.json.o_ghi.mat === 0, `ô đổi ${xem.json.o_ghi.doi}, ô mất ${xem.json.o_ghi.mat}`);

const ghiBu = async (ten, ...a) => {
  const id = await idCuoi();
  const r = lenh(ten, GOC, BU, "--ghi", ...a);
  const luot = r.chu.match(/lượt (ttnk-\d+)/)?.[1];
  const [db] = await q(`SELECT count(*) FILTER (WHERE id > $1::bigint)::int AS them, count(DISTINCT subject_key || field) FILTER (WHERE id > $1::bigint)::int AS o, count(DISTINCT subject_key) FILTER (WHERE id > $1::bigint)::int AS can FROM field_assertions WHERE run_id = $2`, [id, luot]);
  return { ...r, luot, db };
};
const rutTheoLyDo = async (luc) => Object.fromEntries((await q("SELECT retract_reason AS l, count(*)::int AS n FROM field_assertions WHERE rule_id LIKE 'ttc-%' AND retracted_at > $1 GROUP BY 1", [luc])).map((x) => [x.l, x.n]));
const TRONG_BANG = ["gia-tri-nguon-doi", "nguon-bo-trong", "s16-da-co-so", "nhom-khong-dat"];
/** Lỗi về dòng rút: lý do nằm ngoài bảng của thiết kế, nêu số. */
const loiRut = (r) => Object.entries(r).filter(([l]) => !TRONG_BANG.includes(l)).map(([l, n]) => `${l} ${n}`);
// Số khai lấy nguyên từ lệnh áp trong ap.md: tờ áp ghi sai số thì lượt ghi dưới đây thoát 3.
const khai = coAp(readFileSync(new URL("../ap.md", import.meta.url), "utf8"));
if (!khai) dung("ap.md không có lệnh áp kèm số dự kiến");
const saiSo = spawnSync("node", [join(GOC, BU), "--ghi", ...khai.map((x, i) => (khai[i - 1] === "--du-kien-moi" ? String(Number(x) + 100) : x))], { env: MT, encoding: "utf8", maxBuffer: 1 << 28 });
kiem(saiSo.status === 3 && (await view()) === viewTruoc, `chiều đỏ: lệnh áp khai thừa 100 ô thì thoát ${saiSo.status}, không ghi gì`);
let luc = await mot("SELECT clock_timestamp()");
const g1 = await ghiBu("bù bản mới --ghi", ...khai);
kiem(g1.json.da_ghi.them === g1.db.them && g1.db.o === tongDl && g1.db.can === canDl, `trong DB: ${g1.db.them} dòng, ${g1.db.o} ô, ${g1.db.can} căn`);
const rut1 = await rutTheoLyDo(luc);
kiem(!loiRut(rut1).length, `dòng rút của lượt ghi: ${JSON.stringify(rut1)}${loiRut(rut1).length ? ` — ngoài bảng: ${loiRut(rut1).join(", ")}` : ""}`);
const viewSau = await view(), chieuSau = await chieu(), nhomSau = (await doiChieuDanhMuc(c, {})).nhom_lech;
kiem(viewSau !== viewTruoc, "view thuộc tính có số mới");
const lechChieu = Object.keys(chieuTruoc).filter((k) => chieuTruoc[k] !== chieuSau[k]);
kiem(!lechChieu.length, `bản chiếu lên cloud và giá chủ đầu tư trùng trước và sau${lechChieu.length ? `, lệch ${lechChieu.join(", ")}` : ""}`);
// Chiều đỏ của phép so bản chiếu: bỏ lớp lọc số bù của migration 181 trong một giao dịch rồi huỷ.
await c.query("BEGIN");
const LOC = /COALESCE\((?:\w+\.)?rule_id, ''::text\) !~~ 'ttc-%'::text/g;
const cauChieu = await mot("SELECT pg_get_viewdef('v_chieu_units'::regclass)");
await c.query(`CREATE OR REPLACE VIEW v_chieu_units AS ${cauChieu.replace(LOC, "true")}`);
const chieuLot = await bam("SELECT * FROM v_chieu_units");
await c.query("ROLLBACK");
kiem((cauChieu.match(LOC) ?? []).length > 0 && chieuLot !== chieuTruoc.can, "chiều đỏ: bỏ lớp lọc số bù thì băm bản chiếu căn đổi");
kiem(nhomSau - nhomTruoc <= TRAN_NHOM, `nhóm lệch của phần soát diện tích danh mục ${nhomTruoc} → ${nhomSau} (mốc ${MOC.nhomLech}, tăng tối đa ${TRAN_NHOM})`);
luc = await mot("SELECT clock_timestamp()");
const g2 = await ghiBu("bù bản mới --ghi lần hai");
const rut2 = await rutTheoLyDo(luc);
kiem(g2.db.them === 0 && !Object.keys(rut2).length && g2.json.o_ghi.moi + g2.json.o_ghi.doi + g2.json.o_ghi.mat === 0, `--ghi lần hai: ${g2.db.them} dòng mới, ${Object.keys(rut2).length} loại dòng rút trong DB`);

// ---- Lùi bằng câu của ap.md, rồi ghi lại ----
const LUI = cauLui(readFileSync(new URL("../ap.md", import.meta.url), "utf8"));
if (!LUI) dung("ap.md không có câu lùi");
const lui = async (id) => (await c.query(LUI.replaceAll("<lượt>", id))).rowCount;
kiem((await lui("ttnk-0")) === 0 && (await view()) !== viewTruoc, "chiều đỏ: câu lùi với lượt khác thì 0 dòng, view chưa về");
const nLui = await lui(g1.luot);
kiem(nLui === g1.db.them && (await view()) === viewTruoc, `câu lùi rút ${nLui} dòng, view thuộc tính về đúng băm trước khi ghi`);
const g3 = await ghiBu("bù bản mới, ghi lại sau khi lùi", ...khai);
kiem(g3.db.them === g1.db.them, `ghi lại sau khi lùi: ${g3.db.them} dòng`);

// ---- Chiều đỏ: lệnh ở commit gốc rút số của căn đã rời ----
luc = await mot("SELECT clock_timestamp()");
lenh("bù ở commit gốc --ghi", TAM, BU, "--ghi");
const rutCu = await rutTheoLyDo(luc);
kiem((rutCu["khong-con-can-cu"] ?? 0) > 0 && loiRut(rutCu).length > 0, `chiều đỏ: lệnh ở commit gốc chạy sau lượt ghi mới thì phép xét nêu ${loiRut(rutCu).join(", ") || "không gì"}`);
await c.end();
if (loi.length) { console.error(`may-thu: ${loi.length} lỗi\n  ${loi.join("\n  ")}`); process.exit(1); }
console.log(`may-thu: đạt · ${tongDl} ô bù mới · ${canDl} căn`);
