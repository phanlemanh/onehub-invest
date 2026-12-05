// danh-ba-cloud.itest.tsx — DN4 danh-ba-len-cloud E7 (DN4-AC-6): lib Danh bạ của app đọc được cloud.
// Chạy: cd app && bash ../db/db-thu.sh oneinvest_suite_dn4a --chay node --import tsx --test --test-concurrency=1 tests/danh-ba-cloud.itest.tsx
// DB của riêng lượt (chép máy thu) + 148, 167; bộ cấy chung pipeline/tests/danh-ba-fixture.mjs. «Cloud» là lược đồ dn4c_<pid> trong
// cùng DB lượt, dựng bằng CHÍNH tệp DDL cloud của DN4 và tệp DDL VT1 (offer_registry_link), rồi nạp ĐÚNG payload của syncOnce lượt khô
// (đọc, lọc L4, che, soát — không lời gọi cloud) — không dòng viết tay phía cloud. Ba bảng cloud có sẵn từ trước DN4 (asset_nodes,
// areas, sale_offers) chép từ public. Client cloud chỉ thấy lược đồ ấy (search_path không có public): câu nào chạm quan hệ máy thu thì
// chết. Mốc so «máy thu» là cùng hàm ở chế độ máy thu trên lược đồ phủ dn4m_<pid> (toà L4 và bí danh người gỡ — điều cloud hứa).
import { after, before, test } from "node:test"
import assert from "node:assert/strict"
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import pg from "pg"

import { docSourceNameEntries } from "../../pipeline/lib/source-name-entries.mjs"
import { findSourceNames } from "../../pipeline/lib/mask-source-names.mjs"
import { cayDanhBa } from "../../pipeline/tests/danh-ba-fixture.mjs"
import { BANG_CHIEU_DN4, CATCHUP_DN4, DANH_BA_DN4, RENAME, localTypes, syncOnce } from "../../pipeline/sync-cloud.mjs"
import type { CheDoDanhBa, DanhBa } from "../src/lib/ops/registry/doc"

const DB = process.env.DATABASE_URL ?? ""
const APP = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const ROOT = resolve(APP, "..")
const CLOUD = `dn4c_${process.pid}`
const MAY = `dn4m_${process.pid}`
const CU = join(APP, "tests", `.dn4-cu-${process.pid}`)
const doc = (rel: string) => readFileSync(join(ROOT, rel), "utf8")

type Q = { query: (sql: string, args?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }> }
type DocMod = typeof import("../src/lib/ops/registry/doc")

let c: pg.Client // public, kiểu mặc định như pool của app
let ls: pg.Client // public, kiểu của sync-cloud
let cl: pg.Client // lược đồ cloud
let may: pg.Client // lược đồ phủ máy thu
let entries: Awaited<ReturnType<typeof docSourceNameEntries>>
/** Bộ cấy là .mjs không khai kiểu trả về: chỉ dùng ba trường. */
let o: { thuong: { building_key: string }; noi: Record<string, string> }
let them: { offer_id: string; source: string; node: number }
let docMod: DocMod
const cau: string[] = []
const ghi: Q = { query: (sql, args) => (cau.push(sql), cl.query(sql, args as unknown[])) }

/** Bảng cloud DN4 lượt này nạp (tên cloud) + offer_registry_link của VT1. project_attributes chờ DA15 (Task 3, AC-5). */
const FILL_E7 = [...DANH_BA_DN4, ...BANG_CHIEU_DN4, "offer_registry_link"]

async function moi(schema: string | null, types?: typeof localTypes): Promise<pg.Client> {
  const k = new pg.Client({ connectionString: DB, ...(types ? { types } : {}), ...(schema ? { options: `-c search_path=${schema}` } : {}) })
  await k.connect()
  return k
}

before(async () => {
  assert.ok(DB, "thiếu DATABASE_URL — chạy qua db/db-thu.sh oneinvest_suite_dn4a --chay")
  c = await moi(null)
  const { rows: [{ db }] } = await c.query("SELECT current_database() AS db")
  if (!/^oneinvest_suite_/.test(db)) throw new Error(`DATABASE_URL trỏ ${db} — chỉ chạy trên DB của riêng lượt oneinvest_suite_*`)
  await c.query(doc("db/migrations/148_gan_tin_len_cloud.sql"))
  await c.query(doc("db/migrations/167_v_toa_l4.sql"))
  entries = await docSourceNameEntries(c)
  o = (await cayDanhBa(c, { entries })) as unknown as typeof o
  ls = await moi(null, localTypes)

  // Payload thật: lượt khô (kho) của syncOnce trên cùng DB lượt.
  // syncOnce là .mjs: tham số JSDoc suy kiểu từ mặc định (null) — gọi qua chữ ký nới.
  const chay = syncOnce as unknown as (o: Record<string, unknown>) => Promise<{ data: Map<string, unknown[]> }>
  const r = await chay({ local: ls, exec: async () => { throw new Error("lượt khô gọi cloud") }, log: () => {}, kho: true, fill: FILL_E7,
    kieu: "tron", so: { trangThai: "rong", bang: new Map() }, sourceEntries: entries })

  // Lược đồ cloud: hai tệp DDL (REVOKE tới vai Supabase bỏ — DB local không có anon/authenticated; câu có trong tệp được soát ở ca riêng).
  await c.query(`DROP SCHEMA IF EXISTS ${CLOUD} CASCADE; CREATE SCHEMA ${CLOUD}`)
  for (const tep of [CATCHUP_DN4, "docs/ops/cloud-schema-catchup-2026-12-01-gan-tin.sql"]) {
    const sql = doc(tep).replace(/^REVOKE[\s\S]*?;\s*$/gm, "")
    await c.query(`SET search_path = ${CLOUD}; ${sql}; RESET search_path`)
  }
  await c.query(`CREATE TABLE ${CLOUD}.asset_nodes AS SELECT * FROM public.asset_nodes`)
  await c.query(`CREATE TABLE ${CLOUD}.areas AS SELECT id, parent_id, region_type, name FROM public.areas`)
  await c.query(`CREATE TABLE ${CLOUD}.sale_offers AS SELECT offer_id, source FROM public.sale_offers`)
  for (const t of FILL_E7.map(RENAME)) {
    const rows = (r.data.get(t) ?? []).map((j) => (typeof j === "string" ? JSON.parse(j) : j)) as Record<string, unknown>[]
    const { rows: cot } = await c.query<{ c: string }>(`SELECT column_name AS c FROM information_schema.columns WHERE table_schema = $1 AND table_name = $2`, [CLOUD, t])
    assert.ok(cot.length > 0, `DDL cloud thiếu bảng ${t}`)
    const ddl = new Set(cot.map((x) => x.c))
    const lech = [...new Set(rows.flatMap((x) => Object.keys(x)))].filter((k) => !ddl.has(k))
    assert.deepEqual(lech, [], `cột payload không có trong DDL cloud: ${t}.${lech.join(`, ${t}.`)}`)
    for (let i = 0; i < rows.length; i += 5000) {
      await c.query(`INSERT INTO ${CLOUD}.${t} SELECT * FROM jsonb_populate_recordset(NULL::${CLOUD}.${t}, $1::jsonb)`, [JSON.stringify(rows.slice(i, i + 5000))])
    }
  }

  // Tin gắn qua phát biểu SAU lượt sync (ô hiệu đã khai): máy thu đếm ngay, cloud chờ lượt kế.
  const tin = (await c.query<{ offer_id: string; source: string; post: string }>(
    `SELECT o.offer_id, o.source, o.post_ids[1] AS post FROM sale_offers o
      WHERE o.source IN ('S03', 'S05') AND cardinality(o.post_ids) = 1 AND NOT EXISTS (SELECT 1 FROM offer_project p WHERE p.offer_id = o.offer_id)
      ORDER BY o.offer_id LIMIT 1`)).rows[0]
  assert.ok(tin, "tiền đề: DB lượt có tin S03/S05 một bài chưa gắn dự án")
  const node = Number((await c.query<{ id: string }>(
    `SELECT id FROM asset_nodes WHERE node_type = 'project' AND COALESCE((meta ->> 'nghi')::boolean, false) = false ORDER BY id LIMIT 1`)).rows[0].id)
  await c.query(`INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at)
                 VALUES ('Property', $1, 'project_node_id', $2, 'inferred', 'e1_rule', 'dn4-test@1', 'dn4-fixture', '{"ma":"dn4"}', now())`,
    [`${tin.source}:${tin.post}`, String(node)])
  const { rows: [st] } = await c.query<{ status: string; project_node_id: string }>(`SELECT status, project_node_id FROM offer_project WHERE offer_id = $1`, [tin.offer_id])
  assert.equal(`${st?.status}:${st?.project_node_id}`, `mot_du_an:${node}`, "tiền đề: phát biểu cấy phải gắn tin vào đúng một dự án")
  them = { offer_id: tin.offer_id, source: tin.source, node }

  // Lược đồ phủ máy thu: điều cloud hứa (không toà L4, không bí danh người) viết trên chính bảng máy thu, đọc ở chế độ máy thu.
  const L4 = `SELECT building_key FROM public.v_toa_l4`
  await c.query(`DROP SCHEMA IF EXISTS ${MAY} CASCADE; CREATE SCHEMA ${MAY}`)
  for (const [t, where] of [
    ["buildings", `WHERE building_key NOT IN (${L4})`],
    ["stacks", `WHERE building_key NOT IN (${L4})`],
    ["units", `WHERE building_key NOT IN (${L4})`],
    ["v_toa_nut_vung", `WHERE building_key NOT IN (${L4})`],
    ["registry_aliases", `WHERE object_key !~ '^pty_' AND object_key NOT IN (${L4} UNION ALL SELECT stack_key FROM public.stacks WHERE building_key IN (${L4})
       UNION ALL SELECT unit_key FROM public.units WHERE building_key IN (${L4}))`],
  ] as const) await c.query(`CREATE TABLE ${MAY}.${t} AS SELECT * FROM public.${t} ${where}`)
  // Chỉ mục như bảng thật (bảng chép không mang chỉ mục): câu con theo vật của trang dự án quét trọn bảng thì một ca mất nhiều phút.
  await c.query(`CREATE INDEX ON ${MAY}.registry_aliases (object_key); CREATE INDEX ON ${MAY}.units (building_key);
    CREATE INDEX ON ${MAY}.stacks (building_key); CREATE INDEX ON ${MAY}.v_toa_nut_vung (building_key); ANALYZE ${MAY}.registry_aliases`)
  cl = await moi(CLOUD)
  may = await moi(`${MAY},public`)
  docMod = await import("../src/lib/ops/registry/doc")
})

after(async () => {
  await c?.query(`DROP SCHEMA IF EXISTS ${CLOUD} CASCADE; DROP SCHEMA IF EXISTS ${MAY} CASCADE`)
  for (const k of [cl, may, ls, c]) await k?.end()
  rmSync(CU, { recursive: true, force: true })
  const { pool } = await import("../src/lib/db")
  await pool.end()
})

/** Lệch giữa hai bản danh bạ: từng nút (số đếm, tin, nguồn, tên, bậc, tỉnh, cha), dải số và danh mục. Một dòng mỗi ô lệch. */
function lech(a: DanhBa, b: DanhBa): string[] {
  const ra: string[] = []
  const bId = new Map(b.nut.map((n) => [n.id, n]))
  for (const n of a.nut) {
    const m = bId.get(n.id)
    if (!m) { ra.push(`nut ${n.id}: vắng ở cloud`); continue }
    for (const k of ["loai", "parentId", "ten", "bac", "tinhId", "soPhanKhu", "soToa", "toaChuaCan", "soCan"] as const) {
      if (n[k] !== m[k]) ra.push(`nut ${n.id} ${k}: may-thu ${n[k]} cloud ${m[k]}`)
    }
    if (JSON.stringify(n.nguon) !== JSON.stringify(m.nguon)) ra.push(`nut ${n.id} nguon: may-thu ${n.nguon} cloud ${m.nguon}`)
    for (const s of new Set([...Object.keys(n.tin), ...Object.keys(m.tin)])) {
      if ((n.tin[s] ?? 0) !== (m.tin[s] ?? 0)) ra.push(`nut ${n.id} tin.${s}: may-thu ${n.tin[s] ?? 0} cloud ${m.tin[s] ?? 0}`)
    }
  }
  for (const m of b.nut) if (!a.nut.some((n) => n.id === m.id)) ra.push(`nut ${m.id}: thừa ở cloud`)
  for (const k of ["duAn", "duAnXacMinh", "phanKhu", "toa", "toaCoCan", "truc", "can", "toaBiDanhS09"] as const) {
    if (a.tong[k] !== b.tong[k]) ra.push(`tong ${k}: may-thu ${a.tong[k]} cloud ${b.tong[k]}`)
  }
  if (JSON.stringify(a.tong.danhMuc) !== JSON.stringify(b.tong.danhMuc)) ra.push(`danhMuc: may-thu ${JSON.stringify(a.tong.danhMuc)} cloud ${JSON.stringify(b.tong.danhMuc)}`)
  return ra
}
const docHai = async (m: DocMod = docMod) => {
  cau.length = 0
  return { mayThu: await m.docDanhBa(may as unknown as Parameters<DocMod["docDanhBa"]>[0], "may-thu"), cloud: await m.docDanhBa(ghi as unknown as Parameters<DocMod["docDanhBa"]>[0], "cloud") }
}
const HIEU = () => {
  const r = `nut ${them.node} tin.${them.source}: may-thu`
  return (ds: string[]) => ds.filter((x) => x.startsWith(r))
}

test("DN4-AC-6/che-do: VERCEL=1 đủ bảng → cloud; thiếu toa_nut_vung → vang; không VERCEL → may-thu", async () => {
  const che = (env: Record<string, string>): Promise<CheDoDanhBa> => docMod.cheDoDanhBa(cl as unknown as Parameters<DocMod["cheDoDanhBa"]>[0], env)
  assert.equal(await che({ VERCEL: "1" }), "cloud")
  assert.equal(await che({}), "may-thu")
  await c.query(`ALTER TABLE ${CLOUD}.toa_nut_vung RENAME TO toa_nut_vung_tam`)
  try {
    assert.equal(await che({ VERCEL: "1" }), "vang", "cloud chưa áp DDL thì giữ màn «Chỉ ở máy thu»")
  } finally {
    await c.query(`ALTER TABLE ${CLOUD}.toa_nut_vung_tam RENAME TO toa_nut_vung`)
  }
  // Tệp DDL thật có câu thu quyền của hai vai Supabase cho mọi bảng (bước dựng lược đồ bỏ câu ấy vì DB local không có hai vai).
  assert.match(doc(CATCHUP_DN4), /^REVOKE ALL ON buildings, stacks, units, registry_object_aliases, project_links, s08_project_links, s10_project_links,\s+project_link_rules, toa_nut_vung, registry_catalog_counts FROM anon, authenticated;/m)
})

test("DN4-AC-6/cay: cloud = máy thu (trừ toà L4, bí danh người) từng nút, trừ đúng một ô hiệu tin gắn sau lượt sync", async () => {
  const { mayThu, cloud } = await docHai()
  const ds = lech(mayThu, cloud)
  const hieu = HIEU()(ds)
  assert.equal(hieu.length, 1, `ô hiệu đã khai phải có đúng một dòng: ${hieu.join(" | ") || "(không có)"}`)
  const [, a, b] = hieu[0].match(/may-thu (\d+) cloud (\d+)/) ?? []
  console.log(`  ô hiệu: nút ${them.node} tin ${them.source} — máy thu ${a}, cloud ${b} (tin ${them.offer_id} gắn qua phát biểu sau lượt sync)`)
  assert.equal(Number(a) - Number(b), 1, `hiệu phải bằng 1: ${hieu[0]}`)
  assert.deepEqual(ds.filter((x) => !hieu.includes(x)), [], "cloud lệch máy thu ngoài ô hiệu đã khai")
  // Số nút dự án, phân khu = asset_nodes trừ nút nghỉ (đếm độc lập trên public).
  const { rows: [d] } = await c.query<{ du_an: number; phan_khu: number }>(
    `SELECT count(*) FILTER (WHERE node_type = 'project')::int AS du_an, count(*) FILTER (WHERE node_type IN ('subzone', 'building'))::int AS phan_khu
       FROM asset_nodes WHERE COALESCE((meta ->> 'nghi')::boolean, false) = false`)
  assert.equal(cloud.nut.filter((n) => n.loai === "project").length, d.du_an, "số dự án trên cloud")
  assert.equal(cloud.nut.filter((n) => n.loai !== "project").length, d.phan_khu, "số phân khu trên cloud")
  // Tiền đề fixture: toà L4 có trong máy thu thật nhưng không ở cả hai bản so.
  const { rows: [l4] } = await c.query<{ n: number }>(`SELECT count(*)::int AS n FROM v_toa_l4`)
  const { rows: [toaThat] } = await c.query<{ n: number }>(`SELECT count(*)::int AS n FROM buildings WHERE status = 'active'`)
  assert.ok(l4.n > 0, "tiền đề: DB lượt có toà L4")
  assert.equal(cloud.tong.toa, toaThat.n - l4.n, "toà trên cloud = toà active máy thu trừ toà L4")
})

test("DN4-AC-6/cau: mọi câu chế độ cloud không chạm stg_, v_, offer_project, field_assertions, registry_aliases", async () => {
  await docHai()
  const { docDuAn } = await import("../src/lib/ops/registry/du-an")
  const { docQuyCanTong, docQuyCanDuAn } = await import("../src/lib/ops/registry/quy-can")
  const nut = await duAnCuaToa(o.thuong.building_key)
  await docDuAn(nut, ghi as never, "cloud")
  await docQuyCanTong(ghi as never, "cloud")
  await docQuyCanDuAn(nut, ghi as never, "cloud")
  assert.ok(cau.length >= 5, `phải ghi được câu cloud (${cau.length})`)
  const cham = cau.flatMap((s) => [...s.matchAll(/\b(stg_[a-z0-9_]+|v_[a-z0-9_]+|offer_project|field_assertions|registry_aliases)\b/g)].map((m) => m[1]))
  assert.deepEqual([...new Set(cham)], [], "câu cloud chạm quan hệ máy thu")
})

/** Dự án gốc chứa toà (theo nút vùng hiệu lực, đi lên tới nút project). */
async function duAnCuaToa(key: string): Promise<number> {
  const { rows: [r] } = await c.query<{ id: string }>(
    `WITH RECURSIVE up AS (SELECT n.id, n.parent_id, n.node_type FROM asset_nodes n JOIN v_toa_nut_vung v ON v.region_node_id = n.id WHERE v.building_key = $1
       UNION ALL SELECT n.id, n.parent_id, n.node_type FROM asset_nodes n JOIN up ON n.id = up.parent_id WHERE up.node_type <> 'project')
     SELECT id FROM up WHERE node_type = 'project' LIMIT 1`, [key])
  assert.ok(r, `tiền đề: toà ${key} thuộc một dự án`)
  return Number(r.id)
}

test("DN4-AC-6/du-an: trang một dự án trên cloud = máy thu (toà, trục, căn); tên toà không mang tên nguồn thật", async () => {
  const { docDuAn } = await import("../src/lib/ops/registry/du-an")
  const nut = await duAnCuaToa(o.thuong.building_key)
  const a = await docDuAn(nut, may as never, "may-thu")
  const b = await docDuAn(nut, ghi as never, "cloud")
  assert.ok(a && b, "dự án fixture phải đọc được ở cả hai chế độ")
  const toa = (x: NonNullable<typeof a>) => x.toa.map((t) => `${t.key}|${t.nutId}|${t.nutIdGoc}|${t.nguonNut}|${t.bac}|${t.soTruc}|${t.soCan}|${t.nguon}`)
  const can = (x: NonNullable<typeof a>) => x.can.map((u) => `${u.key}|${u.toaKey}|${u.tang}|${u.truc}|${u.ma}|${u.bac}|${u.nguon}`)
  assert.ok(a.toa.some((t) => t.key === o.thuong.building_key), "tiền đề: toà thường của fixture nằm trong dự án")
  assert.deepEqual(toa(b), toa(a), "toà của dự án lệch")
  assert.deepEqual(can(b), can(a), "căn của dự án lệch")
  assert.deepEqual(b.maNoi, a.maNoi, "mã nối lệch")
  const tenCloud = b.toa.flatMap((t) => t.ten)
  assert.deepEqual(tenCloud.filter((t) => findSourceNames(t, entries).length > 0), [], "tên toà trên cloud mang tên nguồn thật")
  assert.ok(a.toa.flatMap((t) => t.ten).some((t) => findSourceNames(t, entries).length > 0), "tiền đề: bí danh máy thu của toà thường mang tên nguồn (fixture)")
})

test("DN4-AC-6/quy-can: số quỹ căn S09 trên cloud = máy thu; quỹ căn chi tiết trên cloud là null", async () => {
  const { docQuyCanTong, docQuyCanDuAn } = await import("../src/lib/ops/registry/quy-can")
  const a = await docQuyCanTong(c as never)
  const b = await docQuyCanTong(ghi as never, "cloud")
  assert.ok(a.ok && b.ok, "đọc quỹ căn lỗi")
  if (a.data === null) assert.deepEqual(b.data, { can: 0, coGia: 0, duAn: 0, noi: 0, theChua: 0, ngoaiDanhMuc: 0 }, "máy thu chưa áp 130 thì cloud không có số quỹ")
  else assert.deepEqual(b.data, a.data, "số quỹ căn S09 lệch")
  const d = await docQuyCanDuAn(await duAnCuaToa(o.thuong.building_key), ghi as never, "cloud")
  assert.deepEqual(d, { ok: true, data: null })
})

test("DN4-AC-6/chua-noi: mã S06 chưa nối giống máy thu; mã S08 trên cloud là tập con có dòng nối", async () => {
  const { mayThu, cloud } = await docHai()
  const k = (x: DanhBa, s: string) => x.chuaNoi.filter((m) => m.source === s).map((m) => m.ma)
  assert.deepEqual(k(cloud, "S06"), k(mayThu, "S06"))
  // Máy thu liệt mã S08 theo danh mục đã nạp (stg_s08_project); cloud chỉ có bảng nối → liệt mã có dòng nối mà chưa dòng nào `noi`.
  // Đếm độc lập trên public (không đọc câu của lib); mã chỉ có ở bảng nối (dòng nối mồ côi, như mã cấy) có ở cloud mà máy thu không liệt.
  const { rows } = await c.query<{ ma: string }>(
    `SELECT ma FROM (SELECT project_id AS ma, status FROM s08_project_links UNION ALL SELECT source_project_id, status FROM project_links WHERE source = 'S08') x
      GROUP BY ma HAVING count(*) FILTER (WHERE status = 'noi') = 0 ORDER BY ma`)
  assert.deepEqual([...k(cloud, "S08")].sort(), rows.map((r) => r.ma).sort(), "mã S08 chưa nối trên cloud = mã có dòng nối mà chưa nối")
  assert.ok(k(cloud, "S08").includes(o.noi.s08_chua_noi), "tiền đề: mã S08 chưa nối của fixture có trên cloud")
  const ngoaiDanhMuc = new Set((await c.query<{ id: string }>(`SELECT DISTINCT project_id AS id FROM stg_s08_project`)).rows.map((r) => r.id))
  const s08May = new Set(k(mayThu, "S08"))
  assert.deepEqual(k(cloud, "S08").filter((m) => ngoaiDanhMuc.has(m) && !s08May.has(m)), [], "mã S08 có trong danh mục mà cloud liệt chưa nối thì máy thu cũng liệt")
  assert.deepEqual(k(cloud, "S09"), [], "danh mục thô S09 không lên cloud")
})

/** Bản chép doc.ts đổi `doi` (import tương đối → đường tuyệt đối), để chạy chiều đỏ không sửa mã thật. */
async function banChep(doi: [string, string]): Promise<DocMod> {
  mkdirSync(CU, { recursive: true })
  const src = readFileSync(join(APP, "src/lib/ops/registry/doc.ts"), "utf8")
  assert.ok(src.includes(doi[0]), `bản chép không áp được: ${doi[0]}`)
  const ra = src.split(doi[0]).join(doi[1]).replace(/from "(\.{1,2}\/[^"]+)"/g, (_m, sp: string) =>
    `from "${pathToFileURL(join(APP, "src/lib/ops/registry", sp) + ".ts").href}"`)
  const f = join(CU, `doc-${Date.now()}.ts`)
  writeFileSync(f, ra)
  return import(pathToFileURL(f).href)
}

test("DN4-AC-6/do: dòng offer_registry_link chèn tay phía cloud → ca nêu lệch", async () => {
  const truoc = (({ mayThu, cloud }) => lech(mayThu, cloud))(await docHai())
  const { rows: [x] } = await cl.query<{ offer_id: string; source: string }>(
    `SELECT s.offer_id, s.source FROM sale_offers s WHERE NOT EXISTS (SELECT 1 FROM offer_registry_link r WHERE r.offer_id = s.offer_id)
        AND s.offer_id <> $1 AND s.source <> $2 ORDER BY 1 LIMIT 1`, [them.offer_id, them.source])
  await cl.query(`INSERT INTO offer_registry_link (offer_id, muc, project_node_id) VALUES ($1, 'du_an', $2)`, [x.offer_id, them.node])
  try {
    const { mayThu, cloud } = await docHai()
    const sau = lech(mayThu, cloud)
    const moi = sau.filter((d) => !truoc.includes(d))
    assert.ok(moi.some((d) => d.startsWith(`nut ${them.node} tin.${x.source}:`)), `chèn tay phải làm lệch ô tin ${x.source} của nút ${them.node}: ${moi.join(" | ") || "(không lệch)"}`)
  } finally {
    await cl.query(`DELETE FROM offer_registry_link WHERE offer_id = $1`, [x.offer_id])
  }
})

test("DN4-AC-6/do: trả lại v_toa_nut_vung ở chế độ cloud → «quan hệ máy thu trên cloud: v_toa_nut_vung»", async () => {
  const dot = await banChep(['  [/\\bv_toa_nut_vung\\b/g, "toa_nut_vung"],\n', ""])
  await assert.rejects(() => dot.docDanhBa(ghi as never, "cloud"), /quan hệ máy thu trên cloud: v_toa_nut_vung/)
})
