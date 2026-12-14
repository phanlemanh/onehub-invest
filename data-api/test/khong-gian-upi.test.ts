/**
 * PB37 (`_acceptance/data-api-doi-khong-gian-ma-nha` AC-4, E4): mọi mã nhà `/v1/properties` trả ra mang khuôn
 * `urn:vnre:upi:1:VN:<ISO 3166-2>:<buildingKey>`; mã khuôn cũ nhận 404 như mọi mã lạ; README, `db/schema.sql`, `seed.sql` theo
 * khuôn mới, hai CHECK của `schema.sql` bằng đúng chữ của migration 172 (đọc cả hai lúc chạy).
 *
 * Chạy trên DB thử có lược đồ thật (cụm dùng một lần, DB trống từ migration):
 *   bash db/db-thu.sh oneinvest_suite_pb37api --chay-trong sh -c 'cd data-api && node --import tsx --test --test-concurrency=1 test/properties.test.ts test/khong-gian-upi.test.ts'
 * Tiền tố cũ ghép lúc chạy (`CU`) để chính tệp này sạch tên cũ (rào PB36 `ten-vnre.test.ts`).
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";

const url = process.env.DATABASE_URL ?? "";
const tenDb = url.split("?")[0].split("/").pop() ?? "";
if (!tenDb.includes("_suite_")) {
  throw new Error(`PB37 từ chối chạy: DATABASE_URL phải trỏ DB thử oneinvest_suite_* (đang là «${tenDb || "trống"}»)`);
}
delete process.env.DATA_API_KEYS;
process.env.NODE_ENV = "test";

const { pool } = await import("../src/db/client.js");
const { default: app } = await import("../src/app.js");
const { xoaBoNhoProperty } = await import("../src/routes/properties.js");

const GOC = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const doc = (p: string) => readFileSync(join(GOC, p), "utf8");

/** Khuôn mới (Global Constraints của kế hoạch PB37). */
const RE_MOI = /^urn:vnre:upi:1:VN:VN-[0-9A-Z]{2}:bld_[0-9A-HJKMNP-TV-Z]{26}$/;
const MOI = "urn:vnre:upi:";
/** Tiền tố cũ, ghép lúc chạy. */
const CU = ["urn", "one" + "hub", "upi", ""].join(":");

// ── Khoá cấy: ULID Crockford hợp lệ, tiền tố 01PB37 không trùng khoá cấy của PB6; hạt theo pid để chạy lặp được. ──────
const HAT = String(process.pid).replace(/[^0-9]/g, "").padStart(5, "0").slice(-5);
const khoa = (loai: string, n: number) => `${loai}_01PB37${HAT}${String(n).padStart(15, "0")}`;
const T1 = khoa("bld", 1), T2 = khoa("bld", 2), T9 = khoa("bld", 9), TCU = khoa("bld", 7);
const C1 = khoa("unt", 1);
const upiMoi = (k: string) => `${MOI}1:VN:VN-HN:${k}`;
const PHUONG = `vn-pb37-phuong-cay-${HAT}`;

const sql = (q: string, p: unknown[] = []) => pool.query(q, p) as Promise<{ rows: Record<string, any>[] }>;
let duAnId = 0;

before(async () => {
  await sql(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, NULL, 'ward', $2, 'vn')`, [PHUONG, `PB37 Phường ${HAT}`]);
  const p = await sql(
    `INSERT INTO asset_nodes (node_type, name, slug, catalog_tier, area_ids) VALUES ('project', $1, $2, 'xac_minh', ARRAY[$3]) RETURNING id`,
    [`PB37 Dự Án Cấy ${HAT}`, `pb37-du-an-${HAT}`, PHUONG],
  );
  duAnId = Number(p.rows[0].id);
  for (const k of [T1, T2]) {
    await sql(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1, $2, $3, 'VN-HN', 'xac_minh')`, [k, duAnId, upiMoi(k)]);
  }
  await sql(
    `INSERT INTO buildings (building_key, status, merged_into, region_node_id, upi, iso_region, catalog_tier) VALUES ($1, 'merged', $2, $3, $4, 'VN-HN', 'xac_minh')`,
    [T9, T1, duAnId, upiMoi(T9)],
  );
  await sql(`INSERT INTO units (unit_key, building_key, sub_id, catalog_tier) VALUES ($1, $2, $1, 'xac_minh')`, [C1, T1]);
  xoaBoNhoProperty();
});

after(async () => {
  await pool.end();
});

// ── Bộ quét mã nhà trong một thân trả về ────────────────────────────────────────────────────────────────────────────
/** Mọi chuỗi mã nhà trong thân: khoá `universalPropertyId`, `mergedInto` dạng urn, và mọi chuỗi mang `:upi:`. */
function maNhaTrong(v: unknown, duongJson = "", ra: { duong: string; gtri: string }[] = []) {
  if (Array.isArray(v)) v.forEach((x, i) => maNhaTrong(x, `${duongJson}[${i}]`, ra));
  else if (v && typeof v === "object") {
    for (const [k, x] of Object.entries(v)) {
      const d = duongJson ? `${duongJson}.${k}` : k;
      if (typeof x === "string" && (k === "universalPropertyId" || x.includes(":upi:") || (k === "mergedInto" && x.startsWith("urn:"))))
        ra.push({ duong: d, gtri: x });
      else maNhaTrong(x, d, ra);
    }
  }
  return ra;
}

/** Lỗi «PB37 mã cũ trong /v1/properties: <đường>» cho mỗi mã nhà không khớp khuôn mới; kèm số mã đã soát. */
export function quetThan(duong: string, than: unknown): { loi: string[]; so: number } {
  const ma = maNhaTrong(than);
  const loi = ma.filter((m) => !RE_MOI.test(m.gtri)).map((m) => `PB37 mã cũ trong /v1/properties: ${duong} (${m.duong})`);
  return { loi, so: ma.length };
}

async function goi(duong: string) {
  const res = await app.request(duong);
  return { status: res.status, than: (await res.json()) as Record<string, any> };
}

/** Đi trọn danh sách (mọi trang, limit=1), chi tiết từng toà, căn C1, toà gộp T9; trả lỗi quét và số mã đã soát. */
async function diTron(): Promise<{ loi: string[]; so: number; toa: string[] }> {
  const loi: string[] = [];
  let so = 0;
  const toa: string[] = [];
  const quet = (d: string, than: unknown) => {
    const q = quetThan(d, than);
    loi.push(...q.loi);
    so += q.so;
  };
  for (let offset = 0; ; offset++) {
    const d = `/v1/properties?project=${duAnId}&limit=1&offset=${offset}`;
    const r = await goi(d);
    if (r.status !== 200) loi.push(`PB37 danh sách không 200: ${d} ${r.status}`);
    quet(d, r.than);
    for (const x of r.than.data ?? []) toa.push(String(x.universalPropertyId));
    if (offset + 1 >= Number(r.than.meta?.total ?? 0)) break;
  }
  for (const u of toa) {
    const d = `/v1/properties/${encodeURIComponent(u)}`;
    const r = await goi(d);
    if (r.status !== 200) loi.push(`PB37 chi tiết không 200: ${d} ${r.status}`);
    quet(d, r.than);
  }
  const dc = `/v1/properties/${encodeURIComponent(upiMoi(T1))}/units/${C1}`;
  const c = await goi(dc);
  if (c.status !== 200) loi.push(`PB37 căn không 200: ${dc} ${c.status}`);
  quet(dc, c.than);
  const dg = `/v1/properties/${encodeURIComponent(upiMoi(T9))}`;
  const g = await goi(dg);
  if (g.status !== 404 || g.than.error?.code !== "MERGED" || typeof g.than.error?.mergedInto !== "string")
    loi.push(`PB37 toà gộp không báo MERGED kèm mergedInto: ${dg} ${g.status} ${g.than.error?.code ?? "-"}`);
  quet(dg, g.than);
  return { loi, so, toa };
}

/** Thân `CHECK (…)` của một ràng buộc theo tên — cùng biểu thức cho `schema.sql` và tệp migration. */
export function rutCheck(van: string, ten: string): string | null {
  return new RegExp(String.raw`CONSTRAINT ${ten}\s+CHECK\s*\((.+)\)\s*[,;]?\s*$`, "m").exec(van)?.[1] ?? null;
}

test("PB37-AC-4 /v1/properties trả khuôn mới", async () => {
  const loi: string[] = [];

  // 1. Mọi mã nhà trả ra khớp khuôn mới (không rỗng: 2 toà × (danh sách + chi tiết) + căn + toà gộp (+ mergedInto)).
  const tron = await diTron();
  loi.push(...tron.loi);
  assert.deepEqual(bangTap(tron.toa), bangTap([upiMoi(T1), upiMoi(T2)]), "PB37 danh sách không ra đúng hai toà cấy");
  if (tron.so < 6) loi.push(`PB37 soát quá ít mã nhà: ${tron.so}`);
  console.log(`PB37 số mã nhà đã soát: ${tron.so}`);

  // 2. Mã khuôn cũ nhận 404 như mọi mã lạ khuôn mới — cùng status, cùng thân lỗi, ở chi tiết toà và chi tiết căn.
  const cu = `${CU}1:VN:VN-HN:bld_01JD0000000000000000000001`;
  const la = `${MOI}1:VN:VN-HN:bld_${"Z".repeat(26)}`;
  for (const duoi of ["", `/units/${C1}`]) {
    const a = await goi(`/v1/properties/${encodeURIComponent(cu)}${duoi}`);
    const b = await goi(`/v1/properties/${encodeURIComponent(la)}${duoi}`);
    if (a.status !== 404) loi.push(`PB37 mã cũ không 404: «${duoi || "/"}» ${a.status}`);
    if (b.status !== 404) loi.push(`PB37 mã lạ không 404: «${duoi || "/"}» ${b.status}`);
    if (a.than.error?.code !== b.than.error?.code || JSON.stringify(a.than) !== JSON.stringify(b.than))
      loi.push(`PB37 mã cũ khác mã lạ: «${duoi || "/"}» ${a.than.error?.code ?? "-"} ≠ ${b.than.error?.code ?? "-"}`);
  }

  // 3. README, seed.sql, schema.sql.
  const readme = doc("data-api/README.md");
  if (!readme.includes("`urn:vnre:upi:1:VN:<ISO 3166-2>:<buildingKey>`")) loi.push("PB37 README thiếu dòng khuôn mới");
  const seed = doc("data-api/seed.sql");
  const maSeed = seed.match(/urn:[a-z]+:upi:[^'\s]*/g) ?? [];
  if (maSeed.length === 0) loi.push("PB37 seed.sql không có mã nhà");
  for (const m of maSeed) if (!RE_MOI.test(m)) loi.push(`PB37 seed.sql mang mã khuôn cũ: ${m}`);
  const schema = doc("data-api/db/schema.sql");
  const mig = doc("db/migrations/172_doi_khong_gian_upi.sql");
  for (const [t, van] of [["README", readme], ["seed.sql", seed], ["schema.sql", schema]] as const)
    if (van.includes(CU)) loi.push(`PB37 ${t} còn tiền tố cũ`);
  for (const ten of ["buildings_upi_khuon", "buildings_upi_khop_khoa"]) {
    const a = rutCheck(schema, ten);
    const b = rutCheck(mig, ten);
    if (!a || !b) loi.push(`PB37 không rút được CHECK ${ten}: schema.sql ${a ? "có" : "thiếu"}, 172 ${b ? "có" : "thiếu"}`);
    else if (a !== b) loi.push(`PB37 CHECK ${ten} của schema.sql khác 172:\n  ${a}\n  ${b}`);
    // Chiều đỏ của phép so: schema.sql mang tiền tố cũ thì lệch.
    if (b && rutCheck(schema.split(MOI).join(CU), ten) === b) loi.push(`PB37 phép so CHECK ${ten} không bắt khuôn cũ`);
  }

  // 4. Chiều đỏ trên DB: trong giao dịch test gỡ hai CHECK, chèn một toà khuôn cũ vào cùng dự án, đi trọn route → bộ quét đỏ;
  //    ROLLBACK. Route đọc qua `pool.query`: trong giao dịch này mọi lời gọi của route đi qua client của giao dịch.
  //    Lược đồ data-api không có trigger chỉ-thêm; trigger chỉ-thêm của DB migration chỉ chặn UPDATE/DELETE, nên không tắt.
  const client = await pool.connect();
  const queryGoc = pool.query;
  try {
    await client.query("BEGIN");
    await client.query("ALTER TABLE buildings DROP CONSTRAINT buildings_upi_khuon, DROP CONSTRAINT buildings_upi_khop_khoa");
    await client.query(
      `INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1, $2, $3, 'VN-HN', 'xac_minh')`,
      [TCU, duAnId, `${CU}1:VN:VN-HN:${TCU}`],
    );
    // Route gọi song song (Promise.all) — xếp nối đuôi trên một client để pg không cảnh báo truy vấn chồng.
    let hang: Promise<unknown> = Promise.resolve();
    (pool as unknown as { query: unknown }).query = (...a: unknown[]) => {
      const p = hang.then(() => (client.query as (...b: unknown[]) => Promise<unknown>).apply(client, a));
      hang = p.catch(() => undefined);
      return p;
    };
    xoaBoNhoProperty();
    const red = await diTron();
    const can = `PB37 mã cũ trong /v1/properties: /v1/properties?project=${duAnId}&limit=1&offset=`;
    if (!red.loi.some((l) => l.startsWith(can))) loi.push(`PB37 bộ quét không bắt mã cũ ở danh sách:\n${red.loi.join("\n")}`);
    const canChiTiet = `PB37 mã cũ trong /v1/properties: /v1/properties/${encodeURIComponent(`${CU}1:VN:VN-HN:${TCU}`)} (data.universalPropertyId)`;
    if (!red.loi.includes(canChiTiet)) loi.push(`PB37 bộ quét không bắt mã cũ ở chi tiết:\n${red.loi.join("\n")}`);
    console.log(`PB37 chiều đỏ:\n${red.loi.join("\n")}`);
  } finally {
    (pool as unknown as { query: unknown }).query = queryGoc;
    await client.query("ROLLBACK");
    client.release();
    xoaBoNhoProperty();
  }
  // Sau ROLLBACK: toà khuôn cũ biến mất, hai CHECK trở lại.
  const conLai = await sql(`SELECT count(*)::int AS n FROM buildings WHERE upi LIKE $1`, [`${CU}%`]);
  if (conLai.rows[0].n !== 0) loi.push(`PB37 chiều đỏ để sót ${conLai.rows[0].n} toà khuôn cũ`);
  const ck = await sql(`SELECT count(*)::int AS n FROM pg_constraint WHERE conrelid = 'buildings'::regclass AND conname = ANY($1)`, [
    ["buildings_upi_khuon", "buildings_upi_khop_khoa"],
  ]);
  if (ck.rows[0].n !== 2) loi.push(`PB37 sau ROLLBACK còn ${ck.rows[0].n}/2 CHECK`);

  assert.deepEqual(loi, [], `\n${loi.join("\n")}`);
});

function bangTap(a: Iterable<string>) {
  return [...new Set(a)].sort();
}
