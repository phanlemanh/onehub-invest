// Móc nạp cho phép đo HT98: bọc matchXaCuCoTienTo của cây, không sửa tệp. Chế độ ở globalThis.__HT98.
//   moi: hàm của cây · cu: hàm trước vòng · so: chạy cả hai · hong: hàm của cây, riêng một chữ bài trả sai một xã.
// Nạp bằng --import kèm HT98_HONG (md5 chữ bài) và HT98_SAI (mã xã) thì đứng sẵn ở chế độ hong, dùng cho ca cấy của sau-gop.
import { createHash } from "node:crypto";
import { registerHooks } from "node:module";
import { cu } from "./ham-cu.mjs";
export const md5 = (t) => createHash("md5").update(t).digest("hex");
const E = process.env;
export const S = (globalThis.__HT98 = { che: E.HT98_HONG ? "hong" : "moi", cu, md5, dich: E.HT98_HONG ?? null, sai: E.HT98_SAI ?? null, goi: 0, co: 0, lech: 0, ms: 0, chu: null });
registerHooks({ load(url, ctx, next) {
  const r = next(url, ctx);
  if (!url.endsWith("/pipeline/lib/dvhc.mjs")) return r;
  const goc = String(r.source), ten = "export function matchXaCuCoTienTo(";
  if (goc.split(ten).length !== 2) throw new Error("không thấy đúng một hàm để bọc");
  return { ...r, source: goc.replace(ten, "function matchCay(") + `
export function matchXaCuCoTienTo(t, b) { const S = globalThis.__HT98, x = performance.now();
  let a = S.che === "cu" ? S.cu(t, b) : matchCay(t, b);
  S.ms += performance.now() - x; S.goi++;
  if (S.che === "hong" && b?.size && S.md5(t) === S.dich) a = S.sai;
  if (a) S.co++; if (S.chu) S.chu.add(t);
  if (S.che === "so" && S.cu(t, b) !== a) S.lech++; return a; }
export const __thanCay = matchCay.toString();` };
} });
