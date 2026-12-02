/**
 * CG19 AC-3 (E3) — trên DB máy thu, một giao dịch READ ONLY rồi ROLLBACK: so câu CŨ (deals.ts ở điểm cắt nhánh, lấy bằng
 * `git show a4d90ceab:app/src/lib/deals.ts` (điểm cắt nhánh ghim), không dựng từ câu mới) với câu MỚI của deals.ts.
 *   - Bán, Cho thuê × đọc nhẹ, cây vị trí: số dòng, số căn, băm danh sách (offer_id, can_key, area_id, nut) — đọc nhẹ băm THEO
 *     THỨ TỰ trả về (thứ tự là thứ người thấy), cây vị trí băm sau khi sắp (câu không có ORDER BY); khớp cả bốn cặp.
 *   - Thời gian: trung vị ba lần «Execution Time» của EXPLAIN ANALYZE; mới ≤ 1,5 × cũ cho đọc nhẹ, cây, danh sách cũ có bảng hạng
 *     (dealsSql coBang) và câu tra một tin của crumb.
 *   - Câu tra một tin mới: nút đọc property_offers mang điều kiện offer_id (Index Cond hoặc Filter) — không quét trọn.
 * Cờ: --pha-thu min-max (câu mới đổi min thành max) · --pha-thu thu-tu (đảo thứ tự cuối của đọc nhẹ) → phải thoát 1.
 * Chạy (gốc worktree): app/node_modules/.bin/tsx --tsconfig app/tsconfig.json _acceptance/deals-cloud-tai-cham/probes/khop-khoa-can.ts --sau
 * Thoát: 0 đạt · 1 lệch (gọi tên cặp) · 2 không chạy được.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const goc = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../..");
const arg = (k: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const pha = arg("--pha-thu");
const TEP_CU = path.join(goc, "app/src/lib/__deals_cu_cg19.ts");

type Sql = (o?: Record<string, unknown>) => string;
type Mod = { dealsNheSql: Sql; dealsCaySql: Sql; dealsSql: Sql };

/** Câu tra một tin của crumb trong bản cũ nằm thẳng trong thân trangCuaCan — rút đúng chuỗi mẫu từ chữ tệp. */
function crumbCu(chu: string): string {
  const m = chu.match(/`(SELECT h\.kind, coalesce\(\(SELECT min\(po\.property_id\)::text FROM property_offers po WHERE po\.offer_id = h\.offer_id\), h\.offer_id\) AS can_key\s+FROM offer_price_rank h WHERE h\.offer_id = \$1 AND h\.nhan IS NOT NULL)`/);
  if (!m) throw new Error("không rút được câu crumb của bản cũ");
  return m[1];
}

async function main() {
  // Điểm cắt nhánh GHIM (phát hiện S4 vòng 1): merge-base tính lại sau khi nhánh vào main sẽ là câu mới — so câu mới với chính nó.
  const base = "a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51";
  const chuCu = execFileSync("git", ["-C", goc, "show", `${base}:app/src/lib/deals.ts`], { encoding: "utf8" });
  if (!chuCu.includes("FROM property_offers po WHERE po.offer_id = o.offer_id")) throw new Error(`deals.ts ở ${base} không còn câu con cũ — thước so mất gốc`);
  writeFileSync(TEP_CU, chuCu);
  const ra: Record<string, unknown>[] = [];
  let lech = 0;
  const { default: pg } = await import(path.join(goc, "app/node_modules/pg/lib/index.js"));
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  try {
    const cu = (await import(pathToFileURL(TEP_CU).href)) as Mod;
    const moi = (await import(path.join(goc, "app/src/lib/deals.ts"))) as Mod & { khoaCanTinSql: () => string };
    const { NGUONG_VAO_PCT } = await import(path.join(goc, "app/src/lib/deals-chi-tiet.ts"));
    const { KIND } = await import(path.join(goc, "app/src/lib/vocab.generated.ts"));
    const phaCau = (sql: string, ten: string) => {
      if (pha === "min-max") return sql.replace(/min\(property_id\)/g, "max(property_id)");
      if (pha === "thu-tu" && ten === "nhe") return sql.replace(/g\.offer_id\s*$/, "g.offer_id DESC");
      return sql;
    };
    await c.connect();
    await c.query("BEGIN READ ONLY");
    await c.query("SET LOCAL statement_timeout = '120s'");
    const doMs = async (sql: string, vals: unknown[]) => {
      const ms: number[] = [];
      let ke: Record<string, unknown> = {};
      for (let i = 0; i < 3; i++) {
        const { rows } = await c.query(`EXPLAIN (ANALYZE, FORMAT JSON) ${sql}`, vals);
        ke = rows[0]["QUERY PLAN"][0];
        ms.push(Number(ke["Execution Time"]));
      }
      return { ms: Math.round(ms.sort((a, b) => a - b)[1] * 10) / 10, ke };
    };
    const bam = (rows: Record<string, unknown>[], sap: boolean) => {
      const cap = rows.map((r) => `${r.offer_id ?? ""}|${r.can_key}|${r.area_id ?? ""}|${r.nut ?? ""}`);
      if (sap) cap.sort();
      return createHash("sha256").update(cap.join("\n")).digest("hex").slice(0, 16);
    };
    let motTin: string | null = null;
    for (const kind of [KIND.sale, KIND.rent_lt]) {
      for (const ten of ["nhe", "cay"] as const) {
        const f = ten === "nhe" ? "dealsNheSql" : "dealsCaySql";
        const vals = ten === "nhe" ? [kind, NGUONG_VAO_PCT, null, null, null] : [kind, NGUONG_VAO_PCT, null];
        const sqlCu = cu[f]({ cloud: true });
        const sqlMoi = phaCau(moi[f]({ cloud: true }), ten);
        const a = (await c.query(sqlCu, vals)).rows;
        const b = (await c.query(sqlMoi, vals)).rows;
        if (ten === "nhe" && !motTin) motTin = (b[0]?.offer_id as string) ?? null;
        const ta = await doMs(sqlCu, vals);
        const tb = await doMs(sqlMoi, vals);
        const tom = (r: Record<string, unknown>[], t: { ms: number }) => ({ ms: t.ms, dong: r.length, can: new Set(r.map((x) => x.can_key)).size, bam: bam(r, ten === "cay") });
        const dong = { kind, cau: ten, cu: tom(a, ta), moi: tom(b, tb) } as Record<string, any>;
        dong.khop = dong.cu.bam === dong.moi.bam && dong.cu.dong === dong.moi.dong;
        dong.nhanh = tb.ms <= 1.5 * ta.ms;
        if (!dong.khop) { lech++; console.error(`LỆCH ${kind} ${ten}: băm ${dong.cu.bam} → ${dong.moi.bam}, dòng ${dong.cu.dong} → ${dong.moi.dong}`); }
        if (!dong.nhanh) { lech++; console.error(`CHẬM ${kind} ${ten}: ${ta.ms} ms → ${tb.ms} ms (> 1,5 lần)`); }
        ra.push(dong); console.log(JSON.stringify(dong));
      }
    }
    // Danh sách cũ có bảng hạng.
    {
      const vals = [NGUONG_VAO_PCT, 30];
      const ta = await doMs(cu.dealsSql({ cloud: true, coBang: true }), vals);
      const tb = await doMs(phaCau(moi.dealsSql({ cloud: true, coBang: true }), "ds"), vals);
      const dong = { cau: "dealsSql-coBang", cu_ms: ta.ms, moi_ms: tb.ms, nhanh: tb.ms <= 1.5 * ta.ms };
      if (!dong.nhanh) { lech++; console.error(`CHẬM dealsSql coBang: ${ta.ms} ms → ${tb.ms} ms (> 1,5 lần)`); }
      ra.push(dong); console.log(JSON.stringify(dong));
    }
    // Câu tra một tin của crumb.
    if (!motTin) throw new Error("đọc nhẹ không trả tin nào — không có mã tin để đo crumb");
    {
      const ta = await doMs(crumbCu(chuCu), [motTin]);
      const tb = await doMs(phaCau(moi.khoaCanTinSql(), "crumb"), [motTin]);
      const nut: Record<string, unknown>[] = [];
      const duyet = (n: Record<string, unknown>) => { if (n["Relation Name"] === "property_offers") nut.push(n); for (const k of (n.Plans as Record<string, unknown>[]) ?? []) duyet(k); };
      duyet(tb.ke.Plan as Record<string, unknown>);
      const coDieuKien = nut.length > 0 && nut.every((n) => /offer_id/.test(`${n["Index Cond"] ?? ""} ${n.Filter ?? ""}`));
      const kieu = nut.map((n) => `${n["Node Type"]}[${n["Index Cond"] ?? n.Filter ?? "không điều kiện"}]`);
      const dong = { cau: "crumb", tin: createHash("sha256").update(motTin).digest("hex").slice(0, 10), cu_ms: ta.ms, moi_ms: tb.ms, nhanh: tb.ms <= 1.5 * ta.ms, property_offers: kieu, dieu_kien_offer_id: coDieuKien };
      if (!dong.nhanh) { lech++; console.error(`CHẬM crumb: ${ta.ms} ms → ${tb.ms} ms (> 1,5 lần)`); }
      if (!coDieuKien) { lech++; console.error(`crumb quét trọn property_offers: ${kieu.join(", ")}`); }
      ra.push(dong); console.log(JSON.stringify(dong));
    }
  } finally {
    rmSync(TEP_CU, { force: true });
    try { await c.query("ROLLBACK"); } catch { /* chưa mở giao dịch */ }
    await c.end().catch(() => {});
  }
  // Ghi ra .acceptance-runs, không vào evidence/ của hồ sơ đã ký: làn ghim dừng khi eval chạm hồ sơ đã thông.
  const RA = path.join(goc, ".acceptance-runs/deals-cloud-tai-cham");
  if (!pha) { mkdirSync(RA, { recursive: true }); writeFileSync(path.join(RA, "khop-khoa-can-may-thu.json"), JSON.stringify({ luc: new Date().toISOString(), ra }, null, 1)); }
  console.log(lech ? `KẾT: ${lech} chỗ lệch` : "KẾT: bốn cặp khớp, mọi câu không chậm quá 1,5 lần, crumb chỉ đọc dòng của tin");
  process.exit(lech ? 1 : 0);
}
main().catch((e) => { rmSync(TEP_CU, { force: true }); console.error(String(e?.message ?? e).slice(0, 400)); process.exit(2); });
void readFileSync;
