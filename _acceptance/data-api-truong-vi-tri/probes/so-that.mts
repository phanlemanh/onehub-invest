// data-api-truong-vi-tri AC-6: trên DB máy thu (bản chép oneinvest_may_thu ở M5), mọi phiên DB chỉ đọc
// (default_transaction_read_only). Duyệt trọn /v1/listings?kind=sale và ?kind=rent_lt theo trang 200 bằng app.request
// (in-process); trong các tin API trả thuộc tập VISIBLE của audit, đếm tin có giá trị khác null cho sáu trường; so với câu
// P2-kiểu của audit chạy độc lập trên cùng DB. In cạnh số cloud 30/11 kèm hiệu số — không so bằng với số ấy.
const goc = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_may_thu(\?|$)/.test(goc)) {
  console.log(`FAIL DATABASE_URL phải trỏ oneinvest_may_thu (đang «${goc.split("/").pop() || "trống"}»)`);
  process.exit(2);
}
process.env.DATABASE_URL = `${goc}${goc.includes("?") ? "&" : "?"}options=${encodeURIComponent("-c default_transaction_read_only=on")}`;
delete process.env.DATA_API_KEYS;
process.env.NODE_ENV = "test";

const { pool } = await import("../../../data-api/src/db/client.js");
const { default: app } = await import("../../../data-api/src/app.js");

// Câu P0 (VISIBLE) chép NGUYÊN VĂN phụ lục docs/research/audit-truong-tin-invest-3011.md — độc lập với điều kiện lọc của route.
const P0 = `WITH v AS (SELECT o.* FROM sale_offers o
 WHERE o.kind IN ('sale','rent_lt') AND o.property_type IS NOT NULL AND o.property_type <> 'unknown'
   AND o.price_vnd > 0 AND o.area_m2 > 0 AND o.area_id IS NOT NULL
   AND (o.kind <> 'sale' OR o.price_vnd >= 500000000)
   AND (o.kind <> 'rent_lt' OR (o.price_vnd >= 500000 AND o.price_vnd < 500000000))
   AND o.source NOT IN ('S02','S08') AND o.last_seen >= now() - interval '30 days')`;
// [khoá API, biểu thức P2-kiểu của audit trên v, số cloud 30/11]
const TRUONG = [
  ["buildingName", "count(v.block_raw)", 4734],
  ["unitFloorLocation", "count(v.floor_raw)", 207],
  ["streetName", "count(v.street_raw)", 93574],
  ["stories", "count(v.stories)", 24658],
  ["frontageLength", "count(v.frontage_length)", 30155],
  ["subdivisionName", "count(NULLIF(btrim(n.name), ''))", 10645],
] as const;
const KIND = ["sale", "rent_lt"] as const;
let sai = 0;
const kiem = (ok: boolean, m: string) => { console.log(`${ok ? "ok  " : "FAIL"} ${m}`); if (!ok) sai++; };

try {
  const ro = (await pool.query("SHOW transaction_read_only")).rows[0].transaction_read_only;
  kiem(ro === "on", `phiên DB chỉ đọc (transaction_read_only = ${ro})`);
  const vis = new Set((await pool.query(`${P0} SELECT offer_id FROM v`)).rows.map((r) => String(r.offer_id)));
  const { rows: [au] } = await pool.query(
    `${P0} SELECT ${TRUONG.map(([k, bt]) => `${bt}::int AS "${k}"`).join(", ")} FROM v
       LEFT JOIN offer_price_rank h ON h.offer_id = v.offer_id AND h.cap = 'du_an'
       LEFT JOIN asset_nodes n ON n.id::text = h.nut`,
  );
  const api: Record<string, number> = Object.fromEntries(TRUONG.map(([k]) => [k, 0]));
  const thay = new Set<string>();
  let tra = 0;
  for (const kind of KIND) {
    for (let offset = 0; ; offset += 200) {
      const res = await app.request(`/v1/listings?kind=${kind}&limit=200&offset=${offset}`);
      if (res.status !== 200) { kiem(false, `/v1/listings?kind=${kind} offset ${offset} trả ${res.status}`); break; }
      const { data } = (await res.json()) as { data: Record<string, unknown>[] };
      tra += data.length;
      for (const d of data) {
        const k = String(d.listingKey);
        if (!vis.has(k)) continue;
        thay.add(k);
        for (const [f] of TRUONG) if (d[f] !== null && d[f] !== undefined) api[f]++;
      }
      if (data.length < 200) break;
    }
  }
  const roi = (thayTap: Set<string>) => [...vis].filter((k) => !thayTap.has(k)).length;
  console.log(`# VISIBLE ${vis.size} · API trả ${tra} · rơi ${roi(thay)}`);
  kiem(roi(thay) === 0, roi(thay) ? `API1 rơi tin VISIBLE: ${roi(thay)}` : "mọi tin VISIBLE có trong tập API trả");
  const so = (k: string, a: number, s: number) => (a === s ? null : `API1 đếm lệch ${k}: API ${a} ≠ audit ${s}`);
  for (const [k, , p2] of TRUONG) {
    const loi = so(k, api[k], au[k]);
    const hieu = au[k] - p2;
    kiem(!loi, loi ?? `${k}: API∩VISIBLE ${api[k]} = audit ${au[k]} (cloud 30/11 ${p2}, hiệu ${hieu >= 0 ? "+" : ""}${hieu})`);
  }
  // Chiều đỏ của hai phép so.
  const doThu = so("buildingName", api.buildingName + 1, au.buildingName);
  kiem(!!doThu && doThu.startsWith("API1 đếm lệch buildingName"), `chiều đỏ đếm: ${doThu}`);
  const bot = new Set(thay); bot.delete([...thay][0]);
  kiem(roi(bot) === 1, `chiều đỏ rơi: API1 rơi tin VISIBLE: ${roi(bot)}`);
} catch (e) {
  kiem(false, `probe lỗi: ${(e as Error).message}`);
} finally {
  await pool.end();
}
console.log(sai ? `SO THAT FAIL ${sai}` : "SO THAT PASS");
process.exit(sai ? 1 : 0);
