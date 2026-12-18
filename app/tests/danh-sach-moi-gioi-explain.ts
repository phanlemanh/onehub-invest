// danh-sach-moi-gioi-explain.ts — hồ sơ danh-sach-moi-gioi (NG3), dò AC-3: in EXPLAIN (ANALYZE, BUFFERS) của từng câu thật mà bên đọc
// people-loc.ts gửi cho ba ca chậm nhất của E14 (lọc phường cùng dự án, lọc thị trường, mục lọc dự án). Probe, không phải eval.
// Chỉ đọc; chỉ trên DB thử oneinvest_* (bản chép DB máy thu), cùng chốt với danh-sach-moi-gioi-that.ts. Kế hoạch in mã khu, mã dự án
// và tên bảng; không in giá trị dòng nào.
// Chạy: cd app && DATABASE_URL=<DB thử oneinvest_*> node --import tsx tests/danh-sach-moi-gioi-explain.ts [--ca 1,2,3]
import pg from "pg"

const URL_GOC = process.env.DATABASE_URL
if (!URL_GOC) {
  console.log("thiếu DATABASE_URL")
  process.exit(2)
}
const tenDb = new URL(URL_GOC).pathname.replace(/^\//, "")
if (!/^oneinvest_\w+$/.test(tenDb)) {
  console.log(`DB chung (${tenDb}) — chỉ chạy trên bản chép DB máy thu (DB thử oneinvest_*)`)
  process.exit(2)
}
const u = new URL(URL_GOC)
u.searchParams.set("options", "-c default_transaction_read_only=on")
process.env.DATABASE_URL = u.toString()
const i = process.argv.indexOf("--ca")
const CA = new Set((i >= 0 ? process.argv[i + 1] : "1,2,3").split(","))

async function main() {
  const db = new pg.Client({ connectionString: u.toString() })
  await db.connect()
  // Bên đọc tắt JIT cho danh sách và mục lọc (khongJit); probe đo cùng điều kiện, trừ khi gọi --jit.
  if (!process.argv.includes("--jit")) await db.query("SET jit = off")
  const m = await import("../src/lib/ops/people-loc")
  const { LOC_TRONG } = await import("../src/lib/ops/people-loc-url")
  const { pool } = await import("../src/lib/db")
  // Bên đọc nhận `q`: mỗi câu chạy EXPLAIN ANALYZE trước rồi chạy thật để hàm đi tiếp.
  let so = 0
  const q = {
    query: async (text: string, params?: unknown[]) => {
      const t0 = performance.now()
      const { rows } = await db.query<{ "QUERY PLAN": string }>(`EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT) ${text}`, params)
      console.log(`--- câu ${++so} (${(performance.now() - t0).toFixed(0)} ms kể cả EXPLAIN) ---`)
      console.log(text.replace(/\s+/g, " ").slice(0, 400))
      for (const r of rows) console.log(r["QUERY PLAN"])
      return db.query(text, params)
    },
  } as never
  const { rows: chon } = await db.query<{ phuong: string; thi_truong: string; du_an: string | null }>(
    `WITH p AS (SELECT o.area_id, a.parent_id, count(*) n FROM sale_offer_records o JOIN areas a ON a.id = o.area_id AND a.region_type = 'submarket'
                 WHERE o.retired_at IS NULL GROUP BY o.area_id, a.parent_id ORDER BY n DESC, o.area_id LIMIT 1),
          t AS (SELECT a.parent_id, count(*) n FROM sale_offer_records o JOIN areas a ON a.id = o.area_id AND a.region_type = 'submarket'
                 WHERE o.retired_at IS NULL GROUP BY a.parent_id ORDER BY n DESC, a.parent_id LIMIT 1)
     SELECT p.area_id AS phuong, t.parent_id AS thi_truong,
            (SELECT op.project_node_id::text FROM sale_offer_records o JOIN offer_project op ON op.offer_id = o.offer_id AND op.status = 'mot_du_an'
              WHERE o.retired_at IS NULL AND o.area_id = p.area_id GROUP BY op.project_node_id ORDER BY count(*) DESC, op.project_node_id LIMIT 1) AS du_an
       FROM p, t`,
  )
  const c = chon[0]
  console.log(`phường ${c.phuong} · thị trường ${c.thi_truong} · dự án ${c.du_an ?? "không có"}`)
  const loc = (p: object) => m.chuanHoaLoc({ ...LOC_TRONG, ...p }, true)
  if (CA.has("1") && c.du_an) {
    console.log("===== (3) lọc phường cùng dự án =====")
    await m.danhSachMoiGioi(await loc({ area: c.phuong, project: c.du_an }), true, q)
  }
  if (CA.has("2")) {
    console.log("===== (2) lọc thị trường =====")
    await m.danhSachMoiGioi(await loc({ area: c.thi_truong }), true, q)
  }
  if (CA.has("3")) {
    console.log("===== (5) mục lọc dự án =====")
    await m.mucLocDuAn(q)
  }
  await pool.end().catch(() => {})
  await db.end()
}

main().catch((e) => {
  console.error(e)
  process.exit(3)
})
