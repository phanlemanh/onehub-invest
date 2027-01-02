#!/usr/bin/env node
// Kiểm TĨNH ranh giới cổng (AGENTS.md luật 5, 6, 9): đo TRẠNG THÁI cây mã, không đo diff.
//   - Căn giá tốt (SPL tầng A) chỉ ở /ops/deals, không ở Invest;
//   - /ops/deals và trang một căn: liên hệ, ảnh, chữ bài từ vai Vận hành trở lên (can-gia-tot-biet-can), nguồn hiện bằng mã S0x;
//   - /api/zalo-media chặn vai Vận hành trở lên trước khi đọc file, nhánh ?path= (OpenClaw) chặn admin (PL3); nhánh
//     ?media= chặn vai trước tra DB và lấy ảnh gốc (anh-goc-qua-may-chu);
//   - /yield (gồm mục «Dòng tiền vốn vay» nhận phần của bộ Mô phỏng đầu tư cũ) không hiện chữ AirDNA/tên nguồn thật;
//   - /api/zalo-media chỉ mở hai gốc staging ảnh (+ media/ của raw snapshot qua snapshot+file),
//     so theo đoạn đường dẫn + realpath;
//   - canAccessOps đóng mặc định (role admin|ops hoặc OPS_EMAILS) — chạy thật hàm;
//   - /api/v1/deals đang tạm đóng: cổng ops chạy trước truy vấn (check-deals-api.mjs);
//   - mọi route API khớp sổ bề mặt app/src/lib/api-surface.ts (check-api-surface.mjs).
//   - bản khai công cụ MCP app/docs/api/mcp-tools.json khớp chế độ sổ bề mặt (check-mcp-tools.mjs).
// Dùng: node scripts/check-portal-compliance.mjs  (exit 0 = đạt, 1 = vi phạm)
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const app = (p) => path.join(root, "app", p);
// Thiếu file → chuỗi rỗng: kiểm báo FAIL có tên thay vì văng lỗi.
const read = (p) => (existsSync(app(p)) ? readFileSync(app(p), "utf8") : "");
// Bỏ comment để chỉ đo mã/chữ thật sự render (chú thích được nhắc AirDNA để giải thích luật).
const code = (src) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
    .split("\n")
    .map((l) => l.replace(/(^|[^:"'`])\/\/.*$/, "$1"))
    .join("\n");

const fails = [];
const check = (ok, msg) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${msg}`);
  if (!ok) fails.push(msg);
};

const { checkOpsTierA } = await import("./check-ops-tier-a.mjs");
function opsTierA(r) {
  const { files, hits, positive } = checkOpsTierA({ root: r });
  for (const h of hits) check(false, `ops ngoài /ops/sources: tên nguồn thật (${h.code}) ở chữ hiển thị ${h.file}:${h.line}`);
  check(hits.length === 0, `ops ngoài /ops/sources: chữ hiển thị chỉ mã S0x (${hits.length} chỗ trúng trong ${files.length} tệp)`);
  check(positive >= 1, `đối chứng dương: bộ quét thấy tên thật ở components/ops/sources/ (${positive} chỗ)`);
}
// Mục 4 trên một cây: trả mã render của hai trang và phần thân, bảng, sheet cho mục 5.
function dealsGate(r) {
  const doc = (p) => (existsSync(path.join(r, "app", p)) ? code(readFileSync(path.join(r, "app", p), "utf8")) : "");
  const page = doc("src/app/ops/deals/page.tsx");
  const trang = doc("src/app/ops/deals/[offerId]/page.tsx");
  const than = doc("src/components/ops/deal-body.tsx");
  const luoi = doc("src/components/ops/deals-grid.tsx");
  const deals = [page, trang, than, luoi, doc("src/components/ops/deal-sheet.tsx"), doc("src/components/ops/deal-similar.tsx"), doc("src/components/ops/deals-cells.tsx")].join("\n");
  check(/const xemNoiDung = xemNoiDungTin\(user\)/.test(page), "ops/deals tính xemNoiDung từ xemNoiDungTin(user)");
  check(/xemNoiDung=\{xemNoiDungTin\(user\)\}/.test(trang), "ops/deals/[offerId] tính xemNoiDung từ xemNoiDungTin(user)");
  check(/dealTheoVai\(d, \{ lienHe: xemNoiDung, noiDung: xemNoiDung \}\)/.test(page), "ops/deals lọc trường theo vai trước khi vào bảng");
  check(/dealTheoVai\(deal, \{ lienHe: xemNoiDung, noiDung: xemNoiDung \}\)/.test(trang), "ops/deals/[offerId] lọc trường theo vai trước khi vào trang");
  check(/xemNoiDung \? COLUMNS : COLUMNS\.filter/.test(luoi), "ops/deals: cột Gọi ai chỉ render theo xemNoiDung");
  for (const [label, re] of [
    ["khối gọi ai", /const goiAi = xemNoiDung &&/],
    ["ảnh và chữ bài chỉ ở máy thu", /const coNoiDung = xemNoiDung && mayThu/],
    ["ảnh tin", /const anh = coNoiDung &&/],
    ["chữ bài", /const chuBai = coNoiDung &&/],
  ]) {
    check(re.test(than), `ops/deals: ${label} chỉ render theo vai`);
  }
  check(!/dealMediaSrc|\?path=/.test(deals), "ops/deals: ảnh chỉ qua khoá, không đường ảnh gốc");
  return deals;
}
// `--only <mục> --root <dir>`: chỉ chạy một mục trên một cây khác, cho ca chiều đỏ: `ops-tier-a` (mục 12,
// scripts/ops-nhan-ma-nguon.test.mjs), `deals-gate` (mục 4, _acceptance/people-hien-so-goc/probes/chu.mjs).
const [flag, only, ...rest] = process.argv.slice(2);
if (flag === "--only" && (only === "ops-tier-a" || only === "deals-gate")) {
  const i = rest.indexOf("--root");
  (only === "ops-tier-a" ? opsTierA : dealsGate)(i >= 0 ? path.resolve(rest[i + 1]) : root);
  console.log(fails.length === 0 ? "\nportal-compliance: ĐẠT" : `\nportal-compliance: ${fails.length} vi phạm`);
  process.exit(fails.length === 0 ? 0 : 1);
}

// 1. Route: không còn /deals trong Invest; /ops/deals tồn tại.
check(!existsSync(app("src/app/(app)/deals")), "không còn route Invest src/app/(app)/deals");
check(existsSync(app("src/app/ops/deals/page.tsx")), "có route src/app/ops/deals/page.tsx");

// 2. Nav: Invest không có mục deals; Ops có /ops/deals.
const nav = code(read("src/components/shell/nav.tsx"));
const investBlock = nav.slice(nav.indexOf("invest: ["), nav.indexOf("ops: ["));
const opsBlock = nav.slice(nav.indexOf("ops: ["));
check(investBlock.length > 0 && !/deals/.test(investBlock), "nav Invest không có mục deals");
check(/href: "\/ops\/deals"/.test(opsBlock), "nav Ops có href /ops/deals");

// 3. Link cũ /deals chuyển sang /ops/deals (proxy.ts chặn tiếp /ops).
const nextCfg = code(readFileSync(app("next.config.ts"), "utf8"));
check(
  /source:\s*"\/deals",\s*destination:\s*"\/ops\/deals"/.test(nextCfg),
  "next.config redirect /deals → /ops/deals",
);

// 4. /ops/deals, /ops/deals/[offerId]: liên hệ, ảnh, chữ bài theo xemNoiDungTin(user) (people-hien-so-goc,
//    can-gia-tot-biet-can Hỏi-5); trường lọc theo vai trước khi vào bảng hay trang, phần thân dùng chung ở
//    components/ops/deal-body.tsx. Đo trên hai trang và các tệp giao diện.
const deals = dealsGate(root);

// 5. Ops chỉ dùng mã tầng B — không literal tên nguồn thật trong chữ hiển thị.
const realNames = /\b(Zalo|Facebook|Chợ Tốt|Chotot|AirDNA)\b/;
const dealsLeaks = deals.split("\n").filter((l) => realNames.test(l) && !/zalo-media/.test(l));
check(dealsLeaks.length === 0, `ops/deals: không tên nguồn thật trong mã render (${dealsLeaks.length} dòng)`);

// 6. /api/zalo-media: gate vai Vận hành trở lên (xemNoiDungTin) ĐỨNG TRƯỚC mọi đọc file; nhánh ?path= (gốc OpenClaw)
//    thêm gate admin trước lần đọc của nó (PL3 the-duyet-du-can-cu Hỏi-1: ảnh đã tải tới vai ops, staging OpenClaw chỉ
//    admin). Route chỉ chuyển phiên cho lõi `lib/ops/zalo-media.ts`; mọi đọc đĩa nằm trong sendImage (không export).
const mediaRoute = code(read("src/app/api/zalo-media/route.ts"));
const media = code(read("src/lib/ops/zalo-media.ts"));
const serve = media.slice(media.indexOf("export async function serveZaloMedia"));
function mediaGated(src) {
  const serve = src.slice(src.indexOf("export async function serveZaloMedia"));
  const gateNoiDung = serve.indexOf("if (!xemNoiDungTin(user)) return");
  const firstSend = serve.indexOf("sendImage(");
  const gateAdmin = serve.indexOf("if (!isAdmin(user)) return");
  const sendPath = serve.indexOf("sendImage(path.resolve(p)");
  return (
    !/export async function sendImage/.test(src) &&
    gateNoiDung >= 0 && firstSend > gateNoiDung &&
    gateAdmin > firstSend && sendPath > gateAdmin &&
    src.indexOf("await stat(") > src.indexOf("async function sendImage")
  );
}
// Route chỉ chuyển phiên: đọc phiên một lần, chặn phiên Ops (sổ ops-session, api-surface-anh-vai-ops) rồi gọi lõi với
// chính phiên đó; không đọc tệp.
function routeChuyenPhien(src) {
  return (
    (src.match(/getSessionUser\(\)/g) ?? []).length === 1 &&
    /return serveZaloMedia\(req, user\);/.test(src) &&
    !/readFile|realpath|stat\(/.test(src)
  );
}
check(
  routeChuyenPhien(mediaRoute) && mediaGated(media),
  "zalo-media: xemNoiDungTin chặn trước stat/readFile; nhánh ?path= chặn isAdmin",
);
// Chiều đỏ: bản sao bỏ gate admin của nhánh ?path= → phép kiểm phải báo.
check(
  !mediaGated(media.replace(/if \(!isAdmin\(user\)\) return [^\n]*\n/, "")),
  "chiều đỏ zalo-media: bản sao bỏ isAdmin ở nhánh ?path= → báo",
);
check(
  !routeChuyenPhien(mediaRoute.replace("return serveZaloMedia(req, user);", 'await readFile("x");\n  return serveZaloMedia(req, user);')),
  "chiều đỏ zalo-media: bản sao route có readFile → báo",
);
check(
  !routeChuyenPhien(mediaRoute.replace("return serveZaloMedia(req, user);", "return serveZaloMedia(req);")),
  "chiều đỏ zalo-media: bản sao route gọi serveZaloMedia(req) không kèm phiên → báo",
);

// 6b. Chế độ ?media=<khoá> (anh-goc-qua-may-chu): gate xemNoiDungTin đứng TRƯỚC lời gọi serveMediaKey; trong serveMediaKey
//     khuôn khoá kiểm trước truy vấn DB, truy vấn trước lấy ảnh; route không gọi bộ lấy ảnh trực tiếp.
function mediaKeyGated(src) {
  const serve = src.slice(src.indexOf("export async function serveZaloMedia"));
  const gate = serve.indexOf("if (!xemNoiDungTin(user)) return");
  const goiMedia = serve.indexOf("serveMediaKey(");
  const fn = src.slice(src.indexOf("async function serveMediaKey"), src.indexOf("export async function serveZaloMedia"));
  const khuon = fn.indexOf("if (!MEDIA_KEY.test(key)) return");
  const tra = fn.indexOf("await traMedia(key)");
  const lay = fn.indexOf("return layAnh(");
  return gate >= 0 && goiMedia > gate && khuon >= 0 && tra > khuon && lay > tra && !/(layAnh|traMedia)\w*[^;\n]*\(/.test(serve.slice(0, gate));
}
check(
  mediaKeyGated(media) && !/lay-anh-goc|layAnhGoc/.test(mediaRoute),
  "zalo-media ?media=: xemNoiDungTin chặn trước tra DB và lấy ảnh; khoá kiểm khuôn trước truy vấn; route không gọi bộ lấy ảnh",
);
// Chiều đỏ: bản sao gọi lấy ảnh trước gate vai → phép kiểm phải báo.
check(
  !mediaKeyGated(
    media.replace(
      "if (!xemNoiDungTin(user)) return notFound();",
      'await (deps.layAnh ?? layAnhGoc)("https://x.test/a.jpg");\n  if (!xemNoiDungTin(user)) return notFound();',
    ),
  ),
  "chiều đỏ zalo-media: nhánh media gọi lấy ảnh trước xemNoiDungTin → báo",
);
check(
  !mediaKeyGated(media.replace("if (!MEDIA_KEY.test(key)) return notFound();", "")),
  "chiều đỏ zalo-media: bản sao bỏ kiểm khuôn khoá → báo",
);

// 7. /yield + mục «Dòng tiền vốn vay» (Mô phỏng đầu tư cũ gộp vào, UI3): không chữ AirDNA/tên nguồn thật trong mã render;
//    mô hình vốn vay là hàm thuần, không truy vấn DB (số đầu vào đến từ ước tính lợi suất, listing tự thu).
const financing = code(read("src/lib/financing.ts"));
check(!/pool\.query|from "\.\/db"|airdna_/i.test(financing), "lib/financing.ts là hàm thuần, không truy vấn DB / AirDNA");
for (const f of [
  "src/app/(app)/yield/page.tsx",
  "src/components/yield/yield-form.tsx",
  "src/components/yield/financing/financing-grid.tsx",
  "src/components/yield/financing/financing-cells.tsx",
  "src/lib/financing.ts",
]) {
  const leaks = code(read(f)).split("\n").filter((l) => realNames.test(l));
  check(leaks.length === 0, `${f}: không tên AirDNA/nguồn thật trong mã render (${leaks.length} dòng)`);
}

// 8. /api/zalo-media: chế độ path chỉ hai gốc staging ảnh, không cả ~/.openclaw; gốc raw
//    snapshots chỉ qua chế độ snapshot+file và chỉ thư mục media/; không so tiền tố chuỗi.
const roots = media.slice(media.indexOf("function openclawRoots"), media.indexOf("];", media.indexOf("function openclawRoots")));
check(
  // đúng hai phần tử, không phần tử nào là ~/.openclaw trơn
  /return \[path\.join\(home, "\.openclaw", "media"\), "\/tmp\/openclaw"$/.test(roots.trim()) &&
    (serve.match(/sendImage\(/g) ?? []).length === 2 &&
    /sendImage\(path\.resolve\(p\), openclawRoots\(\), false\)/.test(serve) &&
    /sendImage\(joined, \[snapshotsRoot\(\)\], true\)/.test(serve),
  "zalo-media: ALLOWED_ROOTS đúng hai gốc ~/.openclaw/media + /tmp/openclaw",
);
check(!/(resolved|real|prefix)\.startsWith\(/.test(media), "zalo-media: không so tiền tố chuỗi trên path (startsWith)");
check(/path\.relative\(/.test(media) && /await realpath\(resolved\)/.test(media), "zalo-media: so bằng path.relative trên cả path chữ lẫn realpath");

// 9. canAccessOps: đóng mặc định — chạy thật hàm (Node bỏ kiểu TS khi import).
const { canAccessOps } = await import(app("src/lib/ops-access.ts"));
const u = (role, email = "a@x.test") => ({ id: "t", email, plan: "free", role });
const withEnv = (v, fn) => {
  const old = process.env.OPS_EMAILS;
  if (v === undefined) delete process.env.OPS_EMAILS;
  else process.env.OPS_EMAILS = v;
  try {
    return fn();
  } finally {
    if (old === undefined) delete process.env.OPS_EMAILS;
    else process.env.OPS_EMAILS = old;
  }
};
for (const [env, user, want, label] of [
  [undefined, null, false, "khách"],
  [undefined, u("user"), false, "user thường, OPS_EMAILS trống"],
  ["", u("user"), false, "user thường, OPS_EMAILS rỗng"],
  [undefined, u("ops"), true, "role=ops, OPS_EMAILS trống"],
  [undefined, u("admin"), true, "role=admin, OPS_EMAILS trống"],
  ["b@x.test", u("admin"), true, "role=admin, không có trong OPS_EMAILS"],
  [" A@X.test , b@x.test", u("user"), true, "user thường có email trong OPS_EMAILS (không phân biệt hoa thường)"],
  ["b@x.test", u("user"), false, "user thường, email ngoài OPS_EMAILS"],
]) {
  const got = withEnv(env, () => canAccessOps(user));
  check(got === want, `canAccessOps(${label}) = ${want}`);
}

// 10. /api/v1/deals tạm đóng (deals-api-tam-dong): cổng ops có await, trả 401, đứng trước pool.query.
const { checkDealsRoute } = await import("./check-deals-api.mjs");
const dealsApi = checkDealsRoute(read("src/app/api/v1/deals/route.ts"));
check(dealsApi.ok, dealsApi.msg);

// 11. Sổ bề mặt API (so-be-mat-api): mọi route khai đúng một dòng, cổng khớp chế độ, route public không đọc sale_offers.
const { checkApiSurface, loadEntries, loadFiles } = await import("./check-api-surface.mjs");
const surface = checkApiSurface({ entries: await loadEntries(), files: loadFiles() });
for (const v of surface.violations) check(false, `sổ bề mặt API: ${v}`);
check(surface.violations.length === 0, `sổ bề mặt API: ${surface.routes}/${surface.declared} route khớp sổ (đường + phương thức)`);

// 12. Ops ngoài /ops/sources chỉ dùng mã S0x trong chữ hiển thị (ops-nhan-ma-nguon, ON7).
opsTierA(root);

// 13. Bản khai công cụ MCP (mcp-tools-theo-so-be-mat, ON15): mỗi công cụ trỏ route có trong sổ, chế độ khai = chế độ sổ.
const { checkMcpTools, loadManifest } = await import("./check-mcp-tools.mjs");
const mcp = checkMcpTools({ entries: await loadEntries(), manifest: loadManifest(root) });
for (const v of mcp.violations) check(false, `công cụ MCP: ${v}`);
check(mcp.violations.length === 0 && mcp.tools > 0, `công cụ MCP: ${mcp.lines.length}/${mcp.tools} công cụ khớp sổ bề mặt`);

// 14. Trang Thu thập không có số S02 (ON6 collections-khong-so-s02, luật 5): mã render của trang không đọc trường S02
//     (`airdna*`) — số AirDNA chỉ ở /ops/quality. Chiều đỏ trên bản sao viết trước có `airdnaListings`.
const S02_FIELD = /airdna/i;
const S02_MA = /\bs02[A-Z]/; // tên trường ở mã giao diện gọi S02 bằng mã (TV19)
const s02Leaks = (src) => code(src).split("\n").filter((l) => S02_FIELD.test(l) || S02_MA.test(l));
const COLLECTIONS_RENDER = [
  "src/app/ops/collections/page.tsx",
  "src/components/ops/collections-tables.tsx",
  ...readdirSync(app("src/components/ops/collections")).filter((f) => /\.tsx?$/.test(f)).map((f) => `src/components/ops/collections/${f}`),
];
const s02Hits = COLLECTIONS_RENDER.filter((f) => s02Leaks(read(f)).length > 0);
check(s02Hits.length === 0, `trang Thu thập không đọc trường S02 (${COLLECTIONS_RENDER.length} tệp)${s02Hits.length ? `: ${s02Hits.join(", ")}` : ""}`);
{
  const sao = read("src/components/ops/collections/sync-activity.tsx").replace('listings: ["s01Seen"]', 'listings: ["s01Seen", "s02Listings"]');
  check(s02Leaks(sao).length > 0, "chiều đỏ luật S02: bản sao sync-activity.tsx có airdnaListings → báo sync-activity.tsx");
}

console.log(fails.length === 0 ? "\nportal-compliance: ĐẠT" : `\nportal-compliance: ${fails.length} vi phạm`);
process.exit(fails.length === 0 ? 0 : 1);
