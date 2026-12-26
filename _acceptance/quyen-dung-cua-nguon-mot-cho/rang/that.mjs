// that.mjs — BT11 E6 (AC-6, AC-9 vế hai): trên bản chép DB máy thu, mã trước và sau vòng đọc CÙNG một ảnh chụp phải ra cùng tập tin;
// và nguồn nào góp vào phần danh bạ ra ngoài đều có quyền trong sổ. Chạy dưới db/db-thu.sh oneinvest_suite_bt11_that --chay.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { cayHienTai, caySua, cayTruoc, datQuyen, doTrong, GOC } from "./ban-sao.mjs";

const URL_DB = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_bt11_that[a-z0-9_]*$/.test(URL_DB.split("?")[0])) { console.error("that.mjs: chỉ chạy trên DB của lượt oneinvest_suite_bt11_that"); process.exit(2); }
const pg = createRequire(path.join(GOC, "pipeline/package.json"))("pg");
const { SOURCE_RIGHTS, sourcesAllowed } = await import(pathToFileURL(path.join(GOC, "pipeline/lib/vocab.generated.mjs")).href);
const TRAN_CHAM = 0.2;
const loi = [];
const rong = [];
const noi = async () => { const c = new pg.Client({ connectionString: URL_DB }); await c.connect(); return c; };
const theoNguon = (cap) => { const m = {}; for (const [, s] of cap) m[s] = (m[s] ?? 0) + 1; return Object.fromEntries(Object.entries(m).sort()); };
const chu = (m) => Object.entries(m).map(([s, n]) => `${s} ${n}`).join(" · ") || "0 dòng";

// ---- một ảnh chụp cho mọi cây
const giu = await noi();
await giu.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
const { rows: [{ anh, luc }] } = await giu.query("SELECT pg_export_snapshot() AS anh, now()::text AS luc");
const env = { BT11_ANH: anh, BT11_LUC: luc };
const doCay = (t) => {
  const mat = (m) => doTrong(t, m, "mat-that.mts", { ...env, BT11_MAT: m });
  const app = mat("app"), api = mat("data-api"), pl = mat("pipeline");
  const kind = (k) => api.tin.filter((x) => x[2] === k);
  return {
    "tin cổng Invest": app.tin, "API bán": kind("sale"), "API thuê dài hạn": kind("rent_lt"), "API thuê ngắn hạn": kind("rent_st"),
    "tin có ảnh ở API": api.tin.filter((x) => x[3] > 0), "lượt dựng ảnh": pl.dungAnh, "ảnh của lượt dựng": pl.anh, dai: pl.dai, demAnh: pl.demAnh,
  };
};
/** Lệch giữa hai tập: {nguồn: số khoá chỉ có ở một bên}. */
const lech = (a, b) => {
  const ka = new Map(a.map((x) => [x[0], x])), kb = new Map(b.map((x) => [x[0], x])), ra = {};
  for (const [k, x] of ka) if (!kb.has(k)) ra[x[1]] = (ra[x[1]] ?? 0) + 1;
  for (const [k, x] of kb) if (!ka.has(k)) ra[x[1]] = (ra[x[1]] ?? 0) + 1;
  return ra;
};
const cayT = cayTruoc(), cayS = cayHienTai();
const truoc = doCay(cayT), sau = doCay(cayS);
const TAP = Object.keys(truoc).filter((k) => k !== "dai" && k !== "demAnh");
const tin = sourcesAllowed("listings", "api"), anhApi = sourcesAllowed("media", "api");
// Nguồn đang hiện mà bản chép có 0 dòng thì phép so không nói gì về nguồn ấy. S01 nằm ở bảng riêng, chỉ đếm ở tập thuê ngắn hạn.
const CAN = { "tin cổng Invest": sourcesAllowed("listings", "portal").filter((s) => s !== "S01"), "API bán": tin.filter((s) => s !== "S01"),
  "API thuê dài hạn": tin.filter((s) => s !== "S01"), "API thuê ngắn hạn": ["S01"], "tin có ảnh ở API": anhApi, "lượt dựng ảnh": anhApi, "ảnh của lượt dựng": anhApi };
// Ô 0 dòng chỉ được nhận khi bảng gốc, đếm bằng câu viết riêng ở đây và không qua sổ quyền, cũng 0: dữ liệu không có thì không phải
// bộ lọc giấu đi. Tập không có câu đếm gốc, hay câu ấy ra số khác 0, thì vẫn là phép đo rỗng.
const GOC_BANG = {
  "tin cổng Invest": ["tin còn trong hạn hiện 30 ngày", "SELECT count(*)::int AS n FROM sale_offers WHERE source = $1 AND last_seen >= now() - interval '30 days'"],
  "tin có ảnh ở API": ["ảnh công khai", "SELECT count(*)::int AS n FROM media_public WHERE originating_system_name = $1"],
};
const khongDong = async (k, s) => {
  const g = GOC_BANG[k];
  const n = g ? (await giu.query(g[1], [s])).rows[0].n : null;
  if (n === 0) console.log(`E6 ${k}: ${s} có 0 dòng vì bảng gốc có 0 ${g[0]} (đo trên dữ liệu cấy ở E2, E3, E5)`);
  else rong.push(`${k}: ${s} có 0 dòng${n === null ? "" : `, bảng gốc có ${n} ${g[0]}`}`);
};
for (const k of TAP) {
  const l = lech(truoc[k], sau[k]), n = theoNguon(sau[k]);
  console.log(`E6 ${k}: trước ${truoc[k].length} · sau ${sau[k].length} · lệch ${Object.keys(l).length ? chu(l) : 0} · ${chu(n)}`);
  if (Object.keys(l).length) loi.push(`${k}: lệch ${chu(l)}`);
  for (const s of CAN[k]) if (!n[s]) await khongDong(k, s);
}
console.log(`E6 dải diện tích: trước ${JSON.stringify(truoc.dai)} · sau ${JSON.stringify(sau.dai)}`);
try { assert.deepEqual(sau.dai, truoc.dai); } catch { loi.push("hai số của lệnh đếm dải diện tích lệch"); }
console.log(`E6 số đếm của lượt dựng ảnh: trước ${JSON.stringify(truoc.demAnh)} · sau ${JSON.stringify(sau.demAnh)}`);
try { assert.deepEqual(sau.demAnh, truoc.demAnh); } catch { loi.push("số đếm của lượt dựng ảnh lệch (tin nghỉ, tin đọc từ ảnh)"); }
if (!(sau.dai.coSo > 0 && sau.dai.coDai > 0)) rong.push("lệnh đếm dải diện tích có số bằng 0");

// ---- chiều đỏ của phép so: bỏ một nguồn khỏi danh sách được phép thì phép so phải nêu đúng nguồn ấy
const BO = "S06";
const pha = doCay(caySua("bo-s06", (so) => { datQuyen(so, BO, "listings", ["internal"]); datQuyen(so, BO, "media", ["internal"]); datQuyen(so, "S03", "media", ["internal"]); }));
// Ảnh: rút cả S03, vì tập «tin có ảnh ở API» của bản chép có thể chỉ có S03 — tập nào có nguồn bị rút thì phải mất đúng các nguồn ấy.
const RUT = { "tin có ảnh ở API": ["S03", BO], "lượt dựng ảnh": ["S03", BO], "ảnh của lượt dựng": ["S03", BO] };
// Lượt dựng ảnh chưa đọc sổ ở bản sao thì chiều đỏ này bắt được ngay: tập ấy không đổi.
for (const k of TAP.filter((k) => k !== "API thuê ngắn hạn")) {
  const l = Object.keys(lech(sau[k], pha[k])).sort(), n = theoNguon(sau[k]);
  const mong = (RUT[k] ?? [BO]).filter((s) => n[s]);
  if (!mong.length || l.join() !== mong.join()) loi.push(`chiều đỏ, ${k}: rút ${mong.join(", ") || "nguồn không có dòng nào"} mà phép so báo «${l.join(", ") || "không lệch"}»`);
  else console.log(`E6 chiều đỏ, ${k}: phép so báo lệch đúng ${l.join(", ")}`);
}
if (Object.keys(lech(sau["API thuê ngắn hạn"], pha["API thuê ngắn hạn"])).length) loi.push(`chiều đỏ: bỏ ${BO} làm đổi thuê ngắn hạn`);

// ---- mã nguồn trong bảng tin phải có trong sổ
const trongBang = (await giu.query("SELECT DISTINCT source FROM sale_offer_records ORDER BY 1")).rows.map((r) => r.source);
const la = trongBang.filter((s) => !SOURCE_RIGHTS.some((m) => m.code === s));
console.log(`E6 mã nguồn trong bảng tin: ${trongBang.join(", ")}`);
if (la.length) loi.push(`mã không có trong sổ: ${la.join(", ")}`);

// ---- AC-9 vế hai: nguồn góp vào phần danh bạ ra ngoài. Câu suy từ định nghĩa view đang sống: thay cột giá trị bằng cột nguồn.
const thayMot = (s, tu, bang, ten) => { const n = s.split(tu).length - 1; assert.ok(n >= 1, `${ten}: view không còn «${tu}» — sửa phép đo`); return s.replaceAll(tu, bang); };
/** Căn, mã băm không có bí danh sống nào để biết nguồn: đếm và in ra, không phán quyền. */
const KHONG_RO = "không rõ nguồn";
/** Phần tin của view hồ sơ dự án, cắt nguyên từ định nghĩa đang sống. `boLoc` gỡ vế lọc nguồn, `tinS08` đọc một tin như thể mã nguồn là S08: hai cờ của chiều đỏ. */
function phanTin(dinhNghia, { boLoc = false, tinS08 = null } = {}) {
  const m = dinhNghia.match(/\btin AS \(\s*SELECT DISTINCT r\.project_node_id AS id\s+(FROM [\s\S]*?)\n\s*\),/);
  assert.ok(m, "project_public_profiles: không tìm thấy phần tin — sửa phép đo");
  const tu = tinS08 === null ? m[1] : thayMot(m[1], "JOIN sale_offers s ON", `JOIN (SELECT offer_id, kind, CASE WHEN offer_id = ${pg.Client.prototype.escapeLiteral(tinS08)} THEN 'S08' ELSE source END AS source FROM sale_offers) s ON`, "project_public_profiles");
  if (!boLoc) return tu;
  const LOC = /AND \(?s\.source <> ALL \(ARRAY\[[^\]]*\]\)\)?/g;
  assert.equal(tu.match(LOC)?.length, 1, "project_public_profiles: không tìm thấy vế lọc nguồn — sửa phép đo");
  return tu.replace(LOC, "");
}
async function gopDanhBa(c, coTin = {}) {
  const def = async (v) => (await c.query("SELECT pg_get_viewdef($1::regclass, true) AS d", [v])).rows[0].d.trim().replace(/;$/, "");
  const dem = async (cau) => Object.fromEntries((await c.query(`SELECT coalesce(s, '?') AS s, count(*)::int AS n FROM (${cau}) z GROUP BY 1 ORDER BY 1`)).rows.map((r) => [r.s, r.n]));
  const rb = thayMot(await def("registry_buildings"), "SELECT a.value", "SELECT a.source AS value", "registry_buildings");
  const ten = thayMot(await def("v_chieu_building_names"), "a.value", "a.source", "v_chieu_building_names");
  const can = thayMot(await def("v_chieu_units"), "fa.value\n", "fa.evidence ->> 'nguon'::text AS value\n", "v_chieu_units");
  return {
    "tên toà chính": await dem(`SELECT building_name AS s FROM (${rb}) q WHERE building_name IS NOT NULL`),
    "mọi tên toà": await dem(`SELECT s FROM (${ten}) q(building_key, s)`),
    "căn": await dem(`SELECT DISTINCT u.unit_key, coalesce(a.source, '${KHONG_RO}') AS s FROM v_chieu_units u LEFT JOIN registry_aliases a ON a.object_key = u.unit_key AND a.retired_at IS NULL`),
    "thuộc tính căn": await dem(`SELECT x.s FROM (${can}) q, LATERAL (VALUES (living_area), (bedrooms), (bathrooms), (property_type)) x(s) WHERE x.s IS NOT NULL`),
    "mã băm": await dem(`SELECT coalesce(a.source, '${KHONG_RO}') AS s FROM registry_code_hashes h LEFT JOIN registry_aliases a ON a.object_key = h.object_key AND a.kind = 'ma_nguon' AND a.retired_at IS NULL`),
    "tin làm dự án có trang": await dem(`SELECT s.source AS s ${phanTin(await def("project_public_profiles"), coTin)}
       AND r.project_node_id IN (SELECT project_node_id FROM project_public_profiles)`),
  };
}
const quyen = { du_an: sourcesAllowed("project_info", "api"), tin: sourcesAllowed("listings", "portal") };
const saiQuyen = (g) => Object.entries(g).flatMap(([ten, n]) => Object.keys(n).filter((s) => s !== KHONG_RO && !(ten === "tin làm dự án có trang" ? quyen.tin : quyen.du_an).includes(s)).map((s) => `${ten}: ${s} (${n[s]} dòng) không có quyền`));
const gop = await gopDanhBa(giu);
for (const [ten, n] of Object.entries(gop)) { console.log(`AC-9 ${ten}: ${chu(n)}`); if (!Object.keys(n).some((s) => s !== KHONG_RO)) rong.push(`${ten}: 0 dòng`); }
loi.push(...saiQuyen(gop));
await giu.query("ROLLBACK");
await giu.end();

const ghi = await noi();
await ghi.query("BEGIN");
const them = await ghi.query(`INSERT INTO registry_aliases (object_key, kind, value, source) SELECT building_key, 'ten', 'BT11 toà cấy', 'S10' FROM registry_buildings ORDER BY 1 LIMIT 1`);
assert.equal(them.rowCount, 1, "không cấy được tên toà S10");
const doS10 = saiQuyen(await gopDanhBa(ghi)).filter((x) => x.startsWith("mọi tên toà: S10"));
await ghi.query("ROLLBACK");
// Đọc một tin đang làm dự án có trang như thể nó mang mã S08: view còn lọc thì không thấy, gỡ vế lọc thì phải đỏ.
// Đổi trong câu đọc, không đổi trong bảng: offer_project gắn dự án theo mã nguồn, đổi trong bảng là tin mất luôn liên kết.
const { rows: [tinMau] } = await ghi.query(`SELECT s.offer_id FROM offer_registry_link r JOIN sale_offers s ON s.offer_id = r.offer_id
  JOIN project_public_profiles p ON p.project_node_id = r.project_node_id WHERE s.kind IN ('sale', 'rent_lt') AND s.source = ANY($1) ORDER BY 1 LIMIT 1`, [quyen.tin]);
assert.ok(tinMau, "không có tin nào làm dự án có trang để thử chiều đỏ");
const cuaS08 = (ds) => ds.filter((x) => x.startsWith("tin làm dự án có trang: S08"));
const conLoc = cuaS08(saiQuyen(await gopDanhBa(ghi, { tinS08: tinMau.offer_id }))), goLoc = cuaS08(saiQuyen(await gopDanhBa(ghi, { tinS08: tinMau.offer_id, boLoc: true })));
if (conLoc.length !== 0 || goLoc.length !== 1) loi.push(`chiều đỏ: tin S08 làm dự án có trang, view còn lọc ${conLoc.length} dòng đỏ (cần 0), gỡ vế lọc ${goLoc.length} (cần 1)`);
else console.log(`AC-9 chiều đỏ: gỡ vế lọc nguồn của view → ${goLoc[0]}`);
await ghi.end();
if (doS10.length !== 1) loi.push("chiều đỏ: cấy tên toà nguồn S10 mà phép đếm không đỏ");
else console.log(`AC-9 chiều đỏ: ${doS10[0]}`);

// ---- giờ câu trang đầu
const gio = { truoc: {}, sau: {} };
for (const [ten, t] of [["truoc", cayT], ["sau", cayS]]) for (const m of ["app", "data-api"]) Object.assign(gio[ten], doTrong(t, m, "mat-that.mts", { BT11_MAT: m, BT11_GIO: "1" }));
for (const k of Object.keys(gio.truoc)) {
  const a = gio.truoc[k], b = gio.sau[k];
  console.log(`E6 giờ ${k}: trung vị trước ${a.toFixed(0)} ms · sau ${b.toFixed(0)} ms · ${b >= a ? "+" : ""}${((b / a - 1) * 100).toFixed(0)} %`);
  if (b > a * (1 + TRAN_CHAM)) loi.push(`${k} chậm hơn trước ${((b / a - 1) * 100).toFixed(0)} % (trần 20 %)`);
}

for (const x of loi) console.error(`ĐỎ ${x}`);
for (const x of rong) console.error(`RỖNG ${x}`);
process.exitCode = loi.length ? 1 : rong.length ? 3 : 0;
