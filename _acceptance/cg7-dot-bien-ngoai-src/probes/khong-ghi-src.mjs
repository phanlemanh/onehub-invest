// khong-ghi-src.mjs — CG7b E1: chạy app/tests/can-gia-tot-invest.test.tsx trong khi quét app/src và app/tests (trừ đúng
// app/tests/_cg7-mut) mỗi 20 ms; đếm mọi đường dẫn KHÔNG ẨN không có trong ảnh chụp trước lượt, kể cả đường biến mất giữa
// hai lần stat. Đường ẩn (một đoạn bắt đầu bằng «.») là quy ước tệp tạm của các test khác trong kho, các bộ quét đã chịu được
// (ca TA-AC, TT-AC «dưới tải sinh-xoá tệp ẩn») — chúng chạy song song trong lượt chấm nên không tính.
// Exit 0 khi bản hiện tại sinh 0 đường lạ VÀ đối chứng (bản test của d8cd6079d, trước sửa) sinh ≥ 1 đường lạ tên cg7-mut-*.
// Tệp đối chứng nằm trong app/tests/_cg7-mut/ (gitignore) — lượt bị giết giữa chừng không để lại test chạy được.
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const ROOT = join(import.meta.dirname, "../../..");
const APP = join(ROOT, "app");
const MUT = join(APP, "tests/_cg7-mut");
const VUNG = [join(APP, "src"), join(APP, "tests")];
const GOC_CU = process.env.CG7B_GOC_CU ?? "d8cd6079d";

function quet(dir, out) {
  let names;
  try { names = readdirSync(dir); } catch { out.add(dir.slice(ROOT.length + 1)); return out; }
  for (const n of names) {
    const p = join(dir, n);
    if (p === MUT) continue;
    out.add(p.slice(ROOT.length + 1));
    try { if (statSync(p).isDirectory()) quet(p, out); } catch { /* biến mất giữa readdir và stat: đường đã ghi ở trên */ }
  }
  return out;
}
const an = (p) => p.split("/").some((x) => x.startsWith("."));
const chup = () => new Set([...VUNG.reduce((s, d) => quet(d, s), new Set())].filter((p) => !an(p)));

async function chay(tepTest, db) {
  const truoc = chup();
  const la = new Set();
  const t = setInterval(() => { for (const p of chup()) if (!truoc.has(p)) la.add(p); }, 20);
  const code = await new Promise((res) => {
    const c = spawn("bash", ["../db/db-thu.sh", db, "--chay", "node", "--import", "tsx", "--test", "--test-concurrency=1", tepTest], { cwd: APP, stdio: ["ignore", "ignore", "inherit"] });
    c.on("exit", (k) => res(k));
  });
  clearInterval(t);
  for (const p of chup()) if (!truoc.has(p)) la.add(p);
  return { code, la: [...la] };
}

// Dọn tệp đối chứng sót của lượt trước (lượt bị giết giữa chừng).
rmSync(join(MUT, "doi-chung.test.tsx"), { force: true });

const hien = await chay("tests/can-gia-tot-invest.test.tsx", "oneinvest_suite_cg7b_e1");
console.log(`bản hiện tại: test exit ${hien.code} · đường lạ không ẩn dưới app/src, app/tests: ${hien.la.length}`);
for (const f of hien.la) console.log(`  ${f}`);

try { execFileSync("git", ["cat-file", "-e", `${GOC_CU}^{commit}`], { cwd: ROOT, stdio: "ignore" }); }
catch { console.error(`LỆCH:\nkhông có commit đối chứng ${GOC_CU} trong kho (clone nông?) — không đo được chiều đỏ`); process.exit(1); }
mkdirSync(MUT, { recursive: true });
const tepCu = join(MUT, "doi-chung.test.tsx");
// Bản cũ import ../src/… theo vị trí app/tests; đặt ở _cg7-mut thì nâng một bậc.
writeFileSync(tepCu, execFileSync("git", ["show", `${GOC_CU}:app/tests/can-gia-tot-invest.test.tsx`], { cwd: ROOT, encoding: "utf8" })
  .replaceAll('"../src/', '"../../src/').replaceAll('"../../CONTEXT.md"', '"../../../CONTEXT.md"').replace('join(import.meta.dirname, "../src")', 'join(import.meta.dirname, "../../src")').replace('join(import.meta.dirname, "../src/lib")', 'join(import.meta.dirname, "../../src/lib")'));
let cu;
try { cu = await chay("tests/_cg7-mut/doi-chung.test.tsx", "oneinvest_suite_cg7b_e1dc"); } finally { rmSync(tepCu, { force: true }); }
const cuMut = cu.la.filter((p) => basename(p).startsWith("cg7-mut-"));
console.log(`đối chứng ${GOC_CU}: đường lạ ${cu.la.length}, trong đó cg7-mut-* ${cuMut.length}`);

const loi = [];
if (hien.code !== 0) loi.push(`tệp test CG7 đỏ (exit ${hien.code})`);
if (hien.la.length > 0) loi.push(`bản hiện tại sinh ${hien.la.length} đường lạ dưới app/src, app/tests: ${hien.la.join(", ")}`);
if (cuMut.length === 0) loi.push(`đối chứng ${GOC_CU} không bị bắt — thước không thấy lỗi gốc`);
if (loi.length) { console.error(`LỆCH:\n${loi.join("\n")}`); process.exit(1); }
console.log("KHỚP: bản hiện tại không ghi vào app/src, app/tests; bản trước sửa bị bắt");
