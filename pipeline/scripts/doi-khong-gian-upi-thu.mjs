#!/usr/bin/env node
// doi-khong-gian-upi-thu.mjs — PB37 đổi không gian tên mã nhà (data-api-doi-khong-gian-ma-nha) AC-7 · E7: chạy thử migration 172
// và tệp lùi trên một DB TẠM chép từ bản chép DB máy thu ở M5, ghi số vào probes/chay-thu.json và bảng số của ap-may-thu.md.
//
//   node pipeline/scripts/doi-khong-gian-upi-thu.mjs --ban-chep-m5   chạy thật: tự gọi lại chính nó dưới
//        `bash db/db-thu.sh oneinvest_suite_pb37thu --chay … --trong-db` (DB tạm chép bản mẫu của db-thu, xoá khi dừng)
//   … --pha-lui      như --ban-chep-m5 nhưng dùng bản lùi chép tạm bỏ bước field_provenance — chiều đỏ, phải exit 1
//                    «PB37 lùi lệch băm: sale_offer_records.field_provenance»; không ghi json, không ghi hồ sơ
//   … --soat-ho-so   không DB: dựng lại bảng từ probes/chay-thu.json, so với bảng giữa hai dấu mốc của ap-may-thu.md
//   … --trong-db     (nội bộ) chạy trong DB tạm mà db-thu.sh trỏ DATABASE_URL tới
//
// Mã thoát: 0 xanh · 1 đỏ (số lệch, lùi lệch băm, hồ sơ lệch json) · 2 rào máy (không phải máy phát triển, hay đích là DB máy thu).
// Rào máy đọc ~/.config/onehub/hai-may.env (HAI_MAY_ENV thay được): VAI phải là may-phat-trien; nguồn chép của db-thu
// (DB_THU_NGUON) phải là bản chép DB máy thu oneinvest_may_thu*. Tệp này không ghi tên máy hay địa chỉ nào.
// Tầng A: json và hồ sơ chỉ mang các ô của bảng phủ ca (bốn cột, ba view, tổng số bảng, tổng số dòng); tên bảng ngoài bốn cột chỉ
// in khi là lỗi, và tên bảng stg_* luôn bị che thành băm.
// Không chép tay tiền tố mã nhà nào (ca quét PB37-AC-1): tiền tố mới lấy từ KHONG_GIAN_UPI, tiền tố cũ ghép lúc chạy.
import { spawnSync, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import pg from "pg";

import { KHONG_GIAN_UPI } from "../lib/danh-ba-vat-the.mjs";
import { bamDongDoi, demBonCot, demSoDong, demView, quetMoiCot } from "../lib/quet-tien-to-upi.mjs";

const TEP_NAY = fileURLToPath(import.meta.url);
const GOC = path.resolve(path.dirname(TEP_NAY), "../..");
const HO_SO = path.join(GOC, "_acceptance/data-api-doi-khong-gian-ma-nha");
export const TEP_JSON = path.join(HO_SO, "probes/chay-thu.json");
export const TEP_HO_SO = path.join(HO_SO, "ap-may-thu.md");
const TEP_LUI = path.join(HO_SO, "lui/lui.sql");
const MIGRATION = path.join(GOC, "db/migrations/172_doi_khong_gian_upi.sql");

export const TIEN_TO_MOI = KHONG_GIAN_UPI;
export const TIEN_TO_CU = ["urn", "one" + "hub", "upi", ""].join(":");
export const DB_TAM = "oneinvest_suite_pb37thu"; // db-thu.sh nối thêm _<pid>
export const MOC_MO = "<!-- PB37-SO-CHAY-THU -->";
export const MOC_DONG = "<!-- /PB37-SO-CHAY-THU -->";
const CONTAINER = "one-invest-db"; // cụm PostGIS của máy, như db/db-thu.sh

export const LOI_RAO_DB = "PB37 chạy thử: DATABASE_URL trỏ DB máy thu";

// ---------- phần thuần (test ở doi-khong-gian-upi-thu.test.mjs) ----------

/** Đọc tệp vai máy kiểu hai-may.env: dòng `KHOA=giá trị` hay `export KHOA=giá trị`, bỏ nháy, CR, chú thích. */
export function docVaiMay(noiDung) {
  const ket = {};
  for (const dong of String(noiDung ?? "").split("\n")) {
    const m = dong.replace(/\r$/, "").match(/^\s*(?:export\s+)?([A-Z0-9_]+)=(.*)$/);
    if (!m) continue;
    ket[m[1]] = m[2].replace(/\s+#.*$/, "").trim().replace(/^["']|["']$/g, "");
  }
  return ket;
}

/** Tên DB và máy chủ của một URL postgres; URL hỏng → null. */
export function tachUrlDb(url) {
  try {
    const u = new URL(url);
    return { host: u.hostname, cong: u.port, db: decodeURIComponent(u.pathname.replace(/^\//, "")), hostThamSo: u.searchParams.get("host") };
  } catch {
    return null;
  }
}

const laDbMayThu = (db) => db === "oneinvest" || /^oneinvest_may_thu/.test(db);
const laMayLocal = (h) => h === "localhost" || h === "127.0.0.1" || h === "[::1]" || h === "::1";

/**
 * Rào máy cho --ban-chep-m5 / --pha-lui (thuần). `vai`, `dbThuNguon` đọc từ tệp vai máy (biến môi trường DB_THU_NGUON thắng);
 * `databaseUrl` là DATABASE_URL của phiên (có thể trống). Trả thông điệp lỗi hay null.
 */
export function raoMay({ vai, databaseUrl, dbThuNguon }) {
  if (vai !== "may-phat-trien") return LOI_RAO_DB;
  if (databaseUrl) {
    const u = tachUrlDb(databaseUrl);
    if (!u || laDbMayThu(u.db) || !laMayLocal(u.host) || u.hostThamSo) return LOI_RAO_DB;
  }
  if (!/^oneinvest_may_thu[a-z0-9_]*$/.test(dbThuNguon ?? "")) {
    return "PB37 chạy thử: nguồn chép của db-thu (DB_THU_NGUON) phải là bản chép DB máy thu oneinvest_may_thu";
  }
  return null;
}

/** Rào cho --trong-db (thuần): chỉ chạy trên DB tạm oneinvest_suite_pb37thu_<pid> ở máy này. */
export function raoDbTam({ vai, databaseUrl }) {
  if (vai !== "may-phat-trien") return LOI_RAO_DB;
  const u = databaseUrl ? tachUrlDb(databaseUrl) : null;
  if (!u || laDbMayThu(u.db) || !laMayLocal(u.host) || u.hostThamSo) return LOI_RAO_DB;
  if (!new RegExp(`^${DB_TAM}_[0-9]+$`).test(u.db)) return `PB37 chạy thử: --trong-db chỉ chạy trên DB tạm ${DB_TAM}_*`;
  return null;
}

/** Bản lùi chiều đỏ (thuần): bỏ câu UPDATE sale_offer_records và hai dòng tự kiểm field_provenance. Mỗi chỗ phải khớp đúng một lần. */
export function phaLui(sql) {
  const bo = [
    /^UPDATE sale_offer_records\b[\s\S]*?;\n/gm,
    /^[ \t]*SELECT count\(\*\) INTO n FROM sale_offer_records\b[^\n]*\n[^\n]*field_provenance[^\n]*\n/gm,
  ];
  let ra = sql;
  for (const re of bo) {
    const so = (ra.match(re) ?? []).length;
    if (so !== 1) throw new Error(`PB37 --pha-lui: mẫu ${re} khớp ${so} lần trong lui.sql (cần đúng 1)`);
    ra = ra.replace(re, "");
  }
  return ra;
}

/** Che tên bảng có thể mang tên nguồn: bảng stg_* thành stg_#<8 ký tự băm>. */
export function tenAnToan(bang) {
  const ten = bang.includes(".") ? bang.slice(bang.lastIndexOf(".") + 1) : bang;
  if (!ten.startsWith("stg_")) return bang;
  return `stg_#${createHash("sha256").update(bang).digest("hex").slice(0, 8)}`;
}

export const BON_COT = Object.freeze([
  ["buildings_upi", "buildings.upi"],
  ["fa_value", "field_assertions.value"],
  ["fa_value_key", "field_assertions.value_key"],
  ["sor_provenance", "sale_offer_records.field_provenance"],
]);
export const BA_VIEW = Object.freeze(["offer_building", "offer_registry_link", "registry_buildings"]);
// Bảng của bamDongDoi → ô của bảng phủ ca, để thông điệp lùi lệch gọi đúng tên cột.
export const COT_CUA_BAM = Object.freeze({
  buildings: "buildings.upi",
  field_assertions: "field_assertions.value",
  sale_offer_records: "sale_offer_records.field_provenance",
});

/** Tổng hợp số dòng (thuần): { so_bang, tong_so_dong } từ { "schema.bang": n }. */
export const tongSoDong = (m) => ({ so_bang: Object.keys(m).length, tong_so_dong: Object.values(m).reduce((a, b) => a + b, 0) });

/** Bảng nào số dòng lệch giữa hai lần đếm (thuần), tên đã che. */
export function bangLechSoDong(a, b) {
  const ten = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
  return ten.filter((t) => a[t] !== b[t]).map(tenAnToan);
}

/**
 * So số ba pha (thuần). Đầu vào: { truoc, sau, sauLui } mỗi pha { cu, moi, view, soDong }; { bamTruoc, bamSauLui };
 * { quetSau }; { checkTruoc, checkSau, checkSauLui } (định nghĩa hai CHECK); { triggerSau, triggerSauLui }. Trả mảng thông điệp lỗi.
 * Thông điệp lùi lệch băm đứng trước mọi lỗi của pha lùi.
 */
export function soBaPha(d) {
  const loi = [];
  const { truoc, sau, sauLui } = d;
  for (const [k, ten] of BON_COT) {
    if (sau.cu[k] !== 0) loi.push(`PB37 còn tiền tố cũ sau áp: ${ten} (${sau.cu[k]} dòng)`);
    if (sau.moi[k] !== truoc.cu[k] + truoc.moi[k]) loi.push(`PB37 sau áp lệch số tiền tố mới: ${ten} (${sau.moi[k]} ≠ ${truoc.cu[k] + truoc.moi[k]})`);
  }
  for (const v of BA_VIEW) if (sau.view[v] !== truoc.view[v]) loi.push(`PB37 số dòng view lệch sau áp: ${v} (${truoc.view[v]} → ${sau.view[v]})`);
  for (const t of bangLechSoDong(truoc.soDong, sau.soDong)) loi.push(`PB37 số dòng bảng lệch sau áp: ${t}`);
  for (const o of d.quetSau) loi.push(`PB37 quét sau áp còn tiền tố cũ: ${tenAnToan(o.bang)}.${o.cot} (${o.so})`);
  for (const [ten, def] of Object.entries(d.checkSau)) {
    if (!def || !def.includes(TIEN_TO_MOI)) loi.push(`PB37 CHECK khuôn mới chưa có sau áp: ${ten}`);
  }
  for (const [ten, bat] of Object.entries(d.triggerSau)) if (bat !== "O") loi.push(`PB37 rào chỉ-thêm tắt sau áp: ${ten}`);
  // Pha lùi.
  for (const [bang, cot] of Object.entries(COT_CUA_BAM)) {
    if (d.bamSauLui[bang] !== d.bamTruoc[bang]) loi.push(`PB37 lùi lệch băm: ${cot}`);
  }
  for (const [k, ten] of BON_COT) {
    if (sauLui.cu[k] !== truoc.cu[k] || sauLui.moi[k] !== truoc.moi[k]) loi.push(`PB37 lùi lệch số: ${ten}`);
  }
  for (const v of BA_VIEW) if (sauLui.view[v] !== truoc.view[v]) loi.push(`PB37 số dòng view lệch sau lùi: ${v}`);
  for (const t of bangLechSoDong(truoc.soDong, sauLui.soDong)) loi.push(`PB37 số dòng bảng lệch sau lùi: ${t}`);
  for (const [ten, def] of Object.entries(d.checkTruoc)) {
    if (d.checkSauLui[ten] !== def) loi.push(`PB37 CHECK cũ chưa trở lại sau lùi: ${ten}`);
  }
  for (const [ten, bat] of Object.entries(d.triggerSauLui)) if (bat !== "O") loi.push(`PB37 rào chỉ-thêm tắt sau lùi: ${ten}`);
  return loi;
}

const so = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const coKhong = (b) => (b ? "có" : "không");
const khop = (b) => (b ? "khớp" : "lệch");

/** Bảng markdown của hồ sơ áp, dựng thuần từ json chay-thu. Cùng json → cùng chữ, từng byte. */
export function dungBang(j) {
  const d = [];
  d.push(`Máy viết từ \`probes/chay-thu.json\`, không sửa tay: sha \`${j.sha}\`, lúc ${j.luc}, máy ${j.may}, DB tạm ` +
    `\`${DB_TAM}_*\` chép từ bản chép DB máy thu, xoá cuối lượt. «cũ» = \`${TIEN_TO_CU}\`, «mới» = \`${TIEN_TO_MOI}\`.`);
  d.push("");
  d.push("| Nơi (bảng phủ ca) | Trước · cũ | Trước · mới | Sau áp · cũ | Sau áp · mới | Sau lùi · cũ | Sau lùi · mới |");
  d.push("|---|---:|---:|---:|---:|---:|---:|");
  for (const [k, ten] of BON_COT) {
    d.push(`| \`${ten}\` | ${so(j.truoc.cu[k])} | ${so(j.truoc.moi[k])} | ${so(j.sau.cu[k])} | ${so(j.sau.moi[k])} | ` +
      `${so(j.sau_lui.cu[k])} | ${so(j.sau_lui.moi[k])} |`);
  }
  d.push("");
  d.push("| Số dòng | Trước | Sau áp | Sau lùi |");
  d.push("|---|---:|---:|---:|");
  for (const v of BA_VIEW) d.push(`| view \`${v}\` | ${so(j.truoc.view[v])} | ${so(j.sau.view[v])} | ${so(j.sau_lui.view[v])} |`);
  d.push(`| số bảng thường (kể cả \`history_*\`) | ${so(j.truoc.so_bang)} | ${so(j.sau.so_bang)} | ${so(j.sau_lui.so_bang)} |`);
  d.push(`| tổng số dòng mọi bảng | ${so(j.truoc.tong_so_dong)} | ${so(j.sau.tong_so_dong)} | ${so(j.sau_lui.tong_so_dong)} |`);
  d.push("");
  d.push("| Phép kiểm | Kết quả |");
  d.push("|---|---|");
  d.push(`| thời gian giao dịch 172 (giây) | ${j.giay_giao_dich} |`);
  d.push(`| thời gian giao dịch lùi (giây) | ${j.giay_lui} |`);
  d.push(`| quét mọi cột text, jsonb, mảng trước áp: số ô mang tiền tố cũ | ${so(j.quet_truoc.length)} |`);
  d.push(`| quét mọi cột text, jsonb, mảng sau áp: số ô mang tiền tố cũ | ${so(j.quet_sau.length)} |`);
  d.push(`| hai CHECK khuôn mới sau áp | ${coKhong(j.sau.check_moi)} |`);
  d.push(`| hai rào chỉ-thêm bật sau áp · sau lùi | ${coKhong(j.sau.trigger_bat)} · ${coKhong(j.sau_lui.trigger_bat)} |`);
  d.push(`| băm dòng đổi sau lùi = trước áp (\`buildings\` · \`field_assertions\` · \`sale_offer_records\`) | ` +
    `${khop(j.sau_lui.bam_khop.buildings)} · ${khop(j.sau_lui.bam_khop.field_assertions)} · ${khop(j.sau_lui.bam_khop.sale_offer_records)} |`);
  d.push(`| hai CHECK cũ trở lại sau lùi | ${coKhong(j.sau_lui.check_cu_tro_lai)} |`);
  return d.join("\n");
}

const tachKhoi = (md) => {
  const a = md.indexOf(MOC_MO);
  const b = md.indexOf(MOC_DONG);
  if (a < 0 || b < 0 || b < a) return null;
  return { a, b, giua: md.slice(a + MOC_MO.length, b) };
};

/** Thay khối giữa hai dấu mốc bằng `bang` (thuần). Thiếu dấu mốc → ném. */
export function thayBang(md, bang) {
  const k = tachKhoi(md);
  if (!k) throw new Error("PB37 hồ sơ áp thiếu dấu mốc số chạy thử");
  return md.slice(0, k.a + MOC_MO.length) + "\n" + bang + "\n" + md.slice(k.b);
}

const oBang = (dong) => dong.trim().replace(/^\||\|$/g, "").split("|").map((s) => s.trim());

/** So bảng trong hồ sơ với bảng dựng từ json (thuần). Khớp → null; lệch → «PB37 hồ sơ áp lệch số chạy thử: <ô>». */
export function soatHoSo(md, j) {
  const k = tachKhoi(md);
  if (!k) return "PB37 hồ sơ áp thiếu dấu mốc số chạy thử";
  const co = k.giua.trim().split("\n");
  const can = dungBang(j).split("\n");
  let dau = null;
  for (let i = 0; i < Math.max(co.length, can.length); i++) {
    const c = can[i] ?? "";
    const h = co[i] ?? "";
    if (c.startsWith("|") && !(can[i - 1] ?? "").startsWith("|")) dau = oBang(c);
    if (c === h) continue;
    if (c.startsWith("|") && h.startsWith("|") && dau) {
      const oc = oBang(c);
      const oh = oBang(h);
      const nhan = oc[0];
      for (let x = 1; x < Math.max(oc.length, oh.length); x++) {
        if (oc[x] !== oh[x]) return `PB37 hồ sơ áp lệch số chạy thử: ${nhan} / ${dau[x] ?? `cột ${x + 1}`}`;
      }
      if (oc[0] !== oh[0]) return `PB37 hồ sơ áp lệch số chạy thử: ${nhan}`;
    }
    return `PB37 hồ sơ áp lệch số chạy thử: dòng ${i + 1} của bảng`;
  }
  return null;
}

// ---------- phần chạm DB (chỉ trong DB tạm) ----------

function docRaoMay() {
  const tep = process.env.HAI_MAY_ENV || path.join(homedir(), ".config/onehub/hai-may.env");
  const v = existsSync(tep) ? docVaiMay(readFileSync(tep, "utf8")) : {};
  return { vai: v.VAI, dbThuNguon: process.env.DB_THU_NGUON || v.DB_THU_NGUON };
}

/** Áp một tệp SQL vào DB tạm bằng psql trong cụm của máy (-v ON_ERROR_STOP=1 -f -), đo giây. */
function apSql(db, sql, nhan) {
  const t0 = process.hrtime.bigint();
  const r = spawnSync("docker", ["exec", "-i", "-e", "PGPASSWORD=oneinvest", CONTAINER,
    "psql", "-U", "oneinvest", "-h", "localhost", "-d", db, "-q", "-X", "-v", "ON_ERROR_STOP=1", "-f", "-"],
  { input: sql, encoding: "utf8", maxBuffer: 64 << 20 });
  const giay = Math.round(Number(process.hrtime.bigint() - t0) / 1e8) / 10;
  if (r.status !== 0) {
    throw new Error(`PB37 áp ${nhan} lỗi (mã ${r.status}): ${(r.stderr || r.error?.message || "").trim().split("\n").slice(-3).join(" | ")}`);
  }
  return giay;
}

async function demPha(client, { quet = false } = {}) {
  const pha = {
    cu: await demBonCot(client, `${TIEN_TO_CU}%`),
    moi: await demBonCot(client, `${TIEN_TO_MOI}%`),
    view: await demView(client),
    soDong: await demSoDong(client),
  };
  if (quet) pha.quet = await quetMoiCot(client, `${TIEN_TO_CU}%`);
  return pha;
}

async function docCheck(client) {
  const { rows } = await client.query(`
    SELECT conname, pg_get_constraintdef(oid) AS def FROM pg_constraint
     WHERE conrelid = 'buildings'::regclass AND conname IN ('buildings_upi_khuon', 'buildings_upi_khop_khoa')`);
  const ket = { buildings_upi_khuon: null, buildings_upi_khop_khoa: null };
  for (const r of rows) ket[r.conname] = r.def;
  return ket;
}

async function docTrigger(client) {
  const { rows } = await client.query(`
    SELECT t.tgname, t.tgenabled FROM pg_trigger t
     WHERE (t.tgrelid, t.tgname) IN (('buildings'::regclass, 'buildings_chi_them_dong'),
                                     ('field_assertions'::regclass, 'field_assertions_guard'))`);
  const ket = { buildings_chi_them_dong: null, field_assertions_guard: null };
  for (const r of rows) ket[r.tgname] = r.tgenabled;
  return ket;
}

const goiPha = (p) => ({ cu: p.cu, moi: p.moi, view: p.view, ...tongSoDong(p.soDong) });
const oQuet = (ds) => ds.map((o) => ({ bang: tenAnToan(o.bang), cot: o.cot, so: o.so }));

async function trongDb({ pha }) {
  const loiRao = raoDbTam({ vai: docRaoMay().vai, databaseUrl: process.env.DATABASE_URL });
  if (loiRao) { console.error(loiRao); return 2; }
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const { rows: [{ db }] } = await client.query("SELECT current_database() AS db");
    if (!new RegExp(`^${DB_TAM}_[0-9]+$`).test(db)) { console.error(LOI_RAO_DB); return 2; }
    console.log(`PB37 chạy thử: DB tạm ${DB_TAM}_*${pha ? " (--pha-lui)" : ""}`);

    const truoc = await demPha(client, { quet: true });
    if (truoc.cu.buildings_upi === 0) {
      console.error("PB37 chạy thử: bản chép không còn toà tiền tố cũ (đã áp 172?) — không có gì để thử");
      return 1;
    }
    const bamTruoc = await bamDongDoi(client);
    const checkTruoc = await docCheck(client);
    console.log("PB37 trước áp: đếm xong");

    const giay172 = apSql(db, readFileSync(MIGRATION, "utf8"), "172");
    console.log(`PB37 áp 172: ${giay172} s`);
    const sau = await demPha(client, { quet: true });
    const checkSau = await docCheck(client);
    const triggerSau = await docTrigger(client);

    const luiSql = readFileSync(TEP_LUI, "utf8");
    const giayLui = apSql(db, pha ? phaLui(luiSql) : luiSql, "lui.sql");
    console.log(`PB37 áp lùi: ${giayLui} s`);
    const sauLui = await demPha(client);
    const bamSauLui = await bamDongDoi(client);
    const checkSauLui = await docCheck(client);
    const triggerSauLui = await docTrigger(client);

    const loi = soBaPha({ truoc, sau, sauLui, bamTruoc, bamSauLui, quetSau: sau.quet, checkTruoc, checkSau, checkSauLui,
      triggerSau, triggerSauLui });

    const sha = execFileSync("git", ["rev-parse", "HEAD"], { cwd: GOC, encoding: "utf8" }).trim();
    const j = {
      sha,
      luc: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
      may: "M5",
      truoc: goiPha(truoc),
      sau: {
        ...goiPha(sau),
        check_moi: Object.values(checkSau).every((d) => d?.includes(TIEN_TO_MOI)),
        trigger_bat: Object.values(triggerSau).every((b) => b === "O"),
      },
      sau_lui: {
        ...goiPha(sauLui),
        bam_khop: Object.fromEntries(Object.keys(COT_CUA_BAM).map((b) => [b, bamSauLui[b] === bamTruoc[b]])),
        check_cu_tro_lai: Object.keys(checkTruoc).every((t) => checkSauLui[t] === checkTruoc[t]),
        trigger_bat: Object.values(triggerSauLui).every((b) => b === "O"),
      },
      giay_giao_dich: giay172,
      giay_lui: giayLui,
      quet_truoc: oQuet(truoc.quet),
      quet_sau: oQuet(sau.quet),
    };
    console.log(dungBang(j));
    if (loi.length) {
      for (const l of loi) console.error(l);
      return 1;
    }
    if (pha) {
      console.error("PB37 --pha-lui: bản lùi bỏ bước field_provenance mà băm vẫn khớp — phép băm không bắt được lùi thiếu");
      return 1;
    }
    writeFileSync(TEP_JSON, `${JSON.stringify(j, null, 2)}\n`);
    writeFileSync(TEP_HO_SO, thayBang(readFileSync(TEP_HO_SO, "utf8"), dungBang(j)));
    console.log(`PB37 chạy thử xanh: ghi ${path.relative(GOC, TEP_JSON)} và bảng số của ${path.relative(GOC, TEP_HO_SO)}`);
    return 0;
  } finally {
    await client.end();
  }
}

function banChepM5({ pha }) {
  const { vai, dbThuNguon } = docRaoMay();
  const loiRao = raoMay({ vai, databaseUrl: process.env.DATABASE_URL, dbThuNguon });
  if (loiRao) { console.error(loiRao); return 2; }
  // db-thu --chay chỉ chép bản mới khi DATABASE_URL trống (có biến thì nó chạy thẳng trên DB biến trỏ): đòi phiên không đặt biến,
  // không tự xoá biến hộ — lượt luôn đi đường chép, và db-thu tự đặt cả DATABASE_URL lẫn TEST_DATABASE_URL_ADMIN cho DB tạm.
  if (process.env.DATABASE_URL) { console.error("PB37 chạy thử: --ban-chep-m5 cần phiên không đặt DATABASE_URL (lượt luôn chép bản mới)"); return 2; }
  const r = spawnSync("bash", [path.join(GOC, "db/db-thu.sh"), DB_TAM, "--chay", process.execPath, TEP_NAY, "--trong-db",
    ...(pha ? ["--pha-lui"] : [])], { cwd: GOC, stdio: "inherit" });
  return r.status ?? 1;
}

function soatHoSoCli() {
  if (!existsSync(TEP_JSON)) { console.error("PB37 chưa có số chạy thử (probes/chay-thu.json)"); return 1; }
  const loi = soatHoSo(readFileSync(TEP_HO_SO, "utf8"), JSON.parse(readFileSync(TEP_JSON, "utf8")));
  if (loi) { console.error(loi); return 1; }
  console.log("PB37 hồ sơ áp khớp số chạy thử");
  return 0;
}

async function main(argv) {
  const pha = argv.includes("--pha-lui");
  if (argv.includes("--soat-ho-so")) return soatHoSoCli();
  if (argv.includes("--trong-db")) return trongDb({ pha });
  if (argv.includes("--ban-chep-m5") || pha) return banChepM5({ pha });
  console.error("dùng: node pipeline/scripts/doi-khong-gian-upi-thu.mjs --ban-chep-m5 | --pha-lui | --soat-ho-so");
  return 2;
}

if (process.argv[1] && realpathSync(process.argv[1]) === TEP_NAY) {
  main(process.argv.slice(2)).then((c) => { process.exitCode = c; }, (e) => { console.error(e.message); process.exitCode = 1; });
}
