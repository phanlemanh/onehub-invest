// gan-tin-len-cloud.itest.mjs — VT1: migration 148, view offer_registry_link (AC-2) và registry_buildings (AC-3); hàm đếm chung (AC-1).
// Chạy: bash db/db-thu.sh oneinvest_suite_vt1 --chay node --test --test-concurrency=1 pipeline/tests/gan-tin-len-cloud.itest.mjs
// DB của riêng lượt (chép máy thu). Mỗi ca đổi dữ liệu trong BEGIN … ROLLBACK; phát biểu ghi qua field_assertions bằng rule_id thật
// của bộ ghép (không chèn thẳng vào view). VT1_MIG_148 trỏ bản đột biến của migration cho lượt phá thử.
import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";

import pg from "pg";

import { apGanTin, lamTuoiNeuCo } from "../lib/gan-tin-tinh-san.mjs";
import { RULE } from "../lib/ghep-tin-truc-can.mjs";
import { coTinAnh, demThang, demTheoMuc, soLech, viewDotBien } from "../scripts/do-gan-tin-cloud.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) throw new Error("gan-tin-len-cloud.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*");
const MIG = process.env.VT1_MIG_148 || new URL("../../db/migrations/148_gan_tin_len_cloud.sql", import.meta.url);
const TEP_TEN_TOA = new URL("../../data-api/src/lib/ten-toa.ts", import.meta.url);
const TSX = new URL("../../data-api/node_modules/tsx/dist/esm/index.mjs", import.meta.url).href;
const SUB = "universal_property_sub_id";
const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

let c, nen;
const dong = async (sql, p = []) => (await c.query(sql, p)).rows;

before(async () => {
  c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  // NG1: offer_registry_link có thể đã là bảng tính sẵn — helper đổi đích 148 (hay bản đột biến) sang v_offer_registry_link.
  await apGanTin(c, { mig148Sql: readFileSync(MIG, "utf8") });
  // Vật nền lấy từ chính DB lượt: toà có trục có một căn duy nhất ở một tầng (như 131), toà thứ hai, dự án, phân khu, tin S03 và S06.
  const [toa] = await dong(`SELECT b.building_key, b.upi, s.stack_key, u.unit_key, u.floor, u.sub_id
      FROM buildings b JOIN stacks s USING (building_key) JOIN units u ON u.stack_key = s.stack_key
     WHERE b.status = 'active' AND s.status = 'active' AND u.status = 'active' AND u.floor ~ '^[1-9][0-9]{0,2}[A-Z]?$'
       AND (SELECT count(*) FROM units u2 WHERE u2.stack_key = s.stack_key AND u2.floor = u.floor AND u2.status = 'active') = 1
     ORDER BY b.building_key, s.stack_key, u.floor LIMIT 1`);
  const [toa2] = await dong(`SELECT building_key, upi FROM buildings WHERE status = 'active' AND building_key <> $1 ORDER BY 1 LIMIT 1`, [toa?.building_key]);
  const [duAn, duAn2] = await dong(`SELECT id FROM asset_nodes WHERE node_type = 'project' ORDER BY id LIMIT 2`);
  const [phanKhu] = await dong(`SELECT id FROM asset_nodes WHERE node_type = 'subzone' ORDER BY id LIMIT 1`);
  const [tin] = await dong(`SELECT offer_id FROM sale_offers WHERE source = 'S03' ORDER BY offer_id LIMIT 1`);
  const [tinS06] = await dong(`SELECT offer_id, node_id FROM s06_offer_project WHERE offer_id IN (SELECT offer_id FROM sale_offers) ORDER BY offer_id LIMIT 1`);
  const [vung] = await dong(`SELECT region_node_id AS id, iso_region FROM buildings WHERE status = 'active' ORDER BY building_key LIMIT 1`);
  nen = { toa, toa2, duAn: duAn?.id, duAn2: duAn2?.id, phanKhu: phanKhu?.id, tin: tin?.offer_id, tinS06, vung };
});
after(async () => { await c?.end(); });

async function ca(fn) {
  await c.query("BEGIN");
  try { await fn(); } finally { await c.query("ROLLBACK"); }
}
const caDl = (ten, fn) => test(ten, async (t) => {
  if (!nen.toa || !nen.toa2 || !nen.duAn || !nen.phanKhu || !nen.tin) return t.skip("DB lượt thiếu toà có trục, dự án, phân khu hay tin S03");
  await ca(() => fn(t));
});
const ghi = (bai, field, value, rule_id) => c.query(
  `INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at)
   VALUES ('Property', $1, $2, $3, 'inferred', 'e1_rule', 'vt1-test@1', $4, '{"ma":"vt1"}', now())`, [`S03:${bai}`, field, String(value), rule_id]);
const tinCo = (...bai) => c.query(`UPDATE sale_offer_records SET post_ids = $2 WHERE offer_id = $1`, [nen.tin, bai]);
const duAn = (bai, node = nen.duAn) => ghi(bai, "project_node_id", node, "vt1-du-an");
const toa = (bai, upi = nen.toa.upi) => ghi(bai, "universal_property_id", upi, "ghep-toa-cot");
const link = async (offer = nen.tin) => (await lamTuoiNeuCo(c), await dong(`SELECT * FROM offer_registry_link WHERE offer_id = $1`, [offer]));
const mot = async (o, ten) => { const r = await link(o); assert.equal(r.length, 1, `ô «${ten}»: phải đúng một dòng, có ${r.length}`); return r[0]; };
const NULL_CUA = (r, cot, ten) => { for (const k of cot) assert.equal(r[k], null, `ô «${ten}»: cột ${k} của mức chưa tới phải NULL`); };

// ───── AC-2: ma trận chín ô viết trước ─────
caDl("VT1-AC-2/du-an-bai", async () => {
  await tinCo("vt1-1"); await duAn("vt1-1");
  const r = await mot(nen.tin, "du-an-bai");
  assert.deepEqual([r.muc, String(r.project_node_id), r.project_evidence, r.xung_dot], ["du_an", String(nen.duAn), "bai", false], "ô «du-an-bai»");
  NULL_CUA(r, ["subzone_node_id", "universal_property_id", "stack_key", "unit_key", SUB, "unit_floor_location"], "du-an-bai");
});
test("VT1-AC-2/du-an-ma-s06", async (t) => {
  if (!nen.tinS06) return t.skip("DB lượt không có tin S06 nối dự án theo mã nguồn");
  const r = await mot(nen.tinS06.offer_id, "du-an-ma-s06");
  assert.equal(r.muc, "du_an", "ô «du-an-ma-s06»: muc");
  assert.equal(r.project_evidence, "ma_nguon", "ô «du-an-ma-s06»: đường chứng");
});
caDl("VT1-AC-2/phan-khu", async () => {
  await tinCo("vt1-1"); await ghi("vt1-1", "subzone_node_id", nen.phanKhu, "ghep-toa-cot");
  const r = await mot(nen.tin, "phan-khu");
  assert.deepEqual([r.muc, String(r.subzone_node_id)], ["phan_khu", String(nen.phanKhu)], "ô «phan-khu»");
  NULL_CUA(r, ["universal_property_id", "building_key", "stack_key", SUB], "phan-khu");
});
caDl("VT1-AC-2/toa", async () => {
  await tinCo("vt1-1"); await toa("vt1-1");
  const r = await mot(nen.tin, "toa");
  assert.deepEqual([r.muc, r.universal_property_id, r.building_key], ["toa", nen.toa.upi, nen.toa.building_key], "ô «toa»: UPI = buildings.upi");
  NULL_CUA(r, ["stack_key", "unit_key", SUB, "unit_floor_location"], "toa");
});
caDl("VT1-AC-2/truc", async () => {
  await tinCo("vt1-1"); await toa("vt1-1"); await ghi("vt1-1", SUB, `${nen.toa.stack_key}:*`, RULE.truc);
  const r = await mot(nen.tin, "truc");
  assert.deepEqual([r.muc, r.stack_key, r[SUB]], ["truc", nen.toa.stack_key, nen.toa.stack_key], "ô «truc»: SubId = mã trục");
  NULL_CUA(r, ["unit_key", "unit_floor_location"], "truc");
});
caDl("VT1-AC-2/can", async () => {
  await tinCo("vt1-1"); await toa("vt1-1"); await ghi("vt1-1", SUB, `${nen.toa.stack_key}:${nen.toa.floor}`, RULE.trucTang);
  const r = await mot(nen.tin, "can");
  assert.deepEqual([r.muc, r.unit_key, r[SUB], r.unit_floor_location], ["can", nen.toa.unit_key, nen.toa.sub_id, nen.toa.floor],
    "ô «can»: SubId = units.sub_id");
});
caDl("VT1-AC-2/xung-dot-du-an", async (t) => {
  if (!nen.duAn2) return t.skip("DB lượt chỉ có một dự án có toà — không cấy được xung đột hai dự án");
  await tinCo("vt1-1", "vt1-2"); await duAn("vt1-1"); await duAn("vt1-2", nen.duAn2);
  const r = await mot(nen.tin, "xung-dot-du-an");
  assert.deepEqual([r.muc, r.project_node_id, r.xung_dot, r.xung_dot_muc], [null, null, true, "du_an"], "ô «xung-dot-du-an»");
});
caDl("VT1-AC-2/xung-dot-toa", async () => {
  await tinCo("vt1-1", "vt1-2"); await duAn("vt1-1"); await toa("vt1-1"); await toa("vt1-2", nen.toa2.upi);
  const r = await mot(nen.tin, "xung-dot-toa");
  assert.deepEqual([r.muc, r.universal_property_id, r.xung_dot, r.xung_dot_muc], ["du_an", null, true, "toa"], "ô «xung-dot-toa»");
});
caDl("VT1-AC-2/toa-nghi", async () => {
  await tinCo("vt1-1"); await duAn("vt1-1"); await toa("vt1-1", nen.toa2.upi);
  await c.query(`UPDATE buildings SET status = 'retired' WHERE building_key = $1`, [nen.toa2.building_key]);
  const r = await mot(nen.tin, "toa-nghi");
  assert.equal(r.universal_property_id, null, `ô «toa-nghi»: không UPI của toà đã nghỉ (${nen.toa2.upi})`);
  assert.equal(r.muc, "du_an", "ô «toa-nghi»: dừng ở mức trên toà");
});
test("VT1-AC-2/mo-coi", async () => {
  const [m] = await dong(`SELECT
      count(*) FILTER (WHERE l.universal_property_id IS NOT NULL AND b.building_key IS NULL)::int AS upi,
      count(*) FILTER (WHERE l.project_node_id IS NOT NULL AND n.id IS NULL)::int + count(*) FILTER (WHERE l.subzone_node_id IS NOT NULL AND n2.id IS NULL)::int AS nut,
      (SELECT count(*) - count(DISTINCT offer_id) FROM offer_registry_link)::int AS trung
    FROM offer_registry_link l
    LEFT JOIN registry_buildings b ON b.universal_property_id = l.universal_property_id
    LEFT JOIN asset_nodes n ON n.id = l.project_node_id LEFT JOIN asset_nodes n2 ON n2.id = l.subzone_node_id`);
  assert.deepEqual(m, { upi: 0, nut: 0, trung: 0 }, `mồ côi UPI ${m.upi}, mồ côi nút ${m.nut}, offer_id trùng ${m.trung}`);
});

// ───── AC-3: bảng toà ─────
const khoaMoi = (hau) => `bld_${("VT1" + hau).padEnd(26, "0").replace(/[^0-9A-HJKMNP-TV-Z]/g, "0").slice(0, 26)}`;
async function toaMoi(hau) {
  const key = khoaMoi(hau);
  assert.ok([...key.slice(4)].every((ch) => CROCKFORD.includes(ch)), `khoá thử sai khuôn: ${key}`);
  await c.query(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier)
                 VALUES ($1, $2, 'urn:onehub:upi:1:VN:' || $3 || ':' || $1, $3, 'mot_loi_khai')`, [key, nen.vung.id, nen.vung.iso_region]);
  return key;
}
const ten = (key, source, value, firstSeen) => c.query(
  `INSERT INTO registry_aliases (object_key, kind, value, source, first_seen) VALUES ($1, 'ten', $2, $3, $4)`, [key, value, source, firstSeen]);
const tenCua = async (key) => (await dong(`SELECT building_name FROM registry_buildings WHERE building_key = $1`, [key]))[0]?.building_name;

test("VT1-AC-3/mot-dong-moi-toa-active", async () => {
  const [d] = await dong(`SELECT (SELECT count(*) FROM registry_buildings)::int AS v, (SELECT count(*) FROM buildings WHERE status = 'active')::int AS b,
                                 (SELECT count(*) - count(DISTINCT building_key) FROM registry_buildings)::int AS trung`);
  assert.deepEqual(d, { v: d.b, b: d.b, trung: 0 }, `view ${d.v} dòng, toà active ${d.b}, trùng ${d.trung}`);
});
const caToa = (ten, fn) => test(ten, async (t) => {
  if (!nen.vung) return t.skip("DB lượt không có toà nào để mượn nút vùng");
  await fn();
});
caToa("VT1-AC-3/toa-nghi-khong-co-dong", async () => {
  await ca(async () => {
    const k = await toaMoi("NGHI");
    await c.query(`UPDATE buildings SET status = 'retired' WHERE building_key = $1`, [k]);
    assert.equal((await dong(`SELECT 1 FROM registry_buildings WHERE building_key = $1`, [k])).length, 0, "toà retired không có dòng");
  });
});
caToa("VT1-AC-3/uu-tien-S08-hon-S16-S03", async () => {
  await ca(async () => {
    const k = await toaMoi("UT"); await ten(k, "S03", "ten-s03", "2026-01-01"); await ten(k, "S16", "ten-s16", "2026-01-02"); await ten(k, "S08", "ten-s08", "2026-01-03");
    assert.equal(await tenCua(k), "ten-s08");
  });
});
caToa("VT1-AC-3/chi-S03", async () => {
  await ca(async () => { const k = await toaMoi("S3"); await ten(k, "S03", "ten-s03", "2026-01-01"); assert.equal(await tenCua(k), "ten-s03"); });
});
caToa("VT1-AC-3/khong-ten-null", async () => {
  await ca(async () => { const k = await toaMoi("KT"); assert.equal(await tenCua(k), null); });
});
caToa("VT1-AC-3/cung-nguon", async () => {
  for (const thuTu of [["moi", "cu"], ["cu", "moi"]]) {
    await ca(async () => {
      const k = await toaMoi("CN");
      for (const x of thuTu) await ten(k, "S08", `ten-${x}`, x === "cu" ? "2025-06-01" : "2026-06-01");
      assert.equal(await tenCua(k), "ten-cu", `hai bí danh S08 chèn theo thứ tự ${thuTu.join("→")}: phải ra bí danh cũ nhất`);
    });
  }
});
test("VT1-AC-3/vung-theo-v_toa_nut_vung", async () => {
  const [d] = await dong(`SELECT count(*)::int AS lech FROM registry_buildings r JOIN v_toa_nut_vung v USING (building_key)
                           WHERE r.region_node_id IS DISTINCT FROM v.region_node_id`);
  assert.equal(d.lech, 0, `toà lệch nút vùng: ${d.lech}`);
});
// Quan hệ với data-api: gọi CHÍNH hàm chọn tên và câu đọc bí danh của data-api (`data-api/src/lib/ten-toa.ts`, route `/v1/properties`
// dùng cùng module) qua tsx trong tiến trình con, trên bí danh đọc bằng đúng câu ấy trong giao dịch của ca; so với tên view ra.
function tenDataApi(dongCuaToa) {
  const kq = spawnSync(process.execPath, ["--import", TSX, "--input-type=module", "-e",
    `import { chonTenToa } from ${JSON.stringify(TEP_TEN_TOA.href)};
     let s = ""; process.stdin.on("data", (d) => (s += d)).on("end", () => console.log(JSON.stringify(JSON.parse(s).map((t) => chonTenToa(t)))));`],
    { input: JSON.stringify(dongCuaToa), encoding: "utf8" });
  assert.equal(kq.status, 0, `gọi chonTenToa của data-api lỗi: ${kq.stderr}`);
  return JSON.parse(kq.stdout);
}
caToa("VT1-AC-3/khop-data-api", async () => {
  const m = readFileSync(TEP_TEN_TOA, "utf8").match(/export const CAU_TEN_TOA = `([^`]+)`/);
  assert.ok(m, "không đọc được CAU_TEN_TOA trong data-api/src/lib/ten-toa.ts");
  const bo = [["S03", "S16"], ["S16", "S08"], ["S08", "S09"], ["S03", "S09", "S16"], ["S03"], ["S08", "S08"]];
  await ca(async () => {
    const keys = [];
    for (const [i, nguon] of bo.entries()) {
      const k = await toaMoi(`DA${i}`);
      keys.push(k);
      for (const [j, s] of nguon.entries()) await ten(k, s, `ten-${s}-${i}-${j}`, `2026-01-0${j + 1}`);
    }
    const dongs = await dong(m[1], [keys]);
    const dataApi = tenDataApi(keys.map((k) => dongs.filter((r) => r.object_key === k)));
    for (const [i, k] of keys.entries()) {
      assert.equal(await tenCua(k), dataApi[i], `tên toà lệch data-api: ${k} (nguồn ${bo[i].join(",")})`);
    }
    // Đối chứng: hàm thật không phải hằng — bộ có S09 phải ra tên S09.
    assert.equal(dataApi[2], "ten-S09-2-1", "chonTenToa của data-api phải chọn S09 trước S08");
  });
});

// ───── AC-1: hàm đếm chung (E1, E8, E9 dùng cùng hàm) ─────
const qr = async (sql) => (await c.query(sql)).rows;
test("VT1-AC-1/khop-dem-thang", async () => {
  const coAnh = await coTinAnh(qr);
  const a = await demTheoMuc(qr, { coAnh });
  const b = await demThang(qr, { coAnh });
  assert.deepEqual(soLech(a, b), [], "offer_registry_link phải khớp đếm thẳng ba view gắn");
  assert.deepEqual(a.moCoi, { upi: 0, nut: 0 }, "không mồ côi");
});
// Chiều đỏ của phép đếm (E1 --thu-pha): cấy một tin xung đột toà; view thật khớp đếm thẳng, view đột biến (thả status='gan' ở
// phần toà) phải ra lệch ở cộng dồn toà — cùng hàm viewDotBien mà lệnh --thu-pha dùng.
caDl("VT1-AC-1/thu-pha-do", async () => {
  await tinCo("vt1-1", "vt1-2"); await duAn("vt1-1"); await toa("vt1-1"); await toa("vt1-2", nen.toa2.upi);
  assert.equal((await mot(nen.tin, "thu-pha-do")).xung_dot, true, "tiền đề: tin cấy là tin xung đột toà");
  const coAnh = await coTinAnh(qr);
  const that = await demTheoMuc(qr, { coAnh });
  const b = await demThang(qr, { coAnh });
  assert.deepEqual(soLech(that, b), [], "đối chứng dương: view thật khớp đếm thẳng");
  const pha = await demTheoMuc(qr, { coAnh, nguon: viewDotBien(readFileSync(MIG, "utf8")) });
  const lech = soLech(pha, b);
  assert.ok(lech.some((l) => l.startsWith("cộng dồn toa")), `view đột biến phải lệch ở cộng dồn toà, có: ${lech.join("; ") || "không lệch"}`);
  assert.ok(pha.congDon.toa > b.congDon.toa, "phần toà của tin xung đột lọt vào view đột biến");
});
caDl("VT1-AC-1/hai-kieu-dem", async () => {
  await tinCo("vt1-1"); await duAn("vt1-1"); await toa("vt1-1");
  await ghi("vt1-1", SUB, `${nen.toa.stack_key}:${nen.toa.floor}`, RULE.trucTang);
  assert.equal((await mot(nen.tin, "hai-kieu-dem")).muc, "can");
  const d = await demTheoMuc(qr, { coAnh: await coTinAnh(qr) });
  // Tin tới căn đếm ở cộng dồn toà, trục, căn; ở loại trừ chỉ một lần, tại căn.
  assert.equal(d.congDon.can, d.loaiTru.can, "cộng dồn căn = loại trừ căn (căn là mức sâu nhất)");
  assert.equal(d.congDon.truc, d.loaiTru.truc + d.loaiTru.can, "cộng dồn trục = loại trừ trục + căn");
  assert.equal(d.congDon.toa, d.loaiTru.toa + d.loaiTru.truc + d.loaiTru.can, "cộng dồn toà = loại trừ toà + trục + căn");
});
caDl("VT1-AC-1/tin-anh-loai", async (t) => {
  if (await coTinAnh(qr)) return t.skip("DB đã có view tin ảnh của GT9 — ca tin ảnh do sync-cloud-gan-tin.test.mjs canh");
  await tinCo("vt1-1"); await duAn("vt1-1");
  const khong = await demTheoMuc(qr, { coAnh: false });
  await c.query(`CREATE VIEW s03_image_offer_ids AS SELECT offer_id FROM sale_offers WHERE offer_id = ${c.escapeLiteral(nen.tin)}`);
  assert.equal(await coTinAnh(qr), true);
  const co = await demTheoMuc(qr, { coAnh: true });
  assert.equal(khong.dong - co.dong, 1, "tin đọc từ ảnh không vào tập đếm");
});
