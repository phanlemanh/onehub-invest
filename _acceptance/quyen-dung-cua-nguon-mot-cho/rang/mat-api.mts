// mat-api.mts — BT11: các mặt của /v1/listings bằng mã của cây BT11_CAY (cwd = <cây>/data-api). In một dòng KQ.
import path from "node:path";
import { pathToFileURL } from "node:url";
const CAY = process.env.BT11_CAY!, PH = process.env.BT11_PH!, MA: string[] = JSON.parse(process.env.BT11_MA!);
for (const k of ["DATA_API_KEYS", "LISTING_KEY_SECRET"]) delete process.env[k];
process.env.MEDIA_PUBLIC_BASE_URL = "https://anh.bt11.test/thung/";
const nap = (p: string) => import(pathToFileURL(path.join(CAY, "data-api/src", p)).href);
const { pool } = await nap("db/client.ts");
const mod = await nap("app.ts");
type Tin = { listingKey: string; originatingSystemName: string | null; media: unknown[] | null };
type App = { request: (d: string) => Promise<Response> };

async function doApp(app: App) {
  const goi = async (d: string) => { const r = await app.request(d); return { status: r.status, than: (await r.json()) as Record<string, any> }; };
  const ds = async (q: string) => {
    const ra: Tin[] = [];
    for (let offset = 0; ; offset += 200) {
      const r = await goi(`/v1/listings?${q}area=${PH}&limit=200&offset=${offset}`);
      if (r.status !== 200) throw new Error(`/v1/listings?${q}: ${r.status} ${JSON.stringify(r.than)}`);
      ra.push(...r.than.data);
      if (r.than.data.length < 200) return ra;
    }
  };
  const tin = (t: Tin[]) => t.map((x) => ({ k: x.listingKey, s: x.originatingSystemName, anh: x.media?.length ?? 0 }));
  const mot: Tin[] = [];
  for (const m of MA) {
    const r = await goi(`/v1/listings/${m}`);
    if (r.status === 200) mot.push(r.than.data); else if (r.status !== 404) throw new Error(`một tin ${m}: ${r.status}`);
  }
  return { "danh sách": tin(await ds("")), "giá tốt": tin(await ds("minBelowMedianPct=0&")), "thuê ngắn hạn": tin(await ds("kind=rent_st&")), "một tin": tin(mot) };
}

let kq: unknown;
if (process.env.BT11_SO_HONG) {
  const { SOURCE_RIGHTS: SO } = await nap("contract/vocab.generated.ts");
  const cau: string[] = [];
  const goc = pool.query.bind(pool);
  pool.query = (...a: unknown[]) => { cau.push(typeof a[0] === "string" ? a[0] : String((a[0] as { text?: string })?.text)); return goc(...a); };
  const boLoai = SO.map((m: Record<string, unknown>, i: number) => { const x: Record<string, unknown> = { ...m }; if (i === 0) delete x.media; return x; });
  const CA: [string, unknown][] = [["rỗng", []], ["thiếu", undefined], ["sai khuôn", boLoai], ["trùng mã", [...SO, SO[0]]], ["lành", SO]];
  const ra: Record<string, unknown> = {};
  for (const [ten, so] of CA) {
    const app = mod.taoApp(so) as App;
    const tu = cau.length;
    const r = await app.request(`/v1/listings?area=${PH}`);
    ra[ten] = { status: r.status, ma: ((await r.json()) as any).error?.code ?? null, cauTin: cau.slice(tu).filter((t) => /\b(sale_offers|listings)\b/.test(t)).length };
  }
  kq = ra;
} else kq = await doApp(mod.default as App);
await pool.end();
console.log(`KQ ${JSON.stringify(kq)}`);
