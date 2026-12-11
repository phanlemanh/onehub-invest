/**
 * CG19 S1 — đo từng câu đọc của /ops/deals (danh sách theo trang, CG3) trên cloud hoặc máy thu, CHỈ ĐỌC.
 *
 * Mỗi lời gọi là MỘT khối nhiều câu = một giao dịch ngầm: SET LOCAL statement_timeout 120s · SET TRANSACTION READ ONLY ·
 * EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON). Không DDL, không ghi; tối đa 3 lần EXPLAIN ANALYZE mỗi câu (luật GS 20/11 21:35Z).
 * Cloud đi đường mgmtExec của pipeline/sync-cloud.mjs, khoá đọc từ ~/.oneinvest/cloud.env, không in.
 * Đầu ra chỉ ghi thời gian, số dòng, nút kế hoạch — không chép dòng dữ liệu (SĐT, tên người bán).
 *
 * Chạy (từ gốc worktree):
 *   app/node_modules/.bin/tsx --tsconfig app/tsconfig.json _acceptance/deals-cloud-tai-cham/probes/do-cloud.ts --dich cloud [--lap 3]
 *   ... --dich may-thu   (DATABASE_URL của máy thu, chỉ đọc)
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

import { dealsCaySql, dealsNheSql, dealsTheoMaSql } from "../../../app/src/lib/deals";
import { NGUONG_VAO_PCT, CO_TRANG_DEAL } from "../../../app/src/lib/deals-chi-tiet";
import { KIND } from "../../../app/src/lib/vocab.generated";

const arg = (k: string, d?: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const dich = arg("--dich", "cloud") as "cloud" | "may-thu";
const lap = Math.min(3, Math.max(1, Number(arg("--lap", "3"))));
const goc = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../..");

/** Thay $n bằng hằng: Management API không nhận tham số; mọi giá trị ở đây là số, mã loại, hay mảng mã tin do chính máy đọc. */
function lit(v: unknown): string {
  if (v === null || v === undefined) return "NULL";
  if (typeof v === "number") return String(v);
  if (Array.isArray(v)) return `ARRAY[${v.map(lit).join(",")}]::text[]`;
  return `'${String(v).replace(/'/g, "''")}'`;
}
const gan = (sql: string, vals: unknown[]) => sql.replace(/\$(\d+)/g, (_, n) => lit(vals[Number(n) - 1]));
const boc = (sql: string) => `SET LOCAL statement_timeout = '120s'; SET TRANSACTION READ ONLY; ${sql}`;

async function taoExec(): Promise<(q: string) => Promise<Record<string, unknown>[]>> {
  if (dich === "cloud") {
    const { mgmtExec } = await import(path.join(goc, "pipeline/sync-cloud.mjs"));
    const env = readFileSync(path.join(homedir(), ".oneinvest/cloud.env"), "utf8");
    const token = env.match(/^SUPABASE_MGMT_TOKEN=(.*)$/m)?.[1]?.trim().replace(/^["']|["']$/g, "");
    if (!token) throw new Error("thiếu SUPABASE_MGMT_TOKEN");
    return mgmtExec(token, { retries: 1 });
  }
  const { default: pg } = await import("pg");
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  await c.connect();
  process.on("beforeExit", () => void c.end());
  // Máy thu: một giao dịch mỗi lời gọi, luôn ROLLBACK.
  return async (q: string) => {
    await c.query("BEGIN READ ONLY");
    try {
      const rs = await c.query(q.replace(/^SET LOCAL statement_timeout = '120s'; SET TRANSACTION READ ONLY; /, "SET LOCAL statement_timeout = '120s'; "));
      const last = Array.isArray(rs) ? rs[rs.length - 1] : rs;
      return last.rows;
    } finally { await c.query("ROLLBACK"); }
  };
}

type Nut = { loai: string; bang?: string; chi_muc?: string; dong: number; lan: number; ms: number };
function nutNang(plan: Record<string, unknown>, out: Nut[] = []): Nut[] {
  const tong = Number(plan["Actual Total Time"] ?? 0) * Number(plan["Actual Loops"] ?? 1);
  out.push({ loai: String(plan["Node Type"]), bang: plan["Relation Name"] as string | undefined, chi_muc: plan["Index Name"] as string | undefined,
    dong: Number(plan["Actual Rows"] ?? 0), lan: Number(plan["Actual Loops"] ?? 1), ms: Math.round(tong) });
  for (const p of (plan.Plans as Record<string, unknown>[] | undefined) ?? []) nutNang(p, out);
  return out;
}

async function main() {
  const exec = await taoExec();
  const may = { load: execFileSync("sysctl", ["-n", "vm.loadavg"]).toString().trim(), luc: new Date().toISOString() };
  const ketQua: Record<string, unknown>[] = [];
  for (const kind of [KIND.sale, KIND.rent_lt]) {
    const dk = [kind, NGUONG_VAO_PCT, null];
    // Mã của trang 1 (cỡ trang mặc định) để đo bước đọc đầy đủ: chỉ lấy offer_id, theo đúng thứ tự trang.
    const nheSql = gan(dealsNheSql({ cloud: true }), [...dk, null, null]);
    const ma = (await exec(boc(`SELECT offer_id FROM (${nheSql}) x LIMIT ${CO_TRANG_DEAL[0]}`))).map((r) => String(r.offer_id));
    const cau: Record<string, string> = {
      nhe: nheSql,
      cay: gan(dealsCaySql(), dk),
      theo_ma: gan(dealsTheoMaSql({ cloud: true }), [ma]),
      dem_nhe: `SELECT count(*) AS n FROM (${nheSql}) x`,
    };
    for (const [ten, sql] of Object.entries(cau)) {
      for (let i = 1; i <= lap; i++) {
        if (ten === "dem_nhe") {
          const t0 = performance.now();
          const r = await exec(boc(sql));
          ketQua.push({ kind, cau: ten, lan: i, wall_ms: Math.round(performance.now() - t0), so_can: Number(r[0]?.n) });
          break; // đếm một lần: chỉ để đối chiếu số căn với trang
        }
        const t0 = performance.now();
        const r = await exec(boc(`EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ${sql}`));
        const wall = Math.round(performance.now() - t0);
        const j = (r[0]?.["QUERY PLAN"] ?? r[0]) as unknown;
        const ke = (Array.isArray(j) ? j[0] : JSON.parse(String(j))[0]) as Record<string, unknown>;
        const nut = nutNang(ke.Plan as Record<string, unknown>).sort((a, b) => b.ms - a.ms).slice(0, 6);
        ketQua.push({ kind, cau: ten, lan: i, wall_ms: wall, exec_ms: Math.round(Number(ke["Execution Time"])), plan_ms: Math.round(Number(ke["Planning Time"])),
          dong: Number((ke.Plan as Record<string, unknown>)["Actual Rows"]), nut_nang: nut });
        if (i === 1) {
          mkdirSync(path.join(goc, "_acceptance/deals-cloud-tai-cham/evidence"), { recursive: true });
          writeFileSync(path.join(goc, `_acceptance/deals-cloud-tai-cham/evidence/ke-hoach-${dich}-${kind}-${ten}.json`), JSON.stringify(ke, null, 1));
        }
      }
    }
  }
  const tep = path.join(goc, `_acceptance/deals-cloud-tai-cham/evidence/do-${dich}-${may.luc.replace(/[-:]/g, "").slice(0, 13)}Z.json`);
  writeFileSync(tep, JSON.stringify({ dich, may, ketQua }, null, 1));
  for (const k of ketQua) console.log([k.kind, k.cau, `lần ${k.lan}`, `wall ${k.wall_ms}ms`, k.exec_ms !== undefined ? `exec ${k.exec_ms}ms plan ${k.plan_ms}ms dòng ${k.dong}` : `căn ${k.so_can}`].join(" · "));
  console.log("tệp:", path.relative(goc, tep));
}
main().then(() => process.exit(0), (e) => { console.error(String(e?.message ?? e).slice(0, 400)); process.exit(1); });
