#!/usr/bin/env node
// do-may-thu.mjs — E8 (AC-8) của NG0, gọi qua do-may-thu.sh trên DB thử chép từ DB máy thu (oneinvest_ng0_do_*), không ghi
// `oneinvest`. Trình tự:
//   1. Đếm độc lập TRƯỚC giao dịch bằng probes/dem-doc-lap.sql (SQL viết riêng, không gọi lib): cặp một–một S06 đủ điều kiện, cặp
//      môi giới đủ điều kiện, môi giới mang SĐT, người 0 tin, số dùng chung. Cặp đếm theo tin nên không đổi qua bước 3.
//   2. BEGIN. Công tắc S06 phải đang tắt (probe đo lần bật đầu).
//   3. Dựng đuổi kịp một lượt với công tắc hiện hành (S06 tắt): bản chép có thể có tin chưa qua lượt dựng đêm; không đuổi kịp thì
//      người mới của lượt bật lẫn vào phép «người 0 tin giảm đúng bằng số gộp». Đếm mốc.
//   4. Ghi dòng công tắc bật S06 + dungNguoi (đo thời gian). Đếm sau bằng dem-doc-lap.sql và bằng bộ dựng (nguoiCuoi của lib).
//   5. ROLLBACK. In bảng, xét điều kiện E8, soát năm mục của ap-may-thu.md.
// Cờ --khong-s06: bộ dựng lấy từ bản chép lib bỏ S06 khỏi NGUON_GOP (đối chứng) — phải thoát khác 0, thông điệp nêu số sau = trước.
// Thoát: 0 đạt · 1 không đạt · 2 DB không phải DB thử oneinvest_ng0_do_* · 3 công tắc S06 đã bật trên bản chép.
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HO_SO = join(dirname(fileURLToPath(import.meta.url)), "..");
const GOC = join(HO_SO, "../..");
const LIB = join(GOC, "pipeline/lib");
const DEM_DOC_LAP = readFileSync(join(HO_SO, "probes/dem-doc-lap.sql"), "utf8");
export const MAU_DB_THU = /^oneinvest_ng0_do_[a-z0-9_]+$/;
const NGUON_KHAC = ["S03", "S05"];

/** Lời từ chối khi tên DB không phải DB thử của probe; null khi được chạy. */
export function tuChoiDb(ten) {
  return MAU_DB_THU.test(ten ?? "") ? null : `do-may-thu: DB «${ten ?? "(không có)"}» không phải DB thử oneinvest_ng0_do_* — chạy qua probes/do-may-thu.sh`;
}

const MUC_AP = [
  ["1", /^## 1\. Lệnh áp/m, "Lệnh áp"],
  ["2", /^## 2\. Số chạy thử/m, "Số chạy thử"],
  ["3", /^## 3\. Sao lưu trước/m, "Sao lưu trước"],
  ["4", /^## 4\. Cách lùi/m, "Cách lùi"],
  ["5", /^## 5\. Lệnh kiểm sau/m, "Lệnh kiểm sau"],
];
/** Năm mục của hồ sơ áp: mỗi mục phải có tiêu đề và thân không rỗng. Trả danh sách lỗi, mỗi mục thiếu một dòng. */
export function kiemApMayThu(md) {
  const loi = [];
  for (const [so, mau, ten] of MUC_AP) {
    const m = mau.exec(md ?? "");
    if (!m) { loi.push(`ap-may-thu.md thiếu mục ${so}. ${ten}`); continue; }
    const sau = md.slice(m.index + m[0].length);
    const xuong = sau.indexOf("\n");
    const conLai = xuong < 0 ? "" : sau.slice(xuong + 1);
    const ke = conLai.search(/^## /m);
    const than = ke < 0 ? conLai : conLai.slice(0, ke);
    if (!than.trim()) loi.push(`ap-may-thu.md mục ${so}. ${ten} rỗng`);
  }
  return loi;
}

/**
 * Điều kiện E8 — hàm thuần trên các số đã đếm. `truoc`, `moc`, `sau`: kết quả dem-doc-lap.sql (khoá «chi_so|nguon»);
 * `boDungMoc`, `boDungSau`: môi giới mang SĐT theo bộ dựng; `kq0`, `kq1`: kết quả dungNguoi lượt đuổi kịp và lượt bật;
 * `gopKhacMoc`, `gopKhacSau`: số người merged của S03/S05 trước và sau lượt bật.
 */
export function phanXu({ truoc, moc, sau, boDungMoc, boDungSau, kq0, kq1, gopKhacMoc, gopKhacSau, apMd }) {
  const loi = [];
  const gop = kq1.theo_nguon?.S06?.gop ?? 0;
  const capDu = truoc["cap_mot_mot_du|S06"];
  const capMg = truoc["cap_moi_gioi_du|S06"];
  const mgTruoc = truoc["moi_gioi_mang_sdt|S06"];
  if (boDungSau.S06 === boDungMoc.S06) loi.push(`môi giới S06 mang SĐT sau = trước (${boDungSau.S06}) — lượt bật S06 không gộp người nào`);
  if (!(gop > 0)) loi.push(`số gộp S06 = ${gop} (đối chứng dương: bản chép phải có cặp để gộp)`);
  if (gop !== capDu) loi.push(`số gộp S06 ${gop} ≠ số cặp một–một đủ điều kiện đếm độc lập trước giao dịch ${capDu}`);
  if (moc["cap_mot_mot_du|S06"] !== capDu) loi.push(`cặp một–một đủ điều kiện lệch qua lượt đuổi kịp: ${capDu} → ${moc["cap_mot_mot_du|S06"]}`);
  if (boDungSau.S06 !== mgTruoc + capMg) {
    loi.push(`môi giới S06 mang SĐT sau ${boDungSau.S06} ≠ trước ${mgTruoc} + số cặp môi giới đủ điều kiện ${capMg}`);
  }
  if (boDungSau.S06 !== sau["moi_gioi_mang_sdt|S06"]) {
    loi.push(`môi giới S06 mang SĐT sau: bộ dựng ${boDungSau.S06} ≠ đếm độc lập sau ${sau["moi_gioi_mang_sdt|S06"]}`);
  }
  const giam = moc["nguoi_0_tin|S06"] - sau["nguoi_0_tin|S06"];
  if (giam !== gop) loi.push(`người 0 tin S06 giảm ${giam} ≠ số gộp ${gop}`);
  if (sau["gop_so_dung_chung|S06"] !== 0) loi.push(`${sau["gop_so_dung_chung|S06"]} người của số dùng chung bị gộp`);
  for (const s of NGUON_KHAC) {
    const cho0 = kq0.theo_nguon?.[s]?.gop_cho ?? 0;
    const cho1 = kq1.theo_nguon?.[s]?.gop_cho ?? 0;
    if (cho0 !== cho1) loi.push(`gop_cho ${s} đổi ${cho0} → ${cho1}`);
    if ((kq1.theo_nguon?.[s]?.gop ?? 0) !== 0) loi.push(`lượt bật S06 gộp ${kq1.theo_nguon[s].gop} người ${s}`);
    if (gopKhacMoc[s] !== gopKhacSau[s]) loi.push(`người merged ${s} đổi ${gopKhacMoc[s]} → ${gopKhacSau[s]}`);
  }
  loi.push(...kiemApMayThu(apMd));
  return loi;
}

const CHEP = ["danh-ba-nguoi.mjs", "the-duyet-nguoi.mjs"];
/** Lib thật, hoặc (--khong-s06) bản chép trong thư mục tạm bỏ S06 khỏi NGUON_GOP. */
async function napLib(khongS06) {
  if (!khongS06) return { L: await import(pathToFileURL(join(LIB, "danh-ba-nguoi.mjs")).href), don: () => {} };
  const nha = mkdtempSync(join(tmpdir(), "ng0-khong-s06-"));
  const tu = `export const NGUON_GOP = Object.freeze(["S03", "S05", "S06"]);`;
  for (const ten of CHEP) {
    let ma = readFileSync(join(LIB, ten), "utf8");
    if (ten === "danh-ba-nguoi.mjs") {
      if (ma.split(tu).length !== 2) throw new Error("do-may-thu: đột biến --khong-s06 lệch mã NGUON_GOP");
      ma = ma.replace(tu, () => `export const NGUON_GOP = Object.freeze(["S03", "S05"]);`);
    }
    ma = ma.replace(/from "\.\/([\w.-]+)"/g, (m, f) => (CHEP.includes(f) ? m : `from "${pathToFileURL(join(LIB, f)).href}"`));
    writeFileSync(join(nha, ten), ma);
  }
  return { L: await import(pathToFileURL(join(nha, "danh-ba-nguoi.mjs")).href), don: () => rmSync(nha, { recursive: true, force: true }) };
}

async function demDocLap(c) {
  const m = {};
  for (const r of (await c.query(DEM_DOC_LAP)).rows) m[`${r.chi_so}|${r.nguon}`] = r.so;
  return m;
}

/** Bên bộ dựng: người cuối (nguoiCuoi của lib) có bí danh sdt trong chuỗi và ≥ 5 vai sống, theo nguồn. */
async function moiGioiBoDung(c, L) {
  const gopVao = new Map((await c.query(`SELECT party_key, merged_into FROM parties WHERE status = 'merged'`)).rows.map((r) => [r.party_key, r.merged_into]));
  const nguon = new Map((await c.query(`SELECT party_key, source FROM parties`)).rows.map((r) => [r.party_key, r.source]));
  const vai = new Map((await c.query(`SELECT party_key, count(*)::int AS n FROM party_roles WHERE retracted_at IS NULL GROUP BY 1`)).rows.map((r) => [r.party_key, r.n]));
  const coSdt = new Set((await c.query(`SELECT object_key FROM registry_aliases WHERE kind = 'sdt' AND retired_at IS NULL`)).rows.map((r) => L.nguoiCuoi(gopVao, r.object_key)));
  const kq = { S03: 0, S05: 0, S06: 0 };
  for (const k of coSdt) if ((vai.get(k) ?? 0) >= 5) kq[nguon.get(k)] = (kq[nguon.get(k)] ?? 0) + 1;
  return kq;
}

async function gopKhac(c) {
  const { rows } = await c.query(`SELECT source, count(*)::int AS n FROM parties WHERE status = 'merged' AND source = ANY($1) GROUP BY 1`, [NGUON_KHAC]);
  return Object.fromEntries(NGUON_KHAC.map((s) => [s, rows.find((r) => r.source === s)?.n ?? 0]));
}

async function main() {
  const khongS06 = process.argv.includes("--khong-s06");
  const url = process.env.DATABASE_URL;
  let ten = null;
  try { ten = new URL(url).pathname.replace(/^\//, ""); } catch { /* url rỗng hay sai dạng */ }
  const chan = tuChoiDb(ten);
  if (chan) { console.error(chan); process.exitCode = 2; return; }
  const pg = createRequire(join(GOC, "pipeline/package.json"))("pg");
  const that = await import(pathToFileURL(join(LIB, "danh-ba-nguoi.mjs")).href);
  const { L, don } = await napLib(khongS06);
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    const db = (await c.query("SELECT current_database() AS d")).rows[0].d;
    const chanDb = tuChoiDb(db);
    if (chanDb) { console.error(chanDb); process.exitCode = 2; return; }
    console.log(`do-may-thu: DB ${db}${khongS06 ? " · ĐỐI CHỨNG --khong-s06 (bộ dựng bỏ S06 khỏi NGUON_GOP)" : ""}`);
    const truoc = await demDocLap(c);
    let s;
    await c.query("BEGIN");
    try {
      const ct0 = await L.congTacGop(c);
      if (ct0.S06 === "bat") {
        console.error("do-may-thu: công tắc S06 đã bật trên bản chép — probe chỉ đo lần bật đầu");
        process.exitCode = 3;
        return;
      }
      const kq0 = await L.dungNguoi(c, { runId: "ng0-do-may-thu-duoi-kip", out: () => {} });
      const moc = await demDocLap(c);
      const boDungMoc = await moiGioiBoDung(c, L);
      const gopKhacMoc = await gopKhac(c);
      // Dòng công tắc ghi bằng lib thật (đột biến --khong-s06 chỉ ở bộ dựng, không ở dòng công tắc).
      await that.ghiCongTac(c, { bat: true, lyDo: "NG0 probe E8 — trong giao dịch ROLLBACK", nguon: ["S06"] });
      const t0 = Date.now();
      const kq1 = await L.dungNguoi(c, { runId: "ng0-do-may-thu-bat", out: () => {} });
      const ms = Date.now() - t0;
      const sau = await demDocLap(c);
      const boDungSau = await moiGioiBoDung(c, L);
      const gopKhacSau = await gopKhac(c);
      s = { truoc, moc, sau, boDungMoc, boDungSau, kq0, kq1, gopKhacMoc, gopKhacSau, ms };
    } finally {
      await c.query("ROLLBACK").catch(() => {});
    }
    const { truoc: t, moc, sau, kq0, kq1, ms } = s;
    const gop = kq1.theo_nguon?.S06?.gop ?? 0;
    const dong = [
      ["đếm độc lập trước giao dịch: cặp một–một S06 đủ điều kiện", t["cap_mot_mot_du|S06"]],
      ["đếm độc lập trước giao dịch: cặp môi giới S06 đủ điều kiện", t["cap_moi_gioi_du|S06"]],
      ["đếm độc lập trước giao dịch: môi giới S06 mang SĐT", t["moi_gioi_mang_sdt|S06"]],
      ["lượt đuổi kịp: người mới · gộp · gop_cho S06", `${kq0.nguoi_moi} · ${kq0.gop} · ${kq0.theo_nguon?.S06?.gop_cho ?? 0}`],
      ["số gộp S06 (lượt bật)", gop],
      ["môi giới S06 mang SĐT trước → sau (bộ dựng)", `${s.boDungMoc.S06} → ${s.boDungSau.S06}`],
      ["môi giới S06 mang SĐT sau (đếm độc lập)", sau["moi_gioi_mang_sdt|S06"]],
      ["người 0 tin S06 trước giao dịch · mốc → sau", `${t["nguoi_0_tin|S06"]} · ${moc["nguoi_0_tin|S06"]} → ${sau["nguoi_0_tin|S06"]}`],
      ["số dùng chung S06: số · cặp · người bị gộp", `${sau["so_dung_chung|S06"]} · ${sau["cap_so_dung_chung|S06"]} · ${sau["gop_so_dung_chung|S06"]}`],
      ...NGUON_KHAC.map((x) => [`gop_cho ${x} đuổi kịp → bật · merged mốc → sau`,
        `${kq0.theo_nguon?.[x]?.gop_cho ?? 0} → ${kq1.theo_nguon?.[x]?.gop_cho ?? 0} · ${s.gopKhacMoc[x]} → ${s.gopKhacSau[x]}`]),
      ["thời gian dungNguoi lượt bật", `${(ms / 1000).toFixed(1)} s`],
      ["ROLLBACK", "xong — bản chép không đổi"],
    ];
    for (const [k, v] of dong) console.log(`| ${k} | ${v} |`);
    let apMd = "";
    try { apMd = readFileSync(join(HO_SO, "ap-may-thu.md"), "utf8"); } catch { /* thiếu tệp: năm mục đều báo thiếu */ }
    const loi = phanXu({ ...s, apMd });
    for (const l of loi) console.log(`KHÔNG ĐẠT: ${l}`);
    console.log(loi.length ? `do-may-thu: KHÔNG ĐẠT (${loi.length})` : "do-may-thu: ĐẠT");
    process.exitCode = loi.length ? 1 : 0;
  } finally {
    await c.end();
    don();
  }
}

const isMain = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) main().catch((e) => { console.error(e); process.exit(1); });
