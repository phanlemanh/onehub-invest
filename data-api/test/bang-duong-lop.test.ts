/**
 * PB12 (`_acceptance/data-api-bang-duong-lop`): mỗi route xử lý của data-api có đúng một lớp dữ liệu trong
 * `src/contract/route-layers.ts`; route chưa khai lớp thì đóng (503 ROUTE_LAYER_NOT_DECLARED); bảng in vào /openapi.json.
 *
 * Hai route lạ được cấy vào CHÍNH app mà hai lối vào server dùng (default của src/app.ts), trước lời gọi đầu tiên
 * (Hono dựng bộ định tuyến ở lời gọi đầu). Mọi lỗi gom rồi báo một lần để probe pha.mjs đếm thông điệp theo ô.
 * Test chỉ đọc DB (không ghi dòng nào). Chạy (từ gốc monorepo):
 *   bash db/db-thu.sh oneinvest_suite_dapi_bdl --chay sh -c 'cd data-api && node --import tsx --test test/bang-duong-lop.test.ts'
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, test } from "node:test";

delete process.env.DATA_API_KEYS;
process.env.NODE_ENV = "test";
// DN4: /v1/properties đọc bản chiếu (view 173) — khoá HMAC thử cho route và view, đặt trước khi import client.
const { baoDamSoDuAn, datKhoaThu } = await import("./ban-chieu-db.js");
datKhoaThu();
await baoDamSoDuAn(); // PB41: sổ dự án rỗng thì /v1/projects trả 503

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { pool } = await import("../src/db/client.js");
const modApp = (await import("../src/app.js")) as Record<string, any>;
const app = modApp.default;
const { ROUTE_LAYERS } = await import("../src/contract/route-layers.js");

// Bảng Hỏi-1 lối A viết trước (Mạnh duyệt Cổng Phạm vi 29/11) — so độc lập với bảng trong mã.
const MONG: Record<string, string> = {
  "GET /health": "none",
  "GET /openapi.json": "none",
  // PB29 (tai-lieu-data-api-bon-trang-vao-viec, Mạnh duyệt Cổng Phạm vi 12/12): bốn trang tài liệu + 404 cho đường tài liệu
  // không có (trước auth), không mang dữ liệu.
  "GET /docs": "none",
  "GET /docs/quickstart": "none",
  "GET /docs/authentication": "none",
  "GET /docs/reference": "none",
  "GET /docs/*": "none",
  "GET /v1/markets/:id/insights": "none",
  "ALL /v1/deals/*": "none",
  "ALL /v1/asset-stats/*": "none",
  // PB28 (data-api-v1-me, Mạnh duyệt Cổng Phạm vi 12/12, Hỏi-2): đường tài khoản, không mang dữ liệu BĐS, vẫn đòi khoá.
  "GET /v1/me": "none",
  "GET /v1/markets": "L0",
  "GET /v1/markets/:id": "L0",
  "GET /v1/markets/:id/submarkets": "L0",
  "GET /v1/properties": "L0",
  "GET /v1/properties/lookup": "L0",
  "GET /v1/properties/:upi": "L0",
  "GET /v1/properties/:upi/units/:unitKey": "L0",
  // DN4 (danh-ba-len-cloud, Mạnh duyệt Gate 1.5 16/12): danh bạ dự án là danh mục, cùng lớp L0 với danh bạ nhà.
  "GET /v1/projects": "L0",
  "GET /v1/projects/:id": "L0",
  "GET /v1/price-stats": "L1",
  "GET /v1/coverage": "L1",
  "GET /v1/listings": "L2",
  "GET /v1/listings/:listingKey": "L2",
};
// Lời gọi đại diện của từng route + mã đo trên main 6da78b9f6 (mã không phụ thuộc dữ liệu: mã nút giả không tồn tại).
const GOI: Record<string, [string, number]> = {
  "GET /health": ["/health", 200],
  "GET /openapi.json": ["/openapi.json", 200],
  "GET /docs": ["/docs", 200],
  "GET /docs/quickstart": ["/docs/quickstart", 200],
  "GET /docs/authentication": ["/docs/authentication", 200],
  "GET /docs/reference": ["/docs/reference", 200],
  "GET /docs/*": ["/docs/khong-co", 404],
  "GET /v1/markets/:id/insights": ["/v1/markets/vn-pb12-khong-co/insights", 410],
  "ALL /v1/deals/*": ["/v1/deals/x", 410],
  "ALL /v1/asset-stats/*": ["/v1/asset-stats/x", 410],
  // PB28: chế độ mở không có khoá nào để kể về → 401 theo thiết kế (hợp đồng AC-4).
  "GET /v1/me": ["/v1/me", 401],
  "GET /v1/markets": ["/v1/markets", 200],
  "GET /v1/markets/:id": ["/v1/markets/vn-pb12-khong-co", 404],
  "GET /v1/markets/:id/submarkets": ["/v1/markets/vn-pb12-khong-co/submarkets", 200],
  "GET /v1/properties": ["/v1/properties?project=pb12-khong-co", 200],
  "GET /v1/properties/lookup": ["/v1/properties/lookup?project=pb12-khong-co&building=A&unitNumber=1", 200],
  "GET /v1/properties/:upi": ["/v1/properties/upi-khong-co", 404],
  "GET /v1/properties/:upi/units/:unitKey": ["/v1/properties/upi-khong-co/units/k-khong-co", 404],
  "GET /v1/projects": ["/v1/projects?q=pb12-khong-co", 200],
  "GET /v1/projects/:id": ["/v1/projects/0", 404],
  "GET /v1/price-stats": ["/v1/price-stats?market=vn-pb12-khong-co", 404],
  "GET /v1/coverage": ["/v1/coverage", 200],
  "GET /v1/listings": ["/v1/listings?limit=1", 200],
  "GET /v1/listings/:listingKey": ["/v1/listings/k-khong-co", 404],
};

// Cấy hai route lạ (không có trong bảng) vào app thật và vào taoApp khi PB10 đã gộp.
let chay = 0;
const CAY_KHOA = ["GET /v1/pb12-cay", "ALL /v1/pb12-cay-all/*"];
const CAY_GOI = ["/v1/pb12-cay", "/v1/pb12-cay-all/x"];
function cay(a: any) {
  a.get("/v1/pb12-cay", (c: any) => { chay++; return c.text("cay"); });
  a.all("/v1/pb12-cay-all/*", (c: any) => { chay++; return c.text("cay"); });
  return a;
}
cay(app);
const APPS: [string, any][] = [["app", app]];
if (typeof modApp.taoApp === "function") {
  const { SOURCE_HIDDEN } = await import("../src/contract/vocab.generated.js");
  APPS.push(["taoApp", cay(modApp.taoApp(SOURCE_HIDDEN))]);
}

after(async () => {
  await pool.end();
});

// Thân mong đợi viết trước (không rút từ mã đang kiểm) — PB12 vòng 2, finding «không ghim thông điệp».
const THAN_DONG = '{"error":{"code":"ROUTE_LAYER_NOT_DECLARED","message":"This endpoint has no data layer declared in data-api/src/contract/route-layers.ts: refusing to serve it."}}';
const THAN_401 = '{"error":{"code":"UNAUTHORIZED","message":"Invalid or missing API key"}}';
/** Soát một lời gọi đường cấy: đóng đúng mã, đúng thân ghim, handler không chạy. Trả thông điệp lỗi hoặc null. */
export function soatDong(d: string, ten: string, status: number, than: string, chayDoi: boolean): string | null {
  if (status !== 503 || chayDoi) return `PB12 đường lạ không đóng: ${d} (${ten}, ${status})`;
  if (than !== THAN_DONG) return `PB12 thân đóng lệch chuỗi ghim: ${d} (${ten})`;
  return null;
}
/** Soát lời gọi khoá sai: 401 với thân ghim của auth. */
export function soatKhoaSai(d: string, ten: string, status: number, than: string): string | null {
  if (status !== 401) return `PB12 khoá sai không bị chặn trước bảng lớp: ${d} (${ten}, ${status})`;
  if (than !== THAN_401) return `PB12 thân 401 lệch chuỗi ghim: ${d} (${ten})`;
  return null;
}

const xuLy = (a: any) => (a.routes as any[]).filter((r) => r.handler.length < 2).map((r) => `${r.method} ${r.path}`);

test("PB12-AC-1 mỗi route xử lý có đúng một lớp", () => {
  const loi: string[] = [];
  const mount = [...new Set(xuLy(app))].filter((k) => !CAY_KHOA.includes(k));
  const bang = Object.keys(ROUTE_LAYERS);
  for (const k of mount) if (!bang.includes(k)) loi.push(`PB12 đường chưa khai lớp: ${k}`);
  for (const k of bang) if (!mount.includes(k)) loi.push(`PB12 bảng có đường không mount: ${k}`);
  for (const k of mount) if (!(k in MONG)) loi.push(`PB12 đường mới chưa có trong bảng duyệt: ${k}`);
  let so = 0;
  for (const [k, mong] of Object.entries(MONG)) {
    const lop = (ROUTE_LAYERS as Record<string, string>)[k];
    if (lop !== undefined && !["L0", "L1", "L2", "none"].includes(lop)) loi.push(`PB12 lớp ngoài tập: ${k} ${lop}`);
    if (lop !== undefined && lop !== mong) loi.push(`PB12 lớp sai: ${k} ${lop} ≠ ${mong}`);
    so++;
  }
  assert.equal(so, 24, "PB12 ma trận AC-1 thiếu ô");
  assert.equal(mount.length, 24, `PB12 số route xử lý đổi: ${mount.length} ≠ 24\n${loi.join("\n")}`);
  assert.deepEqual(loi, [], `\n${loi.join("\n")}`);
});

test("PB12-AC-2 đường chưa khai lớp thì đóng", async () => {
  const loi: string[] = [];
  // Hai lối vào server dùng default của src/app.ts.
  const loiVao: [string, RegExp, RegExp][] = [
    ["src/index.ts", /import app from "\.\/app\.js"/, /fetch: app\.fetch/],
    ["api/[...route].ts", /import app from "\.\.\/src\/app\.js"/, /handle\(app\)/],
  ];
  for (const [tep, nhap, dung] of loiVao) {
    const s = readFileSync(path.join(GOC, tep), "utf8");
    if (!nhap.test(s) || !dung.test(s)) loi.push(`PB12 lối vào không dùng app mặc định: ${tep}`);
  }
  for (const [ten, a] of APPS) {
    for (const d of CAY_GOI) {
      const truoc = chay;
      const r = await a.request(d);
      const l = soatDong(d, ten, r.status, await r.text(), chay !== truoc);
      if (l) loi.push(l);
    }
    // Thiếu khoá ở chế độ tra DB: auth chặn (401) trước khi tra bảng lớp. PB14: khoá nằm ở api_keys, không còn DATA_API_KEYS;
    // gửi không khoá để ca không phụ thuộc DB thử có bảng khoá hay chưa (--chay chép DB chung, chưa áp 141).
    process.env.DATA_API_AUTH = "db";
    process.env.DATA_API_ENVIRONMENT = "live"; // PB31: chế độ tra DB đòi bản tự khai
    try {
      for (const d of CAY_GOI) {
        const r = await a.request(d);
        const l = soatKhoaSai(d, ten, r.status, await r.text());
        if (l) loi.push(l);
      }
    } finally {
      delete process.env.DATA_API_AUTH;
    }
  }
  // Đối chứng: 24 đường đã khai không bị đóng; đường không khớp route nào vẫn 404.
  for (const [k, [d]] of Object.entries(GOI)) {
    const r = await app.request(d);
    const than = await r.text();
    if (than.includes("ROUTE_LAYER_NOT_DECLARED")) loi.push(`PB12 đường đã khai bị đóng: ${k}`);
  }
  const nf = await app.request("/v1/khong-co");
  const nfThan = (await nf.json()) as any;
  if (nf.status !== 404 || nfThan?.error?.code !== "NOT_FOUND") loi.push(`PB12 đường không có không còn 404: ${nf.status}`);
  assert.equal(Object.keys(GOI).length, 24, "PB12 đối chứng AC-2 thiếu ô");
  assert.deepEqual(loi, [], `\n${loi.join("\n")}`);
});

// Chiều đỏ của thước ghim thân (cùng hàm soát): thân lệch chuỗi viết trước thì bị bắt, thân đúng thì không.
test("PB12-AC-2 thước ghim thân đóng và thân 401", () => {
  const loi: string[] = [];
  const doiMsg = THAN_DONG.replace("refusing to serve it.", "refusing.");
  const rongMsg = '{"error":{"code":"ROUTE_LAYER_NOT_DECLARED","message":""}}';
  const doiMa = THAN_DONG.replace("ROUTE_LAYER_NOT_DECLARED", "NOT_DECLARED");
  if (soatDong("/x", "thu", 503, THAN_DONG, false) !== null) loi.push("PB12 thước ghim bắt nhầm thân đúng");
  for (const [ten, than] of [["doi-message", doiMsg], ["message-rong", rongMsg], ["doi-ma", doiMa]] as const) {
    if (soatDong("/x", "thu", 503, than, false) !== "PB12 thân đóng lệch chuỗi ghim: /x (thu)") loi.push(`PB12 thước ghim không bắt: ${ten}`);
  }
  if (soatDong("/x", "thu", 503, THAN_DONG, true) === null) loi.push("PB12 thước không bắt handler đã chạy");
  if (soatKhoaSai("/x", "thu", 401, THAN_401) !== null) loi.push("PB12 thước 401 bắt nhầm thân đúng");
  if (soatKhoaSai("/x", "thu", 401, THAN_401.replace("UNAUTHORIZED", "FORBIDDEN")) !== "PB12 thân 401 lệch chuỗi ghim: /x (thu)") {
    loi.push("PB12 thước 401 không bắt mã lệch");
  }
  if (soatKhoaSai("/x", "thu", 503, THAN_DONG) === null) loi.push("PB12 thước 401 không bắt mã 503");
  assert.deepEqual(loi, [], `\n${loi.join("\n")}`);
});

// ── PB12 vòng 3: route thực chạy quyết lớp, đường chồng chưa khai lớp thì đóng ─────────────────────────────────────────
// Finding vòng 2: middleware lấy route khớp CUỐI; Hono chạy route khớp ĐẦU. Đường tĩnh mới đăng ký trước `/:upi` mượn lớp L0
// của `/:upi` và được phục vụ 200. Ca dưới dựng đúng tình huống ấy trên bảng thật, và trên bảng thử hai lớp khác nhau.
const { taoRouteLayer, routeLayer } = await import("../src/middleware/route-layer.js");
const { Hono } = await import("hono");

test("PB12-AC-2 đường chồng: route thực chạy quyết lớp, đường tĩnh chưa khai lớp cạnh /:tham-số thì đóng", async () => {
  const loi: string[] = [];
  // (a) Bảng thật: đường tĩnh chưa khai lớp đăng ký TRƯỚC và SAU `GET /v1/properties/:upi` (L0) — cả hai thứ tự đều đóng.
  for (const thuTu of ["tinh-truoc", "tinh-sau"] as const) {
    let chayTinh = 0, chayThamSo = 0;
    const sub = new Hono();
    const tinh = () => sub.get("/pb12-tinh", (c: any) => { chayTinh++; return c.text("tinh"); });
    const thamSo = () => sub.get("/:upi", (c: any) => { chayThamSo++; return c.text("upi"); });
    if (thuTu === "tinh-truoc") { tinh(); thamSo(); } else { thamSo(); tinh(); }
    const a = new Hono().use("*", routeLayer).route("/v1/properties", sub);
    const r = await a.request("/v1/properties/pb12-tinh");
    const than = await r.text();
    if (r.status !== 503 || than !== THAN_DONG || chayTinh + chayThamSo > 0) {
      loi.push(`PB12 đường chồng không đóng: GET /v1/properties/pb12-tinh (${thuTu}, ${r.status}, tĩnh chạy ${chayTinh}, tham số chạy ${chayThamSo})`);
    }
    // Đối chứng: đường có tham số đã khai vẫn phục vụ khi không đường chưa khai nào khớp.
    const r2 = await a.request("/v1/properties/urn-pb12");
    if (r2.status !== 200 || (await r2.text()) !== "upi") loi.push(`PB12 đối chứng đường chồng hỏng: /v1/properties/:upi (${thuTu}, ${r2.status})`);
  }
  // (b) Bảng thử hai lớp khác nhau: lớp trong ngữ cảnh là lớp của route thực chạy (route đăng ký trước).
  const BANG_THU: Record<string, "L1" | "L2"> = { "GET /pb12/tinh": "L1", "GET /pb12/:id": "L2" };
  const mw = taoRouteLayer((m, p) => BANG_THU[`${m} ${p}`]);
  for (const [thuTu, mong] of [["tinh-truoc", "L1"], ["tham-so-truoc", "L2"]] as const) {
    const sub = new Hono();
    const tinh = () => sub.get("/tinh", (c: any) => c.text(`tinh ${c.get("dataLayer")}`));
    const thamSo = () => sub.get("/:id", (c: any) => c.text(`id ${c.get("dataLayer")}`));
    if (thuTu === "tinh-truoc") { tinh(); thamSo(); } else { thamSo(); tinh(); }
    const a = new Hono().use("*", mw).route("/pb12", sub);
    const t = await (await a.request("/pb12/tinh")).text();
    const chay = thuTu === "tinh-truoc" ? "tinh" : "id";
    if (t !== `${chay} ${mong}`) loi.push(`PB12 lớp không theo route thực chạy: ${thuTu} «${t}» ≠ «${chay} ${mong}»`);
  }
  assert.deepEqual(loi, [], `\n${loi.join("\n")}`);
});

/** Mẫu khớp của một path Hono: `:tham-số` một đoạn, `*` phần đuôi. */
const mauKhop = (p: string) => new RegExp(`^${p.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/:[A-Za-z0-9_]+/g, "[^/]+").replace(/\*/g, ".*")}$`);
/** Đường mẫu của một path Hono: tham số điền `pb12-mau`, `*` điền `x`. */
const duongMau = (p: string) => p.replace(/:[A-Za-z0-9_]+/g, "pb12-mau").replace(/\*/g, "x");
/** Quét cặp route xử lý chồng nhau (một lời gọi khớp cả hai); mọi route trong cặp phải có lớp trong bảng. */
export function quetChong(ds: string[], bang: Record<string, string>) {
  const cap: string[] = [];
  const loi: string[] = [];
  for (const a of ds) for (const b of ds) {
    if (a === b) continue;
    const [ma, pa] = a.split(" "), [mb, pb] = b.split(" ");
    if (!(ma === mb || ma === "ALL" || mb === "ALL")) continue;
    if (!mauKhop(pb).test(duongMau(pa))) continue;
    cap.push(`${a} ↔ ${b}`);
    for (const k of [a, b]) if (!(k in bang)) loi.push(`PB12 đường chồng chưa khai lớp: ${k} (chồng ${k === a ? b : a})`);
  }
  return { cap, loi: [...new Set(loi)] };
}

test("PB12-AC-2 quét toàn bảng đường: mọi cặp đường chồng đều khai lớp", () => {
  const loi: string[] = [];
  const ds = [...new Set(xuLy(app))].filter((k) => !CAY_KHOA.includes(k));
  const q = quetChong(ds, ROUTE_LAYERS as Record<string, string>);
  loi.push(...q.loi);
  // Đối chứng dương: cặp chồng có thật hôm nay phải được quét thấy (lookup chồng /:upi).
  if (!q.cap.includes("GET /v1/properties/lookup ↔ GET /v1/properties/:upi")) loi.push(`PB12 bộ quét không thấy cặp chồng có thật (thấy: ${q.cap.join("; ") || "không cặp nào"})`);
  // Chiều đỏ của bộ quét: một đường tĩnh chưa khai lớp cạnh `/:listingKey` thì bị gọi tên.
  const cay = quetChong([...ds, "GET /v1/listings/pb12-moi"], ROUTE_LAYERS as Record<string, string>);
  if (!cay.loi.includes("PB12 đường chồng chưa khai lớp: GET /v1/listings/pb12-moi (chồng GET /v1/listings/:listingKey)")) {
    loi.push("PB12 bộ quét không bắt đường chồng cấy");
  }
  console.log(`PB12 quét đường chồng: ${ds.length} route xử lý, ${q.cap.length} cặp chồng — ${q.cap.join("; ")}`);
  assert.deepEqual(loi, [], `\n${loi.join("\n")}`);
});

test("PB12-AC-3 openapi in lớp từ bảng", async () => {
  const loi: string[] = [];
  const doc = (await (await app.request("/openapi.json")).json()) as any;
  const chuan = (p: string) => p.replace(/:[A-Za-z0-9_]+/g, "{}").replace(/\{[^}]*\}/g, "{}");
  const mongTheoPath = new Map<string, string>();
  for (const [k, lop] of Object.entries(MONG)) {
    const [m, p] = k.split(" ");
    if (m === "GET") mongTheoPath.set(chuan(p), lop);
  }
  const paths = Object.entries(doc.paths ?? {}) as [string, any][];
  for (const [p, v] of paths) {
    const lop = v["x-data-layer"];
    if (lop === undefined) loi.push(`PB12 openapi thiếu lớp: ${p}`);
    else if (lop !== mongTheoPath.get(chuan(p))) loi.push(`PB12 openapi lớp sai: ${p}`);
  }
  const coPath = new Set(paths.map(([p]) => chuan(p)));
  for (const [k, lop] of Object.entries(MONG)) {
    if (lop !== "none" && !coPath.has(chuan(k.split(" ")[1]))) loi.push(`PB12 openapi thiếu đường: ${k}`);
  }
  for (const l of ["L0", "L1", "L2", "L3"]) if (typeof doc["x-data-layers"]?.[l] !== "string") loi.push(`PB12 openapi thiếu mô tả lớp: ${l}`);
  const nguon = readFileSync(path.join(GOC, "src/app.ts"), "utf8");
  if (/"(L[0-3]|none)"/.test(nguon)) loi.push("PB12 app.ts gán lớp viết tay");
  assert.equal(paths.length, 15, `PB12 số path openapi đổi: ${paths.length} ≠ 15`); // 12 + /v1/me (PB28) + /v1/projects, /v1/projects/{id} (DN4)
  assert.deepEqual(loi, [], `\n${loi.join("\n")}`);
});

test("PB12-AC-5 mã 16 đường không đổi", async () => {
  const loi: string[] = [];
  for (const [k, [d, mong]] of Object.entries(GOI)) {
    const r = await app.request(d);
    if (r.status !== mong) loi.push(`PB12 mã đổi: ${k} ${r.status} ≠ ${mong}`);
  }
  assert.deepEqual(loi, [], `\n${loi.join("\n")}`);
});
