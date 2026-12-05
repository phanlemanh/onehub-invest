// gop-nguoi-s06.test.mjs — hồ sơ gop-nguoi-dang-va-nguoi-mang-so-s06 (NG0): người mang số S06 gộp vào người đăng theo luật HD13,
// công tắc theo nguồn, thẻ S06 theo công tắc, lùi hàng loạt, thước phủ S06. Ca «NG0-AC-n …» ứng với E1–E7, E9 của evals.yaml.
// Ca DB chạy BEGIN…ROLLBACK, mỗi ca một lược đồ riêng (cùng khuôn so-ghep-s06.test.mjs), trên DB của riêng lượt:
//   bash _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/doc.sh [AC-n]
// Tin S06 cấy qua đường ghi số thật (stg_chotot_ads + ganSdtS06 đóng dấu s06-so-tren-tin). Mọi SĐT là số bịa.
// Mỗi phép đo có đối chứng dương trên cùng fixture và một đột biến (bản chép lib trong thư mục tạm) đỏ với thông điệp ghim.
import { strict as assert } from "node:assert";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

import pg from "pg";

import { ganSdtS06 } from "../gan-sdt-s06.mjs";
import { chotDbThu } from "../lib/db-thu-chot.mjs";
import * as LIB_THAT from "../lib/danh-ba-nguoi.mjs";
import { khoaNgoaiDanhSach, khoaNguon, luocDoRieng } from "../lib/luoc-do-rieng.mjs";
import { nap068 } from "../lib/nap-068.mjs";
import { nap070 } from "../lib/nap-070.mjs";
import { gopSaiDich, soN1 } from "./nap-lai-nguoi.mjs";

const { docCongTac, docCongTacTheoNguon } = LIB_THAT;
// Rào DB thử TRƯỚC mọi kết nối (P2 soát 04/12, cùng lỗi sổ 03/12 localDbUrl): không còn giá trị dự phòng về DB máy thu;
// có URL mà tên không phải oneinvest_suite_* thì thoát 2. Thiếu DATABASE_URL (CI: db-thu.sh --chay chạy lệnh trần, không có DB
// lượt) thì bỏ qua cả tệp như các tệp DB khác — không rơi về DB nào.
const DB_URL = chotDbThu({ ten: "gop-nguoi-s06", khiThieu: "bo-qua" });
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const LIB = join(ROOT, "pipeline/lib");
const DEM_DOC_LAP = readFileSync(join(ROOT, "_acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/dem-doc-lap.sql"), "utf8");

// ---- Khung giao dịch: cùng khuôn so-ghep-s06.test.mjs (bảng chép rỗng vào lược đồ riêng, view + hàm phân xử chép, 068 + 070) ----
const BANG = ["stg_chotot_ads", "stg_zalo_posts", "sale_offer_records", "field_assertions", "ops_audit",
  "parties", "registry_aliases", "registry_events", "party_roles", "properties", "property_offers", "review_queue",
  "asset_nodes"];
const CHI_KHOA = ["areas", "source_registry"];

async function chepView(c, sc, ten) {
  await c.query("SET LOCAL search_path = public");
  const { rows } = await c.query("SELECT pg_get_viewdef($1::regclass) AS d", [`public.${ten}`]);
  await c.query(`SET LOCAL search_path = ${sc}, public`);
  await c.query(`CREATE VIEW ${sc}.${ten} AS ${rows[0].d}`);
}

async function chepHamPhanXu(c, sc) {
  const { rows } = await c.query(`SELECT pg_get_functiondef('public.resolve_offer_fields(text[])'::regprocedure) AS d`);
  await c.query(rows[0].d.replace("public.resolve_offer_fields", `${sc}.resolve_offer_fields`));
}

async function withTx(fn) {
  const c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  try {
    await c.query("BEGIN");
    const { rows: [bd] } = await c.query(`SELECT to_regclass('public.area_aliases') IS NOT NULL AS co`);
    const chiKhoa = bd.co ? [...CHI_KHOA, "area_aliases"] : CHI_KHOA;
    await khoaNguon(c, [...BANG, ...chiKhoa]);
    const sc = await luocDoRieng(c, BANG, { tienTo: "ng" });
    await chepView(c, sc, "sale_offers");
    await chepView(c, sc, "sellers");
    await chepHamPhanXu(c, sc);
    await nap068(c);
    await nap070(c);
    await c.query(`INSERT INTO ops_audit (actor, action) VALUES ('test', 'phat-bieu:cat-chuyen')`);
    const kq = await fn(c, { sc });
    assert.deepEqual(await khoaNgoaiDanhSach(c, [...BANG, ...chiKhoa]), [], "NG0 ca xin khoá bảng public giữa giao dịch: thêm bảng đó vào BANG");
    return kq;
  } finally {
    await c.query("ROLLBACK").catch(() => {});
    await c.end();
  }
}

// ---- Bản chép lib có đột biến (khuôn app/tests/khoang-gia-m2-suy-ra.test.tsx): chép hai tệp nối vòng nhau vào thư mục tạm, tệp
// lib khác trỏ về bản thật bằng URL tuyệt đối. Mỗi mẫu thay phải khớp đúng một chỗ, không thì ca dừng (đột biến lệch mã). ----
const CHEP = ["danh-ba-nguoi.mjs", "the-duyet-nguoi.mjs"];
async function banChepLib(doi) {
  const nha = mkdtempSync(join(tmpdir(), "ng0-dot-bien-"));
  for (const ten of CHEP) {
    let ma = readFileSync(join(LIB, ten), "utf8");
    for (const d of doi.filter((x) => x.tep === ten)) {
      assert.equal(ma.split(d.tu).length, 2, `NG0 đột biến lệch mã (${ten}): ${d.tu.trim()}`);
      ma = ma.replace(d.tu, () => d.thanh);
    }
    ma = ma.replace(/from "\.\/([\w.-]+)"/g, (m, f) => (CHEP.includes(f) ? m : `from "${pathToFileURL(join(LIB, f)).href}"`));
    writeFileSync(join(nha, ten), ma);
  }
  return { L: await import(pathToFileURL(join(nha, "danh-ba-nguoi.mjs")).href), don: () => rmSync(nha, { recursive: true, force: true }) };
}
const DB = "danh-ba-nguoi.mjs";
const DOT_BIEN = {
  boS06: { tep: DB, tu: `export const NGUON_GOP = Object.freeze(["S03", "S05", "S06"]);`, thanh: `export const NGUON_GOP = Object.freeze(["S03", "S05"]);` },
  congTacBoNguon: { tep: DB, tu: "    if (!apChoNguon(r.detail, nguon)) continue;\n", thanh: "" },
  theBoChan: { tep: DB, tu: `const theTat = (source) => NGUON_THE_THEO_CONG_TAC.includes(source) && congTac[source] !== "bat";`, thanh: "const theTat = () => false;" },
  boSize: { tep: DB, tu: "      if (ng.size !== 1) continue;\n", thanh: "" },
  boLocMerged: { tep: DB, tu: "!active(tu) || !active(ka) || vao.has(tu)", thanh: "!active(ka)" },
  boLocActive: { tep: DB, tu: "!active(tu) || !active(ka) || vao.has(tu)", thanh: "vao.has(tu)" },
  khacNguon: {
    tep: DB, tu: "    const tu = biDanh.get(khoaBiDanh(source, ALIAS_KIND.sdt, sdt));",
    thanh: `    const tu = biDanh.get(khoaBiDanh("S03", ALIAS_KIND.sdt, sdt)) ?? biDanh.get(khoaBiDanh(source, ALIAS_KIND.sdt, sdt));`,
  },
  luiMoiLyDo: { tep: DB, tu: "AND g.reason = $1 AND", thanh: "AND (g.reason = $1 OR g.reason LIKE 'sdt-mot-mot%') AND" },
};
// Đột biến THƯỚC N1 (PB23 soát 04/12: đột biến boS06 chỉ sửa bộ dựng, nên ca AC-7 cũ đỏ vì bộ dựng không gộp, không vì thước thiếu
// S06). Chép do-danh-ba-sdt.mjs (có đổi) và scripts/nap-lai-nguoi.mjs (trỏ về bản đổi) vào thư mục tạm; import tương đối khác trỏ về
// bản thật bằng URL tuyệt đối, `pg` trỏ về gói của pipeline. Bộ dựng (lib) để nguyên bản thật.
const PIPE = join(ROOT, "pipeline");
const DOT_BIEN_THUOC = {
  n1BoS06: { tu: "export const NGUON_N1 = NGUON_GOP;", thanh: `export const NGUON_N1 = Object.freeze(NGUON_GOP.filter((s) => s !== "S06"));` },
};
async function thuocDotBien(d) {
  const nha = mkdtempSync(join(tmpdir(), "ng0-thuoc-dot-bien-"));
  const pgUrl = pathToFileURL(createRequire(join(PIPE, "scripts/nap-lai-nguoi.mjs")).resolve("pg")).href;
  const doiDuong = (ma, goc, thay = {}) => ma
    .replace(/from "(\.{1,2}\/[^"]+)"/g, (m, f) => `from "${thay[join(goc, f)] ?? pathToFileURL(join(goc, f)).href}"`)
    .replace(/from "pg"/g, `from "${pgUrl}"`);
  let sdt = readFileSync(join(PIPE, "do-danh-ba-sdt.mjs"), "utf8");
  assert.equal(sdt.split(d.tu).length, 2, `NG0 đột biến thước lệch mã: ${d.tu}`);
  writeFileSync(join(nha, "do-danh-ba-sdt.mjs"), doiDuong(sdt.replace(d.tu, () => d.thanh), PIPE));
  let nap = readFileSync(join(PIPE, "scripts/nap-lai-nguoi.mjs"), "utf8");
  const dongRoot = `const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");`;
  assert.equal(nap.split(dongRoot).length, 2, "NG0 đột biến thước lệch mã: dòng ROOT của nap-lai-nguoi.mjs");
  nap = doiDuong(nap.replace(dongRoot, () => `const ROOT = ${JSON.stringify(ROOT)};`), join(PIPE, "scripts"),
    { [join(PIPE, "do-danh-ba-sdt.mjs")]: pathToFileURL(join(nha, "do-danh-ba-sdt.mjs")).href });
  writeFileSync(join(nha, "nap-lai-nguoi.mjs"), nap);
  const m = await import(pathToFileURL(join(nha, "nap-lai-nguoi.mjs")).href);
  return { soN1: m.soN1, don: () => rmSync(nha, { recursive: true, force: true }) };
}

async function doTrenDotBien(doi, ca, mau) {
  const { L, don } = await banChepLib(doi);
  try {
    await assert.rejects(withTx((c) => ca(c, L)), mau);
  } finally {
    don();
  }
}

// ---- Fixture ----
const yen = { out: () => {} };
/** SĐT bịa dạng E.164 hợp lệ (+849 + 8 số), không trùng số thật của bộ thu. */
const P = (n) => `+8490006${String(n).padStart(4, "0")}`;
const LY_DO = "NG0 test trong giao dịch ROLLBACK";

async function themTin(c, { id, source = "S06", fp = {}, so = null, tk = null, posts = [] }) {
  await c.query(
    `INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen, source, originating_system_key, field_provenance,
                                     seller_phone, seller_ref, post_ids)
     VALUES ($1, 'sale', now(), now(), $2, $1, $3, $4, $5, $6)`,
    [String(id), source, JSON.stringify(fp), so, tk ? `ct:${tk}` : null, posts]);
}

async function themStg(c, { id, tk, so }) {
  await c.query(
    `INSERT INTO stg_chotot_ads (list_id, region_v2, city_code, category, ad_type, payload, snapshot_id, seller, price, size_m2)
     VALUES ($1, 1, 'x', 1010, 's', $2, 'ng', $3, 1000000000, 50)
     ON CONFLICT (list_id) DO UPDATE SET payload = EXCLUDED.payload, seller = EXCLUDED.seller`,
    [id, JSON.stringify({ account_id: String(tk), phone_hidden: false }),
      JSON.stringify(so ? { full_name: "Người bán thử", phone: so } : { full_name: "Người bán thử" })]);
}

/** Một tin S06 của tài khoản `tk` mang số `so` trên chính tin (ganSdtS06 sau đó đóng dấu trực tiếp). */
async function tinS06(c, id, tk, so) {
  await themTin(c, { id, tk });
  await themStg(c, { id, tk, so });
}

/** Một tin S03 một bài, người gửi `nguoiGui`, số `so` (S03 không xét dấu số). */
async function tinS03(c, id, nguoiGui, so) {
  const pid = `ng0-bai-${id}`;
  await c.query(
    `INSERT INTO stg_zalo_posts (post_id, snapshot_id, agent_id, text, sender_id, sender_name, captured_at)
     VALUES ($1, 'hanoi__zalo__ng0', 'openclaw-hook', 'bài NG0', $2, $3, now())`, [pid, nguoiGui, `Tên ${nguoiGui}`]);
  await themTin(c, { id, source: "S03", so, posts: [pid] });
}

/** E1: ba tài khoản một–một có số; tài khoản 6001 có 5 tin (môi giới). Ma trận viết trước. */
const E1 = [
  { tk: "6001", so: P(1), tin: [60011, 60012, 60013, 60014, 60015] },
  { tk: "6002", so: P(2), tin: [60021] },
  { tk: "6003", so: P(3), tin: [60031, 60032] },
];
async function dungE1(c) {
  for (const m of E1) for (const id of m.tin) await tinS06(c, id, m.tk, m.so);
  await ganSdtS06(c);
  const { rows } = await c.query(`SELECT count(*)::int AS n FROM sale_offer_records
    WHERE source = 'S06' AND field_provenance->'seller_phone'->>'rule_id' = 's06-so-tren-tin'`);
  assert.equal(rows[0].n, 8, "NG0 tiền đề: 8 tin E1 mang dấu số trực tiếp");
}

const q = async (c, sql, v = []) => (await c.query(sql, v)).rows;
const nguoiBd = async (c, source, kind, value) => (await q(c,
  `SELECT object_key FROM registry_aliases WHERE source = $1 AND kind = $2 AND value = $3 AND retired_at IS NULL`, [source, kind, value]))[0]?.object_key ?? null;
const dang = (c, tk) => nguoiBd(c, "S06", "tai_khoan_nguon", tk);
const mang = (c, so, source = "S06") => nguoiBd(c, source, "sdt", so);
const tt = async (c, k) => (await q(c, `SELECT status, merged_into FROM parties WHERE party_key = $1`, [k]))[0];
const suKien = (c, k, kind) => q(c, `SELECT id, reason, related_keys FROM registry_events WHERE object_key = $1 AND kind = $2 ORDER BY id`, [k, kind]);
const vaiCua = async (c, k) => (await q(c, `SELECT subject_key FROM party_roles WHERE party_key = $1 AND retracted_at IS NULL ORDER BY 1`, [k])).map((r) => r.subject_key);
const mocSuKien = async (c) => Number((await q(c, `SELECT coalesce(max(id), 0) AS m FROM registry_events`))[0].m);
const theNguon = (c, source) => q(c, `SELECT id, status, evidence FROM review_queue WHERE item_id LIKE $1 ORDER BY id`, [`nguoi:${source}:%`]);
async function demDocLap(c) {
  const m = {};
  for (const r of await q(c, DEM_DOC_LAP)) m[`${r.chi_so}|${r.nguon}`] = r.so;
  return m;
}
/** Băm bốn bảng danh bạ; `boTrangThai` bỏ status/merged_into của parties (so trước gộp với sau lùi, AC-9). */
async function bam(c, { boTrangThai = false } = {}) {
  const p = boTrangThai ? `party_key || '|' || source` : `party_key || '|' || source || '|' || status || '|' || coalesce(merged_into, '')`;
  return (await q(c, `SELECT
    (SELECT md5(coalesce(string_agg(${p}, ',' ORDER BY party_key), '')) FROM parties) AS parties,
    (SELECT md5(coalesce(string_agg(object_key || '|' || source || '|' || kind || '|' || value, ',' ORDER BY object_key, kind, value), ''))
       FROM registry_aliases WHERE retired_at IS NULL) AS bi_danh,
    (SELECT md5(coalesce(string_agg(subject_key || '|' || party_key || '|' || role || '|' || method || '|' || evidence_tier, ','
       ORDER BY subject_key, party_key), '')) FROM party_roles WHERE retracted_at IS NULL) AS vai,
    (SELECT md5(coalesce(string_agg(object_key || '|' || kind || '|' || array_to_string(related_keys, ';') || '|' || reason, ',' ORDER BY id), ''))
       FROM registry_events) AS su_kien`))[0];
}
/** Bên bộ dựng của «môi giới mang SĐT qua chuỗi gộp»: người cuối theo nguoiCuoi của lib, ≥ 5 vai sống, có bí danh sdt trong chuỗi. */
async function moiGioiBoDung(c, L) {
  const gopVao = new Map((await q(c, `SELECT party_key, merged_into FROM parties WHERE status = 'merged'`)).map((r) => [r.party_key, r.merged_into]));
  const nguon = new Map((await q(c, `SELECT party_key, source FROM parties`)).map((r) => [r.party_key, r.source]));
  const vai = new Map((await q(c, `SELECT party_key, count(*)::int AS n FROM party_roles WHERE retracted_at IS NULL GROUP BY 1`)).map((r) => [r.party_key, r.n]));
  const coSdt = new Set((await q(c, `SELECT object_key FROM registry_aliases WHERE kind = 'sdt' AND retired_at IS NULL`)).map((r) => L.nguoiCuoi(gopVao, r.object_key)));
  const kq = { S03: 0, S05: 0, S06: 0 };
  for (const k of coSdt) if ((vai.get(k) ?? 0) >= 5) kq[nguon.get(k)] = (kq[nguon.get(k)] ?? 0) + 1;
  return kq;
}

/** Bật công tắc S06 bằng mã THẬT: dòng công tắc là tiền đề của ca, không phải thứ được đo. Đột biến bỏ S06 khỏi NGUON_GOP cũng làm
 * ghiCongTac của bản chép từ chối mã S06, nên nếu gọi bản chép thì ca đỏ ngay ở tiền đề, không tới phép kiểm cần đỏ (M5 03/12). */
const batCongTacS06 = (c) => LIB_THAT.ghiCongTac(c, { bat: true, lyDo: LY_DO, nguon: ["S06"] });

// ---- AC-1 (E1) ----
async function caAC1(c, L) {
  await dungE1(c);
  const k0 = await L.dungNguoi(c, yen); // chưa dòng công tắc nào: tắt
  const ng = {};
  for (const m of E1) ng[m.tk] = { dang: await dang(c, m.tk), mang: await mang(c, m.so), vai: null };
  for (const m of E1) ng[m.tk].vai = await vaiCua(c, ng[m.tk].dang);
  await batCongTacS06(c);
  const k1 = await L.dungNguoi(c, yen);
  let soAssert = 0;
  for (const m of E1) {
    const { dang: d, mang: s, vai } = ng[m.tk];
    assert.ok(d && s && d !== s, `NG0-AC-1 ${m.tk}: tiền đề — người đăng và người mang số là hai người`);
    const t = await tt(c, s);
    assert.deepEqual([t.status, t.merged_into], ["merged", d], `NG0-AC-1 ${m.tk}: người mang số không gộp`);
    const ev = (await suKien(c, s, "gop")).map((e) => [e.reason, e.related_keys[0]]);
    assert.deepEqual(ev, [["sdt-mot-mot S06", d]], `NG0-AC-1 ${m.tk}: phải đúng một sự kiện gop lý do «sdt-mot-mot S06»`);
    assert.equal(vai.length, m.tin.length, `NG0-AC-1 ${m.tk}: tiền đề — người đăng có một vai mỗi tin`);
    assert.deepEqual(await vaiCua(c, d), vai, `NG0-AC-1 ${m.tk}: vai người đăng đổi`);
    assert.equal(await mang(c, m.so), s, `NG0-AC-1 ${m.tk}: bí danh sdt rời người bị gộp`);
    soAssert++;
  }
  assert.equal(soAssert, E1.length);
  const cuoiCoSdt = await q(c, `SELECT DISTINCT CASE WHEN p.status = 'merged' THEN p.merged_into ELSE p.party_key END AS k
    FROM registry_aliases a JOIN parties p ON p.party_key = a.object_key
   WHERE a.source = 'S06' AND a.kind = 'sdt' AND a.retired_at IS NULL`);
  assert.deepEqual(cuoiCoSdt.map((r) => r.k).sort(), E1.map((m) => ng[m.tk].dang).sort(), "NG0-AC-1 người cuối có bí danh sdt phải đủ 3 người đăng");
  // Đối chứng (cùng fixture, lượt trước khi bật): công tắc tắt thì 0 gộp, 3 cặp vào gop_cho.
  assert.deepEqual([k0.gop, k0.theo_nguon.S06?.gop_cho ?? 0], [0, 3], "NG0-AC-1 đối chứng: công tắc tắt phải 0 gộp, gop_cho S06 = 3");
  assert.equal(k1.theo_nguon.S06?.gop, 3, "NG0-AC-1 lượt bật phải gộp 3");
}

test("NG0-AC-1 người mang số S06 gộp vào người đăng: ma trận 3 tài khoản, một sự kiện mỗi cặp, vai giữ, số đọc qua chuỗi gộp", async () => {
  await withTx((c) => caAC1(c, LIB_THAT));
});

test("NG0-AC-1 đột biến bỏ S06 khỏi NGUON_GOP: đỏ «người mang số không gộp»", async () => {
  await doTrenDotBien([DOT_BIEN.boS06], caAC1, /NG0-AC-1 6001: người mang số không gộp/);
});

// ---- AC-2 (E2) ----
test("NG0-AC-2 docCongTac thuần: ma trận dòng × nguồn, dòng id lớn nhất trong các dòng áp cho nguồn thắng", () => {
  const r = (id, bat, nguon) => ({ id: String(id), detail: { bat, ly_do: "x", ...(nguon === undefined ? {} : { nguon }) } });
  const MA_TRAN = [
    ["rỗng", [], { S03: "tat", S05: "tat", S06: "tat" }],
    ["không nguon bật (HD13)", [r(1, true)], { S03: "bat", S05: "bat", S06: "bat" }],
    ["chỉ [S06] bật", [r(1, true, ["S06"])], { S03: "tat", S05: "tat", S06: "bat" }],
    ["chỉ [S03] bật", [r(1, true, ["S03"])], { S03: "bat", S05: "tat", S06: "tat" }],
    ["không nguon bật rồi [S06] tắt", [r(1, true), r(2, false, ["S06"])], { S03: "bat", S05: "bat", S06: "tat" }],
    ["[S06] bật rồi không nguon tắt", [r(5, true, ["S06"]), r(7, false)], { S03: "tat", S05: "tat", S06: "tat" }],
    ["id lẫn thứ tự: [S06] tắt id 10 đứng trước không nguon bật id 9", [r(10, false, ["S06"]), r(9, true)], { S03: "bat", S05: "bat", S06: "tat" }],
    ["id lẫn thứ tự: [S06] bật id 3 đứng sau [S03] bật id 8", [r(8, true, ["S03"]), r(3, true, ["S06"])], { S03: "bat", S05: "tat", S06: "bat" }],
    ["[S05, S06] bật sau không nguon tắt", [r(7, false), r(8, true, ["S05", "S06"])], { S03: "tat", S05: "bat", S06: "bat" }],
    ["nguon sai dạng (chuỗi) không áp", [r(1, true, "S06")], { S03: "tat", S05: "tat", S06: "tat" }],
  ];
  let soAssert = 0;
  for (const [ten, rows, mong] of MA_TRAN) {
    for (const s of ["S03", "S05", "S06"]) {
      assert.equal(docCongTac(rows, s), mong[s], `NG0-AC-2 docCongTac ${ten} × ${s}`);
      soAssert++;
    }
    assert.deepEqual(docCongTacTheoNguon(rows), mong, `NG0-AC-2 docCongTacTheoNguon ${ten}`);
  }
  assert.equal(soAssert, MA_TRAN.length * 3);
  // Không truyền nguồn: cách đọc HD13 (mọi dòng, id lớn nhất thắng).
  assert.equal(docCongTac([r(5, true, ["S06"]), r(4, false)]), "bat");
});

async function caAC2a(c, L) {
  await dungE1(c);
  await tinS03(c, 30001, "s3a", P(31));
  await ganSdtS06(c);
  await L.ghiCongTac(c, { bat: true, lyDo: LY_DO, nguon: ["S06"] });
  const k = await L.dungNguoi(c, yen);
  const s3 = await mang(c, P(31), "S03");
  assert.ok(s3 && (await nguoiBd(c, "S03", "tai_khoan_nguon", "s3a")), "NG0-AC-2 tiền đề: cặp S03 một–một có hai người");
  assert.equal((await tt(c, s3)).status, "active", "NG0-AC-2 S03 bị gộp khi chỉ bật S06");
  assert.equal(k.theo_nguon.S03?.gop_cho, 1, "NG0-AC-2 (a) cặp S03 phải vào gop_cho");
  assert.equal(k.theo_nguon.S06?.gop, 3, "NG0-AC-2 (a) cặp S06 phải gộp");
  assert.deepEqual(k.cong_tac_theo_nguon, { S03: "tat", S05: "tat", S06: "bat" }, "NG0-AC-2 (a) công tắc theo nguồn");
  assert.equal(k.cong_tac_gop, "mot-phan");
}

test("NG0-AC-2 (a) bật chỉ S06: cặp S06 gộp, cặp S03 vào gop_cho", async () => {
  await withTx((c) => caAC2a(c, LIB_THAT));
});

test("NG0-AC-2 (a) đột biến đọc công tắc bỏ qua nguon: đỏ «S03 bị gộp khi chỉ bật S06»", async () => {
  await doTrenDotBien([DOT_BIEN.congTacBoNguon], caAC2a, /NG0-AC-2 S03 bị gộp khi chỉ bật S06/);
});

test("NG0-AC-2 (b) dòng công tắc không nguon (đời HD13) bật: cặp S06 và S03 cùng gộp", async () => {
  await withTx(async (c) => {
    await dungE1(c);
    await tinS03(c, 30002, "s3b", P(32));
    await ganSdtS06(c);
    await LIB_THAT.ghiCongTac(c, { bat: true, lyDo: LY_DO });
    const k = await LIB_THAT.dungNguoi(c, yen);
    assert.deepEqual([k.theo_nguon.S06?.gop, k.theo_nguon.S03?.gop, k.gop_cho, k.cong_tac_gop], [3, 1, 0, "bat"],
      "NG0-AC-2 (b) dòng không nguon phải áp mọi nguồn");
    assert.equal((await tt(c, await mang(c, P(32), "S03"))).status, "merged", "NG0-AC-2 (b) người S03 phải gộp");
  });
});

test("NG0-AC-2 (c) bật S06 rồi tắt S06: lượt sau không gộp mới, người đã gộp giữ merged", async () => {
  await withTx(async (c) => {
    await dungE1(c);
    await LIB_THAT.ghiCongTac(c, { bat: true, lyDo: LY_DO, nguon: ["S06"] });
    assert.equal((await LIB_THAT.dungNguoi(c, yen)).theo_nguon.S06?.gop, 3, "NG0-AC-2 (c) đối chứng dương: bật phải gộp");
    await LIB_THAT.ghiCongTac(c, { bat: false, lyDo: LY_DO, nguon: ["S06"] });
    await tinS06(c, 60041, "6004", P(4));
    await ganSdtS06(c);
    const k = await LIB_THAT.dungNguoi(c, yen);
    assert.deepEqual([k.gop, k.theo_nguon.S06?.gop_cho], [0, 1], "NG0-AC-2 (c) tắt S06 mà vẫn gộp mới");
    assert.equal((await tt(c, await mang(c, P(4)))).status, "active", "NG0-AC-2 (c) cặp mới gộp khi S06 tắt");
    for (const m of E1) {
      const t = await tt(c, await mang(c, m.so));
      assert.deepEqual([t.status, t.merged_into], ["merged", await dang(c, m.tk)], `NG0-AC-2 (c) ${m.tk}: người đã gộp không giữ`);
    }
  });
});

async function caAC2d(c, L) {
  for (const [id, tk] of [[61011, "6101"], [61021, "6102"], [61031, "6103"]]) await tinS06(c, id, tk, P(50));
  await ganSdtS06(c);
  await tinS03(c, 30011, "s3c", P(33));
  await tinS03(c, 30012, "s3d", P(33));
  assert.deepEqual(await theNguon(c, "S06"), [], "NG0-AC-2 (d) tiền đề: chưa thẻ S06");
  await L.dungNguoi(c, yen); // công tắc tắt
  assert.equal((await theNguon(c, "S06")).length, 0, "NG0-AC-2 thẻ S06 khi công tắc tắt");
  assert.equal((await theNguon(c, "S03")).length, 1, "NG0-AC-2 (d) thẻ S03 giữ hành vi HD17 (sinh cả khi tắt)");
  await L.ghiCongTac(c, { bat: true, lyDo: LY_DO, nguon: ["S06"] });
  await L.dungNguoi(c, yen);
  const the = await theNguon(c, "S06");
  assert.equal(the.length, 1, "NG0-AC-2 (d) đối chứng dương: bật S06 phải có thẻ cho số dùng chung");
  assert.deepEqual(the[0].evidence.tai_khoan.map((t) => t.id).sort(), ["6101", "6102", "6103"]);
}

test("NG0-AC-2 (d) thẻ nhiều–nhiều S06 chỉ sinh khi công tắc S06 bật; thẻ S03 không đổi", async () => {
  await withTx((c) => caAC2d(c, LIB_THAT));
});

test("NG0-AC-2 (d) đột biến bỏ chặn thẻ theo công tắc: đỏ «thẻ S06 khi công tắc tắt»", async () => {
  await doTrenDotBien([DOT_BIEN.theBoChan], caAC2d, /NG0-AC-2 thẻ S06 khi công tắc tắt/);
});

// ---- AC-3 (E3) ----
async function caAC3(c, L) {
  const Z = P(60);
  for (const [id, tk] of [[62011, "6201"], [62021, "6202"], [62031, "6203"]]) await tinS06(c, id, tk, Z);
  await tinS06(c, 62041, "6204", P(61));
  await ganSdtS06(c);
  await L.ghiCongTac(c, { bat: true, lyDo: LY_DO, nguon: ["S06"] });
  await L.dungNguoi(c, yen);
  const z = await mang(c, Z);
  assert.ok(z, "NG0-AC-3 tiền đề: có người theo số dùng chung");
  assert.equal((await tt(c, z)).status, "active", `NG0-AC-3 ${Z}: gộp số dùng chung`);
  assert.deepEqual(await suKien(c, z, "gop"), [], `NG0-AC-3 ${Z}: gộp số dùng chung`);
  const chuZ = await q(c, `SELECT object_key FROM registry_aliases WHERE kind = 'sdt' AND value = $1 AND retired_at IS NULL`, [Z]);
  assert.deepEqual(chuZ.map((r) => r.object_key), [z], `NG0-AC-3 ${Z}: số thành bí danh của người khác`);
  for (const tk of ["6201", "6202", "6203"]) {
    const d = await dang(c, tk);
    assert.ok(d && d !== z, `NG0-AC-3 ${tk}: tài khoản nhận số dùng chung`);
    assert.deepEqual(await q(c, `SELECT 1 FROM parties WHERE merged_into = $1`, [d]), [], `NG0-AC-3 ${tk}: có người gộp vào tài khoản số dùng chung`);
  }
  const the = (await theNguon(c, "S06")).filter((t) => t.status === "pending");
  assert.equal(the.length, 1, "NG0-AC-3 phải đúng một thẻ cho số dùng chung");
  assert.deepEqual(the[0].evidence.tai_khoan.map((t) => t.id).sort(), ["6201", "6202", "6203"], "NG0-AC-3 thẻ thiếu tài khoản");
  assert.deepEqual(the[0].evidence.sdt.map((s) => s.sdt), [Z], "NG0-AC-3 thẻ sai số");
  // Đối chứng: tài khoản một–một cạnh đó vẫn gộp.
  const t = await tt(c, await mang(c, P(61)));
  assert.deepEqual([t.status, t.merged_into], ["merged", await dang(c, "6204")], "NG0-AC-3 đối chứng: cặp một–một cạnh đó phải gộp");
  // Phép đếm độc lập thấy đúng dáng số dùng chung.
  const dl = await demDocLap(c);
  assert.deepEqual([dl["cap_so_dung_chung|S06"], dl["so_dung_chung|S06"], dl["gop_so_dung_chung|S06"]], [3, 1, 0],
    "NG0-AC-3 đếm độc lập số dùng chung");
}

test("NG0-AC-3 một số S06 cho 3 tài khoản: không gộp, một thẻ đủ 3 tài khoản; cặp một–một cạnh đó vẫn gộp", async () => {
  await withTx((c) => caAC3(c, LIB_THAT));
});

test("NG0-AC-3 đột biến bỏ điều kiện ng.size === 1: đỏ «gộp số dùng chung»", async () => {
  await doTrenDotBien([DOT_BIEN.boSize], caAC3, new RegExp(`NG0-AC-3 \\${P(60)}: gộp số dùng chung`));
});

test("NG0-AC-3 theo thời gian: số đã gộp một–một, lượt sau thêm tài khoản thứ hai → không gộp thêm, ra thẻ, người đã gộp giữ", async () => {
  await withTx(async (c) => {
    const X = P(70);
    await tinS06(c, 63011, "6301", X);
    await ganSdtS06(c);
    await LIB_THAT.ghiCongTac(c, { bat: true, lyDo: LY_DO, nguon: ["S06"] });
    assert.equal((await LIB_THAT.dungNguoi(c, yen)).theo_nguon.S06?.gop, 1, "NG0-AC-3 lượt một phải gộp X");
    const x = await mang(c, X);
    const d1 = await dang(c, "6301");
    await tinS06(c, 63021, "6302", X);
    await ganSdtS06(c);
    const k2 = await LIB_THAT.dungNguoi(c, yen);
    assert.equal(k2.gop, 0, "NG0-AC-3 lượt hai gộp thêm");
    const t = await tt(c, x);
    assert.deepEqual([t.status, t.merged_into], ["merged", d1], "NG0-AC-3 người đã gộp không giữ");
    assert.equal((await suKien(c, x, "gop")).length, 1, "NG0-AC-3 thêm sự kiện gộp ở lượt hai");
    const d2 = await dang(c, "6302");
    assert.deepEqual(await q(c, `SELECT 1 FROM parties WHERE merged_into = $1`, [d2]), [], "NG0-AC-3 tài khoản thứ hai nhận số");
    const the = (await theNguon(c, "S06")).filter((r) => r.status === "pending");
    assert.equal(the.length, 1, "NG0-AC-3 lượt hai phải ra thẻ cho X");
    assert.deepEqual(the[0].evidence.tai_khoan.map((r) => r.id).sort(), ["6301", "6302"]);
  });
});

// ---- AC-4 (E4) ----
async function caAC4(c, L) {
  await dungE1(c);
  await L.dungNguoi(c, yen);
  await L.ghiCongTac(c, { bat: true, lyDo: LY_DO, nguon: ["S06"] });
  const k1 = await L.dungNguoi(c, yen);
  assert.ok(k1.gop > 0, "NG0-AC-4 đối chứng dương: lượt đầu phải gộp");
  const b1 = await bam(c);
  const k2 = await L.dungNguoi(c, yen);
  assert.equal(k2.gop, 0, `NG0-AC-4 lượt hai gộp ${k2.gop}`);
  assert.deepEqual(await bam(c), b1, "NG0-AC-4 lượt hai đổi người, bí danh, vai hay sự kiện");
}

test("NG0-AC-4 chạy lại dungNguoi sau lượt gộp: gộp 0, bốn bảng không đổi", async () => {
  await withTx((c) => caAC4(c, LIB_THAT));
});

test("NG0-AC-4 đột biến bỏ lọc người đã merged trong chonGop: đỏ «lượt hai gộp <n>»", async () => {
  await doTrenDotBien([DOT_BIEN.boLocMerged], caAC4, /NG0-AC-4 lượt hai gộp [1-9]/);
});

// ---- AC-5 (E5) ----
async function caAC5(c, L) {
  await dungE1(c);
  await L.dungNguoi(c, yen);
  const biDanhTruoc = await q(c, `SELECT object_key, source, kind, value FROM registry_aliases WHERE retired_at IS NULL ORDER BY 1, 2, 3, 4`);
  const vaiTruoc = (await bam(c)).vai;
  await L.ghiCongTac(c, { bat: true, lyDo: LY_DO, nguon: ["S06"] });
  await L.dungNguoi(c, yen);
  const key = await mang(c, P(2));
  assert.equal((await tt(c, key)).status, "merged", "NG0-AC-5 tiền đề: người mang số đã gộp");
  await L.tachNguoi(c, key, { lyDo: "NG0-AC-5 thử tách", out: () => {} });
  const t = await tt(c, key);
  assert.deepEqual([t.status, t.merged_into], ["split", null], "NG0-AC-5 người không về split");
  const tach = await suKien(c, key, "tach");
  assert.deepEqual(tach.map((e) => e.reason), ["NG0-AC-5 thử tách"], "NG0-AC-5 phải đúng một sự kiện tach có lý do");
  const gopSauTach = async () => (await suKien(c, key, "gop")).filter((e) => e.id > tach[0].id);
  assert.deepEqual(await gopSauTach(), [], `NG0-AC-5 ${key} gộp lại sau tách`);
  assert.deepEqual(await q(c, `SELECT object_key, source, kind, value FROM registry_aliases WHERE retired_at IS NULL ORDER BY 1, 2, 3, 4`),
    biDanhTruoc, "NG0-AC-5 bí danh (sdt, tai_khoan_nguon) khác trước gộp");
  assert.equal((await bam(c)).vai, vaiTruoc, "NG0-AC-5 vai khác trước gộp");
  // Đối chứng dương: một cặp cùng dáng còn active (chưa từng gộp) thì lượt sau có gộp; người đã tách thì không.
  await tinS06(c, 60051, "6005", P(5));
  await ganSdtS06(c);
  const k = await L.dungNguoi(c, yen);
  assert.equal(k.theo_nguon.S06?.gop, 1, "NG0-AC-5 đối chứng dương: cặp mới phải gộp");
  assert.equal((await tt(c, await mang(c, P(5)))).status, "merged", "NG0-AC-5 đối chứng dương: cặp mới phải gộp");
  assert.deepEqual(await gopSauTach(), [], `NG0-AC-5 ${key} gộp lại sau tách`);
  assert.equal((await tt(c, key)).status, "split", `NG0-AC-5 ${key} gộp lại sau tách`);
}

test("NG0-AC-5 tách một người mang số S06 đã gộp: split, sự kiện tach, bí danh và vai đủ, lượt sau không gộp lại", async () => {
  await withTx((c) => caAC5(c, LIB_THAT));
});

test("NG0-AC-5 đột biến bỏ lọc trạng thái active trong chonGop: đỏ «gộp lại sau tách»", async () => {
  await doTrenDotBien([DOT_BIEN.boLocActive], caAC5, /NG0-AC-5 pty_\w+ gộp lại sau tách/);
});

// ---- AC-6 (E6) ----
async function caAC6(c, L) {
  const X = P(80);
  await themTin(c, { id: 38001, source: "S03", so: X }); // người S03 theo số X (tin chỉ số)
  await tinS06(c, 68011, "6801", X);
  await ganSdtS06(c);
  await L.ghiCongTac(c, { bat: true, lyDo: LY_DO, nguon: ["S03", "S06"] });
  await L.dungNguoi(c, yen);
  const khac = await q(c, `SELECT e.object_key FROM registry_events e JOIN parties a ON a.party_key = e.object_key
    JOIN parties b ON b.party_key = e.related_keys[1] WHERE e.kind = 'gop' AND a.source <> b.source`);
  assert.deepEqual(khac, [], `NG0-AC-6 ${X}: gộp khác nguồn`);
  const n03 = await mang(c, X, "S03");
  const n06 = await mang(c, X, "S06");
  const d06 = await dang(c, "6801");
  assert.ok(n03 && n06 && n03 !== n06, "NG0-AC-6 tiền đề: số X là hai người theo hai nguồn");
  const cuoi = async (k) => { const t = await tt(c, k); return t.status === "merged" ? t.merged_into : k; };
  assert.notEqual(await cuoi(n03), await cuoi(n06), `NG0-AC-6 ${X}: gộp khác nguồn`);
  assert.equal(await cuoi(n03), n03, `NG0-AC-6 ${X}: gộp khác nguồn`);
  // Đối chứng: cặp cùng nguồn S06 vẫn gộp.
  const t06 = await tt(c, n06);
  assert.deepEqual([t06.status, t06.merged_into], ["merged", d06], "NG0-AC-6 đối chứng: cặp S06 cùng nguồn phải gộp");
}

test("NG0-AC-6 số S06 trùng người S03: không gộp khác nguồn; cặp S06 cùng nguồn vẫn gộp", async () => {
  await withTx((c) => caAC6(c, LIB_THAT));
});

test("NG0-AC-6 đột biến tra người theo số ở nguồn khác: đỏ «gộp khác nguồn»", async () => {
  await doTrenDotBien([DOT_BIEN.khacNguon], caAC6, new RegExp(`NG0-AC-6 \\${P(80)}: gộp khác nguồn`));
});

// ---- AC-7 (E7) ----
async function caAC7(c, L, demN1 = soN1) {
  await dungE1(c);
  await L.dungNguoi(c, yen); // tắt: dựng đủ người, chưa gộp
  const n1Truoc = await demN1(c, { boQuaGop: true });
  const dlTruoc = await demDocLap(c);
  const moc = await mocSuKien(c);
  await batCongTacS06(c);
  const k = await L.dungNguoi(c, yen);
  const gop = k.theo_nguon.S06?.gop ?? 0;
  const n1Sau = await demN1(c);
  // Hai lỗi, hai thông điệp: thước không đếm S06 (đột biến thước) khác bộ dựng không gộp đủ cặp thước đếm (đột biến bộ dựng).
  if (!(n1Truoc.S06 > 0)) assert.fail(`NG0-AC-7 N1 thiếu S06: trước=${n1Truoc.S06} gộp=${gop} sau=${n1Sau.S06}`);
  if (!(n1Truoc.S06 === gop && n1Sau.S06 === 0)) {
    assert.fail(`NG0-AC-7 bộ dựng không gộp đủ cặp N1 đếm: trước=${n1Truoc.S06} gộp=${gop} sau=${n1Sau.S06}`);
  }
  assert.equal(n1Truoc.S06, 3, "NG0-AC-7 đối chứng dương: N1 S06 trước phải đếm đủ 3 cặp của fixture");
  const dich = await gopSaiDich(c, moc);
  assert.deepEqual([dich.so, dich.sai], [3, []], "NG0-AC-7 kiểm đích gộp của nap-lai-nguoi trên S06");
  const dl = await demDocLap(c);
  const boDung = await moiGioiBoDung(c, L);
  assert.equal(dl["moi_gioi_mang_sdt|S06"], boDung.S06, "NG0-AC-7 đếm độc lập lệch bộ dựng (môi giới mang SĐT)");
  assert.equal(boDung.S06, 1, "NG0-AC-7 fixture: đúng một môi giới S06 (tài khoản 5 tin) mang SĐT");
  assert.equal(dlTruoc["moi_gioi_mang_sdt|S06"], 0, "NG0-AC-7 trước gộp: chưa môi giới S06 nào mang SĐT");
  assert.equal(dlTruoc["cap_mot_mot_du|S06"], gop, "NG0-AC-7 đếm độc lập cặp một–một lệch số gộp");
  assert.equal(dlTruoc["cap_moi_gioi_du|S06"], dl["moi_gioi_mang_sdt|S06"] - dlTruoc["moi_gioi_mang_sdt|S06"],
    "NG0-AC-7 đếm độc lập cặp môi giới lệch số môi giới mang SĐT sau");
  assert.equal(dlTruoc["nguoi_0_tin|S06"] - dl["nguoi_0_tin|S06"], gop, "NG0-AC-7 người 0 tin không giảm đúng số gộp");
}

test("NG0-AC-7 thước N1 + nap-lai-nguoi phủ S06; đếm SQL độc lập khớp bộ dựng", async () => {
  await withTx((c) => caAC7(c, LIB_THAT));
});

test("NG0-AC-7 đột biến bộ dựng bỏ S06 khỏi NGUON_GOP (thước thật): đỏ «bộ dựng không gộp đủ cặp N1 đếm»", async () => {
  await doTrenDotBien([DOT_BIEN.boS06], caAC7, /NG0-AC-7 bộ dựng không gộp đủ cặp N1 đếm/);
});

test("NG0-AC-7 đột biến thước N1 bỏ S06 (bộ dựng thật): đỏ «N1 thiếu S06»", async () => {
  const { soN1: soN1Do, don } = await thuocDotBien(DOT_BIEN_THUOC.n1BoS06);
  try {
    // đối chứng: bản chép KHÔNG đổi của cùng hai tệp phải qua — đỏ ở dưới là do đột biến, không do cách chép
    const { soN1: soN1Chep, don: donChep } = await thuocDotBien({ tu: DOT_BIEN_THUOC.n1BoS06.tu, thanh: DOT_BIEN_THUOC.n1BoS06.tu });
    try { await withTx((c) => caAC7(c, LIB_THAT, soN1Chep)); } finally { donChep(); }
    await assert.rejects(withTx((c) => caAC7(c, LIB_THAT, soN1Do)), /NG0-AC-7 N1 thiếu S06/);
  } finally {
    don();
  }
});

// ---- AC-9 (E9) ----
async function caAC9(c, L) {
  await dungE1(c);
  await tinS03(c, 30021, "s3e", P(34));
  await ganSdtS06(c);
  await L.dungNguoi(c, yen);
  await L.ghiCongTac(c, { bat: true, lyDo: LY_DO, nguon: ["S03"] });
  await L.dungNguoi(c, yen);
  const s3 = await mang(c, P(34), "S03");
  assert.equal((await tt(c, s3)).status, "merged", "NG0-AC-9 tiền đề: cặp S03 đã gộp");
  const h0 = await bam(c, { boTrangThai: true });
  await L.ghiCongTac(c, { bat: true, lyDo: LY_DO, nguon: ["S06"] });
  const kg = await L.dungNguoi(c, yen);
  const gopS06 = kg.theo_nguon.S06?.gop ?? 0;
  assert.equal(gopS06, 3, "NG0-AC-9 đối chứng dương: bật S06 phải gộp 3");
  const moc = await mocSuKien(c);
  const r = await L.luiGopNguon(c, "S06", { lyDo: "NG0-AC-9 thử lùi", out: () => {} });
  assert.equal((await tt(c, s3)).status, "merged", "NG0-AC-9 chạm người S03");
  assert.equal(r.tach, gopS06, `NG0-AC-9 số người tách ${r.tach} khác số gộp ${gopS06}`);
  for (const m of E1) {
    const k = await mang(c, m.so);
    const t = await tt(c, k);
    assert.deepEqual([t.status, t.merged_into], ["split", null], `NG0-AC-9 ${m.tk}: người mang số không về split`);
    const tach = (await suKien(c, k, "tach")).filter((e) => e.id > moc);
    assert.deepEqual(tach.map((e) => [e.reason, e.related_keys[0]]), [["NG0-AC-9 thử lùi", await dang(c, m.tk)]],
      `NG0-AC-9 ${m.tk}: phải đúng một sự kiện tach`);
    assert.equal((await tt(c, await dang(c, m.tk))).status, "active", `NG0-AC-9 ${m.tk}: người đăng đổi`);
  }
  const h1 = await bam(c, { boTrangThai: true });
  assert.deepEqual([h1.parties, h1.bi_danh, h1.vai], [h0.parties, h0.bi_danh, h0.vai], "NG0-AC-9 người, bí danh hay vai khác trước gộp");
  const ct = await L.congTacGop(c);
  assert.deepEqual([ct.S06, ct.S03], ["tat", "bat"], "NG0-AC-9 công tắc sau lùi: S06 phải tắt, S03 giữ");
  const k2 = await L.dungNguoi(c, yen);
  assert.equal(k2.gop, 0, "NG0-AC-9 lượt dựng sau lùi gộp lại");
}

test("NG0-AC-9 lùi hàng loạt S06: tách đúng số gộp, băm như trước gộp, S03 không chạm, công tắc tắt, lượt sau gộp 0", async () => {
  await withTx((c) => caAC9(c, LIB_THAT));
});

test("NG0-AC-9 đột biến lùi theo mọi lý do gộp: đỏ «chạm người S03»", async () => {
  await doTrenDotBien([DOT_BIEN.luiMoiLyDo], caAC9, /NG0-AC-9 chạm người S03/);
});
