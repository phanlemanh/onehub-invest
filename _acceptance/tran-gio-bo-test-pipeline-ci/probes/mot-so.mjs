// E1 (AC-1): cả nhánh chỉ đổi một dòng của tệp CI, là trần giờ job pipeline 30 → 45. Chỉ đọc kho; bản cấy dựng ở kho vật tạm.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const DAY = dirname(fileURLToPath(import.meta.url));
const GOC_KHO = resolve(DAY, "../../..");
const TEP = ".github/workflows/ci-test.yml";
const BO_QUA = "scripts/ci-bo-qua.json";
const NAM_JOB = ["app", "collector", "agent", "data-api", "scripts"];
export const LA_HO_SO = (f) =>
  f.startsWith("_acceptance/tran-gio-bo-test-pipeline-ci/") || ["docs/plan/lo-trinh.json", "LO-TRINH.html", "PRODUCT-MAP.md"].includes(f);

const tam = mkdtempSync(join(tmpdir(), "ht119-"));
mkdirSync(join(tam, "vat"));
const git = (args, env = {}, input) =>
  execFileSync("git", ["-C", GOC_KHO, ...args], { encoding: "utf8", input, maxBuffer: 1 << 27, env: { ...process.env, ...env } });

/** Trần giờ từng job: tên job → { phut, dong, so }. */
function tran(chu) {
  const ra = {};
  let job = null;
  let trongJobs = false;
  chu.split("\n").forEach((dong, so) => {
    if (/^jobs:\s*$/.test(dong)) trongJobs = true;
    const j = trongJobs && dong.match(/^ {2}([a-z][a-z-]*):\s*$/);
    if (j) job = j[1];
    const t = job && dong.match(/^ {4}timeout-minutes: (\d+)(.*)$/);
    if (t) ra[job] = { phut: Number(t[1]), dong, so };
  });
  return ra;
}

/** Xét bản trên cây: chỉ job pipeline. */
function xetCay(chu) {
  const p = tran(chu).pipeline;
  if (!p) return ["cây: không thấy trần của job pipeline"];
  const loi = [];
  if (p.phut !== 45) loi.push(`cây: job pipeline có trần ${p.phut}, phải là 45`);
  if (!/#.*\d+ phút.*\d{2}\/\d{2}\/\d{4}/.test(p.dong)) loi.push("cây: trần job pipeline thiếu chú thích số đo và ngày");
  return loi;
}

/** Xét hai đầu nhánh, đọc bằng git. */
function xetNhanh(goc, dinh, env = {}) {
  const loi = [];
  const tep = git(["diff", "--name-only", "--no-renames", goc, dinh], env).split("\n").filter(Boolean).filter((f) => !LA_HO_SO(f));
  for (const f of tep.filter((x) => x !== TEP)) loi.push(`nhánh: tệp ngoài phạm vi bị đổi: ${f}`);
  if (!tep.includes(TEP)) loi.push("nhánh: tệp CI không đổi");
  const a = git(["show", `${goc}:${TEP}`], env);
  const b = git(["show", `${dinh}:${TEP}`], env);
  const da = a.split("\n");
  const db = b.split("\n");
  const khac = da.length === db.length ? da.flatMap((d, i) => (d === db[i] ? [] : [i])) : null;
  if (!khac) loi.push(`nhánh: tệp CI đổi số dòng ${da.length} → ${db.length}`);
  else if (khac.length !== 1 || khac[0] !== tran(b).pipeline?.so) loi.push(`nhánh: tệp CI khác ở dòng ${khac.map((i) => i + 1).join(", ") || "không dòng nào"}, phải đúng một dòng trần của pipeline`);
  const ta = tran(a);
  const tb = tran(b);
  for (const j of NAM_JOB) if (!ta[j] || ta[j].phut !== tb[j]?.phut) loi.push(`nhánh: trần job ${j} đổi ${ta[j]?.phut} → ${tb[j]?.phut}`);
  return loi;
}

/** Commit cấy nằm trong kho vật tạm, không ghi vào .git của kho. */
let soCay = 0;
function cay(cha, tep, noiDung) {
  const env = { GIT_OBJECT_DIRECTORY: join(tam, "vat"), GIT_ALTERNATE_OBJECT_DIRECTORIES: KHO_VAT, GIT_INDEX_FILE: join(tam, `chi-muc-${soCay++}`) };
  git(["read-tree", cha], env);
  const bam = git(["hash-object", "-w", "--stdin"], env, noiDung).trim();
  git(["update-index", "--add", "--cacheinfo", `100644,${bam},${tep}`], env);
  const caySha = git(["write-tree"], env).trim();
  const danh = { GIT_AUTHOR_NAME: "do", GIT_AUTHOR_EMAIL: "do@local", GIT_COMMITTER_NAME: "do", GIT_COMMITTER_EMAIL: "do@local" };
  return { sha: git(["commit-tree", caySha, "-p", cha, "-m", "cấy"], { ...env, ...danh }).trim(), env };
}
const KHO_VAT = resolve(GOC_KHO, git(["rev-parse", "--git-path", "objects"]).trim());

let hong = 0;
const ca = (ten, dat, ghi) => {
  if (!dat) hong++;
  console.log(`${dat ? "ĐẠT " : "HỎNG"} ${ten}${ghi ? ` — ${ghi}` : ""}`);
};
const dungCau = (ten, loi, cau) => ca(ten, loi.length === 1 && loi[0].includes(cau), loi.join(" · ") || "không bắt được");

try {
  const moc = JSON.parse(readFileSync(join(DAY, "moc.json"), "utf8"));
  const chu = readFileSync(join(GOC_KHO, TEP), "utf8");
  const dongP = tran(chu).pipeline.dong;
  const thay = (d) => chu.replace(dongP, d);

  ca("cây thật", xetCay(chu).length === 0, xetCay(chu).join(" · "));
  const nhanh = xetNhanh(moc.goc, moc.dinh);
  ca("hai đầu nhánh", nhanh.length === 0, nhanh.join(" · ") || `${moc.goc.slice(0, 9)}..${moc.dinh.slice(0, 9)}`);

  dungCau("đỏ: để nguyên 30", xetCay(thay(dongP.replace(/: \d+/, ": 30"))), "có trần 30, phải là 45");
  dungCau("đỏ: thiếu chú thích", xetCay(thay(dongP.replace(/ *#.*$/, ""))), "thiếu chú thích");
  const agent40 = chu.replace(tran(chu).agent.dong, "    timeout-minutes: 40");
  ca("xanh: cây có job agent 40", agent40 !== chu && xetCay(agent40).length === 0);

  const truoc = git(["show", `${moc.goc}:${TEP}`]);
  const sau = git(["show", `${moc.dinh}:${TEP}`]);
  const thuNhanh = (ten, goc, tep, noiDung, cau) => {
    const c = cay(goc, tep, noiDung);
    const loi = xetNhanh(moc.goc, c.sha, c.env);
    ca(ten, loi.some((l) => l.includes(cau)), loi.join(" · ") || "không bắt được");
  };
  const dApp = tran(truoc).app.dong;
  thuNhanh("đỏ: đổi nhầm job app", moc.goc, TEP, truoc.replace(dApp, dApp.replace("30", "45")), "trần job app đổi 30 → 45");
  const buoc = "      - name: kiểm cú pháp .mjs\n        run: find pipeline";
  const viTri = sau.indexOf(buoc);
  const hetBuoc = sau.indexOf("\n      - name:", viTri + 1);
  if (viTri < 0 || hetBuoc < 0) throw new Error("không tìm thấy bước để cấy");
  thuNhanh("đỏ: bỏ một bước của job pipeline", moc.dinh, TEP, sau.slice(0, viTri) + sau.slice(hetBuoc + 1), "tệp CI đổi số dòng");
  thuNhanh("đỏ: commit sau thêm ca bỏ qua", moc.dinh, BO_QUA, `${git(["show", `${moc.dinh}:${BO_QUA}`])}\n`, `tệp ngoài phạm vi bị đổi: ${BO_QUA}`);
  const tepTest = git(["ls-tree", "-r", "--name-only", moc.dinh, "pipeline"]).split("\n").find((f) => f.endsWith(".test.mjs"));
  thuNhanh("đỏ: commit sau sửa một tệp test", moc.dinh, tepTest, `${git(["show", `${moc.dinh}:${tepTest}`])}\n`, `tệp ngoài phạm vi bị đổi: ${tepTest}`);
} finally {
  rmSync(tam, { recursive: true, force: true });
}
console.log(hong ? `HỎNG ${hong}` : "ĐẠT HẾT");
process.exit(hong ? 1 : 0);
