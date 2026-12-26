// pheu-s03-nhip-do.test.tsx — hồ sơ pheu-s03-bo-dong-nhip-do (HT102): trang Thu thập ở máy thu (readGateFunnel) không đếm
// dòng `<mốc giờ> beat lan-thu <mã>` thành tin, và cho cùng số với bản tin gửi cloud (parseLog). Thuần: HOME giả, không DB,
// không mạng. Giờ cố định, số mong đợi viết trước. Bên bản tin: pipeline/scripts/pheu-s03-nhip-do.test.mjs.
import { after, before, test } from "node:test"
import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { basename, dirname, join } from "node:path"
import { pathToFileURL } from "node:url"

type Dem = { messages: number; passed: number; skipped: number; accepted: number; media: number }
type Pheu = { lastEventAt: string | null; today: Dem; last7: Dem }
type Nhom = { name: string; seen?: number | null; passed?: number | null; skipped?: number | null; accepted?: number | null }
type DocTrang = (o: { now: number }) => Promise<Pheu>
type DocTin = (text: string, o: { now: number }) => { funnel: Pheu; groups: Nhom[] }

const TRANG = join(import.meta.dirname, "../src/lib/collections-queries.ts")
const TIN = join(import.meta.dirname, "../../pipeline/lib/ops-flow.mjs")
const DONG_BO = "if (NHIP_DO.test(line)) continue;"
const NOW = Date.parse("2026-12-25T10:00:00.000Z")
const truoc = (phut: number) => new Date(NOW - phut * 60_000).toISOString()

const homeCu = process.env.HOME
const home = mkdtempSync(join(tmpdir(), "ht102-"))
before(() => {
  delete process.env.VERCEL
  process.env.HOME = home
  mkdirSync(join(home, ".openclaw/logs"), { recursive: true })
})
after(() => {
  process.env.HOME = homeCu
  rmSync(home, { recursive: true, force: true })
})

/** Bản sao tệp nguồn đã thay `cu` bằng `moi`, nằm cạnh bản thật để import tương đối còn đúng. */
async function banPha(goc: string, ten: string, cu: string, moi: string): Promise<Record<string, unknown>> {
  const s = readFileSync(goc, "utf8")
  assert.ok(s.includes(cu), `mỏ neo «${cu}» không còn trong ${basename(goc)} — thước mất mỏ neo`)
  const tep = join(dirname(goc), `.ht102-${ten}-${process.pid}-${basename(goc)}`)
  writeFileSync(tep, s.replace(cu, () => moi))
  try { return await import(pathToFileURL(tep).href) } finally { rmSync(tep, { force: true }) }
}
const nguon = async () => {
  const t = await import("../src/lib/collections-queries")
  const b = await import("../../pipeline/lib/ops-flow.mjs")
  return { docTrang: t.readGateFunnel as DocTrang, docNhom: t.gateByGroup, docTin: b.parseLog as unknown as DocTin }
}

const chu = (dong: string[]) => [...dong].sort().join("\n") + "\n"
async function trang(ham: DocTrang, dong: string[]): Promise<Pheu> {
  writeFileSync(join(home, ".openclaw/logs/oneinvest-zalo-pipe.log"), chu(dong))
  return ham({ now: NOW })
}

const NHIP_DO = ([["400", 60], ["401", 45], ["500", 30], ["503", 15], ["000", 0]] as const).map(([ma, p]) => `${truoc(p)} beat lan-thu ${ma}`)
const NEN = [
  `${truoc(300)} post 202 {"accepted":1} group=mau-1 account=mau kev=off by=x`,
  ...[60, 45, 30, 15, 0].map((p) => `${truoc(p)} heartbeat zalouser up accs=2/2`),
]

test("HT102-AC-2 trang Thu thập: năm dòng nhịp dò không đổi số nào của phễu và nhóm", async () => {
  const { docTrang, docNhom } = await nguon()
  const chot = (f: Pheu) => {
    assert.equal(f.last7.messages, 1, "nhịp dò bị đếm thành tin")
    assert.equal(f.today.messages, 1, "nhịp dò bị đếm thành tin")
    assert.equal(f.lastEventAt, "2026-12-25T05:00:00.000Z", "nhịp dò bị lấy làm giờ tin cuối")
  }
  const co = await trang(docTrang, [...NEN, ...NHIP_DO])
  chot(co)
  assert.deepEqual(co, await trang(docTrang, NEN))
  assert.deepEqual([...docNhom(chu([...NEN, ...NHIP_DO]))], [...docNhom(chu(NEN))])
  assert.equal(docNhom(chu([...NEN, ...NHIP_DO])).get("mau-1")?.seen, 1)
  // Chiều đỏ: bộ đọc không có phép bỏ dòng.
  const pha = await trang((await banPha(TRANG, "go", DONG_BO, "")).readGateFunnel as DocTrang, [...NEN, ...NHIP_DO])
  assert.equal(pha.last7.messages, 6)
  assert.equal(pha.lastEventAt, "2026-12-25T10:00:00.000Z")
  assert.throws(() => chot(pha), /nhịp dò bị đếm thành tin/)
})

// Mười bốn loại dòng của mục Coverage. Hai dòng đầu nằm ở hôm qua giờ VN (24/12) để «hôm nay» khác «7 ngày»; ba dòng
// `kev null`, `heartbeat`, `alert` là dòng phụ, mười một dòng còn lại được đếm như trước vòng này.
const MUOI_BON = [
  `${truoc(1500)} post 202 {"accepted":2} group=Nhóm Một account=mau kev=off by=x media=3`,
  `${truoc(1490)} skip (rỗng) group=Nhóm Một account=mau`,
  `${truoc(400)} kev null (timeout/gate) group=Nhóm Một account=mau`,
  `${truoc(390)} dbg-pregate reason=rong raw=x group=Nhóm Hai`,
  `${truoc(380)} dbg-media keys=[a,b] {} group=Nhóm Hai`,
  `${truoc(370)} media-only captured (2 ảnh) group=Nhóm Hai account=mau`,
  `${truoc(360)} spool +1 group=Nhóm Hai account=mau`,
  `${truoc(350)} spool-held 503`,
  `${truoc(340)} spool-rejected 400 hỏng file=x.json`,
  `${truoc(330)} gate-error timeout group=Nhóm Hai account=mau`,
  `${truoc(320)} post-error → spool ECONNREFUSED group=Nhóm Hai account=mau`,
  `${truoc(310)} post 400 {"error":"x"} group=Nhóm Hai account=mau kev=off by=x`,
  `${truoc(20)} alert silent-gate 3h`,
  `${truoc(10)} heartbeat zalouser up accs=2/2`,
]
const MONG: Pheu = {
  lastEventAt: "2026-12-25T04:50:00.000Z",
  today: { messages: 9, passed: 0, skipped: 0, accepted: 0, media: 2 },
  last7: { messages: 11, passed: 1, skipped: 1, accepted: 2, media: 3 },
}
const MONG_NHOM = [["Nhóm Hai", 7, 0, 0], ["Nhóm Một", 2, 1, 1]]
const gonNhom = (ds: Iterable<Nhom>) => [...ds].map((g) => [g.name, g.seen, g.passed, g.skipped]).sort((a, b) => String(a[0]).localeCompare(String(b[0]), "vi"))

test("HT102-AC-3 hai bộ đọc cùng số trên mười bốn loại dòng cộng nhịp dò", async () => {
  const { docTrang, docNhom, docTin } = await nguon()
  const dong = [...MUOI_BON, ...NHIP_DO]
  const so = (a: Pheu, b: Pheu) => assert.deepEqual(a, b, "hai bộ đọc lệch nhau")
  const t = await trang(docTrang, dong)
  const b = docTin(chu(dong), { now: NOW })
  assert.deepEqual(t, MONG, "số khác trước vòng")
  assert.deepEqual(b.funnel, MONG, "số khác trước vòng")
  so(t, b.funnel)
  assert.deepEqual(gonNhom(docNhom(chu(dong)).values()), MONG_NHOM)
  assert.deepEqual(gonNhom(b.groups), MONG_NHOM)
  // Chiều đỏ: gỡ phép bỏ dòng ở từng bên một.
  const tPha = await trang((await banPha(TRANG, "go-3", DONG_BO, "")).readGateFunnel as DocTrang, dong)
  assert.throws(() => so(tPha, b.funnel), /hai bộ đọc lệch nhau/)
  const bPha = ((await banPha(TIN, "go-3", DONG_BO, "")).parseLog as DocTin)(chu(dong), { now: NOW })
  assert.throws(() => so(t, bPha.funnel), /hai bộ đọc lệch nhau/)
})

test("HT102-AC-4 trang Thu thập: tin thật của nhóm có từ «beat» trong tên vẫn được đếm", async () => {
  const { docTrang, docNhom } = await nguon()
  const dong = [
    `${truoc(200)} post 202 {"accepted":3} group=Hội beat Hà Nội account=mau kev=off by=x`,
    `${truoc(100)} skip (rỗng) group=Hội beat Hà Nội account=mau`,
    `${truoc(50)} post 202 {"accepted":1} group=beat maker account=mau kev=off by=x`,
    ...NHIP_DO,
  ]
  const ghim = (f: Pheu) => assert.deepEqual([f.last7.messages, f.last7.passed, f.last7.skipped], [3, 2, 1], "bỏ nhầm tin thật")
  ghim(await trang(docTrang, dong))
  const g = docNhom(chu(dong)).get("Hội beat Hà Nội")
  assert.deepEqual([g?.seen, g?.passed, g?.skipped, g?.accepted], [2, 1, 1, 3], "bỏ nhầm tin thật")
  // Chiều đỏ: mẫu khớp ở bất kỳ đâu trong dòng.
  const long = await trang((await banPha(TRANG, "long", DONG_BO, "if (/ beat /.test(line)) continue;")).readGateFunnel as DocTrang, dong)
  assert.throws(() => ghim(long), /bỏ nhầm tin thật/)
})
