// Bảng phủ ca GT9, chỉ đọc DB máy thu. Chỉ in số đếm, không in nội dung bài hay định danh người đăng.
import { createRequire } from "node:module";
const GOC = new URL("../../..", import.meta.url).pathname.replace(/\/$/, "");
const pg = createRequire(`${GOC}/pipeline/package.json`)("pg");
const { laChiAnh, ganBaiAnh } = await import(`${GOC}/pipeline/lib/gop-anh.mjs`);
const { repostKey } = await import(`${GOC}/pipeline/transform-zalo.mjs`);
const { loadStgPosts } = await import(`${GOC}/pipeline/lib/test-posts.mjs`);

const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
await c.query("SET default_transaction_read_only = on");
const { posts } = await loadStgPosts(c, "zalo");
const chu = posts.filter((p) => !laChiAnh(p.text));
const anh = posts.filter((p) => laChiAnh(p.text));
const { rows: tin } = await c.query(`SELECT offer_id, post_ids, kind, price_vnd, bedrooms, seller_phone, seller_ref FROM sale_offers WHERE source='S03'`);
const offerCua = new Map(); for (const t of tin) for (const id of t.post_ids ?? []) offerCua.set(id, t);
const gan = ganBaiAnh(chu, anh);
const chuaGhep = anh.filter((p) => !(gan.has(p.post_id) && offerCua.has(gan.get(p.post_id))));

const { rows: nhan } = await c.query(`SELECT post_id, listing_intent, probabilities->'o' AS o, labeled_at FROM silver_labels
  WHERE source_code='S03' AND prompt_version='dg3-s03-v3' AND json_ok ORDER BY labeled_at`);
const nhanBai = new Map(nhan.map((n) => [n.post_id, n]));
const { rows: tepBai } = await c.query(`SELECT post_id, media_files FROM stg_zalo_posts WHERE media_files IS NOT NULL AND jsonb_typeof(media_files)='array' AND jsonb_array_length(media_files)>0`);
const tepCua = new Map(tepBai.map((r) => [r.post_id, r.media_files]));
const bamCua = (p) => [...new Set((tepCua.get(p.post_id) ?? []).map((f) => f.sha256).filter(Boolean))];
const baiTheoId = new Map(posts.map((p) => [p.post_id, p]));
const nhanBam = new Map(); const bamNhieuNhan = new Map();
for (const n of nhan) { const p = baiTheoId.get(n.post_id); if (!p) continue;
  for (const b of bamCua(p)) { const k = `${n.listing_intent}|${n.o?.kind?.v}|${n.o?.price_min_vnd?.v}|${n.o?.bedrooms?.v}`;
    if (!bamNhieuNhan.has(b)) bamNhieuNhan.set(b, new Set()); bamNhieuNhan.get(b).add(k); nhanBam.set(b, n); } }

const vnNgay = (d) => new Date(new Date(d).getTime() + 7 * 3600e3).toISOString().slice(0, 10);
const tinTheo = new Map();
for (const t of tin) for (const k of [t.seller_ref && `r:${t.seller_ref}`, t.seller_phone && `p:${t.seller_phone}`].filter(Boolean)) { if (!tinTheo.has(k)) tinTheo.set(k, []); tinTheo.get(k).push(t); }
const GIAM = /(?<![\p{L}])(?:cắt(?!\s*lỗ)|tiền giảm|hoàn lại|hỗ trợ)(?![\p{L}])/iu;

const dem = new Map(); const cong = (k, don, bai) => { const o = dem.get(k) ?? { don: new Set(), bai: 0 }; o.don.add(don); o.bai += bai; dem.set(k, o); };
const ngay = new Map(); const cuaNgay = (d) => { if (!ngay.has(d)) ngay.set(d, { chuaGhep: 0, coNhan: 0, offer: 0, du: 0, moi: new Set(), trung: new Set(), chan: new Set(), nhieu: new Set() }); return ngay.get(d); };
const donDau = new Map(); const ghiDon = (don, d, tt) => { const o = donDau.get(don); if (!o || d < o.d) donDau.set(don, { d, tt: o && o.tt === "trung" ? "trung" : tt }); else if (tt === "trung") o.tt = "trung"; };
let koTep = 0, xungDotBam = 0;
const neoCua = new Map(); const mauChan = [];
for (const p of [...chuaGhep].sort((a, b) => new Date(a.posted_at) - new Date(b.posted_at))) { const n = nhanBai.get(p.post_id) ?? bamCua(p).map((b) => nhanBam.get(b)).find(Boolean); if (n && !neoCua.has(n.post_id)) neoCua.set(n.post_id, p.sender_id); }
for (const p of chuaGhep) {
  const d = vnNgay(p.posted_at); const N = cuaNgay(d); N.chuaGhep++;
  const bam = bamCua(p); if (!bam.length) koTep++;
  const rieng = nhanBai.get(p.post_id); const quaBam = bam.map((b) => nhanBam.get(b)).find(Boolean);
  const n = rieng ?? quaBam; if (!n) continue; N.coNhan++;
  if (bam.some((b) => (bamNhieuNhan.get(b)?.size ?? 0) > 1)) xungDotBam++;
  const vai = rieng ? "dai-dien" : "cung-bam";
  const o = n.o ?? {}; const kind = o.kind?.v ?? null; const gia = o.price_min_vnd?.v ?? null; const pn = o.bedrooms?.v ?? null;
  const y = n.listing_intent; const nhieu = o.multi_unit?.v ?? null;
  const nguoi = p.sender_id ? `r:${p.sender_id}` : null; const sdt = o.seller_phone?.v ?? null;
  const giaNhom = gia == null ? null : Math.round(Math.log(gia) / Math.log(1.02));
  const don = repostKey({ kind, phuong: null, priceVnd: gia, pricePerm2Vnd: null, areaM2: o.area_m2?.v ?? null, bedrooms: pn, phone: sdt, ma: o.building?.v ? [o.building.v] : [], unit: null }, { sender_id: neoCua.get(n.post_id) ?? p.sender_id, text: "" });
  cong(`y|${y}`, don, 1);
  if (y !== "offer") continue; N.offer++;
  const trichGia = `${o.price_min_vnd?.trich ?? ""}`;
  const xungDot = !rieng && bam.some((b) => (bamNhieuNhan.get(b)?.size ?? 0) > 1);
  const lyDo = xungDot ? "nhan-xung-dot" : !kind ? "thieu-loai" : gia == null ? "thieu-gia" : (kind === "rent_lt" && gia >= 1e9) || (kind === "sale" && gia > 100e9) ? "gia-phi-ly-tren" : (kind === "rent_lt" && gia < 1e6) || (kind === "sale" && gia < 2e8) ? "gia-phi-ly-duoi" : GIAM.test(trichGia) ? "nghi-tien-giam" : gia % 10000 !== 0 ? "nghi-bang-tinh" : null;
  const ds = [...(nguoi ? tinTheo.get(nguoi) ?? [] : []), ...(sdt ? tinTheo.get(`p:${sdt}`) ?? [] : [])];
  const coTin = ds.length ? "cung-nguoi-co-tin" : "chua-co-tin";
  const trung = gia != null && ds.some((t) => t.kind === kind && t.price_vnd && Math.abs(t.price_vnd - gia) / gia <= 0.02 && (pn == null || t.bedrooms == null || t.bedrooms === pn));
  cong(`ca|${kind ?? "?"}|${gia != null ? "co-gia" : "thieu-gia"}|${nhieu ?? "?"}|${trung ? "trung-tin-chu" : coTin}|${vai}`, don, 1);
  cong(`ly-do|${lyDo ?? "nhan"}`, don, 1);
  cong(`cc-gia|${o.price_min_vnd?.cc ?? "?"}`, don, 1);
  cong(`co-sdt|${sdt ? "co" : "khong"}|${p.sender_id ? "co-sender" : "khong-sender"}`, don, 1);
  cong(`du-an|${o.project?.v ? "co" : "khong"}`, don, 1);
  cong(`dien-tich|${o.area_m2?.v != null ? "co" : "khong"}`, don, 1);
  if (lyDo) { if (/nghi-/.test(lyDo)) mauChan.push({ lyDo, don, kind, gia, nhieu, trich: trichGia.slice(0, 120) }); N.chan.add(don); ghiDon(don, d, "chan"); continue; }
  N.du++;
  if (nhieu === "yes") { N.nhieu.add(don); ghiDon(don, d, "nhieu"); continue; }
  ghiDon(don, d, trung ? "trung" : "moi");
  (trung ? N.trung : N.moi).add(don);
}
const so = (o) => `${o.don.size} đơn vị / ${o.bai} bài`;
console.log(`bài chỉ ảnh: ${anh.length}; chưa ghép: ${chuaGhep.length}; không có tệp: ${koTep}; bài có băm mang nhãn khác nhau: ${xungDotBam}`);
console.log("\nTheo ngày VN (10 ngày cuối): chưa ghép | có nhãn | offer | đủ điều kiện | chặn | nhiều căn | trùng tin chữ | MỚI");
for (const d of [...ngay.keys()].sort().slice(-10)) { const n = ngay.get(d); console.log(d, n.chuaGhep, n.coNhan, n.offer, n.du, n.chan.size, n.nhieu.size, n.trung.size, n.moi.size); }
console.log("\nTHEO NGÀY ĐẦU TIÊN của đơn vị: ngày | mới | trùng tin chữ | nhiều căn | chặn");
const bang = new Map(); for (const { d, tt } of donDau.values()) { const o = bang.get(d) ?? { moi: 0, trung: 0, nhieu: 0, chan: 0 }; o[tt]++; bang.set(d, o); }
const tong = { moi: 0, trung: 0, nhieu: 0, chan: 0 };
for (const d of [...bang.keys()].sort()) { const o = bang.get(d); console.log(d, o.moi, o.trung, o.nhieu, o.chan); for (const k in tong) tong[k] += o[k]; }
console.log("TỔNG", JSON.stringify(tong));
const { rows: [m] } = await c.query(`SELECT min(labeled_at)::date a, max(labeled_at) b FROM silver_labels WHERE prompt_version='dg3-s03-v3'`); console.log("nhãn dg3 từ", m.a, "tới", m.b);
const { rows: moi } = await c.query(`SELECT (first_seen AT TIME ZONE 'Asia/Ho_Chi_Minh')::date d, count(*)::int n FROM sale_offers WHERE source='S03' AND first_seen > now() - interval '12 days' GROUP BY 1 ORDER BY 1`); console.log("tin S03 mới hiện có theo ngày:", moi.map((r) => `${r.d.toISOString?.().slice(0,10) ?? r.d}:${r.n}`).join(" "));
process.exitCode = 0;
for (const nhom of ["y", "ly-do", "cc-gia", "co-sdt", "du-an", "dien-tich", "ca"]) {
  console.log(`\n[${nhom}]`);
  for (const [k, o] of [...dem].filter(([k]) => k.startsWith(`${nhom}|`)).sort((a, b) => b[1].don.size - a[1].don.size)) console.log(k.slice(nhom.length + 1).padEnd(62), so(o));
}
if (process.argv.includes("--mau")) { const da = new Set(); for (const m of mauChan) { if (da.has(m.don)) continue; da.add(m.don); console.log(`MAU ${m.lyDo} | ${m.kind} | ${m.gia} | ${m.nhieu} | ${m.trich}`); } }
await c.end();
