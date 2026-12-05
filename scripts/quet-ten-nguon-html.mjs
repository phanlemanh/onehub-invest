#!/usr/bin/env node
// quet-ten-nguon-html.mjs — hồ sơ chu-nguon-tren-cong: lấy HTML thật của các trang cổng Invest, đếm tên nguồn thật (AGENTS.md
// luật 6) trong chữ hiện lẫn toàn bộ HTML, gồm metadata, thẻ OG, aria và dữ liệu nhúng trong <script>. Sổ tên rút từ
// db/migrations (scripts/lib/tier-a-source-names.mjs), không viết cứng. Báo bằng mã S0x + trang, KHÔNG in tên.
// Dùng: node scripts/quet-ten-nguon-html.mjs [--base <url>] [--trang /a,/b]   (BASE_URL cũng được; mặc định :3456)
//       node scripts/quet-ten-nguon-html.mjs --ops [--nut <id>] [--thu-pha [--bang <bảng bí danh>]]   (DN4 danh-ba-len-cloud: hai trang
//       Danh bạ Ops, đăng nhập bằng tài khoản ops thử của scripts/dev-ops-account.mjs; DATABASE_URL trỏ đúng DB app đang đọc;
//       --thu-pha: cấy token vào một tên toà, app phải che thành mã — 0 che đúng · 1 lộ · 3 thước mù)
// Thoát: 0 sạch · 1 còn tên · 2 không đo được (không tới được, mã khác 200, hoặc trang không phải HTML có <h1>).
import { docSourceNameEntries } from "../pipeline/lib/source-name-entries.mjs";
import { readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { findSourceNames, fold, sourceRegistrySeeds } from "./lib/tier-a-source-names.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Các trang công khai đo được của cổng Invest; `/listing/:mau` là một listing thật lấy từ ô thuê ngắn hạn. */
const O_NGAN_HAN = "/vn/hanoi/listings/rent?term=short";
const MAU_LISTING = "/listing/:mau";
export const TRANG = [
  "/",
  "/vn",
  "/vn/hanoi",
  "/vn/hanoi/map",
  "/vn/hanoi/listings/sale",
  "/vn/hanoi/listings/rent",
  O_NGAN_HAN,
  MAU_LISTING,
  "/yield?area=vn-hanoi",
  "/compare?areas=vn-hanoi,vn-hcmc",
  "/register",
  "/methodology",
];

/** DN4 (danh-ba-len-cloud): hai trang Danh bạ của Ops. Danh sách riêng, không gộp vào TRANG: thước 12 trang Invest (cn_song của
 *  chu-nguon-tren-cong) đo không đăng nhập, gộp vào thì nó quét trang đăng nhập thay cho trang Danh bạ. `:nut` là một nút dự án mẫu. */
const MAU_NUT = "/ops/registry/:nut";
export const TRANG_OPS = ["/ops/registry", MAU_NUT];

/** Tiêu đề listing do chủ nhà gõ có thể chứa tên nguồn. Đây là dữ liệu, không phải chữ của cổng: chỉ hai trang này đếm riêng, không đỏ
 *  (hồ sơ chu-nguon-tren-cong, Known limits). Danh sách tiêu đề đọc từ DB máy thu, không đoán từ trang, nên chữ của cổng không lọt theo;
 *  không đọc được DB thì không miễn gì. */
const CO_TIEU_DE_TIN = new Set([O_NGAN_HAN, MAU_LISTING]);
/** Ngoại lệ có tên (Mạnh chốt 04/11): đường link của nút mở trang gốc trên `/listing/[id]`, đúng khuôn hàm dựng link ở listing-labels.ts. */
const CO_LINK_GOC = new Set([MAU_LISTING]);

/** Tiêu đề tin được miễn trên một trang: vượt trần thì không còn là ca lẻ của dữ liệu. */
const TRAN_TIEU_DE_TIN = 5; // số tiêu đề khác nhau mang tên trên một trang
/** Câu sai hiện trạng trong chữ hiện. */
const CAU_SAI = /giả lập|dữ liệu mô phỏng/i;
/** Đối chứng dương: chữ phải có trong chữ hiện, để thước không xanh khi cả mục bị xoá. */
export const PHAI_CO = {
  "/": ["OpenStreetMap"], // câu về giá ở mục hỏi đáp đóng sẵn, không trong HTML lúc tải: ca CN-AC-3 đo tệp
  "/vn/hanoi": ["chưa phải giá giao dịch", "MÔ PHỎNG", "OpenStreetMap"],
  "/yield?area=vn-hanoi": ["chưa phải giá giao dịch", "MÔ PHỎNG"],
  "/methodology": ["nền tảng thuê ngắn hạn", "nguồn tham chiếu trả phí", "chưa phải giá giao dịch", "OpenStreetMap"],
};

// Thuộc tính mang chữ người đọc hay máy tìm kiếm đọc được; id, class, href, src chỉ tính ở phép đếm toàn HTML.
const THUOC_TINH_HIEN = /\s(?:title|aria-label|aria-description|alt|placeholder|content)="([^"]*)"/g;

/** Chữ hiện của một trang: phần chữ ngoài <script>/<style> và giá trị các thuộc tính ở THUOC_TINH_HIEN, kể cả thẻ <meta>. */
export function chuHien(html) {
  const than = html.replace(/<script\b[\s\S]*?<\/script>/gi, " ").replace(/<style\b[\s\S]*?<\/style>/gi, " ");
  const thuocTinh = [...than.matchAll(THUOC_TINH_HIEN)].map((m) => m[1]);
  return [...than.split(/<[^>]*>/), ...thuocTinh].join("\n");
}

function demTheoMa(hits) {
  const out = {};
  for (const h of hits) out[h.code] = (out[h.code] ?? 0) + 1;
  return out;
}

/** Vị trí các đường link trang gốc của S01 trên bản gập: chỉ đúng khuôn `https://www.<tên>.com/rooms/<số>`, không mở rộng. */
function linkGocRanges(html, entries) {
  const s01 = entries.find((e) => e.code === "S01");
  if (!s01) return [];
  const ten = fold(s01.realName.trim()).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return [...fold(html).matchAll(new RegExp(`https://www\\.${ten}\\.com/rooms/\\d+`, "g"))].map((m) => [m.index, m.index + m[0].length]);
}

const thoatHtml = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
// Như htmlEscapeJsonString của Next: dữ liệu nhúng thoát & < > thành \\uXXXX.
const thoatNhung = (t) => t.replace(/&/g, "\\u0026").replace(/</g, "\\u003c").replace(/>/g, "\\u003e");
const trongJson = (t) => JSON.stringify(t).slice(1, -1);

/** Mọi dạng một tiêu đề có thể hiện trong HTML: chữ thô, thoát HTML, dữ liệu nhúng một lớp và hai lớp JSON. */
function dangCua(t) {
  const motLop = trongJson(t);
  const haiLop = trongJson(motLop);
  return [...new Set([t, thoatHtml(t), motLop, thoatNhung(motLop), haiLop, thoatNhung(haiLop)])];
}

/** Hit nào nằm trọn trong một lần xuất hiện của tiêu đề, và các tiêu đề có mặt, trên `text`. */
function trongTieuDe(text, tieuDe) {
  const f = fold(text);
  const ranges = [];
  const coMat = new Set();
  for (const t of tieuDe) {
    for (const g of dangCua(t).map(fold)) {
      for (let i = f.indexOf(g); i !== -1; i = f.indexOf(g, i + 1)) {
        ranges.push([i, i + g.length]);
        coMat.add(t);
      }
    }
  }
  return { la: (h) => ranges.some(([a, b]) => h.start >= a && h.end <= b), coMat };
}

/** { hien, html, tieuDeTin, linkGoc, soTieuDe }: mỗi ô {S01: n}, không tính phần miễn. `tieuDe` là tiêu đề listing mang tên, đọc từ DB;
 *  tieuDeTin đếm toàn tệp, soTieuDe là số tiêu đề khác nhau có mặt trên trang. */
/** @param {string} html @param {{ code: string, realName: string }[]} entries @param {{ tieuDe?: string[], coLinkGoc?: boolean }} [tuyChon] */
export function quetHtml(html, entries, { tieuDe = [], coLinkGoc = false } = {}) {
  const chu = chuHien(html);
  const toanBo = findSourceNames(html, entries);
  const ranges = coLinkGoc ? linkGocRanges(html, entries) : [];
  const laLink = (h) => h.code === "S01" && ranges.some(([a, b]) => h.start >= a && h.end <= b);
  const trenHtml = trongTieuDe(html, tieuDe);
  const trenChu = trongTieuDe(chu, tieuDe);
  return {
    hien: demTheoMa(findSourceNames(chu, entries).filter((h) => !trenChu.la(h))),
    html: demTheoMa(toanBo.filter((h) => !laLink(h) && !trenHtml.la(h))),
    tieuDeTin: demTheoMa(toanBo.filter((h) => !laLink(h) && trenHtml.la(h))),
    linkGoc: demTheoMa(toanBo.filter(laLink)),
    soTieuDe: trenHtml.coMat.size,
  };
}

/** Một trang đo được là trang 200, kiểu HTML và có <h1>: trang lỗi hay trang trống không được tính là sạch. */
export function loiDoDuoc(status, contentType, html) {
  if (status !== 200) return `mã ${status}`;
  if (!/text\/html/.test(contentType ?? "")) return `kiểu ${contentType ?? "không rõ"}`;
  if (!/<h1[\s>]/.test(html)) return "không có <h1>";
  return null;
}

const inMa = (dem) => Object.entries(dem).map(([ma, n]) => `${ma}=${n}`).join(" ") || "0";

async function voiDb(viec) {
  const pg = createRequire(path.join(ROOT, "app", "package.json"))("pg");
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest", connectionTimeoutMillis: 3000 });
  await c.connect();
  try {
    return await viec(c);
  } finally {
    await c.end();
  }
}

/** Sổ migration cộng `source_registry` local, và listing có tiêu đề mang tên. Thiếu DB thì nói ra: sổ hẹp hơn, không miễn tiêu đề nào. */
async function docDb(log) {
  const seeds = sourceRegistrySeeds();
  try {
    return await voiDb(async (c) => {
      // che-ten-nguon-khong-lay-tu-dau: một hàm nạp chung (tên thật + định danh, kèm cờ match_whole)
      const them = await docSourceNameEntries(c);
      const entries = [...seeds, ...them.filter((t) => !seeds.some((s) => s.code === t.code && s.realName === t.realName))];
      const ds = (await c.query("SELECT id, name FROM listings WHERE name IS NOT NULL ORDER BY id")).rows.filter((r) => findSourceNames(r.name, entries).length);
      log(`sổ tên: ${[...new Set(entries.map((e) => e.code))].sort().join(" ")} (migration + source_registry local) · ${ds.length} tiêu đề listing mang tên`);
      return { entries, listings: ds };
    });
  } catch {
    log(`sổ tên: ${[...new Set(seeds.map((e) => e.code))].sort().join(" ")} (chỉ migration, không đọc được DB) · không miễn tiêu đề nào`);
    return { entries: seeds, listings: [] };
  }
}

/** Mã một listing cho `/listing/:mau`: ưu tiên listing có tiêu đề mang tên, là ca khó của ngoại lệ; không có thì lấy từ ô thuê ngắn hạn. */
async function layMauListing(base, listings) {
  if (listings[0]) return listings[0].id;
  const html = await (await fetch(base + O_NGAN_HAN)).text();
  return /\/listing\/([A-Za-z0-9_-]+)/.exec(html)?.[1] ?? null;
}

export async function quetTrang({ base: goc, trang = TRANG, entries: soKhai, listings: dsKhai, log = console.log, cookie = null, nut = null }) {
  const base = goc.replace(/\/$/, "");
  const { entries, listings } = soKhai ? { entries: soKhai, listings: dsKhai ?? [] } : await docDb(log);
  const tieuDeDb = listings.map((l) => l.name);
  let conTen = 0;
  let khongDo = 0;
  for (const p of trang) {
    try {
      const mau = p === MAU_LISTING ? await layMauListing(base, listings) : null;
      if (p === MAU_LISTING && !mau) {
        khongDo++;
        log(`KHONG-DO ${p}: không lấy được mã listing mẫu`);
        continue;
      }
      if (p === MAU_NUT && !nut) {
        khongDo++;
        log(`KHONG-DO ${p}: không có nút dự án mẫu`);
        continue;
      }
      const duong = mau ? `/listing/${mau}` : p === MAU_NUT ? `/ops/registry/${nut}` : p;
      const res = await fetch(base + duong, { redirect: "follow", headers: cookie ? { cookie } : {} });
      const html = await res.text();
      // Trang Ops không cookie (hay cookie hết hạn) chuyển về /login: đó là trang đăng nhập, không phải trang cần đo.
      const veDangNhap = p.startsWith("/ops") && new URL(res.url || base + duong).pathname.startsWith("/login");
      const loi = veDangNhap ? "chuyển về /login (chưa đăng nhập)" : loiDoDuoc(res.status, res.headers.get("content-type"), html);
      if (loi) {
        khongDo++;
        log(`KHONG-DO ${p}: ${loi}`);
        continue;
      }
      const { hien, html: toanBo, tieuDeTin, linkGoc, soTieuDe } = quetHtml(html, entries, { tieuDe: CO_TIEU_DE_TIN.has(p) ? tieuDeDb : [], coLinkGoc: CO_LINK_GOC.has(p) });
      const chu = chuHien(html);
      const tieuDeVuot = soTieuDe > TRAN_TIEU_DE_TIN;
      const thieu = (PHAI_CO[p] ?? []).filter((c) => !chu.includes(c));
      const cauSai = CAU_SAI.test(chu);
      const sach = Object.keys(toanBo).length === 0 && Object.keys(hien).length === 0 && !tieuDeVuot && !thieu.length && !cauSai;
      if (!sach) conTen++;
      if (tieuDeVuot) log(`VƯỢT-TRẦN ${p}: ${soTieuDe} tiêu đề tin mang tên, trần ${TRAN_TIEU_DE_TIN}`);
      if (cauSai) log(`CÂU-SAI ${p}: còn câu nói dữ liệu là giả lập hoặc mô phỏng`);
      if (thieu.length) log(`THIẾU-CHỮ ${p}: ${thieu.join(" · ")}`);
      const rieng = [
        Object.keys(tieuDeTin).length ? ` · tiêu đề tin (dữ liệu, không đỏ) ${soTieuDe} tiêu đề, ${inMa(tieuDeTin)}` : "",
        Object.keys(linkGoc).length ? ` · link trang gốc (ngoại lệ, không đỏ) ${inMa(linkGoc)}` : "",
      ].join("");
      log(`${sach ? "sạch" : "CÒN-TÊN"} ${p}: chữ hiện ${inMa(hien)} · toàn HTML ${inMa(toanBo)}${rieng} · ${html.length} byte`);
    } catch (e) {
      khongDo++;
      log(`KHONG-DO ${p}: ${e.cause?.code ?? e.message}`);
    }
  }
  log(`tổng: ${trang.length} trang · còn tên ${conTen} · không đo được ${khongDo}`);
  return khongDo > 0 ? 2 : conTen > 0 ? 1 : 0;
}

/** Cookie `oi_session` của tài khoản ops thử (khuôn scripts/dev-ops-login-check.sh): form /login là server action, POST multipart
 *  kèm trường ẩn $ACTION_ID_<id>. Mật khẩu đọc từ tệp gitignored, không in. */
export async function dangNhapOps(base, { cred = path.join(ROOT, ".claude", "ops-test-account.json"), fetchImpl = fetch } = {}) {
  const { email, password } = JSON.parse(readFileSync(cred, "utf8"));
  const trangDn = await (await fetchImpl(`${base}/login`)).text();
  const aid = /name="(\$ACTION_ID_[0-9a-f]+)"/.exec(trangDn)?.[1];
  if (!aid) throw new Error("không thấy trường $ACTION_ID_ trong form /login");
  const form = new FormData();
  form.set(aid, "");
  form.set("email", email);
  form.set("password", password);
  form.set("next", "/ops/registry");
  const res = await fetchImpl(`${base}/login`, { method: "POST", body: form, redirect: "manual" });
  const c = (res.headers.getSetCookie?.() ?? [res.headers.get("set-cookie") ?? ""]).map((x) => /^(oi_session=[0-9a-f]{64})/.exec(x)?.[1]).find(Boolean);
  if (res.status !== 303 || !c) throw new Error(`POST /login trả ${res.status}${c ? "" : ", không có cookie oi_session"}`);
  return c;
}

/** Nút dự án mẫu cho `/ops/registry/:nut`: dự án có nhiều toà nhất theo `registry_buildings` (view máy thu, bảng cloud cùng tên). */
export const CAU_NUT_MAU = `SELECT n.id FROM asset_nodes n JOIN registry_buildings rb ON rb.region_node_id = n.id
  WHERE n.node_type = 'project' GROUP BY n.id ORDER BY count(*) DESC, n.id LIMIT 1`;

/**
 * Chiều cấy (--thu-pha): cấy một token tên nguồn của sổ vào tên một toà của nút mẫu, quét lại, rồi trả giá trị cũ (kể cả khi quét
 * hỏng). Hàm hiển thị Danh bạ của app che tên nguồn thành mã (hang-toa.ts, cay.ts — maskSourceNames), nên trên app thật token cấy
 * phải hiện thành «<tên toà> <mã>» và trang vẫn sạch; token lộ nguyên là rò thật (thước đỏ). Bảng bí danh: `registry_object_aliases`
 * (tên cloud, DN4) hay `registry_aliases` (máy thu). Chỉ trên DB thử `oneinvest_*` khác `oneinvest` — DB chung thì từ chối. Chọn tên
 * toà không có ký tự HTML thoát (&<>"') để dạng đã che tìm được nguyên văn trong HTML. Trả { tra, ma, giaTri } — in mã S0x, không in token.
 */
export async function cayTen(c, { bang, nut, entries }) {
  const db = (await c.query("SELECT current_database() AS d")).rows[0].d;
  if (db === "oneinvest" || !db.startsWith("oneinvest_")) throw new Error(`--thu-pha chỉ chạy trên DB thử oneinvest_*, không trên ${db}`);
  if (!["registry_object_aliases", "registry_aliases"].includes(bang)) throw new Error(`bảng bí danh lạ: ${bang}`);
  const e = entries.find((x) => x.code && x.realName && x.realName.length >= 4);
  if (!e) throw new Error("sổ tên nguồn rỗng — không có token để cấy");
  const { rows } = await c.query(
    `SELECT a.id, a.value FROM ${bang} a JOIN registry_buildings rb ON rb.building_key = a.object_key
      WHERE rb.region_node_id = $1 AND a.kind = 'ten' AND a.retired_at IS NULL AND a.value !~ '[&<>"'']' ORDER BY a.id LIMIT 1`, [nut]);
  if (!rows[0]) throw new Error(`nút ${nut} không có tên toà nào để cấy`);
  await c.query(`UPDATE ${bang} SET value = $2 WHERE id = $1`, [rows[0].id, `${rows[0].value} ${e.realName}`]);
  return { tra: () => c.query(`UPDATE ${bang} SET value = $2 WHERE id = $1`, [rows[0].id, rows[0].value]), ma: e.code, giaTri: rows[0].value };
}

/**
 * Phán chiều cấy: `kq` là mã quetTrang sau khi cấy, `htmlNut` là HTML trang nút lúc ấy. 0 = app che đúng (trang sạch, dạng «<tên toà>
 * <mã>» có mặt); 1 = token lộ trên trang (rò thật); 2 = không đo được; 3 = thước mù (giá trị cấy không tới trang nên «sạch» không
 * chứng gì).
 */
export function xetThuPha({ kq, htmlNut, giaTri, ma }) {
  if (kq === 1) return { ma: 1, loi: `token ${ma} lộ nguyên trên trang — app không che` };
  if (kq !== 0) return { ma: 2, loi: `quét không đo được (mã ${kq})` };
  const n = htmlNut.split(`${giaTri} ${ma}`).length - 1;
  if (n === 0) return { ma: 3, loi: `không thấy dạng đã che «<tên toà> ${ma}» trên trang nút — giá trị cấy không tới trang, thước mù` };
  return { ma: 0, loi: null, n };
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const lay = (ten) => (args.includes(ten) ? args[args.indexOf(ten) + 1] : undefined);
  const base = (lay("--base") ?? process.env.BASE_URL ?? "http://localhost:3456").replace(/\/$/, "");
  if (!args.includes("--ops")) {
    const trang = lay("--trang")?.split(",") ?? TRANG;
    process.exit(await quetTrang({ base, trang }));
  }
  const ma = await (async () => {
    const cookie = await dangNhapOps(base);
    return voiDb(async (c) => {
      const nut = lay("--nut") ?? (await c.query(CAU_NUT_MAU)).rows[0]?.id ?? null;
      const { entries } = await docDb(console.log);
      if (!args.includes("--thu-pha")) return quetTrang({ base, trang: TRANG_OPS, entries, listings: [], cookie, nut });
      const cay = await cayTen(c, { bang: lay("--bang") ?? "registry_object_aliases", nut, entries });
      console.log(`thu-pha: cấy tên nguồn ${cay.ma} vào một tên toà của nút ${nut}`);
      try {
        const kq = await quetTrang({ base, trang: TRANG_OPS, entries, listings: [], cookie, nut });
        const htmlNut = await (await fetch(`${base}/ops/registry/${nut}`, { headers: { cookie } })).text();
        const x = xetThuPha({ kq, htmlNut, giaTri: cay.giaTri, ma: cay.ma });
        console.log(x.ma === 0 ? `ok   thu-pha: app che token thành ${cay.ma} (${x.n} chỗ trên trang nút), trang sạch` : `FAIL thu-pha: ${x.loi}`);
        return x.ma;
      } finally {
        await cay.tra();
      }
    });
  })().catch((e) => {
    console.log(`KHONG-DO: ${e.message}`);
    return 2;
  });
  process.exit(ma);
}
