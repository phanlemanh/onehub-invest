// cong-tac-gom-tin.mjs — GT17: bật, tắt hai công tắc gom tin S03 có kiểm điều kiện (lib/gom-tin-cong-tac.mjs).
//   node cong-tac-gom-tin.mjs hai-tang|doi-gia bat|tat --ly-do «…» [--thu]
// Mặc định COMMIT; `--thu` kiểm điều kiện rồi ROLLBACK. Có hiệu lực từ lượt nạp S03 kế tiếp.
// Thoát: 0 đã ghi (hay --thu đủ điều kiện) · 1 lỗi · 2 sai cờ (trước khi mở DB) · 3 thiếu điều kiện, không ghi gì.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { CONG_TAC, HO_SO_CAN_KY, doiCongTac } from "./lib/gom-tin-cong-tac.mjs";

const [congTac, trangThai, ...co] = process.argv.slice(2);
const sai = (loi) => { console.error(`cong-tac-gom-tin: ${loi}`); process.exit(2); };
// Cờ lạ hay tham số thừa thì dừng: `--dry-run` hay `--thu` gõ sai mà bị lờ đi là bật thật.
let lyDo = null, thu = false;
while (co.length) {
  const x = co.shift();
  if (x === "--thu") thu = true;
  else if (x === "--ly-do" && lyDo === null) lyDo = co.shift()?.trim() ?? "";
  else sai(`không nhận «${x}»; chỉ có --ly-do «…» (một lần, trong nháy) và --thu`);
}
if (!Object.hasOwn(CONG_TAC, congTac ?? "")) sai(`công tắc phải là ${Object.keys(CONG_TAC).join(" | ")}`);
if (!["bat", "tat"].includes(trangThai)) sai("trạng thái phải là bat | tat");
if (!lyDo || lyDo.startsWith("--")) sai("cần --ly-do «…» (ghi vào ops_audit)");

/** Hồ sơ chưa ký ở chính cây đang chạy lệnh (đọc không được cũng là chưa ký). */
const hoSoThieu = HO_SO_CAN_KY.filter((slug) => {
  try {
    return !/^status:\s*signed-off\s*$/m.test(readFileSync(new URL(`../_acceptance/${slug}/contract.md`, import.meta.url), "utf8"));
  } catch { return true; }
});

/** Cây đang chạy là checkout chính (không phải worktree), HEAD đã nằm trong origin/main và pipeline/ không có sửa dở. */
const git = (...a) => spawnSync("git", ["-C", fileURLToPath(new URL("..", import.meta.url)), ...a], { encoding: "utf8" });
const thuMuc = git("rev-parse", "--path-format=absolute", "--git-dir", "--git-common-dir").stdout.trim().split("\n");
const cayChinh = thuMuc.length === 2 && thuMuc[0] === thuMuc[1]
  && git("merge-base", "--is-ancestor", "HEAD", "origin/main").status === 0
  && git("status", "--porcelain", "--", "pipeline").stdout === "";

const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
await c.connect();
try {
  await c.query("BEGIN");
  const kq = await doiCongTac(c, { congTac, bat: trangThai === "bat", lyDo, hoSoThieu, cayChinh });
  console.log(`trước: ${JSON.stringify(kq.truoc)}`);
  if (kq.id === null) {
    await c.query("ROLLBACK");
    for (const t of kq.thieu) console.error(`KHÔNG BẬT — ${t.ma}: ${t.loi}`);
    process.exitCode = 3;
  } else {
    await c.query(thu ? "ROLLBACK" : "COMMIT");
    console.log(thu ? `--thu: đủ điều kiện, ROLLBACK, không ghi` : `${CONG_TAC[congTac]} → ${trangThai} (dòng ${kq.id}); có hiệu lực từ lượt nạp S03 kế tiếp`);
  }
} catch (e) {
  await c.query("ROLLBACK").catch(() => {});
  console.error(e);
  process.exitCode = 1;
} finally {
  await c.end();
}
