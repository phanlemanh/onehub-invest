// mat-thu-thap.mts — BT11 E13: dựng trang Thu thập hai cảnh bằng mã của cây BT11_CAY (cwd = <cây>/app), không chạm DB.
// In KQ {cảnh: {html, props}}; props = dữ liệu mọi component client nhận (thứ Next gửi xuống trình duyệt).
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
const SRC = path.join(process.env.BT11_CAY!, "app/src");
const T0 = Date.parse("2026-12-25T05:00:00Z"), ISO = new Date(T0 - 3_600_000).toISOString();
Date.now = () => T0;
const nap = (p: string) => import(pathToFileURL(path.join(SRC, p)).href);
const tu = createRequire(path.join(process.env.BT11_CAY!, "app/package.json"));
const React = tu("react");
const { renderToStaticMarkup } = tu("react-dom/server");
const { AppRouterContext } = tu("next/dist/shared/lib/app-router-context.shared-runtime");
const { CollectionsView } = await nap("components/ops/collections/collections-view.tsx");
const { CollectionsTiles } = await nap("components/ops/collections/collections-tiles.tsx");

const nguon = (code: string, n: number) => ({ code, labelVi: code, status: "active", note: null, lastRunAt: ISO, lastRunSource: null,
  items24h: n, stgRows: n, offers: n, freshnessHrs: 2, sloHours: 48, freshness: "fresh" });
const FEEDS = [nguon("S01", 3), nguon("S02", 777), nguon("S03", 40), nguon("S06", 555)];
const TRONG = { messages: 0, passed: 0, skipped: 0, accepted: 0, media: 0 };
const CHUNG = {
  days: Array.from({ length: 7 }, (_, i) => ({ day: `2026-12-${25 - i}`, airbnbListingsSeen: 3, airbnbSnapshots: 1, zaloPosts: 2, zaloOffers: 1, s03ActiveOffers: 2 })),
  funnel: { lastEventAt: null, today: TRONG, last7: TRONG }, jobs: [], rotation: { updatedAt: ISO, cursor: 1, total: 6, next: [] }, zaloGroups: [], zaloAllowlist: [],
  zaloHealth: { connected: null, uptime24h: null, heartbeatAgeMin: null, lastHeartbeatAt: null, lastPostAt: null, silentAlert24h: false, driftAlert24h: false },
  factsPushedAt: ISO, lockdown: { layers: [], lastWatchdogAt: null, agentTurnsToday: null, openClawUp: false, collectorUp: false }, nowMs: T0, feedHealth: FEEDS,
};
const CLOUD = { state: "fresh", measuredAt: ISO, coverage: null, feeds: FEEDS, records24h: FEEDS.map((f) => ({ code: f.code, n: f.items24h })), pending: null,
  lockdown: null, luong7: null, s03: null, kenhS03: null, nguonCu: false };

const client = new Set<unknown>();
const DIR = path.join(SRC, "components/ops");
for (const f of readdirSync(DIR, { recursive: true }) as string[]) {
  if (!f.endsWith(".tsx") || !/^(\s*(\/\/[^\n]*|\/\*[\s\S]*?\*\/))*\s*["']use client["']/.test(readFileSync(path.join(DIR, f), "utf8"))) continue;
  if (f.startsWith("collections")) for (const v of Object.values(await nap(`components/ops/${f}`))) if (v) client.add(v);
}
function propsClient(goc: unknown): string {
  const ra: string[] = [];
  const ghi = (p: unknown) => ra.push(JSON.stringify(p, (k, v) => (k.startsWith("_") ? undefined : v)) ?? "");
  const di = (n: any): void => {
    if (Array.isArray(n)) return n.forEach(di);
    if (n == null || typeof n !== "object" || !("props" in n)) return;
    if (client.has(n.type)) return void ghi(n.props);
    const f = typeof n.type === "function" ? n.type : n.type?.render;
    if (typeof f !== "function") return di(n.props.children);
    let r; try { r = f(n.props); } catch { return void ghi(n.props); } // hook ngoài lượt dựng: coi là ranh giới
    di(r);
  };
  di(goc);
  return ra.join("\n");
}
const noop = () => {};
const router = { push: noop, replace: noop, refresh: noop, back: noop, forward: noop, prefetch: noop };
const loiGoc = console.error;
console.error = noop;
const kq = Object.fromEntries(Object.entries({ "máy thu": CHUNG, "máy chủ": { ...CHUNG, cloud: CLOUD, cloudDays: [] } }).map(([ten, p]) => {
  const el = React.createElement(CollectionsView, p);
  return [ten, { html: renderToStaticMarkup(React.createElement(AppRouterContext.Provider, { value: router }, el)), props: propsClient(el) }];
}));
// Thẻ số nhận thẳng danh sách CHƯA lọc: đo riêng phép lọc của thẻ, không để lớp lọc ở view che mất.
kq["thẻ số"] = { html: renderToStaticMarkup(React.createElement(AppRouterContext.Provider, { value: router },
  React.createElement(CollectionsTiles, { feeds: FEEDS, funnel: CHUNG.funnel, layers: [], agentTurnsToday: null, roles: {} }))), props: "" };
console.error = loiGoc;
process.stdout.write(`KQ ${JSON.stringify(kq)}\n`, () => process.exit(0));

