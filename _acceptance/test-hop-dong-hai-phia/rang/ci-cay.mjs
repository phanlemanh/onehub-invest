// ci-cay.mjs — BT4 E13 · AC-9: dựng ba commit cấy lỗi cho bốn lượt CI thử, từ đúng một commit gốc. Chỉ tạo commit trong kho máy này (chỉ mục
// git tạm), không đổi cây làm việc, không tạo nhánh, không đẩy. Neo sửa phải thấy đúng một lần, không thì thoát 2.
//   node ci-cay.mjs <commit gốc>    → in JSON { sach, bo_ghi_hong, khuon_cu_bi_sua, bo_nap_hong }: { sha, ten }
import { execFileSync } from "node:child_process";
import { join } from "node:path";

import { git, GOC, tam, thoat } from "./chung.mjs";
import { BO_GHI } from "./dot-bien.mjs";

const GOC_SHA = git("rev-parse", "--verify", `${process.argv[2]}^{commit}`).trim();
const chiMuc = join(tam("bt4-ci-cay-"), "chi-muc");
const g = (a, input) => execFileSync("git", ["-C", GOC, ...a], { input, encoding: "utf8", env: { ...process.env, GIT_INDEX_FILE: chiMuc }, maxBuffer: 1 << 28 }).trim();
const cacTep = (thuMuc) => git("ls-tree", "--name-only", GOC_SHA, `${thuMuc}/`).trim().split("\n");
/** Commit con của `cha`: thay `neo` bằng `thay` trong `tep` (không tep thì commit rỗng). */
function commit(cha, tieuDe, tep, neo, thay) {
  g(["read-tree", cha]);
  if (tep) {
    const s = git("show", `${cha}:${tep}`);
    const n = s.split(neo).length - 1;
    if (n !== 1) thoat(2, `neo «${neo.trim().slice(0, 60)}» có ${n} chỗ, cần đúng 1`);
    const [che] = git("ls-files", "-s", "--", tep).split(" ");
    g(["update-index", "--cacheinfo", `${che || "100644"},${g(["hash-object", "-w", "--stdin"], s.replace(neo, () => thay))},${tep}`]);
  }
  return g(["commit-tree", g(["write-tree"]), "-p", cha, "-m", `test(ci): ${tieuDe} (ci-probe, test-hop-dong-hai-phia)`]);
}

const s08 = BO_GHI.find((b) => b.nhan === "S08 danh mục");
const tepS08 = cacTep(s08.thuMuc).find((t) => s08.duoi.test(t.split("/").at(-1)));
const [truong, neo, thay] = s08.truong;
const NEO_KHUON = `"project_tree": {\n      meta: {\n        "string": ["from"],\n      },`;
const sua = commit(GOC_SHA, "sửa khuôn của phiên bản cũ", "collector/contract/hop-dong.mjs", NEO_KHUON, NEO_KHUON.replace(`["from"],`, `["from"],\n        "number": ["from"],`));
console.log(JSON.stringify({
  sach: { sha: GOC_SHA, ten: [] },
  bo_ghi_hong: { sha: commit(GOC_SHA, `bộ ghi S08 bỏ trường ${truong}`, tepS08, neo, thay), ten: [`bên thu · ${s08.nhan}`, truong] },
  khuon_cu_bi_sua: { sha: commit(sua, "commit không đổi khuôn"), ten: ["s10-bang-hang@4/project_tree/meta.from"] },
  bo_nap_hong: { sha: commit(GOC_SHA, "bộ nạp S09 thôi nhận phiên bản 16", "pipeline/import-s09-danh-ba.mjs", "SCHEMA_DANH_BA = [15, 16]", "SCHEMA_DANH_BA = [15]"), ten: ["s09-danh-ba@16", "chưa hỗ trợ"] },
}, null, 1));
