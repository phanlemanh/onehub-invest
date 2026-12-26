// tai-lieu.mjs — E10 (AC-9): bảng nghĩa cột của tài liệu quy ước khớp hằng NGHIA_COT từng ô; bốn điều kiện mở S17 có ngưỡng số; mappings.yaml
// khai S08, S10 theo cao thấp tầng; ap.md đủ năm mục không trống. Chiều đỏ tự chạy: đổi một ô bảng trên bản trong bộ nhớ thì phải đỏ nêu ô.
import { readFileSync } from "node:fs";
import { NGHIA_COT } from "../../../pipeline/lib/thuoc-tinh-can-chuan.mjs";

const doc = (p) => readFileSync(new URL(`../../../${p}`, import.meta.url), "utf8");
const o = (v) => (v ? `\`${v}\`` : "—");
function loiBang(md) {
  const khoi = md.split("<!-- NGHIA-COT")[1]?.split("<!-- /NGHIA-COT -->")[0] ?? "";
  const co = new Map([...khoi.matchAll(/^\| (S\d\d) \| `(\w+)` \| (.+?) \| (.+?) \|$/gm)].map((m) => [`${m[1]}.${m[2]}`, [m[3], m[4]]]));
  const loi = [];
  for (const [n, t] of Object.entries(NGHIA_COT)) {
    for (const [f, x] of Object.entries(t)) {
      const d = co.get(`${n}.${f}`);
      if (!d) loi.push(`thiếu dòng ${n}.${f}`);
      else for (const [i, k] of ["cao", "thap"].entries()) if (d[i] !== o(x[k])) loi.push(`ô ${n}.${f}.${k}: tài liệu ${d[i]}, thư viện ${o(x[k])}`);
      co.delete(`${n}.${f}`);
    }
  }
  return [...loi, ...[...co.keys()].map((k) => `dòng thừa ${k}`)];
}
const qu = doc("docs/architecture/quy-uoc-thuoc-tinh-can.md");
const loi = loiBang(qu);
const s17 = qu.split("## 5. Điều kiện mở lại thu S17")[1]?.split("\n## ")[0] ?? "";
const dk = [...s17.matchAll(/^(\d)\. ([\s\S]*?)(?=^\d\. |$(?![\s\S]))/gm)].map((m) => m[2]);
if (dk.length !== 4) loi.push(`điều kiện mở S17: có ${dk.length}, cần 4`);
for (const so of ["≥ 99%", "≥ 98%", "≥ 95%", "19.574", "30 căn"]) if (!s17.includes(so)) loi.push(`điều kiện mở S17 thiếu ngưỡng «${so}»`);

const map = doc("pipeline/mappings.yaml");
const muc = (m) => map.split(`\n  ${m}:\n`)[1]?.split(/\n  \S/)[0] ?? "";
const dong = (m, cot) => muc(m).split("\n").find((l) => l.trim().startsWith(`${cot}:`)) ?? "";
for (const [m, cot, chu] of [["S08", "construction_area", ["thấp tầng → LivingArea"]], ["S08", "land_area", ["thấp tầng → LotSizeArea", "cao tầng"]],
  ["S08", "payload.carpet_area", ["cao tầng → LivingArea"]], ["S08", "payload.built_up_area", ["cao tầng → BuildingAreaTotal"]],
  ["S10", "lot_size_m2", ["cao tầng → LivingArea", "thấp tầng → LotSizeArea"]], ["S10", "building_area_m2", ["cao tầng → BuildingAreaTotal", "thấp tầng → LivingArea"]]]) {
  for (const c of chu) if (!dong(m, cot).includes(c)) loi.push(`mappings ${m}.${cot} thiếu «${c}»`);
}
const ap = doc("_acceptance/chuan-hoa-thuoc-tinh-can/ap.md");
for (const t of ["Lệnh áp", "Số chạy thử", "Sao lưu trước", "Cách lùi", "Lệnh kiểm sau"]) {
  const than = ap.split(new RegExp(`^## \\d\\. ${t}.*$`, "m"))[1]?.split(/^## /m)[0]?.trim() ?? "";
  if (than.length < 40 || /___|TODO|chưa điền/.test(than)) loi.push(`ap.md mục «${t}» trống hay chưa điền`);
}
const hong = loiBang(qu.replace("| S10 | `living_area` | `lot_size_m2` |", "| S10 | `living_area` | `building_area_m2` |"));
if (hong.length !== loiBang(qu).length + 1 || !hong.some((x) => x.includes("ô S10.living_area.cao"))) loi.push("chiều đỏ: đổi ô S10.living_area.cao mà phép so không đỏ đúng ô");
else console.log(`chiều đỏ: ${hong.at(-1)}`);
for (const l of loi) console.error(`ĐỎ ${l}`);
if (loi.length) process.exit(1);
console.log(`tai-lieu: ${Object.values(NGHIA_COT).reduce((s, t) => s + Object.keys(t).length * 2, 0)} ô bảng khớp thư viện · 4 điều kiện S17 · mappings S08, S10 · ap.md đủ 5 mục`);
