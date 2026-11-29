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

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { pool } = await import("../src/db/client.js");
const modApp = (await import("../src/app.js")) as Record<string, any>;
const app = modApp.default;
const { ROUTE_LAYERS } = await import("../src/contract/route-layers.js");

// Bảng Hỏi-1 lối A viết trước (Mạnh duyệt Cổng Phạm vi 29/11) — so độc lập với bảng trong mã.
const MONG: Record<string, string> = {
  "GET /health": "none",
  "GET /openapi.json": "none",
  "GET /v1/markets/:id/insights": "none",
  "ALL /v1/deals/*": "none",
  "ALL /v1/asset-stats/*": "none",
  "GET /v1/markets": "L0",
  "GET /v1/markets/:id": "L0",
  "GET /v1/markets/:id/submarkets": "L0",
  "GET /v1/properties": "L0",
  "GET /v1/properties/lookup": "L0",
  "GET /v1/properties/:upi": "L0",
  "GET /v1/properties/:upi/units/:unitKey": "L0",
  "GET /v1/price-stats": "L1",
  "GET /v1/coverage": "L1",
  "GET /v1/listings": "L2",
  "GET /v1/listings/:listingKey": "L2",
};
// Lời gọi đại diện của từng route + mã đo trên main 6da78b9f6 (mã không phụ thuộc dữ liệu: mã nút giả không tồn tại).
const GOI: Record<string, [string, number]> = {
  "GET /health": ["/health", 200],
  "GET /openapi.json": ["/openapi.json", 200],
  "GET /v1/markets/:id/insights": ["/v1/markets/vn-pb12-khong-co/insights", 410],
  "ALL /v1/deals/*": ["/v1/deals/x", 410],
  "ALL /v1/asset-stats/*": ["/v1/asset-stats/x", 410],
  "GET /v1/markets": ["/v1/markets", 200],
  "GET /v1/markets/:id": ["/v1/markets/vn-pb12-khong-co", 404],
  "GET /v1/markets/:id/submarkets": ["/v1/markets/vn-pb12-khong-co/submarkets", 200],
  "GET /v1/properties": ["/v1/properties?project=pb12-khong-co", 200],
  "GET /v1/properties/lookup": ["/v1/properties/lookup?project=pb12-khong-co&building=A&unitNumber=1", 200],
  "GET /v1/properties/:upi": ["/v1/properties/upi-khong-co", 404],
  "GET /v1/properties/:upi/units/:unitKey": ["/v1/properties/upi-khong-co/units/k-khong-co", 404],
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
  assert.equal(so, 16, "PB12 ma trận AC-1 thiếu ô");
  assert.equal(mount.length, 16, `PB12 số route xử lý đổi: ${mount.length} ≠ 16\n${loi.join("\n")}`);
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
    // Khoá sai: auth chặn (401) trước khi tra bảng lớp.
    process.env.DATA_API_KEYS = "pb12-khoa-dung";
    try {
      for (const d of CAY_GOI) {
        const r = await a.request(d, { headers: { "x-api-key": "pb12-khoa-sai" } });
        const l = soatKhoaSai(d, ten, r.status, await r.text());
        if (l) loi.push(l);
      }
    } finally {
      delete process.env.DATA_API_KEYS;
    }
  }
  // Đối chứng: 16 đường đã khai không bị đóng; đường không khớp route nào vẫn 404.
  for (const [k, [d]] of Object.entries(GOI)) {
    const r = await app.request(d);
    const than = await r.text();
    if (than.includes("ROUTE_LAYER_NOT_DECLARED")) loi.push(`PB12 đường đã khai bị đóng: ${k}`);
  }
  const nf = await app.request("/v1/khong-co");
  const nfThan = (await nf.json()) as any;
  if (nf.status !== 404 || nfThan?.error?.code !== "NOT_FOUND") loi.push(`PB12 đường không có không còn 404: ${nf.status}`);
  assert.equal(Object.keys(GOI).length, 16, "PB12 đối chứng AC-2 thiếu ô");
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
  assert.equal(paths.length, 12, `PB12 số path openapi đổi: ${paths.length} ≠ 12`);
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
