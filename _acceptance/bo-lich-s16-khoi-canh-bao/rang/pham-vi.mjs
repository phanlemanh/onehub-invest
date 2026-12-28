// HT93 AC-4: hàng chỉ sửa đúng chỗ đã khai. Đứng ở nhánh của hàng khi chưa gộp: xét tới HEAD; còn lại so hai commit cố định của moc.json.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DAY = path.dirname(fileURLToPath(import.meta.url));
const KHO = path.resolve(DAY, "../../..");
const NHANH = "fix/bo-lich-s16-khoi-canh-bao";
const JOB = "scripts/lib/canh-bao/job.mjs";
/** Danh sách viết trước khi sửa mã. */
const DUOC = [JOB, "scripts/canh-bao-job.test.mjs", "scripts/canh-bao-bo-lich-s16.test.mjs", "docs/ops/canh-bao-day.md"];
const PHU = ["docs/superpowers/specs/2026-12-26-bo-lich-s16-khoi-canh-bao-design.md", "PRODUCT-MAP.md", "LO-TRINH.html"];
const HO_SO = "_acceptance/bo-lich-s16-khoi-canh-bao/";

const git = (kho, ...a) => execFileSync("git", ["-C", kho, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trimEnd();
const thu = (f) => {
  try {
    return f();
  } catch {
    return null;
  }
};
const dongTep = (chu) => chu.split("\n").filter(Boolean);

/** Lỗi phạm vi của phần nhánh thêm so với `nen` (commit main đã nằm trong nhánh), gồm từng commit riêng của nhánh, trừ commit gộp. */
function xet(kho, nen, dau) {
  const tep = new Set(dongTep(git(kho, "diff", "--name-only", "--no-renames", nen, dau)));
  for (const c of dongTep(git(kho, "rev-list", "--no-merges", dau, `^${nen}`)))
    for (const f of dongTep(git(kho, "show", "--format=", "--name-only", "--no-renames", c))) tep.add(f);
  const loi = [...tep].filter((f) => !DUOC.includes(f) && !PHU.includes(f) && !f.startsWith(HO_SO)).map((f) => `tệp ngoài danh sách: ${f}`);
  const thieu = DUOC.filter((f) => !tep.has(f));
  if (thieu.length) loi.push(`tệp khai mà không sửa: ${thieu.join(", ")}`);
  const so = git(kho, "diff", "--numstat", nen, dau, "--", JOB).split("\t");
  if (so[0] !== "0" || so[1] !== "2") loi.push(`${JOB}: thêm ${so[0] || 0} bỏ ${so[1] ?? 0} dòng, mong thêm 0 bỏ 2`);
  return { loi, tep: [...tep] };
}

/** Chiều đỏ trên kho tạm. */
function tuKiem() {
  const d = mkdtempSync(path.join(os.tmpdir(), "ht93-pham-vi-"));
  try {
    const g = (...a) => git(d, "-c", "user.name=ht93", "-c", "user.email=ht93@example.invalid", "-c", "core.hooksPath=/dev/null", ...a);
    const chot = (o) => {
      for (const [f, c] of Object.entries(o)) {
        mkdirSync(path.dirname(path.join(d, f)), { recursive: true });
        writeFileSync(path.join(d, f), c);
      }
      g("add", "-A");
      g("commit", "-qm", "x");
      return g("rev-parse", "HEAD");
    };
    const DM = "scripts/dead-man.test.mjs";
    const KY = "_acceptance/don-bao-dong-gia/contract.md";
    git(d, "init", "-q", "-b", "main");
    const goc = chot({ [JOB]: "a\nb\nc\nd\n", [DUOC[1]]: "1\n", [DUOC[3]]: "1\n", [DM]: "1\n", "khac.txt": "1\n", [KY]: "1\n" });
    g("checkout", "-qb", "viec");
    const dung = chot({ [JOB]: "a\nd\n", [DUOC[1]]: "2\n", [DUOC[2]]: "2\n", [DUOC[3]]: "2\n" });
    let ok = true;
    const ca = (ten, nen, dau, mong) => {
      const { loi } = xet(d, nen, dau);
      const dat = mong === null ? loi.length === 0 : loi.some((l) => l.includes(mong));
      console.log(`  kho tạm, ${ten}: ${dat ? "đúng" : "SAI"} — ${loi.join(" · ") || "không lỗi"}`);
      ok &&= dat;
    };
    ca("bản đúng", goc, dung, null);
    ca("sửa dead-man.test.mjs", goc, chot({ [DM]: "2\n" }), DM);
    ca("sửa dead-man.test.mjs rồi hoàn lại", goc, chot({ [DM]: "1\n" }), DM);
    g("reset", "-q", "--hard", dung);
    ca("thêm một dòng vào job.mjs", goc, chot({ [JOB]: "a\nd\ne\n" }), JOB);
    g("reset", "-q", "--hard", dung);
    ca("sửa hồ sơ đã ký", goc, chot({ [KY]: "2\n" }), KY);
    g("checkout", "-q", "main");
    const mainMoi = chot({ "khac.txt": "2\n", [DM]: "3\n" });
    g("checkout", "-q", "-B", "viec", dung);
    g("merge", "-q", "--no-edit", "main");
    ca("lấy main về giữa chừng", mainMoi, g("rev-parse", "HEAD"), null);
    return ok;
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
}

const thoat = (ma, chu) => {
  console.log(chu);
  process.exit(ma);
};
if (!tuKiem()) thoat(1, "KHÔNG ĐẠT pham-vi: phép so sai trên kho tạm");

const moc = JSON.parse(readFileSync(path.join(DAY, "moc.json"), "utf8"));
const coMain = thu(() => git(KHO, "rev-parse", "--verify", "origin/main^{commit}"));
const daGop = coMain !== null && thu(() => git(KHO, "merge-base", "--is-ancestor", "HEAD", "origin/main")) !== null;
let nen;
let dau;
let kieu;
if (git(KHO, "branch", "--show-current") === NHANH && coMain && !daGop) {
  [nen, dau, kieu] = [git(KHO, "merge-base", "HEAD", "origin/main"), git(KHO, "rev-parse", "HEAD"), "nhánh của hàng, tới HEAD"];
  const ban = git(KHO, "status", "--porcelain", "--", "scripts", "docs/ops");
  if (ban) thoat(1, `KHÔNG ĐẠT pham-vi: còn sửa chưa commit: ${ban}`);
} else {
  [nen, dau, kieu] = [moc.nen, moc.chot, "hai commit cố định của moc.json"];
  for (const c of [nen, dau])
    if (!c || thu(() => git(KHO, "cat-file", "-e", `${c}^{commit}`)) === null) thoat(2, `không đo được: thiếu commit ${c ?? "(chưa ghi)"}`);
}
const { loi, tep } = xet(KHO, nen, dau);
console.log(`${kieu}: ${nen.slice(0, 9)}..${dau.slice(0, 9)}, ${tep.length} tệp`);
for (const f of tep.filter((x) => !x.startsWith(HO_SO))) console.log(`  ${f}`);
if (loi.length) thoat(1, `KHÔNG ĐẠT pham-vi: ${loi.join(" · ")}`);
console.log("ĐẠT pham-vi");
