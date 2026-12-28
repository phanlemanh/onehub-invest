// quyen-nguon.mjs — BT11 quyền dùng của nguồn một chỗ. Sổ: khối `source_rights` của pipeline/mappings.yaml (ROADMAP §3 mục 84).
// Mỗi nguồn khai quyền theo năm loại dữ liệu; ô trống là chưa khai và bị chặn. Phần thuần, trừ kiemCanCu đọc tệp của kho.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { VocabError } from "./vocab-error.mjs";

export const LOAI = ["listings", "media", "project_info", "developer_price", "aggregate_index"];
export const GIA_TRI = ["portal", "api", "calibration", "internal"];
export const MAT_CONG_KHAI = ["portal", "api"];
/** Mười bảy nguồn của danh mục (migration 122): thiếu một mã là sổ hỏng. */
export const MA_BAT_BUOC = Array.from({ length: 17 }, (_, i) => `S${String(i + 1).padStart(2, "0")}`);

const MA_RE = /^S\d{2}$/;
const CAN_CU_RE = /^(?:luat:[1-9]\d*|roadmap:[1-9]\d*|ho-so:[a-z0-9]+(?:-[a-z0-9]+)*)$/;

/** Khối `source_rights` thô → mảng mục, giữ nguyên thứ tự và giá trị lạ để kiemQuyen gọi tên. */
export function docQuyen(doc) {
  const so = doc?.source_rights;
  return Array.isArray(so) ? so.map((x) => ({ ...(x ?? {}) })) : [];
}

/**
 * Đọc hằng SOURCE_RIGHTS từ CHỮ của một tệp máy sinh — cho thước phải đọc đúng cây mã được trỏ, không phải cây của chính nó.
 * Ném khi không có đúng một dòng hằng.
 */
export function docHangQuyen(chu) {
  const dong = [...chu.matchAll(/^export const SOURCE_RIGHTS = (?:Object\.freeze\()?\[(.*)\](?:\)| as const);$/gm)];
  if (dong.length !== 1) throw new VocabError("không đọc được hằng SOURCE_RIGHTS", "source_rights");
  return [...dong[0][1].matchAll(/\{ (code: "S\d{2}"[^}]*) \}/g)].map(([, m]) => Object.fromEntries(
    [...m.matchAll(/(\w+): (?:"(\w+)"|\[([^\]]*)\])/g)].map(([, k, ma, ds]) => [k, ma ?? [...ds.matchAll(/"(\w+)"/g)].map((x) => x[1])]),
  ));
}

/** Nguồn được dùng `loai` ở `mat` theo một sổ đã đọc. */
export const nguonDuocPhep = (quyen, loai, mat) => quyen.filter((m) => (m[loai] ?? []).includes(mat)).map((m) => m.code);

const o = (muc, loai) => muc[loai] ?? [];

/** Kiểm khuôn sổ; ném VocabError nêu mã nguồn đầu tiên sai. */
export function kiemQuyen(quyen) {
  const thay = new Set();
  for (const m of quyen) {
    const ma = m.code;
    const loi = (msg) => { throw new VocabError(`source_rights · ${ma ?? "?"}: ${msg}`, "source_rights", ma ?? null); };
    if (typeof ma !== "string" || !MA_RE.test(ma)) loi("code phải là mã nguồn S + hai chữ số");
    if (thay.has(ma)) loi("mã trùng");
    thay.add(ma);
    for (const k of Object.keys(m)) if (k !== "code" && k !== "basis" && !LOAI.includes(k)) loi(`loại dữ liệu lạ «${k}»`);
    for (const loai of LOAI) {
      const v = o(m, loai);
      if (!Array.isArray(v)) loi(`${loai} phải là danh sách`);
      for (const x of v) if (!GIA_TRI.includes(x)) loi(`${loai} có giá trị lạ «${x}»`);
      if (new Set(v).size !== v.length) loi(`${loai} có giá trị lặp`);
      const rieng = v.find((x) => !MAT_CONG_KHAI.includes(x));
      if (rieng && v.length > 1) loi(`${loai}: ${rieng} không đứng chung với ${v.filter((x) => x !== rieng).join(", ")}`);
    }
    const cc = m.basis ?? {};
    for (const [loai, theo] of Object.entries(cc)) {
      if (!LOAI.includes(loai)) loi(`basis có loại dữ liệu lạ «${loai}»`);
      for (const [x, ref] of Object.entries(theo ?? {})) {
        if (!o(m, loai).includes(x)) loi(`basis khai ${loai} · ${x} nhưng ô ấy không có quyền này`);
        if (typeof ref !== "string" || !CAN_CU_RE.test(ref)) loi(`căn cứ ${loai} · ${x} sai khuôn «${ref}» (luat:N, roadmap:N, ho-so:<slug>)`);
      }
    }
    for (const loai of LOAI) for (const x of o(m, loai)) {
      if (MAT_CONG_KHAI.includes(x) && !cc[loai]?.[x]) loi(`thiếu căn cứ cho ${loai} · ${x}`);
    }
  }
  const thieu = MA_BAT_BUOC.filter((ma) => !thay.has(ma));
  if (thieu.length) throw new VocabError(`source_rights: chưa khai ${thieu.join(", ")}`, "source_rights", thieu[0]);
}

/** Căn cứ khác nhau của một nguồn, theo thứ tự ô. */
export function canCuCua(muc) {
  return [...new Set(LOAI.flatMap((loai) => o(muc, loai).map((x) => muc.basis?.[loai]?.[x]).filter(Boolean)))];
}

/** Các mục đánh số N của một đoạn, mỗi mục kéo tới mục kế: [{ so, chu }]. */
function mucDanhSo(doan) {
  const dong = doan.split("\n");
  const dau = dong.flatMap((l, i) => { const m = /^(\d+)\. /.exec(l); return m ? [[Number(m[1]), i]] : []; });
  return dau.map(([so, i], k) => ({ so, chu: dong.slice(i, dau[k + 1]?.[1] ?? dong.length).join("\n") }));
}

function doanGiua(chu, dau, het) {
  const i = chu.search(dau);
  if (i < 0) return "";
  const sau = chu.slice(i + 1);
  const j = sau.search(het);
  return j < 0 ? sau : sau.slice(0, j);
}

/**
 * Căn cứ có thật trong kho không → danh sách lỗi. `null` khi gốc không có AGENTS.md (kho tạm chỉ chép sổ) — không tra được.
 * Mục ROADMAP được trỏ phải nhắc mã nguồn hoặc `source_rights`, để số mục bị hàng khác lấy mất thì đỏ chứ không trỏ nhầm.
 */
export function kiemCanCu(root, quyen) {
  if (!existsSync(join(root, "AGENTS.md"))) return null;
  const doc = (p) => (existsSync(join(root, p)) ? readFileSync(join(root, p), "utf8") : "");
  const luat = mucDanhSo(doanGiua(doc("AGENTS.md"), /^## Luật bất biến/m, /^## /m));
  const chot = mucDanhSo(doanGiua(doc("docs/ROADMAP.md"), /^## 3\. /m, /^## /m));
  const loi = [];
  for (const m of quyen) for (const [loai, theo] of Object.entries(m.basis ?? {})) for (const [x, ref] of Object.entries(theo ?? {})) {
    const bao = (msg) => loi.push(`source_rights · ${m.code}: căn cứ ${loai} · ${x} trỏ ${ref}: ${msg}`);
    const [kieu, dich] = [ref.slice(0, ref.indexOf(":")), ref.slice(ref.indexOf(":") + 1)];
    if (kieu === "ho-so") {
      const hd = doc(join("_acceptance", dich, "contract.md"));
      if (!hd) bao("không có hồ sơ này");
      else if (!/^approved_by:[ \t]*["']?[^\s"'#]/m.test(hd)) bao("hồ sơ chưa có người duyệt (approved_by)");
      continue;
    }
    const thay = (kieu === "luat" ? luat : chot).filter((k) => k.so === Number(dich));
    if (thay.length !== 1) bao(thay.length ? `có ${thay.length} mục cùng số` : "không có mục này");
    else if (kieu === "roadmap" && !thay[0].chu.includes("source_rights") && !thay[0].chu.includes(m.code)) bao("mục ấy không nói về quyền của nguồn");
  }
  return loi;
}

/** Mọi cặp ô × mặt đang công khai. */
export function capCongKhai(quyen) {
  return quyen.flatMap((m) => LOAI.flatMap((loai) => o(m, loai).filter((x) => MAT_CONG_KHAI.includes(x)).map((mat) => ({ code: m.code, loai, mat }))));
}

const khai = (nhom, loai, mat, duong, ma) => ma.map((code) => ({ code, loai, mat, nhom, duong }));
const DUONG_CONG = "view danh bạ mà cổng Invest đọc: project_public_profiles, registry_buildings, registry_projects (BT11b)";
const DUONG_API = "view danh bạ mà API đọc ở /v1/projects và /v1/properties (BT11b)";
/**
 * Mỗi cặp công khai thuộc đúng một nhóm:
 *   loc      — tin, ảnh: đọc sổ lúc chạy, tắt trong sổ là ngừng ra. Số tổng hợp tính từ tin ấy khai riêng ở DUONG_SUY
 *   chua-loc — mã vẫn trả dữ liệu dù sổ tắt; tắt thì --check đỏ và nêu đường phải sửa
 *   chua-co  — chưa có đường nào đọc
 */
export const DUONG_DOC = [
  ...khai("loc", "listings", "portal", "VISIBLE của app/src/lib/offers-public.ts", ["S03", "S05", "S06"]),
  ...khai("loc", "listings", "api", "/v1/listings của data-api", ["S01", "S03", "S05", "S06"]),
  ...khai("loc", "media", "api", "/v1/listings của data-api và lượt dựng ảnh công khai", ["S03", "S06"]),
  ...khai("chua-loc", "listings", "portal", "trang thuê ngắn hạn của cổng Invest, đọc view listings", ["S01"]),
  ...khai("chua-loc", "media", "portal", "trang thuê ngắn hạn của cổng Invest, đọc ảnh của view listings", ["S01"]),
  ...khai("chua-loc", "project_info", "portal", DUONG_CONG, ["S03", "S04", "S06", "S07", "S08", "S09", "S16"]),
  ...khai("chua-loc", "project_info", "api", DUONG_API, ["S03", "S04", "S06", "S07", "S08", "S09", "S16"]),
  ...khai("chua-loc", "developer_price", "portal", DUONG_CONG, ["S08", "S09"]),
  ...khai("chua-loc", "developer_price", "api", DUONG_API, ["S08", "S09"]),
  ...khai("chua-co", "media", "portal", "chưa màn nào của cổng Invest đọc ảnh tin", ["S03", "S06"]),
  ...khai("chua-co", "project_info", "portal", "chưa nạp dòng nào", ["S11"]),
  ...khai("chua-co", "project_info", "api", "chưa nạp dòng nào", ["S11"]),
];

/**
 * Số tổng hợp tính từ tin rao mà chưa hỏi sổ. Tin đã lọc ở nhóm «loc» nhưng số này vẫn gộp nguồn đã tắt, nên tắt thì --check đỏ và nêu
 * đường. `tep` là tệp phải sửa; cho nó đọc sổ rồi thì bỏ dòng ở đây.
 */
const GIA = { duong: "giá theo phường (market_asset_stats) và hạng giá (offer_price_rank)", tep: ["pipeline/sql/500_asset_stats.sql", "pipeline/xep-hang-gia.mjs"] };
/** Số tính từ tin ở tầng DB: route đọc view hay bảng dựng từ view. `tep` là nơi định nghĩa hay nơi ghi, sửa bằng migration mới. `chi` là nguồn
 *  duy nhất view ấy nhận tin. */
const SO_VIEW = [
  { mat: "api", duong: "giá/m² để so ở /v1/listings (view v_ruler_p2)", tep: ["db/migrations/044_nap_lai_khong_xoa.sql"], view: "v_ruler_p2" },
  { mat: "api", duong: "số tin theo toà ở /v1/properties (view v_chieu_listing_counts, bảng registry_building_listing_counts)", tep: ["db/migrations/175_ban_chieu_tinh_san.sql"], view: "registry_building_listing_counts", chi: "S03" },
  { mat: "portal", duong: "dự án được mở trang nhờ có tin (view project_public_profiles)", tep: ["db/migrations/164_project_public_profiles.sql"], view: "project_public_profiles" },
  { mat: "api", duong: "dự án được liệt kê nhờ có tin (view project_public_profiles, sổ danh_ba_so_du_an giữ dự án đã vào)", tep: ["db/migrations/164_project_public_profiles.sql", "pipeline/lam-tuoi-so-du-an.mjs"], view: "project_public_profiles" },
];
export const DUONG_SUY = [
  ...["S03", "S05", "S06"].flatMap((code) => [{ mat: "portal", ...GIA }, { mat: "api", ...GIA }, ...SO_VIEW.filter((v) => (v.chi ?? code) === code)].map((v) => ({ code, loai: "listings", ...v }))),
  { code: "S01", loai: "listings", mat: "api", duong: "số tin ở /v1/markets và /v1/coverage", tep: ["data-api/src/routes/markets.ts", "data-api/src/routes/coverage.ts"] },
];

const ten = (c) => `${c.code} · ${c.loai} · ${c.mat}`;

/** So sổ với bảng đường đọc → danh sách lỗi. */
export function kiemDuongDoc(quyen, bang = DUONG_DOC, suy = DUONG_SUY) {
  const mo = new Set(capCongKhai(quyen).map(ten));
  const thay = new Map();
  const loi = [];
  for (const d of bang) {
    if (thay.has(ten(d))) loi.push(`đường đọc · ${ten(d)}: khai hai lần`);
    thay.set(ten(d), d);
    if (d.nhom === "chua-loc" && !mo.has(ten(d))) loi.push(`đường đọc · ${ten(d)}: sổ đã tắt nhưng đường này chưa lọc theo sổ — sửa «${d.duong}» rồi mới tắt`);
  }
  for (const d of suy) if (!mo.has(ten(d))) loi.push(`đường đọc · ${ten(d)}: sổ đã tắt nhưng số tổng hợp còn tính nguồn này — sửa ${d.duong} ở ${d.tep.join(", ")} rồi mới tắt`);
  for (const c of mo) if (!thay.has(c)) loi.push(`đường đọc · ${c}: đang công khai mà chưa khai trong DUONG_DOC (pipeline/lib/quyen-nguon.mjs)`);
  return loi;
}
