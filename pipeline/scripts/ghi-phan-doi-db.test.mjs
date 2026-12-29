// ghi-phan-doi-db.test.mjs — PL22 Việc 1 (AC-1, AC-2): bộ ghi phần đổi cho đúng kết quả của writeOffers trên DB thật (mọi migration).
// Mỗi ca một giao dịch ROLLBACK, nguồn thử TST nên không đụng tin thật. Từ cùng một điểm lưu: chạy writeOffers rồi chụp, lùi, chạy
// ghiTinPhanDoi rồi chụp; hai bản chụp phải bằng nhau. Chạy: bash db/db-thu.sh oneinvest_suite_pl22 --chay-trong node --test <tệp này>
import assert from "node:assert/strict";
import { test } from "node:test";

import pg from "pg";

import { subjectKey } from "../lib/assert.mjs";
import { dauVanTin, ghiTinPhanDoi } from "../lib/ghi-phan-doi.mjs";
import { RULE_QUA_NGUOI } from "../lib/nap-079.mjs";
import { writeOffers } from "../lib/write-offers.mjs";

const SRC = "TST";
const BO = process.env.DATABASE_URL ? false : "thiếu DATABASE_URL — chạy qua db/db-thu.sh";
const T0 = new Date("2026-12-20T03:00:00Z");
const T1 = new Date("2026-12-21T03:00:00.123Z");

const tin = (id, posts, them = {}) => ({
  offer_id: `pl22_${id}`, originating_system_key: posts[0], area_id: null, kind: "sale", price_vnd: 5_000_000_000, area_m2: 70.5, price_perm2: 70_921_986,
  phuong_raw: null, confidence: "high", first_seen: T0, last_seen: T0, n_reposts: posts.length, post_ids: posts, price_tier: "P1",
  seller_phone: null, seller_phone_hash: null, seller_ref: null, seller_name: "Người thử", ...them,
});
const pb = (post, field, value, them = {}) => ({
  subject_key: subjectKey(SRC, post), field, value, evidence_tier: "observed", method: "parser", method_version: "pl22", rule_id: null, observed_at: T0, ...them,
});
const NEN = {
  tin: [tin("a", ["p1", "p2"]), tin("b", ["p3"]), tin("c", ["p4"], { seller_phone: "+84900000001", seller_phone_hash: "h1" })],
  pb: [pb("p1", "bedrooms", "2"), pb("p2", "bedrooms", "2"), pb("p3", "bedrooms", "3"), pb("p4", "block_raw", "S1.02")],
};

/** Mọi thứ bộ ghi để lại, bỏ mã dòng (dãy số không lùi theo điểm lưu) và giờ đồng hồ. */
async function chup(c) {
  const hoi = async (q) => (await c.query(q, [SRC])).rows;
  const boIds = (o) => JSON.parse(JSON.stringify(o, (k, v) => (k === "ids" || k === "contact_id" ? undefined : v)));
  return boIds({
    tin: await hoi("SELECT to_jsonb(r) AS r FROM sale_offer_records r WHERE source = $1 ORDER BY offer_id"),
    phatBieu: await hoi(`SELECT subject_key, field, value, method, rule_id, evidence_tier, method_version, retract_reason, retracted_at IS NULL AS song
      FROM field_assertions WHERE subject_key LIKE $1 || ':%' ORDER BY 1, 2, 3, 4, 5, 9, 8`),
    lichSu: await hoi(`SELECT h.resource_record_key, h.field_name, h.previous_value, h.new_value, h.change_type FROM history_transactional h
      JOIN sale_offer_records r ON r.offer_id = h.resource_record_key WHERE r.source = $1 ORDER BY 1, 2, 3, 4, 5`),
    nhatKy: (await c.query("SELECT action, detail FROM ops_audit WHERE actor = 'pl22' ORDER BY id")).rows,
  });
}
const viTri = async (c) => (await c.query("SELECT offer_id, ctid::text AS v FROM sale_offer_records WHERE source = $1 ORDER BY 1", [SRC])).rows;

async function trongGiaoDich(fn) {
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  try {
    await c.query("BEGIN");
    await c.query(`INSERT INTO ops_audit (actor, action, env, detail) SELECT 'test:pl22', 'phat-bieu:cat-chuyen', 'local', '{}'::jsonb
      WHERE NOT EXISTS (SELECT 1 FROM ops_audit WHERE action = 'phat-bieu:cat-chuyen')`);
    return await fn(c);
  } finally {
    await c.query("ROLLBACK").catch(() => {});
    await c.end();
  }
}

/** Dựng nền bằng bộ ghi trọn, rồi một lượt phần đổi để có mốc; dời mốc sao cho chỉ việc xảy ra từ đây mới nằm trong biên. */
async function dungNen(c, { tin: t, pb: p } = NEN, sauNen = async () => {}) {
  await writeOffers(c, SRC, t, { actor: "pl22-nen", assertions: p });
  await sauNen(c);
  const r = await ghiTinPhanDoi(c, SRC, t, { actor: "pl22-nen", assertions: p });
  assert.equal(r.ghi.phan_xu_het, "chưa có mốc", "lượt đầu phải phân xử mọi tin");
  await c.query(`UPDATE cloud_sync_ledger_meta SET v = jsonb_set(v::jsonb, '{moc}', to_jsonb(clock_timestamp() + interval '2 hours'))::text
    WHERE k = 'tst_phan_xu'`);
}

/** Chạy hai bộ ghi từ cùng một điểm; trả bản chụp và số đếm của bộ ghi phần đổi. */
async function soHai(c, { tin: t, pb: p }, ghiMoi = ghiTinPhanDoi) {
  await c.query("SAVEPOINT s");
  await writeOffers(c, SRC, t, { actor: "pl22", assertions: p });
  const cu = await chup(c);
  await c.query("ROLLBACK TO SAVEPOINT s");
  const truoc = await viTri(c);
  const kq = await ghiMoi(c, SRC, t, { actor: "pl22", assertions: p });
  return { cu, moi: await chup(c), kq, truoc, sau: await viTri(c) };
}
const thay = (ds, id, them) => ds.map((o) => (o.offer_id === `pl22_${id}` ? { ...o, ...them } : o));
const ca = (ten, fn) => test(`PL22-V1/${ten}`, { skip: BO }, () => trongGiaoDich(fn));
const bang = (r) => assert.deepEqual(r.moi, r.cu);
const DUNG_YEN = { tin: 0, phat_bieu: 0, phan_xu: 0, phan_xu_het: null };

ca("dung-yen: không gì đổi thì không chạm dòng nào", async (c) => {
  await dungNen(c);
  const r = await soHai(c, NEN);
  bang(r);
  assert.deepEqual(r.kq.ghi, DUNG_YEN);
  assert.deepEqual(r.sau, r.truoc, "dòng tin không được ghi lại");
});

ca("mo-moi: tin mới và phát biểu của nó", async (c) => {
  await dungNen(c);
  const r = await soHai(c, { tin: [...NEN.tin, tin("d", ["p9"])], pb: [...NEN.pb, pb("p9", "bedrooms", "4")] });
  bang(r);
  assert.equal(r.kq.ghi.tin, 1);
  assert.equal(r.kq.ghi.phan_xu, 1);
  assert.equal(r.moi.tin.find((x) => x.r.offer_id === "pl22_d").r.bedrooms, 4);
});

ca("nhap-vao: bài mới nhập vào tin đã có", async (c) => {
  await dungNen(c);
  const r = await soHai(c, { tin: thay(NEN.tin, "b", { post_ids: ["p3", "p8"], n_reposts: 2, last_seen: T1 }), pb: [...NEN.pb, pb("p8", "bedrooms", "3")] });
  bang(r);
  assert.equal(r.kq.ghi.tin, 1);
  assert.deepEqual(r.sau.filter((x, i) => x.v !== r.truoc[i].v).map((x) => x.offer_id), ["pl22_b"], "chỉ tin nhận bài đổi dòng");
});

ca("noi-hai-tin: tin a nhận bài của b, b nghỉ và trỏ sang a", async (c) => {
  await dungNen(c);
  const r = await soHai(c, { tin: thay(NEN.tin, "a", { post_ids: ["p1", "p2", "p3"], n_reposts: 3 }).filter((o) => o.offer_id !== "pl22_b"), pb: NEN.pb });
  bang(r);
  const b = r.moi.tin.find((x) => x.r.offer_id === "pl22_b").r;
  assert.equal(b.superseded_by, "pl22_a");
  assert.ok(b.retired_at);
});

ca("doi-gia: giá đổi, lịch sử giá có dòng mới", async (c) => {
  await dungNen(c);
  const r = await soHai(c, { ...NEN, tin: thay(NEN.tin, "a", { price_vnd: 4_800_000_000 }) });
  bang(r);
  assert.equal(r.kq.ghi.tin, 1);
  assert.ok(r.moi.lichSu.some((h) => h.change_type === "price_change"));
});

ca("doi-phat-bieu: bộ đọc ra số phòng khác, tin không đổi cột nào khác", async (c) => {
  await dungNen(c);
  const r = await soHai(c, { ...NEN, pb: NEN.pb.map((x) => (x.subject_key.endsWith(":p3") ? { ...x, value: "1" } : x)) });
  bang(r);
  assert.equal(r.kq.ghi.tin, 0);
  assert.equal(r.kq.ghi.phan_xu, 1);
  assert.equal(r.moi.tin.find((x) => x.r.offer_id === "pl22_b").r.bedrooms, 1);
});

ca("tin-nghi: tin vắng lượt thì nghỉ", async (c) => {
  await dungNen(c);
  const r = await soHai(c, { tin: NEN.tin.filter((o) => o.offer_id !== "pl22_c"), pb: NEN.pb });
  bang(r);
  assert.ok(r.moi.tin.find((x) => x.r.offer_id === "pl22_c").r.retired_at);
});

ca("tin-song-lai: tin đang nghỉ quay lại", async (c) => {
  await dungNen(c);
  await writeOffers(c, SRC, NEN.tin.filter((o) => o.offer_id !== "pl22_c"), { actor: "pl22-nen", assertions: NEN.pb });
  const r = await soHai(c, NEN);
  bang(r);
  assert.equal(r.kq.ghi.tin, 1);
  assert.equal(r.moi.tin.find((x) => x.r.offer_id === "pl22_c").r.retired_at, null);
});

ca("so-suy-qua-nguoi: tin mang số suy đứng yên; có số riêng thì ghi", async (c) => {
  const suy = `UPDATE sale_offer_records SET seller_phone = '+84900000009', seller_phone_hash = 'h9',
    field_provenance = field_provenance || '{"seller_phone": {"rule_id": "${RULE_QUA_NGUOI}"}}'::jsonb WHERE offer_id = 'pl22_a'`;
  await dungNen(c, NEN, (x) => x.query(suy));
  const truoc = await viTri(c);
  const kq = await ghiTinPhanDoi(c, SRC, NEN.tin, { actor: "pl22", assertions: NEN.pb });
  assert.deepEqual(kq.ghi, DUNG_YEN);
  assert.deepEqual(await viTri(c), truoc);
  bang(await soHai(c, { ...NEN, tin: thay(NEN.tin, "a", { seller_phone: "+84900000002", seller_phone_hash: "h2" }) }));
});

const vung = (c) => c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES
  ('pl22-p', NULL, 'market', 'pl22-p', 'vn'), ('pl22-w1', 'pl22-p', 'submarket', 'pl22-w1', 'vn'), ('pl22-w2', 'pl22-p', 'submarket', 'pl22-w2', 'vn')`);
const KE_THUA = { evidence_tier: "inferred", method: "registry_inherit", rule_id: "pl22-ke-thua" };

ca("phuong-ke-thua: tin mang phường suy từ dự án đứng yên; chữ bài nêu phường khác thì ghi", async (c) => {
  await vung(c);
  const nen = { tin: thay(NEN.tin, "a", { area_id: "pl22-p" }), pb: [...NEN.pb, pb("p1", "area_id", "pl22-w1", KE_THUA)] };
  await dungNen(c, nen);
  const cot = (await c.query("SELECT area_id, field_provenance -> 'area_id' ->> 'goc' AS goc FROM sale_offer_records WHERE offer_id = 'pl22_a'")).rows[0];
  assert.deepEqual(cot, { area_id: "pl22-w1", goc: "pl22-p" }, "nền phải mang phường kế thừa, không thì ca không đo gì");
  const yen = await soHai(c, nen);
  bang(yen);
  assert.deepEqual(yen.kq.ghi, DUNG_YEN);
  assert.deepEqual(yen.sau, yen.truoc);
  const doi = await soHai(c, { ...nen, tin: thay(nen.tin, "a", { area_id: "pl22-w2" }) });
  bang(doi);
  assert.equal(doi.moi.tin.find((x) => x.r.offer_id === "pl22_a").r.area_id, "pl22-w2");
});

ca("rut-boi-nguoi-duyet: người duyệt rút một phát biểu giữa hai lượt", async (c) => {
  const nen = { tin: NEN.tin, pb: [...NEN.pb, pb("p4", "bathrooms", "2")] };
  await dungNen(c, nen);
  await c.query(`UPDATE field_assertions SET retracted_at = clock_timestamp(), retract_reason = 'thu' WHERE subject_key = 'TST:p4' AND field = 'bathrooms'`);
  const r = await soHai(c, NEN);
  bang(r);
  assert.equal(r.kq.ghi.tin, 0);
  assert.equal(r.kq.ghi.phan_xu, 1);
  assert.equal(r.moi.tin.find((x) => x.r.offer_id === "pl22_c").r.bathrooms, null);
});

ca("mat-dau-moc: mốc mất hay hỏng thì phân xử mọi tin", async (c) => {
  await dungNen(c);
  for (const v of [null, "hỏng", "{}", '{"moc":"không phải giờ","van_tay":"x"}']) {
    await c.query("SAVEPOINT m");
    if (v === null) await c.query("DELETE FROM cloud_sync_ledger_meta WHERE k = 'tst_phan_xu'");
    else await c.query("UPDATE cloud_sync_ledger_meta SET v = $1 WHERE k = 'tst_phan_xu'", [v]);
    const r = await soHai(c, NEN);
    bang(r);
    assert.equal(r.kq.ghi.phan_xu_het, "chưa có mốc");
    assert.equal(r.kq.ghi.phan_xu, 3);
    await c.query("ROLLBACK TO SAVEPOINT m");
  }
});

ca("doi-danh-ba: khu vực đổi cấp thì phân xử lại mọi tin dù không bài mới", async (c) => {
  await vung(c);
  const nen = { tin: thay(NEN.tin, "a", { area_id: "pl22-p" }), pb: [...NEN.pb, pb("p1", "area_id", "pl22-w1", KE_THUA)] };
  await dungNen(c, nen);
  await c.query("UPDATE areas SET region_type = 'market' WHERE id = 'pl22-w1'");
  // Phát biểu kế thừa do bước gắn dự án ghi, lượt dựng tin không gửi lại (gửi lại thì trigger 082 từ chối vì khu vực thôi là phường).
  const r = await soHai(c, { tin: nen.tin, pb: NEN.pb });
  bang(r);
  assert.equal(r.kq.ghi.phan_xu_het, "danh bạ hay hàm phân xử đổi");
  assert.equal(r.moi.tin.find((x) => x.r.offer_id === "pl22_a").r.area_id, "pl22-p", "phường kế thừa không còn là phường thì cột về giá trị gốc");
});

ca("chieu-do: bộ ghi bỏ sót một tin đổi giá thì phép so đỏ", async (c) => {
  await dungNen(c);
  const lot = { ...NEN, tin: thay(NEN.tin, "a", { price_vnd: 4_800_000_000 }) };
  const r = await soHai(c, lot, (x, s, t, o) => ghiTinPhanDoi(x, s, thay(t, "a", { price_vnd: 5_000_000_000 }), o));
  assert.throws(() => bang(r), assert.AssertionError);
});

ca("dau-van: sửa tay một tin thì đúng một dấu khác; số suy không làm khác", async (c) => {
  await dungNen(c);
  const truoc = await dauVanTin(c, SRC);
  assert.equal(truoc.size, 3);
  await c.query(`UPDATE sale_offer_records SET seller_phone = '+84900000009', field_provenance = field_provenance || '{"seller_phone": {"rule_id": "${RULE_QUA_NGUOI}"}}'::jsonb
    WHERE offer_id = 'pl22_a'`);
  await c.query("UPDATE sale_offer_records SET price_vnd = 1 WHERE offer_id = 'pl22_b'");
  const sau = await dauVanTin(c, SRC);
  assert.deepEqual([...truoc.keys()].filter((k) => truoc.get(k) !== sau.get(k)), ["pl22_b"]);
});
