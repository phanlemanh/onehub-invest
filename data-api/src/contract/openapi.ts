/**
 * Tài liệu `/openapi.json` của data-api (PB27) — nguồn DUY NHẤT của bản mô tả; `app.ts` chỉ gọi `taoTaiLieuOpenapi`.
 * Trang Tra cứu API (PB29) sinh từ tệp này, nên nó phải đủ: địa chỉ máy chủ, mọi tham số, cách gắn khoá, các lỗi chung.
 * Chỉ mô tả — không đổi hành vi xác thực, lớp hay hạn mức (middleware là nguồn sự thật của hành vi).
 */
import { KIND } from "../routes/listings.js";
import { schemaListing } from "./listing.js";
import { BUILDING_KEYS, LOOKUP_EXTRA_KEYS, UNIT_KEYS, schemaTu } from "./property.js";
import { PROJECT_KEYS } from "./project.js";
import { ACCOUNT_ROUTES, DATA_LAYERS, chuanHoaDuong, lopCuaPathOpenapi } from "./route-layers.js";

export const API_VERSION = "0.3.0";

type Env = Record<string, string | undefined>;
type Server = { url: string };

/**
 * `servers` của tài liệu theo môi trường (Hỏi-1 — Mạnh duyệt Cổng Phạm vi 12/12):
 * - `PUBLIC_URL` hợp lệ (https, không tài khoản/mật khẩu, không `?`/`#`) → đúng chuỗi ấy, cắt khoảng trắng, bỏ gạch chéo cuối.
 * - Trống hoặc xấu: `NODE_ENV` development/test → `http://localhost:<PORT>` (PORT vắng → 3001); môi trường khác → `undefined`
 *   (bỏ hẳn khoá `servers`: OpenAPI hiểu là cùng địa chỉ với tài liệu, bản chạy thật không bao giờ in localhost).
 */
export function serversTu(env: Env): Server[] | undefined {
  const tho = (env.PUBLIC_URL ?? "").trim();
  if (tho) {
    let u: URL | undefined;
    try {
      u = new URL(tho);
    } catch {
      u = undefined;
    }
    const hopLe = u && u.protocol === "https:" && u.hostname && !u.username && !u.password && !u.search && !u.hash
      && !tho.includes("?") && !tho.includes("#");
    if (hopLe) return [{ url: tho.replace(/\/+$/, "") }];
  }
  if (env.NODE_ENV === "development" || env.NODE_ENV === "test") return [{ url: `http://localhost:${env.PORT ?? 3001}` }];
  return undefined;
}

type ThamSo = { name: string; in: "query" | "path"; required?: boolean; description: string; schema: Record<string, unknown> };

const chuoi = { type: "string" };
const soNguyen = (them: Record<string, unknown> = {}) => ({ type: "integer", minimum: 0, ...them });
const LIMIT = (tran: number): ThamSo => ({ name: "limit", in: "query", description: `Page size (default 50; values above ${tran} are capped at ${tran})`, schema: soNguyen({ default: 50 }) });
const OFFSET: ThamSo = { name: "offset", in: "query", description: "Number of items to skip (default 0)", schema: soNguyen({ default: 0 }) };

/** Tham số truy vấn của từng path — khớp từng chữ với `c.req.query(…)` của handler (test PB27-AC-3 quét mã route). */
export const THAM_SO_TRUY_VAN: Readonly<Record<string, readonly ThamSo[]>> = {
  "/v1/markets": [
    { name: "country", in: "query", description: "ISO country code (default vn)", schema: { type: "string", default: "vn" } },
    LIMIT(200),
  ],
  "/v1/listings": [
    { name: "kind", in: "query", description: "Listing kind; omit for all kinds", schema: { type: "string", enum: [...KIND] } },
    { name: "market", in: "query", description: "Market id: listings in the market and its submarkets", schema: chuoi },
    { name: "area", in: "query", description: "Area id (wins over market): listings in the area and its children", schema: chuoi },
    { name: "bedroomsTotal", in: "query", description: "Exact number of bedrooms", schema: soNguyen() },
    { name: "minBelowMedianPct", in: "query", description: "Only listings priced at least this many percent below the median of their group", schema: { type: "number" } },
    { name: "project", in: "query", description: "Project node id (digits only)", schema: { type: "string", pattern: "^[0-9]{1,18}$" } },
    LIMIT(200),
    OFFSET,
  ],
  "/v1/price-stats": [
    { name: "area", in: "query", description: "Area id; one of area or market is required", schema: chuoi },
    { name: "market", in: "query", description: "Market id (all child areas); one of area or market is required", schema: chuoi },
  ],
  "/v1/properties": [
    { name: "project", in: "query", required: true, description: "Project node id or project name", schema: chuoi },
    LIMIT(200),
    OFFSET,
  ],
  "/v1/properties/lookup": [
    { name: "project", in: "query", required: true, description: "Project name or node id the caller already knows", schema: chuoi },
    { name: "building", in: "query", required: true, description: "Building name", schema: chuoi },
    { name: "unitNumber", in: "query", required: true, description: "Unit number", schema: chuoi },
  ],
  "/v1/projects": [
    { name: "q", in: "query", description: "Project name or alias to search (accents and case ignored, substring match; former names of a renamed project match too)", schema: chuoi },
    { name: "stateOrProvince", in: "query", description: "Only projects of one province: ISO 3166-2 code, e.g. VN-HN", schema: { type: "string", pattern: "^VN-[A-Z0-9]{2,3}$" } },
    { name: "updatedSince", in: "query", description: "Only projects changed AFTER this time, whatever their status (active, merged, retired), oldest change first. To keep a copy in sync, send the meta.asOf you stored from your previous call, never your own clock. Do not combine it with q or stateOrProvince when keeping a copy: a project that changes name or province leaves the filter and you would miss it. ISO 8601 with a time zone, e.g. 2026-12-21T03:00:00Z; write the plus sign of +07:00 as %2B. Without it the list holds active projects only, by name", schema: { type: "string", format: "date-time" } },
    LIMIT(100),
    OFFSET,
  ],
};

const MO_TA_DUONG_DAN: Record<string, string> = {
  id: "Market id",
  listingKey: "Opaque listing key",
  universalPropertyId: "UniversalPropertyId of the building",
  unitKey: "Opaque unit key",
  projectId: "Project node id (projectId of GET /v1/projects)",
};

/** Tham số đường dẫn sinh từ khuôn path (`{x}` → in: path, required). */
export function thamSoDuongDan(path: string): ThamSo[] {
  return [...path.matchAll(/\{([^}]+)\}/g)].map(([, ten]) => ({
    name: ten, in: "path", required: true, description: MO_TA_DUONG_DAN[ten] ?? ten, schema: chuoi,
  }));
}

const LOI_CHUNG = {
  401: { $ref: "#/components/responses/Unauthorized" },
  403: { $ref: "#/components/responses/LayerNotGranted" },
  429: { $ref: "#/components/responses/RateLimited" },
};

type Op = { summary: string; responses: Record<string | number, unknown>; parameters?: ThamSo[]; security?: unknown[] };

/** Path OpenAPI (method GET) là đường tài khoản của `ACCOUNT_ROUTES` (PB28) — so theo khuôn đường, không theo tên tham số. */
const laDuongTaiKhoan = (path: string) =>
  [...ACCOUNT_ROUTES].some((k) => {
    const [m, p] = k.split(" ");
    return (m === "GET" || m === "ALL") && chuanHoaDuong(p) === chuanHoaDuong(path);
  });

/**
 * Gắn lớp (PB12), tham số và lỗi chung (PB27) vào từng path. Đường lớp `none` không đòi khoá — TRỪ đường tài khoản (PB28,
 * `ACCOUNT_ROUTES`): nó không mang dữ liệu nhưng kể về chính khoá đang gọi, nên giữ yêu cầu khoá toàn cục và khai 401; không
 * khai 403 (không lớp nào để thiếu) và 429 (không trừ lượt).
 */
function hoanThien(paths: Record<string, { get: Op }>) {
  return Object.fromEntries(Object.entries(paths).map(([p, v]) => {
    const lop = lopCuaPathOpenapi(p);
    const thamSo = [...thamSoDuongDan(p), ...(THAM_SO_TRUY_VAN[p] ?? [])];
    const get: Op = { ...v.get };
    if (thamSo.length) get.parameters = thamSo;
    if (laDuongTaiKhoan(p)) get.responses = { ...get.responses, 401: LOI_CHUNG[401] };
    else if (lop === "none") get.security = [];
    else get.responses = { ...get.responses, ...LOI_CHUNG };
    return [p, { get, "x-data-layer": lop }];
  }));
}

const SCHEMA_LOI = {
  type: "object",
  required: ["error"],
  properties: {
    error: {
      type: "object",
      required: ["code", "message"],
      properties: { code: { type: "string" }, message: { type: "string" } },
    },
  },
};
/** `meta` của danh sách dự án (PB41). */
const SCHEMA_META_DU_AN = {
  type: "object",
  required: ["total", "limit", "offset", "asOf"],
  properties: {
    total: { type: "integer", minimum: 0, description: "Projects matching the filters, all pages together" },
    limit: { type: "integer", minimum: 1, description: "Page size used" },
    offset: { type: "integer", minimum: 0, description: "Items skipped" },
    asOf: { type: "string", format: "date-time", description: "Time of the latest change in the project list being served. Store it and send it as updatedSince next time. If it changes between two pages, the list was refreshed: start again from the first page" },
  },
};
const thanLoi = { "application/json": { schema: { $ref: "#/components/schemas/Error" } } };

const soHoacNull = (mo: string) => ({ type: ["integer", "null"], minimum: 0, description: mo });
/** Thân `/v1/me` (PB28, PB31) — đúng 12 đường lá, khớp `routes/me.ts` (test v1-me.test.ts ca PB28-AC-5, PB28-AC-7). */
const SCHEMA_ME = {
  type: "object",
  required: ["data"],
  properties: {
    data: {
      type: "object",
      required: ["environment", "layers", "quota", "usage", "key"],
      properties: {
        environment: {
          type: "string",
          enum: ["test", "live"],
          description: "test = this is a test key (vnre_test_…) on the sandbox deployment, which serves sample data only; live = a live key on live data",
        },
        layers: {
          type: "array",
          items: { type: "string", enum: ["L0", "L1", "L2", "L3"] },
          description: "Data layers in your active agreement (empty when there is none)",
        },
        quota: {
          type: "object",
          required: ["dailyCalls", "dailyContactListings"],
          properties: {
            dailyCalls: soHoacNull("Requests allowed per day for your account, all keys together; null when the key has no active agreement (layers is then empty and data requests are refused); every agreement sets both caps"),
            dailyContactListings: soHoacNull("Listings with seller contact allowed per day; null when the key has no active agreement (layers is then empty and data requests are refused); every agreement sets both caps"),
          },
        },
        usage: {
          type: "object",
          required: ["day", "timeZone", "calls", "contactListings", "callsRemaining", "contactListingsRemaining", "resetsAt"],
          properties: {
            day: { type: "string", format: "date", description: "Today in Vietnam time" },
            timeZone: { type: "string", const: "Asia/Ho_Chi_Minh" },
            calls: { type: "integer", minimum: 0, description: "Requests counted today, all your keys together. A request counts once it has passed every check (a valid key, an active agreement, for a route that carries a data layer, that layer in your agreement, and calls still below dailyCalls), whatever its result after that, 404 and 410 included, also for unknown or retired paths. Not counted: any request refused before or at the quota check (for example every request made with no active agreement, a 429 DAILY_QUOTA_EXCEEDED once the cap is reached, or a 503 USAGE_UNAVAILABLE when usage cannot be counted), this endpoint, and the endpoints that never read a key (/health, /openapi.json, /docs)." },
            contactListings: { type: "integer", minimum: 0, description: "Listings with seller contact served today" },
            callsRemaining: soHoacNull("dailyCalls minus calls, never below 0; null when the key has no active agreement"),
            contactListingsRemaining: soHoacNull("dailyContactListings minus contactListings, never below 0; null when the key has no active agreement"),
            resetsAt: { type: "string", format: "date-time", description: "Next midnight, Vietnam time (UTC timestamp)" },
          },
        },
        key: {
          type: "object",
          required: ["expiresAt"],
          properties: { expiresAt: { type: ["string", "null"], format: "date-time", description: "When this key expires; null = no expiry" } },
        },
      },
    },
  },
};

/** Dựng trọn tài liệu OpenAPI 3.1 cho môi trường `env` (app gọi với `process.env` lúc phục vụ, không lúc nạp module). */
export function taoTaiLieuOpenapi(env: Env): Record<string, unknown> {
  const servers = serversTu(env);
  return {
    openapi: "3.1.0",
    info: {
      title: "VNRE Data API",
      description: "Real estate data API for Vietnam",
      version: API_VERSION,
      license: { name: "MIT", identifier: "MIT" },
    },
    ...(servers ? { servers } : {}),
    security: [{ bearerAuth: [] }, { apiKeyAuth: [] }],
    "x-data-layers": DATA_LAYERS,
    paths: hoanThien({
      "/health": { get: { summary: "Health check", responses: { 200: { description: "OK" } } } },
      "/v1/markets": { get: { summary: "List markets (id, name, countryCode, listingCount), most listings first", responses: { 200: { description: "Market list" } } } },
      "/v1/markets/{id}": { get: { summary: "One market (id, name, countryCode, listingCount)", responses: { 200: { description: "Market" }, 404: { description: "Not found" } } } },
      "/v1/markets/{id}/submarkets": { get: { summary: "Submarkets of a market (id, name, listingCount), by name", responses: { 200: { description: "Submarket list" } } } },
      "/v1/listings": { get: { summary: "Listings (RESO Property resource)", responses: { 200: { description: "Listing list", content: { "application/json": { schema: { type: "object", properties: { data: { type: "array", items: { $ref: "#/components/schemas/Listing" } } } } } } }, 503: { description: "HIDDEN_SOURCES_NOT_CONFIGURED — hidden-source list unusable, listings closed" } } } },
      "/v1/listings/{listingKey}": { get: { summary: "One listing by listingKey", responses: { 200: { description: "Listing", content: { "application/json": { schema: { type: "object", properties: { data: { $ref: "#/components/schemas/Listing" } } } } } }, 404: { description: "Not found" }, 503: { description: "HIDDEN_SOURCES_NOT_CONFIGURED — hidden-source list unusable, listings closed" } } } },
      "/v1/price-stats": { get: { summary: "Price statistics by area (?area= or ?market=)", responses: { 200: { description: "Stats" } } } },
      "/v1/coverage": { get: { summary: "Data coverage", responses: { 200: { description: "Coverage" } } } },
      "/v1/properties": { get: { summary: "Property (danh bạ nhà): buildings of a project — ?project=<node id | project name>; units are never listed", responses: { 200: { description: "Building list" } } } },
      "/v1/properties/lookup": { get: { summary: "Property: look up ONE unit by ?project=&building=&unitNumber= the caller already knows", responses: { 200: { description: "Zero or one unit" } } } },
      "/v1/properties/{universalPropertyId}": { get: { summary: "Property: one building by UniversalPropertyId", responses: { 200: { description: "Building" } } } },
      "/v1/properties/{universalPropertyId}/units/{unitKey}": { get: { summary: "Property: one unit by its opaque unitKey", responses: { 200: { description: "Unit" } } } },
      "/v1/projects": { get: { summary: "Projects (danh bạ dự án): search by name — ?q=, by province — ?stateOrProvince=, or only what changed — ?updatedSince=; buildingCount equals meta.total of /v1/properties?project=<projectId>, a few hours apart at most", responses: { 200: { description: "Project list", content: { "application/json": { schema: { type: "object", required: ["data", "meta"], properties: { data: { type: "array", items: { $ref: "#/components/schemas/Project" } }, meta: { $ref: "#/components/schemas/ProjectListMeta" } } } } } }, 400: { description: "BAD_REQUEST — stateOrProvince or updatedSince has the wrong format; SOURCE_CODE_NOT_ACCEPTED — q is a code of a data source", content: thanLoi }, 503: { description: "DIRECTORY_UNAVAILABLE — the project directory is not loaded on this deployment; keep your copy, do not treat it as an empty list", content: thanLoi } } } },
      "/v1/projects/{projectId}": { get: { summary: "One project by projectId. A projectId once returned stays resolvable: 200 while active, 404 MERGED or RETIRED afterwards; profile fields are null when not published", responses: { 200: { description: "Project", content: { "application/json": { schema: { type: "object", properties: { data: { $ref: "#/components/schemas/Project" } } } } } }, 400: { description: "SOURCE_CODE_NOT_ACCEPTED — the id is a code of a data source", content: thanLoi }, 404: { description: "NOT_FOUND — never published; MERGED — merged into another project, error.mergedInto is the projectId to use instead; RETIRED — no longer in the directory, with no replacement", content: thanLoi }, 503: { description: "DIRECTORY_UNAVAILABLE — the project directory is not loaded on this deployment", content: thanLoi } } } },
      "/v1/me": {
        get: {
          summary: "Your API key: data layers, daily caps, usage today across all your keys, and key expiry. Does not count against your daily quota",
          responses: {
            200: { description: "Account status of the calling key", content: { "application/json": { schema: { $ref: "#/components/schemas/Me" } } } },
            503: { description: "USAGE_UNAVAILABLE — usage counter is unavailable", content: thanLoi },
          },
        },
      },
    }),
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          description:
            "Authorization: Bearer <API key>. Live keys (vnre_live_…) work only on the live deployment; test keys (vnre_test_…) work only on the sandbox deployment, which serves sample data.",
        },
        apiKeyAuth: { type: "apiKey", in: "header", name: "X-API-Key", description: "The same API key in the X-API-Key header (live vnre_live_… or test vnre_test_…)" },
      },
      responses: {
        Unauthorized: {
          description:
            "UNAUTHORIZED — invalid or missing API key; KEY_ENVIRONMENT_MISMATCH — a test key (vnre_test_…) sent to the live deployment, or a live key sent to the sandbox",
          content: thanLoi,
        },
        DatasetMismatch: {
          description:
            "503 DATASET_MISMATCH — the deployment and its database do not match (a sandbox not on the sample database, or a live deployment pointed at it); no data is served",
          content: thanLoi,
        },
        LayerNotGranted: { description: "LAYER_NOT_GRANTED — the key's agreement does not include this data layer", content: thanLoi },
        RateLimited: {
          description: "Daily request quota reached; retry after the given number of seconds",
          headers: {
            "Retry-After": { description: "Seconds until the quota resets (midnight, Vietnam time)", schema: { type: "integer" } },
            "X-RateLimit-Limit": { description: "Requests allowed per day for this customer", schema: { type: "integer" } },
            "X-RateLimit-Remaining": { description: "Requests left today", schema: { type: "integer" } },
          },
          content: thanLoi,
        },
      },
      schemas: {
        Error: SCHEMA_LOI,
        Me: SCHEMA_ME,
        // Sinh từ data-api/src/contract/property.ts — nguồn duy nhất của khoá phần tử Property.
        PropertyBuilding: schemaTu(BUILDING_KEYS),
        // Sinh từ data-api/src/contract/project.ts — nguồn duy nhất của khoá phần tử dự án (DN4).
        Project: schemaTu(PROJECT_KEYS),
        ProjectListMeta: SCHEMA_META_DU_AN,
        PropertyUnit: schemaTu([...BUILDING_KEYS, ...UNIT_KEYS]),
        PropertyUnitLookup: schemaTu([...BUILDING_KEYS, ...UNIT_KEYS, ...LOOKUP_EXTRA_KEYS]),
        // Sinh từ data-api/src/contract/listing.ts — nguồn duy nhất của khoá phần tử Listing.
        Listing: schemaListing(),
      },
    },
  };
}
