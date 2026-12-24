#!/usr/bin/env node
// HT89 (AC-1): bộ cấy đột biến mới của thước GT5, không cần DB. Đọc mã ở ba thời điểm bằng git show, không chạm cây làm việc.
//   1 trên mã Mạnh đã ký, A của bản cấy cũ và mới bằng nhau từng byte; B bằng nhau sau khi bỏ đúng một dòng import khai dưới, in phần chênh;
//     sửa thêm một dòng ngoài import thì phép so B phải đỏ
//   2 bản cấy cũ hỏng ở B trên main (chính lỗi của hàng này); bản mới cấy được cả A, B trên main và trên nhánh GT17
//   3 bản làm hỏng qua `node --check`; A chỉ đổi một dòng và là dòng của công tắc GT5
//   4 neo mất hoặc khớp hai chỗ: thoát 2, thông điệp nêu neo, tệp không bị ghi
// Bản cấy cũ rút từ hai khối python của cong-tac.sh ở TRUOC, chạy nguyên văn.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const KY = "ecd12e8d7f9c4236a97dfbd22773134bcb2fe01e";    // verified_commit của báo cáo GT5
const TRUOC = "93fd5193bb612c34b0cc9c307893b97e782aa148"; // main trước HT89
const GT17 = process.env.HT89_GT17 ?? "20cc6a892d804fc19d36dca5454292525fb59176"; // đầu nhánh fix/doi-gia-cung-can-truoc-khi-bat (PR 855) lúc soạn
for (const [ten, sha] of [["mã đã ký", KY], ["main trước HT89, cũng là nguồn bản cấy cũ", TRUOC], ["nhánh GT17", GT17]]) {
  if (!/^[0-9a-f]{40}$/.test(sha) || spawnSync("git", ["cat-file", "-e", `${sha}^{commit}`]).status !== 0) { console.error(`KHÔNG ĐO ĐƯỢC: máy này thiếu commit ${ten} ${sha}`); process.exit(2); }
  console.log(`${ten}: ${sha}`);
}
const P = "_acceptance/khoa-gom-hai-tang/probes";
const TEP = { A: "pipeline/lib/gom-tin.mjs", B: "pipeline/transform-zalo.mjs" };
const TAM = mkdtempSync(join(tmpdir(), "ht89-"));
process.on("exit", () => rmSync(TAM, { recursive: true, force: true }));
const git = (r, t) => execFileSync("git", ["show", `${r}:${t}`], { encoding: "utf8", maxBuffer: 1 << 28 });
let truot = 0; let so = 0;
const xet = (ok, loi) => { so++; if (!ok) truot++; console.log(`${ok ? "ĐẠT" : "TRƯỢT"} ${loi}`); };

const CU = [...git(TRUOC, `${P}/cong-tac.sh`).matchAll(/<<'PY'[^\n]*\n([\s\S]*?)\nPY\n/g)].map((m) => m[1]);
if (CU.length !== 2) { console.error(`không rút được hai khối cấy cũ (thấy ${CU.length})`); process.exit(2); }
const cay = (cu, ten, ma) => {
  const t = join(TAM, `${cu ? "cu" : "moi"}-${ten}-${so}.mjs`); writeFileSync(t, ma);
  const r = cu ? spawnSync("python3", ["-c", CU[ten === "A" ? 0 : 1], t], { encoding: "utf8" })
    : spawnSync(process.execPath, [`${P}/gt5-cay-dot-bien.mjs`, ten, t], { encoding: "utf8" });
  return { ma: r.status, loi: r.stderr, ra: readFileSync(t, "utf8"), t };
};
// Phần chênh được khai của B: bản cũ chen maMoiDB ngay trong dòng import congTacGom, bản mới nối một dòng import maMoiHt89 cuối tệp. Bỏ đúng hai dòng
// ấy và quy hai tên về một; mọi dòng khác, kể cả dòng trống giữa tệp, phải trùng.
const KHAI = /^import \{ maMoi as (?:maMoiDB|maMoiHt89) \} from "\.\/lib\/gom-tin-ma\.mjs";$/;
const boKhai = (s) => { const bo = []; const giu = s.split("\n").filter((d) => !(KHAI.test(d) && bo.push(d))); return { bo, giu: giu.join("\n").replace(/maMoiDB|maMoiHt89/g, "maMoiX").trimEnd() }; };

for (const ten of ["A", "B"]) {
  const goc = git(KY, TEP[ten]); const cu = cay(true, ten, goc); const moi = cay(false, ten, goc);
  const nen = cu.ma === 0 && moi.ma === 0 && cu.ra !== goc;
  if (ten === "A") { xet(nen && cu.ra === moi.ra, `1A mã đã ký: bản cấy cũ và mới bằng nhau từng byte (mã ${cu.ma}, ${moi.ma})`); continue; }
  const [x, y] = [boKhai(cu.ra), boKhai(moi.ra)];
  xet(nen && x.bo.length === 1 && y.bo.length === 1 && x.giu === y.giu, `1B mã đã ký: bằng nhau sau khi bỏ một dòng import khai mỗi bên (mã ${cu.ma}, ${moi.ma})`);
  console.log(`   chênh, cũ : ${x.bo.join(" | ")}\n   chênh, mới: ${y.bo.join(" | ")}`);
  const pha = boKhai(moi.ra.replace("\nconst ", "\n const "));
  xet(pha.giu !== x.giu, "1C sửa thêm một dòng ngoài import thì phép so B đỏ");
}
const cuB = cay(true, "B", git(TRUOC, TEP.B));
xet(cuB.ma !== 0 && /AssertionError/.test(cuB.loi), `2 bản cấy cũ hỏng ở B trên main (mã ${cuB.ma}, đúng lỗi neo)`);
for (const [r, nhan] of [[TRUOC, "main"], [GT17, `nhánh GT17 ${GT17.slice(0, 9)}`]]) for (const ten of ["A", "B"]) {
  const goc = git(r, TEP[ten]); const m = cay(false, ten, goc);
  const cp = spawnSync(process.execPath, ["--check", m.t], { encoding: "utf8" }).status;
  const g = goc.split("\n"); const doi = m.ra.split("\n").slice(0, g.length).filter((d, i) => d !== g[i]);
  const dung = doi.length === 1 && (ten === "A" ? /CONG_TAC_GOM\}' ORDER BY id ASC/ : /: repostKey\(\{ \.\.\.pr, ma: .*maMoiHt89\(gatSo\(/).test(doi[0]);
  xet(m.ma === 0 && cp === 0 && dung, `3${ten} ${nhan}: cấy được (mã ${m.ma}), cú pháp ${cp === 0 ? "đúng" : "hỏng"}, đổi đúng ${doi.length} dòng cũ`);
}
for (const [ten, pha, n] of [["B", (s) => s.replace(": repostKey(pr, chuKhoaGom ? ", ": khoaMoi(pr, chuKhoaGom ? "), 0], ["B", (s) => `${s}\n// : repostKey(pr, chuKhoaGom ? \n`, 2],
  ["A", (s) => s.replace("ORDER BY id DESC", "ORDER BY id"), 0]]) {
  const goc = pha(git(TRUOC, TEP[ten])); const m = cay(false, ten, goc);
  xet(m.ma === 2 && m.ra === goc && m.loi.includes(`đột biến ${ten}: neo «`) && m.loi.includes(`khớp ${n} chỗ`), `4${ten} neo khớp ${n} chỗ: thoát ${m.ma}, có nêu neo, tệp không bị ghi`);
}
console.log(`neo: ${truot ? "TRƯỢT" : "ĐẠT"} ${so - truot}/${so}`);
process.exit(truot ? 1 : 0);
