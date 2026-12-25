/**
 * BT6b xem lượt chạy trên Ops: đọc sổ lượt chạy (view job_runs, migration 182) thành dữ liệu cho vùng «Lượt chạy 7 ngày». Chỉ gọi ở máy thu:
 * sổ không có trên máy chủ. Tên lịch, tác vụ, bước trong sổ có thể mang tên nguồn thật, nên câu SQL chỉ trả băm của tên, và
 * ở đây băm đổi sang nhãn; `id`, `khoa` là số thứ tự. Tên thô không rời DB: `next dev` đẩy cả giá trị trung gian của lượt dựng xuống trình duyệt.
 */
import { createHash } from "node:crypto"
import type { Pool, PoolClient } from "pg"

import { vnDayKey, vnDayStart } from "./format"
import { SO_NGAY, type KetQuaLuot, type LuotChay, type SoLuotChay, type SoLuotChayKetQua, type TacVuChay } from "./luot-chay"
import { CHUA_DO, TAC_VU, type BuocKhai, type ChuaDoKhai, type TacVuKhai } from "./luot-chay-danh-muc"

/** Hạn chung của các câu đọc, tính cả lúc chờ khoá bảng; không tính lúc chờ mượn kết nối. */
const HAN_MS = 5_000
const NGAY_MS = 86_400_000

export type DanhMuc = { tacVu: readonly TacVuKhai[]; chuaDo: readonly ChuaDoKhai[] }
const DANH_MUC: DanhMuc = { tacVu: TAC_VU, chuaDo: CHUA_DO }

type DongMoc = { schedule: string; job: string; source_code: string | null; tu: Date | null; nap: Date }
type DongLuot = {
  schedule: string; job: string; started_at: Date; ended_at: Date; status: KetQuaLuot
  steps_seen: number; steps_expected: number; failed_step: string | null; failed_exit_code: number | null; last_step: string; step_no: number; ends_run: boolean
}

const bamSql = (cot: string) => `'sha256:' || encode(sha256(convert_to(${cot}, 'UTF8')), 'hex')`
const MOC_SQL = `SELECT ${bamSql("s.schedule")} AS schedule, ${bamSql("s.job")} AS job, max(s.source_code) AS source_code, min(s.started_at) AS tu, max(s.loaded_at) AS nap
  FROM job_step_runs s GROUP BY s.schedule, s.job ORDER BY s.schedule, s.job`
// Bước tệp bọc đã in mà bên ghi chưa khai thì step_no trống: lấy vị trí của nó trong lượt. Dòng không giờ vẫn tính vào vị trí.
// Gom số thứ tự bước một lần rồi nối: sổ không có chỉ mục theo lượt, tra riêng từng lượt mất 38 giây ở cỡ 90 ngày.
const LUOT_SQL = `WITH luot AS MATERIALIZED (SELECT * FROM job_runs WHERE started_at >= $1),
  buoc AS (
    SELECT DISTINCT ON (schedule, job, run_key, step) schedule, job, run_key, step, COALESCE(step_no, vi_tri)::integer AS step_no, ends_run
      FROM (SELECT *, row_number() OVER (PARTITION BY schedule, job, run_key ORDER BY id) AS vi_tri
              FROM job_step_runs WHERE started_at >= $1 OR started_at IS NULL) d
     ORDER BY schedule, job, run_key, step, (exit_code <> 0) DESC, id)
  SELECT ${bamSql("l.schedule")} AS schedule, ${bamSql("l.job")} AS job, l.started_at, l.ended_at, l.status, l.steps_seen, l.steps_expected,
         ${bamSql("l.failed_step")} AS failed_step, l.failed_exit_code, ${bamSql("l.last_step")} AS last_step, b.step_no, b.ends_run
    FROM luot l
    LEFT JOIN buoc b ON b.schedule = l.schedule AND b.job = l.job AND b.run_key = l.run_key AND b.step = COALESCE(l.failed_step, l.last_step)
   ORDER BY l.started_at DESC, l.run_key DESC`

/** `bam`: băm từ DB. `khai` là chữ thường, hoặc chính băm ấy khi chữ thật mang tên nguồn (như khopTen của pipeline/so-luot-chay/lich.mjs). */
const khop = (bam: string, khai: string): boolean => bam === (khai.startsWith("sha256:") ? khai : `sha256:${createHash("sha256").update(khai).digest("hex")}`)

/** Nhật ký máy chủ, không qua console: `next dev` phát lại console của lượt dựng ở trình duyệt. DB tắt hẳn thì Node ném lỗi có câu rỗng, chỉ còn mã. */
const ghiLoi = (e: unknown) => { process.stderr.write(`[luot-chay] không đọc được sổ lượt chạy: ${e instanceof Error ? [(e as { code?: string }).code, e.message].filter(Boolean).join(" ") || e.name : String(e)}\n`) }
class LoiDb extends Error {}
/** Ghi câu lỗi của DB vào nhật ký rồi thay bằng lỗi trống. Gọi `pg` bằng callback, vì `next dev` đẩy cả promise bị từ chối của lượt dựng xuống trình duyệt. */
const giauLoi = (e: Error) => { ghiLoi(e); return new LoiDb("cơ sở dữ liệu báo lỗi, xem nhật ký máy chủ") }
/** Trao kết nối qua `nhan`, không qua giá trị của promise: kết nối mang địa chỉ DB và khoá huỷ câu lệnh. */
const muon = (db: Pick<Pool, "connect">, nhan: (c: PoolClient) => void) =>
  new Promise<void>((duoc, hong) => db.connect((e, c) => { if (e || !c) return hong(giauLoi(e ?? new Error("không mượn được kết nối"))); nhan(c); duoc() }))
const hoi = <T extends object>(client: PoolClient, cau: string, thamSo: unknown[] = []) =>
  new Promise<T[]>((duoc, hong) => client.query<T>(cau, thamSo, (e, r) => (e ? hong(giauLoi(e)) : duoc(r.rows))))

async function docDong(client: PoolClient, tu: Date): Promise<{ moc: DongMoc[]; luot: DongLuot[] }> {
  const batDau = Date.now()
  await hoi(client, "BEGIN READ ONLY")
  await hoi(client, `SET LOCAL statement_timeout = ${HAN_MS}`)
  const moc = await hoi<DongMoc>(client, MOC_SQL)
  await hoi(client, `SET LOCAL statement_timeout = ${Math.max(1, HAN_MS - (Date.now() - batDau))}`)
  const luot = await hoi<DongLuot>(client, LUOT_SQL, [tu])
  await hoi(client, "COMMIT")
  return { moc, luot }
}

function doiLuot(r: DongLuot, khoa: string, buoc: readonly BuocKhai[]): LuotChay {
  const xau = r.status === "failed" ? r.failed_step : r.status === "incomplete" ? r.last_step : null
  return {
    khoa,
    luc: r.started_at.getTime(),
    giay: r.status === "open" ? null : Math.round((r.ended_at.getTime() - r.started_at.getTime()) / 1000),
    ketQua: r.status,
    buoc: xau === null ? null : { so: r.step_no, tong: Math.max(r.steps_expected, r.step_no), ten: buoc.find(([k]) => khop(xau, k))?.[1] ?? null },
    ma: r.status === "failed" ? r.failed_exit_code : null,
    chay: (r.status === "ok" || r.status === "open") && r.steps_seen < r.steps_expected ? { so: r.steps_seen, tong: r.steps_expected, coTheXong: r.status === "open" && r.ends_run } : null,
  }
}

export async function docSoLuotChay(db: Pick<Pool, "connect">, nowMs: number, danhMuc: DanhMuc = DANH_MUC): Promise<SoLuotChay> {
  const tu = vnDayStart(vnDayKey(nowMs - (SO_NGAY - 1) * NGAY_MS))
  let client!: PoolClient
  await muon(db, (c) => { client = c })
  // Kết nối đã mượn thì pool thôi nghe «error»; không ai nghe mà DB đứt là Node ném lỗi ngoài mọi try/catch. Câu đang chạy tự báo hỏng.
  const nghe = () => {}
  client.on("error", nghe)
  let dong: Awaited<ReturnType<typeof docDong>>
  let hong: Error | undefined
  try {
    dong = await docDong(client, tu)
  } catch (e) {
    // Lùi giao dịch mà cũng hỏng thì bỏ hẳn kết nối, không trả nó về pool.
    hong = await hoi(client, "ROLLBACK").then(() => undefined, (l: Error) => l)
    throw e
  } finally {
    // Trả trước rồi mới gỡ: pool nghe lại ngay trong release.
    client.release(hong)
    client.off("error", nghe)
  }

  const conLai = new Set(dong.moc)
  const tacVu: TacVuChay[] = []
  const them = (m: DongMoc | undefined, khai: { nguon: string | null; ten: string; buoc: readonly BuocKhai[] }) => {
    if (m) conLai.delete(m)
    const id = `tv-${tacVu.length + 1}`
    const ds = m ? dong.luot.filter((r) => r.schedule === m.schedule && r.job === m.job) : []
    tacVu.push({
      id, nguon: khai.nguon, ten: khai.ten,
      tongBuoc: khai.buoc.length || (ds[0]?.steps_expected ?? 0),
      luot: ds.map((r, i) => doiLuot(r, `${id}-${i + 1}`, khai.buoc)),
      coGioTu: m?.tu?.getTime() ?? null,
    })
  }
  for (const k of danhMuc.tacVu) them(dong.moc.find((m) => khop(m.schedule, k.schedule) && khop(m.job, k.job)), k)

  // Lịch khai «chưa đo» mà sổ đã có dòng thì là tác vụ đã đo, không đợi sửa danh mục.
  const chuaDo = danhMuc.chuaDo.filter((k) => {
    const co = [...conLai].filter((m) => khop(m.schedule, k.schedule))
    co.forEach((m, i) => them(m, { nguon: k.nguon, ten: i ? `${k.ten} ${i + 1}` : k.ten, buoc: [] }))
    return co.length === 0
  })
  const la = [...conLai]
  la.forEach((m, i) => them(m, { nguon: m.source_code, ten: la.length > 1 ? `Tác vụ chưa có nhãn ${i + 1}` : "Tác vụ chưa có nhãn", buoc: [] }))

  return {
    nowMs,
    napLuc: dong.moc.length ? Math.max(...dong.moc.map((m) => m.nap.getTime())) : null,
    tacVu,
    chuaDo: chuaDo.map((k, i) => ({ id: `cd-${i + 1}`, nguon: k.nguon, ten: k.ten, lyDo: k.lyDo })),
  }
}

/** Cho trang: lỗi thì vùng hiện hộp lỗi. Câu lỗi của DB ở lại nhật ký máy chủ. */
export async function docSoLuotChayAnToan(db: Pick<Pool, "connect">, nowMs: number, danhMuc?: DanhMuc): Promise<SoLuotChayKetQua> {
  try {
    return { ok: true, data: await docSoLuotChay(db, nowMs, danhMuc) }
  } catch (e) {
    if (!(e instanceof LoiDb)) ghiLoi(e)
    return { ok: false }
  }
}
