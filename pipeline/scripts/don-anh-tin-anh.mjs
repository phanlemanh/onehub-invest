// don-anh-tin-anh.mjs — HT69 chan-tin-anh-len-cloud (AC-9): gỡ ảnh công khai của tin S03 đọc từ bài chỉ có ảnh (tin ảnh) khỏi thùng.
// MẶC ĐỊNH CHỈ ĐẾM. Xoá trên thùng thật là việc không lùi được và chạm cloud: chỉ chạy sau một lời RIÊNG của Mạnh, theo
// _acceptance/chan-tin-anh-len-cloud/ap.md bước 4.
//   node pipeline/scripts/don-anh-tin-anh.mjs                                              đếm: tệp chỉ của tin ảnh · tệp dùng chung · dòng
//   node pipeline/scripts/don-anh-tin-anh.mjs --loi-manh "<câu>" --sao-luu <thư mục> --dich supabase
//   node pipeline/scripts/don-anh-tin-anh.mjs --loi-manh "<câu>" --tiep <tệp sao lưu> --dich supabase    xoá nốt tệp còn lại
// Ba cửa, thiếu một là dừng trước mọi thay đổi: (a) có lời Mạnh; (b) thư mục sao lưu ghi được và nằm ngoài kho git; (c) sổ băm đồng bộ
// (cloud_sync_ledger, đọc ở máy thu) lành, có dòng media_public, và không còn dòng nào của tin ảnh — tức cloud đã thôi trỏ vào tệp.
// Thứ tự: sao lưu + đọc lại khớp → một giao dịch gỡ media_anh_kiem.public_media_key và xoá dòng media_public của tin ảnh → xoá từng tệp
// không dòng nào còn trỏ tới. Dòng ánh xạ mất trước tệp, và khoá tư vấn chung với bộ dựng ảnh giữ tới hết vòng xoá, nên không tin nào mới
// được trỏ vào tệp sắp mất. Đứt SAU khi xoá dòng → --tiep; đứt TRƯỚC đó → chạy lại bằng --sao-luu (dùng nhầm thì lệnh từ chối). Chỉ in
// số đếm.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import pg from "pg";

import { KHOA_ANH_CONG_KHAI, taoDich } from "../lib/day-anh.mjs";
import { docSo } from "../lib/so-bam-cloud.mjs";
import { dieuKienTinAnh } from "../sync-cloud.mjs";

const bam = (dong) => createHash("sha256").update(JSON.stringify(dong)).digest("hex");

/** Dòng media_public của tin ảnh, kèm cờ `chung`: tệp còn được một dòng của tin khác trỏ tới. */
async function dongTinAnh(client) {
  const { laTinAnh } = await dieuKienTinAnh(client);
  const { rows } = await client.query(
    `SELECT p.media_key, p.originating_system_name, p.resource_record_key, p.media_order, p.object_key, p.image_width, p.image_height,
            p.created_at::text AS created_at,
            EXISTS (SELECT 1 FROM media_public x WHERE x.object_key = p.object_key AND NOT (${laTinAnh("x.resource_record_key")})) AS chung,
            ARRAY(SELECT k.media_key::text FROM media_anh_kiem k WHERE k.public_media_key = p.media_key ORDER BY 1) AS kiem
       FROM media_public p WHERE ${laTinAnh("p.resource_record_key")} ORDER BY p.media_key`);
  return rows;
}
const tachNhom = (dong) => ({
  rieng: [...new Set(dong.filter((r) => !r.chung).map((r) => r.object_key))].sort(),
  chung: [...new Set(dong.filter((r) => r.chung).map((r) => r.object_key))].sort(),
});

/** @returns {Promise<{ rieng: string[], chung: string[], dong: number }>} tệp chỉ của tin ảnh · tệp dùng chung · số dòng của tin ảnh */
export async function demNhom(client) {
  const dong = await dongTinAnh(client);
  return { ...tachNhom(dong), dong: dong.length };
}

function trongKhoGit(duong) {
  for (let d = duong; ; d = dirname(d)) {
    if (existsSync(join(d, ".git"))) return true;
    if (dirname(d) === d) return false;
  }
}

/** Cửa (c): ném khi chưa biết chắc cloud đã bỏ dòng của các khoá này. */
async function cuaDongBo(client, khoa) {
  const so = await docSo(client);
  if (so.trangThai !== "tot") throw new Error(`dọn ảnh: sổ băm đồng bộ ${so.trangThai} — chưa biết cloud đang giữ dòng nào, không xoá gì`);
  const media = so.bang.get("media_public");
  if (!media?.size) throw new Error("dọn ảnh: sổ băm đồng bộ không có dòng media_public nào — chưa biết cloud đang giữ dòng nào, không xoá gì");
  const con = new Set([...media.keys()].map((pk) => JSON.parse(pk).media_key));
  const sot = khoa.filter((k) => con.has(k)).length;
  if (sot) throw new Error(`dọn ảnh: đồng bộ chưa loại dòng — cloud còn ${sot} dòng media_public của tin ảnh, không xoá gì`);
}

function ghiSaoLuu(thuMuc, dong) {
  const goc = resolve(thuMuc);
  const cam = () => { throw new Error("dọn ảnh: thư mục sao lưu nằm trong kho git — chọn thư mục ngoài kho, không xoá gì"); };
  if (trongKhoGit(goc)) cam();
  mkdirSync(goc, { recursive: true });
  if (trongKhoGit(realpathSync(goc))) cam(); // liên kết mềm trỏ vào kho
  const tep = join(goc, `don-anh-tin-anh-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  const noiDung = JSON.stringify({ luc: new Date().toISOString(), bam: bam(dong), dong });
  writeFileSync(tep, noiDung, { flag: "wx" });
  docSaoLuu(tep, dong.length);
  return tep;
}
function docSaoLuu(tep, canDong = null) {
  const o = JSON.parse(readFileSync(tep, "utf8"));
  if (!Array.isArray(o.dong) || bam(o.dong) !== o.bam || (canDong !== null && o.dong.length !== canDong)) throw new Error("dọn ảnh: tệp sao lưu đọc lại không khớp băm — không xoá gì");
  return o.dong;
}

/**
 * @param {import("pg").Client} client DB máy thu, ngoài giao dịch
 * @param {{ dich: { loai?: string, xoa: (k: string) => Promise<"xoa"|"khong_co"> }, thuMucSaoLuu?: string, loi?: string, tiep?: string, bao?: (dong: string) => void }} o
 *   `loi`: nguyên văn lời Mạnh cho lượt xoá này; `tiep`: tệp sao lưu của lượt đứt sau khi đã xoá dòng; `bao`: in tiến độ ngay lúc xảy ra
 * @returns {Promise<{ dong: number, xoa: number, khongCo: number, giu: number, conLai: number, loiXoa: Record<string, number>, saoLuu: string }>}
 *   `giu`: tệp có dòng khác trỏ tới nên để nguyên; `conLai`: tệp xoá lỗi, còn trên thùng; `loiXoa`: thông điệp lỗi → số tệp
 */
export async function donAnhTinAnh(client, o = {}) {
  if (typeof o.loi !== "string" || !o.loi.trim()) throw new Error("dọn ảnh: thiếu --loi-manh — cần lời riêng của Mạnh, không xoá gì");
  // Đích và DB phải đi cặp (AC-10): thùng thật chỉ với DB máy thu, thư mục chỉ ngoài DB máy thu. Lệch cặp thì dòng mất ở một nơi mà tệp mất
  // ở nơi khác — trên DB máy thu, ảnh vẫn công khai; trên bản chép, xoá tệp mà dòng thật của tin thường còn trỏ tới.
  if (o.dich.loai === "thu-muc" || o.dich.loai === "supabase") {
    const db = (await client.query("SELECT current_database() AS db")).rows[0].db;
    if (o.dich.loai === "thu-muc" && db === "oneinvest")
      throw new Error("dọn ảnh: --dich thu-muc trên DB máy thu sẽ xoá dòng mà không xoá tệp nào trên thùng thật — dùng --dich supabase, không xoá gì");
    if (o.dich.loai === "supabase" && db !== "oneinvest")
      throw new Error(`dọn ảnh: --dich supabase chỉ chạy trên DB máy thu oneinvest, đang nối «${db}» — xoá tệp thật theo một bản chép có thể xoá ảnh tin thường đang dùng, không xoá gì`);
  }
  // Khoá cấp phiên: giữ qua COMMIT tới hết vòng xoá tệp (khoá bảng thì nhả ở COMMIT).
  if (!(await client.query("SELECT pg_try_advisory_lock(hashtext($1)) AS duoc", [KHOA_ANH_CONG_KHAI])).rows[0].duoc)
    throw new Error("dọn ảnh: bộ dựng ảnh công khai hoặc một lượt dọn khác đang chạy — chờ nó xong, không xoá gì");
  try { return await donCoKhoa(client, o); } finally { await client.query("SELECT pg_advisory_unlock(hashtext($1))", [KHOA_ANH_CONG_KHAI]).catch(() => {}); }
}

async function donCoKhoa(client, { dich, thuMucSaoLuu, tiep, bao = () => {} }) {
  let saoLuu = tiep;
  let dong;
  let daXoa = 0;
  if (tiep) {
    dong = docSaoLuu(tiep);
    const conDong = (await client.query("SELECT count(*)::int AS n FROM media_public WHERE media_key = ANY ($1::text[])", [dong.map((r) => r.media_key)])).rows[0].n;
    if (conDong) throw new Error(`dọn ảnh: lượt trước chưa áp — còn ${conDong} dòng của tệp sao lưu này trong DB; chạy lại bằng --sao-luu <thư mục>, không xoá gì`);
    await cuaDongBo(client, dong.map((r) => r.media_key));
  } else {
    if (!thuMucSaoLuu) throw new Error("dọn ảnh: thiếu --sao-luu <thư mục> — không xoá gì");
    await client.query("BEGIN");
    try {
      // Khoá bảng từ lúc đếm tới lúc xoá: sao lưu và lệnh xoá thấy cùng một tập dòng.
      await client.query("LOCK TABLE media_public IN SHARE ROW EXCLUSIVE MODE");
      dong = await dongTinAnh(client);
      if (!dong.length) throw new Error("dọn ảnh: không còn dòng nào của tin ảnh — nếu lượt trước đứt khi đang xoá tệp thì chạy lại với --tiep <tệp sao lưu của lượt ấy>");
      const khoa = dong.map((r) => r.media_key);
      await cuaDongBo(client, khoa);
      saoLuu = ghiSaoLuu(thuMucSaoLuu, dong);
      bao(`đã sao lưu ${dong.length} dòng: ${saoLuu}`);
      await client.query("UPDATE media_anh_kiem SET public_media_key = NULL WHERE public_media_key = ANY ($1::text[])", [khoa]);
      daXoa = (await client.query("DELETE FROM media_public WHERE media_key = ANY ($1::text[])", [khoa])).rowCount;
      if (daXoa !== dong.length) throw new Error(`dọn ảnh: xoá ${daXoa} dòng, sao lưu ${dong.length} dòng — lùi`);
      await client.query("COMMIT");
      bao(`đã xoá ${daXoa} dòng media_public, bắt đầu xoá tệp — đứt từ đây thì chạy lại với --tiep <tệp sao lưu trên>`);
    } catch (e) {
      await client.query("ROLLBACK").catch(() => {});
      throw e;
    }
  }
  // Chỉ xoá tệp không dòng media_public nào còn trỏ tới — tính lại sau giao dịch, không tin cờ `chung` lúc sao lưu.
  const { rieng } = tachNhom(dong);
  const { rows } = await client.query("SELECT DISTINCT object_key FROM media_public WHERE object_key = ANY ($1::text[])", [rieng]);
  const dangDung = new Set(rows.map((r) => r.object_key));
  const dem = { dong: daXoa, xoa: 0, khongCo: 0, giu: 0, conLai: 0, loiXoa: {}, saoLuu };
  for (const k of rieng) {
    if (dangDung.has(k)) { dem.giu++; continue; }
    try { if ((await dich.xoa(k)) === "xoa") dem.xoa++; else dem.khongCo++; } catch (e) { dem.conLai++; dem.loiXoa[e.message] = (dem.loiXoa[e.message] ?? 0) + 1; }
  }
  return dem;
}

/** Mã thoát và lời báo của một lượt. Tệp «không có trên thùng» là xong ở lượt --tiep, còn ở lượt đầu là dấu hiệu sai đích. */
export function ketLuan(r, { tiep = false } = {}) {
  const loi = [];
  if (r.conLai) loi.push(`còn ${r.conLai} tệp chưa xoá (${Object.entries(r.loiXoa).map(([l, n]) => `${n} × ${l}`).join("; ")}) — chạy lại với --tiep ${r.saoLuu}`);
  if (r.khongCo && !tiep) loi.push(`${r.khongCo} tệp không có trên thùng ngay ở lượt đầu — nghi sai đích hoặc khoá thiếu quyền; kiểm biến của thùng rồi chạy lại với --tiep ${r.saoLuu}`);
  return { ma: loi.length ? 1 : 0, loi };
}

async function main() {
  // Giá trị bắt đầu bằng «--» là cờ kế bị nuốt nhầm (vd `--loi-manh --sao-luu x`): coi như thiếu.
  const co = (ten) => { const i = process.argv.indexOf(ten); const v = i > 0 ? process.argv[i + 1] : undefined; return v?.startsWith("--") ? undefined : v; };
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  await client.connect();
  try {
    const n = await demNhom(client);
    console.log(`ảnh công khai của tin đọc từ ảnh: ${n.dong} dòng · ${n.rieng.length} tệp chỉ của tin ảnh · ${n.chung.length} tệp dùng chung với tin khác`);
    if (!process.argv.includes("--loi-manh")) { console.log("chỉ đếm — không xoá gì (xoá: --loi-manh, --sao-luu, --dich)"); return; }
    const loai = co("--dich");
    if (loai !== "supabase" && loai !== "thu-muc") throw new Error("dọn ảnh: cần --dich supabase | thu-muc — không xoá gì");
    const r = await donAnhTinAnh(client, { dich: taoDich({ loai, thuMuc: co("--thu-muc") }), thuMucSaoLuu: co("--sao-luu"), loi: co("--loi-manh"), tiep: co("--tiep"), bao: console.log });
    console.log(`đã xoá ${r.dong} dòng media_public, ${r.xoa} tệp; ${r.khongCo} tệp không có trên thùng; ${r.giu} tệp giữ lại vì tin khác dùng; ${r.conLai} tệp xoá lỗi; sao lưu ${r.saoLuu}`);
    const k = ketLuan(r, { tiep: !!co("--tiep") });
    for (const l of k.loi) console.error(l);
    process.exitCode = k.ma;
  } finally { await client.end(); }
}
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e.message); process.exitCode = 1; });
}
