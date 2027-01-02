#!/usr/bin/env node
// do-luat-danh-ba.mjs — LC3: đếm tám luật cấu trúc danh bạ (L1–L8) một lần mỗi ngày, mỗi luật một dòng `luat-danh-ba:L<n>` trong dq_check_results.
//
//   node pipeline/do-luat-danh-ba.mjs            như chuỗi đo gọi (pipeline/do-lam-giau.mjs): chỉ đo khi đã qua 06:00 giờ VN và hôm nay chưa đủ tám dòng
//   node pipeline/do-luat-danh-ba.mjs --thu      đếm và in tám dòng sẽ ghi, mỗi luật một dòng JSON; KHÔNG ghi gì
//   node pipeline/do-luat-danh-ba.mjs --ghi-lai  đếm ngay và thay tám dòng của hôm nay
//
// Đếm trong một giao dịch chỉ đọc; ghi trong giao dịch riêng: xoá tám dòng của ngày ấy rồi chèn. Luật không đếm được vẫn có dòng, kèm lý do. Không ghi được
// dòng nào (DB hỏng, sổ nguồn rỗng, dòng còn tên nguồn thật, mã nguồn hay số điện thoại) thì thử lại sau ít nhất một giờ, tối đa ba lần một ngày, lần đầu in một dòng «JOB WARN [luat-danh-ba]».
// Lần thử đếm ở pipeline/logs/luat-danh-ba.json, ghi TRƯỚC khi đo nên lần bị giết vẫn được đếm; không ghi được tệp thì không đo.
// LC3_NOW (đồng hồ giả) chỉ dành cho phép thử, chỉ nhận khi DB là DB thử.
// Thoát 0 đã ghi hay chưa tới lượt · 1 hỏng · 2 tham số sai · 3 lượt hằng ngày hỏng và đã tự báo (bên gọi không báo lần nữa). Cách đếm: pipeline/lib/luat-danh-ba.mjs. Hồ sơ: _acceptance/kiem-luat-cau-truc-hang-dem/.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import pg from "pg";
import { lyDoTuChoi, tenDbThu } from "./lib/db-thu-chot.mjs";
import { chanLo, ngayVn } from "./lib/do-hang-ngay.mjs";
import { LUAT, demLuat, docDong, dungDong } from "./lib/luat-danh-ba.mjs";
import { docSourceNameEntries } from "./lib/source-name-entries.mjs";

const TEP_LAN = path.join(path.dirname(fileURLToPath(import.meta.url)), "logs/luat-danh-ba.json");
const GIO_MOC = "06:00";
const MA_DA_BAO = 3;
const TRAN_LAN = 3, CACH_MS = 60 * 60e3;
/** Bên gọi dừng lệnh này sau 120 giây: đếm tối đa 90 giây kể từ lúc mở lệnh, phần còn lại để ghi, mỗi câu ghi tối đa 5 giây. */
const HET_LUC_DEM = Date.now() + 90e3;
const URL_DB = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
const LA_DB_THU = lyDoTuChoi(URL_DB) === null;

class SaiThamSo extends Error {}
const ma = (e) => (e?.code ? ` (${e.code})` : "");
const noi = (chu) => console.log(`luat-danh-ba: ${chu}`);

function docThamSo() {
  let v;
  try {
    ({ values: v } = parseArgs({ options: { thu: { type: "boolean", default: false }, "ghi-lai": { type: "boolean", default: false } } }));
  } catch { throw new SaiThamSo("tham số không hợp lệ, xem đầu tệp lệnh"); }
  if (v.thu && v["ghi-lai"]) throw new SaiThamSo("--thu và --ghi-lai không đi cùng nhau");
  if (process.env.LC3_NOW !== undefined && !LA_DB_THU) throw new SaiThamSo("LC3_NOW chỉ nhận khi DB là DB thử");
  const now = process.env.LC3_NOW !== undefined ? Date.parse(process.env.LC3_NOW) : Date.now();
  if (Number.isNaN(now)) throw new SaiThamSo("LC3_NOW không phải giờ ISO");
  return { thu: v.thu, ghiLai: v["ghi-lai"], now };
}

/** Mở phiên, chạy `viec`, đóng. Chờ khoá tối đa 10 giây: bảng đang bị giữ thì thôi, không giữ chuỗi gửi cloud. */
async function voiDb(viec) {
  const c = new pg.Client({ connectionString: URL_DB, connectionTimeoutMillis: 10e3 });
  c.on("error", () => {}); // đứt giữa chừng: câu đang chạy đã ném
  try {
    await c.connect();
    await c.query("SET lock_timeout = '10s'; SET statement_timeout = '15s'");
  } catch (e) { await c.end().catch(() => {}); throw new Error(`không nối được DB${ma(e)}`); }
  try { return await viec(c); } catch (e) { throw e.code ? new Error(`lỗi DB${ma(e)}`) : e; } finally { await c.end().catch(() => {}); }
}

/** Khoá tin, khoá danh bạ hay dãy số giống SĐT: tên vật không được mang thứ nào. */
const RE_MA_HAY_SO = /(?<![\p{L}\d])(?:S\d\d:|(?:bld|unt)_[0-9a-z]{6})|(?<!\d)(?:\+?84|0)\d{9}(?!\d)/iu;
/** Tám dòng của ngày, đã soát tên nguồn, mã và SĐT. Sổ nguồn rỗng thì không soát được: dừng. */
async function dongCuaNgay(c, dem, ngay) {
  const ten = await docSourceNameEntries(c);
  if (!ten.length) throw new Error("sổ nguồn không có tên nào để soát");
  const cu = await docDong(c);
  const dong = dungDong(dem, cu, ngay);
  const cam = ten.map((e) => ({ nhan: "TEN NGUON", chuoi: e.realName, wholeOnly: e.wholeOnly }));
  try { for (const d of dong) chanLo(d.detail, cam); } catch { throw new Error("dòng sắp ghi còn tên nguồn thật"); }
  if (dong.some((d) => d.detail.vi_du.some((v) => RE_MA_HAY_SO.test(v.ten)))) throw new Error("dòng sắp ghi còn mã của nguồn hay dãy số giống số điện thoại");
  return { dong, cuaNgay: cu.filter((d) => d.ngay === ngay) };
}
const du = (dong) => new Set(dong.map((d) => d.ma)).size === LUAT.length;

/** Đếm rồi ghi. `chiKhiThieu`: lượt khác vừa ghi đủ tám dòng của ngày thì thôi, trả null. */
const doVaGhi = (now, chiKhiThieu) => voiDb(async (c) => {
  const ngay = ngayVn(now);
  const dem = await demLuat(c, { hetLuc: HET_LUC_DEM });
  await c.query("BEGIN");
  try {
    await c.query("SET LOCAL lock_timeout = '5s'; SET LOCAL statement_timeout = '5s'");
    await c.query("SELECT pg_advisory_xact_lock(hashtext('luat-danh-ba'))");
    const { dong, cuaNgay } = await dongCuaNgay(c, dem, ngay);
    if (chiKhiThieu && du(cuaNgay)) { await c.query("ROLLBACK"); return null; }
    await c.query("DELETE FROM dq_check_results WHERE id = ANY ($1::int[])", [cuaNgay.map((d) => d.id)]);
    for (const d of dong) {
      await c.query("INSERT INTO dq_check_results (checked_at, check_name, entity, status, detail) VALUES ($1, $2, $3, $4, $5)",
        [new Date(now).toISOString(), d.check_name, d.entity, d.status, JSON.stringify(d.detail)]);
    }
    await c.query("COMMIT");
    return dong;
  } catch (e) { await c.query("ROLLBACK").catch(() => {}); throw e; }
});

// ---------- một lần mỗi ngày ----------

const docLan = () => { try { const j = JSON.parse(readFileSync(TEP_LAN, "utf8")); return j !== null && typeof j === "object" && !Array.isArray(j) ? j : {}; } catch { return {}; } };
/** Lần thử của DB này hôm nay. Khoá theo tên DB để lượt trên DB thử không ăn lượt của máy thu. */
function lanHomNay(ngay) {
  const x = docLan()[tenDbThu(URL_DB)];
  return x?.ngay === ngay && Number.isInteger(x.lan) ? x : { ngay, lan: 0, luc: null, bao: false };
}
function ghiLan(x) {
  const moi = Object.fromEntries(Object.entries(docLan()).filter(([, v]) => Date.parse(v?.ngay) >= Date.parse(x.ngay) - 7 * 864e5));
  moi[tenDbThu(URL_DB)] = x;
  mkdirSync(path.dirname(TEP_LAN), { recursive: true });
  writeFileSync(`${TEP_LAN}.${process.pid}`, JSON.stringify(moi));
  renameSync(`${TEP_LAN}.${process.pid}`, TEP_LAN);
}

async function hangNgay(now) {
  if (LA_DB_THU && process.env.LC3_NOW === undefined) return noi("bỏ qua, DB thử không đặt LC3_NOW");
  const ngay = ngayVn(now);
  if (now < Date.parse(`${ngay}T${GIO_MOC}:00+07:00`)) return noi(`chưa tới ${GIO_MOC}, bỏ qua`);
  const lan = lanHomNay(ngay);
  if (lan.lan >= TRAN_LAN) return noi(`hôm nay đã hỏng ${TRAN_LAN} lần, thôi tới mai`);
  if (lan.lan > 0 && now - Date.parse(lan.luc) < CACH_MS) return noi("vừa hỏng chưa đầy một giờ, chờ lượt sau");
  try {
    if (du((await voiDb(docDong)).filter((d) => d.ngay === ngay))) return noi(`ngày ${ngay} đã có đủ dòng, bỏ qua`);
  } catch { /* chưa biết hôm nay đo chưa: đi tiếp, lần đo dưới đây gặp cùng lỗi và được đếm */ }

  const nay = { ngay, lan: lan.lan + 1, luc: new Date(now).toISOString(), bao: lan.bao };
  try { ghiLan(nay); } catch (e) { process.exitCode = MA_DA_BAO; return console.error(`JOB WARN [luat-danh-ba] không ghi được tệp đếm lần thử${ma(e)}, không đo`); }
  try {
    const dong = await doVaGhi(now, true);
    try { ghiLan({ ...nay, lan: 0 }); } catch { /* đủ dòng rồi: lượt sau tự bỏ qua */ }
    noi(dong ? tomTat(dong) : `ngày ${ngay} vừa có lượt khác ghi đủ dòng, bỏ qua`);
  } catch (e) {
    process.exitCode = MA_DA_BAO;
    if (nay.bao) return noi(`lần ${nay.lan}/${TRAN_LAN} hỏng: ${e.message}`);
    console.error(`JOB WARN [luat-danh-ba] ${e.message}; thử lại sau một giờ, tối đa ${TRAN_LAN} lần một ngày`);
    try { ghiLan({ ...nay, bao: true }); } catch { /* lần ghi trước đã đếm lượt này */ }
  }
}
const tomTat = (dong) => `ngày ${dong[0].detail.ngay}, ${dong.map((d) => `${d.check_name.split(":")[1]} ${d.detail.so ?? `không đo được: ${d.detail.ly_do}`}${d.detail.moi ? ` (${d.detail.moi} mới)` : ""}`).join(" · ")}`;

try {
  const ts = docThamSo();
  if (ts.thu) {
    const dong = await voiDb(async (c) => {
      await c.query("SET default_transaction_read_only = on");
      return (await dongCuaNgay(c, await demLuat(c, { hetLuc: HET_LUC_DEM }), ngayVn(ts.now))).dong;
    });
    for (const d of dong) console.log(JSON.stringify(d));
  } else if (ts.ghiLai) noi(tomTat(await doVaGhi(ts.now, false)));
  else await hangNgay(ts.now);
} catch (e) {
  process.exitCode = e instanceof SaiThamSo ? 2 : 1;
  console.error(`luat-danh-ba: ${e.code ? `lỗi ngoài dự kiến${ma(e)}` : e.message}`);
}
