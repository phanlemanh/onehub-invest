// tai-lieu.mjs — E9 (AC-8): đọc ap.md như người sắp áp, và soát luật mới đã có trong tài liệu quy ước, pipeline/CLAUDE.md. Chiều đỏ tự chạy trên bản trong bộ nhớ.
import { readFileSync } from "node:fs";
import { maskSourceNames } from "../../../pipeline/lib/mask-source-names.mjs";
import { sourceRegistrySeeds } from "../../../scripts/lib/tier-a-source-names.mjs";
const doc = (p) => readFileSync(new URL(`../../../${p}`, import.meta.url), "utf8");
export const cauLui = (ap) => ap.split(/^## \d\. Cách lùi.*$/m)[1]?.split(/^## /m)[0]?.match(/UPDATE field_assertions[^"]*?RETURNING 1/)?.[0] ?? null;
/** Cờ số dự kiến của lệnh áp, để may-thu.mjs chạy đúng số đã khai chứ không phải số vừa đo. */
export const coAp = (ap) => ap.match(/thuoc-tinh-can-nguon-kho\.mjs --ghi --db-that ((?:--du-kien-\w+ \d+ ?)+)/)?.[1].trim().split(" ") ?? null;
const TEN = sourceRegistrySeeds();
const coTen = (s) => maskSourceNames(s, TEN) !== s;
/** Lỗi lộ của một tài liệu; không bao giờ in chữ khớp. */
const loiLo = (ten, s) => [...(lanThu(s) ? [`${ten} có ${lanThu(s)} chữ khuôn tên lần thu`] : []), ...(coTen(s) ? [`${ten} có tên nguồn thật`] : [])];
const lanThu = (s) => (s.match(/\b[a-z0-9-]+__[a-z0-9_-]+__[0-9T:.-]+/g) ?? []).length;
export function loiAp(ap) {
  const loi = [];
  const muc = (t) => ap.split(new RegExp(`^## \\d\\. ${t}.*$`, "m"))[1]?.split(/^## /m)[0]?.trim() ?? "";
  for (const t of ["Lệnh áp", "Số chạy thử", "Sao lưu trước", "Cách lùi", "Lệnh kiểm sau", "Khi nào được chạy lại"]) if (muc(t).length < 40 || /___|TODO/.test(muc(t))) loi.push(`mục «${t}» trống hay chưa điền`);
  if (/điền sau/i.test(ap)) loi.push("còn chữ «điền sau»");
  if (!/thuoc-tinh-can-nguon-kho\.mjs --ghi --db-that --du-kien-moi \d+ --du-kien-doi 0 --du-kien-mat 0/.test(muc("Lệnh áp"))) loi.push("lệnh áp thiếu số dự kiến");
  if (!/hồ sơ \*\*đã ký\*\*/.test(muc("Lệnh áp"))) loi.push("thiếu câu số dự kiến lấy từ hồ sơ đã ký");
  const khai = Number(muc("Lệnh áp").match(/--du-kien-moi (\d+)/)?.[1]);
  const tong = [...muc("Số chạy thử").matchAll(/^\| (?!Dự án|\*\*|-)[^|]+\|[^|]+\| (\d+) \|/gm)].reduce((s, m) => s + Number(m[1]), 0);
  if (!tong || tong !== khai) loi.push(`bảng dự án × trường cộng ra ${tong}, lệnh khai ${khai}`);
  if (!/pg_dump/.test(muc("Sao lưu trước"))) loi.push("sao lưu thiếu pg_dump");
  const lui = cauLui(ap) ?? "";
  for (const [chu, ten] of [["run_id = '<lượt>'", "lượt chạy"], ["rule_id IN ('ttc-s08', 'ttc-s10')", "luật bù"], ["retracted_at IS NULL", "chỉ dòng còn sống"]]) if (!lui.includes(chu)) loi.push(`câu lùi không lọc ${ten}`);
  loi.push(...loiLo("ap.md", ap));
  return loi;
}
if (process.argv[1]?.endsWith("tai-lieu.mjs")) {
  const ap = readFileSync(new URL("../ap.md", import.meta.url), "utf8");
  const loi = loiAp(ap);
  const m7 = doc("docs/architecture/quy-uoc-thuoc-tinh-can.md").split(/^## 7\. .*$/m)[1] ?? "";
  for (const chu of ["Mỗi mã căn lấy lần thu mới nhất có mã đó", "căn rời bảng hàng", "nguồn sửa số", "gia-tri-nguon-doi", "nguon-bo-trong", "hơn 100 ô mới", "--du-kien-moi", "S10 sau khi DA79 nối dự án", "Luật này thay lời cấm"]) if (!m7.includes(chu)) loi.push(`tài liệu quy ước mục 7 thiếu «${chu}»`);
  loi.push(...loiLo("tài liệu quy ước mục 7", m7));
  const dong = doc("pipeline/CLAUDE.md").split("\n");
  for (const ten of ["scripts/thuoc-tinh-can-s16.mjs", "scripts/thuoc-tinh-can-nguon-kho.mjs"]) {
    const d = dong.find((l) => l.startsWith(`| ${ten} |`)) ?? "";
    for (const chu of ["100 ô", "--du-kien-moi", "lần thu mới nhất có mã đó"]) if (!d.includes(chu)) loi.push(`pipeline/CLAUDE.md, dòng ${ten} thiếu «${chu}»`);
    loi.push(...loiLo(`pipeline/CLAUDE.md, dòng ${ten}`, d));
  }
  const hong = loiAp(ap.replace(/^## \d\. Cách lùi[\s\S]*?(?=^## )/m, ""));
  if (hong.some((x) => x.includes("«Cách lùi»"))) console.log(`chiều đỏ: ${hong[0]}`); else loi.push("chiều đỏ: xoá mục cách lùi mà phép kiểm không nêu tên mục");
  const cay = loiAp(`${ap}\nzz-nguon__hn__2026-12-25T03-00`), cayTen = TEN.filter((x) => !loiAp(`${ap}\n${x.realName}`).some((l) => l.includes("tên nguồn thật")));
  if (TEN.length && !cayTen.length && cay.some((l) => l.includes("tên lần thu"))) console.log(`chiều đỏ: cấy một tên lần thu và lần lượt ${TEN.length} tên nguồn thì phép soát đều nêu`); else loi.push(`chiều đỏ: phép soát tên không bắt được chữ cấy (${cayTen.length} trên ${TEN.length} tên nguồn lọt)`);
  for (const l of loi) console.error(`ĐỎ ${l}`);
  if (loi.length) process.exit(1);
  console.log("tai-lieu: ap.md đủ sáu mục, tài liệu quy ước và pipeline/CLAUDE.md nêu luật mới");
}
