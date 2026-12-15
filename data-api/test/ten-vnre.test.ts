/**
 * PB36 (`_acceptance/data-api-doi-ten-vnre`): sản phẩm mang tên VNRE Data API ở mọi chỗ khách đọc, khoá họ `vnre_`.
 *
 * Test THUẦN — không DB: `DATABASE_URL` trỏ một cổng chết. Danh sách trang đọc từ `TRANG_DOCS` và `app.routes`, danh sách tệp
 * đọc bằng `git ls-files data-api` — không chép tay. Chuỗi họ khoá cũ ghép lúc chạy (`CU`), để chính tệp này sạch.
 * Chạy (từ gốc monorepo): `cd data-api && node --import tsx --test test/ten-vnre.test.ts`
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, test } from "node:test";

delete process.env.DATA_API_KEYS;
process.env.NODE_ENV = "test";
process.env.DATA_API_AUTH = "db";
process.env.DATA_API_ENVIRONMENT = "live";
process.env.DATABASE_URL = "postgres://127.0.0.1:1/pb36"; // cổng chết

const { pool } = await import("../src/db/client.js");
const app = (await import("../src/app.js")).default;
const { TRANG_DOCS } = await import("../src/docs/khung.js");
const kk = await import("../src/lib/khoa-khach.js");

after(async () => {
  await pool.end();
});

const GOC = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
/** Họ khoá cũ và tên cũ, ghép lúc chạy (tệp này cũng đi ra kho công khai). */
const CU = "oh" + "k_";
const TEN_CU_CHU = "One" + "Hub";
const TEN_CU = new RegExp(`${TEN_CU_CHU}|${CU}`, "i");
const TEN = "VNRE Data API";

/**
 * Danh sách miễn của AC-3 — mỗi mục một chuỗi và một lý do. Cấm mục theo đường tệp và cấm mục họ khoá cũ.
 * PB37 (`_acceptance/data-api-doi-khong-gian-ma-nha` AC-5) đã đổi mã nhà sang `urn:vnre:upi:` và gỡ mục miễn mã nhà cũ: danh
 * sách nay rỗng; thêm mục mới phải kèm lý do.
 */
export const DANH_SACH_MIEN: { chuoi: string; ly_do: string }[] = [];

/** Cắt đúng các chuỗi miễn khỏi một dòng; trả phần còn lại và chuỗi miễn nào đã khớp. */
export function catMien(dong: string, mien = DANH_SACH_MIEN): { con: string; khop: string[] } {
  let con = dong;
  const khop: string[] = [];
  for (const m of mien) {
    if (con.includes(m.chuoi)) {
      khop.push(m.chuoi);
      con = con.split(m.chuoi).join(" ");
    }
  }
  return { con, khop };
}

/** Soát luật của chính danh sách miễn: không mục nào là đường tệp hay họ khoá cũ. */
export function soatMien(mien = DANH_SACH_MIEN): string[] {
  const loi: string[] = [];
  for (const m of mien) {
    if (/\//.test(m.chuoi) && !m.chuoi.startsWith("urn:")) loi.push(`PB36 miễn theo đường tệp: ${m.chuoi}`);
    if (m.chuoi.toLowerCase().includes(CU)) loi.push(`PB36 miễn họ khoá cũ: ${m.chuoi}`);
    if (!m.ly_do.trim()) loi.push(`PB36 miễn thiếu lý do: ${m.chuoi}`);
  }
  return loi;
}

/** Bỏ thoát HTML. */
function boThoat(s: string): string {
  return s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}

/**
 * Rào chống lộ khoá của PB29 (`docs.test.ts`) dựng từ `KHUON_KHOA` của khoa-khach.ts bằng đúng biểu thức dưới — ca AC-1 soát
 * nguồn docs.test.ts dùng chính biểu thức ấy, không chép tay khuôn.
 */
const BIEU_THUC_RAO = "new RegExp(kk.KHUON_KHOA.source.slice(1, -1), \"g\")";
const RAO_KHOA = new RegExp(kk.KHUON_KHOA.source.slice(1, -1), "g");
const coKhoaTrenTrang = (html: string) => (boThoat(html).match(RAO_KHOA) ?? []).length > 0;

const DO_DAI_KHOA = kk.taoKhoa().length;
/** Số độ dài được phép trong câu nói về khoá: cả khoá, phần ngẫu nhiên, tiền tố lưu. */
const SO_KHOA_HOP_LE = new Set([DO_DAI_KHOA, kk.taoKhoa(true).length, 43, kk.tienToKhoa(kk.taoKhoa()).length]);

/** Câu nói độ dài khoá (khoá/key ở gần một «N ký tự | N characters») mà số không khớp khuôn mới. */
export function soatSoKhoa(ten: string, chu: string): string[] {
  const loi: string[] = [];
  for (const m of chu.matchAll(/(\d+)\s*(?:ký tự|characters?|chars?)/gi)) {
    const gan = chu.slice(Math.max(0, (m.index ?? 0) - 80), (m.index ?? 0) + m[0].length);
    if (!/khoá|khóa|\bkey|key_prefix|tiền tố|prefix/i.test(gan)) continue;
    if (!SO_KHOA_HOP_LE.has(Number(m[1]))) loi.push(`PB36 độ dài khoá sai: ${ten} «${m[0]}»`);
  }
  return loi;
}

// ── AC-1 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
/** Soát một trang: tên mới ở <title>, đầu trang, chân trang; không tên cũ ngoài miễn; số độ dài khoá đúng. */
export function soatTrangVnre(duong: string, html: string): string[] {
  const loi: string[] = [];
  const title = /<title>([\s\S]*?)<\/title>/.exec(html)?.[1] ?? "";
  const dau = /<header\b[\s\S]*?<\/header>/.exec(html)?.[0] ?? "";
  const chan = /<footer\b[\s\S]*?<\/footer>/.exec(html)?.[0] ?? "";
  for (const [cho, s] of [["<title>", title], ["đầu trang", dau], ["chân trang", chan]] as const)
    if (!boThoat(s).includes(TEN)) loi.push(`PB36 thiếu tên mới ở ${cho}: ${duong}`);
  for (const dong of boThoat(html).split("\n")) if (TEN_CU.test(catMien(dong).con)) loi.push(`PB36 tên cũ trên trang: ${duong}`);
  loi.push(...soatSoKhoa(duong, boThoat(html)));
  return [...new Set(loi)];
}

test("PB36-AC-1 trang /docs mang tên VNRE Data API", async () => {
  const loi: string[] = [];
  const trongRouter = app.routes.filter((r) => r.method === "GET" && /^\/docs(\/[^*]*)?$/.test(r.path)).map((r) => r.path);
  const danhSach = TRANG_DOCS.map((t) => t.duong as string);
  for (const p of trongRouter) if (!danhSach.includes(p)) loi.push(`PB36 trang có trong router mà không trong TRANG_DOCS: ${p}`);
  const html: Record<string, string> = {};
  for (const d of danhSach) {
    const r = await app.request(d);
    html[d] = await r.text();
    if (r.status !== 200) loi.push(`PB36 trang không dựng được: ${d} ${r.status}`);
    loi.push(...soatTrangVnre(d, html[d]));
    if (coKhoaTrenTrang(html[d])) loi.push(`PB36 khuôn khoá trên trang: ${d}`);
  }
  // Chiều đỏ cùng fixture: tên cũ cấy vào một trang.
  const coTenCu = html["/docs"].replace("</main>", `${TEN_CU_CHU}</main>`);
  if (!soatTrangVnre("/docs", coTenCu).includes("PB36 tên cũ trên trang: /docs")) loi.push("PB36 hàm soát không bắt tên cũ");
  // Rào của PB29 dựng từ KHUON_KHOA, không chép tay; chiều đỏ: rào bắt cả hai họ mới cấy vào một trang.
  const nguonPb29 = readFileSync(join(GOC, "data-api/test/docs.test.ts"), "utf8");
  if (!nguonPb29.includes(`const KHUON_KHOA = ${BIEU_THUC_RAO};`)) loi.push("PB36 rào lộ khoá của PB29 không dựng từ KHUON_KHOA");
  for (const k of [kk.taoKhoa(), kk.taoKhoa(true)]) {
    const coKhoa = html["/docs/quickstart"].replace("Bearer YOUR_API_KEY", `Bearer ${k}`);
    if (!coKhoaTrenTrang(coKhoa)) loi.push(`PB36 rào lộ khoá không bắt họ ${k.slice(0, 10)}`);
  }
  assert.deepEqual(loi, [], `\n${loi.join("\n")}`);
});

// ── AC-2 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
export function soatOpenapi(spec: { info?: { title?: string } }): string[] {
  const loi: string[] = [];
  if (spec.info?.title !== TEN) loi.push("PB36 tên cũ trong openapi: info.title");
  if (TEN_CU.test(catMien(JSON.stringify(spec)).con)) loi.push("PB36 tên cũ trong openapi: thân JSON");
  return loi;
}

test("PB36-AC-2 openapi mang tên VNRE Data API", async () => {
  const spec = (await (await app.request("/openapi.json")).json()) as any;
  const loi = soatOpenapi(spec);
  const cu = structuredClone(spec);
  cu.info.title = `${TEN_CU_CHU} Data API`;
  if (!soatOpenapi(cu).includes("PB36 tên cũ trong openapi: info.title")) loi.push("PB36 hàm soát không bắt tiêu đề cũ");
  assert.deepEqual(loi, [], `\n${loi.join("\n")}`);
});

// ── AC-3 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
/** Quét nội dung các tệp: tên cũ ngoài miễn, số độ dài khoá, và trả tập chuỗi miễn đã dùng. */
export function quetTep(tep: Map<string, string>): { loi: string[]; daDung: Set<string> } {
  const loi: string[] = [];
  const daDung = new Set<string>();
  for (const [ten, noiDung] of tep) {
    noiDung.split("\n").forEach((dong, i) => {
      const { con, khop } = catMien(dong);
      khop.forEach((k) => daDung.add(k));
      if (TEN_CU.test(con)) loi.push(`PB36 tên cũ: ${ten}:${i + 1}`);
    });
    if (/\.(md|ts|mjs|sql|json|ya?ml)$/.test(ten) || ten.endsWith(".env.example")) loi.push(...soatSoKhoa(ten, noiDung));
  }
  return { loi, daDung };
}

test("PB36-AC-3 tệp ra kho công khai sạch tên cũ", () => {
  const ds = execFileSync("git", ["ls-files", "data-api"], { cwd: GOC, encoding: "utf8" }).split("\n").filter(Boolean);
  const tep = new Map<string, string>();
  for (const t of ds) {
    const buf = readFileSync(join(GOC, t));
    if (buf.includes(0)) continue; // tệp nhị phân
    tep.set(t, buf.toString("utf8"));
  }
  const { loi, daDung } = quetTep(tep);
  loi.push(...soatMien());
  for (const m of DANH_SACH_MIEN) if (!daDung.has(m.chuoi)) loi.push(`PB36 miễn thừa: ${m.chuoi}`);
  // PB37 AC-5: mục miễn mã nhà cũ đã gỡ — soát trên mảng xuất ra, chuỗi cũ ghép lúc chạy.
  const MA_NHA_CU = "urn:" + TEN_CU_CHU.toLowerCase() + ":upi:";
  if (DANH_SACH_MIEN.some((m) => m.chuoi.toLowerCase() === MA_NHA_CU)) loi.push(`PB37 còn miễn mã nhà cũ: ${MA_NHA_CU}`);
  if (DANH_SACH_MIEN.some((m) => m.chuoi.toLowerCase().includes(TEN_CU_CHU.toLowerCase())))
    loi.push("PB37 danh sách miễn còn mục mang tên cũ");
  const pkg = JSON.parse(tep.get("data-api/package.json") ?? "{}");
  if (pkg.name !== "vnre-data-api") loi.push(`PB36 tên gói: ${pkg.name}`);
  const readme = tep.get("data-api/README.md") ?? "";
  if (!readme.includes("git clone https://github.com/phanlemanh/vnre-data-api.git")) loi.push("PB36 README thiếu git clone kho mới");

  // Chiều đỏ cùng khuôn.
  const red = (m: Map<string, string>, can: string, ten: string) => {
    if (!quetTep(m).loi.includes(can)) loi.push(`PB36 hàm quét không bắt: ${ten}`);
  };
  red(new Map([["data-api/tam.md", `dòng một\nchạy ${TEN_CU_CHU.toLowerCase()} ở đây`]]), "PB36 tên cũ: data-api/tam.md:2", "tệp chép tạm có tên cũ");
  // PB37 AC-5: mã nhà cũ (chuỗi ghép lúc chạy, đúng chữ thường như mã đã phát) không còn miễn — một dòng chỉ có nó vẫn đỏ.
  red(new Map([["data-api/tam.sql", `-- urn:${TEN_CU_CHU.toLowerCase()}:upi:1:VN:`]]), "PB36 tên cũ: data-api/tam.sql:1", "mã nhà cũ không còn miễn");
  red(new Map([["data-api/test/tam.test.ts", `const k = "${CU}abc";`]]), "PB36 tên cũ: data-api/test/tam.test.ts:1", "test viết liền họ cũ");
  red(new Map([["data-api/README.md", `The key (\`vnre_live_…\`, ${46 + 1} characters) is printed once.`]]),
    `PB36 độ dài khoá sai: data-api/README.md «${46 + 1} characters»`, "README giữ độ dài khoá cũ");
  if (!soatMien([{ chuoi: CU, ly_do: "x" }]).length) loi.push("PB36 hàm soát miễn không bắt mục họ cũ");
  if (!soatMien([{ chuoi: "data-api/README.md", ly_do: "x" }]).length) loi.push("PB36 hàm soát miễn không bắt mục đường tệp");
  if (quetTep(new Map([["data-api/x.md", "không khớp miễn nào"]])).daDung.size !== 0) loi.push("PB36 miễn thừa không phát hiện được");
  assert.deepEqual(loi, [], `\n${loi.join("\n")}`);
});

// ── AC-4 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
const THAT = /^vnre_live_[A-Za-z0-9_-]{43}$/;
const THU = /^vnre_test_[A-Za-z0-9_-]{43}$/;

export function soatKhoaMoi(sinh: (thu: boolean) => string, khuonThat: RegExp): string[] {
  const loi: string[] = [];
  for (let i = 0; i < 50; i++) {
    const a = sinh(false);
    const b = sinh(true);
    if (!khuonThat.test(a)) loi.push("PB36 khoá thật sai khuôn vnre_live_");
    if (!THU.test(b)) loi.push("PB36 khoá thử sai khuôn vnre_test_");
    if (khuonThat.test(b)) loi.push("PB36 khuôn khoá thật khớp nhầm khoá thử");
    for (const k of [a, b]) {
      if (kk.tienToKhoa(k) !== k.slice(0, 16)) loi.push("PB36 tiền tố lưu không phải 16 ký tự đầu");
      if (kk.bamKhoa(k) !== createHash("sha256").update(k, "utf8").digest("hex")) loi.push("PB36 băm không phải sha256 hex");
    }
  }
  return [...new Set(loi)];
}

test("PB36-AC-4 khoá mới mang họ vnre_", () => {
  const loi = soatKhoaMoi(kk.taoKhoa, kk.KHUON_KHOA_THAT);
  if (String(kk.KHUON_KHOA_THAT) !== String(THAT)) loi.push(`PB36 KHUON_KHOA_THAT: ${kk.KHUON_KHOA_THAT}`);
  if (String(kk.KHUON_KHOA_THU) !== String(THU)) loi.push(`PB36 KHUON_KHOA_THU: ${kk.KHUON_KHOA_THU}`);
  for (const k of [kk.taoKhoa(), kk.taoKhoa(true)]) if (!kk.KHUON_KHOA.test(k)) loi.push("PB36 KHUON_KHOA không nhận khoá mới");
  // Chiều đỏ: khuôn cũ không khớp khoá mới; khuôn thật lỏng khớp nhầm khoá thử.
  const khuonCu = new RegExp(`^${CU}[A-Za-z0-9_-]{43}$`);
  if (!soatKhoaMoi(kk.taoKhoa, khuonCu).includes("PB36 khoá thật sai khuôn vnre_live_")) loi.push("PB36 hàm soát không bắt khuôn cũ");
  if (!soatKhoaMoi(kk.taoKhoa, /^vnre_[a-z]+_[A-Za-z0-9_-]{43}$/).includes("PB36 khuôn khoá thật khớp nhầm khoá thử"))
    loi.push("PB36 hàm soát không bắt khuôn thật lỏng");
  assert.deepEqual(loi, [], `\n${loi.join("\n")}`);
});
