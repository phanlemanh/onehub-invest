// ca-cu.mjs — E11 (AC-9): mười ca đã ký của công tắc nguồn. Chín ca giữ nguyên phần khẳng định và xanh; ca «DB lỗi» rời bảng, thay bằng E6, E9.
// Bản gốc để so là commit main ngay trước vòng này, nên sau khi gộp phép so vẫn có nghĩa.
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { GOC } from "./nha-gia.mjs";

const NEN = "1f98ef2bb";
const TEP = ["pipeline/scripts/cong-tac-that.test.mjs", "pipeline/scripts/cong-tac-that-v2.test.mjs"];
const GIU = {
  [TEP[0]]: ["TV2b (a):", "TV2b (b):", "TV2b (c)+(d):", "TV2b (f):", "TV2b: cổng script bash", "TV2b (nửa dương):"],
  [TEP[1]]: ["v2: vong-doi trả 3", "v2: vong-doi trả 2", "v2: vong-doi trả 0"],
};
const THAY = { [TEP[0]]: ["TV2b (e):"], [TEP[1]]: [] };

const loi = [];
const kiem = (dung, cau) => { console.log(`${dung ? "đúng" : "SAI"}: ${cau}`); if (!dung) loi.push(cau); };

/** {tên ca: [từng lời khẳng định, gộp khoảng trắng]}; tên ca đọc tới dấu nháy đóng. */
export function khangDinh(ma) {
  const ra = {};
  const moc = [...ma.matchAll(/^test\((["`'])(.*?)\1/gm)];
  moc.forEach((m, i) => {
    const than = ma.slice(m.index, moc[i + 1]?.index ?? ma.length);
    const ds = [];
    for (const a of than.matchAll(/\bassert\.\w+\(/g)) {
      let sau = 0;
      let j = a.index + a[0].length - 1;
      let nhay = null;
      for (; j < than.length; j++) {
        const k = than[j];
        if (nhay) { if (k === "\\") j++; else if (k === nhay) nhay = null; continue; }
        if (k === '"' || k === "'" || k === "`") nhay = k;
        else if (k === "(") sau++;
        else if (k === ")" && --sau === 0) break;
      }
      ds.push(than.slice(a.index, j + 1).replace(/\s+/g, " "));
    }
    ra[m[2]] = ds;
  });
  return ra;
}
const timCa = (o, dau) => Object.keys(o).filter((t) => t.startsWith(dau));

/** Các chỗ lệch giữa bản đang có và bản nền, gọi tên ca. */
export function soSanh(tep, nay, nen) {
  const ra = [];
  for (const dau of GIU[tep]) {
    const [a] = timCa(nay, dau);
    const [b] = timCa(nen, dau);
    if (!b) ra.push(`thước hỏng: bản nền không có ca «${dau}»`);
    else if (!a) ra.push(`thiếu ca «${dau}»`);
    else if (JSON.stringify(nay[a]) !== JSON.stringify(nen[b])) ra.push(`đổi khẳng định ở ca «${dau}»`);
  }
  return ra;
}

let giu = 0;
let thay = 0;
for (const tep of TEP) {
  const maNay = readFileSync(path.join(GOC, tep), "utf8");
  const nay = khangDinh(maNay);
  const nen = khangDinh(execFileSync("git", ["show", `${NEN}:${tep}`], { cwd: GOC, encoding: "utf8" }));
  const lech = soSanh(tep, nay, nen);
  kiem(lech.length === 0, `${path.basename(tep)}: ${GIU[tep].length} ca giữ, ${lech.length} chỗ lệch${lech.length ? ` (${lech.join("; ")})` : ""}`);
  for (const dau of THAY[tep]) {
    const roi = timCa(nay, dau).length === 0;
    kiem(roi, `ca «${dau}» đã rời bảng (thay bằng E6, E9)`);
    if (roi) thay++;
  }
  // Chiều đỏ: xoá một ca, và sửa một dòng khẳng định.
  const dau = GIU[tep][0];
  const [ten] = timCa(nay, dau);
  if (ten) {
    const { [ten]: _bo, ...thieu } = nay;
    kiem(soSanh(tep, thieu, nen).some((x) => x === `thiếu ca «${dau}»`), `chiều đỏ: xoá ca «${dau}» thì gọi tên ca`);
    kiem(soSanh(tep, { ...nay, [ten]: nay[ten].slice(1) }, nen).some((x) => x === `đổi khẳng định ở ca «${dau}»`), `chiều đỏ: bớt một khẳng định ở ca «${dau}» thì gọi tên ca`);
  }
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(process.execPath, ["--test", "--test-reporter=tap", tep], { cwd: GOC, encoding: "utf8", env, maxBuffer: 1 << 27 });
  const dat = r.stdout.split("\n").filter((l) => /^ok \d+ - /.test(l) && !/# (SKIP|TODO)/i.test(l)).map((l) => l.replace(/^ok \d+ - /, ""));
  const xanh = GIU[tep].filter((d) => dat.some((t) => t.startsWith(d)));
  giu += xanh.length;
  kiem(r.status === 0 && xanh.length === GIU[tep].length, `${path.basename(tep)}: ${xanh.length}/${GIU[tep].length} ca giữ xanh, mã ${r.status}`);
}
console.log(`${giu} giữ, ${thay} thay`);
kiem(giu === 9 && thay === 1, "9 giữ, 1 thay");
console.log(loi.length ? `CHƯA ĐẠT: ${loi.length} vế sai` : "ĐẠT");
process.exitCode = loi.length ? 1 : 0;
