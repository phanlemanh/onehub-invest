/**
 * PB3 (data-api-dong-khi-thieu-khoa) → PB14 (data-api-kiem-khoa-khach-tu-db) — đóng mặc định theo môi trường.
 *
 * PB14 bỏ so chuỗi DATA_API_KEYS (khoá nằm ở api_keys) và thay vật kích hoạt của ba lời hứa PB3: «danh sách khoá rỗng» →
 * «cấu hình sai hay kho khoá vắng». Luật (design PB14 §2.6): môi trường mở = NODE_ENV development|test và không VERCEL.
 *  - DATA_API_KEYS còn đặt (khác rỗng) → cấu hình sai.
 *  - DATA_API_AUTH vắng → mở ở môi trường mở, nơi khác tra DB · `db` → tra DB · `off` → mở ở môi trường mở, nơi khác cấu hình
 *    sai · giá trị lạ → cấu hình sai.
 * Cấu hình sai: mọi đường dữ liệu 503 AUTH_NOT_CONFIGURED, /health 503 misconfigured, 0 truy vấn DB, index.ts không khởi động.
 *
 * Chạy trên DB thử có migration 141 (db/db-thu.sh oneinvest_suite_<bộ> --chay-trong …). Đường /v1 đọc từ bảng route của app.
 */
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import net from "node:net";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

const url = process.env.DATABASE_URL ?? "";
const tenDb = url.split("?")[0].split("/").pop() ?? "";
if (!tenDb.includes("_suite_")) {
  throw new Error(`PB14 từ chối chạy: DATABASE_URL phải trỏ DB thử oneinvest_suite_* (đang là «${tenDb || "trống"}»)`);
}

// ── Môi trường: gán từng ca, trả lại nguyên trạng cuối lượt ──────────────────────────────────────────────────────────
const KHOA_ENV = ["NODE_ENV", "VERCEL", "DATA_API_KEYS", "DATA_API_AUTH"] as const;
type EnvCa = Partial<Record<(typeof KHOA_ENV)[number], string>>;
const ENV_GOC: EnvCa = Object.fromEntries(KHOA_ENV.map((k) => [k, process.env[k]]));
function datEnv(e: EnvCa) {
  for (const k of KHOA_ENV) {
    const v = e[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
}
datEnv({ NODE_ENV: "test" });
// PB31: bản chạy tự khai — chế độ tra DB đòi DATA_API_ENVIRONMENT; các ca cũ chạy như bản thật.
process.env.DATA_API_ENVIRONMENT = "live";

const { pool } = await import("../src/db/client.js");
const { default: app } = await import("../src/app.js");
const authMod = await import("../src/middleware/auth.js");

// ── Bộ đếm truy vấn DB ────────────────────────────────────────────────────────────────────────────────────────────
let soTruyVan = 0;
const queryGoc = pool.query.bind(pool);
(pool as unknown as { query: (...a: unknown[]) => unknown }).query = (...a: unknown[]) => {
  soTruyVan += 1;
  return (queryGoc as (...b: unknown[]) => unknown)(...a);
};

// ── Chuỗi canh: dùng làm giá trị DATA_API_KEYS ở mọi ô «có» — không được lộ ra đâu ─────────────────────────────────────
const CANH = `CANH-KHOA-PB14-${randomUUID()}`;
const gom: { noi: string; vanBan: string }[] = [];
for (const ten of ["log", "info", "warn", "error", "debug"] as const) {
  const goc = console[ten].bind(console);
  console[ten] = (...a: unknown[]) => {
    gom.push({ noi: `console.${ten} trong tiến trình`, vanBan: a.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join(" ") });
    goc(...a);
  };
}

async function goi(duong: string, headers: Record<string, string> = {}) {
  const res = await app.request(duong, { headers });
  const vanBan = await res.text();
  gom.push({ noi: `thân ${duong}`, vanBan });
  let than: Record<string, unknown> | null = null;
  try {
    than = JSON.parse(vanBan) as Record<string, unknown>;
  } catch {
    than = null;
  }
  return { status: res.status, than };
}

const DUONG_V1 = [
  ...new Set(
    app.routes
      .filter((r) => r.method === "GET" && r.path.startsWith("/v1"))
      .map((r) => r.path.replace(/\/:[^/]+/g, "/mau")),
  ),
];

// ── Bảng viết trước: 4 × 2 × 4 × 2 = 64 ô ─────────────────────────────────────────────────────────────────────────────
type Lop = "mo" | "khoa" | "sai";
const NODE_ENV = [
  { ten: "development", v: "development" },
  { ten: "test", v: "test" },
  { ten: "production", v: "production" },
  { ten: "vắng", v: undefined },
] as const;
const VERCEL = [
  { ten: "VERCEL-vắng", v: undefined },
  { ten: "VERCEL=1", v: "1" },
] as const;
const AUTH = [
  { ten: "AUTH-vắng", v: undefined },
  { ten: "AUTH=db", v: "db" },
  { ten: "AUTH=off", v: "off" },
  { ten: "AUTH=lạ", v: "khong-biet" },
] as const;
const KEYS = [
  { ten: "KEYS-vắng", v: undefined },
  { ten: "KEYS=có", v: CANH },
] as const;

/** Kỳ vọng viết tay theo luật design §2.6 — KHÔNG gọi authMode() (đó là vật đang đo). */
function mong(ne: string | undefined, vercel: string | undefined, auth: string | undefined, keys: string | undefined): Lop {
  const moiTruongMo = (ne === "development" || ne === "test") && vercel === undefined;
  if (keys !== undefined) return "sai";
  if (auth === undefined) return moiTruongMo ? "mo" : "khoa";
  if (auth === "db") return "khoa";
  if (auth === "off") return moiTruongMo ? "mo" : "sai";
  return "sai";
}

const O: { ten: string; env: EnvCa; lop: Lop }[] = [];
for (const ne of NODE_ENV)
  for (const vc of VERCEL)
    for (const au of AUTH)
      for (const ke of KEYS)
        O.push({
          ten: `${ne.ten}/${vc.ten}/${au.ten}/${ke.ten}`,
          env: { NODE_ENV: ne.v, VERCEL: vc.v, DATA_API_AUTH: au.v, DATA_API_KEYS: ke.v },
          lop: mong(ne.v, vc.v, au.v, ke.v),
        });

function maLoi(than: Record<string, unknown> | null): unknown {
  return (than?.error as { code?: unknown } | undefined)?.code;
}

after(async () => {
  datEnv(ENV_GOC);
  await pool.end();
});

test("PB14-AC-6 ma trận môi trường 64 ô", async () => {
  assert.equal(O.length, 64);
  const dem = { mo: 0, khoa: 0, sai: 0 };
  for (const o of O) dem[o.lop] += 1;
  console.log(`PB14 AC-6: ${O.length} ô — mở ${dem.mo}, đòi khoá ${dem.khoa}, cấu hình sai ${dem.sai}; ${DUONG_V1.length} đường /v1`);
  assert.ok(dem.mo > 0 && dem.khoa > 0 && dem.sai > 0, "PB14 bảng viết trước thiếu một lớp");

  const loi: string[] = [];
  let soAssert = 0;
  for (const o of O) {
    datEnv(o.env);
    const truoc = soTruyVan;
    // Hàm thuần: cùng bảng kỳ vọng.
    const mode = authMod.authMode();
    const modeMong = o.lop === "mo" ? "open" : o.lop === "khoa" ? "db" : "misconfigured";
    if (mode !== modeMong) loi.push(`PB14 môi trường sai: ${o.ten} authMode=${mode}, mong ${modeMong}`);
    // Lời gọi thật, không khoá: một đường dữ liệu L0 và /health.
    const r = await goi("/v1/markets");
    const h = await goi("/health");
    soAssert += 1;
    if (o.lop === "mo") {
      if (r.status !== 200 || h.status !== 200) loi.push(`PB14 môi trường sai: ${o.ten} ${r.status}/${h.status}, mong mở 200/200`);
    } else if (o.lop === "khoa") {
      if (r.status !== 401 || maLoi(r.than) !== "UNAUTHORIZED" || h.status !== 200) {
        loi.push(`PB14 môi trường sai: ${o.ten} ${r.status}/${h.status}, mong 401 UNAUTHORIZED / health 200`);
      }
      if (soTruyVan !== truoc) loi.push(`PB14 môi trường sai: ${o.ten} không khoá mà truy vấn DB ${soTruyVan - truoc}`);
    } else {
      const msg = (r.than?.error as { message?: unknown } | undefined)?.message;
      if (r.status !== 503 || maLoi(r.than) !== "AUTH_NOT_CONFIGURED" || typeof msg !== "string" || !msg.includes("DATA_API_AUTH")) {
        loi.push(`PB14 môi trường sai: ${o.ten} ${r.status} ${String(maLoi(r.than))}, mong 503 AUTH_NOT_CONFIGURED gọi tên biến`);
      }
      if (h.status !== 503 || h.than?.status !== "misconfigured") loi.push(`PB14 môi trường sai: ${o.ten} /health ${h.status}, mong 503 misconfigured`);
      if (soTruyVan !== truoc) loi.push(`PB14 môi trường sai: ${o.ten} cấu hình sai mà truy vấn DB ${soTruyVan - truoc}`);
      // Giá trị biến khoá cũ dùng làm khoá: vẫn đóng (biến không còn tác dụng).
      if (o.env.DATA_API_KEYS !== undefined) {
        const b = await goi("/v1/markets", { authorization: `Bearer ${o.env.DATA_API_KEYS}` });
        if (b.status !== 503) loi.push(`PB14 môi trường sai: ${o.ten} Bearer ${b.status}`);
      }
      // Mọi đường /v1 đều đóng, kể cả khi gửi khoá.
      for (const d of DUONG_V1) {
        const x = await goi(d, { authorization: "Bearer vnre_live_khoa-gia-pb14" });
        if (x.status !== 503) loi.push(`PB14 môi trường sai: ${o.ten} ${d} trả ${x.status}, mong 503`);
      }
    }
    const doc = await goi("/openapi.json");
    if (doc.status !== 200) loi.push(`PB14 môi trường sai: ${o.ten} /openapi.json ${doc.status}`);
  }
  assert.equal(soAssert, 64);
  // Đối chứng: bộ đếm truy vấn còn sống — môi trường mở gọi /v1/markets phải truy vấn.
  datEnv({ NODE_ENV: "test" });
  const t = soTruyVan;
  await goi("/v1/markets");
  if (soTruyVan - t <= 0) loi.push("PB14 bộ đếm truy vấn chết");
  assert.equal(loi.length, 0, loi.join(" | "));
});

test("PB14-AC-6b NODE_ENV viết hoa hay có khoảng trắng không phải môi trường mở", async () => {
  const loi: string[] = [];
  for (const ne of ["Development", " development", "TEST"]) {
    datEnv({ NODE_ENV: ne });
    const r = await goi("/v1/markets");
    if (r.status !== 401) loi.push(`PB14 môi trường sai: NODE_ENV «${ne}» trả ${r.status}, mong 401 (đòi khoá)`);
    datEnv({ NODE_ENV: ne, DATA_API_AUTH: "off" });
    const r2 = await goi("/v1/markets");
    if (r2.status !== 503) loi.push(`PB14 môi trường sai: NODE_ENV «${ne}» + off trả ${r2.status}, mong 503`);
  }
  assert.equal(loi.length, 0, loi.join(" | "));
});

test("PB14-AC-6c đọc biến ở mỗi lời gọi", async () => {
  const buoc: [EnvCa, number][] = [
    [{ NODE_ENV: "production" }, 401],
    [{ NODE_ENV: "production", DATA_API_KEYS: "khoa-gia-pb14-ac6c" }, 503],
    [{ NODE_ENV: "production", DATA_API_AUTH: "off" }, 503],
    [{ NODE_ENV: "test", DATA_API_AUTH: "off" }, 200],
    [{ NODE_ENV: "production" }, 401],
  ];
  const loi: string[] = [];
  for (const [i, [env, m]] of buoc.entries()) {
    datEnv(env);
    const r = await goi("/v1/markets");
    if (r.status !== m) loi.push(`PB14 chốt biến lúc nạp: bước ${i + 1} trả ${r.status}, mong ${m}`);
  }
  assert.equal(loi.length, 0, loi.join(" | "));
});

// ── Khởi động src/index.ts ở sáu ô đại diện ───────────────────────────────────────────────────────────────────────────
const DAPI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const conSong = new Set<ChildProcess>();
after(() => {
  for (const con of conSong) con.kill("SIGKILL");
});

function congTrong(): Promise<number> {
  return new Promise((ok, loi) => {
    const s = net.createServer();
    s.on("error", loi);
    s.listen(0, "127.0.0.1", () => {
      const port = (s.address() as net.AddressInfo).port;
      s.close(() => ok(port));
    });
  });
}

function khoiDong(ten: string, envCa: EnvCa & { LISTING_KEY_SECRET?: string }, port: number, dbUrl = process.env.DATABASE_URL) {
  const env: NodeJS.ProcessEnv = { PATH: process.env.PATH, DATABASE_URL: dbUrl, PORT: String(port), DATA_API_ENVIRONMENT: "live" }; // PB31
  for (const [k, v] of Object.entries(envCa)) if (v !== undefined) env[k] = v;
  const con = spawn(process.execPath, ["--import", "tsx", "src/index.ts"], { cwd: DAPI, env, stdio: ["ignore", "pipe", "pipe"] });
  conSong.add(con);
  let out = "";
  let err = "";
  con.stdout?.on("data", (d) => (out += String(d)));
  con.stderr?.on("data", (d) => (err += String(d)));
  const thoat = new Promise<number | null>((ok) =>
    con.on("exit", (code) => {
      conSong.delete(con);
      ok(code);
    }),
  );
  const ghiLai = () => {
    gom.push({ noi: `stdout ${ten}`, vanBan: out }, { noi: `stderr ${ten}`, vanBan: err });
  };
  return { con, thoat, err: () => err, ghiLai };
}

const cho = (ms: number) => new Promise<"het-gio">((ok) => setTimeout(() => ok("het-gio"), ms));
function congMo(port: number): Promise<boolean> {
  return new Promise((ok) => {
    const s = net.connect(port, "127.0.0.1");
    s.on("connect", () => {
      s.destroy();
      ok(true);
    });
    s.on("error", () => ok(false));
  });
}
async function healthTrong(port: number, ms = 15_000): Promise<number | null> {
  const han = Date.now() + ms;
  while (Date.now() < han) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/health`);
      if (r.status === 200) return 200;
    } catch {
      // chưa lắng nghe — thử lại
    }
    await cho(200);
  }
  return null;
}

test("PB14-AC-6d index.ts: cấu hình sai và kho khoá vắng không khởi động", async () => {
  const LKS = "khoa-thu-pb14-KHONG-DUNG-THAT";
  // DB rỗng cùng cụm, không có api_keys: ô «chế độ DB trên DB thiếu bảng khoá».
  const dbTrong = `${tenDb}_pb14_trong`;
  await queryGoc(`DROP DATABASE IF EXISTS ${dbTrong}`);
  await queryGoc(`CREATE DATABASE ${dbTrong}`);
  const urlTrong = url.replace(/\/[^/?]+(\?|$)/, `/${dbTrong}$1`);
  const loi: string[] = [];
  try {
    const caDung: { ten: string; env: EnvCa & { LISTING_KEY_SECRET?: string }; db?: string; thongDiep: string }[] = [
      { ten: "production/AUTH=off", env: { NODE_ENV: "production", DATA_API_AUTH: "off", LISTING_KEY_SECRET: LKS }, thongDiep: authMod.MISCONFIGURED_MESSAGE },
      { ten: "test/AUTH=lạ", env: { NODE_ENV: "test", DATA_API_AUTH: "khong-biet" }, thongDiep: authMod.MISCONFIGURED_MESSAGE },
      { ten: "production/KEYS=có", env: { NODE_ENV: "production", DATA_API_KEYS: CANH, LISTING_KEY_SECRET: LKS }, thongDiep: authMod.MISCONFIGURED_MESSAGE },
      { ten: "production/DB thiếu api_keys", env: { NODE_ENV: "production", LISTING_KEY_SECRET: LKS }, db: urlTrong, thongDiep: authMod.KEY_STORE_MISSING_MESSAGE },
    ];
    for (const ca of caDung) {
      const port = await congTrong();
      const p = khoiDong(ca.ten, ca.env, port, ca.db);
      const kq = await Promise.race([p.thoat, cho(15_000)]);
      if (kq === "het-gio") {
        loi.push(`PB14 môi trường sai: khởi động ${ca.ten} không thoát trong 15 giây`);
        if (await congMo(port)) loi.push(`PB14 môi trường sai: khởi động ${ca.ten} đang nhận kết nối`);
        p.con.kill("SIGKILL");
        await p.thoat;
      } else {
        if (kq === 0 || kq === null) loi.push(`PB14 môi trường sai: khởi động ${ca.ten} thoát mã ${String(kq)}, mong khác 0`);
        if (!p.err().includes(ca.thongDiep)) loi.push(`PB14 môi trường sai: khởi động ${ca.ten} stderr thiếu thông điệp ghim`);
        if (await congMo(port)) loi.push(`PB14 môi trường sai: khởi động ${ca.ten} cổng vẫn nhận kết nối`);
      }
      p.ghiLai();
    }
    // Đối chứng: hai ô khởi động được.
    const caSong: { ten: string; env: EnvCa & { LISTING_KEY_SECRET?: string } }[] = [
      { ten: "production/AUTH-vắng (tra DB, có api_keys)", env: { NODE_ENV: "production", LISTING_KEY_SECRET: LKS } },
      { ten: "development/AUTH-vắng (mở)", env: { NODE_ENV: "development" } },
    ];
    for (const ca of caSong) {
      const port = await congTrong();
      const p = khoiDong(ca.ten, ca.env, port);
      const ma = await healthTrong(port);
      if (ma !== 200) loi.push(`PB14 môi trường sai: khởi động ${ca.ten} không trả /health 200 (stderr: ${p.err().slice(0, 200)})`);
      p.con.kill("SIGTERM");
      await Promise.race([p.thoat, cho(5_000)]);
      p.ghiLai();
    }
  } finally {
    await queryGoc(`DROP DATABASE IF EXISTS ${dbTrong} WITH (FORCE)`);
  }
  assert.equal(loi.length, 0, loi.join(" | "));
});

test("PB14-AC-7 không lộ giá trị DATA_API_KEYS", async () => {
  const daGom = gom.slice();
  const lo = daGom.filter((g) => g.vanBan.includes(CANH)).map((g) => g.noi);
  const kenh = new Set(daGom.map((g) => g.noi.split(" ")[0]));
  assert.equal(lo.length, 0, `PB14 lộ khoá: ${[...new Set(lo)].join(", ")}`);
  for (const k of ["thân", "stdout", "stderr"]) assert.ok(kenh.has(k), `PB14 AC-7 không gom được kênh ${k}`);
  // Đối chứng dương trên cùng đường gom.
  const truoc = gom.length;
  console.error(`đối chứng PB14 AC-7 ${CANH}`);
  assert.ok(gom.slice(truoc).some((g) => g.vanBan.includes(CANH)), "PB14 bộ gom console không bắt được chuỗi canh cấy");
});
