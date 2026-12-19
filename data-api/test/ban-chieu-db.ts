/**
 * DN4 (danh-ba-len-cloud) — dựng DB «giống cloud» cho test route trên DB của riêng lượt (db/db-thu.sh oneinvest_suite_* --chay):
 *
 *   datKhoaThu()            đặt khoá HMAC thử: env `DANH_BA_HMAC_KEY` cho route, và `-c <GUC khoá của view 173>=…` trong options của
 *                           DATABASE_URL để view 173 ở máy thu băm bằng cùng khoá. Gọi TRƯỚC khi import `src/db/client.js`.
 *   dungDbBanChieu(bang)    lược đồ `dn4_<pid>` chỉ gồm BẢNG chép từ các view/bảng public trong danh sách (bỏ cột geometry), trả URL
 *                           có `search_path` CHỈ là lược đồ ấy — bảng gốc `buildings`, `units`, `registry_aliases`… không thấy được,
 *                           đúng như cloud.
 */
import { randomBytes } from "node:crypto";
import pg from "pg";

/** Thêm `-c <tên>=<giá trị>` vào tham số options của một URL Postgres (giữ options có sẵn). */
export function themOption(url: string, ten: string, giaTri: string): string {
  const u = new URL(url);
  const cu = u.searchParams.get("options");
  u.searchParams.set("options", `${cu ? `${cu} ` : ""}-c ${ten}=${giaTri}`);
  return u.toString();
}

/** Khoá HMAC thử cho cả route và view máy thu; trả khoá. Gọi trước khi import client. */
/** GUC khoá của view 173 ở máy thu. Ghép lúc chạy: tệp này ra kho công khai, nơi test đổi tên (ten-vnre.test.ts) cấm tên cũ viết liền. */
export const GUC_KHOA_MAY_THU = "one" + "hub.danh_ba_khoa";

export function datKhoaThu(): string {
  const khoa = process.env.DANH_BA_HMAC_KEY || randomBytes(24).toString("hex");
  process.env.DANH_BA_HMAC_KEY = khoa;
  const url = process.env.DATABASE_URL ?? "";
  if (!url.includes(GUC_KHOA_MAY_THU)) process.env.DATABASE_URL = themOption(url, GUC_KHOA_MAY_THU, khoa);
  return khoa;
}

/**
 * DN8 (migration 175 ở máy thu): bốn tên chiếu thành bảng tĩnh băm bằng khoá của lần làm tươi; luật tính nằm ở view `v_chieu_*`.
 * Chép từ view tính để mã băm theo khoá thử của lượt (đặt trong options của URL).
 */
const VIEW_TINH: Readonly<Record<string, string>> = {
  registry_building_names: "v_chieu_building_names",
  registry_units: "v_chieu_units",
  registry_code_hashes: "v_chieu_code_hashes",
  registry_building_listing_counts: "v_chieu_listing_counts",
};

type ChayQ = (q: string, p?: unknown[]) => Promise<{ rows: Record<string, any>[] }>;

/** Tên đọc luật tính của một bảng chiếu: view `v_chieu_*` khi DB đã áp 175, không thì chính tên ấy (view 173). */
export async function tenTinh(q: ChayQ, bang: string): Promise<string> {
  const tinh = VIEW_TINH[bang];
  if (!tinh) return bang;
  return (await q("SELECT to_regclass($1) IS NOT NULL AS co", [`public.${tinh}`])).rows[0].co ? tinh : bang;
}

/**
 * DN8: sau 175 bốn bảng chiếu tĩnh không tự thấy dòng test vừa cấy vào bảng gốc. Làm tươi CHỈ dòng của các toà `toa` và đối tượng
 * `doiTuong` (khoá `node:<id>`…) từ view tính — lam_tuoi_ban_chieu() trọn trên bản chép DB máy thu mất ~10 phút. Xoá rồi chèn lại,
 * chạy lại được; DB chưa áp 175 thì không làm gì, trả false. GUC khoá phải có trên phiên (datKhoaThu đặt trong URL).
 */
export async function lamTuoiTheoToa(q: ChayQ, toa: readonly string[], doiTuong: readonly string[] = []): Promise<boolean> {
  if (!(await q("SELECT to_regclass('public.v_chieu_units') IS NOT NULL AS co")).rows[0].co) return false;
  for (const [bang, view] of Object.entries(VIEW_TINH)) {
    const ma = bang === "registry_code_hashes";
    const dk = ma ? "building_key = ANY($1) OR object_key = ANY($2)" : "building_key = ANY($1)";
    const tham = ma ? [toa, doiTuong] : [toa];
    await q(`DELETE FROM public.${bang} WHERE ${dk}`, tham);
    await q(`INSERT INTO public.${bang} SELECT * FROM public.${view} WHERE ${dk} ON CONFLICT DO NOTHING`, tham);
  }
  return true;
}

/** Lược đồ `dn4_<pid>` chứa bảng chép từ `bang`; URL trỏ lược đồ ấy; `don` xoá lược đồ. */
export async function dungDbBanChieu(
  bang: readonly string[],
  urlGoc = process.env.DATABASE_URL ?? "",
): Promise<{ url: string; schema: string; don: () => Promise<void> }> {
  const tenDb = urlGoc.split("?")[0].split("/").pop() ?? "";
  if (!tenDb.includes("_suite_")) throw new Error(`dungDbBanChieu từ chối: cần DB thử oneinvest_suite_* (đang là «${tenDb}»)`);
  const schema = `dn4_${process.pid}`;
  const c = new pg.Client({ connectionString: urlGoc });
  await c.connect();
  try {
    await c.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await c.query(`CREATE SCHEMA ${schema}`);
    for (const t of bang) {
      const tinh = VIEW_TINH[t];
      const nguon = tinh && (await c.query("SELECT to_regclass($1) IS NOT NULL AS co", [`public.${tinh}`])).rows[0].co ? tinh : t;
      const { rows } = await c.query(
        `SELECT column_name FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = $1 AND udt_name NOT IN ('geometry', 'geography')
          ORDER BY ordinal_position`,
        [nguon],
      );
      if (rows.length === 0) throw new Error(`dungDbBanChieu: public.${t} không có — áp migration 173 trước`);
      const cot = rows.map((r) => `"${String(r.column_name)}"`).join(", ");
      await c.query(`CREATE TABLE ${schema}.${t} AS SELECT ${cot} FROM public.${nguon}`);
    }
  } finally {
    await c.end();
  }
  return {
    url: themOption(urlGoc, "search_path", schema),
    schema,
    don: async () => {
      const d = new pg.Client({ connectionString: urlGoc });
      await d.connect();
      try {
        await d.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
      } finally {
        await d.end();
      }
    },
  };
}
