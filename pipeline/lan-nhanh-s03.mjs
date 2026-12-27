#!/usr/bin/env node
// lan-nhanh-s03.mjs — PL22 duong-theo-tung-tin: lượt nhanh của tin S03, đối soát đêm, đẩy riêng và công tắc. Chỉ lệnh `day` gọi cloud.
//   node pipeline/lan-nhanh-s03.mjs luot                     dựng tin trên MỌI bài như transform-zalo, chỉ ghi phần đổi
//   node pipeline/lan-nhanh-s03.mjs doi-soat                 lượt đêm: ghi phần đổi rồi ghi trọn trên cùng kết quả tính, in số tin khác
//   node pipeline/lan-nhanh-s03.mjs day                      đẩy tin S03 vừa đổi lên cloud, chỉ khi công tắc là day; còn lại in một dòng rồi thoát 0
//   node pipeline/lan-nhanh-s03.mjs che-do                   in tat | nap | day (đọc hỏng thì in tat)
//   node pipeline/lan-nhanh-s03.mjs xem                      công tắc, ai đổi lúc nào, mốc phân xử
//   node pipeline/lan-nhanh-s03.mjs bat --toi nap|day --ly-do "<vì sao>"   (đổi lịch nạp và bật đẩy cloud: mỗi việc cần lời riêng của Mạnh)
//   node pipeline/lan-nhanh-s03.mjs tat --ly-do "<vì sao>"   từ lượt kế về cách cũ
// Thoát 0 xong · 1 lượt hỏng · 2 gõ sai hay chưa đủ điều kiện (chưa ghi gì).
// Công tắc là dòng ops_audit action `s03:lan-nhanh` có id lớn nhất; vắng hay giá trị lạ là `tat`.
import { appendFileSync, mkdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import pg from "pg";

import { dauVanTin, ghiTinPhanDoi } from "./lib/ghi-phan-doi.mjs";
import { congTacGoTay, giuKhoaNap } from "./lib/gom-tin-cong-tac.mjs";
import * as soBam from "./lib/so-bam-cloud.mjs";
import { writeOffers } from "./lib/write-offers.mjs";
import { buocSauNap, runTransformZalo } from "./transform-zalo.mjs";

export const CONG_TAC = "s03:lan-nhanh";
export const CHE_DO = Object.freeze(["tat", "nap", "day"]);
const LENH = ["luot", "doi-soat", "day", "che-do", "xem", "bat", "tat"];

/** Người gõ sai hay máy chưa đủ điều kiện: in một dòng, thoát 2, chưa ghi gì. */
export class Dung extends Error {}

/** @returns {{ lenh: string, toi?: string, lyDo?: string }} */
export function docLenh(argv) {
  const [lenh, ...con] = argv;
  if (!LENH.includes(lenh)) throw new Dung(`lệnh là một trong: ${LENH.join(", ")}`);
  const co = {};
  const nhan = { bat: { "--toi": "toi", "--ly-do": "lyDo" }, tat: { "--ly-do": "lyDo" } }[lenh] ?? {};
  for (let i = 0; i < con.length; i += 2) {
    const k = nhan[con[i]];
    if (!k || k in co || con[i + 1] === undefined) throw new Dung(`cờ sai ở ${lenh}: ${con[i]}`);
    co[k] = con[i + 1];
  }
  if (lenh === "bat" && !["nap", "day"].includes(co.toi)) throw new Dung("bat cần --toi nap hay --toi day");
  if (["bat", "tat"].includes(lenh) && !co.lyDo?.trim()) throw new Dung(`${lenh} cần --ly-do "<vì sao>"`);
  return { lenh, ...co };
}

export async function docCheDo(client) {
  const { rows } = await client.query("SELECT detail FROM ops_audit WHERE action = $1 ORDER BY id DESC LIMIT 1", [CONG_TAC]);
  const v = rows[0]?.detail?.che_do;
  return CHE_DO.includes(v) ? v : "tat";
}

/**
 * Đẩy riêng chỉ có nghĩa khi lượt đồng bộ thường gửi tăng dần: chép trọn thay cả bảng nên đẩy riêng không có sổ để so.
 * @returns {string|null} lý do chưa bật được
 */
export function thieuDeDay(tepCauHinh, docTep = soBam.docCauHinhTep) {
  if (typeof docTep !== "function") return "mã đồng bộ tăng dần (HT85) chưa có trong cây này";
  let chu;
  try {
    statSync(tepCauHinh);
    chu = readFileSync(tepCauHinh, "utf8");
  } catch {
    return "không đọc được tệp cấu hình đồng bộ của máy thu";
  }
  return docTep(chu).CLOUD_SYNC_KIEU === "tang-dan" ? null : "đồng bộ tăng dần đang tắt (CLOUD_SYNC_KIEU)";
}

export async function doiCheDo(client, { toi, lyDo, tepCauHinh, docTep }) {
  if (toi === "day") {
    const thieu = thieuDeDay(tepCauHinh, docTep);
    if (thieu) throw new Dung(`chưa bật được đẩy riêng: ${thieu}`);
  }
  const truoc = await docCheDo(client);
  await client.query("INSERT INTO ops_audit (actor, action, env, detail) VALUES ('lan-nhanh-s03', $1, 'local', $2::jsonb)",
    [CONG_TAC, JSON.stringify({ che_do: toi, truoc, ly_do: lyDo.trim() })]);
  return truoc;
}

const giay = (tu) => ((performance.now() - tu) / 1000).toFixed(1);

/** Bộ ghi của lượt đêm: phần đổi trước, trọn sau, trên cùng kết quả tính. Kết quả cuối luôn là của bộ ghi trọn. */
export function boGhiDoiSoat(ra) {
  return async (client, source, offers, o) => {
    const nhanh = await ghiTinPhanDoi(client, source, offers, o);
    const truoc = await dauVanTin(client, source);
    const tron = await writeOffers(client, source, offers, o);
    const sau = await dauVanTin(client, source);
    ra.khac = [...new Set([...truoc.keys(), ...sau.keys()])].filter((k) => truoc.get(k) !== sau.get(k)).length;
    return { ...tron, reconcile: nhanh.reconcile }; // đối soát tin nghỉ đã làm ở bộ ghi thứ nhất
  };
}

// Bước sau nạp theo tên hàm mà buocSauNap gọi: bọc để đo giây, nạp mã trong bước nên lỗi nạp vẫn chỉ là một JOB WARN như cũ.
const BUOC_SAU = { buocGhepToa: "ghep-tin-danh-muc-ghi", buocToaQuyUoc: "toa-quy-uoc-nhom", buocGhepCan: "ghep-tin-truc-can-ghi",
  buocDienTichSuyRa: "dien-tich-suy-ra", buocNguyenVan: "nguyen-van-theo-tin-ghi" };
const doBuocSau = (giayBuoc) => Object.fromEntries(Object.entries(BUOC_SAU).map(([ten, tep]) => [ten, async (...a) => {
  const t = performance.now();
  try { return await (await import(`./lib/${tep}.mjs`))[ten](...a); } finally { giayBuoc[ten] = Number(giay(t)); }
}]));

/** Dựng tin một lượt trong một giao dịch, rồi các bước sau nạp như main() của transform-zalo. */
async function motLuot(client, ghiTin) {
  const t0 = performance.now();
  const giayBuoc = {};
  let tinh = 0;
  let ghi = 0;
  let kq;
  await client.query("BEGIN");
  try {
    await giuKhoaNap(client);
    for (const { action, id } of await congTacGoTay(client)) console.warn(`lan-nhanh-s03: công tắc ${action} đang bật bằng dòng ops_audit ${id} không do cong-tac-gom-tin.mjs ghi — chưa qua kiểm điều kiện`);
    await runTransformZalo(client, {
      ghiTin: async (...a) => {
        tinh = giay(t0);
        const t = performance.now();
        kq = await ghiTin(...a);
        ghi = giay(t);
        return kq;
      },
    });
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  }
  const t = performance.now();
  await buocSauNap(client, { thay: doBuocSau(giayBuoc) });
  const g = (ten) => giayBuoc[ten] ?? 0;
  return { kq, tinh, ghi, gan: (g("buocGhepToa") + g("buocToaQuyUoc") + g("buocGhepCan")).toFixed(1), dai: g("buocDienTichSuyRa").toFixed(1), sau: giay(t), tong: giay(t0) };
}

export async function luot(client, { log = console.log } = {}) {
  const r = await motLuot(client, ghiTinPhanDoi);
  const g = r.kq.ghi;
  log(`LƯỢT NHANH S03 xong ${new Date().toISOString()}: ${r.tong}s (đọc và tính ${r.tinh}, ghi ${r.ghi}, gắn ${r.gan}, dải ${r.dai}, sau nạp ${r.sau}) · tin ghi ${g.tin} · ` +
    `phát biểu ${g.phat_bieu} · phân xử ${g.phan_xu}${g.phan_xu_het ? ` (mọi tin: ${g.phan_xu_het})` : ""}`);
  return r;
}

export async function doiSoat(client, { log = console.log } = {}) {
  const ra = { khac: null };
  const r = await motLuot(client, boGhiDoiSoat(ra));
  log(`ĐỐI SOÁT ĐÊM S03: ${ra.khac} tin khác · ${new Date().toISOString()} · ${r.tong}s`);
  return { ...r, khac: ra.khac };
}

/** Trần cứng của cả tiến trình đẩy: lời gọi mạng treo thì tiến trình tự dừng để nhả khoá, trước khi lượt đồng bộ thường hết 180 giây chờ. */
export const TRAN_CUNG_S = 150;

/** Nhật ký lượt đẩy riêng đã xong, một dòng JSON mỗi lượt `{run, bat_dau, xong, gui, rut}`: thước «đăng đến Invest» lấy giờ hiện từ đây (AC-9). */
export const NHAT_KY_DAY = join(dirname(fileURLToPath(import.meta.url)), "logs/day-rieng.jsonl");
function ghiNhatKyDay(tep, batDau, r, err) {
  if (!r?.runId || r.nhuong) return;
  try {
    mkdirSync(dirname(tep), { recursive: true });
    appendFileSync(tep, `${JSON.stringify({ run: r.runId, bat_dau: batDau, xong: new Date().toISOString(), gui: r.guiTin, rut: r.rutTin })}\n`);
  } catch (e) {
    err(`JOB WARN [day-rieng] không ghi được nhật ký đẩy (${e.code ?? e.name}): thước sẽ lấy giờ của lượt đồng bộ thường`);
  }
}

/** Tệp bọc đặt PGOPTIONS (trần chờ khoá) cho kết nối máy thu; node-pg đọc biến ấy ở mọi kết nối không khai `options`, nên nó sẽ theo sang kết nối
 *  tráo trên cloud. Kết nối mở trong `fn` không mang biến; kết nối mở trước đó giữ trần của mình. */
export async function khongPgOptions(fn) {
  const cu = process.env.PGOPTIONS;
  delete process.env.PGOPTIONS;
  try {
    return await fn();
  } finally {
    if (cu !== undefined) process.env.PGOPTIONS = cu;
  }
}

/**
 * Đẩy tin S03 vừa đổi lên cloud (AC-4, AC-5, AC-6). Mã đồng bộ chỉ nạp khi công tắc là `day`, nên lượt nhanh thường không chạm tới nó.
 * @returns {Promise<number>} mã thoát
 */
export async function day(client, { dbUrl, log = console.log, err = console.error, tranCungS = TRAN_CUNG_S, nhatKy = process.env.S03_NHAT_KY_DAY || NHAT_KY_DAY }) {
  const cheDo = await docCheDo(client);
  if (cheDo !== "day") {
    log(`đẩy riêng: công tắc đang ở ${cheDo}, không đẩy`);
    return 0;
  }
  const hen = setTimeout(() => {
    err(`ĐẨY RIÊNG HỎNG [tran] ${new Date().toISOString()}: quá ${tranCungS} s, dừng tiến trình để nhả khoá`);
    process.exit(1);
  }, tranCungS * 1000);
  let local;
  try {
    const { localTypes, moDuongCloud, runRieng } = await import("./sync-cloud.mjs");
    local = new pg.Client({ connectionString: dbUrl, types: localTypes });
    await local.connect();
    return await khongPgOptions(async () => {
      const cloud = await moDuongCloud();
      const batDau = new Date().toISOString();
      let kq = null;
      const ma = await runRieng({ local, ...cloud, out: log, err, onKetQua: (r) => { kq = r; } });
      ghiNhatKyDay(nhatKy, batDau, kq, err);
      return ma;
    });
  } finally {
    clearTimeout(hen);
    await local?.end().catch(() => {});
  }
}

async function xem(client, log) {
  const { rows } = await client.query("SELECT detail, at FROM ops_audit WHERE action = $1 ORDER BY id DESC LIMIT 1", [CONG_TAC]);
  log(`công tắc: ${await docCheDo(client)}${rows[0] ? ` · đổi lúc ${rows[0].at.toISOString()} · ${rows[0].detail?.ly_do ?? ""}` : " · chưa ai đổi"}`);
  const { rows: [m] } = await client.query("SELECT v::jsonb ->> 'moc' AS moc FROM cloud_sync_ledger_meta WHERE k = 's03_phan_xu'");
  log(`mốc phân xử: ${m?.moc ?? "chưa có, lượt kế phân xử mọi tin"}`);
}

export async function chayLenh(argv, { dbUrl, tepCauHinh, docTep, log = console.log, err = console.error } = {}) {
  let l;
  try {
    l = docLenh(argv);
  } catch (e) {
    err(`lan-nhanh-s03: ${e.message}`);
    return 2;
  }
  const client = new pg.Client({ connectionString: dbUrl });
  try {
    await client.connect();
    if (l.lenh === "luot") await luot(client, { log });
    else if (l.lenh === "doi-soat") await doiSoat(client, { log });
    else if (l.lenh === "day") return await day(client, { dbUrl, log, err });
    else if (l.lenh === "che-do") log(await docCheDo(client));
    else if (l.lenh === "xem") await xem(client, log);
    else {
      const toi = l.lenh === "tat" ? "tat" : l.toi;
      const truoc = await doiCheDo(client, { toi, lyDo: l.lyDo, tepCauHinh, docTep });
      log(`công tắc s03:lan-nhanh: ${truoc} → ${toi}, từ lượt kế`);
    }
    return 0;
  } catch (e) {
    if (l.lenh === "che-do") {
      // Tệp bọc chọn chuỗi bước theo dòng này: không đọc được thì chạy cách cũ.
      log("tat");
      err(`lan-nhanh-s03: không đọc được công tắc (${e.code ?? e.name})`);
      return 0;
    }
    if (e instanceof Dung) {
      err(`lan-nhanh-s03: ${e.message}`);
      return 2;
    }
    err(e); // giữ mã 55P03, «lock timeout» trên màn: tệp bọc nhận bước bị khoá theo chữ ấy
    return 1;
  } finally {
    await client.end().catch(() => {});
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await chayLenh(process.argv.slice(2), {
    dbUrl: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest",
    tepCauHinh: join(homedir(), ".oneinvest/cloud.env"),
  });
}
