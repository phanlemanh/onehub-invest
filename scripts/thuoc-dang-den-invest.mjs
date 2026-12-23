#!/usr/bin/env node
/**
 * TT1 — thước «đăng → hiện trên Invest» theo nguồn × ngày đăng (giờ VN). CHỈ ĐỌC DB.
 *
 *   node scripts/thuoc-dang-den-invest.mjs [--ngay YYYY-MM-DD] [--so-ngay N] [--json]
 *
 * Thước Mạnh chốt 24/11: S03 p50 ≤ 15′, p90 ≤ 60′; S06 p50 ≤ 30′, p90 ≤ 2 giờ.
 * Mặc định: 7 ngày trọn gần nhất + hôm nay (`dở ngày`, không tính vào mã thoát).
 * Thoát 0: mọi ô ngày trọn xanh. Thoát 1: có ô `đỏ` hoặc `không có số`. Thoát 2: không đo được (DB, nhật ký sync, cờ).
 * Đầu ra chỉ mang mã S03, S06 (luật 6): không mã tin, tên người bán hay chữ bài.
 *
 * Tin «hiện được» = điều kiện hiện của cổng (VISIBLE), gồm tin S03 thiếu m² có dải diện tích suy ra (HT86); mốc đủ trường của
 * tin ấy tính cả lúc có dải. Mốc «hiện» đọc từ nhật ký sync (`CLOUD_SYNC_LOG`, mặc định pipeline/logs/cloud-sync.log của checkout chính); hằng số
 * điều kiện hiện đọc từ app/src/lib/offers-filters.ts và vocab.generated.ts. Thiết kế:
 * docs/superpowers/specs/2026-11-30-thuoc-dang-den-invest-theo-nguon-design.md.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TEN = "thuoc-dang-den-invest";
const TZ = "Asia/Ho_Chi_Minh";
const SQL_PATH = path.join(ROOT, "pipeline/sql/460_thuoc-do-tre.sql");
export const STATEMENT_TIMEOUT_MS = 300_000;
export const SO_NGAY_MAC_DINH = 7;

/** Thước theo phút (Mạnh chốt 24/11, «Theo đề xuất»). Biên bằng thước là xanh. */
export const THUOC = Object.freeze({ S03: { p50: 15, p90: 60 }, S06: { p50: 30, p90: 120 } });
export const NGUON = Object.freeze(["S03", "S06"]);
export const PHAN = Object.freeze({ xanh: "xanh", do: "đỏ", khongSo: "không có số", doNgay: "dở ngày" });

/** Lỗi không đo được → thoát 2, một dòng lý do. */
export class KhongDoDuoc extends Error {}

// ---------- nhật ký sync ----------

/** Nhật ký sync mặc định: của checkout chính (launchd chạy sync từ đó); worktree không có log riêng thì lần về gốc git chung. */
export function tepLogMacDinh(goc = ROOT) {
  const tai = path.join(goc, "pipeline/logs/cloud-sync.log");
  if (existsSync(tai)) return tai;
  try {
    const chung = execFileSync("git", ["-C", goc, "rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8" }).trim();
    return path.join(path.dirname(chung), "pipeline/logs/cloud-sync.log");
  } catch {
    return tai;
  }
}

/** Dòng lượt xong đời mới: «sync xong <ISO> (run <YYYYMMDDHHMMSS>-<hex>)…». Dòng «sync xong:» đời cũ không có giờ, không khớp. */
const DONG_XONG = /^sync xong (\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z) \(run (\d{14})-[0-9a-f]+\)/;

/** Mã run là giờ UTC lúc lượt bắt đầu (khớp dòng «sync bắt đầu … Z» cùng lượt). */
export function maRunSangGio(ma) {
  const m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(ma);
  if (!m) return null;
  const [, y, mo, d, h, mi, s] = m.map(Number);
  const t = new Date(Date.UTC(y, mo - 1, d, h, mi, s));
  // chặn ngày ảo kiểu 20261131: Date.UTC tự cuộn sang tháng sau
  if (t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== d || t.getUTCHours() !== h) return null;
  return t;
}

/** Đọc các lượt sync đã xong. SYNC FAIL, dòng đời cũ, dòng rác bị bỏ. Trả mảng {bat_dau, xong} theo giờ bắt đầu tăng dần. */
export function docLuotSync(text) {
  const luot = [];
  for (const dong of String(text).split("\n")) {
    const m = DONG_XONG.exec(dong);
    if (!m) continue;
    const xong = new Date(m[1]);
    const batDau = maRunSangGio(m[2]);
    if (!batDau || Number.isNaN(xong.getTime())) continue;
    luot.push({ bat_dau: batDau, xong });
  }
  return luot.sort((a, b) => a.bat_dau - b.bat_dau);
}

/** Lượt «hiện» của một tin: lượt đầu tiên có giờ bắt đầu ≥ mốc đủ trường hiện. Không có → null (chờ sync). */
export function chonLuotHien(luot, sanSang) {
  if (sanSang == null) return null;
  const t = new Date(sanSang).getTime();
  for (const l of luot) if (l.bat_dau.getTime() >= t) return l;
  return null;
}

// ---------- hằng số điều kiện hiện của Invest ----------

function docHang(src, ten, tep) {
  const m = new RegExp(`export const ${ten} = ([0-9_]+);`).exec(src);
  if (!m) throw new KhongDoDuoc(`không đọc được hằng số ${ten} trong ${tep}`);
  return Number(m[1].replaceAll("_", ""));
}

function docDoiTuong(src, ten, tep) {
  const m = new RegExp(`export const ${ten} = \\{([^}]*)\\} as const;`).exec(src);
  if (!m) throw new KhongDoDuoc(`không đọc được hằng số ${ten} trong ${tep}`);
  return Object.fromEntries([...m[1].matchAll(/(\w+): "([^"]*)"/g)].map((x) => [x[1], x[2]]));
}

/**
 * Hằng số của VISIBLE (app/src/lib/offers-public.ts) đọc thẳng từ mã app — không chép tay, nên app đổi ngưỡng thì lệnh theo.
 * `goc` cho test trỏ vào bản sao.
 */
export function docHangSoVisible(goc = ROOT) {
  const tepLoc = "app/src/lib/offers-filters.ts";
  const tepVocab = "app/src/lib/vocab.generated.ts";
  const loc = readFileSync(path.join(goc, tepLoc), "utf8");
  const vocab = readFileSync(path.join(goc, tepVocab), "utf8");
  if (!/export const OFFER_HIDDEN_SOURCES = SOURCE_HIDDEN;/.test(loc)) {
    throw new KhongDoDuoc(`không đọc được hằng số OFFER_HIDDEN_SOURCES trong ${tepLoc}`);
  }
  const an = /export const SOURCE_HIDDEN = \[([^\]]*)\] as const;/.exec(vocab);
  if (!an) throw new KhongDoDuoc(`không đọc được hằng số SOURCE_HIDDEN trong ${tepVocab}`);
  const kind = docDoiTuong(vocab, "KIND", tepVocab);
  const loai = docDoiTuong(vocab, "PROPERTY_TYPE", tepVocab);
  if (!kind.sale || !kind.rent_lt) throw new KhongDoDuoc(`không đọc được KIND.sale/KIND.rent_lt trong ${tepVocab}`);
  if (!loai.unknown) throw new KhongDoDuoc(`không đọc được PROPERTY_TYPE.unknown trong ${tepVocab}`);
  return {
    KIND_SALE: kind.sale,
    KIND_RENT_LT: kind.rent_lt,
    PROPERTY_TYPE_UNKNOWN: loai.unknown,
    OFFER_SALE_MIN_VND: docHang(loc, "OFFER_SALE_MIN_VND", tepLoc),
    OFFER_RENT_MIN_VND: docHang(loc, "OFFER_RENT_MIN_VND", tepLoc),
    OFFER_RENT_MAX_VND: docHang(loc, "OFFER_RENT_MAX_VND", tepLoc),
    OFFER_RECENT_DAYS: docHang(loc, "OFFER_RECENT_DAYS", tepLoc),
    OFFER_HIDDEN_SOURCES: [...an[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]),
  };
}

/** Thứ tự tham số $4…$11 của 460_thuoc-do-tre.sql. */
export function thamSoVisible(h) {
  return [
    h.KIND_SALE,
    h.KIND_RENT_LT,
    h.PROPERTY_TYPE_UNKNOWN,
    h.OFFER_SALE_MIN_VND,
    h.OFFER_RENT_MIN_VND,
    h.OFFER_RENT_MAX_VND,
    h.OFFER_RECENT_DAYS,
    h.OFFER_HIDDEN_SOURCES,
  ];
}

// ---------- ngày, phán, mã thoát ----------

const FMT_NGAY = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });

/** Ngày theo giờ VN, dạng YYYY-MM-DD. */
export function ngayVN(t = new Date()) {
  return FMT_NGAY.format(new Date(t));
}

function congNgay(ngay, k) {
  const t = new Date(`${ngay}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + k);
  return t.toISOString().slice(0, 10);
}

/** Danh sách ngày đăng tăng dần. `--ngay` → đúng ngày đó; không thì `soNgay` ngày trọn trước hôm nay + hôm nay. */
export function cuaSo({ ngay = null, soNgay = SO_NGAY_MAC_DINH, homNay = ngayVN() } = {}) {
  if (ngay) return [ngay];
  const ds = [];
  for (let k = soNgay; k >= 1; k--) ds.push(congNgay(homNay, -k));
  ds.push(homNay);
  return ds;
}

/** Phán một ô nguồn × ngày. Hôm nay luôn `dở ngày`; ngày trọn không có tin → `không có số`; vượt thước → `đỏ`. */
export function phan({ nguon, n, p50, p90 }, laHomNay) {
  if (laHomNay) return PHAN.doNgay;
  if (!n) return PHAN.khongSo;
  const th = THUOC[nguon];
  if (!th) throw new Error(`nguồn ngoài thước: ${nguon}`);
  return p50 > th.p50 || p90 > th.p90 ? PHAN.do : PHAN.xanh;
}

/** Thoát 1 khi có ô ngày trọn `đỏ` hoặc `không có số`; `dở ngày` không tính. */
export function maThoat(dong) {
  return dong.some((d) => d.phan === PHAN.do || d.phan === PHAN.khongSo) ? 1 : 0;
}

const tron1 = (x) => (x == null ? null : Math.round(Number(x) * 10) / 10);

/** Dựng đủ ma trận NGUON × ngày từ dòng SQL; ô SQL không trả về là ngày không có tin. */
export function dungBang(dongSql, ngays, homNay = ngayVN()) {
  const theoKhoa = new Map(dongSql.map((r) => [`${r.nguon}|${r.ngay}`, r]));
  const ra = [];
  for (const nguon of NGUON) {
    for (const ngay of ngays) {
      const r = theoKhoa.get(`${nguon}|${ngay}`) ?? {};
      const o = {
        nguon,
        ngay,
        n: Number(r.n ?? 0),
        p50: r.p50 == null ? null : Number(r.p50),
        p90: r.p90 == null ? null : Number(r.p90),
        p50_san_sang: r.p50_san_sang == null ? null : Number(r.p50_san_sang),
        cho_sync: Number(r.cho_sync ?? 0),
        thieu_moc: Number(r.thieu_moc ?? 0),
        chua_hien: Number(r.chua_hien ?? 0),
      };
      o.phan = phan(o, ngay === homNay);
      ra.push({ ...o, p50: tron1(o.p50), p90: tron1(o.p90), p50_san_sang: tron1(o.p50_san_sang) });
    }
  }
  return ra;
}

const so = (x) => (x == null ? "—" : String(Math.round(x)));

export function inBang(dong) {
  const cot = ["nguồn", "ngày", "n", "p50′", "p90′", "p50 đủ trường′", "chờ sync", "thiếu mốc", "chưa hiện", "phán"];
  const hang = dong.map((d) => [
    d.nguon,
    d.ngay,
    String(d.n),
    so(d.p50),
    so(d.p90),
    so(d.p50_san_sang),
    String(d.cho_sync),
    String(d.thieu_moc),
    String(d.chua_hien),
    d.phan,
  ]);
  const rong = cot.map((c, i) => Math.max(c.length, ...hang.map((h) => h[i].length)));
  const dongIn = (h) => h.map((x, i) => x.padEnd(rong[i])).join("  ").trimEnd();
  const thuoc = NGUON.map((s) => `${s} p50 ≤ ${THUOC[s].p50}′, p90 ≤ ${THUOC[s].p90}′`).join(" · ");
  return [`Thước đăng → hiện trên Invest (phút): ${thuoc}`, dongIn(cot), ...hang.map(dongIn)].join("\n");
}

// ---------- cờ ----------

export function docCo(argv) {
  const co = { ngay: null, soNgay: null, json: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--json") co.json = true;
    else if (a === "--ngay") {
      const v = argv[++i];
      if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v) || congNgay(v, 0) !== v) throw new KhongDoDuoc(`cờ sai: --ngay cần YYYY-MM-DD`);
      co.ngay = v;
    } else if (a === "--so-ngay") {
      const v = argv[++i];
      if (!v || !/^\d{1,2}$/.test(v) || Number(v) > 60) throw new KhongDoDuoc(`cờ sai: --so-ngay cần số nguyên 0–60`);
      co.soNgay = Number(v);
    } else throw new KhongDoDuoc(`cờ sai: ${a.slice(0, 40)}`);
  }
  if (co.ngay && co.soNgay != null) throw new KhongDoDuoc("cờ sai: --ngay và --so-ngay không dùng cùng nhau");
  return co;
}

// ---------- DB ----------

/** Chạy một câu trong giao dịch READ ONLY có statement_timeout. Ghi vào DB qua hàm này thì thất bại. */
export async function chayChiDoc(client, sql, params = []) {
  await client.query("BEGIN READ ONLY");
  try {
    await client.query(`SET LOCAL statement_timeout = ${STATEMENT_TIMEOUT_MS}`);
    const r = await client.query(sql, params);
    await client.query("COMMIT");
    return r;
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  }
}

export function moClient(url = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest") {
  const require = createRequire(path.join(ROOT, "app/package.json"));
  const pg = require("pg");
  return new pg.Client({ connectionString: url, connectionTimeoutMillis: 10_000, application_name: TEN });
}

/** Câu đo và tham số của một cửa sổ ngày. `sql` cho phép đo chạy một bản khác của 460 trên cùng tham số. */
export function cauDo({ ngays, luot, hangSo, sql = readFileSync(SQL_PATH, "utf8") }) {
  const tu = ngays[0];
  const den = ngays[ngays.length - 1];
  // tin sẵn sàng không sớm hơn ngày đăng đầu cửa sổ quá 2 ngày → lượt bắt đầu trước đó không bao giờ là lượt «hiện»
  const tuMs = new Date(`${congNgay(tu, -2)}T00:00:00Z`).getTime();
  const runs = luot.filter((l) => l.bat_dau.getTime() >= tuMs).map((l) => [l.bat_dau.toISOString(), l.xong.toISOString()]);
  return { sql, params: [JSON.stringify(runs), tu, den, ...thamSoVisible(hangSo)] };
}

/** Đo trên một client đã nối. Trả mảng dòng NGUON × ngày đã phán. */
export async function doTre(client, { ngays, luot, hangSo, homNay = ngayVN() }) {
  const { sql, params } = cauDo({ ngays, luot, hangSo });
  const r = await chayChiDoc(client, sql, params);
  return dungBang(r.rows, ngays, homNay);
}

async function main() {
  let co;
  try {
    co = docCo(process.argv.slice(2));
  } catch (e) {
    return thoat2(e.message);
  }
  const tepLog = process.env.CLOUD_SYNC_LOG ?? tepLogMacDinh();
  if (!existsSync(tepLog)) return thoat2(`không đọc được nhật ký sync: tệp vắng (${path.basename(tepLog)})`);
  const luot = docLuotSync(readFileSync(tepLog, "utf8"));
  if (!luot.length) return thoat2("nhật ký sync không có dòng «sync xong» nào có giờ");
  let hangSo;
  try {
    hangSo = docHangSoVisible();
  } catch (e) {
    return thoat2(e.message);
  }
  const homNay = ngayVN();
  const ngays = cuaSo({ ngay: co.ngay, soNgay: co.soNgay ?? SO_NGAY_MAC_DINH, homNay });
  const client = moClient();
  try {
    await client.connect();
  } catch (e) {
    return thoat2(`không nối được DB (${e.code ?? "lỗi nối"})`);
  }
  let dong;
  try {
    dong = await doTre(client, { ngays, luot, hangSo, homNay });
  } catch (e) {
    await client.end().catch(() => {});
    return thoat2(`lỗi truy vấn đo (${e.code ?? "không mã"})`);
  }
  await client.end().catch(() => {});
  process.stdout.write(co.json ? `${JSON.stringify(dong)}\n` : `${inBang(dong)}\n`);
  process.exitCode = maThoat(dong);
}

function thoat2(lyDo) {
  process.stderr.write(`${TEN}: ${lyDo}\n`);
  process.exitCode = 2;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => thoat2(`lỗi không lường (${e?.code ?? e?.name ?? "?"})`));
}
