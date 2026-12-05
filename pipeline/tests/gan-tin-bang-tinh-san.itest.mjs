// gan-tin-bang-tinh-san.itest.mjs — NG1 noi-gan-doc-theo-mot-tin: bảng tính sẵn offer_registry_link (AC-1), làm tươi đúng (AC-2),
// không chặn người đọc (AC-3), tờ áp + lùi (AC-9).
// Chạy: bash db/db-thu.sh oneinvest_suite_ng1 --chay node --test --test-concurrency=1 pipeline/tests/gan-tin-bang-tinh-san.itest.mjs
// DB của riêng lượt (chép máy thu). Ca AC-1, AC-2, AC-9 chạy trong BEGIN … ROLLBACK; ca AC-3 cần hai kết nối nên commit thật trên DB
// lượt rồi tự dọn. Phát biểu ghi qua field_assertions như VT1 (gan-tin-len-cloud.itest.mjs), không chèn thẳng vào bảng.
import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";

import pg from "pg";

import { MIG_148, MIG_MOI, apGanTin } from "../lib/gan-tin-tinh-san.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) throw new Error("gan-tin-bang-tinh-san.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*");
const GOC = new URL("../../", import.meta.url);
const AP_MD = new URL("../../_acceptance/noi-gan-doc-theo-mot-tin/ap.md", import.meta.url);
const LUI_SQL = new URL("../../_acceptance/noi-gan-doc-theo-mot-tin/lui.sql", import.meta.url);
const SQL_148 = readFileSync(MIG_148, "utf8");
const SQL_MOI = readFileSync(MIG_MOI, "utf8");

let c;
const dong = async (sql, p = []) => (await c.query(sql, p)).rows;
const moiKetNoi = async () => { const k = new pg.Client({ connectionString: DB_URL }); await k.connect(); return k; };

before(async () => {
  c = await moiKetNoi();
  await apGanTin(c);
});
after(async () => { await c?.end(); });

async function trongGiaoDich(fn) {
  await c.query("BEGIN");
  try { await fn(); } finally { await c.query("ROLLBACK"); }
}

// Dựng view từ thân 148 trong lược đồ phụ ng1_goc (trong giao dịch đang mở) để so viewdef.
async function dungGoc() {
  await c.query("CREATE SCHEMA ng1_goc");
  await c.query("SET LOCAL search_path TO ng1_goc, public");
  await c.query(SQL_148);
  await c.query("SET LOCAL search_path TO public");
}
const viewdef = async (ten) => (await dong(`SELECT pg_get_viewdef($1::regclass, true) AS d`, [ten]))[0].d;

// ───── AC-1: hình của bảng ─────
/** Trả danh sách lỗi hình (rỗng = đạt). */
async function loiHinh() {
  const loi = [];
  const [k] = await dong(`SELECT relkind FROM pg_class WHERE oid = to_regclass('public.offer_registry_link')`);
  if (k?.relkind !== "r") loi.push(`offer_registry_link relkind ${k?.relkind ?? "vắng"}, cần 'r'`);
  const [pk] = await dong(`SELECT array_agg(a.attname::text ORDER BY a.attname) AS cot FROM pg_constraint x
      JOIN pg_attribute a ON a.attrelid = x.conrelid AND a.attnum = ANY (x.conkey)
     WHERE x.conrelid = to_regclass('public.offer_registry_link') AND x.contype = 'p'`);
  if (JSON.stringify(pk?.cot ?? null) !== JSON.stringify(["offer_id"])) loi.push("thiếu khoá chính offer_id");
  const cot = (ten) => dong(`SELECT attname::text AS ten, format_type(atttypid, atttypmod) AS kieu, attnum::int AS so FROM pg_attribute
      WHERE attrelid = to_regclass($1) AND attnum > 0 AND NOT attisdropped ORDER BY attnum`, [ten]);
  const bang = await cot("public.offer_registry_link"), view = await cot("public.v_offer_registry_link");
  const khoa = (r) => `${r.so}:${r.ten}:${r.kieu}`;
  const bk = new Set(bang.map(khoa)), vk = new Set(view.map(khoa));
  for (const r of view) if (!bk.has(khoa(r))) loi.push(`cột ${r.ten} (${r.kieu}, thứ ${r.so}) có ở view, không có ở bảng`);
  for (const r of bang) if (!vk.has(khoa(r))) loi.push(`cột ${r.ten} (${r.kieu}, thứ ${r.so}) có ở bảng, không có ở view`);
  const [f] = await dong(`SELECT to_regprocedure('public.lam_tuoi_offer_registry_link()') IS NOT NULL AS co`);
  if (!f.co) loi.push("thiếu hàm lam_tuoi_offer_registry_link()");
  return loi;
}

test("NG1-AC-1 bảng có khoá chính và cột trùng view", async () => {
  assert.deepEqual(await loiHinh(), []);
  await trongGiaoDich(async () => {
    await dungGoc();
    assert.equal(await viewdef("public.v_offer_registry_link"), await viewdef("ng1_goc.offer_registry_link"),
      "viewdef của v_offer_registry_link phải bằng view dựng từ thân 148");
  });
  const g = spawnSync("git", ["diff", "--name-only", "origin/main", "--", "db/migrations/148_*"], { cwd: GOC, encoding: "utf8" });
  assert.equal(g.status, 0, g.stderr);
  assert.equal(g.stdout.trim(), "", "migration 148 không được đổi");
});

test("NG1-AC-1/chieu-do thiếu khoá chính, thêm cột ở view", async () => {
  await trongGiaoDich(async () => {
    await c.query(`ALTER TABLE offer_registry_link DROP CONSTRAINT ${(await dong(
      `SELECT conname FROM pg_constraint WHERE conrelid = 'offer_registry_link'::regclass AND contype = 'p'`))[0].conname}`);
    assert.ok((await loiHinh()).includes("thiếu khoá chính offer_id"), "bỏ khoá chính mà ca không nêu");
  });
  await trongGiaoDich(async () => {
    await dungGoc();
    await c.query(`CREATE OR REPLACE VIEW v_offer_registry_link AS SELECT g.*, 1::int AS ng1_them FROM ng1_goc.offer_registry_link g`);
    const loi = await loiHinh();
    assert.ok(loi.some((l) => l.includes("ng1_them")), `thêm cột vào view mà ca không nêu tên cột: ${loi.join(" | ")}`);
  });
});

// ───── AC-2: làm tươi theo chênh lệch ─────
const lech = async () => (await dong(`SELECT DISTINCT offer_id FROM (
    (SELECT * FROM offer_registry_link EXCEPT SELECT * FROM v_offer_registry_link)
    UNION ALL (SELECT * FROM v_offer_registry_link EXCEPT SELECT * FROM offer_registry_link)) x ORDER BY 1`)).map((r) => r.offer_id);
const lamTuoi = async () => {
  const [r] = await dong(`SELECT them, sua, xoa FROM lam_tuoi_offer_registry_link()`);
  return [Number(r.them), Number(r.sua), Number(r.xoa)];
};
const ghi = (bai, node) => c.query(
  `INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at)
   VALUES ('Property', $1, 'project_node_id', $2, 'inferred', 'e1_rule', 'ng1-test@1', 'ng1-du-an', '{"ma":"ng1"}', now())`,
  [`S03:${bai}`, String(node)]);

/** Kịch bản AC-2 trên bốn tin S03 chưa có nơi gắn: thêm · sửa · gỡ · nghỉ. Trả số đo để ca xanh và ca đỏ cùng đọc. */
async function kichBan(t) {
  const tin = (await dong(`SELECT offer_id FROM sale_offers WHERE source = 'S03'
      AND offer_id NOT IN (SELECT offer_id FROM v_offer_registry_link) ORDER BY offer_id LIMIT 4`)).map((r) => r.offer_id);
  const duAn = (await dong(`SELECT id FROM asset_nodes WHERE node_type = 'project' ORDER BY id LIMIT 2`)).map((r) => r.id);
  if (tin.length < 4 || duAn.length < 2) { t.skip("DB lượt thiếu bốn tin S03 chưa gắn hay hai dự án"); return null; }
  const [them, sua, go, nghi] = tin;
  for (const [o, bai] of [[them, "ng1-them"], [sua, "ng1-sua"], [go, "ng1-go"], [nghi, "ng1-nghi"]])
    await c.query(`UPDATE sale_offer_records SET post_ids = $2 WHERE offer_id = $1`, [o, [bai]]);
  await ghi("ng1-sua", duAn[0]); await ghi("ng1-go", duAn[0]); await ghi("ng1-nghi", duAn[0]);
  await lamTuoi();
  const lechNen = await lech();
  await ghi("ng1-them", duAn[0]);
  await ghi("ng1-sua", duAn[1]); // phát biểu thứ hai trái dự án → dòng đổi thành xung đột (sửa)
  await c.query(`UPDATE sale_offer_records SET post_ids = $2 WHERE offer_id = $1`, [go, ["ng1-go-trong"]]); // bài không phát biểu → gỡ
  await c.query(`UPDATE sale_offer_records SET retired_at = now() WHERE offer_id = $1`, [nghi]);
  const lechTruoc = await lech();
  const kq = await lamTuoi();
  const lechSau = await lech();
  const kqLai = await lamTuoi();
  return { id: { them, sua, go, nghi }, lechNen, lechTruoc, kq, lechSau, kqLai };
}

test("NG1-AC-2 làm tươi ghi đúng chênh lệch", async (t) => {
  await trongGiaoDich(async () => {
    const k = await kichBan(t);
    if (!k) return;
    assert.deepEqual(k.lechNen, [], "sau làm tươi nền, bảng phải bằng view");
    assert.deepEqual(k.lechTruoc, Object.values(k.id).sort(), "trước làm tươi, lệch đúng bốn tin đã cấy");
    assert.deepEqual(k.lechSau, [], `sau làm tươi còn lệch: ${k.lechSau.join(", ")}`);
    assert.deepEqual(k.kq, [1, 1, 2], "(them, sua, xoa) phải bằng số đã cấy: thêm 1, sửa 1, gỡ + nghỉ 2");
    assert.deepEqual(k.kqLai, [0, 0, 0], "gọi lại khi không đổi phải (0, 0, 0)");
  });
  const [d] = await dong(`SELECT n_dead_tup::int AS chet, n_live_tup::int AS song FROM pg_stat_user_tables WHERE relname = 'offer_registry_link'`);
  for (let i = 0; i < 3; i += 1) await lamTuoi();
  const [d2] = await dong(`SELECT n_dead_tup::int AS chet FROM pg_stat_user_tables WHERE relname = 'offer_registry_link'`);
  console.log(`# NG1-AC-2 n_dead_tup trước ${d?.chet} · sau 3 lần gọi không đổi ${d2?.chet} (dòng sống ${d?.song}; số thống kê có độ trễ)`);
});

test("NG1-AC-2/chieu-do hàm bỏ vế DELETE thì «gỡ» còn sót", async (t) => {
  await trongGiaoDich(async () => {
    const thanBoXoa = SQL_MOI.replace(/WITH d AS \(\s*DELETE FROM offer_registry_link t[\s\S]*?RETURNING t\.offer_id::text AS id\)/,
      "WITH d AS (SELECT NULL::text AS id WHERE false)");
    assert.notEqual(thanBoXoa, SQL_MOI, "không tìm thấy vế DELETE trong migration để phá thử");
    await c.query(thanBoXoa);
    const k = await kichBan(t);
    if (!k) return;
    assert.ok(k.lechSau.includes(k.id.go), `bỏ vế DELETE mà ca «gỡ» không thấy offer_id còn sót (${k.id.go})`);
  });
});

// ───── AC-3: người đọc không bị chặn ─────
async function doDocKhiLamTuoi(lamTuoiSql) {
  const a = await moiKetNoi(), b = await moiKetNoi();
  try {
    const [{ n: truoc }] = (await b.query(`SELECT count(*)::int AS n FROM offer_registry_link`)).rows;
    const [{ offer_id: mau }] = (await b.query(`SELECT offer_id FROM offer_registry_link ORDER BY offer_id LIMIT 1`)).rows;
    await a.query("BEGIN");
    await a.query(lamTuoiSql);
    const ngu = a.query("SELECT pg_sleep(3)");
    await new Promise((r) => setTimeout(r, 300));
    const t0 = performance.now();
    const [{ n: doc }] = (await b.query(`SELECT count(*)::int AS n FROM offer_registry_link`)).rows;
    const mot = (await b.query(`SELECT offer_id FROM offer_registry_link WHERE offer_id = $1`, [mau])).rows.length;
    const cho = (performance.now() - t0) / 1000;
    await ngu; await a.query("COMMIT");
    return { truoc, doc, mot, cho };
  } finally { await a.end(); await b.end(); }
}
// Ca AC-3 cần hai kết nối thật nên không chạy trong giao dịch: phát biểu cấy phải RÚT khi dọn (field_assertions chỉ-thêm, rút bằng
// retracted_at), không thì ca sau cấy lại đúng phát biểu ấy và trùng khoá field_assertions_live_uq (đỏ ở vòng 1 trên M5).
const rutDongThoi = () => c.query(`UPDATE field_assertions SET retracted_at = now(), retract_reason = 'ng1-test: dọn ca AC-3'
  WHERE subject_key = 'S03:ng1-dong-thoi' AND method_version = 'ng1-test@1' AND retracted_at IS NULL`);
async function capDoiDauVao() {
  const [o] = await dong(`SELECT offer_id FROM sale_offers WHERE source = 'S03'
      AND offer_id NOT IN (SELECT offer_id FROM offer_registry_link) ORDER BY offer_id LIMIT 1`);
  const [n] = await dong(`SELECT id FROM asset_nodes WHERE node_type = 'project' ORDER BY id LIMIT 1`);
  if (!o || !n) return null;
  const [cu] = await dong(`SELECT post_ids FROM sale_offer_records WHERE offer_id = $1`, [o.offer_id]);
  await c.query(`UPDATE sale_offer_records SET post_ids = $2 WHERE offer_id = $1`, [o.offer_id, ["ng1-dong-thoi"]]);
  await rutDongThoi(); // sót từ lượt trước bị ngắt giữa chừng
  await ghi("ng1-dong-thoi", n.id);
  return async () => {
    await c.query(`UPDATE sale_offer_records SET post_ids = $2 WHERE offer_id = $1`, [o.offer_id, cu.post_ids]);
    await rutDongThoi();
    await lamTuoi();
  };
}

test("NG1-AC-3 đọc trong lúc làm tươi không bị chặn", async (t) => {
  const don = await capDoiDauVao();
  if (!don) return t.skip("DB lượt thiếu tin S03 chưa gắn hay dự án");
  try {
    const d = await doDocKhiLamTuoi("SELECT * FROM lam_tuoi_offer_registry_link()");
    console.log(`# NG1-AC-3 đọc khi làm tươi: chờ ${d.cho.toFixed(3)} s, số dòng ${d.doc} (trước ${d.truoc})`);
    assert.ok(d.cho < 1, `đọc bị chặn: chờ ${d.cho.toFixed(2)} s`);
    assert.equal(d.doc, d.truoc, "người đọc phải thấy bản cũ trong lúc làm tươi chưa commit");
    assert.equal(d.mot, 1, "đọc một offer_id phải ra một dòng");
    const [x, y] = await Promise.all([moiKetNoi(), moiKetNoi()]);
    try {
      await Promise.all([x.query("SELECT * FROM lam_tuoi_offer_registry_link()"), y.query("SELECT * FROM lam_tuoi_offer_registry_link()")]);
    } finally { await x.end(); await y.end(); }
    assert.deepEqual(await lech(), [], "hai lần làm tươi đồng thời xong, bảng phải bằng view");
  } finally { await don(); }
});

test("NG1-AC-3/chieu-do hàm dùng TRUNCATE thì đọc bị chặn", async (t) => {
  const don = await capDoiDauVao();
  if (!don) return t.skip("DB lượt thiếu tin S03 chưa gắn hay dự án");
  try {
    await c.query(`CREATE OR REPLACE FUNCTION lam_tuoi_offer_registry_link() RETURNS TABLE (them int, sua int, xoa int)
      LANGUAGE plpgsql AS $$ BEGIN
        TRUNCATE offer_registry_link; INSERT INTO offer_registry_link SELECT * FROM v_offer_registry_link;
        them := 0; sua := 0; xoa := 0; RETURN NEXT; END $$`);
    const d = await doDocKhiLamTuoi("SELECT * FROM lam_tuoi_offer_registry_link()");
    console.log(`# NG1-AC-3/chieu-do bản TRUNCATE: chờ ${d.cho.toFixed(3)} s`);
    assert.ok(d.cho > 1, `bản TRUNCATE mà người đọc chỉ chờ ${d.cho.toFixed(2)} s — phép đo không phân biệt được «đọc bị chặn»`);
  } finally {
    await c.query(SQL_MOI); // trả hàm thật
    await don();
  }
});

// ───── AC-9: tờ áp và lùi ─────
const MUC_AP = ["Lệnh áp", "Số chạy thử", "Sao lưu trước", "Cách lùi", "Lệnh kiểm sau"];
const MOC_AP = ["áp migration", "làm tươi lần đầu", "lệnh kiểm sau", "cloud-sync kế"];
/** Trả danh sách lỗi của tờ áp (rỗng = đạt). */
function loiToAp(md) {
  const loi = [];
  for (const m of MUC_AP) if (!new RegExp(`^## ${m}\\s*$`, "m").test(md)) loi.push(`thiếu mục «${m}»`);
  const dau = md.search(/^## Lệnh áp\s*$/m);
  const cuoi = dau < 0 ? -1 : md.slice(dau + 3).search(/^## /m);
  const lenh = dau < 0 ? "" : md.slice(dau, cuoi < 0 ? undefined : dau + 3 + cuoi);
  const vt = MOC_AP.map((m) => lenh.indexOf(m));
  MOC_AP.forEach((m, i) => { if (vt[i] < 0) loi.push(`mục lệnh áp thiếu mốc «${m}»`); });
  for (let i = 1; i < vt.length; i += 1) if (vt[i - 1] >= 0 && vt[i] >= 0 && vt[i] < vt[i - 1]) loi.push(`mốc «${MOC_AP[i]}» đứng trước «${MOC_AP[i - 1]}»`);
  return loi;
}

test("NG1-AC-9 tờ áp đủ năm mục và đúng thứ tự", () => {
  const md = readFileSync(AP_MD, "utf8");
  assert.deepEqual(loiToAp(md), []);
  const boMuc = md.replace(/^## Sao lưu trước\s*$/m, "## (bỏ)");
  assert.ok(loiToAp(boMuc).includes("thiếu mục «Sao lưu trước»"), "bỏ một tiêu đề mà ca không nêu tên mục thiếu");
});

test("NG1-AC-9 lùi về view 148 rồi áp lại", async () => {
  const lui = readFileSync(LUI_SQL, "utf8").replace(/^\s*(BEGIN|COMMIT);\s*$/gm, "");
  await trongGiaoDich(async () => {
    await c.query(lui);
    const [k] = await dong(`SELECT relkind FROM pg_class WHERE oid = to_regclass('public.offer_registry_link')`);
    assert.equal(k?.relkind, "v", "sau lùi offer_registry_link phải là view");
    const [f] = await dong(`SELECT to_regprocedure('public.lam_tuoi_offer_registry_link()') IS NOT NULL AS co`);
    assert.equal(f.co, false, "sau lùi hàm làm tươi phải không còn");
    await dungGoc();
    assert.equal(await viewdef("public.offer_registry_link"), await viewdef("ng1_goc.offer_registry_link"), "sau lùi viewdef phải bằng thân 148");
    await c.query(SQL_MOI);
    assert.deepEqual(await loiHinh(), [], "áp lại migration sau lùi");
    assert.deepEqual(await lech(), [], "áp lại migration sau lùi: bảng phải bằng view");
  });
});
