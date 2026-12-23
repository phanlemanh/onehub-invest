/**
 * PB29 (`_acceptance/tai-lieu-data-api-bon-trang-vao-viec`): bốn trang tài liệu `/docs` của data-api.
 *
 * Test THUẦN — không DB: `DATABASE_URL` trỏ một cổng chết, `DATA_API_AUTH=db`. Mọi lời gọi đi qua app thật (`src/app.ts`),
 * và bộ đếm truy vấn quấn quanh pool chứng không trang nào chạm DB. Mỗi hàm soát có chiều đỏ trên cùng khuôn.
 * Chạy (từ gốc monorepo): `cd data-api && node --import tsx --test test/docs.test.ts`
 */
import assert from "node:assert/strict";
import { after, test } from "node:test";

delete process.env.DATA_API_KEYS;
process.env.NODE_ENV = "test";
process.env.DATA_API_AUTH = "db";
// PB31: bản chạy tự khai — chế độ tra DB đòi DATA_API_ENVIRONMENT; các ca cũ chạy như bản thật.
process.env.DATA_API_ENVIRONMENT = "live";
process.env.DATABASE_URL = "postgres://127.0.0.1:1/pb29"; // cổng chết — trang nào chạm DB là lộ ngay

const { pool } = await import("../src/db/client.js");
let soTruyVan = 0;
const queryGoc = pool.query.bind(pool);
const connectGoc = pool.connect.bind(pool);
(pool as any).query = (...a: any[]) => { soTruyVan++; return (queryGoc as any)(...a); };
(pool as any).connect = (...a: any[]) => { soTruyVan++; return (connectGoc as any)(...a); };

const app = (await import("../src/app.js")).default;
const { API_VERSION } = await import("../src/app.js");
const { DATA_LAYERS } = await import("../src/contract/route-layers.js");
const { LAYER_NOT_GRANTED } = await import("../src/middleware/layer-grant.js");
const { DAILY_QUOTA_EXCEEDED } = await import("../src/middleware/quota.js");
const { auth } = await import("../src/middleware/auth.js");
const { ganTrangDocs, trangBatDauNhanh } = await import("../src/docs/pages.js");
const kk = await import("../src/lib/khoa-khach.js");
const { Hono } = await import("hono");

after(async () => {
  await pool.end();
});

const TRANG = ["/docs", "/docs/quickstart", "/docs/authentication", "/docs/reference"] as const;

/** Bỏ thoát HTML (đủ cho chữ trên bốn trang). */
function boThoat(s: string): string {
  return s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}

// ── AC-1 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
/** Soát một trang: 200 HTML, điều hướng đủ bốn liên kết, đúng một mục đang xem và đó là chính trang. */
export function soatTrang(duong: string, status: number, loai: string, html: string): string[] {
  const loi: string[] = [];
  if (status !== 200 || !loai.startsWith("text/html")) {
    loi.push(`PB29 trang sai: ${duong} ${status}`);
    return loi;
  }
  const nav = /<nav\b[\s\S]*?<\/nav>/.exec(html)?.[0] ?? "";
  for (const href of TRANG) if (!nav.includes(`href="${href}"`)) loi.push(`PB29 điều hướng thiếu: ${duong} ${href}`);
  const hienTai = [...nav.matchAll(/<a href="([^"]+)" aria-current="page">/g)].map((m) => m[1]);
  if (hienTai.length !== 1 || hienTai[0] !== duong) loi.push(`PB29 điều hướng thiếu: ${duong} aria-current=${hienTai.join(",") || "không có"}`);
  return loi;
}

test("PB29-AC-1 bốn trang", async () => {
  const loi: string[] = [];
  for (const d of TRANG) {
    const r = await app.request(d);
    loi.push(...soatTrang(d, r.status, r.headers.get("content-type") ?? "", await r.text()));
  }
  const nf = await app.request("/docs/khong-co");
  if (nf.status !== 404) loi.push(`PB29 trang sai: /docs/khong-co ${nf.status}`);
  // Chiều đỏ cùng fixture: đăng ký trang SAU auth → /docs đòi khoá.
  const dao = new Hono();
  dao.use("*", auth);
  ganTrangDocs(dao, API_VERSION);
  const rDao = await dao.request("/docs");
  if (rDao.status !== 401) loi.push(`PB29 chiều đỏ không đỏ: thứ tự đảo trả ${rDao.status} ≠ 401`);
  if (soatTrang("/docs", rDao.status, rDao.headers.get("content-type") ?? "", await rDao.text()).join() !== "PB29 trang sai: /docs 401") {
    loi.push("PB29 hàm soát trang không bắt thứ tự đảo");
  }
  // Chiều đỏ của hàm soát điều hướng: bỏ một liên kết, đánh dấu sai mục.
  const r0 = await app.request("/docs/quickstart");
  const h0 = await r0.text();
  if (!soatTrang("/docs/quickstart", 200, "text/html", h0.replace('href="/docs/reference"', 'href="/x"')).includes("PB29 điều hướng thiếu: /docs/quickstart /docs/reference")) {
    loi.push("PB29 hàm soát không bắt thiếu liên kết");
  }
  if (soatTrang("/docs", 200, "text/html", h0).length === 0) loi.push("PB29 hàm soát không bắt mục đang xem sai");
  assert.deepEqual(loi, [], `\n${loi.join("\n")}`);
});

// ── AC-2 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
test("PB29-AC-2 không qua khoá", async () => {
  const loi: string[] = [];
  const truoc = soTruyVan;
  for (const d of TRANG) {
    const r = await app.request(d, { headers: { Authorization: "Bearer vnre_live_sai" } });
    await r.text();
    if (r.status !== 200) loi.push(`PB29 trang qua khoá: ${d} ${r.status}`);
    for (const dau of ["X-RateLimit-Limit", "X-RateLimit-Remaining"]) if (r.headers.has(dau)) loi.push(`PB29 trang qua khoá: ${d} ${dau}`);
  }
  if (soTruyVan !== truoc) loi.push(`PB29 trang qua khoá: bốn trang chạm DB ${soTruyVan - truoc} lần`);
  // Đối chứng dương cùng app: đường dữ liệu không khoá vẫn bị chặn.
  const r = await app.request("/v1/markets");
  const than = (await r.json()) as any;
  if (r.status !== 401 || than?.error?.code !== "UNAUTHORIZED") loi.push(`PB29 đối chứng dương hỏng: /v1/markets ${r.status}`);
  assert.deepEqual(loi, [], `\n${loi.join("\n")}`);
});

// ── AC-3 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
const CO_TAT_THU_GOI = ["hideTestRequestButton", "hideClientButton"] as const;

/** Soát trang Tra cứu: nguồn cùng gốc, một script ngoài ghim phiên bản + khối cấu hình, cờ tắt thử gọi. */
export function soatTraCuu(html: string): string[] {
  const loi: string[] = [];
  const url = /data-url="([^"]*)"/.exec(html)?.[1];
  if (url !== "/openapi.json") loi.push(`PB29 tra cứu sai: data-url ${url ?? "vắng"}`);
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)];
  const ngoai = scripts.filter((m) => /\bsrc=/.test(m[1]));
  if (ngoai.length !== 1) loi.push(`PB29 tra cứu sai: ${ngoai.length} script ngoài`);
  const src = ngoai[0] ? /src="([^"]*)"/.exec(ngoai[0][1])?.[1] ?? "" : "";
  if (!/^https:\/\/cdn\.jsdelivr\.net\/npm\/@scalar\/api-reference@\d+\.\d+\.\d+\//.test(src) || /latest/.test(src)) {
    loi.push(`PB29 tra cứu sai: bộ dựng không ghim phiên bản ${src}`);
  }
  if (ngoai[0] && !/integrity="sha384-[A-Za-z0-9+/=]{64}"/.test(ngoai[0][1])) loi.push("PB29 tra cứu sai: thiếu băm toàn vẹn");
  const trong = scripts.filter((m) => !/\bsrc=/.test(m[1]));
  if (trong.length !== 1 || !/id="cau-hinh-tra-cuu"/.test(trong[0]?.[1] ?? "")) loi.push(`PB29 tra cứu sai: ${trong.length} khối script trong`);
  // Khối cấu hình có thể lồng (agent.disabled) — lấy trọn đối số thứ hai của Object.assign tới «));» cuối khối.
  const cauHinh = /Object\.assign\(\{[^}]*\}, (\{[\s\S]*\})\)\);?\s*$/.exec(trong[0]?.[2] ?? "")?.[1];
  let ch: Record<string, unknown> = {};
  try {
    ch = JSON.parse(cauHinh ?? "null") ?? {};
  } catch {
    loi.push("PB29 tra cứu sai: khối cấu hình không đọc được");
  }
  for (const co of CO_TAT_THU_GOI) if (ch[co] !== true) loi.push(`PB29 tra cứu sai: thiếu cờ ${co}`);
  // Không nút «Ask AI» (gửi câu hỏi sang dịch vụ AI bên thứ ba) — GS phán 12/12, sổ PB29.
  if ((ch.agent as { disabled?: unknown } | undefined)?.disabled !== true) loi.push("PB29 tra cứu sai: nút Ask AI chưa tắt (agent.disabled)");
  return loi;
}

test("PB29-AC-3 trang tra cứu", async () => {
  const loi: string[] = [];
  const html = await (await app.request("/docs/reference")).text();
  loi.push(...soatTraCuu(html));
  // Chiều đỏ cùng fixture.
  const them = html.replace("</main>", '<script src="https://example.test/x.js"></script></main>');
  if (!soatTraCuu(them).includes("PB29 tra cứu sai: 2 script ngoài")) loi.push("PB29 hàm soát không bắt script lạ");
  const boCo = html.replace('"hideTestRequestButton":true,', "");
  if (!soatTraCuu(boCo).includes("PB29 tra cứu sai: thiếu cờ hideTestRequestButton")) loi.push("PB29 hàm soát không bắt bỏ cờ");
  const moAi = html.replace('"agent":{"disabled":true}', '"agent":{"disabled":false}');
  if (moAi === html || !soatTraCuu(moAi).includes("PB29 tra cứu sai: nút Ask AI chưa tắt (agent.disabled)")) loi.push("PB29 hàm soát không bắt nút Ask AI");
  const latest = html.replace(/@scalar\/api-reference@[\d.]+\//, "@scalar/api-reference@latest/");
  if (!soatTraCuu(latest).some((l) => l.startsWith("PB29 tra cứu sai: bộ dựng không ghim"))) loi.push("PB29 hàm soát không bắt latest");
  const xa = html.replace('data-url="/openapi.json"', 'data-url="https://example.test/openapi.json"');
  if (!soatTraCuu(xa).some((l) => l.startsWith("PB29 tra cứu sai: data-url"))) loi.push("PB29 hàm soát không bắt nguồn khác gốc");
  assert.deepEqual(loi, [], `\n${loi.join("\n")}`);
});

// ── AC-4 (lớp backend) ───────────────────────────────────────────────────────────────────────────────────────────────
test("PB29-AC-4 nguồn tra cứu", async () => {
  const loi: string[] = [];
  const goc = "http://localhost:3001";
  const html = await (await app.request(`${goc}/docs/reference`)).text();
  const url = /data-url="([^"]*)"/.exec(html)?.[1] ?? "";
  const r = await app.request(new URL(url, goc).toString());
  let paths = 0;
  try {
    paths = Object.keys(((await r.json()) as any).paths ?? {}).length;
  } catch {
    paths = 0;
  }
  if (r.status !== 200 || paths === 0) loi.push(`PB29 nguồn tra cứu sai: ${r.status}`);
  assert.deepEqual(loi, [], `\n${loi.join("\n")}`);
});

// ── AC-5 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
type Lenh = { buoc: string | null; lenh: string };
/** Rút mọi lệnh curl trên một trang (khối <pre>), nối dòng gãy, bỏ thoát HTML. */
export function rutLenh(html: string): Lenh[] {
  return [...html.matchAll(/<pre\b([^>]*)><code>([\s\S]*?)<\/code><\/pre>/g)]
    .map((m) => ({ buoc: /data-step="([^"]+)"/.exec(m[1])?.[1] ?? null, lenh: boThoat(m[2]).replace(/\s*\\\n\s*/g, " ").trim() }))
    .filter((x) => x.lenh.startsWith("curl "));
}

/** Soát gốc trên trang Bắt đầu nhanh và khối gọi đầu tiên. */
export function soatBatDau(goc: string, html: string, gocKhac: string): string[] {
  const loi: string[] = [];
  const ds = rutLenh(html);
  if (ds.length < 2) loi.push(`PB29 gốc sai: ${goc} chỉ ${ds.length} lệnh`);
  for (const l of ds) {
    const u = /curl "([^"]+)"/.exec(l.lenh)?.[1] ?? "";
    let o = "";
    try {
      o = new URL(u).origin;
    } catch {
      o = u;
    }
    if (o !== goc) loi.push(`PB29 gốc sai: ${goc} ${o}`);
    if (l.lenh.includes(gocKhac)) loi.push(`PB29 gốc sai: ${goc} ${gocKhac}`);
  }
  const dau = ds.filter((l) => l.buoc === "first-call");
  const khoiDau = [...html.matchAll(/data-step="first-call"/g)].length;
  if (khoiDau !== 1 || dau.length !== 1) loi.push(`PB29 bước gọi đầu sai: ${khoiDau} khối`);
  else if (dau[0].lenh !== `curl "${goc}/v1/markets" -H "Authorization: Bearer YOUR_API_KEY"`) loi.push(`PB29 bước gọi đầu sai: ${dau[0].lenh}`);
  const health = ds.filter((l) => /\/health"/.test(l.lenh));
  if (health.length !== 1 || /Authorization|X-API-Key/.test(health[0].lenh)) loi.push("PB29 bước gọi đầu sai: lệnh /health");
  return loi;
}

test("PB29-AC-5 gốc theo lời gọi", async () => {
  const loi: string[] = [];
  const hai = ["http://localhost:3001", "https://vnre.io"] as const;
  for (const [i, goc] of hai.entries()) {
    const html = await (await app.request(`${goc}/docs/quickstart`)).text();
    loi.push(...soatBatDau(goc, html, hai[1 - i]));
    // Chiều đỏ: trang chép gắn cứng gốc kia, bỏ khoá ở bước gọi đầu.
    if (!soatBatDau(goc, html.replaceAll(goc, hai[1 - i]), hai[1 - i]).some((l) => l.startsWith("PB29 gốc sai"))) loi.push("PB29 hàm soát không bắt gốc cứng");
    if (!soatBatDau(goc, html.replace(" \\\n  -H &quot;Authorization: Bearer YOUR_API_KEY&quot;", ""), hai[1 - i]).some((l) => l.startsWith("PB29 bước gọi đầu sai"))) {
      loi.push("PB29 hàm soát không bắt bước gọi đầu thiếu khoá");
    }
  }
  // Gốc lạ phải được thoát HTML trước khi vào trang.
  const la = trangBatDauNhanh('http://a"><b>x', API_VERSION);
  if (la.includes('"><b>x')) loi.push("PB29 gốc không thoát HTML");
  assert.deepEqual(loi, [], `\n${loi.join("\n")}`);
});

// ── AC-7 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
/** Soát bảng mã lỗi trang Xác thực theo cặp (HTTP, code) cho trước. */
export function soatMaLoi(html: string, cap: [number, string][]): string[] {
  const loi: string[] = [];
  for (const dau of ["Authorization: Bearer", "X-API-Key"]) if (!boThoat(html).includes(dau)) loi.push(`PB29 mã lỗi lệch: thiếu ${dau}`);
  for (const [s, ma] of cap) if (!html.includes(`<tr><td><code>${s}</code></td><td><code>${ma}</code></td>`)) loi.push(`PB29 mã lỗi lệch: ${ma}`);
  return loi;
}

test("PB29-AC-7 mã lỗi khớp mã", async () => {
  const loi: string[] = [];
  // Mã của auth lấy từ thân trả thật (auth.ts không xuất hằng); hai mã sau là hằng xuất.
  const r401 = (await (await app.request("/v1/markets")).json()) as any;
  process.env.DATA_API_KEYS = "pb29-cau-hinh-sai";
  let r503: any;
  try {
    r503 = await (await app.request("/health")).json();
  } finally {
    delete process.env.DATA_API_KEYS;
  }
  const cap: [number, string][] = [
    [401, r401?.error?.code],
    [403, LAYER_NOT_GRANTED],
    [429, DAILY_QUOTA_EXCEEDED],
    [503, r503?.error?.code],
  ];
  for (const [s, ma] of cap) if (typeof ma !== "string" || !ma) loi.push(`PB29 mã lỗi lệch: không đọc được mã ${s}`);
  const html = await (await app.request("/docs/authentication")).text();
  loi.push(...soatMaLoi(html, cap));
  // Chiều đỏ: trang chép đổi một mã.
  if (!soatMaLoi(html.replace(`<code>${LAYER_NOT_GRANTED}</code>`, "<code>FORBIDDEN</code>"), cap).includes(`PB29 mã lỗi lệch: ${LAYER_NOT_GRANTED}`)) {
    loi.push("PB29 hàm soát không bắt mã đổi");
  }
  assert.deepEqual(loi, [], `\n${loi.join("\n")}`);
});

// ── AC-8 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Hai dạng mang tên S03 (mã tài khoản, khoá _id) không viết ở đây: cây data-api công khai không mang tên nguồn thật (PB5,
// tầng A). Phần phủ ấy nằm ở scripts/data-api-docs-ten-nguon.mjs (E10), dựng từ sổ nguồn lúc chạy.
const TU_CAM: [string, RegExp][] = [
  ["ngày sinh", /ngày sinh/giu],
  ["giới tính", /giới tính/giu],
  ["birth", /birth/gi],
  ["gender", /gender/gi],
  ["S02", /\bS02\b/g],
  ["S08", /\bS08\b/g],
];
// PB36: rào dựng từ KHUON_KHOA của khoa-khach.ts (bỏ neo ^…$), không chép tay khuôn.
const KHUON_KHOA = new RegExp(kk.KHUON_KHOA.source.slice(1, -1), "g");

/** Quét toàn văn một trang (cả thẻ), sau khi loại đúng các chuỗi mô tả lớp của DATA_LAYERS. */
export function quetChu(duong: string, html: string): string[] {
  const loi: string[] = [];
  let s = boThoat(html);
  for (const mo of Object.values(DATA_LAYERS)) s = s.split(mo).join(" ");
  for (const [tu, re] of TU_CAM) if ((s.match(re) ?? []).length > 0) loi.push(`PB29 chữ cấm: ${tu} ở ${duong}`);
  if ((s.match(KHUON_KHOA) ?? []).length > 0) loi.push(`PB29 khuôn khoá trên trang: ${duong}`);
  return loi;
}

test("PB29-AC-8 chữ cấm", async () => {
  const loi: string[] = [];
  const html: Record<string, string> = {};
  for (const d of TRANG) {
    html[d] = await (await app.request(d)).text();
    loi.push(...quetChu(d, html[d]));
  }
  // Trang Tra cứu chỉ là vỏ; chữ người đọc thấy do bộ dựng lấy từ /openapi.json — quét cả thân đó (S4 vòng 1, finding AC-8).
  const spec = await (await app.request("/openapi.json")).text();
  loi.push(...quetChu("/openapi.json (trang Tra cứu)", spec));
  for (const d of ["/docs/quickstart", "/docs/authentication"]) if (!html[d].includes("YOUR_API_KEY")) loi.push(`PB29 thiếu YOUR_API_KEY ở ${d}`);
  // Đối chứng dương: mô tả L3 có mặt trên Tổng quan mà ca vẫn xanh.
  if (!boThoat(html["/docs"]).includes(DATA_LAYERS.L3)) loi.push("PB29 đối chứng dương hỏng: Tổng quan thiếu mô tả L3");
  // Chiều đỏ cùng fixture.
  if (!quetChu("/docs", html["/docs"].replace("</main>", "giới tính</main>")).includes("PB29 chữ cấm: giới tính ở /docs")) loi.push("PB29 hàm quét không bắt từ cấm");
  const specCam = spec.replace('"description":"', '"description":"S08 ');
  if (specCam === spec || !quetChu("/openapi.json (trang Tra cứu)", specCam).includes("PB29 chữ cấm: S08 ở /openapi.json (trang Tra cứu)")) loi.push("PB29 hàm quét không bắt từ cấm trong /openapi.json");
  const coKhoa = html["/docs/quickstart"].replace("Bearer YOUR_API_KEY", `Bearer ${kk.taoKhoa()}`);
  if (!quetChu("/docs/quickstart", coKhoa).includes("PB29 khuôn khoá trên trang: /docs/quickstart")) loi.push("PB29 hàm quét không bắt khuôn khoá");
  assert.deepEqual(loi, [], `\n${loi.join("\n")}`);
});

// ── AC-9 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
test("PB29-AC-9 openapi không có /docs", async () => {
  const doc = (await (await app.request("/openapi.json")).json()) as any;
  const coDocs = Object.keys(doc.paths ?? {}).filter((p) => p.startsWith("/docs"));
  assert.deepEqual(coDocs, [], `PB29 openapi có đường tài liệu: ${coDocs.join(", ")}`);
});

// ── PB41: ví dụ danh sách dự án ở Bắt đầu nhanh ──────────────────────────────────────────────────────────────────────
/** Soát ví dụ: một lệnh gọi /v1/projects có khoá đặt chỗ, chỉ dùng tham số đã khai; kết quả mẫu đủ khoá và đúng kiểu của hợp đồng. */
function soatViDuDuAn(goc: string, html: string, doc: any): string[] {
  const loi: string[] = [];
  const ds = rutLenh(html).filter((l) => l.buoc === "projects");
  if (ds.length !== 1) return [`PB41 ví dụ dự án: ${ds.length} lệnh`];
  const u = new URL(/curl "([^"]+)"/.exec(ds[0].lenh)?.[1] ?? "x:");
  if (u.origin !== goc || u.pathname !== "/v1/projects") loi.push(`PB41 ví dụ dự án: đường ${u.origin}${u.pathname}`);
  const khai = doc.paths["/v1/projects"].get.parameters.map((p: any) => p.name);
  for (const k of u.searchParams.keys()) if (!khai.includes(k)) loi.push(`PB41 ví dụ dự án: tham số lạ ${k}`);
  if (!ds[0].lenh.endsWith('-H "Authorization: Bearer YOUR_API_KEY"')) loi.push("PB41 ví dụ dự án: thiếu khoá đặt chỗ");
  const mau = JSON.parse(boThoat(/<pre data-sample="projects"><code>([\s\S]*?)<\/code><\/pre>/.exec(html)?.[1] ?? "{}"));
  const { Project, ProjectListMeta } = doc.components.schemas;
  const soat = (ten: string, schema: any, v: any): void => {
    const khoa = Object.keys(schema.properties);
    if (Object.keys(v ?? {}).join() !== khoa.join()) return void loi.push(`PB41 ví dụ dự án: ${ten} lệch khoá`);
    for (const k of khoa) {
      const kieu = [schema.properties[k].type].flat();
      const la = v[k] === null ? "null" : Array.isArray(v[k]) ? "array" : typeof v[k];
      if (!kieu.includes(la) && !(la === "number" && kieu.includes("integer") && Number.isInteger(v[k]))) loi.push(`PB41 ví dụ dự án: ${ten}.${k} kiểu ${la}`);
    }
  };
  soat("data[0]", Project, mau.data?.[0]);
  soat("meta", ProjectListMeta, mau.meta);
  return loi;
}

test("PB41-tai-lieu/vi-du-du-an: Bắt đầu nhanh có lệnh lấy danh sách dự án và kết quả mẫu đúng hợp đồng", async () => {
  const goc = "https://vnre.io";
  const html = await (await app.request(`${goc}/docs/quickstart`)).text();
  const doc = (await (await app.request("/openapi.json")).json()) as any;
  assert.deepEqual(soatViDuDuAn(goc, html, doc), []);
  // Chiều đỏ cùng trang: đổi tên một khoá, đổi tên một tham số.
  assert.deepEqual(soatViDuDuAn(goc, html.replace("&quot;buildingCount&quot;", "&quot;soToa&quot;"), doc), ["PB41 ví dụ dự án: data[0] lệch khoá"]);
  assert.deepEqual(soatViDuDuAn(goc, html.replace("stateOrProvince=", "tinh="), doc), ["PB41 ví dụ dự án: tham số lạ tinh"]);
});
