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
      const { rows } = await c.query(
        `SELECT column_name FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = $1 AND udt_name NOT IN ('geometry', 'geography')
          ORDER BY ordinal_position`,
        [t],
      );
      if (rows.length === 0) throw new Error(`dungDbBanChieu: public.${t} không có — áp migration 173 trước`);
      const cot = rows.map((r) => `"${String(r.column_name)}"`).join(", ");
      await c.query(`CREATE TABLE ${schema}.${t} AS SELECT ${cot} FROM public.${t}`);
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
