// dem-dong.mjs <từ thuê> <tới thuê> <từ bán> <tới bán> — E3: số tin và số dòng S03 theo đúng câu của màn Căn giá tốt (app/src/lib/deals.ts), bán và thuê. Chạy bằng tsx. Chỉ in số đếm.
import path from "node:path";
import { pathToFileURL } from "node:url";
if (!/\/oneinvest_suite_gt19_thue_[a-z]+_\d+$/.test(process.env.DATABASE_URL ?? "")) { console.log("ĐỎ: không phải DB của lượt"); process.exit(2); }
const nap = async (t) => { const m = await import(pathToFileURL(path.resolve(t)).href); return m.default && Object.keys(m).length <= 2 ? { ...m.default, ...m } : m; };
const nguong = process.argv.slice(2).map(Number);
const { pool } = await nap("app/src/lib/db.ts"), deals = await nap("app/src/lib/deals.ts"), { NGAY_TOI_DA, NGUONG_LOAI_PCT, NGUONG_VAO_PCT } = await nap("app/src/lib/deals-chi-tiet.ts");
const c = await pool.connect();
try {
  await c.query("SET jit = off"); await c.query("BEGIN READ ONLY");
  const moc = (await c.query(`SELECT (SELECT max(computed_at) FROM offer_price_rank)::text AS xep, (SELECT max(last_seen) FROM sale_offers WHERE source = 'S03')::text AS tin`)).rows[0];
  console.log(`  bản chép: xếp hạng ${moc.xep.slice(0, 16)}, tin S03 mới nhất ${moc.tin.slice(0, 16)}`);
  for (const [i, [ten, kind, nen]] of [["thuê", "rent_lt", "30/12: 1.788 tin, 1.679 dòng, 93,9%"], ["bán", "sale", "30/12: 720 tin, 527 dòng, 73,2%"]].entries()) {
    const tin = (await c.query(`SELECT count(*)::int AS n FROM offer_price_rank h JOIN sale_offers o USING (offer_id) WHERE h.kind = $1 AND h.nhan IS NOT NULL AND o.source = 'S03'
      AND o.last_seen >= now() - interval '${NGAY_TOI_DA} days' AND h.duoi_trung_vi_pct BETWEEN $2 AND $3`, [kind, NGUONG_VAO_PCT, NGUONG_LOAI_PCT])).rows[0].n;
    const ds = (await c.query(deals.dealsNheSql({ dacDiem: true }), [kind, NGUONG_VAO_PCT, null, null, null, null, null, null, null])).rows;
    const s03 = new Set((await c.query(`SELECT offer_id FROM sale_offers WHERE source = 'S03' AND offer_id = ANY($1)`, [ds.map((r) => r.offer_id)])).rows.map((r) => r.offer_id));
    const dong = ds.filter((r) => s03.has(r.offer_id)), ti = (100 * dong.length) / tin;
    console.log(`  ${ten}: ${tin} tin S03 · ${dong.length} dòng · ${ti.toFixed(1)}% (${nen}) · ${dong.filter((r) => Number(r.so_tin) > 1).length} dòng nhiều tin`);
    if (!(ti >= nguong[2 * i] && ti <= nguong[2 * i + 1])) { console.log(`ĐỎ: ${ten} ${ti.toFixed(1)}% ngoài khoảng ${nguong[2 * i]}–${nguong[2 * i + 1]}%`); process.exitCode = 1; }
  }
} catch (e) { console.log(`ĐỎ: ${e.message}`); process.exitCode = 2; } finally { c.release(); await pool.end(); }
