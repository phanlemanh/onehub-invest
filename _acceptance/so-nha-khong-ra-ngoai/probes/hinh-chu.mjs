// hinh-chu.mjs — bảng hình dạng của ô đường có chữ số, để viết luật cắt từ dữ liệu thật. Mọi chữ số in ra đều che bằng «#».
import { docTin, mocDb } from "./doc-ban-chep.mjs";

const TU = new Set("đường duong phố pho đ d số so nhà nha ngõ ngo ngách ngach hẻm hem hẽm kiệt kiet tháng thang quốc tỉnh lộ hương khu tổ ấp thôn lô căn toà tòa block kp ql tl hl dt đt km vành đai liên mặt tiền gần cạnh đối diện ngay sau kdc kđt dự án tầng m cũ mới cư xá".split(" "));
const chuan = (s) => s.normalize("NFC").toLowerCase().trim().replace(/\s+/g, " ");
const hinh = (s) => chuan(s).replace(/([,.()\-–:;+&])/g, " $1 ").split(/\s+/).filter(Boolean).map((t) => {
  if (/^\d+$/.test(t)) return `#${t.length}`;
  if (/^\d+(?:[/\\]\d+)+$/.test(t)) return "#/#";
  if (/^\d+m\d*$/.test(t)) return "#m";
  if (/\d/.test(t)) return t.replace(/\d+/g, "#").replace(/\p{L}+/gu, "a");
  return TU.has(t) || /^[,.()\-–:;+&]$/.test(t) ? t : "X";
}).join(" ").replace(/X(?: X)+/g, "X");

const tin = docTin();
const hien = tin.filter((t) => t.hien);
console.log("mốc bản chép:", mocDb(), "· tin API trả:", tin.length, "· tin trang tin hiện:", hien.length);
for (const [ten, ds] of [["API", tin], ["trang tin", hien]]) {
  const co = ds.filter((t) => t.d?.trim());
  const nguon = {};
  for (const t of co) (nguon[t.s] ??= [0, 0])[0]++, /\d/.test(t.d) && nguon[t.s][1]++;
  console.log(`${ten}: có ô đường ${co.length}, có chữ số ${co.filter((t) => /\d/.test(t.d)).length} · theo nguồn [có ô, có số]`, JSON.stringify(nguon));
}
const dem = new Map();
for (const t of tin) if (/\d/.test(t.d ?? "")) { const h = hinh(t.d); const o = dem.get(h) ?? { n: 0, chu: new Map(), so: new Set() }; o.n++; o.so.add(t.d.replace(/\D+/g, "|")); const c = chuan(t.d).replace(/\d/g, "#"); o.chu.set(c, (o.chu.get(c) ?? 0) + 1); dem.set(h, o); }
const ds = [...dem].sort((a, b) => b[1].n - a[1].n);
console.log("số hình:", ds.length);
for (const [h, o] of ds.slice(0, Number(process.env.N ?? 170)))
  console.log(`${o.n}\t${h}\t${o.so.size} dãy số khác nhau\t${[...o.chu].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([c, n]) => `${c}×${n}`).join(" ; ")}`);
