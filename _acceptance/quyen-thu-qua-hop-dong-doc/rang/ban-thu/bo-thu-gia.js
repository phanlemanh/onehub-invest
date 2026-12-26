// bo-thu-gia.js — thay collectors/index.js trong hộp thử: cli.js và scheduler.js là mã thật, chỉ phần gọi nhà cung cấp là giả.
// Mỗi lần collect() chạy là một lời gọi ghi vào sổ. BT12_SO_LO = số lô chi tiết S01 có hàng; BT12_SAU_LO_1 = tệp chạy ngay sau lô 1.
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { COLLECTORS as THAT } from "./index-that.js";

const maCua = (id) => (/^s\d\d-/.test(id) ? id.slice(0, 3).toUpperCase() : /-(discovery|listing)$/.test(id) ? "S01" : /-research$/.test(id) ? "S02" : id);
const gia = (c) => ({
  ...c,
  async collect(ctx) {
    const lo = /-listing$/.test(c.id);
    appendFileSync(process.env.BT12_SO, `${JSON.stringify({ nguon: maCua(c.id), lo })}\n`);
    let n = 0;
    if (lo) {
      const tep = `${ctx.paths.stateDir}/bt12-lo`;
      n = existsSync(tep) ? Number(readFileSync(tep, "utf8")) : 0;
      writeFileSync(tep, String(n + 1));
    }
    const items = lo && n >= Number(process.env.BT12_SO_LO ?? 1) ? [] : [{ source: c.id, sourceId: `gia-${n}`, kind: "gia", fetchedAt: new Date().toISOString(), payload: { n } }];
    if (lo && n === 0 && process.env.BT12_SAU_LO_1) execFileSync(process.execPath, [process.env.BT12_SAU_LO_1], { stdio: "inherit" });
    if (/-discovery$/.test(c.id)) ctx.log("page 1: 1 cards");
    return { items, coverage: { discovered: items.length, captured: items.length, failed: 0, methods: { gia: items.length } } };
  },
});
const s16 = THAT.get("s16-thuoc-tinh");
// S17 còn nháp nên chưa có bộ thu: thêm một bộ giả mang mã S17 để thử lệnh gõ tay.
export const COLLECTORS = new Map([...THAT, ["s17-nhap", { ...s16, id: "s17-nhap", nguon: "S17" }]].map(([id, c]) => [id, gia(c)]));
