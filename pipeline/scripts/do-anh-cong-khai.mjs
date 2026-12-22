#!/usr/bin/env node
// do-anh-cong-khai.mjs — AC1 anh-tin-cong-khai AC-7: đo ảnh đầu công khai theo nguồn × kind. Chỉ đọc.
//   node pipeline/scripts/do-anh-cong-khai.mjs [--thu-muc <đích thu-muc>] [--goc <kho thô>]
//   node pipeline/scripts/do-anh-cong-khai.mjs --ban-chep        (E8: chỉ đo trên tập tin mẫu lệnh dựng vừa ghi, mau-ids.json)
// In: tin đang chào · có ảnh đầu có tệp (khi có --goc hay kho thô ở máy) · đã xét · công khai · loại theo lý do · tỉ lệ tin có ảnh
// công khai (mẫu số bỏ tin đọc từ ảnh — chúng ở lại máy thu, in riêng một dòng) · cỡ trung bình ảnh thu nhỏ (khi có --thu-muc) · số object_key đúng khuôn · số chuỗi mang host nguồn trong media_public.
// Tập host rút LÚC CHẠY từ media.media_url — lệnh không bao giờ in host. Quét cả host đầy đủ lẫn từng NHÃN host (phần trước nhãn cuối,
// từ NHAN_MIN ký tự), trên media_key, object_key, resource_record_key của media_public.
import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import pg from "pg";

import { duongTep } from "../anh-cong-khai.mjs";
import { bamMedia, DB_MAU, TEP_MAU_IDS, THU_MUC_MAU } from "../lib/anh-cong-khai-mau.mjs";
import { gocAnh } from "../lib/vlm-anh.mjs";
import { dieuKienTinAnh } from "../sync-cloud.mjs";

const KHUON = /^[A-Za-z0-9_-]{8,128}\.webp$/;
/**
 * Nhãn host ngắn nhất được quét. Khoá và tên tệp là base64url ngẫu nhiên phân biệt hoa thường; nhãn host là chữ thường: một nhãn n ký
 * tự trùng ngẫu nhiên trong 22 ký tự với xác suất ≈ 19 × 64^-n — n = 5 cho ≈ 2·10^-8 mỗi chuỗi mỗi nhãn (n = 4 cho ≈ 10^-6, đủ để
 * 100 nghìn dòng S06 báo nhầm). Nhãn ≤ 4 ký tự (cdn, img, www, tên miền cấp cao) bỏ.
 */
export const NHAN_MIN = 5;

/** Đầu bảng và một dòng in của lệnh đo (AC-7) — tách ra để test thuần soát cột in khớp đầu bảng. */
export const DAU_BANG = "nguồn | kind | tin đang chào | có ảnh đầu có tệp | đã xét | công khai | tỉ lệ | loại theo lý do";
export function dongIn(r) {
  return `${r.source} | ${r.kind} | ${r.tin} | ${r.co_tep ?? "—"} | ${r.da_xet} | ${r.cong_khai} | ${(100 * r.ti_le).toFixed(1)}% | ${JSON.stringify(r.ly_do)}`;
}

/** Dòng «tin đọc từ ảnh» in riêng dưới bảng: các tin này ở lại máy thu, không vào tỉ lệ (HT69). */
export function dongTinAnh(bang) {
  const o = bang.filter((r) => r.tin_anh > 0).map((r) => `${r.source} ${r.kind} ${r.tin_anh}`);
  return `tin đọc từ ảnh (ở lại máy thu, không vào tỉ lệ): ${o.length ? o.join(" · ") : "0"}`;
}

/** Host của các URL (chữ thường), bỏ «www.». */
export function tapHost(urls) {
  const ra = new Set();
  for (const u of urls) { try { const h = new URL(u).hostname.toLowerCase().replace(/^www\./, ""); if (h) ra.add(h); } catch { /* bỏ */ } }
  return ra;
}
/** Nhãn host đủ dài để quét: bỏ nhãn cuối (đuôi miền), giữ nhãn từ NHAN_MIN ký tự. */
export function nhanHost(hosts) {
  const ra = new Set();
  for (const h of hosts) for (const n of h.split(".").slice(0, -1)) if (n.length >= NHAN_MIN) ra.add(n);
  return ra;
}
/** Số chuỗi chứa một host trong tập (so chữ thường, cả host không «www.»), hay chứa nguyên văn một nhãn host (phân biệt hoa thường). */
export function demChuoiCoHost(chuoi, hosts) {
  const ds = [...hosts], nhan = [...nhanHost(hosts)];
  return chuoi.filter((s) => {
    const goc = String(s ?? ""), t = goc.toLowerCase();
    return ds.some((h) => t.includes(h)) || nhan.some((n) => goc.includes(n));
  }).length;
}

/**
 * Số đo; mọi số theo nguồn × kind. `offerIds` (lượt mẫu): mọi số tin chỉ tính trên tập ấy — tỉ lệ khi đó là tỉ lệ của mẫu.
 * `tin` = tin đang chào (cả tin đọc từ ảnh), `tin_anh` = tin đọc từ ảnh; mọi số còn lại và tỉ lệ bỏ tin đọc từ ảnh (HT69).
 * Dòng media_public, khuôn, host, cỡ ảnh tính trên toàn bảng (bảng chỉ có dòng do lượt dựng ghi).
 */
export async function doAnh(client, { goc = null, thuMuc = null, offerIds = null } = {}) {
  const ids = offerIds ?? null;
  const { laTinAnh } = await dieuKienTinAnh(client);
  const boTinAnh = `AND NOT (${laTinAnh("o.offer_id")})`;
  const { rows } = await client.query(`
    SELECT o.source, o.kind, count(*)::int AS tin,
           count(*) FILTER (WHERE EXISTS (SELECT 1 FROM media_anh_kiem k JOIN media m ON m.media_key = k.media_key WHERE m.resource_record_key = o.offer_id))::int AS da_xet,
           count(*) FILTER (WHERE EXISTS (SELECT 1 FROM media_public p WHERE p.resource_record_key = o.offer_id))::int AS cong_khai
      FROM sale_offers o WHERE o.source IN ('S03', 'S06') AND ($1::text[] IS NULL OR o.offer_id = ANY ($1::text[])) ${boTinAnh} GROUP BY 1, 2 ORDER BY 1, 2`, [ids]);
  const { rows: anh } = await client.query(`SELECT o.source, o.kind, count(*)::int AS n FROM sale_offers o
     WHERE o.source IN ('S03', 'S06') AND ($1::text[] IS NULL OR o.offer_id = ANY ($1::text[])) AND ${laTinAnh("o.offer_id")} GROUP BY 1, 2 ORDER BY 1, 2`, [ids]);
  const khoaO = (r) => `${r.source}|${r.kind}`;
  const soAnh = new Map(anh.map((a) => [khoaO(a), a.n]));
  const tinAnh = (r) => soAnh.get(khoaO(r)) ?? 0;
  // Ô chỉ có tin đọc từ ảnh vẫn có dòng: tin đang chào > 0, không tin nào trong mẫu số.
  for (const a of anh) if (!rows.some((r) => khoaO(r) === khoaO(a))) rows.push({ source: a.source, kind: a.kind, tin: 0, da_xet: 0, cong_khai: 0 });
  const { rows: lyDo } = await client.query(`
    SELECT o.source, o.kind, k.ket_qua, count(*)::int AS n FROM media_anh_kiem k JOIN media m ON m.media_key = k.media_key
      JOIN sale_offers o ON o.offer_id = m.resource_record_key WHERE ($1::text[] IS NULL OR o.offer_id = ANY ($1::text[])) ${boTinAnh} GROUP BY 1, 2, 3`, [ids]);
  const coTep = new Map();
  if (goc) {
    const { rows: m } = await client.query(`SELECT o.source, o.kind, o.offer_id, m.local_file FROM sale_offers o JOIN media m ON m.resource_record_key = o.offer_id
      WHERE o.source IN ('S03', 'S06') AND m.local_file IS NOT NULL AND ($1::text[] IS NULL OR o.offer_id = ANY ($1::text[])) ${boTinAnh}`, [ids]);
    const tin = new Map();
    for (const r of m) if (duongTep(goc, r.local_file)?.coTep) tin.set(r.offer_id, `${r.source}|${r.kind}`);
    for (const k of tin.values()) coTep.set(k, (coTep.get(k) ?? 0) + 1);
  }
  const { rows: pub } = await client.query(`SELECT object_key, media_key, resource_record_key FROM media_public`);
  const { rows: urls } = await client.query(`SELECT DISTINCT media_url FROM media WHERE media_url IS NOT NULL`);
  const hosts = tapHost(urls.map((r) => r.media_url));
  let co = 0, n = 0;
  if (thuMuc) for (const k of new Set(pub.map((p) => p.object_key))) { const f = join(thuMuc, k); if (existsSync(f)) { co += statSync(f).size; n++; } }
  return {
    bang: rows.map((r) => ({
      ...r, tin: r.tin + tinAnh(r), tin_anh: tinAnh(r), co_tep: goc ? coTep.get(`${r.source}|${r.kind}`) ?? 0 : null,
      ly_do: Object.fromEntries(lyDo.filter((x) => x.source === r.source && x.kind === r.kind).map((x) => [x.ket_qua, x.n])),
      ti_le: r.tin ? r.cong_khai / r.tin : 0,
    })),
    dong_public: pub.length,
    dung_khuon: pub.filter((p) => KHUON.test(p.object_key)).length,
    co_host: demChuoiCoHost(pub.flatMap((p) => [p.object_key, p.media_key, p.resource_record_key]), hosts),
    co_trung_binh_kb: n ? co / n / 1024 : null,
  };
}

async function main() {
  const a = process.argv.slice(2);
  const lay = (k) => { const i = a.indexOf(`--${k}`); return i >= 0 ? a[i + 1] : undefined; };
  const banChep = a.includes("--ban-chep");
  const c = new pg.Client({ connectionString: banChep ? `postgres://oneinvest:oneinvest@localhost:5433/${DB_MAU}`
    : process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  await c.connect();
  try {
    await c.query("SET default_transaction_read_only = on");
    const goc = lay("goc") ?? (existsSync(gocAnh()) ? gocAnh() : null);
    const offerIds = banChep ? JSON.parse(readFileSync(TEP_MAU_IDS, "utf8")) : null;
    const d = await doAnh(c, { goc, thuMuc: lay("thu-muc") ?? (banChep ? join(THU_MUC_MAU, "anh") : null), offerIds });
    if (offerIds) console.log(`phạm vi: ${offerIds.length} tin mẫu của lượt dựng (mau-ids.json) — tỉ lệ dưới đây là tỉ lệ của mẫu`);
    console.log(DAU_BANG);
    for (const r of d.bang) console.log(dongIn(r));
    console.log(dongTinAnh(d.bang));
    console.log(`media_public: ${d.dong_public} dòng, object_key đúng khuôn ${d.dung_khuon}, chuỗi mang host nguồn ${d.co_host}`);
    console.log(`cỡ trung bình ảnh thu nhỏ: ${d.co_trung_binh_kb === null ? "—" : `${d.co_trung_binh_kb.toFixed(1)} KB`}`);
    if (d.co_host > 0 || d.dung_khuon !== d.dong_public) process.exitCode = 1;
  } finally { await c.end(); }
  if (banChep) {
    const truoc = readFileSync(join(THU_MUC_MAU, "bam-truoc.txt"), "utf8").trim();
    const sau = await bamMedia("oneinvest");
    console.log(sau === truoc ? "DB chung không đổi" : "DB chung ĐỔI trong lượt mẫu");
    if (sau !== truoc) process.exitCode = 1;
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(`do-anh-cong-khai: ${e.message}`); process.exit(2); });
}
