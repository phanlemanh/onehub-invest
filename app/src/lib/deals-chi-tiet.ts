import { FURNISHED, FURNISHED_LEVEL, LABELS_VI, PROPERTY_TYPE, VOCAB } from "./vocab.generated";
import { chuDienTichSuyRa, chuKhoangGiaM2, fmtInt, fmtPct } from "./format";
import type { ReviewImage } from "./ops/review-media";

/**
 * Ba ngưỡng của Căn giá tốt và hạn tin, một nguồn cho câu SQL và chữ trên trang. Tệp này không kéo pg nên thành phần
 * client dùng được; `lib/deals.ts` mang câu SQL và loader.
 */
export const NGUONG_VAO_PCT = 5;
/** Giảm hơn ngưỡng này so với thước → tin cần xác minh: vẫn hiện, đứng cuối (Mạnh chốt Hỏi-2, ON11 24/10). */
export const NGHI_NGO_PCT = 35;
export const NGUONG_LOAI_PCT = 50;
export const NGAY_TOI_DA = 45;

/** Căn của Căn giá tốt: số chứng minh, các cột «ở đâu» của sale_offers, liên hệ, ảnh đã qua khoá, chữ bài đầy đủ. */
export type DealChiTiet = {
  offerId: string;
  source: string; // 'S03' | 'S05'
  priceVnd: number | null;
  areaM2: number | null;
  pricePerm2: number | null;
  bedrooms: number | null;
  /** CG12: vắng khi câu đọc không lấy bốn cột. */
  dacDiem?: DacDiemTin;
  phuong: string | null;
  areaPath: string | null;
  medianPerm2: number | null; // thước P2 cùng phường
  rulerN: number | null; // số tin S06 dựng thước
  discountPct: number | null; // % dưới thước P2 — bait_gap_pct pipeline tính sẵn
  suspect: boolean; // giảm > NGHI_NGO_PCT: tin cần xác minh, đứng cuối danh sách
  confidence: string;
  firstSeen: string;
  lastSeen: string;
  nReposts: number;
  sellerName: string | null;
  sellerPhone: string | null;
  groupName: string | null;
  brokerNAds: number | null;
  brokerMedianGap: number | null;
  propertyType: string | null;
  block: string | null;
  floor: string | null;
  unit: string | null;
  streetNumber: string | null;
  street: string | null;
  district: string | null;
  images: ReviewImage[];
  postTextFull: string | null;
  /** Lý do căn không còn trong danh sách; null khi còn trong danh sách. */
  roiDanhSach: string | null;
  /** Hạng giá tính sẵn (CG9, bảng offer_price_rank); null khi bảng chưa có hay chưa chấm — khi đó số theo thước CG8. */
  rank?: HangGia | null;
  /** Dải m² thường gặp của dự án × PN (CG10, project_area_band) cho căn hộ thiếu diện tích; null khi không có. Suy ra, không phải m² của tin. */
  daiM2?: { p10: number; p90: number } | null;
  /** Số tin của cùng một căn trong danh sách (CG10: mỗi căn một dòng); 1 khi căn chỉ có một tin. */
  soTin?: number;
  /** Số người rao của nhóm tin S03 cùng căn (GT19); vắng ở căn đã nối nhà và ở tin đứng một mình. */
  soNguoi?: number;
  /** Mặt bằng S03 so S06 của nhóm cấp dự án (CG15, project_source_baseline — chỉ máy thu); chỉ tin S03 cấp dự án, null khi không có. */
  matBang?: MatBang | null;
  /** Khoảng giá/m² suy ra cho tin thiếu m² (CG16, offer_inferred_price_range — chỉ máy thu); null khi tin có m² thật hay không có dải. */
  khoangSuyRa?: KhoangSuyRa | null;
};

/** Một tin trong mục «Tin cùng căn» của sheet (GT19). `sellerName` trống khi tin thiếu tên hay vai không được xem liên hệ. */
export type TinCungCan = { offerId: string; priceVnd: number | null; lastSeen: string; sellerName: string | null; dangXem: boolean };
/** `nhom`: máy gom tin S03; `nha`: các tin của một căn đã nối nhà. Giá tăng dần, cùng giá thì tin thấy sau đứng trước. */
export type KetQuaTinCungCan = { nguon: "nhom" | "nha"; tin: TinCungCan[] };

/**
 * Một dòng offer_inferred_price_range (CG16): Khoảng giá/m² = giá ÷ [p90, p10] của dải dự án × PN; nhóm so cấp dự án × PN dựng từ m²
 * thật. `nhan` = «gia-tot-suy-ra» khi đầu đắt đạt ngưỡng Căn giá tốt và kiểm ngược đang bật; tin thuê không bao giờ có nhãn.
 */
export type KhoangSuyRa = {
  low: number;
  high: number;
  areaP10: number;
  areaP90: number;
  areaN: number;
  pnNhom: number | null;
  n: number | null;
  trungVi: number | null;
  p20?: number | null;
  /** % dưới trung vị ở đầu đắt của khoảng. */
  duoiPct: number | null;
  nhan: string | null;
  lyDo: string | null;
  canXacMinh?: boolean;
  bedrooms?: number | null;
  kind?: string | null;
  /** Tên dự án của dải và nhóm so (asset_nodes.name). */
  tenDuAn?: string | null;
};

/** Dòng kiểm ngược mới nhất (inferred_label_backtest, CG16): nhãn suy ra bật hay tắt ở lượt chấm gần nhất. */
export type TrangThaiSuyRa = { bat: boolean; doDungPct: number | null; nGan: number; at: string };

/** Một dòng project_source_baseline (CG15): đếm theo căn (phiếu), trung vị theo thước của nhóm. */
export type MatBang = {
  nS03: number;
  medianS03: number | null;
  nS06: number;
  medianS06: number | null;
  /** (trung vị S03 / trung vị S06 − 1) × 100; null khi một bên dưới 5 căn. */
  lechPct: number | null;
  trangThai: "du" | "thieu-s03" | "thieu-s06" | "thieu-hai";
};

/** Trung vị theo thước: giá/m² (triệu, dưới một triệu thì nghìn) hay giá tháng. */
const chuTrungVi = (v: number | null, metric: string | null): string => {
  if (v === null) return "—";
  if (metric === "gia-thang-pn") return `${fmtInt(v / 1e6)} tr/tháng`;
  return v < 1e6 ? `${fmtInt(v / 1e3)} nghìn/m²` : `${fmtInt(v / 1e6)} tr/m²`;
};
/** Dòng phụ của một căn nhiều tin: «3 tin · 2 người rao» (GT19); một người hay căn đã nối nhà thì chỉ «3 tin»; một tin thì không ghi. */
export const chuSoTin = (d: { soTin?: number; soNguoi?: number }): string | null =>
  (d.soTin ?? 1) > 1 ? `${d.soTin} tin${(d.soNguoi ?? 1) > 1 ? ` · ${d.soNguoi} người rao` : ""}` : null;
/** Giá theo m² trên bảng: từ một triệu ghi «tr/m²», dưới một triệu (giá thuê) ghi «nghìn/m²» để không tròn về 0. */
export const chuGiaM2 = (v: number): string => (v < 1e6 ? `${fmtInt(v / 1e3)} nghìn/m²` : `${fmtInt(v / 1e6)} tr/m²`);
/** Độ lệch có dấu, phẩy thập phân: «−4,1%» khi S03 rẻ hơn mặt bằng S06, «+3,0%» khi đắt hơn. */
const chuLech = (pct: number): string => `${pct < 0 ? "−" : "+"}${fmtPct(Math.abs(pct) / 100)}`;

/**
 * Hàng «Mặt bằng S06 cùng dự án» của trang một căn (thiết kế §2.3): đủ hai bên ghi trung vị và số căn của CẢ hai nguồn cùng độ
 * lệch; thiếu bên dùng đúng câu của danh sách.
 */
export function chuMatBangChiTiet(m: MatBang, metric: string | null): string {
  if (m.trangThai !== "du") return chuMatBang(m, metric);
  return `S03 ${chuTrungVi(m.medianS03, metric)} · ${m.nS03} căn · S06 ${chuTrungVi(m.medianS06, metric)} · ${m.nS06} căn · S03 ${
    m.lechPct === null ? "—" : chuLech(m.lechPct)}`;
}

/** Chữ mặt bằng S06 cạnh hạng của tin S03 (CG15, thiết kế §2.3): bốn câu theo trạng thái, đơn vị «căn» (Hỏi-3). */
export function chuMatBang(m: MatBang, metric: string | null): string {
  const s06 = `S06 ${chuTrungVi(m.medianS06, metric)} · ${m.nS06} căn`;
  switch (m.trangThai) {
    case "du":
      return `${s06} · S03 ${m.lechPct === null ? "—" : chuLech(m.lechPct)}`;
    case "thieu-s06":
      return `S06 chưa đủ để so (${m.nS06} căn)`;
    case "thieu-s03":
      return `S03 chưa đủ để so (${m.nS03} căn) · ${s06}`;
    default:
      return `Chưa đủ căn hai nguồn để so (S03 ${m.nS03} · S06 ${m.nS06})`;
  }
}

/** Một dòng offer_price_rank cho trang (CG9). Số NULL khi tin không chấm (`reason` nói vì sao). */
export type HangGia = {
  n: number | null;
  median: number | null;
  p20: number | null;
  pct: number | null; // hạng phần trăm trong nhóm, 0 = rẻ nhất
  below: number | null; // % dưới trung vị
  label: string | null; // re-trong-phuong | gia-tot
  needsVerification: boolean;
  bedroomsGroup: number | null;
  reason: string | null;
  metric: string | null; // gia-m2 | gia-thang-pn
  /** Cấp của nhóm so sánh: phuong | du_an (CG10) | toa | phan_khu (CG11); null ở dữ liệu CG9 cũ không mang cột. */
  level?: string | null;
  /** Nút của nhóm: area_id (phường) hay asset_nodes.id (dự án). */
  node?: string | null;
  /** Tên nút: dự án khi level = du_an (asset_nodes.name); toà, phân khu do `getDealsToa` gắn (CG11). */
  nodeName?: string | null;
};

/** Nhãn hạng trên trang (CONTEXT.md «Rẻ trong phường»; «Giá tốt» từ cấp dự án — CG10). */
export const NHAN_HANG: Record<string, string> = {
  "re-trong-phuong": "Rẻ trong phường",
  "gia-tot": "Giá tốt",
  "gia-tot-suy-ra": "Giá tốt · suy ra",
};
/** Mã nhãn của tin thiếu m² đạt ngưỡng ở đầu đắt của Khoảng giá/m² (CG16, CONTEXT.md «Giá tốt · suy ra»). */
export const NHAN_SUY_RA = "gia-tot-suy-ra";
/** Thước của dòng suy ra trong bước đọc nhẹ danh sách (CG16): khác «gia-m2» để `thieuGi` không coi là có thước phường. */
export const THUOC_SUY_RA = "gia-m2-suy-ra";
export const CHU_CAN_XAC_MINH = "Cần xác minh";

/** Chữ của từng mã lý do trong offer_price_rank.ly_do (420_price_rank.sql); mã lạ → `CHU_LY_DO_LA`. */
export const CHU_LY_DO: Record<string, string> = {
  "ngung-rao": "Ngừng rao — quá 21 ngày không thấy đăng lại",
  "chua-ro-loai": "Chưa rõ loại hình — không so được với căn cùng loại",
  "thieu-phuong": "Chưa rõ phường — không có nhóm để so",
  "thieu-gia": "Thiếu giá hoặc diện tích — không tính được giá/m²",
  "thieu-dt-va-pn": "Tin thuê thiếu cả diện tích lẫn số phòng ngủ — không so được",
  "ngoai-khoang": "Giá nằm ngoài khoảng hợp lệ để so",
  "phi-ly": "Diện tích hoặc số phòng phi lý — đã loại khỏi so sánh",
  "nhom-duoi-5": "Nhóm so sánh dưới 5 căn — chưa chấm hạng",
  "nhom-5-9": "Nhóm so sánh chỉ có 5–9 căn — có số, chưa gắn nhãn",
  "pn-duoi-10": "Chưa đủ 10 căn cùng số phòng ngủ — so với cả nhóm cùng loại trong phường",
};
export const CHU_LY_DO_LA = "Chưa chấm được hạng giá";

/** Chữ cho một mã lý do; `phi-ly:<lý do ON11>` dùng chữ của `phi-ly`. */
export function chuLyDo(ma: string): string {
  return CHU_LY_DO[ma.split(":")[0]] ?? CHU_LY_DO_LA;
}

/** Một hàng của bảng và sheet: `DealChiTiet` đã áp vai cộng các chữ tính phía máy chủ (`dealHang` của lib/deals). */
export type DealHang = DealChiTiet & {
  ten: string;
  thieu: string[];
  cau: string | null;
  tel: string | null;
  sdt: string | null;
  xemAnh: boolean;
};

/** Số phần trăm in ra: một chữ số thập phân như `bait_gap_pct`, bỏ «.0». Làm tròn về số nguyên thì 4,9 đọc thành 5 và tự mâu thuẫn với ngưỡng. */
export const soPct = (pct: number): string => String(Number(Math.abs(pct).toFixed(1)));

/** Cùng điều kiện với WHERE của `dealsSql`; `quaHan` do SQL tính vì mốc 45 ngày theo giờ DB. */
export function lyDoRoi(
  d: Pick<DealChiTiet, "discountPct" | "medianPerm2"> & {
    propertyType?: string | null;
    rank?: HangGia | null;
    khoangSuyRa?: Pick<KhoangSuyRa, "nhan" | "duoiPct"> | null;
  },
  quaHan: boolean,
): string | null {
  // CG16: tin mang «Giá tốt · suy ra» ở trong danh sách khi mức ở đầu đắt trong 5–50% và còn trong hạn — như căn có hạng.
  const k = d.khoangSuyRa;
  if (k?.nhan === NHAN_SUY_RA && !quaHan && k.duoiPct !== null && k.duoiPct >= NGUONG_VAO_PCT && k.duoiPct <= NGUONG_LOAI_PCT) return null;
  // CG9: có hạng tính sẵn thì lý do đọc từ bảng — tin không chấm mang mã lý do, tin có số mà không nhãn nói vì sao.
  if (d.rank) {
    const r = d.rank;
    if (r.below === null) return chuLyDo(r.reason ?? "");
    if (quaHan) return `Tin quá ${NGAY_TOI_DA} ngày chưa thấy lại`;
    if (r.reason === "nhom-5-9") return chuLyDo(r.reason);
    if (r.below < 0) return `Đắt hơn trung vị nhóm ${soPct(r.below)}%, không phải căn giá tốt`;
    if (r.below < NGUONG_VAO_PCT) return `Thấp hơn trung vị ${soPct(r.below)}%, dưới ngưỡng ${NGUONG_VAO_PCT}%`;
    if (r.below > NGUONG_LOAI_PCT) return `Thấp hơn trung vị ${soPct(r.below)}%, trên ngưỡng ${NGUONG_LOAI_PCT}%`;
    if (!r.label) return "Không nằm trong 20% rẻ nhất của nhóm";
    return null;
  }
  // CG8: thước là phường × loại hình (v_ruler_p2), không lùi về thước cả phường (Hỏi-2) — nên tin chưa rõ loại hay phường
  // thiếu thước cùng loại không có số giảm, và lý do nói đúng vì sao. `propertyType` vắng (undefined) là nơi gọi không mang loại.
  if (d.propertyType !== undefined && d.medianPerm2 === null) {
    const nhan = loaiHinh(d.propertyType);
    return nhan ? `Phường chưa đủ tin ${nhan.toLowerCase()} để dựng thước` : "Chưa rõ loại hình — không so được với thước cùng loại";
  }
  if (d.discountPct === null || d.medianPerm2 === null) return "Không tính được mức giảm";
  if (quaHan) return `Tin quá ${NGAY_TOI_DA} ngày chưa thấy lại`;
  if (d.discountPct < 0) return `Đắt hơn thước phường ${soPct(d.discountPct)}%, không phải căn giá tốt`;
  if (d.discountPct < NGUONG_VAO_PCT) return `Giảm ${soPct(d.discountPct)}%, dưới ngưỡng ${NGUONG_VAO_PCT}%`;
  if (d.discountPct > NGUONG_LOAI_PCT) return `Giảm ${soPct(d.discountPct)}%, trên ngưỡng ${NGUONG_LOAI_PCT}%`;
  return null;
}

/**
 * Cụm thước trong câu cho người (CG8): «thước căn hộ cùng phường». Tin có số giảm luôn có loại đã biết; không có loại thì giữ
 * «thước phường» (chỉ còn ở dữ liệu thử cũ không mang loại).
 */
export function thuocCua(t: string | null | undefined): string {
  const nhan = loaiHinh(t ?? null);
  return nhan ? `thước ${nhan.toLowerCase()} cùng phường` : "thước phường";
}

/** Cụm «cùng …» của nhóm so sánh theo cấp: dự án (CG10), toà hay phân khu (CG11, tên do bên đọc gắn vào `nodeName`), còn lại phường. */
function noiNhom(r: Pick<HangGia, "level" | "nodeName">): string {
  const ten = r.nodeName?.trim();
  if (r.level === "du_an") return `cùng dự án ${ten || "này"}`;
  if (r.level === "toa") return `cùng toà ${ten || "này"}`;
  if (r.level === "phan_khu") return `cùng phân khu ${ten || "này"}`;
  return "cùng phường";
}

/** Câu chứng minh của hạng giá (CG9): so với bao nhiêu căn, cùng nhóm nào, thấp hơn trung vị bao nhiêu, nhãn gì. */
export function cauHang(d: Pick<DealChiTiet, "propertyType"> & { rank?: HangGia | null }): string | null {
  const r = d.rank;
  if (!r || r.n === null || r.below === null) return null;
  const loai = loaiHinh(d.propertyType ?? null);
  const noi = noiNhom(r);
  const nhom = `So với ${fmtInt(r.n)} căn ${noi}, cùng loại${loai ? ` (${loai.toLowerCase()})` : ""}${r.bedroomsGroup !== null ? `, cùng ${r.bedroomsGroup}PN` : ""}`;
  const theo = r.metric === "gia-thang-pn" ? ", theo giá thuê tháng" : "";
  if (r.below < 0) return `${nhom}${theo}: đắt hơn trung vị ${soPct(r.below)}%.`;
  const phan = [`${nhom}${theo}: thấp hơn trung vị ${soPct(r.below)}%`];
  if (r.label) phan.push(`nằm trong 20% rẻ nhất — ${NHAN_HANG[r.label] ?? r.label}`);
  if (r.needsVerification) phan.push(`rẻ quá ${NGHI_NGO_PCT}% nên mang nhãn «${CHU_CAN_XAC_MINH}»: gọi xác minh trước khi tin`);
  return `${phan.join(", ")}.`;
}

/** Khoảng giá/m² suy ra (CG16): hàm chữ dời sang lib/format dùng chung với Invest (GC3); giữ tên ở đây cho Ops. */
export { chuKhoangGiaM2 };
/** Dải m² của khoảng (CG16): «≈ 68–92 m² · suy ra · dự án × 2 PN, 40 căn». */
export function chuDaiSuyRa(k: Pick<KhoangSuyRa, "areaP10" | "areaP90" | "areaN"> & { bedrooms?: number | null; pnNhom?: number | null }): string {
  const pn = k.bedrooms ?? k.pnNhom ?? null;
  return `${chuDaiM2({ p10: k.areaP10, p90: k.areaP90 })} · dự án${pn !== null ? ` × ${pn} PN` : ""}, ${fmtInt(k.areaN)} căn`;
}
/** Câu chứng minh của nhãn «Giá tốt · suy ra» (CG16): đầu đắt của khoảng (giá ÷ p10 — căn nhỏ nhất của dải) vẫn trong 20% thấp nhất
 * của dự án. Chữ khớp từng chữ câu trong CONTEXT.md mục «Giá tốt · suy ra». */
export function cauSuyRa(k: Pick<KhoangSuyRa, "nhan">): string | null {
  return k.nhan === NHAN_SUY_RA ? "Kể cả khi căn nhỏ nhất trong dải, giá/m² vẫn trong 20% thấp nhất của dự án" : null;
}
/** Câu khi lượt kiểm ngược mới nhất tắt nhãn suy ra (CG16): «Nhãn suy ra đang tắt: kiểm ngược 87% < 90%». */
export function chuNhanTat(t: Pick<TrangThaiSuyRa, "doDungPct">): string {
  return `Nhãn suy ra đang tắt: kiểm ngược ${t.doDungPct === null ? "—" : soPctVi(t.doDungPct)}% < 90%`;
}

/** Dải m² suy ra (CG10): «≈ a–b m² · suy ra», a, b = p10, p90 làm tròn. */
export const chuDaiM2 = (d: { p10: number; p90: number }): string => chuDienTichSuyRa({ low: d.p10, high: d.p90 });

/** Nhãn dòng thước trên trang theo cấp nhóm so sánh: dự án (CG10), toà, phân khu (CG11), còn lại phường. */
const NHAN_THUOC: Record<string, string> = { du_an: "Thước dự án", toa: "Thước toà", phan_khu: "Thước phân khu" };
export const nhanThuoc = (d: Pick<DealChiTiet, "rank">): string => NHAN_THUOC[d.rank?.level ?? ""] ?? "Thước phường";

/** Câu chứng minh: rẻ hơn thước bao nhiêu và đứng đâu so với ngưỡng. */
export function cauChungMinh(d: DealChiTiet): string | null {
  if (d.rank) return cauHang(d);
  if (!d.pricePerm2 || !d.medianPerm2 || d.discountPct === null) return null;
  // Trang một căn mở cả căn đã rời danh sách (Hỏi-1), nên câu phải đúng ngoài khoảng ngưỡng; số giảm âm là căn đắt hơn thước.
  const chenh = fmtInt(Math.abs(d.medianPerm2 - d.pricePerm2) / 1e6);
  const pct = soPct(d.discountPct);
  const thuoc = thuocCua(d.propertyType);
  if (d.discountPct < 0) return `Đắt hơn ${thuoc} ${chenh} tr/m², tức ${pct}%, nên không phải căn giá tốt.`;
  const re = `Rẻ hơn ${thuoc} ${chenh} tr/m², tức ${pct}%`;
  if (d.discountPct < NGUONG_VAO_PCT) return `${re}, chưa tới ngưỡng vào danh sách ${NGUONG_VAO_PCT}%.`;
  if (d.discountPct > NGUONG_LOAI_PCT) return `${re}, vượt ngưỡng loại ${NGUONG_LOAI_PCT}% nên đã rời danh sách.`;
  return d.discountPct > NGHI_NGO_PCT
    ? `${re}, vượt ngưỡng ${NGHI_NGO_PCT}% nên cần gọi xác minh trước khi tin.`
    : `${re}, trên ngưỡng vào danh sách ${NGUONG_VAO_PCT}% và chưa tới ngưỡng cần xác minh ${NGHI_NGO_PCT}%.`;
}

/** Mức giảm in trên tiêu đề, không ghép dấu trừ vào số âm: căn đắt hơn thước ghi dấu cộng. */
export const chuGiam = (pct: number): string => (pct < 0 ? `+${soPct(pct)}%` : `−${soPct(pct)}%`);

export type TabDeal = "du" | "xac-minh" | "thieu";
/** Mỗi căn đúng một tab: giảm trên ngưỡng là cần xác minh, còn lại thiếu mục là còn thiếu, còn lại đủ để gọi. */
export const tabCua = (d: Pick<DealHang, "suspect" | "thieu">): TabDeal => (d.suspect ? "xac-minh" : d.thieu.length > 0 ? "thieu" : "du");

export function loaiHinh(t: string | null): string | null {
  if (!t || t === "unknown") return null;
  return (LABELS_VI.property_type as Record<string, string>)[t] ?? null;
}

/** Tên căn: loại hình · m² · phòng ngủ · phường; thiếu mục nào bỏ mục đó. */
export function tenCan(d: DealChiTiet): string {
  return [
    loaiHinh(d.propertyType) ?? "Chưa rõ loại hình",
    d.areaM2 ? `${Math.round(d.areaM2)} m²` : null,
    d.bedrooms ? `${d.bedrooms}PN` : null,
    d.phuong,
  ].filter(Boolean).join(" · ");
}

/**
 * Căn còn thiếu gì. Chỉ nói ảnh, chữ bài khi vai được xem và đang ở máy thu, SĐT khi vai được xem: dữ liệu vắng vì
 * vai hay vì cloud không có nghĩa căn thiếu.
 */
export function thieuGi(
  d: Pick<DealChiTiet, "propertyType" | "areaM2" | "block" | "street" | "medianPerm2" | "postTextFull" | "sellerPhone" | "rank"> & { images: readonly unknown[] },
  vai: { xemNoiDung: boolean; mayThu: boolean },
): string[] {
  const out: string[] = [];
  if (!loaiHinh(d.propertyType)) out.push("Chưa rõ loại hình");
  if (!d.areaM2) out.push("Chưa có diện tích");
  if (vai.xemNoiDung && !d.block && !d.street) out.push("Chỉ biết phường, chưa có toà hay đường");
  // Tin thuê theo giá tháng có trung vị giá tháng, không có thước giá/m²: không tính là thiếu.
  if (!d.medianPerm2 && !(d.rank?.metric === "gia-thang-pn" && d.rank.median)) out.push("Chưa có thước phường");
  if (vai.xemNoiDung && vai.mayThu) {
    if (d.images.length === 0) out.push("Chưa có ảnh");
    if (!d.postTextFull) out.push("Chưa có chữ bài");
  }
  if (vai.xemNoiDung && !d.sellerPhone) out.push("Chưa có SĐT");
  return out;
}

/** Phần trăm in trên bảng danh sách: dấu phẩy thập phân. Câu trong sheet vẫn dùng `soPct`. */
export const soPctVi = (pct: number): string => soPct(pct).replace(".", ",");

/** Bán hay thuê trên URL; `rent` là `rent_lt` trong bảng hạng. */
export type KindDeal = "sale" | "rent";
export type TabTrang = "all" | TabDeal;
/** Cỡ trang được chọn; giá trị khác trên URL về mặc định. */
export const CO_TRANG_DEAL = [15, 25, 50] as const;
/** Loại hình lọc được: mọi loại của sổ từ vựng trừ «Chưa rõ». */
export const LOAI_LOC: readonly string[] = VOCAB.property_type.filter((v) => v !== PROPERTY_TYPE.unknown);

/** Điều kiện của danh sách, đọc từ URL. Giá trị sai khuôn bị bỏ qua, không làm hỏng trang. */
/**
 * Bốn ô lọc đặc điểm (CG12): tham số URL → trục từ vựng của cột tin. Tham số tiếng Anh như `location`, `type`.
 * `view` lọc tin có mã trong danh sách view của tin.
 */
export const LOC_DAC_DIEM = [
  { thamSo: "direction", truc: "direction_faces", nhan: "Hướng" },
  { thamSo: "view", truc: "view", nhan: "View" },
  { thamSo: "furnished", truc: "furnished", nhan: "Nội thất" },
  { thamSo: "legal", truc: "documents_available", nhan: "Pháp lý" },
] as const;
export type ThamSoDacDiem = (typeof LOC_DAC_DIEM)[number]["thamSo"];
export type TrucDacDiem = (typeof LOC_DAC_DIEM)[number]["truc"];
/**
 * Mức lọc nội thất (tầng đọc, GS phán 08/12): cột `furnished` của tin mang năm chữ nguồn (trục furnished_level, TS1 169); ô lọc gom
 * về ba mức của trục furnished theo bảng gần nhất TS1 khai ở pipeline/mappings.yaml. `negotiable` không có chữ nguồn nào nên không là
 * lựa chọn. Câu SQL của deals.ts dựng CASE từ đúng bảng này.
 */
export const MUC_NOI_THAT: Readonly<Record<string, string>> = Object.freeze({
  [FURNISHED_LEVEL.noi_that_cao_cap]: FURNISHED.furnished, [FURNISHED_LEVEL.noi_that_day_du]: FURNISHED.furnished,
  [FURNISHED_LEVEL.hoan_thien_co_ban]: FURNISHED.partially,
  [FURNISHED_LEVEL.ban_giao_tho]: FURNISHED.unfurnished, [FURNISHED_LEVEL.nha_trong]: FURNISHED.unfurnished,
});
/** Mã hợp lệ của từng ô và nhãn tiếng Việt, từ sổ từ vựng. Ô nội thất là ba mức lọc; ô pháp lý là chín mã của TS1. */
export const MA_DAC_DIEM: Record<TrucDacDiem, readonly string[]> = {
  direction_faces: VOCAB.direction_faces, view: VOCAB.view, furnished: [FURNISHED.furnished, FURNISHED.partially, FURNISHED.unfurnished],
  documents_available: VOCAB.documents_available,
};
export const NHAN_DAC_DIEM: Record<TrucDacDiem, Record<string, string>> = {
  direction_faces: LABELS_VI.direction_faces, view: LABELS_VI.view, furnished: LABELS_VI.furnished, documents_available: LABELS_VI.documents_available,
};
/** Nhãn ở sheet một căn: nội thất hiện nguyên văn chữ nguồn (năm mức), ô khác như ô lọc. */
export const NHAN_DAC_DIEM_TIN: Record<TrucDacDiem, Record<string, string>> = { ...NHAN_DAC_DIEM, furnished: LABELS_VI.furnished_level };

export type ThamSoDeal = {
  location: string | null;
  project: string | null;
  type: string | null;
  /** CG12: bốn ô đặc điểm — vắng tương đương null (không lọc). */
  direction?: string | null;
  view?: string | null;
  furnished?: string | null;
  legal?: string | null;
  kind: KindDeal;
  tab: TabTrang;
  page: number;
  size: number;
};

export function docThamSoDeal(sp: Record<string, string | string[] | undefined>): ThamSoDeal {
  const mot = (k: string) => { const v = sp[k]; return typeof v === "string" ? v : Array.isArray(v) ? v[0] ?? null : null; };
  const location = mot("location"), project = mot("project"), type = mot("type"), tab = mot("tab");
  const page = Number(mot("page")), size = Number(mot("size"));
  return {
    location: location && /^vn(-[a-z0-9]+)*$/.test(location) ? location : null,
    project: project && /^[0-9]{1,18}$/.test(project) ? project.replace(/^0+(?=\d)/, "") : null,
    type: type && LOAI_LOC.includes(type) ? type : null,
    // Chỉ thêm khoá khi mã hợp lệ: vắng khoá = không lọc (đường dẫn cũ đọc lại bằng nhau từng khoá, CG3-AC-5).
    ...Object.fromEntries(LOC_DAC_DIEM.flatMap(({ thamSo, truc }) => {
      const v = mot(thamSo);
      return v && MA_DAC_DIEM[truc].includes(v) ? [[thamSo, v]] : [];
    })),
    kind: mot("kind") === "rent" ? "rent" : "sale",
    tab: tab === "du" || tab === "xac-minh" || tab === "thieu" ? tab : "all",
    page: Number.isInteger(page) && page >= 1 ? page : 1,
    size: (CO_TRANG_DEAL as readonly number[]).includes(size) ? size : CO_TRANG_DEAL[0],
  };
}

/** Đường dẫn của danh sách theo điều kiện; giá trị mặc định không ghi lên URL. */
export function urlThamSoDeal(p: ThamSoDeal): string {
  const q = new URLSearchParams();
  if (p.location) q.set("location", p.location);
  if (p.project) q.set("project", p.project);
  if (p.type) q.set("type", p.type);
  for (const { thamSo } of LOC_DAC_DIEM) { const v = p[thamSo]; if (v) q.set(thamSo, v); }
  if (p.kind !== "sale") q.set("kind", p.kind);
  if (p.tab !== "all") q.set("tab", p.tab);
  if (p.page > 1) q.set("page", String(p.page));
  if (p.size !== CO_TRANG_DEAL[0]) q.set("size", String(p.size));
  const s = q.toString();
  return s ? `/ops/deals?${s}` : "/ops/deals";
}

/** Một mục của cây vị trí; `value` là `area:<mã>`, `project:<mã>`, hay `nhom:<...>` cho hai nhánh không chọn được. */
export type NutViTri = { value: string; label: string; count: number; children?: NutViTri[] };

/** Phần phân trang của danh sách đọc ở máy chủ. */
export type TrangDeal = {
  thamSo: ThamSoDeal;
  /** Số căn của từng tab trên toàn tập đã lọc. */
  dem: Record<TabTrang, number>;
  /** Số căn của tab đang mở. */
  tong: number;
  /** Tab của từng căn trên trang, theo luật đầy đủ ở mọi vai. */
  tabDong: Record<string, TabDeal>;
  page: number;
  cay: NutViTri[];
  /** Số căn cùng tiêu chí và số căn cùng phường của từng căn trên trang, đếm trên toàn tập đã lọc (CG17). */
  cungTieuChi?: Record<string, CungTieuChi>;
  /** Dòng kiểm ngược mới nhất của nhãn suy ra (CG16); null ở cloud hay khi chưa có lượt. */
  suyRa?: TrangThaiSuyRa | null;
  /** CG12: bốn ô lọc đặc điểm — `co` false khi DB đang đọc chưa có bốn cột (cloud trước khi áp DDL). */
  dacDiem?: DacDiemTrang;
  /** CG12: bốn đặc điểm của từng tin trên trang; vắng khi DB chưa có bốn cột. */
  dacDiemTin?: Record<string, DacDiemTin>;
};

/** Số phủ của một ô: «Có giá trị x / y tin» và số tin theo từng mã, trong phạm vi kind + vị trí + loại hình đang chọn. */
export type PhuDacDiem = { x: number; y: number; theoGiaTri: Record<string, number> };
/** `soCan`: số căn danh sách hiện khi chọn từng giá trị, cùng các ô khác đang lọc. */
export type DacDiemTrang = { co: boolean; phu: Record<TrucDacDiem, PhuDacDiem> | null; soCan?: Record<TrucDacDiem, Record<string, number>> };
/** Bốn đặc điểm của một tin (CG12). */
export type DacDiemTin = { direction_faces: string | null; view: string[] | null; furnished: string | null; documents_available: string | null };

/** Biên diện tích của «căn cùng tiêu chí»: ±25% quanh căn đang xem. */
export const BIEN_DIEN_TICH = 0.25;
/** Số căn tối đa tab «Căn cùng tiêu chí» liệt kê; tổng vẫn ghi đủ (CG17 Hỏi-1). */
export const SO_CUNG_TOI_DA = 20;

/** Hai số của tab «Căn cùng tiêu chí» cho một căn: theo đủ tiêu chí, và nới về cả phường. */
export type CungTieuChi = { tieuChi: number; phuong: number };

/** Một căn của tập để so: đủ trường cho tiêu chí và thứ tự, không kéo ảnh hay chữ bài (CG17). */
export type DongSo = {
  offerId: string;
  canKey: string;
  areaId: string | null;
  propertyType: string | null;
  areaM2: number | null;
  suspect: boolean;
  discountPct: number | null;
};

/** Mô tả tiêu chí đang so và tiêu chí bị bỏ vì căn thiếu trường. */
export function moTaCungTieuChi(d: Pick<DealChiTiet, "phuong" | "propertyType" | "areaM2">, chiPhuong = false): { moTa: string[]; bo: string[] } {
  if (!d.phuong) return { moTa: ["Chưa gắn phường"], bo: [] };
  const loai = !chiPhuong ? loaiHinh(d.propertyType) : null;
  const dt = !chiPhuong && d.areaM2 ? ([d.areaM2 * (1 - BIEN_DIEN_TICH), d.areaM2 * (1 + BIEN_DIEN_TICH)] as const) : null;
  const moTa = [d.phuong, loai, dt ? `${Math.round(dt[0])}–${Math.round(dt[1])} m²` : null].filter((x): x is string => Boolean(x));
  const bo = chiPhuong ? [] : [!loai ? "Chưa rõ loại hình nên không so loại hình" : null, !dt ? "Chưa có diện tích nên không so diện tích" : null].filter((x): x is string => Boolean(x));
  return { moTa, bo };
}

/**
 * Căn cùng tiêu chí trên toàn tập (CG17): cùng mã phường, cùng loại hình, diện tích ±25%; ứng viên thiếu loại hình hay diện tích không được
 * tính khi căn đang xem có trường ấy (luật của `canCungTieuChi` đã ký 02/11). Loại chính căn theo mã căn. Thứ tự: căn cần xác minh cuối,
 * giảm nhiều trước, mã căn tăng dần. `chiPhuong` nới về cùng phường. Căn chưa gắn phường không so với căn nào.
 */
export function locCungTieuChi<T extends DongSo>(d: DongSo, tap: T[], chiPhuong = false): T[] {
  if (!d.areaId) return [];
  const loai = !chiPhuong ? loaiHinh(d.propertyType) : null;
  const dt = !chiPhuong && d.areaM2 ? ([d.areaM2 * (1 - BIEN_DIEN_TICH), d.areaM2 * (1 + BIEN_DIEN_TICH)] as const) : null;
  return tap
    .filter((r) => r.canKey !== d.canKey && r.areaId === d.areaId)
    .filter((r) => !loai || loaiHinh(r.propertyType) === loai)
    .filter((r) => !dt || (r.areaM2 !== null && r.areaM2 >= dt[0] && r.areaM2 <= dt[1]))
    .sort((a, b) => Number(a.suspect) - Number(b.suspect) || (b.discountPct ?? 0) - (a.discountPct ?? 0) || (a.canKey < b.canKey ? -1 : a.canKey > b.canKey ? 1 : 0));
}

/**
 * Căn cùng tiêu chí với căn đang xem, trong danh sách đã tải (đường lùi khi chưa có bảng hạng): cùng thứ tự danh sách, căn cần xác minh đứng
 * cuối, còn lại giảm nhiều trước. Mặc định cùng phường, cùng loại hình, diện tích ±25%; `chiPhuong` nới về cùng phường. Không biết loại
 * hình hay diện tích thì bỏ tiêu chí đó, và nói rõ trong `moTa`.
 */
export function canCungTieuChi<T extends DealChiTiet>(d: T, rows: T[], chiPhuong = false): { moTa: string[]; bo: string[]; can: T[] } {
  const { moTa, bo } = moTaCungTieuChi(d, chiPhuong);
  if (!d.phuong) return { moTa, bo, can: [] };
  const loai = !chiPhuong ? loaiHinh(d.propertyType) : null;
  const dt = !chiPhuong && d.areaM2 ? ([d.areaM2 * (1 - BIEN_DIEN_TICH), d.areaM2 * (1 + BIEN_DIEN_TICH)] as const) : null;
  const can = rows
    .filter((r) => r.offerId !== d.offerId && r.phuong === d.phuong)
    .filter((r) => !loai || loaiHinh(r.propertyType) === loai)
    .filter((r) => !dt || (r.areaM2 !== null && r.areaM2 >= dt[0] && r.areaM2 <= dt[1]))
    .sort((a, b) => Number(a.suspect) - Number(b.suspect) || (b.discountPct ?? 0) - (a.discountPct ?? 0));
  return { moTa, bo, can };
}

/** Nhãn số lần đăng trên thẻ — «mới» cũ thật ra nghĩa là «chưa đăng lại» (OPS-12). */
export function repostLabel(n: number | null | undefined): string {
  return `đăng ${n && n > 1 ? n : 1} lần`;
}

// ---------- CG11 gia-tot-cap-toa: hạng cấp toà / phân khu (bảng offer_price_rank_toa, migration 147 — chỉ máy thu) ----------

/** Hạng cấp toà hay phân khu của một tin; `cap` null là dòng lùi không số (toà và phân khu đều dưới 10 căn). */
export type HangToa = {
  cap: "toa" | "phan_khu" | null;
  buildingKey: string | null;
  tenToa: string | null;
  subzoneId: string | null;
  tenPhanKhu: string | null;
  tenDuAn: string | null;
  n: number | null;
  pnNhom: number | null;
  thuoc: string | null;
  nhan: string | null;
  lyDo: "toa-duoi-10" | "toa-pk-duoi-10" | null;
  hangPct: number | null;
};

/** Câu so sánh cấp toà / phân khu trên trang một căn (CG11 AC-6); nhãn «Giá tốt» hiện riêng bằng Badge. */
export function cauHangToa(h: HangToa, d: Pick<DealChiTiet, "propertyType">): string {
  if (h.lyDo === "toa-pk-duoi-10" || h.cap === null) return "Toà và phân khu chưa đủ 10 căn — xem hạng cấp dự án";
  if (h.lyDo === "toa-duoi-10") return `Toà chưa đủ 10 căn — so với ${h.n} căn cùng phân khu ${h.tenPhanKhu ?? "chưa rõ tên"}`;
  const loai = loaiHinh(d.propertyType)?.toLowerCase();
  const noi = h.cap === "toa" ? `cùng toà ${h.tenToa ?? "chưa rõ tên"}` : `cùng phân khu ${h.tenPhanKhu ?? "chưa rõ tên"}`;
  const duAn = h.tenDuAn ? ` (${h.tenDuAn})` : "";
  const phan = [`So với ${h.n} căn ${noi}${duAn}`];
  if (loai) phan.push(`cùng loại (${loai})`);
  if (h.pnNhom != null) phan.push(`cùng ${h.pnNhom}PN`);
  if (h.thuoc === "gia-thang-pn") phan.push("theo giá thuê tháng");
  return phan.join(", ");
}

/** Dải tầng từ tham số URL: «a-b» hay «a», số nguyên 0–99, a ≤ b; vắng → null; sai dạng → "sai" (trang báo, không lọc). */
export function parseFloor(v: string | string[] | undefined | null): { tu: number; den: number } | "sai" | null {
  const s = Array.isArray(v) ? v[0] : v;
  if (s === undefined || s === null || s.trim() === "") return null;
  const m = /^\s*([0-9]{1,2})\s*(?:-\s*([0-9]{1,2}))?\s*$/.exec(s);
  if (!m) return "sai";
  const tu = Number(m[1]), den = m[2] === undefined ? tu : Number(m[2]);
  return tu <= den ? { tu, den } : "sai";
}
