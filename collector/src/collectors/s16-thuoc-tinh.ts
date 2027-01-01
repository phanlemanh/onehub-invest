/**
 * S16 — thuộc tính căn (property-prepare) + probe aggregate giữ độ tươi.
 * Port từ research-local/s16-thuoc-tinh-lap/lap-thuoc-tinh-hop-le.mjs +
 * do-tuoi-s16.mjs (0112-2 giai đoạn 2).
 *
 * collect(ctx) sinh script trong chạy qua ego-browser (spawnSync, env truyền
 * đường state), đọc items JSONL về, outer ghi MỘT snapshot/lượt (fetchedAt
 * giờ thật từng lời → thước độ tươi).
 *
 * Chuỗi lấp: chỉ mã hợp-lệ-qua-mã-kích; ALIAS KHÔNG-ASCII gửi bản bỏ dấu
 * (ĐD3-43 → prepare 200 trả tên thật); 403-theo-tài-nguyên (rào 2711-23): khu
 * bị 403 ghi sổ so-khu-chan và bỏ, 5 khu liên tiếp → dừng cả lượt.
 *
 * Cấu hình (env local — không default trong code, luật 5):
 *   S16_THU_MUC      — thư mục state của S16 (unit-details.ndjson, da-lap-db.jsonl,
 *                      so-khu-chan.jsonl, mã-kích ket-qua.jsonl, todo-9-du-an.json)
 *   S16_BANG_HANG…   — không dùng; trang qua phiên ego (market đã đăng nhập)
 * Trần: S16_GIOI_HAN — TỔNG LỜI GỌI HTTP thật/lượt (0312-24: kiểm phiên + aggregate
 * loại hình + property-prepare đều đếm; đề xuất 600). Không đặt = hết hàng đợi hoặc hết timeout.
 */
import { spawnSync } from "node:child_process";
import { readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ghiAuthFail } from "../core/auth-fail.js";
import type { Collector, RawItem, CollectContext } from "../core/types.js";

const THU_MUC = () => process.env.S16_THU_MUC ?? "";
const GIOI_HAN = () => {
  const n = Number(process.env.S16_GIOI_HAN ?? 0);
  return n > 0 ? n : null;
};
const EGO_CMD = () => process.env.S16_EGO_CMD ?? "ego-browser";
const BASE = () => process.env.S16_BASE ?? ""; // tầng A — gốc trang, cấu hình local
const COOKIE = () => process.env.S16_COOKIE_NAME ?? ""; // tầng A — tên cookie phiên, cấu hình local
// Ngưỡng khoá một-bộ-một-lúc = trần chạy + 10 phút (0112-2 vòng 4: ngưỡng 30′
// cũ nhỏ hơn trần 180′ khiến lượt sau chen vào lượt dài)
const NGUONG_KHOA_PHUT = () => {
  const n = Number(process.env.S16_KHOA_TUOI_PHUT ?? 0);
  return n > 0 ? n : Math.ceil(TIMEOUT_MS() / 60000) + 10;
};
const TIMEOUT_MS = () => {
  const n = Number(process.env.S16_TIMEOUT_MS ?? 0);
  return n > 0 ? n : 10_800_000; // 180 phút
};

function layKhoa(stateDir: string, nguongPhut: number): void {
  const f = join(stateDir, "s16-thuoc-tinh.khoa");
  if (existsSync2(f)) {
    const tuoiPhut = (Date.now() - statSync(f).mtimeMs) / 60000;
    if (tuoiPhut < nguongPhut) throw new Error(`S16 đang có lượt chạy (khoá mới ${tuoiPhut.toFixed(0)} phút, ngưỡng ${nguongPhut}) — một-bộ-một-lúc`);
  }
  writeFileSync(f, JSON.stringify({ script: "s16-thuoc-tinh", startedAt: new Date().toISOString() }));
}
function traKhoa(stateDir: string): void {
  const f = join(stateDir, "s16-thuoc-tinh.khoa");
  if (existsSync2(f)) unlinkSync(f);
}
// existsSync từ node:fs — bí danh để không đụng import bên trên
import { existsSync as existsSync2 } from "node:fs";

export function sinhScriptTrong(base: string, cookie: string, thuMuc: string, gioiHan: number | null, outJsonl: string): string {
  return `
const fs = await import("node:fs/promises");
const BASE = ${JSON.stringify(base)};
const CK = ${JSON.stringify(cookie)};
const { existsSync } = await import("node:fs");
const THU = ${JSON.stringify(thuMuc)};
const OUT = ${JSON.stringify(outJsonl)};
const GIOI_HAN = ${gioiHan === null ? "null" : gioiHan};
const NHAP = 2500;
let soLoiGui = 0; // tổng lời gọi HTTP thật (0312-24: trần S16 đếm theo LỜI, không theo mã)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const say = async (m) => { console.log(m); await fs.appendFile(THU + "/tien-trinh.log", new Date().toISOString().slice(11, 19) + " " + m + "\\n"); };
const boDau = (s) => String(s).replace(/Đ/g, "D").replace(/đ/g, "d").normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").replace(/ /g, "");

const hopLe = new Set();
for (const l of (await fs.readFile(THU + "/ma-kich-ket-qua.jsonl", "utf8")).split("\\n")) {
  if (!l) continue; try { const o = JSON.parse(l); if (o.hopLe === true) hopLe.add(o.k); } catch {}
}
const todo = JSON.parse(await fs.readFile(THU + "/todo-9-du-an.json", "utf8")).todo;
const tra = new Map(); for (const ds of Object.values(todo)) for (const u of ds) if (u.khuAlias) tra.set(u.proj + "|" + u.unit, u);
const daLap = new Set();
for (const l of (await fs.readFile(THU + "/da-lap-db.jsonl", "utf8")).split("\\n")) if (l.trim()) daLap.add(l.trim());
try { for (const l of (await fs.readFile(THU + "/unit-details.ndjson", "utf8")).split("\\n")) { if (!l) continue; try { const o = JSON.parse(l); daLap.add(o.proj + "|" + o.unit); } catch {} } } catch {}
const khuChan = new Set();
try { for (const l of (await fs.readFile(THU + "/so-khu-chan.jsonl", "utf8")).split("\\n")) { if (!l) continue; try { khuChan.add(JSON.parse(l).khu); } catch {} } } catch {}
const daTruot = new Set();
try { for (const l of (await fs.readFile(THU + "/unit-fails.ndjson", "utf8")).split("\\n")) if (l.trim()) daTruot.add(l.trim()); } catch {}

const lam = [...hopLe].filter((k) => !daLap.has(k) && tra.has(k) && !khuChan.has(tra.get(k).khuAlias))
  .map((k) => tra.get(k))
  .sort((a, b) => (daTruot.has(a.proj + "|" + a.unit) ? 1 : 0) - (daTruot.has(b.proj + "|" + b.unit) ? 1 : 0));
await fs.appendFile(OUT, JSON.stringify({ hangDoi: lam.length }) + "\\n");
if (!lam.length) { await fs.appendFile(OUT, JSON.stringify({ hetViec: true }) + "\\n"); process.exit(0); }

const task = await taskSpace("s16 thuoc tinh lich");
const page = task.page("p1");
await page.goto(BASE + "/tai-khoan/danh-muc-dau-tu-bds", { timeout: 45000 });
await page.waitForLoadState("load").catch(() => {});
soLoiGui++; // 0312-23 lần 3: cộng TRƯỚC khi gửi — lời ném (quá giờ/mất mạng) cũng là một lời gọi
const phien = await page.evaluate(async ({ tenCookie }) => {
  const ck = (document.cookie.split("; ").find((c) => c.startsWith(tenCookie + "=")) || "").slice(tenCookie.length + 1);
  const h = ck ? { "X-XSRF-TOKEN": decodeURIComponent(ck) } : {};
  const r = await fetch("/api/v2/users/me", { credentials: "same-origin", headers: h });
  let j = null; try { j = await r.json(); } catch {}
  return { status: r.status, code: j && j.code };
}, { tenCookie: CK });
if (phien.status !== 200 || phien.code !== 0) { await fs.appendFile(OUT, JSON.stringify({ dung: "mat-phien", status: phien.status }) + "\\n"); process.exit(4); }

// loại hình theo cặp (dự án, khu) — tối đa 15 cặp/lượt để trần lời
let hetTran = false;
const cap = [...new Set(lam.slice(0, 400).map((u) => u.proj + "|" + u.khuAlias))].slice(0, 15);
const kieu = {};
for (const k of cap) {
  // 0312-23 lần 2: trần kiểm TRƯỚC TỪNG lời — aggregate chứa 1–2 fetch nên ngân
  // sách còn lại phải truyền VÀO callback, fetch thứ hai chỉ gửi khi còn vừa
  if (GIOI_HAN && soLoiGui >= GIOI_HAN) { hetTran = true; break; }
  const [proj, khu] = k.split("|");
  const nganSachAgg = GIOI_HAN ? GIOI_HAN - soLoiGui : 1000000000;
  const r = await page.evaluate(async ({ proj, khu, tenCookie, nganSach }) => {
    const ck = (document.cookie.split("; ").find((c) => c.startsWith(tenCookie + "=")) || "").slice(tenCookie.length + 1);
    const h = { "Content-Type": "application/json", ...(ck ? { "X-XSRF-TOKEN": decodeURIComponent(ck) } : {}) };
    const ra = {};
    let daGui = 0;
    for (const f of ["heightType", "propertyType"]) {
      if (daGui + 1 > nganSach) { ra.daCat = true; break; } // hết ngân sách — không gửi lời kế
      daGui++; // cộng TRƯỚC fetch — lời ném cũng đếm (0312-23 lần 3)
      let res;
      try {
        res = await fetch("/api/v2/properties-mngt/aggregate-fields", { method: "POST", headers: h, signal: AbortSignal.timeout(12000), body: JSON.stringify({ fields: [f], maxBuckets: 10, addresses: [{ projectAlias: proj, areaClusterAlias: khu }] }) });
      } catch (e) { ra.nemLoi = String(e).slice(0, 60); break; }
      if (res.status === 403 || res.status === 429) { ra.chan = res.status; break; }
      const j = await res.json().catch(() => null);
      ra[f] = ((j && j.data && j.data[f]) || []).map((x) => x.value);
      await new Promise((r) => setTimeout(r, 600));
    }
    ra.soGui = daGui;
    return ra;
  }, { proj, khu, tenCookie: CK, nganSach: nganSachAgg });
  soLoiGui += r.soGui ?? 0;
  if (r.chan) { await fs.appendFile(OUT, JSON.stringify({ dung: "http-" + r.chan, khu: k }) + "\\n"); process.exit(5); }
  kieu[k] = { ht: r.heightType?.[0] || "HIGH_RISE", pts: r.propertyType?.length ? r.propertyType : ["APARTMENT", "ROW_HOUSE", "SHOP_HOUSE", "UNDEF"] };
  await sleep(NHAP);
}

const patternOf = (u) => (/SH\\d/.test(u) ? "sh" : /S\\d{2}$/.test(u) ? "sS" : "plain");
const hoc = {};
let okN = 0, hongN = 0, so403 = 0; let soRlLienTiep = 0; // 0312-23 lần 3: đếm 5xx/quá giờ liên tiếp — 3 lần dừng
let i = 0; let cam = null;
vongMa: for (const u of lam) {
  if (GIOI_HAN && soLoiGui >= GIOI_HAN) { hetTran = true; break; } // trần theo TỔNG lời gọi thật
  const k = u.proj + "|" + u.khuAlias;
  if (khuChan.has(u.khuAlias)) continue;
  const kk = kieu[k] ?? { ht: "HIGH_RISE", pts: ["APARTMENT", "ROW_HOUSE", "SHOP_HOUSE", "UNDEF"] };
  const pat = patternOf(u.unit);
  const cands = [];
  const them = (ht, pt) => { if (!cands.some((c) => c[0] === ht && c[1] === pt)) cands.push([ht, pt]); };
  const m = hoc[k + "|" + pat]; if (m) them(m[0], m[1]);
  for (const pt of kk.pts) them(kk.ht, pt);
  if (!cands.length) them("HIGH_RISE", "APARTMENT");
  const unitGui = boDau(u.unit);
  let ok = null, rl = false, camMoi = null, khongHopLe = false;
  for (const [ht, pt] of cands) {
    if (GIOI_HAN && soLoiGui >= GIOI_HAN) { hetTran = true; break vongMa; }
    soLoiGui++; // 0312-23 lần 3: cộng TRƯỚC khi gửi — lời ném cũng là một lời gọi
    let r;
    try {
      r = await page.evaluate(async ({ proj, khu, unit, ht, pt, tenCookie }) => {
        const ck = (document.cookie.split("; ").find((c) => c.startsWith(tenCookie + "=")) || "").slice(tenCookie.length + 1);
        const h = { "Content-Type": "application/json", ...(ck ? { "X-XSRF-TOKEN": decodeURIComponent(ck) } : {}) };
        const res = await fetch("/api/v2/portfolios/property-prepare", { method: "POST", headers: h, signal: AbortSignal.timeout(12000), body: JSON.stringify({ projectAlias: proj, areaClusterAlias: khu, unitNumber: unit, heightTypes: [ht], propertyTypes: [pt] }) });
        let j = null; try { j = await res.json().catch(() => null); } catch {}
        return { status: res.status, j };
      }, { proj: u.proj, khu: u.khuAlias, unit: unitGui, ht, pt, tenCookie: CK });
    } catch { rl = true; break; }
    // 0312-23 lần 3: 429 ở prepare = chặn nhịp nguồn — DỪNG NGAY (như 429 aggregate),
    // không gọi tiếp tới hết trần rồi thoát 0
    if (r.status === 429) { await fs.appendFile(OUT, JSON.stringify({ dung: "http-429", id: u.unit }) + "\\n"); process.exit(5); }
    if (r.status >= 500) { rl = true; break; }
    if (r.status === 403 || r.status === 401) { camMoi = r.status; break; }
    const j2 = r.j;
    if (j2 && (j2.code === 20002 || j2.code === 20003)) { camMoi = j2.code; break; }
    if (r.status === 400 || (j2 && j2.code === 10400)) { khongHopLe = true; break; }
    const d = j2 && j2.data;
    if (d && d.unitNumber && String(d.unitNumber).replace(/Đ/g, "D").replace(/đ/g, "d").normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").replace(/ /g, "").toUpperCase() === boDau(u.unit).toUpperCase() && ((d.areaUsing || 0) > 0 || (d.areaBuilding || 0) > 0)) { ok = { ...d, _ht: ht, _pt: pt }; break; }
    await sleep(NHAP);
  }
  if (ok) { okN++; so403 = 0; soRlLienTiep = 0;
    // BT4 lần 2 (claudedp-2512-9): source = TÊN NGUỒN snapshot (khớp hợp đồng —
    // bộ kiểm đòi item.source khớp thư mục nguồn; trước đây ghi "s16-mngt" — kho
    // chưa từng có bản có item nên chưa lộ).
    await fs.appendFile(OUT, JSON.stringify({ source: "s16-thuoc-tinh", kind: "mngt-can-chi-tiet", sourceId: u.proj + "|" + u.unit, fetchedAt: new Date().toISOString(), meta: { duAn: u.proj, khu: u.khuAlias, toa: u.tower }, payload: { proj: u.proj, khu: u.khuAlias, tower: u.tower, unit: u.unit, ...ok } }) + "\\n");
    hoc[k + "|" + pat] = [ok._ht, ok._pt];
  } else if (rl) {
    // 0312-23 lần 3: 5xx/quá giờ LIÊN TIẾP — dừng sau 3 lần, có dấu lỗi trong manifest
    soRlLienTiep++;
    await fs.appendFile(OUT, JSON.stringify({ dung: "rl-5xx", id: u.unit }) + "\\n");
    if (soRlLienTiep >= 3) { await fs.appendFile(OUT, JSON.stringify({ dung: "rl-lien-tiep-3", soRl: soRlLienTiep }) + "\\n"); process.exit(5); }
    await sleep(30000); continue;
  }
  else if (camMoi === 403) { so403++; hongN++; soRlLienTiep = 0;
    khuChan.add(u.khuAlias);
    await fs.appendFile(THU + "/so-khu-chan.jsonl", JSON.stringify({ ts: new Date().toISOString(), proj: u.proj, khu: u.khuAlias, loi: "property-prepare 403 tại mã " + u.unit }) + "\\n");
    await fs.appendFile(THU + "/unit-fails.ndjson", u.proj + "|" + u.unit + "\\n");
    if (so403 >= 5) { await fs.appendFile(OUT, JSON.stringify({ dung: "chan-rong-5-khu" }) + "\\n"); process.exit(5); }
  }
  else if (camMoi) { await fs.appendFile(OUT, JSON.stringify({ dung: "mat-phien", code: camMoi }) + "\\n"); process.exit(4); }
  else { hongN++; soRlLienTiep = 0; await fs.appendFile(THU + "/unit-fails.ndjson", u.proj + "|" + u.unit + "\\n"); }
  await sleep(NHAP);
}
await fs.appendFile(OUT, JSON.stringify({ xong: true, ok: okN, hong: hongN, so403, soLoiGui, hetTran }) + "\\n");
await task.finish({ keep: [] });
process.exit(0);
`;
}

/** Đọc JSONL kết quả: items + trạng thái dừng + số mã hỏng + tổng lời gọi thật + dấu chạm trần. */
export function docKetQua(jsonlPath: string): { items: RawItem[]; dung?: string; hetViec: boolean; xong: boolean; hangDoi?: number; hong?: number; soLoiGui?: number; chamTran?: boolean } {
  const raw = readFileSync(jsonlPath, "utf8");
  const items: RawItem[] = [];
  let dung: string | undefined, hetViec = false, xong = false, hangDoi: number | undefined, hong: number | undefined, soLoiGui: number | undefined, chamTran: boolean | undefined;
  for (const l of raw.split("\n")) {
    if (!l.trim()) continue;
    let x: any; try { x = JSON.parse(l); } catch { continue; }
    if (x.source && x.kind) items.push(x as RawItem);
    else if (x.dung) dung = String(x.dung);
    else if (x.hetViec) hetViec = true;
    else if (x.hangDoi !== undefined) hangDoi = Number(x.hangDoi);
    else if (x.xong) { xong = true; hong = Number(x.hong ?? 0); soLoiGui = Number(x.soLoiGui ?? 0); chamTran = Boolean(x.hetTran); }
  }
  return { items, dung, hetViec, xong, hangDoi, hong, soLoiGui, chamTran };
}


export const s16ThuocTinh: Collector = {
  id: "s16-thuoc-tinh",
  schemaVersion: 14, // kind mngt-can-chi-tiet thuộc DC v14 (bộ nạp chi-tiet đòi)
  description: "S16 — lấp thuộc tính căn + giữ độ tươi (ego phiên đăng nhập)",
  // BT12 nấc 1: mã sổ cho cổng quyền thu — null nếu bộ thu không phải nguồn trong sổ.
  nguon: "S16",
  requestsPerSecond: 1 / 2.5,
  async collect(ctx: CollectContext): Promise<{ items: RawItem[]; coverage: import("../core/types.js").CoverageReport }> {
    const thuMuc = THU_MUC();
    if (!thuMuc.trim()) throw new Error("thiếu env S16_THU_MUC (thư mục state S16 — tầng cấu hình local)");
    const base = BASE();
    const cookie = COOKIE();
    if (!base.trim()) throw new Error("thiếu env S16_BASE (tầng A — gốc trang, cấu hình local)");
    if (!cookie.trim()) throw new Error("thiếu env S16_COOKIE_NAME (tầng A — tên cookie phiên, cấu hình local)");
    layKhoa(ctx.paths.stateDir, NGUONG_KHOA_PHUT());
    const outJsonl = join(tmpdir(), `s16-thuoc-tinh-${Date.now()}.jsonl`);
    const tep = join(tmpdir(), `s16-trong-${Date.now()}.mjs`);
    writeFileSync(tep, sinhScriptTrong(base, cookie, thuMuc, GIOI_HAN(), outJsonl));
    ctx.log("chạy ego-browser…");
    try {
      const kq = spawnSync(EGO_CMD(), ["nodejs"], {
        input: readFileSync(tep, "utf8"), timeout: TIMEOUT_MS(), encoding: "utf8",
        env: { ...process.env, S16_OUT_JSONL: outJsonl },
      });
      const ma = kq.status ?? 1;
      ctx.log(`bộ thu trong thoát ${ma}`);
      const { items, dung, hetViec, hong, soLoiGui, chamTran } = docKetQua(outJsonl);
      const notes = [`ego exit ${ma}`, ...(dung ? [`dừng: ${dung}`] : []), ...(hetViec ? ["hàng đợi rỗng"] : []),
        ...(soLoiGui !== undefined ? [`tổng lời gọi thật ${soLoiGui}`] : []),
        // 0312-23 lần 2: lượt chạm trần phải có dấu trong manifest (notes coverage)
        ...(chamTran ? [`CẮT vì chạm trần S16_GIOI_HAN (tổng lời gọi ${soLoiGui ?? "?"})`] : [])];
      // 0312-23 mở lại (điểm 5): S16 CÙNG lớp lỗi mất item với S10 — mọi nhánh ném
      // ĐÍNH items + coverage để scheduler ghi phần đã thu.
      const coverage = {
        discovered: items.length, captured: items.length, failed: hong ?? 0,
        methods: { "property-prepare": items.length } as Record<string, number>,
        notes,
      };
      const nem = (cờ: Record<string, unknown>, tin: string): never => {
        throw Object.assign(new Error(tin), { items, coverage, ...cờ });
      };
      if (ma === 4) ghiAuthFail("S16"); // dong-chuan-auth-fail: mất phiên — in dòng chuẩn TRƯỚC khi lỗi rời hàm
      if (ma === 4) nem({ MAT_PHIEN: true }, `MAT-PHIEN: ${dung ?? ""} — KẸT, cần Mạnh đăng nhập lại`);
      if (ma === 5) {
        const c = (/(\d{3})/.exec(String(dung ?? "")) || ["", "000"])[1];
        nem({}, `CHAN-${c}: bộ thu trong dừng (${dung ?? ""})`);
      }
      if (ma !== 0 && ma !== 4 && ma !== 5) {
        nem({}, `LOI: bộ thu trong thoát ${ma} (${dung ?? ""})`);
      }
      return { items, coverage };
    } finally {
      try { unlinkSync(tep); } catch {}
      try { unlinkSync(outJsonl); } catch {}
      traKhoa(ctx.paths.stateDir);
    }
  },
};
