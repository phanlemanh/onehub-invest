#!/usr/bin/env node
// lam-tuoi-so-du-an.mjs — PB41 data-api-du-an-cho-inventory: sổ dự án công khai của máy thu (danh_ba_so_du_an).
// Mỗi dự án từng công bố một dòng, không bao giờ xoá; dòng nào đổi thì nhận giờ của lượt làm tươi. Thiết kế:
// docs/superpowers/specs/2026-12-21-data-api-du-an-cho-inventory-design.md.
// `tinhSoDuAn` là hàm thuần: vào là sổ cũ và danh bạ hiện tại, ra là sổ mới. Mọi phép đọc, ghi DB nằm ngoài nó (`lamTuoiSoDuAn`).
//   node pipeline/lam-tuoi-so-du-an.mjs --neu-cu <giây> [--them-ma <tệp JSON> …] [--cho-phep-roi <số>]
// Mỗi kết cục in đúng một dòng. Thoát 0: đã làm tươi · chưa áp 180 · sổ còn non · đang có lượt khác. Thoát 1: phanh, lỗi. Đối số sai: 2.
// `pg` nạp trong main() từ app/: job data-api của CI import tệp này mà không cài phụ thuộc của pipeline/.
import { readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

import { findSourceNames } from "./lib/mask-source-names.mjs";
import { tenPhanKhuCuaDuAn } from "./lib/phan-khu-tra-ra.mjs";
import { docSourceNameEntries } from "./lib/source-name-entries.mjs";
import { REGISTRY_STATUS } from "./lib/vocab.generated.mjs";

const TEN = "lam-tuoi-so-du-an";

/** Khoá của /v1/projects (data-api/src/contract/project.ts) → cột sổ. `tinh`: đổi là đóng giờ mới; `khongTinh`: có ngày riêng. */
export const NHOM_TRUONG = {
  tinh: {
    subdivisionName: "name", slug: "slug", alternateNames: "alternate_names", stateOrProvince: "iso_region", city: "city",
    buildingCount: "building_count", subzoneCount: "subzone_count", unitCount: "unit_count", builderName: "investor",
    legalStatus: "legal_status", projectScale: "project_scale", developmentStatus: "development_status", salesStatus: "sales_status",
    catalogTier: "catalog_tier", status: "status", mergedInto: "merged_into",
  },
  khongTinh: ["builderPriceMinVnd", "builderPriceMaxVnd", "builderPriceAsOf", "inventoryTotal", "inventoryAvailable", "inventoryAsOf"],
  ngoai: ["projectId", "modificationTimestamp"],
};
const COT_TINH = Object.values(NHOM_TRUONG.tinh);

/** Phanh: hơn chừng này dự án rời `active` trong một lượt thì không ghi (đợt gập lớn chạy tay với số đã duyệt). */
export const TRAN_ROI = 20;

/** Gập chữ để so tên — cùng phép với gapChu của data-api/src/routes/properties.ts. */
export const gapChu = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[đĐ]/g, "d").toLowerCase().replace(/\s+/g, "");

const CAP_KHU = /^(thành phố|tỉnh|thị xã|thị trấn|quận|huyện|phường|xã|đặc khu)\s+/i;
const laDuAnSong = (n) => n !== undefined && n.node_type === "project" && !n.nghi;
const duyNhat = (a) => { const s = [...new Set(a.filter((x) => x !== null && x !== undefined))]; return s.length === 1 ? s[0] : null; };
const khac = (a, b) => JSON.stringify(a ?? null) !== JSON.stringify(b ?? null);

/** Dự án sống ở cuối chuỗi gộp của một nút, hoặc null (hết đường, mất nút giữa chừng, chuỗi vòng). */
function dauNhan(id, theoMa) {
  const daQua = new Set();
  let n = theoMa.get(id);
  while (n && !laDuAnSong(n)) {
    if (daQua.has(n.id)) return null;
    daQua.add(n.id);
    // Cha chỉ là nơi nhận khi dự án đã thành phân khu. Dự án con nghỉ mà không ai ghi đầu nhận thì không tự chuyển về cha.
    n = theoMa.get(n.ve_nut ?? (n.node_type === "project" ? null : n.parent_id));
  }
  return n ? n.id : null;
}

/** Số bước leo tối đa kể từ nút vùng của toà (nút vùng là bước 0) — cùng trần với data-api/src/lib/du-an-gan-nhat.ts. */
export const BUOC_TOI_DA = 10;

/**
 * Dự án gần toà nhất (L11, docs/architecture/mo-hinh-danh-ba-du-an.md §3.2; PB42): leo `parent_id` từ nút vùng `id`, nút `project` đầu
 * tiên gặp là dự án của toà. Hết nút, gặp vòng hay quá `BUOC_TOI_DA` bước → null. Cùng luật với `SQL_DU_AN_GAN_NHAT` của data-api
 * (mảnh ấy ra kho công khai nên không import được tệp này); test PB42-hai-duong giữ hai bản khớp.
 */
export function duAnCuaNut(id, theoMa) {
  let n = theoMa.get(id);
  for (let buoc = 0; n && buoc <= BUOC_TOI_DA; buoc += 1) { // trần bước cũng chặn vòng
    if (n.node_type === "project") return n.id;
    n = theoMa.get(n.parent_id);
  }
  return null;
}

/** Gom toà thô {building_key, nut: nút vùng, iso, can: số căn đang dùng} theo dự án gần nhất: Map<id, {building_count, unit_count, iso[]}>. */
export function gomToa(toaTho, nut) {
  const theoMa = new Map(nut.map((n) => [n.id, n]));
  const kq = new Map();
  for (const t of toaTho) {
    const id = duAnCuaNut(t.nut, theoMa);
    if (id === null) continue;
    const d = kq.get(id) ?? { building_count: 0, unit_count: 0, iso: [] };
    d.building_count += 1;
    d.unit_count += t.can;
    if (!d.iso.includes(t.iso)) d.iso.push(t.iso);
    kq.set(id, d);
  }
  return kq;
}

/** Các nút phân khu (kể cả cụm, nút nghỉ) theo dự án gần nhất: Map<id dự án, nút[]>. Dự án không có nút nào thì vắng khoá. */
export function gomPhanKhu(nut, theoMa) {
  const kq = new Map();
  for (const n of nut) {
    const id = n.node_type === "subzone" ? duAnCuaNut(n.id, theoMa) : null;
    if (id === null) continue;
    if (!kq.has(id)) kq.set(id, []);
    kq.get(id).push(n);
  }
  return kq;
}

/**
 * Sổ mới từ sổ cũ và danh bạ hiện tại.
 * soCu: dòng sổ (cột của view registry_projects + ten_cu) · nut: MỌI nút {id,node_type,parent_id,name,slug,aliases,area_ids,
 * catalog_tier,nghi,ve_nut} · hoSo: Map<id, hồ sơ công khai> · toa: Map<id,{building_count,unit_count,iso[]}> ·
 * khu: Map<area_id,{name,region_type,iso}> · tenNguon: docSourceNameEntries · maNguon: Set mã nguồn sống (hoa, đã cắt trắng) ·
 * themMa: mã đã giao ra phải có mặt · choPhepRoi: số dự án rời `active` đã duyệt cho đúng lượt này.
 * Trả { dong, doi: mã các dòng đổi, roi: số dự án rời `active`, phanh: null | lý do }. Có phanh thì dong = soCu.
 */
export function tinhSoDuAn({ soCu, nut, hoSo, toa, khu, tenNguon, maNguon, themMa = [], choPhepRoi = null, luc }) {
  const theoMa = new Map(nut.map((n) => [n.id, n]));
  const cuTheoMa = new Map(soCu.map((d) => [d.project_node_id, d]));
  const song = nut.filter(laDuAnSong);
  if (song.length === 0) return { dong: soCu, doi: [], roi: 0, phanh: "phanh: 0 nút dự án" };
  const matNut = themMa.filter((id) => !theoMa.has(id) && !cuTheoMa.has(id));
  if (matNut.length) throw new Error(`${matNut.length} mã trong tệp thêm mã không còn nút nào trong danh bạ`);

  const datDieuKien = new Set(song.filter((n) => hoSo.has(n.id) || (toa.get(n.id)?.building_count ?? 0) > 0).map((n) => n.id));
  const trongSo = new Set([...cuTheoMa.keys(), ...datDieuKien, ...themMa]);

  const tenKhu = new Set([...khu.values()].flatMap((k) => [k.name, k.name.replace(CAP_KHU, "")]).map(gapChu));
  const chuTen = new Map(); // tên đã gập → các dự án sống mang tên hay bí danh ấy
  for (const n of song) {
    for (const t of [n.name, ...(n.aliases ?? [])]) {
      const g = gapChu(t);
      if (!chuTen.has(g)) chuTen.set(g, new Set());
      chuTen.get(g).add(n.id);
    }
  }
  const mangNguon = (t) => maNguon.has(t.toUpperCase()) || findSourceNames(t, tenNguon).length > 0;
  const tenKhac = (n, tenCu) => {
    const daCo = new Set([gapChu(n.name)]);
    const giu = [];
    for (const tho of [...tenCu, ...(n.aliases ?? [])]) {
      const t = tho.trim();
      const g = gapChu(t);
      const cuaDuAnKhac = [...(chuTen.get(g) ?? [])].some((id) => id !== n.id);
      if (!g || daCo.has(g) || tenKhu.has(g) || cuaDuAnKhac) continue;
      if (mangNguon(t)) continue;
      daCo.add(g);
      giu.push(t);
    }
    return giu.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)); // theo mã chữ: không phụ thuộc bản ICU của máy
  };
  const phanKhuTheoDuAn = gomPhanKhu(nut, theoMa);
  const phuongDuyNhat = (n) => duyNhat((n.area_ids ?? []).map((a) => khu.get(a)).filter((k) => k?.region_type === "submarket").map((k) => k.name));

  /** Các trường mô tả của một nút, chưa tính trạng thái. */
  const moTa = (n, cu) => {
    const h = hoSo.get(n.id);
    const t = toa.get(n.id);
    const tenCu = [...(cu?.ten_cu ?? [])];
    if (cu && gapChu(cu.name) !== gapChu(n.name) && !tenCu.some((x) => gapChu(x) === gapChu(cu.name))) tenCu.push(cu.name);
    const phuongHoSo = h?.ward_area_id ? khu.get(h.ward_area_id) : undefined;
    // Hồ sơ công khai biến mất khi hết tin và hết quỹ căn, không phải khi thông tin dự án đổi: giữ giá trị cuối của sổ. Riêng
    // tình trạng bán suy từ quỹ căn đang có nên mất theo.
    const giuCuoi = (cot) => (h ? h[cot] ?? null : cu?.[cot] ?? null);
    const phanKhu = phanKhuTheoDuAn.get(n.id);
    return {
      project_node_id: n.id,
      name: n.name,
      slug: n.slug,
      alternate_names: tenKhac(n, tenCu),
      iso_region: duyNhat(t?.iso?.length ? t.iso : (n.area_ids ?? []).map((a) => khu.get(a)?.iso)),
      city: (phuongHoSo?.region_type === "submarket" ? phuongHoSo.name : null) ?? phuongDuyNhat(n) ?? (h ? null : cu?.city ?? null),
      building_count: t?.building_count ?? 0,
      // DA83: số phân khu trả ra ngoài, bằng số tên ở trang dự án. Không nút phân khu nào thì giữ giá trị cuối: rỗng không thành 0.
      subzone_count: phanKhu ? tenPhanKhuCuaDuAn(phanKhu).length : giuCuoi("subzone_count"),
      unit_count: t?.unit_count ?? 0,
      investor: giuCuoi("investor"),
      legal_status: giuCuoi("legal_status"),
      project_scale: giuCuoi("project_scale"),
      development_status: giuCuoi("development_status"),
      sales_status: h?.sales_status ?? null,
      catalog_tier: n.catalog_tier ?? null,
      ten_cu: tenCu,
    };
  };

  const dongMoi = [...trongSo].sort((a, b) => a - b).map((id) => {
    const cu = cuTheoMa.get(id);
    if (laDuAnSong(theoMa.get(id))) return { ...moTa(theoMa.get(id), cu), status: REGISTRY_STATUS.active, merged_into: null };
    // Đã gộp hay ngừng: giữ nguyên mô tả ở giá trị cuối, chỉ trạng thái và dự án nhận đổi. Riêng tên khác lọc lại mỗi lượt: nguồn
    // mới có thể mang đúng mã ấy, và một tên trùng mã nguồn làm sync-cloud bỏ cả bảng.
    const nhan = dauNhan(id, theoMa);
    const co = nhan !== null && trongSo.has(nhan);
    const { modified_at: _gio, ...goc } = cu ?? moTa(theoMa.get(id));
    return { ...goc, alternate_names: goc.alternate_names.filter((t) => !mangNguon(t)), status: co ? REGISTRY_STATUS.merged : REGISTRY_STATUS.retired, merged_into: co ? nhan : null };
  });

  const roi = dongMoi.filter((d) => cuTheoMa.get(d.project_node_id)?.status === REGISTRY_STATUS.active && d.status !== REGISTRY_STATUS.active).length;
  if (roi > TRAN_ROI && choPhepRoi !== roi) return { dong: soCu, doi: [], roi, phanh: `phanh: ${roi}` };

  const gioCu = soCu.reduce((m, d) => Math.max(m, d.modified_at.getTime()), -Infinity);
  const gio = new Date(Math.max(luc.getTime(), gioCu + 1));
  const doi = [];
  const dong = dongMoi.map((d) => {
    const cu = cuTheoMa.get(d.project_node_id);
    if (cu && !COT_TINH.some((c) => khac(d[c], cu[c]))) return cu;
    doi.push(d.project_node_id);
    return { ...d, modified_at: gio };
  });
  return { dong, doi, roi, phanh: null };
}

// ── Đọc danh bạ, ghi sổ ─────────────────────────────────────────────────────────────────────────────────────────────
const so = (x) => (x === null || x === undefined ? null : Number(x));
const COT_GHI = ["project_node_id", ...COT_TINH, "modified_at", "ten_cu"];

/** Mọi đầu vào của tinhSoDuAn từ DB, đọc trong giao dịch đang mở của `client`. */
async function docDauVao(client) {
  const doc = async (sql) => (await client.query(sql)).rows;
  const theo = (rows) => new Map(rows.map(({ id, ...d }) => [id, d]));
  const soCu = (await doc("SELECT * FROM danh_ba_so_du_an")).map(({ lan_dau: _lan, ...d }) => ({
    ...d, project_node_id: so(d.project_node_id), merged_into: so(d.merged_into) }));
  const nut = await doc(`SELECT id::int AS id, node_type, parent_id::int AS parent_id, name, slug, aliases, area_ids, catalog_tier,
      COALESCE((meta ->> 'nghi')::boolean, false) AS nghi, (meta -> 'noi' ->> 've_nut')::int AS ve_nut FROM asset_nodes`);
  const hoSo = theo(await doc(`SELECT project_node_id::int AS id, ward_area_id, subzone_count::int AS subzone_count, investor, legal_status,
      project_scale, development_status, sales_status FROM project_public_profiles`));
  // Căn đếm từ units: bản chiếu registry_units chậm tới một ngày so với danh bạ.
  const toa = gomToa(await doc(`SELECT rb.building_key, rb.region_node_id::int AS nut, rb.iso_region AS iso, COALESCE(c.n, 0)::int AS can
      FROM registry_buildings rb
      LEFT JOIN (SELECT building_key, count(*) AS n FROM units WHERE status = 'active' GROUP BY 1) c ON c.building_key = rb.building_key`), nut);
  const khu = theo(await doc(`SELECT a.id, a.name, a.region_type, i.iso_region AS iso FROM areas a LEFT JOIN areas m ON m.id = a.parent_id
      LEFT JOIN iso_regions i ON i.admin_code = CASE WHEN a.region_type = 'market' THEN a.admin_code ELSE m.admin_code END`));
  // Cùng tập so của bước soát trước khi gửi (sync-cloud soatBanChieu): mã nguyên dạng và mã bỏ tiền tố du_an/.
  const maNguon = new Set((await doc(`SELECT DISTINCT upper(btrim(v.x)) AS ma FROM registry_aliases a
      CROSS JOIN LATERAL (VALUES (a.value), (regexp_replace(btrim(a.value), '^du_an/', '', 'i'))) v(x)
     WHERE a.kind = 'ma_nguon' AND a.retired_at IS NULL AND btrim(v.x) <> ''`)).map((r) => r.ma));
  const tenNguon = await docSourceNameEntries(client);
  if (!tenNguon.length) throw new Error("không có từ điển tên nguồn (source_registry) — không lọc được tên khác, không ghi");
  return { soCu, nut, hoSo, toa, khu, maNguon, tenNguon };
}

/**
 * Làm tươi sổ khi lượt cuối cũ hơn `neuCuGiay`. `client` là pg.Client đã kết nối tới DB máy thu. Một giao dịch: đọc một snapshot,
 * ghi đúng các dòng đổi; phanh hay lỗi thì sổ giữ nguyên.
 * @returns {Promise<{ket: "chua-ap"|"con-non"|"dang-chay"|"phanh"|"da-lam-tuoi", soDong?: number, soDoi?: number, giay?: number}>}
 */
export async function lamTuoiSoDuAn({ client, neuCuGiay, themMa = [], choPhepRoi = null, log = console.log }) {
  const { rows: [h] } = await client.query(
    "SELECT to_regclass('danh_ba_so_du_an') IS NOT NULL AND to_regclass('danh_ba_so_du_an_phien') IS NOT NULL AS co");
  if (!h.co) {
    log(`${TEN}: bỏ qua — máy thu chưa áp db/migrations/180`);
    return { ket: "chua-ap" };
  }
  const { rows: [p] } = await client.query("SELECT extract(epoch FROM now() - lam_luc)::float8 AS tuoi FROM danh_ba_so_du_an_phien");
  if (p && p.tuoi < neuCuGiay) {
    log(`${TEN}: còn non (${(p.tuoi / 3600).toFixed(1)} giờ < ${(neuCuGiay / 3600).toFixed(1)} giờ)`);
    return { ket: "con-non" };
  }
  const batDau = performance.now();
  await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ");
  let xong = false;
  try {
    const { rows: [k] } = await client.query("SELECT pg_try_advisory_xact_lock(hashtext('lam_tuoi_so_du_an')) AS duoc, now() AS luc");
    if (!k.duoc) {
      log(`${TEN}: bỏ qua — đang có lượt làm tươi khác`);
      return { ket: "dang-chay" };
    }
    const kq = tinhSoDuAn({ ...await docDauVao(client), themMa, choPhepRoi, luc: k.luc });
    if (kq.phanh) {
      log(`${TEN}: ${kq.phanh}${kq.roi ? ` dự án thôi hoạt động trong một lượt — không ghi; đã duyệt đợt gộp này thì chạy lại với --cho-phep-roi ${kq.roi}` : " — không ghi"}`);
      return { ket: "phanh" };
    }
    const doi = new Set(kq.doi);
    if (doi.size) {
      const cot = COT_GHI.join(", ");
      await client.query(`INSERT INTO danh_ba_so_du_an (${cot}) SELECT ${cot} FROM jsonb_populate_recordset(NULL::danh_ba_so_du_an, $1::jsonb)
        ON CONFLICT (project_node_id) DO UPDATE SET ${COT_GHI.slice(1).map((c) => `${c} = EXCLUDED.${c}`).join(", ")}`,
      [JSON.stringify(kq.dong.filter((d) => doi.has(d.project_node_id)))]);
    }
    await client.query(`INSERT INTO danh_ba_so_du_an_phien (lam_luc, so_dong, so_doi) VALUES ($1, $2, $3)
      ON CONFLICT (mot_dong) DO UPDATE SET lam_luc = EXCLUDED.lam_luc, so_dong = EXCLUDED.so_dong, so_doi = EXCLUDED.so_doi`,
    [k.luc, kq.dong.length, doi.size]);
    await client.query("COMMIT");
    xong = true;
    const giay = Number(((performance.now() - batDau) / 1000).toFixed(1));
    log(`${TEN}: xong ${giay} s · ${kq.dong.length} dự án · ${doi.size} dòng đổi`);
    return { ket: "da-lam-tuoi", soDong: kq.dong.length, soDoi: doi.size, giay };
  } finally {
    if (!xong) await client.query("ROLLBACK").catch(() => {});
  }
}

/** Đọc đối số dòng lệnh; thiếu, sai hay lạ thì trả null. */
export function docDoiSo(argv) {
  const kq = { neuCuGiay: null, tepMa: [], choPhepRoi: null };
  for (let i = 0; i < argv.length; i += 2) {
    const [co, gt] = [argv[i], argv[i + 1] ?? ""];
    if (co === "--neu-cu" && /^[0-9]+$/.test(gt)) kq.neuCuGiay = Number(gt);
    else if (co === "--them-ma" && gt && !gt.startsWith("--")) kq.tepMa.push(gt);
    else if (co === "--cho-phep-roi" && /^[0-9]+$/.test(gt)) kq.choPhepRoi = Number(gt);
    else return null;
  }
  return kq.neuCuGiay === null ? null : kq;
}

/** Mã dự án từ các tệp --them-ma: mỗi tệp một mảng JSON các số nguyên dương. */
export function docTepMa(cacTep) {
  return [...new Set(cacTep.flatMap((tep) => {
    let ma = null;
    try { ma = JSON.parse(readFileSync(tep, "utf8")); } catch (e) { if (!(e instanceof SyntaxError)) throw e; }
    if (!Array.isArray(ma) || !ma.every((x) => Number.isSafeInteger(x) && x > 0)) throw new Error(`${tep}: phải là mảng JSON các số nguyên dương`);
    return ma;
  }))];
}

async function main() {
  const doiSo = docDoiSo(process.argv.slice(2));
  if (!doiSo) {
    console.error(`${TEN}: dùng --neu-cu <giây> [--them-ma <tệp JSON> …] [--cho-phep-roi <số>]`);
    process.exit(2);
  }
  let themMa;
  try { themMa = docTepMa(doiSo.tepMa); } catch (e) {
    console.error(`${TEN}: ${e.message}`);
    process.exit(2);
  }
  const pg = createRequire(new URL("../app/package.json", import.meta.url))("pg");
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  try {
    await client.connect();
    await client.query("SET statement_timeout = '10min'");
    const { ket } = await lamTuoiSoDuAn({ client, neuCuGiay: doiSo.neuCuGiay, themMa, choPhepRoi: doiSo.choPhepRoi });
    if (ket === "phanh") process.exitCode = 1;
  } catch (e) {
    console.error(`${TEN}: lỗi — ${e?.message ?? e}`);
    process.exitCode = 1;
  } finally {
    await client.end().catch(() => {});
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main();
