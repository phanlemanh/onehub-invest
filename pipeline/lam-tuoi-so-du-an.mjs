#!/usr/bin/env node
// lam-tuoi-so-du-an.mjs — PB41 data-api-du-an-cho-inventory: sổ dự án công khai của máy thu (danh_ba_so_du_an).
// Mỗi dự án từng công bố một dòng, không bao giờ xoá; dòng nào đổi thì nhận giờ của lượt làm tươi. Thiết kế:
// docs/superpowers/specs/2026-12-21-data-api-du-an-cho-inventory-design.md.
// `tinhSoDuAn` là hàm thuần: vào là sổ cũ và danh bạ hiện tại, ra là sổ mới. Mọi phép đọc, ghi DB nằm ngoài nó.
import { findSourceNames } from "./lib/mask-source-names.mjs";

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
    n = theoMa.get(n.ve_nut ?? n.parent_id);
  }
  return n ? n.id : null;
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
  const tenKhac = (n, tenCu) => {
    const daCo = new Set([gapChu(n.name)]);
    const giu = [];
    for (const tho of [...(n.aliases ?? []), ...tenCu]) {
      const t = tho.trim();
      const g = gapChu(t);
      const cuaDuAnKhac = [...(chuTen.get(g) ?? [])].some((id) => id !== n.id);
      if (!g || daCo.has(g) || tenKhu.has(g) || cuaDuAnKhac) continue;
      if (maNguon.has(t.toUpperCase()) || findSourceNames(t, tenNguon).length) continue;
      daCo.add(g);
      giu.push(t);
    }
    return giu.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)); // theo mã chữ: không phụ thuộc bản ICU của máy
  };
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
    return {
      project_node_id: n.id,
      name: n.name,
      slug: n.slug,
      alternate_names: tenKhac(n, tenCu),
      iso_region: duyNhat(t?.iso?.length ? t.iso : (n.area_ids ?? []).map((a) => khu.get(a)?.iso)),
      city: (phuongHoSo?.region_type === "submarket" ? phuongHoSo.name : null) ?? phuongDuyNhat(n) ?? (h ? null : cu?.city ?? null),
      building_count: t?.building_count ?? 0,
      subzone_count: giuCuoi("subzone_count"),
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
    if (laDuAnSong(theoMa.get(id))) return { ...moTa(theoMa.get(id), cu), status: "active", merged_into: null };
    // Đã gộp hay ngừng: giữ nguyên mô tả ở giá trị cuối, chỉ trạng thái và dự án nhận đổi.
    const nhan = dauNhan(id, theoMa);
    const co = nhan !== null && trongSo.has(nhan);
    const { modified_at: _gio, ...goc } = cu ?? moTa(theoMa.get(id));
    return { ...goc, status: co ? "merged" : "retired", merged_into: co ? nhan : null };
  });

  const roi = dongMoi.filter((d) => cuTheoMa.get(d.project_node_id)?.status === "active" && d.status !== "active").length;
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
