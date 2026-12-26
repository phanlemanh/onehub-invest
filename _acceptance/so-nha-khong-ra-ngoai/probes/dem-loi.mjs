// dem-loi.mjs — đếm từng lối cho thẻ Cổng Phạm vi, trên bản chép ở M5. In số đếm và ví dụ đã che chữ số số nhà, số ngõ bằng «•».
import { docTin, hoi, mocDb } from "./doc-ban-chep.mjs";
import { catCaNgo, catGiuChu, catSoNha, gon as gonChu, trangTinHomNay } from "./luat-thu.mjs";

const gon = (v) => (v == null ? null : gonChu(v) || null);
const che = (s) => (s === null ? "(trống)" : s.replace(/\d/g, "•"));
const tin = docTin();
console.log("mốc bản chép:", mocDb());
const bang = (ten, ds, nay) => {
  const r = { tin: ds.length, coDuong: 0, coSoNha: 0, chiMotSo: 0, coSoNgo: 0, hoacHai: 0, doiSoNha: 0, trongSoNha: 0, doiCaHai: 0, trongCaHai: 0, doiGiuChu: 0, trongGiuChu: 0, tangLai: 0 };
  const vd = { nha: new Map(), ngo: new Map(), trong: new Map(), lai: new Map(), doi: new Map(), chu: new Map() };
  const them = (m, a, b) => { const k = `${che(a)} → ${che(b)}`; m.set(k, (m.get(k) ?? 0) + 1); };
  for (const t of ds) {
    const g = gon(t.d); if (!g) continue;
    const c = gon(nay(t.d.normalize("NFC").trim())); if (c) r.coDuong++;
    const A = catSoNha(g), B = catCaNgo(g);
    const cA = c === null ? null : catSoNha(c), cB = c === null ? null : catCaNgo(c);
    const nha = c !== null && cA !== gon(c), ngo = cA !== null && cB !== cA;
    if (nha) { r.coSoNha++; if (cA === null) r.chiMotSo++; them(vd.nha, c, cA); }
    if (ngo) { r.coSoNgo++; them(vd.ngo, cA, cB); }
    if (nha || ngo) r.hoacHai++;
    if (A !== c) { r.doiSoNha++; if (A === null) r.trongSoNha++; }
    if (B !== c) { r.doiCaHai++; if (B === null) { r.trongCaHai++; them(vd.trong, c, B); } else if (!nha && !ngo) them(vd.doi, c, B); }
    const C = catGiuChu(g); if (C !== c) { r.doiGiuChu++; if (C === null) r.trongGiuChu++; else if (ngo) them(vd.chu, cA, C); }
    if (c !== A && A !== null && (c === null || A.length > c.length)) { r.tangLai++; them(vd.lai, c, A); }
  }
  console.log(`\n== ${ten}`, JSON.stringify(r));
  for (const [k, m] of Object.entries(vd)) console.log(`  [${k}] ${m.size} dạng\n    ` + [...m].sort((a, b) => b[1] - a[1]).slice(0, Number(process.env.VD ?? 45)).map(([x, n]) => `${n}× ${x}`).join("\n    "));
};
bang("API hôm nay (trả nguyên ô)", tin, (g) => g);
bang("trang tin hôm nay (cắt số đầu chuỗi)", tin.filter((t) => t.hien), trangTinHomNay);
// Phần còn lại sau lối cắt cả hai mà vẫn đáng ngờ: còn chữ ngõ/hẻm kèm số, còn số có gạch chéo, còn số đứng đầu.
const ngo = new Map(); let soNgo = 0;
for (const t of tin) { const B = catCaNgo(t.d); if (B && /(?:ngõ|ngách|hẻm|hẽm|kiệt|hem|ngo|ngach|kiet|số nhà)\.?\s*\d|\d\s?\/\s?\d|^\d|\d{4,}/iu.test(B)) { soNgo++; const k = che(B); ngo.set(k, (ngo.get(k) ?? 0) + 1); } }
console.log(`\n== còn đáng ngờ sau khi cắt cả hai: ${soNgo} tin\n    ` + [...ngo].sort((a, b) => b[1] - a[1]).slice(0, 60).map(([x, n]) => `${n}× ${x}`).join("\n    "));
// Ô toà (buildingName) có mang số nhà không: ngoài phạm vi hàng, đếm để nói thật trên thẻ.
console.log("\n== ô toà:", JSON.stringify(hoi(`SELECT count(*) FILTER (WHERE block_raw IS NOT NULL) AS co_toa,
  count(*) FILTER (WHERE block_raw ~* '(số nhà|nhà số|ngõ|ngách|hẻm|kiệt)\\s*\\d') AS toa_mang_so_nha_ngo,
  count(*) FILTER (WHERE block_raw ~ '\\d+/\\d+') AS toa_co_gach_cheo
  FROM sale_offers WHERE kind IN ('sale','rent_lt') AND source NOT IN ('S02','S08')`)));
// Số trần cuối tên («Lái Thiêu 107», «Phan Trung 123»): giữ. Tách theo dữ liệu: tên gốc đứng một mình (không số) ở ≥ 20 tin và gấp ≥ 5 lần
// số tin mang chính tên + số ấy → nhiều khả năng là số nhà; còn lại coi là tên đường mang số.
const HO_SO = /(?:^|\s)(?:đường|duong|phố|số|lộ|tỉnh|huyện|dx|đx|dh|đh|dt|đt|tl|ql|hl|km|khu|ấp|đai|tháng|tổ|kênh|quận|phường|lô)\s+\d+[a-z]?$/iu;
const goc = (d) => d.toLowerCase().replace(/^(?:đường|phố)\s+/u, "");
const dem = new Map(), cuoi = [];
for (const t of tin) {
  const d = catGiuChu(t.d)?.split(", ")[0]; if (!d) continue;
  const k = goc(d); dem.set(k, (dem.get(k) ?? 0) + 1);
  if (/\p{L}{2,}\s+\d+[a-z]?$/u.test(k) && !HO_SO.test(d)) cuoi.push([t, k]);
}
const nghi = cuoi.filter(([, k]) => { const g = dem.get(k.replace(/\s+\d+[a-z]?$/u, "")) ?? 0; return g >= 20 && g >= 5 * dem.get(k); });
const hinh = new Map(); for (const [, k] of nghi) { const h = che(k); hinh.set(h, (hinh.get(h) ?? 0) + 1); }
console.log("\n== số trần cuối tên, giữ: API", cuoi.length, "· trang tin", cuoi.filter(([t]) => t.hien).length,
  "· trong đó nhiều khả năng là số nhà: API", nghi.length, "· trang tin", nghi.filter(([t]) => t.hien).length,
  "\n    " + [...hinh].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([x, n]) => `${n}× ${x}`).join("\n    "));
// Bất biến: đầu ra khác null giữ đủ từ chữ của đầu vào, trừ từ chỉ số nhà, lô và cụm ngõ. In số tin vi phạm.
const BO = new Set("số nhà sn lô căn block địa chỉ ngõ ngo ngách ngach hẻm hem hẽm kiệt kiet kiêt trong đường".split(" "));
const tu = (x) => (x.toLowerCase().match(/(?<![\p{L}\d])\p{L}{2,}(?![\p{L}\d])/gu) ?? []);
const mat = new Map(); let soMat = 0;
for (const t of tin) {
  const g = gon(t.d), r = catGiuChu(t.d); if (!g || !r) continue;
  const co = new Set(tu(r)), thieu = tu(g).filter((x) => !co.has(x) && !BO.has(x));
  const kiet = (g.match(/thường kiệt|văn kiệt|tuấn kiệt|anh kiệt/giu) ?? []).length > (r.match(/thường kiệt|văn kiệt|tuấn kiệt|anh kiệt/giu) ?? []).length;
  if (thieu.length || kiet) { soMat++; const k = `${che(g)} → ${che(r)}`; mat.set(k, (mat.get(k) ?? 0) + 1); }
}
console.log(`\n== mất chữ của tên đường: ${soMat} tin\n    ` + [...mat].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([x, n]) => `${n}× ${x}`).join("\n    "));
