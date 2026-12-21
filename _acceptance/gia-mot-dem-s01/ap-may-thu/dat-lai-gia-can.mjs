// dat-lai-gia-can.mjs — HT76: đặt lại MỘT LẦN giá căn S01 đang sống từ bản thu cuối, bằng chính hàm giá của transform
// (pipeline/lib/s01-gia.mjs). Chỉ ghi `listing_records.price_listed` của căn đã có trong view `listings`: không tạo căn, không đổi
// cột khác. Chạy ba transform thay cho bước này thì tạo thêm căn TP.HCM có bản thu mà chưa từng qua transform (đo 22/12: 34 căn) —
// ngoài phạm vi của hàng.
// Bản thu cuối của căn: hanoi thắng hcmc thắng vn, mới nhất trong tiền tố (cùng luật với do-gia-mot-dem.mjs --kiem-sau).
// Căn có số tiền mà không đọc được nhãn, hay căn đang có giá bị làm trống → in CẢNH BÁO, lùi, thoát 1, không ghi gì.
//   DATABASE_URL=postgres://… node _acceptance/gia-mot-dem-s01/ap-may-thu/dat-lai-gia-can.mjs [--thu]
import { createRequire } from "node:module";
import { giaMotDem, tongHopGia } from "../../../pipeline/lib/s01-gia.mjs";

const pg = createRequire(new URL("../../../pipeline/package.json", import.meta.url))("pg");
const url = process.env.DATABASE_URL;
if (!url) { console.error("thiếu DATABASE_URL"); process.exit(2); }
const thu = process.argv.includes("--thu");

const c = new pg.Client({ connectionString: url });
await c.connect();
let ma = 0;
try {
  await c.query("BEGIN");
  const { rows } = await c.query(`
    SELECT DISTINCT ON (s.listing_id) 'abnb_' || s.listing_id AS id, split_part(s.snapshot_id, '__', 1) AS tp, s.payload,
           l.price_listed::float8 AS gia_cu
      FROM stg_abnb_listings s JOIN listings l ON l.id = 'abnb_' || s.listing_id
     WHERE split_part(s.snapshot_id, '__', 1) IN ('hanoi', 'hcmc', 'vn')
     ORDER BY s.listing_id, CASE split_part(s.snapshot_id, '__', 1) WHEN 'hanoi' THEN 1 WHEN 'hcmc' THEN 2 ELSE 3 END, s.snapshot_id DESC`);
  const dong = [];
  const ids = [], gia = [];
  let khongPdp = 0;
  for (const r of rows) {
    if (!r.payload?.pdpSections) { khongPdp++; continue; } // transform cũng bỏ qua bản thu không có chi tiết trang
    const kq = giaMotDem(r.payload);
    dong.push({ id: r.id, kq, giaCu: r.gia_cu });
    ids.push(r.id);
    gia.push(kq.gia);
  }
  const bao = tongHopGia(dong);
  console.log(`${bao.dong} · bản thu không có chi tiết trang ${khongPdp}`);
  if (bao.canhBao.length) {
    for (const x of bao.canhBao) console.error(x);
    console.error("DỪNG: có CẢNH BÁO — không ghi gì, báo trước khi áp");
    ma = 1;
    await c.query("ROLLBACK");
  } else {
    const { rowCount } = await c.query(
      `UPDATE listing_records l SET price_listed = v.gia
         FROM unnest($1::text[], $2::numeric[]) AS v(id, gia)
        WHERE l.id = v.id AND l.price_listed IS DISTINCT FROM v.gia`,
      [ids, gia],
    );
    console.log(`giá căn: ${rowCount} căn đổi giá trên ${ids.length} căn S01 đang sống${thu ? " (chạy thử, lùi)" : ""}`);
    await c.query(thu ? "ROLLBACK" : "COMMIT");
  }
} catch (e) {
  await c.query("ROLLBACK").catch(() => {});
  throw e;
} finally {
  await c.end();
}
process.exitCode = ma;
