#!/usr/bin/env node
// so-thu-cu.mjs — BT34 dựng lại số thu theo ngày của những ngày trước khi C2 bắt đầu lưu (Hỏi-2, Mạnh duyệt 26/12/2026). Đọc tên và tệp mô tả của bản thu trên
// đĩa, ghi mỗi nguồn đang thu MỘT dòng `scorecard:so-thu-cu` vào dq_check_results: detail = { version, days: [{ day, runs, items, snapshots, unreadable }] }.
//
//   node scripts/so-thu-cu.mjs --thu          in mỗi nguồn một dòng số, KHÔNG ghi gì
//   node scripts/so-thu-cu.mjs                ghi: thay dòng cũ của lệnh này trong một giao dịch
//   --goc <thư mục>   gốc kho giữ bản thu (mặc định kho chứa tệp này; ở worktree phải chỉ về checkout chính) · --now <ISO> giờ mốc, để ghi thì chỉ nhận khi DB là DB thử
//
// Chạy tay một lần sau khi áp; C2 lỡ ngày nào thì chạy lại để lấp cột ngày ấy. Ngày có số của C2 thì hình vẽ số của C2.
// Tối đa 60 ngày VN đã trọn, bắt đầu từ ngày có bản thu đầu tiên của nguồn. Cách đếm như docSoThu của C2: bản không đọc được số mục vào `unreadable`, không
// thành 0; ngày có bản mà không đọc được bản nào thì `items` null. Đầu ra chỉ mang mã S0x. Thoát 0 xong · 1 hỏng, không đổi gì · 2 tham số sai.
import { readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { lyDoTuChoi } from "../pipeline/lib/db-thu-chot.mjs";
import { NGAY_MS, lietKe } from "./chuan-dau-ra/ban-thu.mjs";
import { MOT_LUOT_MS, ngayVn } from "./chuan-dau-ra/xet.mjs";

export const TEN_KIEM = "scorecard:so-thu-cu";
export const SO_NGAY = 60;
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Số thu từng ngày của một nguồn. `ds`: bản thu của riêng nguồn ấy, từ lietKe. */
export function gopNgay(ds, { now }) {
  const ban = ds.map((b) => {
    try {
      const m = JSON.parse(readFileSync(path.join(b.dir, "manifest.json"), "utf8"));
      const t = Date.parse(m.startedAt ?? "");
      return { at: Number.isNaN(t) || t > now ? b.at : t, items: Number.isInteger(m.counts?.items) ? m.counts.items : null };
    } catch { return { at: b.at, items: null }; } // chưa có tệp mô tả vẫn là một lần gọi nguồn
  }).sort((a, b) => a.at - b.at);
  if (!ban.length) return [];
  const dau = ngayVn(ban[0].at);
  const days = Array.from({ length: SO_NGAY }, (_, k) => ngayVn(now - (SO_NGAY - k) * NGAY_MS)).filter((d) => d >= dau)
    .map((day) => ({ day, runs: 0, items: 0, snapshots: 0, unreadable: 0 }));
  const cua = new Map(days.map((d) => [d.day, d]));
  let truoc = -Infinity;
  for (const b of ban) {
    const d = cua.get(ngayVn(b.at));
    if (d) {
      d.snapshots++;
      if (b.items === null) d.unreadable++; else d.items += b.items;
      if (b.at - truoc > MOT_LUOT_MS) d.runs++;
    }
    truoc = b.at;
  }
  for (const d of days) if (d.snapshots && d.snapshots === d.unreadable) d.items = null;
  return days;
}

/** Bản thu của kho quét, gom theo mã; thư mục không thuộc mã nào trong sổ thì bỏ. Cùng luật ghép tên với chuan-dau-ra.mjs. */
export function theoMa(ds, nguon) {
  const ten = new Map(nguon.flatMap((n) => (n.source_ids ?? []).map((t) => [t, n.code])));
  return Map.groupBy(ds, (b) => ten.get(b.source) ?? (/^s\d\d-/.test(b.source) ? b.source.slice(0, 3).toUpperCase() : null));
}

class SaiThamSo extends Error {}
const ma = (e) => (e?.code ? ` (${e.code})` : "");

async function chay(argv) {
  let v;
  try {
    ({ values: v } = parseArgs({ args: argv, options: { thu: { type: "boolean", default: false }, goc: { type: "string", default: REPO }, now: { type: "string" } } }));
  } catch { throw new SaiThamSo("tham số không hợp lệ, xem đầu tệp lệnh"); }
  const url = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
  const now = v.now === undefined ? Date.now() : Date.parse(v.now);
  if (Number.isNaN(now)) throw new SaiThamSo("--now không phải giờ ISO");
  if (v.now !== undefined && !v.thu && lyDoTuChoi(url) !== null) throw new SaiThamSo("không ghi số của giờ khác: --now chỉ dùng với --thu");

  const { Client } = createRequire(path.join(REPO, "app/package.json"))("pg");
  const c = new Client({ connectionString: url, connectionTimeoutMillis: 10e3 });
  c.on("error", () => {}); // đứt giữa chừng: câu đang chạy đã ném
  if (!["localhost", "127.0.0.1", "::1"].includes(c.host)) throw new Error("DATABASE_URL phải trỏ máy này");
  try { await c.connect(); } catch (e) { throw new Error(`không nối được DB${ma(e)}`); }
  try {
    await c.query(`SET lock_timeout = '10s'; SET statement_timeout = '30s'; SET default_transaction_read_only = ${v.thu ? "on" : "off"}`);
    const { rows: nguon } = await c.query("SELECT code, status, source_ids FROM source_registry ORDER BY code");
    let ds;
    try { ds = theoMa(lietKe(path.join(v.goc, "collector/snapshots"), { now }), nguon); } catch (e) { throw new Error(`không đọc được kho bản thu${ma(e)}`); }
    const dong = nguon.filter((n) => n.status === "active").map((n) => ({ code: n.code, days: gopNgay(ds.get(n.code) ?? [], { now }) })).filter((d) => d.days.length);
    if (!dong.length) throw new Error("không thấy bản thu nào của nguồn đang thu");
    if (!v.thu) {
      await c.query("BEGIN");
      try {
        await c.query("DELETE FROM dq_check_results WHERE check_name = $1", [TEN_KIEM]);
        for (const d of dong) {
          await c.query("INSERT INTO dq_check_results (checked_at, check_name, entity, status, detail) VALUES ($1, $2, $3, 'pass', $4)",
            [new Date(now), TEN_KIEM, d.code, JSON.stringify({ version: 1, days: d.days })]);
        }
        await c.query("COMMIT");
      } catch (e) { await c.query("ROLLBACK").catch(() => {}); throw new Error(`không ghi được dòng${ma(e)}`); }
    }
    for (const { code, days } of dong) {
      const co = days.filter((d) => d.snapshots);
      console.log(`${code}  ${days.length} ngày từ ${days[0].day} tới ${days.at(-1).day}: ${co.length} ngày có bản, ${days.reduce((a, d) => a + (d.items ?? 0), 0)} mục, ${days.reduce((a, d) => a + d.unreadable, 0)} bản không đọc được`);
    }
    console.log(v.thu ? "chạy thử, không ghi gì" : `đã ghi ${dong.length} dòng ${TEN_KIEM}`);
  } finally { await c.end().catch(() => {}); }
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  try { await chay(process.argv.slice(2)); } catch (e) {
    process.exitCode = e instanceof SaiThamSo ? 2 : 1;
    // Lỗi ngoài dự kiến có thể mang đường dẫn hay tên nguồn: chỉ in mã.
    console.error(`so-thu-cu: ${e.code ? `lỗi ngoài dự kiến${ma(e)}` : e.message}`);
  }
}
