// E3 (AC-2): lượt ci-test của chính PR, trên đúng bản tệp CI của nhánh, xanh đủ sáu job. Đọc GitHub bằng gh, chỉ đọc.
//   node ci-that.mjs                         chấm
//   node ci-that.mjs --chup <tệp> <PR> [lượt]  lưu kết quả thật của GitHub thành tệp trong probes/mau/
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const DAY = dirname(fileURLToPath(import.meta.url));
const TEP = ".github/workflows/ci-test.yml";
const SAU_JOB = ["agent", "app", "collector", "data-api", "pipeline", "scripts"];
const LA_HO_SO = (f) =>
  f.startsWith("_acceptance/tran-gio-bo-test-pipeline-ci/") || ["docs/plan/lo-trinh.json", "LO-TRINH.html", "PRODUCT-MAP.md"].includes(f);

const api = (duong, ...them) =>
  JSON.parse(execFileSync("gh", ["api", `repos/{owner}/{repo}/${duong}`, ...them], { encoding: "utf8", cwd: resolve(DAY, "../../.."), maxBuffer: 1 << 27 }));

/** Đọc PR: tệp đổi, commit, các lượt ci-test trên nhánh ấy. Có `chiLuot` thì chỉ lấy lượt ấy. */
function docPR(so, chiLuot) {
  const pr = api(`pulls/${so}`);
  const tep = api(`pulls/${so}/files?per_page=100`, "--paginate", "--slurp").flat().map((f) => f.filename);
  const commit = api(`pulls/${so}/commits?per_page=100`, "--paginate", "--slurp").flat().map((c) => c.sha);
  const tho = chiLuot
    ? [api(`actions/runs/${chiLuot}`)]
    : api(`actions/workflows/ci-test.yml/runs?event=pull_request&per_page=30&branch=${encodeURIComponent(pr.head.ref)}`).workflow_runs;
  const luot = tho.map((r) => ({
    id: r.id,
    sha: r.head_sha,
    tao: r.created_at,
    trangThai: r.status,
    bam: api(`contents/${TEP}?ref=${r.head_sha}`).sha,
    job: api(`actions/runs/${r.id}/jobs?per_page=100`).jobs.map((j) => ({ ten: j.name, trangThai: j.status, ket: j.conclusion, tu: j.started_at, den: j.completed_at })),
  }));
  return { pr: so, tep, commit, luot };
}

/** → { loi, luot }. `bam` là băm ci-test.yml ghim của nhánh. */
function xet({ tep, commit, luot }, bam) {
  const ngoai = tep.filter((f) => !LA_HO_SO(f));
  if (ngoai.length !== 1 || ngoai[0] !== TEP) return { loi: [`PR đổi tệp ngoài phạm vi: ${ngoai.join(", ") || "không tệp nào"}`] };
  return xetLuot({ commit, luot }, bam);
}
function xetLuot({ commit, luot }, bam) {
  const cua = luot.filter((l) => commit.includes(l.sha) && l.bam === bam).sort((a, b) => b.tao.localeCompare(a.tao));
  if (!cua.length) return { loi: ["chưa có lượt nào mang đúng bản tệp"] };
  const l = cua[0];
  const loi = [];
  for (const ten of SAU_JOB) {
    const j = l.job.find((x) => x.ten === ten);
    if (!j) loi.push(`lượt ${l.id}: không có job ${ten}`);
    else if (j.trangThai !== "completed") loi.push(`lượt ${l.id}: job ${ten} chưa xong`);
    else if (j.ket !== "success") loi.push(`lượt ${l.id}: job ${ten} ${j.ket}`);
  }
  if (!loi.length && l.trangThai !== "completed") loi.push(`lượt ${l.id}: chưa xong`);
  return { loi, luot: l };
}
const phut = (j) => ((Date.parse(j.den) - Date.parse(j.tu)) / 60000).toFixed(1);

if (process.argv[2] === "--chup") {
  const [, , , ten, so, id] = process.argv;
  mkdirSync(join(DAY, "mau"), { recursive: true });
  const d = docPR(Number(so), id);
  if (id) d.commit = [...new Set([...d.commit, d.luot[0].sha])];
  writeFileSync(join(DAY, "mau", ten), `${JSON.stringify(d, null, 1)}\n`);
  console.log(`đã lưu ${ten}: ${d.luot.length} lượt`);
  process.exit(0);
}

let hong = 0;
const ca = (ten, dat, ghi) => {
  if (!dat) hong++;
  console.log(`${dat ? "ĐẠT " : "HỎNG"} ${ten}${ghi ? ` — ${ghi}` : ""}`);
};
const mau = (ten) => JSON.parse(readFileSync(join(DAY, "mau", ten), "utf8"));
const moc = JSON.parse(readFileSync(join(DAY, "moc.json"), "utf8"));

const that = docPR(moc.pr);
const kq = xet(that, moc.bam);
ca(`PR ${moc.pr} xanh đủ sáu job`, kq.loi.length === 0, kq.loi.join(" · ") || `lượt ${kq.luot.id}, commit ${kq.luot.sha.slice(0, 9)}, job pipeline ${phut(kq.luot.job.find((j) => j.ten === "pipeline"))} phút`);

const cat = mau("cat-30-phut.json");
const rCat = xetLuot(cat, cat.luot[0].bam);
ca("đỏ: job pipeline bị cắt ở 30 phút", rCat.loi.length === 1 && rCat.loi[0].endsWith("job pipeline cancelled"), rCat.loi.join(" · "));

const cu = mau("xanh-tran-30.json");
const nen = xetLuot(cu, cu.luot[0].bam);
const rCu = xetLuot(cu, moc.bam);
ca("đỏ: lượt xanh của commit còn trần 30", nen.loi.length === 0 && rCu.loi.length === 1 && rCu.loi[0] === "chưa có lượt nào mang đúng bản tệp", `tự nó xanh: ${nen.loi.length === 0}; với bản mới: ${rCu.loi.join(" · ")}`);

const dang = mau("dang-chay.json");
const rDang = xetLuot(dang, moc.bam);
ca("đỏ: job pipeline còn chạy", rDang.loi.some((l) => l.endsWith("job pipeline chưa xong")), rDang.loi.join(" · "));

const la = { ...cat.luot[0], bam: moc.bam, tao: "2099-01-01T00:00:00Z" };
const rLa = xet({ ...that, luot: [...that.luot, la] }, moc.bam);
ca("xanh: lượt đỏ mới hơn của PR khác, cùng băm", !that.commit.includes(la.sha) && rLa.loi.length === 0, rLa.loi.join(" · "));

console.log(hong ? `HỎNG ${hong}` : "ĐẠT HẾT");
process.exit(hong ? 1 : 0);
