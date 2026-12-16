import { Hono } from "hono";
import type { Context } from "hono";
import { pool } from "../db/client.js";
import { PROJECT_KEY_NAMES } from "../contract/project.js";
import { BANG_PROJECTS } from "../contract/ban-chieu.js";
import { banChieuCoMat, dangKyXoaBoNho, gapChu, laMaNguon } from "./properties.js";

/**
 * GET /v1/projects… — danh bạ dự án (DN4, `_acceptance/danh-ba-len-cloud` AC-11, AC-12).
 *
 *   GET /v1/projects?q=<tên>&limit&offset   tìm dự án theo tên hay bí danh (bỏ dấu, hoa thường), xếp theo tên
 *   GET /v1/projects/<projectId>             một dự án
 *
 * Tập dự án = nút `project` có hồ sơ công khai (`project_public_profiles`) HOẶC có toà trong bản chiếu `registry_buildings`.
 * `buildingCount` đếm toà theo đúng luật của `/v1/properties?project=` (nút dự án hoặc phân khu con trực tiếp), nên bằng
 * `meta.total` của đường ấy. Không trả bí danh, `meta`, căn cứ lên danh sách hay nguồn. Mã nguồn làm đầu vào → 400; thiếu bảng
 * hay khoá → 503 DIRECTORY_UNAVAILABLE.
 */
export const projectsRoute = new Hono();

/** Bảng /v1/projects đọc — vắng một bảng thì 503 (danh sách ở `contract/ban-chieu.ts`). */
export { BANG_PROJECTS };

const LAM_TUOI_MS = 10 * 60 * 1000;
const TRAN_LIMIT = 100;

type Json = Record<string, unknown>;
type DuAn = { phanTu: Json; tim: string[] };

const loi = (c: Context, status: 400 | 404 | 503, code: string, message: string) =>
  c.json({ error: { code, message } }, status);

let tap: DuAn[] | null = null;
let tapLuc = 0;
dangKyXoaBoNho(() => {
  tap = null;
  tapLuc = 0;
});

const so = (v: unknown) => (v === null || v === undefined ? null : Number(v));
const chu = (v: unknown) => (v === null || v === undefined ? null : String(v));

/** Mọi dự án của tập, đã dựng phần tử, xếp theo tên; giữ 10 phút. */
async function tapDuAn(): Promise<DuAn[]> {
  if (tap && Date.now() - tapLuc < LAM_TUOI_MS) return tap;
  const { rows } = await pool.query(
    `WITH toa AS (
       SELECT CASE WHEN n.node_type = 'project' THEN n.id WHEN n.node_type = 'subzone' THEN n.parent_id END AS du_an
         FROM registry_buildings b JOIN asset_nodes n ON n.id = b.region_node_id
     ), dem AS (SELECT du_an, count(*)::int AS n FROM toa WHERE du_an IS NOT NULL GROUP BY du_an)
     SELECT p.id, p.name, p.slug, p.aliases, p.area_ids, coalesce(d.n, 0) AS building_count,
            pr.project_node_id IS NOT NULL AS co_ho_so, pr.ward_area_id, pr.subzone_count, pr.investor, pr.legal_status,
            pr.project_scale, pr.development_status, pr.sales_status, pr.cdt_price_min_vnd, pr.cdt_price_max_vnd,
            to_char(pr.cdt_price_as_of, 'YYYY-MM-DD') AS cdt_price_as_of, pr.inventory_total, pr.inventory_available,
            to_char(pr.inventory_as_of, 'YYYY-MM-DD') AS inventory_as_of
       FROM asset_nodes p
       LEFT JOIN project_public_profiles pr ON pr.project_node_id = p.id
       LEFT JOIN dem d ON d.du_an = p.id
      WHERE p.node_type = 'project' AND (pr.project_node_id IS NOT NULL OR d.n > 0)`,
  );
  const khu = [...new Set(rows.flatMap((r) => [r.ward_area_id, ...((r.area_ids as string[] | null) ?? [])]).filter(Boolean).map(String))];
  const phuong = new Map<string, string>();
  if (khu.length) {
    // Phường/xã là `submarket` (dưới thị trường) — cùng cấp view project_public_profiles dùng cho ward_area_id.
    const a = await pool.query(`SELECT id, name FROM areas WHERE id = ANY($1) AND region_type = 'submarket'`, [khu]);
    for (const r of a.rows) phuong.set(String(r.id), String(r.name));
  }
  const ra = rows.map((r): DuAn => {
    const trongPhuong = ((r.area_ids as string[] | null) ?? []).filter((x) => phuong.has(String(x)));
    const city = r.ward_area_id && phuong.has(String(r.ward_area_id))
      ? phuong.get(String(r.ward_area_id))!
      : trongPhuong.length === 1 ? phuong.get(String(trongPhuong[0]))! : null;
    const v: Json = {
      projectId: Number(r.id),
      subdivisionName: String(r.name),
      slug: String(r.slug),
      city,
      buildingCount: Number(r.building_count),
      subzoneCount: so(r.subzone_count),
      builderName: chu(r.investor),
      legalStatus: chu(r.legal_status),
      projectScale: chu(r.project_scale),
      developmentStatus: chu(r.development_status),
      salesStatus: chu(r.sales_status),
      builderPriceMinVnd: so(r.cdt_price_min_vnd),
      builderPriceMaxVnd: so(r.cdt_price_max_vnd),
      builderPriceAsOf: chu(r.cdt_price_as_of),
      inventoryTotal: so(r.inventory_total),
      inventoryAvailable: so(r.inventory_available),
      inventoryAsOf: chu(r.inventory_as_of),
    };
    return {
      phanTu: Object.fromEntries(PROJECT_KEY_NAMES.map((k) => [k, v[k] ?? null])),
      tim: [String(r.name), ...((r.aliases as string[] | null) ?? [])].map((t) => gapChu(String(t))),
    };
  });
  ra.sort((a, b) => String(a.phanTu.subdivisionName).localeCompare(String(b.phanTu.subdivisionName), "vi")
    || Number(a.phanTu.projectId) - Number(b.phanTu.projectId));
  tap = ra;
  tapLuc = Date.now();
  return ra;
}

projectsRoute.use("*", async (c, next) => {
  if (!(await banChieuCoMat(BANG_PROJECTS))) return loi(c, 503, "DIRECTORY_UNAVAILABLE", "danh bạ chưa lên cloud");
  await next();
});

projectsRoute.get("/", async (c) => {
  const q = (c.req.query("q") ?? "").trim();
  if (q && (await laMaNguon([], [q]))) return loi(c, 400, "SOURCE_CODE_NOT_ACCEPTED", "Không nhận mã của nguồn — dùng tên dự án");
  const limit = Math.min(TRAN_LIMIT, Math.max(1, Number(c.req.query("limit") ?? 50) || 50));
  const offset = Math.max(0, Number(c.req.query("offset") ?? 0) || 0);
  const g = gapChu(q);
  const khop = (await tapDuAn()).filter((d) => !g || d.tim.some((t) => t.includes(g)));
  return c.json({ data: khop.slice(offset, offset + limit).map((d) => d.phanTu), meta: { total: khop.length, limit, offset } });
});

projectsRoute.get("/:id", async (c) => {
  const id = c.req.param("id").trim();
  // projectId của danh bạ thắng mã nguồn trùng chữ (mã dự án của nguồn có thể là dãy số, view 174): tìm dự án trước, rồi mới soát.
  const d = /^[0-9]{1,18}$/.test(id) ? (await tapDuAn()).find((x) => x.phanTu.projectId === Number(id)) : undefined;
  if (!d && (await laMaNguon([], [id]))) return loi(c, 400, "SOURCE_CODE_NOT_ACCEPTED", "Không nhận mã của nguồn — dùng projectId");
  if (!d) return loi(c, 404, "NOT_FOUND", "Không có dự án này");
  return c.json({ data: d.phanTu });
});
