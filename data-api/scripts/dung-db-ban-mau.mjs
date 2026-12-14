#!/usr/bin/env node
// Build the sample database of the VNRE Data API sandbox on DATABASE_URL: db/schema.sql then seed.sql, read from disk,
// applied in ONE transaction. The sandbox runs DATA_API_ENVIRONMENT=test and serves only from this database.
//
// Usage (from the repo root or this folder):
//   node scripts/dung-db-ban-mau.mjs                   dry run: says what the target database holds and what --ghi would do
//   node scripts/dung-db-ban-mau.mjs --ghi             apply schema.sql + seed.sql
//   node scripts/dung-db-ban-mau.mjs --sinh-ky-vong [<file>]
//                                                      write the expected tables/row counts of a built sample database
//                                                      (default scripts/ban-mau-ky-vong.json) — run on a database built by --ghi;
//                                                      tables with rows are listed by name, empty tables by a hash of the name
//   --schema <file> / --seed <file>                    other source files (tests only)
//
// Content guard, one rule: it writes only when schema `public` has no table outside extension tables (PostGIS
// spatial_ref_sys). A database already marked as the sample (data_api_dataset = 'test') → «đã là DB mẫu», exit 0, nothing
// written. Any other database — every real data database has tables and no marker — → exit 3, not one statement written.
//
// Exit: 0 done · 2 bad usage or no DATABASE_URL · 3 refused by the guard · 1 database error.
// Never prints DATABASE_URL, its password or its host.
import { createHash } from "node:crypto";
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const GOC = path.resolve(DIR, "..");
export const BANG_KHACH = ["api_agreements", "api_clients", "api_keys", "api_usage_daily"];
export const KY_VONG_MAC_DINH = path.join(DIR, "ban-mau-ky-vong.json");

/** Bảng của lược đồ public không thuộc phần mở rộng nào (PostGIS spatial_ref_sys bị loại), sắp xếp. */
export async function bangPublic(client) {
  const r = await client.query(
    `SELECT c.relname AS ten
       FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p')
        AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.classid = 'pg_class'::regclass AND d.objid = c.oid AND d.deptype = 'e')
      ORDER BY c.relname`,
  );
  return r.rows.map((x) => x.ten);
}

/** Thế của DB đích: trống · đã là DB mẫu (dấu test) · lạ (có bảng, không dấu). */
export async function theDb(client) {
  const bang = await bangPublic(client);
  if (bang.length === 0) return { loai: "trong", bangLa: [] };
  if (bang.includes("data_api_dataset")) {
    const r = await client.query("SELECT environment FROM data_api_dataset");
    if (r.rows.some((x) => x.environment === "test")) return { loai: "mau", bangLa: [] };
  }
  return { loai: "la", bangLa: bang };
}

/** seed.sql tự mở và đóng giao dịch; bỏ hai dòng ấy để cả lược đồ lẫn dữ liệu mẫu đi trong MỘT giao dịch. */
export function boGiaoDich(sql) {
  return sql.replace(/^[ \t]*(BEGIN|COMMIT)[ \t]*;[ \t]*$/gim, "");
}

export async function apNguon(client, schemaSql, seedSql) {
  await client.query("BEGIN");
  try {
    await client.query(schemaSql);
    await client.query(boGiaoDich(seedSql));
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  }
}

/** Băm tên một bảng (16 ký tự hex đầu của SHA-256) — khoá của bảng rỗng trong tệp kỳ vọng. */
export function bamTenBang(ten) {
  return createHash("sha256").update(ten).digest("hex").slice(0, 16);
}

/**
 * Khuôn bảng của tệp kỳ vọng từ số dòng từng bảng. Bảng có dòng ghi bằng tên → số dòng; bảng rỗng chỉ ghi băm tên
 * (`bang_rong`, sắp xếp). Tệp này nằm trong cây đẩy ra kho công khai, và vài bảng rỗng của lược đồ mẫu mang tên nguồn
 * thật: tên ấy chỉ được đứng trong schema.sql, không được thành chữ trong tệp dữ liệu. Lệnh soát băm tên từng bảng đọc
 * được trong DB để đối chiếu, nên vẫn gọi đúng tên bảng lạ hay bảng lệch.
 */
export function khuonBang(dem) {
  const bang = {};
  const bangRong = [];
  for (const t of Object.keys(dem).sort()) {
    if (dem[t] > 0) bang[t] = dem[t];
    else bangRong.push(bamTenBang(t));
  }
  return { bang, bang_rong: bangRong.sort() };
}

/** Kỳ vọng của một DB mẫu đã dựng: bảng có dòng → số dòng, băm tên bảng rỗng, mã thị trường mẫu, bốn bảng khách không so số dòng. */
export async function sinhKyVong(client) {
  const dem = {};
  for (const t of await bangPublic(client)) {
    const r = await client.query(`SELECT count(*)::int AS n FROM public.${pg.escapeIdentifier(t)}`);
    dem[t] = r.rows[0].n;
  }
  const tt = await client.query("SELECT id FROM areas WHERE region_type = 'market' ORDER BY id");
  return { ...khuonBang(dem), thi_truong: tt.rows.map((x) => String(x.id)), bo_qua: [...BANG_KHACH].sort() };
}

/** Lời lỗi không mang chuỗi kết nối: chỉ mã và câu của Postgres, bỏ mọi đoạn trông như URL hay máy chủ. */
export function loiSach(e, url) {
  let m = `${e?.code ? `${e.code} ` : ""}${e?.message ?? String(e)}`;
  if (url) {
    try {
      const u = new URL(url);
      for (const bi of [url, u.password, u.host, u.hostname]) if (bi) m = m.split(bi).join("<ẩn>");
    } catch {
      m = m.split(url).join("<ẩn>");
    }
  }
  return m.replace(/postgres(ql)?:\/\/\S+/g, "<ẩn>");
}

async function main() {
  const a = process.argv.slice(2);
  const dung = (m) => {
    console.error(`dung-db-ban-mau: ${m}`);
    process.exit(2);
  };
  const opt = (k) => {
    const i = a.indexOf(k);
    return i >= 0 && a[i + 1] && !a[i + 1].startsWith("--") ? a[i + 1] : undefined;
  };
  const biet = new Set(["--ghi", "--sinh-ky-vong", "--schema", "--seed"]);
  for (let i = 0; i < a.length; i++) {
    if (!a[i].startsWith("--")) continue;
    if (!biet.has(a[i])) dung(`cờ lạ ${a[i]}`);
  }
  const ghi = a.includes("--ghi");
  const sinh = a.includes("--sinh-ky-vong");
  if (ghi && sinh) dung("--ghi và --sinh-ky-vong chạy riêng");
  const url = process.env.DATABASE_URL;
  if (!url) dung("thiếu DATABASE_URL");
  const schemaTep = opt("--schema") ?? path.join(GOC, "db/schema.sql");
  const seedTep = opt("--seed") ?? path.join(GOC, "seed.sql");

  const client = new pg.Client({ connectionString: url });
  try {
    await client.connect();
    const the = await theDb(client);

    if (sinh) {
      if (the.loai !== "mau") {
        console.error("dung-db-ban-mau: --sinh-ky-vong cần một DB mẫu đã dựng bằng --ghi");
        process.exitCode = 3;
        return;
      }
      const dich = opt("--sinh-ky-vong") ?? KY_VONG_MAC_DINH;
      writeFileSync(dich, `${JSON.stringify(await sinhKyVong(client), null, 2)}\n`);
      console.log(`đã ghi kỳ vọng: ${path.relative(process.cwd(), dich) || dich}`);
      return;
    }

    if (the.loai === "mau") {
      console.log("đã là DB mẫu (dấu test) — không ghi lại");
      return;
    }
    // Rào nội dung: DB có bảng mà không mang dấu mẫu là DB dữ liệu thật — không câu ghi nào.
    if (the.loai === "la") {
      console.error(`không phải DB trống hay DB mẫu: ${the.bangLa.length} bảng lạ — không ghi gì`);
      process.exitCode = 3;
      return;
    }
    if (!ghi) {
      console.log("DB đích: trống — sẽ áp schema.sql rồi seed.sql trong một giao dịch (thêm --ghi để làm)");
      return;
    }
    await apNguon(client, readFileSync(schemaTep, "utf8"), readFileSync(seedTep, "utf8"));
    console.log(`đã áp schema.sql + seed.sql: ${(await bangPublic(client)).length} bảng`);
  } catch (e) {
    console.error(`dung-db-ban-mau: lỗi DB — ${loiSach(e, url)}`);
    process.exitCode = 1;
  } finally {
    await client.end().catch(() => {});
  }
}

// Gọi trực tiếp hay được nhập: so đường THẬT của hai phía. Qua đường tắt (symlink, ví dụ ~/dev/one-invest), argv[1] giữ
// đường tắt còn import.meta.url đã là đường thật — so thẳng thì lệch và lệnh thoát 0 mà không làm gì (PB38 Ngoài-1, AC-10).
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) await main();
