// danh-ba-len-cloud.itest.mjs — DN4 danh bạ lên cloud: migration 173, năm view chiếu (AC-1) và luật L4 (AC-8).
// Chạy: bash db/db-thu.sh oneinvest_suite_dn4v --chay node --test --test-concurrency=1 pipeline/tests/danh-ba-len-cloud.itest.mjs
// DB của riêng lượt (chép máy thu). Khoá HMAC là khoá thử sinh mỗi lượt, đặt bằng GUC phiên. Ca đổi dữ liệu chạy trong
// BEGIN … ROLLBACK. Số đếm so với câu viết lại luật trên bảng gốc, không gọi lại view. Thông điệp ghim «DN4-AC-n …».
import { strict as assert } from "node:assert";
import { randomBytes } from "node:crypto";
import { after, before, test } from "node:test";

import pg from "pg";

import { CHIEU_TINH, apDanhBaCloud, dauKhoa, lamTuoiTheoToa } from "../lib/ap-danh-ba-cloud.mjs";
import { VIEW_CHIEU as VIEW, demLech, hmacMa, soThuocTinh, tenTinh } from "../scripts/dem-danh-ba-cloud.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) throw new Error("danh-ba-len-cloud.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*");
const KHOA = randomBytes(24).toString("hex");

let c;
let R;
let co175 = false;
// Tên đọc của bản chiếu mà sync-cloud chép: bốn bảng tĩnh của 175 (đã làm tươi bằng KHOA ở before) và view registry_buildings.
const B = { registry_buildings: "registry_buildings", registry_units: "registry_units", registry_building_names: "registry_building_names",
  registry_code_hashes: "registry_code_hashes", registry_building_listing_counts: "registry_building_listing_counts" };
const dong = async (sql, p = []) => (await c.query(sql, p)).rows;
async function ca(fn) {
  await c.query("BEGIN");
  try { await fn(); } finally { await c.query("ROLLBACK"); }
}

before(async () => {
  c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  // DN8: áp 175 rồi gọi lam_tuoi_ban_chieu() bằng khoá thử của lượt — mọi ca đo bên dưới đọc BẢNG đã làm tươi (B), chỉ ca đọc thân
  // luật (pg_get_viewdef, khoá vắng) đọc view tính (R).
  await apDanhBaCloud(DB_URL, { khoa: KHOA });
  await c.query("SELECT set_config('onehub.danh_ba_khoa', $1, false)", [KHOA]);
  R = await tenTinh(c); // sau 175 luật nằm ở view v_chieu_*, bảng cùng tên cũ là bản làm tươi
  co175 = R.registry_units !== "registry_units";
});
/** Sau khi cấy trong giao dịch: làm tươi đúng dòng cấy vào bốn bảng chiếu (không làm gì khi DB chưa có 175). */
const lamTuoiCay = (toa, doiTuong = []) => lamTuoiTheoToa(c, toa, doiTuong);

test("DN8-AC-7/bang-chieu: sau lam_tuoi_ban_chieu() bốn bảng chiếu bằng view tính dòng theo dòng, dấu khoá là khoá của lượt", async () => {
  assert.ok(co175, "DN8-AC-7 tiền đề: DB lượt đã áp 175 (bốn tên chiếu là bảng)");
  const [{ khoa_kiem: dau }] = await dong("SELECT khoa_kiem FROM danh_ba_chieu_phien");
  assert.equal(dau, dauKhoa(KHOA), "DN8-AC-7 lần làm tươi gần nhất không dùng khoá của lượt — before() chưa gọi lam_tuoi_ban_chieu()");
  const lech = async () => {
    const ra = [];
    for (const [bang, view] of CHIEU_TINH) {
      const [{ n: thua }] = await dong(`SELECT count(*)::int AS n FROM (SELECT * FROM ${bang} EXCEPT ALL SELECT * FROM ${view}) t`);
      const [{ n: thieu }] = await dong(`SELECT count(*)::int AS n FROM (SELECT * FROM ${view} EXCEPT ALL SELECT * FROM ${bang}) t`);
      const [{ n: tong }] = await dong(`SELECT count(*)::int AS n FROM ${bang}`);
      if (thua || thieu || !tong) ra.push(`${bang}: thừa ${thua} · thiếu ${thieu} · ${tong} dòng`);
    }
    return ra;
  };
  assert.deepEqual(await lech(), [], "DN8-AC-7 bảng chiếu lệch view tính sau làm tươi");
  // Chiều đỏ cùng phép đo: bớt một dòng của bảng mã trong giao dịch → phép so phải thấy.
  await ca(async () => {
    await c.query("DELETE FROM registry_code_hashes WHERE ctid = (SELECT ctid FROM registry_code_hashes LIMIT 1)");
    const do_ = await lech();
    assert.ok(do_.some((x) => x.startsWith("registry_code_hashes: thừa 0 · thiếu 1")), `DN8-AC-7 chiều đỏ không thấy dòng thiếu: ${do_.join("; ")}`);
  });
});
after(async () => { await c?.end(); });

test("DN4-AC-1/dem: năm view có đúng số dòng tính từ bảng gốc", async () => {
  const { lech } = await demLech(c);
  assert.deepEqual(lech, [], `DN4-AC-1 ${lech.join("; ")}`);
  const { lech: doiChung } = await demLech(c, { boL4: true });
  assert.ok(doiChung.length > 0, "DN4-AC-1 chiều đỏ: luật bỏ L4 phải làm lệch ít nhất một view");
});

test("DN4-AC-1/khong-trung-khoa: không khoá chính nào lặp", async () => {
  const khoa = { registry_buildings: "building_key", registry_units: "unit_key", registry_building_listing_counts: "building_key",
    registry_building_names: "building_key, name", registry_code_hashes: "code_hmac, object_key" };
  for (const [v, k] of Object.entries(khoa)) {
    const [{ n }] = await dong(`SELECT count(*)::int AS n FROM (SELECT ${k} FROM ${B[v]} GROUP BY ${k} HAVING count(*) > 1) t`);
    assert.equal(n, 0, `DN4-AC-1 ${v}: ${n} khoá (${k}) lặp — bảng cloud sẽ từ chối`);
  }
});

// Ma trận chín ô (E1): mỗi ô một assert số dòng trên fixture cấy trong giao dịch — toà thường, toà L4, căn active, căn gộp, căn chỉ
// S16, căn S09+S16, mã toà, mã căn, mã dự án. Khoá ULID hợp lệ, UPI theo khuôn 172.
const HAT = String(process.pid % 100000).padStart(5, "0");
const khoaUlid = (loai, n) => `${loai}_01DN4M${HAT}${String(n).padStart(15, "0")}`;
async function cayMaTran() {
  const T = khoaUlid("bld", 1), TL4 = khoaUlid("bld", 2);
  const [U_S16, U_HAI, U_GOP, U_L4] = [1, 2, 3, 4].map((n) => khoaUlid("unt", n));
  const [{ id: nut }] = await dong(`INSERT INTO asset_nodes (node_type, name, slug, catalog_tier, area_ids)
      VALUES ('project', $1, $2, 'xac_minh', '{}') RETURNING id`, [`DN4M dự án ${HAT}`, `dn4m-du-an-${HAT}`]);
  for (const b of [T, TL4]) {
    await c.query(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1, $2, $3, 'VN-HN', 'xac_minh')`,
      [b, nut, `urn:vnre:upi:1:VN:VN-HN:${b}`]);
  }
  for (const [u, b] of [[U_S16, T], [U_HAI, T], [U_L4, TL4]]) {
    await c.query(`INSERT INTO units (unit_key, building_key, floor, sub_id, catalog_tier) VALUES ($1, $2, '9', $1, 'xac_minh')`, [u, b]);
  }
  await c.query(`INSERT INTO units (unit_key, building_key, floor, sub_id, catalog_tier, status, merged_into)
      VALUES ($1, $2, '9', $1, 'xac_minh', 'merged', $3)`, [U_GOP, T, U_S16]);
  const ma = [[T, "S09", `DN4M${HAT}/T`], [U_S16, "S16", `DN4M${HAT}/A-0901`], [U_HAI, "S09", `DN4M${HAT}/A-0902`],
    [U_HAI, "S16", `DN4MB${HAT}/A-0902`], [U_GOP, "S16", `DN4M${HAT}/A-0903`], [TL4, "S09", `DN4M${HAT}/L4`],
    [U_L4, "S16", `DN4M${HAT}/L-0101`],
    // Mã nút dự án đúng khuôn bộ nối (`du_an/<mã>`), hai nguồn cùng một mã → một dòng (DISTINCT của 174).
    [`node:${nut}`, "S09", `du_an/DN4M${HAT}`], [`node:${nut}`, "S16", ` du_an/dn4m${HAT}`]];
  for (const [o, src, v] of ma) {
    await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source, first_seen) VALUES ($1, 'ma_nguon', $2, $3, now())`, [o, v, src]);
  }
  await c.query(`INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at)
      VALUES ('Unit', $1, 'property_type', 'house', 'fact', 'source_field', 'dn4-test@1', 'dn4:l4-test', '{"ma":"dn4"}', now())`, [U_L4]);
  return { T, TL4, U_S16, U_HAI, U_GOP, U_L4, nut };
}

test("DN4-AC-1/ma-tran: chín ô, mỗi ô một số dòng", async () => {
  await ca(async () => {
    const k = await cayMaTran();
    await lamTuoiCay([k.T, k.TL4], [`node:${k.nut}`]);
    const n = async (sql, p) => (await dong(sql, p))[0].n;
    const o = {
      "toà thường": [await n("SELECT count(*)::int AS n FROM registry_buildings WHERE building_key = $1", [k.T]), 1],
      "toà L4": [await n("SELECT count(*)::int AS n FROM registry_buildings WHERE building_key = $1", [k.TL4]), 0],
      "căn active": [await n(`SELECT count(*)::int AS n FROM ${B.registry_units} WHERE unit_key = ANY ($1) AND status = 'active'`, [[k.U_S16, k.U_HAI, k.U_L4]]), 2],
      "căn gộp": [await n(`SELECT count(*)::int AS n FROM ${B.registry_units} WHERE unit_key = $1 AND status = 'merged' AND merged_into = $2`, [k.U_GOP, k.U_S16]), 1],
      "căn chỉ S16": [await n(`SELECT count(*)::int AS n FROM ${B.registry_code_hashes} WHERE object_key = $1`, [k.U_S16]), 1],
      "căn S09+S16": [await n(`SELECT count(*)::int AS n FROM ${B.registry_code_hashes} WHERE object_key = $1`, [k.U_HAI]), 2],
      "mã toà": [await n(`SELECT count(*)::int AS n FROM ${B.registry_code_hashes} WHERE object_key = ANY ($1)`, [[k.T, k.TL4]]), 1],
      "mã căn": [await n(`SELECT count(*)::int AS n FROM ${B.registry_code_hashes} WHERE object_key = ANY ($1)`, [[k.U_S16, k.U_HAI, k.U_GOP, k.U_L4]]), 3],
      "mã dự án": [await n(`SELECT count(*)::int AS n FROM ${B.registry_code_hashes} WHERE object_key = $1 AND code_hmac = $2 AND unit_code_hmac IS NULL AND building_key IS NULL`,
        [`node:${k.nut}`, hmacMa(`DN4M${HAT}`, KHOA)]), 1],
    };
    const lech = Object.entries(o).filter(([, [a, b]]) => a !== b).map(([ten, [a, b]]) => `${ten}: ${a} ≠ ${b}`);
    assert.equal(Object.keys(o).length, 9);
    assert.deepEqual(lech, [], `DN4-AC-1/ma-tran ${lech.join("; ")}`);
  });
});

// Luật thắng thuộc tính (E1): fact > observed > khác, rồi mới nhất, phát biểu đã rút không tính. Chiều đỏ: bản sao view bỏ điều kiện
// retracted_at → ca 'luat-thang' đỏ.
async function soLuatThang(view, u) {
  const [r] = await dong(`SELECT bedrooms, living_area, bathrooms FROM ${view} WHERE unit_key = $1`, [u]);
  const mong = { bedrooms: "2", living_area: "60", bathrooms: "1" };
  return Object.entries(mong).filter(([f, v]) => r?.[f] !== v).map(([f, v]) => `luat-thang ${f}: ${r?.[f]} ≠ ${v}`);
}
test("DN4-AC-1/luat-thang: cặp phát biểu mâu thuẫn ra đúng giá trị thắng; bản bỏ retracted_at đỏ", async () => {
  await ca(async () => {
    const k = await cayMaTran();
    const u = k.U_HAI;
    const fa = async (field, value, tier, method, tuoi) => (await dong(`INSERT INTO field_assertions
        (resource_name, subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at)
        VALUES ('Unit', $1, $2, $3, $4, $5, 'dn4-test@1', 'dn4:luat-thang', '{"ma":"dn4"}', now() - ($6 || ' days')::interval)
        RETURNING id`, [u, field, value, tier, method, String(tuoi)]))[0].id;
    await fa("bedrooms", "2", "fact", "source_field", 30);      // fact cũ thắng observed mới
    await fa("bedrooms", "3", "observed", "parser", 1);
    const rut = await fa("bedrooms", "4", "fact", "source_field", 0); // fact mới nhất nhưng đã rút
    await c.query("UPDATE field_assertions SET retracted_at = now(), retract_reason = 'dn4-test' WHERE id = $1", [rut]);
    await fa("living_area", "50", "observed", "parser", 10);   // cùng bậc: mới nhất thắng
    await fa("living_area", "60", "observed", "parser", 2);
    await fa("bathrooms", "1", "observed", "parser", 5);       // observed thắng bậc thấp hơn (inferred)
    await fa("bathrooms", "3", "inferred", "e1_rule", 0);
    assert.deepEqual(await soLuatThang(R.registry_units, u), [], "DN4-AC-1/luat-thang view thật");
    await lamTuoiCay([k.T, k.TL4], [`node:${k.nut}`]);
    assert.deepEqual(await soLuatThang(B.registry_units, u), [], "DN8-AC-7/luat-thang bảng chiếu sau làm tươi");
    const than = (await dong(`SELECT pg_get_viewdef('${R.registry_units}'::regclass, true) AS d`))[0].d;
    assert.match(than, /retracted_at IS NULL/, "DN4-AC-1/luat-thang tiền đề: thân view có điều kiện retracted_at");
    await c.query(`CREATE TEMP VIEW registry_units_bo_rut AS ${than.replace(/\s+AND\s+fa\.retracted_at IS NULL/, "")}`);
    const do_ = await soLuatThang("registry_units_bo_rut", u);
    assert.ok(do_.some((x) => x.startsWith("luat-thang bedrooms")), `DN4-AC-1/luat-thang chiều đỏ phải lệch bedrooms, nhận ${do_.join("; ")}`);
  });
});

test("DN4-AC-1/thuoc-tinh: 200 căn mẫu có bốn thuộc tính theo đúng luật thắng của route PB6", async () => {
  const { mau, lech } = await soThuocTinh(c, { hat: "dn4-itest" });
  assert.equal(mau, 200, `DN4-AC-1 tiền đề: cần 200 căn có thuộc tính, có ${mau}`);
  assert.deepEqual(lech, [], `DN4-AC-1 ${lech.slice(0, 5).join("; ")}`);
});

test("DN4-AC-1/hmac: băm của view bằng HMAC-SHA256 tính trong Node với cùng khoá", async () => {
  // Rút 300 dòng VIEW trước rồi mới nối bí danh — LIMIT sau JOIN có thể cắt mất bí danh khớp của một dòng.
  const mau = await dong(`SELECT a.value, h.code_hmac, h.unit_code_hmac, h.object_key
     FROM (SELECT * FROM ${B.registry_code_hashes} ORDER BY md5(object_key || code_hmac) LIMIT 300) h
     JOIN registry_aliases a ON a.object_key = h.object_key AND a.kind = 'ma_nguon' AND a.retired_at IS NULL
      AND a.source ~ '^S[0-9]{2}$'`);
  assert.ok(mau.length >= 100, `DN4-AC-1 tiền đề: cần ≥ 100 mã nguồn trong bản chiếu, có ${mau.length}`);
  // Mỗi dòng của view phải có ít nhất một bí danh cho ra code_hmac của nó (một object có thể có nhiều mã — JOIN theo object_key nhân
  // dòng, nên gom theo dòng view rồi mới xét; hai nguồn cùng một mã chữ cho cùng băm), và unit_code_hmac khớp phần sau «/» của mã đó.
  const theoDong = new Map();
  // Dòng của nút dự án (khoá `node:`, 174): mã lưu `du_an/<mã>`, băm phần sau tiền tố, không có phần căn.
  const laNut = (r) => r.object_key.startsWith("node:");
  const maBam = (r) => (laNut(r) ? r.value.replace(/^ +/, "").replace(/^du_an\//i, "") : r.value);
  for (const r of mau) {
    const k = `${r.code_hmac}|${r.object_key}`;
    if (!theoDong.has(k)) theoDong.set(k, { r, khop: [] });
    if (hmacMa(maBam(r), KHOA) === r.code_hmac) theoDong.get(k).khop.push(r.value);
  }
  const sai = [];
  for (const { r, khop } of theoDong.values()) {
    if (!khop.length) { sai.push("code_hmac không mã nào khớp"); continue; }
    const phan = laNut(r) ? "" : (khop[0].split("/")[1] ?? "").replace(/^ +| +$/g, "");
    if (r.unit_code_hmac !== (phan ? hmacMa(phan, KHOA) : null)) sai.push("unit_code_hmac lệch");
  }
  assert.deepEqual(sai, [], `DN4-AC-1/hmac ${sai.length}/${theoDong.size} dòng lệch HMAC tính trong Node`);
  // Chiều đỏ cùng mẫu: khoá khác → không dòng nào khớp.
  const khoaKhac = randomBytes(24).toString("hex");
  assert.equal(mau.filter((r) => hmacMa(maBam(r), khoaKhac) === r.code_hmac).length, 0, "DN4-AC-1/hmac chiều đỏ: khoá khác vẫn khớp");
});

test("DN4-AC-1/khoa-vang: không đặt khoá thì code_hmac NULL (sync sẽ dừng)", async () => {
  await ca(async () => {
    await c.query("SELECT set_config('onehub.danh_ba_khoa', '', true)");
    const [{ n }] = await dong(`SELECT count(*)::int AS n FROM (SELECT 1 FROM ${R.registry_code_hashes} WHERE code_hmac IS NOT NULL LIMIT 1) t`);
    assert.equal(n, 0, "DN4-AC-1 khoá vắng mà view vẫn ra băm");
  });
});

test("DN4-AC-8/l4: toà có căn nguồn khai thấp tầng vắng khỏi mọi view chiếu", async () => {
  const [toa] = await dong(`SELECT rb.building_key, u.unit_key FROM registry_buildings rb
      JOIN units u ON u.building_key = rb.building_key AND u.status = 'active'
     WHERE EXISTS (SELECT 1 FROM registry_aliases a WHERE a.object_key = rb.building_key AND a.kind = 'ma_nguon' AND a.retired_at IS NULL)
     ORDER BY rb.building_key, u.unit_key LIMIT 1`);
  assert.ok(toa, "DN4-AC-8 tiền đề: có toà trong bản chiếu, có căn và mã nguồn");
  await ca(async () => {
    await c.query(`INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at)
      VALUES ('Unit', $1, 'property_type', 'house', 'fact', 'source_field', 'dn4-test@1', 'dn4:l4-test', '{"ma":"dn4"}', now())`, [toa.unit_key]);
    await lamTuoiCay([toa.building_key]);
    for (const v of ["registry_buildings", "registry_building_names", "registry_code_hashes", "registry_building_listing_counts"]) {
      const [{ n }] = await dong(`SELECT count(*)::int AS n FROM ${B[v]} WHERE building_key = $1`, [toa.building_key]);
      assert.equal(n, 0, `DN4-AC-8 toà L4 còn ${n} dòng ở ${v}`);
    }
    const [{ n }] = await dong(`SELECT count(*)::int AS n FROM ${B.registry_units} WHERE building_key = $1`, [toa.building_key]);
    assert.equal(n, 0, `DN4-AC-8 căn của toà L4 còn ${n} dòng ở registry_units`);
  });
  // Chiều lành cùng fixture: ngoài giao dịch, toà vẫn có mặt.
  const [{ n }] = await dong("SELECT count(*)::int AS n FROM registry_buildings WHERE building_key = $1", [toa.building_key]);
  assert.equal(n, 1, "DN4-AC-8 chiều lành: toà phải có mặt khi chưa cấy");
});

test("DN4-AC-9/so-tin: view không có cột offer_id", async () => {
  const cot = (await dong(`SELECT column_name FROM information_schema.columns WHERE table_name = '${B.registry_building_listing_counts}'`)).map((r) => r.column_name);
  assert.deepEqual(cot.sort(), ["active_listing_count", "building_key"], "DN4-AC-9 cột của view số tin");
});
