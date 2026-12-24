#!/usr/bin/env node
// do-nhip-cloud-sync.mjs — HT10 cloud-sync-tang-dan-va-tran AC-11 (E11): đo nhịp lượt sync-cloud từ nhật ký, chỉ đọc tệp.
//   node scripts/do-nhip-cloud-sync.mjs [--gio 24] [--log <tệp>] [--den <ISO>] [--khoang-giay 120] [--tran-giay 100] [--json]
// In theo kiểu lượt (tron, tang-dan; dòng đời trước HT10 không có «; kieu» tính là tron): số lượt, p50/p90 thời lượng TỚI COMMIT
// (trừ pha so-ghi, gate sau tráo); p50/p90
// khoảng cách giữa hai lượt xong liên tiếp; số SYNC FAIL theo pha. Thoát 1 khi p50 khoảng cách > 120 s, hay p90 thời lượng lượt
// tăng dần > trần 100 s, hay p90 lượt trọn > 1.500 s; thoát 2 khi cửa sổ không có lượt nào hay không đọc được tệp; 0 khi đạt.
// HT85: --khoang-giay (khoảng cách p50) và --tran-giay (trần p90 lượt tăng dần) đổi hai ngưỡng ấy; không khai thì giữ ngưỡng của HT10.
// Ngưỡng 2′ chỉ đạt được khi nhịp launchd đổi (lời Hỏi-2).
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { maRunSangGio, tepLogMacDinh } from "./thuoc-dang-den-invest.mjs";

const TEN = "do-nhip-cloud-sync";
export const NGUONG = Object.freeze({ khoangGiay: 120, tranTangDan: 100, tranTron: 1500 });

const DONG_XONG = /^sync xong (\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z) \(run (\d{14})-[0-9a-f]+\)(?:.*; kieu (tron|tang-dan))?/;
const DONG_LOI = /^SYNC FAIL \[([a-z-]+|\?)\] (\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z)/;

/** Hai pha sau COMMIT trong dòng «sync xong» (ghi sổ, leak gate) — trừ ra để thời lượng tính tới COMMIT như trần (AC-11). */
const PHA_SAU_COMMIT = /(?:^|[;·] )(so-ghi|gate) (\d+(?:\.\d+)?)s/g;
const sauCommit = (d) => [...d.matchAll(PHA_SAU_COMMIT)].reduce((a, m) => a + Number(m[2]), 0);

/** Các lượt đã xong: { kieu, batDau, xong, giay (tới COMMIT), giayToan } theo giờ xong tăng dần. Dòng rác, dòng không giờ bị bỏ. */
export function docLuot(text) {
  const out = [];
  for (const d of String(text).split("\n")) {
    const m = DONG_XONG.exec(d);
    if (!m) continue;
    const xong = new Date(m[1]);
    const batDau = maRunSangGio(m[2]);
    if (!batDau || Number.isNaN(xong.getTime())) continue;
    const giayToan = (xong - batDau) / 1000;
    out.push({ kieu: m[3] ?? "tron", batDau, xong, giay: giayToan - sauCommit(d), giayToan });
  }
  return out.sort((a, b) => a.xong - b.xong);
}

/** Các dòng SYNC FAIL: { pha, luc }. */
export function docLoi(text) {
  const out = [];
  for (const d of String(text).split("\n")) {
    const m = DONG_LOI.exec(d);
    if (m) out.push({ pha: m[1], luc: new Date(m[2]) });
  }
  return out;
}

/** Phân vị theo hạng gần nhất (nearest-rank); mảng rỗng → null. */
export function phanVi(so, p) {
  if (!so.length) return null;
  const s = [...so].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.ceil((p / 100) * s.length) - 1))];
}

/** Tóm tắt cửa sổ (den − gio, den]. Trả { tu, den, soLuot, giay, khoang, loi, vuot: [lý do], ma }. */
export function tomTat(text, { gio = 24, den = new Date(), nguong = NGUONG } = {}) {
  const tu = new Date(den.getTime() - gio * 3600_000);
  const trong = (t) => t > tu && t <= den;
  const luot = docLuot(text).filter((l) => trong(l.xong));
  const loi = {};
  for (const l of docLoi(text)) if (trong(l.luc)) loi[l.pha] = (loi[l.pha] ?? 0) + 1;
  const soLuot = { tron: 0, "tang-dan": 0 };
  const giay = {};
  for (const k of Object.keys(soLuot)) {
    const g = luot.filter((l) => l.kieu === k).map((l) => l.giay);
    soLuot[k] = g.length;
    giay[k] = { p50: phanVi(g, 50), p90: phanVi(g, 90) };
  }
  const kc = luot.slice(1).map((l, i) => (l.xong - luot[i].xong) / 1000);
  const khoang = { p50: phanVi(kc, 50), p90: phanVi(kc, 90) };
  // Ngưỡng 2′ của AC-11 là khoảng cách tới một lượt TĂNG DẦN (khoảng kết thúc ở lượt trọn 03:00 không tính). Cửa sổ chưa có lượt
  // tăng dần nào (trước áp) thì xét mọi lượt và nói rõ.
  const kcTang = luot.slice(1).flatMap((l, i) => (l.kieu === "tang-dan" ? [(l.xong - luot[i].xong) / 1000] : []));
  const khoangTangDan = { p50: phanVi(kcTang, 50), p90: phanVi(kcTang, 90) };
  const vuot = [];
  if (khoangTangDan.p50 != null) {
    if (khoangTangDan.p50 > nguong.khoangGiay) vuot.push(`p50 khoảng cách lượt tăng dần ${khoangTangDan.p50.toFixed(0)} s > ${nguong.khoangGiay} s`);
  } else if (khoang.p50 != null && khoang.p50 > nguong.khoangGiay) {
    vuot.push(`p50 khoảng cách ${khoang.p50.toFixed(0)} s > ${nguong.khoangGiay} s (chưa có lượt tăng dần)`);
  }
  if (giay["tang-dan"].p90 != null && giay["tang-dan"].p90 > nguong.tranTangDan) vuot.push(`p90 lượt tăng dần ${giay["tang-dan"].p90.toFixed(0)} s > trần ${nguong.tranTangDan} s`);
  if (giay.tron.p90 != null && giay.tron.p90 > nguong.tranTron) vuot.push(`p90 lượt trọn ${giay.tron.p90.toFixed(0)} s > trần ${nguong.tranTron} s`);
  const ma = !luot.length ? 2 : vuot.length ? 1 : 0;
  return { tu: tu.toISOString(), den: den.toISOString(), soLuot, giay, khoang, khoangTangDan, loi, vuot, ma };
}

const fmt = (v) => (v == null ? "—" : `${v.toFixed(0)} s`);

/** Bảng chữ cho người đọc. */
export function inTomTat(r) {
  const d = [`${TEN}: cửa sổ ${r.tu} → ${r.den}`];
  for (const k of ["tang-dan", "tron"]) d.push(`  ${k}: ${r.soLuot[k]} lượt · thời lượng p50 ${fmt(r.giay[k].p50)} · p90 ${fmt(r.giay[k].p90)}`);
  d.push(`  khoảng cách hai lượt xong: p50 ${fmt(r.khoang.p50)} · p90 ${fmt(r.khoang.p90)} · tới lượt tăng dần: p50 ${fmt(r.khoangTangDan.p50)} · p90 ${fmt(r.khoangTangDan.p90)}`);
  const loi = Object.entries(r.loi).sort(([a], [b]) => a.localeCompare(b));
  d.push(`  SYNC FAIL: ${loi.length ? loi.map(([p, n]) => `${p} ${n}`).join(", ") : "0"}`);
  d.push(r.ma === 2 ? "  kết luận: không có lượt nào trong cửa sổ" : r.vuot.length ? `  kết luận: vượt — ${r.vuot.join("; ")}` : "  kết luận: đạt");
  return d.join("\n");
}

function main(argv) {
  const co = { gio: 24, log: null, den: null, json: false, khoang: null, tran: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--json") co.json = true;
    else if (a === "--gio") co.gio = Number(argv[++i]);
    else if (a === "--khoang-giay") co.khoang = argv[++i] ?? "";
    else if (a === "--tran-giay") co.tran = argv[++i] ?? "";
    else if (a === "--log") co.log = argv[++i];
    else if (a === "--den") co.den = new Date(argv[++i]);
    else {
      process.stderr.write(`${TEN}: cờ lạ ${a}\n`);
      return 2;
    }
  }
  if (!(co.gio > 0) || (co.den && Number.isNaN(co.den.getTime()))) {
    process.stderr.write(`${TEN}: --gio phải là số dương, --den là giờ ISO\n`);
    return 2;
  }
  const nguong = { ...NGUONG };
  for (const [co1, gt, k] of [["--khoang-giay", co.khoang, "khoangGiay"], ["--tran-giay", co.tran, "tranTangDan"]]) {
    if (gt === null) continue;
    if (!/^\d+(\.\d+)?$/.test(gt) || !(Number(gt) > 0)) {
      process.stderr.write(`${TEN}: ${co1} phải là số giây lớn hơn 0\n`);
      return 2;
    }
    nguong[k] = Number(gt);
  }
  let text;
  try {
    text = readFileSync(co.log ?? tepLogMacDinh(), "utf8");
  } catch (e) {
    process.stderr.write(`${TEN}: không đọc được nhật ký (${e.code ?? e.message})\n`);
    return 2;
  }
  const r = tomTat(text, { gio: co.gio, den: co.den ?? new Date(), nguong });
  process.stdout.write(co.json ? `${JSON.stringify(r)}\n` : `${inTomTat(r)}\n`);
  return r.ma;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
