// s09-can-cao-tang-mau.mjs — DA43 nap-s09-can-cao-tang-vao-danh-ba, bàn đo E10 (mẫu năm khuôn): so một cặp S09 → căn có S16 đã khớp với
// dữ liệu thô của S16. Hàm thuần, không DB; chỉ bàn đo `scripts/danh-ba-s09-can-that.mjs` dùng, bước căn không import tệp này.
// Số căn phía S16 KHÔNG đi qua `tachMa` (bộ ấy sinh số trục mà bước căn đã khớp — so với nó là so một giá trị với chính nó, vòng 2 t12).
// Bảng thô S16 không có trường số căn, nên suy từ ba trường thô: mã căn, trừ tên toà ở đầu, trừ tầng liền sau → phần còn lại là số căn.

const b0 = (s) => String(s ?? "").trim().toUpperCase().replace(/^0+(?=[0-9A-Z])/, "");

/**
 * Chuẩn hoá tầng để so (khai trước khi chạy, GS 03/12): bỏ khoảng trắng hai đầu, chữ hoa, bỏ số 0 đầu. KHÔNG quy đổi gì khác — «12A» khác
 * «12», «12B» và «13»; «G» khác «0», «1»; «K2», «9+10» giữ nguyên chữ. Hai bên viết khác nhau là sai khớp, không phải cùng tầng.
 */
export const chuanTang = (s) => /* DOT-BIEN:chuan-tang */ b0(s);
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

/**
 * Số căn của một mã S09 (GS 03/12): đoạn sau dấu tách cuối. Mã không dấu tách sau tên toà («S2.1701S12»: toà S2.17, tầng 1, số S12) thì trừ
 * tên toà và tầng của item như `soS16Tho`; không trừ được thì giữ cách cũ (cặp ấy vẫn sai khớp, không bị loại).
 */
export function soS09Tho({ ma, toa_ten, tang_ten }) {
  const s = String(ma ?? "").trim().toUpperCase(), toa = chuanToa(toa_ten), t = b0(tang_ten);
  const sau = /* DOT-BIEN:so-khong-dau */ toa && s.startsWith(toa) ? s.slice(toa.length) : "";
  if (sau && !/[._-]/.test(sau) && t) {
    const tang = [t.replace(/^\d(?!\d)/, "0$&"), t].find((x) => sau.startsWith(x));
    if (tang !== undefined && sau.length > tang.length) return b0(sau.slice(tang.length));
  }
  return b0(s.split(/[._]/).at(-1));
}

export const chuanToa = (s) => String(s ?? "").replace(/\s+/g, "").toUpperCase();

/** Khuôn của một mã S09. Tên toà được phép có dấu chấm («S2.17»): đoạn toà là mọi thứ trước `.<tầng>.<số>` (GS 03/12). */
export function khuon(ma, toaTen) {
  const s = String(ma ?? "").trim().toUpperCase();
  if (s.includes("_")) return "gach_duoi";
  if (/^[0-9]+[A-Z]?\.[^.]+$/.test(s)) return "hai_doan_tran";
  if (/^[^.]+-[0-9]+[A-Z]?\.[^.]+$/.test(s)) return "hai_doan_gach";
  const m = /* DOT-BIEN:khuon-dau-cham */ /^([^-]+)\.[0-9]+[A-Z]?\.[^.]+$/.exec(s);
  if (m) return m[1] === chuanToa(toaTen) ? "ba_doan" : "toa_viet_tat";
  return "khac";
}

/** Dạng mã đã che: số → 9, chữ → A, lặp gom một («S2.17.05.12A» → «A9.9.9.9A»). */
export const dangMa = (ma) => String(ma ?? "∅").trim().toUpperCase().replace(/[0-9]+/g, "9").replace(/[A-ZÀ-Ỹ]+/g, "A");

/** Bảng con theo từng dạng mã, trên TOÀN khuôn (không phải mẫu 40): mẫu không được che dạng ít cặp. */
export function bangCon(rows) {
  const ra = new Map();
  for (const r of rows) {
    const k = `${khuon(r.ma, r.toa_ten)} · ${dangMa(r.ma)}`, x = xetCap(r);
    const d = ra.get(k) ?? ra.set(k, { dang: k, cap: 0, so_duoc: 0, sai: 0, lech_tang: 0, lech_so: 0 }).get(k);
    d.cap++;
    if (!x.du) continue;
    d.so_duoc++;
    if (x.sai) d.sai++;
    if (x.tangDung === false) d.lech_tang++;
    if (x.soDung === false) d.lech_so++;
  }
  return [...ra.values()].sort((a, b) => b.cap - a.cap || (a.dang < b.dang ? -1 : 1));
}

/**
 * Một cặp: đủ để so hay bị loại. Thiếu tầng S16 thì loại. Có tầng mà lệch thì SAI dù không suy được số căn (tầng lệch làm mã S16 hết tách
 * được — loại cặp ấy là giấu lỗi). Tầng khớp mà không suy được số thì loại. Cặp bị loại không bao giờ tính là đúng.
 */
export function xetCap(r) {
  const so16 = soS16Tho(r);
  const thieuTang = r.tang16 == null || String(r.tang16).trim() === "";
  const so09 = soS09Tho(r);
  const soDung = so16 === null ? null : so09 === so16;
  const tangDung = thieuTang ? null : /* DOT-BIEN:so-tang */ chuanTang(r.tang_ten) === chuanTang(r.tang16);
  return { du: !thieuTang && (tangDung === false || so16 !== null), thieuSo: !thieuTang && tangDung === true && so16 === null, thieuTang, soDung, tangDung, sai: soDung === false || tangDung === false };
}

export const NAM_KHUON = Object.freeze(["ba_doan", "hai_doan_gach", "hai_doan_tran", "gach_duoi", "toa_viet_tat"]);

/**
 * Mẫu của từng khuôn: tối đa `toiDa` cặp ĐỦ để so (thứ tự vào giữ nguyên). Cặp thiếu tầng hay thiếu số không vào mẫu, đếm trên toàn khuôn.
 * @param {Array<object>} rows đã xếp theo hạt giống; @param {(r:object)=>string} khuon
 */
export function chonMau(rows, khuon, toiDa) {
  const ra = {};
  for (const k of NAM_KHUON) {
    const cua = rows.filter((r) => khuon(r) === k).map((r) => ({ r, x: xetCap(r) }));
    const soDuoc = cua.filter((c) => c.x.du);
    const mau = soDuoc.slice(0, toiDa);
    ra[k] = { tong: cua.length, so_duoc: soDuoc.length, du: mau.length, sai: mau.filter((c) => c.x.sai).length,
      thieu_tang: cua.filter((c) => c.x.thieuTang).length, thieu_so: cua.filter((c) => c.x.thieuSo).length, cap_mau: mau.map((c) => c.r), mau };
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
    ra.push({ ten: `  sai khớp ${k}`, thuc: duoc ? `${v.sai}/${v.du}` : `không đủ cặp (${v.du} < ${toiThieu})`, ok: !duoc || v.sai / v.du <= saiKhop,
      ghi: `${duoc ? `≤ ${(saiKhop * 100).toFixed(2)}%; ` : ""}so được ${v.so_duoc}/${v.tong} cặp của khuôn; loại ${v.thieu_tang} thiếu tầng S16, ${v.thieu_so} thiếu số S16` });
  }
  return ra;
}
