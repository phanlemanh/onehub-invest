// do-nen-2312.mjs — TT2: đo nền và mô phỏng đọc gộp S03 lô nhỏ. CHỈ ĐỌC, không gọi model, đầu ra chỉ có số đếm.
//   bash db/db-thu.sh oneinvest_suite_tt2 --chay node _acceptance/doc-gop-lien-tuc-lo-nho/discovery/do-nen-2312.mjs
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { chuGatUrl, khuTrung, laSuKien, textHash } from "../../../pipeline/lib/eval-labels.mjs";
import { testMarker } from "../../../pipeline/lib/test-posts.mjs";
const pg = createRequire(new URL("../../../pipeline/package.json", import.meta.url))("pg");
const PROMPT = "dg3-s03-v3", GIAY_LOI = 7.1, SO_NGAY = 7, VN = 7 * 3600e3, NGAY = 86400e3, PHUT = 60e3;
const ra = []; const in1 = (...a) => { ra.push(a.join(" ")); console.log(...a); };
const ngayVn = (t) => new Date(+t + VN).toISOString().slice(0, 10);
const gioVn = (t) => new Date(+t + VN).getUTCHours() + new Date(+t + VN).getUTCMinutes() / 60;
const q = (a, p) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.ceil(s.length * p) - 1)]; };
const s1 = (x) => (x == null ? "-" : Number(x).toFixed(1));

const c = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c.connect();
await c.query("BEGIN READ ONLY"); await c.query("SET LOCAL statement_timeout = '180s'");
const { rows: [{ m }] } = await c.query("SELECT max(captured_at) m FROM stg_zalo_posts");
const den = Date.parse(`${ngayVn(m)}T00:00:00+07:00`), tu = den - SO_NGAY * NGAY;
in1(`ban chep toi ${new Date(m).toISOString()}; cua so ${ngayVn(tu)}..${ngayVn(den - 1)} (gio VN, ngay tron)`);
const { rows: bai0 } = await c.query(
  `SELECT DISTINCT ON (post_id) post_id, snapshot_id, agent_id, text, group_name, posted_at, captured_at, album_meta IS NOT NULL AS album,
     coalesce(jsonb_typeof(media) = 'array' AND jsonb_array_length(CASE WHEN jsonb_typeof(media) = 'array' THEN media ELSE '[]' END) > 0, false) AS co_media,
     coalesce(jsonb_array_length(CASE WHEN jsonb_typeof(media_files) = 'array' THEN media_files ELSE '[]' END), 0) AS so_tep
   FROM stg_zalo_posts WHERE (agent_id IS NULL OR agent_id <> 'apify-facebook') AND captured_at >= $1 AND captured_at < $2
   ORDER BY post_id, captured_at DESC`, [new Date(tu - NGAY), new Date(den)]);
const bai = bai0.filter((r) => !testMarker(r)).map((r) => ({ ...r, cap: +r.captured_at, ngayBai: ngayVn(r.posted_at ?? r.captured_at), bam: textHash(r.text) }));
const ids = bai.map((r) => r.post_id);
const { rows: tin } = await c.query(
  `SELECT DISTINCT ON (pid) pid, r.offer_id FROM sale_offer_records r, unnest(r.post_ids) AS pid
    WHERE r.source = 'S03' AND pid = ANY ($1) ORDER BY pid, (r.retired_at IS NULL) DESC, r.offer_id`, [ids]);
const tinCua = new Map(tin.map((r) => [r.pid, r.offer_id]));
const { rows: nhan } = await c.query(
  `SELECT post_id, text_hash, labeled_at, cost_usd::float8 usd, json_ok, latency_ms, run_id FROM silver_labels
    WHERE source_code = 'S03' AND prompt_version = $1 AND labeled_at >= $2`, [PROMPT, new Date(tu - NGAY)]);
await c.query("ROLLBACK"); await c.end();

in1("\n[1] mỗi ngày vào máy: bài thô | sự kiện | vào 22h-07h (%) | có ảnh | có ảnh thiếu tệp | chữ rỗng");
const trong = bai.filter((b) => b.cap >= tu);
for (let d = tu; d < den; d += NGAY) {
  const x = trong.filter((b) => b.cap >= d && b.cap < d + NGAY), dem = x.filter((b) => { const g = gioVn(b.cap); return g >= 22 || g < 7; });
  in1(ngayVn(d), x.length, x.filter((b) => laSuKien(b.text)).length, `${dem.length} (${s1(100 * dem.length / x.length)}%)`, x.filter((b) => b.co_media).length, x.filter((b) => b.co_media && !b.so_tep).length, x.filter((b) => !String(b.text ?? "").trim()).length);
}
in1("\n[2] nhãn thật theo ngày chi: lời | JSON hỏng | USD | USD/lời | giây/lời p50");
const theoChi = Map.groupBy(nhan, (n) => ngayVn(n.labeled_at));
for (const [d, x] of [...theoChi].sort()) { const u = x.reduce((s, n) => s + (n.usd ?? 0), 0); in1(d, x.length, x.filter((n) => !n.json_ok).length, u.toFixed(2), (u / x.length).toFixed(5), s1(q(x.map((n) => n.latency_ms ?? 0), .5) / 1000)); }
const usdLoi = nhan.reduce((s, n) => s + (n.usd ?? 0), 0) / nhan.length;
const capCua = new Map(bai.map((b) => [b.post_id, b.cap]));
in1("\n[3] độ trễ thật bài vào máy → có nhãn, theo ngày vào máy: n | p50 phút | p90 phút");
for (let d = tu; d < den; d += NGAY) {
  const t = nhan.filter((n) => n.json_ok && capCua.get(n.post_id) >= d && capCua.get(n.post_id) < d + NGAY).map((n) => (+n.labeled_at - capCua.get(n.post_id)) / PHUT);
  in1(ngayVn(d), t.length, s1(q(t, .5)), s1(q(t, .9)));
}
// nền: khử trùng theo ngày bài như lượt đêm
in1("\n[4] số lời nếu đọc theo lượt đêm (khử trùng cả ngày bài) mỗi ngày bài");
const nen = {};
for (const [d, x] of Map.groupBy(bai, (b) => b.ngayBai)) if (d >= ngayVn(tu) && d < ngayVn(den)) nen[d] = khuTrung(x, tinCua).dai.length;
in1(Object.entries(nen).sort().map(([d, n]) => `${d}:${n}`).join(" "), "| TB", s1(Object.values(nen).reduce((a, b) => a + b, 0) / SO_NGAY));

// mô phỏng: nhịp nạp 15′ 07:00–22:00 + lượt 00:00 (lịch hiện hành) hoặc 24/7
function nhip(suot, buoc = 15) { const r = []; for (let d = tu; d < den + NGAY; d += NGAY) for (let p = 0; p < 1440; p += buoc) if (suot || p === 0 || (p >= 420 && p <= 1320)) r.push(d + p * PHUT); return r; }
// thuTu "sau" = nạp → transform → đọc (biết tin rồi mới chọn, ít lời nhất), nhãn vào tin ở lượt sau
// thuTu: "truoc" = nạp → đọc (tối đa tranGiay) → transform, nhãn vào tin ngay lượt ấy · "songsong" = đọc cạnh transform, nhãn vào tin ở lượt sau
const TRANSFORM = 6 * PHUT; // đo 22–23/12: transform-zalo p50 362 s
function moPhong({ suot, luat, thuTu, buoc = 15, songSong = 4, tranGiay = 180, bamKhoa = true }) {
  const ds = [...trong].sort((a, b) => a.cap - b.cap); let i = 0;
  const theoNgay = new Map(), biet = new Map(), daDoc = new Set(), khoaDoc = new Set(), tre = [], ngayLoi = new Map(), loLon = [], them = [];
  let cho = [], giuCho = 0; const moi = new Set(), cacNhip = nhip(suot, buoc);
  cacNhip.forEach((t, it) => {
    if (thuTu === "sau") for (const x of ds.slice(i)) { if (x.cap > t) break; if (tinCua.has(x.post_id)) biet.set(x.post_id, tinCua.get(x.post_id)); }
    const mo = t + (thuTu === "sau" ? 8 * PHUT : 10e3), dung = mo + tranGiay * 1000, vua = [];
    while (i < ds.length && ds[i].cap <= t) { const b = ds[i++]; vua.push(b); moi.add(b.ngayBai); if (!theoNgay.has(b.ngayBai)) theoNgay.set(b.ngayBai, []); theoNgay.get(b.ngayBai).push(b); }
    let can = [];
    if (luat === "cu") { for (const d of moi) for (const u of khuTrung(theoNgay.get(d), biet).dai) if (!daDoc.has(u.post_id)) can.push(u); }
    else {
      const thay = new Set();
      for (const b of [...cho, ...vua]) {
        if (laSuKien(b.text) || daDoc.has(b.post_id)) continue;
        const chu = chuGatUrl(b.text), k = [biet.has(b.post_id) ? `o:${biet.get(b.post_id)}|${b.ngayBai}` : null, chu ? `c:${chu}|${b.ngayBai}` : null, bamKhoa ? `h:${b.bam}|${b.ngayBai}` : null].filter(Boolean);
        if (k.some((x) => khoaDoc.has(x) || thay.has(x))) continue;
        k.forEach((x) => thay.add(x)); can.push({ ...b, k });
      }
    }
    const lam = Array(songSong).fill(mo), con = [], xong = [];
    for (const u of can) {
      const w = lam.indexOf(Math.min(...lam));
      if (lam[w] >= dung) { con.push(u); continue; }
      lam[w] += GIAY_LOI * 1000; daDoc.add(u.post_id); (u.k ?? []).forEach((x) => khoaDoc.add(x)); xong.push([u, lam[w]]);
    }
    const hetDoc = xong.length ? Math.max(...lam) : mo; them.push((hetDoc - mo) / 1000);
    const dung1 = thuTu === "truoc" ? hetDoc + TRANSFORM : (cacNhip[it + 1] ?? t + 15 * PHUT) + 10e3 + TRANSFORM;
    for (const [u, luc] of xong) { const cap = capCua.get(u.post_id); tre.push([cap, (luc - cap) / PHUT, (dung1 - cap) / PHUT]); const dc = ngayVn(luc); ngayLoi.set(dc, (ngayLoi.get(dc) ?? 0) + 1); }
    cho = con; if (con.length) giuCho++; else moi.clear(); if (xong.length) loLon.push(xong.length);
    for (const b of vua) if (tinCua.has(b.post_id)) { biet.set(b.post_id, tinCua.get(b.post_id)); if (daDoc.has(b.post_id)) khoaDoc.add(`o:${tinCua.get(b.post_id)}|${b.ngayBai}`); }
  });
  let demCu = 0, demNhom = 0;
  for (const [d, x] of theoNgay) { if (d < ngayVn(tu) || d >= ngayVn(den)) continue; for (const u of khuTrung(x, tinCua).dai) if (!daDoc.has(u.post_id)) { demCu++; const kh = [tinCua.has(u.post_id) ? `o:${tinCua.get(u.post_id)}|${d}` : null, chuGatUrl(u.text) ? `c:${chuGatUrl(u.text)}|${d}` : null, `h:${u.text_hash}|${d}`].filter(Boolean); if (!kh.some((k) => khoaDoc.has(k))) demNhom++; } }
  const tb = tre.length / SO_NGAY, banNgay = tre.filter(([c0]) => { const g = gioVn(c0); return g >= 7 && g < 21.75; });
  const cot = (x, j) => `${s1(q(x.map((y) => y[j]), .5))}/${s1(q(x.map((y) => y[j]), .9))}`;
  const p90N = [...Map.groupBy(tre, ([c0]) => ngayVn(c0))].sort().map(([, x]) => s1(q(x.map((y) => y[1]), .9)));
  in1(`${suot ? "24/7 " : "7-22h"} ${buoc}′ ${luat.padEnd(4)} ${thuTu.padEnd(8)} ${songSong} lời ${tranGiay}s | ${s1(tb)} lời/ngày, nhiều nhất ${Math.max(...ngayLoi.values())}, ${(tb * usdLoi).toFixed(2)} USD | đọc xong p50/p90: cả ngày ${cot(tre, 1)}, 7h-21h45 ${cot(banNgay, 1)} | vào tin p50/p90: cả ngày ${cot(tre, 2)}, 7h-21h45 ${cot(banNgay, 2)} | lô p50 ${q(loLon, .5)} p90 ${q(loLon, .9)} max ${q(loLon, 1)} | lượt dài thêm p50 ${s1(q(them, .5))}s p90 ${s1(q(them, .9))}s max ${s1(q(them, 1))}s | lượt dồn việc sang sau ${giuCho} | lượt đêm đọc thêm mỗi ngày: luật đêm hiện tại ${s1(demCu / SO_NGAY)}, luật nhóm ${s1(demNhom / SO_NGAY)} | p90 đọc xong từng ngày ${p90N.join(" ")}`);
}
in1(`\n[5] mô phỏng (${GIAY_LOI} s/lời, ${usdLoi.toFixed(5)} USD/lời, transform 6′; «cu» = chọn đại diện như lượt đêm, «nhom» = nhóm đã đọc thì không gọi lại)`);
const KHONG_TRAN = 600;
in1("a) không khoá băm (đối chứng của lần đo đầu), luật cũ, luật nhóm — không trần");
moPhong({ suot: false, luat: "nhom", thuTu: "truoc", songSong: 16, tranGiay: KHONG_TRAN, bamKhoa: false });
for (const luat of ["cu", "nhom"]) moPhong({ suot: false, luat, thuTu: "truoc", songSong: 16, tranGiay: KHONG_TRAN });
in1("b) ứng viên, lịch hiện hành");
for (const o of [{ songSong: 4, tranGiay: 180 }, { songSong: 4, tranGiay: 240 }, { songSong: 6, tranGiay: 180 }, { songSong: 8, tranGiay: 120 }, { songSong: 8, tranGiay: 180 }]) moPhong({ suot: false, luat: "nhom", thuTu: "truoc", ...o });
moPhong({ suot: false, luat: "nhom", thuTu: "songsong", tranGiay: 480 }); moPhong({ suot: false, luat: "nhom", thuTu: "sau", tranGiay: 400 });
in1("c) nạp cả đêm");
for (const o of [{ songSong: 4, tranGiay: 180 }, { songSong: 8, tranGiay: 180 }]) moPhong({ suot: true, luat: "nhom", thuTu: "truoc", ...o });
in1("\n[6] bài mỗi 15 phút 07-22h: p50, p90, max");
const o = Map.groupBy(trong.filter((b) => gioVn(b.cap) >= 7 && gioVn(b.cap) < 22), (b) => Math.floor(b.cap / 900e3)); const sl = [...o.values()].map((x) => x.length);
in1(q(sl, .5), q(sl, .9), q(sl, 1));
writeFileSync(new URL("./do-nen-2312.txt", import.meta.url), ra.join("\n") + "\n");
