#!/usr/bin/env node
// pham-vi.mjs — PB13 khach-api-bon-bang-va-quyen, AC-7 (eval E7):
//   (a) mọi tệp đổi so nền nằm trong ranh giới (AC-7a, gồm mốc đối tượng của bộ soát tên nguồn — Gate 1.5 30/11), khoá config chỉ pb13*;
//   (b) không tệp nào của pipeline/sync-cloud*, supabase/ đổi; không probe, test, migration nào của hàng gọi Supabase;
//   (c) đầu 141 ghi số 141, mục đích, lời áp cloud, cách lùi trỏ lui/lui-141.sql;
//   (d) lùi trên DB thử: database ấy không còn bảng, policy, quyền nào của hàng; DROP ROLE chỉ khi role không còn dùng ở database
//       khác (còn thì lùi in «role còn dùng ở <db>», không lỗi, không xoá) — đo cả hai nhánh bằng một database thứ hai cũng áp 141.
// Chiều đỏ cùng lượt: cấy pipeline/sync-cloud.mjs vào danh sách tệp; cấy chuỗi tên miền Supabase vào bản chép một probe; bỏ dòng
// lời áp cloud khỏi bản chép đầu 141 — mỗi ô ra đúng thông điệp ghim. Thoát 0 sạch; 1 có vi phạm.
// (d) chạy trên cụm PostGIS dùng một lần của riêng lượt: tệp tự gọi lại chính nó qua db/db-thu.sh --chay-trong với cờ --lui.
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const TEP = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(TEP), "..", "..", "..");
const SLUG = "khach-api-bon-bang-va-quyen";
const BANG = ["api_clients", "api_agreements", "api_keys", "api_usage_daily"];
const ROLE = "onehub_data_api";

// ── (d) chế độ --lui: chạy bên trong db/db-thu.sh, DATABASE_URL = DB thử A ──────────────────────────────────────────────
if (process.argv.includes("--lui")) {
  const pg = createRequire(path.join(ROOT, "app", "package.json"))("pg");
  const QUAN = process.env.DATABASE_URL ?? "";
  const tenThu = QUAN ? new URL(QUAN).pathname.slice(1) : "";
  if (!tenThu.includes("_suite_")) { console.log(`PB13 lùi từ chối chạy: DATABASE_URL phải trỏ DB thử oneinvest_suite_* (đang là «${tenThu || "trống"}»)`); process.exit(2); }
  const urlDb = (db) => { const u = new URL(QUAN); u.pathname = `/${db}`; return u.toString(); };
  const MIG = readFileSync(path.join(ROOT, "db", "migrations", "141_khach_api.sql"), "utf8");
  const LUI = readFileSync(path.join(ROOT, "db", "migrations", "lui", "lui-141.sql"), "utf8");
  const loi = [];
  const ketNoi = async (u) => { const c = new pg.Client({ connectionString: u }); const tb = []; c.on("notice", (n) => tb.push(n.message)); c.on("error", () => {}); await c.connect(); return { c, tb }; };
  /** Còn gì của hàng trong database đang nối: bảng, policy, quyền của role trên public. */
  async function conLai(c) {
    const ra = [];
    const { rows: b } = await c.query(`SELECT relname FROM pg_class WHERE relname = ANY($1) AND relnamespace = 'public'::regnamespace`, [BANG]);
    for (const r of b) ra.push(`bảng ${r.relname}`);
    const { rows: p } = await c.query(`SELECT tablename, policyname FROM pg_policies WHERE schemaname = 'public' AND $1 = ANY(roles)`, [ROLE]);
    for (const r of p) ra.push(`policy ${r.tablename}.${r.policyname}`);
    const { rows: co } = await c.query(`SELECT 1 FROM pg_roles WHERE rolname = $1`, [ROLE]);
    if (co.length) {
      const { rows: q } = await c.query(
        `SELECT c.relname FROM pg_class c WHERE c.relnamespace = 'public'::regnamespace AND c.relkind IN ('r','v','m','p','f')
            AND (has_table_privilege($1, c.oid, 'INSERT') AND NOT has_table_privilege('public', c.oid, 'INSERT'))`, [ROLE]);
      for (const r of q) ra.push(`quyền INSERT ${r.relname}`);
      const { rows: s } = await c.query(`SELECT has_schema_privilege($1, 'public', 'USAGE') AND NOT has_schema_privilege('public', 'public', 'USAGE') AS co`, [ROLE]);
      if (s[0]?.co) ra.push("quyền USAGE schema public");
      const { rows: d } = await c.query(`SELECT count(*)::int AS n FROM pg_shdepend WHERE refobjid = (SELECT oid FROM pg_roles WHERE rolname = $1)
                                           AND dbid = (SELECT oid FROM pg_database WHERE datname = current_database())`, [ROLE]);
      if (d[0].n > 0) ra.push(`${d[0].n} phụ thuộc của role`);
    }
    return ra;
  }
  const dbB = `oneinvest_suite_pb13luib_${process.pid}`;
  const quan = (await ketNoi(QUAN)).c;
  try {
    await quan.query(`DROP DATABASE IF EXISTS ${dbB}`);
    await quan.query(`CREATE DATABASE ${dbB}`);
    const A = await ketNoi(QUAN);
    const B = await ketNoi(urlDb(dbB));
    try {
      await A.c.query(MIG);
      await B.c.query(MIG);
      // Nhánh 1: lùi A khi B còn dùng role → giữ role, in «role còn dùng ở <B>».
      A.tb.length = 0;
      try { await A.c.query(LUI); } catch (e) { loi.push(`PB13 lùi lỗi khi role còn dùng ở DB khác: ${e.code} ${String(e.message).slice(0, 100)}`); }
      for (const x of await conLai(A.c)) loi.push(`PB13 lùi còn sót: ${x}`);
      if (!A.tb.some((m) => m.includes("role còn dùng ở") && m.includes(dbB))) loi.push("PB13 lùi không báo «role còn dùng ở <db>» khi DB khác còn dùng role");
      const { rows: r1 } = await A.c.query(`SELECT 1 FROM pg_roles WHERE rolname = $1`, [ROLE]);
      if (!r1.length) loi.push("PB13 lùi xoá role trong khi DB khác còn dùng");
      // Nhánh 2: lùi B — role chỉ bị xoá khi không còn ở DB nào khác của cụm; còn thì phải có lời báo.
      B.tb.length = 0;
      try { await B.c.query(LUI); } catch (e) { loi.push(`PB13 lùi lỗi ở DB cuối: ${e.code} ${String(e.message).slice(0, 100)}`); }
      for (const x of await conLai(B.c)) loi.push(`PB13 lùi còn sót (DB cuối): ${x}`);
      const { rows: r2 } = await B.c.query(`SELECT 1 FROM pg_roles WHERE rolname = $1`, [ROLE]);
      if (r2.length && !B.tb.some((m) => m.includes("role còn dùng ở"))) loi.push("PB13 lùi giữ role mà không báo DB nào còn dùng");
      console.log(`lui: nhánh còn dùng ở DB khác: giữ role, có lời báo; DB cuối: role ${r2.length ? `giữ (${B.tb.find((m) => m.includes("role còn dùng ở")) ?? "?"})` : "đã xoá"}`);
    } finally {
      await A.c.end().catch(() => {});
      await B.c.end().catch(() => {});
    }
  } finally {
    await quan.query(`DROP DATABASE IF EXISTS ${dbB} WITH (FORCE)`).catch(() => {});
    await quan.end();
  }
  for (const l of loi) console.log(l);
  process.exit(loi.length ? 1 : 0);
}

// ── (a)–(c) và gọi (d) ──────────────────────────────────────────────────────────────────────────────────────────────────
const git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8", maxBuffer: 64 << 20 });
const CHO = [
  /^db\/migrations\/141_khach_api\.sql$/,
  /^db\/migrations\/lui\/lui-141\.sql$/,
  /^data-api\/db\//,
  /^scripts\/data-api-ten-nguon\.test\.mjs$/,
  new RegExp(`^_acceptance/${SLUG}/`),
  /^_acceptance\/config\.yaml$/, // soát từng dòng ở soatConfig
  new RegExp(`^docs/superpowers/specs/2026-11-29-${SLUG}-design\\.md$`),
  /^PRODUCT-MAP\.md$/,
  /^LO-TRINH\.html$/,
];
const CAM = [/^pipeline\/sync-cloud/, /^supabase\//];
// Chuỗi Supabase ghép lúc chạy để chính tệp này không tự khớp.
const SUPA = [["SUPABASE", "_"], ["api", "supabase", "com"], ["", "supabase", "co"]].map((p, i) => (i === 0 ? p.join("") : p.join(".")));

export const soatTep = (ds) => [
  ...ds.filter((f) => !CHO.some((r) => r.test(f))).map((f) => `PB13 NGOÀI PHẠM VI: ${f}`),
  ...ds.filter((f) => CAM.some((r) => r.test(f)) && CHO.some((r) => r.test(f))).map((f) => `PB13 NGOÀI PHẠM VI: ${f}`),
];
export function soatConfig(diff) {
  const loi = [];
  for (const d of diff.split("\n")) {
    if (!/^[+-]/.test(d) || /^(\+\+\+|---)/.test(d)) continue;
    if (d.startsWith("-")) { loi.push("PB13 NGOÀI PHẠM VI: _acceptance/config.yaml khoá «dòng bị xoá»"); continue; }
    if (/^\+\s*(#.*)?$/.test(d)) continue;
    const m = /^\+\s+([A-Za-z0-9_]+):/.exec(d);
    if (!m || !/^pb13[a-z0-9_]*$/.test(m[1])) loi.push(`PB13 khoá config ngoài phạm vi: ${m ? m[1] : "«không đọc được»"}`);
  }
  return loi;
}
export const soatSupabase = (tep) => tep.filter(([, s]) => SUPA.some((p) => s.includes(p))).map(([f]) => `PB13 gọi Supabase: ${f}`);
export function soatDau(s) {
  const dau = s.split("\n").filter((l) => l.startsWith("--")).slice(0, 15).join("\n");
  const loi = [];
  if (!/^-- 141_khach_api\.sql/.test(dau)) loi.push("PB13 đầu migration thiếu: số 141");
  if (!/PB13/.test(dau) || !/bốn bảng khách API/.test(dau)) loi.push("PB13 đầu migration thiếu: mục đích");
  if (!/Áp cloud cần lời riêng của Mạnh/.test(dau)) loi.push("PB13 đầu migration thiếu: lời áp cloud");
  if (!/lui\/lui-141\.sql/.test(dau)) loi.push("PB13 đầu migration thiếu: cách lùi");
  return loi;
}

const nen = git("merge-base", "HEAD", "origin/main").trim();
const tep = [...new Set([...git("diff", "--name-only", nen).split("\n"), ...git("ls-files", "--others", "--exclude-standard").split("\n")].filter(Boolean))];
const diffCfg = git("diff", "-U0", nen, "--", "_acceptance/config.yaml");
const loi = [...soatTep(tep), ...soatConfig(diffCfg)];
for (const f of tep) if (CAM.some((r) => r.test(f)) && !loi.includes(`PB13 NGOÀI PHẠM VI: ${f}`)) loi.push(`PB13 NGOÀI PHẠM VI: ${f}`);
const thuMuc = path.join(ROOT, "_acceptance", SLUG, "probes");
const tepHang = [
  ...readdirSync(thuMuc).filter((f) => f !== path.basename(TEP)).map((f) => `_acceptance/${SLUG}/probes/${f}`),
  "db/migrations/141_khach_api.sql", "db/migrations/lui/lui-141.sql",
].map((f) => [f, readFileSync(path.join(ROOT, f), "utf8")]);
loi.push(...soatSupabase(tepHang));
const mig = readFileSync(path.join(ROOT, "db", "migrations", "141_khach_api.sql"), "utf8");
loi.push(...soatDau(mig));

const o = {
  "pha-tep": soatTep([...tep, "pipeline/sync-cloud.mjs"]).includes("PB13 NGOÀI PHẠM VI: pipeline/sync-cloud.mjs"),
  "pha-supabase": soatSupabase([[tepHang[0][0], `${tepHang[0][1]}\n// ${SUPA[1]}`]]).includes(`PB13 gọi Supabase: ${tepHang[0][0]}`),
  "pha-dau": soatDau(mig.replace(/^.*Áp cloud cần lời riêng của Mạnh.*\n/m, "")).includes("PB13 đầu migration thiếu: lời áp cloud"),
};
const hong = Object.entries(o).filter(([, d]) => !d).map(([k]) => k);
if (hong.length) { console.log(`pham-vi: thước không đỏ ở ${hong.join(", ")}`); process.exit(1); }
console.log(`chieu-do: ${Object.keys(o).join(", ")} — ba ô cấy đều ra đúng`);

const env = { ...process.env };
delete env.DATABASE_URL;
const lui = spawnSync("bash", [path.join(ROOT, "db", "db-thu.sh"), "oneinvest_suite_pb13lui", "--chay-trong", "node", TEP, "--lui"], { cwd: ROOT, env, encoding: "utf8", maxBuffer: 64 << 20 });
const raLui = `${lui.stdout ?? ""}${lui.stderr ?? ""}`;
console.log(raLui.split("\n").filter((l) => /^(lui:|PB13 )/.test(l)).join("\n"));
if (lui.status !== 0) loi.push(`PB13 lùi trên DB thử thoát ${lui.status}`);

if (loi.length) { for (const l of loi) console.log(l); console.log(`pham-vi: ${loi.length} vi phạm`); process.exit(1); }
console.log(`pham-vi: nền ${nen.slice(0, 9)}; ${tep.length} tệp đổi, đều trong ranh giới; không chạm sync-cloud/supabase, không gọi Supabase; đầu 141 đủ số, mục đích, lời áp cloud, cách lùi; lùi sạch trên DB thử (bảng, policy, quyền; DROP ROLE chỉ khi không còn dùng ở DB khác)`);
