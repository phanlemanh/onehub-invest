#!/usr/bin/env node
// diff-vong.mjs — BT7 hang-viec-chay-bong-s06 E7 (AC-7): vòng không đổi tệp nào trong scripts/, collector/, pipeline/cron/, không thêm dòng nào mang tên nguồn thật,
// không đổi bốn tệp thử của BT5 và BT6. Đo giữa ĐÚNG hai sha ghi trong diff-vong.json, không dùng HEAD hay origin/main.
//   node diff-vong.mjs                    chấm · 0 đạt, 1 đỏ, 2 thiếu sha hay thiếu tệp ghi
//   node diff-vong.mjs --ghi [sha nền]    ghi { goc, cuoi } sau lần lấy main cuối và sau mỗi bản sửa mã; cây phải sạch. Nền mặc định là chỗ rẽ khỏi origin/main;
//                                         nhánh đứng trên một hàng chưa gộp thì nêu sha đầu nhánh của hàng ấy, sha phải chứa chỗ rẽ
//   node diff-vong.mjs --con-moi          1 khi mã đã đổi sau lần ghi
// Danh sách tên rút từ migration đã commit nên chỉ có S01–S06; tên S07 trở đi không nằm trong kho, phép này không dò được.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { findSourceNames, sourceRegistrySeeds } from "../../../scripts/lib/tier-a-source-names.mjs";

const DAY = path.dirname(fileURLToPath(import.meta.url));
const KHO = path.resolve(DAY, "../../..");
const TEP_GHI = path.join(DAY, "../diff-vong.json");
const CAM = /^(scripts|collector|pipeline\/cron)\//;
const TEP_THU = new Set(["so-luot-chay", "so-luot-chay-thuan", "so-luot-chay-moi-job", "so-luot-chay-moi-job-thuan"].map((t) => `pipeline/scripts/${t}.test.mjs`));
const MIGRATION = "db/migrations/185_hang_viec.sql";
// Hai trang máy sinh từ hồ sơ của mọi hàng: chữ ở đó không phải của vòng này.
const TRANG_SINH = [":(exclude)LO-TRINH.html", ":(exclude)PRODUCT-MAP.md"];
const NGOAI_MA = [".", ":(exclude)_acceptance", ":(exclude)docs", ...TRANG_SINH];

class Loi extends Error {
  constructor(cau, ma = 1) {
    super(cau);
    this.ma = ma;
  }
}
const git = (kho, ...a) => execFileSync("git", ["-C", kho, ...a], { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] }).trimEnd();
const dung = (kho, ...a) => spawnSync("git", ["-C", kho, ...a], { stdio: "ignore" }).status === 0;
const tach0 = (chu) => chu.split("\0").filter(Boolean);

/** Tệp cấm mà vòng đổi: xét từng commit không phải commit gộp, cộng chênh lệch ròng (bắt phần sửa nằm trong chính commit gộp). */
function kiemTep(kho, { goc, cuoi }) {
  const tep = new Set(tach0(git(kho, "diff", "-z", "--no-renames", "--name-only", goc, cuoi)));
  const so = tep.size;
  for (const c of git(kho, "rev-list", "--no-merges", `${goc}..${cuoi}`).split("\n").filter(Boolean)) {
    for (const t of tach0(git(kho, "diff-tree", "-z", "-r", "--no-commit-id", "--no-renames", "--name-only", c))) tep.add(t);
  }
  const la = [...tep].filter((t) => CAM.test(t) || TEP_THU.has(t));
  if (la.length) throw new Loi(`HVB-AC-7 vòng đổi tệp không được đổi: ${la.join(", ")}`);
  if (!tep.has(MIGRATION)) throw new Loi(`diff giữa hai sha không có ${MIGRATION}: đang đo nhầm chỗ`);
  return so;
}

/** Dòng vòng thêm mà mang tên nguồn thật. Báo tệp và mã nguồn, không in dòng. */
function kiemTen(kho, { goc, cuoi }, ten) {
  if (ten.length === 0) throw new Loi("danh sách tên nguồn rỗng: phép dò không được chạy mù", 2);
  let tep = "";
  let so = 0;
  const trung = new Set();
  for (const dong of git(kho, "diff", "-U0", "--no-renames", "--no-color", goc, cuoi, "--", ".", ...TRANG_SINH).split("\n")) {
    if (dong.startsWith("+++ ")) tep = dong.slice(6);
    else if (dong.startsWith("+")) {
      so += 1;
      for (const t of findSourceNames(dong.slice(1), ten)) trung.add(`${tep} (${t.code})`);
    }
  }
  if (so === 0) throw new Loi("không đọc được dòng thêm nào: đang đo nhầm chỗ");
  if (trung.size) throw new Loi(`HVB-AC-7 dòng thêm chứa tên thật của nguồn: ${[...trung].join(", ")}`);
  return so;
}

/** Kho tạm: nhánh có lấy main mang bản sửa scripts/ của hàng khác thì xanh; nhánh tự đổi một tệp cấm, một tệp thử, hay thêm tên giả lập, thì đỏ gọi tên tệp. */
function khoGia() {
  const kho = mkdtempSync(path.join(tmpdir(), "hvb-diff-"));
  const ghi = (tep, chu) => {
    mkdirSync(path.dirname(path.join(kho, tep)), { recursive: true });
    writeFileSync(path.join(kho, tep), chu);
  };
  const cau = ["-c", "user.name=thu", "-c", "user.email=thu@thu.test", "-c", "core.hooksPath=/dev/null"];
  const commit = (loi) => {
    git(kho, "add", "-A");
    git(kho, ...cau, "commit", "-q", "-m", loi);
  };
  const vong = () => ({ goc: git(kho, "merge-base", "main", "HEAD"), cuoi: git(kho, "rev-parse", "HEAD") });
  const phaiDo = (ham, dau) => {
    try {
      ham();
    } catch (e) {
      if (e.message.startsWith(dau)) return;
      throw e;
    }
    throw new Loi(`kho tạm: đáng lẽ đỏ «${dau}» mà lại xanh`);
  };
  const TEN = [{ code: "S99", realName: "Nguon Gia Lap", labelVi: null }];
  const thu = [...TEP_THU][0];
  try {
    git(kho, "init", "-q", "-b", "main");
    ghi("scripts/hang-ngay.sh", "echo mot\n");
    ghi(thu, "// thu\n");
    commit("goc");
    git(kho, "checkout", "-q", "-b", "vong");
    ghi(MIGRATION, "SELECT 1;\n");
    commit("ma cua vong");
    git(kho, "checkout", "-q", "main");
    ghi("scripts/hang-ngay.sh", "echo mot\necho hang-khac\n");
    commit("hang khac");
    git(kho, "checkout", "-q", "vong");
    git(kho, ...cau, "merge", "-q", "--no-edit", "main");
    kiemTep(kho, vong());
    kiemTen(kho, vong(), TEN);
    for (const duong of ["scripts/hang-ngay.sh", "collector/src/a.ts", "pipeline/cron/a.plist", thu]) {
      ghi(duong, `${existsSync(path.join(kho, duong)) ? readFileSync(path.join(kho, duong), "utf8") : ""}x\n`);
      commit(duong);
      phaiDo(() => kiemTep(kho, vong()), `HVB-AC-7 vòng đổi tệp không được đổi: ${duong}`);
      git(kho, "reset", "-q", "--hard", "HEAD^");
    }
    ghi("pipeline/a.mjs", "// lay tu nguongialap\n");
    commit("ten");
    phaiDo(() => kiemTen(kho, vong(), TEN), "HVB-AC-7 dòng thêm chứa tên thật của nguồn: pipeline/a.mjs (S99)");
  } finally {
    rmSync(kho, { recursive: true, force: true });
  }
}

function main([co, nen]) {
  if (co === "--ghi") {
    if (git(KHO, "status", "--porcelain", "--", ...NGOAI_MA)) throw new Loi("cây còn tệp mã chưa commit");
    git(KHO, "fetch", "-q", "origin", "main");
    const cuoi = git(KHO, "rev-parse", "HEAD");
    if (dung(KHO, "merge-base", "--is-ancestor", cuoi, "origin/main")) throw new Loi("mã của vòng đã ở origin/main: ghi lúc này là mất sha gốc");
    const re = git(KHO, "merge-base", "origin/main", cuoi);
    const goc = nen === undefined ? re : git(KHO, "rev-parse", `${nen}^{commit}`);
    if (!dung(KHO, "merge-base", "--is-ancestor", re, goc) || !dung(KHO, "merge-base", "--is-ancestor", goc, cuoi)) throw new Loi("sha nền phải chứa chỗ rẽ khỏi main và nằm dưới HEAD");
    const cap = { goc, cuoi };
    kiemTep(KHO, cap);
    writeFileSync(TEP_GHI, `${JSON.stringify(cap, null, 2)}\n`);
    return `đã ghi ${cap.goc.slice(0, 9)} → ${cap.cuoi.slice(0, 9)}`;
  }
  if (co !== undefined && co !== "--con-moi") throw new Loi(`cờ lạ: ${co}`, 2);
  if (!existsSync(TEP_GHI)) throw new Loi("chưa có diff-vong.json: chạy --ghi", 2);
  const cap = JSON.parse(readFileSync(TEP_GHI, "utf8"));
  for (const sha of [cap.goc, cap.cuoi]) if (!dung(KHO, "cat-file", "-e", `${sha}^{commit}`)) throw new Loi(`không có commit ${sha} trong kho`, 2);
  if (co === "--con-moi") {
    if (!dung(KHO, "diff", "--quiet", cap.cuoi, "HEAD", "--", ...NGOAI_MA)) throw new Loi("diff-vong.json cũ: mã đã đổi sau lần ghi");
    return "diff-vong.json còn khớp mã";
  }
  if (!dung(KHO, "merge-base", "--is-ancestor", cap.goc, cap.cuoi)) throw new Loi("sha gốc không phải tổ tiên của sha cuối");
  khoGia();
  const tep = kiemTep(KHO, cap);
  const ten = sourceRegistrySeeds(KHO);
  const dong = kiemTen(KHO, cap, ten);
  return `HVB-AC-7 đạt: ${tep} tệp đổi, 0 tệp trong scripts/, collector/, pipeline/cron/ · bốn tệp thử BT5, BT6 nguyên · ${dong} dòng thêm, 0 dòng mang tên của ${ten.length} nguồn · kho tạm đạt`;
}

try {
  console.log(main(process.argv.slice(2)));
} catch (e) {
  console.error(e.message);
  process.exitCode = e.ma ?? 1;
}
