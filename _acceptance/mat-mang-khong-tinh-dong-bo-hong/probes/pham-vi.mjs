// pham-vi.mjs — HT115 E9a: so commit mốc (khoang.txt) với đầu nhánh, chỉ đọc chữ qua git, không nạp sync-cloud.mjs.
//   node _acceptance/mat-mang-khong-tinh-dong-bo-hong/probes/pham-vi.mjs
// Thoát 0 đạt · 1 lệch, nêu tên · 3 mọi phép so đạt nhưng không đọc được sổ tên nguồn của DB trên máy, chưa soát tên.
// Bản cấy đỏ và ca «lấy thêm main» dựng trong bản nhân tạm ngoài kho, không checkout, không đụng kho này.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { docSoNguon, GOC, soTenLa } from "./so-nguon.mjs";

const SLUG = "mat-mang-khong-tinh-dong-bo-hong";
const HO_SO = `_acceptance/${SLUG}`;
const SC = "pipeline/sync-cloud.mjs";
const SB = "pipeline/lib/so-bam-cloud.mjs";
const CF = "scripts/check-freshness.mjs";
const HT85 = ["_acceptance/bat-lai-dong-bo-tang-dan/contract.md", "_acceptance/bat-lai-dong-bo-tang-dan/evals.yaml"];
/** Design doc §7. Kết bằng «/» là cả thư mục. */
const DUOC_SUA = [SC, CF, "pipeline/sync-cloud-khong-toi-pg.test.mjs", "pipeline/sync-cloud.test.mjs", "scripts/cloud-sync-hong.test.mjs", "scripts/fixtures/dong-bo-tang-dan/",
  "pipeline/tests/cum-cloud.mjs", "pipeline/test-nua.json", `docs/superpowers/specs/2026-12-29-${SLUG}-design.md`, "docs/superpowers/plans/", "docs/ROADMAP.md", `${HO_SO}/`,
  "docs/plan/lo-trinh.json", "LO-TRINH.html", "PRODUCT-MAP.md", "_acceptance/so-gioi-han.tsv", "docs/ops/runtime-map.md",
  "scripts/suite-neu-doi.test.mjs", "scripts/zalo-import-job.test.mjs"];
/** Hai tệp nới sau ngày duyệt (sổ dòng 19) vì CI bắt kê tệp test mới: gỡ đúng phần khai báo của HT115 ra thì phải bằng bản mốc từng chữ. */
const KHAI_BAO = {
  "scripts/suite-neu-doi.test.mjs": [[/^ {2}\{ suite: "pipeline_a", duong: "_acceptance\/mat-mang-khong-tinh-dong-bo-hong\/probes\/khoang\.txt", ly_do: "HT115: [^"\n]+" \},\n/m, ""],
    [/^ {2}\{ suite: "pipeline_b", duong: "_acceptance\/mat-mang-khong-tinh-dong-bo-hong\/probes\/khoang\.txt", ly_do: "HT115: [^"\n]+" \},\n/m, ""]],
  "scripts/zalo-import-job.test.mjs": [[/^ {2}"pipeline\/sync-cloud-khong-toi-pg\.test\.mjs", {3}\/\/ HT115: [^\n]+\n/m, ""], ["hai mươi hai tệp kê trước", "hai mươi mốt tệp kê trước"],
    [", HT115 mất mạng thêm một)", ")"], ["assert.equal(thay.length, 22, `PL34-AC-4", "assert.equal(thay.length, 21, `PL34-AC-4"]],
};
/** Máy sinh, một dòng rất dài mang cả chữ cũ: so số lần khớp của cả tệp thay vì dòng thêm. */
const MAY_SINH = new Set(["LO-TRINH.html", "PRODUCT-MAP.md"]);
const HAM_SOAT = ["leakGate", "anonReadable", "piiColumnLeaks", "dongNguoiLeaks", "demGop", "bangCo"];
const HAM_NGUYEN = [[SC, "buildSwapSql"], [SC, "buildDeltaSwapSql"], [SC, "daLuiChac"], [SB, "chonKieu"]];
/** Trọn hàm phải như mốc sau khi trả chỗ ghi vi phạm về cách viết cũ. anonReadable đổi khung trả về nên chỉ so câu SQL. */
const HAM_SOAT_TRON = HAM_SOAT.filter((t) => t !== "anonReadable");
const GHI_VI_PHAM = [["thay(exec, leaks, ", "leaks.push("]];
/** Nội dung của cổng soát nằm ngoài các hàm. */
const DANH_SACH = ["TIER_A_TABLES", "COT_JSON_NGUOI", "DONG_CAM_CLOUD", "CLOUD_ALLOW"];
/** Dòng duy nhất dungLuot được thêm: phần đọc dòng hỏng. */
const DONG_DOC_HONG = "      if (RE_KHONG_TOI.test(l)) mo.khongToi = true;\n";

// Biến GIT_* của tiến trình gọi (hook, rebase) không được lái các lệnh git ở đây sang kho khác.
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));
const git = (cwd, args, them = {}) => execFileSync("git", ["-C", cwd, ...args], { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["pipe", "pipe", "pipe"], ...them, env: { ...ENV, ...them.env } });
const doc = (cwd, ref, tep) => git(cwd, ["show", `${ref}:${tep}`]);

/** Trọn một hàm khai ở đầu dòng, tới dấu đóng ở đầu dòng. */
export function layHam(chu, ten) {
  const d = chu.match(new RegExp(`^(?:export )?(?:async )?function ${ten}\\(`, "m"));
  if (!d) return null;
  const het = chu.indexOf("\n}\n", d.index);
  return het < 0 ? null : chu.slice(d.index, het + 3);
}
/** Trọn một hằng khai ở đầu dòng, tới dấu «;» cuối dòng đầu tiên không thụt vào. */
export function layHang(chu, ten) {
  const d = chu.match(new RegExp(`^(?:export )?const ${ten} = `, "m"));
  if (!d) return null;
  const het = chu.slice(d.index).match(/^(?:(?:export )?const .*|[}\])].*);$/m);
  return het ? chu.slice(d.index, d.index + het.index + het[0].length) : null;
}
/** Mọi chuỗi của một đoạn mã, theo thứ tự; chuỗi mẫu lấy trọn cả phần ${…}. Bỏ chú thích và biểu thức chính quy. */
export function chuoi(ma) {
  const ra = [];
  let truoc = "";
  const nhay = (i, c) => { // vị trí ngay sau chuỗi mở ở i
    for (i++; i < ma.length; i++) {
      if (ma[i] === "\\") i++;
      else if (ma[i] === c) return i + 1;
      else if (c === "`" && ma[i] === "$" && ma[i + 1] === "{") i = khoi(i + 2) - 1;
    }
    throw new Error("chuỗi không đóng");
  };
  const khoi = (i) => { // vị trí ngay sau «}» đóng phần ${
    for (let sau = 1; i < ma.length;) {
      const c = ma[i];
      if (c === '"' || c === "'" || c === "`") { i = nhay(i, c); continue; }
      if (c === "{") sau++;
      if (c === "}" && --sau === 0) return i + 1;
      i++;
    }
    throw new Error("phần ${ không đóng");
  };
  for (let i = 0; i < ma.length;) {
    const c = ma[i];
    if (ma.startsWith("//", i)) { i = ma.indexOf("\n", i); if (i < 0) break; continue; }
    if (ma.startsWith("/*", i)) { i = ma.indexOf("*/", i) + 2; continue; }
    if (c === "/" && /[(,=:;!&|?{}[\n]/.test(truoc)) {
      for (i++; ma[i] !== "/"; i++) if (ma[i] === "\\") i++;
      truoc = "/"; i++; continue;
    }
    if (c === '"' || c === "'" || c === "`") { const j = nhay(i, c); ra.push(ma.slice(i, j)); i = j; truoc = c; continue; }
    if (!/[ \t]/.test(c)) truoc = c;
    i++;
  }
  return ra;
}
const cauSql = (ham) => chuoi(ham).filter((s) => /\b(?:SELECT|UNION ALL|WHERE|GROUP BY|ORDER BY)\b|to_regclass/.test(s));

/** So hai commit trong kho `cwd`; trả danh sách lỗi có tên. `soNguon`: các tên phải vắng ở dòng thêm. */
function soat(cwd, moc, dau, soNguon = []) {
  const loi = [];
  const doi = git(cwd, ["diff", "--name-only", "--no-renames", moc, dau]).split("\n").filter(Boolean);
  if (!doi.includes(SC) || !doi.includes(CF)) loi.push("khoảng so rỗng hay thiếu hai tệp mã của hàng: mốc sai");
  for (const t of doi) if (!DUOC_SUA.some((x) => (x.endsWith("/") ? t.startsWith(x) : t === x))) loi.push(`tệp ngoài danh sách: ${t}`);
  const c = (tep) => [doc(cwd, moc, tep), doc(cwd, dau, tep)];
  for (const [tep, go] of Object.entries(KHAI_BAO)) {
    if (!doi.includes(tep)) continue;
    const [a, b] = c(tep);
    if (a !== go.reduce((s, [moi, cu]) => s.replace(moi, () => cu), b)) loi.push(`tệp khai báo đổi ngoài dòng của HT115: ${tep}`);
  }
  const [sc0, sc1] = c(SC);
  const [cf0, cf1] = c(CF);
  const [sb0, sb1] = c(SB);
  const ma = { [SC]: [sc0, sc1], [SB]: [sb0, sb1] };
  for (const [tep, ten] of HAM_NGUYEN) {
    const [a, b] = ma[tep].map((x) => layHam(x, ten));
    if (!a || a !== b) loi.push(`hàm ${ten} đổi`);
  }
  if (sb0 !== sb1) loi.push("tệp so-bam-cloud.mjs đổi");
  const [d0, d1] = [layHam(cf0, "dungLuot"), layHam(cf1, "dungLuot")];
  if (!d0 || !d1 || d0 !== d1.replace(DONG_DOC_HONG, "")) loi.push("hàm dungLuot đổi ngoài phần đọc dòng hỏng");
  for (const ten of HAM_SOAT) {
    const [a, b] = [sc0, sc1].map((x) => { const h = layHam(x, ten); return h ? cauSql(h) : null; });
    if (!a?.length || !b) { loi.push(`không đọc được câu soát của ${ten}`); continue; }
    if (a.length !== b.length || a.some((s, i) => s !== b[i])) loi.push(`câu soát trong ${ten} đổi: ${a.length} câu ở mốc, ${b.length} câu nay`);
  }
  for (const ten of HAM_SOAT_TRON) {
    const [a, b] = [sc0, sc1].map((x) => layHam(x, ten));
    if (!a || !b || a !== GHI_VI_PHAM.reduce((x, [cu, moi]) => x.replaceAll(cu, moi), b)) loi.push(`hàm soát ${ten} đổi ngoài chỗ ghi vi phạm`);
  }
  for (const ten of DANH_SACH) {
    const [a, b] = [sc0, sc1].map((x) => layHang(x, ten));
    if (!a || a !== b) loi.push(`danh sách ${ten} đổi`);
  }
  if (!/^export const LEAK_GATE_TRAN_S = 45;$/m.test(sc1)) loi.push("hằng số LEAK_GATE_TRAN_S khác 45");
  if (!/^export const CLOUD_SYNC_MAC_DINH = Object\.freeze\(\{ nguong: 2, /m.test(cf1)) loi.push("hằng số ngưỡng hai lượt liền khác 2");
  for (const t of HT85) { const [a, b] = c(t); if (a !== b) loi.push(`hồ sơ HT85 đổi: ${path.basename(t)}`); }
  for (const t of soNguon.length ? doi : []) {
    let n;
    if (MAY_SINH.has(t)) n = soTenLa(doc(cwd, dau, t), soNguon) - soTenLa(doc(cwd, moc, t), soNguon);
    else {
      const them = git(cwd, ["diff", "-U0", "--no-renames", moc, dau, "--", t]).split("\n").filter((l) => l.startsWith("+") && !l.startsWith("+++ ")).map((l) => l.slice(1)).join("\n");
      n = soTenLa(them, soNguon);
    }
    if (n > 0) loi.push(`tên nguồn ở dòng thêm: ${t}, ${n} lần`);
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

// ---------------------------------------------------------------- bản nhân tạm
const tam = mkdtempSync(path.join(tmpdir(), "ht115-pv-"));
let soCay = 0;
try {
  const kho = path.join(tam, "kho");
  git(GOC, ["clone", "-q", "--shared", "--no-checkout", "--no-tags", GOC, kho]);
  const AI = { GIT_AUTHOR_NAME: "thu", GIT_AUTHOR_EMAIL: "thu@localhost", GIT_COMMITTER_NAME: "thu", GIT_COMMITTER_EMAIL: "thu@localhost" };
  /** Commit mới: cây của `goc` với các tệp [đường, chữ] thay, cha là `cha`. */
  const cam = (goc, tep, cha) => {
    git(kho, ["read-tree", goc]);
    for (const [duong, chu] of tep) {
      const o = git(kho, ["hash-object", "-w", "--stdin"], { input: chu }).trim();
      git(kho, ["update-index", "--add", "--cacheinfo", `100644,${o},${duong}`]);
    }
    return git(kho, ["commit-tree", git(kho, ["write-tree"]).trim(), ...cha.flatMap((x) => ["-p", x]), "-m", "thu"], { env: AI }).trim();
  };
  const thay = (tep, cu, moi) => {
    const s = doc(kho, DAU, tep);
    if (!s.includes(cu)) throw new Error(`bản cấy không tìm được chữ «${String(cu).slice(0, 60)}» trong ${tep}`);
    return [tep, s.replace(cu, () => moi)];
  };
  const trongHam = (tep, ten) => { const h = layHam(doc(kho, DAU, tep), ten); return thay(tep, h, h.replace(/\n}\n$/, "\n  // cấy\n}\n")); };
  const GIA = [{ code: "S99", realName: "Nguonthu Gia", wholeOnly: false }];
  const CAY = [
    ["hàm buildSwapSql đổi", trongHam(SC, "buildSwapSql")],
    ["hàm buildDeltaSwapSql đổi", trongHam(SC, "buildDeltaSwapSql")],
    ["hàm daLuiChac đổi", trongHam(SC, "daLuiChac")],
    ["hàm chonKieu đổi", trongHam(SB, "chonKieu")],
    ["hàm dungLuot đổi ngoài phần đọc dòng hỏng", trongHam(CF, "dungLuot")],
    ["tệp so-bam-cloud.mjs đổi", [SB, `${doc(kho, DAU, SB)}// cấy\n`]],
    ["hằng số LEAK_GATE_TRAN_S khác 45", thay(SC, "LEAK_GATE_TRAN_S = 45;", "LEAK_GATE_TRAN_S = 90;")],
    ["hằng số ngưỡng hai lượt liền khác 2", thay(CF, "nguong: 2,", "nguong: 3,")],
    ["câu soát trong leakGate đổi", thay(SC, / {2}const acl = await exec\(`[^`]*`\);\n/.exec(doc(kho, DAU, SC))[0], "  const acl = [{ n: 0 }];\n")],
    ["hàm soát leakGate đổi ngoài chỗ ghi vi phạm", thay(SC, /"offer_unit",? ?/.exec(layHam(doc(kho, DAU, SC), "leakGate"))[0], "")],
    ["hàm soát leakGate đổi ngoài chỗ ghi vi phạm", thay(SC, "if (airdna[0].n > 0)", "if (airdna[0].n > 1)")],
    ["danh sách TIER_A_TABLES đổi", thay(SC, 'TIER_A_TABLES = ["user_events", ', "TIER_A_TABLES = [")],
    ["hồ sơ HT85 đổi: contract.md", thay(HT85[0], "\n## Criteria", "\ncấy\n\n## Criteria")],
    ["tên nguồn ở dòng thêm: docs/ops/runtime-map.md", ["docs/ops/runtime-map.md", `${doc(kho, DAU, "docs/ops/runtime-map.md")}cấy Nguonthu Gia\n`], GIA],
    ["tệp ngoài danh sách: app/cay.txt", ["app/cay.txt", "cấy\n"]],
    ["tệp khai báo đổi ngoài dòng của HT115: scripts/suite-neu-doi.test.mjs", thay("scripts/suite-neu-doi.test.mjs", "S4V-AC-5 bảng vùng không phủ hết", "S4V-AC-5 cấy")],
    ["tệp khai báo đổi ngoài dòng của HT115: scripts/zalo-import-job.test.mjs", thay("scripts/zalo-import-job.test.mjs", "  soTepNhac(thay, TEP_NHAC);\n", "")],
  ];
  for (const [mong, tep, so] of CAY) {
    const ra = soat(kho, MOC, cam(DAU, [tep], [DAU]), so);
    const dung = ra.some((x) => x.startsWith(mong));
    console.log(`bản cấy ${++soCay}: ${dung ? "đỏ" : "KHÔNG BỊ BẮT"} — ${mong}`);
    if (!dung) loi.push(`chiều đỏ không bắt được: ${mong}`);
  }
  // Lấy thêm một commit main của hàng khác: mốc cập nhật thì xanh, mốc cũ thì đỏ vì tệp của hàng khác lọt vào khoảng so.
  const KHAC = ["app/hang-khac.txt", "việc của hàng khác\n"];
  const main2 = cam(MOC, [KHAC], [MOC]);
  const nhanh2 = cam(DAU, [KHAC], [DAU, main2]);
  const moi = soat(kho, main2, nhanh2);
  const goc = soat(GOC, MOC, DAU);
  if (moi.length > goc.length) loi.push(`lấy thêm main và cập nhật mốc mà đỏ: ${moi.join(" | ")}`);
  else console.log("lấy thêm một commit main, cập nhật mốc: không thêm lỗi nào");
  if (!soat(kho, MOC, nhanh2).includes(`tệp ngoài danh sách: ${KHAC[0]}`)) loi.push("lấy thêm main mà giữ mốc cũ: không bị nêu");
} finally {
  rmSync(tam, { recursive: true, force: true });
}

let ma = loi.length ? 1 : 0;
try {
  const ten = soat(GOC, MOC, DAU, await docSoNguon()).filter((x) => x.startsWith("tên nguồn"));
  loi.push(...ten);
  if (ten.length) ma = 1;
  else console.log("tên nguồn thật ở dòng thêm, ngoài tên đã có trong AGENTS.md: 0");
} catch (e) {
  console.log(`tên nguồn: ${e.message}, chưa soát`);
  ma ||= 3;
}
for (const x of loi) console.log(`ĐỎ ${x}`);
console.log(`phạm vi: ${loi.length} lỗi, ${soCay} bản cấy`);
process.exit(ma);
