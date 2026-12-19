// noi-du-an-s06-quyet.itest.mjs — hồ sơ _acceptance/noi-du-an-s06 (DA7): E2–E6 (AC-2..AC-6) trên DB của riêng lượt.
//   bash db/db-thu.sh oneinvest_suite_da7 --chay-trong node --test --test-concurrency=1 pipeline/tests/noi-du-an-s06-quyet.itest.mjs
// Cụm của --chay-trong dùng một lần, DB trống từ migration: mồi COMMIT. Fixture tự dựng khu (hai tỉnh thử, ba xã), nút xác minh mang
// nhãn ca, và lược đồ da7_fx che hai bảng nguồn (sale_offer_records, stg_chotot_ads) — lệnh con thấy lược đồ ấy qua
// PGOPTIONS=-c search_path=da7_fx,public, đọc đúng câu SQL thật mà chỉ thấy mã của ca. Mỗi ca dựng lại da7_fx với mã, tên nút
// mang nhãn ca riêng, nên dòng của ca trước (project_links, bí danh chỉ-thêm) không đụng ca sau.
// Dòng project_links CHỈ do lệnh ghi thật sinh ra (--the/--ap/--dao của DA32, --ap-quyet của DA7, tiến trình con) — không chèn tay.
// Chiều đỏ: bản sao đột biến chép cạnh tệp thật (import chéo trỏ sang bản sao), chạy bằng tiến trình con, rồi xoá.
import { strict as assert } from "node:assert";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { after, before, test } from "node:test";
import { pathToFileURL } from "node:url";

import pg from "pg";

import { bamTo } from "../lib/noi-du-an-s06-quyet.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) {
  throw new Error("noi-du-an-s06-quyet.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*, không chạy trên oneinvest");
}
const PIPE = join(import.meta.dirname, "..");
const GOC = join(PIPE, "..");
const MAIN = join(PIPE, "noi-du-an-s06.mjs");
const LOP = join(PIPE, "lib/noi-du-an-s06-lop.mjs");
const QUYET = join(PIPE, "lib/noi-du-an-s06-quyet.mjs");
const SOAT = join(PIPE, "scripts/soat-noi-s06.mjs");
const PGOPTIONS = "-c search_path=da7_fx,public";
/** Lần đổi cuối của lệnh và lib DA32 trên main trước DA7 — băm thẻ trên DB không có tờ phải bằng bản này (AC-5). */
const SHA_DA32 = "1e10c701c6ec1e9362076d9b4b1c19aa74448c23";
const KHU = { a: "vn-da7-a", ax1: "vn-da7-a-x1", ax2: "vn-da7-a-x2", b: "vn-da7-b", bx1: "vn-da7-b-x1" };
const TAM = mkdtempSync(join(tmpdir(), "da7-itest-"));

let c;
before(async () => {
  c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  await c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES
      ('${KHU.a}', NULL, 'market', 'Tỉnh Thử A', 'vn'), ('${KHU.b}', NULL, 'market', 'Tỉnh Thử B', 'vn')
    ON CONFLICT (id) DO NOTHING`);
  await c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES
      ('${KHU.ax1}', '${KHU.a}', 'submarket', 'Xã Thử A1', 'vn'), ('${KHU.ax2}', '${KHU.a}', 'submarket', 'Xã Thử A2', 'vn'),
      ('${KHU.bx1}', '${KHU.b}', 'submarket', 'Xã Thử B1', 'vn')
    ON CONFLICT (id) DO NOTHING`);
});
after(async () => {
  await c?.end();
  rmSync(TAM, { recursive: true, force: true });
});

const so = async (sql, p = []) => Number(Object.values((await c.query(sql, p)).rows[0])[0]);
const DEM4 = `SELECT (SELECT count(*) FROM asset_nodes) || '|' || (SELECT count(*) FROM registry_aliases) || '|' ||
  (SELECT count(*) FROM project_links) || '|' || (SELECT count(*) FROM project_link_rules) AS d`;
const dem4 = async () => (await c.query(DEM4)).rows[0].d;
/** Dấu nội dung bốn bảng — «0 dòng đổi» khi áp lại. */
const bamBonBang = async () => (await c.query(`SELECT md5(string_agg(x, '|' ORDER BY x)) AS h FROM (
    SELECT t::text AS x FROM project_links t UNION ALL SELECT t::text FROM project_link_rules t
    UNION ALL SELECT t::text FROM registry_aliases t UNION ALL SELECT t::text FROM asset_nodes t) s`)).rows[0].h;

/** Chạy một lệnh (tệp thật hay bản sao) bằng tiến trình con trên DB của lượt, thấy lược đồ fixture trước public. */
function chay(tep, args) {
  const r = spawnSync(process.execPath, [tep, ...args], {
    env: { ...process.env, DATABASE_URL: DB_URL, PGOPTIONS }, encoding: "utf8", timeout: 180_000, maxBuffer: 64 << 20,
  });
  return { ma: r.status, out: r.stdout ?? "", err: r.stderr ?? "" };
}
const dongCuoi = (s) => s.trim().split("\n").at(-1) ?? "";

// ---- Fixture một ca ----
let soCa = 0;
let listId = 9_700_000_000;
/**
 * Dựng ca: lược đồ da7_fx mới, nút mang nhãn ca, tin theo ma trận. Mã: <nhãn>-<khoá>. Kết cục máy (thẻ đầu): gp → nối Alpha có
 * sẵn · duc → đúc · rong1..4 → khong-ten · kx1, kx2 → khong-xa · haitinh → lech-tinh · doi → nhieu-ung-vien · dao → nối Delta
 * (rồi dungMay đưa về dao-luat) · tinh → nối nút xác minh có xã đầu cấp tỉnh.
 */
async function dungCa() {
  const T = `c${++soCa}`;
  const ten = (s) => `${s} Da7 ${T.toUpperCase()}`;
  await c.query(`DROP SCHEMA IF EXISTS da7_fx CASCADE; CREATE SCHEMA da7_fx;
    CREATE TABLE da7_fx.sale_offer_records (offer_id text PRIMARY KEY, source text, property_type text, kind text,
      area_id text, originating_system_key text, retired_at timestamptz, superseded_by text);
    CREATE TABLE da7_fx.stg_chotot_ads (list_id bigint PRIMARY KEY, subject text, payload jsonb);
    SET search_path = da7_fx, public;`);
  const N = {};
  const nut = async (k, name, area, { loai = "project", aliases = [name.toLowerCase()] } = {}) => {
    N[k] = Number((await c.query(`INSERT INTO asset_nodes (node_type, name, slug, aliases, area_ids, parent_id)
        VALUES ($1, $2, $3, $4, $5, NULL) RETURNING id`, [loai, name, `da7-${T}-${k}`, aliases, area ? [area] : []])).rows[0].id);
  };
  await nut("alpha", ten("Khu Alpha"), KHU.ax1);
  await nut("gamma", ten("Khu Gamma"), KHU.ax1);
  await nut("delta", ten("Khu Delta"), KHU.ax2);
  await nut("doi1", ten("Khu Đôi Một"), KHU.ax1, { aliases: [`đôi chung da7 ${T}`] });
  await nut("doi2", ten("Khu Đôi Hai"), KHU.ax1, { aliases: [`đôi chung da7 ${T}`] });
  await nut("tinh", ten("Khu Cấp Tỉnh"), KHU.a);
  await nut("omega", ten("Khu Omega"), KHU.bx1);
  await nut("phankhu", ten("Phân Khu Thử"), KHU.ax1, { loai: "subzone" });
  const chuGamma = (i) => (i < 8 ? `Bán căn ${ten("Khu Gamma")} view đẹp` : "căn hộ giá tốt");
  const DS = [
    ["gp", ten("Khu Alpha"), [[KHU.ax1, 12]]],
    ["duc", ten("Dự án Beta"), [[KHU.ax1, 11]]],
    ["rong1", "Đang cập nhật", [[KHU.ax1, 12]], chuGamma],
    ["rong2", "", [[KHU.ax2, 10]]],
    ["rong3", "Đang cập nhật", [[KHU.ax1, 10]]],
    ["rong4", "Đang cập nhật", [[KHU.ax2, 10]]],
    ["kx1", ten("Dự án Epsilon"), [[null, 10]]],
    ["kx2", ten("Khu Gamma"), [[null, 10]]],
    ["haitinh", ten("Khu Hai Tỉnh"), [[KHU.ax1, 6], [KHU.bx1, 6]]],
    ["doi", ten("Tháp Đôi Chung"), [[KHU.ax1, 10]]],
    ["dao", ten("Khu Delta"), [[KHU.ax2, 10]]],
    ["tinh", ten("Khu Cấp Tỉnh"), [[KHU.ax1, 10]]],
  ];
  const ma = (k) => `${T}-${k}`;
  for (const [k, tenMa, xa, chu = () => "căn hộ đẹp"] of DS) await themTin(ma(k), tenMa, xa, chu);
  return { T, ten, N, ma };
}

async function themTin(ma, tenMa, xa, chu = () => "căn hộ đẹp") {
  let i = 0;
  for (const [area, n] of xa) {
    for (let k = 0; k < n; k++, i++) {
      const id = ++listId;
      await c.query(`INSERT INTO da7_fx.sale_offer_records VALUES ($1, 'S06', 'apartment', 'sale', $2, $3, NULL, NULL)`, [`S06:${id}`, area, String(id)]);
      await c.query(`INSERT INTO da7_fx.stg_chotot_ads VALUES ($1, NULL, $2)`, [id, { projectid: ma, pty_project_name: tenMa, latitude: 10.8, body: chu(i) }]);
    }
  }
}
const tinCua = `SELECT list_id::text FROM da7_fx.stg_chotot_ads WHERE payload ->> 'projectid' = $1`;

/** --the rồi --ap đúng băm bằng lệnh thật (hay bản sao); trả rule_id (null khi «không đổi»). */
function theAp(main = MAIN) {
  const t = chay(main, ["--the", join(TAM, "the.md")]);
  const bam = t.out.match(/băm ([0-9a-f]{64})/)?.[1];
  assert.ok(t.ma === 0 && bam, `--the thoát ${t.ma}: ${t.err}`);
  const a = chay(main, ["--ap", "--bam", bam, "--nguoi", "thu"]);
  assert.equal(a.ma, 0, `--ap thoát ${a.ma}: ${a.err}`);
  const id = a.out.match(/đã áp luật (\d+)/)?.[1];
  return id ? Number(id) : null;
}

/** Trạng thái máy đủ bảy ngả: thẻ, áp, đảo, (tạm cất tin mã dao) thẻ lại, áp, trả tin — dao còn chua_noi/dao-luat. */
async function dungMay(ca) {
  const r1 = theAp();
  assert.ok(r1, "dungMay: lượt thẻ đầu không ghi");
  const d = chay(MAIN, ["--dao", String(r1), "--nguoi", "thu"]);
  assert.equal(d.ma, 0, `--dao thoát ${d.ma}: ${d.err}`);
  await c.query(`UPDATE da7_fx.sale_offer_records SET retired_at = now() WHERE originating_system_key IN (${tinCua})`, [ca.ma("dao")]);
  theAp();
  await c.query(`UPDATE da7_fx.sale_offer_records SET retired_at = NULL WHERE originating_system_key IN (${tinCua})`, [ca.ma("dao")]);
}

/** --to-quyet bằng lệnh (thật hay bản sao): { r, to, tep }. */
let soTo = 0;
function toQuyet(main = MAIN) {
  const tep = join(TAM, `to-${++soTo}.json`);
  const r = chay(main, ["--to-quyet", tep]);
  return { r, tep, to: r.ma === 0 ? JSON.parse(readFileSync(tep, "utf8")) : { dong: [] } };
}
/** Điền tờ: quyet theo khoá mã của ca (mã phải có trên tờ), ô khác để trống; ghi tệp mới; trả { tep, to, bam }. */
function dien(ca, to, quyet) {
  const trenTo = new Set(to.dong.map((d) => d.ma));
  for (const k of Object.keys(quyet)) assert.ok(trenTo.has(ca.ma(k)), `dien: mã ${k} không có trên tờ`);
  const theoMa = Object.fromEntries(Object.entries(quyet).map(([k, q]) => [ca.ma(k), q]));
  const moi = { ...to, dong: to.dong.map((d) => ({ ...d, quyet: theoMa[d.ma] ?? "" })) };
  const tep = join(TAM, `dien-${++soTo}.json`);
  writeFileSync(tep, JSON.stringify(moi, null, 2));
  return { tep, to: moi, bam: bamTo(moi.dong) };
}
const dongCua = (to, ma) => to.dong.find((d) => d.ma === ma)?.dong;
const apTo = (main, f, bam = f.bam) => chay(main, ["--ap-quyet", f.tep, "--bam", bam, "--nguoi", "Thử"]);

const dongLink = async (ma) => (await c.query(`SELECT asset_node_id::int AS node_id, status, ly_do, can_cu, rule_id::int AS rule_id,
    updated_at::text AS updated_at FROM project_links WHERE source = 'S06' AND source_project_id = $1`, [ma])).rows[0] ?? null;
const biDanhSong = async (ma) => (await c.query(`SELECT object_key FROM registry_aliases
    WHERE source = 'S06' AND kind = 'ma_nguon' AND retired_at IS NULL AND value = 'du_an/' || $1 ORDER BY id`, [ma])).rows.map((r) => r.object_key);

/** Tờ hợp lệ dùng chung AC-3..AC-6: noi, duc, duc@xã (mã không xã), tu-choi; dòng khác để trống. */
const QUYET_AC3 = (ca) => ({
  rong1: `noi:${ca.N.gamma}`,
  rong2: `duc:${ca.ten("Dự án Zeta")}`,
  kx1: `duc:${ca.ten("Dự án Epsilon")}@${KHU.ax2}`,
  rong3: "tu-choi:không rõ dự án",
});
/** Tờ gốc AC-4 / AC-6: thêm đối chứng noi:<id>@<id xã> cùng tỉnh cho mã không biết tỉnh. */
const QUYET_GOC = (ca) => ({ ...QUYET_AC3(ca), kx2: `noi:${ca.N.gamma}@${KHU.ax1}` });

// ---- Bản sao đột biến ----
let soSao = 0;
/** doi = { main, quyet, lop, soat }: mỗi khoá một danh sách [cũ, mới]. fn nhận đường bốn bản sao. */
async function voiBanSao(doi, fn) {
  const id = `${process.pid}-${++soSao}`;
  const goc = { main: MAIN, quyet: QUYET, lop: LOP, soat: SOAT };
  const sao = Object.fromEntries(Object.entries(goc).map(([k, p]) => [k, p.replace(/\.mjs$/, `.dotbien-${id}.mjs`)]));
  const thay = (src, cap = []) => cap.reduce((s, [cu, moi]) => {
    assert.ok(s.includes(cu), `đột biến không khớp mã nguồn: «${cu.slice(0, 90)}»`);
    return s.replace(cu, moi);
  }, src);
  const tro = (src, cu, moi) => {
    assert.ok(src.includes(cu), `bản sao không trỏ được import ${cu}`);
    return src.replace(cu, moi);
  };
  writeFileSync(sao.lop, thay(readFileSync(LOP, "utf8"), doi.lop));
  writeFileSync(sao.quyet, tro(thay(readFileSync(QUYET, "utf8"), doi.quyet), `"./noi-du-an-s06-lop.mjs"`, `"./${basename(sao.lop)}"`));
  let m = thay(readFileSync(MAIN, "utf8"), doi.main);
  m = tro(m, `"./lib/noi-du-an-s06-lop.mjs"`, `"./lib/${basename(sao.lop)}"`);
  m = tro(m, `"./lib/noi-du-an-s06-quyet.mjs"`, `"./lib/${basename(sao.quyet)}"`);
  writeFileSync(sao.main, m);
  let s = thay(readFileSync(SOAT, "utf8"), doi.soat);
  s = tro(s, `"../noi-du-an-s06.mjs"`, `"../${basename(sao.main)}"`);
  s = tro(s, `"../lib/noi-du-an-s06-quyet.mjs"`, `"../lib/${basename(sao.quyet)}"`);
  writeFileSync(sao.soat, s);
  try {
    return await fn(sao);
  } finally {
    for (const p of Object.values(sao)) rmSync(p, { force: true });
  }
}

/** Bản DA32 gốc ghim sha (lệnh + lib phân lớp) chép cạnh tệp thật; fn nhận đường lệnh. */
async function voiDa32(fn) {
  const id = `${process.pid}`;
  const lenh = join(PIPE, `noi-du-an-s06.da32-${id}.mjs`);
  const lop = join(PIPE, `lib/noi-du-an-s06-lop.da32-${id}.mjs`);
  const show = (p) => execFileSync("git", ["-C", GOC, "show", `${SHA_DA32}:${p}`], { encoding: "utf8" });
  const src = show("pipeline/noi-du-an-s06.mjs");
  assert.ok(src.includes(`"./lib/noi-du-an-s06-lop.mjs"`) && !src.includes("noi-du-an-s06-quyet"), "bản DA32 ghim không đúng khuôn");
  writeFileSync(lop, show("pipeline/lib/noi-du-an-s06-lop.mjs"));
  writeFileSync(lenh, src.replace(`"./lib/noi-du-an-s06-lop.mjs"`, `"./lib/${basename(lop)}"`));
  try {
    return await fn(lenh);
  } finally {
    rmSync(lenh, { force: true });
    rmSync(lop, { force: true });
  }
}

// ---- Đột biến của các chiều đỏ (khớp đúng chữ mã nguồn; mã đổi thì voiBanSao đỏ trước) ----
const VAO_TO = 'export const vaoTo = (l) => l?.status === "chua_noi" && !laNguoiQuyet(l) && !String(l.ly_do ?? "").startsWith(TIEN_TO_NGUOI);';
const LY_DO_NGUOI = "CAN_CU_NGUOI, `${TIEN_TO_NGUOI}${q.lyDo}`, luat.id]";
const RAO_TINH = "    else if (tinhSo && !tinhSo.has(n.tinh)) loi.push({ rao: RAO.lechTinh, chi: `nút #${q.nodeId} ở tỉnh khác với tin của mã` });\n";
const GIU = '  if (daNoi?.nguoiQuyet) return { status: "giu", ...(daNoi.asset_node_id != null ? { node_id: Number(daNoi.asset_node_id) } : {}), co_diem_tan };\n';
const LECH = "  const lech = await lechTinh(c, { ma, link, nut });";

// ===========================================================================================================================
const LY_DO_KY_VONG = { rong1: "khong-ten", rong2: "khong-ten", rong4: "khong-ten", kx1: "khong-xa", kx2: "khong-xa",
  haitinh: "lech-tinh", doi: "nhieu-ung-vien", dao: "dao-luat" };

/** Mọi kiểm của tờ AC-2; trả danh sách lỗi (mỗi lỗi mở bằng tên ca DA7-AC-2/<ca>). */
function kiemAc2(ca, t) {
  const loi = [];
  if (t.r.ma !== 0) return [`DA7-AC-2/thoat: --to-quyet thoát ${t.r.ma}: ${t.r.err}`];
  const tren = new Set(t.to.dong.map((d) => d.ma));
  if (tren.has(ca.ma("rong3"))) loi.push("DA7-AC-2/khong-gom-quyet-nguoi: tờ có mã đã người quyết");
  for (const k of ["gp", "duc", "tinh"]) if (tren.has(ca.ma(k))) loi.push(`DA7-AC-2/khong-gom-da-noi: tờ có mã đã nối ${k}`);
  const kyVong = Object.keys(LY_DO_KY_VONG).map(ca.ma).sort();
  if (JSON.stringify([...tren].sort()) !== JSON.stringify(kyVong)) loi.push(`DA7-AC-2/dung-ma: ${[...tren].sort()} ≠ ${kyVong}`);
  const SO_TIN = { rong1: 12, haitinh: 12 };
  for (const d of t.to.dong) {
    const k = d.ma.slice(ca.T.length + 1);
    for (const f of "ma ten tinh xa so_tin ly_do_may de_xuat quyet".split(" ")) if (!(f in d)) loi.push(`DA7-AC-2/du-truong: ${k} thiếu ${f}`);
    if (d.quyet !== "") loi.push(`DA7-AC-2/quyet-trong: ${k} ô quyet «${d.quyet}»`);
    if (d.ly_do_may !== LY_DO_KY_VONG[k]) loi.push(`DA7-AC-2/ly-do-may: ${k} ${d.ly_do_may} ≠ ${LY_DO_KY_VONG[k]}`);
    if (d.so_tin !== (SO_TIN[k] ?? 10)) loi.push(`DA7-AC-2/so-tin: ${k} ${d.so_tin}`);
    const biet = !k.startsWith("kx");
    if (biet && !(typeof d.tinh === "string" && typeof d.xa === "string")) loi.push(`DA7-AC-2/tinh-xa: ${k} thiếu tỉnh hay xã`);
    if (!biet && (d.tinh !== null || d.xa !== null)) loi.push(`DA7-AC-2/tinh-xa: ${k} không biết tỉnh mà tờ ghi tỉnh/xã`);
  }
  const theo = (k) => t.to.dong.find((d) => d.ma === ca.ma(k))?.de_xuat ?? null;
  const dx = (k) => JSON.stringify((theo(k) ?? []).map((x) => [x.node_id, x.so_tin_khop, x.chua_biet_tinh]));
  if (dx("rong1") !== JSON.stringify([[ca.N.gamma, 8, false]])) loi.push(`DA7-AC-2/de-xuat: rong1 ${dx("rong1")}`);
  if (dx("kx2") !== JSON.stringify([[ca.N.gamma, 10, true]])) loi.push(`DA7-AC-2/de-xuat: kx2 ${dx("kx2")}`);
  if (dx("rong2") !== "[]") loi.push(`DA7-AC-2/de-xuat: rong2 ${dx("rong2")}`);
  const cuoi = dongCuoi(t.r.out).match(/^băm tờ trống: ([0-9a-f]{64})$/)?.[1];
  if (!cuoi) loi.push(`DA7-AC-2/bam-trong: dòng cuối «${dongCuoi(t.r.out)}»`);
  else if (cuoi !== bamTo(t.to.dong) || cuoi !== t.to.bam_to_trong) loi.push("DA7-AC-2/bam-trong: băm in khác băm của tờ");
  return loi;
}

test("DA7-AC-2 tờ quyết: đúng mã chua_noi do máy, đủ trường, băm tờ trống; --kiem-quyet không ghi, băm đổi theo ô", { timeout: 900_000 }, async () => {
  const ca = await dungCa();
  await dungMay(ca);
  // Bảy ngả máy có mặt, mọi dòng do lệnh thật sinh.
  const nga = Object.fromEntries((await c.query(`SELECT pl.source_project_id AS ma, pl.status, pl.ly_do, n.catalog_tier
      FROM project_links pl LEFT JOIN asset_nodes n ON n.id = pl.asset_node_id WHERE pl.source = 'S06' AND pl.source_project_id LIKE $1`,
  [`${ca.T}-%`])).rows.map((r) => [r.ma.slice(ca.T.length + 1), r.status === "noi" ? `noi/${r.catalog_tier}` : `chua_noi/${r.ly_do}`]));
  assert.deepEqual({ gp: nga.gp, duc: nga.duc, rong1: nga.rong1, kx1: nga.kx1, haitinh: nga.haitinh, doi: nga.doi, dao: nga.dao },
    { gp: "noi/xac_minh", duc: "noi/mot_loi_khai", rong1: "chua_noi/khong-ten", kx1: "chua_noi/khong-xa", haitinh: "chua_noi/lech-tinh",
      doi: "chua_noi/nhieu-ung-vien", dao: "chua_noi/dao-luat" }, "DA7-AC-2/bay-nga: fixture thiếu ngả máy");
  // Một mã có quyết người bằng --ap-quyet thật.
  const t0 = toQuyet();
  assert.equal(t0.r.ma, 0, `--to-quyet thoát ${t0.r.ma}: ${t0.r.err}`);
  const f0 = dien(ca, t0.to, { rong3: "tu-choi:đã quyết trước" });
  const a0 = apTo(MAIN, f0);
  assert.equal(a0.ma, 0, `--ap-quyet (mã người quyết) thoát ${a0.ma}: ${a0.err}`);

  const truoc = await dem4();
  const t = toQuyet();
  const loi = kiemAc2(ca, t);
  assert.deepEqual(loi, [], loi.join("\n"));
  assert.equal(await dem4(), truoc, "DA7-AC-2/khong-ghi: --to-quyet đổi số dòng bốn bảng");
  assert.ok(readFileSync(t.tep.replace(/\.json$/, ".md"), "utf8").trimEnd().endsWith(`băm tờ trống: ${t.to.bam_to_trong}`), "DA7-AC-2/md: tờ Markdown thiếu băm");

  // --kiem-quyet: rào từng dòng, băm tờ đã điền, không ghi; đổi một ô quyet thì băm đổi.
  const f = dien(ca, t.to, { rong1: `noi:${ca.N.gamma}`, rong2: `duc:${ca.ten("Dự án Zeta")}`, kx2: `noi:${ca.N.gamma}@${KHU.ax1}` });
  const k = chay(MAIN, ["--kiem-quyet", f.tep]);
  assert.equal(k.ma, 0, `DA7-AC-2/kiem-quyet: thoát ${k.ma}: ${k.out}${k.err}`);
  for (const d of f.to.dong) assert.match(k.out, new RegExp(`^dòng ${d.dong}: `, "m"), `DA7-AC-2/kiem-quyet: thiếu kết quả dòng ${d.dong}`);
  assert.equal(dongCuoi(k.out), `băm tờ đã điền: ${f.bam}`, "DA7-AC-2/kiem-quyet: dòng cuối không phải băm tờ đã điền");
  assert.notEqual(f.bam, t.to.bam_to_trong, "DA7-AC-2/kiem-quyet: băm tờ đã điền bằng băm tờ trống");
  assert.equal(await dem4(), truoc, "DA7-AC-2/khong-ghi: --kiem-quyet đổi số dòng bốn bảng");
  const f2 = dien(ca, t.to, { rong1: `noi:${ca.N.gamma}`, rong2: `duc:${ca.ten("Dự án Zeta Khác")}`, kx2: `noi:${ca.N.gamma}@${KHU.ax1}` });
  const k2 = chay(MAIN, ["--kiem-quyet", f2.tep]);
  const b2 = dongCuoi(k2.out).match(/^băm tờ đã điền: ([0-9a-f]{64})$/)?.[1];
  assert.ok(b2 && b2 !== f.bam && b2 === f2.bam, "DA7-AC-2/bam-doi: đổi một ô quyet mà băm tờ đã điền không đổi");
  // Đối chứng: một dòng đỏ rào thì --kiem-quyet thoát 1, nêu dòng và tên rào, vẫn in băm.
  const f3 = dien(ca, t.to, { rong1: `noi:${ca.N.omega}` });
  const k3 = chay(MAIN, ["--kiem-quyet", f3.tep]);
  assert.equal(k3.ma, 1, "DA7-AC-2/kiem-quyet-do: dòng lệch tỉnh mà thoát 0");
  assert.match(k3.out, new RegExp(`^dòng ${dongCua(f3.to, ca.ma("rong1"))}: ĐỎ lech-tinh`, "m"));
  assert.equal(dongCuoi(k3.out), `băm tờ đã điền: ${f3.bam}`);
  assert.equal(await dem4(), truoc, "DA7-AC-2/khong-ghi: --kiem-quyet đỏ đổi số dòng bốn bảng");

  // Chiều đỏ: bản sao bỏ điều kiện «không người quyết» của hàng tờ → tờ gồm mã đã người quyết.
  await voiBanSao({ quyet: [[VAO_TO, 'export const vaoTo = (l) => l?.status === "chua_noi";']] }, async (s) => {
    const l = kiemAc2(ca, toQuyet(s.main));
    assert.ok(l.some((x) => x.startsWith("DA7-AC-2/khong-gom-quyet-nguoi")), `chiều đỏ: ca khong-gom-quyet-nguoi vẫn xanh (${l.join(" | ") || "xanh"})`);
  });
});

// ===========================================================================================================================
/** Áp tờ AC-3 bằng lệnh `main` rồi kiểm; trả danh sách lỗi DA7-AC-3/<ca>. */
async function luongAc3(ca, main) {
  const loi = [];
  const t = toQuyet(main);
  if (t.r.ma !== 0) return [`DA7-AC-3/to: --to-quyet thoát ${t.r.ma}: ${t.r.err}`];
  const f = dien(ca, t.to, QUYET_AC3(ca));
  const rong4Truoc = await dongLink(ca.ma("rong4"));
  const luatTruoc = await so("SELECT count(*) FROM project_link_rules");
  const r = apTo(main, f);
  if (r.ma !== 0) return [`DA7-AC-3/ap: --ap-quyet thoát ${r.ma}: ${r.err}`];
  const luat = (await c.query(`SELECT id::int, can_cu, decided_by, so_ma FROM project_link_rules WHERE mau_bam = $1`, [f.bam])).rows;
  if (luat.length !== 1 || (await so("SELECT count(*) FROM project_link_rules")) !== luatTruoc + 1) loi.push(`DA7-AC-3/luat: ${luat.length} dòng luật mang băm tờ`);
  const L = luat[0] ?? {};
  if (L.can_cu !== "S06-nguoi-duyet" || L.decided_by !== "Thử" || L.so_ma !== 4) loi.push(`DA7-AC-3/luat: ${JSON.stringify(L)}`);
  // noi
  const l1 = await dongLink(ca.ma("rong1"));
  if (!(l1?.status === "noi" && l1.node_id === ca.N.gamma && l1.rule_id === L.id)) loi.push(`DA7-AC-3/noi: ${JSON.stringify(l1)}`);
  if (JSON.stringify(await biDanhSong(ca.ma("rong1"))) !== JSON.stringify([`node:${ca.N.gamma}`])) loi.push("DA7-AC-3/noi: bí danh sống không trỏ nút gamma");
  // duc tại xã nhiều tin nhất, duc@xã cho mã không xã
  const nutDuc = async (k) => (await c.query(`SELECT n.id::int, n.node_type, n.catalog_tier, n.area_ids, n.name, n.meta ->> 'rule_id' AS rule_id,
      n.meta ->> 'nguon' AS nguon, pl.status, pl.ly_do FROM project_links pl JOIN asset_nodes n ON n.id = pl.asset_node_id
     WHERE pl.source = 'S06' AND pl.source_project_id = $1`, [ca.ma(k)])).rows[0];
  for (const [k, xa, tenNut, lyDo, nhan] of [["rong2", KHU.ax2, ca.ten("Dự án Zeta"), null, "duc"],
    ["kx1", KHU.ax2, ca.ten("Dự án Epsilon"), `xa:${KHU.ax2}`, "duc-xa"]]) {
    const n = await nutDuc(k);
    const dung = n?.status === "noi" && n.node_type === "project" && n.catalog_tier === "mot_loi_khai" && n.area_ids?.[0] === xa
      && n.name === tenNut && Number(n.rule_id) === L.id && n.nguon === "S06" && n.ly_do === lyDo;
    if (!dung) loi.push(`DA7-AC-3/${nhan}: ${JSON.stringify(n)}`);
    if (n && JSON.stringify(await biDanhSong(ca.ma(k))) !== JSON.stringify([`node:${n.id}`])) loi.push(`DA7-AC-3/${nhan}: bí danh sống không trỏ nút đúc`);
  }
  // tu-choi
  const l3 = await dongLink(ca.ma("rong3"));
  if (!(l3?.status === "chua_noi" && l3.ly_do === "nguoi:không rõ dự án" && l3.rule_id === L.id && l3.can_cu === "S06-nguoi-duyet")) {
    loi.push(`DA7-AC-3/tu-choi: ${JSON.stringify(l3)}`);
  }
  if ((await biDanhSong(ca.ma("rong3"))).length) loi.push("DA7-AC-3/tu-choi: còn bí danh sống");
  // dòng trống giữ dòng máy
  if (JSON.stringify(await dongLink(ca.ma("rong4"))) !== JSON.stringify(rong4Truoc)) loi.push("DA7-AC-3/trong: dòng trống bị ghi");
  // áp lại cùng tờ
  const h = await bamBonBang();
  const r2 = apTo(main, f);
  if (r2.ma !== 0 || !r2.out.includes("đã áp, không đổi")) loi.push(`DA7-AC-3/ap-lai: thoát ${r2.ma}, «${r2.out.trim()}» ${r2.err}`);
  if ((await bamBonBang()) !== h) loi.push("DA7-AC-3/ap-lai: áp lại đổi dòng của bốn bảng");
  return loi;
}

test("DA7-AC-3 áp tờ: một luật, noi, duc, duc@xã, tu-choi, dòng trống; áp lại không đổi", { timeout: 900_000 }, async () => {
  const ca = await dungCa();
  await dungMay(ca);
  const loi = await luongAc3(ca, MAIN);
  assert.deepEqual(loi, [], loi.join("\n"));
  // Chiều đỏ: bản sao ghi lý do không tiền tố «nguoi:».
  const ca2 = await dungCa();
  await dungMay(ca2);
  await voiBanSao({ main: [[LY_DO_NGUOI, "CAN_CU_NGUOI, q.lyDo, luat.id]"]] }, async (s) => {
    const l = await luongAc3(ca2, s.main);
    assert.ok(l.some((x) => x.startsWith("DA7-AC-3/tu-choi")), `chiều đỏ: ca tu-choi vẫn xanh (${l.join(" | ") || "xanh"})`);
  });
});

// ===========================================================================================================================
/** Áp một tờ phải bị từ chối: thoát khác 0, stderr nêu số dòng của tờ và «dòng n: <rào>» (n = 0 → «cả tờ»), bốn bảng không đổi. */
async function thuLoi(main, f, { dong, rao, bam = f.bam }) {
  const truoc = await dem4();
  const r = apTo(main, f, bam);
  const can = dong ? `dòng ${dong}: ${rao} —` : `cả tờ: ${rao} —`;
  const loi = [];
  if (r.ma === 0) loi.push(`DA7-AC-4/${rao}: lệnh thoát 0 («${r.out.trim()}»)`);
  if (!r.err.includes(can)) loi.push(`DA7-AC-4/${rao}: stderr thiếu «${can}»: ${r.err.slice(0, 400)}`);
  if (!new RegExp(`tờ ${f.to.dong.length} dòng`).test(r.err)) loi.push(`DA7-AC-4/${rao}: stderr không nêu số dòng của tờ`);
  if ((await dem4()) !== truoc) loi.push(`DA7-AC-4/${rao}: có dòng ghi`);
  return loi;
}

test("DA7-AC-4 mười rào: thoát khác 0, nêu dòng và tên rào, bốn bảng không đổi; đối chứng dương áp được", { timeout: 900_000 }, async () => {
  const ca = await dungCa();
  await dungMay(ca);
  const t = toQuyet();
  assert.equal(t.r.ma, 0, t.r.err);
  const goc = QUYET_GOC(ca);
  const CA_LOI = [
    ["lech-tinh", "rong1", `noi:${ca.N.omega}`],
    ["khong-phai-du-an", "rong1", `noi:${ca.N.phankhu}`],
    ["nut-khong-xa", "rong1", `noi:${ca.N.tinh}`],
    ["nut-khong-co", "rong1", "noi:999999999"],
    ["ly-do-rong", "rong3", "tu-choi:   "],
    ["khuon-sai", "rong1", `nối vào ${ca.N.gamma}`],
    ["xa-sai-cap", "kx1", `duc:${ca.ten("Dự án Epsilon")}@${KHU.a}`],
    ["ma-khong-tinh", "kx2", `noi:${ca.N.gamma}`],
  ];
  const loi = [];
  for (const [rao, k, q] of CA_LOI) loi.push(...await thuLoi(MAIN, dien(ca, t.to, { ...goc, [k]: q }), { dong: dongCua(t.to, ca.ma(k)), rao }));
  loi.push(...await thuLoi(MAIN, dien(ca, t.to, goc), { dong: 0, rao: "bam-lech", bam: "0".repeat(64) }));
  assert.deepEqual(loi, [], loi.join("\n"));

  // Đối chứng dương: cùng tờ bỏ lỗi thì áp được; noi:<id>@<id xã> cùng tỉnh cho mã không biết tỉnh thì nối.
  const r = apTo(MAIN, dien(ca, t.to, goc));
  assert.equal(r.ma, 0, `DA7-AC-4/doi-chung: tờ hợp lệ không áp được: ${r.err}`);
  const kx2 = await dongLink(ca.ma("kx2"));
  assert.ok(kx2?.status === "noi" && kx2.node_id === ca.N.gamma && kx2.ly_do === `xa:${KHU.ax1}`, `DA7-AC-4/doi-chung-xa: ${JSON.stringify(kx2)}`);

  // to-cu: dựng tờ, rồi lượt thẻ đưa mã dao (dao-luat) về noi; áp tờ cũ thì đỏ ở dòng của dao.
  const t2 = toQuyet();
  const f2 = dien(ca, t2.to, { rong4: "tu-choi:thu" });
  theAp();
  assert.equal((await dongLink(ca.ma("dao")))?.status, "noi", "DA7-AC-4/to-cu: fixture — lượt thẻ không đưa dao về noi");
  const lCu = await thuLoi(MAIN, f2, { dong: dongCua(t2.to, ca.ma("dao")), rao: "to-cu" });
  assert.deepEqual(lCu, [], lCu.join("\n"));

  // Chiều đỏ: bản sao tắt rào tỉnh → tờ nối nút khác tỉnh áp được, có dòng ghi.
  const ca2 = await dungCa();
  await dungMay(ca2);
  const t3 = toQuyet();
  const f3 = dien(ca2, t3.to, { ...QUYET_GOC(ca2), rong1: `noi:${ca2.N.omega}` });
  await voiBanSao({ quyet: [[RAO_TINH, ""]] }, async (s) => {
    const l = await thuLoi(s.main, f3, { dong: dongCua(t3.to, ca2.ma("rong1")), rao: "lech-tinh" });
    assert.ok(l.some((x) => x.startsWith("DA7-AC-4/lech-tinh") && x.includes("có dòng ghi")), `chiều đỏ: ca lech-tinh vẫn xanh (${l.join(" | ") || "xanh"})`);
  });
});

// ===========================================================================================================================
const theoKetCuc = async (main) => {
  const L = await import(pathToFileURL(main).href);
  return Object.fromEntries((await L.dungTheLuat(c)).ds.map((d) => [d.ma, d.kq]));
};
const bamThe = (main) => {
  const t = chay(main, ["--the", join(TAM, "the-bam.md")]);
  assert.equal(t.ma, 0, `--the thoát ${t.ma}: ${t.err}`);
  return t.out.match(/băm ([0-9a-f]{64})/)?.[1];
};

/** Vòng đời sau tờ bằng lệnh `main`: thẻ giữ quyết người, áp thẻ không đổi dòng/bí danh, đảo tờ, thẻ xếp lại theo luật máy. */
async function luongAc5(ca, main) {
  const loi = [];
  const t = toQuyet(main);
  // rong4: tờ nối vào nút thẻ luật đúc cho mã khác (mã duc) — đảo tờ không được để lượt thẻ kế tự nối lại (finding vòng 1).
  const beta = (await dongLink(ca.ma("duc")))?.node_id;
  if (beta == null) return ["DA7-AC-5/ap-to: mã duc chưa có nút thẻ luật đúc"];
  const f = dien(ca, t.to, { ...QUYET_AC3(ca), rong4: `noi:${beta}` });
  const r = apTo(main, f);
  if (r.ma !== 0) return [`DA7-AC-5/ap-to: ${r.err}`];
  const ruleTo = (await dongLink(ca.ma("rong1")))?.rule_id;
  const NGUOI = ["rong1", "rong2", "kx1", "rong3", "rong4"];
  const kq = await theoKetCuc(main);
  for (const k of NGUOI) if (kq[ca.ma(k)]?.status !== "giu") loi.push(`DA7-AC-5/the-giu: ${k} ra ${JSON.stringify(kq[ca.ma(k)])}`);
  const anh = async () => JSON.stringify(await Promise.all(NGUOI.map(async (k) => [await dongLink(ca.ma(k)), await biDanhSong(ca.ma(k))])));
  const truoc = await anh();
  const md = chay(main, ["--the", join(TAM, "the-giu.md")]);
  if (!/\| Giữ quyết người \| 5 \|/.test(readFileSync(join(TAM, "the-giu.md"), "utf8"))) loi.push(`DA7-AC-5/the-giu: thẻ không có dòng «Giữ quyết người | 5» (${md.err})`);
  theAp(main);
  if ((await anh()) !== truoc) loi.push(`DA7-AC-5/giu: áp thẻ đổi dòng hay bí danh của mã người quyết — rong3 ${JSON.stringify(await dongLink(ca.ma("rong3")))}`);
  // Đảo tờ.
  const d = chay(main, ["--dao", String(ruleTo), "--nguoi", "thu"]);
  if (d.ma !== 0) return [...loi, `DA7-AC-5/dao: --dao thoát ${d.ma}: ${d.err}`];
  for (const k of ["rong1", "rong2", "kx1", "rong4"]) {
    const l = await dongLink(ca.ma(k));
    if (!(l?.status === "chua_noi" && l.ly_do === "dao-luat")) loi.push(`DA7-AC-5/dao: ${k} ${JSON.stringify(l)}`);
    if ((await biDanhSong(ca.ma(k))).length) loi.push(`DA7-AC-5/dao: ${k} còn bí danh sống`);
  }
  // Thẻ sau đảo xếp lại theo luật máy (nút tờ đúc không còn là «nút ứng viên của chính mã»).
  const kq2 = await theoKetCuc(main);
  const KY_VONG = { rong1: "chua_noi:khong-ten", rong2: "chua_noi:khong-ten", kx1: "chua_noi:khong-xa", rong3: "chua_noi:khong-ten",
    rong4: "chua_noi:khong-ten" };
  for (const [k, v] of Object.entries(KY_VONG)) {
    const x = kq2[ca.ma(k)];
    if (`${x?.status}:${x?.ly_do}` !== v) loi.push(`DA7-AC-5/xep-lai: ${k} ra ${JSON.stringify(x)} ≠ ${v}`);
  }
  // Mã mà nút được đúc cho vẫn giữ nút của mình.
  const xd = kq2[ca.ma("duc")];
  if (!(xd?.status === "duc" && xd.node_id === beta)) loi.push(`DA7-AC-5/xep-lai: duc ra ${JSON.stringify(xd)} ≠ duc:${beta}`);
  return loi;
}

test("DA7-AC-5 vòng đời: thẻ không tờ cùng băm DA32; thẻ sau tờ giữ quyết người; đảo tờ; thẻ xếp lại theo luật máy", { timeout: 900_000 }, async () => {
  const ca = await dungCa();
  await dungMay(ca);
  const bamGoc = await voiDa32(async (lenh) => bamThe(lenh));
  assert.ok(bamGoc, "DA7-AC-5/bam-da32: bản DA32 ghim không in băm");
  assert.equal(bamThe(MAIN), bamGoc, "DA7-AC-5/bam-da32: thẻ trên DB không có tờ khác băm bản DA32 gốc");
  const loi = await luongAc5(ca, MAIN);
  assert.deepEqual(loi, [], loi.join("\n"));
  // Chiều đỏ: bản sao bỏ nhánh giữ quyết người → áp thẻ ghi lại lý do máy cho mã người từ chối.
  const ca2 = await dungCa();
  await dungMay(ca2);
  await voiBanSao({ lop: [[GIU, ""]] }, async (s) => {
    const l = await luongAc5(ca2, s.main);
    assert.ok(l.some((x) => x.startsWith("DA7-AC-5/giu") && x.includes("khong-ten")), `chiều đỏ: ca giu vẫn xanh (${l.join(" | ") || "xanh"})`);
  });
  // Chiều đỏ: bản sao bỏ điều kiện «nút đúc cho chính mã» → sau đảo tờ, thẻ nối lại rong4 vào nút của mã duc.
  const ca3 = await dungCa();
  await dungMay(ca3);
  await voiBanSao({ main: [[" && l.nut_cua_ma === m.ma", ""]] }, async (s) => {
    const l = await luongAc5(ca3, s.main);
    assert.ok(l.some((x) => x.startsWith("DA7-AC-5/xep-lai: rong4") && x.includes('"duc"')), `chiều đỏ: ca rong4 vẫn xanh (${l.join(" | ") || "xanh"})`);
  });
});

// ===========================================================================================================================
/** Một lần soát; kỳ vọng mã thoát và các mẩu chữ trong stdout. */
function soat(tep, args, { ma, co = [] }, nhan) {
  const r = chay(tep, args);
  const loi = [];
  if (r.ma !== ma) loi.push(`DA7-AC-6/${nhan}: thoát ${r.ma} ≠ ${ma} — ${r.out.trim().split("\n").filter((x) => x.startsWith("ĐỎ")).join(" | ")}${r.err}`);
  for (const s of co) if (!r.out.includes(s)) loi.push(`DA7-AC-6/${nhan}: stdout thiếu «${s}»`);
  return loi;
}

/** Ca cấy lệch tỉnh (dùng cả ở chiều đỏ): nút Alpha của mã gp dời sang xã tỉnh B, soát, trả lại. */
async function caLechTinh(ca, tep) {
  await c.query(`UPDATE asset_nodes SET area_ids = ARRAY[$2] WHERE id = $1`, [ca.N.alpha, KHU.bx1]);
  try {
    return soat(tep, [], { ma: 1, co: ["ĐỎ lech-tinh", ca.ma("gp")] }, "lech-tinh");
  } finally {
    await c.query(`UPDATE asset_nodes SET area_ids = ARRAY[$2] WHERE id = $1`, [ca.N.alpha, KHU.ax1]);
  }
}

test("DA7-AC-6 lệnh soát: DB lành thoát 0, bốn ca cấy đỏ đúng tên, cảnh báo cấp tỉnh, cờ chưa người quyết", { timeout: 900_000 }, async () => {
  const ca = await dungCa();
  await dungMay(ca);
  const t = toQuyet();
  const r = apTo(MAIN, dien(ca, t.to, QUYET_GOC(ca)));
  assert.equal(r.ma, 0, `áp tờ gốc: ${r.err}`);
  const loi = [];
  // DB lành: đủ các dòng số; nút xác minh cấp tỉnh chỉ cảnh báo; bốn mã chưa người quyết (rong4, haitinh, doi, dao).
  loi.push(...soat(SOAT, [], { ma: 0, co: ["mã ≥10 tin 12 · có trạng thái 12", "noi theo hạng nút: mot_loi_khai 3 · xac_minh 4",
    "chua_noi theo lý do máy: dao-luat 1 · khong-ten 1 · lech-tinh 1 · nhieu-ung-vien 1", "chua_noi theo lý do người: 1",
    "mã chưa người quyết: 4", "cặp noi không kiểm được tỉnh: 0", "cặp noi lệch tỉnh: 0", "nút đúc không xã cấp phường: 0",
    "CẢNH BÁO nut-xac-minh-cap-tinh: 1 nút, 1 mã", "soat-noi-s06: sạch"] }, "lanh"));
  loi.push(...soat(SOAT, ["--doi-nguoi-quyet"], { ma: 1, co: ["ĐỎ chua-nguoi-quyet: 4 mã", ca.ma("rong4")] }, "doi-nguoi-quyet"));
  // (a) mã ≥10 tin không dòng.
  await themTin(ca.ma("moi"), ca.ten("Khu Mới"), [[KHU.ax1, 10]]);
  try {
    loi.push(...soat(SOAT, [], { ma: 1, co: ["ĐỎ thieu-trang-thai: 1 mã", ca.ma("moi")] }, "thieu-trang-thai"));
  } finally {
    await c.query(`DELETE FROM da7_fx.sale_offer_records WHERE originating_system_key IN (${tinCua})`, [ca.ma("moi")]);
  }
  // (b) cặp noi lệch tỉnh.
  loi.push(...await caLechTinh(ca, SOAT));
  // (c) nút đúc từ S06 không có area_ids.
  const nutDuc = await so(`SELECT asset_node_id FROM project_links WHERE source = 'S06' AND source_project_id = $1`, [ca.ma("duc")]);
  await c.query(`UPDATE asset_nodes SET area_ids = '{}' WHERE id = $1`, [nutDuc]);
  try {
    loi.push(...soat(SOAT, [], { ma: 1, co: ["ĐỎ nut-duc-khong-xa: 1 mã", ca.ma("duc")] }, "nut-duc-khong-xa"));
  } finally {
    await c.query(`UPDATE asset_nodes SET area_ids = ARRAY[$2] WHERE id = $1`, [nutDuc, KHU.ax1]);
  }
  // (d) cặp noi cho mã không biết tỉnh, không xã người ghi: tin của gp mất xã.
  await c.query(`UPDATE da7_fx.sale_offer_records SET area_id = NULL WHERE originating_system_key IN (${tinCua})`, [ca.ma("gp")]);
  try {
    loi.push(...soat(SOAT, [], { ma: 1, co: ["ĐỎ khong-kiem-duoc-tinh: 1 mã", ca.ma("gp")] }, "khong-kiem-duoc-tinh"));
  } finally {
    await c.query(`UPDATE da7_fx.sale_offer_records SET area_id = $2 WHERE originating_system_key IN (${tinCua})`, [ca.ma("gp"), KHU.ax1]);
  }
  loi.push(...soat(SOAT, [], { ma: 0, co: ["soat-noi-s06: sạch"] }, "lanh-sau-cay"));
  assert.deepEqual(loi, [], loi.join("\n"));
  // Chiều đỏ: bản sao bỏ câu kiểm lệch tỉnh.
  await voiBanSao({ soat: [[LECH, "  const lech = [];"]] }, async (s) => {
    const l = await caLechTinh(ca, s.soat);
    assert.ok(l.some((x) => x.startsWith("DA7-AC-6/lech-tinh")), `chiều đỏ: ca lech-tinh vẫn xanh (${l.join(" | ") || "xanh"})`);
  });
});
