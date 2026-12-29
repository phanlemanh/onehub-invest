/**
 * PB38 (`_acceptance/data-api-trien-khai-ban-mau`, E1–E6): dựng, soát và kiểm bản mẫu VNRE Data API trên cụm dùng một lần.
 *
 * Chạy trong `db/db-thu.sh oneinvest_suite_pb38 --chay-trong …`: DB lượt (`DATABASE_URL`, dựng từ migration) đóng vai DB thật
 * — có bảng, không bảng dấu `data_api_dataset`. Test chép nó thành `<lượt>_pb38_that` (dùng cho mọi ca «DB thật») và
 * `<lượt>_pb38_that_pha` (chỉ cho chiều đỏ của AC-2, vì bản lệnh bỏ rào sẽ ghi vào đó). DB mẫu `<lượt>_pb38_mau` dựng bằng
 * CHÍNH lệnh `scripts/dung-db-ban-mau.mjs --ghi`.
 *
 * Mỗi ca dựng hàm `kiem…` trả danh sách lỗi; chiều xanh đòi danh sách rỗng, chiều đỏ chạy CÙNG hàm trên vật phá và đòi đúng
 * thông điệp ghim «PB38 …». Test từ chối DB không mang `_suite_` (không chạm DB máy thu).
 */
import assert from "node:assert/strict";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";
import pg from "pg";

const DAPI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const URL_LUOT = process.env.DATABASE_URL ?? "";
if (!/_suite_/.test(URL_LUOT)) throw new Error("PB38 ban-mau.test.ts chỉ chạy trên DB lượt (tên mang _suite_)");
const TEN_LUOT = new URL(URL_LUOT).pathname.slice(1);
if (!/^[a-z0-9_]+$/.test(TEN_LUOT)) throw new Error("PB38 tên DB lượt lạ");
const urlCuaDb = (ten: string, nguoi?: { ten: string; mk: string }): string => {
  const u = new URL(URL_LUOT);
  u.pathname = `/${ten}`;
  if (nguoi) {
    u.username = nguoi.ten;
    u.password = nguoi.mk;
  }
  return u.toString();
};
const DB = {
  that: `${TEN_LUOT}_pb38_that`,
  thatPha: `${TEN_LUOT}_pb38_that_pha`,
  mau: `${TEN_LUOT}_pb38_mau`,
};
const NGUOI = { ten: "pb38_nguoi", mk: "pb38matkhau" };
const LISTING_KEY = "pb38-listing-thu-KHONG-DUNG-THAT";

process.env.NODE_ENV = "test";
const kk = await import("../src/lib/khoa-khach.js");
const authMod = await import("../src/middleware/auth.js");
const dung = (await import("../scripts/dung-db-ban-mau.mjs")) as {
  bangPublic: (c: pg.Client) => Promise<string[]>;
};
const soat = (await import("../scripts/kiem-db-ban-mau.mjs")) as { moKetNoiChiDoc: (u: string) => Promise<pg.Client> };
type KyVong = { bang: Record<string, number>; bang_rong: string[]; thi_truong: string[]; bo_qua: string[] };
const TEP_KY_VONG = path.join(DAPI, "scripts/ban-mau-ky-vong.json");
const KY_VONG = JSON.parse(readFileSync(TEP_KY_VONG, "utf8")) as KyVong;

const admin = new pg.Client({ connectionString: urlCuaDb("postgres") });
const tamDir: string[] = [];
const conSong = new Set<ChildProcess>();

async function taoDbTrong(ten: string, chu?: string): Promise<string> {
  await admin.query(`DROP DATABASE IF EXISTS ${ten} WITH (FORCE)`);
  await admin.query(`CREATE DATABASE ${ten}${chu ? ` OWNER ${chu}` : ""}`);
  // PostGIS không phải phần mở rộng «trusted»: như trên dịch vụ cloud, người quản trị bật sẵn, chủ DB không tự bật được.
  const c = new pg.Client({ connectionString: urlCuaDb(ten) });
  await c.connect();
  await c.query("CREATE EXTENSION IF NOT EXISTS postgis");
  await c.end();
  return chu ? urlCuaDb(ten, NGUOI) : urlCuaDb(ten);
}
/** Chép một DB bằng TEMPLATE: Postgres đòi không ai đang nối vào DB nguồn — cắt các phiên còn treo rồi thử lại. */
async function chepDb(nguon: string, dich: string): Promise<void> {
  await admin.query(`DROP DATABASE IF EXISTS ${dich} WITH (FORCE)`);
  for (let lan = 1; ; lan++) {
    await admin.query("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND pid <> pg_backend_pid()", [nguon]);
    try {
      await admin.query(`CREATE DATABASE ${dich} TEMPLATE ${nguon}`);
      return;
    } catch (e) {
      if ((e as { code?: string }).code !== "55006" || lan >= 10) throw e;
      await new Promise((ok) => setTimeout(ok, 300));
    }
  }
}
async function voi<T>(url: string, f: (c: pg.Client) => Promise<T>): Promise<T> {
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    return await f(c);
  } finally {
    await c.end();
  }
}
const demDong = (url: string) =>
  voi(url, async (c) => {
    const kq: Record<string, number> = {};
    for (const t of await dung.bangPublic(c)) kq[t] = (await c.query(`SELECT count(*)::int AS n FROM public."${t}"`)).rows[0].n;
    return kq;
  });
const dau = (url: string) =>
  voi(url, async (c) => {
    const r = await c.query("SELECT to_regclass('public.data_api_dataset') IS NOT NULL AS co");
    if (!r.rows[0].co) return null;
    return (await c.query("SELECT environment FROM data_api_dataset")).rows.map((x) => String(x.environment)).join(",");
  });

type Kq = { status: number; out: string; err: string };
function chayLenh(cmd: string, args: string[], env: Record<string, string | undefined>): Kq {
  const e: NodeJS.ProcessEnv = { PATH: process.env.PATH, HOME: process.env.HOME };
  for (const [k, v] of Object.entries(env)) if (v !== undefined) e[k] = v;
  const r = spawnSync(cmd, args, { cwd: DAPI, env: e, encoding: "utf8", timeout: 120_000 });
  return { status: r.status ?? -1, out: r.stdout ?? "", err: r.stderr ?? "" };
}
const dungDb = (args: string[], url: string, file = "scripts/dung-db-ban-mau.mjs") =>
  chayLenh(process.execPath, [file, ...args], { DATABASE_URL: url });
const kiemDb = (url: string) => chayLenh(process.execPath, ["scripts/kiem-db-ban-mau.mjs"], { DATABASE_URL: url });
function capKhoa(url: string, thu: boolean): string {
  const r = chayLenh("npm", ["run", "--silent", "khoa:tao", "--", "--org", "PB38 ban mau", "--kind", "partner", "--by", "pb38-test@local.test", ...(thu ? ["--thu"] : [])], { DATABASE_URL: url });
  const khoa = r.out.split("\n").map((l) => l.trim()).find((l) => (thu ? kk.KHUON_KHOA_THU : kk.KHUON_KHOA_THAT).test(l));
  if (!khoa) throw new Error(`PB38 khoa:tao không in khoá (mã ${r.status}): ${r.err.slice(-300)}`);
  return khoa;
}
function thuMucTam(trongDapi = false): string {
  const d = mkdtempSync(trongDapi ? path.join(DAPI, ".pb38-") : path.join(os.tmpdir(), "pb38-"));
  tamDir.push(d);
  return d;
}

before(async () => {
  await admin.connect();
  // Bản chép DB lượt phải tạo trước khi ai nối vào DB lượt.
  await chepDb(TEN_LUOT, DB.that);
  const co = await admin.query("SELECT 1 FROM pg_roles WHERE rolname = $1", [NGUOI.ten]);
  if (!co.rowCount) await admin.query(`CREATE ROLE ${NGUOI.ten} LOGIN PASSWORD '${NGUOI.mk}'`);
  const urlMau = await taoDbTrong(DB.mau);
  const r = dungDb(["--ghi"], urlMau);
  if (r.status !== 0) throw new Error(`PB38 dựng DB mẫu của lượt lỗi: ${r.err}`);
});
after(async () => {
  for (const c of conSong) c.kill("SIGKILL");
  for (const d of tamDir) rmSync(d, { recursive: true, force: true });
  const r = await admin.query("SELECT datname FROM pg_database WHERE datname LIKE $1", [`${TEN_LUOT}_pb38_%`]);
  for (const x of r.rows) await admin.query(`DROP DATABASE IF EXISTS ${x.datname} WITH (FORCE)`).catch(() => {});
  await admin.end();
});

// ── AC-1 ────────────────────────────────────────────────────────────────────────────────────────────────────────────
/** Băm tên bảng như tệp kỳ vọng ghi bảng rỗng — viết lại ở đây, không mượn của lệnh dựng, để thước không tự chấm mình. */
const bamTen = (t: string): string => createHash("sha256").update(t).digest("hex").slice(0, 16);
/**
 * Số dòng của DB so tệp kỳ vọng: bảng có dòng so theo tên, bảng rỗng theo băm tên; bảng thiếu, thừa, lệch số đều gọi
 * tên (bảng rỗng thiếu gọi bằng băm); bốn bảng khách không so số dòng.
 */
function kiemKhopKyVong(dem: Record<string, number>, kv: KyVong): string[] {
  const loi: string[] = [];
  const boQua = new Set(kv.bo_qua);
  const rong = new Set(kv.bang_rong);
  const gap = new Set<string>();
  for (const t of Object.keys(dem)) {
    const can = t in kv.bang ? kv.bang[t] : rong.has(bamTen(t)) ? 0 : undefined;
    if (can !== undefined) gap.add(t in kv.bang ? t : bamTen(t));
    if (can === undefined || (!boQua.has(t) && dem[t] !== can)) loi.push(`PB38 DB mẫu lệch kỳ vọng: ${t}`);
  }
  for (const t of Object.keys(kv.bang)) if (!gap.has(t)) loi.push(`PB38 DB mẫu lệch kỳ vọng: ${t}`);
  for (const h of rong) if (!gap.has(h)) loi.push(`PB38 DB mẫu lệch kỳ vọng: băm ${h}`);
  return loi;
}
function kiemKhongLoBiMat(kq: Kq[], url: string): string[] {
  const u = new URL(url);
  const bi = [url, u.password, u.host];
  return kq.flatMap((r) => bi.filter((b) => b && (r.out + r.err).includes(b)).map((b) => `PB38 lệnh dựng in bí mật: ${b === u.password ? "mật khẩu" : b === url ? "chuỗi kết nối" : "máy chủ"}`));
}

test("PB38-AC-1 dựng DB mẫu trên DB trống", async () => {
  const url = await taoDbTrong(`${TEN_LUOT}_pb38_trong`, NGUOI.ten);
  assert.equal(new URL(url).password, NGUOI.mk);

  const thu = dungDb([], url);
  assert.equal(thu.status, 0, thu.err);
  assert.match(thu.out, /sẽ áp schema\.sql rồi seed\.sql/);
  assert.deepEqual(Object.keys(await demDong(url)), [], "PB38 chạy thử đã ghi vào DB");

  const ghi = dungDb(["--ghi"], url);
  assert.equal(ghi.status, 0, ghi.err);
  assert.deepEqual(kiemKhopKyVong(await demDong(url), KY_VONG), []);
  assert.equal(await dau(url), "test");

  // Đã có khoá khách rồi chạy --ghi lần nữa: «đã là DB mẫu», không áp lại seed.
  capKhoa(url, true);
  const lai = dungDb(["--ghi"], url);
  assert.equal(lai.status, 0, lai.err);
  assert.match(lai.out, /đã là DB mẫu/);
  assert.deepEqual(kiemKhopKyVong(await demDong(url), KY_VONG), []);

  assert.deepEqual(kiemKhongLoBiMat([thu, ghi, lai], url), []);

  // Chiều đỏ, cùng thước: lệnh áp một seed rỗng → bảng dữ liệu lệch kỳ vọng, thước gọi tên bảng.
  const url2 = await taoDbTrong(`${TEN_LUOT}_pb38_trong_do`, NGUOI.ten);
  const rong = path.join(thuMucTam(), "seed-rong.sql");
  writeFileSync(rong, "-- PB38 phá thử: seed rỗng\n");
  assert.equal(dungDb(["--ghi", "--seed", rong], url2).status, 0);
  assert.ok(kiemKhopKyVong(await demDong(url2), KY_VONG).includes("PB38 DB mẫu lệch kỳ vọng: areas"));
  // Chiều đỏ của thước bí mật: một đầu ra cấy mật khẩu phải bị gọi tên.
  assert.deepEqual(kiemKhongLoBiMat([{ status: 0, out: `x ${NGUOI.mk}`, err: "" }], url), ["PB38 lệnh dựng in bí mật: mật khẩu"]);
});

// ── AC-2 ────────────────────────────────────────────────────────────────────────────────────────────────────────────
const anhDb = async (url: string) => {
  const dem = await demDong(url);
  return { bang: Object.keys(dem), tong: Object.values(dem).reduce((a, b) => a + b, 0) };
};
async function kiemKhongGhi(url: string, truoc: { bang: string[]; tong: number }): Promise<string[]> {
  const loi: string[] = [];
  if ((await dau(url)) !== null) loi.push("PB38 lệnh dựng ghi vào DB thật");
  if (!isDeepStrictEqual(await anhDb(url), truoc)) loi.push("PB38 lệnh dựng ghi vào DB thật: số bảng hay số dòng đổi");
  return loi;
}

test("PB38-AC-2 từ chối DB thật", async () => {
  const url = urlCuaDb(DB.that);
  const truoc = await anhDb(url);
  assert.ok(truoc.bang.length > 10, "PB38 DB lượt không giống DB thật");
  const r = dungDb(["--ghi"], url);
  assert.equal(r.status, 3, r.out + r.err);
  const m = r.err.match(/không phải DB trống hay DB mẫu: (\d+) bảng lạ/);
  assert.ok(m, r.err);
  assert.equal(Number(m[1]), truoc.bang.length);
  assert.deepEqual(await kiemKhongGhi(url, truoc), []);

  // Đối chứng dương: cùng lệnh trên DB trống thì dựng.
  assert.equal(dungDb(["--ghi"], await taoDbTrong(`${TEN_LUOT}_pb38_trong_ac2`)).status, 0);

  // Chiều đỏ: bản lệnh bỏ rào nội dung. Trên chính DB lượt, schema.sql + seed.sql áp lỗi rồi lùi cả giao dịch (lược đồ migration
  // khác lược đồ mẫu), nên vật phá là một DB cùng lớp «có bảng, không dấu» mà lược đồ mẫu áp được: một bảng của khách cũ, một
  // dòng. Bản bỏ rào ghi vào đó → thước gọi tên «ghi vào DB thật».
  const goc = readFileSync(path.join(DAPI, "scripts/dung-db-ban-mau.mjs"), "utf8");
  const RAO = 'if (the.loai === "la") {';
  assert.ok(goc.includes(RAO), "PB38 không tìm thấy dòng rào để phá thử");
  const thuMuc = thuMucTam(true);
  writeFileSync(path.join(thuMuc, "dung-db-ban-mau.mjs"), goc.replace(RAO, "if (false) {"));
  const urlPha = await taoDbTrong(DB.thatPha);
  await voi(urlPha, async (c) => {
    await c.query("CREATE TABLE khach_cu (x int)");
    await c.query("INSERT INTO khach_cu VALUES (1)");
  });
  const truocPha = await anhDb(urlPha);
  assert.equal(dungDb(["--ghi"], urlPha).status, 3, "PB38 lệnh thật không chặn vật phá");
  assert.deepEqual(await kiemKhongGhi(urlPha, truocPha), []);
  const pha = dungDb(["--ghi"], urlPha, path.join(thuMuc, "dung-db-ban-mau.mjs"));
  assert.equal(pha.status, 0, `PB38 bản bỏ rào không chạy: ${pha.err}`);
  assert.ok((await kiemKhongGhi(urlPha, truocPha)).includes("PB38 lệnh dựng ghi vào DB thật"));
});

// ── AC-3 ────────────────────────────────────────────────────────────────────────────────────────────────────────────
test("PB38-AC-3 soát DB mẫu", async () => {
  type O = { ten: string; pha: (url: string) => Promise<void>; ma: number; chu?: string };
  const MA_TRAN: O[] = [
    { ten: "lành", pha: async () => {}, ma: 0 },
    { ten: "bảng lạ", pha: (u) => voi(u, (c) => c.query("CREATE TABLE la_pb38 (x int)")).then(() => {}), ma: 1, chu: "la_pb38" },
    {
      ten: "dấu live",
      pha: (u) =>
        voi(u, async (c) => {
          await c.query("ALTER TABLE data_api_dataset DROP CONSTRAINT data_api_dataset_environment_check");
          await c.query("UPDATE data_api_dataset SET environment = 'live'");
        }),
      ma: 1,
      chu: "data_api_dataset",
    },
    {
      ten: "thêm dòng areas",
      pha: (u) => voi(u, (c) => c.query("INSERT INTO areas (id, name, region_type, country_code) VALUES ('vn-pb38-la', 'PB38', 'market', 'vn')")).then(() => {}),
      ma: 1,
      chu: "areas",
    },
    {
      ten: "bảng rỗng có dòng",
      pha: (u) => voi(u, (c) => c.query("INSERT INTO ops_audit (actor, action) VALUES ('pb38', 'pb38.pha')")).then(() => {}),
      ma: 1,
      chu: "ops_audit",
    },
    { ten: "có khoá khách", pha: async (u) => void capKhoa(u, true), ma: 0 },
  ];
  const loi: string[] = [];
  let daChay = 0;
  let urlLanh = "";
  for (const [i, o] of MA_TRAN.entries()) {
    const ten = `${TEN_LUOT}_pb38_s${i}`;
    await chepDb(DB.mau, ten);
    const url = urlCuaDb(ten);
    if (i === 0) urlLanh = url;
    await o.pha(url);
    const r = kiemDb(url);
    daChay += 1;
    if (r.status !== o.ma) loi.push(`PB38 soát DB bỏ sót: ${o.ten} (mã ${r.status}, cần ${o.ma})`);
    if (o.chu && !r.err.includes(o.chu)) loi.push(`PB38 soát DB bỏ sót: ${o.ten} không gọi tên ${o.chu}`);
  }
  assert.deepEqual(loi, []);
  assert.equal(daChay, 6);

  // Chỉ đọc: kết nối của lệnh soát từ chối mọi câu ghi.
  const c = await soat.moKetNoiChiDoc(urlLanh);
  try {
    await assert.rejects(
      c.query("INSERT INTO areas (id, name, region_type, country_code) VALUES ('vn-pb38-ghi', 'PB38', 'market', 'vn')"),
      (e: { code?: string }) => e.code === "25006",
    );
  } finally {
    await c.end();
  }
});

// ── AC-4 ────────────────────────────────────────────────────────────────────────────────────────────────────────────
const LOI_KY_VONG = "PB38 tệp kỳ vọng cũ — chạy: node data-api/scripts/dung-db-ban-mau.mjs --sinh-ky-vong";
const kiemKyVong = (sinh: unknown, kho: unknown): string[] => (isDeepStrictEqual(sinh, kho) ? [] : [LOI_KY_VONG]);

test("PB38-AC-4 tệp kỳ vọng khớp nguồn", async () => {
  const thuMuc = thuMucTam();
  const url = await taoDbTrong(`${TEN_LUOT}_pb38_trong_ac4`);
  assert.equal(dungDb(["--ghi"], url).status, 0);
  const tep = path.join(thuMuc, "kv.json");
  assert.equal(dungDb(["--sinh-ky-vong", tep], url).status, 0);
  assert.deepEqual(kiemKyVong(JSON.parse(readFileSync(tep, "utf8")), KY_VONG), []);
  assert.equal(readFileSync(tep, "utf8"), readFileSync(TEP_KY_VONG, "utf8"), "PB38 tệp kỳ vọng khác từng byte bản sinh lại");

  // Chiều đỏ: seed.sql thêm một dòng areas → tệp kỳ vọng trong kho thành cũ.
  const seed = path.join(thuMuc, "seed.sql");
  writeFileSync(
    seed,
    `${readFileSync(path.join(DAPI, "seed.sql"), "utf8")}\nINSERT INTO areas (id, parent_id, name, region_type, country_code) VALUES ('vn-hanoi-pb38', 'vn-hanoi', 'PB38', 'submarket', 'vn');\n`,
  );
  const url2 = await taoDbTrong(`${TEN_LUOT}_pb38_trong_ac4_do`);
  assert.equal(dungDb(["--ghi", "--seed", seed], url2).status, 0);
  const tep2 = path.join(thuMuc, "kv2.json");
  assert.equal(dungDb(["--sinh-ky-vong", tep2], url2).status, 0);
  assert.deepEqual(kiemKyVong(JSON.parse(readFileSync(tep2, "utf8")), KY_VONG), [LOI_KY_VONG]);
});

// ── Bản chạy (AC-5, AC-6) ───────────────────────────────────────────────────────────────────────────────────────────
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
function khoiDong(file: string, env: Record<string, string | undefined>, port: number) {
  const e: NodeJS.ProcessEnv = { PATH: process.env.PATH, PORT: String(port) };
  for (const [k, v] of Object.entries(env)) if (v !== undefined) e[k] = v;
  const con = spawn(process.execPath, ["--import", "tsx", file], { cwd: DAPI, env: e, stdio: ["ignore", "pipe", "pipe"] });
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
/** Dựng một bản chạy, đợi /health trả lời; trả URL gốc và hàm dừng. */
async function banChay(file: string, env: Record<string, string | undefined>) {
  const port = await congTrong();
  const p = khoiDong(file, env, port);
  const han = Date.now() + 30_000;
  let len = false;
  while (Date.now() < han && !len) {
    try {
      len = (await fetch(`http://127.0.0.1:${port}/health`)).status > 0;
    } catch {
      // chưa nghe cổng
    }
    if (!len) await cho(200);
  }
  if (!len) throw new Error(`PB38 bản chạy ${file} không lên: ${p.err().slice(-400)}`);
  return {
    url: `http://127.0.0.1:${port}`,
    dung: async () => {
      p.con.kill("SIGTERM");
      await Promise.race([p.thoat, cho(5_000)]);
    },
  };
}
const BAN_CLOUD = { NODE_ENV: "production", LISTING_KEY_SECRET: LISTING_KEY } as const;
const kiemBanMau = (url: string, khoa?: string) =>
  chayLenh("bash", ["scripts/kiem-ban-mau.sh", url], { VNRE_TEST_KEY: khoa });
const dongDat = (r: Kq) => r.out.split("\n").filter((l) => l.startsWith("ĐẠT "));

function kiemXanh(r: Kq, soDat: number, khoa?: string): string[] {
  const loi: string[] = [];
  if (r.status !== 0) loi.push(`PB38 kiểm sau triển khai đỏ trên bản mẫu đúng: ${r.err.trim()}`);
  if (dongDat(r).length !== soDat) loi.push(`PB38 kiểm sau triển khai: ${dongDat(r).length} dòng ĐẠT, cần ${soDat}`);
  if (khoa && (r.out + r.err).includes(khoa)) loi.push("PB38 kiểm sau triển khai in khoá");
  return loi;
}
/** Chiều đỏ: lệnh phải thoát 1 và gọi tên đúng ô; không thì thông điệp ghim của ca. */
const kiemDo = (r: Kq, nhan: string[], thongDiep: string): string[] =>
  r.status === 1 && nhan.every((n) => r.err.includes(n)) ? [] : [`${thongDiep} (mã ${r.status}, ${r.err.trim().slice(0, 300)})`];

test("PB38-AC-5 kiểm sau triển khai", async () => {
  const urlMau = urlCuaDb(DB.mau);
  const ban = await banChay("src/index.ts", { ...BAN_CLOUD, DATA_API_ENVIRONMENT: "test", DATABASE_URL: urlMau });
  try {
    const khoa = capKhoa(urlMau, true);
    assert.deepEqual(kiemXanh(kiemBanMau(`${ban.url}/`, khoa), 6, khoa), []);
    const khongKhoa = kiemBanMau(ban.url);
    assert.deepEqual(kiemXanh(khongKhoa, 4), []);
    assert.match(khongKhoa.out, /BỎ QUA \/v1\/me, \/v1\/markets/);
  } finally {
    await ban.dung();
  }

  // Chiều đỏ 1: bản test trỏ DB thật, chạy như trên Vercel (không rào khởi động).
  const urlThat = urlCuaDb(DB.that);
  const khoaThuThat = capKhoa(urlThat, true);
  const b1 = await banChay("test/ban-mau-con.ts", { ...BAN_CLOUD, PB38_CHE_DO: "phuc-vu", DATA_API_ENVIRONMENT: "test", DATABASE_URL: urlThat });
  try {
    assert.deepEqual(kiemDo(kiemBanMau(b1.url, khoaThuThat), ["/v1/markets", "503"], "PB38 kiểm bỏ sót bản test trỏ DB thật"), []);
  } finally {
    await b1.dung();
  }
  // Chiều đỏ 2: bản live trỏ DB thật, khoá thử bị từ chối.
  const b2 = await banChay("src/index.ts", { ...BAN_CLOUD, DATA_API_ENVIRONMENT: "live", DATABASE_URL: urlThat });
  try {
    assert.deepEqual(kiemDo(kiemBanMau(b2.url, khoaThuThat), ["/v1/me"], "PB38 kiểm bỏ sót bản live"), []);
  } finally {
    await b2.dung();
  }
  // Chiều đỏ 3: bản mở cửa không khoá.
  const b3 = await banChay("src/index.ts", { NODE_ENV: "test", DATA_API_AUTH: "off", DATA_API_ENVIRONMENT: "test", DATABASE_URL: urlMau });
  try {
    assert.deepEqual(kiemDo(kiemBanMau(b3.url), ["không khoá"], "PB38 kiểm bỏ sót bản mở"), []);
  } finally {
    await b3.dung();
  }
});

// ── PB41 AC-9 ───────────────────────────────────────────────────────────────────────────────────────────────────────
test("PB41-ban-mau: đối tác thử được cả ba trạng thái dự án trên bản mẫu bằng khoá thử", async () => {
  const urlMau = urlCuaDb(DB.mau);
  const khoaMau = /set it to `([^`]+)`/.exec(readFileSync(path.join(DAPI, "README.md"), "utf8"))?.[1];
  assert.ok(khoaMau, "PB41 README không ghi khoá danh bạ mẫu");
  const ban = await banChay("src/index.ts", { ...BAN_CLOUD, DATA_API_ENVIRONMENT: "test", DATABASE_URL: urlMau, DANH_BA_HMAC_KEY: khoaMau });
  try {
    const dau = { Authorization: `Bearer ${capKhoa(urlMau, true)}` };
    const goi = async (duong: string, headers: Record<string, string> = dau) => {
      const r = await fetch(`${ban.url}${duong}`, { headers });
      return { ma: r.status, than: (await r.json()) as any };
    };
    assert.equal((await goi("/v1/projects", {})).ma, 401);

    const ds = await goi("/v1/projects");
    assert.equal(ds.ma, 200, JSON.stringify(ds.than));
    assert.deepEqual(ds.than.data.map((d: any) => [d.projectId, d.status, d.alternateNames]), [[900001, "active", ["Khu mẫu Hoàn Kiếm"]]]);
    // Tên khác tìm được dự án; số toà của sổ bằng tổng của đường toà.
    assert.deepEqual((await goi(`/v1/projects?q=${encodeURIComponent("khu mau hoan kiem")}`)).than.data.map((d: any) => d.projectId), [900001]);
    assert.equal((await goi("/v1/properties?project=900001")).than.meta.total, ds.than.data[0].buildingCount);

    const doi = await goi("/v1/projects?updatedSince=2000-01-01T00:00:00Z");
    assert.deepEqual(doi.than.data.map((d: any) => [d.projectId, d.status, d.mergedInto]),
      [[900001, "active", null], [900002, "merged", 900001], [900003, "retired", null]]);
    assert.equal((await goi(`/v1/projects?updatedSince=${doi.than.meta.asOf}`)).than.meta.total, 0);

    const gop = await goi("/v1/projects/900002");
    assert.deepEqual([gop.ma, gop.than.error.code, gop.than.error.mergedInto], [404, "MERGED", 900001]);
    assert.equal((await goi(`/v1/projects/${gop.than.error.mergedInto}`)).ma, 200);
    const ngung = await goi("/v1/projects/900003");
    assert.deepEqual([ngung.ma, ngung.than.error.code], [404, "RETIRED"]);
  } finally {
    await ban.dung();
  }
});

// ── AC-6 ────────────────────────────────────────────────────────────────────────────────────────────────────────────
type KqDem = { status: number; ma: string | null; soCauDuLieu: number };
function chayDem(ban: "test" | "live", url: string, khoa: string): KqDem[] {
  const goi = ["/v1/markets", "/v1/listings", "/v1/properties"].map((p) => ({ p, khoa }));
  const r = chayLenh(process.execPath, ["--import", "tsx", "test/ban-mau-con.ts"], {
    ...BAN_CLOUD,
    PB38_CHE_DO: "dem",
    PB38_GOI: JSON.stringify(goi),
    DATA_API_ENVIRONMENT: ban,
    DATABASE_URL: url,
  });
  const dong = r.out.split("\n").find((l) => l.startsWith("KQ "));
  if (!dong) throw new Error(`PB38 tiến trình đếm không trả kết quả (mã ${r.status}): ${r.err.slice(-400)}`);
  return JSON.parse(dong.slice(3)) as KqDem[];
}
const MAU_QUET: [RegExp, string][] = [
  [/postgres(ql)?:\/\//, "chuỗi kết nối"],
  [/supabase\.(co|com)/, "máy chủ Supabase"],
  [/:5433\b/, "cổng 5433"],
];
function quetChuoiKetNoi(tep: string[]): string[] {
  const loi: string[] = [];
  for (const t of tep) {
    const s = readFileSync(t, "utf8");
    for (const [m, ten] of MAU_QUET) if (m.test(s)) loi.push(`PB38 chuỗi kết nối trong mã: ${path.relative(DAPI, t)} (${ten})`);
  }
  return loi;
}
function tepDuoi(thuMuc: string): string[] {
  return readdirSync(thuMuc).flatMap((x) => {
    const p = path.join(thuMuc, x);
    return statSync(p).isDirectory() ? tepDuoi(p) : [p];
  });
}

test("PB38-AC-6 không đường tới DB thật", async () => {
  const urlThat = urlCuaDb(DB.that);
  const khoaThu = capKhoa(urlThat, true);
  const khoaThat = capKhoa(urlThat, false);

  // Qua đúng app mà lối vào Vercel bọc: bản test trên DB thật → 503 DATASET_MISMATCH, không câu nào chạm bảng dữ liệu.
  const kq = chayDem("test", urlThat, khoaThu);
  assert.equal(kq.length, 3);
  for (const k of kq) {
    assert.equal(k.status, 503);
    assert.equal(k.ma, "DATASET_MISMATCH");
  }
  assert.equal(kq.reduce((a, k) => a + k.soCauDuLieu, 0), 0, "PB38 bản test chạm bảng dữ liệu của DB thật");
  // Đối chứng dương cùng bộ đếm: bản live trên DB ấy có đọc bảng dữ liệu.
  const doiChung = chayDem("live", urlThat, khoaThat);
  assert.ok(doiChung.reduce((a, k) => a + k.soCauDuLieu, 0) >= 1, "PB38 bộ đếm câu dữ liệu không đếm được");

  // Bản Node: không khởi động trên DB thật.
  const p = khoiDong("src/index.ts", { ...BAN_CLOUD, DATA_API_ENVIRONMENT: "test", DATABASE_URL: urlThat }, await congTrong());
  const ma = await Promise.race([p.thoat, cho(10_000)]);
  if (ma === "het-gio") p.con.kill("SIGKILL");
  assert.notEqual(ma, "het-gio", "PB38 bản Node không thoát trong 10 s");
  assert.ok(ma !== 0 && ma !== null, `PB38 bản Node thoát mã ${String(ma)}`);
  assert.ok(!p.out().includes("Listening"), "PB38 bản Node đã nghe cổng");
  assert.ok(p.err().includes(authMod.DATASET_MISMATCH_MESSAGE), `PB38 bản Node không nói lệch DB: ${p.err().slice(0, 300)}`);

  // Quét tĩnh: DB chỉ đến từ DATABASE_URL.
  const tep = [
    ...tepDuoi(path.join(DAPI, "src")),
    ...tepDuoi(path.join(DAPI, "api")),
    path.join(DAPI, "vercel.json"),
    ...["dung-db-ban-mau.mjs", "kiem-db-ban-mau.mjs", "ban-mau-ky-vong.json", "kiem-ban-mau.sh"].map((x) => path.join(DAPI, "scripts", x)),
  ];
  assert.ok(tep.length > 20, `PB38 quét được ${tep.length} tệp`);
  assert.deepEqual(quetChuoiKetNoi(tep), []);
  // Chiều đỏ: bản chép src/app.ts cấy một chuỗi kết nối.
  const thuMuc = thuMucTam(true);
  const cay = path.join(thuMuc, "app.ts");
  // Chuỗi cấy ghép lúc chạy: rào chuỗi kết nối của kho (scripts/chuoi-ket-noi-gia.test.mjs) chặn tài khoản viết thẳng.
  const chuoiCay = `${"postgres"}://${["u", "p"].join(":")}@h/db`;
  writeFileSync(cay, `${readFileSync(path.join(DAPI, "src/app.ts"), "utf8")}\nconst x = "${chuoiCay}";\n`);
  assert.deepEqual(quetChuoiKetNoi([cay]), [`PB38 chuỗi kết nối trong mã: ${path.relative(DAPI, cay)} (chuỗi kết nối)`]);
});
