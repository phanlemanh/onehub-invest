#!/usr/bin/env node
// diff-vong.mjs — BT5 so-luot-chay-s06 E11 (AC-7): vòng không đổi tệp job nào. Đo giữa ĐÚNG hai sha ghi trong diff-vong.json, không dùng HEAD
// hay origin/main, nên chạy ở cây nào sau này cũng ra cùng kết quả.
//   node diff-vong.mjs               chấm: hai sha của vòng, kho giả, đối chứng · 0 đạt, 1 đỏ, 2 thiếu sha hay thiếu tệp ghi
//   node diff-vong.mjs --ghi         ghi { goc, cuoi } sau lần lấy main cuối và sau mỗi bản sửa mã
//   node diff-vong.mjs --con-moi     1 khi mã đã đổi sau lần ghi
//   node diff-vong.mjs --doi-chung   chiều đỏ: một commit cũ có sửa tệp job phải bị bắt (thoát 1)
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DAY = path.dirname(fileURLToPath(import.meta.url));
const KHO = path.resolve(DAY, "../../..");
const TEP_GHI = path.join(DAY, "../diff-vong.json");
const CAM = /^(scripts|collector|pipeline\/cron)\//;
const MIGRATION = "db/migrations/178_so_luot_chay.sql";
// Commit đã ở main, sửa scripts/chotot-daily.sh (#456).
const COMMIT_CU = "1d28065d97ae26734f31ac2cfc6ba5bb6be14702";
const NGOAI_MA = [".", ":(exclude)_acceptance", ":(exclude)docs", ":(exclude)LO-TRINH.html", ":(exclude)PRODUCT-MAP.md"];

class Loi extends Error {
  constructor(cau, ma) {
    super(cau);
    this.ma = ma;
  }
}
const git = (kho, ...a) => execFileSync("git", ["-C", kho, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trimEnd();
const dung = (kho, ...a) => spawnSync("git", ["-C", kho, ...a], { stdio: "ignore" }).status === 0;
const maCuoi = (kho) => git(kho, "log", "-1", "--format=%H", "HEAD", "--", ...NGOAI_MA);

/** Chấm một cặp sha. Ném Loi khi đỏ; trả số tệp đổi khi đạt. */
function cham(kho, { goc, cuoi }) {
  for (const sha of [goc, cuoi]) if (!dung(kho, "cat-file", "-e", `${sha}^{commit}`)) throw new Loi(`không có commit ${sha} trong kho`, 2);
  if (!dung(kho, "merge-base", "--is-ancestor", goc, cuoi)) throw new Loi("sha gốc không phải tổ tiên của sha cuối", 1);
  const tep = git(kho, "diff", "-z", "--no-renames", "--name-only", goc, cuoi).split("\0").filter(Boolean);
  const cham = tep.filter((t) => CAM.test(t));
  if (cham.length) throw new Loi(`SLC-AC-7 vòng đổi tệp job: ${cham.join(", ")}`, 1);
  if (!tep.includes(MIGRATION)) throw new Loi(`diff giữa hai sha không có ${MIGRATION}: đang đo nhầm chỗ`, 1);
  return tep.length;
}

/** Kho giả: nhánh có lấy main mang bản sửa scripts/ của hàng khác thì xanh; chính nhánh sửa hay dời tệp ra khỏi scripts/ thì đỏ. */
function khoGia() {
  const kho = mkdtempSync(path.join(tmpdir(), "slc-diff-"));
  const ghi = (tep, chu) => {
    mkdirSync(path.dirname(path.join(kho, tep)), { recursive: true });
    writeFileSync(path.join(kho, tep), chu);
  };
  const commit = (cau) => {
    git(kho, "add", "-A");
    git(kho, "-c", "user.name=thu", "-c", "user.email=thu@thu.test", "-c", "core.hooksPath=/dev/null", "commit", "-q", "-m", cau);
  };
  const vong = () => {
    const cuoi = maCuoi(kho);
    return { goc: git(kho, "merge-base", "main", cuoi), cuoi };
  };
  const doi = () => {
    try {
      cham(kho, vong());
    } catch (e) {
      if (e.message.startsWith("SLC-AC-7 ")) return;
    }
    throw new Loi("kho giả: vòng đổi tệp job mà không bị bắt", 1);
  };
  try {
    git(kho, "init", "-q", "-b", "main");
    ghi("scripts/job.sh", "echo mot\necho hai\necho ba\n");
    commit("goc");
    git(kho, "checkout", "-q", "-b", "vong");
    ghi(MIGRATION, "SELECT 1;\n");
    commit("ma cua vong");
    git(kho, "checkout", "-q", "main");
    ghi("scripts/job.sh", "echo mot\necho hai\necho ba\necho hang-khac\n");
    commit("hang khac");
    git(kho, "checkout", "-q", "vong");
    git(kho, "-c", "user.name=thu", "-c", "user.email=thu@thu.test", "-c", "core.hooksPath=/dev/null", "merge", "-q", "--no-edit", "main");
    cham(kho, vong());
    // Mỗi thư mục cấm một ca riêng, hoàn lại rồi mới thử thư mục sau: phép diff cộng dồn nên để chung thì ca sau xanh nhờ ca trước.
    for (const duong of ["collector/src/a.ts", "pipeline/cron/a.plist"]) {
      ghi(duong, "x\n");
      commit(duong);
      doi();
      git(kho, "reset", "-q", "--hard", "HEAD^");
    }
    cham(kho, vong());
    git(kho, "mv", "scripts/job.sh", "doi-cho.sh");
    commit("doi cho");
    doi();
    ghi("scripts/job.sh", "echo khac\n");
    commit("sua");
    doi();
  } finally {
    rmSync(kho, { recursive: true, force: true });
  }
}

const doiChung = () => cham(KHO, { goc: `${COMMIT_CU}^`, cuoi: COMMIT_CU });

function main([co]) {
  if (co === "--doi-chung") {
    doiChung();
    throw new Loi("đối chứng lọt: commit cũ sửa tệp job mà không bị bắt", 3);
  }
  if (co === "--ghi") {
    git(KHO, "fetch", "-q", "origin", "main");
    const cuoi = maCuoi(KHO);
    if (dung(KHO, "merge-base", "--is-ancestor", cuoi, "origin/main")) throw new Loi("mã của vòng đã ở origin/main: ghi lúc này là mất sha gốc", 1);
    const cap = { goc: git(KHO, "merge-base", "origin/main", cuoi), cuoi };
    cham(KHO, cap);
    writeFileSync(TEP_GHI, `${JSON.stringify(cap, null, 2)}\n`);
    return `đã ghi ${cap.goc.slice(0, 9)} → ${cap.cuoi.slice(0, 9)}`;
  }
  if (co !== undefined && co !== "--con-moi") throw new Loi(`cờ lạ: ${co}`, 2);
  if (!existsSync(TEP_GHI)) throw new Loi("chưa có diff-vong.json: chạy --ghi", 2);
  const cap = JSON.parse(readFileSync(TEP_GHI, "utf8"));
  if (co === "--con-moi") {
    if (cap.cuoi !== maCuoi(KHO)) throw new Loi("diff-vong.json cũ: mã đã đổi sau lần ghi", 1);
    return "diff-vong.json còn khớp mã";
  }
  const so = cham(KHO, cap);
  khoGia();
  let bat = false;
  try {
    doiChung();
  } catch (e) {
    if (!e.message.startsWith("SLC-AC-7 ")) throw e;
    bat = true;
  }
  if (!bat) throw new Loi("đối chứng lọt: commit cũ sửa tệp job mà không bị bắt", 1);
  return `SLC-AC-7 đạt: ${so} tệp đổi, không tệp job nào · kho giả và đối chứng đạt`;
}

try {
  console.log(main(process.argv.slice(2)));
} catch (e) {
  console.error(e.message);
  process.exitCode = e.ma ?? 1;
}
