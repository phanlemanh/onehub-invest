// nguon-kho.test.tsx — NK2 thước vận hành nguồn kho (_acceptance/thuoc-van-hanh-nguon-kho E10, E11).
// Dòng `kho-luot-thu` SINH BẰNG bước thật của pipeline (`buocNguonKho`) trên DB của riêng lượt (probes/app.sh: db-thu
// --chay-trong) — không viết tay khuôn bên đọc. Máy thu = lược đồ public (có source_registry); cloud = lược đồ tạm không có
// bảng tầng A, nhận bản chép các dòng dq như sync-cloud chép, kèm bản tin ops_heartbeat — pool của app nối vào đó.
import { after, before, test } from "node:test"
import assert from "node:assert/strict"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import pg from "pg"
import { renderToStaticMarkup } from "react-dom/server"
import type { ReactElement } from "react"

import { localDbUrl } from "../../pipeline/scripts/capture-ops-facts.mjs"
import { schemaUrl } from "../../pipeline/scripts/ops-facts-fixture.mjs"
import { buocNguonKho } from "../../pipeline/lib/nguon-kho.mjs"

// HOME giả + pool của app trỏ lược đồ cloud — đặt TRƯỚC mọi import động của app.
const HOME_GIA = mkdtempSync(path.join(tmpdir(), "nk2-home-"))
process.env.HOME = HOME_GIA
const S = `nk2_cloud_${process.pid}`
process.env.DATABASE_URL = schemaUrl(S)

type NguonKhoMod = typeof import("../src/lib/nguon-kho")
type TheNguonKho = import("../src/lib/nguon-kho").TheNguonKho
type NguonKhoKetQua = import("../src/lib/nguon-kho").NguonKhoKetQua
type User = import("../src/lib/auth").User
const NGUOI_OPS = { id: "nk2-ops", email: "nk2-ops@local.test", plan: "free", role: "ops" } as unknown as User
const SNAP = ["nk2app-snap-1", "nk2app-snap-2"]
const TEN_GIA = "nk2-ten-that-gia"
const THU_TU: Record<TheNguonKho["status"], number> = { fail: 0, warn: 1, pass: 2, skip: 3 }

const admin = new pg.Client({ connectionString: localDbUrl() })
let setupErr: string | null = null
let tenThat: string[] = []

before(async () => {
  try {
    await admin.connect()
    const { rows: [d] } = await admin.query("SELECT current_database() AS db")
    // Runner CI dựng Postgres dùng một lần cũng tên «oneinvest» (cùng điều kiện pipeline/tests/truoc-070.mjs); máy thu không đặt
    // hai biến này nên DB dùng chung ở đó vẫn bị từ chối.
    const ciDungMotLan = process.env.GITHUB_ACTIONS === "true" && process.env.CI === "true"
    if (d.db === "oneinvest" && !ciDungMotLan) throw new Error("DB oneinvest dùng chung — chạy qua probes/app.sh")
    // Máy thu: bốn nguồn họ kho thử, đủ bốn trạng thái thẻ.
    await admin.query("DELETE FROM source_registry WHERE code LIKE 'K9%'")
    await admin.query("DELETE FROM dq_check_results WHERE check_name = 'kho-luot-thu'")
    await admin.query("DROP TABLE IF EXISTS nk2app_a, nk2app_b; CREATE TABLE nk2app_a (snapshot_id text); CREATE TABLE nk2app_b (snapshot_id text); DROP TABLE IF EXISTS nk2app_c; CREATE TABLE nk2app_c (snapshot_id text)")
    const nguon = (code: string, status: string, bang: string[]) =>
      admin.query("INSERT INTO source_registry (code, real_name, label_vi, status, family, stg_tables) VALUES ($1, NULL, $1, $2, 'stock', $3)", [code, status, bang])
    await nguon("K91", "active", ["nk2app_a"]) // co-rut: 40 → 30
    await nguon("K92", "active", ["nk2app_b"]) // nap-0-dong
    await nguon("K93", "active", []) // chưa khai bảng nạp → vàng
    await nguon("K94", "draft", ["nk2app_a"]) // mờ
    await nguon("K96", "active", ["nk2app_c"]) // đạt: 20 → 20
    await nguon("K97", "active", ["nk2app_c"]) // thẻ đạt liền sau K96, như các nguồn thật trên DB chép từ máy thu
    // Một tên nguồn thật giả trong sổ (họ flow, không thành thẻ) — để vế «không chứa tên thật» của AC-8 có cái mà soát.
    await admin.query("INSERT INTO source_registry (code, real_name, label_vi, status, family) VALUES ('K95', $1, 'K95', 'active', 'flow')", [TEN_GIA])
    for (const [i, n] of [[0, 40], [1, 30]] as const) {
      await admin.query("INSERT INTO airbnb_snapshots (snapshot_id, city, source, collected_at, manifest) VALUES ($1, 'vn', 'nk2app', $2, '{}')",
        [SNAP[i], `2026-12-0${i + 1}T00:00:00Z`])
      await admin.query("INSERT INTO nk2app_a (snapshot_id) SELECT $1 FROM generate_series(1, $2)", [SNAP[i], n])
      await admin.query("INSERT INTO nk2app_c (snapshot_id) SELECT $1 FROM generate_series(1, 20)", [SNAP[i]])
    }
    await buocNguonKho({ client: admin as never, write: true })
    tenThat = (await admin.query<{ r: string }>("SELECT real_name AS r FROM source_registry WHERE real_name IS NOT NULL AND length(real_name) >= 4")).rows.map((x) => x.r)
    // Cloud: lược đồ không có bảng tầng A; dq_check_results nhận bản chép các dòng (vai sync-cloud), bản tin tối thiểu.
    await admin.query(`DROP SCHEMA IF EXISTS "${S}" CASCADE; CREATE SCHEMA "${S}"`)
    await admin.query(`CREATE TABLE "${S}".dq_check_results (LIKE public.dq_check_results INCLUDING ALL)`)
    await admin.query(`CREATE TABLE "${S}".ops_heartbeat (id text PRIMARY KEY, payload jsonb NOT NULL, pushed_at timestamptz)`)
    await admin.query(`CREATE TABLE "${S}".listings (LIKE public.listings)`)
    const SO_0 = { messages: 0, passed: 0, skipped: 0, accepted: 0, media: 0 }
    await admin.query(`INSERT INTO "${S}".ops_heartbeat (id, payload, pushed_at) VALUES ('primary', $1, now())`, [JSON.stringify({
      pushedAt: new Date().toISOString(), zaloAccounts: [], zaloGroups: [], jobs: [], zaloFlow: {},
      rotation: { cursor: 0, total: 0, next: [] }, funnel: { lastEventAt: null, today: SO_0, last7: SO_0 },
    })])
  } catch (e) {
    setupErr = (e as Error).message
  }
})
after(async () => {
  rmSync(HOME_GIA, { recursive: true, force: true })
  await admin.query(`DROP SCHEMA IF EXISTS "${S}" CASCADE`).catch(() => {})
  await admin.end().catch(() => {})
  const { pool } = await import("../src/lib/db")
  await pool.end().catch(() => {})
})
const ready = () => assert.equal(setupErr, null, `dựng dữ liệu không được: ${setupErr}`)
const chepLenCloud = () => admin.query(`INSERT INTO "${S}".dq_check_results SELECT * FROM public.dq_check_results WHERE check_name = 'kho-luot-thu'`)

// Không gắn router giả: các test khác của trang Thu thập dựng trang không router, khối phải dựng được như vậy.
const ve = (el: ReactElement) => renderToStaticMarkup(el)
/** Phần markup của khối «Nguồn kho», tới vùng kế (lưới khoá an toàn) nếu là trọn trang. */
const doanKhoi = (html: string) => (html.split('data-nguon-kho=""')[1] ?? "").split('id="lockdown"')[0]
async function veKhoi(ketQua: NguonKhoKetQua, cloud = false) {
  const { NguonKho } = await import("../src/components/ops/collections/nguon-kho")
  return ve(<NguonKho ketQua={ketQua} cloud={cloud} />)
}
const chu = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&nbsp;|\s+/g, " ")

/** Thẻ trong markup theo đúng thứ tự xuất hiện; đỏ → vàng → đạt → mờ. Ném khi thứ tự sai (chiều đỏ dùng chính hàm này). */
function kiemThuTu(html: string) {
  const the = [...html.matchAll(/data-nguon-kho-the="([^"]+)" data-status="([a-z]+)"/g)].map((m) => ({ code: m[1], status: m[2] as TheNguonKho["status"] }))
  for (let i = 1; i < the.length; i++)
    assert.ok(THU_TU[the[i - 1].status] <= THU_TU[the[i].status], `thứ tự thẻ sai ở ${the[i - 1].code} (${the[i - 1].status}) trước ${the[i].code} (${the[i].status})`)
  return the
}
/** Một thẻ: đoạn markup từ mốc thẻ tới mốc thẻ kế, bỏ thẻ HTML mở dở của thẻ kế (nó mang lớp của thẻ kế). */
const doanThe = (html: string, code: string) => (html.split(`data-nguon-kho-the="${code}"`)[1]?.split("data-nguon-kho-the=")[0] ?? "").replace(/<[^<>]*$/, "")

test("NK2-AC-7 máy thu: một thẻ mỗi nguồn họ kho, thứ tự, số, Badge kèm lý do; trống kèm lệnh; lỗi có Thử lại", async () => {
  ready()
  const m: NguonKhoMod = await import("../src/lib/nguon-kho")
  const kq = await m.docNguonKhoAnToan(admin)
  assert.ok(kq.ok, "đọc máy thu phải được")
  const html = await veKhoi(kq)
  const the = kiemThuTu(html)
  const { rows: kho } = await admin.query<{ code: string }>("SELECT code FROM source_registry WHERE family = 'stock' ORDER BY code")
  assert.deepEqual(the.map((t) => t.code).sort(), kho.map((r) => r.code), "mỗi nguồn họ kho đúng một thẻ")
  assert.deepEqual(the.filter((t) => t.code.startsWith("K9")).map((t) => [t.code, t.status]),
    [["K91", "fail"], ["K92", "fail"], ["K93", "warn"], ["K96", "pass"], ["K97", "pass"], ["K94", "skip"]], "trạng thái thẻ thử")

  const k91 = chu(doanThe(html, "K91"))
  assert.match(k91, /Cần xử lý/, "K91 Badge đỏ")
  // Giờ thu ghim bằng chữ viết sẵn: snapshot cuối của K91 thu 2026-12-02T00:00Z = 07:00 giờ VN. Đối chứng: thẻ mang giờ lần trước thì đỏ.
  const GIO_K91 = /Lần thu gần nhất 2026-12-02 07:00 \(GMT\+7\)/
  assert.match(k91, GIO_K91, "K91 lần thu gần nhất đúng giờ")
  const saiGio = { ok: true as const, data: { ...kq.data, the: kq.data.the.map((t) => (t.code === "K91" ? { ...t, lanGan: { ...t.lanGan!, luc: t.lanTruoc!.luc } } : t)) } }
  assert.doesNotMatch(chu(doanThe(await veKhoi(saiGio), "K91")), GIO_K91, "đối chứng: thẻ hiện giờ của lần trước phải đỏ")
  assert.match(k91, /Dòng nạp lần đó 30 /, "K91 dòng nạp lần gần nhất")
  assert.match(k91, /−10 dòng \(−25,0\s?%\)/, "K91 biến động có dấu và phần trăm")
  assert.match(k91, /Tổng dòng · 1 bảng nạp 70 /, "K91 tổng dòng")
  assert.match(k91, /lần gần nhất ít hơn lần trước 10 dòng/, "K91 câu lý do co-rut")
  assert.match(doanThe(html, "K91"), /data-canh-bao="co-rut"/)
  assert.match(chu(doanThe(html, "K92")), /đã khai 1 bảng nạp, 0 dòng/, "K92 câu lý do nap-0-dong")
  assert.match(chu(doanThe(html, "K93")), /Cảnh báo.*chưa khai bảng nạp trong sổ nguồn/, "K93 vàng kèm lý do")
  assert.match(chu(doanThe(html, "K94")), /Không đo: mã nguồn đang «Chưa thu»/, "K94 mờ kèm lý do bằng nhãn trạng thái mã nguồn")
  // Trạng thái mã nguồn hiện bằng nhãn CONTEXT.md, không bằng mã enum thô của source_registry.status.
  for (const ma of ["K91", "K92", "K93", "K94", "K95", "K96", "K97"]) {
    const doan = doanThe(html, ma)
    if (doan) assert.doesNotMatch(chu(doan), /\b(active|draft|paused|completed|retired)\b/, `${ma} không hiện mã trạng thái thô`)
  }

  // Chiều đỏ: xếp ngược (mờ trước đỏ) → kiemThuTu phải ném.
  const nguoc = { ok: true as const, data: { ...kq.data, the: [...kq.data.the].reverse() } }
  assert.throws(() => kiemThuTu(veKhoiSync(nguoc)), /thứ tự thẻ sai/, "đột biến đảo thứ tự xếp phải đỏ")

  // Trống: bộ đọc thật trên lược đồ chưa có dòng nào.
  const cloudRong = new pg.Client({ connectionString: schemaUrl(S) })
  await cloudRong.connect()
  try {
    const rong = await m.docNguonKhoAnToan(cloudRong)
    assert.deepEqual(rong, { ok: true, data: { doLuc: null, the: [] } }, "lược đồ chưa có dòng → rỗng")
    const h = await veKhoi(rong)
    assert.match(h, /data-nguon-kho-trong/)
    assert.match(chu(h), /Chưa có số đo nguồn kho.*node pipeline\/do-lam-giau\.mjs --write/, "trống kèm lệnh chạy")
  } finally {
    await cloudRong.end()
  }
  // Lỗi: bên đọc ném → Alert + Thử lại, trang không sập.
  const loi = await m.docNguonKhoAnToan({ query: async () => { throw new Error("mất kết nối") } })
  assert.deepEqual(loi, { ok: false }, "câu lỗi của DB không đi theo kết quả xuống trình duyệt")
  const hl = chu(await veKhoi(loi))
  assert.match(hl, /Không đọc được số đo nguồn kho.*Thử lại/, "lỗi hiện Alert có Thử lại")
  assert.doesNotMatch(hl, /mất kết nối/, "khối không in câu lỗi của DB")
  assert.equal(await m.docNguonKhoHoacNull({ query: async () => { throw new Error("mất kết nối") } }), null, "API: lỗi đọc → nguonKho null, không 500")

  // Ngày đo cũ: dòng của một ngày trước lượt đo cuối (nguồn đã rời họ kho) không còn thẻ.
  await admin.query("INSERT INTO dq_check_results (checked_at, check_name, entity, status, detail) VALUES (now() - interval '3 days', 'kho-luot-thu', 'K99', 'fail', '{}')")
  try {
    const cu = await m.docNguonKho(admin)
    assert.ok(!cu.the.some((t) => t.code === "K99"), "dòng ngày cũ không thành thẻ")
    assert.ok(cu.the.some((t) => t.code === "K91"), "lượt đo cuối vẫn đủ thẻ")
  } finally {
    await admin.query("DELETE FROM dq_check_results WHERE check_name = 'kho-luot-thu' AND entity = 'K99'")
  }

  // Chi tiết hỏng: thẻ đỏ kèm cảnh báo, không giả «Đạt» với số 0.
  for (const detail of ["{hỏng", null, "[]"]) {
    const t = m.docThe({ entity: "K98", status: "pass", detail, checked_at: new Date().toISOString() })
    assert.equal(t.status, "fail", `detail ${String(detail)} → đỏ`)
    assert.deepEqual(t.canhBao.map((c) => c.ma), ["detail-hong"], `detail ${String(detail)} → cảnh báo detail-hong`)
  }
})

let veKhoiSyncImpl: ((k: NguonKhoKetQua) => string) | null = null
function veKhoiSync(k: NguonKhoKetQua) {
  assert.ok(veKhoiSyncImpl, "chưa nạp thành phần")
  return veKhoiSyncImpl(k)
}
before(async () => {
  const { NguonKho } = await import("../src/components/ops/collections/nguon-kho")
  veKhoiSyncImpl = (k) => ve(<NguonKho ketQua={k} />)
})

async function asCloud<T>(fn: () => Promise<T>): Promise<T> {
  const prev = process.env.VERCEL
  process.env.VERCEL = "1"
  try {
    return await fn()
  } finally {
    if (prev === undefined) delete process.env.VERCEL
    else process.env.VERCEL = prev
  }
}
/** Không mang snapshot_id của lượt thu; với `tenThat` thì không mang tên nguồn thật (chiều đỏ dùng chính hàm này).
 * Tên thật soát trên phần của NK2 (khối, khoá nguonKho): markup trang sẵn có mã cột trùng một tên ngắn — ngoài vùng vòng này. */
function kiemSach(json: string, noi: string, { ten = true } = {}) {
  for (const s of SNAP) assert.ok(!json.includes(s), `${noi}: chứa snapshot_id ${s}`)
  if (ten) for (const t of tenThat) assert.ok(!json.includes(t), `${noi}: chứa tên nguồn thật`)
}

test("NK2-AC-8 cloud: trang và GET /api/v1/ops/collections cùng số với máy thu, có giờ đo, không snapshot_id hay tên thật", async () => {
  ready()
  await chepLenCloud()
  const m: NguonKhoMod = await import("../src/lib/nguon-kho")
  const mayThu = await m.docNguonKho(admin)
  const { CollectionsContent, docTrangThuThap } = await import("../src/components/ops/collections/collections-content")
  const { resetFactsCache } = await import("../src/lib/collections-queries")
  await asCloud(async () => {
    resetFactsCache()
    const data = await docTrangThuThap(0)
    assert.ok((data as { cloud?: unknown }).cloud, "trang phải đi nhánh cloud (không có source_registry)")
    assert.deepEqual(data.nguonKho, { ok: true, data: mayThu }, "khối cloud cùng số với máy thu")
    const html = ve(await CollectionsContent({ nowMs: 0, getUser: async () => NGUOI_OPS }))
    assert.match(html, /data-nguon-kho=""/, "khối «Nguồn kho» có mặt trên trang cloud")
    assert.match(html, /data-nguon-kho-the="K91"/, "thẻ K91 có mặt trên trang cloud")
    assert.match(chu(html), /Đo lúc .*\(GMT\+7\) · máy chủ thấy số sau lượt đồng bộ kế/, "dòng «Đo lúc» kèm độ trễ")
    kiemSach(html, "trang cloud", { ten: false })
    assert.ok(data.nguonKho?.ok, "khối cloud đọc được")
    kiemSach(await veKhoi(data.nguonKho, true), "khối cloud")
    // Bản tin máy thu lùi 46′: số giữ nguyên nhưng mờ, khối không badge xanh (luật số cũ ON3-AC-4, ADR-0014).
    const soXanh = (h: string) => (doanKhoi(h).match(/bg-success\/10/g) ?? []).length
    // DB chép từ máy thu có thêm nguồn thật đang đạt: đối chứng soi đúng thẻ thử, không đếm cả khối.
    assert.match(doanThe(html, "K96"), /bg-success\/10/, "đối chứng: bản tin tươi thì thẻ K96 «Đạt» xanh")
    const datMoc = (phut: number) => admin.query(`UPDATE "${S}".ops_heartbeat SET payload = jsonb_set(payload, '{pushedAt}', to_jsonb($1::text)), pushed_at = $1::timestamptz`,
      [new Date(Date.now() - phut * 60_000).toISOString()])
    await datMoc(46)
    try {
      resetFactsCache()
      const cu = ve(await CollectionsContent({ nowMs: 0, getUser: async () => NGUOI_OPS }))
      assert.match(cu, /Máy thu không đẩy số từ/, "đối chứng: trang nhận bản tin là cũ")
      assert.equal(soXanh(cu), 0, "bản tin cũ: khối không badge xanh")
      assert.equal(chu(doanThe(cu, "K96")), chu(doanThe(html, "K96")), "bản tin cũ: nhãn và số của thẻ giữ nguyên")
    } finally {
      await datMoc(0)
      resetFactsCache()
    }

    const { traThuThap } = await import("../src/lib/collections-api")
    const r = await traThuThap(new Request("http://localhost/api/v1/ops/collections"), NGUOI_OPS)
    assert.equal(r.status, 200)
    const text = await r.text()
    const j = JSON.parse(text) as { nguonKho: unknown }
    assert.deepEqual(j.nguonKho, JSON.parse(JSON.stringify(mayThu)), "khoá nguonKho cùng số với máy thu")
    kiemSach(text, "payload API", { ten: false })
    kiemSach(JSON.stringify(j.nguonKho), "khoá nguonKho")
    // Chiều đỏ của vế tên thật: sổ có tên thật, và payload mang nó → kiemSach phải ném.
    assert.ok(tenThat.includes(TEN_GIA), "sổ nguồn của lượt phải có tên thật để soát")
    const coTen = JSON.stringify({ ...(j.nguonKho as object), ghi_chu: `nguồn ${TEN_GIA}` })
    assert.throws(() => kiemSach(coTen, "khoá đột biến tên"), /tên nguồn thật/, "đột biến đưa tên thật vào khoá nguonKho phải đỏ")
    // Chiều đỏ: payload mang snapshot_id → kiemSach phải ném.
    const dotBien = JSON.stringify({ ...j, nguonKho: { ...(j.nguonKho as object), snapshot_id: SNAP[0] } })
    assert.throws(() => kiemSach(dotBien, "payload đột biến"), /snapshot_id/, "đột biến đưa snapshot_id vào payload phải đỏ")
  })
})
