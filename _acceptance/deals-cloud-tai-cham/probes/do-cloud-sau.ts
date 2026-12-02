/**
 * CG19 AC-4 (E4) và AC-5 (E5) — đo trên cloud qua Management API, CHỈ ĐỌC.
 * Mọi lời gọi cloud đi qua `boc()`: `SET LOCAL statement_timeout = '120s'; SET TRANSACTION READ ONLY; <câu>`.
 *
 * Mặc định (E4): ba lượt mỗi tab (Bán, Cho thuê); mỗi lượt gửi EXPLAIN ANALYZE đọc nhẹ và cây vị trí SONG SONG như trang làm,
 *   đo thời gian tường của cặp; mọi cặp < 5000 ms. Danh sách cũ có bảng hạng (dealsSql coBang) và câu tra một tin < 1000 ms.
 *   Số căn của câu cũ (deals.ts ở điểm cắt nhánh ghim a4d90ceab) và câu mới đếm trong CÙNG một câu SELECT (một snapshot) bằng nhau mỗi tab.
 * --chi-doc (E5): KHÔNG gửi lệnh ghi nào lên cloud. (1) Đọc `SHOW transaction_read_only` qua `boc()` trên cloud → phải 'on'.
 *   (2) Thử chặn ghi trên DB máy thu (giao dịch ROLLBACK) bằng cùng `boc()`: CREATE TEMP TABLE bị từ chối «read-only
 *   transaction»; đối chứng dương: cùng lệnh không bọc chạy được.
 * --pha-thu: ở mặc định đo câu CŨ thay câu mới (phải vượt 5000 ms, thoát 1); ở --chi-doc bỏ READ ONLY khỏi `boc()` (thoát 1).
 * Chạy (gốc worktree): app/node_modules/.bin/tsx --tsconfig app/tsconfig.json _acceptance/deals-cloud-tai-cham/probes/do-cloud-sau.ts
 * Thoát: 0 đạt · 1 không đạt (gọi tên câu, tab, ngưỡng) · 2 không chạy được.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const goc = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../..");
const co = (k: string) => process.argv.includes(k);
const pha = co("--pha-thu");
const TEP_CU = path.join(goc, "app/src/lib/__deals_cu_cg19_cloud.ts");
const NGUONG_CAP_MS = 5000;
const NGUONG_MOT_MS = 1000;

/** Bọc mọi lời gọi cloud: một giao dịch chỉ đọc, trần 120 giây. `--pha-thu` ở --chi-doc bỏ READ ONLY để chứng thước đỏ. */
export const boc = (sql: string, boReadOnly = false) =>
  `SET LOCAL statement_timeout = '120s'; ${boReadOnly ? "" : "SET TRANSACTION READ ONLY; "}${sql}`;

function lit(v: unknown): string {
  if (v === null || v === undefined) return "NULL";
  if (typeof v === "number") return String(v);
  return `'${String(v).replace(/'/g, "''")}'`;
}
const gan = (sql: string, vals: unknown[]) => sql.replace(/\$(\d+)/g, (_, n) => lit(vals[Number(n) - 1]));

async function cloudExec(): Promise<(q: string) => Promise<Record<string, unknown>[]>> {
  const { mgmtExec } = await import(path.join(goc, "pipeline/sync-cloud.mjs"));
  const token = readFileSync(path.join(homedir(), ".oneinvest/cloud.env"), "utf8").match(/^SUPABASE_MGMT_TOKEN=(.*)$/m)?.[1]?.trim().replace(/^["']|["']$/g, "");
  if (!token) throw new Error("thiếu SUPABASE_MGMT_TOKEN");
  return mgmtExec(token, { retries: 1 });
}

async function chiDoc(): Promise<number> {
  const exec = await cloudExec();
  const r = await exec(boc("SHOW transaction_read_only", pha));
  const v = String(Object.values(r[0] ?? {})[0] ?? "");
  let hong = 0;
  if (v === "on") console.log("cloud: chỉ đọc (on)");
  else { hong++; console.error(`lời gọi cloud không chỉ đọc: transaction_read_only = ${v || "?"}`); }
  // Thử chặn ghi trên DB máy thu bằng đúng hàm bọc — không gửi lệnh ghi nào lên cloud.
  const { default: pg } = await import(path.join(goc, "app/node_modules/pg/lib/index.js"));
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  await c.connect();
  try {
    const ghi = "CREATE TEMP TABLE cg19_thu_ghi(x int)";
    await c.query("BEGIN");
    try {
      await c.query(boc(ghi, pha));
      hong++; console.error("lệnh ghi không bị chặn: hàm bọc để lọt CREATE TEMP TABLE");
    } catch (e) {
      const m = String((e as Error).message);
      if (/read-only transaction/.test(m)) console.log("máy thu: lệnh ghi qua hàm bọc bị từ chối: read-only transaction");
      else { hong++; console.error(`lệnh ghi hỏng vì lý do khác: ${m.slice(0, 120)}`); }
    } finally { await c.query("ROLLBACK"); }
    await c.query("BEGIN");
    try { await c.query(ghi); console.log("đối chứng dương: cùng lệnh không bọc chạy được (đã ROLLBACK)"); }
    catch (e) { hong++; console.error(`đối chứng dương hỏng: ${String((e as Error).message).slice(0, 120)}`); }
    finally { await c.query("ROLLBACK"); }
  } finally { await c.end(); }
  return hong;
}

type Sql = (o?: Record<string, unknown>) => string;

async function doTocDo(): Promise<number> {
  // Điểm cắt nhánh GHIM (phát hiện S4 vòng 1): merge-base tính lại sau khi nhánh vào main sẽ là câu mới — so câu mới với chính nó.
  const base = "a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51";
  const chuCu = execFileSync("git", ["-C", goc, "show", `${base}:app/src/lib/deals.ts`], { encoding: "utf8" });
  if (!chuCu.includes("FROM property_offers po WHERE po.offer_id =")) { console.error("do-cloud-sau: bản cũ không còn câu con cũ — sai sha gốc"); process.exit(2); }
  writeFileSync(TEP_CU, chuCu);
  try {
    const cu = (await import(pathToFileURL(TEP_CU).href)) as Record<string, Sql>;
    const moi = (await import(path.join(goc, "app/src/lib/deals.ts"))) as Record<string, Sql> & { khoaCanTinSql: () => string };
    const { NGUONG_VAO_PCT } = await import(path.join(goc, "app/src/lib/deals-chi-tiet.ts"));
    const { KIND } = await import(path.join(goc, "app/src/lib/vocab.generated.ts"));
    const exec = await cloudExec();
    const dung = pha ? cu : moi;
    const giai = async (sql: string) => {
      const r = await exec(boc(`EXPLAIN (ANALYZE, FORMAT JSON) ${sql}`));
      const ke = (r[0]["QUERY PLAN"] as Record<string, unknown>[])[0];
      return { exec_ms: Math.round(Number(ke["Execution Time"])), dong: (ke.Plan as Record<string, unknown>)["Actual Rows"] as number };
    };
    const ra: Record<string, unknown>[] = [];
    let hong = 0;
    let motTin: string | null = null;
    for (const kind of [KIND.sale, KIND.rent_lt]) {
      const nhe = gan(dung.dealsNheSql({ cloud: true }), [kind, NGUONG_VAO_PCT, null, null, null]);
      const cay = gan(dung.dealsCaySql({ cloud: true }), [kind, NGUONG_VAO_PCT, null]);
      for (let lan = 1; lan <= 3; lan++) {
        const t0 = performance.now();
        const [a, b] = await Promise.all([giai(nhe), giai(cay)]);
        const tuong = Math.round(performance.now() - t0);
        const dong = { kind, lan, cap_tuong_ms: tuong, nhe: a, cay: b, dat: tuong < NGUONG_CAP_MS };
        if (!dong.dat) { hong++; console.error(`QUÁ NGƯỠNG ${kind} lượt ${lan}: cặp đọc nhẹ + cây vị trí ${tuong} ms, cần < ${NGUONG_CAP_MS} ms`); }
        ra.push(dong); console.log(JSON.stringify(dong));
        if (pha) break;
      }
      if (pha) continue;
      // Số căn cũ = mới trong một snapshot (một câu SELECT).
      const nheCu = gan(cu.dealsNheSql({ cloud: true }), [kind, NGUONG_VAO_PCT, null, null, null]);
      const t0 = performance.now();
      const r = await exec(boc(`SELECT (SELECT count(DISTINCT can_key) FROM (${nheCu}) a) AS cu, (SELECT count(DISTINCT can_key) FROM (${nhe}) b) AS moi`));
      const dem = { kind, can_cu: Number(r[0].cu), can_moi: Number(r[0].moi), ms: Math.round(performance.now() - t0) };
      if (dem.can_cu !== dem.can_moi) { hong++; console.error(`SỐ CĂN LỆCH ${kind}: cũ ${dem.can_cu}, mới ${dem.can_moi}`); }
      ra.push(dem); console.log(JSON.stringify(dem));
      if (!motTin) {
        const t = await exec(boc(`SELECT offer_id FROM (${nhe}) x LIMIT 1`));
        motTin = (t[0]?.offer_id as string) ?? null;
      }
    }
    if (!pha) {
      const ds = await giai(gan(moi.dealsSql({ cloud: true, coBang: true }), [NGUONG_VAO_PCT, 30]));
      const d1 = { cau: "dealsSql-coBang", ...ds, dat: ds.exec_ms < NGUONG_MOT_MS };
      if (!d1.dat) { hong++; console.error(`QUÁ NGƯỠNG dealsSql coBang: ${ds.exec_ms} ms, cần < ${NGUONG_MOT_MS} ms`); }
      ra.push(d1); console.log(JSON.stringify(d1));
      if (!motTin) throw new Error("đọc nhẹ không trả tin nào — không có mã tin để đo crumb");
      const cr = await giai(gan(moi.khoaCanTinSql(), [motTin]));
      const d2 = { cau: "crumb", ...cr, dat: cr.exec_ms < NGUONG_MOT_MS };
      if (!d2.dat) { hong++; console.error(`QUÁ NGƯỠNG crumb: ${cr.exec_ms} ms, cần < ${NGUONG_MOT_MS} ms`); }
      ra.push(d2); console.log(JSON.stringify(d2));
      // Ghi ra .acceptance-runs, không vào evidence/ của hồ sơ đã ký: làn ghim dừng khi eval chạm hồ sơ đã thông.
      const ra_ = path.join(goc, ".acceptance-runs/deals-cloud-tai-cham");
      mkdirSync(ra_, { recursive: true });
      writeFileSync(path.join(ra_, "do-cloud-sau.json"), JSON.stringify({ luc: new Date().toISOString(), base, ra }, null, 1));
    }
    return hong;
  } finally { rmSync(TEP_CU, { force: true }); }
}

async function main() {
  const hong = co("--chi-doc") ? await chiDoc() : await doTocDo();
  console.log(hong ? `KẾT: ${hong} chỗ không đạt` : "KẾT: đạt");
  process.exit(hong ? 1 : 0);
}
main().catch((e) => { rmSync(TEP_CU, { force: true }); console.error(String(e?.message ?? e).slice(0, 400)); process.exit(2); });
