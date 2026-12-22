import { Hono } from "hono";
import type { Context } from "hono";
import { pool } from "../db/client.js";
import { PROJECT_KEY_NAMES } from "../contract/project.js";
import { BANG_PROJECTS } from "../contract/ban-chieu.js";
import { banChieuCoMat, dangKyXoaBoNho, gapChu, laMaNguon } from "./properties.js";

/**
 * GET /v1/projects… — danh bạ dự án (DN4), đọc từ sổ dự án `registry_projects` (PB41).
 *
 *   GET /v1/projects?q&stateOrProvince&limit&offset   dự án đang dùng, xếp theo tên
 *   GET /v1/projects?updatedSince=<giờ>               dự án đổi SAU mốc, mọi trạng thái, xếp theo giờ đổi; ghép được với q, tỉnh nhưng
 *                                                    bản sao thì không ghép (dự án đổi tỉnh rời bộ lọc)
 *   GET /v1/projects/<projectId>                      một dự án; mã đã gộp → 404 MERGED kèm mergedInto, đã ngừng → 404 RETIRED
 *
 * Mọi trường có tính vào giờ đổi đọc từ sổ. Chỉ sáu trường giá, quỹ căn đọc từ `project_public_profiles`: chúng lên cloud ở nhịp riêng
 * và có ngày riêng. Không trả bí danh thô, căn cứ lên danh sách hay nguồn. Mã nguồn làm đầu vào → 400; thiếu bảng, thiếu khoá hay sổ
 * chưa có dòng → 503 DIRECTORY_UNAVAILABLE (danh sách rỗng sẽ khiến bên gọi tưởng mọi dự án đã mất).
 */

type Json = Record<string, unknown>;
type DuAn = { ma: number; gio: number; trangThai: string; tinh: string | null; gopVao: number | null; phanTu: Json; tim: string[] };
/** Một lần đọc sổ: các dòng và giờ lớn nhất đi cùng nhau, nên `meta.asOf` luôn là giờ của chính dữ liệu đang trả. */
type So = { theoTen: DuAn[]; theoGio: DuAn[]; theoMa: Map<number, DuAn>; asOf: string };

export const projectsRoute = new Hono();

/** Bảng /v1/projects đọc — vắng một bảng thì 503 (danh sách ở `contract/ban-chieu.ts`). */
export { BANG_PROJECTS };

const LAM_TUOI_MS = 10 * 60 * 1000;
const TRAN_LIMIT = 100;
const KHUON_TINH = /^VN-[A-Z0-9]{2,3}$/;
const KHUON_GIO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;
/** Mốc giờ thành mili giây, NaN khi sai khuôn. `Date.parse` tự dời ngày không có thật (31/02 → 03/03), nên phải so lại ngày. */
function docGio(moc: string): number {
  const gio = KHUON_GIO.test(moc) ? Date.parse(moc) : NaN;
  const ngay = moc.slice(0, 10);
  return !Number.isNaN(gio) && new Date(`${ngay}T00:00:00Z`).toISOString().startsWith(ngay) ? gio : NaN;
}

const loi = (c: Context, status: 400 | 404 | 503, code: string, message: string, them: Json = {}) =>
  c.json({ error: { code, message, ...them } }, status);

let dem: { so: So; luc: number } | null = null;
dangKyXoaBoNho(() => {
  dem = null;
});

const so = (v: unknown) => (v === null || v === undefined ? null : Number(v));

/** Sổ dự án đã dựng phần tử, giữ 10 phút; null khi bảng chưa có dòng nào (không giữ lại kết quả này). */
async function docSo(): Promise<So | null> {
  if (dem && Date.now() - dem.luc < LAM_TUOI_MS) return dem.so;
  const { rows } = await pool.query(
    `SELECT r.project_node_id, r.name, r.slug, r.alternate_names, r.iso_region, r.city, r.building_count, r.subzone_count, r.unit_count,
            r.investor, r.legal_status, r.project_scale, r.development_status, r.sales_status, r.catalog_tier, r.status, r.merged_into,
            r.modified_at, n.aliases, p.cdt_price_min_vnd, p.cdt_price_max_vnd, to_char(p.cdt_price_as_of, 'YYYY-MM-DD') AS cdt_price_as_of,
            p.inventory_total, p.inventory_available, to_char(p.inventory_as_of, 'YYYY-MM-DD') AS inventory_as_of
       FROM registry_projects r
       LEFT JOIN asset_nodes n ON n.id = r.project_node_id
       LEFT JOIN project_public_profiles p ON p.project_node_id = r.project_node_id`,
  );
  if (rows.length === 0) return null;
  const ds = rows.map((r): DuAn => {
    const gio = r.modified_at as Date;
    const v: Json = {
      projectId: Number(r.project_node_id),
      subdivisionName: r.name,
      slug: r.slug,
      alternateNames: r.alternate_names,
      city: r.city,
      stateOrProvince: r.iso_region,
      buildingCount: r.building_count,
      subzoneCount: r.subzone_count,
      unitCount: r.unit_count,
      builderName: r.investor,
      legalStatus: r.legal_status,
      projectScale: r.project_scale,
      developmentStatus: r.development_status,
      salesStatus: r.sales_status,
      catalogTier: r.catalog_tier,
      status: r.status,
      mergedInto: so(r.merged_into),
      modificationTimestamp: gio.toISOString(),
      builderPriceMinVnd: so(r.cdt_price_min_vnd),
      builderPriceMaxVnd: so(r.cdt_price_max_vnd),
      builderPriceAsOf: r.cdt_price_as_of,
      inventoryTotal: so(r.inventory_total),
      inventoryAvailable: so(r.inventory_available),
      inventoryAsOf: r.inventory_as_of,
    };
    return {
      ma: Number(r.project_node_id),
      gio: gio.getTime(),
      trangThai: String(r.status),
      tinh: r.iso_region,
      gopVao: so(r.merged_into),
      phanTu: Object.fromEntries(PROJECT_KEY_NAMES.map((k) => [k, v[k] ?? null])),
      tim: [r.name, ...r.alternate_names, ...(r.aliases ?? [])].map((t) => gapChu(String(t))),
    };
  });
  const moi: So = {
    theoTen: ds.filter((d) => d.trangThai === "active").sort((a, b) =>
      String(a.phanTu.subdivisionName).localeCompare(String(b.phanTu.subdivisionName), "vi") || a.ma - b.ma),
    theoGio: [...ds].sort((a, b) => a.gio - b.gio || a.ma - b.ma),
    theoMa: new Map(ds.map((d) => [d.ma, d])),
    asOf: "",
  };
  moi.asOf = String(moi.theoGio[moi.theoGio.length - 1].phanTu.modificationTimestamp);
  dem = { so: moi, luc: Date.now() };
  return moi;
}

const CHUA_CO = "danh bạ chưa lên cloud";

projectsRoute.use("*", async (c, next) => {
  if (!(await banChieuCoMat(BANG_PROJECTS))) return loi(c, 503, "DIRECTORY_UNAVAILABLE", CHUA_CO);
  await next();
});

projectsRoute.get("/", async (c) => {
  const tinh = c.req.query("stateOrProvince");
  if (tinh !== undefined && !KHUON_TINH.test(tinh)) {
    return loi(c, 400, "BAD_REQUEST", "stateOrProvince phải là mã ISO 3166-2 của tỉnh, vd VN-HN");
  }
  const moc = c.req.query("updatedSince");
  const tuGio = moc === undefined ? null : docGio(moc);
  if (tuGio !== null && Number.isNaN(tuGio)) {
    return loi(c, 400, "BAD_REQUEST",
      "updatedSince phải là giờ ISO 8601 có múi giờ, ngày có thật, vd 2026-12-21T03:00:00Z. Dùng múi giờ dạng +07:00 thì mã hoá dấu cộng thành %2B");
  }
  const q = (c.req.query("q") ?? "").trim();
  if (q && (await laMaNguon([], [q]))) return loi(c, 400, "SOURCE_CODE_NOT_ACCEPTED", "Không nhận mã của nguồn — dùng tên dự án");
  const limit = Math.min(TRAN_LIMIT, Math.max(1, Number(c.req.query("limit") ?? 50) || 50));
  const offset = Math.max(0, Number(c.req.query("offset") ?? 0) || 0);
  const ds = await docSo();
  if (!ds) return loi(c, 503, "DIRECTORY_UNAVAILABLE", CHUA_CO);
  const { theoTen, theoGio, asOf } = ds;
  const g = gapChu(q);
  const khop = (tuGio === null ? theoTen : theoGio.filter((d) => d.gio > tuGio))
    .filter((d) => (tinh === undefined || d.tinh === tinh) && (!g || d.tim.some((t) => t.includes(g))));
  return c.json({ data: khop.slice(offset, offset + limit).map((d) => d.phanTu), meta: { total: khop.length, limit, offset, asOf } });
});

projectsRoute.get("/:id", async (c) => {
  const id = c.req.param("id").trim();
  const ds = await docSo();
  if (!ds) return loi(c, 503, "DIRECTORY_UNAVAILABLE", CHUA_CO);
  // projectId của danh bạ thắng mã nguồn trùng chữ (mã dự án của nguồn có thể là dãy số, view 174): tìm dự án trước, rồi mới soát.
  const d = /^[0-9]{1,18}$/.test(id) ? ds.theoMa.get(Number(id)) : undefined;
  if (!d && (await laMaNguon([], [id]))) return loi(c, 400, "SOURCE_CODE_NOT_ACCEPTED", "Không nhận mã của nguồn — dùng projectId");
  if (!d) return loi(c, 404, "NOT_FOUND", "Không có dự án này");
  if (d.trangThai === "merged") return loi(c, 404, "MERGED", "Dự án đã gộp vào dự án khác", { mergedInto: d.gopVao });
  if (d.trangThai !== "active") return loi(c, 404, "RETIRED", "Dự án đã ngừng trong danh bạ");
  return c.json({ data: d.phanTu });
});
