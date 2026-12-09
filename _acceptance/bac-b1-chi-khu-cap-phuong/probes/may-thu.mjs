// may-thu.mjs --chay-thu — E6 (AC-6) của hồ sơ bac-b1-chi-khu-cap-phuong: trên DB máy thu (oneinvest :5433) trong MỘT giao dịch rồi
// ROLLBACK: bảng region_type × số tin đủ bốn vế còn lại (đếm độc lập, không gọi offer_core_complete); băm định nghĩa trước; ba lần đo
// xen kẽ thân 056 / 146 của 610 (trọn tệp, DELETE + INSERT), data_level_units() và câu đơn vị DO1; số đơn vị về B0 và tin đủ lõi theo luật mới so
// với đếm độc lập; áp tệp lùi, băm định nghĩa sau = trước. Chỉ chạy dưới khoá s4 của đợt.
// Mặc định ghi bản số ra .acceptance-runs/bac-b1-chi-khu-cap-phuong/so-chay-thu-<giờ UTC>.md: số dữ liệu trôi theo giờ, nên lượt
// chấm, ghim không được đè hồ sơ đã ký (lượt đỏ repin-20261205T180418Z-10634). Cờ --ghi-ho-so ghi ap-may-thu/so-chay-thu.md — chỉ
// dùng ở bước chạy thử lại ngay trước khi áp.
// Thoát 0 khớp hết · 1 lệch · 2 sai cách gọi.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { hostname, homedir, loadavg } from "node:os";
import { join } from "node:path";
import pg from "../../../pipeline/node_modules/pg/lib/index.js";
import { donViHienTai } from "../../../pipeline/do-hang-ngay.mjs";

if (!process.argv.includes("--chay-thu")) { console.error("cách dùng: node may-thu.mjs --chay-thu [--ghi-ho-so]"); process.exit(2); }
const GHI_HO_SO = process.argv.includes("--ghi-ho-so");
const GOC = join(import.meta.dirname, "..", "..", "..");
const HS = join(GOC, "_acceptance/bac-b1-chi-khu-cap-phuong");
const MIG = readFileSync(join(GOC, "db/migrations/146_bac_b1_chi_khu_cap_phuong.sql"), "utf8");
const LUI = readFileSync(join(HS, "ap-may-thu/146-lui.sql"), "utf8");
const URL_ = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
// Soát vòng 3 (P2): chỉ đo trên máy thu. Vai máy đọc như ba-ben.sh (tệp hai-may.env); vai may-phat-trien (M5) thì từ chối — ở đó
// `oneinvest` không phải DB máy thu và số đo không đại diện. Tên DB phải là `oneinvest`.
const TEP_VAI = process.env.HAI_MAY_ENV ?? join(homedir(), ".config/onehub/hai-may.env");
let VAI = "";
// Dòng VAI= cuối cùng thắng (như chep-db-sang-m5-nhan.sh), nhận cả `export VAI=…`.
try { VAI = [...readFileSync(TEP_VAI, "utf8").matchAll(/^(?:export\s+)?VAI=["']?([^"'\n]*)/gm)].at(-1)?.[1] ?? ""; } catch { /* không có tệp vai */ }
if (VAI === "may-phat-trien") { console.error(`may-thu: vai máy ${VAI} — E6 chỉ chạy trên máy thu dưới khoá s4`); process.exit(2); }

const DINH = `SELECT md5(pg_get_functiondef('offer_core_complete(text,text,numeric,numeric,text)'::regprocedure)
  || pg_get_functiondef('offer_data_level(text,text,numeric,numeric,text,boolean)'::regprocedure)) AS h`;
const DOC_LAP = `SELECT o.source, coalesce(a.region_type, '(không khu)') AS loai_khu, count(*)::int AS n FROM sale_offers o
  LEFT JOIN areas a ON a.id = o.area_id
 WHERE coalesce(o.kind <> '', false) AND coalesce(o.property_type <> 'unknown', false) AND coalesce(o.price_vnd > 0, false)
   AND coalesce(o.area_m2 > 0, false) AND coalesce(o.area_id <> '', false) GROUP BY 1, 2 ORDER BY 1, 2`;
const DU_LOI = `SELECT source, count(*) FILTER (WHERE offer_core_complete(kind, property_type, price_vnd, area_m2, area_id))::int AS n
  FROM sale_offers GROUP BY 1 ORDER BY 1`;
const BAC = `SELECT data_level, count(*)::int n FROM data_level_units() GROUP BY 1 ORDER BY 1`;
const SQL610 = readFileSync(join(GOC, "pipeline/sql/610_data_level.sql"), "utf8");   // trọn tệp: DELETE + INSERT, hoàn tác theo giao dịch

const c = new pg.Client({ connectionString: URL_, application_name: "b1-chay-thu" });
await c.connect();
const { rows: [dbr] } = await c.query("SELECT current_database() AS db");
if (dbr.db !== "oneinvest") { console.error(`may-thu: DB ${dbr.db} không phải DB máy thu oneinvest`); await c.end(); process.exit(2); }
// Đối tượng phụ thuộc hai hàm bậc và hàm IMMUTABLE khác gọi chúng — trên chính DB máy thu (soát vòng 3, P2 AC-1/AC-5): phải 0.
const PHU_THUOC = `SELECT
    (SELECT count(*) FROM pg_indexes WHERE indexdef ~ '(offer_core_complete|offer_data_level)')::int AS chi_muc,
    (SELECT count(*) FROM pg_views WHERE definition ~ '(offer_core_complete|offer_data_level)')::int AS view_,
    (SELECT count(*) FROM pg_matviews WHERE definition ~ '(offer_core_complete|offer_data_level)')::int AS view_vat,
    (SELECT count(*) FROM pg_attrdef ad JOIN pg_attribute at ON at.attrelid = ad.adrelid AND at.attnum = ad.adnum
      WHERE at.attgenerated <> '' AND pg_get_expr(ad.adbin, ad.adrelid) ~ '(offer_core_complete|offer_data_level)')::int AS cot_sinh,
    (SELECT count(*) FROM pg_proc p WHERE p.provolatile = 'i' AND p.proname NOT IN ('offer_core_complete', 'offer_data_level')
      AND p.prosrc ~ '(offer_core_complete|offer_data_level)')::int AS ham_immutable_goi`;
const phuThuoc = (await c.query(PHU_THUOC)).rows[0];
// Vòng 2: E6 ở model_evals nên chạy sau mọi lệnh khác; chờ tải 1 phút < 5 tối đa 30 phút, hết chờ vẫn đo, đo một lần.
const batDauCho = Date.now(), taiDau = loadavg()[0];
while (loadavg()[0] >= 5 && Date.now() - batDauCho < 30 * 60_000) await new Promise((r) => setTimeout(r, 15_000));
const taiDo = loadavg()[0];
const phutCho = ((Date.now() - batDauCho) / 60_000).toFixed(1);
const ra = [], lech = [];
let hTruoc;
const gio = async (sql) => { const t = performance.now(); await c.query(sql); return performance.now() - t; };
const trungVi = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
try {
  // REPEATABLE READ: mọi câu đếm trong giao dịch đọc cùng một ảnh dữ liệu. BEGIN trần (READ COMMITTED) làm lượt đỏ
  // repin-20261206T034246Z-86390: lượt nạp S06 ghi tin mới giữa các câu, S06 luật 146 169755 > luật cũ 169750.
  await c.query("BEGIN ISOLATION LEVEL REPEATABLE READ");
  await c.query("SET LOCAL lock_timeout = '5s'");
  await c.query("SET LOCAL statement_timeout = '10min'");
  await c.query("SELECT pg_advisory_xact_lock(56056)");   // cùng khoá với bac-du-lieu.mjs --write; chờ quá lock_timeout thì dừng
  hTruoc = (await c.query(DINH)).rows[0].h;
  const bang = (await c.query(DOC_LAP)).rows;
  const duCu = Object.fromEntries((await c.query(DU_LOI)).rows.map((r) => [r.source, r.n]));
  const bacCu = Object.fromEntries((await c.query(BAC)).rows.map((r) => [r.data_level, r.n]));
  const t = { "610": { cu: [], moi: [] }, data_level_units: { cu: [], moi: [] }, "câu đơn vị DO1": { cu: [], moi: [] } };
  for (let i = 0; i < 3; i++) {
    for (const ban of ["cu", "moi"]) {
      if (ban === "moi") await c.query(MIG); else await c.query(LUI);
      t["610"][ban].push(await gio(SQL610));
      t.data_level_units[ban].push(await gio("SELECT count(*) FROM data_level_units()"));
      const t0 = performance.now();   // câu DO1 thật (donViHienTai), kèm CORE_SQL cũ hay mới, không phải câu thay thế
      const dv = await donViHienTai(c, ban === "cu" ? { dotBien: "core-luat-cu" } : {});
      t["câu đơn vị DO1"][ban].push(performance.now() - t0);
      if (!dv.size) lech.push("donViHienTai không trả đơn vị nào");
    }
  }
  // Lượt cuối của vòng là thân 146.
  const duMoi = Object.fromEntries((await c.query(DU_LOI)).rows.map((r) => [r.source, r.n]));
  const bacMoi = Object.fromEntries((await c.query(BAC)).rows.map((r) => [r.data_level, r.n]));
  const { rows: anh } = await c.query("SELECT data_level, sum(n)::int AS n FROM data_level_snapshot WHERE snap_date = current_date GROUP BY 1");
  const anhMoi = Object.fromEntries(anh.map((r) => [r.data_level, r.n]));
  for (const b of new Set([...Object.keys(bacMoi), ...Object.keys(anhMoi)]))
    if ((anhMoi[b] ?? 0) !== (bacMoi[b] ?? 0)) lech.push(`610 đã ghi ${b}: ảnh chụp ${anhMoi[b] ?? 0} · data_level_units ${bacMoi[b] ?? 0}`);
  const mong = {};
  for (const r of bang) if (r.loai_khu === "submarket") mong[r.source] = (mong[r.source] ?? 0) + r.n;
  for (const s of Object.keys(duCu)) if ((duMoi[s] ?? 0) !== (mong[s] ?? 0)) lech.push(`đủ lõi ${s}: hàm ${duMoi[s]} · đếm độc lập ${mong[s] ?? 0}`);
  const veB0 = (bacMoi.B0 ?? 0) - (bacCu.B0 ?? 0);
  const roi = Object.entries(duCu).reduce((s, [k, v]) => s + v - (duMoi[k] ?? 0), 0);
  const roiDocLap = Object.entries(duCu).reduce((s, [k, v]) => s + v - (mong[k] ?? 0), 0);
  if (veB0 !== roiDocLap) lech.push(`đơn vị về B0 ${veB0} khác đếm độc lập ${roiDocLap}`);
  for (const s of ["S05", "S06"]) if ((duMoi[s] ?? 0) !== (duCu[s] ?? 0)) lech.push(`${s} đổi số: ${duCu[s]} → ${duMoi[s]}`);
  await c.query(LUI);
  const hSau = (await c.query(DINH)).rows[0].h;
  if (hSau !== hTruoc) lech.push(`định nghĩa sau tệp lùi khác trước khi áp (${hTruoc} → ${hSau})`);
  for (const [k, v] of Object.entries(phuThuoc)) if (v !== 0) lech.push(`đối tượng phụ thuộc ${k}: ${v} (phải 0)`);
  ra.push(`Máy ${hostname()} · vai ${VAI || "(không có tệp vai)"} · DB ${dbr.db}`,
    `Đối tượng phụ thuộc hai hàm bậc trên DB này: ${Object.entries(phuThuoc).map(([k, v]) => `${k} ${v}`).join(", ")}`,
    `Chờ máy yên ${phutCho} phút (tải lúc vào ${taiDau.toFixed(1)}, lúc đo ${taiDo.toFixed(1)}, ngưỡng 5, trần chờ 30 phút)`, `Đo lúc ${new Date().toISOString()} · tải 1 phút ${loadavg()[0].toFixed(1)} · giao dịch ROLLBACK, lock_timeout 5s, statement_timeout 10 phút`, "",
    "## Loại khu × tin đủ bốn vế còn lại (đếm độc lập)", "", "| Nguồn | Loại khu | Tin |", "|---|---|---|",
    ...bang.map((r) => `| ${r.source} | ${r.loai_khu} | ${r.n} |`), "",
    "## Tin đủ lõi theo nguồn", "", "| Nguồn | Luật cũ | Luật 146 | Đếm độc lập (khu cấp phường) |", "|---|---|---|---|",
    ...Object.keys(duCu).map((s) => `| ${s} | ${duCu[s]} | ${duMoi[s] ?? 0} | ${mong[s] ?? 0} |`), "",
    `Đơn vị về B0: ${veB0} (B0 ${bacCu.B0 ?? 0} → ${bacMoi.B0 ?? 0}; B1 ${bacCu.B1 ?? 0} → ${bacMoi.B1 ?? 0}; B2 ${bacCu.B2 ?? 0} → ${bacMoi.B2 ?? 0}) · tin rơi khỏi đủ lõi: ${roi}`, "",
    "## Thời gian (ms, trung vị ba lần xen kẽ)", "", "| Câu | Thân 056 | Thân 146 | Đổi |", "|---|---|---|---|");
  for (const [k, v] of Object.entries(t)) {
    const a = trungVi(v.cu), b = trungVi(v.moi), d = (b - a) / a;
    ra.push(`| ${k} | ${a.toFixed(0)} | ${b.toFixed(0)} | ${(d * 100).toFixed(1)}% |`);
    // Trần lối A (Hỏi-2): chậm hơn 056 không quá 60% VÀ không quá 1,5 s mỗi câu; câu đơn vị DO1 chỉ trần 60%
    // (Mạnh bỏ trần 2,5 s ngày 08/12: thân câu tăng theo dữ liệu nên trần giây tuyệt đối đỏ dần).
    const tran = k === "câu đơn vị DO1" ? Infinity : 1500;
    if (d > 0.6 || b - a > tran) lech.push(`${k} chậm ${(d * 100).toFixed(1)}%, +${(b - a).toFixed(0)} ms (trần 60%${Number.isFinite(tran) ? ` và ${tran} ms` : ""})`);
  }
  ra.push("", `Băm định nghĩa trước áp ${hTruoc} · sau tệp lùi ${hSau}`);
} finally {
  await c.query("ROLLBACK").catch(() => {});
  const { rows: [v] } = await c.query("SELECT provolatile FROM pg_proc WHERE proname = 'offer_core_complete'");
  const { rows: [sr] } = await c.query(DINH);
  if (v.provolatile !== "i" || (hTruoc && sr.h !== hTruoc)) lech.push(`sau ROLLBACK DB máy thu đổi: provolatile '${v.provolatile}', băm ${sr.h} ≠ ${hTruoc}`);
  ra.push(`Sau ROLLBACK, offer_core_complete trên DB máy thu: provolatile '${v.provolatile}'`);
  await c.end().catch(() => {});
}
const bao = ["# Số chạy thử — áp 146 + 610 + tệp lùi trong một giao dịch lùi trên DB máy thu", "",
  `Lệnh \`node _acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs --chay-thu${GHI_HO_SO ? " --ghi-ho-so" : ""}\` (E6).`, "", ...ra, "",
  lech.length ? `KẾT: LỆCH — ${lech.join(" · ")}` : "KẾT: KHỚP"].join("\n");
let dich = join(HS, "ap-may-thu/so-chay-thu.md");
if (!GHI_HO_SO) {
  const thuMuc = join(GOC, ".acceptance-runs/bac-b1-chi-khu-cap-phuong");
  mkdirSync(thuMuc, { recursive: true });
  dich = join(thuMuc, `so-chay-thu-${new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z")}.md`);
}
writeFileSync(dich, bao + "\n");
console.error(`may-thu: ghi ${dich}`);
console.log(bao);
process.exit(lech.length ? 1 : 0);
