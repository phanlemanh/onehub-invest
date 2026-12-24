// ban-chep.ts — BT6b AC-9 (E10), gọi từ ban-chep.sh. DATABASE_URL trỏ DB của riêng lượt, chỉ có bảng job_step_runs và view job_runs chép từ
// sổ thật. In tên việc của app và số đếm, không in tên trong sổ.
// Thư mục này không có node_modules: dùng luôn pool của app, nó đọc DATABASE_URL.
import { createHash } from "node:crypto"

import { pool } from "../../../app/src/lib/db"
import { docSoLuotChay } from "../../../app/src/lib/luot-chay-doc"
import { CHUA_DO, TAC_VU } from "../../../app/src/lib/luot-chay-danh-muc"

const TOI_DA_MS = 2_000
const DONG_TOI_THIEU = 400_000

/** Câu đếm viết riêng trên bảng bước: không dùng view, không dùng mốc giờ của app. */
const DEM_RIENG = `SELECT schedule, job, max(ma) AS nguon, count(*)::int AS luot, count(*) FILTER (WHERE hong)::int AS hong
  FROM (SELECT schedule, job, run_key, max(source_code) AS ma, min(started_at) AS dau, bool_or(exit_code <> 0) AS hong FROM job_step_runs GROUP BY 1, 2, 3) x
 WHERE (dau AT TIME ZONE 'Asia/Ho_Chi_Minh')::date > ($1::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - 7
 GROUP BY 1, 2 ORDER BY 1, 2`

type Dem = { ten: string; nguon: string | null; luot: number; hong: number }
const bam = (c: string) => (c.startsWith("sha256:") ? c : `sha256:${createHash("sha256").update(c).digest("hex")}`)
/** Tên việc của app cho một cặp (lịch, tác vụ) trong sổ, tra riêng ở đây, không đi qua bộ đọc. */
const tenCua = (schedule: string, job: string): string =>
  TAC_VU.find((k) => bam(k.schedule) === bam(schedule) && bam(k.job) === bam(job))?.ten ?? CHUA_DO.find((k) => bam(k.schedule) === bam(schedule))?.ten ?? "không nhận ra"
/** Từng tác vụ một, theo tên: đổi chỗ số của hai tác vụ cùng nguồn cũng là lệch. */
function lechTacVu(app: Dem[], rieng: Dem[]): string[] {
  const khoa = (ds: Dem[]) => ds.map((d) => `${d.nguon ?? "hệ thống"} · ${d.ten}: ${d.luot} lượt, ${d.hong} hỏng`).sort()
  const [a, b] = [khoa(app), khoa(rieng)]
  return [...a.filter((x) => !b.includes(x)).map((x) => `app ${x}`), ...b.filter((x) => !a.includes(x)).map((x) => `đếm riêng ${x}`), ...(a.length === b.length ? [] : [`app ${a.length} tác vụ, đếm riêng ${b.length}`])]
}

async function chinh(): Promise<number> {
  const { rows: [{ nap }] } = await pool.query<{ nap: Date }>("SELECT max(loaded_at) AS nap FROM job_step_runs")
  if (!nap) { console.log("ban-chep: sổ trong bản chép trống"); return 3 }
  console.log(`ban-chep: bản chép nạp sổ lần cuối ${nap.toISOString()}`)
  const so = await docSoLuotChay(pool, nap.getTime())
  const rieng = (await pool.query(DEM_RIENG, [nap])).rows as { schedule: string; job: string; nguon: string | null; luot: number; hong: number }[]
  const dem = new Map<string, number>()
  const tenRieng = (schedule: string, job: string): string => {
    const t = tenCua(schedule, job)
    const n = (dem.get(t) ?? 0) + 1
    dem.set(t, n)
    return n > 1 ? `${t} ${n}` : t
  }
  const demRieng: Dem[] = rieng.map((r) => ({ ten: tenRieng(r.schedule, r.job), nguon: r.nguon, luot: r.luot, hong: r.hong }))
  const cuaApp = so.tacVu.filter((t) => t.luot.length).map((t) => ({ ten: t.ten, nguon: t.nguon, luot: t.luot.length, hong: t.luot.filter((l) => l.ketQua === "failed").length }))
  for (const t of cuaApp) console.log(`  ${t.nguon ?? "hệ thống"} · ${t.ten}: ${t.luot} lượt, ${t.hong} hỏng`)
  let loi = 0
  for (const x of lechTacVu(cuaApp, demRieng)) { console.log(`LỆCH: ${x}`); loi = 1 }
  // Chiều đỏ, trên số cố định để không phụ thuộc sổ: hai tác vụ cùng nguồn bị đổi chỗ số cho nhau thì phép so phải bắt được cả bốn vế.
  const mau: Dem[] = [{ ten: "A", nguon: "S03", luot: 5, hong: 1 }, { ten: "B", nguon: "S03", luot: 2, hong: 0 }]
  const doiCho = lechTacVu([{ ...mau[0], luot: 2, hong: 0 }, { ...mau[1], luot: 5, hong: 1 }], mau).length
  console.log(`ban-chep: đối chứng đổi chỗ số của hai tác vụ cùng nguồn: bắt được ${doiCho}/4 vế, để nguyên ${lechTacVu(mau, mau).length}`)
  if (doiCho !== 4 || lechTacVu(mau, mau).length) loi = 1
  const nguon = (ds: { nguon: string | null }[]) => [...new Set(ds.map((d) => d.nguon).filter((x) => x !== null))].sort()
  const [na, nb] = [nguon(cuaApp), nguon(rieng)]
  if (na.join() !== nb.join() || na.length === 0) { console.log(`LỆCH nguồn: app ${na.join(", ")} | đếm riêng ${nb.join(", ")}`); loi = 1 }
  console.log(`ban-chep: ${na.length} nguồn có lượt (${na.join(", ")}), ${cuaApp.length} tác vụ, đếm riêng ${rieng.length}`)
  const la = so.tacVu.filter((t) => t.ten.startsWith("Tác vụ chưa có nhãn")).length + so.tacVu.flatMap((t) => t.luot).filter((l) => l.buoc && l.buoc.ten === null).length
  console.log(`ban-chep: tên không nhận ra ${la}`)
  if (la) loi = 1

  // Nhân sổ lùi về quá khứ tới cỡ 90 ngày. Số lượt trong bảy ngày giữ nguyên, nên phép so vẫn áp được sau khi nhân.
  const { rows: [{ n }] } = await pool.query<{ n: number }>("SELECT count(*)::int AS n FROM job_step_runs WHERE started_at IS NOT NULL")
  const ban = Math.ceil(DONG_TOI_THIEU / n)
  await pool.query(`INSERT INTO job_step_runs (job, source_code, step, step_no, steps_expected, exit_code, duration_seconds, fast_run, started_at, ended_at, run_key, log_file,
      log_offset, line_hash, repeat_no, loaded_at, schedule, ends_run)
    SELECT job, source_code, step, step_no, steps_expected, exit_code, duration_seconds, fast_run, started_at - g * interval '8 days', ended_at - g * interval '8 days',
      run_key || '~' || g, log_file, log_offset, line_hash || '~' || g, repeat_no, loaded_at, schedule, ends_run
      FROM job_step_runs, generate_series(1, $1) g WHERE started_at IS NOT NULL ORDER BY g DESC, id`, [ban])
  await pool.query("ANALYZE job_step_runs")
  const { rows: [{ tong }] } = await pool.query<{ tong: number }>("SELECT count(*)::int AS tong FROM job_step_runs")
  const ms: number[] = []
  for (let i = 0; i < 3; i += 1) {
    const t0 = performance.now()
    const lai = await docSoLuotChay(pool, nap.getTime())
    ms.push(Math.round(performance.now() - t0))
    if (lai.tacVu.reduce((x, t) => x + t.luot.length, 0) !== so.tacVu.reduce((x, t) => x + t.luot.length, 0)) { console.log("LỆCH: nhân sổ về quá khứ làm đổi số lượt bảy ngày"); loi = 1 }
  }
  console.log(`ban-chep: ${tong} dòng, ba lần đọc ${ms.join(", ")} ms, trần ${TOI_DA_MS} ms`)
  if (tong < DONG_TOI_THIEU || ms.some((x) => x >= TOI_DA_MS)) { console.log("CHẬM hoặc chưa đủ dòng"); loi = 1 }
  return loi
}

chinh().then((ma) => { process.exitCode = ma }, (e: Error) => { console.error("ban-chep:", e.message); process.exitCode = 2 }).finally(() => pool.end())
