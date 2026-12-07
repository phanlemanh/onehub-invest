// deals-so-can.test.tsx — hồ sơ huong-view-noi-that (CG12): số cạnh từng lựa chọn = số căn danh sách hiện khi chọn nó, cùng ô khác đang
// lọc, cùng tab. So 12 tổ hợp kind × loại hình × 4 tab × nền lọc với chính danh sách (`getDealsTrang`). DB thử trắng dựng từ migration
// của nhánh; mỗi căn hai, ba tin khác đặc điểm (số bịa). Chiều đỏ: đếm theo tin đại diện, và bỏ chiều tab.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type pg from "pg";

import { LOAI_LOC, LOC_DAC_DIEM, MA_DAC_DIEM, type TabTrang, type ThamSoDeal, type TrucDacDiem } from "../src/lib/deals-chi-tiet";

const ngoai = (rel: string) => import(pathToFileURL(join(import.meta.dirname, rel)).href);
process.env.DATABASE_URL ??= "postgres://oneinvest:oneinvest@localhost:5433/oneinvest_suite_hvnapp_khong_dung";
const nap = async () => ({
  fx: await ngoai("../../pipeline/scripts/gia-tot-du-an-fixture.itest.mjs"),
  xep: (await ngoai("../../pipeline/xep-hang-gia.mjs")).xepHangGia as (c: pg.Client, o?: object) => Promise<unknown>,
  deals: await import("../src/lib/deals"),
  pool: (await import("../src/lib/db")).pool,
});
let m: Awaited<ReturnType<typeof nap>>;
let c: pg.Client;
let dotBien: typeof m.deals | null = null;
const M = 1_000_000, TINH = "vn-hvs-tinh", W = "vn-hvs-a1";
const TABS: TabTrang[] = ["all", "du", "xac-minh", "thieu"];
const TS = (p: Partial<ThamSoDeal>): ThamSoDeal => ({ location: null, project: null, type: null, kind: "sale", tab: "all", page: 1, size: 15, ...p });
async function doc(t: ThamSoDeal) {
  const goc = m.pool.query;
  m.pool.query = ((...a: unknown[]) => (c.query as (...x: unknown[]) => unknown)(...a)) as typeof m.pool.query;
  try { return (await (dotBien ?? m.deals).getDealsTrang(t))!.trang; } finally { m.pool.query = goc; }
}
async function phaiDo(tu: string, thanh: string, fn: () => Promise<void>, thongDiep: RegExp) {
  const goc = readFileSync(join(import.meta.dirname, "../src/lib/deals.ts"), "utf8");
  assert.ok(goc.includes(tu), `đột biến không áp được: ${tu}`);
  const lib = join(import.meta.dirname, "../src/lib"), nha = mkdtempSync(join(tmpdir(), "hvs-dot-bien-")), tep = join(nha, "deals.ts");
  writeFileSync(tep, goc.replace(tu, thanh).replace(/from "\.\/([\w./-]+)"/g, (_m, ten: string) => `from "${pathToFileURL(join(lib, `${ten}.ts`)).href}"`));
  try { dotBien = await import(pathToFileURL(tep).href); await assert.rejects(fn, thongDiep); }
  finally { dotBien = null; rmSync(nha, { recursive: true, force: true }); }
}

const HUONG = ["east", "southeast", null, "west"], VIEW: (string[] | null)[] = [["lake"], null, ["river", "lake"], ["city"]];
const NOI_THAT = ["noi_that_day_du", null, "hoan_thien_co_ban", "ban_giao_tho"], PHAP_LY = ["da_co_so", "hop_dong_mua_ban", null];
before(async () => {
  m = await nap();
  await m.fx.dungMau();
  c = await m.fx.dbCa();
  await c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, NULL, 'market', 'Tỉnh HVS', 'vn'), ($2, $1, 'submarket', 'a1', 'vn')`, [TINH, W]);
  let k = 0;
  await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('hvs-snap', 'vn', 'hvs-thu', '{}'::jsonb) ON CONFLICT DO NOTHING`);
  // Hai tin kề nhau về một căn: tin chẵn đủ thông tin (chữ bài, ảnh, số, đường), tin lẻ thiếu ở hai phần ba căn — cùng căn mà tab khác nhau.
  const gan = async (id: string) => {
    const i = k++, du = i % 2 === 0 || (i >> 1) % 3 === 0;
    await c.query(`UPDATE sale_offer_records SET direction_faces = $2, "view" = $3, furnished = $4, documents_available = $5,
        seller_phone = CASE WHEN $6 THEN '+84900000001' END, street_raw = CASE WHEN $6 THEN 'Đường Thử' END, post_ids = ARRAY[$1::text || '-b'] WHERE offer_id = $1`,
      [id, HUONG[i % 4], VIEW[(i >> 1) % 4], NOI_THAT[i % 4], PHAP_LY[(i + 1) % 3], du]);
    if (!du) return;
    await c.query(`INSERT INTO stg_zalo_posts (post_id, snapshot_id, text, group_name) VALUES ($1 || '-b', 'hvs-snap', 'chữ thử', 'nhóm thử')`, [id]);
    await c.query(`INSERT INTO media (media_key, resource_record_key, originating_system_name, originating_system_resource_record_key, media_order, local_file)
      VALUES ('hvs-' || $1::text, $1::text, 'S03', $1::text, 0, 'hvs-snap/media/' || $1::text || '.jpg')`, [id]);
  };
  for (const [kind, loai, perm2, b, n] of [["sale", "apartment", 40, 0.2, 120], ["sale", "house", 60, 0.4, 80], ["rent_lt", "apartment", 0.2, 0.002, 80]] as const) {
    const ids: string[] = [];
    for (let j = 0; j < n; j++) {
      const id = `s-${kind}-${loai}-${j}`;
      // sáu tin đầu thấp hơn 35–50% dưới trung vị: tab «Cần xác minh»
      await m.fx.tin(c, { id, kind, loai, phuong: W, m2: 60 + (j % 5), perm2: Math.round((j < 6 ? perm2 * 0.68 : perm2 + b * j) * M) });
      await gan(id); ids.push(id);
    }
    // gộp căn: cặp tin kề nhau về một căn (giá gần nhau nên cùng trong tập)
    for (let j = 0; j + 1 < ids.length; j += 2) await m.fx.can(c, [ids[j], ids[j + 1]]);
  }
  await m.xep(c, { log: () => {} });
});
after(async () => { await m.fx.donHet(); await m.pool.end().catch(() => {}); });

async function so(): Promise<{ lech: string[]; so: number; coGom: boolean }> {
  const lech: string[] = []; let n = 0; let coGom = false;
  for (const kind of ["sale", "rent"] as const) for (const type of [null, ...LOAI_LOC]) for (const tab of TABS) for (const nen of [{}, { furnished: "furnished" }]) {
    const goc = TS({ kind, type, tab, ...nen } as Partial<ThamSoDeal>);
    const tr = await doc(goc);
    if (tr.tong !== tr.dem[tab]) coGom = true;
    for (const { truc, thamSo } of LOC_DAC_DIEM) for (const ma of MA_DAC_DIEM[truc]) {
      const that = (await doc({ ...goc, [thamSo]: ma })).tong;
      const o = tr.dacDiem!.soCan![truc as TrucDacDiem][ma]; n++;
      if (o !== that) lech.push(`${kind}·${type ?? "mọi loại"}·${tab}·${JSON.stringify(nen)}·${thamSo}=${ma}: ô ${o}, danh sách ${that}`);
    }
  }
  return { lech, so: n, coGom };
}

test("HVN-SO-1 số cạnh lựa chọn bằng số căn danh sách hiện: 12 tổ hợp × 4 tab × nền lọc, lệch 0", { timeout: 900_000 }, async () => {
  const cac = (await Promise.all(TABS.map((tab) => doc(TS({ tab }))))).map((t) => t.tong);
  assert.ok(cac[0] >= 10 && cac.slice(1).every((x) => x > 0), `fixture mù: các tab ${cac.join("/")}`);
  const r = await so();
  assert.ok(r.so >= 800, `thước mù: chỉ ${r.so} lựa chọn`);
  assert.deepEqual(r.lech.slice(0, 5), [], `HVN-SO-1: lệch ${r.lech.length}/${r.so}`);
});

test("HVN-SO-1 chiều đỏ: đếm theo tin đại diện của căn thì lệch", { timeout: 900_000 }, async () => {
  await phaiDo("SELECT l.truc, l.ma, count(DISTINCT l.can_key)::int AS n", "SELECT l.truc, l.ma, count(DISTINCT l.can_key) FILTER (WHERE l.offer_id = (SELECT x.offer_id FROM loc x WHERE x.can_key = l.can_key ORDER BY x.thay_cuoi DESC, x.offer_id LIMIT 1))::int AS n",
    async () => { const r = await so(); assert.deepEqual(r.lech.slice(0, 3), [], `HVN-SO-1 lệch ${r.lech.length}`); }, /HVN-SO-1 lệch/);
});

test("HVN-SO-1 chiều đỏ: bỏ chiều tab thì lệch ở tab khác «Tất cả»", { timeout: 900_000 }, async () => {
  await phaiDo(`thamSo.tab === "all" ? gomSoCan(soCan.rows) : gomSoCanTab(soCan.rows, thamSo.tab, mayThu)`,
    `thamSo.tab === "all" ? gomSoCan(soCan.rows) : (() => { const ra = gomSoCan([]); for (const r of soCan.rows) for (const k of r.chon as string[]) { const [t, v] = k.split(":") as [TrucDacDiem, string]; if (v in ra[t]) ra[t][v] += 1; } return ra; })()`,
    async () => { const r = await so(); assert.deepEqual(r.lech.slice(0, 3), [], `HVN-SO-1 lệch ${r.lech.length}`); }, /HVN-SO-1 lệch[\s\S]*/);
});
