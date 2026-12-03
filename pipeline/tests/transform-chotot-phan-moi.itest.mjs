// PL38 AC-1…AC-5 — lượt nhỏ S06. CHỈ chạy trong cụm dùng một lần:
//   bash db/db-thu.sh oneinvest_suite_pl38 --chay-trong node --test --test-concurrency=1 pipeline/tests/transform-chotot-phan-moi.itest.mjs
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { mintOfferId } from "../lib/offer-key.mjs";
import * as T from "../transform-chotot.mjs";
import { banSao, chup, donBo, gieoNen, im, tin, TEN_NGUON_GIA, TRONG_CUM, xoaDb } from "./pl38-gieo.mjs";

let c;
after(() => donBo(c));
const t = (ten, fn) => test(ten, { skip: !TRONG_CUM && "chỉ chạy dưới --chay-trong", timeout: 300_000 }, fn);
test("PL38 rào xoá DB thử: tên lạ hay DB không do bộ này tạo thì ném, không gửi câu nào", async () => {
  const gui = [];
  const sys = { query: async (q) => { gui.push(q); } };
  for (const ten of ["oneinvest", "oneinvest_may_thu", "postgres", "oneinvest_suite_pl38", "oneinvest_suite_pl380_1", "xoneinvest_suite_pl38_1",
    "oneinvest_suite_pl38_1; DROP DATABASE oneinvest", "oneinvest_suite_pl38_1\n", "", undefined])
    await assert.rejects(xoaDb(sys, ten, new Set([ten])), /sai khuôn tên/, `phải từ chối «${ten}»`);
  await assert.rejects(xoaDb(sys, "oneinvest_suite_pl38_1_1", new Set()), /bộ này không tạo/);
  assert.deepEqual(gui, []);
  await xoaDb(sys, "oneinvest_suite_pl38_1_1", new Set(["oneinvest_suite_pl38_1_1"]));
  assert.deepEqual(gui, ["DROP DATABASE IF EXISTS oneinvest_suite_pl38_1_1 WITH (FORCE)"], "đối chứng: tên hợp lệ thì xoá");
});
test("PL38 chạy trong cụm dùng một lần", () => assert.ok(TRONG_CUM));

const offer = (id) => mintOfferId("S06", String(id));
const SO = (n) => `+8490000000${n}`;
const nho = (M = T) => im(() => M.chayLuotNho(c));
const dayDu = () => im(() => T.runTransformChotot(c));

// ── AC-1 ──
const CA1 = { moiBan: 1, moiThue: 2, daCo: 3, doiGia: 4, thieuGia: 5, thieuM2: 6, loaiKhac: 7 };
async function gieo1() {
  c = await gieoNen(c);
  await tin(c, 3); await tin(c, 4);
  await dayDu();
  await tin(c, 4, { gia: 9_999_000 });
  await tin(c, 1, { loai: "s", gia: 3_000_000_000 }); await tin(c, 2);
  await tin(c, 5, { gia: 0 }); await tin(c, 6, { m2: 0 }); await tin(c, 7, { loai: "k" });
}
async function kiem1(M = T) {
  const truoc = await chup(c);
  await nho(M);
  const sau = await chup(c);
  for (const [ca, id] of Object.entries(CA1)) {
    if (id <= 2) assert.ok(sau.tin[offer(id)], `PL38-AC-1/${ca} phải được ghi`);
    else assert.deepEqual(sau.tin[offer(id)], truoc.tin[offer(id)], `PL38-AC-1/${ca} phải giữ nguyên`);
  }
}
t("PL38-AC-1 đúng hai ca mới được ghi", async () => { await gieo1(); await kiem1(); });
t("PL38-AC-1 đỏ: bản sao bỏ điều kiện giá", async () => {
  await gieo1();
  const M = await banSao("transform-chotot.mjs", [["WHERE price > 0 AND size_m2 > 0${listIds", "WHERE size_m2 > 0${listIds"], ["WHERE s.price > 0 AND s.size_m2 > 0 AND", "WHERE s.size_m2 > 0 AND"]]);
  await assert.rejects(kiem1(M), /PL38-AC-1\/thieuGia/);
});
t("PL38-AC-1 đỏ: bản sao bỏ vế chưa có bản ghi", async () => {
  await gieo1();
  const M = await banSao("transform-chotot.mjs", [["AND NOT EXISTS (SELECT 1 FROM sale_offer_records r WHERE r.source = 'S06' AND r.originating_system_key = s.list_id::text)", ""]]);
  await assert.rejects(kiem1(M), /PL38-AC-1\/doiGia/);
});

// ── AC-2, AC-3 ──
const MOI = { phuong: 101, khongPhuong: 102, vungLa: 103, duongCoSo: 104, duongTrong: 105, tenNguon: 106, coSo: 107, anSo: 108,
  ghep: 109, haiSo: 110, khongTk: 111 };
const CU = { nguoiGhep: 201, haiSoCu: 202, ngoai: 203, soCu: 204, ngoaiDoiSo: 205, ngoaiGhep: 206 };
const NGOAI = Object.values(CU); // sáu tin ngoài tập; 203, 205, 206 khác tài khoản với mọi tin mới
const KHAC_TK = [CU.ngoai, CU.ngoaiDoiSo, CU.ngoaiGhep];
async function gieo2() {
  c = await gieoNen(c);
  // nền: tin cũ đi qua lượt đầy đủ
  await tin(c, CU.nguoiGhep, { tk: "A", so: SO(1) });
  await tin(c, CU.haiSoCu, { tk: "B" });
  await tin(c, 204, { tk: "B", so: SO(2) });
  await tin(c, CU.ngoai, { tk: "Z", duong: "Đường Sạch" });
  await tin(c, CU.ngoaiDoiSo, { tk: "Y" });
  await tin(c, CU.ngoaiGhep, { tk: "Y" });
  await dayDu();
  // sau lượt nền, tin 205 có số: lượt gán số cả bảng sẽ ghi cho 205 (trực tiếp) và 206 (ghép); lượt nhỏ phải để yên cả hai
  await tin(c, CU.ngoaiDoiSo, { tk: "Y", so: SO(8) });
  // tin ngoài tập mang thứ lượt đầy đủ sẽ sửa mà lượt nhỏ phải để yên
  await c.query(`INSERT INTO field_assertions (subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at)
    SELECT 'S06:' || k, x.f, x.v, 'observed', 'legacy', 'thử', 'thử', '{}', now() FROM unnest($1::text[]) k,
      (VALUES ('street_raw', 'Đường 0900 000 009'), ('block_raw', $2)) x(f, v)`, [NGOAI.map(String), `Toà ${TEN_NGUON_GIA}`]);
  // tin mới
  await tin(c, MOI.phuong);
  await tin(c, MOI.khongPhuong, { phuong: "Phường Không Có" });
  await tin(c, MOI.vungLa, { vung: "vn-vung-la" });
  await tin(c, MOI.duongCoSo, { duong: "Hẻm 0900 000 003" });
  await tin(c, MOI.duongTrong);
  await c.query(`INSERT INTO field_assertions (subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at)
    VALUES ('S06:${MOI.duongTrong}', 'street_raw', 'Đường Cũ', 'fact', 'source_field', 'transform-chotot@045', 'payload.street_name', '{}', now()),
           ('S06:${MOI.duongCoSo}', 'street_raw', 'Đường 0900.000.004', 'observed', 'legacy', 'thử', 'thử', '{}', now())`);
  await tin(c, MOI.tenNguon, { payload: { block: `Toà ${TEN_NGUON_GIA}` } });
  await tin(c, MOI.coSo, { so: SO(5) });
  await tin(c, MOI.anSo, { tk: "A", an: true });
  await tin(c, MOI.ghep, { tk: "A" });
  await tin(c, MOI.haiSo, { tk: "B", so: SO(6) });
  await tin(c, MOI.khongTk, { tk: null, so: SO(7) });
}
const moiIds = Object.values(MOI).map(offer);
const subMoi = new Set(Object.values(MOI).map((i) => `S06:${i}`));

/** So lượt nhỏ với lượt đầy đủ trên cùng nền; trả hai ảnh. */
async function haiNhanh(M = T) {
  await gieo2();
  await c.query("BEGIN");
  try {
    const truoc = await chup(c);
    await c.query("SAVEPOINT nen");
    const ids = await M.chonTinMoi(c);
    await im(() => M.runTransformChotot(c, { listIds: ids }));
    const a = await chup(c);
    await c.query("ROLLBACK TO SAVEPOINT nen");
    await im(() => T.runTransformChotot(c));
    const b = await chup(c);
    return { truoc, a, b };
  } finally {
    await c.query("ROLLBACK");
  }
}
function soSanh({ a, b }) {
  for (const [ca, id] of Object.entries(MOI)) assert.deepEqual(a.tin[offer(id)], b.tin[offer(id)], `PL38-AC-2/${ca} tin lệch`);
  const loc = (x) => x.phatBieu.filter((p) => subMoi.has(p.subject_key));
  assert.deepEqual(loc(a), loc(b), "PL38-AC-2 phát biểu lệch");
}
t("PL38-AC-2 lượt nhỏ bằng lượt đầy đủ từng cột", async () => {
  const k = await haiNhanh();
  assert.ok(k.a.soCot > 10 && moiIds.length === 11, `so ${k.a.soCot} cột × ${moiIds.length} tin`);
  for (const id of moiIds) assert.ok(k.b.tin[id], "lượt đầy đủ phải có tin này");
  assert.equal(k.b.tin[offer(MOI.ghep)].seller_phone, SO(1), "nền: tin ghép phải có số");
  assert.equal(k.b.tin[offer(MOI.khongTk)].seller_phone, SO(7), "nền: tin không mã tài khoản phải có số riêng");
  soSanh(k);
  console.log(`PL38-AC-2: so ${k.a.soCot} cột × ${moiIds.length} tin`);
});
t("PL38-AC-3 tin ngoài tập giữ nguyên, trừ số của tin cùng tài khoản", async () => {
  const { truoc, a, b } = await haiNhanh();
  kiem3({ truoc, a, b });
  assert.ok(truoc.tin[offer(CU.haiSoCu)].seller_phone && !a.tin[offer(CU.haiSoCu)].seller_phone, "nền: số ghép phải bị rút khi tài khoản có số thứ hai");
});
const pbCua = (x, id) => x.phatBieu.filter((p) => p.subject_key === `S06:${id}`);
function kiem3({ truoc, a, b }) {
  assert.equal(NGOAI.length, 6);
  for (const id of NGOAI) {
    const [t0, ta, tb] = [truoc, a, b].map((x) => x.tin[offer(id)]);
    assert.ok(t0 && ta && tb);
    const bo = ({ seller_phone: _p, seller_phone_hash: _h, field_provenance: { seller_phone: _s, ...fp }, ...o }) => ({ ...o, fp });
    assert.ok(pbCua(truoc, id).length > 2, "nền: tin ngoài tập phải có phát biểu");
    assert.deepEqual(pbCua(a, id), pbCua(truoc, id), `PL38-AC-3 phát biểu của tin ${id} bị đổi`);
    assert.deepEqual(bo(ta), bo(t0), `PL38-AC-3 tin ${id} đổi ngoài số người bán`);
    const so = (o) => [o.seller_phone, o.seller_phone_hash, o.field_provenance.seller_phone];
    if (KHAC_TK.includes(id)) assert.deepEqual(so(ta), so(t0), `PL38-AC-3 số của tin khác tài khoản ${id} bị đổi`);
    else assert.deepEqual(so(ta), so(tb), `PL38-AC-3 số của tin ${id} khác lượt đầy đủ`);
    assert.notDeepEqual(pbCua(b, id), pbCua(truoc, id), `đối chứng: lượt đầy đủ phải rút phát biểu bẩn của tin ${id}`);
  }
  for (const id of KHAC_TK) assert.deepEqual(a.tin[offer(id)], truoc.tin[offer(id)], `PL38-AC-3 tin khác tài khoản ${id} bị đổi`);
  for (const id of [CU.ngoaiDoiSo, CU.ngoaiGhep]) assert.deepEqual([truoc, b].map((x) => x.tin[offer(id)].seller_phone), [null, SO(8)], "đối chứng: lượt đầy đủ phải ghi số cho tin này");
}
t("PL38-AC-3 đỏ: bản sao gán số cho cả bảng", async () => {
  const M = await banSao("transform-chotot.mjs", [["await ganSdtS06(client, { listIds });", "await ganSdtS06(client);"]]);
  await assert.rejects(async () => kiem3(await haiNhanh(M)), /PL38-AC-3 số của tin khác tài khoản 205 bị đổi/);
});
const DO = {
  "bỏ gán số": ["transform-chotot.mjs", [["await ganSdtS06(client, { listIds });", "listIds ? { bo_qua: 'x' } : await ganSdtS06(client);"]]],
  "rút đường cả bảng": ["transform-chotot.mjs", [["rutDuongCoSoGoc(cl, { subjects })", "rutDuongCoSoGoc(cl)"]]],
};
t("PL38-AC-2 đỏ: bản sao bỏ bước gán số", async () => {
  const M = await banSao(...DO["bỏ gán số"]);
  await assert.rejects(async () => soSanh(await haiNhanh(M)), /PL38-AC-2\//);
});
for (const [ten, thay] of [
  ["rút đường cả bảng", DO["rút đường cả bảng"][1]],
  ["rút tên nguồn cả bảng", [["docPhatBieuTenNguonS06(client, tenNguon, { subjects });", "docPhatBieuTenNguonS06(client, tenNguon);"]]],
  ["rút đường chỉ ở một tin cùng tài khoản", [["rutDuongCoSoGoc(cl, { subjects })", "rutDuongCoSoGoc(cl, { subjects: subjects && [...subjects, 'S06:204'] })"]]],
]) t(`PL38-AC-3 đỏ: bản sao ${ten}`, async () => {
  const M = await banSao("transform-chotot.mjs", thay);
  await assert.rejects(async () => kiem3(await haiNhanh(M)), /PL38-AC-3 phát biểu của tin/);
});
for (const [ten, cu, moi] of [
  ["chỉ gán số trong tin của tập", "OR nullif(btrim(s.payload ->> 'account_id'), '') IN (", "OR false AND nullif(btrim(s.payload ->> 'account_id'), '') IN ("],
  ["chỉ lọc theo tài khoản", "WHERE s.list_id = ANY($2::bigint[])\n              OR", "WHERE"],
]) t(`PL38-AC-2 đỏ: bản sao ${ten}`, async () => {
  const G = await banSao("gan-sdt-s06.mjs", [[cu, moi]]);
  const M = { chonTinMoi: T.chonTinMoi, runTransformChotot: async (cl, o) => {
    // thân thật không gán số, rồi gán bằng bản sao đột biến
    const S = await banSao(...DO["bỏ gán số"]);
    await S.runTransformChotot(cl, o);
    await G.ganSdtS06(cl, { listIds: o.listIds });
  } };
  await assert.rejects(async () => soSanhVaCu(await haiNhanh(M)), /PL38-AC-[23]/);
});
function soSanhVaCu(k) {
  soSanh(k);
  for (const id of [CU.haiSoCu]) assert.deepEqual(k.a.tin[offer(id)].seller_phone, k.b.tin[offer(id)].seller_phone, "PL38-AC-3 số tin cũ lệch");
}

// ── AC-4 ──
/** Dấu mọi dòng của hai bảng, kể cả phát biểu đã rút: khoá + xmin. Bất cứ lần ghi nào, kể cả ghi lại y hệt, đều đổi dấu. */
const dau = async () => Promise.all([["sale_offer_records", "offer_id"], ["field_assertions", "id"]].map(async ([b, k]) =>
  (await c.query(`SELECT count(*)::int n, md5(string_agg(${k}::text || ':' || xmin::text, ',' ORDER BY ${k})) m FROM ${b}`)).rows[0]));
async function kiem4(M = T) {
  const truoc = [await dau(), await chup(c)];
  const b = await nho(M);
  assert.deepEqual((await dau()), truoc[0], "PL38-AC-4 có dòng bị ghi");
  assert.deepEqual(await chup(c), truoc[1], "PL38-AC-4 nội dung đổi");
  assert.deepEqual([b.kq.ket, b.kq.tin], ["trong", 0]);
  assert.ok(b.log.some((l) => /0 tin/.test(l)), b.log.join("\n"));
}
t("PL38-AC-4 chạy lại không ghi dòng nào ở cả hai bảng", async () => {
  await gieo1();
  assert.equal((await nho()).kq.ket, "xong");
  for (const x of await dau()) assert.ok(x.n > 0);
  await kiem4();
});
t("PL38-AC-4 đỏ: bản sao lấy cả tin đã có thì ghi lại", async () => {
  await gieo1(); await nho();
  const M = await banSao("transform-chotot.mjs", [["AND NOT EXISTS (SELECT 1 FROM sale_offer_records r WHERE r.source = 'S06' AND r.originating_system_key = s.list_id::text)", ""]]);
  await assert.rejects(kiem4(M), /PL38-AC-4 có dòng bị ghi/);
});
t("PL38-AC-4 đỏ: rút một phát biểu rồi ghi lại y hệt thì dấu phải đổi, dù nội dung sống không đổi", async () => {
  await gieo1(); await nho();
  const M = { chayLuotNho: async (cl, o) => {
    await cl.query(`WITH r AS (SELECT id FROM field_assertions WHERE retracted_at IS NULL ORDER BY id LIMIT 1)
      UPDATE field_assertions f SET retracted_at = clock_timestamp(), retract_reason = 'thử' FROM r WHERE f.id = r.id`);
    await cl.query(`INSERT INTO field_assertions (subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at)
      SELECT subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at FROM field_assertions WHERE retract_reason = 'thử'`);
    return T.chayLuotNho(cl, o);
  } };
  const noi = await chup(c);
  await assert.rejects(kiem4(M), /PL38-AC-4 có dòng bị ghi/);
  assert.deepEqual(await chup(c), noi, "đối chứng: riêng nội dung sống không thấy được lần ghi này");
});

// ── AC-5 ──
/** 2.001 tin: khoá càng lớn càng cũ, trừ một tin khoá giữa là mới nhất. Vậy «cũ nhất» khác cả «khoá nhỏ nhất» lẫn «khoá lớn nhất». */
const MOI_NHAT = 11_000;
async function gieo5() {
  c = await gieoNen(c);
  await c.query("BEGIN");
  for (let i = 0; i < 2001; i++) {
    const id = 10_000 + i;
    await tin(c, id, { tk: null, luc: new Date(Date.UTC(2026, 10, 1) + (id === MOI_NHAT ? 5000 : 2001 - i) * 60_000).toISOString() });
  }
  await c.query("COMMIT");
}
const daGhi = async () => (await c.query("SELECT originating_system_key::int k FROM sale_offer_records ORDER BY 1")).rows.map((r) => r.k);
async function kiem5(M = T) {
  assert.equal((await nho(M)).kq.tin, 2000, "PL38-AC-5 lượt một");
  assert.deepEqual(await daGhi(), Array.from({ length: 2001 }, (_, i) => 10_000 + i).filter((k) => k !== MOI_NHAT), "PL38-AC-5 phải là đúng 2.000 tin cũ nhất");
  assert.equal((await nho(M)).kq.tin, 1, "PL38-AC-5 lượt hai");
  assert.equal((await daGhi()).length, 2001);
  assert.equal((await nho(M)).kq.ket, "trong");
}
t("PL38-AC-5 2.001 tin: đúng 2.000 tin cũ nhất, rồi một tin, rồi không", async () => { await gieo5(); await kiem5(); });
for (const [ten, moi] of [["theo khoá tăng", "ORDER BY s.list_id"], ["theo khoá giảm", "ORDER BY s.list_id DESC"], ["mới nhất trước", "ORDER BY coalesce(s.list_time, s.captured_at) DESC, s.list_id"]])
  t(`PL38-AC-5 đỏ: bản sao chọn ${ten}`, async () => {
    await gieo5();
    const M = await banSao("transform-chotot.mjs", [["ORDER BY coalesce(s.list_time, s.captured_at), s.list_id", moi]]);
    await assert.rejects(kiem5(M), /PL38-AC-5 phải là đúng 2\.000 tin cũ nhất/);
  });
