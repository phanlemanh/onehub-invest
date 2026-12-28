// tho-s16.mjs — DA84 bước nghĩ: phân bố phòng ngủ, phòng tắm, hướng của S16 đọc thẳng từ bản thu thô (không DB). Chỉ in số đếm và tên ngắn dự án.
//   node tho-s16.mjs <thư mục snapshots>
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
const goc = process.argv[2];
if (!goc || !existsSync(goc)) { console.error("cần đường thư mục snapshots"); process.exit(2); }
const thu = [];
(function di(d, sau) {
  if (existsSync(join(d, "manifest.json"))) { if (/__s16-|\/s16-/.test(d.slice(goc.length))) thu.push(d); return; }
  if (sau < 4) for (const e of readdirSync(d, { withFileTypes: true })) if (e.isDirectory()) di(join(d, e.name), sau + 1);
})(goc, 0);
const dem = (xs, f, n = 9) => { const m = new Map(); for (const x of xs) { const k = String(f(x) ?? ""); m.set(k, (m.get(k) ?? 0) + 1); } return [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k || "trống"}=${v}`).join("  "); };
const san = (xs) => { const s = xs.map((x) => x.areaUsing).filter((v) => v > 0).sort((a, b) => a - b); return s.length ? `sàn nhỏ nhất ${s[0]}, trung vị ${s[s.length >> 1]}, lớn nhất ${s.at(-1)}` : "không có sàn"; };
// Khu thấp tầng (cụm nhà cùng một mã toà ở nguồn) có từ 20 căn khai hướng: bao nhiêu khu chỉ có một hướng. Toàn một hướng thì đáng ngờ là số giữ chỗ.
const motHuong = (xs) => { const m = new Map(); for (const x of xs) if (x.direction) (m.get(x.khu) ?? m.set(x.khu, []).get(x.khu)).push(x.direction); const du = [...m.values()].filter((v) => v.length >= 20); return `khu từ 20 căn có hướng: ${du.length}, chỉ một hướng: ${du.filter((v) => new Set(v).size === 1).length}`; };
const coSoPhong = (x) => /BEDROOM|STUDIO/.test(x.houseStyle ?? "");
for (const p of thu.sort()) {
  const m = JSON.parse(readFileSync(join(p, "manifest.json"), "utf8"));
  if (m.schemaVersion !== 14 || m.error || !m.finishedAt) continue;
  const it = m.files.filter((f) => /^items-\d+\.json\.gz$/.test(f.name)).flatMap((f) => { const d = JSON.parse(gunzipSync(readFileSync(join(p, f.name))).toString("utf8")); return Array.isArray(d) ? d : d.items; });
  if (it[0]?.kind !== "mngt-can-chi-tiet") continue;
  const a = it.map((i) => ({ ...i.payload, khu: `${i.meta?.duAn ?? i.payload.proj}/${i.meta?.toa ?? i.payload.tower ?? ""}`, du_an: String(i.meta?.duAn ?? i.payload.proj).replace(/^[a-z0-9]+-/, "") }));
  console.log(`\n### lần thu xong ${m.finishedAt.slice(0, 10)}: ${a.length} dòng`);
  console.log(`cao hay thấp tầng nguồn khai: ${dem(a, (x) => x.heightType)}`);
  for (const [ten, xs] of [["thấp tầng", a.filter((x) => x.heightType === "LOW_RISE")], ["cao tầng, kiểu nhà nêu số phòng", a.filter((x) => x.heightType !== "LOW_RISE" && coSoPhong(x))], ["cao tầng, kiểu nhà không nêu số phòng", a.filter((x) => x.heightType !== "LOW_RISE" && !coSoPhong(x))]]) {
    console.log(`\n${ten}: ${xs.length} căn\n  phòng ngủ: ${dem(xs, (x) => x.bedroom)}\n  phòng tắm: ${dem(xs, (x) => x.bathroom)}\n  căn có 1 phòng ngủ: ${san(xs.filter((x) => x.bedroom === 1))}`);
    if (ten === "thấp tầng") {
      console.log(`  dự án và phòng ngủ: ${dem(xs, (x) => `${x.du_an}:${x.bedroom}`, 20)}\n  loại nhà và phòng ngủ: ${dem(xs, (x) => `${x.propertyType}:${x.bedroom}`, 24)}\n  hướng cửa: ${dem(xs, (x) => x.direction, 14)}\n  ${motHuong(xs)}\n  số tầng: ${dem(xs, (x) => x.floors)}`);
    } else console.log(`  kiểu nhà và phòng ngủ: ${dem(xs, (x) => `${x.houseStyle}:${x.bedroom}`, 30)}\n  tầng: ${dem(xs, (x) => x.floorNumber, 5)}\n  loại hình × kiểu nhà × phòng ngủ × tầng × dự án: ${coSoPhong(xs[0] ?? {}) ? "" : dem(xs, (x) => `${x.propertyType}/${x.houseStyle || "-"}/${x.bedroom}/${x.floorNumber}/${x.du_an}`, 24)}\n  loại hình: ${dem(xs, (x) => x.propertyType)}`);
  }
}
