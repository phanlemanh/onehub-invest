#!/usr/bin/env node
// do-lan-dang.mjs — hồ sơ _acceptance/lop-bai-dang-chung (GT2) AC-8, AC-9: lệnh đo ba nơi đọc cùng một lớp «lần đăng».
//   - transform: ảnh ghép trong bảng `media` của mỗi tin S03 bằng ảnh của các lần đăng có bài chữ thuộc tin.
//   - đọc ảnh: bài chỉ-ảnh «đã gán» của tập đọc (chonTapDoc) bằng ảnh thuộc lần đăng có bài chữ.
//   - gắn nhãn: cụm của lát ghép theo lớp (luat "lan-dang@1") bằng lớp tính lại trên bài đã có lúc ghép (giờ thu captured_at ≤ luc:
//     bài thu bù sau lượt ghép không lọt vào lớp tính lại — GT2 vòng 3, AC-8).
// In số bài ảnh theo cách ghép và số «Ghép sai» trước / sau. Chỉ đọc: một giao dịch READ ONLY, statement_timeout 60 giây.
// Đầu ra chỉ có số, mã tin (offer_id), mã bài (post_id), mã thẻ (item_id): không chữ bài, tên nhóm, tên người, chuỗi kết nối.
// Thoát 1 khi một nơi lệch lớp, in tên nơi và mã đầu tiên.
// Giới hạn: bảng media phản ánh lượt transform gần nhất — bài chỉ-ảnh thu sau lượt đó có thể làm lệch transform tới lượt kế.
// Gắn nhãn: captured_at là giờ thu snapshot, không phải giờ nạp vào stg — snapshot thu trước lượt ghép mà nạp sau lượt ghép vẫn lọt
// vào lớp tính lại (khe nạp trễ; thu bù sau lượt ghép thì không).
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { laChiAnh, soChuGan } from "./lib/gop-anh.mjs";
import { demAlbumThang, docAlbum, kemAlbum, lanDang } from "./lib/lan-dang.mjs";
import { LUAT_GHEP } from "./lib/ghep-mau.mjs";
import { loadStgPosts } from "./lib/test-posts.mjs";
import { napTapDoc } from "./lib/vlm-anh.mjs";
import { mediaRowsFromPosts } from "./media-rows.mjs";
import { khoaTrungMedia } from "./transform-media.mjs";

const giay = (v) => new Date(v).getTime();
const khoaNguoi = (p) => `${p.conversation_id}|${p.sender_id}`;
export const N_TOI_THIEU = 30;

/**
 * Luật so transform. Mỗi tin S03: A = bài nguồn của dòng media ngoài post_ids; E = ảnh của các lần có chu_ref thuộc post_ids.
 * Thừa = A \ E. Thiếu = E \ A, trừ bài không có tệp nào và bài mà MỌI tệp trùng (khoaTrungMedia) tệp của bài riêng của tin.
 * @param {{ offer_id: string, post_ids: string[] }[]} tin
 * @param {{ offer_id: string, post_id: string }[]} media dòng bảng media (resource_record_key, originating_system_resource_record_key)
 * @param {Map<string, object[]>} anhBai dòng media dựng từ tệp của từng bài (local_file, media_url, url_da_khu, sha256)
 * @param {{ lan: Map<string, any>, theoBai: Map<string, any> }} kq kết quả lanDang
 */
export function soLechTransform(tin, media, anhBai, kq) {
  const theoTin = new Map();
  for (const m of media) {
    if (!theoTin.has(m.offer_id)) theoTin.set(m.offer_id, new Set());
    theoTin.get(m.offer_id).add(m.post_id);
  }
  let thua = 0, thieu = 0, dau = null;
  for (const t of tin) {
    const rieng = new Set(t.post_ids ?? []);
    const A = [...(theoTin.get(t.offer_id) ?? [])].filter((id) => !rieng.has(id));
    const E = new Set();
    // Chỉ lần có chu_ref là bài của tin (như chú thích): lần album không chữ mang lan_id = post_id ảnh đầu, tin GT9 đúc từ bài chỉ
    // có ảnh chứa mã đó mà không phải bài chữ của lần nào — không đòi ảnh album cho tin ấy (GT2 vòng 6, E10/E11).
    for (const id of rieng) { const l = kq.lan.get(id); if (l?.chu_ref === id) for (const a of l.anh_refs) E.add(a); }
    const coTrong = new Set(A);
    for (const id of A) if (!E.has(id)) { thua++; dau ??= id; }
    const trung = khoaTrungMedia([...rieng].flatMap((id) => anhBai.get(id) ?? []));
    for (const id of E) {
      if (coTrong.has(id)) continue;
      const tep = anhBai.get(id) ?? [];
      if (!tep.length || tep.every(trung)) continue;
      thieu++; dau ??= id;
    }
  }
  return { so: tin.length, thua, thieu, dau };
}

/** Luật so đọc ảnh: bài chỉ-ảnh «chi-anh-da-gan» của chonTapDoc ⇔ ảnh thuộc lần đăng có bài chữ. */
export function soLechDocAnh(loai, kq) {
  const anh = loai.filter((l) => l.ly_do === "chi-anh-da-gan" || l.ly_do === "chi-anh-khong-gan");
  let lech = 0, dau = null;
  for (const l of anh) {
    const coChu = Boolean(kq.lan.get(kq.theoBai.get(l.post_id)?.lan_id)?.chu_ref);
    if (coChu !== (l.ly_do === "chi-anh-da-gan")) { lech++; dau ??= l.post_id; }
  }
  return { so: anh.length, lech, dau };
}

/**
 * Cụm mà lớp cho một thẻ: bài thuộc lần đăng → cụm của lần; ảnh lẻ → chính nó; bài chữ không lần đăng → chính nó không ảnh (khớp dấu
 * trùng giả của nhomTrung cho thẻ bài chữ không cụm bị ẩn — GT2 vòng 3, AC-6); bài không có trong lớp → null.
 */
function cumCua(refId, kq, posts) {
  const vt = kq.theoBai.get(refId);
  if (vt) { const l = kq.lan.get(vt.lan_id); return { chu_ref: l.chu_ref, anh_refs: l.anh_refs }; }
  const p = posts.find((x) => x.post_id === refId);
  if (!p) return null;
  return laChiAnh(p.text) ? { chu_ref: null, anh_refs: [refId] } : { chu_ref: refId, anh_refs: [] };
}
const cungCum = (g, c) => (g?.chu_ref ?? null) === (c?.chu_ref ?? null) && JSON.stringify(g?.anh_refs ?? []) === JSON.stringify(c?.anh_refs ?? []);

/**
 * Luật so gắn nhãn. Lát luat "lan-dang@1": lớp tính lại trên bài đã có lúc ghép — giờ thu ≤ ghep.luc (`thu`: post_id → captured_at;
 * bài vắng giờ thu thì dùng posted_at) — so chu_ref và anh_refs. Lát không luat (ghép trước GT2): đếm riêng số thẻ và số khác lớp
 * hôm nay, không cộng vào lệch.
 * @param {Map<string, string|Date>} [thu]
 */
export function soLechGanNhan(items, posts, thu = new Map()) {
  const theoLuc = new Map();
  const daCo = (p, luc) => giay(thu.get(p.post_id) ?? p.posted_at) <= giay(luc);
  const lopLuc = (luc) => {
    if (!theoLuc.has(luc)) {
      const ds = luc ? posts.filter((p) => daCo(p, luc)) : posts;
      theoLuc.set(luc, { kq: lanDang(ds), ds });
    }
    return theoLuc.get(luc);
  };
  let so = 0, lech = 0, dau = null, cu_so = 0, cu_khac = 0;
  for (const it of items) {
    if (!it.ghep) continue;
    if (it.ghep.luat === LUAT_GHEP) {
      so++;
      const { kq, ds } = lopLuc(it.ghep.luc ?? null);
      if (!cungCum(it.ghep, cumCua(it.ref_id, kq, ds))) { lech++; dau ??= String(it.item_id); }
    } else {
      cu_so++;
      const { kq, ds } = lopLuc(null);
      if (!cungCum(it.ghep, cumCua(it.ref_id, kq, ds))) cu_khac++;
    }
  }
  return { so, lech, dau, cu_so, cu_khac };
}

/** Số bài chỉ-ảnh theo cách ghép; album_thang = số ảnh album mà luật thời gian gán bài chữ khác bài chữ của lần đăng. */
export function demBaiAnh(posts, kq) {
  const chuTheoNguoi = new Map();
  for (const p of posts) {
    if (laChiAnh(p.text) || !p.sender_id || !p.conversation_id) continue;
    const k = khoaNguoi(p);
    if (!chuTheoNguoi.has(k)) chuTheoNguoi.set(k, []);
    chuTheoNguoi.get(k).push(p);
  }
  const d = { tong: 0, album: 0, suy_ra: 0, khong_lan: 0, mo_ho: 0, album_thang: 0 };
  for (const a of posts) {
    if (!laChiAnh(a.text)) continue;
    d.tong++;
    const cach = kq.theoBai.get(a.post_id)?.cach;
    if (cach === "album") d.album++;
    else if (cach === "suy-ra") d.suy_ra++;
    else d.khong_lan++;
    if (a.sender_id && a.conversation_id && soChuGan(chuTheoNguoi.get(khoaNguoi(a)) ?? [], a) >= 2) d.mo_ho++;
  }
  d.album_thang = demAlbumThang(posts, kq);
  return d;
}

/** Khoảng tin cậy Wilson 95% của k/n; n = 0 trả [0, 0]. */
export function wilson(k, n) {
  if (!n) return [0, 0];
  const z = 1.959964, p = k / n, z2 = z * z;
  const tam = (p + z2 / (2 * n)) / (1 + z2 / n);
  const nua = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / (1 + z2 / n);
  return [Math.max(0, tam - nua), Math.min(1, tam + nua)];
}

/**
 * «Ghép sai» trước (lát không luat) và sau (lát lan-dang@1). n = thẻ có ảnh ghép (chu_ref và anh_refs) đã có nhãn;
 * tỉ lệ + Wilson chỉ khi n ≥ 30.
 * @param {{ ghep: object|null, so_nhan: number, ghep_sai: boolean }[]} items
 */
export function nhomNhan(items) {
  const nhom = { truoc: { n: 0, ghep_sai: 0 }, sau: { n: 0, ghep_sai: 0 } };
  for (const it of items) {
    const g = it.ghep;
    if (!g?.chu_ref || !(g.anh_refs ?? []).length || !(it.so_nhan > 0)) continue;
    const x = nhom[g.luat === LUAT_GHEP ? "sau" : "truoc"];
    x.n++;
    if (it.ghep_sai) x.ghep_sai++;
  }
  for (const x of Object.values(nhom)) {
    x.ti_le = x.n >= N_TOI_THIEU ? x.ghep_sai / x.n : null;
    x.wilson = x.ti_le === null ? null : wilson(x.ghep_sai, x.n);
  }
  return nhom;
}

const pt = (v) => `${(v * 100).toFixed(1).replace(".", ",")}%`;
const dongNhom = (ten, x) => `  ${ten}: ${x.n} thẻ có ảnh ghép đã gắn nhãn · Ghép sai ${x.ghep_sai} · `
  + (x.ti_le === null ? `chưa đủ mẫu (n < ${N_TOI_THIEU})` : `tỉ lệ ${pt(x.ti_le)} (Wilson 95%: ${pt(x.wilson[0])}–${pt(x.wilson[1])})`);

/** Báo cáo chữ: chỉ số và mã. */
export function inBaoCao({ dem, nhan, noi }) {
  const ra = ["Lớp lần đăng S03 (GT2) — số bài chỉ-ảnh:",
    `  tổng ${dem.tong} · ghép theo album ${dem.album} · ghép suy ra ${dem.suy_ra} · không lần đăng ${dem.khong_lan}`
      + ` · có từ 2 bài chữ trong cửa sổ ${dem.mo_ho} · album thắng luật thời gian ${dem.album_thang}`,
    "Ba nơi so với lớp:"];
  const { transform: t, doc_anh: d, gan_nhan: g } = noi;
  if (t) ra.push(`  transform: ${t.so} tin S03 · thừa ${t.thua} · thiếu ${t.thieu}${t.dau ? ` · đầu tiên post_id ${t.dau}` : ""}`);
  if (d) ra.push(`  doc-anh: ${d.so} bài chỉ-ảnh · lệch ${d.lech}${d.dau ? ` · đầu tiên post_id ${d.dau}` : ""}`);
  if (g) ra.push(`  gan-nhan: ${g.so} thẻ lát lan-dang@1 · lệch ${g.lech}${g.dau ? ` · đầu tiên item_id ${g.dau}` : ""}`
    + ` · lát cũ không luat: ${g.cu_so} thẻ, ${g.cu_khac} khác lớp hôm nay (không tính lệch)`);
  if (g?.thieu_cot) ra.push("  gan-nhan: DB chưa có cột eval_label_items.ghep — bỏ qua");
  ra.push("«Ghép sai» trước / sau:", dongNhom("trước", nhan.truoc), dongNhom("sau", nhan.sau));
  return ra.join("\n");
}

/** Nơi lệch đầu tiên: [tên nơi, mã] hoặc null. */
export function noiLech(noi) {
  if (noi.transform && (noi.transform.thua || noi.transform.thieu)) return ["transform", noi.transform.dau];
  if (noi.doc_anh?.lech) return ["doc-anh", noi.doc_anh.dau];
  if (noi.gan_nhan?.lech) return ["gan-nhan", noi.gan_nhan.dau];
  return null;
}

const SQL_MEDIA_BAI = `
  SELECT DISTINCT ON (post_id) post_id, snapshot_id, media, media_files
  FROM stg_zalo_posts WHERE post_id = ANY($1::text[])
  ORDER BY post_id, captured_at DESC`;

/** Đọc DB, tính ba nơi. Gọi trong giao dịch READ ONLY. */
export async function doLanDang(c) {
  const { posts: bai } = await loadStgPosts(c, "zalo");
  const posts = kemAlbum(bai, await docAlbum(c));
  const kq = lanDang(posts);
  const { rows: tin } = await c.query(`SELECT offer_id::text AS offer_id, post_ids FROM sale_offers WHERE source = 'S03' ORDER BY offer_id`);
  const ids = tin.map((t) => t.offer_id);
  const { rows: media } = await c.query(
    `SELECT resource_record_key::text AS offer_id, originating_system_resource_record_key AS post_id
     FROM media WHERE resource_record_key::text = ANY($1::text[])`, [ids]);
  // Tệp từng bài dựng như transform: bài riêng theo post_ids, ảnh ghép theo giờ đăng (mediaRowsFromPosts khử trùng trong lượt).
  const luc = new Map(posts.map((p) => [p.post_id, giay(p.posted_at)]));
  const canDoc = new Set();
  const ghepCua = new Map();
  for (const t of tin) {
    for (const id of t.post_ids ?? []) canDoc.add(id);
    const g = (t.post_ids ?? []).flatMap((id) => (kq.lan.get(id)?.chu_ref === id ? kq.lan.get(id).anh_refs : [])).sort((a, b) => luc.get(a) - luc.get(b) || a.localeCompare(b));
    g.forEach((id) => canDoc.add(id));
    ghepCua.set(t.offer_id, g);
  }
  const dong = new Map((await c.query(SQL_MEDIA_BAI, [[...canDoc]])).rows.map((r) => [r.post_id, r]));
  const anhBai = new Map();
  const them = (rows) => { for (const r of rows) { const k = r.originating_system_resource_record_key; if (!anhBai.has(k)) anhBai.set(k, []); anhBai.get(k).push(r); } };
  for (const t of tin) {
    them(mediaRowsFromPosts(t.offer_id, "S03", (t.post_ids ?? []).map((id) => dong.get(id)).filter(Boolean)));
    them(mediaRowsFromPosts(t.offer_id, "S03", ghepCua.get(t.offer_id).map((id) => dong.get(id)).filter(Boolean)));
  }
  const noi = { transform: soLechTransform(tin, media, anhBai, kq) };
  const { loai } = await napTapDoc(c);
  noi.doc_anh = soLechDocAnh(loai, kq);
  const { rows: cot } = await c.query(
    `SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'eval_label_items' AND column_name = 'ghep'`);
  let items = [];
  if (cot.length) {
    ({ rows: items } = await c.query(
      `SELECT i.item_id::text AS item_id, i.ref_id, i.ghep,
              (SELECT count(*) FROM eval_labels l WHERE l.item_id = i.item_id)::int
              + (SELECT count(*) FROM eval_label_cases k WHERE k.item_id = i.item_id)::int AS so_nhan,
              EXISTS (SELECT 1 FROM eval_label_cases k WHERE k.item_id = i.item_id AND k.case_kind = 'ghep-sai') AS ghep_sai
       FROM eval_label_items i WHERE i.ghep IS NOT NULL ORDER BY i.item_id`));
    const { rows: thuRows } = await c.query(`SELECT post_id, min(captured_at) AS thu FROM stg_zalo_posts GROUP BY post_id`);
    noi.gan_nhan = soLechGanNhan(items, posts, new Map(thuRows.filter((r) => r.thu).map((r) => [r.post_id, r.thu])));
  } else noi.gan_nhan = { so: 0, lech: 0, dau: null, cu_so: 0, cu_khac: 0, thieu_cot: true };
  return { dem: demBaiAnh(posts, kq), nhan: nhomNhan(items), noi };
}

async function main() {
  const json = process.argv.includes("--json");
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  await c.connect();
  let kq;
  try {
    await c.query("BEGIN READ ONLY");
    await c.query("SET LOCAL statement_timeout = '60s'");
    kq = await doLanDang(c);
    await c.query("COMMIT");
  } finally {
    await c.end();
  }
  const lech = noiLech(kq.noi);
  console.log(json ? JSON.stringify({ ...kq, lech }) : inBaoCao(kq));
  if (lech) {
    console.error(`do-lan-dang: lệch ở ${lech[0]} — đầu tiên ${lech[0] === "gan-nhan" ? "item_id" : "post_id"} ${lech[1]}`);
    process.exit(1);
  }
}

const laMain = (() => { try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (laMain) main().catch((e) => { console.error(`do-lan-dang: ${e.message}`); process.exit(2); });
