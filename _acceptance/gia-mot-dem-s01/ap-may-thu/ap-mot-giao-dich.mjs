// ap-mot-giao-dich.mjs — HT76: áp trọn trong MỘT giao dịch: giá căn S01 → giá đêm (dat-lai-gia-dem.sql) → 300, 400, 410 → so ADR,
// RevPAR ba thị trường với mục 2 của ap.md → COMMIT. Bước nào lỗi hay số lệch thì lùi hết, thoát 1.
// 300, 400, 410 dùng TRUNCATE: lượt đẩy cloud chụp DB ngay trước COMMIT rồi đọc ba bảng chỉ số sau đó sẽ thấy bảng RỖNG. Lớp chặn ca ấy
// là chốt tụt của sync-cloud (shrinkVerdict), không phải lần chụp — đừng nới chốt ấy vì tin rằng lượt đẩy luôn thấy số trọn.
// Giá căn lấy từ bản thu cuối bằng chính hàm giá của transform (pipeline/lib/s01-gia.mjs). Chỉ ghi `listing_records.price_listed`
// của căn đã có trong view `listings`: không tạo căn, không đổi cột khác. Chạy ba transform thay cho bước này thì tạo thêm căn TP.HCM có bản thu mà chưa từng qua transform (đo 22/12: 34 căn) —
// ngoài phạm vi của hàng.
// Bản thu cuối của căn: hanoi thắng hcmc thắng vn, mới nhất trong tiền tố (cùng luật với do-gia-mot-dem.mjs --kiem-sau).
// Căn có số tiền mà không đọc được nhãn, hay căn đang có giá bị làm trống → in CẢNH BÁO, lùi, thoát 1, không ghi gì.
//   DATABASE_URL=postgres://… node _acceptance/gia-mot-dem-s01/ap-may-thu/ap-mot-giao-dich.mjs [--thu] [--so-ap <ap.md khác, chỉ để thử chiều lệch số>]
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { giaMotDem, tongHopGia } from "../../../pipeline/lib/s01-gia.mjs";
import { soChayThu, THI_TRUONG } from "./so-ap.mjs";

const pg = createRequire(new URL("../../../pipeline/package.json", import.meta.url))("pg");
const url = process.env.DATABASE_URL;
if (!url) { console.error("thiếu DATABASE_URL"); process.exit(2); }
const thu = process.argv.includes("--thu");
const iAp = process.argv.indexOf("--so-ap");

const tep = (x) => fileURLToPath(new URL(x, import.meta.url));
/** Các tệp SQL chạy sau bước giá căn, đúng thứ tự. 410 tự mở/đóng giao dịch: bỏ hai dòng ấy để cả lượt nằm trong giao dịch này. */
const CAC_TEP = ["./dat-lai-gia-dem.sql", ...["300_metrics", "400_breakdowns", "410_listing_stats"].map((f) => `../../../pipeline/sql/${f}.sql`)];
const docSql = (x) => readFileSync(tep(x), "utf8").replace(/^(BEGIN|COMMIT);[ \t]*$/gm, "");
const CAU = CAC_TEP.map((f) => [f.split("/").pop(), docSql(f)]);
// tệp SQL tự đóng giao dịch thì số dở được ghi trước khi kịp lùi: từ chối trước khi chạm DB
for (const [ten, sql] of CAU) {
  if (/^\s*(BEGIN|COMMIT|ROLLBACK|START\s+TRANSACTION)\b[^;\n]*;/im.test(sql)) { console.error(`DỪNG: ${ten} tự mở hay đóng giao dịch — không ghi gì`); process.exit(2); }
}
const maGiaoDich = async () => (await c.query("SELECT pg_current_xact_id_if_assigned()::text AS x")).rows[0].x;

const c = new pg.Client({ connectionString: url });
await c.connect();
let ma = 0;
try {
  await c.query("BEGIN");
  // lượt đẩy cloud đang đọc ba bảng chỉ số thì TRUNCATE phải chờ; quá hai phút thì lùi, chạy lại sau
  await c.query("SET LOCAL lock_timeout = '120s'");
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
    const x0 = await maGiaoDich();
    let khoaTu = 0; // 300 mở đầu bằng TRUNCATE: từ đây tới khi đóng giao dịch, mọi câu đọc ba bảng chỉ số phải chờ
    for (const [ten, sql] of CAU) {
      if (!khoaTu && ten.startsWith("300_metrics")) khoaTu = performance.now();
      await c.query(sql);
      console.log(`xong ${ten}`);
    }
    if (rowCount > 0 && (await maGiaoDich()) !== x0) throw new Error("giao dịch bị đóng giữa chừng — có tệp SQL tự COMMIT");
    const mong = soChayThu(iAp > 0 ? process.argv[iAp + 1] : tep("./ap.md"));
    const { rows: hien } = await c.query(
      `SELECT area_id, round(sum(revenue) / NULLIF(sum(booked_nights), 0))::float8 adr,
              round(sum(revenue) / NULLIF(sum(booked_nights) + sum(available_nights), 0))::float8 revpar
         FROM market_metrics WHERE area_id = ANY($1) GROUP BY 1`, [THI_TRUONG]);
    const lech = THI_TRUONG.flatMap((tt) => ["adr", "revpar"].map((k) => [tt, k, hien.find((r) => r.area_id === tt)?.[k], mong[k][tt]]))
      .filter(([, , co, can]) => co !== can);
    if (lech.length) {
      for (const [tt, k, co, can] of lech) console.error(`LECH SO CHAY THU: ${k} ${tt} = ${co}, ap.md mục 2 ghi ${can}`);
      console.error("DỪNG: số khác lượt chạy thử — đã lùi hết, không ghi gì");
      ma = 1;
    }
    await c.query(thu || ma ? "ROLLBACK" : "COMMIT");
    console.log(`giữ khoá bảng chỉ số ${((performance.now() - khoaTu) / 1000).toFixed(1)} giây`);
    if (!ma) console.log(thu ? "CHẠY THỬ XONG: đã lùi, không ghi gì" : "ĐÃ ÁP TRỌN: giá căn, giá đêm và ba bảng chỉ số ghi cùng một lúc");
  }
} catch (e) {
  await c.query("ROLLBACK").catch(() => {});
  throw e;
} finally {
  await c.end();
}
process.exitCode = ma;
