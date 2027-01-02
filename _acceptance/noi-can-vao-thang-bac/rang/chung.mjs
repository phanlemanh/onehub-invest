// chung.mjs — DO5: đồ dùng chung của các phép đo trong rang/.
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

export const GOC = fileURLToPath(new URL("../../..", import.meta.url));
const pg = createRequire(new URL("../../../pipeline/package.json", import.meta.url))("pg");
export const git = (...a) => execFileSync("git", a, { cwd: GOC, encoding: "utf8", maxBuffer: 64 << 20 });

/** Thước không đo được gì: thoát 2, không đỏ không xanh. */
export class KhongKetLuan extends Error {}

/** Chạy một phép đo trên DB của riêng lượt. `fn({ c, hang, can })`; `can(đúng?, chữ)` ghi một điều phải đạt. */
export async function phepDo(ten, fn) {
  const url = process.env.DATABASE_URL ?? "", loi = [];
  if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(url)) { console.log(`${ten}: cần DB của riêng lượt (oneinvest_suite_*)`); process.exit(2); }
  const c = new pg.Client({ connectionString: url });
  const can = (ok, chu) => { console.log(`${ok ? "đạt" : "ĐỎ"}: ${chu}`); if (!ok) loi.push(chu); return Boolean(ok); };
  try {
    await c.connect();
    await fn({ c, can, hang: async (sql, p = []) => (await c.query(sql, p)).rows });
    console.log(loi.length ? `${ten}: ${loi.length} chỗ ĐỎ` : `${ten}: XANH`);
    process.exitCode = loi.length ? 1 : 0;
  } catch (e) {
    console.log(`${ten}: ${e instanceof KhongKetLuan ? "không kết luận được" : "lỗi"}: ${e.stack ?? e.message}`);
    process.exitCode = e instanceof KhongKetLuan ? 2 : 1;
  } finally { await c.query("ROLLBACK").catch(() => {}); await c.end().catch(() => {}); }
}

/** Khoảng thay đổi của DO5: [từ, tới]. Chưa gộp: từ merge-base tới cây đang chấm (tới = null). Đã gộp: commit gộp và cha thứ nhất của nó. */
export function khoang() {
  const goc = git("merge-base", "HEAD", "origin/main").trim(), tep = "db/migrations/194_noi_can_vao_thang_bac.sql";
  if (!git("ls-tree", "--name-only", goc, tep).trim()) return [goc, null];
  const gop = git("log", "--first-parent", "-m", "--diff-filter=A", "--format=%H", "-1", goc, "--", tep).trim();
  if (!gop) throw new KhongKetLuan("không tìm được commit đưa 194 vào main");
  return [git("rev-parse", `${gop}^1`).trim(), gop];
}
export const tepTai = (ref, tep) => (ref ? git("show", `${ref}:${tep}`) : execFileSync("cat", [tep], { cwd: GOC, encoding: "utf8", maxBuffer: 64 << 20 }));
