// Phần chính của sau-ho-so-moi.sh. Hàng chưa gộp: xét cây đang đứng. Đã gộp: xét bản chép đứng ở commit gộp của hàng (main đi tiếp thì bằng
// chứng của sáu hồ sơ cũ đi là chuyện thường, không phải lỗi của hàng này).
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { chay, cuoi, khoTam, ROOT, songSong } from "./kho-tam.mjs";
import { khoangHang, SAU } from "./khoang-hang.mjs";

const KIT = process.env.HT99_FEATURE_LOOP ?? join(homedir(), ".claude/plugins/cache/delivery-loop/feature-loop/3.10.0");
const XET = join(KIT, "scripts/pr-san-sang.mjs");
if (!existsSync(XET)) { console.log(`PROBE HONG: không thấy lệnh xét bằng chứng của kit ở ${XET}`); process.exit(2); }
let hong = 0;
const kiem = (dk, dong, out = "") => { console.log(`${dk ? "đạt" : "HỎNG"} ${dong}`); if (!dk) { hong++; if (out) console.log(cuoi(out, 900)); } };
// Lệnh xét của kit bỏ qua mọi tệp dưới _acceptance/ nên không thấy một hồ sơ còn ghim ở bản phép đo cũ. Phần này xét riêng: từ commit ghim tới
// cây đang xét, không tệp phép đo nào của hồ sơ được đổi — probes/, evals.yaml, bảng soát, và thư viện của HT99 mà phép đo ấy nạp.
const commitGhim = (cay, s) => readFileSync(join(cay, "_acceptance", s, "evidence-report.md"), "utf8").match(/^verified_commit:\s*([0-9a-f]{40})/m)?.[1] ?? "";
function phepDoDoi(cay, s) {
  const p = join(cay, "_acceptance", s, "probes"), chu = readdirSync(p).filter((f) => /\.(mjs|sh)$/.test(f)).map((f) => readFileSync(join(p, f), "utf8")).join("\n");
  const lib = [...new Set([...chu.matchAll(/chin-phep-do-cu-do-san\/probes\/lib\/[\w-]+\.mjs/g)].map((m) => `_acceptance/${m[0]}`))];
  try {
    return execFileSync("git", ["-C", cay, "diff", "--name-only", commitGhim(cay, s), "--", `_acceptance/${s}/probes`, `_acceptance/${s}/evals.yaml`, `_acceptance/${s}/soat-tien-trinh.md`, ...lib],
      { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).split("\n").filter(Boolean);
  } catch (e) { return [`không đọc được commit ghim: ${String(e.stderr ?? e).split("\n")[0]}`]; }
}
const { daGop, base, dau } = khoangHang(ROOT);
const kho = khoTam("ht99-sau-");
try {
  let cay = ROOT, goc = "origin/main";
  if (daGop) { cay = join(kho.goc, "luc-gop"); kho.git("worktree", "add", "--quiet", "--detach", cay, dau); goc = base; }
  const xet = (d, s) => chay("node", [XET, "--root", d, "--slug", s, "--chi-xet"], { cwd: d });
  const kq = await songSong(SAU.flatMap((s) => [() => xet(cay, s), () => chay("bash", ["scripts/pre-merge-check.sh", ".", "--slug", s, "--base", goc], { cwd: cay })]), 6);
  for (const [i, s] of SAU.entries()) {
    const [m, l] = [kq[2 * i], kq[2 * i + 1]];
    kiem(m.ma === 0, `${s} · bằng chứng còn mới`, m.out);
    kiem(l.ma === 0, `${s} · lưới trước khi gộp 0 vi phạm`, l.out);
    const dong = readFileSync(join(cay, "_acceptance", s, "run-log.jsonl"), "utf8").split("\n").filter(Boolean).map((x) => { try { return JSON.parse(x); } catch { return {}; } });
    const ghim = dong.filter((x) => x.kind === "repin").pop();
    const doi = phepDoDoi(cay, s), vc = commitGhim(cay, s);
    kiem(doi.length === 0 && ghim?.sha === vc, `${s} · ghim ở ${vc.slice(0, 9)}, không tệp phép đo nào đổi sau đó`, [`dòng ghim: ${ghim?.sha}`, ...doi].join("\n"));
    const ma = Object.entries(ghim?.evals_exit ?? {}), sai = ma.filter(([, v]) => v !== 0);
    const may = [...readFileSync(join(cay, "_acceptance", s, "evals.yaml"), "utf8").matchAll(/^ {2}- id: (\S+)[\s\S]*?^ {4}executor: (\S+)/gm)].filter((x) => /^(test|script)$/.test(x[2])).map((x) => x[1]);
    const thieu = may.filter((e) => !(e in (ghim?.evals_exit ?? {})));
    kiem(ma.length > 0 && sai.length === 0 && thieu.length === 0, `${s} · dòng ghim mới nhất: ${ma.length} phép đo máy, ${sai.length} khác 0, ${thieu.length} thiếu`, JSON.stringify({ sai, thieu }));
  }
  // tự kiểm: trả commit ghim của từng hồ sơ về trước khi sửa thì phải bị bắt
  for (const s of SAU) {
    const t = join(kho.dir, "_acceptance", s, "evidence-report.md");
    writeFileSync(t, readFileSync(t, "utf8").replace(/^verified_commit:.*$/m, `verified_commit: ${base}`));
    const d = phepDoDoi(kho.dir, s);
    kiem(commitGhim(kho.dir, s) === base && d.length > 0 && d.every((f) => f.startsWith("_acceptance/")), `tự kiểm: ghim ${s} ở ${base.slice(0, 9)} → bị bắt (${d.length} tệp phép đo đổi sau đó)`, d.join("\n"));
  }
} finally { kho.xoa(); }
console.log(hong ? `SAU HO SO DO (${hong})` : "SAU HO SO OK");
process.exit(hong ? 1 : 0);
