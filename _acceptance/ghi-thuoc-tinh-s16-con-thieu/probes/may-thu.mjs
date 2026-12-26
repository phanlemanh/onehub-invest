// may-thu.mjs — E1, E11, E12, chạy trong may-thu.sh trên BẢN CHÉP DB máy thu (tên oneinvest_suite_*): áp 181 và lệnh ghi DA77 nếu bản chép chưa có, đếm bằng
// dem-doc-lap.sql (SQL viết riêng, không gọi mã của lệnh), rồi chạy thử · --ghi · --ghi lần hai · lùi bằng câu của ap.md · ghi lại; chiều đỏ bằng bản sao lệnh.
// Gom mọi lỗi rồi mới thoát 1. Không in mã căn, tên nguồn, tên lần thu.
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { doiChieuDanhMuc } from "../../../pipeline/lib/dien-tich-suy-ra.mjs";
import { cauLui } from "./tai-lieu.mjs";
const pg = createRequire(new URL("../../../pipeline/package.json", import.meta.url))("pg");

const URL_DB = process.env.DATABASE_URL ?? "";
const DB = URL_DB.split("?")[0].split("/").pop();
if (!/^oneinvest_suite_/.test(DB)) { console.error(`may-thu: chỉ chạy trên bản chép oneinvest_suite_*, có «${DB}»`); process.exit(2); }
const MOC = { can: 3046, dong: 12482, "khu-thap-tang": 1739, shophouse: 519, cloud: 2766 };
const TRAN_THE = 30;
const loi = [];
const kiem = (dung, chu) => { console.log(`${dung ? "ok" : "ĐỎ"} ${chu}`); if (!dung) loi.push(chu); return dung; };
const TM = (p) => new URL(`../../../pipeline/${p}`, import.meta.url).pathname;
const LENH = TM("scripts/thuoc-tinh-can-s16.mjs"), DA77 = TM("scripts/thuoc-tinh-can-nguon-kho.mjs");
// lệnh chạy với môi trường tối thiểu, HOME trỏ chỗ không có: không khoá cloud nào tới được nó
const MT = { PATH: process.env.PATH, DATABASE_URL: URL_DB, HOME: "/khong-co" };
const giay = (t) => ((Date.now() - t) / 1000).toFixed(1);
function lenh(tep, ...a) {
  const t = Date.now();
  const r = spawnSync("node", [tep, ...a, "--json"], { env: MT, encoding: "utf8", maxBuffer: 1 << 28 });
  if (r.status !== 0) return { ma: r.status, loi: r.stderr.trim(), giay: giay(t) };
  const ra = r.stdout.trim().split("\n");
  return { ma: 0, json: JSON.parse(ra.pop()), chu: ra.join("\n"), giay: giay(t) };
}
const batBuoc = (r, ten) => { if (r.ma !== 0) { console.error(`may-thu: ${ten} thoát ${r.ma}: ${r.loi}`); process.exit(1); } return r; };
/** Bản sao lệnh có chỗ phá; `lib` true thì phá ở lõi. */
function banPha(doi, lib = false) {
  const dau = `.da81-mt-${process.pid}`, tepLib = TM(`lib/${dau}.mjs`), tep = TM(`scripts/${dau}.mjs`);
  let src = readFileSync(lib ? TM("lib/thuoc-tinh-can-s16.mjs") : LENH, "utf8");
  for (const [tu, sang] of doi) { if (!src.includes(tu)) { console.error("may-thu: chỗ phá không còn trong mã"); process.exit(1); } src = src.replace(tu, sang); }
  if (lib) { writeFileSync(tepLib, src); src = readFileSync(LENH, "utf8").replace("../lib/thuoc-tinh-can-s16.mjs", `../lib/${dau}.mjs`); }
  writeFileSync(tep, src);
  return { tep, xoa: () => { rmSync(tep, { force: true }); rmSync(tepLib, { force: true }); } };
}

const c = new pg.Client({ connectionString: URL_DB });
await c.connect();
const q = async (s, p) => (await c.query(s, p)).rows;
const mot = async (s, p) => Object.values((await q(s, p))[0])[0];

// ---- Nền: 181 và số bù DA77 phải có trước, đúng thứ tự áp trên máy thu ----
if (!/ttc-%/.test(await mot(`SELECT pg_get_viewdef('v_toa_l4'::regclass)`))) {
  await c.query(readFileSync(new URL("../../../db/migrations/181_ban_chieu_bo_so_bu.sql", import.meta.url), "utf8"));
  console.log("nền: bản chép chưa có 181, đã áp trên bản chép");
}
if ((await mot(`SELECT count(*)::int FROM field_assertions WHERE rule_id LIKE 'ttc-%' AND retracted_at IS NULL`)) === 0) {
  const r = batBuoc(lenh(DA77, "--ghi"), "lệnh ghi DA77"); console.log(`nền: ghi DA77 trên bản chép, thêm ${r.json.da_ghi.them}`);
}
const da77 = async () => { const r = batBuoc(lenh(DA77), "đối chiếu DA77"); return [r.json.them, r.json.rut]; };
console.log(`nền: đối chiếu DA77 trước khi ghi S16: thêm, rút ${JSON.stringify(await da77())}`);

// ---- Mốc trước ----
const BANG = {
  toa: "SELECT building_key AS k, universal_property_id, building_name FROM registry_buildings",
  ten: "SELECT building_key AS k, name FROM v_chieu_building_names",
  ma: "SELECT code_hmac AS k, object_key, building_key FROM v_chieu_code_hashes",
};
// v_chieu_listing_counts chạy nguyên câu mất khoảng 15 phút (tính lại registry_buildings cho từng tin), và phép đo cần nó sáu lần. Tính riêng hai view vào
// bảng tạm rồi nối: cùng thân câu, cùng dữ liệu. Thân câu dưới phải trùng định nghĩa view đang có trong DB, lệch thì phép đo dừng.
const THAN_TIN = (ob, rb) => `SELECT ob.building_key, count(DISTINCT ob.offer_id)::int AS active_listing_count
  FROM ${ob} ob JOIN sale_offers o ON o.offer_id = ob.offer_id JOIN ${rb} rb ON rb.building_key = ob.building_key
 WHERE ob.muc = 'toa' AND ob.status = 'gan' AND o.offer_status = 'active' GROUP BY ob.building_key`;
await c.query(`CREATE TEMP VIEW doi_tin AS ${THAN_TIN("offer_building", "registry_buildings")}`);
if (!(await mot("SELECT pg_get_viewdef('doi_tin'::regclass) = pg_get_viewdef('v_chieu_listing_counts'::regclass)"))) {
  console.error("may-thu: thân v_chieu_listing_counts trong DB khác câu của phép đo"); process.exit(1);
}
await c.query("SELECT set_config('onehub.danh_ba_khoa', 'khoa-do', false)");
const bam = (cau) => mot(`SELECT count(*) || ' ' || md5(coalesce(string_agg(z::text, ',' ORDER BY z::text), '')) FROM (${cau}) z`);
const chup = async (ten) => {
  const t0 = Date.now();
  await c.query(`DROP TABLE IF EXISTS ${ten}_can, ${ten}_tt`);
  await c.query(`CREATE TEMP TABLE ${ten}_can AS SELECT unit_key, building_key, floor, status, living_area, bedrooms, bathrooms, property_type FROM v_chieu_units`);
  await c.query(`CREATE TEMP TABLE ${ten}_tt AS SELECT v::text AS d FROM v_unit_thuoc_tinh v`);
  const o = {};
  for (const [k, cau] of Object.entries(BANG)) o[k] = await bam(cau);
  const t1 = Date.now();
  await c.query("DROP TABLE IF EXISTS do_ob, do_rb");
  await c.query("CREATE TEMP TABLE do_ob AS SELECT offer_id, building_key, muc, status FROM offer_building");
  await c.query("CREATE TEMP TABLE do_rb AS SELECT building_key FROM registry_buildings");
  await c.query("ANALYZE do_ob; ANALYZE do_rb");
  o.tin = await bam(THAN_TIN("do_ob", "do_rb"));
  o.khoa_can = await bam(`SELECT unit_key, building_key FROM ${ten}_can`);
  console.log(`  chụp ${ten}: ${giay(t0)} s, trong đó số tin theo toà ${giay(t1)} s, ${o.tin.split(" ")[0]} toà có tin`);
  return { bang: o, l4: await mot("SELECT count(*)::int FROM v_toa_l4"), can: await bam(`SELECT * FROM ${ten}_can`), tt: await bam(`SELECT d FROM ${ten}_tt`) };
};
const pb = () => mot(`SELECT count(*) || ' ' || count(*) FILTER (WHERE retracted_at IS NULL) || ' ' || coalesce(sum(hashtextextended(id || subject_key || field || value || coalesce(retracted_at::text, ''), 0)), 0) FROM field_assertions`);
const gia = () => bam("SELECT * FROM v_s16_gia_cdt");
const bu77 = () => bam("SELECT id, value FROM field_assertions WHERE rule_id LIKE 'ttc-%' AND retracted_at IS NULL");
let t = Date.now();
const truoc = await chup("truoc"), giaTruoc = await gia(), buTruoc = await bu77();
const theTruoc = (await doiChieuDanhMuc(c, {})).nhom_lech;
console.log(`mốc trước: ${truoc.bang.toa.split(" ")[0]} toà, ${truoc.bang.khoa_can.split(" ")[0]} căn ở bản chiếu, v_toa_l4 ${truoc.l4}, thẻ soát diện tích ${theTruoc} (${giay(t)} s)`);

// ---- Đếm độc lập ----
t = Date.now();
const doc = execFileSync("docker", ["exec", "-i", "-e", "PGPASSWORD=oneinvest", process.env.DB_THU_CONTAINER ?? "one-invest-db", "psql", "-U", "oneinvest", "-h", "localhost", "-q", "-At", "-d", DB,
  "-v", "ON_ERROR_STOP=1", "-f", "-"], { input: readFileSync(new URL("dem-doc-lap.sql", import.meta.url)), encoding: "utf8" }).trim().split("\n").map((l) => l.split("|")).filter((x) => /^\d /.test(x[0]));
console.log(`dem-doc-lap.sql ${giay(t)} s`);
const dl = { truong: {}, giu: {}, du_an: {} };
for (const x of doc) {
  // nhãn của câu đếm có dấu | nên số đọc từ cuối dòng: ba cột số sau nhãn
  const [n1, n2, n3] = x.slice(-3), nhan = x.slice(0, -3).join("|");
  if (nhan.startsWith("0 ")) dl.can = Number(n3);
  else if (nhan.startsWith("1 dong ghi ")) dl.truong[nhan.slice(11)] = Number(n1);
  else if (nhan.startsWith("2 ")) { dl.dong = Number(n1); dl.oGiu = Number(n2); }
  else if (nhan.startsWith("3 giu ")) { const [, , ly, da] = nhan.split(" "); dl.giu[`${ly} ${da}`] = Number(n1); }
  else if (nhan.startsWith("4 ")) dl.cloud = Number(n1);
  else if (nhan.startsWith("5 ")) dl.toaRoi = Number(n2);
  else if (nhan.startsWith("6 ")) dl.du_an[nhan.split(" ").pop()] = Number(n1);
}
const tongLy = (ly) => Object.entries(dl.giu).filter(([k]) => k.startsWith(`${ly} `)).reduce((s, [, n]) => s + n, 0);
console.log(`SQL độc lập (mốc 20–21/12 trong ngoặc): ${dl.can} căn (${MOC.can}) · ${dl.dong} dòng (${MOC.dong}) · giữ khu thấp tầng ${tongLy("khu-thap-tang")} (${MOC["khu-thap-tang"]}) · shophouse ${tongLy("shophouse")} (${MOC.shophouse}) · ${dl.cloud} căn trên cloud có thêm số (${MOC.cloud}) · ${dl.toaRoi} toà sẽ rời nếu ghi hết`);
console.log(`căn theo dự án: ${Object.entries(dl.du_an).map(([k, n]) => `${k} ${n}`).join(" · ")}`);
kiem(dl.can > 0 && dl.dong > 0 && tongLy("shophouse") > 0 && tongLy("khu-thap-tang") > 0, "SQL độc lập có căn, có dòng ghi, có ô giữ ở cả hai lý do");

// ---- Chạy thử, ghi, ghi lần hai ----
const pbTruoc = await pb();
const thu = batBuoc(lenh(LENH), "chạy thử");
console.log(thu.chu);
kiem((await pb()) === pbTruoc, "chạy thử không để lại dòng nào");
const ghi = batBuoc(lenh(LENH, "--ghi"), "--ghi");
console.log(`thời gian: chạy thử ${thu.giay} s · --ghi ${ghi.giay} s`);
kiem(JSON.stringify([thu.json.dong_moi, thu.json.o, thu.json.de_trong]) === JSON.stringify([ghi.json.dong_moi, ghi.json.o, ghi.json.de_trong]), "chạy thử và --ghi cùng bộ số");
const soVoi = (r) => {
  const sai = [];
  for (const f of new Set([...Object.keys(dl.truong), ...Object.keys(r.json.dong_moi.truong)])) if ((r.json.dong_moi.truong[f] ?? 0) !== (dl.truong[f] ?? 0)) sai.push(`${f}: lệnh ${r.json.dong_moi.truong[f] ?? 0}, SQL ${dl.truong[f] ?? 0}`);
  const g = Object.fromEntries(r.json.de_trong.du_an.map((x) => [`${x.ly_do} ${x.du_an}`, x.o]));
  for (const k of new Set([...Object.keys(dl.giu), ...Object.keys(g)])) if (g[k] !== dl.giu[k]) sai.push(`giữ ${k}: lệnh ${g[k] ?? 0}, SQL ${dl.giu[k] ?? 0}`);
  return sai;
};
const sai = soVoi(ghi);
kiem(!sai.length, `dòng ghi từng trường và ô giữ từng lý do, từng dự án bằng SQL độc lập${sai.length ? `: ${sai.join("; ")}` : ""}`);
const trongDb = (await q(`SELECT field, count(*)::int AS n, count(DISTINCT subject_key)::int AS can FROM field_assertions WHERE run_id = $1 AND retracted_at IS NULL GROUP BY 1`, [ghi.json.run_id]));
kiem(trongDb.every((x) => x.n === dl.truong[x.field]) && trongDb.reduce((s, x) => s + x.n, 0) === dl.dong, `số dòng trong DB của lượt ghi: ${trongDb.reduce((s, x) => s + x.n, 0)}`);
kiem((await mot(`SELECT count(DISTINCT subject_key)::int FROM field_assertions WHERE run_id = $1`, [ghi.json.run_id])) === dl.can, `số căn trong DB của lượt ghi bằng ${dl.can}`);
kiem(ghi.json.rut === 0 && ghi.json.rut_mo_ho.da_rut === 0, `dòng cũ bị rút: ${ghi.json.rut} vì lần thu sau, ${ghi.json.rut_mo_ho.da_rut} vì mơ hồ toà (câu lùi không dựng lại dòng đã rút)`);
const sau = await chup("sau");
const ghi2 = batBuoc(lenh(LENH, "--ghi"), "--ghi lần hai");
kiem(ghi2.json.dong_moi.tong === 0 && ghi2.json.rut === 0 && ghi2.json.rut_mo_ho.da_rut === 0, `--ghi lần hai: thêm ${ghi2.json.dong_moi.tong}, rút ${ghi2.json.rut}`);
const d77 = await da77();
kiem(d77[0] === 0 && d77[1] === 0, `đối chiếu DA77 sau khi ghi S16: thêm ${d77[0]}, rút ${d77[1]}`);
kiem((await gia()) === giaTruoc, "giá chủ đầu tư không đổi");
const theSau = (await doiChieuDanhMuc(c, {})).nhom_lech;
kiem(theSau - theTruoc <= TRAN_THE, `thẻ soát diện tích danh mục: ${theTruoc} → ${theSau}, trần thêm ${TRAN_THE}`);

// ---- Bản chiếu lên cloud ----
const lechBang = (x) => Object.keys(truoc.bang).filter((k) => x.bang[k] !== truoc.bang[k]);
kiem(!lechBang(sau).length && sau.l4 === truoc.l4, `bản chiếu: tập toà, tên toà, mã, khoá căn, số tin không đổi${lechBang(sau).length ? ` (lệch ${lechBang(sau).join(", ")})` : ""}; v_toa_l4 ${truoc.l4} → ${sau.l4}`);
const O = ["living_area", "bedrooms", "bathrooms", "property_type"];
const doi = (await q(`SELECT count(*) FILTER (WHERE ${O.map((f) => `a.${f} IS DISTINCT FROM b.${f}`).join(" OR ")})::int AS doi, count(*) FILTER (WHERE ${O.map((f) => `(a.${f} IS NOT NULL AND a.${f} IS DISTINCT FROM b.${f})`).join(" OR ")})::int AS mat
   FROM truoc_can a FULL JOIN sau_can b USING (unit_key)`))[0];
kiem(doi.doi === dl.cloud, `căn ở bản chiếu đổi giá trị: ${doi.doi}, SQL độc lập ${dl.cloud}`);
kiem(doi.mat === 0, `ô đang có số mà đổi hay mất: ${doi.mat}`);

// ---- Lùi bằng câu của ap.md, rồi ghi lại ----
const LUI = cauLui(readFileSync(new URL("../ap.md", import.meta.url), "utf8"));
if (!LUI) { console.error("may-thu: ap.md không có câu lùi"); process.exit(1); }
const lui = async (id) => (await c.query(LUI.replaceAll("<run_id>", id))).rowCount;
const veCu = (x) => x.tt === truoc.tt && x.can === truoc.can && x.l4 === truoc.l4 && !lechBang(x).length;
kiem((await lui("ttc-0")) === 0 && !veCu(await chup("nham")), "chiều đỏ: câu lùi với run_id khác rút 0 dòng thì phép so thấy lệch");
const nLui = await lui(ghi.json.run_id);
kiem(nLui === dl.dong, `câu lùi rút ${nLui} dòng`);
kiem(veCu(await chup("lui")), "sau khi lùi, v_unit_thuoc_tinh và bản chiếu về đúng như trước khi ghi");
kiem((await bu77()) === buTruoc, "số bù của DA77 còn nguyên sau khi lùi");

// ---- Chiều đỏ của phép đếm và của bước giữ khu, trên trạng thái đã lùi ----
const p1 = banPha([['if (cao === "LOW_RISE" && SHOPHOUSE_S16.includes(lh))', "if (false)"]], true);
try {
  const r = batBuoc(lenh(p1.tep), "bản bỏ luật shophouse");
  const s = soVoi(r), thua = (r.json.dong_moi.truong.property_type ?? 0) - (dl.truong.property_type ?? 0);
  kiem(s.length > 0 && thua === tongLy("shophouse"), `chiều đỏ: bỏ luật shophouse thì ghi thừa ${thua} ô loại hình, phép so nêu ${s.length} chỗ lệch`);
} finally { p1.xoa(); }
const p2 = banPha([["const mat = new Set(await roi());", "const mat = new Set();"], ["if (con.length) throw", "if (false) throw"]]);
try {
  const r = batBuoc(lenh(p2.tep, "--ghi"), "bản bỏ bước giữ khu");
  const x = await chup("pha");
  kiem(lechBang(x).includes("toa") && x.l4 === truoc.l4 + dl.toaRoi && dl.toaRoi > 0, `chiều đỏ: bỏ bước giữ khu thì toà rời bản chiếu, v_toa_l4 ${truoc.l4} → ${x.l4}`);
  await lui(r.json.run_id);
} finally { p2.xoa(); }

const lai = batBuoc(lenh(LENH, "--ghi"), "ghi lại sau khi lùi");
const x2 = await chup("lai");
kiem(JSON.stringify([lai.json.dong_moi, lai.json.de_trong]) === JSON.stringify([ghi.json.dong_moi, ghi.json.de_trong]) && x2.tt === sau.tt && x2.can === sau.can, `ghi lại sau khi lùi: ${lai.json.dong_moi.tong} dòng, cùng băm với lượt đầu`);
await c.end();
if (loi.length) { console.error(`may-thu: ${loi.length} lỗi\n  ${loi.join("\n  ")}`); process.exit(1); }
console.log(`may-thu: đạt · ${dl.can} căn · ${dl.dong} dòng · ${dl.oGiu} ô loại hình để trống`);
