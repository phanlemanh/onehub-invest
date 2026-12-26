import { createHmac } from "node:crypto";
import { Hono } from "hono";
import type { Context } from "hono";
import { pool } from "../db/client.js";
import { BUILDING_KEY_NAMES, PROPERTY_SUB_TYPE, UNIT_KEY_NAMES, truongCua } from "../contract/property.js";
import { BANG_PROPERTIES } from "../contract/ban-chieu.js";
import { SQL_DU_AN_GAN_NHAT, SQL_NUT_DUOI_DU_AN, SQL_TOA_CUA_DU_AN } from "../lib/du-an-gan-nhat.js";
import { phanKhuCuaNut, type NutPhanKhu } from "../lib/phan-khu-tra-ra.js";

/**
 * GET /v1/properties… — Property (danh bạ nhà): toà và căn của danh bạ vật thể (ADR-0016), PB6.
 *
 *   GET /v1/properties?project=<id nút | tên dự án>&limit&offset   danh sách TOÀ của một dự án (không liệt kê căn)
 *   GET /v1/properties/lookup?project=&building=&unitNumber=        tra MỘT căn bằng dự án + toà + mã căn khách đã biết
 *   GET /v1/properties/<UniversalPropertyId>                        một toà
 *   GET /v1/properties/<UniversalPropertyId>/units/<unitKey>        một căn
 *
 * Luật (hợp đồng `_acceptance/data-api-property-danh-ba-nha`):
 *   - không trả mã căn, mã dự án, mã toà của nguồn; `unitNumber` chỉ nhắc lại chuỗi khách nhập ở /lookup;
 *   - không trả UniversalPropertySubId hay khoá trục (dò tầng ra cả cột căn); căn chỉ mang `unitKey` mờ;
 *   - mã nguồn làm đầu vào → 400 SOURCE_CODE_NOT_ACCEPTED (API không thành chỗ đổi mã nguồn sang UPI);
 *   - DN4 (`_acceptance/danh-ba-len-cloud`): chỉ đọc BẢN CHIẾU — `registry_buildings`, `registry_building_names`, `registry_units`,
 *     `registry_code_hashes`, `registry_building_listing_counts` (máy thu là view của migration 173, cloud là bảng do sync chép) cùng
 *     `asset_nodes`, `areas`. Không đọc `buildings`, `units`, `registry_aliases`, `field_assertions`, `offer_building`: các bảng ấy
 *     không lên cloud. Mã nguồn chỉ có dạng HMAC-SHA256 có khoá (`DANH_BA_HMAC_KEY`, cùng khoá GUC mà view 173 ở máy thu băm);
 *   - thiếu một bảng chiếu hay thiếu khoá → 503 DIRECTORY_UNAVAILABLE.
 */
export const propertiesRoute = new Hono();

const LAM_TUOI_MS = 10 * 60 * 1000;
const TRAN_LIMIT = 100;

type Json = Record<string, unknown>;
type Dong = Record<string, unknown>;

const loi = (c: Context, status: 400 | 404 | 503, code: string, message: string, them: Json = {}) =>
  c.json({ error: { code, message, ...them } }, status);

/** Gập chữ để so tên: bỏ dấu, đ → d, hoa thường, mọi khoảng trắng. */
export function gapChu(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/\s+/g, "");
}

// ── Bộ nhớ đệm: chỉ những thứ rẻ để giữ và đắt để tính lại mỗi lần gọi ─────────────────────────────────────────────
/** Bảng /v1/properties đọc — vắng một bảng thì 503 (danh sách ở `contract/ban-chieu.ts`). */
export { BANG_PROPERTIES };

const coBang = new Map<string, number>();
const boXoa: (() => void)[] = [];

/** Đường khác dùng chung bộ nhớ của danh bạ (vd /v1/projects) đăng ký hàm xoá ở đây. */
export function dangKyXoaBoNho(f: () => void) {
  boXoa.push(f);
}

/** Xoá bộ nhớ đệm của danh bạ (test dùng sau khi cấy dữ liệu). */
export function xoaBoNhoProperty() {
  coBang.clear();
  for (const f of boXoa) f();
}

/** Chuẩn hoá như upper(btrim(x)) của Postgres (view 173): chỉ bỏ dấu cách hai đầu, không bỏ tab hay xuống dòng. */
const chuanHoaMa = (x: string) => x.replace(/^ +| +$/g, "").toUpperCase();

/** HMAC-SHA256 hex của mã đã chuẩn hoá bằng khoá `DANH_BA_HMAC_KEY`; null khi khoá vắng. */
export function hmacMa(x: string): string | null {
  const khoa = process.env.DANH_BA_HMAC_KEY;
  if (!khoa) return null;
  return createHmac("sha256", khoa).update(chuanHoaMa(x), "utf8").digest("hex");
}

/** Mọi bảng trong danh sách có mặt (theo search_path) và khoá HMAC có mặt; kết quả có mặt nhớ 10 phút. */
export async function banChieuCoMat(bang: readonly string[]): Promise<boolean> {
  if (!process.env.DANH_BA_HMAC_KEY) return false;
  const k = bang.join(",");
  const luc = coBang.get(k);
  if (luc !== undefined && Date.now() - luc < LAM_TUOI_MS) return true;
  const { rows } = await pool.query(
    `SELECT bool_and(to_regclass(t) IS NOT NULL) AS co FROM unnest($1::text[]) t`,
    [[...bang]],
  );
  const co = rows[0]?.co === true;
  if (co) coBang.set(k, Date.now());
  else coBang.delete(k);
  return co;
}

/** Số trần ngắn: mã dự án của nguồn có dạng này (vd «1501») trùng số căn, tên toà, chữ tìm hợp lệ — không soát với mã của nút. */
const SO_TRAN_NGAN = /^[0-9]{1,4}$/;

/**
 * Đầu vào trùng một mã nguồn còn sống (so sau khi chuẩn hoá) → true. `gtri` (toà, mã căn) chỉ so với mã của toà, trục, căn; `kemNut`
 * (ô dự án, chữ tìm dự án, projectId) so thêm với mã của nút dự án, phân khu (view 174, khoá `node:<id>`) — trừ số trần 1–4 chữ số,
 * vì mã dự án dạng ấy trùng số căn hay tên dự án hợp lệ (S4 vòng 2, ~4% số căn bốn chữ số).
 */
export async function laMaNguon(gtri: string[], kemNut: string[] = []): Promise<boolean> {
  const sach = (a: string[]) => [...new Set(a.map((g) => g.trim()).filter(Boolean))];
  const bamCua = (a: string[]) => a.map(hmacMa).filter((h): h is string => h !== null);
  const bam = bamCua(sach([...gtri, ...kemNut]));
  if (bam.length === 0) return false;
  const bamNut = bamCua(sach(kemNut).filter((g) => !SO_TRAN_NGAN.test(g)));
  const { rows } = await pool.query(
    `SELECT 1 FROM registry_code_hashes
      WHERE (code_hmac = ANY($1) AND object_key NOT LIKE 'node:%') OR (code_hmac = ANY($2) AND object_key LIKE 'node:%')
      LIMIT 1`,
    [bam, bamNut],
  );
  return rows.length > 0;
}

// ── Dựng phần tử ────────────────────────────────────────────────────────────────────────────────────────────────────
/** Phần tử toà cho một danh sách building_key active, giữ thứ tự đầu vào. */
async function phanTuToa(keys: string[]): Promise<Map<string, Json>> {
  const ra = new Map<string, Json>();
  if (keys.length === 0) return ra;
  const [toa, duAnQ, dem, tinQ] = await Promise.all([
    pool.query(
      `SELECT b.building_key, b.universal_property_id AS upi, b.building_name, b.catalog_tier, b.iso_region, n.area_ids
         FROM registry_buildings b
         JOIN asset_nodes n ON n.id = b.region_node_id
        WHERE b.building_key = ANY($1)`,
      [keys],
    ),
    // PB42: dự án theo luật «dự án gần toà nhất» (L11) — một chỗ viết ở lib/du-an-gan-nhat.ts.
    pool.query(SQL_DU_AN_GAN_NHAT, [keys]),
    pool.query(
      `SELECT building_key, count(*)::int AS n FROM registry_units WHERE status = 'active' AND building_key = ANY($1) GROUP BY 1`,
      [keys],
    ),
    pool.query(
      `SELECT building_key, active_listing_count AS n FROM registry_building_listing_counts WHERE building_key = ANY($1)`,
      [keys],
    ),
  ]);
  const demCua = new Map(dem.rows.map((r) => [String(r.building_key), Number(r.n)]));
  const duAnCua = new Map(duAnQ.rows.map((r) => [String(r.building_key), r]));
  const tin = new Map(tinQ.rows.map((r) => [String(r.building_key), Number(r.n)]));

  // DA83: các nút dưới những dự án ấy, một câu cho cả danh sách — luật tên phân khu cần thấy cụm và bí danh cùng dự án.
  const maDuAn = [...new Set(duAnQ.rows.flatMap((r) => (r.du_an_id == null ? [] : [String(r.du_an_id)])))];
  const nutCua = new Map<string, NutPhanKhu[]>(maDuAn.map((id) => [id, []]));
  if (maDuAn.length) {
    const { rows } = await pool.query<NutPhanKhu & { du_an_id: string }>(SQL_NUT_DUOI_DU_AN, [maDuAn]);
    for (const n of rows) nutCua.get(String(n.du_an_id))!.push(n);
  }

  // Phường: nút toà nằm trong đúng một phường thì lấy tên phường.
  const moiKhu = [...new Set(toa.rows.flatMap((r) => (Array.isArray(r.area_ids) ? (r.area_ids as string[]) : [])))];
  const tenPhuong = new Map<string, string>();
  if (moiKhu.length) {
    const { rows } = await pool.query(
      // Phường/xã: `submarket` trong dữ liệu thật (3.321 dòng, 16/12), `ward` ở dữ liệu thử cũ của PB6 — nhận cả hai.
      `SELECT id, name FROM areas WHERE id = ANY($1) AND region_type IN ('submarket', 'ward')`,
      [moiKhu],
    );
    for (const r of rows) tenPhuong.set(String(r.id), String(r.name));
  }

  for (const r of toa.rows) {
    const k = String(r.building_key);
    const buildingName = r.building_name == null ? null : String(r.building_name);
    // Dự án / phân khu theo ADR-0013 §2 và L11: dự án gần toà nhất → SubdivisionName, phân khu có tên riêng của dự án ấy → ComplexName.
    const g = duAnCua.get(k);
    const du_an = g?.du_an_id != null ? { id: Number(g.du_an_id), name: String(g.du_an_ten) } : null;
    const complexName = g?.du_an_id != null ? phanKhuCuaNut(g.nut_vung, nutCua.get(String(g.du_an_id))!) : null;
    const phuong = (Array.isArray(r.area_ids) ? (r.area_ids as string[]) : []).filter((a) => tenPhuong.has(a));
    ra.set(k, {
      universalPropertyId: String(r.upi),
      buildingKey: k,
      buildingName,
      complexName,
      subdivisionName: null as string | null,
      projectId: null as number | null,
      city: phuong.length === 1 ? tenPhuong.get(phuong[0])! : null,
      stateOrProvince: r.iso_region ? String(r.iso_region) : null,
      country: "VN",
      catalogTier: String(r.catalog_tier),
      unitCount: demCua.get(k) ?? 0,
      activeListingCount: tin.get(k) ?? 0,
      _nut: { du_an },
    });
  }
  for (const v of ra.values()) {
    const du_an = (v._nut as { du_an: { id: number; name: string } | null }).du_an;
    v.subdivisionName = du_an?.name ?? null;
    v.projectId = du_an?.id ?? null;
    delete v._nut;
  }
  // Thứ tự khoá đúng tệp hợp đồng.
  for (const [k, v] of ra) ra.set(k, Object.fromEntries(BUILDING_KEY_NAMES.map((n) => [n, v[n] ?? null])));
  return ra;
}

/** Thuộc tính một căn từ các cột của `registry_units` (view 173 đã chọn giá trị thắng theo luật của PB6). */
function thuocTinhCan(u: Dong): Json {
  const so = (key: string) => {
    const v = u[truongCua(key)];
    return v != null && Number.isFinite(Number(v)) ? Number(v) : null;
  };
  const livingArea = so("livingArea");
  const loai = u[truongCua("propertySubType")];
  return {
    livingArea,
    livingAreaUnits: livingArea === null ? null : "Square Meters",
    bedroomsTotal: so("bedroomsTotal"),
    bathroomsTotalInteger: so("bathroomsTotalInteger"),
    // Giá trị nội bộ không có dòng đổi → null: giá trị local không bao giờ ra API.
    propertySubType: typeof loai === "string" && loai in PROPERTY_SUB_TYPE ? PROPERTY_SUB_TYPE[loai] : null,
  };
}

function phanTuCan(u: Dong, toa: Json): Json {
  const tt = thuocTinhCan(u);
  const v: Json = { ...toa, unitKey: String(u.unit_key), unitFloorLocation: u.floor ? String(u.floor) : null, ...tt };
  return Object.fromEntries(UNIT_KEY_NAMES.map((n) => [n, v[n] ?? null]));
}

/** Toà theo UPI trong bản chiếu (chỉ toà active; toà gộp ngoài lát DN4 — OOS-3 → không có). */
async function toaTheoUpi(upi: string): Promise<string | null> {
  const { rows } = await pool.query(`SELECT building_key FROM registry_buildings WHERE universal_property_id = $1`, [upi]);
  return rows[0] ? String(rows[0].building_key) : null;
}

// ── Đường ───────────────────────────────────────────────────────────────────────────────────────────────────────────
propertiesRoute.use("*", async (c, next) => {
  if (!(await banChieuCoMat(BANG_PROPERTIES))) return loi(c, 503, "DIRECTORY_UNAVAILABLE", "danh bạ chưa lên cloud");
  await next();
});

/** Dự án theo id nút hoặc tên (gập chữ, gồm bí danh của nút). */
export async function duAnTheo(vao: string): Promise<{ id: number } | "mo-ho" | null> {
  if (/^[0-9]+$/.test(vao)) {
    const { rows } = await pool.query(`SELECT id FROM asset_nodes WHERE id = $1 AND node_type = 'project'`, [Number(vao)]);
    return rows[0] ? { id: Number(rows[0].id) } : null;
  }
  const { rows } = await pool.query(`SELECT id, name, aliases FROM asset_nodes WHERE node_type = 'project'`);
  const g = gapChu(vao);
  const khop = rows.filter((r) =>
    [String(r.name), ...((r.aliases as string[] | null) ?? [])].some((t) => gapChu(String(t)) === g),
  );
  if (khop.length > 1) return "mo-ho";
  return khop[0] ? { id: Number(khop[0].id) } : null;
}

/** building_key của một dự án trong bản chiếu: toà có dự án gần nhất là nó (PB42, L11) — toà của dự án con không thuộc dự án cha. */
export async function toaCuaDuAn(duAnId: number): Promise<string[]> {
  const { rows } = await pool.query(SQL_TOA_CUA_DU_AN, [duAnId]);
  return rows.map((r) => String(r.building_key));
}

/**
 * Id nút dự án của chính danh bạ thắng mã nguồn trùng chữ: mã dự án của nguồn có thể là một dãy số trùng id nút (view 174 đưa mã
 * dự án vào registry_code_hashes). Trả nút khi `vao` là id nút dự án có thật, không thì null — khi đó mới soát mã nguồn.
 */
async function idNutThang(vao: string): Promise<{ id: number } | null> {
  if (!/^[0-9]{1,18}$/.test(vao)) return null;
  const d = await duAnTheo(vao);
  return d && d !== "mo-ho" ? d : null;
}

propertiesRoute.get("/", async (c) => {
  const project = (c.req.query("project") ?? "").trim();
  if (!project) return loi(c, 400, "BAD_REQUEST", "Cần ?project=<id nút hoặc tên dự án>");
  const nut = await idNutThang(project);
  if (!nut && (await laMaNguon([], [project]))) {
    return loi(c, 400, "SOURCE_CODE_NOT_ACCEPTED", "Không nhận mã của nguồn — dùng id nút hoặc tên dự án");
  }
  const limit = Math.min(TRAN_LIMIT, Math.max(1, Number(c.req.query("limit") ?? 50) || 50));
  const offset = Math.max(0, Number(c.req.query("offset") ?? 0) || 0);
  const duAn = nut ?? (await duAnTheo(project));
  if (duAn === "mo-ho") return loi(c, 400, "AMBIGUOUS_PROJECT", "Tên dự án khớp nhiều dự án — dùng id nút");
  const keys = duAn ? await toaCuaDuAn(duAn.id) : [];
  const trang = keys.slice(offset, offset + limit);
  const pt = await phanTuToa(trang);
  return c.json({ data: trang.map((k) => pt.get(k)).filter(Boolean), meta: { total: keys.length, limit, offset } });
});

propertiesRoute.get("/lookup", async (c) => {
  const project = (c.req.query("project") ?? "").trim();
  const building = (c.req.query("building") ?? "").trim();
  const unitNumber = c.req.query("unitNumber") ?? "";
  if (!project || !building || !unitNumber.trim()) {
    return loi(c, 400, "BAD_REQUEST", "Cần đủ ?project=, ?building=, ?unitNumber=");
  }
  const nut = await idNutThang(project);
  if (await laMaNguon([building, unitNumber], nut ? [] : [project])) {
    return loi(c, 400, "SOURCE_CODE_NOT_ACCEPTED", "Không nhận mã của nguồn — dùng tên dự án, tên toà và mã căn");
  }
  const rong = () => c.json({ data: [], meta: { total: 0 } });
  const duAn = nut ?? (await duAnTheo(project));
  if (duAn === "mo-ho") return loi(c, 400, "AMBIGUOUS_PROJECT", "Tên dự án khớp nhiều dự án — dùng id nút");
  if (!duAn) return rong();
  const toaDuAn = await toaCuaDuAn(duAn.id);
  let toa: string[];
  if (/^bld_/.test(building)) toa = toaDuAn.filter((k) => k === building);
  else {
    const { rows } = await pool.query(
      `SELECT building_key, name FROM registry_building_names WHERE building_key = ANY($1)`,
      [toaDuAn],
    );
    const g = gapChu(building);
    toa = [...new Set(rows.filter((r) => gapChu(String(r.name)) === g).map((r) => String(r.building_key)))];
  }
  if (toa.length > 1) return loi(c, 400, "AMBIGUOUS_BUILDING", "Tên toà khớp nhiều toà trong dự án — dùng buildingKey");
  if (toa.length === 0) return rong();
  const { rows: can } = await pool.query(
    `SELECT DISTINCT u.unit_key, u.floor, u.living_area, u.bedrooms, u.bathrooms, u.property_type
       FROM registry_units u JOIN registry_code_hashes h ON h.object_key = u.unit_key
      WHERE u.building_key = $1 AND u.status = 'active' AND h.unit_code_hmac = $2`,
    [toa[0], hmacMa(unitNumber.trim())],
  );
  if (can.length > 1) return loi(c, 400, "AMBIGUOUS_UNIT", "Mã căn khớp nhiều căn trong toà");
  if (can.length === 0) return rong();
  const pt = (await phanTuToa(toa)).get(toa[0]);
  if (!pt) return rong();
  return c.json({ data: [{ ...phanTuCan(can[0], pt), unitNumber }], meta: { total: 1 } });
});

propertiesRoute.get("/:upi", async (c) => {
  const upi = c.req.param("upi");
  const b = await toaTheoUpi(upi);
  if (!b) return loi(c, 404, "NOT_FOUND", "Không có toà này");
  const pt = (await phanTuToa([b])).get(b);
  if (!pt) return loi(c, 404, "NOT_FOUND", "Không có toà này");
  return c.json({ data: pt });
});

propertiesRoute.get("/:upi/units/:unitKey", async (c) => {
  const upi = c.req.param("upi");
  const unitKey = c.req.param("unitKey");
  const b = await toaTheoUpi(upi);
  if (!b) return loi(c, 404, "NOT_FOUND", "Không có toà này");
  const { rows } = await pool.query(
    `SELECT unit_key, building_key, floor, status, merged_into, living_area, bedrooms, bathrooms, property_type
       FROM registry_units WHERE unit_key = $1`,
    [unitKey],
  );
  const u = rows[0];
  if (!u || String(u.building_key) !== b) return loi(c, 404, "NOT_FOUND", "Không có căn này");
  if (u.status === "merged") return loi(c, 404, "MERGED", "Căn đã gộp vào bản ghi khác", { mergedInto: u.merged_into });
  if (u.status !== "active") return loi(c, 404, "NOT_FOUND", "Không có căn này");
  const pt = (await phanTuToa([b])).get(b);
  if (!pt) return loi(c, 404, "NOT_FOUND", "Không có căn này");
  return c.json({ data: phanTuCan(u, pt) });
});
