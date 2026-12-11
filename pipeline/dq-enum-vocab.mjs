// dq-enum-vocab.mjs — G-1 Lô 2: kiểm enum sale_offers đúng controlled
// vocabulary khai trong mappings.yaml (ADR-0011 Qđ 3.6 — field không có
// DQ check coi như chưa hoàn thành). Đổ kết quả vào dq_check_results,
// /ops/quality hiển thị cùng các trụ DQ khác.
import { readFileSync, realpathSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import pg from "pg";
import YAML from "yaml";
import { VOCAB } from "./lib/vocab.generated.mjs";

const DB_URL =
  process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";

// Cột enum kiểm theo sổ từ vựng (PL6 — pipeline/mappings.yaml `enums:` → vocab.generated.mjs): bảng · cột · trục.
export const KIEM_ENUM = Object.freeze([
  { bang: "sale_offers", cot: "kind", truc: "kind" },
  { bang: "sale_offers", cot: "confidence", truc: "confidence" },
  { bang: "sale_offers", cot: "price_tier", truc: "price_tier" },
  { bang: "sale_offers", cot: "property_type", truc: "property_type" },
  // Danh bạ Người (DB2b, 055): check_name trùng `enum-vocab:kind` của sale_offers — /ops/quality phân biệt theo entity.
  { bang: "parties", cot: "status", truc: "registry_status" },
  { bang: "registry_aliases", cot: "kind", truc: "alias_kind" },
  { bang: "registry_events", cot: "kind", truc: "registry_event_kind" },
  { bang: "party_roles", cot: "role", truc: "party_role" },
  // Sổ liên lạc của Người (enrich-nguoi-s03, 079).
  { bang: "party_contacts", cot: "kind", truc: "contact_kind" },
  { bang: "party_contacts", cot: "rule_id", truc: "contact_rule" },
  // Danh bạ vật thể (danh-ba-toa-truc-can, 082; ADR-0011 Qđ 3.6): trạng thái, bậc dòng danh mục của ba bảng; trường và
  // phương pháp phát biểu (builder_name, area_id, registry_inherit). Bảng chưa có (máy thu chưa áp 082) → bỏ qua.
  { bang: "buildings", cot: "status", truc: "registry_status" },
  { bang: "buildings", cot: "catalog_tier", truc: "catalog_tier" },
  { bang: "stacks", cot: "status", truc: "registry_status" },
  { bang: "stacks", cot: "catalog_tier", truc: "catalog_tier" },
  { bang: "units", cot: "status", truc: "registry_status" },
  { bang: "units", cot: "catalog_tier", truc: "catalog_tier" },
  { bang: "field_assertions", cot: "field", truc: "assertion_field" },
  { bang: "field_assertions", cot: "method", truc: "assertion_method" },
]);

/**
 * Kiểm một cột enum đúng sổ từ vựng, ghi một dòng dq_check_results (check_name `enum-vocab:<cột>`, entity `<bảng>`).
 * @param {import("pg").Client} c
 * @param {{ bang: string, cot: string, truc: string }} muc một phần tử của KIEM_ENUM
 * @returns {Promise<{ status: "pass" | "fail", bad: number }>}
 */
export async function kiemEnum(c, { bang, cot: col, truc }) {
  const allowed = [...VOCAB[truc]];
  const { rows } = await c.query(
    `SELECT count(*)::int AS bad, min(${col}) AS sample_bad FROM ${bang}
     WHERE ${col} IS NOT NULL AND ${col} <> ALL($1::text[])`,
    [allowed],
  );
  const bad = rows[0].bad;
  const status = bad === 0 ? "pass" : "fail";
  await c.query(
    `INSERT INTO dq_check_results (check_name, entity, status, detail)
     VALUES ($1, $2, $3, $4)`,
    [
      `enum-vocab:${col}`,
      bang,
      status,
      bad === 0
        ? `0 giá trị ngoài vocabulary (${allowed.join("|")})`
        : `${bad} giá trị ngoài vocabulary, ví dụ: ${rows[0].sample_bad}`,
    ],
  );
  return { status, bad };
}

// Thuộc tính dự án, phân khu, toà (DA15, 171): trường → nơi ghi được phép. Đọc từ khối node_attributes của mappings.yaml.
const SO_NUT = YAML.parse(readFileSync(new URL("./mappings.yaml", import.meta.url), "utf8")).node_attributes.fields;
export const KIEM_TRUONG_NOI = Object.freeze(Object.fromEntries(Object.entries(SO_NUT).map(([f, v]) => [f, v.noi])));

// Trường có giá trị chọn từ danh sách của sổ: trục khai ở `truc` (documents_available → project_documents, 171), không thì
// trục cùng tên. Chỉ xét phát biểu ở dự án, phân khu, toà — ở tin, documents_available theo trục của TS1 (169).
export const KIEM_TRUONG_TRUC = Object.freeze(Object.fromEntries(
  Object.entries(SO_NUT).map(([f, v]) => [f, v.truc ?? f]).filter(([, t]) => t in VOCAB)));

/** Phát biểu ở dự án, phân khu, toà: trường đúng nơi và giá trị trong danh sách. Ghi hai dòng dq_check_results. */
export async function kiemTruongNut(c) {
  const cap = Object.entries(KIEM_TRUONG_NOI).flatMap(([f, ds]) => ds.map((r) => `${r}.${f}`)).concat("Building.area_id");
  const noi = (await c.query(
    `SELECT count(*)::int AS bad, min(resource_name || '.' || field) AS vd FROM field_assertions
      WHERE retracted_at IS NULL AND resource_name IN ('Subdivision', 'Complex', 'Building')
        AND resource_name || '.' || field <> ALL($1::text[])`, [cap])).rows[0];
  const moi = Object.keys(SO_NUT).filter((f) => !SO_NUT[f].tin);
  const tin = (await c.query(
    `SELECT count(*)::int AS bad, min(resource_name || '.' || field) AS vd FROM field_assertions
      WHERE retracted_at IS NULL AND resource_name IN ('Property', 'Stack', 'Unit') AND field = ANY($1::text[])`, [moi])).rows[0];
  const gia = { bad: 0, vd: null };
  for (const [f, truc] of Object.entries(KIEM_TRUONG_TRUC)) {
    const r = (await c.query(
      `SELECT count(*)::int AS bad, min(value) AS vd FROM field_assertions
        WHERE retracted_at IS NULL AND resource_name IN ('Subdivision', 'Complex', 'Building') AND field = $1
          AND value <> ALL($2::text[])`, [f, [...VOCAB[truc]]])).rows[0];
    gia.bad += r.bad;
    if (r.bad && !gia.vd) gia.vd = `${f}=${r.vd}`;
  }
  let bad = 0;
  for (const [ten, n, vd] of [["node-attribute:noi-ghi", noi.bad + tin.bad, noi.vd ?? tin.vd], ["node-attribute:gia-tri", gia.bad, gia.vd]]) {
    bad += n;
    await c.query("INSERT INTO dq_check_results (check_name, entity, status, detail) VALUES ($1, 'field_assertions', $2, $3)",
      [ten, n ? "fail" : "pass", n ? `${n} phát biểu lệch, ví dụ: ${vd}` : "0 phát biểu lệch"]);
  }
  return { status: bad ? "fail" : "pass", bad };
}

async function main() {
  const c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  try {
    let allPass = true;
    for (const muc of KIEM_ENUM) {
      if (!(await c.query("SELECT to_regclass($1) AS t", [`public.${muc.bang}`])).rows[0].t) {
        console.log(`${muc.bang}.${muc.cot}: bỏ qua — chưa có bảng`);
        continue;
      }
      const { status, bad } = await kiemEnum(c, muc);
      if (bad > 0) allPass = false;
      console.log(`${muc.bang}.${muc.cot}: ${status}${bad ? ` (${bad} lệch)` : ""}`);
    }
    if ((await c.query("SELECT to_regclass('public.v_node_attributes') AS t")).rows[0].t) {
      const { status, bad } = await kiemTruongNut(c);
      if (bad > 0) allPass = false;
      console.log(`thuộc tính dự án, phân khu: ${status}${bad ? ` (${bad} lệch)` : ""}`);
    }
    // độ phủ property_type (không bắt buộc P1, nhưng theo dõi)
    const { rows: cov } = await c.query(
      `SELECT source, count(*) FILTER (WHERE property_type IS NULL OR property_type='unknown')::int AS unknown_n,
              count(*)::int AS tong FROM sale_offers GROUP BY source`,
    );
    for (const r of cov) {
      await c.query(
        `INSERT INTO dq_check_results (check_name, entity, status, detail)
         VALUES ('enum-vocab:property_type-coverage', 'sale_offers:' || $1, $2, $3)`,
        [
          r.source,
          r.unknown_n === r.tong ? "warn" : "pass",
          `${r.tong - r.unknown_n}/${r.tong} offers có loại hình`,
        ],
      );
    }
    console.log(allPass ? "DQ enum-vocab: ALL PASS" : "DQ enum-vocab: CÓ LỆCH");
  } finally {
    await c.end();
  }
}

const isMain =
  process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) main().catch((e) => { console.error(e); process.exit(1); });
