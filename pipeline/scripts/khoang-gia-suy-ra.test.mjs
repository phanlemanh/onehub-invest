// khoang-gia-suy-ra.test.mjs — phép đo CG16 khoang-gia-m2-suy-ra (_acceptance/khoang-gia-m2-suy-ra): hạ tầng, AC-1…AC-3, AC-7 FILL.
// Mỗi ca chạy trên DB thử trắng dựng từ db/migrations của nhánh (gia-tot-du-an-fixture.itest.mjs) — không chép dữ liệu máy thu.
// Kỳ vọng viết tay trong khoang-gia-suy-ra-fixture.itest.mjs; chiều đỏ: thay đúng một chuỗi trong SQL_425 rồi chấm lại.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";

import { GOC, MAY_CHU, taoDbThu, xoaDbThu } from "./db-thu-dbv.mjs";
import { dbCa, donHet, dungMau } from "./gia-tot-du-an-fixture.itest.mjs";

before(dungMau);
after(donHet);

const MIG_121 = join(GOC, "db/migrations/121_offer_inferred_price_range.sql");
const COT_121 = {
  offer_inferred_price_range: ["offer_id", "kind", "project_node_id", "bedrooms", "area_p10", "area_p90", "area_n",
    "price_perm2_low", "price_perm2_high", "pn_nhom", "n", "trung_vi", "p20", "duoi_trung_vi_pct", "dat_nguong", "nhan",
    "can_xac_minh", "ly_do", "run_id", "computed_at"],
  inferred_label_backtest: ["run_id", "at", "n_mau", "n_gan", "n_dung", "do_dung_pct", "bat"],
};
const cotCua = async (c, bang) => (await c.query(
  `SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_name = $1 ORDER BY ordinal_position`,
  [bang])).rows;

// ---------- hạ tầng ----------
test("CG16-HT-1 migration 121 áp hai lần sạch, đủ cột, không đổi bảng cũ", async () => {
  const ten = `oneinvest_dbv_cg16_${process.pid}_ht1`;
  await taoDbThu(ten, { hetSo: 120 });
  const c = new pg.Client({ connectionString: `${MAY_CHU}/${ten}` });
  await c.connect();
  try {
    const truoc = { rank: await cotCua(c, "offer_price_rank"), band: await cotCua(c, "project_area_band") };
    assert.ok(truoc.rank.length > 0 && truoc.band.length > 0, "CG16-HT-1 DB nền thiếu 104 hay 106");
    const sql = readFileSync(MIG_121, "utf8");
    await c.query(sql);
    await c.query(sql);
    for (const [bang, cot] of Object.entries(COT_121)) {
      assert.ok((await c.query(`SELECT to_regclass($1) AS t`, [bang])).rows[0].t, `CG16-HT-1 thiếu bảng ${bang}`);
      assert.deepEqual((await cotCua(c, bang)).map((r) => r.column_name), cot, `CG16-HT-1 cột ${bang} lệch`);
    }
    assert.deepEqual(await cotCua(c, "offer_price_rank"), truoc.rank, "CG16-HT-1 121 đổi cột offer_price_rank");
    assert.deepEqual(await cotCua(c, "project_area_band"), truoc.band, "CG16-HT-1 121 đổi cột project_area_band");
    // đối chứng: dbCa (mọi migration của nhánh) có bảng; DB hetSo 120 trước khi áp thì không (đo ở dbCa bên dưới)
    const c2 = await dbCa();
    assert.ok((await c2.query(`SELECT to_regclass('offer_inferred_price_range') AS t`)).rows[0].t, "CG16-HT-1 DB nhánh thiếu bảng 121");
  } finally {
    await c.end();
    await xoaDbThu(ten);
  }
});

// ---------- dùng chung ----------
import { MAU_TOI_THIEU, NGUONG_KIEM_NGUOC, SQL_420_DU_AN, SQL_425, xepHangGia } from "../xep-hang-gia.mjs";
import { dungFixtureCg16, soMaTran } from "./khoang-gia-suy-ra-fixture.itest.mjs";

const im = { log: () => {} };
/** Bản sao SQL đột biến: thay từng cặp chuỗi, chuỗi phải có mặt. */
function dotTu(goc, ten, ...cap) {
  let s = goc;
  for (const [cu, moiChuoi] of cap) {
    assert.ok(s.includes(cu), `đột biến rỗng: không thấy «${cu.slice(0, 70)}» trong ${ten}`);
    s = s.split(cu).join(moiChuoi);
  }
  return s;
}
const dot425 = (...cap) => dotTu(SQL_425, "425", ...cap);
const dot422 = (...cap) => dotTu(SQL_420_DU_AN, "422", ...cap);

const DOT_AC1 = {
  "(a) điểm giữa dải thay p10": [["u.gia / u.p10", "u.gia / ((u.p10 + u.p90) / 2)"]],
  "(b) so p20 bằng đầu rẻ": [["k.high <= k.p20", "k.low <= k.p20"]],
  "(c) bỏ điều kiện m² thật": [["AND NOT coalesce(o.area_m2 > 0, false)", ""]],
  "(d) bỏ ly_do = thieu-gia": [["(o.kind = 'sale' AND r.ly_do = 'thieu-gia')", "(o.kind = 'sale')"]],
  "(e) lùi về nhóm cả dự án": [["AND r.pn_nhom IS NOT NULL", ""],
    ["AND nh.pn_nhom = u.bedrooms", "AND (nh.pn_nhom = u.bedrooms OR nh.pn_nhom IS NULL)"]],
};
/** Mã tin mà mỗi đột biến phải làm lệch (thông điệp phải nêu). */
const DOT_AC1_MA = { "(a)": "k-p20", "(b)": "k-p20-1", "(c)": "k-m2-that", "(d)": "k-thieuphuong", "(e)": "k-9can" };

// ---------- AC-1: ma trận ----------
test("CG16-AC-1 ma trận 17 tin: có dòng, khoảng, dat_nguong, nhãn, lý do", async () => {
  const c = await dbCa();
  const { kyVong, mauNhan } = await dungFixtureCg16(c);
  const kq = await xepHangGia(c, im);
  const loi = await soMaTran(c, kyVong);
  assert.deepEqual(loi, [], `CG16-AC-1:\n${loi.join("\n")}`);
  // đối chứng dương: tin đầu đắt = p20 và tin dưới trung vị đúng 5,0% mang nhãn
  const coNhan = (await c.query(`SELECT offer_id FROM offer_inferred_price_range WHERE nhan = 'gia-tot-suy-ra' ORDER BY 1`)).rows
    .map((r) => r.offer_id).filter((id) => !id.startsWith("kn"));
  assert.deepEqual(coNhan, [...mauNhan].sort(), "CG16-AC-1 đối chứng dương: tập tin mang nhãn lệch");
  assert.ok(kq.khoangSuyRa > 0 && kq.nhanSuyRa >= 2, `CG16-AC-1 số trả về lệch: ${JSON.stringify([kq.khoangSuyRa, kq.nhanSuyRa])}`);
});

test("CG16-AC-1 đột biến (a)…(e) đỏ", async () => {
  const c = await dbCa();
  const { kyVong } = await dungFixtureCg16(c);
  for (const [ten, cap] of Object.entries(DOT_AC1)) {
    await xepHangGia(c, { ...im, sql425: dot425(...cap) });
    const loi = await soMaTran(c, kyVong);
    const ma = DOT_AC1_MA[ten.slice(0, 3)];
    assert.ok(loi.some((x) => x.startsWith(`${ma}:`) && /mong đợi/.test(x)),
      `CG16-AC-1 đột biến «${ten}» không đỏ ở ${ma} (hay thông điệp không nêu mã và giá trị mong đợi):\n${loi.join("\n")}`);
  }
  // về lại bản thật: xanh
  await xepHangGia(c, im);
  assert.deepEqual(await soMaTran(c, kyVong), [], "CG16-AC-1 sau đột biến chấm lại bản thật không xanh");
});

test("CG16-AC-1 dải hỏng p10 = 0: không chia cho 0, tin không có dòng", async () => {
  const c = await dbCa();
  const { duAn: { d1 } } = await dungFixtureCg16(c);
  await xepHangGia(c, im);
  await c.query("BEGIN");
  try {
    await c.query(`UPDATE project_area_band SET p10 = 0 WHERE project_node_id = $1 AND bedrooms = 2`, [d1]);
    await c.query(`DELETE FROM offer_inferred_price_range`);
    await c.query(SQL_425, ["cg16-p10-0", NGUONG_KIEM_NGUOC, MAU_TOI_THIEU]);
    const { rows } = await c.query(`SELECT offer_id FROM offer_inferred_price_range WHERE project_node_id = $1 AND bedrooms = 2`, [d1]);
    assert.deepEqual(rows, [], `CG16-AC-1 dải p10 = 0 vẫn có dòng: ${rows.map((r) => r.offer_id).join(", ")}`);
    // đối chứng: dự án khác vẫn có dòng
    assert.ok((await c.query(`SELECT 1 FROM offer_inferred_price_range WHERE offer_id = 'k-5'`)).rowCount === 1,
      "CG16-AC-1 đối chứng dải hỏng: k-5 (dự án khác) mất dòng");
  } finally {
    await c.query("ROLLBACK");
  }
});

test("CG16-AC-1 chưa áp 121: bỏ 425 với một dòng log, hạng như cũ", async () => {
  const c = await dbCa();
  await dungFixtureCg16(c);
  await xepHangGia(c, im);
  const md5Co = await md5Hang(c);
  await c.query(`DROP TABLE offer_inferred_price_range, inferred_label_backtest`);
  const nhat = [];
  const kq = await xepHangGia(c, { log: (s) => nhat.push(s) });
  assert.equal(kq.khoangSuyRa, null, "CG16-AC-1 chưa áp 121 mà khoangSuyRa khác null");
  assert.deepEqual(nhat.filter((s) => s.includes("chưa áp 121")), ["xep-hang-gia: chưa áp 121 — bỏ khoảng giá suy ra"], "CG16-AC-1 log chưa áp 121 lệch");
  assert.equal(await md5Hang(c), md5Co, "CG16-AC-1 chưa áp 121 mà offer_price_rank đổi");
});

// ---------- AC-2: hạng không đổi ----------
const md5Hang = async (c) => (await c.query(`SELECT md5(string_agg(row(offer_id, kind, property_type, bedrooms, thuoc, gia_tri, cap,
  nut, pn_nhom, n, trung_vi, p20, hang_pct, duoi_trung_vi_pct, nhan, can_xac_minh, ly_do)::text, '|' ORDER BY offer_id)) AS h
  FROM offer_price_rank`)).rows[0].h;
const md5Dai = async (c) => (await c.query(`SELECT md5(string_agg(row(project_node_id, bedrooms, p10, p50, p90, n)::text, '|'
  ORDER BY project_node_id, bedrooms)) AS h FROM project_area_band`)).rows[0].h;
const md5M2 = async (c) => (await c.query(`SELECT md5(string_agg(offer_id || ':' || coalesce(area_m2::text, '-'), '|' ORDER BY offer_id)) AS h
  FROM sale_offer_records`)).rows[0].h;
const md5Moi = async (c) => (await c.query(`SELECT md5(string_agg(row(offer_id, kind, project_node_id, bedrooms, area_p10, area_p90,
  area_n, price_perm2_low, price_perm2_high, pn_nhom, n, trung_vi, p20, duoi_trung_vi_pct, dat_nguong, nhan, can_xac_minh, ly_do)::text,
  '|' ORDER BY offer_id)) AS h FROM offer_inferred_price_range`)).rows[0].h;
const demM2Doi = async (c, truoc) => {
  const sau = Object.fromEntries((await c.query(`SELECT offer_id, area_m2 FROM sale_offer_records`)).rows.map((r) => [r.offer_id, r.area_m2]));
  return Object.keys(sau).filter((k) => String(sau[k]) !== String(truoc[k])).length;
};

/** Chấm không có bảng 121 (DROP trong giao dịch, lùi lại) rồi chấm có; trả md5 hai bên. */
async function chamHaiBen(c, opts = {}) {
  await c.query("BEGIN");
  let khong;
  try {
    await c.query(`DROP TABLE offer_inferred_price_range, inferred_label_backtest`);
    await xepHangGia(c, { ...im, savepoint: true, ...opts.khong });
    khong = { hang: await md5Hang(c), dai: await md5Dai(c), m2: await md5M2(c) };
  } finally {
    await c.query("ROLLBACK");
  }
  const m2Truoc = Object.fromEntries((await c.query(`SELECT offer_id, area_m2 FROM sale_offer_records`)).rows.map((r) => [r.offer_id, r.area_m2]));
  await xepHangGia(c, { ...im, ...opts.co });
  const co = { hang: await md5Hang(c), dai: await md5Dai(c), m2: await md5M2(c), m2Doi: await demM2Doi(c, m2Truoc) };
  return { khong, co };
}
/** Lỗi AC-2 của một lần đo hai bên. */
function loiAc2({ khong, co }) {
  const loi = [];
  if (khong.hang !== co.hang) loi.push(`offer_price_rank md5 lệch: không 425 ${khong.hang} ≠ có 425 ${co.hang}`);
  if (khong.dai !== co.dai) loi.push(`project_area_band md5 lệch: ${khong.dai} ≠ ${co.dai}`);
  if (co.m2Doi > 0 || khong.m2 !== co.m2) loi.push(`sale_offer_records.area_m2 đổi ${co.m2Doi} dòng`);
  return loi;
}

test("CG16-AC-2 hạng không đổi", async () => {
  const c = await dbCa();
  const { kyVong } = await dungFixtureCg16(c);
  await xepHangGia(c, im);
  const loi = loiAc2(await chamHaiBen(c));
  assert.deepEqual(loi, [], `CG16-AC-2:\n${loi.join("\n")}`);
  // nhóm so của tin suy ra lấy đúng n, trung_vi, p20 của nhóm m² thật viết tay (ma trận AC-1 có cột nhom)
  assert.deepEqual(await soMaTran(c, kyVong), [], "CG16-AC-2 nhóm so lệch nhóm m² thật");
  // chấm lại lần hai: cùng bảng mới
  const lan1 = await md5Moi(c);
  await xepHangGia(c, im);
  assert.equal(await md5Moi(c), lan1, "CG16-AC-2 chấm lại ra bảng mới khác");
  assert.ok(lan1, "CG16-AC-2 đối chứng: bảng mới rỗng");
});

test("CG16-AC-2 đột biến: 425 ghi area_m2, 422 đọc dải chia giá — đỏ", async () => {
  const c = await dbCa();
  await dungFixtureCg16(c);
  await xepHangGia(c, im);
  // (1) 425 ghi area_m2 = p50 vào sale_offer_records (CTE ghi đứng đầu câu)
  const ghiM2 = dot425(["WITH kn_mau AS (", `WITH dot_ghi AS (
    UPDATE sale_offer_records s SET area_m2 = b.p50 FROM offer_project op, project_area_band b
     WHERE op.offer_id = s.offer_id AND op.status = 'mot_du_an' AND b.project_node_id = op.project_node_id AND b.bedrooms = s.bedrooms
       AND s.area_m2 IS NULL RETURNING 1),
kn_mau AS (`]);
  const loi1 = loiAc2(await chamHaiBen(c, { co: { sql425: ghiM2 } }));
  assert.ok(loi1.some((x) => /area_m2 đổi [1-9]\d* dòng/.test(x)), `CG16-AC-2 đột biến 425 ghi area_m2 không đỏ (hay không nêu số dòng): ${loi1}`);
  await c.query(`UPDATE sale_offer_records SET area_m2 = NULL WHERE offer_id LIKE 'k-%' AND offer_id <> 'k-m2-that'`);
  // (2) 422 đọc dải để chia giá tin thiếu m²: giá/m² = giá ÷ trung vị m² cùng dự án × PN
  const docDai = dot422(["CASE WHEN o.area_m2 > 0 AND o.price_perm2 > 0 THEN 'gia-m2'",
    `CASE WHEN o.area_m2 > 0 AND o.price_perm2 > 0 THEN 'gia-m2'
              WHEN o.kind = 'sale' AND o.price_vnd > 0 AND op.status = 'mot_du_an' AND EXISTS (SELECT 1 FROM sale_offers o2
                JOIN offer_project op2 ON op2.offer_id = o2.offer_id WHERE op2.project_node_id = op.project_node_id
                AND o2.bedrooms = o.bedrooms AND o2.area_m2 BETWEEN 15 AND 300) THEN 'gia-m2'`],
  ["CASE t.thuoc WHEN 'gia-m2' THEN t.price_perm2::numeric", `CASE t.thuoc WHEN 'gia-m2' THEN coalesce(t.price_perm2::numeric,
           t.price_vnd / (SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY o2.area_m2) FROM sale_offers o2
             JOIN offer_project op2 ON op2.offer_id = o2.offer_id WHERE op2.project_node_id = t.pj AND o2.bedrooms = t.bedrooms
             AND o2.area_m2 BETWEEN 15 AND 300)::numeric)`]);
  const loi2 = loiAc2(await chamHaiBen(c, { co: { sql: docDai } }));
  assert.ok(loi2.some((x) => /offer_price_rank md5 lệch: không 425 [0-9a-f]{32} ≠ có 425 [0-9a-f]{32}/.test(x)),
    `CG16-AC-2 đột biến 422 đọc dải không đỏ (hay không nêu md5): ${loi2}`);
});

// ---------- AC-3: kiểm ngược mỗi lượt, công tắc nhãn ----------
import { mauKiemNguoc, tinSuyRaTrongMau } from "./khoang-gia-suy-ra-fixture.itest.mjs";

/** Mẫu viết tay: gắn, đúng, kỳ vọng độ đúng và bật (≥ 30 gắn và ≥ 90%, biên dùng ≥). */
const MAU_AC3 = [
  { ten: "92%", gan: 50, dung: 46, pct: 92.0, bat: true },
  { ten: "89%", gan: 100, dung: 89, pct: 89.0, bat: false },
  { ten: "29 gắn", gan: 29, dung: 29, pct: 100.0, bat: false },
  { ten: "biên 90,0%", gan: 100, dung: 90, pct: 90.0, bat: true },
  { ten: "biên 30 gắn", gan: 30, dung: 30, pct: 100.0, bat: true },
];
/** Dựng một mẫu trên DB sạch, chấm; trả { dong: dòng sổ, nhan: số tin mang nhãn, datTat: dòng đạt mà tắt, kq }. */
async function chamMau(m, opts = {}) {
  const c = await dbCa();
  const d = await mauKiemNguoc(c, { gan: m.gan, dung: m.dung, ma: "kn" });
  for (let i = 0; i < 3; i++) await tinSuyRaTrongMau(c, d, `kn-suy-${i}`);
  const kq = await xepHangGia(c, { ...im, ...opts });
  const { rows: so } = await c.query(`SELECT * FROM inferred_label_backtest`);
  const nhan = (await c.query(`SELECT count(*)::int AS n FROM offer_inferred_price_range WHERE nhan IS NOT NULL`)).rows[0].n;
  const { rows: dat } = await c.query(`SELECT offer_id, ly_do, price_perm2_low, price_perm2_high FROM offer_inferred_price_range
    WHERE dat_nguong ORDER BY offer_id`);
  return { so, nhan, dat, kq, n: Math.max(2 * m.dung + 2, m.gan) };
}
function loiMau(m, r) {
  const loi = [];
  if (r.so.length !== 1) return [`${m.ten}: ${r.so.length} dòng sổ ≠ 1`];
  const s = r.so[0];
  const ky = { n_mau: r.n, n_gan: m.gan, n_dung: m.dung, bat: m.bat };
  for (const [k, v] of Object.entries(ky)) if (s[k] !== v) loi.push(`${m.ten}: ${k}=${s[k]} ≠ ${v}`);
  if (Number(s.do_dung_pct) !== m.pct) loi.push(`${m.ten}: do_dung_pct=${s.do_dung_pct} ≠ ${m.pct}`);
  if (r.dat.length !== 3) loi.push(`${m.ten}: ${r.dat.length} tin đạt ngưỡng ≠ 3`);
  if (m.bat && r.nhan !== 3) loi.push(`${m.ten}: bật mà ${r.nhan} tin mang nhãn ≠ 3`);
  if (!m.bat) {
    if (r.nhan !== 0) loi.push(`${m.ten}: độ đúng ${s.do_dung_pct}% (${s.n_gan} gắn) mà ${r.nhan} nhãn lọt`);
    for (const x of r.dat) {
      if (x.ly_do !== "nhan-tat-kiem-nguoc") loi.push(`${m.ten}: ${x.offer_id} ly_do=${x.ly_do} ≠ nhan-tat-kiem-nguoc`);
      if (x.price_perm2_low == null || x.price_perm2_high == null) loi.push(`${m.ten}: ${x.offer_id} mất khoảng khi nhãn tắt`);
    }
  }
  const kn = r.kq.kiemNguoc;
  if (!kn || kn.nGan !== m.gan || kn.nDung !== m.dung || kn.bat !== m.bat || kn.nMau !== r.n) {
    loi.push(`${m.ten}: kiemNguoc trả về ${JSON.stringify(kn)}`);
  }
  return loi;
}

test("CG16-AC-3 ba mẫu kiểm ngược", async () => {
  const loi = [];
  for (const m of MAU_AC3) loi.push(...loiMau(m, await chamMau(m)));
  assert.deepEqual(loi, [], `CG16-AC-3:\n${loi.join("\n")}`);
});

test("CG16-AC-3 đột biến so >= 0.89 đỏ ở mẫu 89%", async () => {
  const m = MAU_AC3[1];
  const loi = loiMau(m, await chamMau(m, { nguongKiemNguoc: 0.89 }));
  assert.ok(loi.some((x) => /độ đúng 89(\.0)?% \(100 gắn\) mà [1-9]\d* nhãn lọt/.test(x)),
    `CG16-AC-3 đột biến ngưỡng 0,89 không đỏ (hay không nêu độ đúng và số nhãn lọt):\n${loi.join("\n")}`);
  // đối chứng: cùng mẫu với ngưỡng thật thì xanh
  assert.deepEqual(loiMau(m, await chamMau(m)), [], "CG16-AC-3 đối chứng mẫu 89% với ngưỡng thật không xanh");
});

// ---------- AC-7: bảng mới không lên cloud ----------
test("CG16-AC-7 FILL: offer_inferred_price_range và inferred_label_backtest không trong FILL của sync-cloud", async () => {
  const { FILL, CLOUD_ALLOW } = await import("../sync-cloud.mjs");
  const ten = FILL.map((x) => (typeof x === "string" ? x : x.table ?? x.name ?? x[0] ?? JSON.stringify(x)));
  for (const bang of ["offer_inferred_price_range", "inferred_label_backtest"]) {
    assert.ok(!ten.some((t) => String(t).includes(bang)), `CG16-AC-7 FILL chứa ${bang}`);
    assert.ok(!(bang in CLOUD_ALLOW), `CG16-AC-7 CLOUD_ALLOW có ${bang}`);
  }
  // đối chứng dương: bảng hạng có trong FILL (cách đọc tên bảng của FILL đúng)
  assert.ok(ten.some((t) => String(t).includes("offer_price_rank")), `CG16-AC-7 đối chứng: không đọc được tên bảng trong FILL: ${ten.slice(0, 5)}`);
});
