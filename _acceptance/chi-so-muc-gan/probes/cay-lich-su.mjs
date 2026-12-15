// cay-lich-su.mjs — bước 5 của E11: CHỈ trên DB thử oneinvest_* của bản chạy ui-check. Cấy bảy dòng do1-muc-gan D−7…D−1 cho ô S06 có
// nhiều tin nhất ở loại căn hộ với tỉ lệ cộng dồn mức dự án cao hơn hôm nay 10 điểm, rồi chạy bước mức gắn và ghi dòng hôm nay; in ô ấy.
import pg from "../../../pipeline/node_modules/pg/lib/index.js";
import { luiNgay, mucGan, congDon } from "../../../pipeline/lib/muc-gan.mjs";
import { ngayVn } from "../../../pipeline/lib/do-hang-ngay.mjs";

const URL_ = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_[a-z0-9_]+$/.test(URL_)) { console.error("cay-lich-su: chỉ chạy trên DB thử oneinvest_<việc>"); process.exit(2); }
const c = new pg.Client({ connectionString: URL_ });
await c.connect();
try {
  const D = ngayVn(Date.now());
  const nay = await mucGan(c, D);
  const o = nay.detail.o.filter((x) => x.nguon === "S06" && x.loai === "apartment" && x.tong >= 30).sort((a, b) => b.tong - a.tong)[0];
  if (!o) { console.error("cay-lich-su: không có ô S06 căn hộ từ 30 tin"); process.exit(1); }
  const p = Math.min(100, Math.round(congDon(o)[4] + 10));
  await c.query("BEGIN");
  await c.query("DELETE FROM dq_check_results WHERE check_name = 'do1-muc-gan'");
  for (let k = 1; k <= 7; k++) {
    const ngay = luiNgay(D, k);
    await c.query("INSERT INTO dq_check_results (check_name, entity, status, detail) VALUES ('do1-muc-gan', 'tat-ca', 'pass', $1)",
      [JSON.stringify({ ngay, o: [{ ...o, tong: 100, n: [0, 0, 0, 0, p, 100 - p, 0, 0] }], gop: [] })]);
  }
  const r = await mucGan(c, D);
  await c.query("INSERT INTO dq_check_results (check_name, entity, status, detail) VALUES ($1, $2, $3, $4)",
    [r.check_name, r.entity, r.status, JSON.stringify(r.detail)]);
  await c.query("COMMIT");
  console.log(JSON.stringify({ o: { nguon: o.nguon, vung: o.vung, loai: o.loai }, canh_bao: r.detail.canh_bao.filter((x) => x.vung === o.vung) }));
} finally { await c.end(); }
