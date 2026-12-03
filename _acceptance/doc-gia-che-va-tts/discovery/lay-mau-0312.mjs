// GT10: lấy bài để người đọc mẫu. Một SELECT trong giao dịch READ ONLY, hạn 60 giây; lọc phần còn lại bằng mã, không ghi DB.
// Ghi chữ bài (đã che SĐT) vào .acceptance-runs/ (gitignored, không commit); màn hình chỉ in số.
//   DATABASE_URL=<…> nice -n 19 node _acceptance/doc-gia-che-va-tts/discovery/lay-mau-0312.mjs
import pg from "../../../pipeline/node_modules/pg/lib/index.js";
import { mkdirSync, writeFileSync } from "node:fs";
import { gatSo, docBaiS03, nhanBaiS03, coDauHieuBds, LUAT_PL44 } from "../../../pipeline/transform-zalo.mjs";
import { cheTran, cheHet, tts } from "./do-lai-0312.mjs";
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
await c.query("BEGIN READ ONLY");
await c.query("SET LOCAL statement_timeout = '60s'");
const { rows } = await c.query(String.raw`SELECT DISTINCT ON (md5(text)) post_id, text FROM stg_zalo_posts WHERE text ~* '(\d[.,]\d{0,2}[x*])|(tts\s*[:：])' ORDER BY md5(text), post_id`);
await c.query("ROLLBACK");
await c.end();
const ra = [];
for (const r of rows) {
  const { pr, chu } = docBaiS03(r.text);
  if (pr.priceVnd != null || pr.pricePerm2Vnd != null || nhanBaiS03(chu) || !coDauHieuBds(chu, LUAT_PL44)) continue;
  const so = gatSo(chu);
  for (const [phan, f] of [["a1", cheTran], ["a2", cheHet], ["b", tts]]) {
    const v = f(so);
    if (v != null) ra.push({ phan, gia_may_ty: v / 1e9, loai_chu: pr.kind, chu: chu.replace(/\+?\d(?:[\s.\-]?\d){8,11}/g, "[SĐT]") });
  }
}
mkdirSync(".acceptance-runs/doc-gia-che-va-tts", { recursive: true });
writeFileSync(".acceptance-runs/doc-gia-che-va-tts/mau.json", JSON.stringify(ra, null, 1));
console.log(JSON.stringify({ bai_loc_so_bo: rows.length, mau: Object.fromEntries(["a1", "a2", "b"].map((p) => [p, ra.filter((x) => x.phan === p).length])) }));
