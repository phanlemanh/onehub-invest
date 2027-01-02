// ranh-gioi.mjs — HT130 E7a: so commit mốc (khoang.txt) với đầu nhánh, chỉ đọc chữ qua git, không nạp mã nào của kho.
//   node _acceptance/chua-bo-nho-cho-luot-dong-bo/probes/ranh-gioi.mjs
// Thoát 0 đạt · 1 lệch, nêu tên. Bản cấy đỏ dựng trong bản nhân tạm ngoài kho, không checkout.
// Lấy main vào nhánh thì dời khoang.txt sang đúng commit main ấy, không thì tệp của hàng khác lọt vào khoảng so.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const SLUG = "chua-bo-nho-cho-luot-dong-bo";
const HO_SO = `_acceptance/${SLUG}`;
const BOC = "scripts/cloud-sync.sh";
const TEST_MOI = "scripts/do-bo-nho.test.mjs";
/** Design doc §9, cộng tệp máy sinh và tài liệu của hàng. Kết bằng «/» là cả thư mục. */
const DUOC_SUA = [BOC, "scripts/lib/do-bo-nho.cjs", TEST_MOI, ...["job", "nhat-ky-luot", "xet-job", "soan"].map((t) => `scripts/lib/canh-bao/${t}.mjs`),
  "scripts/canh-bao-job.test.mjs", "docs/ops/runtime-map.md", "docs/ops/canh-bao-day.md", `${HO_SO}/`, `docs/superpowers/specs/2027-01-02-${SLUG}-design.md`,
  `docs/superpowers/plans/2027-01-02-${SLUG}.md`, "docs/ROADMAP.md", "docs/plan/lo-trinh.json", "LO-TRINH.html", "PRODUCT-MAP.md", "_acceptance/so-gioi-han.tsv"];
const PHAI_CO = [BOC, "scripts/lib/do-bo-nho.cjs", TEST_MOI];
const NGUYEN = ["pipeline/sync-cloud.mjs", "pipeline/lib/so-bam-cloud.mjs", "scripts/check-freshness.mjs", "scripts/lib/job-step.sh", "_acceptance/config.yaml"];
const DONG_GOI = 'job_run cloud-sync sync-cloud node "$ROOT/pipeline/sync-cloud.mjs"';
const DONG_GO = 'if [ -n "$co_san" ]; then NODE_OPTIONS="$node_options_cu"; else unset NODE_OPTIONS; fi';
const DAU_KHOI = "# HT130 `chua-bo-nho-cho-luot-dong-bo`:";

// Biến GIT_* của tiến trình gọi (hook, rebase) không được lái các lệnh git ở đây sang kho khác.
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));
const git = (cwd, args, them = {}) => execFileSync("git", ["-C", cwd, ...args], { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["pipe", "pipe", "pipe"], ...them, env: { ...ENV, ...them.env } });
const doc = (cwd, ref, tep) => git(cwd, ["show", `${ref}:${tep}`]);

/** cloud-sync.sh mới = bản mốc, thêm đúng một khối liền ngay trên dòng gọi và dòng gỡ biến ngay dưới. Trả lý do, null khi đúng. */
function soBoc(cu, moi) {
  const dong = moi.split("\n");
  const i = dong.indexOf(DONG_GOI);
  if (i < 0 || dong.indexOf(DONG_GOI, i + 1) >= 0) return "dòng gọi sync-cloud không còn đúng một chỗ";
  if (dong[i + 1] !== DONG_GO) return "dòng ngay dưới dòng gọi không phải dòng gỡ biến";
  const d = dong.findIndex((l) => l.startsWith(DAU_KHOI));
  if (d < 0 || d >= i) return "không thấy khối HT130 ngay trên dòng gọi";
  if (!dong[i - 1].startsWith("export NODE_OPTIONS=")) return "dòng ngay trên dòng gọi không phải dòng đặt biến";
  return [...dong.slice(0, d), DONG_GOI, ...dong.slice(i + 2)].join("\n") === cu ? null : "có dòng đổi ngoài khối ngay trên và dòng ngay dưới dòng gọi";
}

/** So hai commit trong kho `cwd`; trả danh sách lỗi có tên. */
function soat(cwd, moc, dau) {
  const loi = [];
  const doi = git(cwd, ["diff", "--name-status", "--no-renames", moc, dau]).split("\n").filter(Boolean).map((l) => l.split("\t"));
  const ten = doi.map(([, t]) => t);
  for (const t of PHAI_CO) if (!ten.includes(t)) loi.push(`khoảng so thiếu tệp của hàng: ${t}`);
  for (const t of ten) if (!DUOC_SUA.some((x) => (x.endsWith("/") ? t.startsWith(x) : t === x))) loi.push(`tệp ngoài danh sách: ${t}`);
  for (const t of NGUYEN) if (git(cwd, ["rev-parse", `${moc}:${t}`]) !== git(cwd, ["rev-parse", `${dau}:${t}`])) loi.push(`vật phải giữ nguyên đã đổi: ${t}`);
  const b = soBoc(doc(cwd, moc, BOC), doc(cwd, dau, BOC));
  if (b) loi.push(`cloud-sync.sh: ${b}`);
  // Hàng không cần hai chỗ sửa mà thiết kế §9 cho phép (tên mới đứng riêng, không vào TEN_JOB), nên ở đây đòi 0 dòng mất.
  for (const [kieu, t] of doi) {
    if (!/\.test\.m?js$/.test(t) || kieu === "A") continue;
    const mat = git(cwd, ["diff", "-U0", "--no-renames", moc, dau, "--", t]).split("\n").filter((l) => l.startsWith("-") && !l.startsWith("--- ")).length;
    if (mat) loi.push(`test đã ký bị sửa: ${t}, ${mat} dòng`);
  }
  return loi;
}

const MOC = readFileSync(path.join(GOC, HO_SO, "probes/khoang.txt"), "utf8").trim();
const bc = path.join(GOC, HO_SO, "evidence-report.md");
const ghim = existsSync(bc) ? readFileSync(bc, "utf8").match(/^verified_commit: *"?([0-9a-f]{40})/m)?.[1] : null;
const DAU = git(GOC, ["rev-parse", ghim ?? "HEAD"]).trim();
const loi = [];
try { git(GOC, ["merge-base", "--is-ancestor", MOC, DAU]); } catch { loi.push("mốc không nằm trong lịch sử của đầu nhánh"); }
console.log(`so ${MOC.slice(0, 9)} với ${DAU.slice(0, 9)}${ghim ? " (đầu đã ghim)" : ""}`);
loi.push(...soat(GOC, MOC, DAU));

const tam = mkdtempSync(path.join(tmpdir(), "ht130-rg-"));
let soCay = 0;
try {
  const kho = path.join(tam, "kho");
  git(GOC, ["clone", "-q", "--shared", "--no-checkout", "--no-tags", GOC, kho]);
  const AI = { GIT_AUTHOR_NAME: "thu", GIT_AUTHOR_EMAIL: "thu@localhost", GIT_COMMITTER_NAME: "thu", GIT_COMMITTER_EMAIL: "thu@localhost" };
  const cam = (tep, chu) => {
    git(kho, ["read-tree", DAU]);
    const o = git(kho, ["hash-object", "-w", "--stdin"], { input: chu }).trim();
    git(kho, ["update-index", "--add", "--cacheinfo", `100644,${o},${tep}`]);
    return git(kho, ["commit-tree", git(kho, ["write-tree"]).trim(), "-p", DAU, "-m", "thu"], { env: AI }).trim();
  };
  const thay = (tep, cu, moi) => {
    const s = doc(kho, DAU, tep);
    if (!s.includes(cu)) throw new Error(`bản cấy không tìm được chữ «${cu.slice(0, 60)}» trong ${tep}`);
    return [tep, s.replace(cu, () => moi)];
  };
  const them = (tep) => [tep, `${doc(kho, DAU, tep)}# cấy\n`];
  const KY = "scripts/canh-bao-job.test.mjs";
  const CAY = [
    ["tệp ngoài danh sách: app/cay.txt", ["app/cay.txt", "cấy\n"]],
    ...NGUYEN.map((t) => [`vật phải giữ nguyên đã đổi: ${t}`, them(t)]),
    ["cloud-sync.sh: có dòng đổi ngoài khối", thay(BOC, "set -uo pipefail\n", "set -u\n")],
    ["cloud-sync.sh: dòng ngay dưới dòng gọi", thay(BOC, `${DONG_GO}\n`, "")],
    ["cloud-sync.sh: dòng gọi sync-cloud không còn", thay(BOC, DONG_GOI, DONG_GOI.replace("node ", "node --max-old-space-size=8192 "))],
    [`test đã ký bị sửa: ${KY}, 1 dòng`, thay(KY, "const SO_TEN = SO_JOB + 6;", "const SO_TEN = SO_JOB + 7;")],
  ];
  for (const [mong, tep] of CAY) {
    const dung = soat(kho, MOC, cam(...tep)).some((x) => x.startsWith(mong));
    console.log(`bản cấy ${++soCay}: ${dung ? "đỏ" : "KHÔNG BỊ BẮT"} — ${mong}`);
    if (!dung) loi.push(`chiều đỏ không bắt được: ${mong}`);
  }
} finally {
  rmSync(tam, { recursive: true, force: true });
}
for (const x of loi) console.log(`ĐỎ ${x}`);
console.log(`ranh giới: ${loi.length} lỗi, ${soCay} bản cấy`);
process.exit(loi.length ? 1 : 0);
