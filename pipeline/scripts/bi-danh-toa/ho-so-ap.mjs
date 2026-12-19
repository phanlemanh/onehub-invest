#!/usr/bin/env node
// ho-so-ap.mjs — DA75 AC-8: đọc hồ sơ áp (năm mục), lấy đúng các lệnh trong đó cho diễn tập, và so số chạy thử với số vừa đo.
//   node pipeline/scripts/bi-danh-toa/ho-so-ap.mjs --kiem <hồ sơ>                       đủ năm mục, thân không rỗng, đủ bốn rule_id
//   node pipeline/scripts/bi-danh-toa/ho-so-ap.mjs --lenh <mục> <thứ tự> <hồ sơ> --cay <thư mục> --db <oneinvest_suite_…> --sao-luu <tệp>
//   node pipeline/scripts/bi-danh-toa/ho-so-ap.mjs --so <hồ sơ> <bản in của do-that>    lệch quá ngưỡng → thoát 1
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const MUC = Object.freeze({ "lenh ap": "1. Lệnh áp", "so chay thu": "2. Số chạy thử", "sao luu": "3. Sao lưu trước", "cach lui": "4. Cách lùi", "lenh kiem sau": "5. Lệnh kiểm sau" });
const RULE = ["ghep-toa-cot", "ghep-toa-cot-chuan", "ghep-toa-chu-model", "ghep-toa-model"];
/** Tệp sao lưu như hồ sơ viết. Cây và DB máy thu không nằm trong mã: hồ sơ tự khai (noiAp), diễn tập thay ba thứ này, không thay gì khác. */
export const TEP_SAO_LUU = /~\/onehub-backups\/truoc-da75[^\s"']*?\.json/g;
/** Lệch được phép giữa số trong hồ sơ và số vừa đo: 2%, ít nhất 1 (mục 5 của hồ sơ). */
export const LECH = 0.02;

/**
 * Cây và DB máy thu như hồ sơ khai, ở hai dòng «- Cây: `…`» và «- DB máy thu: `…`». Hồ sơ là nguồn duy nhất của chuỗi DB máy thu
 * (GS 04/12, bộ soát DT-AC-7). Giá trị chỉ dùng để nhận ra và thay chuỗi trong lệnh hồ sơ; tệp này không mở kết nối DB nào.
 * Thiếu dòng thì ném, không rơi về giá trị mặc định nào.
 * @returns {{ cay: string, dbThu: string }}
 */
export function noiAp(md) {
  const dong = (nhan) => {
    const m = md.match(new RegExp(`^- ${nhan}: \`([^\`\\s]+)\`[ ]*$`, "m"));
    if (!m) throw new Error(`hồ sơ thiếu dòng khai «${nhan}: …»`);
    return m[1];
  };
  const cay = dong("Cây"), dbThu = dong("DB máy thu");
  if (!/^postgres:\/\/[^/\s]+\/[a-z][a-z0-9_]*$/.test(dbThu)) throw new Error(`dòng «DB máy thu: …» không phải chuỗi postgres://…/<tên DB>: «${dbThu}»`);
  return { cay, dbThu };
}

/** @returns {Record<string, {than: string, lenh: string[], so: object|null}>} */
export function docHoSo(md) {
  const ra = {};
  for (const [k, ten] of Object.entries(MUC)) {
    const i = md.indexOf(`\n## ${ten}\n`);
    if (i < 0) throw new Error(`thieu muc: ${k}`);
    const tu = i + `\n## ${ten}\n`.length, j = md.indexOf("\n## ", tu);
    const than = md.slice(tu, j < 0 ? undefined : j);
    const khoi = (loai) => [...than.matchAll(new RegExp("^[ ]*```" + loai + "\\n([\\s\\S]*?)^[ ]*```", "gm"))].map((m) => m[1].split("\n").map((l) => l.trim()).filter(Boolean).join("\n"));
    ra[k] = { than, lenh: khoi("bash"), so: khoi("json").map((x) => JSON.parse(x))[0] ?? null };
  }
  return ra;
}

/** Câu lỗi đầu tiên của hồ sơ, hoặc null. Mục có tiêu đề mà thân không có lệnh (hay số) là «muc rong». */
export function loiHoSo(md) {
  let hs;
  try { hs = docHoSo(md); noiAp(md); } catch (e) { return e.message; }
  for (const k of ["lenh ap", "sao luu", "cach lui", "lenh kiem sau"]) if (!hs[k].lenh.length) return `muc rong: ${k}`;
  if (!hs["so chay thu"].so || !Object.keys(hs["so chay thu"].so).length) return "muc rong: so chay thu";
  if (hs["cach lui"].lenh.length < 2) return "muc rong: cach lui thiếu lệnh hoàn lại mã hoặc lệnh lùi dữ liệu";
  for (const [k, mau] of [["lenh ap", "buocGhepToa"], ["sao luu", "--sao-luu"], ["cach lui", "--lui"], ["lenh kiem sau", "--chi-doc"]]) {
    if (!hs[k].lenh.some((l) => l.includes(mau))) return `muc ${k}: không lệnh nào có «${mau}»`;
  }
  for (const r of RULE) if (!md.includes(`\`${r}\``)) return `thiếu rule_id ${r}`;
  return null;
}

/**
 * Lệnh của hồ sơ đổi sang cây và DB diễn tập. Còn sót đường máy thu thì từ chối: lệnh hồ sơ có thể ghi.
 * @param {string} lenh @param {{ cay: string, db: string, saoLuu: string, noi: { cay: string, dbThu: string } }} o  noi = noiAp(hồ sơ)
 */
export function lenhDienTap(lenh, { cay, db, saoLuu, noi }) {
  if (!noi?.cay || !noi?.dbThu) throw new Error("thiếu nơi áp của hồ sơ (noiAp)");
  if (!/^oneinvest_suite_[a-z0-9_]+$/.test(db)) throw new Error(`DB diễn tập phải dạng oneinvest_suite_<…>, có «${db}»`);
  if (!lenh.startsWith(`cd ${noi.cay}`)) throw new Error(`lệnh hồ sơ phải bắt đầu «cd ${noi.cay}»`);
  if (/\bnode /.test(lenh) && !lenh.includes(`DATABASE_URL=${noi.dbThu} `)) throw new Error("lệnh hồ sơ phải khai rõ DATABASE_URL của DB máy thu");
  // DB diễn tập cùng máy chủ với DB máy thu, chỉ khác tên DB.
  const dbDienTap = noi.dbThu.replace(/\/[^/]+$/, `/${db}`);
  const ra = lenh.replaceAll(noi.cay, cay).replaceAll(`DATABASE_URL=${noi.dbThu} `, `DATABASE_URL=${dbDienTap} `).replace(TEP_SAO_LUU, saoLuu);
  const conThu = new RegExp(noi.dbThu.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![_a-z0-9])");
  if (ra.includes("~/") || conThu.test(ra) || /5433\/oneinvest(?!_suite_)/.test(ra)) throw new Error("lệnh còn trỏ máy thu sau khi đổi, từ chối chạy");
  return ra;
}

/** So từng số: lệch quá ngưỡng, thiếu khoá ở một bên đều là lỗi gọi tên. */
export function lechSo(hoSo, doDuoc) {
  const loi = [];
  for (const k of new Set([...Object.keys(hoSo), ...Object.keys(doDuoc)])) {
    const a = hoSo[k], b = doDuoc[k];
    if (typeof a !== "number" || typeof b !== "number") { loi.push(`${k}: hồ sơ ${a}, đo ${b}`); continue; }
    if (Math.abs(a - b) > Math.max(1, Math.abs(b) * LECH)) loi.push(`${k}: hồ sơ ${a}, đo ${b}`);
  }
  return loi;
}

export function soTuBanIn(ra) {
  const m = ra.match(/^so-do: (\{.*\})$/m);
  if (!m) throw new Error("bản in không có dòng so-do");
  return JSON.parse(m[1]);
}

function main() {
  const a = process.argv.slice(2), lay = (k) => { const i = a.indexOf(k); return i < 0 ? null : a[i + 1]; };
  if (a[0] === "--kiem") {
    const l = loiHoSo(readFileSync(a[1], "utf8"));
    if (l) throw new Error(l);
    console.log("hồ sơ: đủ năm mục, thân có lệnh và số, đủ bốn rule_id");
  } else if (a[0] === "--lenh") {
    const md = readFileSync(a[3], "utf8"), l = docHoSo(md)[a[1]]?.lenh[Number(a[2])];
    if (!l) throw new Error(`mục «${a[1]}» không có lệnh thứ ${a[2]}`);
    console.log(lenhDienTap(l, { cay: lay("--cay"), db: lay("--db"), saoLuu: lay("--sao-luu"), noi: noiAp(md) }));
  } else if (a[0] === "--so") {
    const loi = lechSo(docHoSo(readFileSync(a[1], "utf8"))["so chay thu"].so, soTuBanIn(readFileSync(a[2], "utf8")));
    if (loi.length) throw new Error(`so chay thu lech: ${loi.join(" · ")}`);
    console.log("số chạy thử trong hồ sơ khớp số vừa đo");
  } else throw new Error("dùng: --kiem | --lenh | --so");
}
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); } catch (e) { console.error(`✗ ${e.message}`); process.exitCode = 1; }
}
