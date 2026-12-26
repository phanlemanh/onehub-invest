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
export function loiAp(ap) {
  const loi = [], muc = (t) => mucAp(ap, t);
  for (const t of ["Lệnh áp", "Số chạy thử", "Sao lưu trước", "Cách lùi", "Lệnh kiểm sau"]) if (muc(t).length < 40 || /___|TODO|chưa điền|điền sau/i.test(muc(t))) loi.push(`mục «${t}» trống hay chưa điền`);
  const khai = Number(muc("Lệnh áp").match(/--ghi --db-that --du-kien-moi 0 --du-kien-doi 0 --du-kien-mat (\d+)/)?.[1]);
  if (!khai) loi.push("lệnh áp thiếu --ghi --db-that hay số dự kiến");
  const dong = [...muc("Số chạy thử").matchAll(/^\| ([^|]+) \| ([\d.*]+) \| ([\d.*]+) \| ([\d.*]+) \|$/gm)].map((m) => [m[1].trim(), ...m.slice(2).map(so)]);
  const tong = dong.find((d) => d[0].includes("Tổng"))?.[3], cong = dong.filter((d) => !d[0].includes("Tổng")).reduce((n, d) => n + d[3], 0);
  if (!tong || tong !== khai || cong !== tong) loi.push(`bảng số chạy thử cộng ra ${cong}, ghi tổng ${tong}, lệnh khai ${khai}`);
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
    const lot = TEN.filter((x) => !loiLo("bản cấy", `${ap}\n${x.realName}`).some((l) => l.includes("tên nguồn thật"))).length;
    if (TEN.length && !lot && loiLo("bản cấy", `${ap}\nzz-nguon__hn__2026-12-25T03-00`).length) console.log(`chiều đỏ: cấy tên lần thu và lần lượt ${TEN.length} tên nguồn thì phép soát đều nêu`); else loi.push(`chiều đỏ: phép soát tên để lọt ${lot} trên ${TEN.length} tên`);
  } else {
    const md = doc("docs/architecture/quy-uoc-thuoc-tinh-can.md");
    loi.push(...loiQuyUoc(md));
    const sua = md.replace(/^(\| thấp \| [^|]+ \| 1 \| )để trống( \|)$/m, "$11$2"), hong = loiQuyUoc(sua);
    if (sua !== md && hong.some((x) => x.startsWith("dòng ví dụ «thấp"))) console.log(`chiều đỏ: ${hong[0]}`); else loi.push("chiều đỏ: sửa một ô kết quả của bảng mà phép kiểm không nêu dòng");
    const dong = doc("pipeline/CLAUDE.md").split("\n");
    for (const ten of ["scripts/thuoc-tinh-can-s16.mjs", "scripts/thuoc-tinh-can-nguon-kho.mjs"]) if (!(dong.find((l) => l.startsWith(`| ${ten} |`)) ?? "").includes("DA84")) loi.push(`pipeline/CLAUDE.md, dòng ${ten} chưa nêu DA84`);
  }
  for (const l of loi) console.error(`ĐỎ ${l}`);
  if (loi.length) process.exit(1);
  console.log(che === "ap" ? "tai-lieu: ap.md đủ năm mục, số khớp lệnh áp" : "tai-lieu: quy ước nêu luật, bảng ví dụ khớp luật trong mã");
}
