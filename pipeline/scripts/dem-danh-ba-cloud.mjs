#!/usr/bin/env node
// dem-danh-ba-cloud.mjs — DN4 danh bạ lên cloud, E2 và E14: đếm năm view chiếu so với luật viết lại trên bảng gốc, và quét mọi
// cột chữ của bản chiếu với toàn bộ mã nguồn sống (đã chuẩn hoá). Chạy trên DB của riêng lượt chép từ DB máy thu:
//   bash pipeline/scripts/danh-ba-cloud-db.sh dem
// Chỉ in số đếm và tên bảng.cột — không bao giờ in mã, tên toà hay khoá.
//   --doi-chung   chiều đỏ của phép đếm: so với luật bỏ lọc L4 → phải thấy lệch; thấy thì thoát 0, không thấy thì thoát 1
//   --cay         chiều đỏ của phép quét: trong giao dịch cấy một mã sống làm tên phụ của một toà → phải thấy trùng (ROLLBACK)
import { createHmac, randomBytes } from "node:crypto";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

import pg from "pg";

import { apDanhBaCloud } from "../lib/ap-danh-ba-cloud.mjs";
import { ASSERTION_FIELD, REGISTRY_STATUS } from "../lib/vocab.generated.mjs";

export const VIEW_CHIEU = ["registry_buildings", "registry_building_names", "registry_units", "registry_code_hashes",
  "registry_building_listing_counts"];

/**
 * DN8 (migration 175): bốn tên chiếu thành BẢNG tĩnh do lam_tuoi_ban_chieu() làm tươi; luật tính nằm ở view v_chieu_*. Phép đo luật
 * và fixture cấy trong giao dịch đọc view tính (bảng tĩnh không thấy dòng cấy). Bảng tĩnh bằng view tính sau làm tươi: DN8-AC-1.
 */
export const VIEW_TINH = Object.freeze({
  registry_building_names: "v_chieu_building_names",
  registry_units: "v_chieu_units",
  registry_code_hashes: "v_chieu_code_hashes",
  registry_building_listing_counts: "v_chieu_listing_counts",
});
/** Tên để đọc luật của từng tên chiếu: view v_chieu_* khi DB đã áp 175, tên cũ khi chưa. */
export async function tenTinh(c) {
  const { rows } = await c.query("SELECT t FROM unnest($1::text[]) t WHERE to_regclass(t) IS NOT NULL", [Object.values(VIEW_TINH)]);
  const co = new Set(rows.map((r) => r.t));
  return Object.fromEntries(VIEW_CHIEU.map((v) => [v, co.has(VIEW_TINH[v]) ? VIEW_TINH[v] : v]));
}

/** Chuẩn hoá như upper(btrim(x)) của Postgres: chỉ bỏ dấu cách hai đầu. */
export const chuanHoaMa = (x) => String(x).replace(/^ +| +$/g, "").toUpperCase();
export const hmacMa = (x, khoa) => createHmac("sha256", khoa).update(chuanHoaMa(x), "utf8").digest("hex");

// Luật viết lại trên bảng gốc (độc lập với view): toà L4, toà trong bản chiếu, rồi số dòng từng view.
export const SQL_L4 = `SELECT DISTINCT u.building_key FROM units u JOIN field_assertions fa ON fa.subject_key = u.unit_key
  WHERE u.status = 'active' AND fa.resource_name = 'Unit' AND fa.field = 'property_type' AND fa.value = 'house' AND fa.retracted_at IS NULL AND coalesce(fa.rule_id, '') NOT LIKE 'ttc-%'`;
export function sqlDem({ boL4 = false } = {}) {
  const toa = `SELECT building_key FROM buildings WHERE status = 'active'${boL4 ? "" : ` AND building_key NOT IN (${SQL_L4})`}`;
  return {
    registry_buildings: `SELECT count(*)::int AS n FROM (${toa}) t`,
    registry_building_names: `SELECT count(*)::int AS n FROM (SELECT DISTINCT object_key, value FROM registry_aliases
        WHERE kind = 'ten' AND retired_at IS NULL AND object_key IN (${toa})) t`,
    registry_units: `SELECT count(*)::int AS n FROM units WHERE status IN ('${REGISTRY_STATUS.active}', '${REGISTRY_STATUS.merged}') AND building_key IN (${toa})`,
    // Một dòng mỗi (mã chuẩn hoá, vật thể): toà và căn active trong bản chiếu, trục active của toà trong bản chiếu, nút dự án/phân
    // khu (mã bỏ tiền tố du_an/). Viết lại từ bảng gốc, không đọc view (174).
    registry_code_hashes: `SELECT count(*)::int AS n FROM (SELECT DISTINCT a.object_key,
          upper(btrim(CASE WHEN a.object_key LIKE 'node:%' THEN regexp_replace(btrim(a.value), '^du_an/', '', 'i') ELSE a.value END)) AS ma
        FROM registry_aliases a
        WHERE a.kind = 'ma_nguon' AND a.retired_at IS NULL AND a.source ~ '^S[0-9]{2}$'
          AND (a.object_key IN (${toa})
               OR a.object_key IN (SELECT unit_key FROM units WHERE status = 'active' AND building_key IN (${toa}))
               OR a.object_key IN (SELECT stack_key FROM stacks WHERE status = 'active' AND building_key IN (${toa}))
               OR (a.object_key IN (SELECT 'node:' || id FROM asset_nodes WHERE node_type IN ('project', 'subzone'))
                   AND btrim(regexp_replace(btrim(a.value), '^du_an/', '', 'i')) <> ''))) x`,
    registry_building_listing_counts: `SELECT count(DISTINCT ob.building_key)::int AS n FROM offer_building ob
        JOIN sale_offers o ON o.offer_id = ob.offer_id
       WHERE ob.muc = 'toa' AND ob.status = 'gan' AND o.offer_status = 'active' AND ob.building_key IN (${toa})`,
  };
}

/** Số dòng năm view và số tính độc lập; trả danh sách lệch «view: a ≠ b». */
export async function demLech(c, opts = {}) {
  const sql = sqlDem(opts);
  const ten = await tenTinh(c);
  const dong = [];
  const lech = [];
  for (const v of VIEW_CHIEU) {
    const { rows: [{ n: view }] } = await c.query(`SELECT count(*)::int AS n FROM ${ten[v]}`);
    const { rows: [{ n: goc }] } = await c.query(sql[v]);
    dong.push(`${v}: view ${view} · bảng gốc ${goc}`);
    if (view !== goc) lech.push(`${v}: view ${view} ≠ bảng gốc ${goc}`);
  }
  return { dong, lech };
}

// Bốn cột thuộc tính căn của bản chiếu, lấy từ sổ từ vựng (trục phát biểu) — không viết tay mã của trục (VL-AC-5).
export const COT_THUOC_TINH = [ASSERTION_FIELD.living_area, ASSERTION_FIELD.bedrooms, ASSERTION_FIELD.bathrooms, ASSERTION_FIELD.property_type];
// Luật thắng của route PB6 (data-api/src/routes/properties.ts thuocTinhCan), chạy riêng từng căn.
export const SQL_THUOC_TINH = `SELECT DISTINCT ON (fa.field) fa.field, fa.value FROM field_assertions fa
  WHERE fa.subject_key = $1 AND fa.resource_name = 'Unit' AND fa.retracted_at IS NULL AND fa.method <> 'registry_inherit'
    AND coalesce(fa.rule_id, '') NOT LIKE 'ttc-%' -- số bù DA77 chỉ ở máy thu (181)
    AND fa.field = ANY ('{${COT_THUOC_TINH.join(",")}}')
  ORDER BY fa.field, CASE fa.evidence_tier WHEN 'fact' THEN 3 WHEN 'observed' THEN 2 ELSE 1 END DESC, fa.observed_at DESC, fa.id DESC`;

/** Mẫu n căn có thuộc tính (thứ tự md5(unit_key || hạt)); trả { mau, lech: ["<cột> lệch ở căn thứ i"] }. */
export async function soThuocTinh(c, { hat, n = 200 }) {
  const ten = await tenTinh(c);
  const { rows: mau } = await c.query(`SELECT ru.unit_key, ${COT_THUOC_TINH.map((x) => `ru.${x}`).join(", ")} FROM ${ten.registry_units} ru
      WHERE ru.status = 'active' AND (ru.living_area IS NOT NULL OR ru.bedrooms IS NOT NULL)
      ORDER BY md5(ru.unit_key || $1) LIMIT $2`, [hat, n]);
  const lech = [];
  for (let i = 0; i < mau.length; i++) {
    const f = new Map((await c.query(SQL_THUOC_TINH, [mau[i].unit_key])).rows.map((r) => [r.field, r.value]));
    for (const cot of COT_THUOC_TINH) if ((mau[i][cot] ?? null) !== (f.get(cot) ?? null)) lech.push(`${cot} lệch ở căn mẫu thứ ${i + 1}`);
  }
  return { mau: mau.length, lech };
}

/** Quét mọi cột chữ của năm view (trừ cột băm) với tập mã sống đã chuẩn hoá; trả { soMa, trung: [{ cot, n }] }. */
export async function quetMa(c) {
  await c.query(`CREATE TEMP TABLE IF NOT EXISTS dn4_ma_song (ma text PRIMARY KEY) ON COMMIT PRESERVE ROWS`);
  await c.query("TRUNCATE dn4_ma_song");
  await c.query(`INSERT INTO dn4_ma_song SELECT DISTINCT upper(btrim(value)) FROM registry_aliases
      WHERE kind = 'ma_nguon' AND retired_at IS NULL ON CONFLICT DO NOTHING`);
  const { rows: [{ n: soMa }] } = await c.query("SELECT count(*)::int AS n FROM dn4_ma_song");
  const ten = await tenTinh(c);
  const goc = new Map(VIEW_CHIEU.map((v) => [ten[v], v]));
  const { rows: cot } = await c.query(`SELECT table_name AS t, column_name AS c FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = ANY ($1) AND data_type IN ('text', 'character varying')
        AND column_name NOT LIKE '%\\_hmac' ORDER BY 1, 2`, [[...goc.keys()]]);
  const trung = [];
  for (const { t, c: col } of cot) {
    const { rows: [{ n }] } = await c.query(
      `SELECT count(*)::int AS n FROM ${t} v JOIN dn4_ma_song m ON m.ma = upper(btrim(v."${col}"))`);
    if (n > 0) trung.push({ cot: `${goc.get(t)}.${col}`, n });
  }
  return { soMa, soCot: cot.length, trung };
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const url = process.env.DATABASE_URL ?? "";
  if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(url)) {
    console.error("dem-danh-ba-cloud: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_* (chạy qua danh-ba-cloud-db.sh dem)");
    process.exit(2);
  }
  await apDanhBaCloud(url);
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    await c.query("SELECT set_config('onehub.danh_ba_khoa', $1, false)", [randomBytes(24).toString("hex")]);

    if (args.has("--doi-chung")) {
      const { lech } = await demLech(c, { boL4: true });
      console.log(`dem-danh-ba-cloud --doi-chung: luật bỏ L4 cho ${lech.length} view lệch`);
      for (const l of lech) console.log(`  ${l}`);
      process.exitCode = lech.length > 0 ? 0 : 1;
      return;
    }
    if (args.has("--cay")) {
      await c.query("BEGIN");
      try {
        const { rows: [m] } = await c.query(`SELECT a.value FROM registry_aliases a JOIN registry_buildings rb ON rb.building_key = a.object_key
            WHERE a.kind = 'ma_nguon' AND a.retired_at IS NULL ORDER BY a.id LIMIT 1`);
        const { rows: [t] } = await c.query("SELECT building_key FROM registry_buildings ORDER BY building_key LIMIT 1");
        await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, 'ten', $2, 'S09')`, [t.building_key, m.value]);
        const { trung } = await quetMa(c);
        console.log(`dem-danh-ba-cloud --cay: sau khi cấy một mã làm tên toà, ${trung.length} cột có trùng`);
        for (const x of trung) console.log(`  ${x.cot}: ${x.n}`);
        process.exitCode = trung.length > 0 ? 0 : 1;
      } finally {
        await c.query("ROLLBACK");
      }
      return;
    }

    const { dong, lech } = await demLech(c);
    for (const d of dong) console.log(d);
    const hat = process.env.DN4_HAT || randomBytes(4).toString("hex");
    const tt = await soThuocTinh(c, { hat });
    console.log(`thuộc tính: ${tt.mau} căn mẫu (hạt ${hat}), ${tt.lech.length} ô lệch luật thắng`);
    if (tt.mau < 200) lech.push(`thuộc tính: chỉ có ${tt.mau}/200 căn mẫu`);
    lech.push(...tt.lech);
    const { soMa, soCot, trung } = await quetMa(c);
    console.log(`quét ${soCot} cột chữ của bản chiếu với ${soMa} mã sống: ${trung.length ? trung.map((x) => `${x.cot} ${x.n}`).join(", ") : "0 trùng"}`);
    if (lech.length || trung.length) {
      for (const l of lech) console.error(`LỆCH ${l}`);
      for (const x of trung) console.error(`TRÙNG MÃ ${x.cot}: ${x.n} dòng`);
      process.exitCode = 1;
    }
  } finally {
    await c.end();
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e.message); process.exit(1); });
