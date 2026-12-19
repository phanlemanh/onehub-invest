#!/usr/bin/env node
// do-sync-ban-chieu.mjs — DN8 sửa đồng bộ danh bạ (danh-ba-len-cloud-sua-dong-bo), E6 (AC-6): ước một lượt sync trọn có năm bảng
// chiếu, đo trên bản chép DB máy thu (DB của riêng lượt oneinvest_suite_*), không gọi cloud.
//
//   node pipeline/scripts/do-sync-ban-chieu.mjs [--tran <giây>] [--khong-ghi]
//
// Các bước: áp 173–175 (lib/ap-danh-ba-cloud.mjs) với khoá thử sinh mỗi lượt; đo một lần làm tươi lam_tuoi_ban_chieu(); hai lượt
// khô (syncOnce kho: true — đọc, che, soát, KHÔNG lời gọi cloud nào): lượt A với đúng danh sách bảng của lượt thật (bỏ bốn bảng chiếu
// mới), lượt B với danh sách đầy đủ. Hệ số máy = max(1,25, pha máy thu trung bình của tám lượt thật / pha máy thu lượt A). Tổng ước =
// pha máy thu lượt B × hệ số + số dòng × (215 + 88) µs + 55 s (tỉ lệ stage, tráo, phần cố định đo trên lượt thật).
// In và ghi .acceptance-runs/danh-ba-len-cloud-sua-dong-bo/do-sync-m5.txt (--khong-ghi thì chỉ in) — tạo phẩm của lượt đo ra .acceptance-runs/,
// không ghi vào cây _acceptance/ của hồ sơ đã ký (làn ghim lại đỏ «cham-ho-so» khi một eval chạm cây ấy). Tệp đã commit
// _acceptance/danh-ba-len-cloud-sua-dong-bo/evidence/do-sync-m5.txt là bản đo 17/12 mà ap.md chép số, giữ nguyên. Mọi giá trị in ra là số; không
// in khoá, mã hay tên. Quá trần → thoát 1, dòng cuối có chữ «quá trần».
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

import { apDanhBaCloud } from "../lib/ap-danh-ba-cloud.mjs";
import { BAN_CHIEU_MOI, FILL, localTypes, syncOnce } from "../sync-cloud.mjs";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(DIR, "../..");
export const TEP_LUOT_THAT = path.join(DIR, "do-sync-ban-chieu.luot-that.json");
export const TEP_BANG_CHUNG = path.join(ROOT, ".acceptance-runs/danh-ba-len-cloud-sua-dong-bo/do-sync-m5.txt");

/** Tỉ lệ đo trên lượt sync thật (µs mỗi dòng gửi, giây cố định: catalog + gate-pre + so-ghi + gate). */
export const US_STAGE = 215;
export const US_SWAP = 88;
export const CO_DINH_GIAY = 55;
export const TRAN_MAC_DINH = 1500;
export const HE_SO_SAN = 1.25;
export const PHUT_KNOWN_LIMITS = 10;

/** Pha máy thu của một lượt (giây): đọc (gồm soát bản chiếu), so sổ, che, soát tên nguồn. */
export const phaMay = (t) => ["read", "so", "che", "scan", "soat"].reduce((a, k) => a + (Number(t?.[k]) || 0), 0);

/** Hệ số máy: máy đo chậm hơn hay nhanh hơn máy thu; không bao giờ dưới sàn 1,25. */
export function heSoMay({ readThatTb, readM5CungBang }) {
  const tiSo = readM5CungBang > 0 ? readThatTb / readM5CungBang : Infinity;
  return Math.max(HE_SO_SAN, Number.isFinite(tiSo) ? tiSo : HE_SO_SAN);
}

/** Ước tổng giây một lượt sync trọn: pha máy thu × hệ số + phần cloud theo số dòng + phần cố định. */
export function uocTong({ phaMayThu, soDongTheoBang, heSo, tran = TRAN_MAC_DINH }) {
  const soDong = Object.values(soDongTheoBang).reduce((a, b) => a + b, 0);
  const cloudGiay = (soDong * (US_STAGE + US_SWAP)) / 1e6 + CO_DINH_GIAY;
  const tongGiay = phaMay(phaMayThu) * heSo + cloudGiay;
  return { tongGiay, cloudGiay, soDong, dat: tongGiay <= tran };
}

export function docLuotThat(tep = TEP_LUOT_THAT) {
  const { luot } = JSON.parse(readFileSync(tep, "utf8"));
  if (!Array.isArray(luot) || luot.length !== 8) throw new Error(`${tep}: cần đúng tám lượt thật`);
  return luot;
}

/** Vai máy đo (không tên máy: kho công khai). */
function vaiMay() {
  const tep = path.join(homedir(), ".config/onehub/hai-may.env");
  if (!existsSync(tep)) return "không rõ vai";
  const m = readFileSync(tep, "utf8").match(/^VAI=(.+)$/m);
  return m ? m[1].trim() : "không rõ vai";
}

function docTran(argv) {
  const i = argv.indexOf("--tran");
  if (i < 0) return TRAN_MAC_DINH;
  const v = Number(argv[i + 1]);
  if (!Number.isFinite(v) || v <= 0) throw new Error("--tran cần số giây > 0");
  return v;
}

const lamTron = (x, n = 1) => Number(x).toFixed(n);

async function luotKho(url, khoa, fill) {
  const l = new pg.Client({ connectionString: url, types: localTypes, options: `-c onehub.danh_ba_khoa=${khoa}` });
  await l.connect();
  try {
    const exec = async () => { throw new Error("lượt khô không được gọi cloud"); };
    return await syncOnce({ local: l, exec, log: () => {}, kho: true, fill });
  } finally {
    await l.end();
  }
}

async function main() {
  const argv = process.argv.slice(2);
  const tran = docTran(argv);
  const url = process.env.DATABASE_URL ?? "";
  if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(url.split("?")[0])) {
    console.error("do-sync-ban-chieu: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_* (chạy qua danh-ba-cloud-db.sh do-sync)");
    process.exit(2);
  }
  const luotThat = docLuotThat();
  const khoa = randomBytes(24).toString("hex");
  await apDanhBaCloud(url);

  // Một lần làm tươi, đo bằng đồng hồ của lượt (giây hàm tự ghi chỉ để đối chiếu).
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  let lamTuoi;
  try {
    await c.query("SELECT set_config('onehub.danh_ba_khoa', $1, false)", [khoa]);
    await c.query("SET statement_timeout = '30min'");
    const t0 = Date.now();
    const { rows: [r] } = await c.query("SELECT lam_tuoi_ban_chieu() AS kq");
    lamTuoi = { giay: (Date.now() - t0) / 1000, kq: r.kq };
  } finally {
    await c.end();
  }

  const fillCu = FILL.filter((t) => !BAN_CHIEU_MOI.includes(t));
  const a = await luotKho(url, khoa, fillCu); // cùng bảng với lượt thật
  const b = await luotKho(url, khoa, FILL); // có bốn bảng chiếu; soát bản chiếu chạy trong pha read — lỗi thì ném, không tới đây
  const readThatTb = luotThat.reduce((s, x) => s + phaMay(x), 0) / luotThat.length;
  const heSo = heSoMay({ readThatTb, readM5CungBang: phaMay(a.timings) });
  const uoc = uocTong({ phaMayThu: b.timings, soDongTheoBang: b.counts, heSo, tran });
  const phutLamTuoi = (lamTuoi.giay * heSo) / 60;

  const dong = [
    `run-id: ${b.runId}`,
    `may: ${vaiMay()}`,
    `gio: ${new Date().toISOString()}`,
    `lam-tuoi: ${lamTron(phutLamTuoi, 2)} phút (đo ${lamTron(lamTuoi.giay)} s × hệ số máy ${lamTron(heSo, 2)}; hàm ghi ${lamTron(lamTuoi.kq.giay)} s)`,
    ...BAN_CHIEU_MOI.map((t) => `so-dong ${t}: ${b.counts[t] ?? 0} (làm tươi ghi ${lamTuoi.kq.so_dong?.[t] ?? "-"})`),
    `kho bộ chặn: 0`,
    `luot-A (${fillCu.length} bảng, như lượt thật): ${Object.entries(a.timings).map(([k, v]) => `${k} ${lamTron(v)}s`).join(" · ")}; ${a.total} dòng`,
    `luot-B (${FILL.length} bảng): ${Object.entries(b.timings).map(([k, v]) => `${k} ${lamTron(v)}s`).join(" · ")}; ${b.total} dòng`,
    `he-so-may: ${lamTron(heSo, 3)} (pha máy thu thật trung bình ${lamTron(readThatTb)} s / lượt A ${lamTron(phaMay(a.timings))} s, sàn ${HE_SO_SAN}; tám lượt: ${luotThat.map((x) => x.run_id).join(" ")})`,
    `phan-cloud-uoc: ${lamTron(uoc.cloudGiay)} s (${uoc.soDong} dòng × ${US_STAGE + US_SWAP} µs + ${CO_DINH_GIAY} s)`,
    `tong-uoc: ${lamTron(uoc.tongGiay)} s ${uoc.dat ? "≤" : ">"} ${tran}`,
  ];
  if (phutLamTuoi > PHUT_KNOWN_LIMITS) dong.push(`ghi Known limits: làm tươi ${lamTron(phutLamTuoi, 2)} phút > ${PHUT_KNOWN_LIMITS} phút`);
  if (!uoc.dat) dong.push(`quá trần: tổng ước ${lamTron(uoc.tongGiay)} s > ${tran} s`);
  const chu = `${dong.join("\n")}\n`;
  process.stdout.write(chu);
  if (!argv.includes("--khong-ghi")) {
    mkdirSync(path.dirname(TEP_BANG_CHUNG), { recursive: true });
    writeFileSync(TEP_BANG_CHUNG, chu);
  }
  process.exitCode = uoc.dat ? 0 : 1;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(`do-sync-ban-chieu: ${e?.phase ? `[${e.phase}] ` : ""}${e?.message ?? e}`); process.exit(1); });
}
