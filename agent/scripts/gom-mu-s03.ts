// gom-mu-s03.ts — GT4 kiem-dinh-gop-trung: lượt thước gom tuần S03 (Haiku gom mù mẫu bản chữ, so với khoá gom).
//   node --env-file=../.env --import tsx scripts/gom-mu-s03.ts [--tuan 2026-W49] [--tran-tuan-usd 1] [--lap-tuan] [--thu] [--cau-hinh <tệp>]
// Mặc định tuần ISO vừa xong (giờ VN); tuần đã có dòng thì không gọi model (trừ --lap-tuan). --thu in mẫu và ước, không gọi, không
// ghi. Ghi: ai_calls, dq_check_results ('gt4-gom-mu'), review_queue (thẻ gom:). Thoát: 0 xong · 1 hỏng · 2 cờ sai · 3 trần tuần ·
// 6 đang có lượt khác · 7 không xét được trần chung.
import pg from "pg";
import { napCauHinh } from "../src/enrich/doc-gop-s03/cau-hinh.js";
import { chayTuan } from "../src/enrich/gom-mu-s03/luot.js";
import { dungVoiTran } from "../src/runtime/tran-chung.js";

const a = process.argv.slice(2);
const lay = (k: string) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
const tuan = lay("--tuan"), tran = lay("--tran-tuan-usd");
if ((tuan && !/^\d{4}-W\d{2}$/.test(tuan)) || (tran && !(Number(tran) > 0))) {
  console.error("gom-mu-s03: cờ sai — --tuan YYYY-Www, --tran-tuan-usd > 0");
  process.exit(2);
}
const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
await c.connect();
try {
  const r = await chayTuan({
    q: c, tuan, tranTuanUsd: tran ? Number(tran) : undefined, lapTuan: a.includes("--lap-tuan"), thu: a.includes("--thu"),
    cauHinh: napCauHinh(lay("--cau-hinh")).cauHinh,
  });
  for (const d of r.dong) (r.ma === 0 ? console.log : console.error)(d);
  process.exitCode = r.ma;
} catch (e) {
  const ma = dungVoiTran(e, "gom-mu-s03", 3);
  if (ma === null) throw e;
  process.exitCode = ma;
} finally {
  await c.end();
}
