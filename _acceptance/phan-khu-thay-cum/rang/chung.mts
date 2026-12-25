// chung.mts — DA83: phần dùng chung của ba phép đo trên bản chép DB máy thu (that.mts, tin-that.mts, khong-cham.mts). Chỉ nhận DB của
// riêng lượt oneinvest_suite_* (db/db-thu.sh --chay). Chạy với thư mục hiện tại là app/ để tsx nhận tsconfig của app.
import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { pathToFileURL } from "node:url"

export const GOC = join(import.meta.dirname, "../../..")
export const URL_LUOT = process.env.DATABASE_URL ?? ""
if (!(URL_LUOT.split("?")[0].split("/").pop() ?? "").startsWith("oneinvest_suite_")) throw new Error("DA83 từ chối chạy: DATABASE_URL phải trỏ DB của riêng lượt oneinvest_suite_*")
export const pg = createRequire(join(GOC, "app/package.json"))("pg") as typeof import("pg")
export const DUYET = JSON.parse(readFileSync(join(import.meta.dirname, "ten-da-duyet.json"), "utf8")).ten as Record<string, string[]>

export const LA_MA = /^[A-Z]{1,2}\d{1,2}$/i
const LOAI_HANG = ["tmdv", "parking zone", "nhà để xe", "technopark"]
/** Tên loại hàng, viết riêng ở phép đo (không gọi luật đang đo). */
export const laLoaiHang = (t: string) => LOAI_HANG.includes(t.trim().toLowerCase().replace(/^(tmdv)\d+$/, "$1"))

/**
 * Bốn view mà bộ nạp của app hỏi cho từng tin, từng dự án → bảng cùng tên trong lược đồ da83t đứng trước public: trên cloud chúng cũng là
 * bảng, và view đệ quy tính lại mỗi câu thì hàng nghìn lời gọi không xong trong trần của lượt. Trả URL đã đặt search_path.
 */
export async function dungBangNhuCloud(): Promise<string> {
  const c = new pg.Client({ connectionString: URL_LUOT })
  await c.connect()
  try {
    await c.query("DROP SCHEMA IF EXISTS da83t CASCADE; CREATE SCHEMA da83t")
    for (const [t, cot] of [["offer_registry_link", ["offer_id"]], ["registry_buildings", ["building_key", "region_node_id"]],
      ["project_public_profiles", ["slug", "project_node_id"]], ["sale_offers", ["offer_id", "seller_ref"]]] as const) {
      await c.query(`CREATE TABLE da83t.${t} AS SELECT * FROM public.${t}`)
      for (const k of cot) await c.query(`CREATE INDEX ON da83t.${t} (${k})`)
      await c.query(`ANALYZE da83t.${t}`)
    }
  } finally {
    await c.end()
  }
  const u = new URL(URL_LUOT)
  u.searchParams.set("options", "-c search_path=da83t,public")
  return u.toString()
}

const thay = (tep: string, cu: string, moi: string) => {
  const src = readFileSync(join(GOC, tep), "utf8")
  assert.equal(src.split(cu).length, 2, `${tep}: chỗ thay phải có đúng một lần`)
  return src.replace(cu, () => moi)
}

/** Bản sao của một tệp app/src/lib với một chỗ bị thay; nằm trong app/tests để tsx dùng tsconfig của app, xoá khi tiến trình thoát. */
export async function banSaoApp<T>(tep: string, cu: string, moi: string): Promise<T> {
  const dir = join(GOC, "app/tests", `.da83-${process.pid}`)
  mkdirSync(dir, { recursive: true })
  process.once("exit", () => rmSync(dir, { recursive: true, force: true }))
  const ra = join(dir, tep)
  writeFileSync(ra, thay(`app/src/lib/${tep}`, cu, moi).replace(/from "\.\//g, 'from "../../src/lib/'))
  return (await import(pathToFileURL(ra).href)) as T
}

type LamTuoi = { lamTuoiSoDuAn: (x: { client: InstanceType<typeof pg.Client>; neuCuGiay: number; log?: () => void }) => Promise<{ ket: string }> }
export const soThat = (await import(join(GOC, "pipeline/lam-tuoi-so-du-an.mjs"))) as LamTuoi
/** Bản sao của bước làm tươi sổ với một chỗ bị thay, ở thư mục tạm. */
export async function banSaoSo(cu: string, moi: string): Promise<LamTuoi> {
  const tam = mkdtempSync(join(realpathSync(tmpdir()), "da83-so-"))
  process.once("exit", () => rmSync(tam, { recursive: true, force: true }))
  const ra = join(tam, "so.mjs")
  const nen = pathToFileURL(join(GOC, "pipeline/")).href
  writeFileSync(ra, thay("pipeline/lam-tuoi-so-du-an.mjs", cu, moi).replaceAll(/from "\.\/(lib\/[^"]+)"/g, (_, t) => `from ${JSON.stringify(nen + t)}`))
  return (await import(pathToFileURL(ra).href)) as LamTuoi
}

/** Một lượt làm tươi sổ trên DB của lượt rồi đọc lại sổ. Lượt không thật sự dựng sổ (chưa áp 180, phanh…) là lỗi, không phải bỏ qua. */
export async function lamTuoi(client: InstanceType<typeof pg.Client>, ban: LamTuoi) {
  const { ket } = await ban.lamTuoiSoDuAn({ client, neuCuGiay: 0, log: () => {} })
  assert.equal(ket, "da-lam-tuoi", `bước làm tươi trả «${ket}»`)
  return new Map((await client.query("SELECT * FROM registry_projects")).rows.map((d) => [Number(d.project_node_id), d as Record<string, unknown>]))
}

/** Chạy `viec` trên từng phần tử, tối đa `n` việc một lúc. */
export async function chayDongThoi<T>(ds: readonly T[], n: number, viec: (x: T) => Promise<void>) {
  const hang = [...ds]
  await Promise.all(Array.from({ length: n }, async () => { for (let x = hang.pop(); x !== undefined; x = hang.pop()) await viec(x) }))
}
