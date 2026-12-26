/**
 * PB30 (`_acceptance/tai-lieu-data-api-tham-chieu-chinh-sach`): năm trang tham chiếu và chính sách của `/docs`.
 *
 * Test THUẦN — không DB: `DATABASE_URL` trỏ một cổng chết, `DATA_API_AUTH=db`. Mọi lời gọi đi qua app thật (`src/app.ts`).
 * Mỗi hàm soát nhận vật đã dựng (HTML, bản sao mã nguồn, bản sao danh sách) để chiều đỏ chạy trên CÙNG khuôn với chiều xanh.
 * Chạy (từ gốc monorepo): `cd data-api && node --import tsx --test test/docs-tham-chieu.test.ts`
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

delete process.env.DATA_API_KEYS;
process.env.NODE_ENV = "test";
process.env.DATA_API_AUTH = "db";
process.env.DATA_API_ENVIRONMENT = "live"; // PB31: chế độ db bắt bản chạy khai loại
process.env.DATABASE_URL = "postgres://127.0.0.1:1/pb30"; // cổng chết — trang nào chạm DB là lộ ngay

const { pool } = await import("../src/db/client.js");
let soTruyVan = 0;
const queryGoc = pool.query.bind(pool);
const connectGoc = pool.connect.bind(pool);
(pool as any).query = (...a: any[]) => { soTruyVan++; return (queryGoc as any)(...a); };
(pool as any).connect = (...a: any[]) => { soTruyVan++; return (connectGoc as any)(...a); };

const app = (await import("../src/app.js")).default;
const { API_VERSION } = await import("../src/app.js");
const { DATA_LAYERS, ROUTE_LAYERS } = await import("../src/contract/route-layers.js");
const kk = await import("../src/lib/khoa-khach.js");
const { TRANG_DOCS } = await import("../src/docs/khung.js");
const { TRANG_THAM_CHIEU, MA_LOI_DAY_DU, NHAT_KY, DAU_HAN_MUC } = await import("../src/docs/tham-chieu.js");

after(async () => {
  await pool.end();
});

const DAY = dirname(fileURLToPath(import.meta.url)); // data-api/test
const DATA_API = resolve(DAY, "..");
const GOC_KHO = resolve(DATA_API, "..");
const TRANG_MOI = [...TRANG_THAM_CHIEU.keys()];
/** Trang có đường riêng trong router (PB29): đọc từ `app.routes`, không ghi tay — đường hứng `/docs/*` không tính. */
const TRANG_PB29 = [...new Set(app.routes.filter((r) => r.method === "GET" && /^\/docs(\/[^*]*)?$/.test(r.path)).map((r) => r.path))];

function boThoat(s: string): string {
  return s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}
/** Chữ trần của HTML: bỏ script, style, thẻ; bỏ thoát; gộp khoảng trắng. */
function chuTran(html: string): string {
  return boThoat(html.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}
async function lay(duong: string, init?: RequestInit) {
  const r = await app.request(duong, init);
  return { status: r.status, loai: r.headers.get("content-type") ?? "", headers: r.headers, html: await r.text() };
}

// ── AC-1 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
/** Điều hướng của một trang: đủ mọi href của thanh điều hướng, đúng một mục đang xem và đó là chính trang. */
function soatDieuHuong(duong: string, html: string, hrefs: readonly string[]): string[] {
  const loi: string[] = [];
  const nav = /<nav\b[\s\S]*?<\/nav>/.exec(html)?.[0] ?? "";
  for (const h of hrefs) if (!nav.includes(`href="${h}"`)) loi.push(`PB30 điều hướng thiếu: ${duong} ${h}`);
  const hienTai = [...nav.matchAll(/<a href="([^"]+)" aria-current="page">/g)].map((m) => m[1]);
  if (hienTai.length !== 1 || hienTai[0] !== duong) loi.push(`PB30 điều hướng thiếu: ${duong} aria-current=${hienTai.join(",") || "không có"}`);
  return loi;
}
/** Danh sách cho phép: mỗi mục dựng được một trang HTML; tập trang phục vụ (PB29 + danh sách) BẰNG tập href của thanh điều hướng. */
function soatDanhSach(ds: ReadonlyMap<string, unknown>, nav: readonly string[]): string[] {
  const loi: string[] = [];
  for (const [d, f] of ds) {
    let html = "";
    try {
      html = typeof f === "function" ? String(f("http://localhost:3001", "0.0.0")) : "";
    } catch {
      html = "";
    }
    if (!/^<!doctype html>/i.test(html)) loi.push(`PB30 danh sách cho phép có mục không trang: ${d}`);
  }
  const phucVu = new Set([...TRANG_PB29, ...ds.keys()]);
  for (const d of phucVu) if (!nav.includes(d)) loi.push(`PB30 trang ngoài điều hướng: ${d}`);
  for (const d of nav) if (!phucVu.has(d)) loi.push(`PB30 trang ngoài điều hướng: ${d}`);
  return loi;
}

test("PB30-AC-1 năm trang", async () => {
  const loi: string[] = [];
  const nav = TRANG_DOCS.map((t) => t.duong as string);
  if (nav.length !== 9) loi.push(`PB30 điều hướng không đủ chín mục: ${nav.length}`);
  for (const d of TRANG_MOI) {
    const r = await lay(d);
    if (r.status !== 200 || !r.loai.startsWith("text/html")) {
      loi.push(`PB30 trang sai: ${d} ${r.status}`);
      continue;
    }
    loi.push(...soatDieuHuong(d, r.html, nav));
  }
  // Mọi trang của thanh điều hướng trả 200 thật (đo, không suy từ danh sách).
  for (const d of nav) if ((await lay(d)).status !== 200) loi.push(`PB30 trang ngoài điều hướng: ${d} trả khác 200`);
  for (const d of ["/docs/khong-co", "/docs/errors/", "/docs/ERRORS", "/docs/errors/x"]) {
    const r = await lay(d);
    const than = (() => { try { return JSON.parse(r.html); } catch { return null; } })();
    if (r.status !== 404 || than?.error?.code !== "NOT_FOUND") loi.push(`PB30 đường lạ không 404: ${d} ${r.status}`);
  }
  loi.push(...soatDanhSach(TRANG_THAM_CHIEU, nav));
  // Chiều đỏ cùng khuôn: mục danh sách không có hàm dựng; bỏ một href khỏi thanh điều hướng.
  const dsDo = new Map<string, unknown>([...TRANG_THAM_CHIEU, ["/docs/thu", undefined]]);
  const doDs = soatDanhSach(dsDo, nav);
  if (!doDs.includes("PB30 danh sách cho phép có mục không trang: /docs/thu") || !doDs.includes("PB30 trang ngoài điều hướng: /docs/thu")) {
    loi.push(`PB30 chiều đỏ danh sách không đỏ: ${doDs.join(" | ")}`);
  }
  const hLoi = (await lay("/docs/errors")).html.replace('href="/docs/terms"', 'href="/x"');
  if (!soatDieuHuong("/docs/errors", hLoi, nav).includes("PB30 điều hướng thiếu: /docs/errors /docs/terms")) loi.push("PB30 chiều đỏ điều hướng không đỏ");
  assert.deepEqual(loi, [], `\n${loi.join("\n")}`);
});

// ── AC-2 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
test("PB30-AC-2 không qua khoá", async () => {
  const loi: string[] = [];
  const truoc = soTruyVan;
  for (const d of TRANG_MOI) {
    const tron = await lay(d);
    const r = await lay(d, { headers: { Authorization: "Bearer vnre_live_sai" } });
    if (r.status !== 200) loi.push(`PB30 trang qua khoá: ${d} ${r.status}`);
    for (const dau of ["X-RateLimit-Limit", "X-RateLimit-Remaining"]) if (r.headers.has(dau)) loi.push(`PB30 trang qua khoá: ${d} ${dau}`);
    const thamSo = await lay(`${d}?x=1&version=9`);
    if (thamSo.status !== 200 || thamSo.html !== tron.html) loi.push(`PB30 trang đổi theo tham số: ${d}`);
  }
  if (soTruyVan !== truoc) loi.push(`PB30 trang qua khoá: ${soTruyVan - truoc} truy vấn`);
  // Đối chứng dương cùng lượt: khoá lạ trên đường dữ liệu làm tầng khoá tra kho khoá → bộ đếm phải tăng.
  const truocDuong = soTruyVan;
  await lay("/v1/markets", { headers: { Authorization: `Bearer vnre_live_doi_chung_${Date.now()}` } });
  if (soTruyVan <= truocDuong) loi.push("PB30 bộ đếm truy vấn không đếm");
  assert.deepEqual(loi, [], `\n${loi.join("\n")}`);
});

// ── AC-3 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
/**
 * Ba chuỗi cùng khuôn mã mà không phải mã lỗi (câu SQL). Design doc từng xếp `MERGED` vào đây — sai: properties.ts phát nó
 * (404, kèm `mergedInto`); vòng 1 (E14) bắt, dòng sổ revisit sau Cổng Phạm vi ghi việc đổi.
 */
const KHONG_PHAI_LOI = new Set(["BEGIN", "COMMIT", "ROLLBACK"]);
const KHUON_MA = /(["'`])([A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+|[A-Z]{4,})\1/g;
const KHUON_HTTP = /\b([45]\d\d)\b/g;

function docNguon(): Map<string, string> {
  const m = new Map<string, string>();
  const di = (thuMuc: string) => {
    for (const e of readdirSync(thuMuc, { withFileTypes: true })) {
      const p = join(thuMuc, e.name);
      if (e.isDirectory()) {
        if (relative(DATA_API, p) !== join("src", "docs")) di(p);
      } else if (p.endsWith(".ts")) m.set(relative(DATA_API, p), readFileSync(p, "utf8"));
    }
  };
  di(join(DATA_API, "src"));
  return m;
}

/**
 * Rút (code → tập mã HTTP) từ chỗ phát. Một chuỗi khuôn mã (ba loại nháy) là mã lỗi khi dòng của nó là chỗ phát — có khoá `code`
 * hay lời gọi `loi(` — hoặc nó là giá trị của một hằng (`const TEN = "…"`, `const TEN = { code: "…" }`) mà tên hằng được dùng ở
 * chỗ phát (`code: TEN`, `...TEN`, `error: TEN`). Mã HTTP lấy trong cửa sổ bốn dòng từ chỗ phát — tức cùng lời
 * `c.json(…, status)` hay `loi(c, status, …)`; hằng thì lấy ở mọi chỗ dùng tên. Không bảng code→HTTP viết tay.
 */
function rutMaLoi(nguon: ReadonlyMap<string, string>): Map<string, Set<number>> {
  const dong = [...nguon].map(([tep, s]) => ({ tep, ds: s.split("\n") }));
  const CHO_PHAT = /\bcode\b|\bloi\(/;
  const DUNG_HANG = (ten: string) => new RegExp(`(\\bcode\\s*:\\s*|\\.\\.\\.|\\berror\\s*:\\s*)${ten}\\b`);
  /**
   * Mã HTTP của CÙNG lời phát chứa chuỗi ở (dòng i, cột cot): `loi(c, NNN, …)` → NNN đứng trước mã; `c.json(…, NNN)` → số
   * ĐẦU TIÊN sau mã, chỉ tới hết câu lệnh (dòng kết bằng `;`, tối đa bốn dòng). Số khác trong cửa sổ không được tính.
   */
  const cuaSo = (ds: string[], i: number, cot = 0) => {
    const http = new Set<number>();
    const truoc = /\bloi\(\s*c\s*,\s*(\d{3})\s*,\s*$/.exec(ds[i].slice(0, cot));
    if (truoc) return http.add(Number(truoc[1])), http;
    for (let j = i; j < Math.min(ds.length, i + 4); j++) {
      const l = j === i ? ds[j].slice(cot) : ds[j];
      const m = /\b([45]\d\d)\b/.exec(l);
      if (m) return http.add(Number(m[1])), http;
      if (/;\s*(\/\/.*)?$/.test(l)) break;
    }
    // Mã gán vào biến cục bộ (`const error = { code: "…" };`, `const code = … "…";`) rồi biến ấy đi vào lời phát ở vài dòng
    // sau: theo biến, lấy số đầu tiên sau tên biến trên dòng phát.
    const bien = /\bconst\s+([a-z]\w*)\s*=/.exec(ds[i])?.[1];
    if (bien) {
      const re = new RegExp(`\\b${bien}\\b`);
      for (let j = i + 1; j < Math.min(ds.length, i + 5); j++) {
        const k = ds[j].search(re);
        if (k < 0) continue;
        const m = /\b([45]\d\d)\b/.exec(ds[j].slice(k));
        if (m) http.add(Number(m[1]));
      }
    }
    return http;
  };
  /** Tên hằng mà dòng i là giá trị của nó: cùng dòng `const TEN = "…"`, hoặc dòng i nằm trong `const TEN = {` chưa đóng. */
  const hangCua = (ds: string[], i: number): string | undefined => {
    const cung = /\bconst\s+([A-Z][A-Z0-9_]*)\s*(?::[^=]*)?=\s*["'`]/.exec(ds[i]);
    if (cung) return cung[1];
    for (let j = i - 1; j >= Math.max(0, i - 3); j--) {
      if (/^\s*}/.test(ds[j])) return undefined;
      const mo = /\bconst\s+([A-Z][A-Z0-9_]*)\s*(?::[^=]*)?=\s*\{\s*$/.exec(ds[j]);
      if (mo) return mo[1];
    }
    return undefined;
  };
  const kq = new Map<string, Set<number>>();
  for (const { ds } of dong) {
    ds.forEach((l, i) => {
      for (const m of l.matchAll(KHUON_MA)) {
        const code = m[2];
        if (KHONG_PHAI_LOI.has(code)) continue;
        const ten = hangCua(ds, i);
        const tap = new Set<number>();
        let laMa = false;
        if (ten) {
          const re = DUNG_HANG(ten);
          for (const d2 of dong) {
            d2.ds.forEach((l2, k) => {
              if (!re.test(l2)) return;
              laMa = true;
              for (const h of cuaSo(d2.ds, k, l2.search(re))) tap.add(h);
            });
          }
        }
        if (CHO_PHAT.test(l) && !ten) {
          laMa = true;
          for (const h of cuaSo(ds, i, m.index ?? 0)) tap.add(h);
        }
        if (!laMa) continue;
        const cu = kq.get(code) ?? new Set<number>();
        for (const h of tap) cu.add(h);
        kq.set(code, cu);
      }
    });
  }
  return kq;
}

/** Bảng mã trên trang: mỗi dòng `<tr data-code="X"><td><code>HTTP</code>`. */
function bangTrang(html: string): { code: string; status: number }[] {
  return [...html.matchAll(/<tr data-code="([^"]+)"><td><code>(\d+)<\/code>/g)].map((m) => ({ code: m[1], status: Number(m[2]) }));
}

function soatMaLoi(rut: Map<string, Set<number>>, html: string): string[] {
  const loi: string[] = [];
  const bang = bangTrang(html);
  const dem = new Map<string, number>();
  for (const b of bang) dem.set(b.code, (dem.get(b.code) ?? 0) + 1);
  for (const code of rut.keys()) if (!dem.has(code)) loi.push(`PB30 trang mã lỗi thiếu: ${code}`);
  for (const [code, n] of dem) {
    if (!rut.has(code)) loi.push(`PB30 trang mã lỗi thừa: ${code}`);
    if (n !== 1) loi.push(`PB30 mã lỗi lặp trên trang: ${code} ×${n}`);
  }
  for (const b of bang) {
    const tap = rut.get(b.code);
    if (!tap) continue;
    if (tap.size === 0) loi.push(`PB30 không rút được HTTP: ${b.code}`);
    else if (!tap.has(b.status)) loi.push(`PB30 mã HTTP lệch: ${b.code}`);
  }
  return loi;
}

test("PB30-AC-3 mã lỗi", async () => {
  const loi: string[] = [];
  const nguon = docNguon();
  const rut = rutMaLoi(nguon);
  // Đối chứng dương của bộ rút: đủ cỡ đã đếm ở design doc và có ba mã 503 PB29 ghi Known limits.
  if (rut.size < 18) loi.push(`PB30 bộ rút mã thiếu: ${rut.size} < 18`);
  for (const c of ["AUTH_UNAVAILABLE", "USAGE_UNAVAILABLE", "ROUTE_LAYER_NOT_DECLARED", "MERGED"]) if (!rut.has(c)) loi.push(`PB30 bộ rút mã thiếu: ${c}`);
  const trang = await lay("/docs/errors");
  loi.push(...soatMaLoi(rut, trang.html));
  if (bangTrang(trang.html).length !== MA_LOI_DAY_DU.length) loi.push("PB30 bảng trang lệch MA_LOI_DAY_DU");
  if (!(await lay("/docs/authentication")).html.includes('href="/docs/errors"')) loi.push("PB30 trang Xác thực không dẫn sang Mã lỗi");
  // Chiều đỏ: cài hai mã mới (nháy kép, nháy đơn) vào bản sao nguồn; đổi HTTP một dòng trong bản sao trang.
  const saoNguon = new Map(nguon);
  saoNguon.set("src/routes/__thu.ts", `export const x = (c: any) => loi(c, 400, "PB30_MA_THU", "x");\nexport const y = (c: any) => c.json({ error: { code: 'PB30_MA_NHAY_DON' } }, 409);\n`);
  const doMa = soatMaLoi(rutMaLoi(saoNguon), trang.html);
  for (const c of ["PB30_MA_THU", "PB30_MA_NHAY_DON"]) if (!doMa.includes(`PB30 trang mã lỗi thiếu: ${c}`)) loi.push(`PB30 chiều đỏ mã mới không đỏ: ${c}`);
  const doHttp = soatMaLoi(rut, trang.html.replace('<tr data-code="GONE"><td><code>410</code>', '<tr data-code="GONE"><td><code>404</code>'));
  if (!doHttp.includes("PB30 mã HTTP lệch: GONE")) loi.push("PB30 chiều đỏ HTTP không đỏ");
  // Chiều đỏ: bỏ dòng MERGED khỏi bản sao trang → thiếu MERGED.
  const boMerged = trang.html.replace(/<tr data-code="MERGED">[\s\S]*?<\/tr>\n?/, "");
  if (!soatMaLoi(rut, boMerged).includes("PB30 trang mã lỗi thiếu: MERGED")) loi.push("PB30 chiều đỏ MERGED không đỏ");
  // Chiều đỏ ghép đúng lời phát: số HTTP khác đứng gần (câu lệnh sau) không được tính cho mã.
  const ganSai = new Map(nguon);
  ganSai.set("src/routes/__gan.ts", `export const x = (c: any) => c.json({ error: { code: "PB30_GAN" } }, 418);\nconst khac = 404;\n`);
  const trangGan = trang.html.replace("</tbody>", '<tr data-code="PB30_GAN"><td><code>404</code></td><td></td><td></td></tr>\n</tbody>');
  if (!soatMaLoi(rutMaLoi(ganSai), trangGan).includes("PB30 mã HTTP lệch: PB30_GAN")) loi.push("PB30 chiều đỏ ghép lời phát không đỏ");
  assert.deepEqual(loi, [], `\n${loi.join("\n")}`);
});

// ── AC-4 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
function soatLop(html: string): string[] {
  const loi: string[] = [];
  const chu = chuTran(html);
  for (const [lop, mo] of Object.entries(DATA_LAYERS)) if (!chu.includes(mo)) loi.push(`PB30 lớp thiếu: ${lop}`);
  // Mỗi đường phải nằm ĐÚNG dòng của lớp nó (so trong ô <code> của dòng, không so cả trang: đường này có thể là tiền tố đường kia).
  const dong = new Map([...html.matchAll(/<tr><td><strong>(L\d)<\/strong>[\s\S]*?<\/tr>/g)].map((m) => [m[1], new Set([...m[0].matchAll(/<code>([^<]+)<\/code>/g)].map((x) => boThoat(x[1])))]));
  for (const [k, lop] of Object.entries(ROUTE_LAYERS)) {
    if (lop === "none") continue;
    const duong = k.replace(/^GET /, "");
    if (!dong.get(lop)?.has(duong)) loi.push(`PB30 đường của lớp thiếu: ${duong} ở ${lop}`);
  }
  return loi;
}

test("PB30-AC-4 lớp và hạn mức", async () => {
  const loi: string[] = [];
  const { html } = await lay("/docs/layers-and-quotas");
  loi.push(...soatLop(html));
  const chu = chuTran(html);
  const ma = readFileSync(join(DATA_API, "src/middleware/quota.ts"), "utf8") + readFileSync(join(DATA_API, "src/lib/lien-he.ts"), "utf8");
  // Danh sách viết trước, không lấy từ hằng của chính mô-đun đang kiểm (vòng 2, mục ngoài hợp đồng mức thấp).
  const DAU_VIET_TRUOC = ["X-RateLimit-Limit", "X-RateLimit-Remaining", "Retry-After", "X-Contact-Limit", "X-Contact-Remaining"];
  if (JSON.stringify([...DAU_HAN_MUC]) !== JSON.stringify(DAU_VIET_TRUOC)) loi.push(`PB30 đầu hạn mức lệch danh sách viết trước: ${DAU_HAN_MUC.join(", ")}`);
  for (const dau of DAU_VIET_TRUOC) {
    if (!chu.includes(dau)) loi.push(`PB30 đầu hạn mức thiếu trên trang: ${dau}`);
    if (!ma.includes(`"${dau}"`)) loi.push(`PB30 đầu hạn mức không có trong mã: ${dau}`);
  }
  const soTran = (t: string) => /\d[\d.,]*\s*(lượt|tin|lời gọi)|(trần|hạn mức)[^.\d]{0,20}?\b(?![1-5]\d\d\b)\d{2,}/i.test(t);
  if (soTran(chu)) loi.push("PB30 trang in con số trần");
  // Chiều đỏ hai dạng: số trước chữ, số sau chữ «trần».
  if (!soTran(chu + " Mỗi ngày 1.000 lượt.") || !soTran(chu + " Trần mặc định là 5000.")) loi.push("PB30 chiều đỏ con số trần không đỏ");
  // Chiều đỏ: bỏ mô tả lớp L1 khỏi bản sao trang.
  if (!soatLop(html.split(DATA_LAYERS.L1).join("")).includes("PB30 lớp thiếu: L1")) loi.push("PB30 chiều đỏ lớp không đỏ");
  // Chiều đỏ quan hệ đường ↔ lớp: chuyển một đường của L1 sang dòng L2 trong bản sao.
  const [k1] = Object.entries(ROUTE_LAYERS).find(([, l]) => l === "L1") ?? [""];
  const d1 = k1.replace(/^GET /, "");
  const dongL1 = /<tr><td><strong>L1<\/strong>[\s\S]*?<\/tr>/.exec(html)?.[0] ?? "";
  const dongL2 = /<tr><td><strong>L2<\/strong>[\s\S]*?<\/tr>/.exec(html)?.[0] ?? "";
  const doi = html.replace(dongL1, dongL1.replace(`<code>${d1}</code>`, "")).replace(dongL2, dongL2.replace("</td></tr>", `<br><code>${d1}</code></td></tr>`));
  if (!soatLop(doi).includes(`PB30 đường của lớp thiếu: ${d1} ở L1`)) loi.push("PB30 chiều đỏ đường sai lớp không đỏ");
  assert.deepEqual(loi, [], `\n${loi.join("\n")}`);
});

// ── AC-4 (vòng 3): câu «lời gọi nào được đếm» cùng nghĩa với câu chuẩn PB35 trong /openapi.json ──────────────────────
/** Mã HTTP, tên mã lỗi (VIẾT_HOA_GẠCH) và đường (/…) nêu trong một đoạn chữ. */
function moc(t: string): Set<string> {
  return new Set([...t.matchAll(/\b[45]\d\d\b|\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b|(?<![\w.])\/[a-z][\w./-]*[\w]/g)].map((m) => m[0]));
}
/**
 * So đoạn trên trang với mô tả `usage.calls` của /v1/me (câu chuẩn PB35, đọc từ spec, không chép tay), tách hai vế «được đếm» /
 * «không được đếm»: vế không đếm của trang nêu ĐÚNG các mốc của spec (spec nói «this endpoint» ⇔ trang nêu /v1/me); vế đếm của
 * trang chứa mọi mốc vế đếm của spec; không tên mã hay đường nào đứng ở vế đếm bên này mà ở vế không đếm bên kia.
 */
function soatCauDem(doan: string, chuan: string): string[] {
  const loi: string[] = [];
  const [specDem, specKhong = ""] = chuan.split(/Not counted:/);
  const [trangDem, trangKhong = ""] = doan.split(/Không được đếm:/);
  const mSpecDem = moc(specDem), mSpecKhong = moc(specKhong), mTrangDem = moc(trangDem), mTrangKhong = moc(trangKhong);
  if (/this endpoint/.test(specKhong)) mSpecKhong.add("/v1/me");
  for (const x of mSpecKhong) if (!mTrangKhong.has(x)) loi.push(`PB30 câu đếm thiếu vế không đếm: ${x}`);
  for (const x of mTrangKhong) if (!mSpecKhong.has(x)) loi.push(`PB30 câu đếm thừa vế không đếm: ${x}`);
  for (const x of mSpecDem) if (!mTrangDem.has(x)) loi.push(`PB30 câu đếm thiếu vế đếm: ${x}`);
  for (const x of mTrangDem) if (!/^\d/.test(x) && mSpecKhong.has(x)) loi.push(`PB30 câu đếm ngược nghĩa: ${x}`);
  return loi;
}

test("PB30-AC-4 câu đếm khớp câu chuẩn PB35", async () => {
  const loi: string[] = [];
  const spec = (await (await app.request("/openapi.json")).json()) as any;
  const tim = (o: any): string | undefined => {
    if (!o || typeof o !== "object") return undefined;
    if (o.calls?.description && /Not counted:/.test(o.calls.description)) return o.calls.description;
    for (const v of Object.values(o)) { const r = tim(v); if (r) return r; }
    return undefined;
  };
  const chuan = tim(spec.paths?.["/v1/me"]) ?? tim(spec.components);
  if (!chuan) loi.push("PB30 không thấy câu chuẩn PB35 trong /openapi.json");
  const { html } = await lay("/docs/layers-and-quotas");
  const doan = chuTran(/<p><strong>Lời gọi nào được đếm\.<\/strong>[\s\S]*?<\/p>/.exec(html)?.[0] ?? "");
  if (!doan) loi.push("PB30 trang thiếu đoạn lời gọi nào được đếm");
  if (chuan && doan) {
    loi.push(...soatCauDem(doan, chuan));
    // Chiều đỏ 1: chữ vòng 2 (gom «401, 403, 503» vào vế không đếm) → thừa mốc.
    const vong2 = "Được đếm: … 404 … 410 … Không được đếm: bị từ chối trước hoặc tại bước hạn mức (401, 403, 429 DAILY_QUOTA_EXCEEDED, 503 kể cả USAGE_UNAVAILABLE), GET /v1/me, /health, /openapi.json, /docs.";
    if (!soatCauDem(vong2, chuan).includes("PB30 câu đếm thừa vế không đếm: 401")) loi.push("PB30 chiều đỏ câu đếm vòng 2 không đỏ");
    // Chiều đỏ 2: chuyển DIRECTORY_UNAVAILABLE sang vế không đếm → thừa; bỏ USAGE_UNAVAILABLE khỏi vế không đếm → thiếu.
    const [dem, khong] = doan.split(/Không được đếm:/);
    if (!soatCauDem(`${dem}Không được đếm:${khong} DIRECTORY_UNAVAILABLE`, chuan).includes("PB30 câu đếm thừa vế không đếm: DIRECTORY_UNAVAILABLE")) loi.push("PB30 chiều đỏ câu đếm thừa không đỏ");
    if (!soatCauDem(`${dem}Không được đếm:${khong.split("USAGE_UNAVAILABLE").join("")}`, chuan).includes("PB30 câu đếm thiếu vế không đếm: USAGE_UNAVAILABLE")) loi.push("PB30 chiều đỏ câu đếm thiếu không đỏ");
    // Chiều đỏ 3: nêu 429 DAILY_QUOTA_EXCEEDED ở vế đếm → ngược nghĩa.
    if (!soatCauDem(`${dem} DAILY_QUOTA_EXCEEDED Không được đếm:${khong}`, chuan).includes("PB30 câu đếm ngược nghĩa: DAILY_QUOTA_EXCEEDED")) loi.push("PB30 chiều đỏ câu đếm ngược không đỏ");
  }
  assert.deepEqual(loi, [], `\n${loi.join("\n")}`);
});

// ── AC-5 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
/** Quan hệ hai chiều: trang nhắc `/v1/me` ⇔ `paths` của `/openapi.json` có `/v1/me`. */
function soatMe(html: string, spec: { paths?: Record<string, unknown> }): string[] {
  const coTrang = chuTran(html).includes("/v1/me");
  const coSpec = Object.prototype.hasOwnProperty.call(spec.paths ?? {}, "/v1/me");
  if (coTrang && !coSpec) return ["PB30 trang nhắc đường không có: /v1/me"];
  if (!coTrang && coSpec) return ["PB30 trang thiếu /v1/me"];
  return [];
}

test("PB30-AC-5 trỏ /v1/me", async () => {
  const loi: string[] = [];
  const spec = (await (await app.request("/openapi.json")).json()) as { paths?: Record<string, unknown> };
  // Tiền điều kiện: PB28 đã vào main — thiếu thì lượt chấm này không có nghĩa.
  if (!spec.paths?.["/v1/me"]) loi.push("PB30 chấm trước PB28");
  const { html } = await lay("/docs/layers-and-quotas");
  loi.push(...soatMe(html, spec));
  const chu = chuTran(html);
  if (!/GET \/v1\/me/.test(chu) || !/lớp dữ liệu được mở, trần lượt gọi/.test(chu) || !/lượt đã dùng hôm nay/.test(chu)) {
    loi.push("PB30 trang không dẫn khách dùng /v1/me xem lớp, trần, lượt đã dùng");
  }
  // Chiều đỏ cả hai phía trên bản sao: bỏ /v1/me khỏi spec khi trang có nhắc; trang không nhắc khi spec có.
  const { "/v1/me": _bo, ...conLai } = spec.paths ?? {};
  if (!soatMe(html, { paths: conLai }).includes("PB30 trang nhắc đường không có: /v1/me")) loi.push("PB30 chiều đỏ spec thiếu không đỏ");
  if (!soatMe(html.split("/v1/me").join("/v1/x"), spec).includes("PB30 trang thiếu /v1/me")) loi.push("PB30 chiều đỏ trang thiếu không đỏ");
  assert.deepEqual(loi, [], `\n${loi.join("\n")}`);
});

// ── AC-6 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
function ngayCommitVN(sha: string): string | null {
  try {
    execFileSync("git", ["cat-file", "-e", `${sha}^{commit}`], { cwd: GOC_KHO, stdio: "ignore" });
    return execFileSync("git", ["show", "-s", "--format=%ad", "--date=format-local:%Y-%m-%d", sha], {
      cwd: GOC_KHO,
      encoding: "utf8",
      env: { ...process.env, TZ: "Asia/Ho_Chi_Minh" },
    }).trim();
  } catch {
    return null;
  }
}

/** Commit ĐẶT phiên bản: chuỗi `"<v>"` có trong data-api/src ở cây commit và KHÔNG có ở cha thứ nhất. */
function datPhienBan(sha: string, v: string): boolean {
  const co = (rev: string) => {
    try {
      execFileSync("git", ["grep", "-q", "-F", `"${v}"`, rev, "--", "data-api/src"], { cwd: GOC_KHO, stdio: "ignore" });
      return true;
    } catch {
      return false;
    }
  };
  return co(sha) && !co(`${sha}^1`);
}

function soatNhatKy(nk: readonly { version: string; ngay: string; commit: string }[], phienBan: string): string[] {
  const loi: string[] = [];
  if (nk[0]?.version !== phienBan) loi.push(`PB30 nhật ký thiếu phiên bản: ${phienBan}`);
  const ds = nk.map((m) => m.version);
  if (new Set(ds).size !== ds.length) loi.push("PB30 nhật ký trùng phiên bản");
  for (let i = 1; i < nk.length; i++) if (!(nk[i - 1].ngay > nk[i].ngay)) loi.push(`PB30 nhật ký sai thứ tự: ${nk[i].version}`);
  for (const m of nk) if (ngayCommitVN(m.commit) !== m.ngay || !datPhienBan(m.commit, m.version)) loi.push(`PB30 nhật ký trỏ commit sai: ${m.version}`);
  return loi;
}

test("PB30-AC-6 nhật ký", async () => {
  const loi: string[] = [];
  loi.push(...soatNhatKy(NHAT_KY, API_VERSION));
  if (!chuTran((await lay("/docs/changelog")).html).includes(API_VERSION)) loi.push("PB30 trang nhật ký không hiện API_VERSION");
  // Chiều đỏ: phiên bản giả; ngày lệch commit.
  if (!soatNhatKy(NHAT_KY, "9.9.9").includes("PB30 nhật ký thiếu phiên bản: 9.9.9")) loi.push("PB30 chiều đỏ phiên bản không đỏ");
  const lech = NHAT_KY.map((m, i) => (i === 0 ? { ...m, ngay: "2026-01-01" } : m));
  if (!soatNhatKy(lech, API_VERSION).includes(`PB30 nhật ký trỏ commit sai: ${NHAT_KY[0].version}`)) loi.push("PB30 chiều đỏ commit không đỏ");
  // Chiều đỏ quan hệ: commit cùng ngày nhưng không đặt phiên bản (HT20 0d071008, 28/11, sau PB2) → đỏ.
  // Gắn vào mục 0.2.0 (PB41 thêm 0.3.0 lên đầu nên không còn là mục 0).
  const cungNgay = NHAT_KY.map((m) => (m.version === "0.2.0" ? { ...m, commit: "0d0710089" } : m));
  if (ngayCommitVN("0d0710089") !== NHAT_KY.find((m) => m.version === "0.2.0")?.ngay) loi.push("PB30 fixture chiều đỏ commit cùng ngày lệch ngày");
  if (!soatNhatKy(cungNgay, API_VERSION).includes("PB30 nhật ký trỏ commit sai: 0.2.0")) loi.push("PB30 chiều đỏ commit cùng ngày không đỏ");
  assert.deepEqual(loi, [], `\n${loi.join("\n")}`);
});

// ── AC-7 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
const DESIGN = join(GOC_KHO, "docs/superpowers/specs/2026-12-12-tai-lieu-data-api-tham-chieu-chinh-sach-design.md");

/** Năm đoạn Mạnh duyệt: khối trích `> **Tiêu đề.** …` trong mục «Điều khoản» của design doc. */
function doanDuyet(): { dau: string; chu: string }[] {
  const s = readFileSync(DESIGN, "utf8");
  const muc = s.split(/^### /m).find((m) => m.startsWith("Điều khoản")) ?? "";
  const doan: string[] = [];
  let cur: string[] = [];
  for (const l of muc.split("\n")) {
    if (!l.startsWith(">")) continue;
    const t = l.replace(/^>\s?/, "");
    if (t.trim() === "") {
      if (cur.length) doan.push(cur.join(" "));
      cur = [];
    } else cur.push(t.trim());
  }
  if (cur.length) doan.push(cur.join(" "));
  return doan.map((d) => {
    const chu = d.replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
    return { dau: /^\*\*([^*]+)\*\*/.exec(d)?.[1] ?? chu.slice(0, 20), chu };
  });
}

function soatDieuKhoan(html: string, duyet: { dau: string; chu: string }[]): string[] {
  const loi: string[] = [];
  const chu = chuTran(html);
  for (const d of duyet) if (!chu.includes(d.chu)) loi.push(`PB30 điều khoản lệch lời duyệt: ${d.dau}`);
  for (const cum of [/cam kết thời gian hoạt động/i, /bồi thường/i, /\bSLA\b/, /\b99\b/]) if (cum.test(chu)) loi.push(`PB30 điều khoản hứa: ${cum.source}`);
  return loi;
}

test("PB30-AC-7 điều khoản", async () => {
  const loi: string[] = [];
  const duyet = doanDuyet();
  if (duyet.length !== 5) loi.push(`PB30 khối duyệt không đủ năm đoạn: ${duyet.length}`);
  const { html } = await lay("/docs/terms");
  loi.push(...soatDieuKhoan(html, duyet));
  // Chiều đỏ: sửa một chữ trong đoạn L3 của bản sao trang.
  for (const hua of ["VNRE cam kết thời gian hoạt động 99,9%.", "VNRE bồi thường khi gián đoạn.", "Có SLA."]) {
    if (!soatDieuKhoan(html.replace("</main>", `<p>${hua}</p></main>`), duyet).some((x) => x.startsWith("PB30 điều khoản hứa"))) loi.push(`PB30 chiều đỏ cụm hứa không đỏ: ${hua}`);
  }
  const sua = html.replace("không bán hay chia sẻ số", "không bán số");
  if (!soatDieuKhoan(sua, duyet).includes("PB30 điều khoản lệch lời duyệt: Liên hệ người bán (lớp L3).")) loi.push("PB30 chiều đỏ điều khoản không đỏ");
  assert.deepEqual(loi, [], `\n${loi.join("\n")}`);
});

// ── PB41 AC-9 ───────────────────────────────────────────────────────────────────────────────────────────────────────────
const DESIGN_PB41 = join(GOC_KHO, "docs/superpowers/specs/2026-12-21-data-api-du-an-cho-inventory-design.md");

test("PB41-tai-lieu/dieu-khoan: đoạn «Danh bạ dự án.» đúng từng chữ đã duyệt, đứng ngay sau «Phạm vi dùng.»; năm đoạn cũ còn nguyên", async () => {
  const khoi = /<!-- DIEU-KHOAN-DU-AN -->\s*> ([\s\S]*?)\s*<!-- \/DIEU-KHOAN-DU-AN -->/.exec(readFileSync(DESIGN_PB41, "utf8"))?.[1] ?? "";
  const duyet = [{ dau: "Danh bạ dự án.", chu: khoi.replace(/\*\*|`/g, "").replace(/\s+/g, " ").trim() }];
  assert.ok(duyet[0].chu.startsWith("Danh bạ dự án. Bạn được lưu"), "tiền đề: đọc được khối duyệt");
  const { html } = await lay("/docs/terms");
  assert.deepEqual(soatDieuKhoan(html, [...duyet, ...doanDuyet()]), []);
  assert.deepEqual([...html.matchAll(/<p><strong>([^<]+)<\/strong>/g)].map((m) => m[1]),
    ["Phạm vi dùng.", "Danh bạ dự án.", "Liên hệ người bán (lớp L3).", "Hạn mức.", "Khoá.", "Nguồn dữ liệu."]);
  assert.deepEqual(soatDieuKhoan(html.replace("trong 30 ngày", "trong 60 ngày"), duyet), ["PB30 điều khoản lệch lời duyệt: Danh bạ dự án."]);
});

test("PB41-tai-lieu/nhat-ky: mục 0.3.0 nêu /v1/projects, updatedSince và hai thay đổi chưa ghi của bản đang chạy", () => {
  const chu = NHAT_KY.find((m) => m.version === "0.3.0")?.thay_doi.join(" ") ?? "";
  for (const x of ["/v1/projects", "updatedSince", "mergedInto", "RETIRED", "urn:vnre:upi:"]) assert.ok(chu.includes(x), `PB41 nhật ký 0.3.0 thiếu ${x}`);
});

/** PB42 AC-9: mục 0.3.1 nói đủ ba thay đổi mà bên gọi nhận. */
function soatNhatKyPB42(nk: readonly { version: string; thay_doi: string[] }[]): string[] {
  const chu = nk.find((m) => m.version === "0.3.1")?.thay_doi.join(" ");
  if (!chu) return ["PB42 nhật ký thiếu mục 0.3.1"];
  return ["dự án gần toà nhất", "<code>projectId</code>", "<code>complexName</code> của toà trong cụm đổi từ tên cụm sang tên phân khu", "<code>buildingCount</code>", "<code>unitCount</code>"]
    .filter((x) => !chu.includes(x)).map((x) => `PB42 nhật ký 0.3.1 thiếu: ${x}`);
}

test("PB42-tai-lieu/nhat-ky: mục 0.3.1 nêu dự án của toà treo sâu, tên phân khu thay tên cụm, hai số đếm", () => {
  assert.deepEqual(soatNhatKyPB42(NHAT_KY), []);
  assert.deepEqual(soatNhatKyPB42(NHAT_KY.filter((m) => m.version !== "0.3.1")), ["PB42 nhật ký thiếu mục 0.3.1"]);
});

/** DA83 AC-7: mục 0.3.2 nêu cả hai trường đổi nghĩa mà bên gọi nhận. */
function soatNhatKyDA83(nk: typeof NHAT_KY): string[] {
  const chu = nk.find((m) => m.version === "0.3.2")?.thay_doi.join(" ");
  if (!chu) return ["DA83 nhật ký thiếu mục 0.3.2"];
  return ["<code>subzoneCount</code>", "<code>complexName</code>", "<code>null</code>"].filter((x) => !chu.includes(x)).map((x) => `DA83 nhật ký 0.3.2 thiếu: ${x}`);
}
test("DA83-tai-lieu/nhat-ky: mục 0.3.2 trên trang nhật ký nêu subzoneCount và complexName", async () => {
  assert.deepEqual(soatNhatKyDA83(NHAT_KY), []);
  const chu = chuTran((await lay("/docs/changelog")).html);
  for (const x of ["0.3.2", "subzoneCount", "complexName"]) assert.ok(chu.includes(x), `DA83 trang nhật ký không hiện ${x}`);
  assert.deepEqual(soatNhatKyDA83(NHAT_KY.filter((m) => m.version !== "0.3.2")), ["DA83 nhật ký thiếu mục 0.3.2"]);
});

// ── AC-8 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
function soatTrangThai(html: string): string[] {
  const loi: string[] = [];
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)];
  if (scripts.some((m) => /\bsrc=/.test(m[1]))) loi.push("PB30 trạng thái nạp script ngoài");
  const trong = scripts.filter((m) => !/\bsrc=/.test(m[1]));
  if (trong.length !== 1) loi.push(`PB30 trạng thái có ${trong.length} khối script`);
  const ma = trong[0]?.[2] ?? "";
  if (/https?:\/\//.test(ma)) loi.push("PB30 trạng thái gọi địa chỉ tuyệt đối");
  if (!/fetch\("\/health"/.test(ma)) loi.push("PB30 trạng thái không gọi /health cùng gốc");
  if (!/<button\b[^>]*>Thử lại<\/button>/.test(html)) loi.push("PB30 trạng thái thiếu nút Thử lại");
  return loi;
}

test("PB30-AC-8 trạng thái", async () => {
  const loi: string[] = [];
  const { html } = await lay("/docs/status");
  loi.push(...soatTrangThai(html));
  const h = await app.request("/health");
  const than = (await h.json()) as any;
  if (h.status !== 200 || than?.status !== "ok" || than?.version !== API_VERSION) loi.push(`PB30 /health lệch: ${h.status} ${JSON.stringify(than)}`);
  // Chiều đỏ: địa chỉ tuyệt đối trong bản sao.
  if (!soatTrangThai(html.replace('fetch("/health"', 'fetch("https://vnre.io/health"')).includes("PB30 trạng thái gọi địa chỉ tuyệt đối")) {
    loi.push("PB30 chiều đỏ trạng thái không đỏ");
  }
  assert.deepEqual(loi, [], `\n${loi.join("\n")}`);
});

// ── AC-9 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
/** Từ cấm ra API (cùng danh sách docs.test.ts của PB29; hai dạng mang tên nguồn S03 kiểm ở bộ quét tên nguồn — luật PB5). */
const TU_CAM: [string, RegExp][] = [
  ["ngày sinh", /ngày sinh/i],
  ["giới tính", /giới tính/i],
  ["birth", /birth/i],
  ["gender", /gender/i],
  ["S02", /\bS02\b/],
  ["S08", /\bS08\b/],
];
// PB36 (Trong-4): rào dựng từ KHUON_KHOA của khoa-khach.ts (bỏ neo ^…$) như docs.test.ts — không chép tay khuôn.
const KHUON_KHOA = new RegExp(kk.KHUON_KHOA.source.slice(1, -1));

function soatChuCam(duong: string, html: string): string[] {
  const loi: string[] = [];
  let s = html;
  for (const mo of Object.values(DATA_LAYERS)) s = s.split(mo).join(" ");
  for (const [tu, re] of TU_CAM) if (re.test(s)) loi.push(`PB30 chữ cấm: ${tu} ở ${duong}`);
  if (KHUON_KHOA.test(s)) loi.push(`PB30 khuôn khoá trên trang: ${duong}`);
  return loi;
}

test("PB30-AC-9 chữ cấm", async () => {
  const loi: string[] = [];
  for (const d of TRANG_MOI) loi.push(...soatChuCam(d, (await lay(d)).html));
  // Chiều đỏ: cài «S08» vào bản sao trang.
  const sao = (await lay("/docs/errors")).html.replace("<h1>Mã lỗi</h1>", "<h1>Mã lỗi S08</h1>");
  if (!soatChuCam("/docs/errors", sao).includes("PB30 chữ cấm: S08 ở /docs/errors")) loi.push("PB30 chiều đỏ chữ cấm không đỏ");
  // Chiều đỏ của rào khoá: cấy một khoá thật và một khoá thử họ mới vào bản sao trang.
  for (const [loai, khoa] of [["thật", kk.taoKhoa()], ["thử", kk.taoKhoa(true)]] as const) {
    const saoKhoa = (await lay("/docs/errors")).html.replace("<h1>Mã lỗi</h1>", `<h1>Mã lỗi</h1><p>${khoa}</p>`);
    if (!soatChuCam("/docs/errors", saoKhoa).includes("PB30 khuôn khoá trên trang: /docs/errors")) loi.push(`PB30 chiều đỏ rào khoá ${loai} không đỏ`);
  }
  assert.deepEqual(loi, [], `\n${loi.join("\n")}`);
});
