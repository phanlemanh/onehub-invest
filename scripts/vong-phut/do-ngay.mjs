#!/usr/bin/env node
// do-ngay.mjs — BT37 biểu đồ vòng phút: đo số phút «đăng → chữ hiện» của tin S03 theo ngày đăng, lưu mỗi ngày một dòng vào dq_check_results.
//
//   node scripts/vong-phut/do-ngay.mjs                    như chuỗi 15 phút gọi (pipeline/do-lam-giau.mjs): một lần mỗi ngày, từ 05:00 giờ VN
//   node scripts/vong-phut/do-ngay.mjs --dung-lai <1..28>  chạy tay một lần khi áp: điền các ngày cũ chưa có dòng hay chưa chốt
//   … --thu                                               in các dòng sẽ ghi, mỗi ngày một dòng JSON; KHÔNG ghi gì
//
// CHƯA CÓ DÒNG NÀO thì bước hằng ngày đứng yên: lệnh dựng lại là công tắc bật. Tắt: xoá dòng của tên kiểm này, hoặc đặt tệp pipeline/logs/vong-phut.dung.
// Đo trong giao dịch chỉ đọc, ghi trong một giao dịch ngắn có khoá. Hỏng hay quá trần thì không ghi, không xoá dòng nào; thử lại sau ít nhất một giờ,
// tối đa ba lần một ngày, lần hỏng đầu in một dòng «JOB WARN [vong-phut]». Lần thử đếm ở pipeline/logs/vong-phut.json, ghi TRƯỚC khi đo.
// Chỉ dành cho phép thử, chỉ nhận khi DB là DB thử: VP_NOW (đồng hồ giả), VP_TRAN_MS (trần câu đo), VP_LOGS (thư mục của tệp đếm và tệp dừng).
// Thoát 0 đã ghi hay chưa tới lượt · 1 hỏng · 2 tham số sai. Hồ sơ: _acceptance/bieu-do-vong-phut/.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { CHE_DO, CONG_TAC } from "../../pipeline/lan-nhanh-s03.mjs";
import { lyDoTuChoi, tenDbThu } from "../../pipeline/lib/db-thu-chot.mjs";
import { cauDo, docHangSoVisible, docLuotSync, docTepRieng, tepLogMacDinh, tepNhatKyDay } from "../thuoc-dang-den-invest.mjs";
import { GIO_DO, NGAY_TRUNG_VI, SO_NGAY_DO, TEN_KIEM, cauNgay, congNgay, dauNgay, doiCongTac, gopDong, ngayVn } from "./dong.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const URL_DB = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
const LA_DB_THU = lyDoTuChoi(URL_DB) === null;
const thu = (ten) => (LA_DB_THU ? process.env[ten] : undefined);
const LOGS = thu("VP_LOGS") ?? path.join(REPO, "pipeline/logs");
const TEP_LAN = path.join(LOGS, "vong-phut.json"), TEP_DUNG = path.join(LOGS, "vong-phut.dung");
const TRAN_LAN = 3, CACH_MS = 60 * 60e3, TRAN_CHUNG_MS = 120e3;
const TRAN_CAU_MS = Number(thu("VP_TRAN_MS") ?? 90e3);

class SaiThamSo extends Error {}
const ma = (e) => (e?.code ? ` (${e.code})` : "");
const noi = (chu) => console.log(`vong-phut: ${chu}`);

function docThamSo() {
  let v;
  try {
    ({ values: v } = parseArgs({ options: { thu: { type: "boolean", default: false }, "dung-lai": { type: "string" } } }));
  } catch { throw new SaiThamSo("tham số không hợp lệ, xem đầu tệp lệnh"); }
  const soNgay = v["dung-lai"];
  if (soNgay !== undefined && !(/^\d{1,2}$/.test(soNgay) && Number(soNgay) >= 1 && Number(soNgay) <= SO_NGAY_DO)) throw new SaiThamSo(`--dung-lai cần số từ 1 tới ${SO_NGAY_DO}`);
  if (process.env.VP_NOW !== undefined && !LA_DB_THU) throw new SaiThamSo("VP_NOW chỉ nhận khi DB là DB thử");
  const now = process.env.VP_NOW === undefined ? Date.now() : Date.parse(process.env.VP_NOW);
  if (Number.isNaN(now)) throw new SaiThamSo("VP_NOW không phải giờ ISO");
  return { thu: v.thu, dungLai: soNgay === undefined ? null : Number(soNgay), now };
}

// ---------- DB ----------

async function voiDb(viec) {
  const { Client } = createRequire(path.join(REPO, "app/package.json"))("pg");
  const c = new Client({ connectionString: URL_DB, connectionTimeoutMillis: 10e3, application_name: "vong-phut" });
  c.on("error", () => {}); // đứt giữa chừng: câu đang chạy đã ném
  if (!["localhost", "127.0.0.1", "::1"].includes(c.host)) throw new Error("DATABASE_URL phải trỏ máy này");
  try { await c.connect(); } catch (e) { await c.end().catch(() => {}); throw new Error(`không nối được DB${ma(e)}`); }
  // Trần mặc định cho các câu đọc ngắn: bảng đang bị khoá thì bỏ lượt, không treo chuỗi đồng bộ. Câu đo và lượt ghi tự đặt trần riêng.
  try { await c.query("SET lock_timeout = '10s'; SET statement_timeout = '30s'"); return await viec(c); } finally { await c.end().catch(() => {}); }
}
async function giaoDich(c, mo, viec) {
  await c.query(mo);
  try { const ra = await viec(); await c.query("COMMIT"); return ra; } catch (e) { await c.query("ROLLBACK").catch(() => {}); throw e; }
}

/** Dòng đã lưu theo ngày; hai dòng một ngày thì dòng ghi sau thắng. Dòng hỏng coi như chưa có: lượt này thay nó. */
async function docCu(c) {
  const { rows } = await c.query("SELECT entity, detail FROM dq_check_results WHERE check_name = $1 ORDER BY checked_at, id", [TEN_KIEM]);
  const co = new Map();
  for (const { entity, detail } of rows) {
    let d = null;
    try { d = JSON.parse(detail); } catch { /* dòng hỏng */ }
    co.set(entity, d?.chu && typeof d.chot === "boolean" ? d : null);
  }
  return co;
}

/** Đo các ngày [tu, den]. Trả số thô của từng ngày; ngày không có tin nào thì vắng ở `ngay`. */
async function doSo(c, tu, den, now) {
  const tep = process.env.CLOUD_SYNC_LOG ?? tepLogMacDinh();
  if (!existsSync(tep)) throw new Error("không thấy nhật ký lượt đồng bộ");
  const luot = docLuotSync(readFileSync(tep, "utf8"));
  if (!luot.length) throw new Error("nhật ký lượt đồng bộ không có lượt nào đã xong");
  const { sql, params } = cauDo({ ngays: [tu, den], luot, rieng: docTepRieng(tepNhatKyDay(tep)), hangSo: docHangSoVisible(), sql: cauNgay(readFileSync(path.join(REPO, "pipeline/sql/460_thuoc-do-tre.sql"), "utf8")) });
  return giaoDich(c, "BEGIN READ ONLY", async () => {
    // Nhật ký dừng sớm hơn dữ liệu (đồng bộ đứng, hay cầm nhầm bản cũ) thì mọi tin sau đó đọc ra «muộn» và bị chốt luôn: bỏ lượt, đo bù sau.
    const het = luot.at(-1).xong.getTime(), { rows: [{ moi }] } = await c.query("SELECT max(posted_at) AS moi FROM stg_zalo_posts WHERE posted_at <= $1", [new Date(now)]);
    if (moi && moi.getTime() - het > 864e5) throw new Error(`nhật ký lượt đồng bộ dừng ở ${ngayVn(het)}, cũ hơn bài mới nhất quá một ngày`);
    await c.query(`SET LOCAL statement_timeout = ${TRAN_CAU_MS}`);
    const ngay = new Map((await c.query(sql, params)).rows.map((r) => [r.ngay, r]));
    const { rows: b } = await c.query(
      `SELECT to_char(posted_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD') AS ngay, count(*)::int AS n FROM stg_zalo_posts
        WHERE posted_at >= $1 AND posted_at < $2 GROUP BY 1`, [new Date(dauNgay(congNgay(tu, -NGAY_TRUNG_VI))), new Date(dauNgay(congNgay(den, 1)))]);
    const { rows: a } = await c.query("SELECT detail->>'che_do' AS che_do, at FROM ops_audit WHERE action = $1 ORDER BY id", [CONG_TAC]);
    // ngày mà nhật ký đồng bộ chưa phủ từ đầu ngày: giờ hiện sẽ rơi vào lượt đầu của nhật ký, sai thành «muộn»
    return { ngay, bai: new Map(b.map((r) => [r.ngay, r.n])), doi: doiCongTac(a, CONG_TAC, CHE_DO), tuNhatKy: luot[0].bat_dau.getTime() };
  });
}

/** Các ngày cần đo: từ `tu` tới hôm qua. */
const cacNgay = (tu, homNay) => { const ds = []; for (let d = tu; d < homNay; d = congNgay(d, 1)) ds.push(d); return ds; };

/** Dựng `detail` của các ngày `ds` từ số vừa đo và dòng đang có. */
function dung(ds, x, cu, { now, dungLai }) {
  return ds.filter((d) => dauNgay(d) >= x.tuNhatKy).map((ngay) => gopDong({
    ngay, moi: x.ngay.get(ngay), cu: cu.get(ngay) ?? null, bai: x.bai.get(ngay) ?? 0, luc: now, dungLai,
    baiTruoc: Array.from({ length: NGAY_TRUNG_VI }, (_, i) => x.bai.get(congNgay(ngay, -1 - i)) ?? 0),
    doi: x.doi.flatMap(({ ngay: n, ...d }) => (n === ngay ? [d] : [])),
  }));
}

/** Đo rồi ghi. `dungLai`: chỉ điền ngày chưa có dòng hay chưa chốt. Dòng cũ đọc lại dưới khoá, nên hai lượt chồng nhau không nhân dòng. */
async function chay(ts, chiIn) {
  return voiDb(async (c) => {
    const homNay = ngayVn(ts.now), lui = congNgay(homNay, -(ts.dungLai ?? SO_NGAY_DO));
    const dau = ts.dungLai ? null : [...(await docCu(c)).keys()].sort()[0];
    const ds = cacNgay(dau && dau > lui ? dau : lui, homNay);
    const x = await doSo(c, ds[0], ds.at(-1), ts.now);
    const lam = async () => {
      const cu = await docCu(c);
      return dung(ts.dungLai ? ds.filter((d) => !cu.get(d)?.chot) : ds, x, cu, { now: ts.now, dungLai: ts.dungLai !== null });
    };
    const dong = chiIn ? await lam() : await giaoDich(c, "BEGIN", async () => {
      await c.query("SET LOCAL lock_timeout = '10s'; SET LOCAL statement_timeout = '30s'");
      await c.query("SELECT pg_advisory_xact_lock(hashtext('vong-phut'))");
      const moi = await lam();
      await c.query("DELETE FROM dq_check_results WHERE check_name = $1 AND entity = ANY ($2::text[])", [TEN_KIEM, moi.map((d) => d.ngay)]);
      for (const d of moi) await c.query("INSERT INTO dq_check_results (checked_at, check_name, entity, status, detail) VALUES ($1, $2, $3, 'pass', $4)", [d.do_luc, TEN_KIEM, d.ngay, JSON.stringify(d)]);
      return moi;
    });
    return { dong, boQua: ds.filter((d) => dauNgay(d) < x.tuNhatKy).length };
  });
}
const tomTat = ({ dong, boQua }) => `đã ghi ${dong.length} ngày, ${dong.filter((d) => d.chot).length} ngày đã chốt${boQua ? `; bỏ ${boQua} ngày trước đầu nhật ký đồng bộ` : ""}`;

// ---------- một lần mỗi ngày ----------

const docLan = () => { try { const j = JSON.parse(readFileSync(TEP_LAN, "utf8")); return j !== null && typeof j === "object" && !Array.isArray(j) ? j : {}; } catch { return {}; } };
/** Lần thử hôm nay, khoá theo tên DB để lượt trên DB thử không ăn lượt của máy thu. */
function lanHomNay(ngay) {
  const x = docLan()[tenDbThu(URL_DB)];
  return x?.ngay === ngay && Number.isInteger(x.lan) ? x : { ngay, lan: 0, luc: null, bao: false, xong: false };
}
function ghiLan(x) {
  mkdirSync(LOGS, { recursive: true });
  const moi = Object.fromEntries(Object.entries(docLan()).filter(([, v]) => Date.parse(v?.ngay) >= Date.parse(x.ngay) - 7 * 864e5));
  writeFileSync(`${TEP_LAN}.${process.pid}`, JSON.stringify({ ...moi, [tenDbThu(URL_DB)]: x }));
  renameSync(`${TEP_LAN}.${process.pid}`, TEP_LAN);
}

async function hangNgay(ts) {
  if (LA_DB_THU && process.env.VP_NOW === undefined) return noi("bỏ qua, DB thử không đặt VP_NOW");
  if (existsSync(TEP_DUNG)) return noi("đang dừng bằng tệp vong-phut.dung");
  const ngay = ngayVn(ts.now);
  if (ts.now < dauNgay(ngay) + GIO_DO * 3600e3) return noi(`chưa tới ${GIO_DO}:00, bỏ qua`);
  const lan = lanHomNay(ngay);
  if (lan.xong) return noi("hôm nay đã đo, bỏ qua");
  if (lan.lan >= TRAN_LAN) return noi(`hôm nay đã hỏng ${TRAN_LAN} lần, thôi tới mai`);
  if (lan.lan > 0 && ts.now - Date.parse(lan.luc) < CACH_MS) return noi("vừa hỏng chưa đầy một giờ, chờ lượt sau");
  const nay = { ngay, lan: lan.lan + 1, luc: new Date(ts.now).toISOString(), bao: lan.bao, xong: false };
  const hong = (cau) => {
    process.exitCode = 1;
    if (nay.bao) return noi(`lần ${nay.lan}/${TRAN_LAN} hỏng: ${cau}`);
    console.error(`JOB WARN [vong-phut] ${cau}; thử lại sau một giờ, tối đa ${TRAN_LAN} lần một ngày`);
    try { ghiLan({ ...nay, bao: true }); } catch { /* lần ghi trước đã đếm lượt này */ }
  };
  let cu = null;
  try { cu = await voiDb(docCu); } catch { /* chưa biết đã đo chưa: lượt đo bên dưới tự hỏng và được đếm */ }
  if (cu?.size === 0) return noi("chưa dựng lại lần nào, không đo");
  if (cu?.get(congNgay(ngay, -1))) return noi(`đã đo tới ngày ${congNgay(ngay, -1)}, bỏ qua`);
  try { ghiLan(nay); } catch (e) { return noi(`không ghi được tệp đếm lần thử${ma(e)}, không đo`); }
  const hen = setTimeout(() => { hong(`bước đo quá ${TRAN_CHUNG_MS / 1e3} giây`); process.exit(1); }, TRAN_CHUNG_MS);
  try {
    const ra = await chay(ts, false);
    try { ghiLan({ ...nay, xong: true }); } catch { /* đủ dòng rồi: lượt sau tự bỏ qua */ }
    noi(tomTat(ra));
  } catch (e) { hong(cauLoi(e)); } finally { clearTimeout(hen); }
}
const cauLoi = (e) => (e.code === "57014" ? `câu đo quá ${TRAN_CAU_MS / 1e3} giây` : e.code ? `lỗi đo hay ghi${ma(e)}` : e.message);

try {
  const ts = docThamSo();
  if (ts.dungLai === null && !ts.thu) await hangNgay(ts);
  else if (ts.thu) {
    const { dong, boQua } = await chay(ts, true);
    for (const d of dong) console.log(JSON.stringify(d));
    if (boQua) console.error(`vong-phut: bỏ ${boQua} ngày trước đầu nhật ký đồng bộ`);
  } else noi(tomTat(await chay(ts, false)));
} catch (e) {
  process.exitCode = e instanceof SaiThamSo ? 2 : 1;
  console.error(`vong-phut: ${cauLoi(e)}`);
}
