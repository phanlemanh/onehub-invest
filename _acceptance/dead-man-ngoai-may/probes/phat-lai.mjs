#!/usr/bin/env node
// phat-lai.mjs — VH4 E4 (AC-7): phát lại job dead-man trên log thật của máy thu, lịch 30′, qua chính hàm `xet`.
// CHỈ ĐỌC hai tệp log (không DB, không mạng); bản lọc tạm nằm trong thư mục tạm và bị xoá khi xong. Không in nội dung dòng log
// (đuôi heartbeat mang định danh tài khoản thu) — chỉ in giờ và số.
//   node _acceptance/dead-man-ngoai-may/probes/phat-lai.mjs
//   DM_LOG_SYNC=<cloud-sync.log> DM_LOG_HB=<oneinvest-zalo-pipe.log> node …   (mặc định: đường của máy thu)
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const { parseLog } = await import(path.join(GOC, "pipeline/lib/ops-flow.mjs"));
const { docTinHieu } = await import(path.join(GOC, "scripts/lib/canh-bao/doc-nguon.mjs"));
const { KHOA_DM, NGUONG_DM, xet } = await import(path.join(GOC, "scripts/lib/dead-man.mjs"));

const checkoutChinh = () => {
  const common = execFileSync("git", ["-C", GOC, "rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8" }).trim();
  return path.dirname(common);
};
const LOG_SYNC = process.env.DM_LOG_SYNC || path.join(checkoutChinh(), "pipeline/logs/cloud-sync.log");
const LOG_HB = process.env.DM_LOG_HB || path.join(homedir(), ".openclaw/logs/oneinvest-zalo-pipe.log");

const loi = [];
const thoat = (s) => {
  console.log(`phat-lai: ${s}`);
  process.exit(1);
};
for (const [ten, tep] of [["DM_LOG_SYNC", LOG_SYNC], ["DM_LOG_HB", LOG_HB]]) if (!existsSync(tep)) thoat(`log vắng: ${ten}=${tep}`);

const Z = (s) => new Date(s);
const PHUT = 60000;
const iso = (d) => (d ? d.toISOString().slice(0, 16) + "Z" : "—");
const ph = (ms) => `${(ms / PHUT).toFixed(1)}′`;

// ---- Lọc một lần vào thư mục tạm (log pipe ~65 MB; cloud-sync chỉ giữ dòng lượt và dòng bước) ----
const tam = mkdtempSync(path.join(tmpdir(), "vh4-phat-lai-"));
process.on("exit", () => rmSync(tam, { recursive: true, force: true }));
const hbDong = readFileSync(LOG_HB, "utf8").split("\n").filter((l) => /^\d{4}-\d{2}-\d{2}T\S+Z heartbeat zalouser (up|DOWN)\b/.test(l));
const csDong = readFileSync(LOG_SYNC, "utf8").split("\n").filter((l) => /^sync bắt đầu |^JOB STEP \[cloud-sync\] /.test(l));
const TEP_HB = path.join(tam, "hb.log");
const TEP_CS = path.join(tam, "cs.log");
writeFileSync(TEP_HB, `${hbDong.join("\n")}\n`);
writeFileSync(TEP_CS, `${csDong.join("\n")}\n`);
const hbGio = hbDong.map((l) => Z(l.slice(0, 24)));

// ---- Mốc đẩy: cùng định nghĩa factsCuoi của VH1 (giờ «sync bắt đầu» + tổng giây các bước tới hết push-ops-facts mã 0) ----
const day = []; // { batDau, day }
{
  let batDau = null;
  let giay = 0;
  for (const l of csDong) {
    const m = l.match(/^sync bắt đầu (\S+Z)/);
    if (m) {
      batDau = Z(m[1]);
      giay = 0;
      continue;
    }
    const b = l.match(/^JOB STEP \[cloud-sync\] bước (\S+) mã (\d+) giây (\d+)/);
    if (!batDau || !b) continue;
    giay += Number(b[3]);
    if (b[1] === "push-ops-facts" && b[2] === "0") day.push({ batDau, day: new Date(batDau.getTime() + giay * 1000) });
  }
}
if (day.length === 0) thoat(`không có lần đẩy push-ops-facts mã 0 nào trong ${LOG_SYNC}`);
const PHU = { syncTu: Z("2026-11-23T00:00:00Z"), syncToi: Z("2026-12-05T00:00:00Z"), hbTu: Z("2026-11-24T00:00:00Z"), hbToi: Z("2026-12-01T00:00:00Z") };
if (day[0].day > PHU.syncTu || day.at(-1).day < PHU.syncToi) thoat(`${LOG_SYNC} không phủ cửa sổ 23/11 → 05/12 (đẩy đầu ${iso(day[0].day)}, cuối ${iso(day.at(-1).day)})`);
if (!hbGio.length || hbGio[0] > PHU.hbTu || hbGio.at(-1) < PHU.hbToi) thoat(`${LOG_HB} không phủ cửa sổ 24/11 → 01/12`);

// Đối chiếu mốc đẩy với docTinHieu của VH1 ở vài giờ mẫu (cùng một định nghĩa, không phải bản chép lệch).
for (const g of ["2026-11-23T12:00:00Z", "2026-11-25T06:10:00Z", "2026-12-04T12:00:00Z"].map(Z)) {
  const { tinHieu } = await docTinHieu({ cloudSync: TEP_CS }, { bayGio: g, duoiByte: Infinity, docAiCalls: null });
  const cua = [...day].reverse().find((d) => d.day <= g && d.batDau <= g)?.day ?? null;
  if ((tinHieu.factsCuoi?.getTime() ?? null) !== (cua?.getTime() ?? null)) loi.push(`mốc đẩy lệch VH1 ở ${iso(g)}: ${iso(cua)} ≠ ${iso(tinHieu.factsCuoi)}`);
}

console.log(`Mốc đẩy: ${day.length} lần push-ops-facts mã 0; khớp factsCuoi của VH1 ở 3 giờ mẫu${loi.length ? " — LỆCH" : ""}`);

// ---- Bảng khoảng đẩy ----
const CUA_SO = [
  ["24/11 → 01/12 (tuần khoẻ AC-7)", Z("2026-11-24T00:00:00Z"), Z("2026-12-01T00:00:00Z")],
  ["28/11 → 05/12", Z("2026-11-28T00:00:00Z"), Z("2026-12-05T00:00:00Z")],
  ["cả log", day[0].day, day.at(-1).day],
];
console.log("Khoảng đẩy facts (max theo mốc bắt đầu lượt / theo mốc đẩy):");
for (const [ten, tu, toi] of CUA_SO) {
  const d = day.filter((x) => x.day >= tu && x.day < toi);
  let maxBd = 0;
  let maxDay = 0;
  for (let i = 1; i < d.length; i++) {
    maxBd = Math.max(maxBd, d[i].batDau - d[i - 1].batDau);
    maxDay = Math.max(maxDay, d[i].day - d[i - 1].day);
  }
  console.log(`  ${ten}: ${d.length} lần đẩy · max ${ph(maxBd)} / ${ph(maxDay)}`);
}

// ---- Thân route tại một giờ: pushed_at = mốc đẩy cuối; health = parseLog thật trên heartbeat ≤ giờ tính ----
const SO_HB = hbDong.length;
const hbToi = (g) => {
  let lo = 0;
  let hi = SO_HB;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (hbGio[m] <= g) lo = m + 1;
    else hi = m;
  }
  return lo;
};
const health = (g) => parseLog(`${hbDong.slice(0, hbToi(g)).join("\n")}\n`, { now: g.getTime() }).health;
const dayCuoi = (g) => {
  let r = null;
  for (const d of day) {
    if (d.day > g) break;
    r = d.day;
  }
  return r;
};
const than = (g, { epTuoi = false } = {}) => {
  const pushed = epTuoi ? g : dayCuoi(g);
  const h = pushed ? health(pushed) : { connected: null, downSince: null };
  return { pushedAt: pushed, connected: typeof h.connected === "boolean" ? h.connected : null, downSince: h.downSince ? Z(h.downSince) : null };
};

/** Phát lại lịch 30′ (mốc :00 và :30 UTC như cron của workflow) từ `tu` tới `toi`; trả sự kiện mở/đóng theo khoá. `dieuKien(than, g)` thay xet khi tự kiểm. */
function phatLai(tu, toi, { epTuoi = false, dieuKien = null } = {}) {
  const mo = new Map();
  const suKien = [];
  const dau = new Date(Math.ceil(tu.getTime() / (30 * PHUT)) * 30 * PHUT);
  for (let g = dau; g <= toi; g = new Date(g.getTime() + 30 * PHUT)) {
    const t = than(g, { epTuoi });
    const r = dieuKien ? dieuKien(t, g) : xet({ than: t, bayGio: g, issueMo: new Set() });
    for (const khoa of [KHOA_DM.facts, KHOA_DM.s03]) {
      if (r.do.has(khoa) && !mo.has(khoa)) {
        mo.set(khoa, { khoa, mo: g, downSince: t.downSince, tuoi: r.tuoiPhut, s03: r.s03Phut });
      } else if (!r.do.has(khoa) && mo.has(khoa) && !r.khongXet?.has(khoa)) { // facts cũ: giữ dm-s03 như job thật
        suKien.push({ ...mo.get(khoa), dong: g });
        mo.delete(khoa);
      }
    }
  }
  for (const v of mo.values()) suKien.push({ ...v, dong: null });
  return suKien.sort((a, b) => a.mo - b.mo);
}

// ---- 1. Facts thật: tuần khoẻ 0 issue; 23/11 đúng một dm-facts ----
const facts = phatLai(day[0].day, day.at(-1).day).filter((s) => s.khoa === KHOA_DM.facts);
const s03That = phatLai(day[0].day, day.at(-1).day).filter((s) => s.khoa === KHOA_DM.s03);
console.log(`\nPhát lại facts thật (${iso(day[0].day)} → ${iso(day.at(-1).day)}), ngưỡng ${NGUONG_DM.factsPhut}′ — dm-facts mở/đóng:`);
for (const s of facts) console.log(`  mở ${iso(s.mo)} (tuổi ${s.tuoi?.toFixed(0)}′) · đóng ${iso(s.dong)}`);
console.log(`dm-s03 trên facts thật: ${s03That.length} lần mở${s03That.length ? ` (${s03That.map((s) => `${iso(s.mo)}→${iso(s.dong)}`).join(", ")})` : ""}`);
const tuanKhoe = [Z("2026-11-24T00:00:00Z"), Z("2026-12-01T00:00:00Z")];
const trongTuan = (s) => s.mo < tuanKhoe[1] && (s.dong === null || s.dong > tuanKhoe[0]);
const factsTuan = facts.filter(trongTuan);
const s03Tuan = s03That.filter(trongTuan);
if (factsTuan.length) loi.push(`tuần 24/11–01/12 có ${factsTuan.length} dm-facts (mở ${factsTuan.map((s) => iso(s.mo)).join(", ")})`);
if (s03Tuan.length) loi.push(`tuần 24/11–01/12 có ${s03Tuan.length} dm-s03 (mở ${s03Tuan.map((s) => iso(s.mo)).join(", ")})`);
const ngay2311 = facts.filter((s) => s.mo >= Z("2026-11-23T00:00:00Z") && s.mo < Z("2026-11-24T00:00:00Z"));
if (ngay2311.length !== 1) loi.push(`23/11 có ${ngay2311.length} dm-facts, muốn đúng 1`);
else {
  const s = ngay2311[0];
  const dayLai = day.find((d) => d.day > Z("2026-11-23T12:51:00Z"))?.day;
  if (s.mo <= Z("2026-11-23T12:51:00Z")) loi.push(`dm-facts 23/11 mở ${iso(s.mo)}, trước khoảng ngừng 12:51Z`);
  if (!s.dong || !dayLai || s.dong < dayLai) loi.push(`dm-facts 23/11 đóng ${iso(s.dong)}, không sau lần đẩy lại ${iso(dayLai)}`);
}

// ---- 2. S03, facts ép tươi trên toàn log heartbeat; đếm độc lập bằng chuoiDownTu của VH1 ----
const chuoi = []; // { tu, toi }
{
  let dang = null;
  for (const g of hbGio) {
    const { tinHieu } = await docTinHieu({ heartbeat: TEP_HB }, { bayGio: g, duoiByte: Infinity, docAiCalls: null });
    const c = tinHieu.heartbeat.chuoiDownTu;
    if (c && !dang) dang = c;
    if (!c && dang) {
      chuoi.push({ tu: dang, toi: g });
      dang = null;
    }
  }
  if (dang) chuoi.push({ tu: dang, toi: hbGio.at(-1) });
}
const dai = chuoi.filter((c) => c.toi - c.tu >= 61 * PHUT);
const s03 = phatLai(hbGio[0], hbGio.at(-1), { epTuoi: true }).filter((s) => s.khoa === KHOA_DM.s03);
console.log(`\nS03 (facts ép tươi, ${iso(hbGio[0])} → ${iso(hbGio.at(-1))}): ${dai.length} chuỗi DOWN ≥ 61′ theo VH1 · ${s03.length} dm-s03 mở`);
for (const s of s03) {
  const c = dai.find((x) => s.downSince && Math.abs(x.tu - s.downSince) <= PHUT);
  console.log(`  mở ${iso(s.mo)} · đóng ${iso(s.dong)} · down_since ${iso(s.downSince)} · chuỗi VH1 ${c ? `${iso(c.tu)} (${ph(c.toi - c.tu)})` : "KHÔNG KHỚP"}`);
  if (!c) loi.push(`dm-s03 mở ${iso(s.mo)}: down_since ${iso(s.downSince)} lệch > 1′ so mọi dòng DOWN đầu chuỗi`);
}
const khongThay = dai.filter((c) => !s03.some((s) => s.downSince && Math.abs(c.tu - s.downSince) <= PHUT));
console.log(`chuỗi lưới không thấy: ${khongThay.length ? khongThay.map((c) => `${iso(c.tu)} (${ph(c.toi - c.tu)})`).join(", ") : "không có"}`);
if (dai.length === 0) loi.push("đếm độc lập ra 0 chuỗi DOWN ≥ 61′ — đối chứng dương S03 không có gì để đo");
if (s03.length !== dai.length) loi.push(`số dm-s03 (${s03.length}) ≠ số chuỗi DOWN ≥ 61′ (${dai.length})`);

// ---- 3. Tự kiểm: ngưỡng 60′ trên 28/11–05/12 phải ra ≥ 1 dm-facts (phát lại thật sự đọc khoảng đẩy) ----
const NGUONG_THU = NGUONG_DM.factsPhut - 30;
const thu = phatLai(Z("2026-11-28T00:00:00Z"), Z("2026-12-05T00:00:00Z"), {
  dieuKien: (t, g) => {
    const r = xet({ than: t, bayGio: g, issueMo: new Set() });
    return { ...r, do: new Set(r.tuoiPhut === null || r.tuoiPhut > NGUONG_THU ? [KHOA_DM.facts] : []) };
  },
}).filter((s) => s.khoa === KHOA_DM.facts);
console.log(`\nTự kiểm ngưỡng ${NGUONG_THU}′ trên 28/11–05/12: ${thu.length} dm-facts (${thu.map((s) => iso(s.mo)).join(", ") || "—"})`);
if (thu.length === 0) loi.push("phát lại không đọc khoảng đẩy: ngưỡng thử không ra issue nào trên 28/11–05/12");

if (loi.length) {
  for (const l of loi) console.log(`phat-lai: LỖI ${l}`);
  process.exit(1);
}
console.log(`\nphat-lai: đạt — tuần khoẻ 0/0, 23/11 đúng 1 dm-facts, dm-s03 ${s03.length} = ${dai.length} chuỗi, tự kiểm ${thu.length} ≥ 1`);
