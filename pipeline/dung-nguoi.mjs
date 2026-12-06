// dung-nguoi.mjs — DB2b: dựng danh bạ Người + vai người đăng một lượt (vận hành tay; chạy đêm đi qua refresh-bait-gap.mjs).
// Mặc định COMMIT; `--thu` chạy trong giao dịch rồi ROLLBACK (xem số, không ghi).
// HD13: `--tach <party_key> --ly-do «…»` tách một lần gộp theo SĐT (người về split, sự kiện tach, dựng lại cùng giao dịch).
// Công tắc gộp (mặc định tắt): `--cong-tac-gop bat|tat --ly-do «…»` ghi một dòng ops_audit `danh-ba:gop-sdt`, không dựng.
// NG0: `--nguon S06[,S03]` đi cùng `--cong-tac-gop` → dòng công tắc chỉ áp cho các nguồn ấy (vắng → mọi nguồn, như HD13).
// NG0: `--lui-gop-nguon S06 --ly-do «…»` lùi hàng loạt: ghi công tắc tắt S06 rồi tách mọi người còn merged mà sự kiện gộp mang lý do
// `sdt-mot-mot S06`, dựng lại một lần, in số đã tách.
// NG0 (PB23 soát 04/12): `--dung` đi cùng `--cong-tac-gop` → ghi công tắc rồi dựng trong CÙNG giao dịch. Với `--thu` cả hai
// ROLLBACK (xem số gộp mà công tắc vẫn tắt); không `--thu` thì bật và gộp cùng COMMIT — dừng giữa chừng thì công tắc không đổi.
// Thoát: 0 xong · 1 lỗi (kể cả khoá không có, người không ở merged) · 2 sai cờ (trước khi mở kết nối DB).
import pg from "pg";

import { NGUON_GOP, dungNguoi, ghiCongTac, luiGopNguon, tachNguoi } from "./lib/danh-ba-nguoi.mjs";

const DB_URL = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
const argv = process.argv.slice(2);
const thu = argv.includes("--thu");
const sauCo = (co) => (argv.includes(co) ? argv[argv.indexOf(co) + 1] ?? null : null);
const tach = sauCo("--tach");
const lyDo = sauCo("--ly-do");
const congTac = sauCo("--cong-tac-gop");
const nguonCo = sauCo("--nguon");
const luiNguon = sauCo("--lui-gop-nguon");
const dungCung = argv.includes("--dung");
const coLyDo = lyDo && lyDo.trim() && !lyDo.startsWith("--");

const sai = (loi) => {
  console.error(`dung-nguoi: ${loi}`);
  process.exit(2);
};
const maHopLe = (s) => NGUON_GOP.includes(s);
if (argv.includes("--cong-tac-gop")) {
  if (argv.includes("--tach")) sai("--cong-tac-gop không đi cùng --tach");
  if (argv.includes("--lui-gop-nguon")) sai("--cong-tac-gop không đi cùng --lui-gop-nguon");
  if (congTac !== "bat" && congTac !== "tat") sai("--cong-tac-gop chỉ nhận bat | tat");
  if (!coLyDo) sai("--cong-tac-gop cần --ly-do «…» (lý do ghi vào ops_audit)");
}
let nguon;
if (dungCung && !argv.includes("--cong-tac-gop")) sai("--dung chỉ đi cùng --cong-tac-gop");
if (argv.includes("--nguon")) {
  if (!argv.includes("--cong-tac-gop")) sai("--nguon chỉ đi cùng --cong-tac-gop");
  nguon = (nguonCo ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!nguon.length || nguon.some((s) => !maHopLe(s))) sai(`--nguon nhận mã cách nhau dấu phẩy trong ${NGUON_GOP.join(", ")}`);
}
if (argv.includes("--lui-gop-nguon")) {
  if (argv.includes("--tach")) sai("--lui-gop-nguon không đi cùng --tach");
  if (!luiNguon || !maHopLe(luiNguon)) sai(`--lui-gop-nguon nhận đúng một mã trong ${NGUON_GOP.join(", ")}`);
  if (!coLyDo) sai("--lui-gop-nguon cần --ly-do «…» (lý do ghi vào ops_audit và sự kiện tach)");
}
if (argv.includes("--tach") && (!tach || !coLyDo)) sai("--tach <party_key> cần --ly-do «…» (lý do tách ghi vào registry_events)");

const c = new pg.Client({ connectionString: DB_URL });
await c.connect();
try {
  await c.query("BEGIN");
  const kq = congTac
    ? await ghiCongTac(c, { bat: congTac === "bat", lyDo, nguon })
    : luiNguon ? await luiGopNguon(c, luiNguon, { lyDo })
      : tach ? await tachNguoi(c, tach, { lyDo }) : await dungNguoi(c);
  console.log(JSON.stringify(kq));
  if (congTac && dungCung) console.log(JSON.stringify(await dungNguoi(c))); // cùng giao dịch: dựng thấy dòng công tắc vừa ghi
  if (luiNguon) console.log(`lùi gộp ${luiNguon}: đã tách ${kq.tach} người`);
  await c.query(thu ? "ROLLBACK" : "COMMIT");
  console.log(thu ? "--thu: ROLLBACK, không ghi" : "COMMIT");
} catch (e) {
  await c.query("ROLLBACK").catch(() => {});
  console.error(e.code === "KHONG_CO" || e.code === "SAI_TRANG_THAI" || e.code === "SAI_NGUON" ? e.message : e);
  process.exitCode = 1;
} finally {
  await c.end();
}
