/**
 * S10 — bảng hàng (load_stock hai loại khối, trang /bang-hang/, phiên đăng nhập
 * ego). Port từ research-local/s10-thu/.../thu-lai.js (khuôn 11/11) theo
 * claudedp-0112-2 giai đoạn 2: collector chạy ego-browser qua subprocess, items
 * truyền về bằng tệp JSONL, outer Collector ghi MỘT snapshot/lượt.
 *
 * Mã thoát bộ thu trong (ego): 0 ok · 4 mất-đăng-nhập · 5 403/429 · 6 CAPTCHA ·
 * 1 lỗi khác. Collector ném Error mang cờ/prefix, cli.ts ánh xạ thoát:
 * MAT-PHIEN → 40, CHAN-403/429 → 45, CAPTCHA → 46 (0112-2).
 * 6 → CAPTCHA, còn lại → LOI.
 *
 * Cấu hình tầng A (env local, không default trong code — luật 5):
 *   S10_BANG_HANG_BASE — gốc trang bảng hàng (TRỌN tiền tố)
 * Trần: S10_GIOI_HAN (số dự án tối đa/lượt; không đặt = quét hết trang).
 * Khoá một-bộ-một-lúc: tệp trong stateDir (mtime < 30 phút = đang chạy).
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ghiAuthFail } from "../core/auth-fail.js";
import type { Collector, RawItem, CollectContext } from "../core/types.js";

const BASE = () => process.env.S10_BANG_HANG_BASE ?? "";
const GIOI_HAN = () => {
  const n = Number(process.env.S10_GIOI_HAN ?? 0);
  return n > 0 ? n : null;
};
const EGO_CMD = () => process.env.S10_EGO_CMD ?? "ego-browser";
const TIMEOUT_MS = () => {
  const n = Number(process.env.S10_TIMEOUT_MS ?? 0);
  return n > 0 ? n : 7_200_000; // 120 phút mặc định (119 dự án × 2 khối × nhịp 8–15 s)
};

/** Bản thân script trong (chạy trong ego) — Sinh bộ lọc rộng, hai loại khối, item JSONL. */
export function sinhScriptTrong(base: string, gioiHan: number | null, outJsonl: string): string {
  return `
const fs = await import("node:fs/promises");
const BASE = ${JSON.stringify(base)};
const OUT = ${JSON.stringify(outJsonl)};
const GIOI_HAN = ${gioiHan === null ? "null" : gioiHan};
const task = await taskSpace("s10 bang hang lich");
const page = task.page("p1");
await page.goto(BASE + "/bang-hang/", { timeout: 60000 });
await page.waitForLoadState();
const ds = await page.evaluate(() => {
  const map = new Map();
  for (const a of document.querySelectorAll("a[href]")) {
    const m = (a.getAttribute("href") || "").match(/\\/project\\/p(\\d+)(\\/|\\.html)/); if (!m) continue;
    const id = m[1]; const t = a.textContent.trim().replace(/\\s+/g, " ");
    if (!map.has(id) || (!map.get(id).t && t)) map.set(id, { id, t });
  }
  return [...map.values()];
});
if (GIOI_HAN) ds.length = Math.min(ds.length, GIOI_HAN);
await fs.appendFile(OUT, JSON.stringify({ project_tree: ds.length }) + "\\n");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const nghi = () => sleep(8000 + Math.floor(Math.random() * 7000));
let dem = 0;
for (const p of ds) {
  if (dem % 10 === 0) {
    const logged = await page.evaluate(() => [...document.querySelectorAll("a")].some((a) => /Đăng xuất/i.test(a.textContent)));
    if (!logged) { await fs.appendFile(OUT, JSON.stringify({ dung: "mat-dang-nhap", id: p.id }) + "\\n"); process.exit(4); }
  }
  dem++;
  const items = []; let rows = 0; const notes = []; let failed = 0;
  // tổng kết dự án ghi TRƯỚC khi thoát giữa chừng (0312-38 a: chặn tại bt sau thì
  // dự án đang dở vẫn có dòng tổng kết → vào soDuAnHong, không mất dấu)
  const tongKet = async () => { await fs.appendFile(OUT, JSON.stringify({ id: p.id, t: p.t, rows, failed, notes }) + "\\n"); };
  for (const bt of ["177", "178"]) {
    const params = { project_id: p.id, block_type: bt, block_id: "0", block_is_project: "", price_min: "0", price_max: "999.000.000.000", area_min: "0", area_max: "100000" };
    let r;
    try { r = await page.fetch("/index.php?mod=home&sub=project&act=load_stock", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded; charset=UTF-8", "x-requested-with": "XMLHttpRequest" }, body: new URLSearchParams(params).toString(), timeout: 180000 }); }
    catch (e) { failed++; notes.push("bt=" + bt + " lỗi " + String(e).slice(0, 80)); await nghi(); continue; }
    if (r.status === 403 || r.status === 429) { await tongKet(); await fs.appendFile(OUT, JSON.stringify({ dung: "http-" + r.status, id: p.id, bt }) + "\\n"); process.exit(5); }
    let j = null; try { j = JSON.parse(r.body); } catch {}
    if (!j) {
      if (/captcha|xác minh|verify/i.test(r.body)) { await tongKet(); await fs.appendFile(OUT, JSON.stringify({ dung: "xac-minh", id: p.id, bt }) + "\\n"); process.exit(6); }
      failed++; notes.push("bt=" + bt + " status=" + r.status + " không phải JSON"); await nghi(); continue;
    }
    const html = j.html || "";
    const n = (html.match(/class="p_row/g) || []).length;
    rows += n; // 0312-38 b: rows tổng kết = tổng số hàng các bt thành công (trước đây luôn 0)
    const item = { source: "s10-bang-hang", sourceId: "p" + p.id + "-bt" + bt, kind: "stock_table", fetchedAt: new Date().toISOString(), payload: j, meta: { request: params, endpoint: "load_stock", rows: n, projectLabel: p.t } };
    items.push(item);
    // 0312-23: GHI TỪNG item ra JSONL ngay — outer docKetQua đọc được cả khi dừng giữa chừng
    await fs.appendFile(OUT, JSON.stringify(item) + "\\n");
    await nghi();
  }
  // 0312-23 lần 3: dòng tổng kết dự án ghi SAU vòng bt, LUÔN GHI (kể cả dự án hỏng
  // cả hai bt — trước đây nằm trong vòng nên dự án hỏng trơn không có dòng,
  // soDuAnHong không thấy, coverage.failed = 0 như lượt lành)
  await fs.appendFile(OUT, JSON.stringify({ id: p.id, t: p.t, rows, failed, notes }) + "\\n");
}
await fs.appendFile(OUT, JSON.stringify({ xong: true, dem }) + "\\n");
await task.finish({ keep: [] });
process.exit(0);
`;
}

/** Đọc JSONL kết quả → items + trạng thái dừng. Dòng không JSON (html trang) bỏ qua.
 *  ZC39: trả thêm `soDuAn` (dòng project_tree — kể cả khi bằng 0) và `daDuyet`
 *  (số dem của dòng báo xong) để collect nhận ra dừng giữa chừng. */
export function docKetQua(jsonlPath: string): { items: RawItem[]; dung?: string; xong: boolean; soDuAnHong: number; soDuAn?: number; daDuyet?: number } {
  const raw = readFileSync(jsonlPath, "utf8");
  const items: RawItem[] = [];
  let dung: string | undefined, xong = false, soDuAnHong = 0;
  let soDuAn: number | undefined, daDuyet: number | undefined;
  for (const l of raw.split("\n")) {
    if (!l.trim()) continue;
    let x: any; try { x = JSON.parse(l); } catch { continue; }
    if (typeof x.project_tree === "number") { soDuAn = x.project_tree; continue; }
    if (x.xong) { xong = true; daDuyet = Number(x.dem ?? 0); continue; }
    if (x.dung) { dung = String(x.dung); continue; }
    if (x.source && x.kind) { items.push(x as RawItem); continue; }
    if (x.id !== undefined && x.failed > 0) soDuAnHong++;
  }
  return { items, dung, xong, soDuAnHong, soDuAn, daDuyet };
}

/** Khoá một-bộ-một-lúc trong stateDir — mtime < 30 phút = đang chạy. */
// Ngưỡng khoá = trần chạy + 10 phút (0112-2 vòng 4: 30′ nhỏ hơn trần 120′)
const NGUONG_KHOA_PHUT = () => Math.ceil(TIMEOUT_MS() / 60000) + 10;
function layKhoa(stateDir: string): void {
  const f = join(stateDir, "s10-bang-hang.khoa");
  if (existsSync(f)) {
    const tuoiPhut = (Date.now() - statSync(f).mtimeMs) / 60000;
    if (tuoiPhut < NGUONG_KHOA_PHUT()) throw new Error(`S10 đang có lượt chạy (khoá mới ${tuoiPhut.toFixed(0)} phút, ngưỡng ${NGUONG_KHOA_PHUT()}) — một-bộ-một-lúc`);
  }
  writeFileSync(f, JSON.stringify({ script: "s10-bang-hang", startedAt: new Date().toISOString() }));
}
function traKhoa(stateDir: string): void {
  const f = join(stateDir, "s10-bang-hang.khoa");
  if (existsSync(f)) unlinkSync(f);
}

export const s10BangHang: Collector = {
  id: "s10-bang-hang",
  description: "S10 — bảng hàng hai loại khối (ego phiên đăng nhập, một snapshot/lượt)",
  // BT12 nấc 1: mã sổ cho cổng quyền thu — null nếu bộ thu không phải nguồn trong sổ.
  nguon: "S10",
  requestsPerSecond: 1 / 11, // nhịp 8–15 s
  async collect(ctx: CollectContext): Promise<{ items: RawItem[]; coverage: import("../core/types.js").CoverageReport }> {
    const base = BASE();
    if (!base.trim()) throw new Error("thiếu env S10_BANG_HANG_BASE (tầng A — cấu hình local)");
    layKhoa(ctx.paths.stateDir);
    const outJsonl = join(tmpdir(), `s10-bang-hang-${Date.now()}.jsonl`);
    const script = sinhScriptTrong(base, GIOI_HAN(), outJsonl);
    const tep = join(tmpdir(), `s10-trong-${Date.now()}.mjs`);
    writeFileSync(tep, script);
    ctx.log("chạy ego-browser… (timeout " + Math.round(TIMEOUT_MS() / 60000) + " phút)");
    try {
      const kq = spawnSync(EGO_CMD(), ["nodejs"], { input: script, timeout: TIMEOUT_MS(), encoding: "utf8", env: { ...process.env, S10_OUT_JSONL: outJsonl } });
      const ma = kq.status ?? 1;
      ctx.log(`bộ thu trong thoát ${ma}`);
      const { items, dung, xong, soDuAnHong, soDuAn, daDuyet } = docKetQua(outJsonl);
      const notes = [`ego exit ${ma}`, ...(dung ? [`dừng: ${dung}`] : [])];
      // 0312-23 mở lại: lượt dừng giữa chừng KHÔNG phải thành công — mọi nhánh ném
      // ĐÍNH items + coverage (soDuAnHong vào failed) để scheduler ghi phần đã thu.
      const coverage = {
        discovered: items.length, captured: items.length, failed: soDuAnHong,
        methods: { load_stock: items.length } as Record<string, number>,
        notes: [...notes, `số dự án hỏng ${soDuAnHong}`],
      };
      const nem = (cờ: Record<string, unknown>, tin: string): never => {
        throw Object.assign(new Error(tin), { items, coverage, ...cờ });
      };
      if (ma === 4) ghiAuthFail("S10"); // dong-chuan-auth-fail: mất phiên — in dòng chuẩn TRƯỚC khi lỗi rời hàm
      if (ma === 4) nem({ MAT_PHIEN: true }, `MAT-PHIEN: ${dung ?? "mất đăng nhập"} — KẸT, cần Mạnh đăng nhập lại`);
      if (ma === 5) nem({}, `CHAN-403/429: ${dung ?? ""}`);
      if (ma === 6) nem({}, `CAPTCHA: ${dung ?? ""}`);
      if (ma !== 0) nem({}, `LOI: bộ thu trong thoát ${ma} (${dung ?? ""})`);
      // ZC39 (hồ sơ s10-bao-xong-khi-thu-do; phán zk-2612-11 bảng sáu dòng 27/12):
      // thoát 0 mà chưa đi hết danh sách là dừng giữa chừng — `nem` đính items +
      // coverage: phần đã thu vẫn vào bản thu, lịch không nạp, sổ ghi «hỏng».
      // project_tree 0 = trang không liệt kê dự án nào — ô NGOÀI PHẠM VI (bước kiểm
      // trước nạp của ZC37 đã từ chối bản rỗng): không ném kể cả không có báo xong.
      if (!xong && (soDuAn === undefined || soDuAn > 0)) nem({}, `DO-DANG: dừng giữa chừng — chưa có dòng báo xong (số dự án ${soDuAn ?? "không rõ"}, số bảng đã thu ${items.length}, số dự án hỏng ${soDuAnHong})`);
      if (soDuAn !== undefined && !((daDuyet ?? 0) >= soDuAn)) nem({}, `DO-DANG: dừng giữa chừng — duyệt ${daDuyet ?? 0}/${soDuAn} dự án (số bảng đã thu ${items.length}, số dự án hỏng ${soDuAnHong})`); // phủ cả daDuyet không phải số (NaN so sánh luôn sai — không được lọt)
      // 0312-23 lần 3 điểm (4): nhánh thoát 0 cũng dùng coverage có failed = soDuAnHong —
      // lượt có dự án hỏng không được ghi failed 0 như lượt lành
      return { items, coverage };
    } finally {
      try { unlinkSync(tep); } catch {}
      try { unlinkSync(outJsonl); } catch {}
      traKhoa(ctx.paths.stateDir);
    }
  },
};
