/**
 * PB27 (openapi-servers-dia-chi-cong-khai) — `/openapi.json` đủ để sinh trang Tra cứu API.
 *
 * Test THUẦN, không DB: `/openapi.json` được `auth` cho qua trước mọi tra khoá, các middleware sau không chạm pool khi không có
 * khoá. DATABASE_URL đặt về một địa chỉ không ai nghe chỉ để `src/db/client.ts` nạp được; không câu truy vấn nào chạy.
 *   cd data-api && node --import tsx --test test/openapi-tai-lieu.test.ts
 * Mỗi phép kiểm là một hàm trả danh sách lệch có thông điệp ghim «PB27 …»; mỗi hàm có cặp hai chiều trên cùng bản tài liệu:
 * bản thật → rỗng, bản chép bị phá một chỗ → đúng thông điệp.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { Validator } from "@seriousme/openapi-schema-validator";

process.env.DATABASE_URL = "postgres://127.0.0.1:1/pb27_khong_dung";
delete process.env.DATA_API_KEYS;
delete process.env.DATA_API_AUTH;
delete process.env.PUBLIC_URL;
delete process.env.VERCEL;
process.env.NODE_ENV = "test";

const { serversTu, taoTaiLieuOpenapi } = await import("../src/contract/openapi.js");
const { KIND } = await import("../src/routes/listings.js");
const { chuanHoaDuong } = await import("../src/contract/route-layers.js");
const { PROJECT_KEYS } = await import("../src/contract/project.js");
const { default: app } = await import("../src/app.js");

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
type Doc = any;
const chep = (d: Doc): Doc => JSON.parse(JSON.stringify(d));

/** Gọi app thật với môi trường đặt trước (handler đọc process.env lúc phục vụ). */
async function docQuaApp(env: Record<string, string | undefined>): Promise<Doc> {
  const cu: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(env)) {
    cu[k] = process.env[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  try {
    const res = await app.request("/openapi.json");
    assert.equal(res.status, 200, "PB27 /openapi.json không trả 200");
    return await res.json();
  } finally {
    for (const [k, v] of Object.entries(cu)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

// ── AC-1, AC-2: servers ─────────────────────────────────────────────────────────────────────────────────────────────
function kiemServers(doc: Doc, publicUrl: string, mong: string): string[] {
  const s = doc.servers;
  if (!Array.isArray(s) || s.length !== 1) return [`PB27 servers lệch PUBLIC_URL=${publicUrl}: ${JSON.stringify(s)} ≠ [${mong}]`];
  if (s[0].url !== mong) return [`PB27 servers lệch PUBLIC_URL=${publicUrl}: ${s[0].url} ≠ ${mong}`];
  if (String(s[0].url).includes("localhost")) return [`PB27 servers in localhost: PUBLIC_URL=${publicUrl}`];
  return [];
}
/** Bản chạy thật (production hay NODE_ENV vắng) với PUBLIC_URL trống/xấu: không được có khoá servers. */
function kiemKhongServers(doc: Doc, nhan: string, publicUrl: string | undefined): string[] {
  return "servers" in doc ? [`PB27 bản chạy thật in servers: ${nhan} PUBLIC_URL=${publicUrl ?? "(vắng)"}`] : [];
}
function kiemLocalhost(doc: Doc, nhan: string, publicUrl: string | undefined, mong: string): string[] {
  const u = doc.servers?.[0]?.url;
  return doc.servers?.length === 1 && u === mong ? [] : [`PB27 dev/test không in localhost: ${nhan} PUBLIC_URL=${publicUrl ?? "(vắng)"}: ${u} ≠ ${mong}`];
}
/** Bản app thật phục vụ phải đúng bản dựng từ môi trường lúc gọi. */
function kiemAppTruyenEnv(docApp: Doc, env: Record<string, string | undefined>): string[] {
  return JSON.stringify(docApp) === JSON.stringify(taoTaiLieuOpenapi(env)) ? [] : ["PB27 app không truyền env"];
}

const MA_TRAN_AC1: Array<[string, string]> = [
  ["https://vnre.io", "https://vnre.io"],
  ["https://vnre.io/", "https://vnre.io"],
  ["https://vnre.io///", "https://vnre.io"],
  ["  https://vnre.io  ", "https://vnre.io"],
  ["https://vnre.io/api/", "https://vnre.io/api"],
];

test("PB27-AC-1 servers đọc PUBLIC_URL", async () => {
  const lech: string[] = [];
  let so = 0;
  for (const [v, mong] of MA_TRAN_AC1) {
    const s = serversTu({ PUBLIC_URL: v, NODE_ENV: "production" });
    lech.push(...kiemServers({ servers: s }, v, mong));
    so++;
  }
  assert.equal(so, 5, "PB27 số ô AC-1 đổi");
  // Ô qua app thật: handler đọc process.env lúc phục vụ.
  const env = { PUBLIC_URL: "https://vnre.io", NODE_ENV: "production" };
  const docApp = await docQuaApp(env);
  lech.push(...kiemServers(docApp, env.PUBLIC_URL, "https://vnre.io"), ...kiemAppTruyenEnv(docApp, env));
  assert.deepEqual(lech, []);
  // Chiều đỏ: mã quay lại dựng cứng localhost.
  assert.deepEqual(kiemServers({ servers: [{ url: "http://localhost:3001" }] }, "https://vnre.io", "https://vnre.io"),
    ["PB27 servers lệch PUBLIC_URL=https://vnre.io: http://localhost:3001 ≠ https://vnre.io"]);
});

const XAU = ["http://vnre.io", "ftp://vnre.io", "vnre.io", "https://u:p@vnre.io", "https://vnre.io/?a=1", "https://vnre.io/#x", "https://"];
const GIA_TRI_AC2: Array<string | undefined> = ["", undefined, ...XAU];
const MOI_TRUONG: Array<{ nhan: string; env: Record<string, string | undefined>; mong?: string }> = [
  { nhan: "development", env: { NODE_ENV: "development" }, mong: "http://localhost:3001" },
  { nhan: "test", env: { NODE_ENV: "test", PORT: "4123" }, mong: "http://localhost:4123" },
  { nhan: "production", env: { NODE_ENV: "production" } },
  { nhan: "NODE_ENV vắng", env: {} },
];

test("PB27-AC-2 PUBLIC_URL trống hay xấu", async () => {
  const lech: string[] = [];
  let so = 0;
  for (const mt of MOI_TRUONG) {
    for (const v of GIA_TRI_AC2) {
      const env = { ...mt.env, ...(v === undefined ? {} : { PUBLIC_URL: v }) };
      const doc = taoTaiLieuOpenapi(env);
      lech.push(...(mt.mong ? kiemLocalhost(doc, mt.nhan, v, mt.mong) : kiemKhongServers(doc, mt.nhan, v)));
      so++;
    }
  }
  assert.equal(so, 36, "PB27 số ô AC-2 đổi");
  const env = { PUBLIC_URL: "", NODE_ENV: "production" };
  const docApp = await docQuaApp(env);
  lech.push(...kiemKhongServers(docApp, "production (app)", ""), ...kiemAppTruyenEnv(docApp, env));
  assert.deepEqual(lech, []);
  // Chiều đỏ: bản chạy thật in localhost; app dựng tài liệu từ môi trường rỗng.
  assert.deepEqual(kiemKhongServers({ servers: [{ url: "http://localhost:3001" }] }, "production", ""),
    ["PB27 bản chạy thật in servers: production PUBLIC_URL="]);
  assert.deepEqual(kiemAppTruyenEnv(taoTaiLieuOpenapi({}), { PUBLIC_URL: "https://vnre.io", NODE_ENV: "production" }),
    ["PB27 app không truyền env"]);
});

// ── AC-3: tham số truy vấn ──────────────────────────────────────────────────────────────────────────────────────────
const MA_TRAN_AC3: Record<string, string[]> = {
  "/v1/markets": ["country", "limit"],
  "/v1/listings": ["kind", "market", "area", "bedroomsTotal", "minBelowMedianPct", "project", "limit", "offset"],
  "/v1/price-stats": ["area", "market"],
  "/v1/properties": ["project", "limit", "offset"],
  "/v1/properties/lookup": ["project", "building", "unitNumber"],
  "/v1/projects": ["q", "stateOrProvince", "updatedSince", "limit", "offset"],
};

function kiemThamSoTruyVan(doc: Doc): string[] {
  const lech: string[] = [];
  for (const [p, item] of Object.entries<any>(doc.paths)) {
    const q = (item.get.parameters ?? []).filter((x: any) => x.in === "query");
    const mong = MA_TRAN_AC3[p] ?? [];
    for (const ten of mong) {
      const khop = q.filter((x: any) => x.name === ten);
      if (khop.length !== 1 || typeof khop[0].schema !== "object") lech.push(`PB27 thiếu tham số truy vấn: ${p} ${ten}`);
    }
    for (const x of q) if (!mong.includes(x.name)) lech.push(`PB27 tham số truy vấn thừa: ${p} ${x.name}`);
  }
  const kind = doc.paths["/v1/listings"]?.get.parameters?.find((x: any) => x.name === "kind");
  if (JSON.stringify(kind?.schema?.enum) !== JSON.stringify([...KIND])) lech.push("PB27 kind enum lệch KIND");
  for (const x of doc.paths["/v1/properties/lookup"]?.get.parameters ?? []) {
    if (x.required !== true) lech.push(`PB27 lookup tham số không bắt buộc: ${x.name}`);
  }
  return lech;
}

type Quet = { doc: Map<string, Set<string>>; ngoai: Array<{ duong: string; ten: string }>; loi: string[] };
const MAU_DOC = /\.req\.(query|queries)\(\s*(["'`])([^"'`]+)\2\s*\)/g;
const MAU_RONG = /\.req\.(query|queries)\(\s*\)/;
const MAU_DONG = /\.req\.(query|queries)\(\s*[^"'`)\s]/;

/** Quét mọi tệp route: ghép lời đọc tham số theo từng handler (tiền tố mount trong app.ts + đường con của handler). */
function quetRoute(nguonApp: string, tep: Record<string, string>, duongDoc: string[]): Quet {
  const tepCuaTen = new Map<string, string>();
  for (const m of nguonApp.matchAll(/import\s*\{([^}]*)\}\s*from\s*"\.\/routes\/([\w-]+)\.js"/g)) {
    for (const ten of m[1].split(",").map((s) => s.trim()).filter(Boolean)) tepCuaTen.set(ten, `${m[2]}.ts`);
  }
  const tienTo = new Map<string, string>();
  for (const m of nguonApp.matchAll(/app\.route\(\s*"([^"]+)"\s*,\s*(\w+)/g)) {
    const f = tepCuaTen.get(m[2]);
    if (f) tienTo.set(f, m[1]);
  }
  const docChuan = new Map(duongDoc.map((p) => [chuanHoaDuong(p), p]));
  const kq: Quet = { doc: new Map(), ngoai: [], loi: [] };
  for (const [f, nguon] of Object.entries(tep)) {
    if (MAU_RONG.test(nguon)) kq.loi.push(`PB27 route đọc cả đối tượng tham số: ${f}`);
    if (MAU_DONG.test(nguon)) kq.loi.push(`PB27 route đọc tham số bằng tên động: ${f}`);
    const bien = [...nguon.matchAll(/(?:const|let)\s+(\w+)\s*=\s*new Hono\(/g)].map((m) => m[1]);
    if (!bien.length) continue;
    const goc = tienTo.get(f);
    if (goc === undefined) {
      kq.loi.push(`PB27 tệp route không mount: ${f}`);
      continue;
    }
    const dk = new RegExp(`\\b(?:${bien.join("|")})\\.(get|all|post|put|delete|patch)\\(\\s*(["'\`])([^"'\`]*)\\2`, "g");
    const dangKy = [...nguon.matchAll(dk)];
    const truoc = dangKy.length ? nguon.slice(0, dangKy[0].index) : nguon;
    if ([...truoc.matchAll(MAU_DOC)].length) kq.loi.push(`PB27 đọc tham số ngoài handler: ${f}`);
    dangKy.forEach((m, i) => {
      const than = nguon.slice(m.index!, i + 1 < dangKy.length ? dangKy[i + 1].index : nguon.length);
      const con = m[3] === "/" ? "" : m[3];
      const duong = `${m[1].toUpperCase()} ${goc}${con}`;
      const ten = [...than.matchAll(MAU_DOC)].map((x) => x[3]);
      const p = m[1] === "get" ? docChuan.get(chuanHoaDuong(`${goc}${con}`)) : undefined;
      if (p) {
        const s = kq.doc.get(p) ?? new Set<string>();
        ten.forEach((t) => s.add(t));
        kq.doc.set(p, s);
      } else ten.forEach((t) => kq.ngoai.push({ duong, ten: t }));
    });
  }
  return kq;
}
function kiemQuet(doc: Doc, q: Quet): string[] {
  const lech = [...q.loi];
  for (const { duong, ten } of q.ngoai) lech.push(`PB27 route đọc tham số không khai: ${duong} ${ten}`);
  for (const [p, ten] of q.doc) {
    const khai = new Set((doc.paths[p].get.parameters ?? []).filter((x: any) => x.in === "query").map((x: any) => x.name));
    for (const t of ten) if (!khai.has(t)) lech.push(`PB27 route đọc tham số không khai: GET ${p} ${t}`);
    const mong = new Set(MA_TRAN_AC3[p] ?? []);
    for (const t of ten) if (!mong.has(t)) lech.push(`PB27 ma trận AC-3 thiếu: ${p} ${t}`);
    for (const t of mong) if (!ten.has(t)) lech.push(`PB27 ma trận AC-3 thừa: ${p} ${t}`);
  }
  return lech;
}
function docNguonRoute(): Record<string, string> {
  const d = path.join(GOC, "src/routes");
  return Object.fromEntries(readdirSync(d).filter((f) => f.endsWith(".ts")).map((f) => [f, readFileSync(path.join(d, f), "utf8")]));
}

test("PB27-AC-3 tham số truy vấn", async () => {
  const doc = await docQuaApp({});
  let so = 0;
  for (const ds of Object.values(MA_TRAN_AC3)) so += ds.length;
  assert.equal(so, 23, "PB27 số ô AC-3 đổi"); // 18 + q, limit, offset của /v1/projects (DN4) + stateOrProvince, updatedSince (PB41)
  const nguonApp = readFileSync(path.join(GOC, "src/app.ts"), "utf8");
  const tep = docNguonRoute();
  assert.ok(Object.keys(tep).length >= 7, "PB27 quét thiếu tệp route");
  const q = quetRoute(nguonApp, tep, Object.keys(doc.paths));
  assert.deepEqual([...kiemThamSoTruyVan(doc), ...kiemQuet(doc, q)], []);
  // Đối chứng dương: bộ quét ra đúng 6 path có đọc tham số (5 + /v1/projects của DN4).
  assert.equal([...q.doc.values()].filter((s) => s.size).length, 6, "PB27 bộ quét không thấy đủ 6 path có tham số");
  // Chiều đỏ trên cùng bản tài liệu.
  const hong = chep(doc);
  hong.paths["/v1/listings"].get.parameters = hong.paths["/v1/listings"].get.parameters.filter((x: any) => x.name !== "limit");
  assert.ok(kiemThamSoTruyVan(hong).includes("PB27 thiếu tham số truy vấn: /v1/listings limit"));
  const cay = (chen: string) => ({ ...tep, "coverage.ts": tep["coverage.ts"].replace("async (c) => {", `async (c) => {\n  ${chen};`) });
  assert.ok(kiemQuet(doc, quetRoute(nguonApp, cay("c.req.query('zz')"), Object.keys(doc.paths)))
    .includes("PB27 route đọc tham số không khai: GET /v1/coverage zz"));
  assert.ok(kiemQuet(doc, quetRoute(nguonApp, cay("c.req.query()"), Object.keys(doc.paths)))
    .includes("PB27 route đọc cả đối tượng tham số: coverage.ts"));
});

// ── AC-4: tham số đường dẫn ─────────────────────────────────────────────────────────────────────────────────────────
function kiemDuongDan(doc: Doc): string[] {
  const lech: string[] = [];
  for (const [p, item] of Object.entries<any>(doc.paths)) {
    const mong = [...p.matchAll(/\{([^}]+)\}/g)].map((m) => m[1]);
    const co = (item.get.parameters ?? []).filter((x: any) => x.in === "path");
    for (const t of mong) {
      const k = co.filter((x: any) => x.name === t);
      if (k.length !== 1 || k[0].required !== true) lech.push(`PB27 thiếu tham số đường dẫn: ${p} ${t}`);
    }
    for (const x of co) if (!mong.includes(x.name)) lech.push(`PB27 tham số đường dẫn thừa: ${p} ${x.name}`);
  }
  return lech;
}

test("PB27-AC-4 tham số đường dẫn", async () => {
  const doc = await docQuaApp({});
  assert.equal(Object.keys(doc.paths).length, 15, "PB27 số path đổi"); // 12 + /v1/me (PB28) + hai đường /v1/projects (DN4)
  assert.equal(Object.keys(doc.paths).filter((p) => p.includes("{")).length, 6, "PB27 số path có tham số đường dẫn đổi");
  assert.deepEqual(kiemDuongDan(doc), []);
  const hong = chep(doc);
  hong.paths["/v1/markets/{id}"].get.parameters = [];
  assert.deepEqual(kiemDuongDan(hong), ["PB27 thiếu tham số đường dẫn: /v1/markets/{id} id"]);
  const thua = chep(doc);
  thua.paths["/v1/coverage"].get.parameters = [{ name: "zz", in: "path", required: true, schema: { type: "string" } }];
  assert.deepEqual(kiemDuongDan(thua), ["PB27 tham số đường dẫn thừa: /v1/coverage zz"]);
});

// ── AC-5: hai lối xác thực ──────────────────────────────────────────────────────────────────────────────────────────
function kiemXacThuc(doc: Doc): string[] {
  const lech: string[] = [];
  const s = doc.components?.securitySchemes ?? {};
  const b = s.bearerAuth;
  if (!b || b.type !== "http" || b.scheme !== "bearer") lech.push("PB27 thiếu lối xác thực: bearerAuth");
  const k = s.apiKeyAuth;
  if (!k || k.type !== "apiKey" || k.in !== "header" || k.name !== "X-API-Key") lech.push("PB27 thiếu lối xác thực: apiKeyAuth");
  if (JSON.stringify(doc.security) !== JSON.stringify([{ bearerAuth: [] }, { apiKeyAuth: [] }])) lech.push("PB27 security toàn cục lệch");
  if (JSON.stringify(doc.paths["/health"]?.get.security) !== "[]") lech.push("PB27 /health đòi khoá");
  // PB28: đường tài khoản lớp none vẫn đòi khoá — không mang `security: []`.
  if (doc.paths["/v1/me"] && "security" in doc.paths["/v1/me"].get) lech.push("PB28 /v1/me trong tài liệu không đòi khoá");
  return lech;
}

test("PB27-AC-5 hai lối xác thực", async () => {
  const doc = await docQuaApp({});
  assert.deepEqual(kiemXacThuc(doc), []);
  const hong = chep(doc);
  delete hong.components.securitySchemes.apiKeyAuth;
  assert.deepEqual(kiemXacThuc(hong), ["PB27 thiếu lối xác thực: apiKeyAuth"]);
  const moMe = chep(doc);
  moMe.paths["/v1/me"].get.security = [];
  assert.deepEqual(kiemXacThuc(moMe), ["PB28 /v1/me trong tài liệu không đòi khoá"]);
});

// ── AC-6: phản hồi lỗi ──────────────────────────────────────────────────────────────────────────────────────────────
const DA_KHAI: Record<string, string[]> = {
  "/health": ["200"],
  "/v1/markets": ["200"],
  "/v1/markets/{id}": ["200", "404"],
  "/v1/markets/{id}/submarkets": ["200"],
  "/v1/listings": ["200", "503"],
  "/v1/listings/{listingKey}": ["200", "404", "503"],
  "/v1/price-stats": ["200"],
  "/v1/coverage": ["200"],
  "/v1/properties": ["200"],
  "/v1/properties/lookup": ["200"],
  "/v1/properties/{universalPropertyId}": ["200"],
  "/v1/properties/{universalPropertyId}/units/{unitKey}": ["200"],
  "/v1/projects": ["200"],
  "/v1/projects/{projectId}": ["200", "404"],
  "/v1/me": ["200", "503"],
};
/** Đường tài khoản (PB28): lớp none nhưng đòi khoá — khai 401, không 403, không 429. */
const TAI_KHOAN = new Set(["/v1/me"]);
const REF: Record<string, string> = {
  "401": "#/components/responses/Unauthorized",
  "403": "#/components/responses/LayerNotGranted",
  "429": "#/components/responses/RateLimited",
};

function kiemLoi(doc: Doc): string[] {
  const lech: string[] = [];
  let duLieu = 0;
  for (const [p, item] of Object.entries<any>(doc.paths)) {
    const r = item.get.responses ?? {};
    for (const m of DA_KHAI[p] ?? []) if (!r[m]) lech.push(`PB27 mất phản hồi đã khai: ${p} ${m}`);
    if (TAI_KHOAN.has(p)) {
      if (r["401"]?.$ref !== REF["401"]) lech.push(`PB28 thiếu phản hồi: ${p} 401`);
      for (const m of ["403", "429"]) if (r[m]) lech.push(`PB28 đường tài khoản khai ${m}: ${p}`);
      continue;
    }
    if (item["x-data-layer"] === "none") {
      for (const m of Object.keys(REF)) if (r[m]) lech.push(`PB27 đường không dữ liệu khai ${m}: ${p}`);
      continue;
    }
    duLieu++;
    for (const [m, ref] of Object.entries(REF)) if (r[m]?.$ref !== ref) lech.push(`PB27 thiếu phản hồi: ${p} ${m}`);
  }
  if (duLieu !== 13) lech.push(`PB27 số đường dữ liệu ${duLieu} ≠ 13`);
  const rl = doc.components?.responses?.RateLimited?.headers ?? {};
  for (const h of ["Retry-After", "X-RateLimit-Limit", "X-RateLimit-Remaining"]) if (!rl[h]) lech.push(`PB27 RateLimited thiếu header: ${h}`);
  for (const ten of ["Unauthorized", "LayerNotGranted", "RateLimited"]) {
    if (doc.components?.responses?.[ten]?.content?.["application/json"]?.schema?.$ref !== "#/components/schemas/Error") lech.push(`PB27 ${ten} không dùng schema Error`);
  }
  const e = doc.components?.schemas?.Error?.properties?.error?.properties ?? {};
  if (!e.code || !e.message) lech.push("PB27 schema Error thiếu code/message");
  return lech;
}

test("PB27-AC-6 phản hồi lỗi", async () => {
  const doc = await docQuaApp({});
  assert.equal(Object.keys(DA_KHAI).length, 15, "PB27 số ô ma trận phản hồi đã khai đổi"); // 12 + /v1/me (PB28) + hai đường /v1/projects (DN4)
  assert.deepEqual(kiemLoi(doc), []);
  const hong = chep(doc);
  delete hong.paths["/v1/coverage"].get.responses["429"];
  assert.deepEqual(kiemLoi(hong), ["PB27 thiếu phản hồi: /v1/coverage 429"]);
  const me429 = chep(doc);
  me429.paths["/v1/me"].get.responses["429"] = { $ref: REF["429"] };
  assert.deepEqual(kiemLoi(me429), ["PB28 đường tài khoản khai 429: /v1/me"]);
});

// ── AC-7: hợp lệ OAS 3.1 ────────────────────────────────────────────────────────────────────────────────────────────
async function hopLe(doc: Doc): Promise<{ valid: boolean; version?: string; errors?: unknown }> {
  const v = new Validator();
  const r = await v.validate(chep(doc));
  return { valid: r.valid, version: v.version, errors: r.errors };
}

test("PB27-AC-7 hợp lệ OAS 3.1", async () => {
  const ba: Array<[string, Doc]> = [
    ["PUBLIC_URL hợp lệ", taoTaiLieuOpenapi({ PUBLIC_URL: "https://vnre.io", NODE_ENV: "production" })],
    ["test localhost", await docQuaApp({})],
    ["production không servers", taoTaiLieuOpenapi({ NODE_ENV: "production" })],
  ];
  for (const [ten, doc] of ba) {
    const r = await hopLe(doc);
    assert.ok(r.valid, `PB27 bản ${ten} không hợp lệ OAS 3.1: ${JSON.stringify(r.errors)}`);
    assert.equal(r.version, "3.1", `PB27 bộ kiểm không đọc là 3.1: ${ten}`);
  }
  const saiBan = chep(ba[1][1]);
  saiBan.openapi = "3.1.x";
  const maChu = chep(ba[1][1]);
  maChu.paths["/v1/coverage"].get.responses.abc = { description: "x" };
  for (const [ten, doc] of [["openapi 3.1.x", saiBan], ["mã phản hồi abc", maChu]] as Array<[string, Doc]>) {
    assert.equal((await hopLe(doc)).valid, false, `PB27 bộ kiểm OAS nhận bản hỏng: ${ten}`);
  }
});

// ── PB41 AC-9: đường dự án cho bên giữ bản sao ────────────────────────────────────────────────────────────────────────────────────
/** Ba điều bên gọi phải đọc được, mỗi điều ở đúng chỗ của nó trong tài liệu. */
const BA_DIEU: Record<string, { cho: string[]; phai: RegExp }> = {
  "moc-tu-asof": { cho: ["paths", "/v1/projects", "get", "parameters", "updatedSince", "description"], phai: /the meta\.asOf you stored[^.]*, never your own clock/ },
  "asof-doi-doc-lai": { cho: ["components", "schemas", "ProjectListMeta", "properties", "asOf", "description"], phai: /changes between two pages[^.]*first page/ },
  "gio-khong-tinh-gia": { cho: ["components", "schemas", "Project", "properties", "modificationTimestamp", "description"], phai: /không tính sáu trường giá và quỹ căn/ },
};
/** Nút cha và khoá cuối của một chỗ; mảng (parameters) tra theo `name`. */
function toi(doc: Doc, cho: string[]): [any, string] {
  let x = doc;
  for (const k of cho.slice(0, -1)) x = Array.isArray(x) ? x.find((p: any) => p.name === k) : x?.[k];
  return [x, cho[cho.length - 1]];
}
const kiemBaDieu = (doc: Doc): string[] => Object.entries(BA_DIEU).flatMap(([ten, { cho, phai }]) => {
  const [cha, k] = toi(doc, cho);
  return phai.test(String(cha?.[k] ?? "")) ? [] : [`PB41 tài liệu thiếu điều: ${ten}`];
});

test("PB41-tai-lieu/ba-dieu: mốc từ asOf, asOf đổi thì đọc lại, giờ đổi không tính giá — bỏ điều nào đỏ điều ấy", async () => {
  const doc = await docQuaApp({});
  assert.deepEqual(kiemBaDieu(doc), []);
  for (const [ten, { cho }] of Object.entries(BA_DIEU)) {
    const hong = chep(doc);
    const [cha, k] = toi(hong, cho);
    cha[k] = "x";
    assert.deepEqual(kiemBaDieu(hong), [`PB41 tài liệu thiếu điều: ${ten}`]);
  }
});

test("PB41-tai-lieu/khong-ghep-loc: giữ bản sao thì không ghép updatedSince với q hay stateOrProvince — nói ở openapi và README", async () => {
  // Dự án đổi tỉnh hay đổi tên rời khỏi bộ lọc nên không hiện trong phần đổi đã lọc: bản sao giữ giá trị cũ mãi.
  const doc = await docQuaApp({});
  const moc = doc.paths["/v1/projects"].get.parameters.find((x: any) => x.name === "updatedSince").description;
  const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8").replace(/\s+/g, " ");
  for (const chu of [moc, readme]) assert.match(chu, /Do not combine .{0,30}with `?q`? or `?stateOrProvince`? when keeping a copy/);
});

test("PB41-tai-lieu/khuon: mọi khoá dự án có mô tả, trả lời khai meta, khai lỗi 400, 404, 503", async () => {
  const doc = await docQuaApp({});
  const p = doc.components.schemas.Project.properties;
  assert.deepEqual(PROJECT_KEYS.map((k) => k.key).filter((k) => !p[k]?.description), []);
  const ds = doc.paths["/v1/projects"].get.responses;
  assert.deepEqual(ds["200"].content["application/json"].schema.properties.meta, { $ref: "#/components/schemas/ProjectListMeta" });
  assert.deepEqual(doc.components.schemas.ProjectListMeta.required, ["total", "limit", "offset", "asOf"]);
  assert.match(ds["400"].description, /BAD_REQUEST/);
  assert.match(ds["503"].description, /DIRECTORY_UNAVAILABLE/);
  const mot = doc.paths["/v1/projects/{projectId}"].get.responses["404"].description;
  for (const x of [/NOT_FOUND/, /MERGED[^;]*mergedInto/, /RETIRED/]) assert.match(mot, x);
  const tinh = doc.paths["/v1/projects"].get.parameters.find((x: any) => x.name === "stateOrProvince");
  assert.equal(tinh.schema.pattern, "^VN-[A-Z0-9]{2,3}$");
});

/** Dấu vết ghi chú nội bộ trong chữ công khai: mã quyết định, mục tài liệu, số migration, «lời <ngày>». */
const GHI_CHU_NOI_BO = /ADR-\d+|ROADMAP|§|migration \d+|lời \d{1,2}\/\d{1,2}/;
/** Mã việc bắt theo HÌNH (một tới bốn chữ hoa rồi số), không theo danh sách tiền tố; ba mốc không có số thì gọi tên. */
const MA_VIEC = /\b[A-Z]{1,4}\d+[A-Za-z0-9]*\b|\b[A-Z]{2,4}\.\d+|\b(?:MSA|MSB|DBG)\b/g;
/** Cùng hình mà không phải mã việc: lớp dữ liệu, mã nguồn, tên thuật toán; «A-Z0-9» là lớp ký tự trong pattern. */
const KHONG_PHAI_MA = /^(?:L[0-3]|S\d{2}|S0x|SHA256)$/;
const maViecTrong = (chu: string): string[] => (chu.replaceAll("A-Z0-9", "").match(MA_VIEC) ?? []).filter((x) => !KHONG_PHAI_MA.test(x));
const coGhiChu = (chu: string): boolean => GHI_CHU_NOI_BO.test(chu) || maViecTrong(chu).length > 0;
/** Mọi chữ của cả tài liệu, không riêng đường dự án. */
function kiemGhiChu(doc: Doc): string[] {
  const loi: string[] = [];
  const di = (x: any, cho: string): void => {
    if (typeof x === "string") { if (coGhiChu(x)) loi.push(`PB41 ghi chú nội bộ ở ${cho}`); return; }
    if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) di(v, `${cho}.${k}`);
  };
  for (const [ten, x] of Object.entries(doc)) di(x, ten);
  return loi;
}

test("PB41-tai-lieu/khong-ghi-chu-noi-bo: /openapi.json không mang mã quyết định, mã việc, số migration hay ngày chốt", async () => {
  const doc = await docQuaApp({});
  assert.deepEqual(kiemGhiChu(doc), []);
  const hong = chep(doc);
  hong.components.schemas.Project.properties.slug.description += " (ADR-0013 §2)";
  assert.deepEqual(kiemGhiChu(hong), ["PB41 ghi chú nội bộ ở components.schemas.Project.properties.slug.description"]);
});

test("PB41-tai-lieu/ma-viec-moi-tien-to: mẫu quét bắt mọi mã đang có trong lộ trình của kho", (t) => {
  const tep = path.join(GOC, "../docs/plan/lo-trinh.json");
  if (!existsSync(tep)) return t.skip("bản công khai không có tệp lộ trình");
  const ma = new Set<string>();
  const di = (x: any): void => {
    if (!x || typeof x !== "object") return;
    if (typeof x.ma === "string") ma.add(x.ma);
    Object.values(x).forEach(di);
  };
  di(JSON.parse(readFileSync(tep, "utf8")));
  assert.ok(ma.size > 500, `PB41 chỉ đọc được ${ma.size} mã`);
  assert.deepEqual([...ma].filter((m) => !coGhiChu(`tên dự án (câu nối ${m}); null khi không có`)), []);
  for (const x of ["lớp L0, L3", "mã S0x hoặc S01", "^VN-[A-Z0-9]{2,3}$", "số E.164", "HMAC-SHA256", "2026-12-21T03:00:00Z"]) {
    assert.ok(!coGhiChu(x), `PB41 bắt nhầm «${x}»`);
  }
});

test("PB41-tai-lieu/khong-ghi-chu-o-trang: mọi trang /docs và README không mang ghi chú nội bộ", async () => {
  const doc = async (duong: string) => {
    const r = await app.request(duong);
    assert.equal(r.status, 200, duong);
    return r.text();
  };
  const trang = new Set(["/docs", ...[...(await doc("/docs")).matchAll(/href="(\/docs[^"#]*)"/g)].map((m) => m[1])]);
  assert.ok(trang.size >= 9, `PB41 chỉ thấy ${trang.size} trang`);
  const chu = new Map<string, string>([["README.md", readFileSync(path.join(GOC, "README.md"), "utf8")]]);
  for (const d of trang) chu.set(d, await doc(d));
  const lech = (m: Map<string, string>) => [...m].filter(([, x]) => coGhiChu(x)).map(([ten, x]) => `${ten}: ${maViecTrong(x).join(" ")}`);
  assert.deepEqual(lech(chu), []);
  const hong = new Map(chu).set("/docs/errors", `${chu.get("/docs/errors")} (HT69)`);
  assert.deepEqual(lech(hong), ["/docs/errors: HT69"]);
});

test("PB42-tai-lieu/mo-ta: subdivisionName là dự án gần toà nhất, complexName là phân khu, không phải cụm", async () => {
  const doc = await docQuaApp({});
  const soat = (d: Doc): string[] => {
    const p = d.components.schemas.PropertyBuilding.properties;
    const loi: string[] = [];
    if (!String(p.subdivisionName?.description).includes("dự án gần toà nhất")) loi.push("PB42 mô tả subdivisionName");
    if (!String(p.complexName?.description).includes("phân khu của dự án ấy, không phải cụm")) loi.push("PB42 mô tả complexName");
    if (JSON.stringify(d).includes("phân khu hay cụm")) loi.push("PB42 còn chữ «phân khu hay cụm»");
    return loi;
  };
  assert.deepEqual(soat(doc), []);
  const hong = chep(doc);
  hong.components.schemas.PropertyBuilding.properties.complexName.description = "phân khu hay cụm";
  assert.deepEqual(soat(hong), ["PB42 mô tả complexName", "PB42 còn chữ «phân khu hay cụm»"]);
});

test("DA83-tai-lieu/mo-ta: subzoneCount là số phân khu có tên riêng, không gồm cụm và loại hàng; complexName cũng vậy", async () => {
  const doc = await docQuaApp({});
  const soat = (d: Doc): string[] => {
    const loi: string[] = [];
    const duAn = Object.values(d.components.schemas).filter((s: any) => s.properties?.subzoneCount) as any[];
    if (duAn.length === 0) loi.push("DA83 /openapi.json không có subzoneCount");
    for (const s of duAn) {
      for (const x of ["không gồm cụm", "loại hàng"]) if (!String(s.properties.subzoneCount.description).includes(x)) loi.push(`DA83 mô tả subzoneCount thiếu «${x}»`);
    }
    if (!String(d.components.schemas.PropertyBuilding.properties.complexName?.description).includes("loại hàng")) loi.push("DA83 mô tả complexName thiếu «loại hàng»");
    return loi;
  };
  assert.deepEqual(soat(doc), []);
  const hong = chep(doc);
  for (const s of Object.values(hong.components.schemas) as any[]) if (s.properties?.subzoneCount) delete s.properties.subzoneCount.description;
  assert.ok(soat(hong).includes("DA83 mô tả subzoneCount thiếu «không gồm cụm»"), "DA83 chiều đỏ mô tả không đỏ");
});
