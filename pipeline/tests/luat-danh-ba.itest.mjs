// luat-danh-ba.itest.mjs — LC3: các ca chạm DB của tám kiểm luật danh bạ. Chỉ chạy trong cụm dùng một lần:
//   bash _acceptance/kiem-luat-cau-truc-hang-dem/probes/db.sh LC3-AC-2
// Một bản sao của DB của lượt được cấy danh bạ sạch rồi làm khuôn; mỗi ca chạy trên một bản sao riêng (CREATE DATABASE … TEMPLATE), nên bảng chỉ-thêm không cần dọn.
// Mọi tên dự án, phân khu, mã là chữ bịa.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { dongDoQ1 } from "../../scripts/lib/bao-cao-ngay.mjs";
import { writeAssertions } from "../lib/assert.mjs";
import * as GOC from "../lib/luat-danh-ba.mjs";
import { dotBien, thayChu } from "./luat-danh-ba-dot-bien.mjs";

const KHUON = process.env.DATABASE_URL ?? "";
if (!process.env.DB_THU_CONTAINER || !/\/oneinvest_suite_[a-z0-9_]+$/.test(KHUON)) throw new Error("luat-danh-ba.itest: chỉ chạy qua db/db-thu.sh oneinvest_suite_<bộ> --chay-trong");
const REPO = fileURLToPath(new URL("../..", import.meta.url));
const TAM = mkdtempSync(path.join(tmpdir(), "lc3-itest-"));
const MA = GOC.LUAT.map((l) => l.ma);
/** Tệp của pipeline/ và pipeline/logs/ trong kho, kèm giờ sửa: lệnh thử phải chỉ ghi vào cây chép. */
const tepKho = () => ["pipeline", "pipeline/logs"].flatMap((d) => existsSync(path.join(REPO, d)) ? readdirSync(path.join(REPO, d)).map((x) => `${d}/${x} ${lstatSync(path.join(REPO, d, x)).mtimeMs}`) : []);
const TEP_TRUOC = tepKho();

// ---------------------------------------------------------------- danh bạ sạch

const PA = 910001, PK = 910002, P_UNG_VIEN = 910003, P_QUA_THE = 910004, PK2 = 910005;
const khoa = (loai, n) => `${loai}_${String(8800000 + n).padStart(26, "0")}`;
const TOA = khoa("bld", 1);
let dem_ = 100;
const nutMoi = () => 920000 + ++dem_;

async function nut(c, loai, ten, { id = nutMoi(), cha = null, biDanh = [], nghi = false, bac = "xac_minh" } = {}) {
  await c.query(`INSERT INTO asset_nodes (id, node_type, name, slug, parent_id, aliases, meta, catalog_tier) OVERRIDING SYSTEM VALUE VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [id, loai, ten, `lc3-${id}`, cha, biDanh, nghi ? { nghi: true } : {}, bac]);
  return id;
}
async function toa(c, k, vung, { ten = "Toà thử", trangThai = "active", gop = null } = {}) {
  await c.query(`INSERT INTO buildings (building_key, status, merged_into, region_node_id, upi, iso_region, catalog_tier)
    VALUES ($1, $2, $3, $4, 'urn:vnre:upi:1:VN:VN-HN:' || $1, 'VN-HN', 'xac_minh')`, [k, trangThai, gop, vung]);
  await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, 'ten', $2, 'S16')`, [k, ten]);
}
/** Một căn của toà, kèm dòng nguồn khai `cao` ở bản thu `ban`. `cao` undefined: nguồn không có dòng nào của căn. */
async function can(c, toaK, maCan, cao, { ban = "lc3-thu-1", kieu = "APARTMENT" } = {}) {
  const k = khoa("unt", ++dem_);
  await c.query(`INSERT INTO units (unit_key, building_key, floor, sub_id, catalog_tier) VALUES ($1, $2, '1', $1, 'xac_minh')`, [k, toaK]);
  await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, 'ma_nguon', 'gia-mau/' || $2, 'S16')`, [k, maCan]);
  if (cao !== undefined) await khai(c, maCan, cao, { ban, kieu });
}
const khai = (c, maCan, cao, { ban = "lc3-thu-1", kieu = "APARTMENT" } = {}) => c.query(
  `INSERT INTO stg_s16_can_chi_tiet (snapshot_id, du_an, toa, ma_can, dong, height_type, property_type) VALUES ($1, 'gia-mau', 'T', $2, 0, $3, $4)`, [ban, maCan, cao, kieu]);
const banThu = (c, id, luc) => c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, collected_at, manifest) VALUES ($1, 'vn', 'S16', $2, '{}')`, [id, luc]);
/** Một tin S03, mỗi phần tử của `bai` là một bài { du, pk } trỏ dự án, phân khu. */
async function tin(c, ma, bai) {
  const post = bai.map((_, i) => `${ma}-b${i}`);
  await c.query(`INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen, post_ids, source) VALUES ($1, 'sale', now(), now(), $2, 'S03')`, [ma, post]);
  await writeAssertions(c, bai.flatMap(({ du, pk }, i) => [["project_node_id", du], ["subzone_node_id", pk]].filter(([, v]) => v).map(([field, v]) =>
    ({ subject_key: `S03:${post[i]}`, field, value: String(v), evidence_tier: "inferred", method: "e1_rule", method_version: "thu@1", rule_id: "lc3-thu", evidence: {} }))));
}

async function caySach(c) {
  // Migration 032 cấy sẵn ba nút loại toà, tức ba vi phạm L1.
  await c.query("DELETE FROM asset_nodes WHERE node_type = 'building'");
  await nut(c, "project", "Vịnh Ngọc", { id: PA });
  await nut(c, "subzone", "Bình Minh", { id: PK, cha: PA });
  await nut(c, "subzone", "Hoa Sữa", { id: PK2, cha: PA });
  await nut(c, "project", "Đồi Thông", { id: P_UNG_VIEN, bac: "mot_loi_khai" });
  await nut(c, "project", "Bến Lá", { id: P_QUA_THE, bac: "mot_loi_khai" });
  const { rows: [{ id: the }] } = await c.query(`INSERT INTO project_link_rules (source, can_cu, mau_bam, so_ma, decided_by) VALUES ('S06', 'thu', $1, 1, 'thu') RETURNING id`, ["a".repeat(64)]);
  await c.query(`INSERT INTO project_links (source, source_project_id, asset_node_id, status, can_cu, rule_id) VALUES ('S06', 'gia-1', $1, 'noi', 'thu', $2)`, [P_QUA_THE, the]);
  await banThu(c, "lc3-thu-1", "2027-01-01T01:00:00Z");
  await c.query(`INSERT INTO stg_s16_khu (snapshot_id, du_an, khu_id, khu_ten) VALUES ('lc3-thu-1', 'gia-mau', 'k1', 'Khu thử')`);
  await c.query(`INSERT INTO stg_s16_toa (snapshot_id, du_an, khu_id, toa_id) VALUES ('lc3-thu-1', 'gia-mau', 'k1', 't1')`);
  await c.query(`INSERT INTO stg_s09_item (snapshot_id, source_id, kind, payload) VALUES ('lc3-thu-1', 'gia-9', 'du-an', $1)`,
    [{ chiTiet: { meta: { code: "200" }, data: { id: "gia-9", insight_by_sector: [{ sector_id: "sec-1", sector_name: "Khu chín", type: "HIGH_RISE" }], insight_by_block: [{ id: "toa-chin", block_code: "T9", sector_uuid: "sec-1" }] } } }]);
  await toa(c, TOA, PK, { ten: "Toà Sạch" });
  await can(c, TOA, "A-101", "HIGH_RISE");
  await tin(c, "tin-sach-1", [{ du: PA, pk: PK }]);
  await tin(c, "tin-sach-2", [{ du: PA, pk: PK2 }]);
}

// ---------------------------------------------------------------- bản sao cho từng ca

const urlDb = (ten, ai) => { const u = new URL(KHUON); u.pathname = `/${ten}`; if (ai) [u.username, u.password] = ai; return u.toString(); };
const TEN_GOC = new URL(KHUON).pathname.slice(1), TEN_KHUON = `oneinvest_suite_lc3_khuon_${process.pid}`;
let quanTri;
before(async () => {
  quanTri = new pg.Client({ connectionString: urlDb("postgres") });
  await quanTri.connect();
  // pg_cron giữ một phiên vào DB gốc và tự nối lại, nên không lấy DB gốc làm khuôn cho từng ca: cắt phiên ấy một lần, chép ra khuôn riêng.
  for (let lan = 1; ; lan++) {
    await quanTri.query("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND pid <> pg_backend_pid()", [TEN_GOC]);
    try { await quanTri.query(`CREATE DATABASE ${TEN_KHUON} TEMPLATE ${TEN_GOC}`); break; } catch (e) { if (e.code !== "55006" || lan >= 5) throw e; }
  }
  const c = new pg.Client({ connectionString: urlDb(TEN_KHUON) });
  await c.connect();
  try { await caySach(c); } finally { await c.end(); }
});
after(async () => { await quanTri?.query(`DROP DATABASE IF EXISTS ${TEN_KHUON} WITH (FORCE)`); await quanTri?.end(); rmSync(TAM, { recursive: true, force: true }); });

let soBan = 0;
/** Chạy `viec(c, url)` trên một bản sao của danh bạ sạch. */
async function ban(viec) {
  const ten = `oneinvest_suite_lc3_${process.pid}_${++soBan}`;
  await quanTri.query(`CREATE DATABASE ${ten} TEMPLATE ${TEN_KHUON}`);
  const c = new pg.Client({ connectionString: urlDb(ten) });
  c.on("error", () => {});
  await c.connect();
  try { return await viec(c, urlDb(ten)); } finally {
    await c.end();
    await quanTri.query(`DROP DATABASE ${ten} WITH (FORCE)`);
  }
}
const demLuat = async (c, M = GOC, o = {}) => Object.fromEntries((await M.demLuat(c, { hetLuc: Date.now() + 90e3, ...o })).map((r) => [r.ma, r]));
const so = (r) => Object.fromEntries(MA.map((m) => [m, r[m].khoa?.length ?? null]));
const mongSo = (tang = {}) => Object.fromEntries(MA.map((m) => [m, tang[m] ?? 0]));
const lyDo = (r) => Object.fromEntries(MA.filter((m) => r[m].lyDo).map((m) => [m, r[m].lyDo]));

// ---------------------------------------------------------------- AC-2: cấy một vi phạm

const V_KHAC = khoa("bld", 50);
/** ca → { cay, tang: luật nào tăng mấy, ten: tên phải thấy, bo: chỗ bỏ điều kiện của luật }. */
const CAY = {
  "l1": { cay: (c) => nut(c, "building", "Tháp Thử", { cha: PA }), tang: { L1: 1 }, ten: "Tháp Thử", bo: ['n.node_type === "building"', "false"] },
  "l2": { cay: (c) => nut(c, "project", "Vịnh Ngọc Mới"), tang: { L2: 1 }, ten: "Vịnh Ngọc trong Vịnh Ngọc Mới", bo: ["if (a.tu < 2 && !trung) continue;", "continue;"] },
  "l3-goc": { cay: (c) => nut(c, "project", "Rừng Sồi_CT"), tang: { L3: 1 }, ten: "Rừng Sồi_CT", bo: ["const hauTo = (t) => ", "const hauTo = (t) => false && "] },
  "l3-phan-khu": { cay: (c) => nut(c, "subzone", "Phố Biển (shophouse)", { cha: PA }), tang: { L3: 1 }, ten: "Phố Biển (shophouse)" },
  "l4": { cay: async (c) => { await toa(c, V_KHAC, PK, { ten: "Dãy Thử" }); await can(c, V_KHAC, "B-01", "LOW_RISE"); await can(c, V_KHAC, "B-02", "LOW_RISE"); },
    tang: { L4: 1 }, ten: "Dãy Thử (Bình Minh)", phu: { can: 2, chua_khai: 0, day_s09: 0 }, bo: ["toa.filter((t) => t.thap > 0)", "toa.filter(() => false)"] },
  "l5": { cay: (c) => nut(c, "subzone", "The Binh-Minh", { cha: PA }), tang: { L5: 1 }, ten: "Bình Minh, The Binh-Minh (Vịnh Ngọc)", bo: ['.replace(/^the\\s+/, "")', ""] },
  "l6": { cay: (c) => toa(c, V_KHAC, PA, { ten: "Toà Treo" }), tang: { L6: 1 }, ten: "Toà Treo (Vịnh Ngọc)", phu: { co_can: 0 }, bo: ["toa.filter((t) => duAn.has(t.nut))", "toa.filter(() => false)"] },
  // Nút đổi loại sau khi tin đã trỏ vào: bảng phát biểu không cho ghi lời khai sai loại, nên đường thật tới vi phạm là đổi nút.
  "l7-sai-loai": { cay: (c) => c.query("UPDATE asset_nodes SET node_type = 'project' WHERE id = $1", [PK2]), tang: { L7: 1 }, ten: "Hoa Sữa (sai loại)",
    phu: { sai_loai: 1, tin_sai_loai: 1, nghi: 0, tin_nghi: 0, lech: 0, tin_lech: 0 } },
  "l7-nghi": { cay: (c) => c.query(`UPDATE asset_nodes SET meta = meta || '{"nghi": true}' WHERE id = $1`, [PK2]), tang: { L7: 1 }, ten: "Hoa Sữa (đã nghỉ)", rong: true, bo: ["else if (n.nghi) ", "else if (false) "] },
  "l7-lech": { cay: (c) => tin(c, "tin-thu-1", [{ du: P_QUA_THE, pk: PK }]), tang: { L7: 1 }, ten: "Bình Minh (tin của Bến Lá)" },
  "l8": { cay: (c) => tin(c, "tin-thu-1", [{ du: P_UNG_VIEN }]), tang: { L8: 1 }, ten: "Đồi Thông", phu: { tin: 1, chua_duyet: 1 }, bo: ["chua.filter((d) => d.tin > 0)", "chua.filter(() => false)"] },
  // Hai ca chồng khai trước trong hợp đồng.
  "chong-l1-l7": { cay: async (c) => { const t = await nut(c, "building", "Tháp Thử", { cha: PA }); await tin(c, "tin-thu-1", [{ du: PA, pk: t }]); }, tang: { L1: 1, L7: 1 }, ten: "Tháp Thử" },
  "chong-l2-l3": { cay: (c) => nut(c, "project", "Đồi Thông_CT"), tang: { L2: 1, L3: 1 }, ten: "Đồi Thông_CT" },
};
test("LC3-AC-2/sach: danh bạ sạch ra tám số 0, kiểm nào cũng có vật được xét", () => ban(async (c) => {
  const r = await demLuat(c);
  assert.deepEqual([so(r), lyDo(r)], [mongSo(), {}]);
  for (const m of MA) assert.ok(r[m].daXet > 0, `${m} phải có vật được xét`);
}));
for (const [ca, { cay, tang, ten, phu, rong }] of Object.entries(CAY)) {
  test(`LC3-AC-2/${ca}: đúng ${Object.keys(tang).join(" và ")} tăng một, nêu tên vật, các kiểm khác không đổi`, () => ban(async (c) => {
    await cay(c);
    const r = await demLuat(c);
    assert.deepEqual([so(r), lyDo(r)], [mongSo(tang), {}]);
    for (const m of Object.keys(tang)) assert.ok(r[m].khoa[0].ten.includes(ten), `${m} nêu «${r[m].khoa[0].ten}», phải có «${ten}»`);
    const [m] = Object.keys(tang);
    if (phu) assert.deepEqual(r[m].phu, phu);
    assert.equal(r[m].khoa[0].rong ?? false, rong ?? false);
  }));
}
test("LC3-AC-2/chieu-do: bỏ điều kiện của từng luật thì ca của luật ấy không còn tăng, đủ tám luật", async () => {
  const co = Object.entries(CAY).filter(([, x]) => x.bo);
  assert.deepEqual([...new Set(co.flatMap(([, x]) => Object.keys(x.tang)))].sort(), [...MA].sort());
  for (const [ca, { cay, bo }] of co) await ban(async (c) => {
    await cay(c);
    assert.deepEqual(so(await demLuat(c, await dotBien([bo]))), mongSo(), `bản bỏ điều kiện của ${ca} phải mù với ca này`);
  });
});

// ---------------------------------------------------------------- AC-3: giống vi phạm mà không phải

const SONG = ["const song = nut.filter((n) => !n.nghi);", "const song = nut;"];
/** Một dự án con của Vịnh Ngọc, có phân khu riêng. */
async function duAnCon(c) {
  const con = await nut(c, "project", "Lá Phong", { cha: PA });
  return { con, pk: await nut(c, "subzone", "Hoa Sen", { cha: con }) };
}
/** ca → { cay, luat: luật dễ đếm nhầm, phu: số hiện kèm, bo: chỗ gỡ điều kiện loại để thấy ca đỏ }. */
const GIONG = {
  "l1-nut-nghi": { luat: "L1", cay: (c) => nut(c, "building", "Tháp Thử", { cha: PA, nghi: true }), bo: SONG },
  "l5-nut-nghi": { luat: "L5", cay: (c) => nut(c, "subzone", "The Bình Minh", { cha: PA, nghi: true }), bo: SONG },
  "l5-khac-du-an": { luat: "L5", cay: (c) => nut(c, "subzone", "Bình Minh", { cha: P_QUA_THE }), bo: ["const o = `${du}|${c}`;", "const o = `${song[0].id}|${c}`;"] },
  "l2-mot-tu": { luat: "L2", cay: (c) => nut(c, "project", "Ngọc"), bo: ["if (a.tu < 2 && !trung) continue;", ""] },
  "l2-chung-chu": { luat: "L2", cay: (c) => nut(c, "project", "Vịnh Ngà"), bo: ["!b.c.includes(a.c)", '!b.c.includes(a.c.split(" ")[1])'] },
  "l2-du-an-con": { luat: "L2", cay: (c) => nut(c, "project", "Vịnh Ngọc Đông", { cha: PA }), bo: ['n.node_type === "project" && n.parent_id === null)', 'n.node_type === "project")'] },
  "l3-giua-ten": { luat: "L3", cay: (c) => nut(c, "project", "Cao tầng Sao Mai"), phu: { phan_khu: 0, can_xet: 1, loai_hang: 0 }, bo: ["|| RE_HAU_TO.test(t)", "|| RE_CO_CHU.test(t)"] },
  "l3-cum": { luat: "L3", cay: (c) => nut(c, "subzone", "S1", { cha: PA }), bo: ["/[_ ](?:CT|TT)[0-9]*\\s*$/u", "/(?:CT|TT|S)[0-9]+\\s*$/u"] },
  "l3-loai-hang": { luat: "L3", cay: (c) => nut(c, "subzone", "TMDV1", { cha: PA }), phu: { phan_khu: 0, can_xet: 0, loai_hang: 1 }, bo: ["|| RE_HAU_TO.test(t)", "|| RE_LOAI_HANG.test(t)"] },
  "l4-chan-de": { luat: "L4", cay: (c) => can(c, TOA, "A-S01", "HIGH_RISE", { kieu: "SHOP" }), bo: ["FILTER (WHERE k.cao = 'LOW_RISE')", "FILTER (WHERE k.cao IS NOT NULL)"] },
  "l4-chua-khai": { luat: "L4", cay: async (c) => { await can(c, TOA, "A-102", ""); await can(c, TOA, "A-103", undefined); }, phu: { can: 0, chua_khai: 2, day_s09: 0 },
    bo: ["FILTER (WHERE k.cao = 'LOW_RISE')", "FILTER (WHERE k.cao IS DISTINCT FROM 'HIGH_RISE')"] },
  "l6-khong-phan-khu": { luat: "L6", cay: (c) => toa(c, V_KHAC, P_QUA_THE), bo: ["toa.filter((t) => duAn.has(t.nut))", "toa.filter(() => true)"] },
  "l6-da-gop": { luat: "L6", cay: async (c) => { await toa(c, V_KHAC, PA, { trangThai: "merged", gop: TOA }); await toa(c, khoa("bld", 51), PA, { trangThai: "retired" }); },
    bo: ["ON v.building_key = b.building_key WHERE b.status = 'active'", "ON v.building_key = b.building_key"] },
  "l7-da-rut": { luat: "L7", cay: async (c) => {
    const k = await nut(c, "subzone", "Khu Cũ", { cha: PA });
    await tin(c, "tin-thu-1", [{ du: PA, pk: k }]);
    await c.query("UPDATE field_assertions SET retracted_at = clock_timestamp(), retract_reason = 'thu' WHERE value = $1", [String(k)]);
    await c.query(`UPDATE asset_nodes SET meta = '{"nghi": true}' WHERE id = $1`, [k]);
  }, bo: ["f.subject_key = bai.khoa AND f.retracted_at IS NULL", "f.subject_key = bai.khoa"] },
  "l7-tin-go": { luat: "L7", cay: async (c) => {
    const k = await nut(c, "subzone", "Khu Cũ", { cha: PA });
    await tin(c, "tin-thu-1", [{ du: PA, pk: k }]);
    await c.query("UPDATE sale_offer_records SET retired_at = now() WHERE offer_id = 'tin-thu-1'");
    await c.query(`UPDATE asset_nodes SET meta = '{"nghi": true}' WHERE id = $1`, [k]);
  }, bo: ["FROM sale_offers o CROSS", "FROM sale_offer_records o CROSS"] },
  "l7-xung-dot": { luat: "L7", cay: (c) => tin(c, "tin-thu-1", [{ du: PA, pk: PK }, { du: P_QUA_THE }]), bo: ["r.du_an !== null && ", ""] },
  "l7-du-an-con": { luat: "L7", cay: async (c) => { const { con, pk } = await duAnCon(c); await tin(c, "tin-thu-1", [{ du: con, pk }]); },
    bo: ['while (n && n.node_type !== "project" && sau++ < 16)', "while (n && n.parent_id !== null && sau++ < 16)"] },
  "l8-da-qua-the": { luat: "L8", cay: (c) => tin(c, "tin-thu-1", [{ du: P_QUA_THE }]), bo: ["d.ung_vien && !d.co_the", "d.ung_vien"] },
};
for (const [ca, { cay, luat, phu }] of Object.entries(GIONG)) {
  test(`LC3-AC-3/${ca}: ${luat} không đếm`, () => ban(async (c) => {
    await cay(c);
    const r = await demLuat(c);
    assert.deepEqual([so(r), lyDo(r)], [mongSo(), {}]);
    if (phu) assert.deepEqual(r[luat].phu, phu);
  }));
}
// Giới hạn đã khai, không phải hành vi mong muốn: tin gắn dự án cha, phân khu thuộc dự án con thì đúng ra L7 không đếm. that.sh đỏ ngay khi danh bạ
// thật có dự án con; lúc ấy sửa L7 theo cây dự án rồi đổi số mong ở ca này về 0.
test("LC3-AC-3/gioi-han-du-an-con: tin gắn dự án cha, phân khu của dự án con: L7 đang đếm là lệch", () => ban(async (c) => {
  const { pk } = await duAnCon(c);
  await tin(c, "tin-thu-1", [{ du: PA, pk }]);
  const r = await demLuat(c);
  assert.deepEqual([so(r), r.L7.khoa.map((k) => k.ten)], [mongSo({ L7: 1 }), ["Hoa Sen (tin của Vịnh Ngọc)"]]);
}));
test("LC3-AC-3/chieu-do: gỡ từng điều kiện loại thì ca tương ứng bị đếm", async () => {
  for (const [ca, { cay, luat, bo }] of Object.entries(GIONG)) await ban(async (c) => {
    await cay(c);
    const r = (await demLuat(c, await dotBien([bo])))[luat];
    assert.ok(r.khoa?.length > 0, `${ca}: gỡ điều kiện mà ${luat} vẫn ra ${r.khoa?.length ?? r.lyDo}`);
  });
});

// ---------------------------------------------------------------- lệnh đo thật, trên cây chép có pipeline/logs riêng

/** Cây chép: hai lệnh của LC3 là tệp thật, phần còn lại trỏ về kho. `pha`: { tệp: [[chữ cũ, chữ mới], …] } hay { tệp: chữ thay trọn }. */
function cayChep(pha = {}) {
  const t = mkdtempSync(path.join(TAM, "cay-"));
  const RIENG = ["do-luat-danh-ba.mjs", "do-lam-giau.mjs"];
  for (const d of ["scripts", "app", "collector", "db"]) symlinkSync(path.join(REPO, d), path.join(t, d));
  mkdirSync(path.join(t, "pipeline/logs"), { recursive: true });
  for (const x of readdirSync(path.join(REPO, "pipeline"))) if (![...RIENG, "logs"].includes(x)) symlinkSync(path.join(REPO, "pipeline", x), path.join(t, "pipeline", x));
  for (const x of RIENG) {
    cpSync(path.join(REPO, "pipeline", x), path.join(t, "pipeline", x));
    const f = path.join(t, "pipeline", x);
    if (pha[x]) writeFileSync(f, typeof pha[x] === "string" ? pha[x] : thayChu(readFileSync(f, "utf8"), pha[x]));
  }
  return t;
}
const vn = (ngay, gio) => `2027-01-${ngay}T${gio}:00+07:00`;
const moiTruong = (url, now) => { const e = { ...process.env, DATABASE_URL: url }; delete e.C2_NOW; delete e.LC3_NOW; return now ? { ...e, LC3_NOW: now } : e; };
function chay(url, now, { t = cayChep(), args = [], tep = "do-luat-danh-ba.mjs" } = {}) {
  const r = spawnSync(process.execPath, [path.join(t, "pipeline", tep), ...args], { encoding: "utf8", env: moiTruong(url, now), timeout: 180e3 });
  return { ma: r.status, out: r.stdout, err: r.stderr };
}
const tatCa = async (c) => (await c.query("SELECT id, checked_at, check_name, entity, status, detail FROM dq_check_results ORDER BY id")).rows;
const cua = async (c, ngay) => (await tatCa(c)).filter((r) => r.check_name.startsWith("luat-danh-ba:")).map((r) => ({ ...r, d: JSON.parse(r.detail) })).filter((r) => !ngay || r.d.ngay === ngay);
const ids = (dong) => dong.map((r) => r.id);
const mot = (dong, ma) => dong.find((r) => r.check_name === `luat-danh-ba:${ma}`);

test("LC3-AC-5/mot-lan-mot-ngay: trước 06:00 không ghi, sau 06:00 ghi tám dòng, lượt sau trong ngày và 00:10 hôm sau không đo lại", () => ban(async (c, url) => {
  const t = cayChep();
  const r = chay(url, vn("04", "05:59"), { t });
  assert.deepEqual([r.ma, (await cua(c)).length], [0, 0], r.err);
  const r1 = chay(url, vn("04", "06:01"), { t }), d1 = await cua(c);
  assert.equal(r1.ma, 0, r1.err);
  assert.deepEqual(d1.map((x) => [x.check_name, x.entity, x.d.ngay, x.status]).sort(), [...MA].sort().map((m) => [`luat-danh-ba:${m}`, "danh-ba", "2027-01-04", "pass"]));
  for (const g of [vn("04", "06:16"), vn("04", "23:59"), vn("05", "00:10")]) { assert.equal(chay(url, g, { t }).ma, 0); assert.deepEqual(ids(await cua(c)), ids(d1), g); }
}));
test("LC3-AC-5/ghi-lai: thay đúng tám dòng của ngày, dòng của ngày khác và kiểm khác giữ nguyên id", () => ban(async (c, url) => {
  chay(url, vn("03", "06:30")); chay(url, vn("04", "06:30"));
  await c.query("INSERT INTO dq_check_results (check_name, entity, status, detail) VALUES ('freshness', 'hanoi', 'pass', 'x'), ('luat-danh-ba:L1', 'danh-ba', 'pass', '{hong')");
  const truoc = await tatCa(c), cu = ids(truoc.filter((r) => r.detail.includes('"ngay":"2027-01-04"')));
  assert.equal(cu.length, 8);
  const r = chay(url, vn("04", "15:00"), { args: ["--ghi-lai"] });
  assert.equal(r.ma, 0, r.err);
  const sau = await tatCa(c);
  assert.deepEqual(sau.filter((x) => truoc.some((y) => y.id === x.id)), truoc.filter((x) => !cu.includes(x.id)));
  assert.equal(sau.filter((x) => !truoc.some((y) => y.id === x.id) && x.detail.includes('"ngay":"2027-01-04"')).length, 8);
}));
test("LC3-AC-5/hai-luot: hai lượt chạy cùng lúc vẫn đúng tám dòng", () => ban(async (c, url) => {
  const mo = () => new Promise((xong) => { const p = spawn(process.execPath, [path.join(cayChep(), "pipeline/do-luat-danh-ba.mjs")], { env: moiTruong(url, vn("04", "06:01")), stdio: "ignore" }); p.on("close", xong); });
  assert.deepEqual(await Promise.all([mo(), mo()]), [0, 0]);
  assert.equal((await cua(c)).length, 8);
}));
test("LC3-AC-5/hom-sau: lượt hôm sau đọc tập đã biết của hôm trước từ DB; đo lại trong ngày vẫn so với hôm trước", () => ban(async (c, url) => {
  await CAY.l1.cay(c);
  chay(url, vn("03", "06:30"));
  const d3 = mot(await cua(c, "2027-01-03"), "L1");
  assert.deepEqual([d3.status, d3.d.so, d3.d.moi, d3.d.da_biet.length], ["warn", 1, 0, 1]);
  await nut(c, "building", "Tháp Hai", { cha: PA });
  for (const args of [[], ["--ghi-lai"]]) {
    chay(url, vn("04", "06:30"), { args });
    const d4 = mot(await cua(c, "2027-01-04"), "L1");
    assert.deepEqual([d4.status, d4.d.so, d4.d.moi, d4.d.da_biet], ["fail", 2, 1, d3.d.da_biet], args.join());
    assert.deepEqual(d4.d.vi_du, [{ ten: "Tháp Hai", moi: true }, { ten: "Tháp Thử", moi: false }]);
  }
}));
test("LC3-AC-5/thu: --thu in tám dòng, không ghi dòng nào", () => ban(async (c, url) => {
  const r = chay(url, vn("04", "05:00"), { args: ["--thu"] });
  assert.deepEqual([r.ma, r.out.trim().split("\n").map((l) => JSON.parse(l).check_name.slice(-2)).sort(), (await tatCa(c)).length], [0, [...MA].sort(), 0], r.err);
}));
test("LC3-AC-5/ngay-viet-nam: ngày của dòng là ngày Việt Nam ở mép 00:00 và 07:00", () => ban(async (c, url) => {
  for (const [luc, ngay] of [["2027-01-04T16:59:59Z", "2027-01-04"], ["2027-01-04T17:00:00Z", "2027-01-05"], ["2027-01-05T23:59:59Z", "2027-01-06"], ["2027-01-07T00:00:00Z", "2027-01-07"]]) {
    assert.equal(chay(url, luc, { args: ["--ghi-lai"] }).ma, 0);
    assert.equal((await cua(c, ngay)).length, 8, `${luc} phải là ngày ${ngay}`);
  }
}));

// ---------------------------------------------------------------- AC-6: không đo được

const L = GOC.LY_DO;
/** Xoá trọn bảng, kể cả bảng chỉ-thêm: bản sao là của riêng ca. */
const xoaHet = async (c, ...bang) => { await c.query("SET session_replication_role = replica"); for (const b of bang) await c.query(`DELETE FROM ${b}`); await c.query("RESET session_replication_role"); };
/** Khách DB giả: câu của luật trong `thay` bị đổi thành câu khác, mọi câu còn lại chạy thật. */
const khach = (c, thay) => ({ query: (s, p) => { const m = Object.keys(thay).find((x) => s.startsWith(`/* luat-danh-ba:${x} */`)); return m ? c.query(thay[m]) : c.query(s, p); } });
const NGU = "SELECT pg_sleep(20)";
/** ca → { lam: làm hỏng DB, hay khach/o: cách gọi; mong: luật nào không đo được, vì sao }. */
const HONG = {
  "thieu-bang": { lam: (c) => c.query("DROP TABLE stg_s16_can_chi_tiet CASCADE"), mong: { L4: L.thieuBang } },
  "s16-rong": { lam: (c) => xoaHet(c, "stg_s16_can_chi_tiet"), mong: { L4: L.khongVat } },
  "khong-khai": { lam: (c) => c.query("UPDATE stg_s16_can_chi_tiet SET height_type = ''"), mong: { L4: L.khongKhai } },
  "lan-moi-khong-khai": { lam: async (c) => { await banThu(c, "lc3-thu-2", "2027-01-03T01:00:00Z"); await khai(c, "A-101", null, { ban: "lc3-thu-2" }); }, mong: { L4: L.khongKhai } },
  "phan-khu-rong": { lam: (c) => xoaHet(c, "stg_s16_khu", "stg_s09_item"), mong: { L6: L.rongPhanKhu } },
  "phan-khu-rong-mot-nguon": { lam: (c) => xoaHet(c, "stg_s09_item"), mong: { L6: L.rongPhanKhu } },
  "toa-rong-s09": { lam: (c) => c.query("UPDATE stg_s09_item SET payload = jsonb_set(payload, '{chiTiet,data,insight_by_block}', '[]')"), mong: { L6: L.rongPhanKhu } },
  "toa-rong-s16": { lam: (c) => xoaHet(c, "stg_s16_toa"), mong: { L6: L.rongPhanKhu } },
  "cay-rong": { lam: (c) => xoaHet(c, "sale_offer_records", "units", "buildings", "project_links", "asset_nodes"), mong: Object.fromEntries(MA.map((m) => [m, L.khongVat])) },
  "khong-phat-bieu": { lam: (c) => c.query("UPDATE field_assertions SET retracted_at = clock_timestamp(), retract_reason = 'thu' WHERE retracted_at IS NULL"), mong: { L7: L.khongVat, L8: L.khongVat } },
  "cau-loi": { thay: { L6: "SELECT 1/0" }, mong: { L6: L.cauHong } },
  "mot-cau-qua-gio": { thay: { L7: NGU }, o: { tranCauMs: 1500 }, mong: { L7: L.hetGio } },
  "hai-cau-qua-gio": { thay: { L4: NGU, L7: NGU }, o: { tranCauMs: 1500 }, mong: { L4: L.hetGio, L7: L.hetGio } },
  "ca-tam-qua-gio": { thay: {}, o: { hetLuc: 0 }, mong: Object.fromEntries(MA.map((m) => [m, L.hetGio])) },
};
for (const [ca, { lam, thay, o, mong }] of Object.entries(HONG)) {
  test(`LC3-AC-6/${ca}: ${Object.keys(mong).length === MA.length ? "cả tám" : Object.keys(mong).join(", ")} không đo được kèm lý do, luật khác vẫn có số, đủ tám dòng`, () => ban(async (c) => {
    await lam?.(c);
    const r = await demLuat(thay ? khach(c, thay) : c, GOC, o);
    assert.deepEqual([so(r), lyDo(r)], [{ ...mongSo(), ...Object.fromEntries(Object.keys(mong).map((m) => [m, null])) }, mong]);
    const dong = GOC.dungDong(Object.values(r), [], "2027-01-04");
    assert.deepEqual(Object.fromEntries(dong.map((d) => [d.check_name.slice(-2), [d.status, d.detail.so, d.detail.ly_do]])), Object.fromEntries(MA.map((m) => [m, m in mong ? ["skip", null, mong[m]] : ["pass", 0, null]])));
  }));
}
test("LC3-AC-6/khoa-bang: bảng cây đang bị giữ thì chờ một lần rồi thôi, lệnh vẫn ghi đủ tám dòng", () => ban(async (c, url) => {
  const giu = new pg.Client({ connectionString: url });
  await giu.connect();
  await giu.query("BEGIN; LOCK TABLE asset_nodes IN ACCESS EXCLUSIVE MODE");
  const t0 = Date.now(), r = chay(url, vn("04", "06:01"));
  await giu.end();
  const d = await cua(c);
  assert.deepEqual([r.ma, d.length, mot(d, "L1").d.ly_do, mot(d, "L1").status], [0, 8, L.hetGio, "skip"], r.err);
  assert.ok(Date.now() - t0 < 60e3, `mất ${Date.now() - t0} ms`);
}));
test("LC3-AC-6/tap-cu-giu: đêm không đo được giữ nguyên tập đã biết, đêm sau vẫn nhận ra vi phạm cũ và mới", () => ban(async (c, url) => {
  await CAY.l4.cay(c);
  chay(url, vn("03", "06:30"));
  await c.query("ALTER TABLE stg_s16_can_chi_tiet RENAME TO tam");
  chay(url, vn("04", "06:30"));
  await c.query("ALTER TABLE tam RENAME TO stg_s16_can_chi_tiet");
  await toa(c, khoa("bld", 52), PK, { ten: "Dãy Hai" }); await can(c, khoa("bld", 52), "C-01", "LOW_RISE");
  chay(url, vn("05", "06:30"));
  const ba = await Promise.all(["03", "04", "05"].map(async (n) => mot(await cua(c, `2027-01-${n}`), "L4")));
  assert.deepEqual(ba.map((x) => [x.status, x.d.so, x.d.moi]), [["warn", 1, 0], ["skip", null, null], ["fail", 2, 1]]);
  assert.deepEqual([ba[1].d.da_biet, ba[2].d.da_biet], [ba[0].d.da_biet, ba[0].d.da_biet]);
}));
test("LC3-AC-6/chieu-do: bản mã trả 0 khi thiếu bảng bị bắt", () => ban(async (c) => {
  await HONG["thieu-bang"].lam(c);
  const r = await demLuat(c, await dotBien([["ra.push({ ma, ban, khoa: null, daXet: 0, phu: {}, lyDo: lyDoCua(e) });", "ra.push({ ma, ban, khoa: [], daXet: 1, phu: {}, lyDo: null });"]]));
  assert.throws(() => assert.deepEqual(lyDo(r), HONG["thieu-bang"].mong), assert.AssertionError);
}));

const GOI = "chuanDauRaAnToan(); luatDanhBaAnToan();";
const canhBao = (r) => (r.err.match(/^JOB WARN \[luat-danh-ba\]/gm) ?? []).length;
const chuoi = (url, now, t) => chay(url, now, { t, args: ["--write"], tep: "do-lam-giau.mjs" });
const EP_LOI = { "do-luat-danh-ba.mjs": [["const dem = await demLuat(c, { hetLuc: HET_LUC_DEM });\n  await c.query(\"BEGIN\");", "throw new Error(\"ép lỗi\");"]] };
test("LC3-AC-6/chuoi: bước đo treo hay hỏng thì mã thoát của chuỗi như khi không có bước này, một dòng cảnh báo, không còn tiến trình con", () => ban(async (c, url) => {
  const nen = chuoi(url, vn("04", "06:01"), cayChep({ "do-lam-giau.mjs": [[GOI, "chuanDauRaAnToan();"]] }));
  assert.equal(canhBao(nen), 0);
  const t1 = cayChep({ "do-lam-giau.mjs": [["TRAN_LUAT_DANH_BA_MS = 120e3", "TRAN_LUAT_DANH_BA_MS = 2e3"]],
    "do-luat-danh-ba.mjs": `import { writeFileSync } from "node:fs"; writeFileSync(new URL("con.pid", import.meta.url), String(process.pid)); setInterval(() => {}, 1e3);` });
  const treo = chuoi(url, vn("04", "06:01"), t1);
  assert.deepEqual([treo.ma, canhBao(treo)], [nen.ma, 1], treo.err);
  const pid = Number(readFileSync(path.join(t1, "pipeline/con.pid"), "utf8"));
  assert.throws(() => process.kill(pid, 0), { code: "ESRCH" });
  const loi = chuoi(url, vn("04", "06:01"), cayChep(EP_LOI));
  assert.deepEqual([loi.ma, canhBao(loi), (await cua(c)).length], [nen.ma, 1, 0], loi.err);
  const khongNap = chuoi(url, vn("04", "06:01"), cayChep({ "do-luat-danh-ba.mjs": `import "./khong-co-tep-nay.mjs";` }));
  assert.deepEqual([khongNap.ma, canhBao(khongNap)], [nen.ma, 1], khongNap.err);
  const tot = chuoi(url, vn("04", "06:01"), cayChep());
  assert.deepEqual([tot.ma, canhBao(tot), (await cua(c)).length], [nen.ma, 0, 8], tot.err);
  const khongGhi = chay(url, vn("05", "06:01"), { tep: "do-lam-giau.mjs" });
  assert.equal((await cua(c)).length, 8, `không có --write thì không đo: ${khongGhi.err}`);
}));
test("LC3-AC-6/ba-lan: hỏng thì cách một giờ mới thử lại, tối đa ba lần một ngày, chỉ lần đầu cảnh báo, hôm sau lại thử", () => ban(async (c, url) => {
  const t = cayChep(EP_LOI), ra = ["06:01", "06:16", "07:02", "08:03", "09:04"].map((g) => chay(url, vn("04", g), { t }));
  assert.deepEqual(ra.map((r) => [r.ma, canhBao(r)]), [[3, 1], [0, 0], [3, 0], [3, 0], [0, 0]]);
  assert.match(ra[4].out, /đã hỏng 3 lần/);
  assert.deepEqual([chay(url, vn("05", "06:01"), { t }).ma, (await cua(c)).length], [3, 0]);
}));

// ---------------------------------------------------------------- AC-8: dòng lưu sạch

test("LC3-AC-8/ten-nguon: tên phân khu mang tên nguồn thật, hay sổ nguồn rỗng, thì không ghi dòng nào", () => ban(async (c, url) => {
  await c.query("INSERT INTO source_registry (code, real_name, label_vi) VALUES ('S98', 'nguonbiathu', 'Nguồn bịa')");
  await nut(c, "building", "Tháp nguonbiathu", { cha: PA });
  const r = chay(url, vn("04", "06:01"));
  assert.deepEqual([r.ma, (await tatCa(c)).length], [3, 0]);
  assert.match(r.err, /còn tên nguồn thật/);
  assert.ok(!`${r.out}${r.err}`.includes("nguonbiathu"), "câu báo không nhắc lại tên");
  const thu = chay(url, vn("04", "06:01"), { args: ["--thu"] });
  assert.ok(thu.ma === 1 && !thu.out.includes("nguonbiathu"), "--thu cũng không in");
  await xoaHet(c, "source_registry");
  assert.deepEqual([chay(url, vn("04", "06:01")).ma, (await tatCa(c)).length], [3, 0]);
}));
test("LC3-AC-8/ma-sdt: tên vật mang dãy số giống SĐT, mã bài hay khoá danh bạ thì không ghi dòng nào, câu báo không nhắc lại", async () => {
  for (const ten of ["Tháp 0900000000", "Tháp +84900000000", "Tháp S03:bai-thu", `Tháp ${V_KHAC}`]) await ban(async (c, url) => {
    await nut(c, "building", ten, { cha: PA });
    const r = chay(url, vn("04", "06:01"));
    assert.deepEqual([r.ma, canhBao(r), (await tatCa(c)).length], [3, 1, 0], ten);
    assert.ok(!`${r.out}${r.err}`.includes(ten));
  });
});
/** Mọi vi phạm cấy được cùng lúc, để dòng lưu có đủ ví dụ. */
async function cayDu(c) { for (const ca of ["l1", "l2", "l3-goc", "l4", "l5", "l7-sai-loai"]) await CAY[ca].cay(c); await toa(c, khoa("bld", 53), PA, { ten: "Toà Treo" }); await tin(c, "tin-thu-8", [{ du: P_UNG_VIEN }]); }
test("LC3-AC-8/quet: dòng lưu không có mã tin, mã bài, mã dự án của nguồn hay dãy số giống SĐT", () => ban(async (c, url) => {
  await cayDu(c);
  const r = chay(url, vn("04", "06:01")), d = await cua(c);
  assert.equal(r.ma, 0, r.err);
  assert.deepEqual(d.filter((x) => !(x.d.so > 0 && x.d.vi_du.length)).map((x) => x.check_name), [], "cả tám luật phải có ví dụ để quét");
  for (const x of d) {
    assert.doesNotMatch(x.detail, /tin-|gia-|S0\d:|bld_|unt_/, x.check_name);
    assert.doesNotMatch(x.detail, /(?<!\d)(?:\+?84|0)\d{9}(?!\d)/, x.check_name);
  }
}));
test("LC3-AC-8/hai-noi: khối trên màn đọc DB chỉ có bảng kết quả kiểm ra cùng nội dung với DB máy thu thử", () => ban(async (c, url) => {
  const { loadLuatDanhBa } = await import("../../app/src/lib/ops/quality-luat-danh-ba.ts");
  await cayDu(c);
  for (const ngay of ["03", "04"]) assert.equal(chay(url, vn(ngay, "06:30")).ma, 0);
  const dong = (await c.query("SELECT * FROM dq_check_results ORDER BY id")).rows, luc = Date.parse("2027-01-04T03:00:00Z");
  const mayThu = await loadLuatDanhBa(c, luc);
  assert.deepEqual([mayThu.ok, mayThu.data.o.length, mayThu.data.ngayDo, mayThu.data.o[0].ngay.length], [true, 8, "2027-01-04", 2]);
  await ban(async (m) => {
    // Máy chủ: bỏ mọi bảng khác, chép nguyên các dòng như đường đồng bộ làm.
    for (const { t } of (await m.query("SELECT quote_ident(tablename) AS t FROM pg_tables WHERE schemaname = 'public' AND tablename NOT IN ('dq_check_results', 'spatial_ref_sys')")).rows)
      await m.query(`DROP TABLE IF EXISTS ${t} CASCADE`);
    await m.query("INSERT INTO dq_check_results OVERRIDING SYSTEM VALUE SELECT * FROM jsonb_populate_recordset(NULL::dq_check_results, $1::jsonb)", [JSON.stringify(dong)]);
    assert.deepEqual(await loadLuatDanhBa(m, luc), mayThu);
    // Chiều đỏ: đổi một số ở phía máy chủ thì hai nơi khác nhau.
    await m.query(`UPDATE dq_check_results SET detail = jsonb_set(detail::jsonb, '{so}', '77')::text WHERE check_name = 'luat-danh-ba:L2'`);
    assert.notDeepEqual(await loadLuatDanhBa(m, luc), mayThu);
  });
}));
test("LC3-AC-8/bang-chung: bảng «Kiểm chất lượng» không lặp tám dòng của khối, và vẫn hiện kiểm khác", () => ban(async (c, url) => {
  const { dqLatestSql } = await import("../../app/src/lib/dq-checks.ts");
  assert.equal(chay(url, vn("04", "06:30")).ma, 0);
  await c.query("UPDATE dq_check_results SET checked_at = now()");
  await c.query("INSERT INTO dq_check_results (check_name, entity, status, detail) VALUES ('kiem-khac', 'danh-ba', 'pass', '{}')");
  const ten = async (cau) => (await c.query(cau)).rows.map((r) => r.check_name).sort();
  assert.deepEqual(await ten(dqLatestSql()), ["kiem-khac"]);
  // Chiều đỏ: bỏ điều kiện thì tám dòng lọt vào bảng.
  assert.equal((await ten(thayChu(dqLatestSql(), [[" AND check_name NOT LIKE 'luat-danh-ba:%'", ""]]))).length, 9);
}));
test("LC3-AC-8/q1: chỉ số Q1 của báo cáo sáng tăng đúng bằng số kiểm không đạt", () => ban(async (c, url) => {
  await cayDu(c);
  chay(url, vn("03", "06:30"));
  await nut(c, "building", "Tháp Hai", { cha: PA });
  await c.query("ALTER TABLE stg_s16_can_chi_tiet RENAME TO tam");
  chay(url, vn("04", "06:30"));
  const d = await cua(c, "2027-01-04");
  assert.deepEqual(d.filter((x) => x.status !== "warn").map((x) => [x.check_name.slice(-2), x.status]).sort(), [["L1", "fail"], ["L4", "skip"], ["L8", "fail"]]);
  assert.deepEqual(dongDoQ1(d).map((x) => x.nhan).sort(), ["luat-danh-ba:L1:danh-ba", "luat-danh-ba:L8:danh-ba"]);
}));

// ---------------------------------------------------------------- AC-9: chỉ đọc danh bạ

async function bam(c) {
  const ra = {};
  for (const { t } of (await c.query("SELECT quote_ident(tablename) AS t FROM pg_tables WHERE schemaname = 'public' ORDER BY 1")).rows)
    ra[t] = (await c.query(`SELECT count(*) || ':' || md5(coalesce(string_agg(md5(x::text), '' ORDER BY md5(x::text)), '')) AS h FROM ${t} x`)).rows[0].h;
  return ra;
}
const doi = (a, b) => Object.keys({ ...a, ...b }).filter((t) => a[t] !== b[t]);
async function ghiRoiSo(t) {
  return ban(async (c, url) => {
    await cayDu(c);
    const truoc = await bam(c), r = chay(url, vn("04", "06:01"), { t });
    assert.equal(r.ma, 0, r.err);
    for (const b of ["asset_nodes", "buildings", "units", "registry_aliases", "field_assertions", "sale_offer_records", "review_queue"]) assert.ok(b in truoc, `phải băm cả ${b}`);
    return doi(truoc, await bam(c));
  });
}
test("LC3-AC-9/bam: một lượt ghi thật chỉ đổi dq_check_results", async () => assert.deepEqual(await ghiRoiSo(cayChep()), ["dq_check_results"]));
test("LC3-AC-9/chi-doc: phép đếm chạy bằng vai chỉ đọc vẫn xong", () => ban(async (c, url) => {
  const vai = `lc3_doc_${process.pid}`;
  await c.query(`CREATE ROLE ${vai} LOGIN PASSWORD '${vai}'; GRANT USAGE ON SCHEMA public TO ${vai}; GRANT SELECT ON ALL TABLES IN SCHEMA public TO ${vai}`);
  try {
    const r = chay(urlDb(new URL(url).pathname.slice(1), [vai, vai]), vn("04", "06:01"), { args: ["--thu"] });
    assert.deepEqual([r.ma, r.out.trim().split("\n").filter((l) => JSON.parse(l).status === "pass").length], [0, 8], r.err);
  } finally { await c.query(`DROP OWNED BY ${vai}; DROP ROLE ${vai}`); }
}));
test("LC3-AC-9/chieu-do: cấy một câu UPDATE vào bản sao lệnh thì phép băm bắt được và gọi tên bảng", async () => {
  const t = cayChep({ "do-luat-danh-ba.mjs": [["await c.query(\"SELECT pg_advisory_xact_lock(", "await c.query(\"UPDATE asset_nodes SET name = name || ' '\");\n    await c.query(\"SELECT pg_advisory_xact_lock("]] });
  assert.deepEqual(await ghiRoiSo(t), ["asset_nodes", "dq_check_results"]);
});
test("LC3-AC-9/don: cây chép không để lại tệp nào trong kho", () => assert.deepEqual(tepKho(), TEP_TRUOC));
