// huong-view-noi-that.itest.mjs — hồ sơ huong-view-noi-that (CG12) E1 · AC-1, E10c · AC-10 (và E4 · AC-4 ở khối cuối):
// migration 170 (trường view) trên DB của riêng lượt (bash db/db-thu.sh oneinvest_suite_hvn --chay …). Mỗi ca trong BEGIN … ROLLBACK.
// Hướng, nội thất, pháp lý là của TS1 (169) — vòng làm lại 07/12 chỉ thêm view; thước đọc cột TS1 ở AC-4.
// «Về đúng schema» đo bằng dấu lược đồ db/dau-luoc-do.sql (cột, constraint, trigger, view, hàm — phủ hơn pg_dump --schema-only
// về thân hàm; pg_dump không thấy được giao dịch chưa COMMIT nên không dùng được trong ROLLBACK).
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, test } from "node:test";

import pg from "pg";

import { napPhatBieu } from "../lib/nap-045.mjs";
import { mintOfferId } from "../lib/offer-key.mjs";
import { checkDb, readMappings } from "../lib/vocab-core.mjs";
import { runTransformChotot } from "../transform-chotot.mjs";
import { runTransformZalo } from "../transform-zalo.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) {
  throw new Error("huong-view-noi-that.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*, không chạy trên oneinvest");
}
const GOC = join(import.meta.dirname, "..", "..");
const MIG = readFileSync(join(GOC, "db/migrations/170_view_cua_tin.sql"), "utf8");
const LUI = readFileSync(join(GOC, "_acceptance/huong-view-noi-that/ap-may-thu/170-lui.sql"), "utf8");
const DAU = readFileSync(join(GOC, "db/dau-luoc-do.sql"), "utf8").replace(/^--.*$/gm, "");
const TRUC = ["assertion_field", "view"];

let c;
const coCot = async (cot) => (await c.query(`SELECT count(*)::int AS n FROM pg_attribute
  WHERE attrelid = 'sale_offers'::regclass AND attname = $1 AND NOT attisdropped`, [cot])).rows[0].n > 0;
before(async () => {
  c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  // Bản chép chưa áp 159 (PL37), 169 (TS1) thì áp trước theo thứ tự: 170 thêm cột view lên view của 169.
  if (!(await coCot("building_name_post"))) await c.query(readFileSync(join(GOC, "db/migrations/159_nguyen_van_theo_tin.sql"), "utf8"));
  if (!(await coCot("documents_available"))) await c.query(readFileSync(join(GOC, "db/migrations/169_thuoc_tinh_nguon_s06.sql"), "utf8"));
});
after(async () => { await c?.end(); });
const trongGiaoDich = async (fn) => { await c.query("BEGIN"); try { await fn(); } finally { await c.query("ROLLBACK"); } };
const dau = async () => (await c.query(DAU)).rows[0].md5;
const cotView = async () => (await c.query(
  `SELECT attname FROM pg_attribute WHERE attrelid = 'sale_offers'::regclass AND attnum > 0 AND NOT attisdropped ORDER BY attnum`))
  .rows.map((r) => r.attname);
const chenPhatBieu = (field, value, sk = "S06:hvn-ac1") => c.query(
  `INSERT INTO field_assertions (subject_key, field, value, evidence_tier, method, rule_id, observed_at)
   VALUES ($1, $2, $3, 'observed', 'e1_rule', 'hvn-test', now())`, [sk, field, value]);
const BON_COT = ["direction_faces", "furnished", "documents_available", "view"];

test("HVN-AC-1 áp 170 hai lần: trường view mở, cột view, sale_offers mang bốn cột cuối (ba của 169 + view), băm định nghĩa bằng nhau", { timeout: 300_000 }, async () => {
  await trongGiaoDich(async () => {
    const truoc = await dau();
    await c.query(MIG);
    const lan1 = await dau();
    assert.notEqual(lan1, truoc, "HVN-AC-1: dấu lược đồ không đổi sau khi áp 170 — thước không thấy migration");
    await c.query(MIG);
    assert.equal(await dau(), lan1, "HVN-AC-1: áp 170 lần hai làm đổi định nghĩa");
    assert.deepEqual((await cotView()).slice(-4), BON_COT, "HVN-AC-1: sale_offers không mang bốn cột ở cuối");
    const { rows: [chk] } = await c.query(`SELECT pg_get_constraintdef(oid) d FROM pg_constraint WHERE conname = 'field_assertions_field_chk'`);
    for (const f of ["furnished", "documents_available", "view"]) assert.match(chk.d, new RegExp(`'${f}'`), `HVN-AC-1: CHECK thiếu trường ${f}`);
    const { rows: cot } = await c.query(`SELECT column_name, is_nullable FROM information_schema.columns
      WHERE table_name = 'sale_offer_records' AND column_name = ANY ($1) ORDER BY 1`, [BON_COT]);
    assert.deepEqual(cot.map((r) => `${r.column_name}:${r.is_nullable}`),
      ["direction_faces:YES", "documents_available:YES", "furnished:YES", "view:YES"], "HVN-AC-1: bốn cột NULL được");
  });
});

test("HVN-AC-1 trigger miền từ chối view=lake,sea, view=river,lake, view=lake,lake — thông điệp nêu trường và giá trị", { timeout: 300_000 }, async () => {
  await trongGiaoDich(async () => {
    await c.query(MIG);
    for (const value of ["lake,sea", "river,lake", "lake,lake", "Lake"]) {
      await c.query("SAVEPOINT s");
      await assert.rejects(chenPhatBieu("view", value), (e) => {
        assert.match(e.message, /view/, "HVN-AC-1: thông điệp không nêu trường view");
        assert.ok(e.message.includes(value), `HVN-AC-1: thông điệp không nêu giá trị «${value}»`);
        return true;
      }, `HVN-AC-1: trigger miền nhận view=${value}`);
      await c.query("ROLLBACK TO SAVEPOINT s");
    }
  });
});

test("HVN-AC-1 nhận view=lake,river; cột view chiếu từ giá trị thắng", { timeout: 300_000 }, async () => {
  await trongGiaoDich(async () => {
    await c.query(MIG);
    await chenPhatBieu("view", "lake,river");
    // Đối chứng dương của chiếu cột: giá trị thắng vào cột; mục chỉ có gợi ý suy luận, hay giá trị ngoài miền, thì không.
    const chen = (id, fp) => c.query(`INSERT INTO sale_offer_records (offer_id, kind, property_type, price_vnd, area_m2, source, post_ids, first_seen, last_seen, field_provenance)
      VALUES ($1, 'sale', 'apartment', 2e9, 60, 'S06', ARRAY[]::text[], now(), now(), $2)`, [id, fp]);
    await chen("hvn-ac1-1", { view: { v: "lake,river" } });
    await chen("hvn-ac1-2", { view: { goi_y: [{ v: "lake" }] } });
    await chen("hvn-ac1-3", { view: { v: "lake,sea" } });
    const { rows } = await c.query(`SELECT offer_id, "view" FROM sale_offers WHERE offer_id LIKE 'hvn-ac1-%' ORDER BY 1`);
    assert.deepEqual(rows.map((r) => r.view), [["lake", "river"], null, null],
      "HVN-AC-1: cột view phải = giá trị thắng; gợi ý suy luận và giá trị ngoài miền thành NULL");
  });
});

test("HVN-AC-1 tệp lùi về đúng schema trước 170", { timeout: 300_000 }, async () => {
  await trongGiaoDich(async () => {
    const truoc = await dau();
    const viewTruoc = await cotView();
    await c.query(MIG);
    assert.notEqual(await dau(), truoc, "HVN-AC-1: thước lùi mù — 170 không đổi dấu");
    await c.query(LUI);
    assert.deepEqual(await cotView(), viewTruoc, "HVN-AC-1: cột sale_offers sau lùi khác trước 170");
    assert.equal(await dau(), truoc, "HVN-AC-1: dấu lược đồ sau lùi khác trước 170");
    await c.query(MIG);
    assert.deepEqual((await cotView()).slice(-4), BON_COT, "HVN-AC-1: áp lại 170 sau lùi hỏng");
  });
});

test("HVN-AC-10 vocab --check-db khớp CHECK và trigger miền của 170 trên DB của lượt", { timeout: 300_000 }, async () => {
  const reg = readMappings(GOC);
  const cuaVong = (ds) => ds.filter((x) => TRUC.includes(x.axis)).map((x) => x.msg);
  await trongGiaoDich(async () => {
    const truoc = cuaVong(await checkDb(c, reg));
    assert.ok(truoc.length > 0, "HVN-AC-10: thước mù — trước 170 sổ đã khai trường view mà DB chưa có, check-db phải lệch");
    await c.query(MIG);
    assert.deepEqual(cuaVong(await checkDb(c, reg)), [], "HVN-AC-10: check-db còn lệch ở trục của vòng sau khi áp 170");
  });
});

// ---- E4 · AC-4: transform S06 + S03 + phân xử như đường đêm, trên tin mồi (số bịa). Khuôn stg như các itest transform có sẵn
// (dac-trung-s06.itest, cam-mau-s03.itest): dòng stg_chotot_ads với payload khoá thật của nguồn, bài stg_zalo_posts.
const LIST_ID = 9900016101;
const SNAP06 = "hvn-s06-snap";
const SNAP03 = "hanoi__zalo-agent__2099-01-04T000000";
const tag = `hvn_${process.pid}`;

async function voiTin(fn) {
  await trongGiaoDich(async () => {
    await c.query("SELECT pg_advisory_xact_lock(33033)");
    await napPhatBieu(c);
    await c.query(MIG);
    await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ($1, 'hanoi', 'chotot', '{}'), ($2, 'hanoi', 'zalo-agent', '{}')
      ON CONFLICT (snapshot_id) DO NOTHING`, [SNAP06, SNAP03]);
    await fn();
  });
}
async function tinS06(payload) {
  await c.query("DELETE FROM stg_chotot_ads"); // trong giao dịch — chỉ chạy tin mồi
  await c.query(`INSERT INTO stg_chotot_ads (list_id, region_v2, city_code, category, ad_type, subject, price, size_m2, rooms,
    toilets, latitude, longitude, payload, snapshot_id, list_time)
    VALUES ($1, 12000, 'vn-hanoi', 1010, 's', 'Bán căn hộ 2PN', 3200000000, 70, 2, 2, 21.0285, 105.8542, $2, $3, '2099-01-04T00:00:00Z')`,
  [LIST_ID, JSON.stringify(payload), SNAP06]);
}
async function baiS03(text) {
  const id = `t_${tag}_1`;
  await c.query(`INSERT INTO stg_zalo_posts (post_id, snapshot_id, agent_id, group_name, text, posted_at, sender_id, sender_name, conversation_id)
    VALUES ($1, $2, 'openclaw-hook', 'Nhóm thử HVN', $3, '2099-01-04T01:00:00Z', $4, NULL, NULL)`, [id, SNAP03, text, `${tag}_s`]);
  return id;
}
const cotTin = async (where, p) => (await c.query(
  `SELECT offer_id, direction_faces, furnished, documents_available, "view", field_provenance FROM sale_offers WHERE ${where}`, p)).rows[0] ?? null;
/** Ô lệch giữa cột tin và kỳ vọng — thông điệp gọi tên cột trống. */
function lechCot(o, ky) {
  if (!o) return ["không có tin"];
  return Object.entries(ky).filter(([k, v]) => JSON.stringify(o[k]) !== JSON.stringify(v))
    .map(([k, v]) => (o[k] === null ? `cột ${k} trống` : `cột ${k} = ${JSON.stringify(o[k])}, cần ${JSON.stringify(v)}`));
}
// Nội thất, pháp lý của S06 là chữ nguồn trong params (TS1 đọc chữ, không đọc mã số); ban công căn hộ theo mã 1–8.
const nguon = (noiThat, phapLy) => [{ id: "furnishing_sell", value: noiThat }, { id: "property_legal_document", value: phapLy }];
const S06_PAYLOAD = { balconydirection: 6, furnishing_sell: 2, property_legal_document: 3, params: nguon("Nội thất đầy đủ", "Sổ hồng riêng"),
  subject: "Bán căn hộ 2PN", body: "Căn góc view hồ Tây, sổ hồng chính chủ, sẵn sàng giao dịch." };
const S03_TEXT = "Bán căn hộ 2PN 70m2 giá 3,2 tỷ, view sông Hồng, full nội thất, ban công hướng Tây Bắc, đang chờ sổ";
// Cột tin mang mã nguồn của TS1 (năm mã nội thất, chín mã pháp lý); view từ chữ bài (170).
const KY_S06 = { direction_faces: "southeast", furnished: "noi_that_day_du", documents_available: "so_hong_rieng", view: ["lake"] };
const KY_S03 = { direction_faces: "northwest", furnished: "noi_that_day_du", documents_available: "dang_cho_so", view: ["river"] };

async function chayHaiTransform() {
  await runTransformChotot(c);
  await runTransformZalo(c);
}

test("HVN-AC-4 transform S06 + S03 + phân xử: bốn cột (ba của 169 + view) đúng giá trị thắng", { timeout: 900_000 }, async () => {
  await voiTin(async () => {
    await tinS06(S06_PAYLOAD);
    const bai = await baiS03(S03_TEXT);
    await chayHaiTransform();
    const s06 = await cotTin("offer_id = $1", [mintOfferId("S06", String(LIST_ID))]);
    assert.deepEqual(lechCot(s06, KY_S06), [], "HVN-AC-4: tin S06");
    const s03 = await cotTin("$1 = ANY(post_ids)", [bai]);
    assert.deepEqual(lechCot(s03, KY_S03), [], "HVN-AC-4: tin S03");
  });
});

test("HVN-AC-4 nguồn lệch chữ: cột theo trường nguồn, lower_disagree", { timeout: 900_000 }, async () => {
  await voiTin(async () => {
    await tinS06({ ...S06_PAYLOAD, furnishing_sell: 4, params: nguon("Bàn giao thô", "Sổ hồng riêng"), body: "full nội thất cao cấp, view hồ" });
    await runTransformChotot(c);
    const o = await cotTin("offer_id = $1", [mintOfferId("S06", String(LIST_ID))]);
    assert.equal(o?.furnished, "ban_giao_tho", "HVN-AC-4: cột furnished phải theo trường nguồn (fact) khi chữ nói khác");
    assert.equal(o?.field_provenance?.furnished?.lower_disagree, true, "HVN-AC-4: field_provenance.furnished thiếu lower_disagree");
    await tinS06({ ...S06_PAYLOAD, body: "full nội thất, đang chờ sổ" });
    await runTransformChotot(c);
    const p = await cotTin("offer_id = $1", [mintOfferId("S06", String(LIST_ID))]);
    assert.equal(p?.documents_available, "so_hong_rieng", "HVN-AC-4: pháp lý của trường nguồn phải thắng chữ «đang chờ sổ»");
    assert.equal(p?.field_provenance?.documents_available?.lower_disagree, true, "HVN-AC-4: field_provenance.documents_available thiếu lower_disagree");
  });
});

test("HVN-AC-4 chạy lại không thêm phát biểu", { timeout: 900_000 }, async () => {
  await voiTin(async () => {
    await tinS06(S06_PAYLOAD);
    const bai = await baiS03(S03_TEXT);
    const dem = async () => Number((await c.query(`SELECT count(*) n FROM field_assertions
      WHERE subject_key IN ($1, $2) AND field IN ('direction_faces', 'furnished', 'documents_available', 'view')`, [`S06:${LIST_ID}`, `S03:${bai}`])).rows[0].n);
    await chayHaiTransform();
    const lan1 = await dem();
    assert.ok(lan1 >= 8, `HVN-AC-4: lượt một chỉ ghi ${lan1} phát biểu bốn trường — thước mù`);
    await chayHaiTransform();
    assert.equal(await dem(), lan1, "HVN-AC-4: chạy lại thêm phát biểu");
  });
});

test("HVN-AC-4 chiều đỏ: tắt trigger chiếu cột view thì nêu cột view trống", { timeout: 900_000 }, async () => {
  await voiTin(async () => {
    await c.query("ALTER TABLE sale_offer_records DISABLE TRIGGER sale_offer_records_chieu_view_170");
    await tinS06(S06_PAYLOAD);
    await runTransformChotot(c);
    const lech = lechCot(await cotTin("offer_id = $1", [mintOfferId("S06", String(LIST_ID))]), KY_S06);
    assert.ok(lech.includes("cột view trống"), `HVN-AC-4 chiều đỏ: không nêu cột view trống — ${lech.join(" · ")}`);
  });
});
