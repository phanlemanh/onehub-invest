// e4.mjs — AC-4: từ commit gốc tới commit chốt, hai tệp test chỉ đổi số trần, chú thích và khối báo quá trần; không tệp mã nào khác đổi.
// Neo vào rang/moc.json, không neo vào main: hàng sau sửa hợp lệ các tệp này không làm hồ sơ đỏ. Chiều đỏ chạy trên kho git giả.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { GOC, KDM, MOC, POSTS, git, ket, thay } from "./chung.mjs";

const HO_SO = /^(_acceptance\/tran-ca-test-theo-so-do\/|_acceptance\/so-gioi-han\.tsv$|docs\/|PRODUCT-MAP\.md$|LO-TRINH\.html$)/;
// Khối được thêm, đúng từng chữ, mỗi dòng đúng một lần.
const THEM = [
  "const TRAN_LUOT = 2_700_000;",
  '  if (r.error?.code === "ETIMEDOUT") {',
  '    assert.fail(`quá trần ${TRAN_LUOT / 1000} giây: lượt con «${args.join(" ")}» bị cắt vì hết giờ, chưa kết luận được về mã:\\n${`${r.stdout}${r.stderr}`.slice(-1500)}`);',
  "  }",
].join("\n").split("\n");
const chuan = (s) => s.split("\n").filter((l) => !/^\s*\/\//.test(l)).map((l) => l.replace(/\btimeout: (?:[\d_]+|TRAN_LUOT)(?=\s*\})/g, "timeout: «trần»"));

/** Dòng lệch của một tệp sau khi bỏ chú thích và thay số trần bằng ký hiệu. */
function lechTep(tep, cu, moi) {
  const a = chuan(cu);
  const b = chuan(moi);
  if (tep === KDM) {
    const i = b.indexOf(THEM[0]);
    if (i < 0) return [`${tep}: thiếu dòng «${THEM[0]}»`];
    b.splice(i, 1);
    const j = b.indexOf(THEM[1]);
    if (j < 0 || THEM.slice(1).some((d, k) => b[j + k] !== d)) return [`${tep}: khối báo quá trần khác bản liệt sẵn`];
    b.splice(j, 3);
  }
  const loi = [];
  for (let i = 0; i < Math.max(a.length, b.length) && loi.length < 3; i++) {
    if (a[i] !== b[i]) { loi.push(`${tep}: dòng đổi ngoài trần và chú thích: ${(b[i] ?? "(mất dòng)").trim() || "(dòng trống)"}`); if (a.length !== b.length) break; }
  }
  return loi;
}
function loiE4(kho, moc, main) {
  if (!moc.chot) return ["moc.json chưa ghi commit chốt"];
  const so = (a, b) => git(kho, "diff", "--name-only", a, b).split("\n").filter((t) => t && !HO_SO.test(t));
  const doi = so(moc.goc, moc.chot);
  const loi = doi.filter((t) => t !== POSTS && t !== KDM).map((t) => `tệp ngoài vùng đổi: ${t}`);
  for (const t of [POSTS, KDM]) {
    if (!doi.includes(t)) loi.push(`${t}: không đổi — thiếu phần của hồ sơ`);
    else loi.push(...lechTep(t, git(kho, "show", `${moc.goc}:${t}`), git(kho, "show", `${moc.chot}:${t}`)));
  }
  // Chưa vào main thì phần nhánh đổi so với main cũng phải đúng như ở commit chốt.
  if (spawnSync("git", ["-C", kho, "merge-base", "--is-ancestor", moc.chot, main]).status !== 0) {
    for (const t of so(git(kho, "merge-base", "HEAD", main).trim(), "HEAD")) if (t !== POSTS && t !== KDM) loi.push(`tệp ngoài vùng do nhánh này đổi (nhánh chưa vào main): ${t}`);
    for (const t of [POSTS, KDM]) if (git(kho, "show", `HEAD:${t}`) !== git(kho, "show", `${moc.chot}:${t}`)) loi.push(`${t} ở HEAD khác bản ở commit chốt (nhánh chưa vào main)`);
  }
  return loi;
}

const DIR = mkdtempSync(path.join(tmpdir(), "ht78-e4-"));
process.on("exit", () => rmSync(DIR, { recursive: true, force: true }));
let n = 0;
/** Kho giả: main có bản gốc, nhánh có bản chốt cộng một chỗ hỏng. Chuỗi kết nối bị thay để hook quét khoá không chặn commit. */
function khoGia(hong) {
  const k = path.join(DIR, String(++n));
  mkdirSync(k);
  const sach = (s) => s.replace(/postgres:\/\/[^"\s`]*/g, "postgres://gia");
  const tep = (rev) => ({ [POSTS]: sach(git(GOC, "show", `${rev}:${POSTS}`)), [KDM]: sach(git(GOC, "show", `${rev}:${KDM}`)), "_acceptance/config.yaml": "suite: 180\n" });
  const ghi = (b) => { for (const [t, nd] of Object.entries(b)) { mkdirSync(path.dirname(path.join(k, t)), { recursive: true }); writeFileSync(path.join(k, t), nd); } git(k, "add", "-A"); git(k, "commit", "-qm", "x"); return git(k, "rev-parse", "HEAD").trim(); };
  git(k, "init", "-q", "-b", "main"); git(k, "config", "user.email", "t@t"); git(k, "config", "user.name", "t");
  const goc = ghi(tep(MOC.goc));
  git(k, "checkout", "-qb", "nhanh");
  const moi = tep(MOC.chot);
  hong?.(moi);
  return loiE4(k, { goc, chot: ghi(moi) }, "main");
}
const O = [
  ["sửa một assert", (b) => { b[POSTS] = thay(b[POSTS], "assert.equal(offerB.n_reposts, 1);", "assert.ok(offerB.n_reposts);"); }, /test-posts\.test\.mjs: .*assert\.ok\(offerB\.n_reposts\);/],
  ["đổi tham số lượt con", (b) => { b[KDM] = thay(b[KDM], 'const moLoc = chay("--pha", "mo-loc");', 'const moLoc = chay("--pha", "khong-sua");'); }, /khu-vuc\.test\.mjs: .*const moLoc = chay\("--pha", "khong-sua"\);/],
  ["thêm return sớm", (b) => { b[KDM] = thay(b[KDM], "  const khongSua = chay(", "  return;\n  const khongSua = chay("); }, /khu-vuc\.test\.mjs: .*: return;/],
  ["đặt skip", (b) => { b[POSTS] = thay(b[POSTS], 'test("AC-6 bait gap tính lại", { timeout', 'test("AC-6 bait gap tính lại", { skip: true, timeout'); }, /test-posts\.test\.mjs: .*AC-6 bait gap tính lại", \{ skip: true/],
  ["đổi câu của khối quá trần", (b) => { b[KDM] = thay(b[KDM], 'r.error?.code === "ETIMEDOUT"', "r.status === null"); }, /khối báo quá trần khác bản liệt sẵn/],
  ["sửa config.yaml", (b) => { b["_acceptance/config.yaml"] = "suite: 240\n"; }, /^tệp ngoài vùng đổi: _acceptance\/config\.yaml$/],
];
const loi = loiE4(GOC, MOC, "origin/main");
if (MOC.chot) {
  const sach = khoGia(null);
  if (sach.length) loi.push(`tự kiểm: kho giả không hỏng phải xanh: ${JSON.stringify(sach)}`);
  for (const [ten, hong, mong] of O) {
    const l = khoGia(hong);
    if (!l.some((x) => mong.test(x))) loi.push(`tự kiểm: «${ten}» không đỏ đúng chỗ: ${JSON.stringify(l)}`);
  }
}
ket("E4", loi, `${MOC.goc.slice(0, 9)}..${MOC.chot.slice(0, 9)}: chỉ số trần, chú thích, khối báo quá trần; ${O.length} bản hỏng đỏ đúng chỗ`);
