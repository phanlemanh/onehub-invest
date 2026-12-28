// Phần chính của sau-ho-so-moi.sh. Hàng chưa gộp: xét cây đang đứng. Đã gộp: xét bản chép đứng ở commit gộp của hàng (main đi tiếp thì bằng
// chứng của sáu hồ sơ cũ đi là chuyện thường, không phải lỗi của hàng này).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { chay, cuoi, khoTam, ROOT, songSong } from "./kho-tam.mjs";
import { khoangHang, SAU } from "./khoang-hang.mjs";

const KIT = process.env.HT99_FEATURE_LOOP ?? join(homedir(), ".claude/plugins/cache/delivery-loop/feature-loop/3.10.0");
const XET = join(KIT, "scripts/pr-san-sang.mjs");
if (!existsSync(XET)) { console.log(`PROBE HONG: không thấy lệnh xét bằng chứng của kit ở ${XET}`); process.exit(2); }
let hong = 0;
const kiem = (dk, dong, out = "") => { console.log(`${dk ? "đạt" : "HỎNG"} ${dong}`); if (!dk) { hong++; if (out) console.log(cuoi(out, 900)); } };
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
    const ma = Object.entries(ghim?.evals_exit ?? {}), sai = ma.filter(([, v]) => v !== 0);
    const may = [...readFileSync(join(cay, "_acceptance", s, "evals.yaml"), "utf8").matchAll(/^ {2}- id: (\S+)[\s\S]*?^ {4}executor: (\S+)/gm)].filter((x) => /^(test|script)$/.test(x[2])).map((x) => x[1]);
    const thieu = may.filter((e) => !(e in (ghim?.evals_exit ?? {})));
    kiem(ma.length > 0 && sai.length === 0 && thieu.length === 0, `${s} · dòng ghim mới nhất: ${ma.length} phép đo máy, ${sai.length} khác 0, ${thieu.length} thiếu`, JSON.stringify({ sai, thieu }));
  }
  // tự kiểm: hạ commit ghim của một hồ sơ về trước khi sửa thì phải bị bắt
  const t = join(kho.dir, "_acceptance", SAU[0], "evidence-report.md"), cu = base;
  writeFileSync(t, readFileSync(t, "utf8").replace(/^verified_commit:.*$/m, `verified_commit: ${cu}`));
  kho.git("add", "-A"); kho.git("commit", "--quiet", "-m", "ha pin");
  const r = await xet(kho.dir, SAU[0]);
  kiem(r.ma !== 0, `tự kiểm: hạ commit ghim của ${SAU[0]} → bị bắt (thoát ${r.ma})`, r.out);
} finally { kho.xoa(); }
console.log(hong ? `SAU HO SO DO (${hong})` : "SAU HO SO OK");
process.exit(hong ? 1 : 0);
