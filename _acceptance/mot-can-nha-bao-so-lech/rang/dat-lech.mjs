// dat-lech.mjs — đổi năm dòng do2-* của bản nhìn màn (nhin.sh) sang lệch tự soát hoặc trả về như cũ. Chỉ chạy trên DB thử
// oneinvest_suite_do4nhin_so. Bản gốc của năm dòng giữ ở bảng do4_goc, nên «khop» trả đúng từng ký tự.
import { createRequire } from "node:module"

const pg = createRequire(new URL("../../../pipeline/package.json", import.meta.url))("pg")
const url = process.env.DATABASE_URL ?? ""
const che = process.argv[2]
if (!url.endsWith("/oneinvest_suite_do4nhin_so")) { console.error("dat-lech: DATABASE_URL không phải DB nhìn màn — dừng"); process.exit(2) }
if (che !== "lech" && che !== "khop") { console.error("dùng: dat-lech.mjs lech|khop"); process.exit(2) }
const NAM = `(check_name, entity) IN (('do2-gan-dung', 'toa'), ('do2-tach-nham', 'tat-ca'),
  ('do2-tre-ngung-rao', 'S03'), ('do2-tre-ngung-rao', 'S05'), ('do2-tre-ngung-rao', 'S06'))`
const c = new pg.Client({ connectionString: url })
await c.connect()
try {
  await c.query("BEGIN")
  await c.query(`CREATE TABLE IF NOT EXISTS public.do4_goc AS SELECT id, status, detail FROM dq_check_results WHERE ${NAM}`)
  const goc = (await c.query("SELECT count(*)::int AS n FROM public.do4_goc")).rows[0].n
  if (goc !== 5) throw new Error(`cần năm dòng để đổi, đang có ${goc}`)
  const r = che === "khop"
    ? await c.query("UPDATE dq_check_results d SET status = g.status, detail = g.detail FROM public.do4_goc g WHERE g.id = d.id")
    : await c.query(`UPDATE dq_check_results d SET status = 'fail', detail = (g.detail::jsonb || '{"ten_soat":"lat-lech"}')::text
        FROM public.do4_goc g WHERE g.id = d.id`)
  if (r.rowCount !== 5) throw new Error(`đổi ${r.rowCount} dòng, cần 5`)
  await c.query("COMMIT")
  console.log(`dat-lech: ${che} — 5 dòng`)
} catch (e) {
  await c.query("ROLLBACK")
  console.error(`dat-lech: ${e.message}`)
  process.exitCode = 1
} finally {
  await c.end()
}
