// noi-du-an-s06-quyet.mjs — DA7 noi-du-an-s06: tờ quyết cho mã dự án S06 (≥10 tin căn hộ đang rao) mà thẻ luật DA32 để
// `chua_noi`. Hàm thuần, không DB: đề xuất nút (AC-1), đọc khuôn ô `quyet`, mười rào (AC-4), dựng tờ JSON + Markdown, băm tờ.
// Lệnh noi-du-an-s06.mjs (--to-quyet, --kiem-quyet, --ap-quyet) đọc DB rồi gọi các hàm này.
// Thiết kế: _acceptance/noi-du-an-s06/design.md §2 điểm 2–5; kế hoạch: plan.md.
import { createHash } from "node:crypto";

import { chuanKhop, DO_DAI_BI_DANH, laTenRong } from "./noi-du-an-s06-lop.mjs";

/** Căn cứ của dòng project_link_rules mỗi tờ quyết đã áp (người, giờ, băm tờ đã điền). */
export const CAN_CU_NGUOI = "S06-nguoi-duyet";
/** Lý do của mã người từ chối: «nguoi:<lý do>» (Hỏi-2, không thêm trạng thái mới). */
export const TIEN_TO_NGUOI = "nguoi:";
/** Xã người ghi cho dòng nối của tờ (`…@<id xã>`) lưu ở ly_do của dòng noi — lệnh soát kiểm tỉnh mã không biết tỉnh bằng nó. */
export const TIEN_TO_XA = "xa:";
export const SO_DE_XUAT = 3;
/** Mười rào của lệnh áp tờ (AC-4) — tên in trong thông điệp, test so đúng chữ. */
export const RAO = Object.freeze({
  lechTinh: "lech-tinh", khongPhaiDuAn: "khong-phai-du-an", nutKhongXa: "nut-khong-xa", nutKhongCo: "nut-khong-co",
  lyDoRong: "ly-do-rong", khuonSai: "khuon-sai", xaSaiCap: "xa-sai-cap", bamLech: "bam-lech", maKhongTinh: "ma-khong-tinh",
  toCu: "to-cu",
});
const CAP_XA = "submarket"; // cây khu hai cấp: xã (submarket) → thị trường tỉnh (market)

/** Dòng project_links đang trỏ luật của một tờ quyết chưa đảo. l: dòng đọc kèm can_cu, dao của luật. */
export const laNguoiQuyet = (l) => l?.luat_can_cu === CAN_CU_NGUOI && !l.luat_dao;

/** Mã vào tờ: `chua_noi` do máy — không phải lý do người, không trỏ tờ chưa đảo. */
export const vaoTo = (l) => l?.status === "chua_noi" && !laNguoiQuyet(l) && !String(l.ly_do ?? "").startsWith(TIEN_TO_NGUOI);

/**
 * Đề xuất tối đa ba nút cho một mã. Nút dự án có xã cấp phường ở area_ids[1] mà tên hay một bí danh (từ 8 ký tự sau chuẩn khớp
 * giữ dấu, như phanLop) nằm trọn trong tên mã hay chữ một tin; xếp theo số tin khớp giảm dần, hoà → id nhỏ trước.
 * Mã biết tỉnh: chỉ nút cùng tỉnh với tin. Mã không biết tỉnh (tin chưa gắn xã): mọi tỉnh, mỗi đề xuất mang cờ chua_biet_tinh —
 * người chọn phải ghi `@<id xã>`.
 * @param {{ten: string, tinh: string[], chu: string[]}} m  chu: chữ từng tin (tiêu đề + nội dung)
 * @param {{id: number, name: string, aliases?: string[]|null, tinh: string|null, coXa: boolean}[]} nut  nút project
 * @returns {{node_id: number, ten: string, so_tin_khop: number, chua_biet_tinh: boolean}[]}
 */
export function deXuat(m, nut) {
  const tinh = new Set(m.tinh ?? []);
  const chuaBietTinh = tinh.size === 0;
  const tenMa = laTenRong(m.ten) ? "" : String(m.ten);
  const chu = (m.chu ?? []).map((t) => ` ${chuanKhop(`${tenMa} ${t ?? ""}`)} `);
  const ra = [];
  for (const n of nut) {
    if (!n.coXa || n.tinh == null) continue;
    if (!chuaBietTinh && !tinh.has(n.tinh)) continue; // cùng tỉnh với tin của mã
    const khoa = [...new Set([n.name, ...(n.aliases ?? [])].map(chuanKhop))].filter((k) => k.length >= DO_DAI_BI_DANH);
    if (!khoa.length) continue;
    let soTin = 0;
    for (const t of chu) if (khoa.some((k) => t.includes(` ${k} `))) soTin++;
    if (soTin > 0) ra.push({ node_id: Number(n.id), ten: String(n.name), so_tin_khop: soTin, chua_biet_tinh: chuaBietTinh });
  }
  return ra.sort((a, b) => b.so_tin_khop - a.so_tin_khop || a.node_id - b.node_id).slice(0, SO_DE_XUAT);
}

const KHUON_XA = /^[a-z0-9][a-z0-9_-]*$/;

/**
 * Đọc ô quyet. Sáu khuôn: trống · noi:<id> · noi:<id>@<id xã> · duc:<tên> · duc:<tên>@<id xã> · tu-choi:<lý do>.
 * @returns {{loai: 'trong'} | {loai: 'noi', nodeId: number, xa: string|null} | {loai: 'duc', ten: string, xa: string|null}
 *   | {loai: 'tu-choi', lyDo: string} | {loi: string, chi: string}}
 */
export function docQuyet(o) {
  const s = String(o ?? "").trim();
  if (!s) return { loai: "trong" };
  const i = s.indexOf(":");
  if (i < 0) return { loi: RAO.khuonSai, chi: "thiếu «:» — noi:<id> · duc:<tên> · tu-choi:<lý do>" };
  const loai = s.slice(0, i).trim();
  const than = s.slice(i + 1).trim();
  if (loai === "tu-choi") return than ? { loai, lyDo: than } : { loi: RAO.lyDoRong, chi: "tu-choi: cần lý do" };
  if (loai !== "noi" && loai !== "duc") return { loi: RAO.khuonSai, chi: `loại «${loai}» không có — noi · duc · tu-choi` };
  const j = than.lastIndexOf("@");
  const goc = (j < 0 ? than : than.slice(0, j)).trim();
  const xa = j < 0 ? null : than.slice(j + 1).trim();
  if (xa !== null && !KHUON_XA.test(xa)) return { loi: RAO.khuonSai, chi: "xã sau «@» phải là id khu (chữ thường, số, gạch)" };
  if (loai === "noi") {
    if (!/^[1-9][0-9]*$/.test(goc)) return { loi: RAO.khuonSai, chi: "noi: cần id nút là số" };
    return { loai, nodeId: Number(goc), xa };
  }
  if (laTenRong(goc)) return { loi: RAO.khuonSai, chi: "duc: cần tên dự án" };
  return { loai, ten: goc, xa };
}

/**
 * Rào một dòng đã điền (trừ băm và tờ cũ — xét ở kiemTo).
 * @param {{ma: string, quyet: string}} d
 * @param {{ma: Map<string, {tinh: string[], xaNhieu: string|null}>, nut: Map<number, {node_type: string, region_type: string|null,
 *   tinh: string|null}>, khu: Map<string, {region_type: string, tinh: string|null}>}} ctx
 * @returns {{q: ReturnType<typeof docQuyet>, loi: {rao: string, chi: string}[]}}
 */
export function kiemDong(d, ctx) {
  const q = docQuyet(d.quyet);
  if (q.loi) return { q, loi: [{ rao: q.loi, chi: q.chi }] };
  if (q.loai === "trong" || q.loai === "tu-choi") return { q, loi: [] };
  const m = ctx.ma.get(d.ma);
  const tinhMa = new Set(m?.tinh ?? []);
  const loi = [];
  let tinhXaGhi = null;
  if (q.xa != null) {
    const k = ctx.khu.get(q.xa);
    if (!k || k.region_type !== CAP_XA) loi.push({ rao: RAO.xaSaiCap, chi: `xã ghi ${q.xa} không phải khu cấp xã` });
    else tinhXaGhi = k.tinh;
  }
  if (tinhMa.size === 0 && q.xa == null) loi.push({ rao: RAO.maKhongTinh, chi: "tin của mã chưa gắn xã — ghi @<id xã> cùng tỉnh" });
  if (tinhXaGhi != null && tinhMa.size > 0 && !tinhMa.has(tinhXaGhi)) {
    loi.push({ rao: RAO.lechTinh, chi: `xã ghi ${q.xa} khác tỉnh với tin của mã` });
  }
  // Tỉnh để so: tỉnh của tin; mã không biết tỉnh lấy tỉnh của xã người ghi.
  const tinhSo = tinhMa.size > 0 ? tinhMa : tinhXaGhi != null ? new Set([tinhXaGhi]) : null;
  if (q.loai === "noi") {
    const n = ctx.nut.get(q.nodeId);
    if (!n) loi.push({ rao: RAO.nutKhongCo, chi: `nút #${q.nodeId} không có` });
    else if (n.node_type !== "project") loi.push({ rao: RAO.khongPhaiDuAn, chi: `nút #${q.nodeId} là ${n.node_type}` });
    else if (n.region_type !== CAP_XA) loi.push({ rao: RAO.nutKhongXa, chi: `nút #${q.nodeId} không có xã cấp phường ở area_ids[1]` });
    else if (tinhSo && !tinhSo.has(n.tinh)) loi.push({ rao: RAO.lechTinh, chi: `nút #${q.nodeId} ở tỉnh khác với tin của mã` });
  } else if (q.xa == null && m?.xaNhieu != null) {
    const k = ctx.khu.get(m.xaNhieu);
    if (!k || k.region_type !== CAP_XA) loi.push({ rao: RAO.xaSaiCap, chi: "xã nhiều tin nhất của mã không phải cấp xã — ghi @<id xã>" });
  }
  return { q, loi };
}

/**
 * Mọi rào trên cả tờ (trừ băm): khuôn từng dòng, mã trùng, tờ cũ (mã trên tờ không còn trong hàng hay lý do máy đổi; hàng có mã
 * mới không trên tờ), và kiemDong. dong 0 = cả tờ.
 * @param {{dong?: unknown}} to
 * @param {Parameters<typeof kiemDong>[1] & {hang: Map<string, string>}} ctx  hang: mã → lý do máy của mã đang vào tờ
 * @returns {{loi: {dong: number, rao: string, chi: string}[], ketQua: {dong: number, q: object|null, loi: object[]}[]}}
 */
export function kiemTo(to, ctx) {
  if (!Array.isArray(to?.dong)) return { loi: [{ dong: 0, rao: RAO.khuonSai, chi: "tờ không có mảng «dong»" }], ketQua: [] };
  const loi = [];
  const ketQua = [];
  const daThay = new Set();
  to.dong.forEach((d, i) => {
    const so = i + 1;
    const ma = typeof d?.ma === "string" ? d.ma : "";
    if (!ma || daThay.has(ma)) {
      const l = { rao: RAO.khuonSai, chi: ma ? "mã lặp trên tờ" : "dòng thiếu mã" };
      loi.push({ dong: so, ...l });
      ketQua.push({ dong: so, q: null, loi: [l] });
      return;
    }
    daThay.add(ma);
    const r = kiemDong(d, ctx);
    const lDong = [...r.loi];
    if (!ctx.hang.has(ma)) lDong.push({ rao: RAO.toCu, chi: "mã không còn chua_noi do máy — dựng tờ mới" });
    else if (ctx.hang.get(ma) !== d.ly_do_may) lDong.push({ rao: RAO.toCu, chi: "lý do máy của mã đã đổi — dựng tờ mới" });
    for (const l of lDong) loi.push({ dong: so, ...l });
    ketQua.push({ dong: so, q: r.q, loi: lDong });
  });
  const thieu = [...ctx.hang.keys()].filter((ma) => !daThay.has(ma)).length;
  if (thieu) loi.push({ dong: 0, rao: RAO.toCu, chi: `${thieu} mã mới vào hàng không có trên tờ — dựng tờ mới` });
  return { loi, ketQua };
}

const soChuoi = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** sha256 hex của JSON mảng [mã, lý do máy, quyet] sắp theo mã. Tờ trống (mọi quyet rỗng) ra «băm tờ trống». */
export function bamTo(dong) {
  const chuan = (dong ?? []).map((d) => [String(d?.ma ?? ""), String(d?.ly_do_may ?? ""), String(d?.quyet ?? "").trim()])
    .sort((a, b) => soChuoi(a[0], b[0]) || soChuoi(a[2], b[2]));
  return createHash("sha256").update(JSON.stringify(chuan)).digest("hex");
}

export const HUONG_DAN = [
  "Điền ô «quyet» của từng dòng, một trong:",
  "  noi:<id nút>            nối mã vào nút dự án có sẵn (thường là đề xuất)",
  "  noi:<id nút>@<id xã>    như trên, bắt buộc khi mã không biết tỉnh (cờ chua_biet_tinh)",
  "  duc:<tên dự án>         đúc nút ứng viên mới tại xã nhiều tin nhất của mã",
  "  duc:<tên dự án>@<id xã> đúc tại xã người ghi (bắt buộc khi mã không biết tỉnh)",
  "  tu-choi:<lý do>         từ chối, lý do không rỗng",
  "  (để trống)              giữ dòng máy, mã còn «chưa người quyết»",
  "Rồi: node noi-du-an-s06.mjs --kiem-quyet <tệp> → «băm tờ đã điền»; áp: --ap-quyet <tệp> --bam <băm> --nguoi <tên>.",
].join("\n");

const fmt = (n) => Number(n).toLocaleString("vi-VN");
const o = (s) => String(s ?? "").replace(/\|/g, "/").trim() || "(không biết)";

/**
 * Dựng tờ: một dòng mỗi mã, sắp theo số tin giảm dần (hoà → mã). Ô quyet trống; băm tờ trống ở cuối Markdown và trong JSON.
 * @param {{ma: string, ten: string, tinh: string|null, xa: string|null, xa_id: string|null, so_tin: number, ly_do_may: string,
 *   de_xuat: ReturnType<typeof deXuat>}[]} ds
 */
export function dungTo(ds) {
  const dong = [...ds].sort((a, b) => b.so_tin - a.so_tin || soChuoi(a.ma, b.ma)).map((d, i) => ({
    dong: i + 1, ma: d.ma, ten: d.ten, tinh: d.tinh ?? null, xa: d.xa ?? null, xa_id: d.xa_id ?? null, so_tin: d.so_tin,
    ly_do_may: d.ly_do_may, de_xuat: d.de_xuat, quyet: "",
  }));
  const bam = bamTo(dong);
  const to = { loai: "to-quyet-s06", nguon: "S06", huong_dan: HUONG_DAN, bam_to_trong: bam, dong };
  const md = ["# Tờ quyết S06 — mã dự án máy không nối được", "", "```", HUONG_DAN, "```", "",
    "| Dòng | Mã | Tên dự án | Tỉnh | Xã | Tin | Lý do máy | Đề xuất (id · tên · tin khớp) |", "|---|---|---|---|---|---|---|---|"];
  for (const d of dong) {
    const dx = d.de_xuat.map((x) => `#${x.node_id} ${o(x.ten)} · ${x.so_tin_khop}${x.chua_biet_tinh ? " · chưa biết tỉnh" : ""}`).join("<br>");
    md.push(`| ${d.dong} | ${o(d.ma)} | ${o(d.ten)} | ${o(d.tinh)} | ${o(d.xa)} | ${fmt(d.so_tin)} | ${o(d.ly_do_may)} | ${dx || "—"} |`);
  }
  md.push("", `băm tờ trống: ${bam}`);
  return { to, markdown: md.join("\n") + "\n", bam };
}

/** Một dòng vi phạm cho thông điệp: «dòng n: rào — chi tiết» hay «cả tờ: rào — chi tiết». */
export const dongLoi = (l) => `${l.dong ? `dòng ${l.dong}` : "cả tờ"}: ${l.rao} — ${l.chi}`;
