// pham-vi.mjs [--goc <kho>] [--chi-soat] — E4: nhánh chỉ đổi tệp trong danh sách, C2 giữ nguyên tiêu chí và phép đo, sổ giới hạn đóng đúng bốn hàng.
// So HEAD với điểm tách khỏi origin/main. Chiều đỏ dựng cây git trong kho đối tượng tạm, không đụng cây làm việc.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const a = process.argv, GOC = a.includes("--goc") ? a[a.indexOf("--goc") + 1] : process.cwd(), CHI_SOAT = a.includes("--chi-soat");
const TAM = mkdtempSync(path.join(tmpdir(), "bt36-pv-"));
const DOI_TUONG = path.join(TAM, "objects"); mkdirSync(DOI_TUONG);
const git = (args, { env = {}, input, goc = GOC } = {}) => execFileSync("git", ["-c", "core.quotepath=off", ...args], { cwd: goc, encoding: "utf8", input, maxBuffer: 1 << 28, env: { ...process.env, ...env } });
const KHO_DT = path.resolve(GOC, git(["rev-parse", "--git-path", "objects"]).trim());
const TAM_ENV = { GIT_OBJECT_DIRECTORY: DOI_TUONG, GIT_ALTERNATE_OBJECT_DIRECTORIES: KHO_DT, GIT_INDEX_FILE: path.join(TAM, "index") };
const g = (args, o = {}) => git(args, { ...o, env: TAM_ENV });
let hong = 0;
const xet = (ten, dat, chu = "") => { if (!dat) hong++; console.log(`${dat ? "ĐẠT  " : "HỎNG "} ${ten}${chu ? `: ${chu}` : ""}`); };

const C2 = "_acceptance/chuan-dau-ra-moi-dem", BT = "_acceptance/sua-phep-do-e11", SO = "_acceptance/so-gioi-han.tsv";
const CHO_PHEP = [`${C2}/rang/chuoi-15-phut.mjs`, `${C2}/evidence-report.md`, `${C2}/run-log.jsonl`, "scripts/chuan-dau-ra-moi-dem.test.mjs", SO, `${BT}/`, "docs/superpowers/", "docs/plan/lo-trinh.json", "LO-TRINH.html", "PRODUCT-MAP.md"];
const DONG = [1, 3, 5, 8].map((n) => `chuan-dau-ra-moi-dem#may-${n}`);
const doc = (cay, tep) => g(["show", `${cay}:${tep}`]);
const tieuChi = (cay) => { const m = /^## Criteria\n[\s\S]*?(?=^## )/m.exec(doc(cay, `${C2}/contract.md`)); if (!m) throw new Error("không thấy khối ## Criteria của C2"); return m[0]; };
const hangC2 = (cay) => new Map(doc(cay, SO).split("\n").filter((l) => l.startsWith("chuan-dau-ra-moi-dem#")).map((l) => [l.split("\t")[0], l]));

/** Lỗi của cây `moi` so với `cu`. `sauGop`: `cu` đã có việc này, nên bốn hàng phải đóng sẵn và giữ nguyên. */
function soat(cu, moi, { sauGop = false } = {}) {
  const loi = [];
  if (doc(cu, `${C2}/evals.yaml`) !== doc(moi, `${C2}/evals.yaml`)) loi.push(`${C2}/evals.yaml đổi`);
  if (tieuChi(cu) !== tieuChi(moi)) loi.push(`${C2}/contract.md đổi ở khối tiêu chí`);
  for (const f of g(["diff", "--name-only", "--no-renames", cu, moi]).split("\n").filter(Boolean)) if (!CHO_PHEP.some((p) => (p.endsWith("/") ? f.startsWith(p) : f === p)) && f !== `${C2}/evals.yaml`) loi.push(`tệp ngoài danh sách: ${f}`);
  const [h0, h1] = [hangC2(cu), hangC2(moi)];
  for (const k of new Set([...h0.keys(), ...h1.keys()])) {
    if (!sauGop && DONG.includes(k)) {
      const c = (h0.get(k) ?? "").split("\t"); c[4] = "chet"; c[5] = (h1.get(k) ?? "").split("\t")[5];
      if (h0.get(k)?.split("\t")[4] !== "song" || !c[5]?.startsWith("sua-phep-do-e11") || c.join("\t") !== h1.get(k)) loi.push(`sổ giới hạn: ${k} chưa đóng đúng cách`);
    } else if (h0.get(k) !== h1.get(k)) loi.push(`sổ giới hạn: ${k} đổi`);
  }
  return loi;
}
const conDong = (cay) => DONG.filter((k) => { const f = hangC2(cay).get(k)?.split("\t") ?? []; return f[4] !== "chet" || !f[5]?.startsWith("sua-phep-do-e11"); });
/** Cây của HEAD với `tep` đổi từ `cu` sang `moi` đúng một chỗ. */
function cayDoi(tep, sua) {
  g(["read-tree", "HEAD"]);
  const chu = doc("HEAD", tep), moi = sua(chu);
  if (chu === moi) throw new Error(`chiều đỏ không đổi được ${tep}`);
  g(["update-index", "--cacheinfo", `100644,${g(["hash-object", "-w", "--stdin"], { input: moi }).trim()},${tep}`]);
  return g(["write-tree"]).trim();
}

try {
  const goc = git(["merge-base", "HEAD", "origin/main"]).trim();
  const daGop = spawnSync("git", ["cat-file", "-e", `${goc}:${BT}/contract.md`], { cwd: GOC }).status === 0;
  if (daGop) {
    console.log(`điểm tách ${goc.slice(0, 9)} đã chứa hồ sơ này: việc đã gộp, không còn nhánh của BT36 để so. Chỉ đòi bốn hàng của sổ giới hạn vẫn đóng.`);
    const con = conDong("HEAD"); xet("bốn hàng của sổ giới hạn vẫn đóng", !con.length, con.join(", "));
  } else {
    const loi = soat(goc, "HEAD");
    xet(`nhánh so với điểm tách ${goc.slice(0, 9)}: chỉ tệp trong danh sách, C2 giữ nguyên, sổ giới hạn đóng đúng bốn hàng`, !loi.length, loi.join(" · "));
  }
  if (!CHI_SOAT) {
    // Chiều đỏ: mỗi ca đổi thêm một chỗ trên HEAD, phải ra thêm đúng một lỗi nêu tên. So với HEAD nên chạy được cả sau khi gộp.
    for (const [ten, tep, sua, muon] of [
      ["sửa một chữ kỳ vọng của E11", `${C2}/evals.yaml`, (s) => s.replace(/(- id: E11\n[\s\S]*?expected: ")([^"])/, (_, x, y) => `${x}x${y}`), `${C2}/evals.yaml đổi`],
      ["thêm một dòng vào do-lam-giau.mjs", "pipeline/do-lam-giau.mjs", (s) => `${s}// x\n`, "tệp ngoài danh sách: pipeline/do-lam-giau.mjs"],
      ["đóng thêm hàng may-2", SO, (s) => s.replace(/^(chuan-dau-ra-moi-dem#may-2\t(?:[^\t]*\t){3})song\t/m, "$1chet\t"), "sổ giới hạn: chuan-dau-ra-moi-dem#may-2 đổi"],
    ]) {
      const cay = cayDoi(tep, sua), loi = daGop ? soat("HEAD", cay, { sauGop: true }) : soat(goc, cay);
      xet(`chiều đỏ, ${ten}`, loi.length === 1 && loi[0] === muon, loi.join(" · ") || "không thấy lỗi nào");
    }
    // Sau khi gộp: kho giả, main đã có việc này, nhánh khác đổi tệp sản phẩm.
    const gia = path.join(TAM, "kho-gia"); mkdirSync(gia);
    const ga = (...x) => git(["-c", "user.name=x", "-c", "user.email=x@localhost", "-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null", ...x], { goc: gia });
    ga("init", "-q", "-b", "main");
    for (const t of [`${C2}/evals.yaml`, `${C2}/contract.md`, SO, `${BT}/contract.md`, "pipeline/do-lam-giau.mjs"]) { mkdirSync(path.dirname(path.join(gia, t)), { recursive: true }); writeFileSync(path.join(gia, t), doc("HEAD", t)); }
    ga("add", "-A"); ga("commit", "-qm", "main"); ga("update-ref", "refs/remotes/origin/main", "HEAD"); ga("checkout", "-qb", "viec-khac");
    writeFileSync(path.join(gia, "pipeline/do-lam-giau.mjs"), "// việc khác\n"); ga("commit", "-qam", "việc khác");
    const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), "--goc", gia, "--chi-soat"], { encoding: "utf8" });
    xet("nhánh của việc khác sau khi gộp thì không đỏ", r.status === 0 && r.stdout.includes("việc đã gộp"), `mã ${r.status}`);
  }
} finally { rmSync(TAM, { recursive: true, force: true }); }
console.log(hong ? `CHƯA ĐẠT: ${hong} mục` : "ĐẠT: mọi mục");
process.exitCode = hong ? 1 : 0;
