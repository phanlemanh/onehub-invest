// giu-nguyen.mjs: NB6 E9 (AC-9). Hai tệp test của NB2 so với commit gộp NB2 ở goc.txt: tệp pipeline 0 dòng đổi, tệp app 0 dòng assert đổi, mất hay thêm; rồi chạy trọn
// cả hai, đủ 13 và 7 ca. Chiều đỏ: bản sao tệp app chạy trên route lưu nhãn ghi saved_by machine cho phiên người, ca lưu qua route phải đỏ. Gọi từ do.sh AC-9.
import { execFileSync, spawn } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DAY = path.dirname(fileURLToPath(import.meta.url)), KHO = path.resolve(DAY, "../../..");
const APP = "app/tests/xuat-xu-nhan.test.tsx", PL = "pipeline/scripts/xuat-xu-nhan.itest.mjs", TAM = path.join(KHO, `app/tests/.nb6-do-${process.pid}.test.tsx`);
const doi = (dung, cau) => { if (!dung) throw new Error(`NB6-AC-9 ${cau}`); };
const doc = (tep) => readFileSync(path.join(KHO, tep), "utf8");
const thay = (chu, tu, sang) => { doi(chu.split(tu).length === 2, `bản sao phải đổi đúng một chỗ: ${tu}`); return chu.replace(tu, () => sang); };
const chay = (thuMuc, thamSo) => new Promise((xong) => {
  const p = spawn(process.execPath, [...thamSo], { cwd: path.join(KHO, thuMuc), env: process.env });
  let ra = "";
  for (const s of [p.stdout, p.stderr]) s.on("data", (x) => { ra += x; });
  p.on("close", (ma) => xong({ ma, ra, dat: [...ra.matchAll(/^ok \d+ - (NB2-AC-\d) (?!.*# SKIP)/gm)].map((m) => m[1]) }));
});
const TAP = ["--test", "--test-reporter=tap"];

try {
  const goc = doc(path.relative(KHO, path.join(DAY, "goc.txt"))).trim();
  const cu = (tep) => execFileSync("git", ["show", `${goc}:${tep}`], { cwd: KHO, encoding: "utf8", maxBuffer: 1 << 26 });
  const dongDo = (chu) => chu.split("\n").filter((d) => /\bassert\b/.test(d)).join("\n");
  const so = (moi) => doi(dongDo(moi) === dongDo(cu(APP)), "tệp test app của NB2 có dòng assert đổi, mất hay thêm");
  doi(doc(PL) === cu(PL), "tệp test pipeline của NB2 bị đổi");
  so(doc(APP));
  let mat = "";
  try { so(doc(APP).replace(/^.*\bassert\.equal\(.*\n/m, "")); } catch (e) { mat = e.message; }
  doi(mat.includes("có dòng assert đổi"), "chiều đỏ lọt: bớt một dòng assert mà không bị gọi tên");

  // Bản sao tệp test, route lưu nhãn dựng từ câu ghi «machine».
  writeFileSync(TAM, thay(doc(APP), 'const routeThat = async () => (await db(), (await import("../src/app/api/v1/ops/labels/route")) as Route)',
    `const routeThat = async () => (await db(), (await import(chep(ROUTE, [], { [LQ]: chep(LQ, [["SET saved_by = 'human'", "SET saved_by = 'machine'"]]) }))) as Route)`));
  const [a, p, d] = await Promise.all([
    chay("app", ["--import", "tsx", ...TAP, "tests/xuat-xu-nhan.test.tsx"]), chay("pipeline", [...TAP, "scripts/xuat-xu-nhan.itest.mjs"]),
    chay("app", ["--import", "tsx", ...TAP, "--test-name-pattern=^NB2-AC-1 lưu qua route", path.relative(path.join(KHO, "app"), TAM)]),
  ]);
  for (const [ten, k, it] of [[APP, a, 13], [PL, p, 7]]) {
    if (k.ma !== 0) console.error(k.ra.slice(-6000));
    doi(k.ma === 0 && k.dat.length >= it, `${ten}: mã ${k.ma}, ${k.dat.length} ca đạt, cần đủ ${it}`);
  }
  const nhom = new Set([...a.dat, ...p.dat]);
  doi([1, 2, 3, 4, 5, 6, 7, 8, 9].every((n) => nhom.has(`NB2-AC-${n}`)), `thiếu nhóm ca: chỉ có ${[...nhom].sort().join(", ")}`);
  if (!(d.ma !== 0 && /^not ok \d+ - NB2-AC-1 lưu qua route/m.test(d.ra) && /: người lưu|eval_labels_\w+_check/.test(d.ra))) {
    console.error(d.ra.slice(-3000));
    doi(false, "chiều đỏ lọt: route ghi «machine» cho phiên người mà ca NB2-AC-1 không đỏ vì người lưu");
  }
  console.log(`NB6-AC-9 đạt: ${a.dat.length} ca app, ${p.dat.length} ca pipeline, đủ chín nhóm; tệp pipeline 0 dòng đổi, tệp app 0 dòng assert đổi; route ghi «machine» cho phiên người thì ca NB2-AC-1 đỏ`);
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  rmSync(TAM, { force: true });
}
