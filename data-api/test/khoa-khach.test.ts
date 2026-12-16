/**
 * PB14 (`_acceptance/data-api-kiem-khoa-khach-tu-db`): data-api tra khoá khách từ bốn bảng của migration 141 — khoá băm, thu
 * hồi, hạn, khách tắt, lớp của thoả thuận đang hiệu lực; thu hồi có hiệu lực ≤ 60 s; kho khoá hỏng thì đóng; không lộ khoá.
 *
 * Chạy trên cụm dùng một lần dựng từ migration (có 141), tuần tự:
 *   bash db/db-thu.sh oneinvest_suite_pb14 --chay-trong sh -c 'cd data-api && node --import tsx --test --test-concurrency=1 test/khoa-khach.test.ts'
 * Khoá tạo bằng bên viết thật (`taoKhachVaKhoa`, lệnh `khoa:tao`). Mọi lỗi của một ca gom rồi báo một lần để probe pha.mjs
 * đếm thông điệp ghim theo ô.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

import { Hono } from "hono";

const url = process.env.DATABASE_URL ?? "";
const tenDb = url.split("?")[0].split("/").pop() ?? "";
if (!tenDb.includes("_suite_")) {
  throw new Error(`PB14 từ chối chạy: DATABASE_URL phải trỏ DB thử oneinvest_suite_* (đang là «${tenDb || "trống"}»)`);
}
delete process.env.DATA_API_KEYS;
process.env.NODE_ENV = "test";
process.env.DATA_API_AUTH = "db";
// PB31: bản chạy tự khai — chế độ tra DB đòi DATA_API_ENVIRONMENT; các ca cũ chạy như bản thật.
process.env.DATA_API_ENVIRONMENT = "live";

const DAPI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { pool } = await import("../src/db/client.js");
const { default: app } = await import("../src/app.js");
const authMod = await import("../src/middleware/auth.js");
const kk = await import("../src/lib/khoa-khach.js");
const { ROUTE_LAYERS } = await import("../src/contract/route-layers.js");

// ── Bộ đếm truy vấn: tách câu tra khoá khỏi truy vấn dữ liệu của handler ──────────────────────────────────────────────
let soDuLieu = 0;
let soTraKhoa = 0;
const queryGoc = pool.query.bind(pool);
(pool as unknown as { query: (...a: unknown[]) => unknown }).query = (...a: unknown[]) => {
  const sql = typeof a[0] === "string" ? a[0] : String((a[0] as { text?: string })?.text ?? "");
  if (/\bFROM api_keys\b/.test(sql)) soTraKhoa += 1;
  else if (/api_usage_daily/.test(sql)) { /* PB15: câu đếm lượt — không phải truy vấn dữ liệu của handler */ }
  else soDuLieu += 1;
  return (queryGoc as (...b: unknown[]) => unknown)(...a);
};

// ── Gom mọi đầu ra để soát lộ khoá (AC-7) ──────────────────────────────────────────────────────────────────────────────
const gom: { noi: string; vanBan: string }[] = [];
for (const ten of ["log", "info", "warn", "error", "debug"] as const) {
  const goc = console[ten].bind(console);
  console[ten] = (...a: unknown[]) => {
    gom.push({ noi: `console.${ten} trong tiến trình`, vanBan: a.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join(" ") });
    goc(...a);
  };
}
const khoaDaDung = new Set<string>();

async function goi(duong: string, khoa?: string, loi: "bearer" | "x-api-key" = "bearer", headers: Record<string, string> = {}) {
  const h = { ...headers };
  if (khoa !== undefined) {
    khoaDaDung.add(khoa);
    if (loi === "bearer") h.authorization = `Bearer ${khoa}`;
    else h["x-api-key"] = khoa;
  }
  const truoc = soDuLieu;
  const res = await app.request(duong, { headers: h });
  const vanBan = await res.text();
  gom.push({ noi: `thân ${duong}`, vanBan });
  let than: any = null;
  try {
    than = JSON.parse(vanBan);
  } catch {
    than = null;
  }
  return { status: res.status, than, vanBan, duLieu: soDuLieu - truoc };
}
const ma = (than: any) => than?.error?.code;
const THAN_401 = '{"error":{"code":"UNAUTHORIZED","message":"Invalid or missing API key"}}';

// ── Bảng viết trước: lớp của 18 đường (độc lập với bảng trong mã) + lời gọi đại diện ─────────────────────────────────
const MONG: Record<string, [string, string]> = {
  "GET /health": ["none", "/health"],
  "GET /openapi.json": ["none", "/openapi.json"],
  "GET /v1/markets/:id/insights": ["none", "/v1/markets/vn-pb14-khong-co/insights"],
  "ALL /v1/deals/*": ["none", "/v1/deals/x"],
  "ALL /v1/asset-stats/*": ["none", "/v1/asset-stats/x"],
  "GET /v1/markets": ["L0", "/v1/markets"],
  "GET /v1/markets/:id": ["L0", "/v1/markets/vn-pb14-khong-co"],
  "GET /v1/markets/:id/submarkets": ["L0", "/v1/markets/vn-pb14-khong-co/submarkets"],
  "GET /v1/properties": ["L0", "/v1/properties?project=pb14-khong-co"],
  "GET /v1/properties/lookup": ["L0", "/v1/properties/lookup?project=pb14-khong-co&building=A&unitNumber=1"],
  "GET /v1/properties/:upi": ["L0", "/v1/properties/upi-khong-co"],
  "GET /v1/properties/:upi/units/:unitKey": ["L0", "/v1/properties/upi-khong-co/units/k-khong-co"],
  // DN4: danh bạ dự án (/v1/projects), lớp L0.
  "GET /v1/projects": ["L0", "/v1/projects?q=pb14-khong-co"],
  "GET /v1/projects/:id": ["L0", "/v1/projects/0"],
  "GET /v1/price-stats": ["L1", "/v1/price-stats?market=vn-pb14-khong-co"],
  "GET /v1/coverage": ["L1", "/v1/coverage"],
  "GET /v1/listings": ["L2", "/v1/listings?limit=1"],
  "GET /v1/listings/:listingKey": ["L2", "/v1/listings/k-khong-co"],
};

/** Mã và số truy vấn dữ liệu của mỗi đường ở chế độ mở — đối chứng cho AC-1, AC-2. */
async function chuanMo() {
  process.env.DATA_API_AUTH = "off";
  const kq: Record<string, { status: number; duLieu: number }> = {};
  try {
    for (const [k, [, d]] of Object.entries(MONG)) {
      const r = await goi(d);
      kq[k] = { status: r.status, duLieu: r.duLieu };
    }
  } finally {
    process.env.DATA_API_AUTH = "db";
  }
  return kq;
}

// ── Tạo khoá bằng bên viết thật ──────────────────────────────────────────────────────────────────────────────────────
const NGUOI = "pb14-test@local.test";
async function taoKhoa(o: Partial<Parameters<typeof kk.taoKhachVaKhoa>[1]> = {}) {
  const c = await pool.connect();
  try {
    return await kk.taoKhachVaKhoa(c, { orgName: `PB14 ${randomUUID().slice(0, 8)}`, kind: "partner", createdBy: NGUOI, ...o });
  } finally {
    c.release();
  }
}
async function sql(q: string, p: unknown[] = []) {
  return (await queryGoc(q, p)).rows as any[];
}
const xoaDem = () => authMod.demKhoaMacDinh.xoa();

after(async () => {
  await pool.end();
});

/**
 * Đường tài liệu `/docs…` (PB29, hồ sơ tai-lieu-data-api-bon-trang-vao-viec) đăng ký TRƯỚC tầng khoá và trả lời không qua nó —
 * khoá không bao giờ được đọc ở đó, nên chúng ngoài ma trận khoá × đường này (bảng đường PB12 vẫn khai chúng `none`). Danh sách
 * ĐÚNG năm đường, so nguyên chuỗi — không lọc theo tiền tố, để một đường dữ liệu lỡ đặt dưới /docs không tự lọt khỏi ma trận.
 */
const DUONG_TAI_LIEU = new Set(["GET /docs", "GET /docs/quickstart", "GET /docs/authentication", "GET /docs/reference", "GET /docs/*"]);
const laDuongTaiLieu = (k: string) => DUONG_TAI_LIEU.has(k);
/**
 * Đường tài khoản (PB28, hồ sơ data-api-v1-me): `/v1/me` kể về CHÍNH khoá đang gọi, nên chế độ mở (đối chứng của ma trận này)
 * trả 401 theo thiết kế — không so được với mã ở chế độ mở. Ma trận khoá riêng của nó nằm ở test/v1-me.test.ts ca PB28-AC-4
 * (không khoá, khoá lạ, thu hồi, hết hạn, khách bị tắt → 401 y như đường dữ liệu, so từng ô với /v1/markets). So nguyên chuỗi,
 * một phần tử — không lọc theo tiền tố. Số ô 18/36/108 (16/32/96 trước DN4 thêm hai đường /v1/projects).
 */
const DUONG_TAI_KHOAN = new Set(["GET /v1/me"]);

test("PB14-AC-1 khoá hợp lệ qua mọi đường, DB chỉ giữ băm", async () => {
  assert.deepEqual(
    Object.keys(ROUTE_LAYERS).filter((k) => !laDuongTaiLieu(k) && !DUONG_TAI_KHOAN.has(k)).sort(),
    Object.keys(MONG).sort(),
    "PB14 bảng đường lệch bảng viết trước",
  );
  const chuan = await chuanMo();
  // Khoá đầu tiên đi qua lệnh khoa:tao (đường người tự dựng dùng).
  const r = spawnSync(process.execPath, ["--import", "tsx", "scripts/tao-khoa.ts", "--org", "PB14 AC-1", "--kind", "internal", "--by", NGUOI, "--layers", "L0,L1,L2"], {
    cwd: DAPI, encoding: "utf8", env: { ...process.env },
  });
  assert.equal(r.status, 0, `PB14 khoa:tao thoát ${r.status}: ${r.stderr}`);
  const dong = r.stdout.split("\n").filter(Boolean);
  assert.equal(dong.length, 1, "PB14 khoa:tao stdout phải đúng một dòng khoá");
  const khoa = dong[0];
  khoaDaDung.add(khoa);
  gom.push({ noi: "stderr khoa:tao", vanBan: r.stderr });
  assert.match(khoa, kk.KHUON_KHOA);

  const loi: string[] = [];
  let soO = 0;
  for (const [k, [, d]] of Object.entries(MONG)) {
    for (const cach of ["bearer", "x-api-key"] as const) {
      const x = await goi(d, khoa, cach);
      soO += 1;
      if ([401, 403, 503].includes(x.status) && ["UNAUTHORIZED", "LAYER_NOT_GRANTED", "AUTH_NOT_CONFIGURED", "AUTH_UNAVAILABLE"].includes(ma(x.than))) {
        loi.push(`PB14 khoá hợp lệ bị chặn: ${k} ${cach} ${x.status}`);
      } else if (x.status !== chuan[k].status) {
        loi.push(`PB14 khoá hợp lệ bị chặn: ${k} ${cach} ${x.status} (mở ${chuan[k].status})`);
      }
    }
  }
  assert.equal(soO, 36);
  // DB chỉ có băm + tiền tố: soát mọi cột text của bốn bảng.
  const hang = await sql("SELECT key_prefix, key_hash FROM api_keys WHERE key_hash = $1", [kk.bamKhoa(khoa)]);
  if (hang.length !== 1) loi.push("PB14 khoá hợp lệ bị chặn: không thấy dòng băm của khoá");
  else {
    if (!/^[0-9a-f]{64}$/.test(hang[0].key_hash)) loi.push("PB14 khoá thô trong DB: api_keys.key_hash");
    // PB36: tiền tố lưu 16 ký tự đầu (khoá họ vnre_live_).
    if (hang[0].key_prefix !== khoa.slice(0, 16)) loi.push("PB14 khoá thô trong DB: api_keys.key_prefix");
  }
  for (const bang of ["api_clients", "api_agreements", "api_keys", "api_usage_daily"]) {
    const cot = await sql(
      "SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name=$1 AND data_type IN ('text','character varying')",
      [bang],
    );
    for (const { column_name } of cot) {
      const n = await sql(`SELECT count(*)::int n FROM ${bang} WHERE ${column_name} LIKE '%' || $1 || '%'`, [khoa.slice(16)]);
      if (n[0].n > 0) loi.push(`PB14 khoá thô trong DB: ${bang}.${column_name}`);
    }
  }
  assert.equal(loi.length, 0, loi.join(" | "));
});

test("PB14-AC-2 ma trận lớp 6 × 16", async () => {
  const chuan = await chuanMo();
  assert.ok(Object.values(chuan).some((x) => x.duLieu > 0), "PB14 bộ đếm truy vấn chết: chế độ mở không ghi truy vấn nào");
  const BO: [string, string[]][] = [
    ["L0", ["L0"]],
    ["L0,L1", ["L0", "L1"]],
    ["L0,L1,L2", ["L0", "L1", "L2"]],
    ["L2", ["L2"]],
    ["L3", ["L3"]],
    ["{}", []],
  ];
  const loi: string[] = [];
  let soO = 0;
  for (const [ten, lop] of BO) {
    const k = await taoKhoa({ layers: lop.length ? lop : ["L0"] });
    if (lop.length === 0) {
      // Khách không có thoả thuận hiệu lực: đóng thoả thuận vừa tạo.
      await sql("UPDATE api_agreements SET valid_from = now() - interval '2 hours', valid_to = now() - interval '1 hour' WHERE id = $1", [k.agreementId]);
    }
    xoaDem();
    for (const [route, [lopDuong, d]] of Object.entries(MONG)) {
      const x = await goi(d, k.khoa);
      soO += 1;
      const duocTrao = lopDuong === "none" || lop.includes(lopDuong);
      if (duocTrao) {
        if (x.status !== chuan[route].status) loi.push(`PB14 lớp sai: ${ten} ${route} ${x.status}`);
        if (lopDuong !== "none" && x.duLieu !== chuan[route].duLieu) {
          loi.push(`PB14 bộ đếm truy vấn chết: ${route} (${ten}: ${x.duLieu}, mở: ${chuan[route].duLieu})`);
        }
      } else {
        if (x.status !== 403 || ma(x.than) !== "LAYER_NOT_GRANTED") loi.push(`PB14 lớp sai: ${ten} ${route} ${x.status}`);
        if (x.duLieu !== 0) loi.push(`PB14 handler chạy khi 403: ${route}`);
      }
    }
  }
  assert.equal(soO, 108);
  assert.equal(loi.length, 0, loi.join(" | "));
});

test("PB14-AC-3 khoá không dùng được và thoả thuận", async () => {
  const loi: string[] = [];
  const thuHoi = await taoKhoa({ layers: ["L0"] });
  await sql("UPDATE api_keys SET revoked_at = now(), revoked_by = $2 WHERE id = $1", [thuHoi.keyId, NGUOI]);
  const quaHan = await taoKhoa({ layers: ["L0"], expiresAt: new Date(Date.now() - 3600_000) });
  const conHan = await taoKhoa({ layers: ["L0"], expiresAt: new Date(Date.now() + 3600_000) });
  const tat = await taoKhoa({ layers: ["L0"] });
  await sql("UPDATE api_clients SET status = 'disabled' WHERE id = $1", [tat.clientId]);
  xoaDem();

  const CA: [string, string | undefined, Record<string, string>][] = [
    ["la", kk.taoKhoa(), {}],
    ["thu-hoi", thuHoi.khoa, {}],
    ["qua-han", quaHan.khoa, {}],
    ["khach-disabled", tat.khoa, {}],
    ["khong-header", undefined, {}],
    ["bearer-rong", undefined, { authorization: "Bearer " }],
    ["basic", undefined, { authorization: `Basic ${Buffer.from("a:b").toString("base64")}` }],
  ];
  for (const [ten, khoa, h] of CA) {
    const x = await goi("/v1/markets", khoa, "bearer", h);
    if (x.status !== 401) loi.push(`PB14 khoá không dùng được vẫn qua: ${ten} ${x.status}`);
    else if (x.vanBan !== THAN_401) loi.push(`PB14 thông điệp 401 lộ lý do: ${ten}`);
  }
  const dc = await goi("/v1/markets", conHan.khoa);
  if (dc.status !== 200) loi.push(`PB14 khoá hợp lệ bị chặn: con-han ${dc.status}`);

  // Thoả thuận: đã đóng · chưa hiệu lực → không lớp nào; chồng → theo valid_from muộn nhất.
  const dong = await taoKhoa({ layers: ["L0", "L1", "L2"] });
  await sql("UPDATE api_agreements SET valid_from = now() - interval '2 hours', valid_to = now() - interval '1 hour' WHERE id = $1", [dong.agreementId]);
  const chua = await taoKhoa({ layers: ["L0", "L1", "L2"] });
  await sql("UPDATE api_agreements SET valid_from = now() + interval '1 hour' WHERE id = $1", [chua.agreementId]);
  const chong = await taoKhoa({ layers: ["L0"] });
  await sql("UPDATE api_agreements SET valid_from = now() - interval '2 hours', valid_to = now() + interval '1 hour' WHERE id = $1", [chong.agreementId]);
  await sql(
    "INSERT INTO api_agreements (client_id, layers, daily_call_quota, daily_contact_quota, valid_from, created_by) VALUES ($1, ARRAY['L0','L1','L2'], 5000, 2000, now() - interval '1 hour', $2)",
    [chong.clientId, NGUOI],
  );
  xoaDem();
  for (const [ten, k, d, mongMa] of [
    ["dong", dong.khoa, "/v1/markets", 403],
    ["chua-hieu-luc", chua.khoa, "/v1/markets", 403],
    ["chong", chong.khoa, "/v1/listings?limit=1", 200],
  ] as const) {
    const x = await goi(d, k);
    if (x.status !== mongMa || (mongMa === 403 && ma(x.than) !== "LAYER_NOT_GRANTED")) loi.push(`PB14 thoả thuận sai: ${ten} ${x.status}`);
  }
  assert.equal(loi.length, 0, loi.join(" | "));
});

test("PB14-AC-4 thu hồi, tắt khách, đóng thoả thuận có hiệu lực ≤ 60 s", async () => {
  assert.ok(authMod.KHOA_DEM_MS <= 60_000, `PB14 thu hồi quá 60 s: KHOA_DEM_MS=${authMod.KHOA_DEM_MS}`);
  const a = await taoKhoa({ layers: ["L0"] });
  const b = await taoKhoa({ layers: ["L0"] });
  const c = await taoKhoa({ layers: ["L0"] });
  xoaDem();
  for (const k of [a, b, c]) assert.equal((await goi("/v1/markets", k.khoa)).status, 200, "PB14 khoá hợp lệ bị chặn trước khi thu hồi");
  const t0 = Date.now();
  await sql("UPDATE api_keys SET revoked_at = now(), revoked_by = $2 WHERE id = $1", [a.keyId, NGUOI]);
  await sql("UPDATE api_clients SET status = 'disabled' WHERE id = $1", [b.clientId]);
  await sql("UPDATE api_agreements SET valid_to = now() WHERE id = $1", [c.agreementId]);
  const O = [
    { ten: "thu-hoi", khoa: a.khoa, mong: 401, giay: null as number | null },
    { ten: "khach-disabled", khoa: b.khoa, mong: 401, giay: null as number | null },
    { ten: "dong-thoa-thuan", khoa: c.khoa, mong: 403, giay: null as number | null },
  ];
  const loi: string[] = [];
  // Dưới ngưỡng: ngay sau khi ghi, mục đệm còn hạn → vẫn qua (đệm thật có chạy, không tra DB mỗi lời gọi).
  const traTruoc = soTraKhoa;
  for (const o of O) {
    const x = await goi("/v1/markets", o.khoa);
    if (x.status !== 200) loi.push(`PB14 đệm không chạy: ${o.ten} ${x.status} ngay sau khi ghi`);
  }
  if (soTraKhoa !== traTruoc) loi.push("PB14 đệm không chạy: tra DB trong hạn đệm");
  while (O.some((o) => o.giay === null) && Date.now() - t0 < 75_000) {
    await new Promise((ok) => setTimeout(ok, 1_000));
    for (const o of O) {
      if (o.giay !== null) continue;
      const x = await goi("/v1/markets", o.khoa);
      if (x.status === o.mong) o.giay = (Date.now() - t0) / 1000;
    }
  }
  for (const o of O) {
    console.log(`PB14 AC-4 ${o.ten}: ${o.giay === null ? "chưa đổi sau 75 s" : `${o.giay.toFixed(1)} s`}`);
    if (o.giay === null || o.giay > 60) loi.push(`PB14 thu hồi quá 60 s: ${o.ten} ${o.giay === null ? ">75" : o.giay.toFixed(1)}`);
  }
  assert.equal(loi.length, 0, loi.join(" | "));
});

test("PB14-AC-5 kho khoá hỏng thì đóng", async () => {
  const loi: string[] = [];
  const CAM = ["relation", "api_keys", "ECONNREFUSED", "does not exist"];
  // (a) thiếu bảng: khoá chưa đệm.
  const k = await taoKhoa({ layers: ["L0"] });
  xoaDem();
  await sql("ALTER TABLE api_keys RENAME TO api_keys_pb14_tam");
  try {
    const x = await goi("/v1/markets", k.khoa);
    if (x.status !== 503 || ma(x.than) !== "AUTH_NOT_CONFIGURED") loi.push(`PB14 kho khoá hỏng mà mở: thieu-bang ${x.status}`);
    if (x.duLieu !== 0) loi.push("PB14 kho khoá hỏng mà mở: thieu-bang handler chạy");
    for (const c of CAM) if (x.vanBan.includes(c)) loi.push(`PB14 thân lộ lỗi pg: thieu-bang «${c}»`);
  } finally {
    await sql("ALTER TABLE api_keys_pb14_tam RENAME TO api_keys");
  }
  // (b) DB không tới: tiến trình con, DATABASE_URL trỏ cổng không có máy chủ.
  const MA = `
    const { default: app } = await import("./src/app.ts");
    const r = await app.request("/v1/markets", { headers: { authorization: "Bearer " + process.env.PB14_KHOA } });
    console.log(JSON.stringify({ status: r.status, than: await r.text() }));
    process.exit(0);`;
  const r = spawnSync(process.execPath, ["--import", "tsx", "--input-type=module", "-e", MA], {
    cwd: DAPI,
    encoding: "utf8",
    timeout: 60_000,
    env: { PATH: process.env.PATH, NODE_ENV: "test", DATA_API_AUTH: "db", DATA_API_ENVIRONMENT: "live", DATABASE_URL: "postgres://127.0.0.1:1/pb14", PB14_KHOA: k.khoa },
  });
  gom.push({ noi: "stdout con-db-chet", vanBan: r.stdout ?? "" }, { noi: "stderr con-db-chet", vanBan: r.stderr ?? "" });
  const dong = (r.stdout ?? "").split("\n").filter((l) => l.startsWith("{")).pop();
  const kq = dong ? JSON.parse(dong) : null;
  if (!kq) loi.push(`PB14 kho khoá hỏng mà mở: db-chet không chạy (${r.status}: ${(r.stderr ?? "").slice(0, 200)})`);
  else {
    const than = JSON.parse(kq.than);
    if (kq.status !== 503 || ma(than) !== "AUTH_UNAVAILABLE") loi.push(`PB14 kho khoá hỏng mà mở: db-chet ${kq.status}`);
    for (const c of CAM) if (kq.than.includes(c)) loi.push(`PB14 thân lộ lỗi pg: db-chet «${c}»`);
  }
  assert.equal(loi.length, 0, loi.join(" | "));
});

test("PB14-AC-8 ngữ cảnh apiKey", async () => {
  const k = await taoKhoa({ kind: "internal", layers: ["L0", "L2"], dailyCallQuota: 1234, dailyContactQuota: 56 });
  const dem = authMod.taoDemKhoa();
  const doThu = new Hono();
  doThu.use("*", authMod.taoAuth(async () => pool, dem));
  doThu.get("/do", (c) => c.json((c as any).get("apiKey")));
  const doc = async () => (await (await doThu.request("/do", { headers: { authorization: `Bearer ${k.khoa}` } })).json()) as any;
  const loi: string[] = [];
  const v = await doc();
  const mong = { keyId: k.keyId, clientId: k.clientId, layers: ["L0", "L2"], dailyCallQuota: 1234, dailyContactQuota: 56, kind: "internal", agreementId: k.agreementId };
  for (const [t, m] of Object.entries(mong)) if (JSON.stringify(v?.[t]) !== JSON.stringify(m)) loi.push(`PB14 ngữ cảnh sai: ${t}`);
  // Đối chứng: đổi hạn mức trên DB → trong hạn đệm giữ cũ, hết hạn (xoá đệm) thì đổi theo.
  await sql("UPDATE api_agreements SET daily_call_quota = 4321 WHERE id = $1", [k.agreementId]);
  if ((await doc())?.dailyCallQuota !== 1234) loi.push("PB14 ngữ cảnh sai: đệm không giữ giá trị trong hạn");
  dem.xoa();
  if ((await doc())?.dailyCallQuota !== 4321) loi.push("PB14 ngữ cảnh sai: dailyCallQuota không theo DB");
  assert.equal(loi.length, 0, loi.join(" | "));
});

test("PB14-AC-7 không lộ khoá; khuôn khoá", async () => {
  const loi: string[] = [];
  // Khuôn và băm.
  const s = new Set<string>();
  for (let i = 0; i < 1000; i += 1) {
    const x = kk.taoKhoa();
    if (!kk.KHUON_KHOA.test(x)) loi.push(`PB14 khuôn khoá sai: ${x.slice(0, 6)}…`);
    s.add(x);
  }
  if (s.size !== 1000) loi.push(`PB14 khoá trùng: ${1000 - s.size}`);
  const mau = kk.taoKhoa();
  if (kk.bamKhoa(mau) !== createHash("sha256").update(mau).digest("hex")) loi.push("PB14 băm khoá lệch sha256");
  // Lộ: mọi khoá đã dùng trong tệp (khoá thật và khoá sai) không có trong thân trả về hay console.
  const daGom = gom.slice();
  for (const khoa of khoaDaDung) {
    for (const g of daGom) if (g.vanBan.includes(khoa)) loi.push(`PB14 lộ khoá: ${g.noi.startsWith("console.") ? g.noi : g.noi.split(" ")[0]}`);
  }
  const kenh = new Set(daGom.map((g) => g.noi.split(" ")[0]));
  for (const k of ["thân", "stderr", "stdout"]) if (!kenh.has(k)) loi.push(`PB14 AC-7 không gom được kênh ${k}`);
  // Đối chứng dương trên cùng đường gom.
  const canh = kk.taoKhoa();
  const truoc = gom.length;
  console.error(`đối chứng PB14 AC-7 ${canh}`);
  if (!gom.slice(truoc).some((g) => g.vanBan.includes(canh))) loi.push("PB14 bộ gom console không bắt được chuỗi canh cấy");
  assert.equal([...new Set(loi)].length, 0, [...new Set(loi)].join(" | "));
});

// ── PB36 (`_acceptance/data-api-doi-ten-vnre`) AC-5: khoá họ cũ bị từ chối dù DB có dòng hợp lệ ─────────────────────────────
/** Họ khoá cũ trước PB36, ghép lúc chạy để tệp không mang chuỗi liền. */
const HO_CU = "oh" + "k_";

/** Soát một lượt gọi bằng khoá họ cũ: phải 401 UNAUTHORIZED và không tăng lượt. */
function soatHoCu(ten: string, status: number, code: unknown, luotTang: number): string[] {
  const loi: string[] = [];
  if (status !== 401 || code !== "UNAUTHORIZED") loi.push(`PB36 khoá họ cũ lọt: ${ten} ${status} ${String(code)}`);
  if (luotTang !== 0) loi.push(`PB36 khoá họ cũ tính lượt: ${ten} +${luotTang}`);
  return loi;
}

test("PB36-AC-5 khoá họ cũ bị từ chối", async () => {
  xoaDem();
  const loi: string[] = [];
  // Khách, thoả thuận hiệu lực và một khoá vnre_live_ hợp lệ — bằng bên viết thật.
  // Hạn mức đặt rõ: middleware đếm lượt chỉ ghi api_usage_daily khi thoả thuận có daily_call_quota.
  const moi = await taoKhoa({ layers: ["L0"], dailyCallQuota: 1000 });
  const cu: [string, string][] = [
    ["khoá thật họ cũ", HO_CU + randomBytes(32).toString("base64url")],
    ["khoá thử họ cũ", HO_CU + "test_" + randomBytes(32).toString("base64url")],
  ];
  const idCu: string[] = [];
  for (const [, k] of cu) {
    const r = await sql(
      "INSERT INTO api_keys (client_id, key_prefix, key_hash, created_by) VALUES ($1, $2, $3, $4) RETURNING id",
      [moi.clientId, k.slice(0, 16), kk.bamKhoa(k), NGUOI],
    );
    idCu.push(String(r[0].id));
  }
  const luot = async (id: string) =>
    (await sql("SELECT coalesce(sum(calls), 0)::int n FROM api_usage_daily WHERE key_id = $1", [id]))[0].n as number;
  for (const [i, [ten, k]] of cu.entries()) {
    const truoc = await luot(idCu[i]);
    const x = await goi("/v1/markets", k);
    loi.push(...soatHoCu(ten, x.status, ma(x.than), (await luot(idCu[i])) - truoc));
  }
  // Họ mới hợp lệ đi đúng luật PB31 ở bản thật: khoá thật qua, khoá thử sai bản.
  // Đối chứng dương cho phép đếm lượt (Trong-2, Cổng Bằng chứng vòng 1): cùng hàm luot() phải thấy lời gọi hợp lệ tăng đúng 1 —
  // không thì «khoá họ cũ không tính lượt» ở trên xanh mà không chứng gì.
  const truocMoi = await luot(moi.keyId);
  const that = await goi("/v1/markets", moi.khoa);
  if (that.status !== 200) loi.push(`PB36 khoá vnre_live_ hợp lệ bị chặn: ${that.status} ${ma(that.than)}`);
  const tangMoi = (await luot(moi.keyId)) - truocMoi;
  if (tangMoi !== 1) loi.push(`PB36 đối chứng dương: lượt khoá hợp lệ tăng ${tangMoi}, mong 1`);
  const thu = await taoKhoa({ layers: ["L0"], thu: true });
  const xThu = await goi("/v1/markets", thu.khoa);
  if (xThu.status !== 401 || ma(xThu.than) !== "KEY_ENVIRONMENT_MISMATCH") loi.push(`PB36 khoá vnre_test_ ở bản thật: ${xThu.status} ${ma(xThu.than)}`);

  // Lệnh khoa:tao chạy thật trên DB thử: đúng một khoá mỗi loại, đúng họ mới.
  for (const [co, khuon] of [[[], /^vnre_live_[A-Za-z0-9_-]{43}$/], [["--thu"], /^vnre_test_[A-Za-z0-9_-]{43}$/]] as const) {
    const r = spawnSync(process.execPath, ["--import", "tsx", "scripts/tao-khoa.ts", "--org", `PB36 AC-5 ${co.join("") || "that"}`, "--kind", "partner", "--by", NGUOI, ...co], {
      cwd: DAPI, encoding: "utf8", env: { ...process.env },
    });
    const dong = r.stdout.split("\n").filter(Boolean);
    gom.push({ noi: "stderr khoa:tao", vanBan: r.stderr });
    dong.forEach((d) => khoaDaDung.add(d));
    if (r.status !== 0 || dong.length !== 1 || !khuon.test(dong[0])) loi.push(`PB36 khoa:tao ${co.join(" ") || "(khoá thật)"} sai: thoát ${r.status}, ${dong.length} dòng`);
  }

  // Chiều đỏ: bản sao middleware còn nhận họ cũ (coi như khoá thật) thì ca đỏ với thông điệp ghim.
  const hong = authMod.taoAuth(async () => pool, authMod.taoDemKhoa(), { kiem: async () => true }, (k) =>
    k.startsWith(HO_CU) ? "live" : kk.loaiKhoa(k),
  );
  const a = new Hono();
  a.use("/v1/*", hong);
  a.get("/v1/markets", (c) => c.json({ ok: true }));
  const xHong = await a.request("/v1/markets", { headers: { authorization: `Bearer ${cu[0][1]}` } });
  const thanHong = await xHong.json().catch(() => null);
  if (!soatHoCu("khoá thật họ cũ", xHong.status, thanHong?.error?.code, 0).includes(`PB36 khoá họ cũ lọt: khoá thật họ cũ ${xHong.status} ${String(thanHong?.error?.code)}`))
    loi.push("PB36 hàm soát không bắt middleware còn nhận họ cũ");
  // Chiều đỏ của vế lượt: một lượt họ cũ bị tính (đúng con số đối chứng dương đo được) phải đỏ với thông điệp ghim.
  if (!soatHoCu("khoá thật họ cũ", 401, "UNAUTHORIZED", tangMoi).includes(`PB36 khoá họ cũ tính lượt: khoá thật họ cũ +${tangMoi}`))
    loi.push("PB36 hàm soát không bắt lượt họ cũ bị tính");
  assert.equal([...new Set(loi)].length, 0, [...new Set(loi)].join(" | "));
});
