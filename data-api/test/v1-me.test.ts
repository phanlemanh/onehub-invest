/**
 * PB28 (`_acceptance/data-api-v1-me`): `GET /v1/me` — khoá đang gọi xem lớp, trần, lượt khách đã dùng hôm nay, số còn lại và
 * hạn khoá; không ăn vào hạn mức lượt gọi; không lộ khoá, băm, mã hay dữ liệu của khách khác.
 *
 * Chạy trên cụm dùng một lần dựng từ migration (có 141), tuần tự:
 *   bash db/db-thu.sh oneinvest_suite_pb28 --chay-trong sh -c 'cd data-api && node --import tsx --test --test-concurrency=1 test/v1-me.test.ts'
 * Khoá tạo bằng bên viết thật (`taoKhachVaKhoa`), lượt đếm bằng bên viết thật (`demLuot`). Mọi lỗi của một ca gom rồi báo một
 * lần với thông điệp ghim «PB28 …».
 *
 * `dungApp()` dựng đúng chuỗi middleware của `app.ts` (auth → routeLayer → layerGrant → quota) quanh `/v1/me` và `/v1/markets`
 * để tiêm route hay `quota` hỏng cho chiều đỏ; ca «mọi đường khác vẫn 429» và ca tài liệu chạy trên app mặc định.
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { after, test } from "node:test";

import { Hono } from "hono";
import { createMiddleware } from "hono/factory";

const url = process.env.DATABASE_URL ?? "";
const tenDb = url.split("?")[0].split("/").pop() ?? "";
if (!tenDb.includes("_suite_")) {
  throw new Error(`PB28 từ chối chạy: DATABASE_URL phải trỏ DB thử oneinvest_suite_* (đang là «${tenDb || "trống"}»)`);
}
delete process.env.DATA_API_KEYS;
process.env.NODE_ENV = "test";
process.env.DATA_API_AUTH = "db";

const { pool } = await import("../src/db/client.js");
const { default: appMacDinh } = await import("../src/app.js");
const authMod = await import("../src/middleware/auth.js");
const q = await import("../src/middleware/quota.js");
const kk = await import("../src/lib/khoa-khach.js");
const { taoRouteLayer } = await import("../src/middleware/route-layer.js");
const { layerGrant } = await import("../src/middleware/layer-grant.js");
const { ACCOUNT_ROUTES, ROUTE_LAYERS, lopCuaRoute } = await import("../src/contract/route-layers.js");
const { taoMeRoute, TIME_ZONE } = await import("../src/routes/me.js");
const { marketsRoute } = await import("../src/routes/markets.js");

// ── Pool bọc: đếm câu đọc lượt dùng và câu tra băm khoá đi qua pool.query (auth, handler /v1/me) ───────────────────────
let soDocLuot = 0;
let soTraBam = 0;
const queryGoc = pool.query.bind(pool);
(pool as unknown as { query: (...a: unknown[]) => unknown }).query = (...a: unknown[]) => {
  const s = typeof a[0] === "string" ? a[0] : String((a[0] as { text?: string })?.text ?? "");
  if (/api_usage_daily/.test(s)) soDocLuot += 1;
  if (/key_hash/.test(s)) soTraBam += 1;
  return (queryGoc as (...b: unknown[]) => unknown)(...a);
};

const NGUOI = "pb28-test@local.test";
const xoaDem = () => authMod.demKhoaMacDinh.xoa();
const homNay = () => q.ngayVN(Date.now());
const homQua = () => q.ngayVN(Date.now() - 86_400_000);

async function taoKhoa(o: Partial<Parameters<typeof kk.taoKhachVaKhoa>[1]> = {}) {
  const c = await pool.connect();
  try {
    const orgName = `PB28 ${randomUUID().slice(0, 8)}`;
    const k = await kk.taoKhachVaKhoa(c, { orgName, kind: "partner", createdBy: NGUOI, layers: ["L0", "L1", "L2"], ...o });
    return { ...k, orgName };
  } finally {
    c.release();
  }
}
async function themKhoa(clientId: string) {
  const khoa = kk.taoKhoa();
  const r = await queryGoc("INSERT INTO api_keys (client_id, key_prefix, key_hash, created_by) VALUES ($1,$2,$3,$4) RETURNING id", [
    clientId, kk.tienToKhoa(khoa), kk.bamKhoa(khoa), NGUOI,
  ]);
  return { khoa, keyId: String(r.rows[0].id) };
}
async function ghiLuot(keyId: string, day: string, calls: number, contact: number) {
  await queryGoc(
    `INSERT INTO api_usage_daily (key_id, day, calls, contact_listings) VALUES ($1, $2::date, $3, $4)
     ON CONFLICT (key_id, day) DO UPDATE SET calls = EXCLUDED.calls, contact_listings = EXCLUDED.contact_listings`,
    [keyId, day, calls, contact],
  );
}
async function tongKhach(clientId: string, day = homNay()) {
  const r = await queryGoc(
    `SELECT coalesce(sum(u.calls),0)::int calls, coalesce(sum(u.contact_listings),0)::int contact
       FROM api_usage_daily u JOIN api_keys k ON k.id = u.key_id WHERE k.client_id = $1 AND u.day = $2::date`,
    [clientId, day],
  );
  return { calls: r.rows[0].calls as number, contact: r.rows[0].contact as number };
}
async function tongBang() {
  const r = await queryGoc("SELECT coalesce(sum(calls),0)::int n, coalesce(sum(contact_listings),0)::int m FROM api_usage_daily");
  return `${r.rows[0].n}/${r.rows[0].m}`;
}

/** Dựng đúng chuỗi middleware của app.ts quanh /v1/me (lớp none) và /v1/markets. `quotaMw` thay được cho chiều đỏ. */
function dungApp(o: { me?: Hono; quotaMw?: ReturnType<typeof createMiddleware> } = {}) {
  const a = new Hono();
  a.use("*", authMod.auth);
  a.use("*", taoRouteLayer(lopCuaRoute));
  a.use("*", layerGrant);
  a.use("*", o.quotaMw ?? q.quota);
  a.route("/v1/me", o.me ?? taoMeRoute(async () => pool));
  a.route("/v1/markets", marketsRoute);
  a.notFound((c) => c.json({ error: { code: "NOT_FOUND", message: "Endpoint not found" } }, 404));
  return a;
}
const app = dungApp();

async function goi(a: Hono, duong: string, khoa?: string, cach: "bearer" | "x-api-key" = "bearer", method = "GET") {
  const headers: Record<string, string> = {};
  if (khoa !== undefined) {
    if (cach === "bearer") headers.authorization = `Bearer ${khoa}`;
    else headers["x-api-key"] = khoa;
  }
  const truocLuot = soDocLuot;
  const truocBam = soTraBam;
  const res = await a.request(duong, { method, headers });
  const vanBan = await res.text();
  let than: any = null;
  try {
    than = JSON.parse(vanBan);
  } catch {
    than = null;
  }
  return { status: res.status, than, vanBan, docLuot: soDocLuot - truocLuot, traBam: soTraBam - truocBam };
}
const THAN_401 = '{"error":{"code":"UNAUTHORIZED","message":"Invalid or missing API key"}}';

/** Danh sách 11 đường lá viết trước (AC-5). Đường lá = đường chấm tới mọi giá trị không phải đối tượng; mảng là một lá. */
const DUONG_LA = [
  "data.layers",
  "data.quota.dailyCalls",
  "data.quota.dailyContactListings",
  "data.usage.day",
  "data.usage.timeZone",
  "data.usage.calls",
  "data.usage.contactListings",
  "data.usage.callsRemaining",
  "data.usage.contactListingsRemaining",
  "data.usage.resetsAt",
  "data.key.expiresAt",
];
function duongLa(v: unknown, goc = ""): string[] {
  if (v !== null && typeof v === "object" && !Array.isArray(v)) {
    return Object.entries(v as Record<string, unknown>).flatMap(([k, x]) => duongLa(x, goc ? `${goc}.${k}` : k));
  }
  return [goc];
}
function giaTri(v: unknown, goc = ""): [string, string][] {
  if (v !== null && typeof v === "object") {
    return Object.entries(v as Record<string, unknown>).flatMap(([k, x]) => giaTri(x, goc ? `${goc}.${k}` : k));
  }
  return [[goc, String(v)]];
}
/** Soát lộ: tập đường lá đúng danh sách viết trước, và không giá trị nào chứa chuỗi bí mật nào. */
function soatLo(than: unknown, biMat: string[]): string[] {
  const loi: string[] = [];
  const la = duongLa(than);
  for (const d of la) if (!DUONG_LA.includes(d)) loi.push(`PB28 khoá ngoài danh sách: ${d}`);
  for (const d of DUONG_LA) if (!la.includes(d)) loi.push(`PB28 thiếu đường: ${d}`);
  for (const [d, s] of giaTri(than)) {
    for (const b of biMat) if (b && s.includes(b)) loi.push(`PB28 lộ: ${d}`);
  }
  return loi;
}

after(async () => {
  await pool.end();
});

test("PB28-AC-1 khoá còn dùng thấy đủ lớp, trần, lượt, còn lại và hạn khoá; hai lối gửi khoá", async () => {
  const loi: string[] = [];
  const T = new Date(Math.floor(Date.now() / 1000) * 1000 + 30 * 86_400_000);
  const k = await taoKhoa({ layers: ["L0", "L1", "L2"], dailyCallQuota: 5, dailyContactQuota: 0, expiresAt: T });
  for (let i = 0; i < 3; i++) await q.demLuot(pool, k.keyId, k.clientId, homNay(), 5);
  xoaDem();
  const a = await goi(app, "/v1/me", k.khoa, "bearer");
  const b = await goi(app, "/v1/me", k.khoa, "x-api-key");
  if (a.status !== 200) loi.push(`PB28 /v1/me lệch: mã ${a.status}`);
  const d = a.than?.data ?? {};
  const mong: [string, unknown, unknown][] = [
    ["layers", JSON.stringify(d.layers), JSON.stringify(["L0", "L1", "L2"])],
    ["quota.dailyCalls", d.quota?.dailyCalls, 5],
    ["quota.dailyContactListings", d.quota?.dailyContactListings, 0],
    ["usage.day", d.usage?.day, homNay()],
    ["usage.timeZone", d.usage?.timeZone, TIME_ZONE],
    ["usage.calls", d.usage?.calls, 3],
    ["usage.contactListings", d.usage?.contactListings, 0],
    ["usage.callsRemaining", d.usage?.callsRemaining, 2],
    ["usage.contactListingsRemaining", d.usage?.contactListingsRemaining, 0],
    ["key.expiresAt", d.key?.expiresAt, T.toISOString()],
  ];
  for (const [ten, co, can] of mong) if (co !== can) loi.push(`PB28 /v1/me lệch: ${ten} ${co} ≠ ${can}`);
  // resetsAt = 00:00 giờ VN kế tiếp, đúng giây.
  const r = Date.parse(d.usage?.resetsAt ?? "");
  const nuaDem = (Math.floor((Date.now() + 7 * 3600_000) / 86_400_000) + 1) * 86_400_000 - 7 * 3600_000;
  if (r !== nuaDem) loi.push(`PB28 /v1/me lệch: usage.resetsAt ${d.usage?.resetsAt} ≠ ${new Date(nuaDem).toISOString()}`);
  if (b.vanBan !== a.vanBan) loi.push("PB28 /v1/me lệch: X-API-Key khác Bearer");
  // Khoá không hạn → expiresAt null.
  const k2 = await taoKhoa();
  const c = await goi(app, "/v1/me", k2.khoa);
  if (c.than?.data?.key?.expiresAt !== null) loi.push(`PB28 /v1/me lệch: expiresAt ${c.than?.data?.key?.expiresAt} ≠ null`);
  assert.equal(loi.length, 0, loi.join(" | "));
});

test("PB28-AC-2 lượt tính theo khách, không lẫn khách khác hay hôm qua, có trần liên hệ", async () => {
  const loi: string[] = [];
  const A = await taoKhoa({ layers: ["L0", "L1", "L2", "L3"], dailyCallQuota: 10, dailyContactQuota: 10 });
  const A2 = await themKhoa(A.clientId);
  const B = await taoKhoa();
  await ghiLuot(A.keyId, homNay(), 2, 1);
  await ghiLuot(A2.keyId, homNay(), 1, 2);
  await ghiLuot(B.keyId, homNay(), 7, 5);
  await ghiLuot(A.keyId, homQua(), 9, 9);
  xoaDem();
  const x = await goi(app, "/v1/me", A2.khoa);
  const u = x.than?.data?.usage ?? {};
  const doiChieu = await tongKhach(A.clientId);
  const mong: [string, unknown, unknown][] = [
    ["usage.calls", u.calls, 3],
    ["usage.contactListings", u.contactListings, 3],
    ["usage.callsRemaining", u.callsRemaining, 7],
    ["usage.contactListingsRemaining", u.contactListingsRemaining, 7],
    ["layers", JSON.stringify(x.than?.data?.layers), JSON.stringify(["L0", "L1", "L2", "L3"])],
    ["đối chiếu SUM calls", u.calls, doiChieu.calls],
    ["đối chiếu SUM contact", u.contactListings, doiChieu.contact],
  ];
  for (const [ten, co, can] of mong) {
    if (co !== can) loi.push(ten === "usage.calls" && co === 10 ? "PB28 lượt lẫn khách khác: 10 ≠ 3" : `PB28 /v1/me lệch: ${ten} ${co} ≠ ${can}`);
  }
  assert.equal(loi.length, 0, loi.join(" | "));
});

/** Gọi các lối né ngoại lệ hạn mức trên app `a` khi khách đã chạm trần; lối nào không bị chặn 429 là lọt. */
async function soatLoiNe(a: Hono, khoa: string) {
  const loi: string[] = [];
  for (const [duong, method] of [
    ["/v1/me/", "GET"],
    ["/V1/ME", "GET"],
    ["/v1/me/x", "GET"],
    ["/v1/markets?x=/v1/me", "GET"],
    ["/v1/me", "POST"],
  ] as const) {
    const x = await goi(a, duong, khoa, "bearer", method);
    if (x.status !== 429) loi.push(`PB28 ngoại lệ hạn mức lọt: ${method} ${duong} (${x.status})`);
  }
  return loi;
}

test("PB28-AC-3 /v1/me không ăn vào hạn mức, vẫn trả khi chạm trần; ngoại lệ không lọt sang đường khác", async () => {
  const loi: string[] = [];
  // Bảng: đúng một đường tài khoản, và nó không mang lớp dữ liệu.
  assert.deepEqual([...ACCOUNT_ROUTES], ["GET /v1/me"], "PB28 tập đường tài khoản lệch bảng viết trước");
  for (const r of ACCOUNT_ROUTES) {
    const lop = (ROUTE_LAYERS as Record<string, string>)[r];
    if (lop !== "none") loi.push(`PB28 đường tài khoản không khai lớp none: ${r} ${lop}`);
  }
  // Chạm trần: 10 lời gọi /v1/me đều 200, bảng lượt không đổi; /v1/markets vẫn 429.
  const k = await taoKhoa({ dailyCallQuota: 5 });
  for (let i = 0; i < 5; i++) await q.demLuot(pool, k.keyId, k.clientId, homNay(), 5);
  xoaDem();
  const truoc = await tongBang();
  for (let i = 0; i < 10; i++) {
    const x = await goi(app, "/v1/me", k.khoa);
    if (x.status !== 200) {
      loi.push(`PB28 /v1/me bị tính hạn mức: ${x.status}`);
      break;
    }
    if (i === 9 && x.than?.data?.usage?.callsRemaining !== 0) loi.push(`PB28 /v1/me lệch: callsRemaining ${x.than?.data?.usage?.callsRemaining} ≠ 0`);
  }
  const sau = await tongBang();
  if (sau !== truoc) loi.push(`PB28 /v1/me bị tính hạn mức: bảng lượt ${truoc} → ${sau}`);
  const m = await goi(app, "/v1/markets", k.khoa);
  if (m.status !== 429 || m.than?.error?.code !== q.DAILY_QUOTA_EXCEEDED) loi.push(`PB28 /v1/markets không còn 429 khi chạm trần: ${m.status}`);
  // Lối né: mọi biến thể đường dẫn vẫn bị chặn như đường thường.
  loi.push(...(await soatLoiNe(app, k.khoa)));
  // Mọi đường khác của app mặc định đi qua hạn mức vẫn 429.
  const kDu = await taoKhoa({ dailyCallQuota: 2 });
  for (let i = 0; i < 2; i++) await q.demLuot(pool, kDu.keyId, kDu.clientId, homNay(), 2);
  xoaDem();
  const DUONG_DU_LIEU: Record<string, string> = {
    "GET /v1/markets/:id/insights": "/v1/markets/vn-pb28-khong-co/insights",
    "ALL /v1/deals/*": "/v1/deals/x",
    "ALL /v1/asset-stats/*": "/v1/asset-stats/x",
    "GET /v1/markets": "/v1/markets",
    "GET /v1/markets/:id": "/v1/markets/vn-pb28-khong-co",
    "GET /v1/markets/:id/submarkets": "/v1/markets/vn-pb28-khong-co/submarkets",
    "GET /v1/properties": "/v1/properties?project=pb28-khong-co",
    "GET /v1/properties/lookup": "/v1/properties/lookup?project=pb28-khong-co&building=A&unitNumber=1",
    "GET /v1/properties/:upi": "/v1/properties/upi-khong-co",
    "GET /v1/properties/:upi/units/:unitKey": "/v1/properties/upi-khong-co/units/k-khong-co",
    "GET /v1/price-stats": "/v1/price-stats?market=vn-pb28-khong-co",
    "GET /v1/coverage": "/v1/coverage",
    "GET /v1/listings": "/v1/listings?limit=1",
    "GET /v1/listings/:listingKey": "/v1/listings/k-khong-co",
  };
  // Không qua khoá: /health, /openapi.json và năm đường tài liệu PB29 (đăng ký trước auth) — so nguyên chuỗi, không tiền tố.
  const KHONG_QUA_KHOA = new Set([
    "GET /health",
    "GET /openapi.json",
    "GET /docs",
    "GET /docs/quickstart",
    "GET /docs/authentication",
    "GET /docs/reference",
    "GET /docs/*",
  ]);
  const bang = Object.keys(ROUTE_LAYERS).filter((r) => !KHONG_QUA_KHOA.has(r) && !ACCOUNT_ROUTES.has(r));
  assert.deepEqual(bang.sort(), Object.keys(DUONG_DU_LIEU).sort(), "PB28 bảng đường đi qua hạn mức lệch bảng viết trước");
  for (const [r, d] of Object.entries(DUONG_DU_LIEU)) {
    const x = await goi(appMacDinh, d, kDu.khoa);
    if (x.status !== 429) loi.push(`PB28 ngoại lệ hạn mức lọt: ${r} (${x.status})`);
  }
  // Vượt trần vì owner hạ trần giữa ngày: trần 10 → 5 khi đã dùng 8; trần liên hệ 2 khi đã dùng 3 → còn lại 0, không âm.
  const h = await taoKhoa({ dailyCallQuota: 10, dailyContactQuota: 10 });
  await ghiLuot(h.keyId, homNay(), 8, 3);
  await queryGoc("UPDATE api_agreements SET valid_to = clock_timestamp() WHERE id = $1", [h.agreementId]);
  await queryGoc(
    `INSERT INTO api_agreements (client_id, layers, daily_call_quota, daily_contact_quota, created_by, valid_from)
     VALUES ($1, ARRAY['L0','L1','L2'], 5, 2, $2, clock_timestamp())`,
    [h.clientId, NGUOI],
  );
  xoaDem();
  const v = await goi(app, "/v1/me", h.khoa);
  const vu = v.than?.data?.usage ?? {};
  if (vu.callsRemaining !== 0 || vu.contactListingsRemaining !== 0) {
    loi.push(`PB28 còn lại âm: ${vu.callsRemaining}/${vu.contactListingsRemaining}`);
  }
  if (v.than?.data?.quota?.dailyCalls !== 5) loi.push(`PB28 /v1/me lệch: trần sau khi hạ ${v.than?.data?.quota?.dailyCalls} ≠ 5`);
  assert.equal(loi.length, 0, loi.join(" | "));
});

test("PB28-AC-3 chiều đỏ: ngoại lệ so chuỗi đường dẫn thì lối né lọt", async () => {
  const k = await taoKhoa({ dailyCallQuota: 1 });
  await q.demLuot(pool, k.keyId, k.clientId, homNay(), 1);
  xoaDem();
  const quotaSai = createMiddleware(async (c, next) => (c.req.path.startsWith("/v1/me") ? next() : (q.quota as any)(c, next)));
  const loi = await soatLoiNe(dungApp({ quotaMw: quotaSai }), k.khoa);
  assert.ok(loi.some((x) => x.startsWith("PB28 ngoại lệ hạn mức lọt: GET /v1/me/x")), `PB28 chiều đỏ lối né không đỏ: ${loi.join(" | ")}`);
});

test("PB28-AC-4 khoá không dùng được thì 401 như mọi đường; không chạm câu đọc lượt", async () => {
  const loi: string[] = [];
  // Đối chứng dương: pool bọc đếm được lời đọc của handler.
  const tot = await taoKhoa();
  xoaDem();
  const d = await goi(app, "/v1/me", tot.khoa);
  assert.ok(d.status === 200 && d.docLuot >= 1, "PB28 pool bọc không đếm được lời đọc");

  const thuHoi = await taoKhoa();
  await queryGoc("UPDATE api_keys SET revoked_at = now(), revoked_by = $2 WHERE id = $1", [thuHoi.keyId, NGUOI]);
  const hetHan = await taoKhoa();
  await queryGoc("UPDATE api_keys SET expires_at = now() - interval '1 minute' WHERE id = $1", [hetHan.keyId]);
  const tat = await taoKhoa();
  await queryGoc("UPDATE api_clients SET status = 'disabled' WHERE id = $1", [tat.clientId]);
  const O: [string, string | undefined][] = [
    ["không khoá", undefined],
    ["khoá lạ", kk.taoKhoa()],
    ["khoá thu hồi", thuHoi.khoa],
    ["khoá hết hạn", hetHan.khoa],
    ["khách bị tắt", tat.khoa],
  ];
  for (const [ten, khoa] of O) {
    xoaDem();
    const x = await goi(app, "/v1/me", khoa);
    if (x.status !== 401 || x.vanBan !== THAN_401) loi.push(`PB28 /v1/me lệch: ${ten} ${x.status}`);
    if (x.docLuot !== 0) loi.push(`PB28 /v1/me chạm câu đọc lượt khi khoá hỏng: ${ten}`);
    // Ca thay cho ma trận PB14: cùng khoá ấy ở một đường dữ liệu bị từ chối y hệt.
    xoaDem();
    const m = await goi(app, "/v1/markets", khoa);
    if (m.status !== x.status || m.vanBan !== x.vanBan) loi.push(`PB28 /v1/me khác đường dữ liệu: ${ten} ${x.status} ≠ ${m.status}`);
  }
  // Chế độ mở: không ngữ cảnh khoá → 401, không câu đọc nào.
  process.env.DATA_API_AUTH = "off";
  try {
    const x = await goi(app, "/v1/me");
    if (x.status !== 401 || x.vanBan !== THAN_401) loi.push(`PB28 /v1/me lệch: chế độ mở ${x.status}`);
    if (x.docLuot !== 0) loi.push("PB28 /v1/me chạm câu đọc lượt khi khoá hỏng: chế độ mở");
  } finally {
    process.env.DATA_API_AUTH = "db";
  }
  assert.equal(loi.length, 0, loi.join(" | "));
});

test("PB28-AC-4 không có đường đọc khoá thứ hai", async () => {
  const loi: string[] = [];
  const nguon = readFileSync(new URL("../src/routes/me.ts", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  for (const [ten, mau] of [
    ["đọc header authorization", /authorization/i],
    ["đọc header x-api-key", /x-api-key/i],
    ["băm khoá", /bamKhoa/],
    ["tra băm khoá", /key_hash/],
    ["SELECT *", /SELECT\s+\*/i],
    ["to_jsonb", /to_jsonb/i],
  ] as const) {
    if (mau.test(nguon)) loi.push(`PB28 routes/me.ts ${ten}`);
  }
  const k = await taoKhoa();
  xoaDem();
  const a = await goi(app, "/v1/me", k.khoa);
  const b = await goi(app, "/v1/me", k.khoa);
  if (a.traBam !== 1) loi.push(`PB28 tra băm khoá ${a.traBam} lần khi chưa đệm (mong 1, của auth)`);
  if (b.traBam !== 0) loi.push(`PB28 tra băm khoá ${b.traBam} lần khi đã đệm (mong 0)`);
  assert.equal(loi.length, 0, loi.join(" | "));
});

test("PB28-AC-5 không lộ khoá, băm, mã hay dữ liệu của khách khác", async () => {
  const k = await taoKhoa();
  const k2 = await themKhoa(k.clientId);
  const khac = await taoKhoa();
  await queryGoc("UPDATE api_clients SET contact_name = $2, contact_email = $3 WHERE id = $1", [k.clientId, "PB28 Người Gọi", "goi@pb28.test"]);
  await queryGoc("UPDATE api_clients SET contact_name = $2, contact_email = $3 WHERE id = $1", [khac.clientId, "PB28 Người Khác", "khac@pb28.test"]);
  xoaDem();
  const x = await goi(app, "/v1/me", k.khoa);
  assert.equal(x.status, 200, `PB28 /v1/me lệch: mã ${x.status}`);
  const biMat = [
    k.khoa, k.khoa.slice(0, 12), kk.bamKhoa(k.khoa), k.keyId, k.clientId, k.agreementId, k.orgName, "PB28 Người Gọi", "goi@pb28.test",
    k2.khoa, k2.keyId, kk.bamKhoa(k2.khoa),
    khac.khoa, khac.keyId, khac.clientId, khac.agreementId, khac.orgName, "PB28 Người Khác", "khac@pb28.test",
  ];
  assert.equal(DUONG_LA.length, 11, "PB28 danh sách đường lá viết trước phải đúng 11");
  assert.deepEqual(soatLo(x.than, biMat), [], "PB28 /v1/me lộ hay lệch danh sách");
  // Chiều đỏ trên cùng thân thật.
  const cay = (f: (t: any) => void) => {
    const t = JSON.parse(x.vanBan);
    f(t);
    return soatLo(t, biMat);
  };
  assert.ok(cay((t) => (t.data.clientId = k.clientId)).includes("PB28 khoá ngoài danh sách: data.clientId"), "PB28 chiều đỏ clientId không đỏ");
  assert.ok(cay((t) => delete t.data.key.expiresAt).includes("PB28 thiếu đường: data.key.expiresAt"), "PB28 chiều đỏ thiếu đường không đỏ");
  assert.ok(cay((t) => (t.data.usage.timeZone = khac.orgName)).includes("PB28 lộ: data.usage.timeZone"), "PB28 chiều đỏ lộ không đỏ");
});

test("PB28-AC-6 khoá chưa có thoả thuận đang hiệu lực", async () => {
  const loi: string[] = [];
  const k = await taoKhoa();
  await queryGoc("UPDATE api_agreements SET valid_from = now() - interval '2 hours', valid_to = now() - interval '1 hour' WHERE id = $1", [k.agreementId]);
  await ghiLuot(k.keyId, homNay(), 4, 0);
  xoaDem();
  const x = await goi(app, "/v1/me", k.khoa);
  const d = x.than?.data ?? {};
  const mong: [string, unknown, unknown][] = [
    ["mã", x.status, 200],
    ["layers", JSON.stringify(d.layers), "[]"],
    ["quota.dailyCalls", d.quota?.dailyCalls, null],
    ["quota.dailyContactListings", d.quota?.dailyContactListings, null],
    ["usage.callsRemaining", d.usage?.callsRemaining, null],
    ["usage.contactListingsRemaining", d.usage?.contactListingsRemaining, null],
    ["usage.calls", d.usage?.calls, 4],
  ];
  for (const [ten, co, can] of mong) if (co !== can) loi.push(`PB28 /v1/me lệch: không thoả thuận ${ten} ${co} ≠ ${can}`);
  assert.equal(loi.length, 0, loi.join(" | "));
});

test("PB28-AC-8 đọc lượt dùng hay hạn khoá hỏng thì đóng", async () => {
  const loi: string[] = [];
  const k = await taoKhoa();
  // Hai lỗi viết trước: hết giờ câu lệnh (57014) và bảng không có (42P01), mỗi lỗi ở từng câu đọc của route.
  const LOI_PG: [string, string][] = [
    ["57014", "canceling statement due to statement timeout"],
    ["42P01", "relation \"api_usage_daily\" does not exist"],
  ];
  for (const [maPg, chuPg] of LOI_PG) {
    for (const hong of ["api_usage_daily", "FROM api_keys"]) {
      const dbHong = {
        query: (s: string, p: unknown[]) => (s.includes(hong) ? Promise.reject(Object.assign(new Error(chuPg), { code: maPg })) : queryGoc(s, p)),
      } as any;
      xoaDem();
      const x = await goi(dungApp({ me: taoMeRoute(async () => dbHong) }), "/v1/me", k.khoa);
      if (x.status !== 503 || x.than?.error?.code !== q.USAGE_UNAVAILABLE) loi.push(`PB28 đọc hỏng trả ${x.status}: ${maPg} ở ${hong}`);
      if (/57014|42P01|canceling|relation|does not exist/.test(x.vanBan)) loi.push(`PB28 /v1/me lộ chữ lỗi pg: ${maPg} ở ${hong}`);
    }
  }
  assert.equal(loi.length, 0, loi.join(" | "));
});

// ── AC-7: bảng lớp và tài liệu ───────────────────────────────────────────────────────────────────────────────────────
/** Đường lá của một schema JSON (đi theo `properties` của đối tượng; mảng và kiểu đơn là một lá). */
function laSchema(sc: any, goc = ""): string[] {
  if (sc && sc.type === "object" && sc.properties) {
    return Object.entries<any>(sc.properties).flatMap(([k, x]) => laSchema(x, goc ? `${goc}.${k}` : k));
  }
  return [goc];
}
/** Soát `/v1/me` trong tài liệu: đòi khoá (kế thừa toàn cục), phản hồi đúng {200, 401, 503}, schema Me đúng 11 đường lá. */
function kiemTaiLieuMe(doc: any): string[] {
  const loi: string[] = [];
  const op = doc.paths?.["/v1/me"]?.get;
  if (!op) return ["PB28 /v1/me vắng khỏi tài liệu"];
  if ("security" in op) loi.push(`PB28 /v1/me không đòi khoá trong tài liệu: security ${JSON.stringify(op.security)}`);
  if (doc.paths["/v1/me"]["x-data-layer"] !== "none") loi.push(`PB28 /v1/me lớp trong tài liệu: ${doc.paths["/v1/me"]["x-data-layer"]}`);
  const ma = Object.keys(op.responses ?? {}).sort();
  if (ma.includes("429")) loi.push("PB28 /v1/me khai 429");
  if (ma.includes("403")) loi.push("PB28 /v1/me khai 403");
  if (JSON.stringify(ma) !== JSON.stringify(["200", "401", "503"])) loi.push(`PB28 /v1/me phản hồi lệch: ${ma.join(",")}`);
  if (op.responses?.["401"]?.$ref !== "#/components/responses/Unauthorized") loi.push("PB28 /v1/me 401 không dùng Unauthorized");
  if (op.responses?.["200"]?.content?.["application/json"]?.schema?.$ref !== "#/components/schemas/Me") loi.push("PB28 /v1/me 200 không trỏ schema Me");
  const la = laSchema(doc.components?.schemas?.Me);
  if (la.length !== 11) loi.push(`PB28 schema Me có ${la.length} đường lá ≠ 11`);
  for (const d of DUONG_LA) if (!la.includes(d)) loi.push(`PB28 schema Me thiếu: ${d}`);
  for (const d of la) if (!DUONG_LA.includes(d)) loi.push(`PB28 schema Me thừa: ${d}`);
  if (/\bS\d{2}\b/.test(JSON.stringify(op) + JSON.stringify(doc.components?.schemas?.Me))) loi.push("PB28 /v1/me mô tả mang mã nguồn");
  return loi;
}

test("PB28-AC-7 bảng lớp và tài liệu", async () => {
  const loi: string[] = [];
  const khoaMe = Object.keys(ROUTE_LAYERS).filter((k) => k.includes("/v1/me"));
  if (JSON.stringify(khoaMe) !== JSON.stringify(["GET /v1/me"])) loi.push(`PB28 bảng lớp có ${khoaMe.length} khoá /v1/me: ${khoaMe.join(", ")}`);
  if ((ROUTE_LAYERS as Record<string, string>)["GET /v1/me"] !== "none") loi.push("PB28 bảng lớp: GET /v1/me không phải none");
  const r = await appMacDinh.request("/openapi.json");
  const doc = (await r.json()) as any;
  loi.push(...kiemTaiLieuMe(doc));
  // Bảng đường của README có /v1/me.
  const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
  if (!/^\| GET \| `\/v1\/me` \|/m.test(readme)) loi.push("PB28 README thiếu dòng /v1/me ở bảng API Endpoints");
  // Chiều đỏ: hàm soát bắt được ba bản hỏng.
  const chep = (x: unknown) => JSON.parse(JSON.stringify(x));
  const moKhoa = chep(doc);
  moKhoa.paths["/v1/me"].get.security = [];
  if (!kiemTaiLieuMe(moKhoa).some((x) => x.startsWith("PB28 /v1/me không đòi khoá trong tài liệu"))) loi.push("PB28 hàm soát không bắt security []");
  const co429 = chep(doc);
  co429.paths["/v1/me"].get.responses["429"] = { $ref: "#/components/responses/RateLimited" };
  if (!kiemTaiLieuMe(co429).includes("PB28 /v1/me khai 429")) loi.push("PB28 hàm soát không bắt 429");
  const thuaLa = chep(doc);
  thuaLa.components.schemas.Me.properties.data.properties.clientId = { type: "string" };
  if (!kiemTaiLieuMe(thuaLa).includes("PB28 schema Me thừa: data.clientId")) loi.push("PB28 hàm soát không bắt khoá thừa");
  const vang = chep(doc);
  delete vang.paths["/v1/me"];
  if (JSON.stringify(kiemTaiLieuMe(vang)) !== JSON.stringify(["PB28 /v1/me vắng khỏi tài liệu"])) loi.push("PB28 hàm soát không bắt /v1/me vắng");
  assert.equal(loi.length, 0, loi.join(" | "));
});
