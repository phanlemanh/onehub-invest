// tong-hop-nguoi.itest.mjs — hồ sơ tong-hop-theo-nguoi (NG1): bảng tổng hợp theo Người cuối (151, 430, lib/tong-hop-nguoi.mjs).
// Ca «NG1-AC-n/…» ứng với E1–E8 của _acceptance/tong-hop-theo-nguoi/evals.yaml; ca NG1-AC-9/* thử doiChieu (E9) trên fixture — thước
// E9 thật chạy trên DB máy thu (`--doi-chieu --thu-pha`), phần thuần ở tong-hop-nguoi-doi-chieu.test.mjs. Chạy trên DB của riêng lượt:
//   bash db/db-thu.sh oneinvest_suite_ng1 --chay-trong node --test --test-concurrency=1 pipeline/tests/tong-hop-nguoi.itest.mjs
// Khung NG0 (pipeline/scripts/gop-nguoi-s06.test.mjs): mỗi ca BEGIN…ROLLBACK, lược đồ riêng chép rỗng bảng cần dùng, view sale_offers,
// sellers + hàm phân xử chép, 068 + 070, dòng phat-bieu:cat-chuyen; thêm view s06_offer_project + offer_project chép vào lược đồ
// riêng (dự án của tin đi đường thật: phát biểu project_node_id trên bài + nút project), và migration 151 nạp trong giao dịch (bảng
// rơi vào lược đồ riêng). Tin cấy thẳng vào sale_offer_records (+ bài stg_zalo_posts cho S03/S05); người và vai do dungNguoi THẬT
// dựng — không viết tay party_roles. Chuỗi gộp nhiều bậc dựng bằng UPDATE parties (bộ dựng chỉ gộp một bậc). Mọi SĐT là số bịa.
// Mỗi phép đo có cặp hai chiều trên cùng fixture: 430 thật xanh, bản 430 đột biến (thay chuỗi đúng một chỗ) đỏ với thông điệp ghim
// tên ca; lỗi giữa chừng đo bằng bản chép lib có đột biến.
import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

import pg from "pg";

import { chotDbThu } from "../lib/db-thu-chot.mjs";
import { dungNguoi } from "../lib/danh-ba-nguoi.mjs";
import * as JOB from "../refresh-bait-gap.mjs";
import { khoaNgoaiDanhSach, khoaNguon, luocDoRieng } from "../lib/luoc-do-rieng.mjs";
import { nap068 } from "../lib/nap-068.mjs";
import { nap070 } from "../lib/nap-070.mjs";
import {
  COT_STATS, COT_WEEKS, SQL_430_STATS, SQL_430_WEEKS, buocTongHopNguoi, doiChieu, ketLuan, ngayVN, tachCau,
} from "../lib/tong-hop-nguoi.mjs";
import { ALIAS_KIND, KIND, OFFER_STATUS, REGISTRY_STATUS } from "../lib/vocab.generated.mjs";

// Rào DB thử TRƯỚC mọi kết nối: chỉ oneinvest_suite_*; thiếu DATABASE_URL thì bỏ qua cả tệp (không rơi về DB nào).
const DB_URL = chotDbThu({ ten: "tong-hop-nguoi", khiThieu: "bo-qua" });
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const LIB_TEP = join(ROOT, "pipeline/lib/tong-hop-nguoi.mjs");
const JOB_TEP = join(ROOT, "pipeline/refresh-bait-gap.mjs");
const SQL430_TEP = join(ROOT, "pipeline/sql/430_party_activity_stats.sql");
const MIG151 = readFileSync(join(ROOT, "db/migrations/151_party_activity_stats.sql"), "utf8");
const PROBE = tachCau(readFileSync(join(ROOT, "_acceptance/tong-hop-theo-nguoi/probes/dem-doc-lap.sql"), "utf8"));
const LAU = { timeout: 600_000 };

// ---- Khung giao dịch (cùng khuôn NG0) ----
// party_contacts, stg_s03_ho_so: bước Người thật của job (AC-8: dungLienLac, ghiLienLacHoSo) ghi hai bảng này.
const BANG = ["stg_chotot_ads", "stg_zalo_posts", "sale_offer_records", "field_assertions", "ops_audit", "party_contacts", "stg_s03_ho_so",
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

/** `mig`: văn bản migration 151 nạp vào lược đồ riêng (null = không nạp, cho ca CHUA-AP). */
async function withTx(fn, { mig = MIG151 } = {}) {
  const c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  try {
    await c.query("BEGIN");
    const { rows: [bd] } = await c.query(`SELECT to_regclass('public.area_aliases') IS NOT NULL AS co,
      to_regclass('public.offer_project') IS NOT NULL AS op, to_regclass('public.s06_offer_project') IS NOT NULL AS s06`);
    assert.ok(bd.op && bd.s06, "NG1 tiền đề: DB lượt thiếu view offer_project (105) / s06_offer_project (100)");
    const chiKhoa = bd.co ? [...CHI_KHOA, "area_aliases"] : CHI_KHOA;
    await khoaNguon(c, [...BANG, ...chiKhoa]);
    const sc = await luocDoRieng(c, BANG, { tienTo: "ng1" });
    await chepView(c, sc, "sale_offers");
    await chepView(c, sc, "sellers");
    await chepHamPhanXu(c, sc);
    await nap068(c);
    await nap070(c);
    await chepView(c, sc, "s06_offer_project");
    await chepView(c, sc, "offer_project");
    await c.query(`INSERT INTO ops_audit (actor, action) VALUES ('test', 'phat-bieu:cat-chuyen')`);
    if (mig !== null) await c.query(mig);
    const kq = await fn(c, { sc });
    assert.deepEqual(await khoaNgoaiDanhSach(c, [...BANG, ...chiKhoa]), [], "NG1 ca xin khoá bảng public giữa giao dịch: thêm bảng đó vào BANG");
    return kq;
  } finally {
    await c.query("ROLLBACK").catch(() => {});
    await c.end();
  }
}

// ---- Đột biến 430: mỗi mẫu thay phải khớp đúng một chỗ, không thì ca dừng (đột biến lệch mã) ----
function dotBien(sql, tu, thanh) {
  assert.equal(sql.split(tu).length, 2, `NG1 đột biến lệch mã: ${tu}`);
  return sql.replace(tu, () => thanh);
}
const THAT = Object.freeze({ stats: SQL_430_STATS, weeks: SQL_430_WEEKS });
const VN_TZ = "AT TIME ZONE 'Asia/Ho_Chi_Minh'";
const DOT_BIEN = {
  // E1: n_offers_active đếm cả bản ghi nghỉ
  boSongActive: () => ({ ...THAT, stats: dotBien(SQL_430_STATS, "WHERE song AND offer_status = 'active')", "WHERE offer_status = 'active')") }),
  // E1: biên 30 ngày lấy cả ngày as_of − 30
  bien30: () => ({ ...THAT, stats: dotBien(SQL_430_STATS, "ngay_vn > $1::date - 30", "ngay_vn >= $1::date - 30") }),
  // E1: người merged cũng có dòng
  boLocMerged: () => ({ ...THAT, stats: dotBien(SQL_430_STATS, "WHERE p.status <> 'merged'", "WHERE true") }),
  // E2: chỉ nối bậc một (người gộp vào người cuối trực tiếp)
  motBac: () => ({
    ...THAT,
    stats: dotBien(SQL_430_STATS,
      "SELECT p.party_key, ch.final_key FROM parties p JOIN chuoi ch ON p.merged_into = ch.party_key WHERE p.status = 'merged'",
      "SELECT p.party_key, p.merged_into FROM parties p JOIN parties q ON q.party_key = p.merged_into AND q.status <> 'merged' WHERE p.status = 'merged'"),
  }),
  // E3: hoà khu chọn last_seen cũ nhất
  hoaKhuCu: () => ({ ...THAT, stats: dotBien(SQL_430_STATS, "n DESC, moi_nhat DESC, area_id", "n DESC, moi_nhat ASC, area_id") }),
  // E3: tính cả dòng offer_project xung đột
  boMotDuAn: () => ({ ...THAT, stats: dotBien(SQL_430_STATS, "FROM offer_project WHERE status = 'mot_du_an'", "FROM offer_project") }),
  // E4: phân vị lấy cả tin nghỉ
  boSongGia: () => ({ ...THAT, stats: dotBien(SQL_430_STATS, "FROM tin WHERE song AND price_vnd > 0", "FROM tin WHERE price_vnd > 0") }),
  // E5: tuần theo UTC
  tuanUtc: () => ({
    stats: dotBien(SQL_430_STATS, `date_trunc('week', o.first_seen ${VN_TZ})`, "date_trunc('week', o.first_seen AT TIME ZONE 'UTC')"),
    weeks: dotBien(SQL_430_WEEKS, `date_trunc('week', o.first_seen ${VN_TZ})`, "date_trunc('week', o.first_seen AT TIME ZONE 'UTC')"),
  }),
  // E6: đảo trọng số hoạt động / liên hệ
  doiTrongSo: () => ({ ...THAT, stats: dotBien(SQL_430_STATS, "round(0.6 * hoat_dong + 0.4 * lien_he, 3)", "round(0.4 * hoat_dong + 0.6 * lien_he, 3)") }),
};
async function doTrenDotBien(sql, ca, mau) {
  await assert.rejects(withTx((c) => ca(c, sql)), mau);
}

/** Bản chép lib có đột biến (thư mục tạm): đường 430 và `pg` trỏ tuyệt đối về bản thật. */
async function libDotBien(tu, thanh) {
  const nha = mkdtempSync(join(tmpdir(), "ng1-dot-bien-"));
  let ma = readFileSync(LIB_TEP, "utf8");
  const thay = (a, b, ten) => {
    assert.equal(ma.split(a).length, 2, `NG1 đột biến lib lệch mã (${ten}): ${a}`);
    ma = ma.replace(a, () => b);
  };
  thay(`new URL("../sql/430_party_activity_stats.sql", import.meta.url)`, `new URL(${JSON.stringify(pathToFileURL(SQL430_TEP).href)})`, "đường 430");
  thay(`from "pg"`, `from ${JSON.stringify(pathToFileURL(createRequire(LIB_TEP).resolve("pg")).href)}`, "pg");
  thay(tu, thanh, "đột biến");
  ma = ma.replace(/from "\.\/([\w.-]+)"/g, (m, f) => `from "${pathToFileURL(join(dirname(LIB_TEP), f)).href}"`);
  writeFileSync(join(nha, "tong-hop-nguoi.mjs"), ma);
  return { L: await import(pathToFileURL(join(nha, "tong-hop-nguoi.mjs")).href), don: () => rmSync(nha, { recursive: true, force: true }) };
}

// ---- Fixture ----
const AS_OF = "2026-11-25"; // thứ Tư; tuần VN chứa nó bắt đầu thứ Hai 23/11; 30 ngày = ngày VN 27/10 … 25/11
const yen = { out: () => {} };
let soMa = 0;
const ma = (s) => `ng1-${s}-${++soMa}`;
/** SĐT bịa dạng E.164 (+849 + 8 số), dải riêng NG1. */
const P = (n) => `+8490007${String(n).padStart(4, "0")}`;
/** Giờ VN ('YYYY-MM-DDTHH:MM:SS') → chuỗi timestamptz. */
const vn = (s) => `${s}+07:00`;
const D = (s) => new Date(vn(s));
const q = async (c, sql, v = []) => (await c.query(sql, v)).rows;

/** Một bản ghi tin; khoá gốc = offer_id (khoá vai `<nguồn>:<offer_id>`). */
async function tin(c, { source, kind = KIND.sale, gia = null, khu = null, tt = OFFER_STATUS.active, nghi = false, dau, cuoi = dau,
  so = null, tk = null, bai = [] }) {
  const id = ma(`tin-${source}`);
  await c.query(
    `INSERT INTO sale_offer_records (offer_id, kind, price_vnd, area_id, offer_status, retired_at, retired_reason, first_seen, last_seen,
                                     source, originating_system_key, seller_phone, seller_ref, post_ids)
     VALUES ($1, $2, $3, $4, $5, CASE WHEN $6::boolean THEN now() END, CASE WHEN $6::boolean THEN 'het_trong_luot' END, $7, $8,
             $9, $1, $10, $11, $12)`,
    [id, kind, gia === null ? null : String(gia), khu, tt, nghi, vn(dau), vn(cuoi), source, so, tk ? `ct:${tk}` : null, bai]);
  return id;
}

/** Một bài S03 (openclaw-hook) hay S05 (apify-facebook) của người gửi `nguoiGui`. */
async function bai(c, source, nguoiGui) {
  const pid = ma("bai");
  await c.query(
    `INSERT INTO stg_zalo_posts (post_id, snapshot_id, agent_id, text, sender_id, sender_name, captured_at)
     VALUES ($1, 'hanoi__zalo__ng1', $2, 'bài NG1', $3, $4, now())`,
    [pid, source === "S05" ? "apify-facebook" : "openclaw-hook", nguoiGui, `Tên ${nguoiGui}`]);
  return pid;
}
const tinGui = async (c, source, nguoiGui, o) => tin(c, { ...o, source, bai: [await bai(c, source, nguoiGui)] });

async function nutDuAn(c, ten) {
  return Number((await c.query(`INSERT INTO asset_nodes (node_type, name, slug, parent_id) VALUES ('project', $1, $1, NULL) RETURNING id`,
    [ma(ten)])).rows[0].id);
}
/** Phát biểu dự án trên một bài (đường của offer_project 105: subject_key <S0x>:<post_id>, field project_node_id). */
async function phatBieuDuAn(c, source, postId, nodeId) {
  await c.query(`INSERT INTO field_assertions (subject_key, field, value, evidence_tier, method, rule_id, observed_at)
    VALUES ($1, 'project_node_id', $2, 'inferred', 'e1_rule', 'ng1-thu', now())`, [`${source}:${postId}`, String(nodeId)]);
}
/** Tin S03 của `nguoiGui`, mỗi dự án một bài mang phát biểu; không dự án thì một bài trơn. */
async function tinDuAn(c, nguoiGui, nodes, o) {
  const ps = [];
  for (const n of nodes.length ? nodes : [null]) {
    const p = await bai(c, "S03", nguoiGui);
    if (n !== null) await phatBieuDuAn(c, "S03", p, n);
    ps.push(p);
  }
  return tin(c, { ...o, source: "S03", bai: ps });
}

const nguoiBd = async (c, source, kind, value) => (await q(c,
  `SELECT object_key FROM registry_aliases WHERE source = $1 AND kind = $2 AND value = $3 AND retired_at IS NULL`,
  [source, kind, value]))[0]?.object_key ?? null;
const theoTk = (c, source, v) => nguoiBd(c, source, ALIAS_KIND.tai_khoan_nguon, v);
const theoSo = (c, source, so) => nguoiBd(c, source, ALIAS_KIND.sdt, so);
const gopTay = (c, tu, vao) => c.query(`UPDATE parties SET status = $3, merged_into = $2 WHERE party_key = $1`, [tu, vao, REGISTRY_STATUS.merged]);
const dong = async (c, k) => (await q(c, `SELECT * FROM party_activity_stats WHERE party_key = $1`, [k]))[0];
const chay = (c, sql = THAT, o = {}) => buocTongHopNguoi(c, { asOf: AS_OF, savepoint: true, log: () => {}, sqlStats: sql.stats, sqlWeeks: sql.weeks, ...o });

/** Chuẩn hoá để so: Date → ISO, chuỗi số (numeric, bigint) → số. */
const chuan = (v) => {
  if (v === null || v === undefined) return null;
  if (v instanceof Date) return v.toISOString();
  if (typeof v === "string" && /^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  return v;
};
/** So từng cột với số viết tay; thông điệp `<tên ca>: <cột>`. */
function kiem(ten, r, mong) {
  assert.ok(r, `${ten}: không có dòng`);
  for (const [cot, v] of Object.entries(mong)) assert.deepEqual(chuan(r[cot]), chuan(v), `${ten}: ${cot}`);
}
const KHONG_TIN = { n_offers_active: 0, n_offers_unknown: 0, n_offers_retired: 0, n_sale_active: 0, n_rent_active: 0, n_offers_new_30d: 0 };

// ---- AC-1 (E1) ----
/** Ma trận AC-1: người S06 (sống active · sống unknown · sống withdrawn · nghỉ · bán · thuê · biên 30 ngày), người S03 gửi bài có
 * số, người S03 theo số (0 tin), người S05 chỉ tin nghỉ, người S05 gộp tay vào người S05 khác. */
async function dungAC1(c) {
  const t = {};
  t.a = await tin(c, { source: "S06", tk: "6001", kind: KIND.sale, gia: 2e9, khu: "ng1-k1", dau: "2026-11-25T10:00:00", cuoi: "2026-11-25T12:00:00" });
  t.b = await tin(c, { source: "S06", tk: "6001", kind: KIND.rent_lt, gia: 8e6, khu: "ng1-k1", dau: "2026-10-27T00:00:00", cuoi: "2026-11-20T00:00:00" });
  t.c = await tin(c, { source: "S06", tk: "6001", kind: KIND.sale, gia: 3e9, khu: "ng1-k2", tt: OFFER_STATUS.unknown,
    dau: "2026-10-26T23:59:59", cuoi: "2026-11-01T00:00:00" });
  t.d = await tin(c, { source: "S06", tk: "6001", kind: KIND.sale, gia: 4e9, khu: "ng1-k2", nghi: true, dau: "2026-09-01T10:00:00", cuoi: "2026-09-05T10:00:00" });
  t.e = await tin(c, { source: "S06", tk: "6001", kind: KIND.rent_lt, gia: 9e6, tt: OFFER_STATUS.withdrawn, dau: "2026-08-01T10:00:00", cuoi: "2026-08-02T10:00:00" });
  t.f = await tinGui(c, "S03", "ng1-s3a", { kind: KIND.sale, gia: 1.5e9, khu: "ng1-k1", dau: "2026-11-20T10:00:00", so: P(1) });
  t.g = await tinGui(c, "S05", "ng1-s5a", { kind: KIND.rent_lt, gia: 6e6, khu: "ng1-k3", nghi: true, dau: "2026-10-01T10:00:00", cuoi: "2026-10-02T10:00:00" });
  t.h = await tinGui(c, "S05", "ng1-s5b", { kind: KIND.rent_lt, gia: 7e6, khu: "ng1-k3", dau: "2026-11-24T10:00:00" });
  t.i = await tinGui(c, "S05", "ng1-s5c", { kind: KIND.sale, gia: 2e9, khu: "ng1-k3", dau: "2026-11-23T10:00:00" });
  await dungNguoi(c, yen);
  const ng = {
    s6: await theoTk(c, "S06", "6001"), s3: await theoTk(c, "S03", "ng1-s3a"), so3: await theoSo(c, "S03", P(1)),
    s5a: await theoTk(c, "S05", "ng1-s5a"), s5b: await theoTk(c, "S05", "ng1-s5b"), s5c: await theoTk(c, "S05", "ng1-s5c"),
  };
  for (const [k, v] of Object.entries(ng)) assert.ok(v, `NG1-AC-1 tiền đề: dungNguoi không dựng người ${k}`);
  await gopTay(c, ng.s5b, ng.s5c);
  return { ng, t };
}

async function caAC1(c, sql) {
  const { ng } = await dungAC1(c);
  await chay(c, sql);
  const co = (await q(c, `SELECT party_key FROM party_activity_stats ORDER BY 1`)).map((r) => r.party_key);
  assert.ok(!co.includes(ng.s5b), "NG1-AC-1 người merged có dòng");
  const cuoi = (await q(c, `SELECT party_key FROM parties WHERE status <> $1 ORDER BY 1`, [REGISTRY_STATUS.merged])).map((r) => r.party_key);
  assert.deepEqual(co, cuoi, "NG1-AC-1 mỗi người cuối phải đúng một dòng");
  kiem("NG1-AC-1 S06 6001", await dong(c, ng.s6), {
    source: "S06", n_offers_active: 2, n_offers_unknown: 2, n_offers_retired: 1, n_sale_active: 2, n_rent_active: 2, n_offers_new_30d: 2,
    first_seen: D("2026-08-01T10:00:00"), last_seen: D("2026-11-25T12:00:00"),
  });
  kiem("NG1-AC-1 S03 người gửi có số", await dong(c, ng.s3), {
    source: "S03", ...KHONG_TIN, n_offers_active: 1, n_sale_active: 1, n_offers_new_30d: 1,
    first_seen: D("2026-11-20T10:00:00"), last_seen: D("2026-11-20T10:00:00"), contact_level: "suy_ra",
  });
  kiem("NG1-AC-1 S03 người theo số 0 tin", await dong(c, ng.so3), {
    source: "S03", ...KHONG_TIN, first_seen: null, last_seen: null, main_area_id: null, main_area_offers: null, n_areas: null,
    main_project_node_id: null, main_project_offers: null, n_projects: null, sale_price_p50: null, rent_price_p50: null,
    active_weeks_13: 0, contact_level: "xac_minh",
  });
  kiem("NG1-AC-1 S05 chỉ tin nghỉ", await dong(c, ng.s5a), {
    source: "S05", ...KHONG_TIN, n_offers_retired: 1, first_seen: D("2026-10-01T10:00:00"), last_seen: D("2026-10-02T10:00:00"),
    main_area_id: null, main_area_offers: null, n_areas: null, rent_price_p25: null, rent_price_p50: null, rent_price_p75: null,
    contact_level: "khong",
  });
  kiem("NG1-AC-1 S05 người nhận gộp", await dong(c, ng.s5c), {
    source: "S05", ...KHONG_TIN, n_offers_active: 2, n_sale_active: 1, n_rent_active: 1, n_offers_new_30d: 2,
  });
}

test("NG1-AC-1/ma-tran người S03, S05, S06: tám cột đếm bằng số viết tay, người 0 tin và người chỉ tin nghỉ có dòng, merged không dòng", LAU, async () => {
  await withTx((c) => caAC1(c, THAT));
});

test("NG1-AC-1/do-bo-retired đột biến n_offers_active đếm cả tin nghỉ: đỏ nêu cột n_offers_active", LAU, async () => {
  await doTrenDotBien(DOT_BIEN.boSongActive(), caAC1, /NG1-AC-1 .*: n_offers_active/);
});

test("NG1-AC-1/do-bien-30 đột biến biên 30 ngày lấy cả ngày as_of − 30: đỏ nêu cột n_offers_new_30d", LAU, async () => {
  await doTrenDotBien(DOT_BIEN.bien30(), caAC1, /NG1-AC-1 .*: n_offers_new_30d/);
});

test("NG1-AC-1/do-merged đột biến bỏ lọc người merged: đỏ «người merged có dòng»", LAU, async () => {
  await doTrenDotBien(DOT_BIEN.boLocMerged(), caAC1, /NG1-AC-1 người merged có dòng/);
});

// ---- AC-2 (E2) ----
/** Chuỗi C → B → A (C là người theo số, mang bí danh sdt), và một khoá tin có hai người gửi (A, D). */
async function dungAC2(c) {
  await tinGui(c, "S03", "ng1-a", { kind: KIND.sale, gia: 1e9, khu: "ng1-k1", dau: "2026-11-20T10:00:00" });
  const chung = await tin(c, { source: "S03", kind: KIND.sale, gia: 1.1e9, khu: "ng1-k1", dau: "2026-11-19T10:00:00",
    bai: [await bai(c, "S03", "ng1-a"), await bai(c, "S03", "ng1-d")] });
  await tinGui(c, "S03", "ng1-b", { kind: KIND.sale, gia: 1.2e9, khu: "ng1-k1", dau: "2026-11-21T10:00:00" });
  await tinGui(c, "S03", "ng1-b", { kind: KIND.rent_lt, gia: 9e6, khu: "ng1-k1", dau: "2026-11-21T11:00:00" });
  await tin(c, { source: "S03", kind: KIND.sale, gia: 1.3e9, khu: "ng1-k1", dau: "2026-11-22T10:00:00", so: P(21) });
  await dungNguoi(c, yen);
  const ng = { A: await theoTk(c, "S03", "ng1-a"), B: await theoTk(c, "S03", "ng1-b"), C: await theoSo(c, "S03", P(21)), D: await theoTk(c, "S03", "ng1-d") };
  for (const [k, v] of Object.entries(ng)) assert.ok(v, `NG1-AC-2 tiền đề: dungNguoi không dựng người ${k}`);
  const haiNguoi = (await q(c, `SELECT party_key FROM party_roles WHERE subject_key = $1 AND retracted_at IS NULL ORDER BY 1`, [`S03:${chung}`]))
    .map((r) => r.party_key);
  assert.deepEqual(haiNguoi, [ng.A, ng.D].sort(), "NG1-AC-2 tiền đề: khoá tin chung phải có vai của A và D");
  await gopTay(c, ng.B, ng.A);
  await gopTay(c, ng.C, ng.B);
  return ng;
}

async function caAC2(c, sql) {
  const ng = await dungAC2(c);
  await chay(c, sql);
  kiem("NG1-AC-2 hai bậc A", await dong(c, ng.A), {
    n_offers_active: 5, n_sale_active: 4, n_rent_active: 1, contact_level: "xac_minh",
  });
  kiem("NG1-AC-2 khoá tin hai người D", await dong(c, ng.D), { n_offers_active: 1, n_sale_active: 1, contact_level: "khong" });
  assert.equal(await dong(c, ng.B), undefined, "NG1-AC-2 người merged B có dòng");
  assert.equal(await dong(c, ng.C), undefined, "NG1-AC-2 người merged C có dòng");
}

test("NG1-AC-2/chuoi chuỗi C → B → A: tin B, C đếm vào A, bí danh sdt của C cho A xac_minh; khoá tin hai người đếm cho cả hai", LAU, async () => {
  await withTx((c) => caAC2(c, THAT));
});

test("NG1-AC-2/do-mot-bac đột biến chỉ nối bậc một: đỏ «hai bậc»", LAU, async () => {
  await doTrenDotBien(DOT_BIEN.motBac(), caAC2, /NG1-AC-2 hai bậc/);
});

// ---- AC-3 (E3) ----
/** Người P: khu KX 2 tin (cũ hơn) · KY 2 tin (mới hơn) · KZ 1 tin sống + 3 tin nghỉ · 1 tin không phường; dự án A 2 tin (cũ hơn) ·
 * B 2 tin (mới hơn) · 1 tin xung đột A+B. Người Q: hai khu, hai dự án hoà cả số tin lẫn last_seen → khoá nhỏ nhất. Người R: không
 * khu, không dự án. `dao`: đảo thứ tự chèn tin và nút. */
async function dungAC3(c, dao) {
  const nut = {};
  for (const k of dao ? ["B", "A"] : ["A", "B"]) nut[k] = await nutDuAn(c, `du-an-${k}`);
  const ds = [
    ["ng1-p3", { khu: "ng1-kx", cuoi: "2026-11-10T10:00:00" }, ["A"]],
    ["ng1-p3", { khu: "ng1-kx", cuoi: "2026-11-11T10:00:00" }, ["A"]],
    ["ng1-p3", { khu: "ng1-ky", cuoi: "2026-11-20T10:00:00" }, ["B"]],
    ["ng1-p3", { khu: "ng1-ky", cuoi: "2026-11-21T10:00:00" }, ["B"]],
    ["ng1-p3", { khu: "ng1-kz", cuoi: "2026-11-05T10:00:00" }, ["A", "B"]],
    ["ng1-p3", { khu: null, cuoi: "2026-11-22T10:00:00" }, []],
    ["ng1-p3", { khu: "ng1-kz", cuoi: "2026-11-23T10:00:00", nghi: true }, []],
    ["ng1-p3", { khu: "ng1-kz", cuoi: "2026-11-23T11:00:00", nghi: true }, []],
    ["ng1-p3", { khu: "ng1-kz", cuoi: "2026-11-23T12:00:00", nghi: true }, []],
    ["ng1-q3", { khu: "ng1-kb", cuoi: "2026-11-15T10:00:00" }, ["B"]],
    ["ng1-q3", { khu: "ng1-ka", cuoi: "2026-11-15T10:00:00" }, ["A"]],
    ["ng1-r3", { khu: null, cuoi: "2026-11-15T10:00:00" }, []],
  ];
  for (const [ai, o, duAn] of dao ? [...ds].reverse() : ds) {
    await tinDuAn(c, ai, duAn.map((k) => nut[k]), { kind: KIND.sale, gia: 1e9, dau: "2026-11-01T10:00:00", ...o });
  }
  await dungNguoi(c, yen);
  const ng = { P: await theoTk(c, "S03", "ng1-p3"), Q: await theoTk(c, "S03", "ng1-q3"), R: await theoTk(c, "S03", "ng1-r3") };
  for (const [k, v] of Object.entries(ng)) assert.ok(v, `NG1-AC-3 tiền đề: dungNguoi không dựng người ${k}`);
  const xd = await q(c, `SELECT count(*)::int AS n FROM offer_project WHERE status = 'xung_dot'`);
  assert.equal(xd[0].n, 1, "NG1-AC-3 tiền đề: đúng một tin xung đột dự án trong offer_project");
  return { ng, nut };
}

async function caAC3(c, sql, dao = false) {
  const { ng, nut } = await dungAC3(c, dao);
  await chay(c, sql);
  const nhan = (id) => (id === null ? null : Object.keys(nut).find((k) => nut[k] === Number(id)) ?? `la:${id}`);
  const p = await dong(c, ng.P);
  kiem("NG1-AC-3 P", p, { main_area_id: "ng1-ky", main_area_offers: 2, n_areas: 3 });
  assert.equal(nhan(p.main_project_node_id), "B", "NG1-AC-3 P: main_project_node_id");
  kiem("NG1-AC-3 P", p, { main_project_offers: 2, n_projects: 2 });
  const qq = await dong(c, ng.Q);
  kiem("NG1-AC-3 Q hoà trọn", qq, { main_area_id: "ng1-ka", main_area_offers: 1, n_areas: 2, main_project_offers: 1, n_projects: 2 });
  assert.equal(Number(qq.main_project_node_id), Math.min(nut.A, nut.B), "NG1-AC-3 Q hoà trọn: main_project_node_id phải là nút nhỏ nhất");
  kiem("NG1-AC-3 R không khu không dự án", await dong(c, ng.R), {
    n_offers_active: 1, main_area_id: null, main_area_offers: null, n_areas: null,
    main_project_node_id: null, main_project_offers: null, n_projects: null,
  });
  return {
    P: { khu: p.main_area_id, du_an: nhan(p.main_project_node_id), n_areas: p.n_areas, n_projects: p.n_projects },
    Q: { khu: qq.main_area_id, nut_nho: Number(qq.main_project_node_id) === Math.min(nut.A, nut.B) },
  };
}

test("NG1-AC-3/hoa luật hoà khu và dự án, n_areas, n_projects, NULL khi không có, xung đột không tính; đảo thứ tự chèn không đổi kết quả", LAU, async () => {
  const xuoi = await withTx((c) => caAC3(c, THAT, false));
  const nguoc = await withTx((c) => caAC3(c, THAT, true));
  assert.deepEqual(nguoc, xuoi, "NG1-AC-3 đảo thứ tự chèn đổi kết quả");
});

test("NG1-AC-3/do-hoa-khu đột biến hoà khu lấy last_seen cũ nhất: đỏ nêu main_area_id", LAU, async () => {
  await doTrenDotBien(DOT_BIEN.hoaKhuCu(), caAC3, /NG1-AC-3 P: main_area_id/);
});

test("NG1-AC-3/do-xung-dot đột biến tính cả offer_project xung đột: đỏ nêu n_projects", LAU, async () => {
  await doTrenDotBien(DOT_BIEN.boMotDuAn(), caAC3, /NG1-AC-3 P: n_projects/);
});

// ---- AC-4 (E4) ----
async function dungAC4(c) {
  const ban = { source: "S06", tk: "6401", kind: KIND.sale, khu: "ng1-k4", dau: "2026-11-01T10:00:00" };
  const thue = { ...ban, kind: KIND.rent_lt };
  for (const gia of [1e9, 2e9, 3e9, 4e9, 1.75e15]) await tin(c, { ...ban, gia });
  await tin(c, { ...ban, gia: null });
  await tin(c, { ...ban, gia: 100e9, nghi: true });
  await tin(c, { ...thue, gia: 5e6 });
  await tin(c, { ...thue, gia: 7e6, tt: OFFER_STATUS.unknown });
  await tin(c, { ...thue, gia: null });
  await tin(c, { ...ban, tk: "6402", gia: 1e9 });
  await dungNguoi(c, yen);
  const ng = { a: await theoTk(c, "S06", "6401"), b: await theoTk(c, "S06", "6402") };
  for (const [k, v] of Object.entries(ng)) assert.ok(v, `NG1-AC-4 tiền đề: dungNguoi không dựng người ${k}`);
  return ng;
}

async function caAC4(c, sql) {
  const ng = await dungAC4(c);
  await chay(c, sql);
  // Bán: tin sống có giá 1, 2, 3, 4 tỷ và 1.750 nghìn tỷ → percentile_cont 0,25/0,5/0,75 = 2, 3, 4 tỷ (cực trị không kéo).
  // Thuê: 5 và 7 triệu (gồm tin sống unknown) → 5,5 · 6 · 6,5 triệu. Tin thiếu giá và tin nghỉ không tính.
  kiem("NG1-AC-4 6401", await dong(c, ng.a), {
    sale_price_p25: 2e9, sale_price_p50: 3e9, sale_price_p75: 4e9,
    rent_price_p25: 5.5e6, rent_price_p50: 6e6, rent_price_p75: 6.5e6,
  });
  kiem("NG1-AC-4 6402 chỉ bán", await dong(c, ng.b), {
    sale_price_p25: 1e9, sale_price_p50: 1e9, sale_price_p75: 1e9, rent_price_p25: null, rent_price_p50: null, rent_price_p75: null,
  });
}

test("NG1-AC-4/gia p25/p50/p75 bán và thuê bằng số tính tay trên tin sống có giá; cực trị không kéo; không tin loại ra NULL", LAU, async () => {
  await withTx((c) => caAC4(c, THAT));
});

test("NG1-AC-4/do-tin-nghi đột biến phân vị lấy cả tin nghỉ: đỏ nêu sale_price_p25", LAU, async () => {
  await doTrenDotBien(DOT_BIEN.boSongGia(), caAC4, /NG1-AC-4 6401: sale_price_p25/);
});

// ---- AC-5 (E5) ----
/** Tin rải 14 tuần quanh as_of (giờ VN), gồm 23:30 Chủ nhật 22/11 (16:30Z) và 00:30 thứ Hai 23/11 (17:30Z Chủ nhật theo UTC). */
async function dungAC5(c) {
  const g = { source: "S06", tk: "6501", khu: "ng1-k5" };
  for (const [dau, kind] of [
    ["2026-08-25T10:00:00", KIND.sale], // tuần 24/08 — ngoài 13 tuần
    ["2026-09-01T10:00:00", KIND.rent_lt], // tuần 31/08 — tuần đầu của 13 tuần
    ["2026-10-14T10:00:00", KIND.sale], ["2026-10-15T10:00:00", KIND.rent_lt], // tuần 12/10
    ["2026-11-22T23:30:00", KIND.sale], // tuần 16/11 (23:30 Chủ nhật giờ VN)
    ["2026-11-23T00:30:00", KIND.sale], // tuần 23/11 (00:30 thứ Hai giờ VN)
    ["2026-11-25T23:59:59", KIND.rent_lt], // tuần 23/11, ngày as_of
  ]) await tin(c, { ...g, kind, gia: kind === KIND.sale ? 2e9 : 8e6, dau });
  await dungNguoi(c, yen);
  const k = await theoTk(c, "S06", "6501");
  assert.ok(k, "NG1-AC-5 tiền đề: dungNguoi không dựng người 6501");
  return k;
}

async function caAC5(c, sql) {
  const k = await dungAC5(c);
  await chay(c, sql);
  const tuan = await q(c, `SELECT week_start::text AS w, n_new_offers, n_new_sale, n_new_rent FROM party_activity_weeks
    WHERE party_key = $1 ORDER BY week_start`, [k]);
  const t16 = tuan.find((r) => r.w === "2026-11-16");
  assert.deepEqual(t16 && [t16.n_new_offers, t16.n_new_sale, t16.n_new_rent], [1, 1, 0], "NG1-AC-5 nửa đêm VN: tuần 2026-11-16");
  assert.deepEqual(tuan.map((r) => [r.w, r.n_new_offers, r.n_new_sale, r.n_new_rent]), [
    ["2026-08-24", 1, 1, 0], ["2026-08-31", 1, 0, 1], ["2026-10-12", 2, 1, 1], ["2026-11-16", 1, 1, 0], ["2026-11-23", 2, 1, 1],
  ], "NG1-AC-5 bảng tuần");
  kiem("NG1-AC-5 6501", await dong(c, k), { active_weeks_13: 4, n_offers_new_30d: 3 });
}

test("NG1-AC-5/tuan tuần giờ VN: 23:30 Chủ nhật vào tuần đó, bảng tuần thưa, đếm bán/thuê, active_weeks_13 bỏ tuần ngoài 13", LAU, async () => {
  await withTx((c) => caAC5(c, THAT));
});

test("NG1-AC-5/do-utc đột biến date_trunc theo UTC: đỏ «nửa đêm VN»", LAU, async () => {
  await doTrenDotBien(DOT_BIEN.tuanUtc(), caAC5, /NG1-AC-5 nửa đêm VN/);
});

// ---- AC-6 (E6) ----
const thuTu = (k) => new Date(Date.UTC(2026, 8, 2 + 7 * k)).toISOString().slice(0, 10); // thứ Tư 02/09 … 25/11
const MUC_HOAT_DONG = {
  H0: ["2026-05-01T10:00:00"], // ngoài 30 ngày và 13 tuần: hoạt động 0
  H1: Array(5).fill("2026-11-25T10:00:00"), // 5 tin mới, 1 tuần: 0,5·0,5 + 0,5·1/13
  H2: [...Array.from({ length: 13 }, (_, k) => `${thuTu(k)}T10:00:00`), ...Array(5).fill("2026-11-25T11:00:00")], // 10 tin 30 ngày, 13 tuần: 1
};
const MONG_HOAT_DONG = { H0: [0, 0], H1: [5, 1], H2: [10, 13] }; // [n_offers_new_30d, active_weeks_13]
const HOAT_DONG = { H0: 0, H1: 0.25 + 0.5 / 13, H2: 1 };
const LIEN_HE = { khong: 0, suy_ra: 0.5, xac_minh: 1 };
// round(0,6·hoạt động + 0,4·liên hệ, 3), viết tay
const DIEM = {
  khong: { H0: 0, H1: 0.173, H2: 0.6 },
  suy_ra: { H0: 0.2, H1: 0.373, H2: 0.8 },
  xac_minh: { H0: 0.4, H1: 0.573, H2: 1 },
};
const KHOA_EVIDENCE = ["active_weeks_13", "contact_level", "evidence_tier", "hoat_dong", "lien_he", "luat", "method", "n_offers_new_30d"];
const COT_GHIM = [...COT_STATS, "as_of", "run_id"];
const COT_GHIM_TUAN = [...COT_WEEKS, "as_of", "run_id"];
const COT_KHU_DU_AN = ["main_area_id", "main_area_offers", "main_project_node_id", "main_project_offers", "n_areas", "n_projects"];

/** Ba mức liên hệ × ba mức hoạt động: khong = người gửi S03 tin không số; suy_ra = người gửi S03 tin mang số (số thành người khác,
 * chưa gộp); xac_minh = người theo số (tin S03 không bài, chỉ số) mang bí danh sdt. */
async function dungAC6(c) {
  const ng = {};
  let i = 0;
  for (const lh of Object.keys(LIEN_HE)) {
    for (const h of Object.keys(MUC_HOAT_DONG)) {
      i++;
      for (const dau of MUC_HOAT_DONG[h]) {
        const o = { kind: KIND.sale, gia: 1e9, khu: "ng1-k6", dau };
        if (lh === "khong") await tinGui(c, "S03", `ng1-k-${h}`, o);
        else if (lh === "suy_ra") await tinGui(c, "S03", `ng1-s-${h}`, { ...o, so: P(600 + i) });
        else await tin(c, { ...o, source: "S03", so: P(700 + i) });
      }
      ng[`${lh}/${h}`] = { lh, h, i };
    }
  }
  await dungNguoi(c, yen);
  for (const x of Object.values(ng)) {
    x.k = x.lh === "khong" ? await theoTk(c, "S03", `ng1-k-${x.h}`)
      : x.lh === "suy_ra" ? await theoTk(c, "S03", `ng1-s-${x.h}`) : await theoSo(c, "S03", P(700 + x.i));
    assert.ok(x.k, `NG1-AC-6 tiền đề: dungNguoi không dựng người ${x.lh}/${x.h}`);
  }
  return ng;
}

async function caAC6(c, sql) {
  const ng = await dungAC6(c);
  await chay(c, sql);
  let soO = 0;
  for (const [ten, x] of Object.entries(ng)) {
    const r = await dong(c, x.k);
    const [n30, aw] = MONG_HOAT_DONG[x.h];
    kiem(`NG1-AC-6 ${ten}`, r, { contact_level: x.lh, n_offers_new_30d: n30, active_weeks_13: aw });
    const ev = r.potential_evidence;
    assert.deepEqual([ev.luat, ev.evidence_tier, ev.method], ["tiem-nang-v1", "inferred", "e1_rule"], `NG1-AC-6 ${ten}: nhãn phát biểu`);
    assert.deepEqual(Object.keys(ev).sort(), KHOA_EVIDENCE, `NG1-AC-6 ${ten}: khoá potential_evidence`);
    assert.deepEqual([Number(ev.hoat_dong), Number(ev.lien_he), ev.n_offers_new_30d, ev.active_weeks_13, ev.contact_level],
      [Number(HOAT_DONG[x.h].toFixed(4)), LIEN_HE[x.lh], n30, aw, x.lh], `NG1-AC-6 ${ten}: thành phần`);
    const diem = Number(r.potential_score);
    assert.ok(diem >= 0 && diem <= 1, `NG1-AC-6 ${ten}: điểm ngoài [0, 1]`);
    assert.equal(diem, DIEM[x.lh][x.h], `NG1-AC-6 điểm ${ten}`);
    soO++;
  }
  assert.equal(soO, 9, "NG1-AC-6 ma trận phải đủ 9 ô");
}

/** Danh sách cột ghim; không cột nào mang khu/dự án ngoài bốn cột chính + hai cột số tin của chúng. */
async function kiemCot(c, sc) {
  const cot = async (t) => (await q(c, `SELECT column_name FROM information_schema.columns WHERE table_schema = $1 AND table_name = $2
    ORDER BY ordinal_position`, [sc, t])).map((r) => r.column_name);
  const s = await cot("party_activity_stats");
  assert.deepEqual(s.filter((x) => /area|project|khu|du_an/.test(x)).sort(), COT_KHU_DU_AN, "NG1-AC-6 cột ghim: cột khu/dự án ngoài danh sách");
  assert.deepEqual(s, COT_GHIM, "NG1-AC-6 cột ghim: party_activity_stats");
  assert.deepEqual(await cot("party_activity_weeks"), COT_GHIM_TUAN, "NG1-AC-6 cột ghim: party_activity_weeks");
}

test("NG1-AC-6/diem ba mức liên hệ × ba mức hoạt động ra đúng điểm tiem-nang-v1 viết tay; evidence đủ thành phần, không khu/dự án", LAU, async () => {
  await withTx((c) => caAC6(c, THAT));
});

test("NG1-AC-6/do-trong-so đột biến đảo trọng số 0,6/0,4: đỏ «điểm»", LAU, async () => {
  await doTrenDotBien(DOT_BIEN.doiTrongSo(), caAC6, /NG1-AC-6 điểm/);
});

test("NG1-AC-6/cot danh sách cột ghim của hai bảng; 151 chạy lại không lỗi, lược đồ không đổi", LAU, async () => {
  await withTx(async (c, { sc }) => {
    await kiemCot(c, sc);
    await c.query(MIG151);
    await kiemCot(c, sc);
  });
});

test("NG1-AC-6/do-cot 151 đột biến thêm cột khu cố định: đỏ «cột ghim»", LAU, async () => {
  const tu = "  potential_evidence   jsonb       NOT NULL,\n";
  assert.equal(MIG151.split(tu).length, 2, "NG1 đột biến 151 lệch mã");
  const pha = MIG151.replace(tu, () => `${tu}  area_fit             numeric,\n`);
  await assert.rejects(withTx((c, { sc }) => kiemCot(c, sc), { mig: pha }), /NG1-AC-6 cột ghim/);
});

// ---- AC-7 (E7) ----
const bam = async (c) => (await q(c, `SELECT
  (SELECT md5(coalesce(string_agg((to_jsonb(s) - 'run_id')::text, ',' ORDER BY s.party_key), '')) FROM party_activity_stats s) AS stats,
  (SELECT md5(coalesce(string_agg((to_jsonb(w) - 'run_id')::text, ',' ORDER BY w.party_key, w.week_start), '')) FROM party_activity_weeks w) AS weeks`))[0];

/** Khoá tư vấn của bước có đang bị giữ không — thử lấy từ một kết nối khác (tự nhả khi câu xong). */
async function khoaRanh() {
  const k = new pg.Client({ connectionString: DB_URL });
  await k.connect();
  try {
    return (await k.query(`SELECT pg_try_advisory_xact_lock(hashtext('tong-hop-nguoi')) AS ok`)).rows[0].ok;
  } finally {
    await k.end();
  }
}

test("NG1-AC-7/chay-lai hai lượt cùng as_of: băm hai bảng (trừ run_id) bằng nhau; đối chứng đổi giá một tin thì băm đổi", LAU, async () => {
  await withTx(async (c) => {
    const { t } = await dungAC1(c);
    await dungAC5(c);
    const r1 = await chay(c, THAT, { runId: "ng1-luot-1" });
    const h1 = await bam(c);
    const r2 = await chay(c, THAT, { runId: "ng1-luot-2" });
    assert.deepEqual(r2, r1, "NG1-AC-7 chạy lại đổi số dòng");
    assert.deepEqual(await bam(c), h1, "NG1-AC-7 chạy lại đổi số");
    assert.deepEqual(await q(c, `SELECT DISTINCT run_id, as_of::text AS as_of FROM party_activity_stats`), [{ run_id: "ng1-luot-2", as_of: AS_OF }],
      "NG1-AC-7 lượt hai phải mang run_id và as_of của lượt");
    assert.ok(r1.stats > 0 && r1.weeks > 0, "NG1-AC-7 tiền đề: lượt có dòng");
    // đối chứng: phép băm nhạy — đổi giá một tin sống thì băm đổi
    await c.query(`UPDATE sale_offer_records SET price_vnd = 2500000000 WHERE offer_id = $1`, [t.a]);
    await chay(c, THAT, { runId: "ng1-luot-3" });
    assert.notDeepEqual((await bam(c)).stats, h1.stats, "NG1-AC-7 đối chứng: băm không nhạy với đổi giá");
  });
});

/** Lượt hai ném lỗi giữa DELETE và INSERT: hai bảng phải giữ dòng của lượt một; trong lỗi bảng đã rỗng và khoá đang giữ. */
async function caAC7Loi(c, buoc) {
  await dungAC1(c);
  assert.equal(await khoaRanh(), true, "NG1-AC-7 đối chứng: khoá tư vấn rảnh trước lượt");
  const r1 = await buoc(c, { asOf: AS_OF, savepoint: true, log: () => {} });
  assert.ok(r1.stats > 0, "NG1-AC-7 tiền đề: lượt một có dòng");
  const h1 = await bam(c);
  let trong = null;
  await assert.rejects(buoc(c, {
    asOf: AS_OF, savepoint: true, log: () => {},
    tiemLoi: async (cc) => {
      trong = { n: (await cc.query(`SELECT count(*)::int AS n FROM party_activity_stats`)).rows[0].n, ranh: await khoaRanh() };
      throw new Error("NG1 tiêm lỗi giữa DELETE và INSERT");
    },
  }), /NG1 tiêm lỗi/);
  assert.deepEqual(trong, { n: 0, ranh: false }, "NG1-AC-7 tiền đề: trong lỗi bảng đã xoá và khoá tư vấn đang giữ");
  assert.deepEqual(await bam(c), h1, "NG1-AC-7 lỗi giữa chừng: hai bảng không giữ dòng lượt trước");
}

test("NG1-AC-7/loi-giua lỗi giữa DELETE và INSERT lùi trọn: hai bảng giữ dòng lượt trước; khoá tư vấn giữ trong giao dịch", LAU, async () => {
  await withTx((c) => caAC7Loi(c, buocTongHopNguoi));
});

test("NG1-AC-7/do-loi-giua bản chép lib commit thay vì lùi khi lỗi: đỏ «lỗi giữa chừng»", LAU, async () => {
  const tu = "await c.query(lui).catch(() => {});";
  // đối chứng: bản chép KHÔNG đổi phải xanh — đỏ ở dưới là do đột biến, không do cách chép
  const chep = await libDotBien(tu, tu);
  try { await withTx((c) => caAC7Loi(c, chep.L.buocTongHopNguoi)); } finally { chep.don(); }
  const { L, don } = await libDotBien(tu, "await c.query(xong).catch(() => {});");
  try {
    await assert.rejects(withTx((c) => caAC7Loi(c, L.buocTongHopNguoi)), /NG1-AC-7 lỗi giữa chừng/);
  } finally {
    don();
  }
});

test("NG1-AC-7/chua-ap DB chưa có hai bảng: in CHUA-AP-151, trả chuaAp, không tạo bảng; đối chứng có bảng thì ghi", LAU, async () => {
  await withTx(async (c, { sc }) => {
    await c.query(`SET LOCAL search_path = ${sc}`); // giấu public: lược đồ riêng chưa nạp 151
    const log = [];
    const r = await buocTongHopNguoi(c, { asOf: AS_OF, savepoint: true, log: (s) => log.push(s) });
    assert.deepEqual(r, { chuaAp: true }, "NG1-AC-7 CHUA-AP: phải trả { chuaAp: true }");
    assert.ok(log.some((s) => s.startsWith("CHUA-AP-151")), `NG1-AC-7 CHUA-AP: không in CHUA-AP-151 (${log.join(" | ")})`);
    assert.equal((await q(c, `SELECT to_regclass('party_activity_stats') AS t`))[0].t, null, "NG1-AC-7 CHUA-AP: bước tự tạo bảng");
    await c.query(`SET LOCAL search_path = ${sc}, public`);
  }, { mig: null });
  const r = await withTx((c) => chay(c));
  assert.equal(typeof r.stats, "number", "NG1-AC-7 đối chứng: có bảng thì bước phải ghi");
});

test("NG1-AC-7/cli-chua-ap CLI trên DB không thấy hai bảng: in CHUA-AP-151, thoát 0; đối chứng thấy bảng thì --thu chạy, thoát 0", LAU, async () => {
  const env = { ...process.env, PGOPTIONS: "-c search_path=ng1_khong_co_luoc_do" };
  const r = spawnSync(process.execPath, [LIB_TEP, "--thu", "--as-of", AS_OF], { env, encoding: "utf8" });
  assert.equal(r.status, 0, `NG1-AC-7 CLI CHUA-AP thoát ${r.status}: ${r.stderr}`);
  assert.match(r.stdout, /^CHUA-AP-151/m, `NG1-AC-7 CLI CHUA-AP: stdout ${r.stdout}`);
  const k = new pg.Client({ connectionString: DB_URL });
  await k.connect();
  const coBang = (await k.query(`SELECT to_regclass('public.party_activity_stats') IS NOT NULL AS co`)).rows[0].co;
  await k.end();
  if (!coBang) return; // DB lượt không dựng từ migration của nhánh: không có đối chứng chiều có bảng
  const env2 = { ...process.env };
  delete env2.PGOPTIONS;
  const r2 = spawnSync(process.execPath, [LIB_TEP, "--thu", "--as-of", AS_OF], { env: env2, encoding: "utf8" });
  assert.equal(r2.status, 0, `NG1-AC-7 CLI đối chứng thoát ${r2.status}: ${r2.stderr}`);
  assert.doesNotMatch(r2.stdout, /CHUA-AP-151/, "NG1-AC-7 CLI đối chứng: có bảng mà vẫn in CHUA-AP-151");
  assert.match(r2.stdout, /ROLLBACK/, "NG1-AC-7 CLI đối chứng: --thu phải ROLLBACK");
});

test("NG1-AC-7/ngay-vn ngayVN theo giờ VN: 16:59:59Z còn ngày cũ, 17:00Z sang ngày mới", () => {
  assert.equal(ngayVN("2026-11-24T16:59:59Z"), "2026-11-24");
  assert.equal(ngayVN("2026-11-24T17:00:00Z"), "2026-11-25");
  assert.equal(ngayVN(new Date("2026-11-25T23:59:59+07:00")), "2026-11-25");
  assert.throws(() => ngayVN("không phải ngày"), /thời điểm không hợp lệ/);
});

// ---- Đếm độc lập trên fixture (thước của E9 thử trước trên DB lượt) ----
const chuan3 = (v) => {
  if (v === null || v === undefined) return null;
  if (v instanceof Date) return v.toISOString();
  const s = String(v);
  return /^-?\d+(\.\d+)?(e[+-]?\d+)?$/i.test(s) ? Number(Number(s).toFixed(3)) : s;
};

async function caDemDocLap(c, sql) {
  await dungAC3(c, false);
  await dungAC4(c);
  await dungAC5(c);
  await dungAC6(c);
  await dungAC1(c);
  await dungAC2(c);
  await chay(c, sql);
  await c.query(`SELECT set_config('ng1.as_of', $1, true)`, [AS_OF]);
  const lech = [];
  const bang = new Map((await q(c, `SELECT * FROM party_activity_stats`)).map((r) => [r.party_key, r]));
  const dl = new Map((await q(c, PROBE.nguoi)).map((r) => [r.party_key, r]));
  for (const k of new Set([...bang.keys(), ...dl.keys()])) {
    const a = bang.get(k);
    const b = dl.get(k);
    if (!a || !b) { lech.push(`${k}: thiếu ${a ? "bên đếm" : "bên bảng"}`); continue; }
    for (const cot of COT_STATS.filter((x) => x !== "potential_evidence")) {
      if (chuan3(a[cot]) !== chuan3(b[cot])) lech.push(`${k}.${cot}: bảng=${chuan3(a[cot])} đếm=${chuan3(b[cot])}`);
    }
    for (const cot of ["hoat_dong", "lien_he"]) {
      if (chuan3(a.potential_evidence?.[cot]) !== chuan3(b[cot])) lech.push(`${k}.evidence.${cot}: bảng=${a.potential_evidence?.[cot]} đếm=${b[cot]}`);
    }
  }
  const khoaTuan = (r) => `${r.party_key}|${r.week_start}|${r.n_new_offers}|${r.n_new_sale}|${r.n_new_rent}`;
  const tuanBang = (await q(c, `SELECT party_key, week_start::text AS week_start, n_new_offers, n_new_sale, n_new_rent FROM party_activity_weeks`))
    .map(khoaTuan).sort();
  const tuanDl = (await q(c, `SELECT party_key, week_start::text AS week_start, n_new_offers, n_new_sale, n_new_rent FROM (${PROBE.tuan}) x`))
    .map(khoaTuan).sort();
  const tb = new Set(tuanBang);
  const td = new Set(tuanDl);
  for (const x of tuanBang) if (!td.has(x)) lech.push(`tuần chỉ ở bảng: ${x}`);
  for (const x of tuanDl) if (!tb.has(x)) lech.push(`tuần chỉ ở đếm: ${x}`);
  assert.ok(bang.size > 20 && tuanBang.length > 20, "NG1-AC-1 dem-doc-lap tiền đề: fixture gộp quá ít dòng");
  assert.deepEqual(lech, [], `NG1-AC-1 dem-doc-lap: lệch ${lech.length} ô — ${lech.slice(0, 6).join("; ")}`);
}

test("NG1-AC-1/dem-doc-lap đếm độc lập (probes/dem-doc-lap.sql) khớp hai bảng trên fixture gộp AC-1…AC-6: 0 ô lệch", LAU, async () => {
  await withTx((c) => caDemDocLap(c, THAT));
});

test("NG1-AC-1/do-dem-doc-lap đột biến 430 chỉ nối bậc một: phép đối chiếu đỏ «dem-doc-lap: lệch»", LAU, async () => {
  await doTrenDotBien(DOT_BIEN.motBac(), caDemDocLap, /NG1-AC-1 dem-doc-lap: lệch/);
});

// ---- AC-9 (E9): doiChieu — câu 430 / bảng đã ghi so đếm độc lập bằng FULL JOIN trong SQL; thước thật chạy trên DB máy thu ----
/** Fixture gộp AC-1…AC-6 (cùng thứ tự caDemDocLap): có chuỗi gộp hai bậc, bí danh sdt trên người đã gộp, hoà khu, tuần quanh nửa đêm. */
async function dungGop(c) {
  await dungAC3(c, false);
  await dungAC4(c);
  await dungAC5(c);
  await dungAC6(c);
  await dungAC1(c);
  await dungAC2(c);
}

test("NG1-AC-9/doi-chieu câu 430 so đếm độc lập trên fixture gộp: 0 ô lệch, dòng = người cuối, khoá vai nối 100 %; thu-pha bỏ chuỗi gộp thì lệch", LAU, async () => {
  await withTx(async (c) => {
    await dungGop(c);
    const kq = await doiChieu(c, { asOf: AS_OF, trongGiaoDich: true });
    assert.deepEqual(ketLuan(kq), [], `NG1-AC-9 doi-chieu lành đỏ: ${ketLuan(kq).join("; ")}`);
    assert.ok(kq.dong > 20 && kq.dongTuan > 20, "NG1-AC-9 tiền đề: fixture gộp quá ít dòng");
    assert.equal(kq.dong, kq.nguoiCuoi, "NG1-AC-9 neo: số dòng khác số người cuối");
    assert.equal(kq.tiLeNoi, 1, "NG1-AC-9 fixture: mọi khoá vai do dungNguoi dựng từ tin phải nối được tin");
    assert.equal(kq.asOf, AS_OF);
    assert.ok(kq.phan.length > 0 && kq.phan.every((p) => /^S0\d$/.test(p.source) && Number.isInteger(p.n)), "NG1-AC-9 bảng in: chỉ mã S0x và số đếm");
    assert.equal(kq.phan.reduce((t, p) => t + p.n, 0), kq.dong, "NG1-AC-9 bảng in không cộng đủ số dòng");
    // chiều đỏ: cùng fixture, 430 bỏ chuỗi gộp → tin B, C và bí danh sdt của C không về A
    const pha = await doiChieu(c, { asOf: AS_OF, trongGiaoDich: true, thuPha: true });
    assert.deepEqual(ketLuan(pha, { thuPha: true }), [], "NG1-AC-9 thu-pha: 430 bỏ chuỗi gộp mà đối chiếu không lệch (thước mù)");
    assert.match(ketLuan(pha).join("; "), /lệch n_offers_\w+=\d+/, `NG1-AC-9 thu-pha không nêu cột đếm tin lệch: ${ketLuan(pha).join("; ")}`);
    assert.ok(pha.lech.contact_level > 0, "NG1-AC-9 thu-pha: bí danh sdt trên người đã gộp phải làm lệch contact_level");
  });
});

test("NG1-AC-9/doi-chieu-bang --bang so hai bảng đã ghi: 0 ô lệch; đối chứng sửa một ô, xoá một dòng tuần thì đỏ nêu cột và dòng thiếu", LAU, async () => {
  await withTx(async (c) => {
    await dungGop(c);
    await chay(c);
    const kq = await doiChieu(c, { bang: true, trongGiaoDich: true });
    assert.deepEqual(ketLuan(kq), [], `NG1-AC-9 --bang lành đỏ: ${ketLuan(kq).join("; ")}`);
    assert.equal(kq.asOf, AS_OF, "NG1-AC-9 --bang: mốc phải lấy từ cột as_of của bảng");
    await c.query(`UPDATE party_activity_stats SET n_offers_active = n_offers_active + 1
                    WHERE party_key = (SELECT min(party_key) FROM party_activity_stats)`);
    await c.query(`DELETE FROM party_activity_weeks
                    WHERE (party_key, week_start) = (SELECT party_key, week_start FROM party_activity_weeks ORDER BY 1, 2 LIMIT 1)`);
    const hong = await doiChieu(c, { bang: true, trongGiaoDich: true });
    assert.deepEqual(hong.lech, { n_offers_active: 1 }, "NG1-AC-9 --bang đối chứng: ô sửa tay không hiện ở cột n_offers_active");
    assert.deepEqual(hong.thieuChiTiet, { stats_chi_bang: 0, stats_chi_dem: 0, weeks_chi_bang: 0, weeks_chi_dem: 1 },
      "NG1-AC-9 --bang đối chứng: dòng tuần xoá tay không hiện ở phía đếm");
    assert.deepEqual(ketLuan(hong), ["lệch n_offers_active=1", "thiếu 1 dòng ở một phía"]);
    // as_of khác mốc của bảng thì cột as_of lệch trọn
    const khacMoc = await doiChieu(c, { bang: true, trongGiaoDich: true, asOf: "2026-11-24" });
    assert.equal(khacMoc.lech.as_of, khacMoc.dong, "NG1-AC-9 --bang: as_of khác mốc phải lệch mọi dòng");
  });
});

test("NG1-AC-9/chua-ap DB chưa có hai bảng 151: đối chiếu câu 430 vẫn chạy xanh (chỉ cần SELECT); --bang ném CHUA-AP-151", LAU, async () => {
  await withTx(async (c, { sc }) => {
    await dungGop(c);
    await c.query(`SET LOCAL search_path = ${sc}`); // giấu public: lược đồ riêng chưa nạp 151
    assert.equal((await q(c, `SELECT to_regclass('party_activity_stats') AS t`))[0].t, null, "NG1-AC-9 tiền đề: còn thấy bảng 151");
    const kq = await doiChieu(c, { asOf: AS_OF, trongGiaoDich: true });
    assert.deepEqual(ketLuan(kq), [], `NG1-AC-9 chưa áp 151 mà đối chiếu câu 430 đỏ: ${ketLuan(kq).join("; ")}`);
    await assert.rejects(doiChieu(c, { bang: true, trongGiaoDich: true }), /^Error: CHUA-AP-151/);
    await c.query(`SET LOCAL search_path = ${sc}, public`);
  }, { mig: null });
});

// ---- AC-8: job đêm gọi bước tổng hợp SAU danh bạ Người, giao dịch riêng; lỗi thì job đỏ nêu tên bước, Người không lùi ----
/** Bản chép refresh-bait-gap có đột biến (thư mục tạm): mọi import tương đối và `pg` trỏ tuyệt đối về bản thật. */
async function jobDotBien(tu, thanh) {
  const nha = mkdtempSync(join(tmpdir(), "ng1-job-dot-bien-"));
  let ma = readFileSync(JOB_TEP, "utf8");
  assert.equal(ma.split(tu).length, 2, `NG1 đột biến job lệch mã: ${tu}`);
  ma = ma.replace(tu, () => thanh);
  ma = ma.replace(`from "pg"`, `from ${JSON.stringify(pathToFileURL(createRequire(JOB_TEP).resolve("pg")).href)}`);
  ma = ma.replace(/from "\.\/([\w./-]+)"/g, (m, f) => `from "${pathToFileURL(join(dirname(JOB_TEP), f)).href}"`);
  writeFileSync(join(nha, "refresh-bait-gap.mjs"), ma);
  return { M: await import(pathToFileURL(join(nha, "refresh-bait-gap.mjs")).href), don: () => rmSync(nha, { recursive: true, force: true }) };
}

const JOB_DOT_BIEN = {
  nuotLoi: [
    "    } catch (e) {\n      console.error(`tong-hop-nguoi: ${e.message}`);\n      process.exitCode = 1;\n    }",
    "    } catch {\n      // nuốt lỗi\n    }",
  ],
  truocDem: ["    await dem(c);\n", "    try { await tongHop(c); } catch { /* sớm */ }\n    await dem(c);\n"],
};

/** Chạy main() của job trên client của ca; trả { ma, loi, goi } và trả exitCode về như cũ. */
async function chayJob(M, c, { loiTongHop }) {
  const goi = [];
  const loi = [];
  const cuErr = console.error;
  const cuLog = console.log;
  const cuMa = process.exitCode;
  let ma;
  console.error = (...a) => loi.push(a.join(" "));
  console.log = () => {};
  try {
    process.exitCode = 0;
    await M.main({
      client: c,
      dem: async (k) => { goi.push("dem"); await JOB.buocDem(k, { savepoint: true, runId: "ng1-ac8" }); },
      tongHop: async (k) => {
        goi.push("tongHop");
        return buocTongHopNguoi(k, {
          asOf: AS_OF, savepoint: true, log: () => {},
          tiemLoi: loiTongHop ? async () => { throw new Error("tiêm lỗi NG1-AC-8"); } : undefined,
        });
      },
      vatThe: async () => { goi.push("vatThe"); },
    });
    ma = process.exitCode;
  } finally {
    console.error = cuErr;
    console.log = cuLog;
    process.exitCode = cuMa;
  }
  return { ma, loi, goi };
}

async function caAC8(c, M) {
  await tin(c, { source: "S06", tk: "6801", kind: KIND.sale, gia: 2e9, khu: "ng1-k1", dau: "2026-11-25T10:00:00" });
  await tinGui(c, "S05", "ng1-s5-ac8", { kind: KIND.rent_lt, gia: 7e6, khu: "ng1-k3", dau: "2026-11-24T10:00:00" });
  // Lượt 1: bước tổng hợp lỗi giữa DELETE và INSERT.
  const r1 = await chayJob(M, c, { loiTongHop: true });
  assert.deepEqual(r1.goi, ["dem", "tongHop", "vatThe"],
    `NG1-AC-8 thứ tự bước: ${r1.goi.join(" → ")}`);
  assert.notEqual(r1.ma ?? 0, 0, "NG1-AC-8 bước tổng hợp lỗi mà job thoát 0");
  assert.ok(r1.loi.some((l) => l.includes("tong-hop-nguoi")), `NG1-AC-8 stderr không nêu tong-hop-nguoi: ${r1.loi.join(" | ")}`);
  const vai = Number((await q(c, `SELECT count(*) AS n FROM party_roles WHERE retracted_at IS NULL`))[0].n);
  assert.ok(vai >= 2, `NG1-AC-8 danh bạ Người của lượt bị lùi (vai ${vai})`);
  assert.equal(Number((await q(c, `SELECT count(*) AS n FROM party_activity_stats`))[0].n), 0, "NG1-AC-8 lượt lỗi vẫn để lại dòng tổng hợp");
  // Lượt 2: bộ thật không lỗi → có dòng cho mọi người cuối, job thoát 0.
  const r2 = await chayJob(M, c, { loiTongHop: false });
  assert.equal(r2.ma ?? 0, 0, `NG1-AC-8 lượt lành thoát ${r2.ma}: ${r2.loi.join(" | ")}`);
  const [d] = await q(c, `SELECT (SELECT count(*) FROM party_activity_stats) AS s,
    (SELECT count(*) FROM parties WHERE status <> $1) AS p`, [REGISTRY_STATUS.merged]);
  assert.ok(Number(d.s) > 0 && Number(d.s) === Number(d.p), `NG1-AC-8 lượt lành: ${d.s} dòng ≠ ${d.p} người cuối`);
}

test("NG1-AC-8/job job đêm: tổng hợp chạy sau danh bạ Người; lỗi → thoát khác 0 nêu tong-hop-nguoi, Người không lùi; lượt lành ghi đủ", LAU, async () => {
  await withTx((c) => caAC8(c, JOB));
});

test("NG1-AC-8/do-nuot-loi đột biến job nuốt lỗi bước tổng hợp: đỏ «job thoát 0»", LAU, async () => {
  const { M, don } = await jobDotBien(...JOB_DOT_BIEN.nuotLoi);
  try {
    await assert.rejects(withTx((c) => caAC8(c, M)), /NG1-AC-8 bước tổng hợp lỗi mà job thoát 0/);
  } finally { don(); }
});

test("NG1-AC-8/do-truoc-dem đột biến job gọi tổng hợp trước danh bạ Người: đỏ «thứ tự bước»", LAU, async () => {
  const { M, don } = await jobDotBien(...JOB_DOT_BIEN.truocDem);
  try {
    await assert.rejects(withTx((c) => caAC8(c, M)), /NG1-AC-8 thứ tự bước/);
  } finally { don(); }
});
