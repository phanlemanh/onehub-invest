// tai-lieu.mjs <ap|quy-uoc> — E9 (AC-7): đọc ap.md như người sắp áp. E10 (AC-8): chạy bảng ví dụ của quy ước qua luật thật. Chiều đỏ tự chạy trên bản trong bộ nhớ.
import { readFileSync } from "node:fs";
import { maskSourceNames } from "../../../pipeline/lib/mask-source-names.mjs";
import { phatBieuTuDong } from "../../../pipeline/lib/thuoc-tinh-can-s16.mjs";
import { sourceRegistrySeeds } from "../../../scripts/lib/tier-a-source-names.mjs";
const doc = (p) => readFileSync(new URL(`../../../${p}`, import.meta.url), "utf8");
const TEN = sourceRegistrySeeds();
const lanThu = (s) => (s.match(/\b[a-z0-9-]+__[a-z0-9_-]+__[0-9T:.-]+/g) ?? []).length;
/** Lỗi lộ của một tài liệu; không bao giờ in chữ khớp. */
const loiLo = (ten, s) => [...(lanThu(s) ? [`${ten} có ${lanThu(s)} chữ khuôn tên lần thu`] : []), ...(maskSourceNames(s, TEN) !== s ? [`${ten} có tên nguồn thật`] : [])];

const mucAp = (ap, t) => ap.split(new RegExp(`^## \\d\\. ${t}.*$`, "m"))[1]?.split(/^## /m)[0]?.trim() ?? "";
export const cauLui = (ap) => mucAp(ap, "Cách lùi").match(/INSERT INTO field_assertions[^"]*?RETURNING 1/)?.[0] ?? null;
/** Cờ số dự kiến của lệnh áp: may-thu.mjs chạy đúng số đã khai, không phải số vừa đo. */
export const coAp = (ap) => ap.match(/thuoc-tinh-can-s16\.mjs --ghi --db-that ((?:--du-kien-\w+ \d+ ?)+)/)?.[1].trim().split(" ") ?? null;
const so = (s) => Number(String(s).replace(/[.*\s]/g, ""));
/** Bảng của lượt chạy thử trong ap.md: [dự án, ô để trống, nguồn có khai số, lệnh rút, SQL đếm]. may-thu.mjs so từng ô với đầu ra của lệnh. */
export const bangThu = (ap) => [...mucAp(ap, "Số chạy thử").matchAll(/^\| ([^|]+) \| ([\d.*]+) \| ([\d.*]+) \| ([\d.*]+) \| ([\d.*]+) \|$/gm)].map((m) => [m[1].trim(), ...m.slice(2).map(so)]);
/** So bảng ấy với giu_cho lệnh vừa in: mỗi dòng cho lệch 1% hay 5 ô, đúng ngưỡng dừng mà ap.md dặn người áp. */
export function lechBangThu(ap, giuCho) {
  const khoa = (t) => t.toLowerCase().replaceAll(" ", "-").replace(/-1$/, ""), ra = new Map([...giuCho.du_an.map((x) => [x.ten, x]), ["tổng", giuCho.tong]]);
  const bang = new Map(bangThu(ap).map((d) => [khoa(d[0].replaceAll("*", "")), d])), loi = [];
  for (const k of new Set([...ra.keys(), ...bang.keys()])) {
    const x = ra.get(k), d = bang.get(k);
    if (!x || !d) { loi.push(`${k}: ${x ? "ap.md" : "lệnh"} không có dòng này`); continue; }
    for (const [i, cot] of [[1, "o"], [2, "khai"], [3, "rut"]]) if (Math.abs(d[i] - x[cot]) > Math.max(5, x[cot] / 100)) loi.push(`${k}, cột ${cot}: ap.md ${d[i]}, lệnh ${x[cot]}`);
  }
  return loi;
}
export function loiAp(ap) {
  const loi = [], muc = (t) => mucAp(ap, t);
  for (const t of ["Lệnh áp", "Số chạy thử", "Sao lưu trước", "Cách lùi", "Lệnh kiểm sau"]) if (muc(t).length < 40 || /___|TODO|chưa điền|điền sau/i.test(muc(t))) loi.push(`mục «${t}» trống hay chưa điền`);
  const khai = Number(muc("Lệnh áp").match(/--ghi --db-that --du-kien-moi 0 --du-kien-doi 0 --du-kien-mat (\d+)/)?.[1]);
  if (!khai) loi.push("lệnh áp thiếu --ghi --db-that hay số dự kiến");
  const dong = [...muc("Số chạy thử").matchAll(/^\| ([^|]+) \| ([\d.*]+) \| ([\d.*]+) \| ([\d.*]+) \|$/gm)].map((m) => [m[1].trim(), ...m.slice(2).map(so)]);
  const tong = dong.find((d) => d[0].includes("Tổng"))?.[3], cong = dong.filter((d) => !d[0].includes("Tổng")).reduce((n, d) => n + d[3], 0);
  if (!tong || tong !== khai || cong !== tong) loi.push(`bảng số chạy thử cộng ra ${cong}, ghi tổng ${tong}, lệnh khai ${khai}`);
  // Số của chính lượt chạy thử, đứng cạnh số SQL: bảng năm cột, từng dự án rút bằng bảng trên, tổng bằng số khai.
  const thu = bangThu(ap);
  const lechThu = dong.filter((d) => { const t = thu.find((x) => x[0] === d[0]); return !t || t[3] !== d[3] || t[4] !== d[3]; }).map((d) => d[0]);
  if (!dong.length || thu.length !== dong.length || lechThu.length) loi.push(`số của lượt chạy thử thiếu hay lệch bảng SQL: ${lechThu.join(", ") || "số dòng"}`);
  // Hai cột chỉ lệnh in ra: từng cột cộng đúng tổng, và ô để trống ≥ nguồn có khai ≥ rút. So với chính đầu ra của lệnh là việc của may-thu.mjs (E8).
  for (const i of [1, 2, 3, 4]) { const tg = thu.find((d) => d[0].includes("Tổng"))?.[i], cg = thu.filter((d) => !d[0].includes("Tổng")).reduce((n, d) => n + d[i], 0); if (tg !== cg) loi.push(`bảng của lượt chạy thử, cột số ${i}: cộng ra ${cg}, ghi tổng ${tg}`); }
  for (const d of thu) if (d[1] < d[2] || d[2] < d[3]) loi.push(`bảng của lượt chạy thử, dòng ${d[0]}: ô để trống ${d[1]}, nguồn có khai ${d[2]}, rút ${d[3]} sai thứ tự`);
  if (!new RegExp(`ô mới 0, ô đổi 0, ô mất ${khai.toLocaleString("de-DE")}, \`dong_moi 0\``).test(muc("Số chạy thử"))) loi.push("mục số chạy thử thiếu ô mới, ô đổi, ô mất của lượt chạy thử");
  if (!/pg_dump/.test(muc("Sao lưu trước"))) loi.push("sao lưu thiếu pg_dump");
  if (!(cauLui(ap) ?? "").includes("retract_reason = 'so-giu-cho:<run_id>'")) loi.push("câu lùi không lọc theo run_id của lượt");
  for (const chu of ["registry_units", "dem-doc-lap.sql"]) if (!muc("Lệnh kiểm sau").includes(chu)) loi.push(`mục kiểm sau thiếu ${chu}`);
  return [...loi, ...loiLo("ap.md", ap)];
}

/** Bảng ví dụ giữa hai dấu PHONG-NGU-S16: chạy từng dòng qua luật thật, trả lỗi nêu dòng. */
export function loiQuyUoc(md) {
  const loi = [];
  if (!/phòng ngủ của S16 chỉ dùng ở nhà cao tầng có mã kiểu nhà nêu số phòng/i.test(md)) loi.push("thiếu câu nêu khi nào phòng ngủ S16 được dùng");
  const m = md.match(/<!-- PHONG-NGU-S16[\s\S]*?-->([\s\S]*?)<!-- \/PHONG-NGU-S16 -->/);
  const dong = (m?.[1] ?? "").split("\n").filter((l) => /^\| (cao|thấp|không rõ)/.test(l)).map((l) => l.split("|").slice(1, -1).map((x) => x.trim().replaceAll("`", "")));
  if (dong.length < 6) loi.push(`bảng ví dụ có ${dong.length} dòng, cần từ 6`);
  for (const [cao, kieu, pn, kq] of dong) {
    const r = phatBieuTuDong({ height_type: { cao: "HIGH_RISE", thấp: "LOW_RISE" }[cao] ?? null, house_style: kieu === "trống" ? null : kieu, bedroom: pn === "trống" ? null : Number(pn), bathroom: null, property_type: null, area_using: null, area_building: null, direction: null, balcony_direction: null });
    const ra = r.phat.find((x) => x.field === "bedrooms")?.value ?? "để trống";
    if (ra !== kq) loi.push(`dòng ví dụ «${cao} · ${kieu} · ${pn}»: quy ước ghi ${kq}, luật ra ${ra}`);
  }
  // Bảng nghĩa cột (hằng NGHIA_COT, probe DA77 so từng ô với tài liệu) nói đúng điều luật làm: loại nhà nào không bao giờ ra phòng ngủ thì ô là «—».
  const o = md.match(/^\| S16 \| `bedrooms` \| (.+?) \| (.+?) \|$/m);
  for (const [i, [ten, ma]] of [["cao tầng", "HIGH_RISE"], ["thấp tầng", "LOW_RISE"]].entries()) {
    const ra = phatBieuTuDong({ height_type: ma, house_style: "TWO_BEDROOMS", bedroom: 2 }).phat.some((x) => x.field === "bedrooms");
    if ((o?.[i + 1] ?? "thiếu dòng") !== (ra ? "`bedroom`" : "—")) loi.push(`bảng nghĩa cột, phòng ngủ S16 ở nhà ${ten}: ghi ${o?.[i + 1] ?? "thiếu dòng"}, luật ${ra ? "có dùng" : "không dùng"}`);
  }
  if (!md.split(/^## 7\. .*$/m)[1]?.includes("so-giu-cho")) loi.push("mục 7 thiếu lý do rút so-giu-cho");
  return [...loi, ...loiLo("quy ước", md)];
}

if (process.argv[1]?.endsWith("tai-lieu.mjs")) {
  const che = process.argv[2];
  if (!["ap", "quy-uoc"].includes(che)) { console.error("cách dùng: tai-lieu.sh <ap|quy-uoc>"); process.exit(2); }
  const loi = [];
  if (che === "ap") {
    const ap = readFileSync(new URL("../ap.md", import.meta.url), "utf8");
    loi.push(...loiAp(ap));
    const hong = loiAp(ap.replace(/^## \d\. Cách lùi[\s\S]*?(?=^## )/m, ""));
    if (hong.some((x) => x.includes("«Cách lùi»"))) console.log(`chiều đỏ: ${hong[0]}`); else loi.push("chiều đỏ: xoá mục cách lùi mà phép kiểm không nêu tên mục");
    const cu = loiAp(ap.replace(/^Lệnh ở mục 1, chạy không cờ[\s\S]*?(?=^## 3\.)/m, ""));
    if (cu.some((x) => x.startsWith("số của lượt chạy thử"))) console.log(`chiều đỏ: ${cu[0]}`); else loi.push("chiều đỏ: bỏ số của lượt chạy thử mà phép kiểm không đỏ");
    const doiCot = loiAp(ap.replace("| Ocean Park 2 | 10.530 | 10.396 |", "| Ocean Park 2 | 7 | 3 |"));
    if (doiCot.some((x) => x.includes("cột số 1")) && doiCot.some((x) => x.includes("sai thứ tự"))) console.log(`chiều đỏ: ${doiCot[0]}`); else loi.push("chiều đỏ: đổi hai cột chỉ lệnh in ra mà phép kiểm không đỏ");
    const lot = TEN.filter((x) => !loiLo("bản cấy", `${ap}\n${x.realName}`).some((l) => l.includes("tên nguồn thật"))).length;
    if (TEN.length && !lot && loiLo("bản cấy", `${ap}\nzz-nguon__hn__2026-12-25T03-00`).length) console.log(`chiều đỏ: cấy tên lần thu và lần lượt ${TEN.length} tên nguồn thì phép soát đều nêu`); else loi.push(`chiều đỏ: phép soát tên để lọt ${lot} trên ${TEN.length} tên`);
  } else {
    const md = doc("docs/architecture/quy-uoc-thuoc-tinh-can.md");
    loi.push(...loiQuyUoc(md));
    const sua = md.replace(/^(\| thấp \| [^|]+ \| 1 \| )để trống( \|)$/m, "$11$2"), hong = loiQuyUoc(sua);
    if (sua !== md && hong.some((x) => x.startsWith("dòng ví dụ «thấp"))) console.log(`chiều đỏ: ${hong[0]}`); else loi.push("chiều đỏ: sửa một ô kết quả của bảng mà phép kiểm không nêu dòng");
    const cot = loiQuyUoc(md.replace("| S16 | `bedrooms` | `bedroom` | — |", "| S16 | `bedrooms` | `bedroom` | `bedroom` |"));
    if (cot.some((x) => x.includes("ở nhà thấp tầng"))) console.log(`chiều đỏ: ${cot[0]}`); else loi.push("chiều đỏ: bảng nghĩa cột khai nhà thấp tầng dùng phòng ngủ S16 mà phép kiểm không đỏ");
    const dong = doc("pipeline/CLAUDE.md").split("\n");
    for (const ten of ["scripts/thuoc-tinh-can-s16.mjs", "scripts/thuoc-tinh-can-nguon-kho.mjs"]) if (!(dong.find((l) => l.startsWith(`| ${ten} |`)) ?? "").includes("DA84")) loi.push(`pipeline/CLAUDE.md, dòng ${ten} chưa nêu DA84`);
  }
  for (const l of loi) console.error(`ĐỎ ${l}`);
  if (loi.length) process.exit(1);
  console.log(che === "ap" ? "tai-lieu: ap.md đủ năm mục, số khớp lệnh áp" : "tai-lieu: quy ước nêu luật, bảng ví dụ khớp luật trong mã");
}
