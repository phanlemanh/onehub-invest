import type { Metadata } from "next";

import { ReviewPageBody } from "@/components/ops/review-content";
import { getSessionUser } from "@/lib/auth";
import { canAccessOps } from "@/lib/ops-access";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Hàng duyệt" };

/**
 * /ops/review — Hàng duyệt (hitl-review-queue.md).
 * Nơi con người phán quyết các đề xuất từ AI/Stage B.
 * Mọi loại phán quyết generic: entity_match, source_decision, agent_output.
 * Trang chỉ kiểm quyền; nội dung (kể cả dừng sớm khi review_queue vắng trên cloud) ở ReviewContent, bọc RegionError >
 * Suspense trong ReviewPageBody (UI1).
 */
export default async function ReviewPage({ searchParams }: {
  searchParams: Promise<Partial<Record<"card" | "category" | "view" | "batch", string | string[]>>>
}) {
  const user = await getSessionUser();
  if (!user || !canAccessOps(user)) {
    return <p className="text-muted-foreground p-8 text-sm">Cần đăng nhập ops.</p>;
  }
  // `?card=<id>` (OD1 · ĐC7): liên kết sâu tới một thẻ — Căn giá tốt trỏ thẻ Ghép căn đang chờ.
  // `?category=<mã>` (OD2 · ĐC3): hộp hạng mục chọn sẵn một Hạng mục duyệt.
  // `?view=batches` (NB5): tab «Theo lô» của hạng mục Bổ sung tin; `?batch=<mã>` là lô đang soát.
  const { card, category, view, batch } = await searchParams;
  const mot = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : (v ?? null));
  return <ReviewPageBody user={user} card={mot(card)} category={mot(category)} view={mot(view)} batch={mot(batch)} />;
}
