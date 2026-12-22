// cloud-gia-pg.mjs — HT69 chan-tin-anh-len-cloud E3: «cloud giả» là một DB Postgres THẬT thứ hai trong cụm dùng một lần, chỉ có những gì
// lượt đồng bộ cần: sync_stage (038), role anon/authenticated không quyền, và các bảng của `fill` (view máy thu thành bảng có khoá
// chính; cột theo CLOUD_ALLOW). Bảng nào có tệp DDL cloud thật trong docs/ops thì dựng bằng chính tệp ấy. Không địa chỉ cloud nào ở đây.
import { readFileSync } from "node:fs";
import { join } from "node:path";

import pg from "pg";

import { CLOUD_ALLOW, KHOA_VIEW, RENAME } from "../../sync-cloud.mjs";

const GOC = join(import.meta.dirname, "..", "..", "..");
const q = (id) => `"${String(id).replace(/"/g, '""')}"`;
const DDL_THAT = {
  media_public: "docs/ops/cloud-schema-catchup-2026-12-02-media-public.sql",
  offer_area_band: "docs/ops/cloud-schema-catchup-2026-12-02-offer-area-band.sql",
};
export const urlDb = (db) => { const u = new URL(process.env.DATABASE_URL); u.pathname = `/${db}`; return u.toString(); };

/**
 * @param {{ sys: pg.Client, local: pg.Client, ten: string, fill: string[] }} o `sys`: kết nối DB postgres; `local`: DB máy thu (đọc lược đồ)
 * @returns {Promise<{ exec: (sql: string) => Promise<any[]>, client: pg.Client, dong: () => Promise<void> }>}
 */
export async function moCloudGia({ sys, local, ten, fill }) {
  await sys.query(`CREATE DATABASE ${q(ten)}`);
  await sys.query(`DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF; END $$`);
  const client = new pg.Client({ connectionString: urlDb(ten) });
  await client.connect();
  await client.query("CREATE EXTENSION IF NOT EXISTS postgis");
  await client.query(readFileSync(join(GOC, "db/migrations/038_sync_stage.sql"), "utf8"));
  for (const t of fill) {
    if (DDL_THAT[t]) { await client.query(readFileSync(join(GOC, DDL_THAT[t]), "utf8")); continue; }
    const { rows: cot } = await local.query(
      `SELECT a.attname::text AS c, format_type(a.atttypid, a.atttypmod) AS k FROM pg_attribute a
        WHERE a.attrelid = $1::regclass AND a.attnum > 0 AND NOT a.attisdropped ORDER BY a.attnum`, [`public.${t}`]);
    const { rows: pk } = await local.query(
      `SELECT a.attname::text AS c FROM pg_index i JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY (i.indkey)
        WHERE i.indrelid = $1::regclass AND i.indisprimary ORDER BY array_position(i.indkey::int2[], a.attnum)`, [`public.${t}`]);
    const khoa = pk.length ? pk.map((r) => r.c) : KHOA_VIEW[t];
    const giu = cot.filter((r) => !CLOUD_ALLOW[t] || CLOUD_ALLOW[t].includes(r.c));
    await client.query(`CREATE TABLE public.${q(RENAME(t))} (${giu.map((r) => `${q(r.c)} ${r.k}`).join(", ")}, PRIMARY KEY (${khoa.map(q).join(", ")}))`);
  }
  const exec = async (sql) => {
    const r = await client.query(sql);
    return Array.isArray(r) ? [...r].reverse().find((x) => x.rows?.length)?.rows ?? [] : r.rows;
  };
  return { exec, client, dong: () => client.end() };
}
