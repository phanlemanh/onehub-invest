// anh-cong-khai-mau.mjs — AC1 AC-8: lượt mẫu trên bản chép DB máy thu (CHỈ Mac mini, dưới khoá s4 — kho thô ở đó). Chép DB chung vào DB
// của lượt, áp 157, rút mẫu N tin S03 có ảnh có tệp theo hạt cố định, chạy lệnh dựng với model thật vào đích thu-muc NGOÀI kho, sinh
// trang soát mẫu (ngoài kho, chỉ máy thu) mỗi tin một mục nhóm theo kết quả, tự đếm mục trên trang so với số in. Băm media của DB chung
// trước khi chạy ghi vào thư mục mẫu để do-anh-cong-khai.mjs --ban-chep so ở dòng cuối.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

import pg from "pg";

import { dieuKienTinAnh } from "../sync-cloud.mjs";

export const DB_MAU = "oneinvest_suite_act_mau";
export const THU_MUC_MAU = join(homedir(), "onehub-anh-cong-khai", "mau");
const GOC_KHO = join(import.meta.dirname, "..", "..");
const URL = (db) => `postgres://oneinvest:oneinvest@localhost:5433/${db}`;
/** DB của lượt mẫu — lời gọi model ghi ai_calls vào đây, không vào DB chung. */
export const urlMau = () => URL(DB_MAU);
/** Tệp danh sách tin mẫu (lệnh đo --ban-chep chỉ đo trên tập này). */
export const TEP_MAU_IDS = join(THU_MUC_MAU, "mau-ids.json");
const escHtml = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/**
 * Trang soát mẫu: mỗi tin MỘT mục (`data-muc`, nhóm theo kết quả của tin); trong mục hiện ảnh thu nhỏ đã đẩy khi tin công khai, và
 * MỌI ảnh đã xét bị loại của tin đó (`data-anh-loai`, kèm kết quả và quote) — người soát đếm được ảnh bị loại oan, kể cả ảnh loại
 * trước ảnh được công khai hay cả ba ảnh của tin «hết ba lượt».
 * @param {{ hat: string, goc: string, thuMucAnh: string, muc: Array<{ nhom: string, object_key: string|null, anh: Array<{ local_file: string, ket_qua: string, quote: string|null }> }> }} o
 */
export function trangSoat({ hat, goc, thuMucAnh, muc }) {
  const theoNhom = {};
  for (const m of muc) theoNhom[m.nhom] = (theoNhom[m.nhom] ?? 0) + 1;
  const html = [`<!doctype html><meta charset="utf-8"><title>Soát mẫu ảnh công khai</title><h1>Soát mẫu ${muc.length} tin S03 (hạt ${escHtml(hat)})</h1>`];
  for (const [nhom, n] of Object.entries(theoNhom)) {
    html.push(`<h2>${escHtml(nhom)} (${n})</h2>`);
    for (const m of muc.filter((x) => x.nhom === nhom)) {
      const phan = [];
      if (m.object_key) phan.push(`<img data-anh-cong-khai src="${escHtml(`file://${join(thuMucAnh, m.object_key)}`)}" width="240">`);
      for (const a of (m.anh ?? []).filter((x) => x.ket_qua !== "cong_khai")) {
        const src = a.local_file ? `file://${join(goc, a.local_file.split("__")[0], a.local_file)}` : "";
        phan.push(`<span data-anh-loai="${escHtml(a.ket_qua)}">${src ? `<img src="${escHtml(src)}" width="160">` : ""}${escHtml(a.ket_qua)}: ${escHtml(a.quote ?? "")}</span>`);
      }
      html.push(`<figure data-muc data-nhom="${escHtml(nhom)}">${phan.join("")}</figure>`);
    }
  }
  return { html: html.join("\n"), theoNhom };
}

/**
 * Dấu «DB chung không đổi»: băm bảng media (và media_anh_kiem nếu có) + số dòng ai_calls của việc cổng ảnh (`cong-anh-cong-khai`) —
 * lượt mẫu ghi ai_calls vào DB của lượt, nên số này ở DB chung phải đứng yên. Việc khác ghi ai_calls song song không làm lệch dấu.
 */
export async function bamMedia(db) {
  const c = new pg.Client({ connectionString: URL(db) });
  await c.connect();
  try {
    await c.query("SET default_transaction_read_only = on");
    const a = (await c.query(`SELECT md5(coalesce(string_agg(media_key || ':' || coalesce(local_file, '') || ':' || media_order, ',' ORDER BY media_key), '')) b FROM media`)).rows[0].b;
    const coK = (await c.query(`SELECT to_regclass('media_anh_kiem') IS NOT NULL AS co`)).rows[0].co;
    const k = coK ? (await c.query(`SELECT md5(coalesce(string_agg(media_key || ':' || ket_qua, ',' ORDER BY media_key), '')) b FROM media_anh_kiem`)).rows[0].b : "-";
    const coA = (await c.query(`SELECT to_regclass('ai_calls') IS NOT NULL AS co`)).rows[0].co;
    const ai = coA ? (await c.query(`SELECT count(*)::int n FROM ai_calls WHERE viec = 'cong-anh-cong-khai'`)).rows[0].n : "-";
    return `${a}|${k}|${ai}`;
  } finally { await c.end(); }
}

/**
 * Rút mẫu tin S03 có ảnh có tệp theo hạt cố định, bỏ tin đọc từ ảnh (ở lại máy thu, HT69) — số bị bỏ trả riêng.
 * @param {import("pg").Client} c
 * @param {{ hat: string, n: number }} o
 * @returns {Promise<{ ids: string[], tinAnh: number }>}
 */
export async function chonMau(c, { hat, n }) {
  const { laTinAnh } = await dieuKienTinAnh(c);
  const coTep = `o.source = 'S03'
        AND EXISTS (SELECT 1 FROM media m WHERE m.resource_record_key = o.offer_id AND m.local_file IS NOT NULL)`;
  const { rows: mau } = await c.query(`SELECT o.offer_id FROM sale_offers o WHERE ${coTep} AND NOT (${laTinAnh("o.offer_id")})
      ORDER BY md5(o.offer_id || $1) LIMIT $2`, [hat, n]);
  const { rows: [{ n: tinAnh }] } = await c.query(`SELECT count(*)::int AS n FROM sale_offers o WHERE ${coTep} AND ${laTinAnh("o.offer_id")}`);
  return { ids: mau.map((r) => r.offer_id), tinAnh };
}

/**
 * @param {{ n: number, hat: string, dungAnh: Function, goc: string, taoDichThuMuc: (d: string) => object, goiModel: Function, model: string }} o
 */
export async function chayMau(o) {
  mkdirSync(THU_MUC_MAU, { recursive: true });
  writeFileSync(join(THU_MUC_MAU, "bam-truoc.txt"), await bamMedia("oneinvest"));
  execFileSync("bash", [join(GOC_KHO, "db/db-thu.sh"), DB_MAU], { stdio: "inherit" });
  execFileSync("docker", ["exec", "-i", "-e", "PGPASSWORD=oneinvest", "one-invest-db", "psql", "-U", "oneinvest", "-h", "localhost", "-q", "-v", "ON_ERROR_STOP=1", "-d", DB_MAU],
    { input: readFileSync(join(GOC_KHO, "db/migrations/157_media_public.sql"), "utf8") });
  const c = new pg.Client({ connectionString: URL(DB_MAU) });
  await c.connect();
  try {
    const { ids, tinAnh } = await chonMau(c, { hat: o.hat, n: o.n });
    writeFileSync(TEP_MAU_IDS, JSON.stringify(ids));
    const dich = o.taoDichThuMuc(join(THU_MUC_MAU, "anh"));
    await c.query("BEGIN");
    const dem = await o.dungAnh(c, { goc: o.goc, nguon: ["S03"], dich, goiModel: o.goiModel, model: o.model, runId: `act-mau-${o.hat}`, offerIds: ids, nhanDung: true });
    await c.query("COMMIT");
    if (dem.dung) { console.error(`JOB FAIL [anh-cong-khai] ${dem.dung} — mẫu chưa đủ, không sinh trang`); return false; }
    // Mỗi tin một mục: nhóm = ảnh công khai, hay kết quả ảnh cuối đã xét, hay «không xét» (không tệp, ngoài gốc); kèm mọi ảnh đã xét.
    const { rows: muc } = await c.query(`
      SELECT o.offer_id, p.object_key,
             CASE WHEN p.media_key IS NOT NULL THEN 'cong_khai'
                  ELSE coalesce((SELECT k.ket_qua FROM media m JOIN media_anh_kiem k USING (media_key) WHERE m.resource_record_key = o.offer_id
                                  ORDER BY m.media_order DESC LIMIT 1), 'khong_xet') END AS nhom,
             (SELECT coalesce(json_agg(json_build_object('local_file', m.local_file, 'ket_qua', k.ket_qua, 'quote', k.quote) ORDER BY m.media_order), '[]')
                FROM media m JOIN media_anh_kiem k USING (media_key) WHERE m.resource_record_key = o.offer_id) AS anh
        FROM sale_offers o LEFT JOIN media_public p ON p.resource_record_key = o.offer_id
       WHERE o.offer_id = ANY($1) ORDER BY 3, 1`, [ids]);
    const { html, theoNhom } = trangSoat({ hat: o.hat, goc: o.goc, thuMucAnh: join(THU_MUC_MAU, "anh"), muc });
    const trang = join(THU_MUC_MAU, `soat-mau-${o.hat}.html`);
    writeFileSync(trang, html);
    // Tự đếm mục trên trang vừa sinh (đọc lại tệp), so với số in.
    const doc = readFileSync(trang, "utf8");
    const demTrang = {};
    for (const m of doc.matchAll(/data-muc data-nhom="([^"]+)"/g)) demTrang[m[1]] = (demTrang[m[1]] ?? 0) + 1;
    const khopTrang = JSON.stringify(Object.entries(demTrang).sort()) === JSON.stringify(Object.entries(theoNhom).sort());
    // Đối chiếu độc lập nhóm «cong_khai»: câu đếm riêng trên media_public và số lệnh dựng đếm — không tự so trang với chính nó.
    const { rows: [{ n: congKhaiDb }] } = await c.query(`SELECT count(DISTINCT resource_record_key)::int AS n FROM media_public WHERE resource_record_key = ANY($1)`, [ids]);
    const khopDem = (theoNhom.cong_khai ?? 0) === congKhaiDb && congKhaiDb === dem.cong_khai;
    const khop = khopTrang && khopDem;
    console.log(`mẫu ${muc.length} tin S03 · hạt ${o.hat} · đếm lệnh dựng ${JSON.stringify(dem)}`);
    console.log(`tin đọc từ ảnh không vào mẫu (ở lại máy thu): ${tinAnh}`);
    console.log(`tỉ lệ công khai ${(100 * (theoNhom.cong_khai ?? 0) / Math.max(1, muc.length)).toFixed(1)}% · theo nhóm ${JSON.stringify(theoNhom)}`);
    console.log(`model gắn: giay_to ${dem.giay_to} · lo_nguon ${dem.lo_nguon}`);
    console.log(`trang soát mẫu: ${trang}`);
    console.log(`ACT-AC-8 trang soát ${Object.values(demTrang).reduce((a, b) => a + b, 0)} mục, số mỗi nhóm ${khopTrang ? "khớp" : "LỆCH"} số in`);
    console.log(`ACT-AC-8 công khai: trang ${theoNhom.cong_khai ?? 0} · câu đếm media_public ${congKhaiDb} · lệnh dựng ${dem.cong_khai} — ${khopDem ? "khớp" : "LỆCH"}`);
    return khop && muc.length === o.n;
  } finally { await c.end(); }
}
