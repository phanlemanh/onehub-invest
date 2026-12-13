/**
 * PB15 (`_acceptance/data-api-han-muc-ngay`): hạn mức lượt gọi mỗi ngày giờ VN theo khách; vượt trần → 429 + Retry-After;
 * header X-RateLimit-Limit/Remaining; đếm nguyên tử trong Postgres; đếm hỏng thì đóng 503.
 *
 * Chạy trên cụm dùng một lần dựng từ migration (có 141), tuần tự:
 *   bash db/db-thu.sh oneinvest_suite_pb15 --chay-trong sh -c 'cd data-api && node --import tsx --test --test-concurrency=1 test/han-muc.test.ts'
 * Khoá tạo bằng bên viết thật (`taoKhachVaKhoa`). Mọi lỗi của một ca gom rồi báo một lần (probe pha.mjs đếm thông điệp ghim).
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";

import { Hono } from "hono";
import pg from "pg";

const url = process.env.DATABASE_URL ?? "";
const tenDb = url.split("?")[0].split("/").pop() ?? "";
if (!tenDb.includes("_suite_")) {
  throw new Error(`PB15 từ chối chạy: DATABASE_URL phải trỏ DB thử oneinvest_suite_* (đang là «${tenDb || "trống"}»)`);
}
delete process.env.DATA_API_KEYS;
process.env.NODE_ENV = "test";
process.env.DATA_API_AUTH = "db";
// PB31: bản chạy tự khai — chế độ tra DB đòi DATA_API_ENVIRONMENT; các ca cũ chạy như bản thật.
process.env.DATA_API_ENVIRONMENT = "live";

const { pool } = await import("../src/db/client.js");
const { default: app } = await import("../src/app.js");
const authMod = await import("../src/middleware/auth.js");
const q = await import("../src/middleware/quota.js");
const kk = await import("../src/lib/khoa-khach.js");

let soDuLieu = 0;
const queryGoc = pool.query.bind(pool);
(pool as unknown as { query: (...a: unknown[]) => unknown }).query = (...a: unknown[]) => {
  const s = typeof a[0] === "string" ? a[0] : String((a[0] as { text?: string })?.text ?? "");
  if (!/\bFROM api_keys\b|api_usage_daily/.test(s)) soDuLieu += 1;
  return (queryGoc as (...b: unknown[]) => unknown)(...a);
};

const NGUOI = "pb15-test@local.test";
async function taoKhoa(o: Partial<Parameters<typeof kk.taoKhachVaKhoa>[1]> = {}) {
  const c = await pool.connect();
  try {
    return await kk.taoKhachVaKhoa(c, { orgName: `PB15 ${randomUUID().slice(0, 8)}`, kind: "partner", createdBy: NGUOI, layers: ["L0"], ...o });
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
async function calls(keyId: string, ngay = q.ngayVN(Date.now())) {
  const r = await queryGoc("SELECT coalesce(sum(calls),0)::int n FROM api_usage_daily WHERE key_id = $1 AND day = $2::date", [keyId, ngay]);
  return r.rows[0].n as number;
}
async function goi(a: Hono, duong: string, khoa?: string) {
  const truoc = soDuLieu;
  const res = await a.request(duong, khoa ? { headers: { authorization: `Bearer ${khoa}` } } : {});
  const vanBan = await res.text();
  let than: any = null;
  try {
    than = JSON.parse(vanBan);
  } catch {
    than = null;
  }
  return { status: res.status, h: res.headers, than, vanBan, duLieu: soDuLieu - truoc };
}

after(async () => {
  await pool.end();
});

test("PB15-AC-1 trần 5, lượt 6 → 429", async () => {
  const loi: string[] = [];
  process.env.DATA_API_AUTH = "off";
  const mo = await goi(app, "/v1/markets");
  process.env.DATA_API_AUTH = "db";
  const k = await taoKhoa({ dailyCallQuota: 5 });
  for (let n = 1; n <= 6; n += 1) {
    const x = await goi(app, "/v1/markets", k.khoa);
    if (n <= 5) {
      if (x.status !== mo.status) loi.push(`PB15 trần sai: lượt ${n} ${x.status}`);
      if (x.duLieu <= 0) loi.push(`PB15 bộ đếm truy vấn chết: lượt ${n}`);
    } else {
      if (x.status !== 429 || x.than?.error?.code !== "DAILY_QUOTA_EXCEEDED") loi.push(`PB15 trần sai: lượt ${n} ${x.status}`);
      if (x.duLieu !== 0) loi.push("PB15 handler chạy khi 429");
      const ra = Number(x.h.get("retry-after"));
      const mong = q.giayToiNuaDemVN(Date.now());
      if (!(ra >= 1 && Math.abs(ra - mong) <= 2)) loi.push(`PB15 Retry-After sai: ${x.h.get("retry-after")} (mong ~${mong})`);
      // Đối chứng độc lập: giây tới 00:00 giờ VN tính bằng Intl.
      const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map((z) => [z.type, z.value]));
      const doc = 86400 - (Number(p.hour) * 3600 + Number(p.minute) * 60 + Number(p.second));
      if (Math.abs(ra - doc) > 2) loi.push(`PB15 Retry-After sai: ${ra} (Intl ${doc})`);
    }
  }
  const n = await calls(k.keyId);
  if (n !== 5) loi.push(`PB15 đếm sai: calls=${n}`);
  assert.equal(loi.length, 0, loi.join(" | "));
});

test("PB15-AC-2 header hạn mức", async () => {
  const loi: string[] = [];
  const k = await taoKhoa({ dailyCallQuota: 5 });
  const mong = ["4", "3", "2", "1", "0", "0"];
  for (const [i, m] of mong.entries()) {
    const x = await goi(app, "/v1/markets", k.khoa);
    if (x.h.get("x-ratelimit-limit") !== "5") loi.push(`PB15 header sai: lượt ${i + 1} X-RateLimit-Limit=${x.h.get("x-ratelimit-limit")}`);
    if (x.h.get("x-ratelimit-remaining") !== m) loi.push(`PB15 header sai: lượt ${i + 1} X-RateLimit-Remaining=${x.h.get("x-ratelimit-remaining")}`);
  }
  // Không khoá: không mang header.
  process.env.DATA_API_AUTH = "off";
  for (const d of ["/v1/markets", "/health", "/openapi.json"]) {
    const x = await goi(app, d);
    if (x.h.has("x-ratelimit-limit") || x.h.has("x-ratelimit-remaining")) loi.push(`PB15 header sai: không khoá ${d} có header`);
  }
  process.env.DATA_API_AUTH = "db";
  // 401 và 403 không đếm.
  const k2 = await taoKhoa({ dailyCallQuota: 5, layers: ["L0"] });
  const truoc = await calls(k2.keyId);
  const r403 = await goi(app, "/v1/listings?limit=1", k2.khoa);
  const r401 = await goi(app, "/v1/markets", kk.taoKhoa());
  if (r403.status !== 403) loi.push(`PB15 đếm lời gọi bị chặn: đối chứng 403 nhận ${r403.status}`);
  if (r401.status !== 401) loi.push(`PB15 đếm lời gọi bị chặn: đối chứng 401 nhận ${r401.status}`);
  if ((await calls(k2.keyId)) !== truoc) loi.push("PB15 đếm lời gọi bị chặn: 403");
  const sau = await goi(app, "/v1/markets", k2.khoa);
  if ((await calls(k2.keyId)) !== truoc + 1 || sau.h.get("x-ratelimit-remaining") !== "4") loi.push("PB15 header sai: lượt đầu sau 403 không đếm 1");
  // Hạn mức rỗng (không thoả thuận hiệu lực): đường lớp none (410) qua, không header, không đếm.
  const r = await taoKhoa({ dailyCallQuota: 5 });
  await queryGoc("UPDATE api_agreements SET valid_from = now() - interval '2 hours', valid_to = now() - interval '1 hour' WHERE id = $1", [r.agreementId]);
  authMod.demKhoaMacDinh.xoa();
  const g = await goi(app, "/v1/deals/x", r.khoa);
  if (g.status !== 410) loi.push(`PB15 hạn mức rỗng sai: /v1/deals/x ${g.status}`);
  if (g.h.has("x-ratelimit-limit")) loi.push("PB15 header sai: hạn mức rỗng có header");
  if ((await calls(r.keyId)) !== 0) loi.push("PB15 hạn mức rỗng sai: có đếm");
  // Hạ trần giữa ngày xuống dưới số đã dùng: lời gọi kế 429, Remaining 0.
  const h = await taoKhoa({ dailyCallQuota: 5 });
  for (let i = 0; i < 3; i += 1) await goi(app, "/v1/markets", h.khoa);
  await queryGoc("UPDATE api_agreements SET daily_call_quota = 2 WHERE id = $1", [h.agreementId]);
  authMod.demKhoaMacDinh.xoa();
  const ha = await goi(app, "/v1/markets", h.khoa);
  if (ha.status !== 429 || ha.h.get("x-ratelimit-remaining") !== "0" || ha.h.get("x-ratelimit-limit") !== "2") {
    loi.push(`PB15 hạ trần sai: ${ha.status} Limit=${ha.h.get("x-ratelimit-limit")} Remaining=${ha.h.get("x-ratelimit-remaining")}`);
  }
  if ((await calls(h.keyId)) !== 3) loi.push(`PB15 hạ trần sai: calls=${await calls(h.keyId)}`);
  assert.equal(loi.length, 0, loi.join(" | "));
});

test("PB15-AC-3 đồng thời và trần theo khách", async () => {
  const loi: string[] = [];
  const k = await taoKhoa({ dailyCallQuota: 10 });
  const kq = await Promise.all(Array.from({ length: 20 }, () => goi(app, "/v1/markets", k.khoa)));
  const qua = kq.filter((x) => x.status !== 429).length;
  const bi = kq.filter((x) => x.status === 429).length;
  const n = await calls(k.keyId);
  if (qua !== 10 || bi !== 10 || n !== 10) loi.push(`PB15 đồng thời vượt trần: qua=${qua} calls=${n}`);
  // Hai khoá một khách, trần 5: 3 + 3.
  const a = await taoKhoa({ dailyCallQuota: 5 });
  const b = await themKhoa(a.clientId);
  const thu: [string, number][] = [[a.khoa, 200], [a.khoa, 200], [a.khoa, 200], [b.khoa, 200], [b.khoa, 200], [b.khoa, 429]];
  for (const [i, [khoa, m]] of thu.entries()) {
    const x = await goi(app, "/v1/markets", khoa);
    if (x.status !== m) loi.push(`PB15 trần theo khách sai: lượt ${i + 1} ${x.status}`);
  }
  const tong = (await calls(a.keyId)) + (await calls(b.keyId));
  if (tong !== 5) loi.push(`PB15 trần theo khách sai: tổng calls=${tong}`);
  // (c) hai khoá một khách, trần 10, 20 lời gọi đồng thời chia đều hai khoá: tổng đúng 10.
  const c1 = await taoKhoa({ dailyCallQuota: 10 });
  const c2 = await themKhoa(c1.clientId);
  const kq2 = await Promise.all(Array.from({ length: 20 }, (_, i) => goi(app, "/v1/markets", i % 2 ? c1.khoa : c2.khoa)));
  const qua2 = kq2.filter((x) => x.status !== 429).length;
  const tong2 = (await calls(c1.keyId)) + (await calls(c2.keyId));
  if (qua2 !== 10 || tong2 !== 10) loi.push(`PB15 vượt trần khác khoá: qua=${qua2} tong=${tong2}`);
  // (c, chắc chắn) Giao dịch khác của cùng khách (như một máy chủ thứ hai) đang giữ khoá khách và đã đếm kín trần nhưng CHƯA commit.
  // Lời gọi bằng khoá kia phải chờ nó xong rồi mới đếm → 429. Không chờ (bỏ khoá, khoá sai phạm vi) thì không thấy số chưa commit → qua.
  const d1 = await taoKhoa({ dailyCallQuota: 10 });
  const d2 = await themKhoa(d1.clientId);
  const giu = new pg.Client({ connectionString: url });
  await giu.connect();
  try {
    await giu.query("BEGIN");
    await giu.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 15))", [d1.clientId]);
    await giu.query("INSERT INTO api_usage_daily (key_id, day, calls) VALUES ($1, $2::date, 10)", [d1.keyId, q.ngayVN(Date.now())]);
    let xong = false;
    const cho = goi(app, "/v1/markets", d2.khoa).then((x) => ((xong = true), x));
    await new Promise((ok) => setTimeout(ok, 400));
    const daXong = xong;
    await giu.query("COMMIT");
    const x = await cho;
    const tong3 = (await calls(d1.keyId)) + (await calls(d2.keyId));
    if (daXong || x.status !== 429 || tong3 !== 10) loi.push(`PB15 vượt trần khác khoá: qua=${x.status === 429 ? 0 : 1} tong=${tong3}`);
  } finally {
    await giu.end();
  }
  assert.equal(loi.length, 0, loi.join(" | "));
});

test("PB15-AC-4 ranh ngày giờ VN", async () => {
  const loi: string[] = [];
  // Đồng hồ giả: 23:59:59 giờ VN của ngày D = 16:59:59Z cùng ngày.
  const D = "2031-06-15";
  let gio = Date.parse(`${D}T16:59:59Z`);
  const k = await taoKhoa({ dailyCallQuota: 2 });
  const a = new Hono();
  a.use("*", authMod.taoAuth(async () => pool, authMod.taoDemKhoa()));
  a.use("*", q.taoQuota(async () => pool, () => gio));
  a.get("/do", (c) => c.text("ok"));
  for (let i = 0; i < 2; i += 1) await goi(a, "/do", k.khoa);
  const x = await goi(a, "/do", k.khoa);
  if (x.status !== 429 || x.h.get("retry-after") !== "1") loi.push(`PB15 ngày sai: 23:59:59 ${x.status} Retry-After=${x.h.get("retry-after")}`);
  gio = Date.parse(`${D}T17:00:00Z`); // 00:00:00 giờ VN ngày D+1
  const y = await goi(a, "/do", k.khoa);
  if (y.status !== 200 || y.h.get("x-ratelimit-remaining") !== "1") loi.push(`PB15 ngày sai: 00:00:00 ${y.status} Remaining=${y.h.get("x-ratelimit-remaining")}`);
  if ((await calls(k.keyId, "2031-06-16")) !== 1) loi.push("PB15 ngày sai: 00:00:00 không có dòng ngày mới");
  if ((await calls(k.keyId, D)) !== 2) loi.push("PB15 ngày sai: ngày cũ đổi số");
  // Đối chứng: 06:30 giờ VN (23:30Z hôm trước) và 07:30 giờ VN (00:30Z) cùng là ngày VN 2031-07-01.
  const k2 = await taoKhoa({ dailyCallQuota: 9 });
  for (const [iso, vn] of [["2031-06-30T23:30:00Z", "06:30"], ["2031-07-01T00:30:00Z", "07:30"]] as const) {
    gio = Date.parse(iso);
    await goi(a, "/do", k2.khoa);
    if (q.ngayVN(gio) !== "2031-07-01") loi.push(`PB15 ngày sai: ${vn} ${q.ngayVN(gio)}`);
  }
  if ((await calls(k2.keyId, "2031-07-01")) !== 2) loi.push(`PB15 ngày sai: 06:30/07:30 ${await calls(k2.keyId, "2031-06-30")} dòng ở ngày UTC`);
  assert.equal(loi.length, 0, loi.join(" | "));
});

test("PB15-AC-5 đếm hỏng thì đóng", async () => {
  const loi: string[] = [];
  const CAM = ["relation", "api_usage_daily", "ECONNREFUSED", "does not exist"];
  // (a) thiếu bảng đếm; khoá đã đệm (tra khoá không chạm api_usage_daily).
  const k = await taoKhoa({ dailyCallQuota: 50 });
  await goi(app, "/v1/markets", k.khoa);
  await queryGoc("ALTER TABLE api_usage_daily RENAME TO api_usage_daily_pb15_tam");
  try {
    const x = await goi(app, "/v1/markets", k.khoa);
    if (x.status !== 503 || x.than?.error?.code !== "USAGE_UNAVAILABLE") loi.push(`PB15 đếm hỏng mà mở: thieu-bang ${x.status}`);
    if (x.duLieu !== 0) loi.push("PB15 đếm hỏng mà mở: thieu-bang handler chạy");
    for (const c of CAM) if (x.vanBan.includes(c)) loi.push(`PB15 thân lộ lỗi pg: thieu-bang «${c}»`);
  } finally {
    await queryGoc("ALTER TABLE api_usage_daily_pb15_tam RENAME TO api_usage_daily");
  }
  // (b) DB không tới: middleware hạn mức với pool trỏ cổng chết; khoá đã qua xác thực bằng pool thật.
  const chet = new pg.Pool({ connectionString: "postgres://127.0.0.1:1/pb15", max: 1, connectionTimeoutMillis: 3000 });
  try {
    const a = new Hono();
    a.use("*", authMod.taoAuth(async () => pool, authMod.taoDemKhoa()));
    a.use("*", q.taoQuota(async () => chet));
    a.get("/do", (c) => c.text("ok"));
    const x = await goi(a, "/do", k.khoa);
    if (x.status !== 503 || x.than?.error?.code !== "USAGE_UNAVAILABLE") loi.push(`PB15 đếm hỏng mà mở: db-chet ${x.status}`);
    for (const c of CAM) if (x.vanBan.includes(c)) loi.push(`PB15 thân lộ lỗi pg: db-chet «${c}»`);
  } finally {
    await chet.end();
  }
  assert.equal(loi.length, 0, loi.join(" | "));
});

test("PB15-N1 chờ khoá quá trần thì 503, không giữ kết nối mãi", async () => {
  const loi: string[] = [];
  const k = await taoKhoa({ dailyCallQuota: 10 });
  const khac = await taoKhoa({ dailyCallQuota: 10 });
  const giu = new pg.Client({ connectionString: url });
  await giu.connect();
  try {
    await giu.query("BEGIN");
    await giu.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 15))", [k.clientId]);
    const t0 = Date.now();
    const kq = await Promise.all(Array.from({ length: 5 }, () => goi(app, "/v1/markets", k.khoa)));
    const giay = (Date.now() - t0) / 1000;
    if (kq.some((x) => x.status !== 503 || x.than?.error?.code !== q.USAGE_UNAVAILABLE)) loi.push(`PB15 chờ khoá sai: ${kq.map((x) => x.status).join(",")}`);
    if (kq.some((x) => /lock|timeout|canceling/i.test(x.vanBan))) loi.push("PB15 chờ khoá sai: thân lộ chữ lỗi pg");
    if (giay > q.CHO_KHOA_MS / 1000 + 3) loi.push(`PB15 chờ khoá sai: ${giay.toFixed(1)} s`);
    const y = await goi(app, "/v1/markets", khac.khoa);
    if (y.status !== 200) loi.push(`PB15 chờ khoá sai: khách khác ${y.status}`);
  } finally {
    await giu.query("ROLLBACK").catch(() => undefined);
    await giu.end();
  }
  const z = await goi(app, "/v1/markets", k.khoa);
  if (z.status !== 200) loi.push(`PB15 chờ khoá sai: nhả khoá rồi vẫn ${z.status}`);
  assert.equal(loi.length, 0, loi.join(" | "));
});

test("PB15-N2 trình duyệt đọc được header hạn mức", async () => {
  const k = await taoKhoa({ dailyCallQuota: 10 });
  const r = await app.request("/v1/markets", { headers: { authorization: `Bearer ${k.khoa}`, origin: "https://khach.test" } });
  const mo = (r.headers.get("access-control-expose-headers") ?? "").toLowerCase();
  for (const h of ["x-ratelimit-limit", "x-ratelimit-remaining", "retry-after"]) assert.ok(mo.includes(h), `PB15 CORS thiếu ${h}: «${mo}»`);
});

test("PB15-N3 lời gọi 404, 410 được đếm đúng bảng của thiết kế", async () => {
  const loi: string[] = [];
  const k = await taoKhoa({ dailyCallQuota: 10 });
  for (const [duong, ma, mong] of [["/v1/khong-co-duong-nay", 404, 1], ["/v1/deals/x", 410, 2]] as const) {
    const x = await goi(app, duong, k.khoa);
    const n = await calls(k.keyId);
    if (x.status !== ma || n !== mong) loi.push(`PB15 đếm kết cục sai: ${duong} ${x.status} calls=${n} ≠ ${mong}`);
  }
  // Khoá không có thoả thuận hiệu lực: 410 và không đếm.
  const k2 = await taoKhoa({ dailyCallQuota: 10 });
  await queryGoc("UPDATE api_agreements SET valid_to = clock_timestamp() WHERE client_id = $1 AND valid_to IS NULL", [k2.clientId]);
  const y = await goi(app, "/v1/deals/x", k2.khoa);
  if (y.status !== 410 || (await calls(k2.keyId)) !== 0) loi.push(`PB15 đếm kết cục sai: khoá không thoả thuận ${y.status} calls=${await calls(k2.keyId)}`);
  assert.equal(loi.length, 0, loi.join(" | "));
});
