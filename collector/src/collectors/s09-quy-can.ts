/**
 * S09 — quỹ căn (endpoint kênh S09, POST theo mẫu body cấu hình; mỗi dự án quét trang từ 0
 * tới đủ meta.total). Port từ research-local/s09-quy-can/thu-quy-can.mjs (B4,
 * claudedp-2411-3) vào khuôn Collector theo claudedp-0112-2 giai đoạn 2.
 *
 * Điểm khuôn giữ nguyên từ bản thu: payload nguyên văn {code,data,meta}; item
 * rỗng vẫn ghi; TRANG ĐÁNH TỪ 0; nhịp qua ctx.rateLimit; 403/429 → ném lỗi
 * tiền tố «CHAN-<mã>:» (cli.ts ánh xạ thoát 45); 5xx/mạng thử lại 3 lần
 * (5s/15s/30s) rồi ghi meta.loi đi tiếp. Khoá một-bộ-một-lúc do CLI giữ
 * Khoá một-bộ-một-lúc tự giữ trong stateDir.
 *
 * Cấu hình tầng A (env local, không default trong code — luật 5):
 *   S09_CHANNEL_BASE   — gốc API kênh S09 (TRỌN tiền tố)
 *   S09_QUY_CAN_DU_AN  — đường dẫn TSV danh sách dự án (id\tten\tslug\ttinh)
 * Trần: S09_QUY_CAN_GIOI_HAN (số lời tối đa/lượt, không đặt = không trần).
 */
import type { Collector, RawItem, CollectContext } from "../core/types.js";

const CH = () => process.env.S09_CHANNEL_BASE ?? "";
const TSV = () => process.env.S09_QUY_CAN_DU_AN ?? "";
// Endpoint + mẫu body là cấu hình tầng A (từ điển tên nguồn ghi các cụm này
// dưới mã S17 — bản thân endpoint là kênh công khai dùng chung của S09).
const EP_INVENTORIES = () => process.env.S09_EP_INVENTORIES ?? "";
const EP_BODY_MAU = () => process.env.S09_EP_BODY_MAU ?? ""; // có chỗ <id>
const GIOI_HAN = () => {
  const n = Number(process.env.S09_QUY_CAN_GIOI_HAN ?? 0);
  return n > 0 ? n : null;
};
const SIZE = 200;
const NHAP_MS = 3000;
const TRA_LAI = [5000, 15000, 30000];

const ngu = (ms: number) => new Promise((r) => setTimeout(r, ms));

type KetQua = { j: Record<string, unknown> | null; status: number; loi?: string; soGui: number };

/** GỌI MỘT LỜI — ném {CHAN} khi 403/429; thử lại cho mạng/5xx NHƯNG KHÔNG BAO GIỜ
 *  gửi quá nganSach (0312-23 lần 2: goiMotLan biết ngân sách còn lại — trần là
 *  số lần gửi tối đa, cả lời thử lại). soGui = số lần gửi HTTP thật. */
async function goiMotLan(
  ch: string, duong: string, than: string, signal: AbortSignal,
  ctx: CollectContext, nganSach: number,
): Promise<KetQua> {
  for (let lucThu = 0; ; lucThu++) {
    try {
      const r = await fetch(ch + duong, {
        method: "POST",
        headers: { "user-agent": "oneinvest-collector", accept: "application/json", "content-type": "application/json" },
        body: than,
        signal,
      });
      const text = await r.text();
      if (r.status === 429 || r.status === 403) {
        throw Object.assign(new Error(`CHAN-${r.status}: endpoint kênh S09`), { CHAN: r.status });
      }
      let j: Record<string, unknown> | null = null;
      try { j = JSON.parse(text) as Record<string, unknown>; } catch { /* payload lạ → j null */ }
      // 0312-23 lần 3: 5xx là lời HỎNG — ghi loi tường minh (trước đây meta.loi null),
      // collect đếm vào failed + nêu dự án hỏng trong notes
      if (r.status >= 500) return { j: null, status: r.status, loi: `HTTP ${r.status}`, soGui: lucThu + 1 };
      return { j, status: r.status, soGui: lucThu + 1 };
    } catch (e) {
      const chan = (e as { CHAN?: number })?.CHAN;
      if (chan) throw e;
      // hết ngân sách thì không thử lại nữa — tổng gửi không vượt trần
      if (lucThu + 1 >= nganSach || lucThu >= TRA_LAI.length) {
        ctx.log(`endpoint kênh S09 lỗi mạng: ${String((e as Error)?.message ?? e)} (đã gửi ${lucThu + 1}/${nganSach} theo ngân sách)`);
        return { j: null, status: 0, loi: String((e as Error)?.message ?? e), soGui: lucThu + 1 };
      }
      await ngu(TRA_LAI[lucThu]);
    }
  }
}

const hom = (j: Record<string, unknown> | null): unknown[] =>
  Array.isArray(j?.data) ? (j.data as unknown[]) : [];

/** Đọc TSV danh sách dự án (bỏ dòng đầu) → [{id}] — thiếu tệp thì ném. */
export function docDanhSachDuAn(tsvPath: string): { id: string }[] {
  const raw = fs.readFileSync(tsvPath, "utf8");
  const dong = raw.split("\n").filter(Boolean);
  return dong.slice(1).map((l) => ({ id: l.split("\t")[0] }));
}

import fs from "node:fs";
import { join } from "node:path";
import { statSync, utimesSync, unlinkSync } from "node:fs";

// Khoá một-bộ-một-lúc trong stateDir (cùng API kênh S09 với lượt khác — nợ zk-2811-4)
function layKhoa(stateDir: string): void {
  const f = join(stateDir, "s09-quy-can.khoa");
  if (fs.existsSync(f)) {
    const tuoiPhut = (Date.now() - fs.statSync(f).mtimeMs) / 60000;
    if (tuoiPhut < 30) throw new Error(`S09 đang có lượt chạy (khoá mới ${tuoiPhut.toFixed(0)} phút) — một-bộ-một-lúc`);
  }
  fs.writeFileSync(f, JSON.stringify({ script: "s09-quy-can", startedAt: new Date().toISOString() }));
}
function beatKhoa(stateDir: string): void {
  const f = join(stateDir, "s09-quy-can.khoa");
  if (fs.existsSync(f)) fs.utimesSync(f, new Date(), new Date());
}
function traKhoa(stateDir: string): void {
  const f = join(stateDir, "s09-quy-can.khoa");
  if (fs.existsSync(f)) fs.unlinkSync(f);
}

export const s09QuyCan: Collector = {
  id: "s09-danh-ba", // khớp bộ nạp import-s09-danh-ba (đòi đúng nguồn này)
  schemaVersion: 16, // kind quy-can thuộc DC v16
  description: "S09 — quỹ căn theo dự án (endpoint kênh S09, POST, trang từ 0)",
  // BT12 nấc 1: mã sổ cho cổng quyền thu — null nếu bộ thu không phải nguồn trong sổ.
  nguon: "S09",
  // Khoá một-bộ-một-lúc tự giữ trong collect() qua stateDir (như s10/s16).
  requestsPerSecond: 1 / NHAP_MS * 1000, // một lời mỗi ~3 s
  async collect(ctx: CollectContext): Promise<{ items: RawItem[]; coverage: import("../core/types.js").CoverageReport }> {
    const ch = CH();
    const tsv = TSV();
    const gioiHan = GIOI_HAN();
    if (!ch.trim()) throw new Error("thiếu env S09_CHANNEL_BASE (tầng A — cấu hình local)");
    if (!tsv.trim()) throw new Error("thiếu env S09_QUY_CAN_DU_AN (đường dẫn TSV danh sách dự án)");
    const ep = EP_INVENTORIES();
    const mau = EP_BODY_MAU();
    if (!ep.trim() || !mau.includes("<id>")) {
      throw new Error("thiếu env S09_EP_INVENTORIES / S09_EP_BODY_MAU (mẫu body có chỗ <id>) — cấu hình local");
    }
    layKhoa(ctx.paths.stateDir);
    try {
    const duAn = docDanhSachDuAn(tsv);
    ctx.log(`${duAn.length} dự án · trần ${gioiHan ?? "không"}`);
    const items: RawItem[] = [];
    const loiNguon: string[] = [];
    let soLoi = 0, soLuoc = 0;
    const tinh = { duAnCoCan: 0, tongCanNguon: 0, tongCanNhan: 0 };
    let biChan: number | null = null;
    let catTran: string | null = null; // 0312-23 lần 2: dự án chưa thu/thu dở khi cắt vì trần

    for (let viTri = 0; viTri < duAn.length; viTri++) {
      const d = duAn[viTri];
      let trang = 0, daLay = 0, tong = 0;
      try {
      while (true) {
        const nganSachCon = gioiHan ? gioiHan - soLuoc : Number.MAX_SAFE_INTEGER;
        if (nganSachCon <= 0) break;
        beatKhoa(ctx.paths.stateDir);
        await ctx.rateLimit.take();
        const r = await goiMotLan(ch, `${ep}?page=${trang}&size=${SIZE}`,
          mau.replace("<id>", JSON.stringify(d.id)), AbortSignal.timeout(20_000), ctx, nganSachCon);
        soLuoc += r.soGui; // trần đếm cả lời thử lại — goiMotLan tự chặn theo ngân sách
        if (r.loi) {
          // 0312-23 lần 3: lời hỏng (5xx/mạng hết thử lại) phải ĐẾM vào failed
          // và nêu dự án hỏng trong notes — không được im lặng như lượt lành
          soLoi++;
          loiNguon.push(`dự án ${d.id} hỏng: ${r.loi} (trang ${trang})`);
        }
        const ds = hom(r.j);
        tong = Number((r.j?.meta as { total?: number } | undefined)?.total ?? 0);
        items.push({
          source: "s09-danh-ba", kind: "quy-can", sourceId: d.id, fetchedAt: new Date().toISOString(),
          meta: { duAnId: d.id, trang, size: SIZE, soCanNhan: ds.length, tongNguon: tong, loi: r.loi ?? null },
          payload: r.j,
        });
        daLay += ds.length;
        if (!ds.length || daLay >= tong || r.status !== 200) break;
        trang++;
        await ngu(NHAP_MS);
      }
      } catch (e) {
        const chan = (e as { CHAN?: number })?.CHAN;
        if (!chan) throw e;
        // 403/429: NÉM KÈM phần đã thu + coverage notes nêu rõ phần chưa thu —
        // lượt dừng không được mất items, phần cắt không bị hiểu là hết căn
        biChan = chan;
        const chuaThu = duAn.slice(viTri + 1).map((x) => x.id);
        const cat = [`chưa thu (bị chặn tại đây): ${chuaThu.join(", ") || "(không còn)"}`,
          `dự án đang thu dở: ${d.id} trang ${trang} nhận ${daLay}/${tong}`];
        const coverage = {
          discovered: items.length, captured: items.length, failed: soLoi,
          methods: { "ep-danh-muc-can": soLuoc } as Record<string, number>,
          notes: [
            `quỹ căn ${duAn.length} dự án (danh sách TSV) · nhịp ${NHAP_MS}ms · trang từ 0 · payload nguyên văn`,
            ...loiNguon, `bị chặn HTTP ${chan}`, ...cat,
          ],
        };
        throw Object.assign(new Error(`CHAN-${chan}: endpoint kênh S09 (giữ ${items.length} item đã thu)`),
          { items, coverage });
      }
      if (tong > 0) { tinh.duAnCoCan++; tinh.tongCanNguon += tong; }
      tinh.tongCanNhan += daLay;
      if (gioiHan && soLuoc >= gioiHan) {
        // cắt vì trần phải KHAI RÕ dự án chưa thu/thu dở — không hiểu nhầm là hết căn
        const chuaThu = duAn.slice(viTri + 1).map((x) => x.id);
        catTran = `CẮT vì trần ${gioiHan} lời (${soLuoc} lần gửi): chưa thu [${chuaThu.join(", ") || "(không còn)"}]` +
          ` · ${d.id} thu được ${daLay}/${tong || "?"} căn trang ${trang}`;
        ctx.log(catTran);
        break;
      }
    }
    const coverage = {
      discovered: items.length, captured: items.length, failed: soLoi,
      methods: { "ep-danh-muc-can": soLuoc },
      notes: [
        `quỹ căn ${duAn.length} dự án (danh sách TSV) · nhịp ${NHAP_MS}ms · trang từ 0 · payload nguyên văn`,
        ...loiNguon, ...(biChan ? [`bị chặn HTTP ${biChan}`] : []),
        ...(catTran ? [catTran] : []),
      ],
    };
    void biChan;
    return { items, coverage };
    } finally { traKhoa(ctx.paths.stateDir); }
  },
};
// tra khoá sau collect — bọc quanh bằng Proxy gọi cuối: đơn giản hơn, gọi tra ngay sau vòng
// (collect trả xong là khoá mở; scheduler chỉ còn ghi snapshot)

