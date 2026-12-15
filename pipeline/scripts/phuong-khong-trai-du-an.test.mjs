// phuong-khong-trai-du-an — phép đo PKT-AC-1…7 (_acceptance/phuong-khong-trai-du-an, DV5, migration 143 lối B của GS 30/11).
// Ca DB chạy trên DB thử oneinvest_dbv_pkt_<pid>_<khoá> dựng từ db/migrations của nhánh bằng db-thu-dbv.mjs; mỗi ca nhân bản một
// DB mẫu. Phát biểu kế thừa sinh bằng phuong-tu-du-an.mjs --ghi (không chèn tay), trừ ca «hai kế thừa một dự án» (ghi chú ở ca).
// Phát biểu dự án trên bài chèn tay theo khuôn DV6. Ma trận ca là hằng trong tệp này (không đọc từ db/migrations hay pipeline/lib).
// Chiều đỏ: bản 143 đột biến (thay đúng một chuỗi) dựng DB mẫu riêng; «thân 102» = 143 rỗng (chuỗi migration dừng ở luật 102).
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import pg from "pg";

import { GOC, MAY_CHU, apTep, khoDbThu, xoaDbThu } from "./db-thu-dbv.mjs";
import * as lenh from "./phuong-tu-du-an.mjs";

const MIG = join(GOC, "db/migrations/143_phuong_khong_trai_du_an.sql");
const MIG_145 = join(GOC, "db/migrations/145_giu_nhan_trai_tinh.sql");   // vá phần chèn của 143 (giữ chữ của 099)
const MIG_099 = join(GOC, "db/migrations/099_phuong_tu_du_an.sql");
const MIG_102 = join(GOC, "db/migrations/102_phuong_tu_du_an_va.sql");
const DQ = join(GOC, "pipeline/sql/450_dq_checks.sql");
const NHAN_OPS = join(GOC, "app/src/lib/dq-labels.ts");
const BO_DB = process.env.DATABASE_URL ? false : "thiếu DATABASE_URL — chạy qua npm test";
const TEN = (k) => `oneinvest_dbv_pkt_${process.pid}_${k}`;
const im = () => {};
const tam = [];

// ---------- khu vực, dự án (hằng) ----------
const P = "pkt-p", Q = "pkt-q", R = "pkt-r";                      // tỉnh
const W1 = "pkt-w1", W2 = "pkt-w2";                                // phường ∈ P
const G1 = "pkt-g1", G2 = "pkt-g2", G3 = "pkt-g3";                 // phường ∈ Q
const R1 = "pkt-r1";                                               // phường ∈ R
const NHAN = (goc, v) => ({ method: "registry_inherit", tier: "inferred", nguon: "du-an-trai-tinh", goc, v, ly_do: "trai-tinh-du-an" });

// ---------- bản 143 đột biến ----------
function migDot(cu, moi, tep = MIG) {
  const dir = mkdtempSync(join(tmpdir(), "pkt-mig-"));
  tam.push(dir);
  const src = readFileSync(tep, "utf8");
  assert.ok(src.includes(cu), `đột biến ${tep.split("/").pop()} rỗng: không thấy «${cu.slice(0, 60)}»`);
  const f = join(dir, tep.split("/").pop());
  writeFileSync(f, src.replaceAll(cu, moi));
  return f;
}
function mig102() {   // thân 102: 143 không làm gì — hàm phường chỉ còn luật 099/102
  const dir = mkdtempSync(join(tmpdir(), "pkt-mig-"));
  tam.push(dir);
  const f = join(dir, "143_phuong_khong_trai_du_an.sql");
  writeFileSync(f, "-- đột biến PKT: thân 102 (143 rỗng)\nSELECT 1;\n");
  return f;
}
const TINH_G = "CASE WHEN ar.region_type = 'market' THEN ar.id ELSE ar.parent_id END";
const DOT = {
  m102: () => mig102(),
  // AC-3/AC-6: tỉnh của G lấy bằng chính mã G thay vì parent_id
  tinh: () => migDot(TINH_G, "ar.id"),
  // AC-2: bỏ nhánh «về tỉnh dự án»
  botinh: () => migDot("WHEN cardinality(x.ps) = 1 THEN x.ps[1] END AS cot_moi", "END AS cot_moi"),
  // AC-4: so v bằng «=» thay vì IS NOT DISTINCT FROM
  bang: () => migDot("o.fp ->> 'v' IS NOT DISTINCT FROM o.cot", "o.fp ->> 'v' = o.cot"),
  // AC-4: bỏ gỡ nhãn khi hết trái tỉnh
  bogo: () => migDot("WHERE x.trai OR x.la_nhan", "WHERE x.trai"),
  // thứ tự: hàm mới chạy SAU 102
  sau: () => migDot(`$m$n_changed := n_changed + resolve_offer_area_trai_tinh(p_offer_ids);   -- 143: khu vực trái tỉnh dự án (DV5), trước 102
  $m$ || moc_goi`, `moc_goi || $m$
  n_changed := n_changed + resolve_offer_area_trai_tinh(p_offer_ids);   -- 143: khu vực trái tỉnh dự án (DV5), sau 102$m$`),
  // nhãn: resolve_offer_fields không giữ khoá area_id của nhãn mới (145 bỏ vế giữ nhãn)
  khonggiu: () => migDot("  d := replace(d, moc_dau, moc_dau ||", "  d := replace(d, moc_dau || 'x', moc_dau ||", MIG_145),
};

// ---------- DB thử ----------
const moi = [];
const kho = khoDbThu();
async function quanTri(sql) {
  const c = new pg.Client({ connectionString: `${MAY_CHU}/postgres` });
  await c.connect();
  try { await c.query(sql); } finally { await c.end(); }
}
const MAU = ["mau", ...Object.keys(DOT)];
before(async () => {
  if (BO_DB) return;
  for (const k of MAU) await kho.tao(TEN(k), k === "mau" ? {} : { thay: DOT[k]() });
}, { timeout: 1_800_000 });
after(async () => {
  // Đóng mọi kết nối trước, rồi mới xoá DB; một lệnh xoá ném lỗi không được bỏ qua kho.dong() (kết nối còn mở thì tiến trình treo).
  for (const c of moi) await c.c.end().catch(() => {});
  const loi = [];
  await kho.dong().catch((e) => loi.push(e));
  for (const c of moi) await xoaDbThu(c.ten).catch((e) => loi.push(e));
  for (const d of tam) rmSync(d, { recursive: true, force: true });
  if (loi.length > 0) { process.exitCode = 1; throw new AggregateError(loi, `after: ${loi.length} lỗi khi dọn DB thử`); }
});
let nCa = 0;
async function xoa(mau = "mau") {
  const ten = TEN(`ca${++nCa}`);
  await quanTri(`DROP DATABASE IF EXISTS ${ten} WITH (FORCE)`);
  await quanTri(`CREATE DATABASE ${ten} TEMPLATE ${TEN(mau)}`);
  const c = new pg.Client({ connectionString: `${MAY_CHU}/${ten}` });
  await c.connect();
  moi.push({ ten, c });
  await c.query(`INSERT INTO ops_audit (action, actor) VALUES ('phat-bieu:cat-chuyen', 'pkt-thu')`);
  const kv = [[P, null, "market"], [Q, null, "market"], [R, null, "market"],
    [W1, P, "submarket"], [W2, P, "submarket"], [G1, Q, "submarket"], [G2, Q, "submarket"], [G3, Q, "submarket"], [R1, R, "submarket"]];
  for (const [id, cha, loai] of kv) {
    await c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, $2, $3, $1, 'vn')`, [id, cha, loai]);
  }
  return c;
}
async function nut(c, ten, areaIds) {
  const { rows: [r] } = await c.query(
    `INSERT INTO asset_nodes (node_type, name, slug, area_ids) VALUES ('project', $1, $2, $3) RETURNING id`,
    [ten, `pkt-${ten.toLowerCase()}`, areaIds]);
  return String(r.id);
}
const duAn = (c, post, pid, nguon = "S03") => c.query(
  `INSERT INTO field_assertions (subject_key, field, value, evidence_tier, method, rule_id, observed_at)
   VALUES ($1, 'project_node_id', $2, 'inferred', 'e1_rule', 'du-an-nhom-mot-du-an', now())`, [`${nguon}:${post}`, pid]);
// Ca «hai kế thừa một dự án»: luật DA9 chỉ sinh kế thừa từ nút dự án một phường mà bài trỏ thẳng tới, và view 105 lấy nút
// 'project' đầu tiên làm gốc — một gốc không sinh được hai phường kế thừa qua --ghi. Dòng thứ hai chèn tay (khuôn DA9).
const keThuaTay = (c, post, w) => c.query(
  `INSERT INTO field_assertions (subject_key, field, value, evidence_tier, method, rule_id, observed_at)
   VALUES ($1, 'area_id', $2, 'inferred', 'registry_inherit', 'pkt-thu-tay', now())`, [`S03:${post}`, w]);
const tin = (c, id, posts, area, nguon = "S03") => c.query(
  `INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen, post_ids, source, area_id, offer_status)
   VALUES ($1, 'sale', now(), now(), $2, $3, $4, 'active')`, [id, posts, nguon, area]);
const cot = async (c, id) => (await c.query(
  `SELECT area_id, field_provenance -> 'area_id' AS fp FROM sale_offer_records WHERE offer_id = $1`, [id])).rows[0];
const bang = async (c) => (await c.query(
  `SELECT offer_id, area_id, field_provenance -> 'area_id' AS fp FROM sale_offer_records ORDER BY offer_id`)).rows;
const phanXu = (c) => c.query("SELECT resolve_offer_fields(NULL)");
const chiVung = async (c) => (await c.query("SELECT resolve_offer_area_trai_tinh(NULL) + resolve_offer_area_du_an(NULL) AS n")).rows[0].n;
async function chayHet(c) { await lenh.chay(c, { ghi: true, log: im }); await phanXu(c); await phanXu(c); }

// ---------- AC-1 ----------
async function fxAc1(c) {
  const D1 = await nut(c, "D1", [W1]);
  await tin(c, "T1", ["a1"], G1); await duAn(c, "a1", D1);
}
async function kiemAc1(c) {
  await fxAc1(c);
  await chayHet(c);
  const r = await cot(c, "T1");
  assert.equal(r.area_id, W1, "PKT-AC-1 phường trái tỉnh còn trên cột");
  assert.deepEqual(r.fp, NHAN(G1, W1), "PKT-AC-1 nhãn trái tỉnh sai hay mất sau phân xử");
}

// ---------- AC-2 ----------
const MT2 = [["T2-GP-1T", G1, "D2", P], ["T2-GT-1T", Q, "D2", P], ["T2-GP-2T", G1, "D3", null], ["T2-GT-2T", Q, "D3", null]];
async function fxAc2(c) {
  const D = { D2: await nut(c, "D2", [W1, W2]), D3: await nut(c, "D3", [W1, R1]), D1: await nut(c, "D1b", [W1]) };
  for (const [id, g, da] of MT2) { await tin(c, id, [`${id}-a`], g); await duAn(c, `${id}-a`, D[da]); }
  await tin(c, "T2-HAI", ["h1", "h2"], G2); await duAn(c, "h1", D.D1); await keThuaTay(c, "h2", W2);
}
async function kiemAc2(c) {
  await fxAc2(c);
  await chayHet(c);
  for (const [id, g, , ky] of MT2) {
    const r = await cot(c, id);
    if (ky !== null) assert.equal(r.area_id, ky, `PKT-AC-2 tin trái tỉnh không về tỉnh dự án (${id})`);
    assert.equal(r.area_id, ky, `PKT-AC-2 cột sai (${id})`);
    assert.deepEqual(r.fp, NHAN(g, ky), `PKT-AC-2 nhãn sai (${id})`);
  }
  const h = await cot(c, "T2-HAI");
  assert.equal(h.area_id, P, "PKT-AC-2 trái tỉnh hai kế thừa không về tỉnh");
  assert.deepEqual(h.fp, NHAN(G2, P), "PKT-AC-2 nhãn sai (T2-HAI)");
}

// ---------- AC-3 (so với thân 102 trên cùng dữ liệu) ----------
const MT3_G_TRONG = new Set(["T3-04", "T3-05", "T3-06"]);
async function fxAc3(c) {
  const D1 = await nut(c, "E1", [W1]); const D2 = await nut(c, "E2", [W1, W2]); const D3 = await nut(c, "E3", [W1, R1]);
  const D4 = await nut(c, "E4", [W2]); const D0 = await nut(c, "E0", []);
  const ca = [
    ["T3-01", W2, [["p", D1]]],                       // phường cùng tỉnh khác W1 (Hỏi-3)
    ["T3-02", P, [["p", D1]]],                        // tỉnh đúng + một W1
    ["T3-03", P, [["p", D1]], W2],                    // tỉnh đúng + hai phường kế thừa
    ["T3-04", null, [["p", D2]]],                     // G trống + không kế thừa
    ["T3-05", null, [["p", D1]], W2],                 // G trống + hai kế thừa
    ["T3-06", null, [["p", D1]]],                     // G trống + một W1
    ["T3-07", G1, []],                                // không dự án + G khác tỉnh
    ["T3-08", G1, [["p", D1], ["q", D4]]],            // hai dự án gốc
    ["T3-09", G1, [["p", D0]]],                       // dự án không khai area_ids
    ["T3-10", R1, [["p", D3]]],                       // dự án hai tỉnh P, R; G ∈ R
  ];
  for (const [id, g, bai, tay] of ca) {
    const posts = [`${id}-p`, `${id}-q`, `${id}-t`];
    await tin(c, id, posts, g);
    for (const [k, d] of bai) await duAn(c, `${id}-${k}`, d);
    if (tay) await keThuaTay(c, `${id}-t`, tay);
  }
  await tin(c, "T3-11", ["s6"], G1, "S06"); await duAn(c, "s6", D1, "S06");   // tin S06 khác tỉnh dự án
  await fxAc1(c);                                                              // đối chứng dương
}
const MT3 = Array.from({ length: 11 }, (_, i) => `T3-${String(i + 1).padStart(2, "0")}`);
async function kiemAc3(mauMoi = "mau") {
  const a = await xoa(mauMoi); const b = await xoa("m102");
  for (const c of [a, b]) { await fxAc3(c); await chayHet(c); }
  const ma = new Map((await bang(a)).map((r) => [r.offer_id, r]));
  const mb = new Map((await bang(b)).map((r) => [r.offer_id, r]));
  for (const id of MT3) {
    const thong = MT3_G_TRONG.has(id) ? "PKT-AC-3 tin G trống bị coi là trái tỉnh" : "PKT-AC-3 tin cùng tỉnh bị đổi";
    assert.deepEqual(ma.get(id), mb.get(id), `${thong} (${id})`);
  }
  assert.notDeepEqual(ma.get("T1"), mb.get("T1"), "PKT-AC-3 đối chứng dương: tin trái tỉnh giống hệt thân 102");
}

// ---------- AC-4 ----------
async function kiemAc4(c) {
  const DA = await nut(c, "DA", [W1]); const DB = await nut(c, "DB", [W1, W2]); const DC = await nut(c, "DC", [W1, R1]);
  await tin(c, "T-A", ["A"], G1); await duAn(c, "A", DA);
  await tin(c, "T-B", ["B"], G2); await duAn(c, "B", DB);
  await tin(c, "T-C", ["C"], G3); await duAn(c, "C", DC);
  await chayHet(c);
  const truoc = { A: await cot(c, "T-A"), B: await cot(c, "T-B"), C: await cot(c, "T-C") };
  assert.deepEqual([truoc.A.area_id, truoc.B.area_id, truoc.C.area_id], [W1, P, null], "PKT-AC-4 lượt đầu sai");
  // phân xử lần hai trên dữ liệu không đổi
  await phanXu(c);
  const n2 = await chiVung(c);
  const c2 = await cot(c, "T-C");
  assert.deepEqual(c2, { area_id: null, fp: NHAN(G3, null) }, "PKT-AC-4 tin để trống mất giá trị gốc");
  assert.deepEqual(await cot(c, "T-A"), truoc.A, "PKT-AC-4 nhãn A đổi ở lần hai");
  assert.deepEqual(await cot(c, "T-B"), truoc.B, "PKT-AC-4 nhãn B đổi ở lần hai");
  assert.equal(n2, 0, "PKT-AC-4 lần hai còn đổi");
  // gỡ: rút dự án của A và C, đổi vùng dự án của B sang tỉnh Q
  await c.query(`UPDATE field_assertions SET retracted_at = now(), retract_reason = 'pkt-thu'
                  WHERE subject_key IN ('S03:A', 'S03:C') AND field = 'project_node_id'`);
  await c.query(`UPDATE asset_nodes SET area_ids = $2 WHERE id = $1`, [DB, [Q]]);
  await phanXu(c);
  const sau = { A: await cot(c, "T-A"), B: await cot(c, "T-B"), C: await cot(c, "T-C") };
  assert.deepEqual([sau.A.area_id, sau.B.area_id], [G1, G2], "PKT-AC-4 cột không trở về giá trị nguồn");
  assert.deepEqual([sau.A.fp, sau.B.fp], [null, null], "PKT-AC-4 cột không trở về giá trị nguồn");
  assert.equal(sau.C.area_id, G3, "PKT-AC-4 tin để trống mất giá trị gốc");
  assert.equal(sau.C.fp, null, "PKT-AC-4 cột không trở về giá trị nguồn");
  assert.equal(await chiVung(c), 0, "PKT-AC-4 lần ba còn đổi");
}

// ---------- AC-5 ----------
function khoiDq(src = readFileSync(DQ, "utf8")) {
  const i = src.indexOf("-- DV5 s03-phuong-trai-du-an"); const j = src.indexOf("-- /DV5");
  assert.ok(i >= 0 && j > i, "PKT-AC-5 không thấy khối kiểm giữa marker trong 450_dq_checks.sql");
  return src.slice(i, j);
}
async function dq(c, khoi) {
  await c.query(khoi);
  const { rows } = await c.query(`SELECT status, detail FROM dq_check_results WHERE check_name = 's03-phuong-trai-du-an'`);
  assert.equal(rows.length, 1, "PKT-AC-5 kiểm không đúng một dòng");
  return { status: rows[0].status, d: JSON.parse(rows[0].detail), raw: rows[0].detail };
}
// Đầu ra thật của bộ đọc Ops: dqDetail của app/src/lib/dq-labels.ts trên detail do khối 450 vừa ghi (không viết tay khuôn).
// tsx của app (CI job pipeline cài app) nạp TS và bí danh @/ theo tsconfig của app.
function nhanOps(raw) {
  const out = execFileSync(join(GOC, "app/node_modules/.bin/tsx"), ["-e",
    `import(${JSON.stringify(NHAN_OPS)}).then((m) => process.stdout.write(JSON.stringify(m.dqDetail("s03-phuong-trai-du-an", process.env.PKT_DETAIL))))`],
    { cwd: join(GOC, "app"), encoding: "utf8", env: { ...process.env, PKT_DETAIL: raw } });
  return JSON.parse(out);
}
function kiemNhanOps(r) {
  const n = nhanOps(r.raw); const x = r.d.da_xu ?? {};
  assert.equal(n.known, true, `PKT-AC-5 nhãn Ops không diễn giải detail: ${r.raw}`);
  assert.equal(n.text, `${r.d.con_trai_tinh} tin còn trái tỉnh · đã xử: ${x.doi_phuong} đổi phường, ${x.ve_tinh} về tỉnh dự án, ${x.de_trong} để trống`,
    "PKT-AC-5 nhãn Ops lệch số của detail");
}
async function kiemAc5(khoi = khoiDq()) {
  // Đếm của test theo ma trận viết trước (AC-1 + AC-2): trái tỉnh T1, bốn tin MT2, T2-HAI = 6;
  // sau phân xử: đổi phường 1 (T1), về tỉnh 3 (hai tin D2 + T2-HAI), để trống 2 (hai tin D3).
  const truoc = await xoa("m102");
  await fxAc1(truoc); await fxAc2(truoc); await chayHet(truoc);
  const t = await dq(truoc, khoi);
  kiemNhanOps(t);
  assert.equal(t.status, "fail", "PKT-AC-5 kiểm báo pass khi còn tin trái tỉnh");
  assert.equal(t.d.con_trai_tinh, 6, "PKT-AC-5 con_trai_tinh trước phân xử sai");
  const c = await xoa();
  await fxAc1(c); await fxAc2(c); await chayHet(c);
  const s = await dq(c, khoi);
  kiemNhanOps(s);
  assert.equal(nhanOps(s.raw).text, "0 tin còn trái tỉnh · đã xử: 1 đổi phường, 3 về tỉnh dự án, 2 để trống", "PKT-AC-5 nhãn Ops lệch số của detail");
  assert.deepEqual({ status: s.status, d: s.d }, { status: "pass", d: { con_trai_tinh: 0, da_xu: { doi_phuong: 1, ve_tinh: 3, de_trong: 2 } } },
    "PKT-AC-5 kiểm sau phân xử sai");
  await dq(c, khoi);   // chạy lại không nhân dòng (dq() đòi đúng một dòng)
  const D9 = await nut(c, "D9", [W1]);
  await tin(c, "T-TIEM", ["tiem"], G1); await duAn(c, "tiem", D9);   // tiêm, không phân xử
  const tiem = await dq(c, khoi);
  assert.equal(tiem.status, "fail", "PKT-AC-5 kiểm báo pass khi còn tin trái tỉnh");
  assert.equal(tiem.d.con_trai_tinh, 1, "PKT-AC-5 con_trai_tinh sau tiêm sai");
}

// ---------- ca ----------
test("PKT-AC-1 tin S03 phường trái tỉnh, một phường kế thừa → cột là phường kế thừa, nhãn trai-tinh-du-an", { skip: BO_DB }, async () => {
  await kiemAc1(await xoa());
});
test("PKT-AC-1 chiều đỏ: thân 102 / hàm mới chạy sau 102 / không giữ nhãn", { skip: BO_DB }, async () => {
  await assert.rejects(kiemAc1(await xoa("m102")), /PKT-AC-1 phường trái tỉnh còn trên cột/);
  await assert.rejects(kiemAc1(await xoa("khonggiu")), /PKT-AC-1 nhãn trái tỉnh sai hay mất sau phân xử/);
});
test("PKT-AC-1 thứ tự: lời gọi hàm mới đứng trước lời gọi 102", { skip: BO_DB }, async () => {
  const thu = async (c) => {
    const { rows: [r] } = await c.query("SELECT pg_get_functiondef('resolve_offer_fields(text[])'::regprocedure) d");
    const i = r.d.indexOf("resolve_offer_area_trai_tinh(p_offer_ids)"); const j = r.d.indexOf("resolve_offer_area_du_an(p_offer_ids)");
    assert.ok(i > 0 && j > 0 && i < j, "PKT-AC-1 hàm mới không chạy trước 102");
  };
  await thu(await xoa());
  await assert.rejects(thu(await xoa("sau")), /PKT-AC-1 hàm mới không chạy trước 102/);
});
test("PKT-AC-2 trái tỉnh không đúng một kế thừa → tỉnh dự án nếu trọn một tỉnh, còn lại trống", { skip: BO_DB }, async () => {
  await kiemAc2(await xoa());
  await assert.rejects(kiemAc2(await xoa("botinh")), /PKT-AC-2 tin trái tỉnh không về tỉnh dự án/);
});
test("PKT-AC-3 tin không trái tỉnh giống hệt thân 102", { skip: BO_DB }, async () => {
  await kiemAc3();
});
test("PKT-AC-4 phân xử lại không đổi; gỡ dự án hay dự án đổi tỉnh trả cột về G", { skip: BO_DB }, async () => {
  await kiemAc4(await xoa());
  await assert.rejects(kiemAc4(await xoa("bang")), /PKT-AC-4 tin để trống mất giá trị gốc/);
  await assert.rejects(kiemAc4(await xoa("bogo")), /PKT-AC-4 cột không trở về giá trị nguồn/);
});
test("PKT-AC-5 kiểm s03-phuong-trai-du-an: fail trước, pass sau, một dòng, nhãn Ops", { skip: BO_DB }, async () => {
  await kiemAc5();
  assert.match(readFileSync(NHAN_OPS, "utf8"), /"s03-phuong-trai-du-an":/, "PKT-AC-5 dq-labels.ts thiếu nhãn");
  const dot = khoiDq().replace("CASE WHEN d.con = 0 THEN 'pass' ELSE 'fail' END", "'pass'");
  await assert.rejects(kiemAc5(dot), /PKT-AC-5 kiểm báo pass khi còn tin trái tỉnh/);
  // chiều đỏ của bộ đọc Ops: bên ghi đổi tên khoá → dq-labels không còn diễn giải
  const doiKhoa = khoiDq().replaceAll("'con_trai_tinh'", "'con_lech'");
  assert.notEqual(doiKhoa, khoiDq(), "đột biến đổi khoá detail rỗng");
  await assert.rejects(kiemAc5(doiKhoa), /PKT-AC-5 nhãn Ops không diễn giải detail/);
});
test("PKT-AC-6 đột biến thân 102 đỏ ở AC-1, quy tỉnh bằng mã phường đỏ ở AC-3", { skip: BO_DB }, async () => {
  await assert.rejects(kiemAc1(await xoa("m102")), /PKT-AC-1 phường trái tỉnh còn trên cột/);
  await assert.rejects(kiemAc3("tinh"), /PKT-AC-3 tin cùng tỉnh bị đổi/);
});
test("PKT-AC-7 áp 143, 145 lần hai, áp lại 099 rồi 102 sau đó: thân hai hàm không đổi, luật còn đúng", { skip: BO_DB }, async () => {
  const c = await xoa();
  const ten = moi.at(-1).ten;
  const def = async (h) => (await c.query(`SELECT pg_get_functiondef('${h}(text[])'::regprocedure) d`)).rows[0].d;
  const HAM = ["resolve_offer_fields", "resolve_offer_area_trai_tinh", "resolve_offer_area_du_an"];
  const d0 = await Promise.all(HAM.map(def));
  assert.match(d0[0], /fp_area_tt/, "PKT-AC-7 tiền đề: DB thử chưa có 145");
  apTep(ten, MIG); apTep(ten, MIG_145);
  assert.deepEqual(await Promise.all(HAM.map(def)), d0, "PKT-AC-7 áp 143 rồi 145 lần hai đổi thân hàm");
  // trạng thái cuối giữ nguyên chữ phần chèn của 099 (bộ test 068 bóc phần ấy theo chữ của tệp 099)
  const chen099 = readFileSync(MIG_099, "utf8").match(/replace\(dinh_nghia, moc_2, \$m\$END([\s\S]*?) AS field_provenance\$m\$\)/)[1];
  assert.ok(d0[0].includes(chen099), "PKT-AC-7 phần chèn của 099 không còn nguyên chữ");
  apTep(ten, MIG_099); apTep(ten, MIG_102);
  assert.deepEqual(await Promise.all(HAM.map(def)), d0, "PKT-AC-7 áp lại 099 rồi 102 sau 143 đổi thân hàm");
  await kiemAc1(c);
});
const LUI = join(GOC, "_acceptance/phuong-khong-trai-du-an/ap-may-thu/143-lui.sql");
const LUI_145 = join(GOC, "_acceptance/phuong-khong-trai-du-an/ap-may-thu/145-lui.sql");   // lùi ngược: 145 trước, 143 sau
async function kiemAc8(LUI) {
  const c = await xoa(); const ten = moi.at(-1).ten;
  await fxAc1(c); await fxAc2(c); await chayHet(c);
  assert.equal((await cot(c, "T1")).area_id, W1, "PKT-AC-8 tiền đề: T1 chưa đổi phường");
  apTep(ten, LUI_145); apTep(ten, LUI);
  const goc = new Map([["T1", G1], ...MT2.map(([id, g]) => [id, g]), ["T2-HAI", G2]]);
  for (const [id, g] of goc) {
    const r = await cot(c, id);
    assert.equal(r.area_id, g, `PKT-AC-8 lùi không trả cột về G (${id})`);
    assert.notEqual(r.fp?.nguon, "du-an-trai-tinh", `PKT-AC-8 lùi còn nhãn trái tỉnh (${id})`);
  }
  const def = async (k) => (await k.query("SELECT pg_get_functiondef('resolve_offer_fields(text[])'::regprocedure) d")).rows[0].d;
  const b = await xoa("m102");
  assert.equal(await def(c), await def(b), "PKT-AC-8 lùi không trả thân resolve_offer_fields về bản không có 143");
  const { rows: [h] } = await c.query("SELECT to_regprocedure('resolve_offer_area_trai_tinh(text[])') AS f");
  assert.equal(h.f, null, "PKT-AC-8 lùi còn hàm mới");
  apTep(ten, LUI_145); apTep(ten, LUI);   // áp lại được
  apTep(ten, MIG); apTep(ten, MIG_145);   // áp lại 143, 145 sau lùi
  await phanXu(c);
  assert.equal((await cot(c, "T1")).area_id, W1, "PKT-AC-8 áp lại 143 sau lùi không đổi phường");
}
test("PKT-AC-8 tệp lùi 145-lui.sql rồi 143-lui.sql: cột về G, thân resolve_offer_fields bằng bản không có 143, áp lại được", { skip: BO_DB }, async () => {
  await kiemAc8(LUI);
  // chiều đỏ: tệp lùi bỏ bước trả cột về G
  const dir = mkdtempSync(join(tmpdir(), "pkt-lui-")); tam.push(dir);
  const src = readFileSync(LUI, "utf8"); const cu = MOC_LUI_GOC + "\n";
  assert.ok(src.includes(cu), "đột biến lùi rỗng");
  writeFileSync(join(dir, "143-lui.sql"), src.replace(cu, "   SET area_id = r.area_id,\n"));
  await assert.rejects(kiemAc8(join(dir, "143-lui.sql")), /PKT-AC-8 lùi không trả cột về G/);
});
// Bản vá S4 vòng 2 (finding «goc bị dọn khỏi areas»): lùi khi goc của nhãn không còn trong areas thì cột không mang goc,
// nhãn gỡ, không vỡ khoá ngoại. Chiều đỏ: dòng trả cột cũ (gán thẳng goc) → lùi vỡ khoá ngoại.
const MOC_LUI_GOC = "   SET area_id = (SELECT a.id FROM areas a WHERE a.id = r.field_provenance -> 'area_id' ->> 'goc'),";
async function kiemAc8GocMat(lui) {
  const c = await xoa(); const ten = moi.at(-1).ten;
  await fxAc1(c); await chayHet(c);
  assert.equal((await cot(c, "T1")).area_id, W1, "PKT-AC-8 goc mất tiền đề: T1 chưa đổi phường");
  assert.equal((await cot(c, "T1")).fp?.goc, G1, "PKT-AC-8 goc mất tiền đề: nhãn không mang goc G1");
  await c.query("DELETE FROM areas WHERE id = $1", [G1]);   // như reassign-areas --xoa-khu-vuc-lac dọn khu vực gốc
  apTep(ten, LUI_145); apTep(ten, lui);
  const r = await cot(c, "T1");
  assert.notEqual(r.area_id, G1, "PKT-AC-8 goc mất: cột mang mã khu vực đã bị dọn");
  assert.notEqual(r.fp?.nguon, "du-an-trai-tinh", "PKT-AC-8 goc mất: lùi còn nhãn trái tỉnh");
  // dương: lùi về luật 102 — cột trống sau bước 1, phân xử lại (bước 4) nhận phường kế thừa duy nhất W1, nhãn du-an goc rỗng
  assert.deepEqual({ area_id: r.area_id, fp: r.fp }, {
    area_id: W1, fp: { method: "registry_inherit", tier: "inferred", nguon: "du-an", goc: null, v: W1 } },
    "PKT-AC-8 goc mất: cột sau lùi không ra đúng luật 102");
  return r;
}
test("PKT-AC-8 goc của nhãn đã bị dọn khỏi areas: tệp lùi không vỡ khoá ngoại, cột không mang goc", { skip: BO_DB }, async () => {
  await kiemAc8GocMat(LUI);
  const dir = mkdtempSync(join(tmpdir(), "pkt-lui-")); tam.push(dir);
  const src = readFileSync(LUI, "utf8");
  assert.ok(src.includes(MOC_LUI_GOC), "đột biến lùi goc mất rỗng");
  writeFileSync(join(dir, "143-lui.sql"),
    src.replace(MOC_LUI_GOC, "   SET area_id = r.field_provenance -> 'area_id' ->> 'goc',"));
  await assert.rejects(kiemAc8GocMat(join(dir, "143-lui.sql")), /foreign key|khoá ngoại|violates/i);
});
