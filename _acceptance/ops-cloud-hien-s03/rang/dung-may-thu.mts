// dung-may-thu.mts — E8 (AC-8): dựng CollectionsView nhánh MÁY THU của cây đang đứng (cwd = <cây>/app) với năm trạng thái
// kênh, ghi năm tệp HTML ra thư mục đích. Props và đồng hồ cố định, không chạm DB: hai cây khác mã thì mới khác HTML.
import { mkdirSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import { pathToFileURL } from "node:url"

const dich = process.argv[2]
if (!dich) throw new Error("dùng: dung-may-thu.mts <thư mục đích>")
const app = process.cwd()
process.env.DATABASE_URL = "postgres://khong-dung@127.0.0.1:1/khong_dung" // lib/db dựng pool lúc import; không câu nào được chạy
delete process.env.VERCEL

const NOW = Date.parse("2026-12-21T05:00:00Z")
const That = Date
globalThis.Date = class extends That {
  constructor(...a: unknown[]) {
    if (a.length) super(...(a as [string]))
    else super(NOW)
  }
  static now() {
    return NOW
  }
} as DateConstructor

const req = createRequire(path.join(app, "package.json"))
const React = req("react")
Object.assign(globalThis, { React })
const { renderToStaticMarkup } = req("react-dom/server")
const { CollectionsView } = await import(pathToFileURL(path.join(app, "src/components/ops/collections/collections-view.tsx")).href)

const luc = (phut: number) => new That(NOW - phut * 60_000).toISOString()
const nguon = (code: string, them: object = {}) => ({
  code, labelVi: code, status: "active", note: null, lastRunAt: luc(60), lastRunSource: null, items24h: 30, stgRows: 5, offers: 7,
  freshnessHrs: 2, sloHours: 48, freshness: "fresh", ...them,
})
const dem = { messages: 40, passed: 30, skipped: 10, accepted: 25, media: 3 }
const nhom = (name: string, gio: number) => ({
  name, isMockOnly: false, realPosts7d: 3, mockPosts7d: 0, lastSeenAt: luc(gio * 60), seen: 4, passed: 3, skipped: 1, accepted: 2,
  lastEventAt: luc(gio * 60), ownerAccount: null,
})
const kenh = { connected: true, uptime24h: 0.98, heartbeatAgeMin: 5, lastHeartbeatAt: luc(5), lastPostAt: luc(130), silentAlert24h: false, driftAlert24h: false }
const CA: Record<string, object> = {
  noi: kenh,
  dut: { ...kenh, connected: false, uptime24h: 0.4 },
  "do-tre": { ...kenh, heartbeatAgeMin: 45, lastHeartbeatAt: luc(45) },
  "chua-co-nhip": { ...kenh, connected: null, uptime24h: null, heartbeatAgeMin: null, lastHeartbeatAt: null, lastPostAt: null },
  "canh-bao": { ...kenh, silentAlert24h: true, driftAlert24h: true },
}
const props = {
  days: Array.from({ length: 7 }, (_, i) => ({ day: `2026-12-${21 - i}`, airbnbListingsSeen: 3, airbnbSnapshots: 1, zaloPosts: 2 + i, zaloOffers: 1, s03ActiveOffers: 2 })),
  funnel: { lastEventAt: luc(130), today: dem, last7: dem },
  jobs: [{ id: "cloud-sync", label: "Đồng bộ", schedule: "mỗi 15 phút", alive: "yes", lastLogAt: luc(9), lastLine: "xong" }],
  rotation: { updatedAt: luc(600), cursor: 1, total: 9, next: [] },
  zaloGroups: [nhom("Nhóm A", 1), nhom("Nhóm B", 90)],
  zaloAllowlist: [],
  factsPushedAt: luc(40),
  feedHealth: [nguon("S01"), nguon("S03"), nguon("S06", { freshnessHrs: 60, freshness: "stale" })],
  lockdown: { layers: [{ layer: "L1", desc: "Chỉ đọc", ok: true }, { layer: "L2", desc: "Không máy trả lời", ok: false }], agentTurnsToday: 0, lastWatchdogAt: luc(3) },
  nowMs: NOW,
}
mkdirSync(dich, { recursive: true })
for (const [ten, zaloHealth] of Object.entries(CA))
  writeFileSync(path.join(dich, `${ten}.html`), renderToStaticMarkup(React.createElement(CollectionsView, { ...props, zaloHealth })))
process.exit(0)
