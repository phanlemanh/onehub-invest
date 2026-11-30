# PB12 r3 — phá-thử độc lập của chấm-1 (M5), không dựa lời tóm tắt bên viết
Bản chép chỉ-đọc data-api/src ＠f193cc171 (git archive, chmod a-w); app Hono tự dựng, gắn taoRouteLayer với bảng lớp cấy; không DB.
Lệnh: cd <bản chép>/data-api && node --import tsx pha/pha-thu.mts

chay_luc=2026-11-30T07:41:59Z sha=f193cc171317b70608631ce4cc4f6749a5964f01 (bản chép chỉ-đọc data-api/src, git archive)
DAT  tinh-truoc: status 503 {"error":{"code":"ROUTE_LAYER_NOT_DECLARED","message":"This endpoint has no data layer declared in data-api/src/contract/route-layers.ts: refusing to serve it."}} dem {}
DAT  tinh-truoc-doi-chung: status 200 {"chay":"upi","lop":"L0"}
DAT  tinh-sau: status 503 {"error":{"code":"ROUTE_LAYER_NOT_DECLARED","message":"This endpoint has no data layer declared in data-api/src/contract/route-layers.ts: refusing to serve it."}} dem {}
DAT  lop-route-chay-tinh-truoc: {"chay":"x","lop":"L1"}
DAT  lop-route-chay-tham-so-truoc: {"chay":"upi","lop":"L2"}
DAT  khong-khop-404: status 404
DO   onError-arity2 (ngoài hợp đồng, không tính): status 200 dem {"moi":1}
pha-thu: 0 ô lỗi
exit=0

## Mã phá-thử
```ts
// Phá-thử độc lập PB12 vòng 3 (chấm-1 M5) — chạy trên bản chép chỉ-đọc của data-api/src ＠f193cc171.
import { Hono } from "hono";
import { taoRouteLayer } from "../src/middleware/route-layer.ts";

type L = "L0" | "L1" | "L2" | "none";
const ketQua: string[] = []; let loi = 0;
const ghi = (ten: string, dat: boolean, chi: string) => { ketQua.push(`${dat ? "DAT " : "LOI "} ${ten}: ${chi}`); if (!dat) loi++; };

function dung(bang: Record<string, L>, dangKy: (sub: Hono<any>, dem: Record<string, number>) => void, subOnError = false) {
  const dem: Record<string, number> = {};
  const app = new Hono<any>();
  app.use("*", taoRouteLayer((m, p) => bang[`${m} ${p}`] as any));
  const sub = new Hono<any>();
  if (subOnError) sub.onError((e, c) => c.json({ e: String(e) }, 500));
  dangKy(sub, dem);
  app.route("/v1/properties", sub);
  app.notFound((c) => c.json({ error: { code: "NOT_FOUND" } }, 404));
  return { app, dem };
}
const h = (ten: string, dem: Record<string, number>) => (c: any) => { dem[ten] = (dem[ten] ?? 0) + 1; return c.json({ chay: ten, lop: c.get("dataLayer") ?? null }); };

// Ô 1: đường tĩnh CHƯA khai đăng ký TRƯỚC /:upi (đã khai L0)
{ const { app, dem } = dung({ "GET /v1/properties/:upi": "L0" }, (s, d) => { s.get("/moi", h("moi", d)); s.get("/:upi", h("upi", d)); });
  const r = await app.request("/v1/properties/moi"); const t = await r.json();
  ghi("tinh-truoc", r.status === 503 && t?.error?.code === "ROUTE_LAYER_NOT_DECLARED" && !dem.moi && !dem.upi, `status ${r.status} ${JSON.stringify(t)} dem ${JSON.stringify(dem)}`);
  const r2 = await app.request("/v1/properties/abc"); const t2 = await r2.json();
  ghi("tinh-truoc-doi-chung", r2.status === 200 && t2.chay === "upi" && t2.lop === "L0", `status ${r2.status} ${JSON.stringify(t2)}`); }
// Ô 2: đường tĩnh CHƯA khai đăng ký SAU /:upi
{ const { app, dem } = dung({ "GET /v1/properties/:upi": "L0" }, (s, d) => { s.get("/:upi", h("upi", d)); s.get("/moi", h("moi", d)); });
  const r = await app.request("/v1/properties/moi"); const t = await r.json();
  ghi("tinh-sau", r.status === 503 && t?.error?.code === "ROUTE_LAYER_NOT_DECLARED" && !dem.moi && !dem.upi, `status ${r.status} ${JSON.stringify(t)} dem ${JSON.stringify(dem)}`); }
// Ô 3: hai đường đã khai chồng nhau, lớp khác nhau — lớp ngữ cảnh phải là của route thực chạy
{ const { app } = dung({ "GET /v1/properties/x": "L1", "GET /v1/properties/:upi": "L2" }, (s, d) => { s.get("/x", h("x", d)); s.get("/:upi", h("upi", d)); });
  const t = await (await app.request("/v1/properties/x")).json();
  ghi("lop-route-chay-tinh-truoc", t.chay === "x" && t.lop === "L1", JSON.stringify(t)); }
{ const { app } = dung({ "GET /v1/properties/x": "L1", "GET /v1/properties/:upi": "L2" }, (s, d) => { s.get("/:upi", h("upi", d)); s.get("/x", h("x", d)); });
  const t = await (await app.request("/v1/properties/x")).json();
  ghi("lop-route-chay-tham-so-truoc", t.chay === "upi" && t.lop === "L2", JSON.stringify(t)); }
// Ô 4: không khớp gì → 404
{ const { app } = dung({ "GET /v1/properties/:upi": "L0" }, (s, d) => { s.get("/:upi", h("upi", d)); });
  const r = await app.request("/v1/khong-co"); ghi("khong-khop-404", r.status === 404, `status ${r.status}`); }
// Ô 5 (đo thêm, finding t2 vòng 2 ngoài hợp đồng): sub-app có onError → handler arity 2
{ const { app, dem } = dung({}, (s, d) => { s.get("/moi", h("moi", d)); }, true);
  const r = await app.request("/v1/properties/moi");
  ketQua.push(`DO   onError-arity2 (ngoài hợp đồng, không tính): status ${r.status} dem ${JSON.stringify(dem)}`); }
console.log(ketQua.join("\n")); console.log(`pha-thu: ${loi} ô lỗi`); process.exit(loi ? 1 : 0);
```
