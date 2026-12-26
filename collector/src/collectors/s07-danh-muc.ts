/**
 * S07 — danh mục dự án (DAZ3): driver mỏng quanh bộ chạy đã kiểm chiến đấu
 * (chay-lo.js + ham-trang.js trong thư mục state local — thư mục đó mang
 * .host tầng A nên KHÔNG dời vào kho; viết tay từng dòng trong runner đã
 * qua 26 lượt, giữ nguyên). Bộ chạy tự có: khoá (.khoa → thoát 4), trần nấc
 * (20–120 lời), cooldown 24h sau 403 (Mạnh 2811-11), phát hiện phiên đăng
 * nhập → thoát 5, snapshot tự ghi mỗi lượt.
 *
 * collect(ctx): spawn ego-browser với wrapper nạp chay-lo.js từ thư mục
 * state (env S07_STATE_DIR — tầng cấu hình local); items trả rỗng vì raw
 * do bộ chạy tự ghi (không nhân đôi snapshot); coverage.notes mang mã thoát
 * + lý do. Mã thoát bộ chạy: 0 trơn · 1 lỗi · 3 đang nghỉ · 4 trùng lượt ·
 * 5 bị chặn/thấy-đăng-nhập.
 *
 * Cấu hình: env S07_STATE_DIR (bắt buộc — thiếu thì ném trước khi spawn).
 * Trần: timeout ngoài 60 phút (bọc trong spawn; nấc 0 có thể ~60 s/lời).
 */
import { spawnSync } from "node:child_process";
import { readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Collector, CollectContext } from "../core/types.js";

const STATE_DIR = () => process.env.S07_STATE_DIR ?? "";
const TIMEOUT_MS = () => {
  const n = Number(process.env.S07_TIMEOUT_MS ?? 0);
  return n > 0 ? n : 3_600_000; // 60 phút
};

export const s07DanhMuc: Collector = {
  id: "s07-danh-muc",
  description: "S07 — danh mục dự án (driver mỏng quanh bộ chạy có cooldown 24h)",
  // BT12 nấc 1: mã sổ cho cổng quyền thu — S07 có trong sổ và đang tạm dừng,
  // lệnh gõ tay phải bị chặn (thiết kế nêu đích danh S07, S16).
  nguon: "S07",
  requestsPerSecond: 1 / 45, // nấc 0: 30–60 s/lời
  async collect(ctx: CollectContext): Promise<{ items: never[]; coverage: import("../core/types.js").CoverageReport }> {
    const stateDir = STATE_DIR();
    if (!stateDir.trim()) throw new Error("thiếu env S07_STATE_DIR (thư mục state S07 — tầng cấu hình local)");
    const wrapper = [
      `const W = ${JSON.stringify(stateDir)};`,
      `const mod = await import(W + "/chay-lo.js");`,
      `void mod;`,
    ].join("\n");
    const tep = join(tmpdir(), `s07-wrapper-${Date.now()}.mjs`);
    writeFileSync(tep, wrapper);
    ctx.log("chạy bộ chạy S07 qua ego-browser… (timeout 60 phút)");
    const kq = spawnSync(process.env.S07_EGO_CMD ?? "ego-browser", ["nodejs"], {
      input: readFileSync(tep, "utf8"),
      timeout: TIMEOUT_MS(),
      encoding: "utf8",
      env: { ...process.env },
    });
    try { unlinkSync(tep); } catch { /* tmp — bỏ qua */ }
    const ma = kq.status ?? 1;
    const lyDo: Record<number, string> = {
      0: "lượt trơn",
      1: "lỗi bộ chạy",
      3: "đang nghỉ cooldown",
      4: "có lượt khác đang chạy",
      5: "bị chặn 403/429 hoặc thấy dấu đăng nhập",
    };
    const chuoi = lyDo[ma] ?? `mã ${ma}`;
    ctx.log(`bộ chạy thoát ${ma} — ${chuoi}`);
    const ghiChu = [`ego exit ${ma}: ${chuoi}`];
    if (ma === 5) ghiChu.push("đã nghỉ 24h theo luật 2811-11; lượt kế sau khi hết cooldown");
    if (ma === 3) ghiChu.push("đang cooldown — lượt kế sau khi hết");
    // 0112-2 vòng 2: NÉM để scheduler giữ '.partial' — không sinh snapshot 0-item
    // cạnh snapshot bộ chạy tự ghi (đúng loại thư mục rỗng 1711-1(b) chặn).
    throw Object.assign(
      new Error(`S07 ${chuoi} (exit ${ma}) — raw do bộ chạy tự ghi, không sinh snapshot rỗng`),
      { SKIP_RONG: true, maThoat: ma },
    );
  },
};
