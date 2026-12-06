// pl38-gieo.mjs — mồi chung của bài kiểm PL38 (s06-duoi-toi-invest-trong-nhip). Số điện thoại, tên đường, tên nguồn đều bịa.
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { mkdtempSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import pg from "pg";

export const PIPE = join(dirname(fileURLToPath(import.meta.url)), "..");
export const TRONG_CUM = !!process.env.DB_THU_CONTAINER && !!process.env.DATABASE_URL;
process.env.S06_SO_LUOT ??= join(mkdtempSync(join(tmpdir(), "pl38-so-")), "so.jsonl"); // nhật ký lượt của bài kiểm không rơi vào pipeline/logs
export const TEN_NGUON_GIA = "Nguonthugia";
const SNAP = "pl38-snap";

export async function moClient() {
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  return c;
}

const URL_LUOT = process.env.DATABASE_URL; // DB của lượt; bộ kiểm này không nối vào nó và không chép từ nó
const urlDb = (ten) => { const u = new URL(URL_LUOT); u.pathname = `/${ten}`; return u.toString(); };
async function quanTri(fn) {
  const sys = new pg.Client({ connectionString: urlDb("postgres") });
  await sys.connect();
  try { return await fn(sys); } finally { await sys.end(); }
}
const daTao = new Set(); // DB do chính bộ này vừa tạo
/** Tên được phép xoá: đúng khuôn tên và do chính bộ này tạo; khác thì ném trước khi gửi câu nào. */
export function kiemTenXoa(ten, tao = daTao) {
  if (typeof ten !== "string" || !/^oneinvest_suite_pl38_[a-z0-9_]+$/.test(ten)) throw new Error(`pl38-gieo: từ chối xoá DB «${ten}» (sai khuôn tên)`);
  if (!tao.has(ten)) throw new Error(`pl38-gieo: từ chối xoá DB «${ten}» (bộ này không tạo)`);
  return ten;
}
async function taoDb(sys, ten, mau) {
  await sys.query(`CREATE DATABASE ${ten} TEMPLATE ${mau}`);
  daTao.add(ten);
}
export async function xoaDb(sys, ten, tao = daTao) {
  await sys.query(`DROP DATABASE IF EXISTS ${kiemTenXoa(ten, tao)} WITH (FORCE)`);
  tao.delete(ten);
}
let khuon = null;
/**
 * Khuôn riêng của bộ: DB mới dựng từ migration bằng ci-db-init (như DB của lượt), rồi khoá kết nối. Không chép từ DB của lượt:
 * lượt 03/12 trên M5 có một kết nối khác nằm sẵn ở đó (chưa biết của ai), CREATE DATABASE … TEMPLATE từ chối.
 */
async function dungKhuon() {
  if (khuon) return;
  const ten = `oneinvest_suite_pl38_khuon_${process.pid}`;
  await quanTri((sys) => taoDb(sys, ten, "template0"));
  khuon = ten;
  const r = spawnSync(process.execPath, [join(PIPE, "../scripts/ci-db-init.mjs")], { env: { ...process.env, DATABASE_URL: urlDb(ten) }, encoding: "utf8" });
  assert.equal(r.status, 0, `dựng khuôn từ migration lỗi: ${(r.stdout + r.stderr).slice(-600)}`);
  await quanTri((sys) => sys.query(`ALTER DATABASE ${ten} ALLOW_CONNECTIONS false`));
}
let demDb = 0;
let dbCa = null;
/** Một DB mới tinh chép từ khuôn cho mỗi ca (field_assertions chỉ thêm, trigger 045: không dọn bảng được). Đặt DATABASE_URL về DB ấy. */
async function dbMoi(cu) {
  assert.ok(TRONG_CUM, "chỉ chạy dưới db/db-thu.sh … --chay-trong");
  await dungKhuon();
  await cu?.end().catch(() => {});
  const moi = `oneinvest_suite_pl38_${process.pid}_${++demDb}`;
  await quanTri(async (sys) => {
    if (dbCa) await xoaDb(sys, dbCa); // DB của ca trước
    dbCa = null;
    await taoDb(sys, moi, khuon);
    dbCa = moi;
  });
  process.env.DATABASE_URL = urlDb(moi);
  return moClient();
}
/** Cuối bộ: đóng kết nối của ca cuối, xoá DB ca cuối và khuôn. */
export async function donBo(c) {
  await c?.end().catch(() => {});
  if (!TRONG_CUM || !khuon) return;
  await quanTri(async (sys) => {
    if (dbCa) await xoaDb(sys, dbCa);
    await xoaDb(sys, khuon);
  });
}

/** Nền của một ca trên DB mới: thị trường, một phường, sổ nguồn giả, cổng cắt chuyển. Đóng `cu`, trả kết nối mới. */
export async function gieoNen(cu) {
  const c = await dbMoi(cu);
  await c.query(`INSERT INTO areas (id, region_type, name, country_code) VALUES ('vn-hcmc', 'market', 'TP. Hồ Chí Minh', 'vn') ON CONFLICT (id) DO NOTHING`);
  await c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code, meta)
    VALUES ('vn-hcmc-phuong-thu', 'vn-hcmc', 'submarket', 'Phường Thử', 'vn', '{"source":"osm-phuong"}') ON CONFLICT (id) DO NOTHING`);
  await c.query(`INSERT INTO source_registry (code, real_name, label_vi) VALUES ('S99', $1, 'thử')
    ON CONFLICT (code) DO UPDATE SET real_name = EXCLUDED.real_name`, [TEN_NGUON_GIA]);
  await c.query(`INSERT INTO ops_audit (actor, action, detail) VALUES ('test:pl38', 'phat-bieu:cat-chuyen', '{}')`);
  await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ($1, 'hcmc', 'chotot',
    '{"coverage":{"notes":["thu-duoi 1000/u"]}}') ON CONFLICT (snapshot_id) DO NOTHING`, [SNAP]);
  return c;
}

/** Một tin thô S06. */
export async function tin(c, id, o = {}) {
  const { loai = "u", gia = 8_000_000, m2 = 40, phuong = "Phường Thử", vung = "vn-hcmc", tk = `tk${id}`, so = null, an = false,
    duong, payload = {}, luc = "2026-12-01T00:00:00Z" } = o;
  const p = { ...(tk === null ? {} : { account_id: tk }), ...(an ? { phone_hidden: true } : {}),
    ...(duong === undefined ? {} : { street_name: duong }), ...payload };
  await c.query(`INSERT INTO stg_chotot_ads (list_id, region_v2, city_code, category, ad_type, subject, price, size_m2, rooms,
      area_name, ward_name_v3, seller, payload, snapshot_id, list_time)
    VALUES ($1, 13000, $2, 1010, $3, 'Tin thử', $4, $5, 2, 'Quận Thử', $6, $7, $8, $9, $10)
    ON CONFLICT (list_id) DO UPDATE SET price = EXCLUDED.price, seller = EXCLUDED.seller, payload = EXCLUDED.payload`,
  [id, vung, loai, gia, m2, phuong, JSON.stringify({ full_name: "Người Thử", ...(so ? { phone: so } : {}) }), JSON.stringify(p), SNAP, luc]);
}

/** `ids` là khoá tự tăng của phát biểu (dãy số không lùi theo ROLLBACK): so số lượng, không so giá trị. */
const boIds = (fp) => Object.fromEntries(Object.entries(fp ?? {}).map(([k, v]) => [k, v && Array.isArray(v.ids) ? { ...v, ids: v.ids.length } : v]));
const COT_GIO = /^(created_at|updated_at|resolved_at)$/;
/** Ảnh hai bảng: mọi cột của tin trừ cột giờ ghi; mọi phát biểu sống trừ id và giờ ghi. Trả { tin, phatBieu, soCot }. */
export async function chup(c) {
  const r = (await c.query("SELECT offer_id, to_jsonb(r) j FROM sale_offer_records r ORDER BY offer_id")).rows;
  const tinMap = Object.fromEntries(r.map(({ offer_id, j }) => [offer_id,
    Object.fromEntries(Object.entries(j).filter(([k]) => !COT_GIO.test(k)).map(([k, v]) => [k, k === "field_provenance" ? boIds(v) : v]))]));
  const phatBieu = (await c.query(`SELECT subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at
      FROM field_assertions WHERE retracted_at IS NULL ORDER BY subject_key, field, method, value, rule_id`)).rows;
  return { tin: tinMap, phatBieu, soCot: r.length ? Object.keys(tinMap[r[0].offer_id]).length : 0 };
}

let dem = 0;
/** Nạp bản sao đột biến của một tệp pipeline, xoá tệp ngay sau khi nạp. `thay`: các cặp [cũ, mới]. */
export async function banSao(tuongDoi, thay) {
  const tep = join(PIPE, tuongDoi);
  let ma = readFileSync(tep, "utf8");
  for (const [cu, moi] of thay) {
    assert.ok(ma.includes(cu), `đột biến không khớp mã nguồn: «${cu}»`);
    ma = ma.replace(cu, () => moi);
  }
  const sao = tep.replace(/\.mjs$/, `.dotbien-${process.pid}-${++dem}.mjs`);
  writeFileSync(sao, ma);
  try {
    return await import(pathToFileURL(sao).href);
  } finally {
    unlinkSync(sao);
  }
}

/** Chạy `fn` với console.log tắt, trả { kq, log }. */
export async function im(fn) {
  const log = [];
  const goc = console.log;
  console.log = (...a) => log.push(a.join(" "));
  try {
    return { kq: await fn(), log };
  } finally {
    console.log = goc;
  }
}
