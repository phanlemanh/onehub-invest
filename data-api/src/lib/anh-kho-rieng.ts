import { pool } from "../db/client.js";
import { MEDIA_KEYS } from "../contract/listing.js";

/**
 * Ảnh tin từ kho riêng (PB4, `_acceptance/anh-tin-qua-api-kho-rieng`). data-api KHÔNG BAO GIỜ trả URL ảnh của nguồn: nó chỉ
 * đọc bảng ánh xạ `media_public` (AC1 `anh-tin-cong-khai` sinh ảnh thu nhỏ, đặt tên ngẫu nhiên, đẩy lên thùng công khai và
 * ghi mỗi ảnh một dòng) rồi dựng URL = gốc thùng công khai (`MEDIA_PUBLIC_BASE_URL`) + `object_key`.
 *
 * Đóng khi thiếu (AC-3): không có bảng, không có gốc, gốc không phải https, gốc có query/fragment → không truy vấn, mọi tin
 * `media: null`. Hai lớp chặn dòng hỏng (AC-2): `object_key` phải khớp mẫu viết trước, và URL dựng ra phải cùng host với gốc.
 * Tên bảng, tên cột là khuôn đề xuất (design §2.1), chốt cùng AC1.
 */

export type AnhTin = Record<(typeof MEDIA_KEYS)[number], unknown>;
type Dong = Record<string, unknown>;

/** Gốc thùng công khai: chỉ nhận URL https, không query, không fragment, đường dẫn kết thúc `/`. Sai hoặc thiếu → null. */
export function goc(env: NodeJS.ProcessEnv = process.env): string | null {
  const v = env.MEDIA_PUBLIC_BASE_URL?.trim();
  if (!v) return null;
  let u: URL;
  try {
    u = new URL(v);
  } catch {
    return null;
  }
  if (u.protocol !== "https:") return null;
  if (u.search || u.hash || v.includes("?") || v.includes("#")) return null;
  if (!u.pathname.endsWith("/")) return null;
  return u.href;
}

/** Bảng ánh xạ có trong DB chưa (cloud hôm nay: chưa — AC1 tạo). */
export async function coBangAnh(): Promise<boolean> {
  const { rows } = await pool.query(`SELECT to_regclass('media_public') IS NOT NULL AS co`);
  return rows[0]?.co === true;
}

/** `object_key` chỉ là tên tệp: không `/`, `:`, `?`, `#`, `%`, không `..`, không rỗng. */
const MAU_KHOA = /^[A-Za-z0-9_-]{8,128}(\.(webp|jpg|jpeg|png))?$/;
export const khoaHopLe = (k: string) => MAU_KHOA.test(k);

/** URL ảnh = gốc + khoá; host khác host gốc → null (lớp thứ hai). */
export function dungUrl(g: string, k: string): string | null {
  const u = new URL(k, g);
  if (u.host !== new URL(g).host) return null;
  return u.href;
}

/** Khoá nối một tin với dòng ánh xạ: `<mã nguồn S0x>|<khoá bản ghi>`. */
export const khoaNoi = (nguon: string, khoa: string) => `${nguon}|${khoa}`;

/**
 * Ảnh của các tin một trang, theo cặp (nguồn, khoá bản ghi): tin bán, thuê dài hạn (`source`, `offer_id`), tin ngắn hạn
 * (`'S01'`, `listings.id`). Một truy vấn cho cả trang; trả map khoá nối → mảng ảnh đã sắp theo `order`. Thiếu gốc hoặc
 * thiếu bảng → map rỗng, không truy vấn.
 */
export async function soAnh(cap: Array<[string, string]>): Promise<Map<string, AnhTin[]>> {
  const ra = new Map<string, AnhTin[]>();
  if (!cap.length) return ra;
  const g = goc();
  if (g === null || !(await coBangAnh())) return ra;
  const { rows } = await pool.query(
    `SELECT m.originating_system_name AS nguon, m.resource_record_key AS khoa, m.media_key, m.media_order, m.object_key,
            m.image_width, m.image_height
       FROM media_public m
       JOIN unnest($1::text[], $2::text[]) AS p(nguon, khoa) ON p.nguon = m.originating_system_name AND p.khoa = m.resource_record_key
      ORDER BY m.originating_system_name, m.resource_record_key, m.media_order, m.media_key`,
    [cap.map((c) => c[0]), cap.map((c) => c[1])],
  );
  for (const r of rows as Dong[]) {
    const k = String(r.object_key ?? "");
    if (!khoaHopLe(k)) continue;
    const url = dungUrl(g, k);
    if (url === null) continue;
    const anh: AnhTin = {
      mediaKey: r.media_key === null || r.media_key === undefined ? null : String(r.media_key),
      order: r.media_order === null || r.media_order === undefined ? null : Number(r.media_order),
      mediaUrl: url,
      mediaCategory: "Photo",
      imageWidth: r.image_width === null || r.image_width === undefined ? null : Number(r.image_width),
      imageHeight: r.image_height === null || r.image_height === undefined ? null : Number(r.image_height),
    };
    const kn = khoaNoi(String(r.nguon), String(r.khoa));
    const ds = ra.get(kn);
    if (ds) ds.push(anh);
    else ra.set(kn, [anh]);
  }
  return ra;
}
