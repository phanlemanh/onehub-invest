// gia-tot-toa.test.mjs — CG11 gia-tot-cap-toa (_acceptance/gia-tot-cap-toa), E1–E4: hạng cấp toà/phân khu (424, bảng 147).
// Chạy: cd pipeline && bash ../db/db-thu.sh oneinvest_suite_cg11 --chay node --test --test-concurrency=1 scripts/gia-tot-toa.test.mjs
// Mỗi ca một DB thử trắng dựng từ migration của nhánh (gia-tot-toa-fixture.itest.mjs). Ma trận viết trước, số kỳ vọng tính
// độc lập bằng JS (kyVong), mỗi đột biến phải làm đỏ đúng ca với thông điệp nêu mã tin.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { SQL_424, xepHangGia } from "../xep-hang-gia.mjs";
import { GOC } from "./db-thu-dbv.mjs";
import {
  M, can, canDanhBa, dbCa, donHet, dongDuAn, dongToa, dungMau, kyVong, nut, so, soDongToa, soHangToa, tin, toa,
} from "./gia-tot-toa-fixture.itest.mjs";

before(dungMau);
after(donHet);

const chay = async (c, o = {}) => {
  const log = [];
  const kq = await xepHangGia(c, { log: (s) => log.push(s), ...o });
  return { kq, log };
};
const doi = (tu, den) => {
  assert.ok(SQL_424.includes(tu), `đột biến không tìm thấy chuỗi: ${tu}`);
  return SQL_424.split(tu).join(den);
};

// ---------- AC-1 + AC-3: một toà đủ căn ----------
const GIA_2PN = [47.6, 48, 49.5, 50, 50, 50.5, 51, 52, 53, 54];   // 2PN: 10 căn (căn thứ ba có hai tin)
const GIA_1PN = [45, 60];                                         // 1PN: 2 căn → lùi cả nhóm toà
const THUE_M2 = [0.2, 0.21, 0.22, 0.23, 0.24, 0.25, 0.26, 0.27, 0.28, 0.3];  // thuê 2PN có m² (tr/m²)
const THUE_THANG_THIEU = 14 * M;                                  // thuê 2PN thiếu m²
const GIA_TOA_KHAC = [70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81]; // toà khác cùng dự án (đột biến nhóm theo dự án)

async function dungToaDu(c) {
  const pj = await nut(c, { loai: "project" });
  const pk = await nut(c, { loai: "subzone", cha: pj });
  const t = await toa(c, pk);
  const t2 = await toa(c, pj);
  for (const [i, v] of GIA_2PN.entries()) {
    if (i === 2) {
      await tin(c, { id: "t2pn-2a", toa: t, m2: 70, perm2: (v + 3) * M, pn: 2 });
      await tin(c, { id: "t2pn-2b", toa: t, m2: 70, perm2: v * M, pn: 2 });
      await can(c, ["t2pn-2a", "t2pn-2b"]);
    } else await tin(c, { id: `t2pn-${i}`, toa: t, m2: 70, perm2: v * M, pn: 2 });
  }
  for (const [i, v] of GIA_1PN.entries()) await tin(c, { id: `t1pn-${i}`, toa: t, m2: 50, perm2: v * M, pn: 1 });
  for (const [i, v] of THUE_M2.entries()) await tin(c, { id: `tthue-${i}`, kind: "rent_lt", toa: t, m2: 70, perm2: v * M, pn: 2, gia: Math.round(70 * v * M) });
  await tin(c, { id: "tthue-thieu", kind: "rent_lt", toa: t, pn: 2, gia: THUE_THANG_THIEU });
  for (const i of [0, 1]) await tin(c, { id: `tthue1pn-${i}`, kind: "rent_lt", toa: t, pn: 1, gia: (9 + i) * M });
  for (const [i, v] of GIA_TOA_KHAC.entries()) await tin(c, { id: `tkhac-${i}`, toa: t2, m2: 70, perm2: v * M, pn: 2 });
  return { pj, pk, t, t2 };
}

function loiAC1(d, t) {
  const loi = [];
  const kv2 = kyVong(GIA_2PN.map((v) => v * M));
  for (const [i, v] of GIA_2PN.entries()) {
    for (const id of i === 2 ? ["t2pn-2a", "t2pn-2b"] : [`t2pn-${i}`]) {
      const r = d[id];
      loi.push(...soHangToa(r, kv2, v * M, id));
      if (r && (r.cap !== "toa" || r.nut !== t.bk || so(r.pn_nhom) !== 2 || r.pn_lui)) loi.push(`${id}: cap/nut/pn=${r.cap}/${r.nut}/${r.pn_nhom}/${r.pn_lui}`);
    }
  }
  const kvAll = kyVong([...GIA_2PN, ...GIA_1PN].map((v) => v * M));
  for (const [i, v] of GIA_1PN.entries()) {
    const id = `t1pn-${i}`, r = d[id];
    loi.push(...soHangToa(r, kvAll, v * M, id));
    if (r && (r.pn_nhom != null || !r.pn_lui)) loi.push(`${id}: pn_nhom=${r.pn_nhom} pn_lui=${r.pn_lui}`);
  }
  const kvThue = kyVong(THUE_M2.map((v) => v * M));
  for (const [i, v] of THUE_M2.entries()) loi.push(...soHangToa(d[`tthue-${i}`], kvThue, v * M, `tthue-${i}`));
  const thang = [...THUE_M2.map((v) => Math.round(70 * v * M)), THUE_THANG_THIEU];
  const kvThang = kyVong(thang);
  const rt = d["tthue-thieu"];
  loi.push(...soHangToa(rt, kvThang, THUE_THANG_THIEU, "tthue-thieu"));
  if (rt && (rt.thuoc !== "gia-thang-pn" || so(rt.pn_nhom) !== 2)) loi.push(`tthue-thieu: thuoc=${rt.thuoc} pn_nhom=${rt.pn_nhom}`);
  return loi;
}

test("CG11-AC-1 toà đủ 10 căn: số theo phiếu căn, nhãn ≤ p20 ∧ ≥ 5%, chia/lùi PN, thuê thiếu m² so giá tháng × PN; bốn đột biến đỏ", async () => {
  const c = await dbCa();
  const { t } = await dungToaDu(c);
  await chay(c);
  const d = await dongToa(c);
  assert.deepEqual(loiAC1(d, t), [], "đối chứng dương phải xanh");
  assert.equal(d["t2pn-0"].nhan, "gia-tot", "47,6 tr/m² ≤ p20 và dưới trung vị 5,3%");
  assert.equal(d["t2pn-1"].nhan, null, "48 tr/m² ≤ p20 nhưng dưới trung vị 4,5% → không nhãn");
  const dotBien = {
    "bỏ điều kiện 5%": doi(") >= 5 THEN 'gia-tot'", ") >= -100 THEN 'gia-tot'"),
    "nhóm theo dự án thay toà": doi("|| bk ||", "|| 'mot-nhom' ||"),
    "mỗi tin một phiếu": doi("coalesce((SELECT 'p:' || min(po.property_id) FROM property_offers po WHERE po.offer_id = t.offer_id),\n                  'o:' || t.offer_id)", "'o:' || t.offer_id"),
    "bỏ PN khỏi nhóm giá tháng": doi("'tth|' || bk || '|' || property_type || '|' || bedrooms, phieu", "'tth|' || bk || '|' || property_type, phieu")
      .split("'tth|' || l.bk || '|' || l.property_type || '|' || l.bedrooms").join("'tth|' || l.bk || '|' || l.property_type"),
  };
  for (const [ten, sql424] of Object.entries(dotBien)) {
    await chay(c, { sql424 });
    const loi = loiAC1(await dongToa(c), t);
    assert.ok(loi.length > 0, `đột biến «${ten}» phải đỏ`);
    assert.match(loi.join("\n"), /^t(2pn|1pn|thue)/m, `đột biến «${ten}»: thông điệp nêu mã tin`);
  }
});

test("CG11-AC-3 tầng: danh bạ, tin số, tin chữ, '05', '0', '100'; tầng không chia nhóm (đột biến đỏ)", async () => {
  const c = await dbCa();
  const { t } = await dungToaDu(c);
  const sub = await canDanhBa(c, t.bk, 12);
  await tin(c, { id: "tang-db", toa: t, m2: 70, perm2: 51 * M, pn: 2, canSub: sub });
  const tho = { "tang-15": "15", "tang-chu": "tầng trung", "tang-05": "05", "tang-0": "0", "tang-100": "100" };
  for (const [id, f] of Object.entries(tho)) await tin(c, { id, toa: t, m2: 70, perm2: 51 * M, pn: 2, floorRaw: f });
  await chay(c);
  const d = await dongToa(c);
  const ky = { "tang-db": [12, "danh-ba"], "tang-15": [15, "tin"], "tang-chu": [null, null], "tang-05": [5, "tin"], "tang-0": [0, "tin"], "tang-100": [null, null] };
  for (const [id, [tg, ng]] of Object.entries(ky)) {
    assert.equal(d[id]?.tang == null ? null : so(d[id].tang), tg, `${id}: tang`);
    assert.equal(d[id]?.tang_nguon ?? null, ng, `${id}: tang_nguon`);
  }
  const kv = kyVong([...GIA_2PN, 51, 51, 51, 51, 51, 51].map((v) => v * M));
  const loiTang = (dd) => Object.keys(ky).flatMap((id) => soDongToa(dd[id], kv, id));
  assert.deepEqual(loiTang(d), [], "đối chứng dương: tầng không đổi n, trung_vi");
  await chay(c, { sql424: doi("'tpn|' || bk || '|' || property_type || '|' || kind || '|' || bedrooms, phieu", "'tpn|' || bk || '|' || property_type || '|' || kind || '|' || bedrooms || coalesce((SELECT floor_raw FROM sale_offers x WHERE x.offer_id = vt.oid), ''), phieu")
    .replace("SELECT DISTINCT ON (phieu, bk, property_type, kind) phieu, bk,", "SELECT DISTINCT ON (phieu, bk, property_type, kind) offer_id AS oid, phieu, bk,") });
  const loi = loiTang(await dongToa(c));
  assert.ok(loi.length > 0, "tầng không chia nhóm: đột biến chia nhóm theo tầng phải đỏ");
});

// ---------- AC-2: ma trận lùi cấp ----------
test("CG11-AC-2 ma trận lùi: toà <10 + phân khu ≥10; cả hai <10; vùng subzone; vùng building; toà dưới dự án; xung_dot; không offer_building; thiếu loại; bán thiếu m²", async () => {
  const c = await dbCa();
  const pj = await nut(c, { loai: "project" });
  const k2 = await nut(c, { loai: "subzone", cha: pj });
  const k3 = await nut(c, { loai: "subzone", cha: pj });
  const k4 = await nut(c, { loai: "subzone", cha: pj });
  const k5 = await nut(c, { loai: "subzone", cha: k4 });           // phân khu lồng: gần nhất là k5
  const nBld = await nut(c, { loai: "building", cha: k4 });        // nút building không có dòng buildings
  const nBld5 = await nut(c, { loai: "building", cha: k5 });
  const A = await toa(c, k2), B = await toa(c, k2), C = await toa(c, k3), D = await toa(c, pj), E = await toa(c, pj);
  const gA = Array.from({ length: 12 }, (_, i) => 40 + i), gB = [41.5, 44.5, 47.5, 50.5];
  for (const [i, v] of gA.entries()) await tin(c, { id: `A-${i}`, toa: A, m2: 70, perm2: v * M });
  for (const [i, v] of gB.entries()) await tin(c, { id: `B-${i}`, toa: B, m2: 70, perm2: v * M });
  for (const i of [0, 1, 2]) await tin(c, { id: `C-${i}`, toa: C, m2: 70, perm2: (60 + i) * M });
  const gK4 = Array.from({ length: 10 }, (_, i) => 30 + i);
  for (const [i, v] of gK4.entries()) await tin(c, { id: `V-${i}`, vung: k4, m2: 70, perm2: v * M });
  await tin(c, { id: "V-bld", vung: nBld, m2: 70, perm2: 35.5 * M });
  await tin(c, { id: "V-bld5", vung: nBld5, m2: 70, perm2: 36.5 * M });
  for (const i of [0, 1, 2]) await tin(c, { id: `D-${i}`, toa: D, m2: 70, perm2: (80 + i) * M });
  for (let i = 0; i < 10; i++) await tin(c, { id: `E-${i}`, toa: E, m2: 70, perm2: (90 + i) * M });
  await tin(c, { id: "X-xd", xungDot: [A, E], m2: 70, perm2: 45 * M });
  await tin(c, { id: "X-khong", m2: 70, perm2: 45 * M });
  await tin(c, { id: "X-loai", toa: A, loai: null, m2: 70, perm2: 45 * M });
  await tin(c, { id: "X-m2", toa: A, gia: 3000 * M });
  await chay(c);

  const kiem = async (dotBien) => {
    const d = await dongToa(c);
    const loi = [];
    const ky = (id, cap, nutKy, lyDo, n) => {
      const r = d[id];
      if (cap === "khong") { if (r) loi.push(`${id}: không được có dòng (có cap=${r.cap})`); return; }
      if (!r) { loi.push(`${id}: không có dòng`); return; }
      if ((r.cap ?? null) !== cap) loi.push(`${id}: cap=${r.cap} ≠ ${cap}`);
      if (nutKy !== undefined && (r.nut ?? null) !== nutKy) loi.push(`${id}: nut=${r.nut} ≠ ${nutKy}`);
      if ((r.ly_do ?? null) !== lyDo) loi.push(`${id}: ly_do=${r.ly_do} ≠ ${lyDo}`);
      if (n !== undefined && so(r.n) !== n) loi.push(`${id}: n=${r.n} ≠ ${n}`);
    };
    ky("A-0", "toa", A.bk, null, 12);
    ky("B-0", "phan_khu", String(k2), "toa-duoi-10", 16);
    ky("C-0", null, null, "toa-pk-duoi-10");
    ky("V-0", "phan_khu", String(k4), null, 11);
    ky("V-bld", "phan_khu", String(k4), null, 11);
    ky("V-bld5", null, null, "toa-pk-duoi-10");
    ky("D-0", null, null, "toa-pk-duoi-10");
    ky("E-0", "toa", E.bk, null, 10);
    for (const id of ["X-xd", "X-khong", "X-loai", "X-m2"]) ky(id, "khong");
    const kvK2 = kyVong([...gA, ...gB].map((v) => v * M));
    loi.push(...soHangToa(d["B-0"], kvK2, gB[0] * M, "B-0"));
    if (!dotBien) assert.deepEqual(loi, [], "đối chứng dương: ma trận AC-2 phải xanh");
    return loi;
  };
  await kiem(false);
  await chay(c, { sql424: doi("FROM hl WHERE thuoc = 'gia-m2' AND pk IS NOT NULL",
    "FROM hl WHERE thuoc = 'gia-m2' AND pk IS NOT NULL AND (bk IS NULL OR bk NOT IN (SELECT bk FROM vt GROUP BY bk HAVING count(*) >= 10))") });
  const loi = await kiem(true);
  assert.ok(loi.some((l) => l.startsWith("B-0")), "đột biến «chỉ gom tin lùi vào nhóm phân khu» phải đỏ ở B-0");
});

// ---------- AC-4: môi trường ----------
test("CG11-AC-4 môi trường: không view, chưa 147, lược đồ khác; offer_price_rank không đổi; chạy lại giống hệt; tin rời toà; lỗi giữa chừng giữ cũ; 147 hai lần", async () => {
  const c1 = await dbCa({ boView: true });
  await dungToaDuVung(c1);
  const r1 = await chay(c1);
  assert.equal(r1.log.filter((s) => s.includes("chưa có offer_building — bỏ hạng cấp toà")).length, 1);
  assert.equal(r1.kq.toa, null);

  const c2 = await dbCa({ bo147: true });
  await dungToaDu(c2);
  const r2 = await chay(c2);
  assert.equal(r2.log.filter((s) => s.includes("chưa áp 147 — bỏ hạng cấp toà")).length, 1);

  const c3 = await dbCa({ luocDo: "cg11_khac" });
  await dungToaDu(c3);
  const r3 = await chay(c3);
  assert.ok(r3.kq.toa > 0, "view offer_building ở lược đồ khác trong search_path phải được dò thấy");
  const r3b = await chay(c3, { tenViewToa: "public.offer_building" });
  assert.equal(r3b.kq.toa, null, "đột biến dò public.offer_building: lược đồ khác bị bỏ sót");

  const c = await dbCa();
  const { t } = await dungToaDu(c);
  await chay(c, { tenViewToa: "khong_co_view_nay" });
  const truoc = await dongDuAn(c);
  await chay(c);
  assert.deepEqual(await dongDuAn(c), truoc, "offer_price_rank giống hệt khi có và không có bước 424");
  const bo = (rows) => Object.fromEntries(Object.entries(rows).map(([k, { computed_at: _a, run_id: _b, ...r }]) => [k, r]));
  const lan1 = bo(await dongToa(c));
  await chay(c);
  assert.deepEqual(bo(await dongToa(c)), lan1, "chạy lần hai giống hệt");
  assert.equal(lan1["t2pn-0"].cap, "toa");
  await c.query(`UPDATE field_assertions SET retracted_at = now(), retract_reason = 'cg11-thu-roi-toa' WHERE subject_key = 'S03:t2pn-0-b0'`);
  await chay(c);
  assert.equal((await dongToa(c))["t2pn-0"], undefined, "tin rời toà: dòng cũ không còn");
  const truocLoi = await dongToa(c), opr = await dongDuAn(c);
  await assert.rejects(chay(c, { sql424: "SELECT 1/0" }));
  assert.deepEqual(Object.keys(await dongToa(c)).sort(), Object.keys(truocLoi).sort(), "lỗi sau DELETE 424: bảng toà giữ dòng cũ");
  assert.deepEqual(await dongDuAn(c), opr, "lỗi sau DELETE 424: offer_price_rank giữ dòng cũ");
  const mig = readFileSync(join(GOC, "db/migrations/147_offer_price_rank_toa.sql"), "utf8");
  await c.query(mig);
  await c.query(mig);
  void t;
});

/** Dữ liệu cho DB không có view offer_building: chỉ tin, không phát biểu toà (view vắng thì phát biểu vô nghĩa). */
async function dungToaDuVung(c) {
  for (let i = 0; i < 12; i++) await tin(c, { id: `nv-${i}`, m2: 70, perm2: (40 + i) * M });
}
