/**
 * PB31 (`_acceptance/data-api-khoa-thu-du-lieu-mau`, E1–E8): khoá thử trên bản mẫu, khoá thật trên bản thật.
 *
 * Hai DB trên cùng cụm của lượt:
 * - DB lượt (`DATABASE_URL`, dựng từ migration) đóng vai DB thật — không có bảng dấu `data_api_dataset`;
 * - DB mẫu `<DB lượt>_mau`, dựng trong test bằng CHÍNH `db/schema.sql` rồi `seed.sql` đọc từ đĩa — có dòng dấu `test`.
 * Các route đọc pool mặc định của `src/db/client.ts`, nên mỗi lượt gọi trên một DB chạy trong một tiến trình con
 * (`test/pb31-con.ts`): con nhận danh sách lời gọi, trả mã, thân, số câu tra khoá và số câu qua pool của từng lời gọi.
 *
 * Mỗi ca dựng hàm `kiem…` trả danh sách lỗi; chiều xanh đòi danh sách rỗng, chiều đỏ chạy CÙNG hàm trên bản hỏng (biến `pha` của
 * tiến trình con) và đòi đúng thông điệp ghim «PB31 …». Test từ chối DB không mang `_suite_` (không chạm DB máy thu).
 */
import assert from "node:assert/strict";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";
import { Hono } from "hono";
import pg from "pg";

const DAPI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const URL_LUOT = process.env.DATABASE_URL ?? "";
if (!/_suite_/.test(URL_LUOT)) throw new Error("PB31 khoa-thu.test.ts chỉ chạy trên DB lượt (tên mang _suite_)");
const TEN_LUOT = new URL(URL_LUOT).pathname.slice(1);
const TEN_MAU = `${TEN_LUOT}_mau`;
if (!/^[a-z0-9_]+$/.test(TEN_MAU)) throw new Error("PB31 tên DB lượt lạ");
const URL_MAU = URL_LUOT.replace(/\/[^/?]+(\?|$)/, `/${TEN_MAU}$1`);

process.env.NODE_ENV = "test";
const kk = await import("../src/lib/khoa-khach.js");
const authMod = await import("../src/middleware/auth.js");

const luot = new pg.Client({ connectionString: URL_LUOT });
let mau: pg.Client;
const NGUOI = "pb31-test@local.test";
const LOP = ["L0", "L1", "L2", "L3"];

before(async () => {
  await luot.connect();
  await luot.query(`DROP DATABASE IF EXISTS ${TEN_MAU} WITH (FORCE)`);
  await luot.query(`CREATE DATABASE ${TEN_MAU}`);
  mau = new pg.Client({ connectionString: URL_MAU });
  await mau.connect();
  // Đúng hai tệp người dùng repo public chạy — đọc từ đĩa, không chép câu SQL.
  await mau.query(readFileSync(path.join(DAPI, "db/schema.sql"), "utf8"));
  await mau.query(readFileSync(path.join(DAPI, "seed.sql"), "utf8"));
});
after(async () => {
  for (const c of conSong) c.kill("SIGKILL");
  await mau?.end().catch(() => {});
  await luot.query(`DROP DATABASE IF EXISTS ${TEN_MAU} WITH (FORCE)`).catch(() => {});
  await luot.end();
});

type Db = "luot" | "mau";
const ketNoi = (db: Db) => (db === "luot" ? luot : mau);
const urlCua = (db: Db) => (db === "luot" ? URL_LUOT : URL_MAU);

async function taoKhoa(db: Db, thu: boolean, o: { dailyCallQuota?: number; dailyContactQuota?: number } = {}) {
  const orgName = `PB31 ${randomUUID().slice(0, 8)}`;
  return kk.taoKhachVaKhoa(ketNoi(db), { orgName, kind: "partner", createdBy: NGUOI, layers: LOP, thu, ...o });
}
async function luotCuaKhach(db: Db, clientId: string): Promise<{ dong: number; calls: number }> {
  const r = await ketNoi(db).query(
    `SELECT count(*)::int AS dong, coalesce(sum(u.calls), 0)::int AS calls
       FROM api_usage_daily u JOIN api_keys k ON k.id = u.key_id WHERE k.client_id = $1`,
    [clientId],
  );
  return { dong: r.rows[0].dong, calls: r.rows[0].calls };
}

// ── Tiến trình con ──────────────────────────────────────────────────────────────────────────────────────────────────
type Goi = { p: string; h?: Record<string, string>; hong?: boolean };
type Kq = { status: number; than: any; traKhoa: number; soCau: number };
const bearer = (k: string) => ({ authorization: `Bearer ${k}` });

function chayCon(db: Db, ban: "test" | "live", goi: Goi[], pha: string | null = null): Kq[] {
  const r = spawnSync(process.execPath, ["--import", "tsx", "test/pb31-con.ts"], {
    cwd: DAPI,
    encoding: "utf8",
    timeout: 90_000,
    env: {
      PATH: process.env.PATH,
      NODE_ENV: "test",
      DATA_API_AUTH: "db",
      DATA_API_ENVIRONMENT: ban,
      DATABASE_URL: urlCua(db),
      PB31_CA: JSON.stringify({ goi, pha }),
    },
  });
  const dong = (r.stdout ?? "").split("\n").find((l) => l.startsWith("KQ "));
  if (!dong) throw new Error(`PB31 tiến trình con không trả kết quả (mã ${r.status}): ${(r.stderr ?? "").slice(-600)}`);
  return JSON.parse(dong.slice(3)) as Kq[];
}
const ma = (k: Kq) => k.than?.error?.code;

// ── Khởi động bản Node (src/index.ts) ──────────────────────────────────────────────────────────────────────────────
const conSong = new Set<ChildProcess>();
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
const cho = (ms: number) => new Promise<"het-gio">((ok) => setTimeout(() => ok("het-gio"), ms));
function khoiDong(env: Record<string, string | undefined>, port: number) {
  const e: NodeJS.ProcessEnv = { PATH: process.env.PATH, PORT: String(port), NODE_ENV: "test", DATA_API_AUTH: "db" };
  for (const [k, v] of Object.entries(env)) if (v !== undefined) e[k] = v;
  const con = spawn(process.execPath, ["--import", "tsx", "src/index.ts"], { cwd: DAPI, env: e, stdio: ["ignore", "pipe", "pipe"] });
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
  return { con, thoat, out: () => out, err: () => err };
}
/** Bản Node phải thoát mã khác 0 trong `ms` và không bao giờ in «Listening». */
async function khongKhoiDong(ten: string, env: Record<string, string | undefined>, ms: number, thongDiep: string): Promise<string[]> {
  const p = khoiDong(env, await congTrong());
  const kq = await Promise.race([p.thoat, cho(ms)]);
  const loi: string[] = [];
  if (kq === "het-gio") {
    loi.push(`PB31 ${ten}: bản Node không thoát trong ${ms / 1000} s`);
    p.con.kill("SIGKILL");
    await p.thoat;
  } else if (kq === 0 || kq === null) loi.push(`PB31 ${ten}: bản Node thoát mã ${String(kq)}, mong khác 0`);
  if (p.out().includes("Listening")) loi.push(`PB31 ${ten}: bản Node in Listening`);
  if (!p.err().includes(thongDiep)) loi.push(`PB31 ${ten}: stderr thiếu thông điệp ghim (${p.err().slice(0, 200)})`);
  return loi;
}
/** Đối chứng dương: bản Node lên và /health 200. */
async function coKhoiDong(ten: string, env: Record<string, string | undefined>): Promise<string[]> {
  const port = await congTrong();
  const p = khoiDong(env, port);
  const han = Date.now() + 20_000;
  let ok = false;
  while (Date.now() < han && !ok) {
    try {
      ok = (await fetch(`http://127.0.0.1:${port}/health`)).status === 200;
    } catch {
      // chưa nghe cổng
    }
    if (!ok) await cho(200);
  }
  p.con.kill("SIGTERM");
  await Promise.race([p.thoat, cho(5_000)]);
  return ok ? [] : [`PB31 ${ten}: bản Node đúng cặp không lên (${p.err().slice(0, 200)})`];
}

// ── AC-1 ────────────────────────────────────────────────────────────────────────────────────────────────────────────
test("PB31-AC-1 khoá thử gọi bản mẫu", async () => {
  const k = await taoKhoa("mau", true);
  assert.match(k.khoa, kk.KHUON_KHOA_THU);
  const maThiTruong = (await mau.query("SELECT id FROM areas WHERE region_type = 'market' AND country_code = 'vn' ORDER BY id")).rows.map((r) => String(r.id));
  assert.ok(maThiTruong.length > 0, "PB31 seed.sql không có thị trường nào để so");
  const goi = [{ p: "/v1/markets", h: bearer(k.khoa) }, { p: "/v1/listings", h: bearer(k.khoa) }];

  const kiem = (kq: Kq[]): string[] => {
    const loi: string[] = [];
    if (kq[0].status !== 200) loi.push(`PB31 khoá thử bị chặn ở bản mẫu: ${kq[0].status}`);
    if (kq[1].status !== 200) loi.push(`PB31 khoá thử bị chặn ở bản mẫu: /v1/listings ${kq[1].status}`);
    if (kq[0].status === 200) {
      const tra = new Set((kq[0].than?.data ?? []).map((m: { id: string }) => String(m.id)));
      for (const id of maThiTruong) if (!tra.has(id)) loi.push(`PB31 /v1/markets thiếu thị trường của seed: ${id}`);
    }
    if (kq.reduce((s, x) => s + x.traKhoa, 0) < 1) loi.push("PB31 bộ đếm câu tra khoá không đếm được");
    return loi;
  };
  const kq = chayCon("mau", "test", goi);
  assert.deepEqual(kiem(kq), []);
  assert.deepEqual(await luotCuaKhach("mau", k.clientId), { dong: 1, calls: 2 });

  // Chiều đỏ: bản auth so tiền tố ngược.
  const k2 = await taoKhoa("mau", true);
  const do_ = chayCon("mau", "test", [{ p: "/v1/markets", h: bearer(k2.khoa) }, { p: "/v1/listings", h: bearer(k2.khoa) }], "tien-to-nguoc");
  assert.ok(kiem(do_).includes("PB31 khoá thử bị chặn ở bản mẫu: 401"), kiem(do_).join(" | "));
});

// ── AC-2, AC-3 ──────────────────────────────────────────────────────────────────────────────────────────────────────
test("PB31-AC-2 khoá thật gọi bản mẫu", async () => {
  const k = await taoKhoa("mau", false);
  assert.match(k.khoa, kk.KHUON_KHOA_THAT);
  const kiem = (kq: Kq[]): string[] => {
    const loi: string[] = [];
    for (const [i, x] of kq.entries()) {
      if (x.status !== 401 || ma(x) !== "KEY_ENVIRONMENT_MISMATCH") loi.push(`PB31 khoá thật lọt bản mẫu: ${x.status}${i ? " (X-API-Key)" : ""}`);
    }
    const tra = kq.reduce((s, x) => s + x.traKhoa, 0);
    if (tra !== 0) loi.push(`PB31 khoá thật bản mẫu vẫn tra khoá ${tra} lần`);
    return loi;
  };
  const kq = chayCon("mau", "test", [{ p: "/v1/markets", h: bearer(k.khoa) }, { p: "/v1/markets", h: { "x-api-key": k.khoa } }]);
  assert.deepEqual(kiem(kq), []);
  assert.equal((await luotCuaKhach("mau", k.clientId)).dong, 0, "PB31 khoá thật bản mẫu vẫn ghi lượt");

  // Đối chứng dương: khoá thật khác trên DB lượt, bản thật → 200, bộ đếm tra khoá ≥ 1.
  const kt = await taoKhoa("luot", false);
  const duong = chayCon("luot", "live", [{ p: "/v1/markets", h: bearer(kt.khoa) }]);
  assert.equal(duong[0].status, 200, "PB31 khoá thật × bản thật không 200");
  assert.ok(duong[0].traKhoa >= 1, "PB31 bộ đếm câu tra khoá không đếm được");

  // Chiều đỏ: hàm kiểm tiền tố trả luôn khớp.
  const do_ = chayCon("mau", "test", [{ p: "/v1/markets", h: bearer(k.khoa) }, { p: "/v1/markets", h: { "x-api-key": k.khoa } }], "tien-to-khop");
  assert.ok(kiem(do_).includes("PB31 khoá thật lọt bản mẫu: 200"), kiem(do_).join(" | "));
});

test("PB31-AC-3 khoá thử gọi bản thật", async () => {
  const k = await taoKhoa("luot", true);
  const kiem = (kq: Kq[]): string[] => {
    const loi: string[] = [];
    for (const x of kq) {
      if (x.status !== 401 || ma(x) !== "KEY_ENVIRONMENT_MISMATCH") loi.push(`PB31 khoá thử lọt bản thật: ${x.status}`);
      else if (!String(x.than?.error?.message).includes("test key")) loi.push("PB31 lời KEY_ENVIRONMENT_MISMATCH không nói «test key»");
    }
    const tra = kq.reduce((s, x) => s + x.traKhoa, 0);
    if (tra !== 0) loi.push(`PB31 khoá thử bản thật vẫn tra khoá ${tra} lần`);
    return loi;
  };
  const goi = [{ p: "/v1/markets", h: bearer(k.khoa) }, { p: "/v1/me", h: bearer(k.khoa) }];
  assert.deepEqual(kiem(chayCon("luot", "live", goi)), []);
  assert.equal((await luotCuaKhach("luot", k.clientId)).dong, 0, "PB31 khoá thử bản thật vẫn ghi lượt");

  const kt = await taoKhoa("luot", false);
  const duong = chayCon("luot", "live", [{ p: "/v1/markets", h: bearer(kt.khoa) }]);
  assert.equal(duong[0].status, 200, "PB31 khoá thật × bản thật không 200");
  assert.ok(duong[0].traKhoa >= 1, "PB31 bộ đếm câu tra khoá không đếm được");

  const do_ = chayCon("luot", "live", [{ p: "/v1/markets", h: bearer(k.khoa) }], "tien-to-khop");
  assert.ok(kiem(do_).includes("PB31 khoá thử lọt bản thật: 200"), kiem(do_).join(" | "));
});

// ── AC-4 ────────────────────────────────────────────────────────────────────────────────────────────────────────────
test("PB31-AC-4 chuỗi không họ vnre_", () => {
  const kiem = (ten: string, kq: Kq[]): string[] =>
    kq.filter((x) => x.status !== 401 || ma(x) !== "UNAUTHORIZED").map((x) => `PB31 chuỗi lạ thành sai loại: ${ma(x) ?? x.status} (${ten})`);
  // PB36: chuỗi gần giống họ mới và khoá họ cũ trước PB36 (ghép lúc chạy) cũng là chuỗi lạ — 401 UNAUTHORIZED, không đọc DB.
  const hoCu = "oh" + "k_";
  const goi = [
    { p: "/v1/markets", h: bearer("abc") },
    { p: "/v1/markets", h: { "x-api-key": "abc" } },
    { p: "/v1/markets", h: bearer("vnre_") },
    { p: "/v1/markets", h: bearer("VNRE_LIVE_" + "A".repeat(43)) },
    { p: "/v1/markets", h: bearer(hoCu + "test_" + "A".repeat(43)) },
    { p: "/v1/markets", h: bearer(hoCu + "A".repeat(43)) },
  ];
  assert.deepEqual([...kiem("live", chayCon("luot", "live", goi)), ...kiem("test", chayCon("mau", "test", goi))], []);
  // Đối chứng: chuỗi mang họ thử mà sai khuôn vẫn qua tra DB rồi 401 ở bản mẫu, sai loại ở bản thật.
  const thuLa = chayCon("mau", "test", [{ p: "/v1/markets", h: bearer("vnre_test_abc") }]);
  assert.deepEqual([thuLa[0].status, ma(thuLa[0])], [401, "UNAUTHORIZED"]);
  const thuLaThat = chayCon("luot", "live", [{ p: "/v1/markets", h: bearer("vnre_test_abc") }]);
  assert.deepEqual([thuLaThat[0].status, ma(thuLaThat[0])], [401, "KEY_ENVIRONMENT_MISMATCH"]);

  const do_ = kiem("test", chayCon("mau", "test", goi.slice(0, 1), "chuoi-la-that"));
  assert.ok(do_.some((l) => l.startsWith("PB31 chuỗi lạ thành sai loại: KEY_ENVIRONMENT_MISMATCH")), do_.join(" | "));
});

// ── AC-5 ────────────────────────────────────────────────────────────────────────────────────────────────────────────
test("PB31-AC-5 bản không khai loại thì đóng", async () => {
  const goc = { NODE_ENV: process.env.NODE_ENV, DATA_API_AUTH: process.env.DATA_API_AUTH, DATA_API_ENVIRONMENT: process.env.DATA_API_ENVIRONMENT };
  const datEnv = (e: Record<string, string | undefined>) => {
    for (const [k, v] of Object.entries(e)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  };
  const { taoApp } = await import("../src/app.js");
  const { SOURCE_HIDDEN } = await import("../src/contract/vocab.generated.js");
  const { pool } = await import("../src/db/client.js");
  const app = taoApp(SOURCE_HIDDEN);
  // Bản hỏng: authMode bỏ vế DATA_API_ENVIRONMENT — biến sai bị coi như «live» khi auth chạy.
  const { marketsRoute } = await import("../src/routes/markets.js");
  const appHong = new Hono();
  appHong.use("*", async (c, next) => {
    const g = process.env.DATA_API_ENVIRONMENT;
    if (authMod.moiTruongBan() === null) process.env.DATA_API_ENVIRONMENT = "live";
    try {
      return await authMod.auth(c as unknown as Parameters<typeof authMod.auth>[0], next);
    } finally {
      if (g === undefined) delete process.env.DATA_API_ENVIRONMENT;
      else process.env.DATA_API_ENVIRONMENT = g;
    }
  });
  appHong.get("/health", (c) => c.json({ status: "ok" }));
  appHong.get("/openapi.json", (c) => c.json({}));
  appHong.route("/v1/markets", marketsRoute);

  const BIEN: [string, string | undefined][] = [["vang", undefined], ["rong", ""], ["prod", "prod"], ["TEST", "TEST"]];
  const DUONG = ["/v1/markets", "/health", "/openapi.json"];
  async function maTran(a: Hono): Promise<{ loi: string[]; o: number }> {
    const loi: string[] = [];
    let o = 0;
    for (const [ten, v] of BIEN) {
      datEnv({ NODE_ENV: "test", DATA_API_AUTH: "db", DATA_API_ENVIRONMENT: v });
      for (const d of DUONG) {
        o += 1;
        const r = await a.request(d);
        const than = (await r.json().catch(() => null)) as any;
        const moTa = ten === "vang" ? "vắng" : "sai";
        if (d === "/openapi.json") {
          if (r.status !== 200) loi.push(`PB31 /openapi.json đóng khi biến ${moTa}: ${ten} ${r.status}`);
          continue;
        }
        const dong = r.status === 503 && than?.error?.code === "AUTH_NOT_CONFIGURED" && (d !== "/health" || than?.status === "misconfigured");
        if (!dong) {
          loi.push(`PB31 biến môi trường ${moTa} mà không đóng: ${ten} × ${d}`);
          continue;
        }
        const msg = String(than.error.message);
        if (!msg.includes("DATA_API_ENVIRONMENT")) loi.push(`PB31 lời lỗi không gọi tên biến: ${ten} × ${d}`);
        if (v && msg.includes(v)) loi.push(`PB31 lời lỗi in giá trị đặt: ${ten} × ${d}`);
      }
    }
    return { loi, o };
  }
  try {
    const xanh = await maTran(app);
    assert.equal(xanh.o, 12, "PB31 ma trận biến × đường phải đúng 12 ô");
    assert.deepEqual(xanh.loi, []);
    // Đối chứng dương: test và live không đóng vì cấu hình.
    for (const v of ["test", "live"]) {
      datEnv({ NODE_ENV: "test", DATA_API_AUTH: "db", DATA_API_ENVIRONMENT: v });
      const r = await app.request("/v1/markets");
      const than = (await r.json()) as any;
      assert.notEqual(than?.error?.code, "AUTH_NOT_CONFIGURED", `PB31 ${v} bị coi là cấu hình sai`);
    }
    // Chế độ mở không đòi biến.
    datEnv({ NODE_ENV: "test", DATA_API_AUTH: undefined, DATA_API_ENVIRONMENT: undefined });
    assert.equal((await app.request("/v1/markets")).status, 200, "PB31 chế độ mở đòi DATA_API_ENVIRONMENT");
    // Chiều đỏ.
    const do_ = await maTran(appHong);
    assert.ok(do_.loi.includes("PB31 biến môi trường vắng mà không đóng: vang × /v1/markets"), do_.loi.join(" | "));
  } finally {
    datEnv(goc);
    await pool.end();
  }
  // Bản Node với biến vắng không khởi động.
  const loi = await khongKhoiDong("biến vắng", { DATABASE_URL: URL_LUOT }, 10_000, authMod.MISCONFIGURED_MESSAGE);
  assert.deepEqual(loi, []);
});

// ── AC-6 ────────────────────────────────────────────────────────────────────────────────────────────────────────────
test("PB31-AC-6 bản trỏ nhầm DB", async () => {
  const loi = [] as string[];
  const kThuLuot = await taoKhoa("luot", true);
  const kThatMau = await taoKhoa("mau", false);
  const kiemLech = (ten: string, kq: Kq[]) => {
    for (const x of kq) {
      if (x.status !== 503 || ma(x) !== "DATASET_MISMATCH") loi.push(`PB31 bản thật đọc DB mẫu: ${x.status} (${ten})`);
      if (x.than && "data" in x.than) loi.push(`PB31 ${ten}: thân lệch DB vẫn có data`);
    }
  };
  // (a) bản mẫu × DB lượt; (b) bản thật × DB mẫu.
  kiemLech("a", chayCon("luot", "test", [{ p: "/v1/markets", h: bearer(kThuLuot.khoa) }]));
  kiemLech("b", chayCon("mau", "live", [{ p: "/v1/markets", h: bearer(kThatMau.khoa) }]));
  assert.deepEqual(loi, []);

  // Đối chứng dương: thử × mẫu, thật × lượt → 200.
  const kThuMau = await taoKhoa("mau", true);
  const kThatLuot = await taoKhoa("luot", false);
  assert.equal(chayCon("mau", "test", [{ p: "/v1/markets", h: bearer(kThuMau.khoa) }])[0].status, 200);
  assert.equal(chayCon("luot", "live", [{ p: "/v1/markets", h: bearer(kThatLuot.khoa) }])[0].status, 200);

  // Chiều đỏ: hàm kiểm dấu trả luôn khớp → (b) 200.
  // (assert.deepEqual thu hẹp kiểu `loi` thành mảng rỗng — đọc lại qua biến khác.)
  const loiDo: string[] = loi;
  loiDo.length = 0;
  kiemLech("b", chayCon("mau", "live", [{ p: "/v1/markets", h: bearer(kThatMau.khoa) }], "dau-khop"));
  assert.ok(loiDo.includes("PB31 bản thật đọc DB mẫu: 200 (b)"), loiDo.join(" | "));

  // (c) pool hỏng ở mọi câu → 503 AUTH_UNAVAILABLE; lời gọi kế với pool lành → 200 (không đệm lỗi).
  const c = chayCon("mau", "test", [{ p: "/v1/markets", h: bearer(kThuMau.khoa), hong: true }, { p: "/v1/markets", h: bearer(kThuMau.khoa) }]);
  assert.deepEqual([c[0].status, ma(c[0]), c[1].status], [503, "AUTH_UNAVAILABLE", 200], "PB31 DB lỗi không đóng hay đệm lỗi");

  // (d) cùng pool hỏng: ba ô × hai bản không đọc DB.
  const caD = (ban: "test" | "live"): Goi[] => [
    { p: "/v1/markets", hong: true },
    { p: "/v1/markets", h: bearer("abc"), hong: true },
    { p: "/v1/markets", h: bearer(kk.taoKhoa(ban === "live")), hong: true },
  ];
  const MONG_D = [["UNAUTHORIZED"], ["UNAUTHORIZED"], ["KEY_ENVIRONMENT_MISMATCH"]];
  const kiemD = (ban: "test" | "live", kq: Kq[]): { loi: string[]; o: number } => {
    const l: string[] = [];
    kq.forEach((x, i) => {
      if (x.status !== 401 || ma(x) !== MONG_D[i][0]) {
        l.push(i === 0 && x.status === 503 ? "PB31 không khoá thành 503 khi DB lỗi" : `PB31 DB lỗi: ô ${i} × ${ban} ${x.status} ${ma(x)}`);
      }
      if (x.soCau !== 0) l.push(`PB31 DB lỗi: ô ${i} × ${ban} chạm pool ${x.soCau} lần`);
    });
    return { loi: l, o: kq.length };
  };
  const dT = kiemD("test", chayCon("mau", "test", caD("test")));
  const dL = kiemD("live", chayCon("luot", "live", caD("live")));
  assert.equal(dT.o + dL.o, 6, "PB31 ma trận DB lỗi phải đúng 6 ô");
  assert.deepEqual([...dT.loi, ...dL.loi], []);
  const dDo = kiemD("test", chayCon("mau", "test", caD("test"), "dau-truoc"));
  assert.ok(dDo.loi.includes("PB31 không khoá thành 503 khi DB lỗi"), dDo.loi.join(" | "));

  // Bản Node: (a), (b) không khởi động; hai cặp đúng khởi động.
  const nut = [
    ...(await khongKhoiDong("bản mẫu × DB lượt", { DATABASE_URL: URL_LUOT, DATA_API_ENVIRONMENT: "test" }, 15_000, authMod.DATASET_MISMATCH_MESSAGE)),
    ...(await khongKhoiDong("bản thật × DB mẫu", { DATABASE_URL: URL_MAU, DATA_API_ENVIRONMENT: "live" }, 15_000, authMod.DATASET_MISMATCH_MESSAGE)),
    ...(await coKhoiDong("bản mẫu × DB mẫu", { DATABASE_URL: URL_MAU, DATA_API_ENVIRONMENT: "test" })),
    ...(await coKhoiDong("bản thật × DB lượt", { DATABASE_URL: URL_LUOT, DATA_API_ENVIRONMENT: "live" })),
  ];
  assert.deepEqual(nut, []);
});

// ── AC-7 ────────────────────────────────────────────────────────────────────────────────────────────────────────────
const DUONG_LA_ME = [
  "data.environment",
  "data.key.expiresAt",
  "data.layers",
  "data.quota.dailyCalls",
  "data.quota.dailyContactListings",
  "data.usage.calls",
  "data.usage.callsRemaining",
  "data.usage.contactListings",
  "data.usage.contactListingsRemaining",
  "data.usage.day",
  "data.usage.resetsAt",
  "data.usage.timeZone",
];
function laCua(v: unknown, goc: string): string[] {
  if (v === null || typeof v !== "object" || Array.isArray(v)) return [goc];
  return Object.entries(v as Record<string, unknown>).flatMap(([k, x]) => laCua(x, `${goc}.${k}`));
}
test("PB31-AC-7 /v1/me nói loại khoá", async () => {
  const kiem = (mong: "test" | "live", kq: Kq[], kho: { quota: [number, number]; calls: number }): string[] => {
    const loi: string[] = [];
    const me = kq[1];
    if (me.status !== 200) return [`PB31 /v1/me ${me.status}`];
    const d = me.than.data;
    if (d.environment !== mong) loi.push(`PB31 /v1/me sai loại: ${d.environment} ≠ ${mong}`);
    const la = laCua(me.than.data, "data").sort();
    try {
      assert.deepEqual(la, DUONG_LA_ME);
    } catch {
      loi.push(`PB31 /v1/me lệch 12 khoá: ${la.join(",")}`);
    }
    if (JSON.stringify(d.layers) !== JSON.stringify(LOP)) loi.push(`PB31 /v1/me layers lệch: ${JSON.stringify(d.layers)}`);
    if (d.quota?.dailyCalls !== kho.quota[0] || d.quota?.dailyContactListings !== kho.quota[1]) loi.push("PB31 /v1/me quota lệch DB");
    if (d.usage?.calls !== kho.calls) loi.push(`PB31 /v1/me usage.calls ${d.usage?.calls} ≠ DB ${kho.calls}`);
    if (d.usage?.callsRemaining !== kho.quota[0] - kho.calls) loi.push("PB31 /v1/me callsRemaining lệch");
    if (d.key?.expiresAt !== null) loi.push("PB31 /v1/me key.expiresAt lệch");
    return loi;
  };
  const Q = { dailyCallQuota: 50, dailyContactQuota: 3 };
  const kt = await taoKhoa("mau", true, Q);
  const kqT = chayCon("mau", "test", [{ p: "/v1/markets", h: bearer(kt.khoa) }, { p: "/v1/me", h: bearer(kt.khoa) }]);
  const kl = await taoKhoa("luot", false, Q);
  const kqL = chayCon("luot", "live", [{ p: "/v1/markets", h: bearer(kl.khoa) }, { p: "/v1/me", h: bearer(kl.khoa) }]);
  const callsT = (await luotCuaKhach("mau", kt.clientId)).calls;
  const callsL = (await luotCuaKhach("luot", kl.clientId)).calls;
  assert.equal(callsT, 1, "PB31 /v1/me bị đếm lượt (bản mẫu)");
  assert.equal(callsL, 1, "PB31 /v1/me bị đếm lượt (bản thật)");
  assert.deepEqual(kiem("test", kqT, { quota: [50, 3], calls: callsT }), []);
  assert.deepEqual(kiem("live", kqL, { quota: [50, 3], calls: callsL }), []);

  const kt2 = await taoKhoa("mau", true, Q);
  const kqDo = chayCon("mau", "test", [{ p: "/v1/markets", h: bearer(kt2.khoa) }, { p: "/v1/me", h: bearer(kt2.khoa) }], "me-live");
  const loiDo = kiem("test", kqDo, { quota: [50, 3], calls: (await luotCuaKhach("mau", kt2.clientId)).calls });
  assert.ok(loiDo.includes("PB31 /v1/me sai loại: live ≠ test"), loiDo.join(" | "));
});

// ── AC-8 ────────────────────────────────────────────────────────────────────────────────────────────────────────────
test("PB31-AC-8 khoa:tao --thu", async () => {
  const chay = (tep: string, thu: boolean, pha = false) => {
    const args = [tep, "--org", `PB31 lenh ${randomUUID().slice(0, 8)}`, "--kind", "partner", "--by", NGUOI, ...(thu ? ["--thu"] : [])];
    return spawnSync(process.execPath, ["--import", "tsx", ...args], {
      cwd: DAPI,
      encoding: "utf8",
      timeout: 60_000,
      env: { PATH: process.env.PATH, DATABASE_URL: URL_LUOT, ...(pha ? { PB31_PHA_THU: "1" } : {}) },
    });
  };
  const kiem = async (r: ReturnType<typeof chay>, thu: boolean): Promise<string[]> => {
    const loi: string[] = [];
    const dong = (r.stdout ?? "").split("\n").filter((l) => l !== "");
    if (r.status !== 0 || dong.length !== 1) return [`PB31 khoa:tao in ${dong.length} dòng, mã ${r.status}: ${(r.stderr ?? "").slice(0, 200)}`];
    const khoa = dong[0];
    const khuon = thu ? kk.KHUON_KHOA_THU : kk.KHUON_KHOA_THAT;
    if (!khuon.test(khoa)) {
      loi.push(thu ? "PB31 khoa:tao --thu sai khuôn" : "PB31 khoa:tao sai khuôn");
      return loi;
    }
    if ((r.stderr ?? "").includes(khoa)) loi.push("PB31 khoa:tao in khoá ra stderr");
    const bam = createHash("sha256").update(khoa).digest("hex");
    const row = (await luot.query("SELECT key_prefix FROM api_keys WHERE key_hash = $1", [bam])).rows[0];
    if (!row) loi.push("PB31 khoa:tao: key_hash không phải sha256 của khoá in ra");
    else if (row.key_prefix !== khoa.slice(0, thu ? 16 : 12)) loi.push(`PB31 khoa:tao key_prefix lệch: ${row.key_prefix}`);
    const tho = (await luot.query("SELECT count(*)::int AS n FROM api_keys k WHERE row_to_json(k)::text LIKE '%' || $1 || '%'", [khoa])).rows[0].n;
    if (tho !== 0) loi.push("PB31 khoa:tao lưu khoá thô");
    return loi;
  };
  assert.deepEqual(await kiem(chay("scripts/tao-khoa.ts", true), true), []);
  assert.deepEqual(await kiem(chay("scripts/tao-khoa.ts", false), false), []);

  // Chiều đỏ: bản sao tạm của scripts/ (cùng độ sâu để import ../src còn đúng); biến PB31_PHA_THU=1 làm bản sao bỏ cờ.
  const tam = mkdtempSync(path.join(DAPI, ".pb31-pha-"));
  try {
    const goc = readFileSync(path.join(DAPI, "scripts/tao-khoa.ts"), "utf8");
    const cau = 'const thu = a.includes("--thu");';
    assert.ok(goc.includes(cau), "PB31 không tìm thấy dòng đọc cờ --thu để phá");
    writeFileSync(path.join(tam, "tao-khoa.ts"), goc.replace(cau, 'const thu = process.env.PB31_PHA_THU === "1" ? false : a.includes("--thu");'));
    const loiDo = await kiem(chay(path.relative(DAPI, path.join(tam, "tao-khoa.ts")), true, true), true);
    assert.ok(loiDo.includes("PB31 khoa:tao --thu sai khuôn"), loiDo.join(" | "));
  } finally {
    rmSync(tam, { recursive: true, force: true });
  }
});
