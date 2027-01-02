// so-man.mts — số trên màn đọc bằng chính hàm của app: tổng Căn giá tốt ở Ops, tổng tin và căn giá tốt ở Invest (mọi thị trường). In một dòng JSON.
import { pool } from "../../../app/src/lib/db";
import { getDealsTrang } from "../../../app/src/lib/deals";
import { countDealOffers, countPublicOffers } from "../../../app/src/lib/offers-public";
import { parseOfferFilters } from "../../../app/src/lib/offers-filters";

const ra: Record<string, { ops: number; invest: number; investGiaTot: number }> = {};
for (const [kind, k] of [["sale", "sale"], ["rent_lt", "rent"]] as const) {
  const t = await getDealsTrang({ location: null, project: null, type: null, kind: k, tab: "all", page: 1, size: 15 } as Parameters<typeof getDealsTrang>[0]);
  const f = { ...parseOfferFilters(new URLSearchParams()), kind };
  ra[kind] = { ops: t!.trang.tong, invest: await countPublicOffers(null, f), investGiaTot: await countDealOffers(null, f) };
}
console.log(JSON.stringify(ra));
await pool.end();
