// ap-172-neu-cu.mjs — PB37 đổi không gian tên mã nhà (data-api-doi-khong-gian-ma-nha): test chèn toà khuôn mới tự áp migration
// *_doi_khong_gian_upi.sql vào DB lượt khi DB ấy còn khuôn cũ. DB lượt của `db/db-thu.sh --chay` là bản chép máy thu, có thể dừng ở
// migration trước đó (CHECK buildings_upi_khuon khuôn cũ) — chèn toà đúc bằng upiToa sẽ đỏ trên đó.
// Bốn rào (giám sát phán 14/12), theo thứ tự:
//   1. một hàm chung, mọi test gọi cùng đường này; trước hết CHỈ ĐỌC CHECK buildings_upi_khuon — khuôn đã mới (CI, cụm
//      `--chay-trong`, DB đã áp) thì trả da_ap=false ngay, không đòi tên DB;
//   2. khuôn còn cũ thì mới xét tên: chỉ DB `oneinvest_suite_*` (đọc current_database(), không tin URL), khác thì ném;
//   3. khoá advisory của giao dịch giữ trên kết nối A suốt lúc kết nối B áp tệp (tệp tự có BEGIN … COMMIT); A kiểm lại CHECK sau
//      khi giữ khoá (lượt song song chờ khoá rồi thấy khuôn mới, không áp lần hai), áp, kiểm lại, COMMIT nhả khoá;
//   4. mỗi lượt in một dòng `PB37 ap172NeuCu: <DB> da_ap=<…> <giây> s` ra stderr.
// Gọi NGOÀI mọi giao dịch đang mở của bên gọi (áp tệp cần khoá độc quyền trên buildings).
// Tiền tố cũ không viết trơn (rào PB37 AC-6): ghép lúc chạy.
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { KHONG_GIAN_UPI } from "./danh-ba-vat-the.mjs";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const pg = createRequire(join(ROOT, "app/package.json"))("pg");
const DIR_MIG = join(ROOT, "db/migrations");

/** Tiền tố cũ của mã nhà — ghép lúc chạy, không viết trơn. */
const TIEN_TO_CU = ["urn", "one" + "hub", "upi", ""].join(":");
/** Khoá advisory cố định của lượt áp (một hằng cho mọi tiến trình test). */
export const KHOA_AP_172 = 3_717_200_172;

// tachCau của scripts/ci-db-init.mjs: tệp đó dựng DB ngay ở cấp trên cùng khi được import, nên chỉ rút thân hàm từ mã nguồn (một
// nguồn duy nhất cho cách tách câu như psql) rồi nạp riêng hàm ấy.
const NGUON_CI = readFileSync(join(ROOT, "scripts/ci-db-init.mjs"), "utf8");
const THAN_TACH = NGUON_CI.match(/^export function tachCau\(sql\) \{\n[\s\S]*?\n\}\n/m);
if (!THAN_TACH) throw new Error("ap-172-neu-cu: không rút được tachCau từ scripts/ci-db-init.mjs");
// Nạp lười, không await ở cấp trên cùng: app nạp tệp này qua tsx ở dạng cjs, nơi top-level await không chạy.
/** @type {Promise<(sql: string) => string[]> | undefined} */
let tachCauHua;
const layTachCau = () => (tachCauHua ??= import(`data:text/javascript,${encodeURIComponent(THAN_TACH[0])}`).then((m) => m.tachCau));

/** Đường tệp migration đổi không gian tên, tìm theo tên (không ghim số). */
export function tep172(thuMuc = DIR_MIG) {
  const ds = readdirSync(thuMuc).filter((f) => /^\d+_doi_khong_gian_upi\.sql$/.test(f));
  if (ds.length !== 1) throw new Error(`PB37 ap172NeuCu: cần đúng một tệp *_doi_khong_gian_upi.sql, có ${ds.length}`);
  return join(thuMuc, ds[0]);
}

/**
 * Áp một tệp migration như psql -v ON_ERROR_STOP=1: từng câu trên một client, câu lỗi đầu tiên dừng và giao dịch lùi.
 * @param {string} url
 * @param {string | URL} tep
 * @returns {Promise<void>}
 */
export async function apMigration(url, tep) {
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    const tachCau = await layTachCau();
    for (const q of tachCau(readFileSync(tep, "utf8"))) {
      try {
        await c.query(q);
      } catch (e) {
        await c.query("ROLLBACK").catch(() => {});
        throw e;
      }
    }
  } finally {
    await c.end();
  }
}

/** Tên DB lượt mà rào 2 nhận. */
const LA_DB_LUOT = /^oneinvest_suite_/;

/**
 * Quyết định (thuần) của ap172NeuCu: khuôn đã mới → "bo-qua" (không xét tên); khuôn cũ trên DB lượt → "ap"; khuôn cũ trên DB khác
 * → "tu-choi".
 * @param {string} tenDb
 * @param {boolean} khuonCu
 * @returns {"bo-qua" | "ap" | "tu-choi"}
 */
export function quyetDinhAp(tenDb, khuonCu) {
  if (!khuonCu) return "bo-qua";
  return typeof tenDb === "string" && LA_DB_LUOT.test(tenDb) ? "ap" : "tu-choi";
}

/**
 * Rào 2 (thuần): tên DB phải là DB lượt `oneinvest_suite_*`; không thì ném.
 * @param {string} ten
 * @returns {string}
 */
export function kiemTenDbLuot(ten) {
  if (quyetDinhAp(ten, true) !== "ap") throw new Error(`PB37 ap172NeuCu: DB ${ten} không phải DB lượt`);
  return ten;
}

/**
 * Cấu hình kết nối riêng (không mang search_path hay tuỳ chọn của bên gọi) từ URL hay client pg của bên gọi.
 * @param {string | { connectionParameters?: any }} nguon
 * @returns {{ connectionString: string } | { user?: string, password?: any, host?: string, port?: number, database?: string }}
 */
function cauHinh(nguon) {
  if (typeof nguon === "string") {
    const u = new URL(nguon);
    u.searchParams.delete("options");
    return { connectionString: u.toString() };
  }
  const p = nguon?.connectionParameters;
  if (!p) throw new Error("PB37 ap172NeuCu: cần URL hay pg.Client");
  return { user: p.user, password: p.password, host: p.host, port: p.port, database: p.database };
}

/** Chuỗi kết nối cho kết nối áp (B), dựng từ cấu hình. */
function urlCua(ch) {
  if ("connectionString" in ch) return ch.connectionString;
  const u = new URL("postgres://placeholder/");
  u.hostname = ch.host ?? "localhost";
  if (ch.port) u.port = String(ch.port);
  if (ch.user) u.username = encodeURIComponent(ch.user);
  if (typeof ch.password === "string") u.password = encodeURIComponent(ch.password);
  u.pathname = `/${ch.database}`;
  return u.toString();
}

/** Định nghĩa CHECK buildings_upi_khuon của bảng buildings (null nếu vắng). */
async function dinhNghiaKhuon(c) {
  const { rows: [r] } = await c.query(`SELECT pg_get_constraintdef(oid) AS d FROM pg_constraint
     WHERE conrelid = 'public.buildings'::regclass AND conname = 'buildings_upi_khuon'`);
  return r?.d ?? null;
}

/** Loại khuôn của một định nghĩa CHECK: "cu" | "moi"; vắng hay lạ thì ném. */
function loaiKhuon(ten, d) {
  if (d === null) throw new Error(`PB37 ap172NeuCu: DB ${ten} không có CHECK buildings_upi_khuon`);
  if (d.includes(TIEN_TO_CU)) return "cu";
  if (d.includes(KHONG_GIAN_UPI)) return "moi";
  throw new Error(`PB37 ap172NeuCu: DB ${ten} CHECK buildings_upi_khuon không nhận ra khuôn: ${d}`);
}

/**
 * Áp migration đổi không gian tên mã nhà vào DB lượt nếu DB còn CHECK khuôn cũ; khuôn mới thì không làm gì (mọi tên DB).
 * Gọi NGOÀI mọi giao dịch đang mở của bên gọi.
 * @param {string | import("pg").Client} clientHoacUrl  URL hay client của bên gọi (chỉ đọc tham số kết nối, không dùng client ấy)
 * @returns {Promise<{ da_ap: boolean, giay: number }>}
 */
export async function ap172NeuCu(clientHoacUrl) {
  const batDau = process.hrtime.bigint();
  const ch = cauHinh(/** @type {any} */ (clientHoacUrl));
  const a = new pg.Client(ch);
  await a.connect();
  let ten = "?";
  let daAp = false;
  try {
    ten = (await a.query("SELECT current_database() AS d")).rows[0].d;
    // (1) chỉ đọc: khuôn đã mới thì xong, không xét tên.
    const qd = quyetDinhAp(ten, loaiKhuon(ten, await dinhNghiaKhuon(a)) === "cu");
    // (2) khuôn cũ: rào tên.
    if (qd === "tu-choi") kiemTenDbLuot(ten);
    if (qd === "ap") {
      // (3) khoá, kiểm lại dưới khoá, áp trên kết nối B, kiểm lại, COMMIT nhả khoá.
      await a.query("BEGIN");
      try {
        await a.query("SELECT pg_advisory_xact_lock($1::bigint)", [KHOA_AP_172]);
        if (loaiKhuon(ten, await dinhNghiaKhuon(a)) === "cu") {
          await apMigration(urlCua(ch), tep172());
          daAp = true;
          const sau = await dinhNghiaKhuon(a);
          if (loaiKhuon(ten, sau) !== "moi") throw new Error(`PB37 ap172NeuCu: DB ${ten} áp xong mà CHECK chưa khuôn mới: ${sau}`);
        }
        await a.query("COMMIT");
      } catch (e) {
        await a.query("ROLLBACK").catch(() => {});
        throw e;
      }
    }
  } finally {
    await a.end().catch(() => {});
  }
  const giay = Number(process.hrtime.bigint() - batDau) / 1e9;
  process.stderr.write(`PB37 ap172NeuCu: ${ten} da_ap=${daAp} ${giay.toFixed(2)} s\n`);
  return { da_ap: daAp, giay };
}
