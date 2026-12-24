// chan-xoa-cloud.mjs — HT85 AC-11: máy thu mất quá nửa số khoá của một bảng thì KHÔNG kiểu lượt nào gửi, tới khi người mở đúng bảng ấy bằng
// scripts/cloud-sync-kieu.mjs mo-chan. Lõi thuần: vào là số, ra là danh sách bảng; phần đọc sổ là demXoaTheoSo.

export const TI_LE_CHAN = 0.5;
export const MO_HAN_GIO = 24;
const KHUC = 20000;

/** Lệnh mở còn dùng được cho `xoa` khoá: ghi trong MO_HAN_GIO giờ, và số khoá đã ghi không nhỏ hơn số đang mất. */
export function moHopLe(m, xoa, now) {
  const tuoi = new Date(now).getTime() - Date.parse(m?.luc ?? "");
  return tuoi >= -60_000 && tuoi <= MO_HAN_GIO * 3600_000 && Number.isInteger(m.xoa) && m.xoa >= xoa;
}

/**
 * `bang`: [{ ten, soSo, xoa, cloud, local, mien }] — soSo dòng sổ, xoa khoá sổ mà máy thu không còn, cloud / local tổng dòng hai phía, mien = sổ
 * ops_audit đã giải thích (HT64). `mo`: Map(bảng → { xoa, luc }). Bị chặn khi mất quá nửa khoá của sổ, hay tổng dòng tụt dưới nửa của cloud.
 * Trả { chan: [{ ten, xoa, tren }], quaNhoMo: [tên], mien: [{ ten, xoa, tren }] }. Chỉ một bảng chưa mở là cả lượt đứng.
 */
export function xetChan({ bang, mo = new Map(), now }) {
  const kq = { chan: [], quaNhoMo: [], mien: [] };
  for (const { ten, soSo, xoa, cloud, local, mien } of bang) {
    const theoSo = soSo > 0 && xoa > TI_LE_CHAN * soSo;
    const theoTong = cloud > 0 && local < TI_LE_CHAN * cloud;
    if (!theoSo && !theoTong) continue;
    const mat = theoTong ? Math.max(xoa, cloud - local) : xoa;
    const dong = { ten, xoa: mat, tren: theoTong && cloud - local >= xoa ? cloud : soSo };
    if (mien) kq.mien.push(dong);
    else if (moHopLe(mo.get(ten), mat, now)) kq.quaNhoMo.push(ten);
    else kq.chan.push(dong);
  }
  return kq;
}

export const lenhMo = ({ ten, xoa }) => `node scripts/cloud-sync-kieu.mjs mo-chan --bang ${ten} --xoa ${xoa} --ly-do "<vì sao>"`;
/** Dòng nhật ký máy đọc được (scripts/lib/canh-bao/nhat-ky-luot.mjs). Đổi chữ ở đây là vỡ bên đọc. */
export const dongChan = (c) => `  CHẶN XOÁ ${c.ten}: ${c.xoa} khoá trên ${c.tren}; mở: ${lenhMo(c)}`;

/**
 * Số khoá sổ mà máy thu không còn, theo bảng, cho lượt chép trọn (lượt tăng dần đã có số này khi so băm). `bangSo`: Map(tbl → { moi: Map(pk) }).
 * Đọc sổ theo khúc bằng con trỏ: chép trọn đã giữ mọi dòng máy thu trong bộ nhớ, không nạp thêm cả sổ.
 */
export async function demXoaTheoSo(c, bangSo) {
  const xoa = new Map([...bangSo.keys()].map((t) => [t, 0]));
  await c.query("BEGIN READ ONLY");
  try {
    await c.query("DECLARE so_khoa NO SCROLL CURSOR FOR SELECT tbl, pk FROM cloud_sync_ledger");
    for (;;) {
      const { rows } = await c.query(`FETCH ${KHUC} FROM so_khoa`);
      if (!rows.length) break;
      for (const { tbl, pk } of rows) if (xoa.has(tbl) && !bangSo.get(tbl).moi.has(pk)) xoa.set(tbl, xoa.get(tbl) + 1);
    }
    await c.query("COMMIT");
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  }
  return xoa;
}
