// du-an-can.itest.mjs — hồ sơ s06-du-an-len-tin-can (DS2): E1 (AC-1), E3 (AC-3), E8 (AC-8) trên DB của riêng lượt.
//   bash db/db-thu.sh oneinvest_suite_ds2 --chay-trong node --test --test-concurrency=1 pipeline/tests/du-an-can.itest.mjs
// resolve-properties chạy thật bằng tiến trình con (không gọi hàm lẻ). Cụm của --chay-trong dùng một lần nên mồi COMMIT; mỗi ca dọn
// căn `ds2-*` và dòng công tắc trước khi dựng, tin và nút của ca trước mang mã riêng nên không đụng ca sau. Tin mồi S06 không toạ độ:
// Stage A không gom chúng, căn của ca dựng tay. Chiều đỏ chạy bản sao đột biến chép cạnh tệp thật rồi xoá.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";
import { findSourceNames } from "../lib/mask-source-names.mjs";
import { STAGE_B_DONG_BANG } from "../resolve-properties.mjs";
import { CLOUD_ALLOW, execKho, localTypes, syncOnce } from "../sync-cloud.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) {
  throw new Error("du-an-can.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*, không chạy trên oneinvest");
}
const PIPE = join(import.meta.dirname, "..");
const RESOLVE = join(PIPE, "resolve-properties.mjs");
const LIB = join(PIPE, "lib/du-an-can.mjs");
const CONG_TAC = "danh-ba:du-an-can";

let c;
before(async () => {
  c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('ds2-snap', 'hanoi', 'chotot', '{}')
    ON CONFLICT (snapshot_id) DO NOTHING`);
});
after(async () => { await c?.end(); });
const mot = async (sql, p = []) => (await c.query(sql, p)).rows[0];

/** Chạy resolve-properties (hay bản sao) bằng tiến trình con trên DB của lượt. */
function chay(args = [], tep = RESOLVE) {
  const r = spawnSync(process.execPath, [tep, ...args], { env: { ...process.env, DATABASE_URL: DB_URL }, encoding: "utf8", timeout: 120_000 });
  return { ma: r.status, out: r.stdout ?? "", err: r.stderr ?? "" };
}

let soSao = 0;
/** Bản sao đột biến: lib/du-an-can.mjs đổi theo `lib`, resolve-properties.mjs trỏ vào nó và đổi theo `resolve`; chạy fn rồi xoá. */
async function voiBanSao({ lib = [], resolve = [] }, fn) {
  const id = `${process.pid}-${++soSao}`;
  const doi = (goc, cap) => cap.reduce((s, [cu, moi]) => {
    assert.ok(s.includes(cu), `đột biến không khớp mã nguồn: «${cu}»`);
    return s.replace(cu, moi);
  }, goc);
  const libSao = join(PIPE, `lib/du-an-can.dotbien-${id}.mjs`);
  const rsSao = join(PIPE, `resolve-properties.dotbien-${id}.mjs`);
  const rs = readFileSync(RESOLVE, "utf8");
  assert.ok(rs.includes('"./lib/du-an-can.mjs"'), "resolve-properties không nhập lib/du-an-can.mjs");
  writeFileSync(libSao, doi(readFileSync(LIB, "utf8"), lib));
  writeFileSync(rsSao, doi(rs.replace('"./lib/du-an-can.mjs"', `"./lib/du-an-can.dotbien-${id}.mjs"`), resolve));
  try {
    return await fn(rsSao);
  } finally {
    unlinkSync(libSao);
    unlinkSync(rsSao);
  }
}

// ── Ma trận mười lăm ô (AC-1), viết trước ──
// Mỗi ô: tin S06 (mã dự án nguồn hoặc null; song=false là tin rời kho), tin S03 (bài → nút phát biểu), giá trị ô trước lượt.
const MA_TRAN = {
  a: { s06: [["p1"]] },
  b: { s06: [["p1"], ["p1"]] },
  c: { s06: [["p1"], ["p2"]] },
  d: { s03: [["P1"], ["P2"]] },
  e: { s06: [[null]] },
  f: { s06: [["p1", false]] },
  g: { s06: [["p2"]], truoc: ["P1", "bo"] },
  h: { s06: [["p2"]], truoc: ["P1", "khac"] },
  i: { s06: [["c1"]] },
  j: { s06: [["p1", false]], truoc: ["P1", "bo"] },
  k: { s03: [["P1"]] },
  l: { s06: [["rut"]], truoc: ["P1", "bo"] },
  m: { s06: [["p1"], ["p2"]], truoc: ["P1", "bo"] },
  n: { s06: [["c1"], ["c2"]] },
  o: { s06: [["z1"]] },
};
/** Ô sau lượt một (tên nút hay null) và ô đổi. */
const SAU = { a: "P1", b: "P1", c: null, d: null, e: null, f: null, g: "P2", h: "P1", i: "C1", j: "P1", k: null, l: null, m: null, n: null, o: "P5" };
const DOI = ["a", "b", "g", "i", "l", "m", "o"];

let soCa = 0;
/** Dựng ma trận; trả { N: tên → id nút, can: ô → id căn, T }. congTac: "bat" | "tat" | null (không dòng công tắc). */
async function dung({ congTac = "bat" } = {}) {
  const T = `t${++soCa}`;
  await c.query(`DELETE FROM property_offers WHERE property_id IN (SELECT id FROM properties WHERE stable_key LIKE 'ds2-%')`);
  await c.query(`DELETE FROM properties WHERE stable_key LIKE 'ds2-%'`);
  await c.query(`DELETE FROM ops_audit WHERE action = $1`, [CONG_TAC]);
  if (congTac) {
    await c.query(`INSERT INTO ops_audit (actor, action, env, detail) VALUES ('test', $1, 'local', $2::jsonb)`,
      [CONG_TAC, JSON.stringify({ bat: congTac === "bat", ly_do: "mồi" })]);
  }
  const N = {};
  const nut = async (ten, loai, cha = null) => {
    N[ten] = Number((await mot(`INSERT INTO asset_nodes (node_type, name, slug, parent_id) VALUES ($1, $2, $3, $4) RETURNING id`,
      [loai, `ds2 ${ten}`, `ds2-${T}-${ten.toLowerCase()}`, cha])).id);
  };
  await nut("P1", "project"); await nut("P2", "project"); await nut("G", "project");
  await nut("C1", "project", N.G); await nut("C2", "project", N.G);
  await nut("P5", "project"); await nut("Z1", "subzone", N.P5);
  // Bí danh mã dự án S06 → nút; «rut» trỏ P1 mà đã rút.
  for (const [pid, ten] of [["p1", "P1"], ["p2", "P2"], ["c1", "C1"], ["c2", "C2"], ["z1", "Z1"], ["rut", "P1"]]) {
    await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source, retired_at)
                   VALUES ($1, 'ma_nguon', $2, 'S06', CASE WHEN $3 THEN now() END)`, [`node:${N[ten]}`, `du_an/ds2${T}${pid}`, pid === "rut"]);
  }
  let listId = 99_200_000 + soCa * 1000;
  const can = {};
  for (const [o, ca] of Object.entries(MA_TRAN)) {
    can[o] = Number((await mot(`INSERT INTO properties (property_type, kind, cluster_key, stable_key, n_evidence)
                                VALUES ('apartment', 'sale', $1, $1, 1) RETURNING id`, [`ds2-${T}-${o}`])).id);
    const gan = async (offerId) => c.query(`INSERT INTO property_offers (property_id, offer_id, score) VALUES ($1, $2, 1)`, [can[o], offerId]);
    for (const [pid, song = true] of ca.s06 ?? []) {
      const l = ++listId;
      const offerId = `ds2-${T}-${l}`;
      await c.query(`INSERT INTO stg_chotot_ads (list_id, region_v2, city_code, category, ad_type, payload, snapshot_id)
                     VALUES ($1, 0, 'x', 1010, 's', $2::jsonb, 'ds2-snap')`, [l, JSON.stringify(pid ? { projectid: `ds2${T}${pid}` } : {})]);
      await c.query(`INSERT INTO sale_offer_records (offer_id, source, kind, property_type, area_m2, price_vnd, price_perm2, confidence,
                       first_seen, last_seen, originating_system_key, offer_status, retired_at, retired_reason)
                     VALUES ($1, 'S06', 'sale', 'apartment', 60, 3e9, 5e7, 'high', now(), now(), $2, 'active',
                             CASE WHEN $3 THEN NULL ELSE now() END, CASE WHEN $3 THEN NULL ELSE 'het_trong_luot' END)`,
      [offerId, String(l), song]);
      await gan(offerId);
    }
    if (ca.s03) {
      const offerId = `ds2-${T}-s03-${o}`;
      const bai = ca.s03.map((_, i) => `ds2-${T}-${o}-b${i}`);
      await c.query(`INSERT INTO sale_offer_records (offer_id, source, kind, property_type, area_m2, price_vnd, price_perm2, confidence,
                       first_seen, last_seen, post_ids, offer_status)
                     VALUES ($1, 'S03', 'sale', 'apartment', 60, 3e9, 5e7, 'high', now(), now(), $2, 'active')`, [offerId, bai]);
      for (const [i, [ten]] of ca.s03.entries()) {
        await c.query(`INSERT INTO field_assertions (subject_key, field, value, evidence_tier, method, rule_id, observed_at)
                       VALUES ($1, 'project_node_id', $2, 'inferred', 'e1_rule', 'du-an-nhom-mot-du-an', now())`, [`S03:${bai[i]}`, String(N[ten])]);
      }
      await gan(offerId);
    }
    if (ca.truoc) {
      const [ten, ai] = ca.truoc;
      const log = ai === "bo"
        ? [{ src: "resolve-properties", field: "project_node", value: N[ten], prev: null, at: "2026-12-01T00:00:00Z" }]
        : [];
      await c.query(`UPDATE properties SET project_node = $2, enrichment_log = $3::jsonb WHERE id = $1`, [can[o], N[ten], JSON.stringify(log)]);
    }
  }
  return { N, can, T };
}

/** Ảnh ô: ô → { gt: id nút | null, log: mục project_node }. */
async function anh(can) {
  const { rows } = await c.query(`SELECT id, project_node, enrichment_log FROM properties WHERE id = ANY($1::bigint[])`, [Object.values(can)]);
  const theoId = new Map(rows.map((r) => [Number(r.id), r]));
  return Object.fromEntries(Object.entries(can).map(([o, id]) => {
    const r = theoId.get(id);
    return [o, { gt: r.project_node == null ? null : Number(r.project_node), log: r.enrichment_log.filter((e) => e.field === "project_node") }];
  }));
}

/** Kiểm một ô sau lượt một; lỗi mang tên ô và điều sai. */
function kiemO(o, { N }, truoc, sau) {
  const muon = SAU[o] == null ? null : N[SAU[o]];
  const co = sau[o].gt;
  const ten = (id) => Object.keys(N).find((k) => N[k] === id) ?? String(id);
  if (co !== muon) {
    if (o === "i" && co === N.G) throw new Error("DS2-AC-1/i ghi nút gốc thay dự án con");
    if (o === "n" && co != null) throw new Error(`DS2-AC-1/n điền ${ten(co)} khi hai dự án con cùng gốc`);
    if (o === "c" && co != null) throw new Error(`DS2-AC-1/c điền ${ten(co)} khi tin sống ra hai dự án`);
    if ((o === "l" || o === "m") && co != null) throw new Error(`DS2-AC-1/${o} chưa rút về trống (còn ${ten(co)})`);
    throw new Error(`DS2-AC-1/${o} kỳ vọng ${SAU[o] ?? "trống"}, có ${co == null ? "trống" : ten(co)}`);
  }
  const moi = sau[o].log.slice(truoc[o].log.length);
  if (DOI.includes(o)) {
    assert.equal(moi.length, 1, `DS2-AC-1/${o} phải đúng một mục log mới, có ${moi.length}`);
    const [m] = moi;
    assert.equal(m.src, "resolve-properties", `DS2-AC-1/${o} src`);
    assert.equal(m.value, muon, `DS2-AC-1/${o} value`);
    assert.equal(m.prev, truoc[o].gt, `DS2-AC-1/${o} prev`);
    assert.ok(m.at && !Number.isNaN(Date.parse(m.at)), `DS2-AC-1/${o} at`);
  } else {
    assert.equal(moi.length, 0, `DS2-AC-1/${o} ô không đổi mà thêm ${moi.length} mục log`);
  }
}
const kiemTatCa = (m, truoc, sau) => { for (const o of Object.keys(MA_TRAN)) kiemO(o, m, truoc, sau); };
const dongDuAn = (out) => out.split("\n").filter((d) => d.startsWith("Stage A: điền dự án") || d.startsWith("Stage A: dự án căn"));

test("DS2-AC-1 mười lăm ô, mỗi ô đổi một mục log, lượt hai không đổi", { timeout: 300_000 }, async (t) => {
  const m = await dung();
  // Mồi có nghĩa: tin S03 của (d) ra xung_dot, của (k) ra một dự án ở offer_project.
  const op = async (o) => (await mot(`SELECT status FROM offer_project WHERE offer_id = $1`, [`ds2-${m.T}-s03-${o}`]))?.status;
  assert.equal(await op("d"), "xung_dot", "mồi (d) phải ra xung_dot ở offer_project");
  assert.equal(await op("k"), "mot_du_an", "mồi (k) phải ra một dự án ở offer_project");
  const truoc = await anh(m.can);
  const r1 = chay();
  assert.equal(r1.ma, 0, r1.err);
  const sau = await anh(m.can);
  for (const o of Object.keys(MA_TRAN)) await t.test(`DS2-AC-1/${o}`, () => kiemO(o, m, truoc, sau));
  const r2 = chay();
  assert.equal(r2.ma, 0, r2.err);
  assert.deepEqual(await anh(m.can), sau, "DS2-AC-1 lượt hai đổi ô hay thêm mục log");
  assert.deepEqual(dongDuAn(r2.out), ["Stage A: điền dự án 0 căn · đổi 0 · rút 0 · xung đột 3"], r2.out);
});

test("DS2-AC-1 chiều đỏ: bản sao lên tới gốc thay dừng ở dự án gần nhất", { timeout: 300_000 }, async () => {
  const m = await dung();
  const truoc = await anh(m.can);
  await voiBanSao({ lib: [
    ["WHERE l.node_type <> 'project' AND l.sau < 16", "WHERE l.parent_id IS NOT NULL AND l.sau < 16"],
    ["du_an AS (SELECT nut, cur AS du_an FROM len WHERE node_type = 'project')", "du_an AS (SELECT nut, cur AS du_an FROM len WHERE parent_id IS NULL)"],
  ] }, async (tep) => assert.equal(chay([], tep).ma, 0));
  const sau = await anh(m.can);
  assert.throws(() => kiemTatCa(m, truoc, sau), /DS2-AC-1\/i ghi nút gốc thay dự án con/);
});

test("DS2-AC-1 chiều đỏ: bản sao bỏ điều kiện một dự án", { timeout: 300_000 }, async () => {
  const m = await dung();
  const truoc = await anh(m.can);
  await voiBanSao({ lib: [["CASE WHEN so_du_an = 1 THEN du_an", "CASE WHEN so_du_an >= 1 THEN du_an"]] },
    async (tep) => assert.equal(chay([], tep).ma, 0));
  const sau = await anh(m.can);
  assert.throws(() => kiemTatCa(m, truoc, sau), /DS2-AC-1\/c điền P1 khi tin sống ra hai dự án/);
});

test("DS2-AC-1 chiều đỏ: bản sao bỏ luật rút", { timeout: 300_000 }, async () => {
  const m = await dung();
  const truoc = await anh(m.can);
  await voiBanSao({ lib: [["WHERE trong OR cua_bo)", "WHERE trong OR (cua_bo AND so_du_an = 1))"]] },
    async (tep) => assert.equal(chay([], tep).ma, 0));
  const sau = await anh(m.can);
  assert.throws(() => kiemTatCa(m, truoc, sau), /DS2-AC-1\/l chưa rút về trống \(còn P1\)/);
});

// ── AC-3: một dòng đếm, số bằng câu đếm độc lập; view lỗi không đánh sập resolve ──

/**
 * Câu đếm độc lập viết từ luật §3.1 (không gọi mã của bộ): đọc bảng thô, đi cây nút bằng JS, dự đoán bốn số của lượt kế.
 * Ô «do bộ này ghi» = mục project_node cuối có src resolve-properties và value bằng giá trị đang có.
 */
async function duDoan() {
  const nut = new Map((await c.query(`SELECT id, node_type, parent_id FROM asset_nodes`)).rows
    .map((r) => [Number(r.id), { loai: r.node_type, cha: r.parent_id == null ? null : Number(r.parent_id) }]));
  const ganNhat = (id) => {
    for (let x = id, sau = 0; x != null && sau <= 16; x = nut.get(x)?.cha, sau++) if (nut.get(x)?.loai === "project") return x;
    return null;
  };
  const { rows } = await c.query(`
    SELECT po.property_id, p.project_node, p.enrichment_log,
           (SELECT substring(a.object_key FROM 6)::bigint FROM sale_offer_records r
              JOIN stg_chotot_ads s ON s.list_id::text = r.originating_system_key
              JOIN registry_aliases a ON a.source = 'S06' AND a.kind = 'ma_nguon' AND a.retired_at IS NULL
                                     AND a.value = 'du_an/' || (s.payload ->> 'projectid')
             WHERE r.offer_id = po.offer_id AND r.source = 'S06' AND r.property_type = 'apartment') AS nut
      FROM property_offers po
      JOIN properties p ON p.id = po.property_id
      JOIN sale_offer_records o ON o.offer_id = po.offer_id
     WHERE o.retired_at IS NULL AND o.superseded_by IS NULL AND o.offer_status = 'active'`);
  const can = new Map();
  for (const r of rows) {
    const k = can.get(r.property_id) ?? { gt: r.project_node == null ? null : Number(r.project_node), log: r.enrichment_log, duAn: new Set() };
    const d = r.nut == null ? null : ganNhat(Number(r.nut));
    if (d != null) k.duAn.add(d);
    can.set(r.property_id, k);
  }
  const kq = { dien: 0, doi: 0, rut: 0, xungDot: 0 };
  for (const k of can.values()) {
    const cuoi = k.log.filter((e) => e.field === "project_node").at(-1);
    const cuaBo = k.gt != null && cuoi?.src === "resolve-properties" && Number(cuoi.value) === k.gt;
    if (k.gt != null && !cuaBo) continue;
    if (k.duAn.size >= 2) kq.xungDot++;
    const moi = k.duAn.size === 1 ? [...k.duAn][0] : null;
    if (moi === k.gt) continue;
    if (k.gt == null) kq.dien++; else if (moi == null) kq.rut++; else kq.doi++;
  }
  return kq;
}
const docDong = (out) => {
  const d = dongDuAn(out);
  assert.equal(d.length, 1, `DS2-AC-3 phải đúng một dòng dự án căn:\n${out}`);
  const m = d[0].match(/^Stage A: điền dự án (\d+) căn · đổi (\d+) · rút (\d+) · xung đột (\d+)$/);
  assert.ok(m, `DS2-AC-3 dòng sai khuôn: ${d[0]}`);
  return { dien: +m[1], doi: +m[2], rut: +m[3], xungDot: +m[4] };
};

test("DS2-AC-3 một dòng «Stage A: điền dự án …», bốn số bằng câu đếm độc lập", { timeout: 300_000 }, async () => {
  const m = await dung();
  const doan = await duDoan();
  assert.deepEqual(doan, { dien: 4, doi: 1, rut: 2, xungDot: 3 }, "câu đếm độc lập lệch ma trận viết trước");
  const r = chay();
  assert.equal(r.ma, 0, r.err);
  assert.deepEqual(docDong(r.out), doan);
  // Mục log của lượt khớp ba số đầu.
  const sau = await anh(m.can);
  const moi = Object.values(sau).flatMap((x) => x.log.filter((e) => e.at !== "2026-12-01T00:00:00Z"));
  assert.deepEqual({ dien: moi.filter((e) => e.prev == null && e.value != null).length,
    doi: moi.filter((e) => e.prev != null && e.value != null).length, rut: moi.filter((e) => e.value == null).length },
  { dien: doan.dien, doi: doan.doi, rut: doan.rut });
});

const DINH_NGHIA_VIEW = async () => (await mot(`SELECT pg_get_viewdef('s06_offer_project'::regclass, true) d`)).d;
async function voiViewLoi(fn) {
  const goc = await DINH_NGHIA_VIEW();
  await c.query(`CREATE OR REPLACE VIEW s06_offer_project AS
    SELECT r.offer_id, NULL::text AS source_project_id, (1 / (length(r.offer_id) - length(r.offer_id)))::bigint AS node_id
      FROM sale_offer_records r`);
  try {
    return await fn();
  } finally {
    await c.query(`CREATE OR REPLACE VIEW s06_offer_project AS ${goc}`);
  }
}

test("DS2-AC-3 view lỗi: JOB WARN [du-an-can], dòng điền đường và Stage B vẫn in, thoát 0", { timeout: 300_000 }, async () => {
  await dung();
  const r = await voiViewLoi(async () => chay());
  assert.equal(r.ma, 0, r.err);
  assert.match(r.err, /JOB WARN \[du-an-can\] /);
  const dong = r.out.split("\n");
  const iDuong = dong.findIndex((d) => d.startsWith("Stage A: điền đường"));
  const iB = dong.indexOf(STAGE_B_DONG_BANG);
  assert.ok(iDuong >= 0 && iB > iDuong, `DS2-AC-3 thiếu dòng điền đường hay Stage B:\n${r.out}`);
  assert.equal(dongDuAn(r.out).length, 0);
});

test("DS2-AC-3 chiều đỏ: bản sao bỏ bọc JOB WARN thì resolve thoát khác 0", { timeout: 300_000 }, async () => {
  await dung();
  const r = await voiViewLoi(() => voiBanSao({ resolve: [["} catch (e) {\n      console.warn(`JOB WARN [du-an-can] ${e.message}`);\n    }", "} finally {}"]] },
    async (tep) => chay([], tep)));
  assert.notEqual(r.ma, 0, "bản sao không bọc mà vẫn thoát 0");
  assert.doesNotMatch(r.err, /JOB WARN \[du-an-can\]/);
});

// ── AC-8: công tắc mặc định tắt ──
const demAudit = async () => Number((await mot(`SELECT count(*) n FROM ops_audit WHERE action = $1`, [CONG_TAC])).n);

async function kiemCongTac(tep = RESOLVE) {
  const m = await dung({ congTac: null });
  const goc = await anh(m.can);
  const r0 = chay([], tep);
  assert.equal(r0.ma, 0, r0.err);
  assert.deepEqual(dongDuAn(r0.out), ["Stage A: dự án căn — công tắc tắt"], r0.out);
  assert.deepEqual(await anh(m.can), goc, "DS2-AC-8 công tắc tắt mà đổi ô");
  return m;
}

test("DS2-AC-8 chưa có công tắc → tắt; bật → chạy; tắt lại → không đổi thêm; thiếu --ly-do → thoát 2", { timeout: 300_000 }, async () => {
  const m = await kiemCongTac();
  const bat = chay(["--cong-tac-du-an", "bat", "--ly-do", "x"]);
  assert.equal(bat.ma, 0, bat.err);
  const r1 = chay();
  assert.equal(r1.ma, 0, r1.err);
  const daDien = await anh(m.can);
  assert.equal(daDien.a.gt, m.N.P1, "DS2-AC-8 bật mà ô (a) không điền");
  assert.equal(chay(["--cong-tac-du-an", "tat", "--ly-do", "y"]).ma, 0);
  // Tin của (a) đổi sang P2: công tắc tắt thì ô vẫn giữ P1.
  await c.query(`UPDATE stg_chotot_ads SET payload = jsonb_build_object('projectid', $2::text)
                  WHERE list_id::text IN (SELECT r.originating_system_key FROM property_offers po
                                            JOIN sale_offer_records r ON r.offer_id = po.offer_id WHERE po.property_id = $1)`,
  [m.can.a, `ds2${m.T}p2`]);
  const r2 = chay();
  assert.deepEqual(dongDuAn(r2.out), ["Stage A: dự án căn — công tắc tắt"], r2.out);
  assert.deepEqual(await anh(m.can), daDien, "DS2-AC-8 tắt lại mà đổi ô");
  const n = await demAudit();
  const thieu = chay(["--cong-tac-du-an", "bat"]);
  assert.equal(thieu.ma, 2, `thiếu --ly-do phải thoát 2: ${thieu.err}`);
  assert.match(thieu.err, /--ly-do/);
  assert.equal(await demAudit(), n, "DS2-AC-8 thiếu --ly-do mà ghi dòng công tắc");
  assert.equal(chay(["--cong-tac-du-an", "co", "--ly-do", "x"]).ma, 2, "giá trị công tắc lạ phải thoát 2");
});

// Chiều đỏ đo thẳng điều AC-8 cấm: bản sao bỏ kiểm công tắc thì lượt đầu (chưa có dòng công tắc) in dòng điền và ĐỔI ô.
// Không dùng assert.rejects với regex trên thông điệp: thông điệp của phép so dòng là stdout của resolve, không mang chữ ghim (S4-r1).
test("DS2-AC-8 chiều đỏ: bản sao bỏ kiểm công tắc thì lượt đầu đổi ô", { timeout: 300_000 }, async () => {
  await voiBanSao({ lib: [["if (!(await docCongTacDuAn(q))) return { tat: true };", ""]] }, async (tep) => {
    const m = await dung({ congTac: null });
    const goc = await anh(m.can);
    const r0 = chay([], tep);
    assert.equal(r0.ma, 0, r0.err);
    const dong = dongDuAn(r0.out);
    assert.equal(dong.length, 1, `bản phá phải in đúng một dòng dự án căn:\n${r0.out}`);
    assert.match(dong[0], /^Stage A: điền dự án [1-9]\d* căn · /, "bản phá vẫn in công tắc tắt hay không điền căn nào");
    const sau = await anh(m.can);
    const doi = Object.keys(goc).filter((o) => JSON.stringify(sau[o]) !== JSON.stringify(goc[o]));
    assert.ok(doi.length > 0, "bản phá bỏ kiểm công tắc mà lượt đầu không đổi ô nào");
    assert.equal(sau.a.gt, m.N.P1, "bản phá phải điền ô (a) như khi bật công tắc");
  });
});

// ── AC-2: hoàn tác lùi mọi mục của bộ này theo thứ tự ngược, dừng ở căn sửa tay ──
// Mục mồi «bo» (2026-12-01) đứng cho một lượt điền trước lượt đầu của ca, nên lùi trọn thì mọi ô bộ này từng ghi về trống.
const docLui = (out) => {
  const m = out.match(/^resolve-properties: lùi (\d+) bước dự án căn · dừng ở (\d+) căn sửa tay$/m);
  assert.ok(m, `DS2-AC-2 thiếu dòng lùi:\n${out}`);
  return { buoc: +m[1], dungTay: +m[2] };
};
async function kiemAc2(tep = RESOLVE) {
  const m = await dung();
  assert.equal(chay().ma, 0);
  // Lượt hai đổi ô (g) lần nữa: tin của (g) sang P1.
  await c.query(`UPDATE stg_chotot_ads SET payload = jsonb_build_object('projectid', $2::text)
                  WHERE list_id::text IN (SELECT r.originating_system_key FROM property_offers po
                                            JOIN sale_offer_records r ON r.offer_id = po.offer_id WHERE po.property_id = $1)`,
  [m.can.g, `ds2${m.T}p1`]);
  assert.equal(chay().ma, 0);
  const giua = await anh(m.can);
  assert.equal(giua.g.gt, m.N.P1, "mồi AC-2: lượt hai phải đổi (g) về P1");
  assert.equal(giua.g.log.length, 3, "mồi AC-2: (g) phải có ba mục (mồi, lượt một, lượt hai)");
  // Sửa tay ô (a) sau lượt điền: không mục log.
  await c.query(`UPDATE properties SET project_node = $2 WHERE id = $1`, [m.can.a, m.N.P2]);
  const hopLe = Object.entries(giua).filter(([o]) => o !== "a")
    .reduce((n, [, x]) => n + x.log.filter((e) => e.src === "resolve-properties").length, 0);
  const r = chay(["--hoan-tac-du-an"], tep);
  assert.equal(r.ma, 0, r.err);
  const sau = await anh(m.can);
  const ten = (id) => Object.keys(m.N).find((k) => m.N[k] === id) ?? String(id);
  if (sau.a.gt !== m.N.P2) throw new Error(`DS2-AC-2 ô sửa tay (a) bị đụng: còn ${sau.a.gt == null ? "trống" : ten(sau.a.gt)}`);
  assert.equal(sau.h.gt, m.N.P1, "DS2-AC-2 ô nguồn khác (h) bị đụng");
  assert.deepEqual(sau.h.log, giua.h.log, "DS2-AC-2 ô (h) thêm mục log");
  for (const o of Object.keys(MA_TRAN).filter((x) => x !== "a" && x !== "h")) {
    if (sau[o].gt != null) throw new Error(`DS2-AC-2/${o} chưa về trước lượt đầu (còn ${ten(sau[o].gt)})`);
  }
  assert.deepEqual(docLui(r.out), { buoc: hopLe, dungTay: 1 }, "DS2-AC-2 số bước in khác số mục log hợp lệ");
  // Lùi lần nữa: không còn gì để lùi.
  const r2 = chay(["--hoan-tac-du-an"], tep);
  assert.deepEqual(docLui(r2.out), { buoc: 0, dungTay: 1 });
  assert.deepEqual(await anh(m.can), sau, "DS2-AC-2 lùi lần hai đổi ô");
}

test("DS2-AC-2 hoàn tác lùi mọi mục theo thứ tự ngược, (h) và ô sửa tay giữ, số bước = số mục hợp lệ", { timeout: 300_000 }, () => kiemAc2());

test("DS2-AC-2 chiều đỏ: bản sao chỉ lùi mục cuối mỗi căn", { timeout: 300_000 }, () =>
  voiBanSao({ lib: [["cur = ve;\n      ngan.pop();", "cur = ve;\n      ngan.length = 0;"]] }, (tep) => assert.rejects(kiemAc2(tep), /DS2-AC-2\/g chưa về trước lượt đầu \(còn P2\)/)));

test("DS2-AC-2 chiều đỏ: bản sao bỏ kiểm giá trị hiện tại", { timeout: 300_000 }, () =>
  voiBanSao({ lib: [["if (!cungGiaTri(cur, e.value)) {\n        dungTay++;\n        break;\n      }", ""]] },
    (tep) => assert.rejects(kiemAc2(tep), /DS2-AC-2 ô sửa tay \(a\) bị đụng/)));

// ── AC-6: payload của syncOnce chở project_node, mọi nút có trong gói ──
// Đường khô thật của sync-cloud (đọc REPEATABLE READ + che + soát tên nguồn, `exec` chặn mọi lời gọi cloud), kiểu `tron` ép: lượt
// tăng dần chỉ chở phần đổi nên không đo được «mọi project_node có nút trong cùng gói». Từ điển nguồn giả (DB lượt không có sổ).
const TU_DIEN = [{ code: "S06", realName: "Nguonthu Gia Ds2", wholeOnly: false }];

/** Dòng của một bảng trong gói (gói giữ mỗi dòng là chuỗi JSON sẵn để nạp). */
const dongGoi = (data, t) => (data.get(t) ?? []).map((r) => (typeof r === "string" ? JSON.parse(r) : r));
/** id project_node trong gói không có dòng asset_nodes cùng gói. */
function nutMoCoi(data) {
  const nut = new Set(dongGoi(data, "asset_nodes").map((r) => Number(r.id)));
  return [...new Set(dongGoi(data, "properties").filter((r) => r.project_node != null).map((r) => Number(r.project_node)))]
    .filter((id) => !nut.has(id));
}
function kiemGoi(data, ky) {
  const moCoi = nutMoCoi(data);
  if (moCoi.length) throw new Error(`DS2-AC-6 project_node mồ côi trong gói: ${moCoi.join(", ")}`);
  const theoId = new Map(dongGoi(data, "properties").map((r) => [Number(r.id), r]));
  for (const [id, gt] of ky) {
    const r = theoId.get(id);
    assert.ok(r, `DS2-AC-6 căn ${id} vắng khỏi gói`);
    assert.equal(r.project_node == null ? null : Number(r.project_node), gt, `DS2-AC-6 căn ${id} chở project_node khác DB`);
  }
}

test("DS2-AC-6 payload syncOnce chở project_node bằng DB, nút đủ trong gói, cột = CLOUD_ALLOW, 0 tên nguồn", { timeout: 300_000 }, async (t) => {
  const m = await dung();
  assert.equal(chay().ma, 0);
  const sau = await anh(m.can);
  const ky = Object.entries(m.can).map(([o, id]) => [id, sau[o].gt]);
  assert.ok(ky.filter(([, gt]) => gt != null).length >= 5, "mồi AC-6: phải có căn đã điền");
  const local = new pg.Client({ connectionString: DB_URL, types: localTypes });
  await local.connect();
  let r;
  try {
    r = await syncOnce({ local, exec: execKho, log: () => {}, kho: true, sourceEntries: TU_DIEN, fill: ["asset_nodes", "properties"],
      kieu: "tron", so: { trangThai: "rong", bang: new Map() } });
  } finally {
    await local.end();
  }
  kiemGoi(r.data, ky);
  const { rows: cotDb } = await c.query(`SELECT column_name AS c FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'properties'`);
  const coDb = new Set(cotDb.map((x) => x.c));
  const cot = Object.keys(dongGoi(r.data, "properties")[0]).sort();
  assert.deepEqual(cot, CLOUD_ALLOW.properties.filter((x) => coDb.has(x)).sort(), "DS2-AC-6 cột properties của gói khác CLOUD_ALLOW");
  assert.ok(cot.includes("project_node") && cot.includes("enrichment_log"));
  const vet = findSourceNames(JSON.stringify([...r.data.values()]), TU_DIEN);
  assert.equal(vet.length, 0, "DS2-AC-6 bộ soát tên nguồn đỏ");
  await t.test("DS2-AC-6 chiều đỏ: bỏ một nút khỏi asset_nodes của gói thì nêu id mồ côi", () => {
    const boDi = m.N.P1;
    const gia = new Map(r.data);
    gia.set("asset_nodes", dongGoi(r.data, "asset_nodes").filter((x) => Number(x.id) !== boDi));
    assert.throws(() => kiemGoi(gia, ky), new RegExp(`DS2-AC-6 project_node mồ côi trong gói: ${boDi}$`));
  });
});
