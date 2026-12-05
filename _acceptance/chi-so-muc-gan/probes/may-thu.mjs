// may-thu.mjs — E10 (AC-8) của hồ sơ chi-so-muc-gan: trên bản chép DB máy thu (DATABASE_URL = oneinvest_suite_*), so mọi ô nhỏ nhất
// của mucGan với một câu đếm ĐỘC LẬP viết ở đây (không dùng sqlDem), kiểm vùng là thị trường, in số ô từ 30 tin; chạy 600 thật trên
// bản chép rồi so «Có phường» S03 với đếm khu cấp phường. Đối chứng: câu đếm độc lập bỏ loại xung_dot phải lệch, hoặc in rõ 0 xung đột.
// Ghi .acceptance-runs/chi-so-muc-gan/may-thu.md. Thoát 0 khi khớp hết, 1 khi lệch, 2 khi sai đích.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import pg from "../../../pipeline/node_modules/pg/lib/index.js";

import { MUC, mucGan } from "../../../pipeline/lib/muc-gan.mjs";
import { ngayVn } from "../../../pipeline/lib/do-hang-ngay.mjs";
import { chayLamTuoi } from "../../../pipeline/refresh-data-flow.mjs";

const NGUON = ["S03", "S05", "S06"];   // viết cứng: không mượn hằng của mã đang đo
const GOC = join(import.meta.dirname, "..", "..", "..");
const URL_ = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(URL_)) { console.error("may-thu: DATABASE_URL phải là bản chép oneinvest_suite_*"); process.exit(2); }

// Câu đếm độc lập: mỗi tin một mức theo thứ tự ưu tiên, viết bằng EXISTS từng bảng (khác khuôn max(CASE) của sqlDem).
// `boXungDot` (đối chứng): bỏ luật «xung đột không tính là gắn». View offer_building để muc NULL ở dòng xung_dot, nên không lọc theo muc.
const DOC_LAP = (boXungDot = false) => `
  SELECT o.source AS nguon, coalesce(CASE WHEN a.region_type = 'market' THEN a.id ELSE a.parent_id END, 'chua-ro') AS vung,
         coalesce(nullif(o.property_type, ''), 'unknown') AS loai,
         CASE WHEN EXISTS (SELECT 1 FROM offer_unit u WHERE u.offer_id = o.offer_id AND u.status = 'gan' AND u.muc = 'can') THEN 'can'
              WHEN EXISTS (SELECT 1 FROM offer_unit u WHERE u.offer_id = o.offer_id AND u.status = 'gan' AND u.muc = 'truc') THEN 'truc'
              WHEN EXISTS (SELECT 1 FROM offer_building b WHERE b.offer_id = o.offer_id AND ${boXungDot ? "(b.status = 'xung_dot' OR (b.status = 'gan' AND b.muc = 'toa'))" : "b.status = 'gan' AND b.muc = 'toa'"}) THEN 'toa'
              WHEN EXISTS (SELECT 1 FROM offer_building b WHERE b.offer_id = o.offer_id AND b.status = 'gan' AND b.muc = 'vung') THEN 'phan_khu'
              WHEN EXISTS (SELECT 1 FROM offer_project p WHERE p.offer_id = o.offer_id AND p.status = 'mot_du_an') THEN 'du_an'
              WHEN a.region_type = 'submarket' THEN 'phuong' WHEN a.id IS NOT NULL THEN 'chi_tinh' ELSE 'khong_kv' END AS muc,
         count(*)::int AS n
    FROM sale_offers o LEFT JOIN areas a ON a.id = o.area_id
   WHERE o.source = ANY ($1) GROUP BY 1, 2, 3, 4`;
const khoa = (x) => `${x.nguon}|${x.vung}|${x.loai}`;
function oTu(rows) {
  const m = new Map();
  for (const r of rows) {
    const k = khoa(r);
    if (!m.has(k)) m.set(k, MUC.map(() => 0));
    m.get(k)[MUC.indexOf(r.muc)] += r.n;
  }
  return m;
}

const c = new pg.Client({ connectionString: URL_ });
await c.connect();
const ra = [];
let lech = 0;
try {
  await c.query("BEGIN READ ONLY");
  const t0 = Date.now();
  const r = await mucGan(c, ngayVn(Date.now()));
  const giay = ((Date.now() - t0) / 1000).toFixed(1);
  const doc = oTu((await c.query(DOC_LAP(), [NGUON])).rows);
  const may = new Map(r.detail.o.map((x) => [khoa(x), x.n]));
  for (const k of new Set([...doc.keys(), ...may.keys()])) {
    const a = may.get(k)?.join(",") ?? "vắng", b = doc.get(k)?.join(",") ?? "vắng";
    if (a !== b) { lech++; ra.push(`- LỆCH ô ${k}: máy ${a} · đếm độc lập ${b}`); }
  }
  const coNguon = new Set(r.detail.o.map((x) => x.nguon));
  const { rows: ng } = await c.query("SELECT DISTINCT source AS s FROM sale_offers WHERE source = ANY ($1)", [NGUON]);
  for (const { s } of ng) if (!coNguon.has(s)) { lech++; ra.push(`- LỆCH thiếu nguồn ${s}`); }
  for (const g of r.detail.gop) {   // mọi dòng gộp bằng tổng các ô ĐẾM ĐỘC LẬP khớp khoá
    const con = [...doc].filter(([k]) => { const [n, v, l] = k.split("|"); return n === g.nguon && (g.vung === "*" || v === g.vung) && (g.loai === "*" || l === g.loai); });
    const t = MUC.map((_, i) => con.reduce((s, [, x]) => s + x[i], 0)).join(",");
    if (t !== g.n.join(",")) { lech++; ra.push(`- LỆCH dòng gộp ${g.nguon}|${g.vung}|${g.loai}: máy ${g.n.join(",")} · đếm độc lập ${t}`); }
  }
  const vungs = [...new Set(r.detail.o.map((x) => x.vung).filter((v) => v !== "chua-ro"))];
  const { rows: kv } = await c.query("SELECT id, region_type FROM areas WHERE id = ANY ($1)", [vungs]);
  const khongPhaiTT = vungs.filter((v) => kv.find((x) => x.id === v)?.region_type !== "market");
  if (khongPhaiTT.length) { lech++; ra.push(`- LỆCH vùng không phải thị trường: ${khongPhaiTT.length} vùng`); }
  const dc = oTu((await c.query(DOC_LAP(true), [NGUON])).rows);
  // Số tin phải dời vào ô «toa» khi bỏ luật: tin đang rao của ba nguồn có dòng xung đột và chưa gắn tới căn hay trục.
  const { rows: [xd] } = await c.query(`SELECT count(*)::int n, count(*) FILTER (WHERE NOT EXISTS (SELECT 1 FROM offer_unit u
      WHERE u.offer_id = o.offer_id AND u.status = 'gan' AND u.muc IN ('can', 'truc')))::int AS doi
    FROM sale_offers o WHERE o.source = ANY ($1) AND EXISTS (SELECT 1 FROM offer_building b WHERE b.offer_id = o.offer_id AND b.status = 'xung_dot')`, [NGUON]);
  const tongToa = (m) => [...m.values()].reduce((s, x) => s + x[MUC.indexOf("toa")], 0);
  const doiThay = tongToa(dc) - tongToa(doc);
  const dcLech = [...dc.keys()].some((k) => dc.get(k).join(",") !== doc.get(k)?.join(","));
  if (doiThay !== xd.doi || (xd.doi > 0 && !dcLech)) { lech++; ra.push(`- ĐỐI CHỨNG HỎNG: bỏ luật xung đột phải dời ${xd.doi} tin vào ô toà, thấy ${doiThay}`); }
  ra.unshift(`Bước mức gắn ${giay} giây · ${r.detail.o.length} ô nhỏ nhất · ${xd.n} tin đang rao có gắn toà xung đột, ${xd.doi} tin phải dời, đối chứng dời ${doiThay}${xd.doi ? "" : " (0 tin phải dời — đối chứng không phân biệt)"}`, "",
    "| Nguồn | " + MUC.join(" | ") + " | Tổng | Ô từ 30 tin |", "|---|" + MUC.map(() => "---|").join("") + "---|---|",
    ...r.detail.gop.filter((x) => x.vung === "*" && x.loai === "*").map((x) => {
      const o = r.detail.o.filter((y) => y.nguon === x.nguon);
      return `| ${x.nguon} | ${x.n.join(" | ")} | ${x.tong} | ${o.filter((y) => y.tong >= 30).length}/${o.length} |`;
    }), "");
  await c.query("ROLLBACK");
  // «Có phường» S03 của 600 thật trên bản chép (600 tự mở và chốt giao dịch; bản chép xoá khi lượt xong).
  const { rows: [dem] } = await c.query(`SELECT count(*) FILTER (WHERE o.area_id IS NOT NULL)::int co_kv,
      count(*) FILTER (WHERE a.region_type = 'submarket')::int phuong FROM sale_offers o LEFT JOIN areas a ON a.id = o.area_id WHERE o.source = 'S03'`);
  await chayLamTuoi(c, readFileSync(join(GOC, "pipeline/sql/600_data_flow.sql"), "utf8"));
  const { rows: [f] } = await c.query("SELECT facts FROM data_flow_snapshot WHERE time_window = 'all'");
  const s03 = f.facts.sources.find((x) => x.source === "S03");
  if (s03.withWard !== dem.phuong) { lech++; ra.push(`- LỆCH Có phường S03: 600 ${s03.withWard} · đếm khu cấp phường ${dem.phuong}`); }
  ra.push(`Có phường S03: trước DF7 (mọi area_id) ${dem.co_kv} → sau ${s03.withWard} (đếm khu cấp phường ${dem.phuong})`);
} finally {
  await c.end().catch(() => {});
}
const bao = [`# Đo mức gắn trên bản chép DB máy thu — ${new Date().toISOString()}`, "", ...ra, "", lech ? `KẾT: LỆCH ${lech}` : "KẾT: KHỚP"].join("\n");
writeFileSync(join(GOC, ".acceptance-runs/chi-so-muc-gan/may-thu.md"), bao + "\n");
console.log(bao);
process.exit(lech ? 1 : 0);
