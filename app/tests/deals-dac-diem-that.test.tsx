// deals-dac-diem-that.test.tsx — hồ sơ huong-view-noi-that (CG12) E9 · AC-9: hàm đếm phủ thật của deals.ts (soPhuDacDiem) trên DB của
// lượt do pipeline/scripts/do-phu-dac-diem.mjs dựng từ bản chép máy thu (HVN_DB), so với câu đếm độc lập viết lại trong tệp này, mọi tổ
// hợp kind × loại hình — lệch 0. Chỉ đọc. Không in tên nguồn thật hay chữ bài.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import pg from "pg";

// Chỉ chạy dưới lệnh đo E9 (HVN_DB do do-phu-dac-diem.mjs --giu-db dựng). Trong suite app_ui (glob tests/*.test.tsx) không có DB ấy:
// bỏ qua có tên, không đỏ. Lệnh E9 luôn đặt HVN_DB nên ở đó không bao giờ bỏ qua.
const DB = process.env.HVN_DB ?? "";
const coDb = /^oneinvest_suite_[a-z0-9_]+$/.test(DB);
if (coDb) process.env.DATABASE_URL = `postgres://oneinvest:oneinvest@localhost:5433/${DB}`;

let c: pg.Client;
let m: { deals: typeof import("../src/lib/deals"); ct: typeof import("../src/lib/deals-chi-tiet"); pool: typeof import("../src/lib/db").pool };
before(async () => {
  if (!coDb) return;
  m = { deals: await import("../src/lib/deals"), ct: await import("../src/lib/deals-chi-tiet"), pool: (await import("../src/lib/db")).pool };
  c = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  await c.query("SET default_transaction_read_only = on");
});
after(async () => { if (!coDb) return; await c?.end(); await m?.pool.end().catch(() => {}); });

type Dong = { direction_faces: string | null; view: string[] | null; furnished: string | null; documents_available: string | null };
// Nội thất: cột mang năm chữ nguồn (TS1 169), ô lọc đếm theo ba mức — bảng mức viết tay, độc lập với MUC_NOI_THAT.
const MUC_DOC_LAP: Record<string, string> = { noi_that_cao_cap: "furnished", noi_that_day_du: "furnished", hoan_thien_co_ban: "partially",
  ban_giao_tho: "unfurnished", nha_trong: "unfurnished" };
/** Phạm vi viết lại độc lập: tin có hạng (và tin «Giá tốt · suy ra» khi có bảng 121), mỗi căn một tin như danh sách. */
async function phamVi(kind: string, type: string | null): Promise<Dong[]> {
  const { NGAY_TOI_DA, NGUONG_LOAI_PCT, NGUONG_VAO_PCT, NHAN_SUY_RA } = m.ct;
  const coSuyRa = (await c.query(`SELECT to_regclass('offer_inferred_price_range') IS NOT NULL AS co`)).rows[0].co === true;
  const can = `coalesce((SELECT min(po.property_id)::text FROM property_offers po WHERE po.offer_id = o.offer_id), o.offer_id)`;
  const cot = `o.offer_id, o.last_seen, o.direction_faces, o.furnished, o.documents_available, o."view", ${can} AS can`;
  const { rows } = await c.query(
    `WITH t AS (
       SELECT ${cot}, false AS suy FROM offer_price_rank h JOIN sale_offers o ON o.offer_id = h.offer_id
        WHERE h.kind = $1 AND h.nhan IS NOT NULL AND o.last_seen >= now() - make_interval(days => $5)
          AND h.duoi_trung_vi_pct BETWEEN $2 AND $3 AND ($4::text IS NULL OR o.property_type = $4)
       ${coSuyRa ? `UNION ALL
       SELECT ${cot}, true FROM offer_inferred_price_range r JOIN sale_offers o ON o.offer_id = r.offer_id
        WHERE r.kind = $1 AND r.nhan = $6 AND o.last_seen >= now() - make_interval(days => $5)
          AND r.duoi_trung_vi_pct BETWEEN $2 AND $3 AND ($4::text IS NULL OR o.property_type = $4)` : ""}
     )
     SELECT DISTINCT ON (can) direction_faces, furnished, documents_available, "view" FROM t ORDER BY can, suy, last_seen DESC, offer_id`,
    coSuyRa ? [kind, NGUONG_VAO_PCT, NGUONG_LOAI_PCT, type, NGAY_TOI_DA, NHAN_SUY_RA] : [kind, NGUONG_VAO_PCT, NGUONG_LOAI_PCT, type, NGAY_TOI_DA]);
  return (rows as Dong[]).map((r) => ({ ...r, furnished: r.furnished === null ? null : MUC_DOC_LAP[r.furnished] ?? null }));
}
function dem(rows: Dong[]) {
  const ra: Record<string, { x: number; y: number; theoGiaTri: Record<string, number> }> = {};
  for (const { truc } of m.ct.LOC_DAC_DIEM) {
    const theo: Record<string, number> = Object.fromEntries(m.ct.MA_DAC_DIEM[truc].map((v) => [v, 0]));
    let x = 0;
    for (const r of rows) {
      const v = truc === "view" ? r.view ?? [] : r[truc] === null ? [] : [r[truc] as string];
      if (v.length) x += 1;
      for (const k of v) if (k in theo) theo[k] += 1;
    }
    ra[truc] = { x, y: rows.length, theoGiaTri: theo };
  }
  return ra;
}

test("HVN-AC-9 số phủ bộ lọc thật: soPhuDacDiem bằng câu đếm độc lập ở mọi tổ hợp kind × loại hình", { timeout: 900_000, skip: coDb ? false : "chỉ chạy dưới lệnh đo E9 (thiếu HVN_DB)" }, async () => {
  assert.equal(await m.deals.coCotDacDiem(), true, "HVN-AC-9: DB của lượt chưa có bốn cột (chưa áp 169 + 170)");
  const sai: string[] = [];
  let tong = 0;
  for (const kind of ["sale", "rent"] as const) {
    for (const type of [null, ...m.ct.LOAI_LOC]) {
      const t = { location: null, project: null, type, kind, tab: "all" as const, page: 1, size: 15 };
      const phu = await m.deals.soPhuDacDiem(t);
      const ky = dem(await phamVi(kind === "rent" ? "rent_lt" : "sale", type));
      tong += ky.furnished.y;
      const ra = `${kind} × ${type ?? "mọi loại"}: x/y ${m.ct.LOC_DAC_DIEM.map(({ truc }) => `${truc} ${phu?.[truc].x}/${phu?.[truc].y}`).join(", ")}`;
      console.log(`HVN-AC-9 ${ra}`);
      if (JSON.stringify(phu) !== JSON.stringify(ky)) sai.push(`${kind} × ${type ?? "mọi loại"}`);
    }
  }
  assert.ok(tong > 0, "HVN-AC-9: phạm vi rỗng ở mọi tổ hợp — thước mù (DB của lượt chưa có bảng hạng?)");
  assert.deepEqual(sai, [], `HVN-AC-9: lệch ở ${sai.join(" · ")}`);
});
