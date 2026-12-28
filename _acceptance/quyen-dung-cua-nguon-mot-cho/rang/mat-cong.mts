// mat-cong.mts — BT11: năm mặt của cổng Invest đọc tin rao, bằng mã của cây BT11_CAY (cwd = <cây>/app). In một dòng KQ {mặt: [mã tin]}.
import path from "node:path";
import { pathToFileURL } from "node:url";
const CAY = process.env.BT11_CAY!, TT = process.env.BT11_TT!, NUT = process.env.BT11_NUT!, MA: string[] = JSON.parse(process.env.BT11_MA!);
const nap = (p: string) => import(pathToFileURL(path.join(CAY, "app/src", p)).href);
const ds = await nap("app/api/v1/listings/route.ts");
const so = await nap("app/api/v1/listings/[id]/contact/route.ts");
const offers = await nap("lib/offers-public.ts");
const duAn = await nap("lib/projects-public.ts");
const { pool } = await nap("lib/db.ts");

async function danhSach(kind: string) {
  const ra: string[] = [];
  for (let offset = 0; ; offset += 20) {
    const r = await ds.GET(new Request(`http://bt11.test/api/v1/listings?market=${TT}&kind=${kind}&limit=20&offset=${offset}`));
    if (r.status !== 200) throw new Error(`danh sách ${kind}: ${r.status}`);
    const t = (await r.json()).data.map((x: { offerId: string }) => x.offerId);
    ra.push(...t);
    if (t.length < 20) return ra;
  }
}
const loc = async (f: (m: string) => Promise<boolean>) => { const ra: string[] = []; for (const m of MA) if (await f(m)) ra.push(m); return ra; };
const du = async (kind: "sale" | "rent") => {
  const ra: string[] = [];
  for (let trang = 1; ; trang++) {
    const t = (await duAn.getProjectOffers(NUT, kind, trang)).map((x: { offerId: string }) => x.offerId);
    ra.push(...t);
    if (t.length < duAn.PROJECT_OFFERS_PAGE) return ra;
  }
};
const trangDuAn = [...(await du("sale")), ...(await du("rent"))];
const dem = await duAn.countProjectOffers(NUT);
if (dem.sale + dem.rent !== trangDuAn.length) throw new Error(`trang dự án đếm ${dem.sale}+${dem.rent}, liệt kê ${trangDuAn.length}`);
const kq = {
  "Bán": await danhSach("sale"), "Cho thuê": await danhSach("rent_lt"),
  "chi tiết": await loc(async (m) => (await offers.getPublicOffer(m)) !== null),
  "Xem số": await loc(async (m) => {
    const r = await so.GET(new Request(`http://bt11.test/api/v1/listings/${m}/contact`), { params: Promise.resolve({ id: m }) });
    if (r.status !== 200 && r.status !== 404) throw new Error(`Xem số ${m}: ${r.status}`);
    return r.status === 200 && Boolean((await r.json()).phone);
  }),
  "trang dự án": trangDuAn,
};
await pool.end();
console.log(`KQ ${JSON.stringify(kq)}`);
