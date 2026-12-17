// nap-045.mjs — cho test và phép đo chạy trong BEGIN … ROLLBACK (PL15): nạp migration 045 và mở cổng «chưa cắt chuyển»
// trong giao dịch, để transform / writeOffers / apply_enrichment chạy được bất kể DB local đã áp 045 hay đã cắt chuyển.
// KHÔNG dùng ngoài giao dịch sẽ ROLLBACK: dòng ops_audit mở cổng không được ở lại DB thật (cắt chuyển thật là lệnh
// pipeline/phat-bieu-cat-chuyen.mjs).
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { napLai061 } from "./nap-061.mjs";
import { daCoPhanGiu068, MIG_068 } from "./nap-068.mjs";
import { napLai095 } from "./nap-095.mjs";

const MIG = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../../db/migrations/045_phat_bieu_va_phan_xu.sql"), "utf8");
/** Phần hàm của 045 (mục 6–8): nạp lại khi DB đã áp, tránh ALTER bảng dùng chung (khoá độc quyền) trong test. */
const HAM = MIG.slice(MIG.indexOf("-- 6. Bộ phân xử"));

// PL19: 059 thay apply_enrichment + resolve_offer_fields của 045 (observed_at bắt buộc, trạng thái chào) và đổi trục
// field_assertions.field. Nạp lại 045 trên DB đã áp 059 sẽ đè các hàm và dòng sổ ấy → nạp lại phần tương ứng của 059
// (dòng sổ + hàm §3–§5, không DDL bảng) ngay sau.
const TEP_059 = join(dirname(fileURLToPath(import.meta.url)), "../../db/migrations/059_thoi_gian_hieu_luc.sql");
const MIG_059 = existsSync(TEP_059) ? readFileSync(TEP_059, "utf8") : "";
export const SAU_045_CUA_059 = MIG_059
  ? MIG_059.slice(MIG_059.indexOf("-- Sổ từ vựng (node pipeline/vocab.mjs --emit-seed, các dòng của trục/cột mới)"),
    MIG_059.indexOf("-- 6. Lịch sử giá"))
  : "";

// 063 thay apply_enrichment (bản 059) và revert_enrichment (bản 045): phân xử lại mọi tin chung post. Nạp lại 045/059
// đè hai hàm ấy → nạp lại phần hàm của 063 (trước mục 4 sửa dữ liệu — mục ấy không chạy trong test) ngay sau 059.
const TEP_063 = join(dirname(fileURLToPath(import.meta.url)), "../../db/migrations/063_phat_bieu_theo_bai_dang.sql");
const MIG_063 = existsSync(TEP_063) ? readFileSync(TEP_063, "utf8") : "";
export const HAM_063 = MIG_063 ? MIG_063.slice(0, MIG_063.indexOf("-- 4. Sửa dữ liệu một lần")) : "";

// 066 thay lại hai hàm ấy (mở rộng cascade sang căn của tin chung chủ thể) → nạp sau 063. Mục 4 sửa dữ liệu tách riêng
// (KHOI_SUA_066) để test chạy có chủ đích.
const TEP_066 = join(dirname(fileURLToPath(import.meta.url)), "../../db/migrations/066_can_theo_tin.sql");
const MIG_066 = existsSync(TEP_066) ? readFileSync(TEP_066, "utf8") : "";
export const HAM_066 = MIG_066 ? MIG_066.slice(0, MIG_066.indexOf("-- 4. Sửa dữ liệu một lần")) : "";
export const KHOI_SUA_066 = MIG_066 ? MIG_066.slice(MIG_066.indexOf("-- 4. Sửa dữ liệu một lần")) : "";

// 068 (giữ khoá seller_phone) và 099 (phường suy từ dự án, DA45) không chép thân resolve_offer_fields mà đọc định nghĩa đang chạy
// rồi CHÈN cạnh mốc — nạp lại 045 xoá phần chèn ấy. 099 tự ghi: «migration sau ghi đè resolve_offer_fields thì áp lại 099 (cùng
// 068)». Thiếu bước này, lượt --thu chạy transform với bộ phân xử cũ hơn DB đang dùng (KDM-AC-3 lượt nền gỡ 7.951 tin, HT5).
const MIG_099 = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../../db/migrations/099_phuong_tu_du_an.sql"), "utf8");
// 143 (DV5 phuong-khong-trai-du-an) chèn lời gọi resolve_offer_area_trai_tinh TRƯỚC lời gọi 099 và một vế giữ nhãn của nó —
// cùng khuôn chèn cạnh mốc, nên áp lại SAU 099.
const TEP_143 = join(dirname(fileURLToPath(import.meta.url)), "../../db/migrations/143_phuong_khong_trai_du_an.sql");
const MIG_143 = existsSync(TEP_143) ? readFileSync(TEP_143, "utf8") : "";
// 145 vá phần chèn của 143 (giữ nguyên chữ của 099, thêm cột fp_area_tt và vế giữ nhãn) — áp lại ngay sau 143.
const TEP_145 = join(dirname(fileURLToPath(import.meta.url)), "../../db/migrations/145_giu_nhan_trai_tinh.sql");
const MIG_145 = existsSync(TEP_145) ? readFileSync(TEP_145, "utf8") : "";
// 169 (TS1 thuoc-tinh-nguon-s06) vá thân resolve_offer_fields theo khuôn 095 (thêm ba cột direction_faces, furnished,
// documents_available cạnh bốn mốc floor_raw). Chỉ nạp lại mục 4 (khối vá hàm), không chạy ALTER bảng gốc và view của 169.
const TEP_169 = join(dirname(fileURLToPath(import.meta.url)), "../../db/migrations/169_thuoc_tinh_nguon_s06.sql");
const MIG_169 = existsSync(TEP_169) ? readFileSync(TEP_169, "utf8") : "";
const VA_169 = MIG_169
  ? MIG_169.slice(MIG_169.indexOf("-- 4. Bộ phân xử dựng thêm ba cột"), MIG_169.indexOf("-- 5. View sale_offers"))
  : "";

/**
 * Mọi migration định nghĩa hay chèn vào resolve_offer_fields, theo đúng thứ tự chuỗi nạp lại của napPhatBieu (045 → 059 →
 * 061 + 069 → 095 → 068 → 099 → 143 → 145 → 169). Ca canh HT5 (scripts/kiem-tin-rao-gan-khu-vuc.test.mjs) đối chiếu danh sách này với mọi tệp
 * trong db/migrations có `FUNCTION resolve_offer_fields` hay `to_regprocedure('resolve_offer_fields` — thêm migration mới chạm
 * hàm mà quên nạp lại ở đây thì đỏ gọi tên tệp.
 */
export const CHUOI_PHAN_XU = ["045", "059", "061", "069", "095", "068", "099", "143", "145", "169"];

/** Phần chèn đang có trong DB, đọc TRƯỚC khi nạp lại 045: chỉ áp lại thứ DB đã có (bộ phân xử hiện hành, không hơn không kém). */
async function docPhanChen(client) {
  const { rows } = await client.query(`SELECT
      pg_get_functiondef(to_regprocedure('resolve_offer_fields(text[])')) AS phan_xu,
      pg_get_functiondef(to_regprocedure('resolve_offer_area_du_an(text[])')) AS du_an`);
  return {
    co068: rows[0].phan_xu ? await daCoPhanGiu068(client) : false,
    // 099 chèn lời gọi resolve_offer_area_du_an vào thân bộ phân xử; 102 định nghĩa lại hàm ấy (không chèn mốc).
    co099: rows[0].phan_xu?.includes("resolve_offer_area_du_an") ?? false,
    duAn: rows[0].du_an,
    // 143 chèn lời gọi resolve_offer_area_trai_tinh vào thân bộ phân xử
    co143: rows[0].phan_xu?.includes("resolve_offer_area_trai_tinh") ?? false,
    co145: rows[0].phan_xu?.includes("fp_area_tt") ?? false,
    // 169 vá ba cột thuộc tính nguồn vào thân bộ phân xử (dấu thuoc_tinh_169)
    co169: rows[0].phan_xu?.includes("thuoc_tinh_169") ?? false,
  };
}

/** Áp lại phần chèn 068 rồi 099, 143, 145, 169 sau chuỗi nạp lại; 099 định nghĩa lại resolve_offer_area_du_an bản cũ nên trả lại đúng bản DB
 *  đang có (bản 102 nếu đã áp — «áp lại 099 sau 102 thì phải áp lại 102»). */
async function napLaiPhanChen(client, truoc, boQuaChen = []) {
  if (truoc.co068 && !boQuaChen.includes("068")) await client.query(MIG_068);
  if (truoc.co099 && !boQuaChen.includes("099")) {
    await client.query(MIG_099);
    if (truoc.duAn && !boQuaChen.includes("tra-du-an")) await client.query(truoc.duAn);
    // 143 chèn cạnh lời gọi của 099: chỉ áp lại khi 099 vừa được áp lại (chiều đỏ bỏ 099 thì không có mốc của 143)
    if (truoc.co143 && MIG_143 && !boQuaChen.includes("143")) {
      await client.query(MIG_143);
      if (truoc.co145 && MIG_145 && !boQuaChen.includes("145")) await client.query(MIG_145);
    }
  }
  // 169 vá theo mốc floor_raw của 095 (đã nạp lại trước bước này), độc lập với phần chèn 068/099/143/145 — áp lại sau cùng
  if (truoc.co169 && VA_169 && !boQuaChen.includes("169")) await client.query(VA_169);
}

/** Gọi ngay sau mọi lần nạp lại 045 trong giao dịch: DB đã áp 059 → nạp lại phần 059 mà 045 vừa đè, rồi hàm 063. */
export async function napLai059(client) {
  if (!SAU_045_CUA_059) return;
  const { rows } = await client.query("SELECT to_regclass('history_transactional') IS NOT NULL AS co");
  if (!rows[0].co) return;
  await client.query(SAU_045_CUA_059);
  if (HAM_063) await client.query(HAM_063);
  if (HAM_066) await client.query(HAM_066);
}

/**
 * @param {import("pg").Client} client đang ở trong giao dịch
 * @param {{ moCong?: boolean, boQuaChen?: string[] }} [opts] moCong=false: chỉ nạp 045, để cổng như DB (ca đo cổng);
 *   boQuaChen: CHỈ cho chiều đỏ của thước (kiem-tin-rao-gan-khu-vuc --pha …) — bỏ áp lại phần chèn có số ấy ("068", "099", "143", "145", "169"),
 *   hay bỏ bước trả lại bản resolve_offer_area_du_an đang chạy sau khi áp lại 099 ("tra-du-an")
 */
export async function napPhatBieu(client, { moCong = true, boQuaChen = [] } = {}) {
  const { rows } = await client.query("SELECT to_regclass('field_assertions') IS NOT NULL AS co");
  const truoc = await docPhanChen(client);
  await client.query(rows[0].co ? HAM : MIG);
  await napLai059(client);
  await napLai061(client);
  await napLai095(client);
  await napLaiPhanChen(client, truoc, boQuaChen);
  if (moCong) {
    await client.query(`INSERT INTO ops_audit (actor, action, env, detail)
      SELECT 'test:phat-bieu', 'phat-bieu:cat-chuyen', 'local', '{"giao_dich_thu": true}'::jsonb
       WHERE NOT EXISTS (SELECT 1 FROM ops_audit WHERE action = 'phat-bieu:cat-chuyen')`);
  }
}

/**
 * Mở giao dịch thử giữ khoá 33033 mà không giữ quá trần của ca (hồ sơ slt-dc-cham-va-giu-khoa-33033).
 * Hết trần, node:test chỉ huỷ `signal` của ca chứ không huỷ promise: giao dịch cũ vẫn chạy và giữ 33033, ca sau đứng chờ.
 * `signal` bị huỷ → cắt phiên của giao dịch bằng pg_terminate_backend từ một kết nối riêng (ROLLBACK, nhả khoá ngay).
 * `tranGiay` → `transaction_timeout` = trần + 30 s: lưới phía máy chủ khi tiến trình test chết hẳn.
 * @param {typeof import("pg")} pg
 * @param {string} url
 * @param {{ signal?: AbortSignal, tranGiay?: number }} [opts]
 * @returns {Promise<{ c: import("pg").Client, dong: () => Promise<void> }>} gọi `dong()` trong finally (ROLLBACK + đóng)
 */
export async function moGiaoDichGiuKhoa(pg, url, { signal, tranGiay } = {}) {
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  c.on("error", () => {}); // phiên bị cắt: lỗi đi qua câu đang chạy, không làm sập tiến trình
  const pid = c.processID;
  const cat = async () => {
    const k = new pg.Client({ connectionString: url });
    try { await k.connect(); await k.query("SELECT pg_terminate_backend($1)", [pid]); } catch { /* phiên đã đóng */ }
    finally { await k.end().catch(() => {}); }
  };
  const onAbort = () => { cat(); };
  signal?.addEventListener("abort", onAbort, { once: true });
  const dong = async () => {
    signal?.removeEventListener("abort", onAbort);
    await c.query("ROLLBACK").catch(() => {});
    await c.end().catch(() => {});
  };
  try {
    await c.query("BEGIN");
    if (tranGiay) await c.query(`SET LOCAL transaction_timeout = '${Math.ceil(tranGiay) + 30}s'`);
    await c.query("SELECT pg_advisory_xact_lock(33033)");
    if (signal?.aborted) await cat();
  } catch (e) { await dong(); throw e; }
  return { c, dong };
}
