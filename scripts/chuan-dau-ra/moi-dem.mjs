#!/usr/bin/env node
// moi-dem.mjs — C2 ghi chỉ số thu thập mỗi đêm: đo chuẩn đầu ra một lần mỗi ngày và lưu mỗi nguồn đang thu một dòng vào dq_check_results.
//
//   node scripts/chuan-dau-ra/moi-dem.mjs            như chuỗi 15 phút gọi (pipeline/do-lam-giau.mjs): chỉ đo khi tới giờ và hôm nay chưa đủ dòng
//   node scripts/chuan-dau-ra/moi-dem.mjs --thu      đo và in các dòng sẽ ghi, mỗi nguồn một dòng JSON; KHÔNG ghi gì
//   node scripts/chuan-dau-ra/moi-dem.mjs --ghi-lai  đo ngay và thay dòng của hôm nay
//   --now <ISO> --goc <thư mục> --goc-so <thư mục> --muc-chuan <tệp>   chuyển thẳng cho lệnh chuẩn đầu ra (chuan-dau-ra.mjs)
//
// Ghi trong một giao dịch: xoá dòng cùng tên kiểm cùng ngày rồi chèn cả ngày. Lệnh thoát 0 hay 1 là có số; mọi kết cục khác thì không ghi, không xoá gì,
// thử lại sau ít nhất một giờ, tối đa ba lần một ngày. Lần hỏng đầu của ngày in một dòng «JOB WARN [chuan-dau-ra]».
// Lần thử đếm ở pipeline/logs/chuan-dau-ra-moi-dem.json, ghi TRƯỚC khi gọi lệnh nên lần bị giết vẫn được đếm; không ghi được tệp thì không đo.
// Chỉ dành cho phép thử, chỉ nhận khi DB là DB thử: C2_NOW (đồng hồ giả), C2_TRAN_GIAY (trần của lệnh con), ghi với --now.
// Thoát 0 đã ghi hay chưa tới lượt · 1 hỏng · 2 tham số sai. Hồ sơ: _acceptance/chuan-dau-ra-moi-dem/.
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { lyDoTuChoi, tenDbThu } from "../../pipeline/lib/db-thu-chot.mjs";
import { maskSourceNames } from "../../pipeline/lib/mask-source-names.mjs";
import { docSourceNameEntries } from "../../pipeline/lib/source-name-entries.mjs";
import { ngayVn } from "./ban-thu.mjs";
import { GIO_MOC, docDangThu, docDong, dungDong, gioMocCua } from "./dong-ngay.mjs";

const DAY = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(DAY, "../..");
const LENH = path.join(DAY, "chuan-dau-ra.mjs");
const TEP_LAN = path.join(REPO, "pipeline/logs/chuan-dau-ra-moi-dem.json");
const TRAN_LAN = 3, CACH_MS = 60 * 60e3;
const TRAN_LENH_GIAY = 120, TRAN_CHUNG_GIAY = 170;
const URL_DB = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
const LA_DB_THU = lyDoTuChoi(URL_DB) === null;

class SaiThamSo extends Error {}
const ma = (e) => (e?.code ? ` (${e.code})` : "");
const noi = (chu) => console.log(`chuan-dau-ra-moi-dem: ${chu}`);

function docThamSo() {
  let v;
  try {
    ({ values: v } = parseArgs({ options: { thu: { type: "boolean", default: false }, "ghi-lai": { type: "boolean", default: false },
      now: { type: "string" }, goc: { type: "string" }, "goc-so": { type: "string" }, "muc-chuan": { type: "string" } } }));
  } catch { throw new SaiThamSo("tham số không hợp lệ, xem đầu tệp lệnh"); }
  const tay = v.thu || v["ghi-lai"];
  if (v.thu && v["ghi-lai"]) throw new SaiThamSo("--thu và --ghi-lai không đi cùng nhau");
  if (v.now !== undefined && !tay) throw new SaiThamSo("--now chỉ dùng với --thu hay --ghi-lai");
  if (v.now !== undefined && !v.thu && !LA_DB_THU) throw new SaiThamSo("không ghi số của giờ khác: --now chỉ dùng với --thu");
  if (process.env.C2_NOW !== undefined && !LA_DB_THU) throw new SaiThamSo("C2_NOW chỉ nhận khi DB là DB thử");
  const now = v.now !== undefined ? Date.parse(v.now) : process.env.C2_NOW !== undefined ? Date.parse(process.env.C2_NOW) : Date.now();
  if (Number.isNaN(now)) throw new SaiThamSo("giờ mốc không phải giờ ISO");
  const chuyen = ["goc", "goc-so", "muc-chuan"].flatMap((k) => (v[k] === undefined ? [] : [`--${k}`, v[k]]));
  const tran = LA_DB_THU && process.env.C2_TRAN_GIAY ? Number(process.env.C2_TRAN_GIAY) : TRAN_LENH_GIAY;
  return { tay, thu: v.thu, now, chuyen, tranMs: tran * 1e3 };
}

// ---------- lệnh con ----------

let conDangChay = null;
/** Dừng lệnh con cùng các tiến trình kiểm khuôn nó mở: lệnh chạy ở nhóm tiến trình riêng. */
const dungCon = () => { try { if (conDangChay) process.kill(-conDangChay.pid, "SIGKILL"); } catch { /* đã xong */ } };

/** Chạy lệnh chuẩn đầu ra tại giờ mốc, trả JSON đã đọc. Kết cục không dùng được thì ném câu viết sẵn, không nhắc chữ lỗi của lệnh. */
function goiLenh({ now, chuyen, tranMs }) {
  return new Promise((xong, hong) => {
    const p = spawn(process.execPath, [LENH, "--json", "--so-thu", "--now", new Date(now).toISOString(), ...chuyen], { stdio: ["ignore", "pipe", "ignore"], detached: true });
    conDangChay = p;
    let out = "", quaGio = false;
    const hen = setTimeout(() => { quaGio = true; dungCon(); }, tranMs);
    p.stdout.setEncoding("utf8").on("data", (d) => { out += d; });
    p.on("error", (e) => { clearTimeout(hen); hong(new Error(`không mở được lệnh chuẩn đầu ra${ma(e)}`)); });
    p.on("close", (code, tin) => {
      clearTimeout(hen); conDangChay = null;
      if (quaGio) return hong(new Error(`lệnh chuẩn đầu ra chạy quá ${tranMs / 1e3} giây`));
      if (code !== 0 && code !== 1) return hong(new Error(tin ? `lệnh chuẩn đầu ra bị dừng (${tin})` : `lệnh chuẩn đầu ra thoát ${code}; gõ tay lệnh ấy để xem lý do`));
      try { xong(JSON.parse(out)); } catch { hong(new Error("lệnh chuẩn đầu ra trả JSON hỏng")); }
    });
  });
}

// ---------- DB ----------

/** Mở phiên, chạy `viec`, đóng. Chờ khoá tối đa 10 giây: bảng đang bị giữ thì thôi, không giữ chuỗi gửi cloud. */
async function voiDb(chiDoc, viec) {
  const { Client } = createRequire(path.join(REPO, "app/package.json"))("pg");
  const c = new Client({ connectionString: URL_DB, connectionTimeoutMillis: 10e3 });
  c.on("error", () => {}); // đứt giữa chừng: câu đang chạy đã ném
  if (!["localhost", "127.0.0.1", "::1"].includes(c.host)) throw new Error("DATABASE_URL phải trỏ máy này");
  try {
    await c.connect();
    await c.query(`SET lock_timeout = '10s'; SET statement_timeout = '30s'; SET default_transaction_read_only = ${chiDoc ? "on" : "off"}`);
  } catch (e) { await c.end().catch(() => {}); throw new Error(`không nối được DB${ma(e)}`); }
  try { return await viec(c); } finally { await c.end().catch(() => {}); }
}

/** Còn tên nguồn thật trong giá trị không. Soát từng chuỗi, cả khoá: soát sau khi thành JSON thì ký tự thoát làm lọt tên. */
function conTen(x, ten) {
  if (typeof x === "string") return maskSourceNames(x, ten) !== x;
  if (x !== null && typeof x === "object") return Object.entries(x).some(([k, v]) => conTen(k, ten) || conTen(v, ten));
  return false;
}
/** Dòng của lượt đo theo sổ nguồn hiện tại; còn một tên nguồn thật là ném. */
async function dongCuaLuot(c, j) {
  const dong = dungDong(j, await docDangThu(c));
  const ten = await docSourceNameEntries(c);
  if (!ten.length) throw new Error("sổ nguồn không có tên nào để soát");
  if (dong.some((d) => conTen(d, ten))) throw new Error("kết quả của lệnh chuẩn đầu ra còn tên nguồn thật");
  return dong;
}
const ghi = (j) => voiDb(false, async (c) => {
  await c.query("BEGIN");
  try {
    await c.query("SELECT pg_advisory_xact_lock(hashtext('chuan-dau-ra-moi-dem'))");
    const dong = await dongCuaLuot(c, j);
    const cu = (await docDong(c)).filter((d) => d.day === dong[0].detail.day).map((d) => d.id);
    await c.query("DELETE FROM dq_check_results WHERE id = ANY ($1::int[])", [cu]);
    // checked_at là giờ mốc: bên đọc lấy dòng mới nhất theo cột này, nên số của lượt đo cũ không che số mới hơn
    for (const d of dong) {
      await c.query("INSERT INTO dq_check_results (checked_at, check_name, entity, status, detail) VALUES ($1, $2, $3, $4, $5)",
        [d.detail.measured_at, d.check_name, d.entity, d.status, JSON.stringify(d.detail)]);
    }
    await c.query("COMMIT");
    return dong;
  } catch (e) { await c.query("ROLLBACK").catch(() => {}); throw e.code ? new Error(`không ghi được dòng${ma(e)}`) : e; }
});

// ---------- một lần mỗi ngày ----------

const docLan = () => { try { const j = JSON.parse(readFileSync(TEP_LAN, "utf8")); return j !== null && typeof j === "object" && !Array.isArray(j) ? j : {}; } catch { return {}; } };
/** Lần thử của DB này hôm nay: { ngay, lan, luc, bao }. Khoá theo tên DB để lượt trên DB thử không ăn lượt của máy thu. */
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

async function hangNgay(ts) {
  if (LA_DB_THU && process.env.C2_NOW === undefined) return noi("bỏ qua, DB thử không đặt C2_NOW");
  const ngay = ngayVn(ts.now), moc = gioMocCua(ngay);
  if (ts.now < moc) return noi(`chưa tới ${GIO_MOC}:00, bỏ qua`);
  const lan = lanHomNay(ngay);
  if (lan.lan >= TRAN_LAN) return noi(`hôm nay đã hỏng ${TRAN_LAN} lần, thôi tới mai`);
  if (lan.lan > 0 && ts.now - Date.parse(lan.luc) < CACH_MS) return noi("vừa hỏng chưa đầy một giờ, chờ lượt sau");
  try {
    const du = await voiDb(true, async (c) => {
      const co = new Set((await docDong(c)).filter((d) => d.day === ngay && d.measuredAt >= moc).map((d) => d.code));
      const thu = await docDangThu(c);
      return thu.length > 0 && thu.every((m) => co.has(m));
    });
    if (du) return noi(`ngày ${ngay} đã có đủ dòng, bỏ qua`);
  } catch { /* chưa biết hôm nay đo chưa: đi tiếp, lệnh con tự thoát 2 khi DB hỏng, và lần ấy được đếm */ }

  const nay = { ngay, lan: lan.lan + 1, luc: new Date(ts.now).toISOString(), bao: lan.bao };
  try { ghiLan(nay); } catch (e) { return noi(`không ghi được tệp đếm lần thử${ma(e)}, không đo`); }
  const hongLuot = (cau) => {
    process.exitCode = 1;
    if (nay.bao) return noi(`lần ${nay.lan}/${TRAN_LAN} hỏng: ${cau}`);
    console.error(`JOB WARN [chuan-dau-ra] ${cau}; thử lại sau một giờ, tối đa ${TRAN_LAN} lần một ngày`);
    try { ghiLan({ ...nay, bao: true }); } catch { /* lần ghi trước đã đếm lượt này */ }
  };
  const hen = setTimeout(() => { dungCon(); hongLuot(`bước đo quá ${TRAN_CHUNG_GIAY} giây`); process.exit(1); }, TRAN_CHUNG_GIAY * 1e3);
  try {
    const dong = await ghi(await goiLenh(ts));
    try { ghiLan({ ...nay, lan: 0 }); } catch { /* đủ dòng rồi: lượt sau tự bỏ qua */ }
    noi(tomTat(dong));
  } catch (e) { hongLuot(e.message); } finally { clearTimeout(hen); }
}
const tomTat = (dong) => `ngày ${dong[0].detail.day}, đã ghi ${dong.length} nguồn, đạt cả bốn chuẩn ${dong.filter((d) => d.status === "pass").length}/${dong.length}`;

for (const [tin, thoat] of [["SIGTERM", 143], ["SIGINT", 130]]) process.once(tin, () => { dungCon(); process.exit(thoat); });
try {
  const ts = docThamSo();
  if (!ts.tay) await hangNgay(ts);
  else if (ts.thu) {
    const j = await goiLenh(ts);
    for (const d of await voiDb(true, (c) => dongCuaLuot(c, j))) console.log(JSON.stringify(d));
  } else noi(tomTat(await ghi(await goiLenh(ts))));
} catch (e) {
  process.exitCode = e instanceof SaiThamSo ? 2 : 1;
  console.error(`chuan-dau-ra-moi-dem: ${e.code ? `lỗi ngoài dự kiến${ma(e)}` : e.message}`);
}
