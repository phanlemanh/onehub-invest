#!/usr/bin/env node
// danh-ba-cum-toa-that.mjs — DA59 danh-ba-hai-khu-thu-bac-cum-toa E1, E4, E6, E7, E9: đo migration thay v_toa_nut_vung trên bản
// chép DB máy thu. Mọi bước trong MỘT giao dịch rồi ROLLBACK: không ghi dòng nào, view trả về như trước khi chạy. Chỉ in số, mã
// toà dạng khoá nội bộ, không in tên nguồn. Lệch một ô → thoát 1 nêu ô; DB sai hay thiếu tệp → thoát 2.
// Chạy trên bản chép (M5): DATABASE_URL=…/oneinvest_may_thu node pipeline/scripts/danh-ba-cum-toa-that.mjs [--khong-ap]
// --khong-ap: bỏ bước áp migration (chiều đỏ của E1: phải thoát 1 và in «0/38»).
// Không chạy trên DB `oneinvest` của máy thu: CREATE OR REPLACE VIEW trong giao dịch giữ khoá độc quyền trên view tới ROLLBACK.
import { readFileSync, readdirSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { GOC } from "./db-thu-dbv.mjs";
import { localReadSql, selectList } from "../sync-cloud.mjs";
import { KHU_SLUG } from "../lib/mau-hai-khu.mjs";

const SLUG = "danh-ba-hai-khu-thu-bac-cum-toa";
// Hai phân khu thử của Vinhomes Grand Park: The Rainbow, The Origami (mốc 04/12: 38 toà, 815 tin).
const HAI_KHU = [44, 48];
const MOC_TOA = 38;
const NGUONG_GIAY = 1.0;
const BANG_CLOUD = ["asset_nodes", "registry_buildings", "offer_registry_link"];

const loi = [];
const o = (ten, dat, dong, vi = "") => {
  console.log(`${dat ? "  " : "✗ "}${ten}: ${dong}${dat ? "" : ` — ${vi}`}`);
  if (!dat) loi.push(ten);
};

/** Tên DB đo: bản chép (oneinvest_*), không bao giờ DB máy thu `oneinvest`. */
export function chotTenDb(url) {
  const ten = url ? new URL(url).pathname.slice(1) : "";
  if (!ten || ten === "oneinvest" || !ten.startsWith("oneinvest_")) return null;
  return ten;
}

/** Migration của hàng (số do giám sát cấp) và tệp lùi; thiếu hay thừa → null. */
export function docTep(goc = GOC) {
  const mig = readdirSync(join(goc, "db/migrations")).filter((f) => /^\d+_v_toa_nut_vung_cum\.sql$/.test(f));
  const luiDir = join(goc, "_acceptance", SLUG, "lui");
  const lui = readdirSync(luiDir).filter((f) => /^lui-[0-9A-Z]+\.sql$/.test(f));
  if (mig.length !== 1 || lui.length !== 1) return null;
  return { mig: readFileSync(join(goc, "db/migrations", mig[0]), "utf8"), lui: readFileSync(join(luiDir, lui[0]), "utf8"),
    tenMig: mig[0], tenLui: lui[0] };
}

/** Tiền tố tên toà theo mã S09: rút CTE s09 + chon từ chính migration, không viết lại biểu thức. */
export function cteTienTo(mig) {
  const a = mig.indexOf("WITH s09 AS ("), b = mig.indexOf("), s16 AS (");
  if (a < 0 || b < 0) throw new Error("migration không có CTE s09/chon như 114");
  return `${mig.slice(a, b)})`;
}

/** Câu tên của Invest (app/src/lib/offers-public.ts): đọc chuỗi từ tệp, chỉ đổi lọc một tin thành một tập tin. */
export function cauTenInvest(goc = GOC) {
  const s = readFileSync(join(goc, "app/src/lib/offers-public.ts"), "utf8");
  const i = s.indexOf("SELECT l.muc, rb.building_name");
  if (i < 0) throw new Error("offers-public.ts không còn câu tên PL37");
  const sql = s.slice(i, s.indexOf("`", i));
  const doi = sql.replace("SELECT l.muc", "SELECT l.offer_id, l.muc").replace("WHERE l.offer_id = $1", "WHERE l.offer_id = ANY($1)");
  if (!doi.includes("l.offer_id, l.muc") || !doi.includes("ANY($1)")) throw new Error("câu tên của offers-public.ts đổi khuôn");
  return doi;
}

const trungVi = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

async function chupToa(c) {
  const { rows } = await c.query("SELECT building_key, region_node_id::text AS r, region_node_id_goc::text AS g, nguon FROM v_toa_nut_vung");
  return new Map(rows.map((x) => [x.building_key, x]));
}

async function chupTin(c) {
  const { rows } = await c.query(`SELECT offer_id, status, muc, building_key, upi, subzone_node_id::text AS subzone_node_id FROM offer_building`);
  return new Map(rows.map((x) => [x.offer_id, x]));
}

/** L7 (mo-hinh-danh-ba-du-an §3.2), viết theo lời luật trên offer_building: vùng của tin trỏ nút không phải subzone, hoặc nút nghỉ. */
async function demL7(c) {
  const { rows } = await c.query(`SELECT count(*)::int AS n FROM offer_building ob JOIN asset_nodes n ON n.id = ob.subzone_node_id
    WHERE n.node_type <> 'subzone' OR COALESCE((n.meta ->> 'nghi')::boolean, false)`);
  return rows[0].n;
}

/** Tập dòng lên cloud của ba bảng, dựng bằng chính selectList + localReadSql của sync-cloud (cột, lọc cha sống). */
async function tapCloud(c) {
  const { rows: lc } = await c.query(`SELECT table_name AS t, column_name AS c, udt_name AS u FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = ANY($1) ORDER BY table_name, ordinal_position`, [BANG_CLOUD]);
  const out = {};
  for (const t of BANG_CLOUD) {
    const cols = lc.filter((r) => r.t === t).map((r) => r.c);
    const geo = lc.filter((r) => r.t === t && (r.u === "geometry" || r.u === "geography")).map((r) => r.c);
    const { rows } = await c.query(localReadSql(t, selectList(t, cols, geo).sql));
    out[t] = rows.map((r) => r.j);
  }
  return out;
}

async function lamTuoi(c, coLamTuoi) {
  // P3 noi-gan-doc-theo-mot-tin: offer_registry_link thành bảng tính sẵn; vào main trước DA59 thì làm tươi sau mỗi lần đổi view.
  if (coLamTuoi) await c.query("SELECT lam_tuoi_offer_registry_link()");
}

async function main() {
  const khongAp = process.argv.includes("--khong-ap");
  const ten = chotTenDb(process.env.DATABASE_URL);
  if (!ten) { console.error("DATABASE_URL phải trỏ bản chép oneinvest_* (không bao giờ DB máy thu oneinvest)"); return 2; }
  const tep = docTep();
  if (!tep) { console.error(`cần đúng một db/migrations/<số>_v_toa_nut_vung_cum.sql và một _acceptance/${SLUG}/lui/lui-<số>.sql`); return 2; }
  console.log(`DA59 đo trên ${ten} · ${tep.tenMig} · ${tep.tenLui}${khongAp ? " · --khong-ap (chiều đỏ)" : ""}`);
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  try {
    await c.query("BEGIN");
    const ap = async () => { if (!khongAp) await c.query(tep.mig); };
    const coLamTuoi = (await c.query("SELECT to_regprocedure('lam_tuoi_offer_registry_link()') IS NOT NULL AS co")).rows[0].co;
    const khu = (await c.query(`SELECT n.id::int AS id FROM asset_nodes n JOIN asset_nodes p ON p.id = n.parent_id
      WHERE n.id = ANY($1) AND n.node_type = 'subzone' AND p.node_type = 'project' AND p.slug = $2`, [HAI_KHU, KHU_SLUG.gp])).rows;
    if (khu.length !== HAI_KHU.length) { console.error(`nút ${HAI_KHU.join(", ")} không còn là phân khu của ${KHU_SLUG.gp}`); return 2; }
    const gp = (await c.query("SELECT id::text AS id FROM asset_nodes WHERE node_type = 'project' AND slug = $1", [KHU_SLUG.gp])).rows[0].id;
    const tienTo = new Map((await c.query(`${cteTienTo(tep.mig)} SELECT building_key, tien_to FROM chon`)).rows.map((r) => [r.building_key, r.tien_to]));
    const active = new Set((await c.query("SELECT building_key FROM buildings WHERE status = 'active'")).rows.map((r) => r.building_key));

    // 1. Chụp trước áp.
    const toa0 = await chupToa(c), tin0 = await chupTin(c), l70 = await demL7(c), cloud0 = await tapCloud(c);
    const khuSet = new Set(HAI_KHU.map(String));
    const haiKhu = [...toa0.values()].filter((t) => active.has(t.building_key) && khuSet.has(t.r)).map((t) => t.building_key);

    // 2. Áp migration.
    await ap();
    await lamTuoi(c, coLamTuoi);
    const toa1 = await chupToa(c);

    // E1 (AC-1): mỗi toà của hai khu có nút hiệu lực là đúng một cụm con của phân khu cũ, meta.s09_cum = tiền tố tên toà.
    const nut = new Map((await c.query(`SELECT id::text AS id, parent_id::text AS p, node_type, meta ->> 's09_cum' AS cum,
      COALESCE((meta ->> 'nghi')::boolean, false) AS nghi FROM asset_nodes`)).rows.map((r) => [r.id, r]));
    const lechE1 = [];
    let duoiCum = 0, treo = 0;
    for (const k of haiKhu) {
      const t0 = toa0.get(k), t1 = toa1.get(k), n = nut.get(t1?.r), tt = tienTo.get(k);
      const dung = n && n.node_type === "subzone" && !n.nghi && n.p === t0.r && tt && n.cum === tt && t1.nguon === "s09_cum";
      if (dung) duoiCum++; else lechE1.push(`${k} (nút ${t1?.r}, tiền tố ${tt ?? "—"})`);
      if (tt && khuSet.has(t1?.r)) treo++;
    }
    o("E1 hai khu", duoiCum === haiKhu.length && treo === 0 && haiKhu.length > 0,
      `hai khu: ${duoiCum}/${haiKhu.length} toà dưới cụm, ${treo} toà có tiền tố treo dưới phân khu (mốc 04/12: 0/${MOC_TOA})`,
      `lệch: ${lechE1.slice(0, 10).join("; ")}${lechE1.length > 10 ? ` … +${lechE1.length - 10}` : ""}`);

    // E4 (AC-4): chỉ 38 toà đổi, chỉ region_node_id + nguon; tệp lùi trả bản chụp về như trước.
    const doi = [...toa1.values()].filter((t) => JSON.stringify(t) !== JSON.stringify(toa0.get(t.building_key)));
    const ngoai = doi.filter((t) => !haiKhu.includes(t.building_key));
    const doiGoc = doi.filter((t) => t.g !== toa0.get(t.building_key)?.g);
    const giu = toa1.size - doi.length;
    o("E4 khác", ngoai.length === 0 && doiGoc.length === 0 && doi.length === haiKhu.length && toa1.size === toa0.size && giu > 0,
      `khác: ${doi.length} toà, ${ngoai.length} ngoài nút ${HAI_KHU.join("/")}, ${doiGoc.length} đổi region_node_id_goc; còn lại ${giu} toà giữ nguyên`,
      `toà đổi phải đúng ${haiKhu.length} toà của hai khu, chỉ region_node_id + nguon`);
    await c.query(tep.lui);
    const toa2 = await chupToa(c);
    const khacLui = [...toa0.keys()].filter((k) => JSON.stringify(toa2.get(k)) !== JSON.stringify(toa0.get(k))).length + Math.abs(toa2.size - toa0.size);
    o("E4 sau lùi", khacLui === 0, `sau lùi: ${khacLui} toà khác bản chụp trước áp`, "tệp lùi phải trả view về đúng bản chụp");

    // 5. Áp lại cho các bước sau.
    await ap();
    await lamTuoi(c, coLamTuoi);

    // E6 (AC-6): so offer_building trước và sau áp.
    // CHỜ PHÁN (tin GS 05/12): lời AC-6 «815 tin đổi subzone_node_id sang cụm» không khớp view 155 — subzone_node_id chỉ có ở tin
    // mức vùng; nút vùng của toà chỉ vào toa_hop_le. Ở đây assert phần đúng với cả hai cách đọc (tin đổi đều của toà đổi; L7 bằng
    // nhau) và in số đổi theo từng kiểu; assert subzone_node_id thêm vào khi lời AC đã chốt lại.
    const tin1 = await chupTin(c), l71 = await demL7(c);
    const toaDoi = new Set(doi.map((t) => t.building_key));
    const tinDoi = [...tin1.values()].filter((x) => JSON.stringify(x) !== JSON.stringify(tin0.get(x.offer_id)));
    const tinNgoai = tinDoi.filter((x) => !toaDoi.has(x.building_key));
    const kieu = {};
    for (const x of tinDoi) {
      const t0 = tin0.get(x.offer_id);
      const k = `${t0?.status ?? "—"}/${t0?.muc ?? "—"}→${x.status}/${x.muc ?? "—"}`;
      kieu[k] = (kieu[k] ?? 0) + 1;
    }
    const subDoi = [...tin1.values()].filter((x) => x.subzone_node_id !== (tin0.get(x.offer_id)?.subzone_node_id ?? null)).length;
    const tinCuaToa = (m) => [...m.values()].filter((x) => haiKhu.includes(x.building_key)).length;
    console.log(`  E6 tin của ${haiKhu.length} toà: trước ${tinCuaToa(tin0)}, sau ${tinCuaToa(tin1)} (mốc 04/12: 815); subzone_node_id đổi: ${subDoi}`);
    o("E6 tin đổi", tinNgoai.length === 0 && tin1.size === tin0.size,
      `tin đổi: ${tinDoi.length} (${Object.entries(kieu).map(([k, n]) => `${k}: ${n}`).join(", ") || "—"}), ${tinNgoai.length} ngoài toà đổi`,
      `tin ngoài toà đổi: ${tinNgoai.slice(0, 5).map((x) => x.offer_id).join(", ")}`);
    o("E6 L7", l70 === l71, `vi phạm L7 trước ${l70}, sau ${l71}`, "số tin vi phạm L7 phải giữ nguyên");

    // E7 (AC-7): ba lần đếm offer_building sau áp, trung vị ≤ 1,0 giây.
    const lan = [];
    for (let i = 0; i < 3; i++) {
      const t = process.hrtime.bigint();
      await c.query("SELECT count(*) FROM offer_building");
      lan.push(Number(process.hrtime.bigint() - t) / 1e9);
    }
    const tv = trungVi(lan);
    o("E7 thời gian", tv <= NGUONG_GIAY, `đếm offer_building: trung vị ${tv.toFixed(2)} giây (${lan.map((x) => x.toFixed(2)).join(", ")})`,
      `cần ≤ ${NGUONG_GIAY} giây`);

    // E9 (AC-9): tập lên cloud dựng bằng hàm của sync-cloud; nút vùng có trong asset_nodes đồng bộ; tên Invest; số tin theo dự án.
    const cloud1 = await tapCloud(c);
    const nutCloud = new Set(cloud1.asset_nodes.map((j) => String(JSON.parse(j).id)));
    const rb = cloud1.registry_buildings.map((j) => JSON.parse(j));
    const orl = cloud1.offer_registry_link.map((j) => JSON.parse(j));
    const nutVung = new Set([
      ...rb.filter((r) => haiKhu.includes(r.building_key)).map((r) => String(r.region_node_id)),
      ...orl.filter((r) => r.subzone_node_id != null).map((r) => String(r.subzone_node_id)),
    ]);
    const thieu = [...nutVung].filter((id) => !nutCloud.has(id));
    o("E9 nút vùng", thieu.length === 0, `nút vùng lên cloud: ${nutVung.size} nút, ${thieu.length} thiếu trong tập asset_nodes đồng bộ`,
      `thiếu: ${thieu.slice(0, 10).join(", ")}`);
    // Tên Invest: chạy đúng câu của offers-public.ts trên bảng tạm dựng từ tập lên cloud (bảng tạm che bảng/view cùng tên).
    for (const t of BANG_CLOUD) {
      await c.query(`CREATE TEMP TABLE ${t} ON COMMIT DROP AS SELECT * FROM json_populate_recordset(NULL::public.${t}, $1::json)`,
        [`[${cloud1[t].join(",")}]`]);
    }
    const idToa = orl.filter((r) => haiKhu.includes(r.building_key)).map((r) => r.offer_id);
    const tenInvest = (await c.query(cauTenInvest(), [idToa])).rows;
    const rong = tenInvest.filter((r) => !String((r.muc === "phan_khu" ? r.subzone_name : r.building_name) ?? "").trim()).length;
    o("E9 tên Invest", rong === 0 && idToa.length > 0, `tên Invest rỗng: ${rong}/${idToa.length} tin của ${haiKhu.length} toà`,
      "mọi tin của toà đổi phải có tên");
    const demDuAn = (tap) => tap.offer_registry_link.map((j) => JSON.parse(j)).filter((r) => String(r.project_node_id) === gp).length;
    const da0 = demDuAn(cloud0), da1 = demDuAn(cloud1);
    o("E9 dự án", da0 === da1, `tin theo dự án Grand Park trước = ${da0}, sau = ${da1}`, "số tin theo dự án phải giữ nguyên");
  } finally {
    await c.query("ROLLBACK").catch(() => {});
    await c.end();
  }
  console.log(loi.length ? `LỆCH: ${loi.join(", ")}` : "ĐẠT");
  return loi.length ? 1 : 0;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then((code) => { process.exitCode = code; }, (e) => { console.error(e); process.exitCode = 2; });
}
