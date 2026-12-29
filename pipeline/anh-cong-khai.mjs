#!/usr/bin/env node
// anh-cong-khai.mjs — AC1 anh-tin-cong-khai vòng 1: lệnh dựng ảnh đầu công khai của tin, chỉ nguồn có quyền ảnh trong sổ (BT11).
// Mỗi tin đang chào chưa có dòng media_public: xét lần lượt ảnh theo media_order có tệp đọc được dưới gốc kho thô, tối đa 3 ảnh mỗi
// tin; ảnh đầu tiên qua cổng (`cong_khai`) là ảnh của tin. Ảnh cùng nội dung (sha256) chỉ gọi model một lần. Đẩy thành công → ghi
// media_public + public_media_key trong MỘT giao dịch; đẩy lỗi → không ghi và DỪNG tin đó ở lượt này (không xét ảnh kế, không tính
// «hết ba lượt») để lượt sau đẩy lại đúng ảnh ấy; lỗi model cũng dừng tin như thế. Tệp không đọc được → `loi_doc`, lượt chạy tiếp.
// Lượt sau xét lại `loi_model` và ảnh `cong_khai` chưa có khoá công khai; `giay_to`,
// `lo_nguon`, `qua_nho`, `loi_doc` là kết luận, không xét lại. Khoá công khai qua `soatKhoaCongKhai` trước khi ghi: suy được từ cột
// nào thì ném lỗi nêu tên cột. Đếm bỏ theo tin: `tin_nghi`, `khong_tep` (tin không ảnh nào có tệp); ảnh lẻ: `anh_khong_tep`,
// `ngoai_goc`. Không in URL, host, chữ bài.
// Tin S03 đọc từ bài chỉ có ảnh ở lại máy thu (ADR-0018 mục 6, HT69): lượt dựng bỏ qua, chỉ đếm `tin_anh`. Điều kiện lấy từ
// `dieuKienTinAnh` của sync-cloud — cùng một luật với lượt đồng bộ; DB có sổ bài ảnh mà thiếu view thì lượt dừng trước mọi việc.
//   node pipeline/anh-cong-khai.mjs --dich thu-muc --thu-muc <dir> [--nguon S03] [--model haiku]
//   node pipeline/anh-cong-khai.mjs --ban-chep --mau 200 --hat 20261202 --nguon S03 --dich thu-muc   (E8, chỉ Mac mini dưới s4)
import { execFileSync } from "node:child_process";
import { readFileSync, realpathSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

import pg from "pg";

import { KET_LUAN, KET_QUA, khoaCongKhai, kiemCong, LoiDungLuot, MODEL_DUOC_PHEP, sha256, soatKhoaCongKhai, tenTep, thuNho } from "./lib/anh-cong-khai.mjs";
import { KHOA_ANH_CONG_KHAI, taoDich } from "./lib/day-anh.mjs";
import { chayMau, urlMau } from "./lib/anh-cong-khai-mau.mjs";
import { docSourceNameEntries } from "./lib/source-name-entries.mjs";
import { sourcesAllowed } from "./lib/vocab.generated.mjs";
import { gocAnh } from "./lib/vlm-anh.mjs";
import { dieuKienTinAnh } from "./sync-cloud.mjs";

export const TRAN_ANH_MOI_TIN = 3;
const dbChinh = () => process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";

/** Đường tệp của một `local_file` dưới gốc kho thô (khuôn của vlm-anh: thư mục thị trường = phần trước «__»). Ra ngoài gốc → null. */
export function duongTep(goc, local) {
  if (typeof local !== "string" || local.includes("..") || local.startsWith("/")) return null;
  const tep = resolve(goc, local.split("__")[0], local);
  let that;
  try { that = realpathSync(tep); } catch { return { tep, coTep: false }; }
  let gocThat;
  try { gocThat = realpathSync(goc); } catch { return null; }
  if (that !== gocThat && !that.startsWith(gocThat + sep)) return null;
  return { tep: that, coTep: true };
}

/**
 * Một lượt dựng.
 * @param {import("pg").Client} client
 * @param {{ goc?: string, nguon?: string[], dich: {loai: string, day: Function}, goiModel: Function, model: string, runId: string,
 *   offerIds?: string[]|null, khoaCongKhai?: (anh: object, sha: string) => string, ngauNhien?: () => string, nhanDung?: boolean }} o
 *   (`khoaCongKhai` chỉ để test tiêm khoá suy được — bản chạy dùng khoá ngẫu nhiên của lib; `ngauNhien` chỉ để test tiêm bộ sinh)
 *   `nhanDung`: bên gọi đọc `dem.dung` (hết trần, hỏng cấu hình) và giữ phần đã xét. Không khai thì lỗi dừng ném ra như lỗi khác, để bên gọi
 *   theo lô (buoc-3 của PB40) lùi lô, không đi tiếp qua tin chưa xét.
 */
export async function dungAnhCongKhai(client, o) {
  // Model ngoài ba model bị từ chối trước mọi việc — kể cả lượt mà mọi ảnh đều dùng lại kết luận cũ (không gọi kiemCong).
  if (!MODEL_DUOC_PHEP.includes(o.model)) throw new Error(`lệnh dựng: model «${o.model}» ngoài ba model được phép (${MODEL_DUOC_PHEP.join(", ")})`);
  // Nguồn được dựng ảnh đọc từ sổ quyền (BT11): không khai thì lấy đúng danh sách ấy, gọi tên nguồn ngoài danh sách thì dừng.
  const duocAnh = sourcesAllowed("media", "api");
  const nguon = o.nguon ?? duocAnh;
  const ngoai = nguon.filter((x) => !duocAnh.includes(x));
  if (ngoai.length) throw new Error(`nguồn ${ngoai.join(", ")} không có quyền ảnh`);
  if (!(await client.query("SELECT pg_try_advisory_xact_lock_shared(hashtext($1)) AS duoc", [KHOA_ANH_CONG_KHAI])).rows[0].duoc)
    throw new Error("lệnh dựng: lệnh dọn ảnh (don-anh-tin-anh.mjs) đang chạy — dừng, chạy lại sau");
  const { laTinAnh } = await dieuKienTinAnh(client);
  const goc = o.goc ?? gocAnh();
  // AC2 che-nguon-chua-khoa-anh: khoá và tên tệp sinh lại tới khi không trùng tên nguồn nào của từ điển đọc từ DB (cùng hàm nạp
  // với bộ che của sync-cloud). Từ điển rỗng thì dừng trước khi ghi gì — không sinh khoá chưa soát.
  const tuDien = await docSourceNameEntries(client);
  if (!tuDien.length) throw new Error("lệnh dựng: từ điển tên nguồn rỗng — không sinh khoá");
  const sinhKhoa = o.khoaCongKhai ?? (() => khoaCongKhai(tuDien, { ngauNhien: o.ngauNhien }));
  const dem = { tin: 0, cong_khai: 0, het_ba_luot: 0, tin_nghi: 0, tin_anh: 0, khong_tep: 0, anh_khong_tep: 0, ngoai_goc: 0, day_loi: 0, goi_model: 0,
    dung_lai: 0, giay_to: 0, lo_nguon: 0, qua_nho: 0, loi_doc: 0, loi_model: 0 };
  // Tin nghỉ có ảnh: không xét, chỉ đếm (sale_offers là view tin sống — tin nghỉ không vào câu chọn dưới).
  dem.tin_nghi = (await client.query(
    `SELECT count(DISTINCT r.offer_id)::int AS n FROM sale_offer_records r JOIN media m ON m.resource_record_key = r.offer_id
      WHERE r.retired_at IS NOT NULL AND r.source = ANY ($1::text[]) AND ($2::text[] IS NULL OR r.offer_id = ANY ($2::text[]))
        AND NOT EXISTS (SELECT 1 FROM media_public p WHERE p.resource_record_key = r.offer_id)`, [nguon, o.offerIds ?? null])).rows[0].n;
  // Tin đọc từ ảnh: không xét, chỉ đếm — ảnh của nó không rời máy thu.
  dem.tin_anh = (await client.query(
    `SELECT count(*)::int AS n FROM sale_offers o WHERE ($2::text[] IS NULL OR o.offer_id = ANY ($2::text[])) AND o.source = ANY ($1)
        AND ${laTinAnh("o.offer_id")}`, [nguon, o.offerIds ?? null])).rows[0].n;
  const { rows } = await client.query(
    `SELECT o.offer_id, o.source, m.media_key, m.media_url, m.media_order, m.local_file, k.ket_qua, k.noi_dung_sha256, k.public_media_key
       FROM sale_offers o
       JOIN media m ON m.resource_record_key = o.offer_id
       LEFT JOIN media_anh_kiem k ON k.media_key = m.media_key
      WHERE o.source = ANY ($1::text[]) AND ($2::text[] IS NULL OR o.offer_id = ANY ($2::text[]))
        AND NOT EXISTS (SELECT 1 FROM media_public p WHERE p.resource_record_key = o.offer_id)
        AND NOT (${laTinAnh("o.offer_id")})
      ORDER BY o.offer_id, m.media_order, m.media_key`, [nguon, o.offerIds ?? null]);
  const theoTin = new Map();
  for (const r of rows) { if (!theoTin.has(r.offer_id)) theoTin.set(r.offer_id, []); theoTin.get(r.offer_id).push(r); }
  // Kết quả đã có theo nội dung: lượt này và các lượt trước (trừ lỗi tạm) — ảnh trùng nội dung không gọi model lại. Map giữ dòng
  // gặp SAU CÙNG: xếp dòng đã có tệp (object_key) xuống cuối để nội dung đã đẩy luôn trỏ đúng tệp đó, không đẩy tệp thứ hai.
  const theoSha = new Map((await client.query(
    `SELECT k.noi_dung_sha256 AS sha, k.ket_qua, k.quote, k.lo_nguon, k.model, k.run_id, p.object_key, p.image_width, p.image_height
       FROM media_anh_kiem k LEFT JOIN media_public p ON p.media_key = k.public_media_key
      WHERE k.noi_dung_sha256 IS NOT NULL AND k.ket_qua <> 'loi_model'
      ORDER BY (p.object_key IS NOT NULL), k.checked_at, k.media_key`)).rows.map((r) => [r.sha, r]));
  const ghiKiem = (mediaKey, sha, d) => client.query(
    `INSERT INTO media_anh_kiem (media_key, noi_dung_sha256, ket_qua, lo_nguon, quote, model, run_id, checked_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, now())
     ON CONFLICT (media_key) DO UPDATE SET noi_dung_sha256 = EXCLUDED.noi_dung_sha256, ket_qua = EXCLUDED.ket_qua, lo_nguon = EXCLUDED.lo_nguon,
       quote = EXCLUDED.quote, model = EXCLUDED.model, run_id = EXCLUDED.run_id, checked_at = now()`,
    [mediaKey, sha, d.ket_qua, d.lo_nguon ?? null, d.quote ?? null, d.model ?? null, d.run_id ?? o.runId]);

  luot: for (const [offerId, anh] of theoTin) {
    dem.tin++;
    let daXet = 0, xong = false, loiDay = false, loiTam = false, coTep = false, coNgoaiGoc = false;
    for (const a of anh) {
      if (daXet >= TRAN_ANH_MOI_TIN) break;
      const duong = a.local_file ? duongTep(goc, a.local_file) : { coTep: false };
      if (duong === null) { dem.ngoai_goc++; coNgoaiGoc = true; continue; }
      if (!duong.coTep) { dem.anh_khong_tep++; continue; }
      coTep = true;
      daXet++;
      if (a.ket_qua && KET_LUAN.includes(a.ket_qua)) { dem[a.ket_qua]++; continue; }
      // Tệp có mà không đọc được (thư mục, thiếu quyền): ảnh `loi_doc`, lượt chạy tiếp — không lùi cả lượt.
      let buf;
      try { buf = readFileSync(duong.tep); } catch { await ghiKiem(a.media_key, null, { ket_qua: KET_QUA.loi_doc }); dem.loi_doc++; continue; }
      const sha = sha256(buf);
      const nho = await thuNho(buf);
      if (nho.loi) { await ghiKiem(a.media_key, sha, { ket_qua: nho.loi }); dem[nho.loi]++; continue; }
      let d = theoSha.get(sha);
      if (d) dem.dung_lai++;
      else {
        try {
          d = await kiemCong(nho.webp, { goiModel: o.goiModel, model: o.model, runId: o.runId });
        } catch (e) {
          if (!(e instanceof LoiDungLuot) || !o.nhanDung) throw e;
          dem.dung = e.message; dem.ma_dung = e.ma;
          break luot;
        }
        dem.goi_model++;
        if (d.ket_qua !== KET_QUA.loi_model) theoSha.set(sha, d);
      }
      await ghiKiem(a.media_key, sha, d);
      // Lỗi model (tạm): dừng tin ở lượt này như đẩy lỗi — ảnh sau không thay chỗ ảnh chưa có kết luận (AC-2 «media_order nhỏ
      // nhất qua cổng»); lượt sau xét lại đúng ảnh này (AC-5).
      if (d.ket_qua === KET_QUA.loi_model) { dem.loi_model++; loiTam = true; break; }
      if (d.ket_qua !== KET_QUA.cong_khai) { dem[d.ket_qua]++; continue; }
      // Hai tin chung một ảnh → hai dòng, khoá riêng, cùng một tệp trong thùng (đẩy một lần).
      let objectKey = d.object_key ?? null;
      if (!objectKey) {
        objectKey = tenTep(tuDien, { ngauNhien: o.ngauNhien });
        // Đẩy lỗi: dừng tin này ở lượt này — ảnh kế KHÔNG thay chỗ (AC-2 «ảnh media_order nhỏ nhất qua cổng»); lượt sau đẩy lại.
        try { await o.dich.day(objectKey, nho.webp); } catch { dem.day_loi++; loiDay = true; break; }
        d.object_key = objectKey; d.image_width = nho.width; d.image_height = nho.height;
        theoSha.set(sha, d);
      }
      const khoa = sinhKhoa(a, sha);
      const suy = soatKhoaCongKhai(khoa, { media_key: a.media_key, media_url: a.media_url, noi_dung_sha256: sha });
      if (suy.length) throw new Error(`anh-cong-khai: ${suy.join("; ")}`);
      await client.query("SAVEPOINT anh_cong_khai");
      try {
        await client.query(`INSERT INTO media_public (media_key, originating_system_name, resource_record_key, media_order, object_key, image_width, image_height)
          VALUES ($1, $2, $3, $4, $5, $6, $7)`, [khoa, a.source, offerId, a.media_order, objectKey, d.image_width ?? nho.width, d.image_height ?? nho.height]);
        await client.query(`UPDATE media_anh_kiem SET public_media_key = $2 WHERE media_key = $1`, [a.media_key, khoa]);
        await client.query("RELEASE SAVEPOINT anh_cong_khai");
      } catch (e) {
        await client.query("ROLLBACK TO SAVEPOINT anh_cong_khai");
        throw e;
      }
      dem.cong_khai++;
      xong = true;
      break;
    }
    if (!xong && !loiDay && !loiTam && daXet >= TRAN_ANH_MOI_TIN) dem.het_ba_luot++;
    if (!coTep && !coNgoaiGoc) dem.khong_tep++;
  }
  return dem;
}

/**
 * Lời gọi model thật: một lần chạy runner của agent cho một ảnh (thân đã dựng ở lib). `dbUrl` = DB nhận dòng ai_calls của lời gọi
 * (lượt mẫu: DB của lượt, không phải DB chung); vắng thì runner theo DATABASE_URL của tiến trình.
 */
export function goiModelQuaAgent(than, { dbUrl } = {}) {
  const ra = execFileSync("npx", ["tsx", "scripts/cong-anh-run.ts"], {
    cwd: join(fileURLToPath(new URL(".", import.meta.url)), "..", "agent"),
    // Lượt mẫu gọi nhà cung cấp thật nên tiền vẫn ghi ở DB máy thu, chỉ ai_calls sang DB của lượt.
    env: dbUrl ? { ...process.env, AI_SPEND_DATABASE_URL: process.env.AI_SPEND_DATABASE_URL ?? dbChinh(), DATABASE_URL: dbUrl } : process.env,
    input: `${JSON.stringify({ id: "1", ...than })}\n`, encoding: "utf8", maxBuffer: 1 << 24, timeout: 180_000,
  });
  const dong = JSON.parse(ra.trim().split("\n").pop());
  if (dong.lop) throw new LoiDungLuot(dong.lop, dong.thong_diep);
  if (dong.loi) throw new Error(dong.loi);
  return dong.tra;
}

async function main() {
  const a = process.argv.slice(2);
  const lay = (k) => { const i = a.indexOf(`--${k}`); return i >= 0 ? a[i + 1] : undefined; };
  if (a.includes("--ban-chep")) {
    const ok = await chayMau({ n: Number(lay("mau") ?? 200), hat: lay("hat") ?? "20261202", goc: gocAnh(), dungAnh: dungAnhCongKhai,
      taoDichThuMuc: (thuMuc) => taoDich({ loai: "thu-muc", thuMuc }), goiModel: async (t) => goiModelQuaAgent(t, { dbUrl: urlMau() }), model: lay("model") ?? "haiku" });
    if (!ok) process.exitCode = 1;
    return;
  }
  const loai = lay("dich") ?? "thu-muc";
  const dich = taoDich(loai === "supabase" ? { loai } : { loai, thuMuc: lay("thu-muc") ?? join(process.env.HOME ?? ".", "onehub-anh-cong-khai") });
  const client = new pg.Client({ connectionString: dbChinh() });
  await client.connect();
  try {
    await client.query("BEGIN");
    const dem = await dungAnhCongKhai(client, {
      nguon: lay("nguon")?.split(","), dich, goiModel: async (t) => goiModelQuaAgent(t),
      nhanDung: true, model: lay("model") ?? "haiku", runId: `anh-cong-khai-${new Date().toISOString()}`,
    });
    await client.query("COMMIT");
    console.log(`anh-cong-khai: ${JSON.stringify(dem)}`);
    if (dem.dung) { console.error(`JOB FAIL [anh-cong-khai] ${dem.dung}`); process.exitCode = dem.ma_dung; }
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    await client.end();
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(`anh-cong-khai: ${e.message}`); process.exit(e.message.includes("thiếu biến") ? 2 : 1); });
}
