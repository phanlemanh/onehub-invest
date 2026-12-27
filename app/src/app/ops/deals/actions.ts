"use server";

import { getSessionUser } from "@/lib/auth";
import { dealHang, dealTheoVai, getCanCungTieuChi } from "@/lib/deals";
import { getTinCungCan } from "@/lib/deals";
import { docThamSoDeal, type DealHang, type KetQuaTinCungCan, type ThamSoDeal } from "@/lib/deals-chi-tiet";
import { getTinCungCanToa } from "@/lib/deals-toa";
import { canAccessOps, xemNoiDungTin } from "@/lib/ops-access";

/** Kết quả tab «Căn cùng tiêu chí» gửi xuống sheet: tổng trên toàn tập và tối đa 20 căn đầu, đã lọc theo vai. */
export type KetQuaCungTieuChi = { moTa: string[]; bo: string[]; tong: number; can: DealHang[] };

/**
 * Tab «Căn cùng tiêu chí» của sheet (CG17): đọc trên toàn tập đã lọc ở máy chủ, chỉ cho phiên có quyền Ops. Tham số lọc đi qua đúng bộ
 * đọc URL của trang, nên giá trị lạ bị bỏ như trên trang. Tên, SĐT, ảnh, chữ bài, địa chỉ dưới phường bị bỏ theo vai trước khi rời máy chủ.
 * `null` khi chưa có bảng hạng: sheet so trong danh sách đã tải.
 */
export async function layCanCungTieuChi(offerId: string, thamSo: Partial<ThamSoDeal>, chiPhuong: boolean): Promise<KetQuaCungTieuChi | null> {
  const user = await getSessionUser();
  if (!user || !canAccessOps(user)) throw new Error("Cần đăng nhập ops");
  if (typeof offerId !== "string" || offerId.length === 0 || offerId.length > 200) throw new Error("Mã căn không hợp lệ");
  const t = docThamSoDeal(Object.fromEntries(Object.entries(thamSo ?? {}).map(([k, v]) => [k, v === null || v === undefined ? undefined : String(v)])));
  const kq = await getCanCungTieuChi(offerId, t, chiPhuong === true);
  if (!kq) return null;
  const xemNoiDung = xemNoiDungTin(user);
  return {
    moTa: kq.moTa,
    bo: kq.bo,
    tong: kq.tong,
    can: kq.rows.map((d) => dealHang(dealTheoVai(d, { lienHe: xemNoiDung, noiDung: xemNoiDung }), { xemNoiDung, mayThu: kq.mayThu })),
  };
}

/** Hàng rào chung của mục «Tin cùng căn» (GT19): phiên có quyền Ops, mã căn hợp lệ, tên người rao bị bỏ theo vai trước khi rời máy chủ. */
async function docTinTheoVai(offerId: string, doc: () => Promise<KetQuaTinCungCan | null>): Promise<KetQuaTinCungCan | null> {
  const user = await getSessionUser();
  if (!user || !canAccessOps(user)) throw new Error("Cần đăng nhập ops");
  if (typeof offerId !== "string" || offerId.length === 0 || offerId.length > 200) throw new Error("Mã căn không hợp lệ");
  const kq = await doc();
  if (!kq || xemNoiDungTin(user)) return kq;
  return { nguon: kq.nguon, tin: kq.tin.map((t) => ({ ...t, sellerName: null })) };
}

/** Mục «Tin cùng căn» của sheet: mọi tin đứng sau một dòng của danh sách; `null` khi căn chỉ có một tin. */
export async function layTinCungCan(offerId: string): Promise<KetQuaTinCungCan | null> {
  return docTinTheoVai(offerId, () => getTinCungCan(offerId));
}

/** Như trên khi sheet mở từ danh sách theo toà hay phân khu; trang gắn sẵn cấp và khoá nút. */
export async function layTinCungCanToa(cap: "toa" | "phan_khu", nut: string, offerId: string): Promise<KetQuaTinCungCan | null> {
  if ((cap !== "toa" && cap !== "phan_khu") || typeof nut !== "string" || nut.length === 0 || nut.length > 200) throw new Error("Toà hay phân khu không hợp lệ");
  return docTinTheoVai(offerId, () => getTinCungCanToa(cap, nut, offerId));
}
