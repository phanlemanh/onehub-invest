/**
 * PB28 (`_acceptance/data-api-v1-me`): `GET /v1/me` — khoá đang gọi xem lớp, trần, lượt khách đã dùng hôm nay, số còn lại và
 * hạn khoá; không ăn vào hạn mức lượt gọi; không lộ khoá, băm, mã hay dữ liệu của khách khác.
 *
 * Chạy trên cụm dùng một lần dựng từ migration (có 141), tuần tự:
 *   bash db/db-thu.sh oneinvest_suite_pb28 --chay-trong sh -c 'cd data-api && node --import tsx --test --test-concurrency=1 test/v1-me.test.ts'
 * Khoá tạo bằng bên viết thật (`taoKhachVaKhoa`); lượt dùng sinh bằng lời gọi thật qua `/v1/markets` hoặc hai câu ghi thật
 * (`demLuot`, `giaLienHe`) — không chèn tay vào `api_usage_daily`. Mọi lỗi của một ca gom rồi báo một lần với thông điệp ghim
 * «PB28 …»; mỗi chiều đỏ mà evals.yaml hứa chạy trên cùng hàm soát với chiều xanh và phải trả đúng thông điệp ghim ấy.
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
// PB31: bản chạy tự khai — chế độ tra DB đòi DATA_API_ENVIRONMENT; các ca cũ chạy như bản thật.
process.env.DATA_API_ENVIRONMENT = "live";

const { pool } = await import("../src/db/client.js");
const { default: appMacDinh } = await import("../src/app.js");
const authMod = await import("../src/middleware/auth.js");
const q = await import("../src/middleware/quota.js");
const kk = await import("../src/lib/khoa-khach.js");
const lh = await import("../src/lib/lien-he.js");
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
/**
 * Sinh lượt dùng qua HAI câu ghi thật: `demLuot` của PB15 (mỗi lời gọi một lượt) và `giaLienHe` của PB18 (giành `contact` tin có
 * liên hệ). Trần truyền vào rộng để mọi lượt của fixture được ghi; ghi thiếu thì ném, không để ca chạy trên bảng lệch.
 */
async function ghiLuot(keyId: string, clientId: string, day: string, calls: number, contact: number) {
  const TRAN_FIXTURE = 1_000_000;
  for (let i = 0; i < calls; i++) {
    if ((await q.demLuot(pool, keyId, clientId, day, TRAN_FIXTURE)) === null) throw new Error("PB28 fixture: demLuot từ chối ghi lượt");
  }
  if (contact > 0) {
    const g = await lh.giaLienHe(pool, keyId, clientId, day, TRAN_FIXTURE, contact);
    if (g.lay !== contact) throw new Error(`PB28 fixture: giaLienHe giành ${g.lay} ≠ ${contact}`);
  }
}
async function tongKhoa(keyId: string, day: string) {
  const r = await queryGoc("SELECT coalesce(sum(calls),0)::int calls, coalesce(sum(contact_listings),0)::int contact FROM api_usage_daily WHERE key_id = $1 AND day = $2::date", [keyId, day]);
  return { calls: r.rows[0].calls as number, contact: r.rows[0].contact as number };
}
async function tongNgay(day: string) {
  const r = await queryGoc("SELECT coalesce(sum(calls),0)::int calls, coalesce(sum(contact_listings),0)::int contact FROM api_usage_daily WHERE day = $1::date", [day]);
  return { calls: r.rows[0].calls as number, contact: r.rows[0].contact as number };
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

/** Bản handler hỏng cho chiều đỏ: route thật, rồi `f` sửa `data` của thân 200 trước khi trả. */
function meBien(f: (d: any) => void, now?: () => number): Hono {
  const r = new Hono();
  r.use("*", async (c, next) => {
    await next();
    if (c.res.status !== 200) return;
    const than = (await c.res.clone().json()) as any;
    f(than.data);
    c.res = new Response(JSON.stringify(than), { status: 200, headers: { "content-type": "application/json" } });
  });
  r.route("/", taoMeRoute(async () => pool, now));
  return r;
}
/** Lá của một giá trị (mảng là một lá), đường tính từ gốc đối tượng truyền vào. */
function laGiaTri(v: unknown, goc = ""): [string, unknown][] {
  if (v !== null && typeof v === "object" && !Array.isArray(v)) {
    return Object.entries(v as Record<string, unknown>).flatMap(([k, x]) => laGiaTri(x, goc ? `${goc}.${k}` : k));
  }
  return [[goc, v]];
}
/** So `data` với đối tượng mong đợi viết trước, trên hợp hai tập đường lá: mỗi lệch một thông điệp ghim. */
function soMe(co: unknown, mong: unknown): string[] {
  const a = new Map(laGiaTri(co));
  const b = new Map(laGiaTri(mong));
  const hien = (x: unknown) => (Array.isArray(x) ? JSON.stringify(x) : String(x));
  const loi: string[] = [];
  for (const d of new Set([...a.keys(), ...b.keys()])) {
    if (JSON.stringify(a.get(d)) !== JSON.stringify(b.get(d))) loi.push(`PB28 /v1/me lệch: ${d} ${hien(a.get(d))} ≠ ${hien(b.get(d))}`);
  }
  return loi;
}

/** Danh sách 12 đường lá viết trước (AC-5; PB31 thêm data.environment). Đường lá = đường chấm tới mọi giá trị không phải đối tượng; mảng là một lá. */
const DUONG_LA = [
  "data.environment",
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
/** Soát lộ: tập đường lá đúng danh sách viết trước, và không giá trị nào chứa chuỗi bí mật nào (so không phân biệt hoa thường). */
function soatLo(than: unknown, biMat: string[]): string[] {
  const loi: string[] = [];
  const la = duongLa(than);
  for (const d of la) if (!DUONG_LA.includes(d)) loi.push(`PB28 khoá ngoài danh sách: ${d}`);
  for (const d of DUONG_LA) if (!la.includes(d)) loi.push(`PB28 thiếu đường: ${d}`);
  const thuong = biMat.filter(Boolean).map((b) => b.toLowerCase());
  for (const [d, s] of giaTri(than)) {
    const sThuong = s.toLowerCase();
    if (thuong.some((b) => sThuong.includes(b))) loi.push(`PB28 lộ: ${d}`);
  }
  return loi;
}

after(async () => {
  await pool.end();
});

test("PB28-AC-1 khoá còn dùng thấy đủ lớp, trần, lượt, còn lại và hạn khoá; hai lối gửi khoá", async () => {
  const loi: string[] = [];
  const T = new Date(Math.floor(Date.now() / 1000) * 1000 + 3 * 86_400_000);
  const k = await taoKhoa({ layers: ["L0", "L1", "L2"], dailyCallQuota: 5, dailyContactQuota: 0, expiresAt: T });
  // Ba lượt phục vụ thật qua /v1/markets (quota đếm bằng demLuot).
  xoaDem();
  for (let i = 0; i < 3; i++) {
    const m = await goi(app, "/v1/markets", k.khoa);
    if (m.status !== 200) loi.push(`PB28 /v1/markets không phục vụ lượt ${i + 1}: ${m.status}`);
  }
  const t = Date.now();
  const a = await goi(app, "/v1/me", k.khoa, "bearer");
  const b = await goi(app, "/v1/me", k.khoa, "x-api-key");
  if (a.status !== 200) loi.push(`PB28 /v1/me lệch: mã ${a.status}`);
  const han = (await queryGoc("SELECT expires_at FROM api_keys WHERE id = $1", [k.keyId])).rows[0].expires_at as Date;
  // Đối tượng mong đợi viết trước; resetsAt = now + giây tới nửa đêm VN, làm tròn về 00:00 VN (giây chẵn).
  const mong = {
    environment: "live",
    layers: ["L0", "L1", "L2"],
    quota: { dailyCalls: 5, dailyContactListings: 0 },
    usage: {
      day: q.ngayVN(t),
      timeZone: "Asia/Ho_Chi_Minh",
      calls: 3,
      contactListings: 0,
      callsRemaining: 2,
      contactListingsRemaining: 0,
      resetsAt: new Date(Math.floor((t + q.giayToiNuaDemVN(t) * 1000) / 1000) * 1000).toISOString(),
    },
    key: { expiresAt: new Date(han).toISOString() },
  };
  const d = a.than?.data;
  loi.push(...soMe(d, mong));
  if (loi.length === 0) assert.deepEqual(d, mong);
  if (b.vanBan !== a.vanBan) loi.push("PB28 /v1/me lệch: X-API-Key khác Bearer");
  // Khoá không hạn → expiresAt null.
  const k2 = await taoKhoa();
  const c = await goi(app, "/v1/me", k2.khoa);
  if (c.than?.data?.key?.expiresAt !== null) loi.push(`PB28 /v1/me lệch: key.expiresAt ${c.than?.data?.key?.expiresAt} ≠ null`);
  // Chiều đỏ cùng fixture: mong đợi đổi calls 3 → 2 thì hàm so phải trả thông điệp ghim.
  const sai = soMe(d, { ...mong, usage: { ...mong.usage, calls: 2 } });
  if (!sai.includes("PB28 /v1/me lệch: usage.calls 3 ≠ 2")) loi.push(`PB28 chiều đỏ AC-1 không đỏ: ${sai.join(" | ")}`);
  assert.equal(loi.length, 0, loi.join(" | "));
});

/** Soát AC-2 trên `data` của A2: phân loại lệch lượt bằng số đo từ bảng (theo khoá, theo khách, cả ngày), không gán theo giá trị. */
type Tong = { calls: number; contact: number };
function kiemLuot(d: any, dc: { khoa: Tong; khach: Tong; ngay: Tong }): string[] {
  const loi: string[] = [];
  const u = d?.usage ?? {};
  const MONG = { calls: 3, contactListings: 3, callsRemaining: 7, contactListingsRemaining: 7 };
  if (u.calls !== MONG.calls) {
    if (u.calls === dc.khoa.calls) loi.push(`PB28 lượt không theo khách: ${u.calls} ≠ ${MONG.calls}`);
    else if (u.calls === dc.ngay.calls) loi.push(`PB28 lượt lẫn khách khác: ${u.calls} ≠ ${MONG.calls}`);
    else loi.push(`PB28 /v1/me lệch: usage.calls ${u.calls} ≠ ${MONG.calls}`);
  }
  if (u.contactListings !== MONG.contactListings) loi.push(`PB28 /v1/me lệch: usage.contactListings ${u.contactListings} ≠ ${MONG.contactListings}`);
  if (u.calls !== dc.khach.calls) loi.push(`PB28 lượt lệch câu đối chiếu SUM theo khách: ${u.calls} ≠ ${dc.khach.calls}`);
  if (u.contactListings !== dc.khach.contact) loi.push(`PB28 tin có liên hệ lệch câu đối chiếu SUM theo khách: ${u.contactListings} ≠ ${dc.khach.contact}`);
  if (u.callsRemaining !== MONG.callsRemaining) loi.push(`PB28 còn lại lượt lệch: ${u.callsRemaining} ≠ ${MONG.callsRemaining}`);
  if (u.contactListingsRemaining !== MONG.contactListingsRemaining) {
    loi.push(`PB28 còn lại tin có liên hệ lệch: ${u.contactListingsRemaining} ≠ ${MONG.contactListingsRemaining}`);
  }
  if (JSON.stringify(d?.layers) !== JSON.stringify(["L0", "L1", "L2", "L3"])) loi.push(`PB28 /v1/me lệch: layers ${JSON.stringify(d?.layers)}`);
  return loi;
}

test("PB28-AC-2 lượt tính theo khách, không lẫn khách khác hay hôm qua, có trần liên hệ", async () => {
  const loi: string[] = [];
  // Ngày riêng của ca: đồng hồ của route dời xa, nên bảng lượt ngày ấy chỉ có hàng của ca này và «cả ngày» đo được đúng 10.
  const T = Date.now() + 3650 * 86_400_000;
  const ngay = q.ngayVN(T);
  const A = await taoKhoa({ layers: ["L0", "L1", "L2", "L3"], dailyCallQuota: 10, dailyContactQuota: 10 });
  const A2 = await themKhoa(A.clientId);
  const B = await taoKhoa();
  await ghiLuot(A.keyId, A.clientId, ngay, 2, 1);
  await ghiLuot(A2.keyId, A.clientId, ngay, 1, 2);
  await ghiLuot(B.keyId, B.clientId, ngay, 7, 5);
  await ghiLuot(A.keyId, A.clientId, q.ngayVN(T - 86_400_000), 9, 9);
  const dc = { khoa: await tongKhoa(A2.keyId, ngay), khach: await tongKhach(A.clientId, ngay), ngay: await tongNgay(ngay) };
  if (dc.khach.calls !== 3 || dc.khach.contact !== 3 || dc.ngay.calls !== 10) loi.push(`PB28 fixture lượt lệch: ${JSON.stringify(dc)}`);
  const goiA2 = async (me: Hono) => {
    xoaDem();
    return (await goi(dungApp({ me }), "/v1/me", A2.khoa)).than?.data;
  };
  loi.push(...kiemLuot(await goiA2(taoMeRoute(async () => pool, () => T)), dc));
  // Chiều đỏ: thay bộ đọc lượt của handler (câu khác trên cùng bảng), và bản viết cứng còn lại tin có liên hệ.
  const docThay = (sql: string, ts: (p: unknown[]) => unknown[]) =>
    ({ query: (s: string, p: unknown[]) => (s.includes("api_usage_daily") ? queryGoc(sql, ts(p)) : queryGoc(s, p)) }) as any;
  const COT = "coalesce(sum(calls),0)::int AS calls, coalesce(sum(contact_listings),0)::int AS contact_listings";
  const theoKhoa = kiemLuot(
    await goiA2(taoMeRoute(async () => docThay(`SELECT ${COT} FROM api_usage_daily WHERE key_id = $1 AND day = $2::date`, (p) => [A2.keyId, p[1]]), () => T)),
    dc,
  );
  if (!theoKhoa.includes("PB28 lượt không theo khách: 1 ≠ 3")) loi.push(`PB28 chiều đỏ đếm theo khoá không đỏ: ${theoKhoa.join(" | ")}`);
  const moiKhach = kiemLuot(await goiA2(taoMeRoute(async () => docThay(`SELECT ${COT} FROM api_usage_daily WHERE day = $1::date`, (p) => [p[1]]), () => T)), dc);
  if (!moiKhach.includes("PB28 lượt lẫn khách khác: 10 ≠ 3")) loi.push(`PB28 chiều đỏ cộng mọi khách không đỏ: ${moiKhach.join(" | ")}`);
  const cung0 = kiemLuot(await goiA2(meBien((x) => (x.usage.contactListingsRemaining = 0), () => T)), dc);
  if (!cung0.includes("PB28 còn lại tin có liên hệ lệch: 0 ≠ 7")) loi.push(`PB28 chiều đỏ còn lại viết cứng không đỏ: ${cung0.join(" | ")}`);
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
/** Khách đã chạm trần `tran`: 10 lời gọi /v1/me đều 200, usage.calls = tran, callsRemaining 0, SUM lượt của khách không đổi. */
async function meKhiChamTran(a: Hono, k: { khoa: string; clientId: string }, tran: number) {
  const loi: string[] = [];
  const truoc = await tongKhach(k.clientId);
  for (let i = 0; i < 10; i++) {
    const x = await goi(a, "/v1/me", k.khoa);
    if (x.status !== 200) {
      loi.push(`PB28 /v1/me bị tính hạn mức: ${x.status}`);
      break;
    }
    const u = x.than?.data?.usage ?? {};
    if (i === 9 && (u.calls !== tran || u.callsRemaining !== 0)) loi.push(`PB28 /v1/me lệch khi chạm trần: calls ${u.calls}, còn lại ${u.callsRemaining}`);
  }
  const sau = await tongKhach(k.clientId);
  if (truoc.calls !== tran || sau.calls !== truoc.calls) loi.push(`PB28 /v1/me bị tính hạn mức: SUM lượt ${truoc.calls} → ${sau.calls}`);
  return loi;
}
/** Ô vượt trần: còn lại phải kẹp về 0, không âm; trần đọc theo thoả thuận mới. */
function kiemVuotTran(d: any): string[] {
  const loi: string[] = [];
  for (const ten of ["callsRemaining", "contactListingsRemaining"] as const) {
    const v = d?.usage?.[ten];
    if (typeof v === "number" && v < 0) loi.push(`PB28 còn lại âm: ${v}`);
    else if (v !== 0) loi.push(`PB28 /v1/me lệch: usage.${ten} ${v} ≠ 0`);
  }
  if (d?.quota?.dailyCalls !== 5 || d?.quota?.dailyContactListings !== 2) loi.push(`PB28 /v1/me lệch: trần sau khi hạ ${JSON.stringify(d?.quota)}`);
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
  // Chạm trần bằng 5 lượt thật qua /v1/markets; rồi 10 lời gọi /v1/me đều 200 và bảng lượt không đổi; /v1/markets kế tiếp 429.
  const k = await taoKhoa({ dailyCallQuota: 5 });
  xoaDem();
  for (let i = 0; i < 5; i++) {
    const m = await goi(app, "/v1/markets", k.khoa);
    if (m.status !== 200) loi.push(`PB28 /v1/markets không phục vụ lượt ${i + 1}: ${m.status}`);
  }
  loi.push(...(await meKhiChamTran(app, k, 5)));
  const m = await goi(app, "/v1/markets", k.khoa);
  if (m.status !== 429 || m.than?.error?.code !== q.DAILY_QUOTA_EXCEEDED) loi.push(`PB28 /v1/markets không còn 429 khi chạm trần: ${m.status}`);
  // Chiều đỏ: quota gốc không danh sách miễn (không thấy khoá route) → lời gọi /v1/me thứ nhất 429.
  const quotaKhongMien = createMiddleware(async (c, next) => {
    (c as any).set("routeKey", undefined);
    return (q.quota as any)(c, next);
  });
  const khongMien = await meKhiChamTran(dungApp({ quotaMw: quotaKhongMien }), k, 5);
  if (!khongMien.includes("PB28 /v1/me bị tính hạn mức: 429")) loi.push(`PB28 chiều đỏ quota không miễn không đỏ: ${khongMien.join(" | ")}`);
  // Lối né: mọi biến thể đường dẫn vẫn bị chặn như đường thường.
  loi.push(...(await soatLoiNe(app, k.khoa)));
  // Mọi đường khác của app mặc định đi qua hạn mức vẫn 429.
  const kDu = await taoKhoa({ dailyCallQuota: 2 });
  await ghiLuot(kDu.keyId, kDu.clientId, homNay(), 2, 0);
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
    "GET /v1/projects": "/v1/projects?q=pb28-khong-co",
    "GET /v1/projects/:id": "/v1/projects/0",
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
  // Vượt trần vì owner hạ trần giữa ngày: 8 lượt và 3 tin có liên hệ ghi dưới trần 10/10, rồi đóng thoả thuận cũ và mở thoả
  // thuận mới trần 5/2 bằng câu ghi của taoKhachVaKhoa → còn lại 0, không âm.
  const h = await taoKhoa({ dailyCallQuota: 10, dailyContactQuota: 10 });
  await ghiLuot(h.keyId, h.clientId, homNay(), 8, 3);
  await queryGoc("UPDATE api_agreements SET valid_to = clock_timestamp() WHERE id = $1", [h.agreementId]);
  await queryGoc(
    `INSERT INTO api_agreements (client_id, layers, daily_call_quota, daily_contact_quota, created_by)
       VALUES ($1, $2::text[], $3, $4, $5) RETURNING id`,
    [h.clientId, ["L0", "L1", "L2"], 5, 2, NGUOI],
  );
  xoaDem();
  const v = await goi(app, "/v1/me", h.khoa);
  loi.push(...kiemVuotTran(v.than?.data));
  // Chiều đỏ: bản trừ không kẹp.
  xoaDem();
  const khongKep = await goi(dungApp({ me: meBien((d) => {
    d.usage.callsRemaining = d.quota.dailyCalls - d.usage.calls;
    d.usage.contactListingsRemaining = d.quota.dailyContactListings - d.usage.contactListings;
  }) }), "/v1/me", h.khoa);
  const am = kiemVuotTran(khongKep.than?.data);
  if (!am.includes("PB28 còn lại âm: -3")) loi.push(`PB28 chiều đỏ trừ không kẹp không đỏ: ${am.join(" | ")}`);
  assert.equal(loi.length, 0, loi.join(" | "));
});

test("PB28-AC-3 chiều đỏ: ngoại lệ so chuỗi đường dẫn thì lối né lọt", async () => {
  const k = await taoKhoa({ dailyCallQuota: 1 });
  await ghiLuot(k.keyId, k.clientId, homNay(), 1, 0);
  xoaDem();
  const quotaSai = createMiddleware(async (c, next) => (c.req.path.startsWith("/v1/me") ? next() : (q.quota as any)(c, next)));
  const loi = await soatLoiNe(dungApp({ quotaMw: quotaSai }), k.khoa);
  assert.ok(loi.some((x) => x.startsWith("PB28 ngoại lệ hạn mức lọt: GET /v1/me/x")), `PB28 chiều đỏ lối né không đỏ: ${loi.join(" | ")}`);
});

/** Ô chế độ mở (DATA_API_AUTH=off, không ngữ cảnh khoá): phải 401 như khoá thiếu, không câu đọc lượt nào. */
async function kiemCheDoMo(a: Hono): Promise<string[]> {
  const loi: string[] = [];
  process.env.DATA_API_AUTH = "off";
  try {
    const x = await goi(a, "/v1/me");
    if (x.status === 200) loi.push("PB28 chế độ mở trả 200 không khoá");
    else if (x.status !== 401 || x.vanBan !== THAN_401) loi.push(`PB28 /v1/me lệch: chế độ mở ${x.status}`);
    if (x.docLuot !== 0) loi.push("PB28 /v1/me chạm câu đọc lượt khi khoá hỏng: chế độ mở");
  } finally {
    process.env.DATA_API_AUTH = "db";
  }
  return loi;
}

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
  // Ma trận viết trước: 6 ô; ô cuối là chế độ mở.
  const O: [string, string | undefined][] = [
    ["không khoá", undefined],
    ["khoá lạ", kk.taoKhoa()],
    ["khoá thu hồi", thuHoi.khoa],
    ["khoá hết hạn", hetHan.khoa],
    ["khách bị tắt", tat.khoa],
    ["chế độ mở", undefined],
  ];
  let soO = 0;
  for (const [ten, khoa] of O) {
    if (ten === "chế độ mở") {
      loi.push(...(await kiemCheDoMo(app)));
      soO += 1;
      continue;
    }
    xoaDem();
    const x = await goi(app, "/v1/me", khoa);
    if (x.status !== 401 || x.vanBan !== THAN_401) loi.push(`PB28 /v1/me lệch: ${ten} ${x.status}`);
    if (x.docLuot !== 0) loi.push(`PB28 /v1/me chạm câu đọc lượt khi khoá hỏng: ${ten}`);
    // Ca thay cho ma trận PB14: cùng khoá ấy ở một đường dữ liệu bị từ chối y hệt.
    xoaDem();
    const m = await goi(app, "/v1/markets", khoa);
    if (m.status !== x.status || m.vanBan !== x.vanBan) loi.push(`PB28 /v1/me khác đường dữ liệu: ${ten} ${x.status} ≠ ${m.status}`);
    soO += 1;
  }
  if (soO !== 6) loi.push(`PB28 ma trận khoá hỏng có ${soO} ô assert ≠ 6`);
  // Chiều đỏ: handler trả 200 khi không có apiKey thì ô chế độ mở phải đỏ.
  const meKhongKhoa = new Hono<{ Variables: { apiKey: unknown } }>();
  meKhongKhoa.get("/", (c) => (c.get("apiKey") ? c.json({ error: { code: "UNAUTHORIZED" } }, 401) : c.json({ data: { layers: [] } }, 200)));
  const mo = await kiemCheDoMo(dungApp({ me: meKhongKhoa as unknown as Hono }));
  if (!mo.includes("PB28 chế độ mở trả 200 không khoá")) loi.push(`PB28 chiều đỏ chế độ mở không đỏ: ${mo.join(" | ")}`);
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
  // Cả ba khoá: khoá thô, băm, tiền tố lưu, mã; hai khách: mã, tên tổ chức, người liên hệ, email; mã thoả thuận.
  const biMat = [
    k.khoa, kk.bamKhoa(k.khoa), kk.tienToKhoa(k.khoa), k.keyId,
    k2.khoa, kk.bamKhoa(k2.khoa), kk.tienToKhoa(k2.khoa), k2.keyId,
    khac.khoa, kk.bamKhoa(khac.khoa), kk.tienToKhoa(khac.khoa), khac.keyId,
    k.clientId, k.orgName, "PB28 Người Gọi", "goi@pb28.test", k.agreementId,
    khac.clientId, khac.orgName, "PB28 Người Khác", "khac@pb28.test", khac.agreementId,
  ];
  assert.equal(DUONG_LA.length, 12, "PB28 danh sách đường lá viết trước phải đúng 12 (PB31 thêm environment)");
  assert.deepEqual(soatLo(x.than, biMat), [], "PB28 /v1/me lộ hay lệch danh sách");
  // Chiều đỏ trên cùng thân thật.
  const cay = (f: (t: any) => void) => {
    const t = JSON.parse(x.vanBan);
    f(t);
    return soatLo(t, biMat);
  };
  assert.ok(cay((t) => (t.data.key.prefix = kk.tienToKhoa(k.khoa))).includes("PB28 lộ: data.key.prefix"), "PB28 chiều đỏ tiền tố khoá không đỏ");
  assert.ok(cay((t) => (t.data.key.prefix = kk.tienToKhoa(k2.khoa).toUpperCase())).includes("PB28 lộ: data.key.prefix"), "PB28 chiều đỏ tiền tố khoá thứ hai viết hoa không đỏ");
  assert.ok(cay((t) => (t.data.clientId = k.clientId)).includes("PB28 khoá ngoài danh sách: data.clientId"), "PB28 chiều đỏ clientId không đỏ");
  assert.ok(cay((t) => delete t.data.key.expiresAt).includes("PB28 thiếu đường: data.key.expiresAt"), "PB28 chiều đỏ thiếu đường không đỏ");
  assert.ok(cay((t) => (t.data.usage.timeZone = khac.orgName)).includes("PB28 lộ: data.usage.timeZone"), "PB28 chiều đỏ lộ không đỏ");
  assert.ok(cay((t) => (t.data.usage.timeZone = khac.orgName.toUpperCase())).includes("PB28 lộ: data.usage.timeZone"), "PB28 chiều đỏ lộ viết hoa không đỏ");
});

/** Ô không thoả thuận: lớp rỗng, trần và còn lại null (không phải 0), lượt vẫn đếm. */
function kiemKhongThoaThuan(x: { status: number; than: any }, calls: number): string[] {
  const loi: string[] = [];
  const d = x.than?.data ?? {};
  if (x.status !== 200) loi.push(`PB28 /v1/me lệch: không thoả thuận mã ${x.status}`);
  if (JSON.stringify(d.layers) !== "[]") loi.push(`PB28 /v1/me lệch: không thoả thuận layers ${JSON.stringify(d.layers)}`);
  for (const v of [d.quota?.dailyCalls, d.quota?.dailyContactListings, d.usage?.callsRemaining, d.usage?.contactListingsRemaining]) {
    if (v === 0) loi.push(`PB28 trần không thoả thuận phải null: ${v}`);
    else if (v !== null) loi.push(`PB28 /v1/me lệch: không thoả thuận trần ${v} ≠ null`);
  }
  if (d.usage?.calls !== calls) loi.push(`PB28 /v1/me lệch: không thoả thuận usage.calls ${d.usage?.calls} ≠ ${calls}`);
  return loi;
}

test("PB28-AC-6 khoá chưa có thoả thuận đang hiệu lực", async () => {
  const loi: string[] = [];
  // Lượt sinh qua middleware thật: khách có thoả thuận gọi 2 lượt /v1/markets, rồi thoả thuận đóng (hoặc thay bằng thoả thuận
  // chưa tới hiệu lực). Thoả thuận bắt buộc có trần (migration 141: daily_call_quota NOT NULL, > 0), nên «không trần» chỉ là
  // «không có thoả thuận hiệu lực».
  const dongThoaThuan = (id: string) => queryGoc("UPDATE api_agreements SET valid_to = clock_timestamp() WHERE id = $1", [id]);
  const moTuMai = (clientId: string) =>
    queryGoc(
      `INSERT INTO api_agreements (client_id, layers, daily_call_quota, daily_contact_quota, created_by, valid_from)
       VALUES ($1, $2::text[], $3, $4, $5, now() + interval '1 day')`,
      [clientId, ["L0", "L1", "L2"], 10, 10, NGUOI],
    );
  /** Khách có thoả thuận gọi 2 lượt thật qua `a`, rồi thoả thuận thôi hiệu lực theo ô. */
  const dung = async (a: Hono, o: "a" | "b") => {
    const k = await taoKhoa({ dailyCallQuota: 10 });
    xoaDem();
    for (let i = 0; i < 2; i++) {
      const m = await goi(a, "/v1/markets", k.khoa);
      if (m.status !== 200) loi.push(`PB28 /v1/markets không phục vụ lượt ${i + 1}: ${m.status} — ô (${o})`);
    }
    await dongThoaThuan(k.agreementId);
    if (o === "b") await moTuMai(k.clientId);
    xoaDem();
    return k;
  };
  const O = ["a", "b"] as const;
  let kA: Awaited<ReturnType<typeof taoKhoa>> | undefined;
  for (const o of O) {
    const k = await dung(app, o);
    kA ??= k;
    for (const e of kiemKhongThoaThuan(await goi(app, "/v1/me", k.khoa), 2)) loi.push(`${e} — ô (${o})`);
  }
  if (O.length !== 2) loi.push(`PB28 ma trận không thoả thuận có ${O.length} ô ≠ 2`);
  // Điều PB15 AC-2 đã ký: khoá không có thoả thuận hiệu lực gọi đường dữ liệu bị từ chối và KHÔNG đếm; /v1/me giữ 2.
  // App mặc định (đủ đường của app.ts): app thử của tệp này chỉ gắn /v1/me và /v1/markets.
  for (const [d, ma] of [["/v1/deals/x", 410], ["/v1/markets", 403]] as const) {
    const x = await goi(appMacDinh, d, kA!.khoa);
    if (x.status !== ma) loi.push(`PB28 khoá không thoả thuận gọi ${d}: ${x.status} ≠ ${ma}`);
  }
  const sauTuChoi = (await goi(appMacDinh, "/v1/me", kA!.khoa)).than?.data?.usage?.calls;
  if (sauTuChoi !== 2) loi.push(`PB28 lời gọi bị từ chối khi không thoả thuận bị đếm: calls ${sauTuChoi} ≠ 2`);
  // Chiều đỏ 1: bản quota không đếm lời gọi của khách có thoả thuận → /v1/me trả calls 0.
  const khongDem = createMiddleware(async (_c, next) => next());
  const kD = await dung(dungApp({ quotaMw: khongDem }), "a");
  const doKhongDem = kiemKhongThoaThuan(await goi(app, "/v1/me", kD.khoa), 2);
  if (!doKhongDem.includes("PB28 /v1/me lệch: không thoả thuận usage.calls 0 ≠ 2")) loi.push(`PB28 chiều đỏ quota không đếm không đỏ: ${doKhongDem.join(" | ")}`);
  // Chiều đỏ 2: handler điền 0 thay null.
  xoaDem();
  const sai = kiemKhongThoaThuan(
    await goi(dungApp({ me: meBien((d) => {
      d.quota.dailyCalls = 0;
      d.quota.dailyContactListings = 0;
      d.usage.callsRemaining = 0;
      d.usage.contactListingsRemaining = 0;
    }) }), "/v1/me", kA!.khoa),
    2,
  );
  if (!sai.includes("PB28 trần không thoả thuận phải null: 0")) loi.push(`PB28 chiều đỏ điền 0 không đỏ: ${sai.join(" | ")}`);
  assert.equal(loi.length, 0, loi.join(" | "));
});

// ── PB35: đường lạ (404) và đường đã gỡ (410) vẫn đếm, đọc qua /v1/me ─────────────────────────────────────────────────────
const { dealsRoute } = await import("../src/routes/deals.js");
const { assetStatsRoute } = await import("../src/routes/asset-stats.js");
/** Bốn lời gọi không mang lớp dữ liệu mà mã vẫn đếm (PB15-N3): một đường lạ, ba đường lớp none đã gỡ. */
const GOI_KHONG_LOP = [
  ["/v1/khong-co-duong-nay", 404, null],
  ["/v1/deals/x", 410, "ALL /v1/deals/*"],
  ["/v1/asset-stats/x", 410, "ALL /v1/asset-stats/*"],
  ["/v1/markets/vn-hanoi/insights", 410, "GET /v1/markets/:id/insights"],
] as const;
/** So ma trận với mọi đường /v1 lớp none của `bang`, trừ đường tài khoản (/v1/me không đếm). */
function soMaTranVoiBang(bang: Readonly<Record<string, string>>): string[] {
  const loi: string[] = [];
  const noneV1 = Object.entries(bang)
    .filter(([k, l]) => l === "none" && (k.split(" ")[1] ?? "").startsWith("/v1/") && !ACCOUNT_ROUTES.has(k))
    .map(([k]) => k);
  const trongMaTran: string[] = GOI_KHONG_LOP.map((x) => x[2]).filter((x): x is NonNullable<typeof x> => x !== null);
  for (const k of noneV1) if (!trongMaTran.includes(k)) loi.push(`PB35 ma trận thiếu đường none ${k}`);
  for (const k of trongMaTran) if (!noneV1.includes(k)) loi.push(`PB35 ma trận có đường không phải none ${k}`);
  return loi;
}
/** Khoá có thoả thuận gọi lần lượt GOI_KHONG_LOP qua `a`; sau mỗi lời gọi đọc usage.calls bằng /v1/me của `a`. */
async function demKhongLop(a: Hono): Promise<string[]> {
  const loi: string[] = [];
  const k = await taoKhoa({ dailyCallQuota: 10 });
  xoaDem();
  const dau = (await goi(a, "/v1/me", k.khoa)).than?.data?.usage?.calls;
  if (dau !== 0) loi.push(`PB35 calls lúc đầu ${dau} ≠ 0`);
  let mong = 0;
  for (const [duong, ma] of GOI_KHONG_LOP) {
    const x = await goi(a, duong, k.khoa);
    mong += 1;
    const n = (await goi(a, "/v1/me", k.khoa)).than?.data?.usage?.calls;
    if (x.status !== ma) loi.push(`PB35 ${duong}: ${x.status} ≠ ${ma}`);
    if (n !== mong) loi.push(`PB35 ${duong} không được đếm: calls ${n} ≠ ${mong}`);
  }
  return loi;
}
test("PB35-AC-3 đường lạ 404 và đường đã gỡ 410 được đếm, /v1/me thấy đúng số", async () => {
  const loi: string[] = [];
  if (GOI_KHONG_LOP.length !== 4) loi.push(`PB35 ma trận có ${GOI_KHONG_LOP.length} ô ≠ 4`);
  // Ma trận phủ MỌI đường /v1 lớp none của bảng lớp, trừ đường tài khoản (/v1/me không đếm): đường gỡ mới thêm sau thì ca đỏ.
  loi.push(...soMaTranVoiBang(ROUTE_LAYERS));
  const doBang = soMaTranVoiBang({ ...ROUTE_LAYERS, "ALL /v1/cu-moi-go/*": "none" });
  if (JSON.stringify(doBang) !== JSON.stringify(["PB35 ma trận thiếu đường none ALL /v1/cu-moi-go/*"])) loi.push(`PB35 chiều đỏ bảng lớp không bắt đường none mới: ${doBang.join(" | ")}`);
  // Chuỗi middleware thật của app.ts (appMacDinh), không dựng lại.
  loi.push(...(await demKhongLop(appMacDinh)));
  // Chiều đỏ: bản quota chỉ đếm đường mang lớp dữ liệu (điều câu cũ ngụ ý) → mọi ô đỏ với thông điệp ghim.
  const chiDemCoLop = createMiddleware(async (c, next) => {
    const lop = (c as any).get("dataLayer");
    if (lop === undefined || lop === "none") return next();
    return (q.quota as any)(c, next);
  });
  const a = new Hono();
  a.use("*", authMod.auth);
  a.use("*", taoRouteLayer(lopCuaRoute));
  a.use("*", layerGrant);
  a.use("*", chiDemCoLop);
  a.route("/v1/me", taoMeRoute(async () => pool));
  a.route("/v1/markets", marketsRoute);
  a.route("/v1/deals", dealsRoute);
  a.route("/v1/asset-stats", assetStatsRoute);
  a.notFound((c) => c.json({ error: { code: "NOT_FOUND", message: "Endpoint not found" } }, 404));
  const do_ = await demKhongLop(a);
  for (const [duong] of GOI_KHONG_LOP) {
    if (!do_.some((x) => x.startsWith(`PB35 ${duong} không được đếm:`))) loi.push(`PB35 chiều đỏ không bắt ${duong}: ${do_.join(" | ")}`);
  }
  assert.equal(loi.length, 0, loi.join(" | "));
});

/**
 * Lời gọi bị từ chối TẠI bước hạn mức không đếm (PB35, quota.ts): chạm trần → 429 DAILY_QUOTA_EXCEEDED, bộ đếm hỏng → 503
 * USAGE_UNAVAILABLE. `appQ` là app thử dùng cho hai lời gọi bị từ chối; /v1/me luôn đọc qua `app` (quota thật).
 */
async function kiemTuChoiTaiHanMuc(o: { appTran: Hono; app503: Hono }): Promise<string[]> {
  const loi: string[] = [];
  const k = await taoKhoa({ dailyCallQuota: 1 });
  xoaDem();
  const m1 = await goi(app, "/v1/markets", k.khoa);
  if (m1.status !== 200) loi.push(`PB35 lượt đầu /v1/markets: ${m1.status} ≠ 200`);
  const tran = await goi(o.appTran, "/v1/markets", k.khoa);
  if (tran.status !== 429 || tran.than?.error?.code !== "DAILY_QUOTA_EXCEEDED") loi.push(`PB35 chạm trần: ${tran.status} ≠ 429 DAILY_QUOTA_EXCEEDED`);
  const sauTran = (await goi(app, "/v1/me", k.khoa)).than?.data?.usage?.calls;
  if (sauTran !== 1) loi.push(`PB35 lời gọi chạm trần bị đếm: calls ${sauTran} ≠ 1`);
  const k2 = await taoKhoa({ dailyCallQuota: 10 });
  xoaDem();
  const hong = await goi(o.app503, "/v1/markets", k2.khoa);
  if (hong.status !== 503 || hong.than?.error?.code !== "USAGE_UNAVAILABLE") loi.push(`PB35 bộ đếm hỏng: ${hong.status} ≠ 503 USAGE_UNAVAILABLE`);
  const sau503 = (await goi(app, "/v1/me", k2.khoa)).than?.data?.usage?.calls;
  if (sau503 !== 0) loi.push(`PB35 lời gọi 503 bị đếm: calls ${sau503} ≠ 0`);
  return loi;
}
test("PB35-AC-5 lời gọi bị từ chối tại bước hạn mức (429, 503) không đếm", async () => {
  const loi: string[] = [];
  const dbHong = async () => ({ connect: async () => { throw Object.assign(new Error("canceling statement"), { code: "57014" }); } }) as any;
  loi.push(...(await kiemTuChoiTaiHanMuc({ appTran: app, app503: dungApp({ quotaMw: q.taoQuota(dbHong) as any }) })));
  // Chiều đỏ 1: bản quota bỏ qua trần (trần coi như 1000) → lời gọi thứ hai được phục vụ và đếm.
  const boTran = createMiddleware(async (c, next) => {
    const k = (c as any).get("apiKey");
    if (k) (c as any).set("apiKey", { ...k, dailyCallQuota: 1000 });
    return (q.quota as any)(c, next);
  });
  // Chiều đỏ 2: bản quota mở cửa khi đếm hỏng (đếm bằng pool thật, phục vụ 200) — chính là quota thật của app.
  const doLoi = await kiemTuChoiTaiHanMuc({ appTran: dungApp({ quotaMw: boTran }), app503: app });
  for (const ghim of ["PB35 lời gọi chạm trần bị đếm: calls 2 ≠ 1", "PB35 lời gọi 503 bị đếm: calls 1 ≠ 0"]) {
    if (!doLoi.includes(ghim)) loi.push(`PB35 chiều đỏ không bắt «${ghim}»: ${doLoi.join(" | ")}`);
  }
  assert.equal(loi.length, 0, loi.join(" | "));
});

/** resetsAt và day so với mốc viết tay cho ba `now` cố định quanh nửa đêm giờ VN (không tính lại bằng công thức của handler). */
function kiemMocNgay(d: any, mong: { day: string; resetsAt: string }, nhan: string): string[] {
  const loi: string[] = [];
  if (d?.usage?.day !== mong.day) loi.push(`PB28 /v1/me lệch: usage.day ${d?.usage?.day} ≠ ${mong.day} — ${nhan}`);
  if (d?.usage?.resetsAt !== mong.resetsAt) loi.push(`PB28 /v1/me lệch: usage.resetsAt ${d?.usage?.resetsAt} ≠ ${mong.resetsAt} — ${nhan}`);
  return loi;
}

test("PB28-AC-1 resetsAt là 00:00 giờ VN kế tiếp, so với mốc viết tay", async () => {
  const loi: string[] = [];
  const k = await taoKhoa();
  const MOC: [string, string, { day: string; resetsAt: string }][] = [
    ["17:20:30 VN ngày 14/03", "2026-03-14T10:20:30.500Z", { day: "2026-03-14", resetsAt: "2026-03-14T17:00:00.000Z" }],
    ["23:59:59.999 VN ngày 14/03", "2026-03-14T16:59:59.999Z", { day: "2026-03-14", resetsAt: "2026-03-14T17:00:00.000Z" }],
    ["00:00 VN ngày 15/03", "2026-03-14T17:00:00.000Z", { day: "2026-03-15", resetsAt: "2026-03-15T17:00:00.000Z" }],
  ];
  for (const [nhan, iso, mong] of MOC) {
    xoaDem();
    const x = await goi(dungApp({ me: taoMeRoute(async () => pool, () => Date.parse(iso)) }), "/v1/me", k.khoa);
    loi.push(...kiemMocNgay(x.than?.data, mong, nhan));
  }
  // Chiều đỏ: bản tính nửa đêm theo UTC.
  xoaDem();
  const T = Date.parse("2026-03-14T10:20:30.500Z");
  const utc = await goi(
    dungApp({ me: meBien((d) => (d.usage.resetsAt = new Date((Math.floor(T / 86_400_000) + 1) * 86_400_000).toISOString()), () => T) }),
    "/v1/me",
    k.khoa,
  );
  const doUtc = kiemMocNgay(utc.than?.data, MOC[0][2], "đỏ");
  if (!doUtc.includes("PB28 /v1/me lệch: usage.resetsAt 2026-03-15T00:00:00.000Z ≠ 2026-03-14T17:00:00.000Z — đỏ")) {
    loi.push(`PB28 chiều đỏ nửa đêm UTC không đỏ: ${doUtc.join(" | ")}`);
  }
  assert.equal(loi.length, 0, loi.join(" | "));
});

/** Hai lỗi pg viết trước × hai câu đọc của route; `boc` thay db để dựng bản handler hỏng cho chiều đỏ. */
async function kiemDocHong(khoa: string, boc: (db: any) => any = (db) => db): Promise<string[]> {
  const loi: string[] = [];
  const LOI_PG: [string, string][] = [
    ["57014", "canceling statement due to statement timeout"],
    ["42P01", "relation \"api_usage_daily\" does not exist"],
  ];
  for (const [maPg, chuPg] of LOI_PG) {
    for (const hong of ["api_usage_daily", "FROM api_keys"]) {
      const dbHong = {
        query: (s: string, p: unknown[]) => (s.includes(hong) ? Promise.reject(Object.assign(new Error(chuPg), { code: maPg })) : queryGoc(s, p)),
      };
      xoaDem();
      const x = await goi(dungApp({ me: taoMeRoute(async () => boc(dbHong)) }), "/v1/me", khoa);
      if (x.status !== 503 || x.than?.error?.code !== q.USAGE_UNAVAILABLE) loi.push(`PB28 đọc hỏng trả ${x.status}: ${maPg} ở ${hong}`);
      if (/57014|42P01|canceling|relation|does not exist/.test(x.vanBan)) loi.push(`PB28 /v1/me lộ chữ lỗi pg: ${maPg} ở ${hong}`);
    }
  }
  return loi;
}

test("PB28-AC-8 đọc lượt dùng hay hạn khoá hỏng thì đóng", async () => {
  const k = await taoKhoa();
  const loi = await kiemDocHong(k.khoa);
  // Chiều đỏ: bản handler nuốt lỗi (câu đọc hỏng coi như không có hàng) trả 200 với calls 0.
  const nuot = await kiemDocHong(k.khoa, (db) => ({ query: (s: string, p: unknown[]) => db.query(s, p).catch(() => ({ rows: [] })) }));
  if (!nuot.some((x) => x.startsWith("PB28 đọc hỏng trả 200"))) loi.push(`PB28 chiều đỏ nuốt lỗi không đỏ: ${nuot.join(" | ")}`);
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
/** Soát `/v1/me` trong tài liệu: đòi khoá (kế thừa toàn cục), phản hồi đúng {200, 401, 503}, schema Me đúng 12 đường lá (PB31). */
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
  if (la.length !== 12) loi.push(`PB28 schema Me có ${la.length} đường lá ≠ 12`);
  for (const d of DUONG_LA) if (!la.includes(d)) loi.push(`PB28 schema Me thiếu: ${d}`);
  for (const d of la) if (!DUONG_LA.includes(d)) loi.push(`PB28 schema Me thừa: ${d}`);
  if (/\bS\d{2}\b/.test(JSON.stringify(op) + JSON.stringify(doc.components?.schemas?.Me))) loi.push("PB28 /v1/me mô tả mang mã nguồn");
  // Ô null của Me: thoả thuận nào cũng có cả hai trần (migration 141), nên null chỉ nghĩa là khoá chưa có thoả thuận hiệu lực.
  const data = doc.components?.schemas?.Me?.properties?.data?.properties ?? {};
  for (const [nhom, o] of O_NULL_ME) {
    const mo = String(data[nhom]?.properties?.[o]?.description ?? "");
    if (/no cap/i.test(mo)) loi.push(`PB28 mô tả ô null nói «no cap»: ${nhom}.${o}`);
    if (!/no active agreement/i.test(mo)) loi.push(`PB28 mô tả ô null không nói khoá chưa có thoả thuận: ${nhom}.${o}`);
  }
  // usage.calls: đường lạ (404) và đường lớp none đã gỡ (410) vẫn đếm (PB15-N3 ở han-muc.test.ts) — mô tả không được buộc
  // «lớp của đường có trong thoả thuận» cho mọi ca.
  const moCalls = String(data.usage?.properties?.calls?.description ?? "");
  if (!/unknown or retired paths/.test(moCalls)) loi.push("PB28 mô tả usage.calls không nêu đường lạ, đường đã gỡ vẫn đếm");
  if (/the route's data layer in that agreement/.test(moCalls)) loi.push("PB28 mô tả usage.calls buộc lớp của đường cho mọi ca");
  // PB35: so nguyên câu chuẩn viết trước — mọi vế (đếm gì, bất kể kết quả, 404 và 410, không đếm gì) cùng lúc.
  if (moCalls !== CAU_CALLS_OPENAPI) loi.push("PB35 mô tả usage.calls lệch câu chuẩn");
  return loi;
}
/** Câu chuẩn của mô tả usage.calls (PB35, Cổng Phạm vi 13/12). Đổi câu là đổi hợp đồng, không sửa lặng ở đây. */
const CAU_CALLS_OPENAPI =
  "Requests counted today, all your keys together. A request counts once it has passed every check (a valid key, an active agreement, for a route that carries a data layer, that layer in your agreement, and calls still below dailyCalls), whatever its result after that, 404 and 410 included, also for unknown or retired paths. Not counted: any request refused before or at the quota check (for example every request made with no active agreement, a 429 DAILY_QUOTA_EXCEEDED once the cap is reached, or a 503 USAGE_UNAVAILABLE when usage cannot be counted), this endpoint, and the endpoints that never read a key (/health, /openapi.json, /docs).";
/** Câu chuẩn của README mục /v1/me (khoảng trắng gộp một). Cùng nghĩa với CAU_CALLS_OPENAPI. */
const CAU_CALLS_README =
  "What `usage.calls` counts: a request counts once it has passed every check — a valid key, an active agreement, for a route that carries a data layer, that layer in your agreement, and calls still below your daily cap — whatever its result after that (`404` and `410` included, also for unknown or retired paths). Not counted: any request refused before or at the quota check (for example every request made while the key has no active agreement, a `429 DAILY_QUOTA_EXCEEDED` once the cap is reached, or a `503 USAGE_UNAVAILABLE` when usage cannot be counted), `/v1/me` itself, and the endpoints that never read a key (`/health`, `/openapi.json`, `/docs`).";
/** Soát mục /v1/me của README: câu đếm usage.calls bằng đúng câu chuẩn (PB35). */
function kiemReadmeCalls(readme: string): string[] {
  const loi: string[] = [];
  const muc = readme.slice(readme.indexOf("### Your key: `GET /v1/me`"), readme.indexOf("The API is **closed by default**")).replace(/\s+/g, " ");
  if (!muc.startsWith("### Your key")) return ["PB35 README không có mục /v1/me"];
  if (!/unknown or retired paths/.test(muc)) loi.push("PB28 README mục /v1/me không nói đường lạ, đường đã gỡ vẫn đếm");
  if (!muc.includes(CAU_CALLS_README)) loi.push("PB35 README câu đếm usage.calls lệch câu chuẩn");
  return loi;
}
const O_NULL_ME = [
  ["quota", "dailyCalls"],
  ["quota", "dailyContactListings"],
  ["usage", "callsRemaining"],
  ["usage", "contactListingsRemaining"],
] as const;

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
  const mucMe = readme.slice(readme.indexOf("### Your key: `GET /v1/me`"), readme.indexOf("The API is **closed by default**"));
  if (/no cap/i.test(mucMe)) loi.push("PB28 README mục /v1/me nói null = «no cap»");
  if (!/no active agreement/.test(mucMe)) loi.push("PB28 README mục /v1/me không nói null khi khoá chưa có thoả thuận");
  loi.push(...kiemReadmeCalls(readme));
  // Chiều đỏ README (PB35): câu cũ, và câu đảo nghĩa «except», trên bản sao của chính README.
  const readmeCu = readme.replace(/for a route\s+that carries a data layer, that layer in your agreement/, "the route's data layer in that agreement").replace(/, also for unknown or retired paths/, "");
  const doCu = kiemReadmeCalls(readmeCu);
  if (!doCu.includes("PB28 README mục /v1/me không nói đường lạ, đường đã gỡ vẫn đếm") || !doCu.includes("PB35 README câu đếm usage.calls lệch câu chuẩn"))
    loi.push(`PB35 hàm soát README không bắt câu cũ: ${doCu.join(" | ")}`);
  const doDao = kiemReadmeCalls(readme.replace(/whatever its result\s+after\s+that/, "except"));
  if (JSON.stringify(doDao) !== JSON.stringify(["PB35 README câu đếm usage.calls lệch câu chuẩn"])) loi.push(`PB35 hàm soát README không bắt câu đảo nghĩa: ${doDao.join(" | ")}`);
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
  const noCap = chep(doc);
  noCap.components.schemas.Me.properties.data.properties.usage.properties.callsRemaining.description = "dailyCalls minus calls; null = no cap";
  if (!kiemTaiLieuMe(noCap).includes("PB28 mô tả ô null nói «no cap»: usage.callsRemaining")) loi.push("PB28 hàm soát không bắt mô tả «no cap»");
  const callsCu = chep(doc);
  callsCu.components.schemas.Me.properties.data.properties.usage.properties.calls.description =
    "A request counts once it has passed every check (a valid key, an active agreement, the route's data layer in that agreement, and calls still below dailyCalls), whatever its result after that, 404 and 410 included.";
  const loiCallsCu = kiemTaiLieuMe(callsCu);
  if (!loiCallsCu.includes("PB28 mô tả usage.calls không nêu đường lạ, đường đã gỡ vẫn đếm") || !loiCallsCu.includes("PB28 mô tả usage.calls buộc lớp của đường cho mọi ca"))
    loi.push("PB28 hàm soát không bắt mô tả calls cũ");
  if (!loiCallsCu.includes("PB35 mô tả usage.calls lệch câu chuẩn")) loi.push("PB35 hàm soát không bắt câu cũ bằng so câu chuẩn");
  const callsDao = chep(doc);
  callsDao.components.schemas.Me.properties.data.properties.usage.properties.calls.description = CAU_CALLS_OPENAPI.replace(", this endpoint,", ",");
  if (JSON.stringify(kiemTaiLieuMe(callsDao)) !== JSON.stringify(["PB35 mô tả usage.calls lệch câu chuẩn"])) loi.push("PB35 hàm soát không bắt mô tả calls rơi vế «this endpoint»");
  const vang = chep(doc);
  delete vang.paths["/v1/me"];
  if (JSON.stringify(kiemTaiLieuMe(vang)) !== JSON.stringify(["PB28 /v1/me vắng khỏi tài liệu"])) loi.push("PB28 hàm soát không bắt /v1/me vắng");
  assert.equal(loi.length, 0, loi.join(" | "));
});
