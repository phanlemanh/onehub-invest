"use server";

import { getSessionUser } from "@/lib/auth";
import { pool } from "@/lib/db";
import { docBaiDaGop, type KetQuaBaiDaGop } from "@/lib/ops/bai-da-gop";
import { canAccessOps, xemNoiDungTin } from "@/lib/ops-access";

/**
 * Ngăn «Bài đã gộp» của hồ sơ tin S03 (GT7): đọc bài của MỘT tin khi mở ngăn. Chỉ phiên Ops; chữ bài chỉ cho vai Vận hành, đã che SĐT ở
 * máy chủ; máy chủ cloud (`VERCEL=1`) không có bảng bài nên không chạm DB.
 */
export async function layBaiDaGop(offerId: string): Promise<KetQuaBaiDaGop> {
  const user = await getSessionUser();
  if (!user || !canAccessOps(user)) throw new Error("Cần đăng nhập ops");
  if (typeof offerId !== "string" || offerId.length === 0 || offerId.length > 200) throw new Error("Mã tin không hợp lệ");
  return docBaiDaGop(offerId, {
    query: (text, values) => pool.query(text, values),
    mode: process.env.VERCEL === "1" ? "cloud" : "local",
    xem: xemNoiDungTin(user),
  });
}
