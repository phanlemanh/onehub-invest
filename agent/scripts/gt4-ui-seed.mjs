// gt4-ui-seed.mjs — GT4 kiem-dinh-gop-trung E11, E13: dựng số cho lượt chấm giao diện trên cụm DB dùng một lần
// (db/db-thu.sh oneinvest_suite_gt4_ui --chay-trong …). Ghi ba tuần dòng `gt4-gom-mu` theo khuôn của
// agent/src/enrich/gom-mu-s03/ghi.ts và năm thẻ `gom:` (hai đã quyết: một «cùng căn», một «khác căn»). Từ chối DB chung.
import pg from "pg";

const url = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+(\?|$)/.test(url)) {
  console.error("gt4-ui-seed: chỉ chạy trên DB thử oneinvest_suite_* (db-thu --chay-trong)");
  process.exit(2);
}
const c = new pg.Client({ connectionString: url });
await c.connect();
const TUAN = [["2026-W47", 6, 30, 3, 25], ["2026-W48", 5, 28, 2, 27], ["2026-W49", 4, 31, 1, 29]];
const dt = (tuan, k, n) => ({ tuan, k, n, ti_le: k / n, thap: Math.max(0, k / n - 0.1), cao: Math.min(1, k / n + 0.15), model: "anthropic:claude-haiku-5-5", so_loi: 12, usd: 0.012 });
const ban = (chu, offer) => ({ chu, so_lan: 5, dau: "2026-11-30T03:00:00.000Z", cuoi: "2026-12-02T03:00:00.000Z", offer_id: offer });
try {
  await c.query("BEGIN");
  for (const [tuan, gk, gn, tk, tn] of TUAN) {
    await c.query(`INSERT INTO dq_check_results (check_name, entity, status, detail) VALUES ('gt4-gom-mu', 'gop-nham', 'pass', $1)`, [JSON.stringify(dt(tuan, gk, gn))]);
    await c.query(`INSERT INTO dq_check_results (check_name, entity, status, detail) VALUES ('gt4-gom-mu', 'tach-nham', 'pass', $1)`, [JSON.stringify(dt(tuan, tk, tn))]);
  }
  const the = [
    ["gom:2026-W49:zalo-s1|zalo-s2", "luat-gop-model-tach", "căn S1.03 2pn 64m² 10tr full đồ [SĐT]", "căn BE1 2pn 64m² 10tr nhà trống", "approved"],
    ["gom:2026-W49:zalo-s3|zalo-s4", "model-gop-luat-tach", "PR5xx04 2n+1 73,7m² giá 4,6xx tỷ", "PR5xx04 2n+1 73,7m² giá 4,4xx tỷ", "rejected"],
    ["gom:2026-W49:zalo-s5|zalo-s6", "luat-gop-model-tach", "studio pavilion 6tr ở ngay", "studio s2.09 6tr ở ngay", "pending"],
    ["gom:2026-W49:zalo-s7|zalo-s8", "model-gop-luat-tach", "GH2 2pn 62m² 3,85 tỷ", "GH 2pn 3,85 tỷ", "pending"],
    ["gom:2026-W49:zalo-s9|zalo-s10", "luat-gop-model-tach", "S203 1pn 8tr", "S606 1pn 8tr", "pending"],
  ];
  for (const [id, phia, a, b, st] of the) {
    const ev = { tuan: "2026-W49", phia, a: ban(a, "offer_gt4_ui_a"), b: ban(b, "offer_gt4_ui_b") };
    await c.query(`INSERT INTO review_queue (item_type, item_id, title, evidence, status, decided_at, decision_note)
                   VALUES ('data_quality', $1, $2, $3, $4, CASE WHEN $4 = 'pending' THEN NULL ELSE now() END, CASE WHEN $4 = 'pending' THEN NULL ELSE 'seed gt4' END)`,
      [id, phia === "luat-gop-model-tach" ? "Gom tin S03: luật gộp, model tách" : "Gom tin S03: model gộp, luật tách", JSON.stringify(ev), st]);
  }
  await c.query("COMMIT");
  console.log("gt4-ui-seed: 3 tuần gt4-gom-mu, 5 thẻ gom: (2 đã quyết)");
} catch (e) {
  await c.query("ROLLBACK").catch(() => {});
  throw e;
} finally {
  await c.end();
}
