// s01-gia.mjs — HT76 (_acceptance/gia-mot-dem-s01): giá một đêm của căn S01 từ payload bản thu. Thuần, không DB.
// Trang căn in TỔNG tiền của một kỳ kèm nhãn «cho N đêm»; giá một đêm = tổng (sau giảm) ÷ N, làm tròn tới đồng.
// Không dùng đơn giá in sẵn «N đêm x P» (P lúc trước giảm, lúc sau giảm), không dùng giá gốc, không dò chuỗi giá trên cả
// trang: từ bản v17 trang không giá vẫn có danh sách căn tương tự mang giá — dò như vậy là lấy giá của căn khác.

/** Chuẩn hoá chữ: dựng sẵn dấu (NFC), mọi khoảng trắng Unicode (kể cả U+00A0) thành một dấu cách. */
const chuan = (s) => String(s).normalize("NFC").replace(/\s+/gu, " ").trim();

/** Ô giá theo đúng thứ tự đọc: khối đặt phòng (v17) trước, rồi từng section của chi tiết trang. */
export function oGia(payload) {
  const ds = [];
  const them = (sdp, nguon) => {
    const line = sdp?.primaryLine;
    const tien = line?.discountedPrice ?? line?.price ?? line?.priceString ?? null;
    if (tien === null || tien === undefined || chuan(tien) === "") return;
    ds.push({ tien: String(tien), nhan: line?.qualifier ?? null, nguon });
  };
  them(payload?.pdpBookIt?.data?.node?.pdpPresentation?.bookIt?.structuredDisplayPrice, "dat-phong");
  for (const s of payload?.pdpSections?.data?.presentation?.stayProductDetailPage?.sections?.sections ?? []) {
    them(s?.section?.structuredDisplayPrice, "chi-tiet");
  }
  return ds;
}

/** Số đêm trong nhãn «cho N đêm» (N ≥ 1); không đọc được → null. */
function soDemCua(nhan) {
  const m = chuan(nhan ?? "").match(/(\d+) ?đêm/iu);
  const n = m ? Number(m[1]) : 0;
  return n >= 1 ? n : null;
}

/**
 * @returns {{ gia: number | null, soDem: number | null, lyDo: null | "khong-o-gia" | "khong-nhan" | "khong-phai-dong",
 *   nhan: string | null, nguon: "dat-phong" | "chi-tiet" | null }}
 */
export function giaMotDem(payload) {
  const ds = oGia(payload);
  let loiDau = null;
  for (const o of ds) {
    if (!chuan(o.tien).includes("₫")) { loiDau ??= { lyDo: "khong-phai-dong", nhan: o.nhan }; continue; }
    const so = Number(o.tien.replace(/[^\d]/g, ""));
    if (!so) { loiDau ??= { lyDo: "khong-o-gia", nhan: o.nhan }; continue; }
    const n = soDemCua(o.nhan);
    if (!n) { loiDau ??= { lyDo: "khong-nhan", nhan: o.nhan }; continue; }
    return { gia: Math.round(so / n), soDem: n, lyDo: null, nhan: o.nhan, nguon: o.nguon };
  }
  return { gia: null, soDem: null, lyDo: loiDau?.lyDo ?? "khong-o-gia", nhan: loiDau?.nhan ?? null, nguon: null };
}

const TEN_DEM = { khong_o_gia: "không ô giá", khong_nhan: "không đọc được nhãn", khong_phai_dong: "không phải ₫", mat_gia: "mất giá" };

/**
 * Dòng đếm và cảnh báo của một lượt transform.
 * @param {Array<{ id: string, kq: ReturnType<typeof giaMotDem>, giaCu: number | null }>} dong
 * @returns {{ dem: Record<string, number>, canhBao: string[], dong: string }}
 */
export function tongHopGia(dong) {
  const dem = {};
  const cong = (k) => { dem[k] = (dem[k] ?? 0) + 1; };
  const nhanLa = new Set();
  const matGia = [];
  let soNhanLa = 0;
  for (const { id, kq, giaCu } of dong) {
    if (kq.gia !== null) { cong(`cho_${kq.soDem}_dem`); continue; }
    cong(kq.lyDo.replaceAll("-", "_"));
    if (kq.lyDo !== "khong-o-gia") { soNhanLa++; nhanLa.add(kq.nhan ?? "(không nhãn)"); }
    if (giaCu !== null && giaCu !== undefined) { cong("mat_gia"); matGia.push(id); }
  }
  const canhBao = [];
  if (soNhanLa) {
    canhBao.push(`CẢNH BÁO giá S01: ${soNhanLa} căn có số tiền mà không đọc được nhãn số đêm hay không phải ₫, giá để trống — nhãn: ${[...nhanLa].join("; ")}`);
  }
  if (matGia.length) {
    canhBao.push(`CẢNH BÁO giá S01: ${matGia.length} căn đang có giá bị lần thu mới làm mất giá — ${matGia.slice(0, 10).join(", ")}${matGia.length > 10 ? ", …" : ""}`);
  }
  const phan = Object.entries(dem)
    .sort(([a], [b]) => a.localeCompare(b, "vi", { numeric: true }))
    .map(([k, v]) => `${TEN_DEM[k] ?? k.replaceAll("_", " ").replace("dem", "đêm")} ${v}`);
  return { dem, canhBao, dong: `giá S01: ${phan.join(" · ") || "0 căn"}` };
}
