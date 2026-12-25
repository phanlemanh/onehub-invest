/**
 * PB42 (du-an-cho-toa-treo-sau) AC-1, AC-7 — trên bản chép DB máy thu: dựng lược đồ chiếu như cloud bằng mã chiếu của kho, công bố sổ dự
 * án bằng bước làm tươi thật, rồi gọi `/v1/properties` cho MỌI toà của danh bạ. Không cấy dòng nào.
 *
 * Chạy (M5, DB của riêng lượt): bash _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh chieu-that
 * Đây là phép đo của hồ sơ, gắn với hai dự án thật có toà treo sâu (đo 22/12): mã 1 (ba cụm dưới hai phân khu), mã 16 (hai nút loại
 * building). Chỉ chạy khi PB42_DO_THAT=1 (chay.sh đặt, và đòi đủ năm ca đạt); lượt trọn bộ và CI bỏ qua — cùng luật đã có ca tự cấy dữ liệu
 * ở toa-treo-sau.test.ts. Mọi phần dựng nằm trong `dung()`, không chạy lúc nạp tệp.
 */
import assert from "node:assert/strict";
import { after, test } from "node:test";

const url0 = process.env.DATABASE_URL ?? "";
const tenDb = url0.split("?")[0].split("/").pop() ?? "";
if (!tenDb.includes("_suite_")) throw new Error(`PB42 từ chối chạy: DATABASE_URL phải trỏ DB thử oneinvest_suite_* (đang là «${tenDb || "trống"}»)`);
delete process.env.DATA_API_KEYS;
process.env.NODE_ENV = "test";

const skip = process.env.PB42_DO_THAT === "1" ? false : "phép đo trên bản chép DB máy thu — chạy qua chay.sh chieu-that";
const DU_AN_CUM = 1, DU_AN_BUILDING = 16;
type PhanTu = { buildingKey: string; projectId: number | null; complexName: string | null };
/** Toà của danh bạ, đọc bằng SQL viết riêng: nút của nó, cha và ông của nút. */
type Toa = { k: string; upi: string; loai: string; ten: string; loai_cha: string | null; ten_cha: string | null };

async function dungThat() {
  const { congBoSoDuAn, datKhoaThu, dungDbBanChieu } = await import("./ban-chieu-db.js");
  datKhoaThu();
  const urlGoc = process.env.DATABASE_URL!;
  const { BANG_PROJECTS, BANG_PROPERTIES } = await import("../src/contract/ban-chieu.js");
  const db = await dungDbBanChieu([...new Set<string>([...BANG_PROPERTIES, ...BANG_PROJECTS])], urlGoc);
  await congBoSoDuAn(db.schema, urlGoc);
  process.env.DATABASE_URL = db.url;
  const { pool } = await import("../src/db/client.js");
  const { default: app } = await import("../src/app.js");
  const toa = (await pool.query(`SELECT b.building_key AS k, b.universal_property_id AS upi, n.node_type AS loai, n.name AS ten,
      c.node_type AS loai_cha, c.name AS ten_cha
    FROM registry_buildings b JOIN asset_nodes n ON n.id = b.region_node_id LEFT JOIN asset_nodes c ON c.id = n.parent_id`)).rows as Toa[];
  /** Phần tử của từng toà theo UPI, tám lời gọi một lúc. */
  const goiToa = async (ds: readonly Toa[]): Promise<Map<string, PhanTu>> => {
    const ra = new Map<string, PhanTu>();
    const hang = [...ds];
    await Promise.all(Array.from({ length: 8 }, async () => {
      for (let t = hang.pop(); t; t = hang.pop()) {
        const r = await app.request(`/v1/properties/${encodeURIComponent(t.upi)}`);
        assert.equal(r.status, 200, `PB42 toà ${t.k} trả ${r.status}`);
        ra.set(t.k, ((await r.json()) as { data: PhanTu }).data);
      }
    }));
    return ra;
  };
  const cum = toa.filter((t) => t.loai === "subzone" && t.loai_cha === "subzone");
  const building = toa.filter((t) => t.loai === "building");
  return { db, pool, app, toa, cum, building, goiToa, moi: await goiToa(toa) };
}
let dangDung: ReturnType<typeof dungThat> | undefined;
const dung = () => (dangDung ??= dungThat());
after(async () => {
  const d = await dangDung?.catch(() => undefined);
  await d?.pool.end();
  await d?.db.don();
});

const coDuAn = (m: Map<string, PhanTu>) => [...m.values()].filter((p) => p.projectId !== null).length;

test("PB42-chieu-that/tong: mọi toà của danh bạ có dự án", { skip }, async (t) => {
  const { toa, moi } = await dung();
  t.diagnostic(`${toa.length} toà danh bạ, ${coDuAn(moi)} toà có projectId`);
  assert.ok(toa.length > 500, `PB42 tiền đề: bản chép chỉ có ${toa.length} toà`);
  assert.equal(coDuAn(moi), toa.length, "PB42-AC-7 số toà có projectId khác số toà danh bạ");
});

test("PB42-chieu-that/treo-sau: toà ở cụm về dự án 1, toà ở nút building về dự án 16", { skip }, async (t) => {
  const { cum, building, moi } = await dung();
  t.diagnostic(`${cum.length} toà ở cụm, ${building.length} toà ở nút building`);
  assert.ok(cum.length > 0 && building.length > 0, "PB42 tiền đề: bản chép không còn toà treo sâu");
  assert.deepEqual([...new Set(cum.map((x) => moi.get(x.k)!.projectId))], [DU_AN_CUM], "PB42-AC-7 toà ở cụm sai dự án");
  assert.deepEqual([...new Set(building.map((x) => moi.get(x.k)!.projectId))], [DU_AN_BUILDING], "PB42-AC-7 toà ở nút building sai dự án");
});

test("PB42-chieu-that/loc-bang-so: ?project= của hai dự án trả số toà bằng building_count của sổ", { skip }, async (t) => {
  const { app, pool, moi } = await dung();
  for (const id of [DU_AN_CUM, DU_AN_BUILDING]) {
    const r = (await (await app.request(`/v1/properties?project=${id}&limit=1`)).json()) as { meta: { total: number } };
    const so = Number((await pool.query("SELECT building_count FROM registry_projects WHERE project_node_id = $1", [id])).rows[0]?.building_count);
    const tung = [...moi.values()].filter((p) => p.projectId === id).length;
    t.diagnostic(`dự án ${id}: ?project= ${r.meta.total}, sổ ${so}, từng toà ${tung}`);
    assert.deepEqual([r.meta.total, tung], [so, so], `PB42-AC-7 dự án ${id}: ba số toà lệch nhau`);
  }
});

test("PB42-chieu-that/ten-phan-khu: toà ở cụm mang tên phân khu chứa cụm, không toà nào mang tên cụm", { skip }, async (t) => {
  const { pool, cum, moi } = await dung();
  const { tenSubzoneGan } = await import("./luat-du-an-cu.js");
  const mangTenCum = (ten: (k: string) => string | null | undefined) => cum.filter((x) => ten(x.k) === x.ten).length;
  const tenMoi = (k: string) => moi.get(k)!.complexName;
  t.diagnostic(`${cum.length} toà, ${new Set(cum.map((x) => x.ten_cha)).size} phân khu, ${mangTenCum(tenMoi)} toà mang tên cụm`);
  assert.deepEqual(cum.filter((x) => moi.get(x.k)!.complexName !== x.ten_cha).map((x) => x.k), [], "PB42-AC-1 toà không mang tên phân khu cha của cụm");
  assert.equal(mangTenCum(tenMoi), 0, "PB42-AC-1 còn toà mang tên cụm");
  const gan = await tenSubzoneGan(pool, cum.map((x) => x.k));
  assert.equal(mangTenCum((k) => gan.get(k)), cum.length, "PB42-AC-1 chiều đỏ: luật subzone gần nhất phải ra tên cụm ở mọi toà");
});

test("PB42-chieu-that/chieu-do: luật hai cấp thiếu đúng số toà treo sâu", { skip }, async (t) => {
  const { pool, toa, cum, building, goiToa } = await dung();
  const { chayLuatCu } = await import("./luat-du-an-cu.js");
  const cu = coDuAn(await chayLuatCu(pool, () => goiToa(toa)));
  t.diagnostic(`luật hai cấp: ${cu} toà có dự án trên ${toa.length}`);
  assert.equal(toa.length - cu, cum.length + building.length, "PB42-AC-7 chiều đỏ không thiếu đúng số toà treo sâu");
});
