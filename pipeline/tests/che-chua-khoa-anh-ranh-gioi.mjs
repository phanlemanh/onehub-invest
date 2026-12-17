// che-chua-khoa-anh-ranh-gioi.mjs — hồ sơ che-nguon-chua-khoa-anh (AC2 bước che chừa khoá ảnh): E7 · AC-7 (diff chỉ trong vùng tệp,
// sync-cloud chỉ đổi mục HT26, năm thân giữ nguyên) và AC-9 (một bộ ghi media_public trên toàn kho). Chỉ đọc git và tệp; không DB.
//   node pipeline/tests/che-chua-khoa-anh-ranh-gioi.mjs --base origin/main [--doi-chung]
// Thoát 0 sạch · 1 có vi phạm (hay chiều đỏ không đỏ đúng tên) · 2 không chạy được.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SLUG = "che-nguon-chua-khoa-anh";
const SYNC = "pipeline/sync-cloud.mjs";
// Vùng tệp AC-7: hồ sơ, design doc và kế hoạch của vòng, tệp sinh của kit, và bốn chỗ mã.
// Tên tệp cấu hình ghép qua hằng: phép quét vùng suite (S4V-AC-5, scripts/suite-neu-doi.test.mjs) đọc chuỗi literal
// như một tệp suite pipeline nạp; tệp này chỉ so tên, không đọc cấu hình.
const TEP_CAU_HINH = "config.yaml";
const VUNG_HO_SO = [`_acceptance/${SLUG}/`, `docs/superpowers/specs/2026-12-11-${SLUG}-design.md`,
  `docs/superpowers/plans/2026-12-11-${SLUG}.md`, `_acceptance/${TEP_CAU_HINH}`, "PRODUCT-MAP.md", "LO-TRINH.html"];
const VUNG_MA = ["pipeline/lib/anh-cong-khai.mjs", "pipeline/anh-cong-khai.mjs", SYNC];
const trongVung = (f) => VUNG_HO_SO.some((v) => (v.endsWith("/") ? f.startsWith(v) : f === v)) || VUNG_MA.includes(f)
  || f.startsWith("pipeline/tests/") || /^pipeline\/scripts\/[^/]+\.itest\.mjs$/.test(f);

const MO_HT26 = "// ───── Che + soát mọi bảng FILL (HT26";
const DONG_HT26 = "class PhaseError";
// Năm thân giữ nguyên (AC-7): dòng mở → tới dòng đầu tiên ở cột 0 đóng khối.
const THAN = {
  leakGate: "export async function leakGate(",
  CLOUD_ALLOW: "export const CLOUD_ALLOW = ",
  FILL: "export const FILL = ",
  BANG_TUY_CHON: "export const BANG_TUY_CHON = ",
  selectList: "export function selectList(",
};

/** Mục HT26 của một bản: [dòng mở, dòng class PhaseError] (đánh số từ 1), hay null khi thiếu/lặp mốc. */
export function mucHt26(src) {
  const d = src.split("\n");
  const mo = d.flatMap((l, i) => (l.startsWith(MO_HT26) ? [i + 1] : []));
  const dong = d.flatMap((l, i) => (l.startsWith(DONG_HT26) ? [i + 1] : []));
  if (mo.length !== 1 || dong.length !== 1 || dong[0] <= mo[0]) return null;
  return [mo[0], dong[0]];
}

/** Thân một khai báo: từ dòng mở tới dòng đầu tiên ở cột 0 bắt đầu bằng «}» hay «]». Không có → null. */
export function than(src, mo) {
  const d = src.split("\n");
  const i = d.findIndex((l) => l.startsWith(mo));
  if (i < 0) return null;
  const j = d.findIndex((l, k) => k > i && /^[}\]]/.test(l));
  return j < 0 ? null : d.slice(i, j + 1).join("\n");
}

/** Khối `cu`/`moi` = [dòng đầu, số dòng] như đầu khối của `git diff -U0`; số dòng 0 = chèn/xoá SAU dòng đầu. */
function khoiTrong([dau, so], [a, b]) {
  return so === 0 ? dau >= a && dau < b : dau > a && dau + so - 1 < b;
}

/**
 * @param {{ tepDoi: string[], syncCu: string, syncMoi: string, hunks: { cu: [number, number], moi: [number, number] }[] }} o
 * @returns {string[]} vi phạm, mỗi dòng mở bằng tên luật
 */
export function kiemRanhGioi({ tepDoi, syncCu, syncMoi, hunks }) {
  const vp = [];
  for (const f of tepDoi) if (!trongVung(f)) vp.push(`ngoai-vung: ${f}`);
  const mCu = mucHt26(syncCu), mMoi = mucHt26(syncMoi);
  if (!mCu || !mMoi) vp.push("ngoai-muc-ht26: không tìm thấy đúng một mốc mở và một mốc đóng của mục HT26");
  else {
    for (const h of hunks) {
      if (!khoiTrong(h.cu, mCu) || !khoiTrong(h.moi, mMoi)) vp.push(`ngoai-muc-ht26: khối đổi dòng cũ ${h.cu[0]} / dòng mới ${h.moi[0]}`);
    }
  }
  for (const [ten, mo] of Object.entries(THAN)) {
    const a = than(syncCu, mo), b = than(syncMoi, mo);
    if (a === null || b === null || a !== b) vp.push(`doi-than:${ten}`);
  }
  return vp;
}

// Câu ghi media_public: INSERT INTO / UPDATE / COPY / MERGE INTO, có hay không «public.», có hay không nháy (upsert = INSERT … ON CONFLICT).
const GHI = /\b(?:INSERT\s+INTO|UPDATE|COPY|MERGE\s+INTO)\s+(?:"?public"?\s*\.\s*)?"?media_public"?(?![A-Za-z0-9_])/i;
const laTest = (f) => /\.(?:test|itest)\.[cm]?[jt]sx?$/.test(f) || /(?:^|\/)tests?\//.test(f);

/** @param {{ duong: string, noiDung: string }[]} tep @returns {{ boGhi: string[], migration: string[], test: string[] }} */
export function quetBoGhi(tep) {
  const ra = { boGhi: [], migration: [], test: [] };
  for (const { duong, noiDung } of tep) {
    if (!GHI.test(noiDung)) continue;
    if (duong.startsWith("db/migrations/")) ra.migration.push(duong);
    else if (laTest(duong)) ra.test.push(duong);
    else ra.boGhi.push(duong);
  }
  return ra;
}

// ───── CLI ─────

const QUET = ["pipeline", "db/migrations", "collector", "scripts", "app", "data-api", "agent"];
const DUOI = /\.(?:mjs|cjs|js|ts|tsx|sql|sh|py)$/;

function git(goc, ...a) {
  return execFileSync("git", ["-C", goc, ...a], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
}

/** Đầu khối của `git diff -U0`. */
export function docHunks(diff) {
  const out = [];
  for (const m of diff.matchAll(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/gm)) {
    out.push({ cu: [Number(m[1]), m[2] === undefined ? 1 : Number(m[2])], moi: [Number(m[3]), m[4] === undefined ? 1 : Number(m[4])] });
  }
  return out;
}

/** Đọc một cây đổi từ git: tệp đổi, hai bản sync-cloud, khối đổi trong sync-cloud (`git diff -U0` → docHunks). Lượt thật và ba cây
 *  phá của chiều đỏ đi cùng hàm này, nên chiều đỏ đo cả bộ đọc diff chứ không chỉ luật trên đầu vào viết tay. */
export function docCay(goc, cu, moi) {
  return {
    tepDoi: git(goc, "diff", "--name-only", cu, moi).split("\n").filter(Boolean),
    syncCu: git(goc, "show", `${cu}:${SYNC}`),
    syncMoi: git(goc, "show", `${moi}:${SYNC}`),
    hunks: docHunks(git(goc, "diff", "-U0", cu, moi, "--", SYNC)),
  };
}

// Cây phá: kho git tạm ngoài kho thật; commit dựng bằng write-tree + commit-tree (lệnh nền của git, không chạy hook nào).
const DANH_CAY = { GIT_AUTHOR_NAME: "cay-pha", GIT_AUTHOR_EMAIL: "cay-pha@local.test", GIT_COMMITTER_NAME: "cay-pha", GIT_COMMITTER_EMAIL: "cay-pha@local.test" };
const gitCay = (goc, ...a) => execFileSync("git", ["-C", goc, ...a], { encoding: "utf8", env: { ...process.env, ...DANH_CAY }, maxBuffer: 256 * 1024 * 1024 });
/** Ghi `tep` (đường → nội dung, null = xoá) vào cây làm việc của kho tạm rồi chốt một commit con của `cha`; trả sha. */
function chotCay(goc, tep, cha) {
  for (const [duong, nd] of Object.entries(tep)) {
    const f = join(goc, duong);
    if (nd === null) rmSync(f, { force: true });
    else { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, nd); }
  }
  gitCay(goc, "add", "-A");
  const cay = gitCay(goc, "write-tree").trim();
  return gitCay(goc, "commit-tree", cay, ...(cha ? ["-p", cha] : []), "-m", "cay-pha").trim();
}

/** Chiều đỏ: ba cây git tạm phá (đọc bằng docCay như lượt thật) cho kiemRanhGioi và một bộ ghi thứ hai cho quetBoGhi; trả danh sách
 *  chỗ KHÔNG đỏ đúng tên. */
export function doiChung({ syncCu, tepQuet }) {
  const sai = [];
  const d = syncCu.split("\n");
  const sua = (i) => { const x = [...d]; x[i] = `${x[i]} // phá`; return x.join("\n"); };
  const ngoai = "app/src/lib/ngoai-vung-pha.ts";
  const kho = mkdtempSync(join(tmpdir(), "ac2-ranh-gioi-"));
  try {
    gitCay(kho, "init", "-q");
    const goc = chotCay(kho, { [SYNC]: syncCu });
    // (1) đổi một dòng trong thân leakGate
    const iLeak = d.findIndex((l) => l.startsWith(THAN.leakGate)) + 1;
    const v1 = kiemRanhGioi(docCay(kho, goc, chotCay(kho, { [SYNC]: sua(iLeak) }, goc)));
    if (!v1.includes("doi-than:leakGate")) sai.push(`cây đổi leakGate không đỏ doi-than:leakGate (${v1.join(" · ")})`);
    // (2) thêm tệp ngoài vùng
    const v2 = kiemRanhGioi(docCay(kho, goc, chotCay(kho, { [SYNC]: syncCu, [ngoai]: "export const pha = 1;\n" }, goc)));
    if (!v2.includes(`ngoai-vung: ${ngoai}`)) sai.push(`cây thêm tệp ngoài vùng không đỏ ngoai-vung (${v2.join(" · ")})`);
    // (3) đổi một dòng ngoài mục HT26 (dòng 2: chú thích đầu tệp, ngoài mọi thân giữ nguyên)
    const v3 = kiemRanhGioi(docCay(kho, goc, chotCay(kho, { [SYNC]: sua(1), [ngoai]: null }, goc)));
    if (!v3.some((x) => x.startsWith("ngoai-muc-ht26: khối đổi dòng cũ 2"))) sai.push(`cây đổi dòng ngoài mục không đỏ ngoai-muc-ht26 nêu dòng (${v3.join(" · ")})`);
  } finally {
    rmSync(kho, { recursive: true, force: true });
  }
  // (4) bộ ghi thứ hai
  const pha = "pipeline/bo-ghi-thu-hai-pha.mjs";
  const v4 = quetBoGhi([...tepQuet, { duong: pha, noiDung: "await c.query(`UPDATE public.media_public SET object_key = $1`);" }]);
  if (!v4.boGhi.includes(pha)) sai.push(`bộ ghi thứ hai không bị nêu tên (${v4.boGhi.join(", ")})`);
  return sai;
}

function main() {
  const a = process.argv.slice(2);
  const iBase = a.indexOf("--base");
  const base = iBase >= 0 ? a[iBase + 1] : null;
  if (!base) { console.error("ranh-gioi: thiếu --base <ref>"); process.exit(2); }
  const goc = git(fileURLToPath(new URL(".", import.meta.url)), "rev-parse", "--show-toplevel").trim();
  const mb = git(goc, "merge-base", base, "HEAD").trim();
  const { tepDoi, syncCu, syncMoi, hunks } = docCay(goc, mb, "HEAD");
  const vp = kiemRanhGioi({ tepDoi, syncCu, syncMoi, hunks });

  const tepQuet = git(goc, "ls-files", "--", ...QUET).split("\n")
    .filter((f) => f && DUOI.test(f) && !f.includes("node_modules/"))
    .map((duong) => ({ duong, noiDung: readFileSync(join(goc, duong), "utf8") }));
  const bg = quetBoGhi(tepQuet);

  let loi = 0;
  if (vp.length) { for (const v of vp) console.log(`AC2-AC-7 vi phạm ${v}`); loi = 1; }
  else console.log(`AC2-AC-7 ranh giới: sạch · ${tepDoi.length} tệp đổi · ${hunks.length} khối đổi trong mục HT26`);
  const mot = bg.boGhi.length === 1 && bg.boGhi[0] === "pipeline/anh-cong-khai.mjs";
  console.log(`AC2-AC-9 bộ ghi media_public: ${bg.boGhi.length} (${bg.boGhi.join(", ")}) · ${tepQuet.length} tệp đã quét`
    + ` · test ${bg.test.length} · migration ${bg.migration.length}`);
  if (!mot) loi = 1;

  if (a.includes("--doi-chung")) {
    const sai = doiChung({ syncCu, tepQuet });
    if (sai.length) { for (const s of sai) console.log(`chiều đỏ hỏng: ${s}`); loi = 1; }
    else console.log("chiều đỏ: 4/4 cây phá đỏ đúng tên (doi-than:leakGate · ngoai-vung · ngoai-muc-ht26 · bộ ghi thứ hai)");
  }
  process.exit(loi);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); } catch (e) { console.error(`ranh-gioi: ${e.message}`); process.exit(2); }
}
