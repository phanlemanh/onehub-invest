// s09-can-cao-tang-mau.mjs — DA43 nap-s09-can-cao-tang-vao-danh-ba, bàn đo E10 (mẫu năm khuôn): so một cặp S09 → căn có S16 đã khớp với
// dữ liệu thô của S16. Hàm thuần, không DB; chỉ bàn đo `scripts/danh-ba-s09-can-that.mjs` dùng, bước căn không import tệp này.
// Số căn phía S16 KHÔNG đi qua `tachMa` (bộ ấy sinh số trục mà bước căn đã khớp — so với nó là so một giá trị với chính nó, vòng 2 t12).
// Bảng thô S16 không có trường số căn, nên suy từ ba trường thô: mã căn, trừ tên toà ở đầu, trừ tầng liền sau → phần còn lại là số căn.

const b0 = (s) => String(s ?? "").trim().toUpperCase().replace(/^0+(?=[0-9A-Z])/, "");
const tron = (s) => String(s ?? "").toUpperCase().replace(/[\s._-]+/g, "");

/**
 * Số căn của một mã S16 từ trường thô; không suy được thì null (bên gọi đếm riêng, không tính là đúng).
 * @param {{ma16: string|null, toa16: string|null, tang16: string|null}} r  ma16 = bí danh `<dự án>/<mã căn>` hay mã trần
 */
export function soS16Tho({ ma16, toa16, tang16 }) {
  const s = String(ma16 ?? "");
  const ma = s.slice(s.indexOf("/") + 1).trim();
  if (tang16 != null && String(tang16).trim() !== "") {
    const toa = tron(toa16), m = tron(ma), t = b0(tang16);
    if (!toa || !m.startsWith(toa)) return null;
    const sau = m.slice(toa.length);
    // Tầng viết hai chữ số trước (mã S16 viết «05»), rồi mới tới tầng trần.
    const tang = [t.replace(/^\d(?!\d)/, "0$&"), t].find((x) => sau.startsWith(x));
    const so = tang === undefined ? "" : sau.slice(tang.length);
    return so ? b0(so) : null;
  }
  const doan = ma.split(/[._-]/).filter(Boolean);
  return doan.length >= 3 ? b0(doan.at(-1)) : null; // <toà><dấu><tầng><dấu><số>: dấu tách chỉ rõ số căn
}

/** Một cặp: thiếu tầng, thiếu số, hay đủ để so; đủ thì đúng hay sai. */
export function xetCap(r) {
  const so16 = soS16Tho(r);
  const thieuTang = r.tang16 == null || String(r.tang16).trim() === "";
  const so09 = b0(String(r.ma).trim().split(/[._]/).at(-1));
  const soDung = so16 === null ? null : so09 === so16;
  const tangDung = thieuTang ? null : b0(r.tang_ten) === b0(r.tang16);
  return { du: so16 !== null && !thieuTang, thieuSo: so16 === null, thieuTang, soDung, tangDung, sai: soDung === false || tangDung === false };
}

export const NAM_KHUON = Object.freeze(["ba_doan", "hai_doan_gach", "hai_doan_tran", "gach_duoi", "toa_viet_tat"]);

/**
 * Mẫu của từng khuôn: tối đa `toiDa` cặp, cặp đủ để so đi trước (thứ tự vào giữ nguyên). Cặp thiếu tầng hay thiếu số được đếm riêng và
 * không tính là đúng (vòng 2 t13).
 * @param {Array<object>} rows đã xếp theo hạt giống; @param {(r:object)=>string} khuon
 */
export function chonMau(rows, khuon, toiDa) {
  const ra = {};
  for (const k of NAM_KHUON) {
    const cua = rows.filter((r) => khuon(r) === k).map((r) => ({ r, x: xetCap(r) }));
    const mau = [...cua.filter((c) => c.x.du), ...cua.filter((c) => !c.x.du)].slice(0, toiDa);
    const du = mau.filter((c) => c.x.du);
    ra[k] = { cap: mau.length, du: du.length, sai: du.filter((c) => c.x.sai).length, thieu_tang: mau.filter((c) => c.x.thieuTang).length,
      thieu_so: mau.filter((c) => c.x.thieuSo).length, cap_mau: mau.map((c) => c.r), mau };
  }
  return ra;
}

/**
 * Các ô của mẫu: đo được (không quá trần), có ít nhất một khuôn được xét, từng khuôn. Khuôn được xét = từ `toiThieu` cặp ĐỦ để so.
 * @returns {Array<{ten:string, thuc:string, ok:boolean, ghi:string}>}
 */
export function oMau({ tong, kq, quaTran }, { toiThieu, saiKhop }) {
  const ra = [{ ten: "  mẫu năm khuôn đo được", thuc: quaTran ? "câu mau_cap >300 s" : `${tong} cặp`, ok: !quaTran,
    ghi: "câu quá trần thì không xét được — đỏ, không tính như không có ca" }];
  const xet = NAM_KHUON.filter((k) => (kq[k]?.du ?? 0) >= toiThieu);
  ra.push({ ten: "  mẫu năm khuôn có gì để so", thuc: `${xet.length} khuôn được xét`, ok: /* DOT-BIEN:mau-rong */ xet.length > 0,
    ghi: `cần ít nhất một khuôn có từ ${toiThieu} cặp đủ số và tầng` });
  for (const k of NAM_KHUON) {
    const v = kq[k];
    if (!v) continue;
    const duoc = v.du >= toiThieu;
    ra.push({ ten: `  sai khớp ${k}`, thuc: `${v.sai}/${v.du}`, ok: !duoc || v.sai / v.du <= saiKhop,
      ghi: `${duoc ? `≤ ${(saiKhop * 100).toFixed(2)}%` : `dưới ${toiThieu} cặp đủ, không xét`}; thiếu tầng S16 ${v.thieu_tang}, thiếu số S16 ${v.thieu_so}, trong ${v.cap} cặp` });
  }
  return ra;
}
