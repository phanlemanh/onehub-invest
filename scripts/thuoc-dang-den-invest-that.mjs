#!/usr/bin/env node
/**
 * TT1 E9, HT86 E7 — thước trên DB máy thu thật, chỉ đọc. Eval tự phán, không theo mã thoát của lệnh đo (số thật có thể đang đỏ).
 *
 *   node scripts/thuoc-dang-den-invest-that.mjs [--so-ngay N | --cay-sql-cu | --cay-moc-cu]
 *
 * Phần 1: lệnh mặc định (hoặc --so-ngay N, dùng cho chiều đỏ) có số S03 và S06 ở ≥ 5 ngày trọn, xong dưới 120 s.
 * Phần 2: câu đo so với CÂU NỀN tính lại lúc chấm, cùng một ảnh chụp DB. Câu nền viết độc lập với 460: lấy từng tin theo điều kiện
 *   hiện của cổng (rút từ mã app), đọc giờ đăng và dữ kiện thô, tính mốc, lượt «hiện» và phân vị bằng JS. Mỗi nguồn × ngày trọn:
 *   n + chờ sync + thiếu mốc BẰNG số tin cổng; p50, p90 lệch ≤ 10% khi n ≥ 20; thiếu mốc ≤ 1% n.
 *   (Số nền gõ tay tới 07/12 đã bỏ: AC-9 của TT1 cho chụp lại bằng câu nền khi quá hạn.)
 * Phần 3: chiều đỏ trên cùng ảnh chụp: câu đo trước HT86, và câu đo trả mốc về dữ kiện đầu. Kỳ đo mà chính câu nền cho thấy hai cách
 *   ra cùng số thì in «không phân biệt được ở kỳ này», không tính đạt hay đỏ (ca E2 của HT86 giữ chiều ấy trên đồ thử).
 *   --cay-sql-cu, --cay-moc-cu: đưa chính bản cấy ấy vào phần 2 thay câu đo thật, bỏ phần 1 và 3; phải thoát 1 và nêu «S03 <ngày> số tin» / «… p90».
 * Thoát 0 khi đạt, 1 khi có điều kiện đỏ (in tên), 2 khi không đo được. Chỉ in mã nguồn, ngày, số đếm và phút.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { tenDbThu } from "../pipeline/lib/db-thu-chot.mjs";
import { cauCuThamSoMoi, rutVisible } from "./thuoc-dang-den-invest-visible.mjs";
import { NGUON, cauDo, chonLuotHien, cuaSo, docHangSoVisible, docLuotSync, docTepRieng, tepNhatKyDay, dungBang, moClient, ngayVN, tepLogMacDinh } from "./thuoc-dang-den-invest.mjs";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const LENH = path.join(DIR, "thuoc-dang-den-invest.mjs");
const SQL_PATH = path.join(DIR, "../pipeline/sql/460_thuoc-do-tre.sql");
const SHA_TRUOC_HT86 = "284b1ff4d410889b81461d2d4be9fd07b4165617";
const LUAT_DAI = new Set(["dtsr-truc", "dtsr-toa", "dtsr-phan-khu"]);
const TRAN_GIAY = 120;
const BIEN = 0.1;
const N_BIEN = 20;

const url = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
if (tenDbThu(url) !== "oneinvest") {
  console.error(`E9: buộc DB máy thu 'oneinvest', đang trỏ '${tenDbThu(url) || "?"}'`);
  process.exit(2);
}

const args = process.argv.slice(2);
const soNgay = args[0] === "--so-ngay" ? args[1] : null;
const cay = ["--cay-sql-cu", "--cay-moc-cu"].includes(args[0]) ? args[0] : null;
if (args.length && soNgay == null && !cay) {
  console.error(`E9: cờ lạ ${args[0]}`);
  process.exit(2);
}
const loi = [];
// Lỗi không bắt ở phần 2, 3 (DB, nhật ký sync, git show) là «không đo được», không phải «đỏ».
process.on("uncaughtException", (e) => {
  console.error(`E9: không đo được — ${e.code ?? e.message}`);
  process.exit(2);
});

// ---------- phần 1: lệnh mặc định ----------
if (!cay) {
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [LENH, ...(soNgay != null ? ["--so-ngay", soNgay] : []), "--json"], { encoding: "utf8", timeout: 300_000, env: process.env });
  const giay = (Date.now() - t0) / 1000;
  if (r.status !== 0 && r.status !== 1) {
    console.error(`E9: lệnh đo thoát ${r.status}: ${(r.stderr || "").trim()}`);
    process.exit(2);
  }
  const tron = JSON.parse(r.stdout).filter((d) => d.phan !== "dở ngày");
  for (const nguon of NGUON) {
    const coSo = tron.filter((d) => d.nguon === nguon && d.n > 0).length;
    console.log(`E9 lệnh mặc định: ${nguon} có số ở ${coSo} ngày trọn`);
    if (coSo < 5) loi.push(`thiếu ngày trọn: ${nguon} chỉ ${coSo} < 5`);
  }
  console.log(`E9 lệnh mặc định: ${giay.toFixed(1)} s, thoát ${r.status}`);
  if (giay >= TRAN_GIAY) loi.push(`chậm: ${giay.toFixed(1)} s ≥ ${TRAN_GIAY} s`);
}

// ---------- phần 2, 3: câu đo và câu nền trên cùng ảnh chụp ----------
const homNay = ngayVN();
const ngays = cuaSo({ homNay });
const tepLog = process.env.CLOUD_SYNC_LOG ?? tepLogMacDinh();
const rieng = docTepRieng(tepNhatKyDay(tepLog));
const luot = docLuotSync(readFileSync(tepLog, "utf8")).filter((l) => l.bat_dau.getTime() >= Date.parse(`${ngays[0]}T00:00:00Z`) - 2 * 86_400_000);
const hangSo = docHangSoVisible();

async function moAnhChup(anh = null) {
  const c = moClient(url);
  await c.connect();
  await c.query("BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY");
  if (anh) await c.query(`SET TRANSACTION SNAPSHOT '${anh}'`);
  await c.query("SET LOCAL statement_timeout = 300000");
  return c;
}

async function dem(c, sql) {
  const q = cauDo({ ngays, luot, rieng, hangSo, ...(sql ? { sql } : {}) });
  return dungBang((await c.query(q.sql, q.params)).rows, ngays, homNay);
}

/** Phân vị nội suy tuyến tính trên mảng đã xếp (như percentile_cont). */
function phanVi(xep, p) {
  if (!xep.length) return null;
  const i = p * (xep.length - 1);
  const a = Math.floor(i);
  return xep[a] + (i - a) * ((xep[a + 1] ?? xep[a]) - xep[a]);
}

/** Câu nền: Map «nguồn|ngày» → { cong, n, p50, p90, p90MocCu, congCu }. */
async function cauNen(c) {
  await c.query("SET LOCAL jit = off");
  const { rows: tin } = await c.query(
    `SELECT o.source, o.offer_id AS ma, o.originating_system_key AS osk, o.post_ids, coalesce(o.area_m2, 0) <= 0 AS thieu_m2
       FROM sale_offers o WHERE ${rutVisible()} AND o.source = ANY($1) AND o.first_seen >= ($2::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')`,
    [[...NGUON], ngays[0]],
  );
  const s06 = tin.filter((t) => t.source === "S06");
  const s03 = tin.filter((t) => t.source === "S03");
  const post = [...new Set(s03.flatMap((t) => t.post_ids))];
  const dangS06 = new Map((await c.query("SELECT list_id::text AS k, min(list_time) AS luc FROM stg_chotot_ads WHERE list_id = ANY($1::bigint[]) GROUP BY 1", [s06.map((t) => t.osk).filter((x) => /^\d{1,18}$/.test(x))])).rows.map((x) => [x.k, x.luc]));
  const dangS03 = new Map((await c.query("SELECT post_id AS k, min(posted_at) AS luc FROM stg_zalo_posts WHERE post_id = ANY($1) GROUP BY 1", [post])).rows.map((x) => [x.k, x.luc]));
  const khoa = [...s06.map((t) => `S06:${t.osk}`), ...post.map((p) => `S03:${p}`)];
  const dau = new Map();
  for (const x of (await c.query("SELECT subject_key AS k, created_at AS luc FROM field_assertions WHERE retracted_at IS NULL AND subject_key = ANY($1)", [khoa])).rows) {
    if (!dau.has(x.k) || x.luc < dau.get(x.k)) dau.set(x.k, x.luc);
  }
  // dải đầu tiên, kể cả dòng đã rút: đọc mọi dòng diện tích của S03 rồi lọc ở JS
  const dai = new Map();
  for (const x of (await c.query("SELECT subject_key AS k, created_at AS luc, rule_id, value_low FROM field_assertions WHERE field = 'living_area' AND subject_key LIKE 'S03:%'")).rows) {
    if (!LUAT_DAI.has(x.rule_id) || x.value_low == null) continue;
    if (!dai.has(x.k) || x.luc < dai.get(x.k)) dai.set(x.k, x.luc);
  }
  // lượt đẩy riêng theo từng tin (PL22), xếp theo giờ bắt đầu
  const day = new Map();
  for (const l of rieng) for (const ma of l.gui) day.set(ma, [...(day.get(ma) ?? []), l]);
  const somNhat = (ds) => ds.filter(Boolean).reduce((a, b) => (a && a <= b ? a : b), null);
  const o = new Map();
  for (const t of tin) {
    const la3 = t.source === "S03";
    const dang = la3 ? somNhat(t.post_ids.map((p) => dangS03.get(p))) : dangS06.get(t.osk);
    if (!dang) continue;
    const k = `${t.source}|${ngayVN(dang)}`;
    if (!o.has(k)) o.set(k, { cong: 0, congCu: 0, ket: 0, phut: [], phutMocCu: [] });
    const g = o.get(k);
    g.cong++;
    if (!t.thieu_m2) g.congCu++;
    const mocCu = la3 ? somNhat(t.post_ids.map((p) => dau.get(`S03:${p}`))) : dau.get(`S06:${t.osk}`);
    const mocDai = la3 && t.thieu_m2 ? somNhat(t.post_ids.map((p) => dai.get(`S03:${p}`))) : null;
    const moc = mocCu && mocDai && mocDai > mocCu ? mocDai : mocCu;
    for (const [m, vao] of [[moc, g.phut], [mocCu, g.phutMocCu]]) {
      const xong = [luot, la3 ? day.get(t.ma) ?? [] : []].map((ds) => chonLuotHien(ds, m ?? null)?.xong).filter(Boolean);
      if (xong.length) vao.push((Math.min(...xong) - dang) / 60_000);
      else if (la3 && vao === g.phut && Date.now() - dang > 30 * 60_000) g.ket++;
    }
  }
  for (const g of o.values()) {
    for (const ds of [g.phut, g.phutMocCu]) ds.sort((a, b) => a - b);
    Object.assign(g, { n: g.phut.length, p50: phanVi(g.phut, 0.5), p90: phanVi(g.phut, 0.9), p90MocCu: phanVi(g.phutMocCu, 0.9) });
  }
  return o;
}

const lech = (a, b) => a == null || b == null || Math.abs(a - b) > BIEN * b;
/** So bảng câu đo với câu nền; trả tên các ô lệch. */
function soNen(bang, nen, { in: inRa = false } = {}) {
  const ra = [];
  for (const d of bang.filter((x) => x.ngay !== homNay)) {
    const g = nen.get(`${d.nguon}|${d.ngay}`) ?? { cong: 0, ket: 0, n: 0, p50: null, p90: null };
    const ten = `${d.nguon} ${d.ngay}`;
    const tong = d.n + d.cho_sync + d.thieu_moc;
    if (inRa) console.log(`E9 ${ten}: n ${d.n} + chờ sync ${d.cho_sync} + thiếu mốc ${d.thieu_moc} = ${tong} (cổng ${g.cong}); p50 ${d.p50}′ (nền ${g.p50?.toFixed(1)}′); p90 ${d.p90}′ (nền ${g.p90?.toFixed(1)}′)`);
    if (tong !== g.cong) ra.push(`${ten} số tin`);
    if (d.ket_30 != null && d.ket_30 !== g.ket) ra.push(`${ten} số tin kẹt`);
    if (d.n >= N_BIEN && lech(d.p50, g.p50)) ra.push(`${ten} p50`);
    if (d.n >= N_BIEN && lech(d.p90, g.p90)) ra.push(`${ten} p90`);
    if (d.thieu_moc > 0.01 * d.n) ra.push(`${ten} thiếu mốc`);
  }
  return ra;
}

const goc = readFileSync(SQL_PATH, "utf8");
const VE_DAI = "greatest(min(f.created_at), dai.luc)";
if (goc.split(VE_DAI).length !== 2) {
  console.error("E9: câu đo không còn vế mốc dải để dựng chiều đỏ");
  process.exit(2);
}
const sqlCu = cauCuThamSoMoi(execFileSync("git", ["-C", DIR, "show", `${SHA_TRUOC_HT86}:pipeline/sql/460_thuoc-do-tre.sql`], { encoding: "utf8" }));

const sqlMocCu = goc.replace(VE_DAI, "min(f.created_at)");
const sqlDo = { "--cay-sql-cu": sqlCu, "--cay-moc-cu": sqlMocCu }[cay] ?? goc;

const chinh = await moAnhChup();
const { rows: [{ anh }] } = await chinh.query("SELECT pg_export_snapshot() AS anh");
const phu = [await moAnhChup(anh), await moAnhChup(anh)];
try {
  const t1 = Date.now();
  const [[moi, nen], cu, mocCu] = await Promise.all([
    (async () => { const n = await cauNen(chinh); return [await dem(chinh, sqlDo), n]; })(),
    cay ? null : dem(phu[0], sqlCu),
    cay ? null : dem(phu[1], sqlMocCu),
  ]);
  console.log(`E9 câu đo, câu nền${cay ? "" : ", hai chiều đỏ"} trên một ảnh chụp: ${((Date.now() - t1) / 1000).toFixed(1)} s`);
  for (const l of soNen(moi, nen, { in: true })) loi.push(`${l} lệch câu nền`);

  const ngayTron = ngays.filter((x) => x !== homNay).map((x) => [x, nen.get(`S03|${x}`)]).filter(([, g]) => g);
  const chieuDo = (ten, bang, duoi, phanBiet) => {
    if (!bang) return undefined;
    const mong = ngayTron.filter(([, g]) => phanBiet(g)).map(([x]) => `S03 ${x} ${duoi}`);
    if (!mong.length) return console.log(`E9 chiều đỏ «${ten}»: không phân biệt được ở kỳ này (câu nền cho cùng số)`);
    const co = soNen(bang, nen);
    const thieu = mong.filter((x) => !co.includes(x));
    console.log(`E9 chiều đỏ «${ten}»: đỏ đúng ${mong.length - thieu.length}/${mong.length} ô (${mong[0]}…)`);
    if (thieu.length) loi.push(`chiều đỏ «${ten}» không đỏ ở ${thieu.join(", ")}`);
  };
  chieuDo("câu đo trước HT86", cu, "số tin", (g) => g.cong !== g.congCu);
  // lệch 25% trở lên thì sai số làm tròn 0,1′ của bảng không che được biên 10%
  chieuDo("mốc trả về dữ kiện đầu", mocCu, "p90", (g) => g.phutMocCu.length >= N_BIEN && Math.abs(g.p90 - g.p90MocCu) > 0.25 * g.p90);
} finally {
  for (const c of [...phu, chinh]) await c.end().catch(() => {});
}

if (loi.length) {
  for (const l of loi) console.log(`E9 ĐỎ: ${l}`);
  process.exit(1);
}
console.log("E9 ĐẠT");
