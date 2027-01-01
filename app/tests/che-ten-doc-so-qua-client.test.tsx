// HT95: hàm nhận client thì đọc sổ tên qua chính client ấy, không qua pool chung. Không DB: DATABASE_URL trỏ cổng đóng TRƯỚC khi nạp lib, nên
// lời đọc nào rơi về pool chung cũng đỏ ngay thay vì đọc DB của máy. Mọi tên nguồn là tên bịa.
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import path from "node:path"
import { after, test } from "node:test"
import { pathToFileURL } from "node:url"

const CONG_DONG = "postgres://127.0.0.1:1/khong"
process.env.DATABASE_URL = CONG_DONG
const APP = path.join(import.meta.dirname, "..")
const CHEP = path.join(APP, ".next", "cache", `ht95q-${process.pid}`)
after(() => rmSync(CHEP, { recursive: true, force: true }))

const TEN = "Zorvaclient", LAT = "ht95-client"
const bai = {
  item_id: 7, lat: LAT, double_label: false, so: 0, text: `Bán căn ở ${TEN}`, group_name: `Hội ${TEN}`, posted_at: null, ref_id: "r", stratum: "SG-1", ghep: null, draft: null,
  media: null, media_files: null, snapshot_id: "s", sender_name: null, sender_id: null,
}
const nhom = { stratum: "SG-1", group_name: `Hội ${TEN}`, tong: 1, cua_toi: 0, con: 1, cho: 0, da_gan: 0, can_ngu_canh: 0, theo_loai: {} }
/** Client giả: trả sổ tên, bài và bảng nhóm; câu nào không biết thì trả rỗng. */
const client = { query: async (sql: string) => ({ rows:
  / AS bang/.test(sql) ? [{ bang: true, cot: true }]
  : /FROM source_registry/.test(sql) ? [{ code: "S99", real_name: TEN, ids: [], match_whole: false }]
  : /GROUP BY (n|b)\.stratum/.test(sql) ? [nhom]
  : /FROM eval_labels WHERE item_id = \$1 AND labeler_id/.test(sql) ? [{ field: "project", value: `khu ${TEN}`, not_stated: false, basis: null }]
  : /eval_label_items i/.test(sql) ? [bai] : [] }) } as never

type Lib = { lq: typeof import("../src/lib/labels-queries"); lh: typeof import("../src/lib/labels-luot-hai") }
const HAM: [string, (l: Lib) => Promise<unknown>][] = [
  ["tinKe", (l) => l.lq.tinKe("u", LAT, client)],
  ["nhomCuaLat", (l) => l.lq.nhomCuaLat("u", LAT, client)],
  ["doiChieu", (l) => l.lh.doiChieu("u", 7, client)],
  ["bangTruongHop", (l) => l.lh.bangTruongHop(LAT, client)],
]
const LOI_POOL = (e: { code?: string; errors?: { code?: string }[] }) => e.code === "ECONNREFUSED" || !!e.errors?.some((x) => x.code === "ECONNREFUSED")

/** Bản chép của một tệp lib với lời đọc sổ không truyền client. */
async function banQuen(rel: string) {
  const goc = readFileSync(path.join(APP, rel), "utf8")
  const src = goc.replaceAll("docSoTenBatBuoc(q)", "docSoTenBatBuoc()")
  assert.equal(goc.split("docSoTenBatBuoc(q)").length - 1, 2, `${rel}: đủ hai chỗ đọc sổ truyền client`)
  mkdirSync(CHEP, { recursive: true })
  const f = path.join(CHEP, path.basename(rel))
  writeFileSync(f, src.replace(/from "\.\/([^"]+)"/g, (_, t: string) => `from "${pathToFileURL(path.join(APP, "src/lib", `${t}.ts`)).href}"`))
  return import(pathToFileURL(f).href)
}

test("HT95-AC-7 bốn hàm nhận client đọc sổ tên qua client ấy, chạy được khi DB chung là cổng đóng", async () => {
  const that: Lib = { lq: await import("../src/lib/labels-queries"), lh: await import("../src/lib/labels-luot-hai") }
  for (const [ten, goi] of HAM) {
    const ra = JSON.stringify(await goi(that))
    assert.ok(ra.includes("S99"), `${ten}: không thấy mã thay tên`)
    assert.ok(!ra.includes(TEN), `${ten}: còn tên nguồn`)
  }
  const quen: Lib = { lq: await banQuen("src/lib/labels-queries.ts"), lh: await banQuen("src/lib/labels-luot-hai.ts") }
  for (const [ten, goi] of HAM) await assert.rejects(goi(quen), LOI_POOL, `chiều đỏ không đỏ: ${ten} đọc sổ qua pool chung`)
})

test("HT95-AC-7 test khử trùng ảnh đã ký chạy trọn khi DB chung là cổng đóng", () => {
  const env: NodeJS.ProcessEnv & Record<string, string | undefined> = { ...process.env, DATABASE_URL: CONG_DONG }
  delete env.NODE_TEST_CONTEXT
  const r = spawnSync(process.execPath, ["--import", "tsx", "--test", "--test-reporter=tap", "tests/khu-trung-anh.test.tsx"], { cwd: APP, env, encoding: "utf8", timeout: 120_000 })
  assert.deepEqual([r.status, r.stdout.match(/^# pass (\d+)/m)?.[1], r.stdout.match(/^# fail (\d+)/m)?.[1]], [0, "8", "0"], r.stdout.slice(-2000))
})
