#!/usr/bin/env node
/**
 * HT82 AC-5 (E5) — sáu ca VH5 đổi con số mà không ca nào bị gỡ hay yếu đi. Chạy trên cây tạm, không sửa cây này, không DB, không mạng.
 *   (1) tên ca, số ca tự bỏ qua và hồ sơ VH5 so với commit gốc · (2) mỗi ca bị sửa một lỗi cấy riêng, phải đỏ ở chính ca ấy
 *   (3) bỏ lần lượt từng dòng của hai bảng thật · (4) thêm job thử chỉ sửa ba chỗ · (5) bốn ca của AC-3 trên mã trước hàng này
 * Thoát 0 đạt · 1 có mục đỏ · 2 không đo được (thiếu commit gốc).
 */
import { execFile, execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BANG_JOB, CHUA_BAT } from "../../../scripts/lib/canh-bao/job.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const GOC = "a4635e5ae"; // commit gộp VH5 vào main, 22/12
const T_VH5 = "scripts/canh-bao-job.test.mjs";
const T_MOI = "scripts/canh-bao-bang-job.test.mjs";
const JOB = "scripts/lib/canh-bao/job.mjs";
const XET = "scripts/lib/canh-bao/xet-job.mjs";
const RB = "docs/ops/canh-bao-day.md";
const git = (...a) => execFileSync("git", a, { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28 });
try {
  git("cat-file", "-e", `${GOC}^{commit}`);
} catch {
  console.log(`không đo được: kho này không có commit gốc ${GOC} (lịch sử nông?)`);
  process.exit(2);
}

const loi = [];
const xet = (dat, cau) => {
  console.log(`${dat ? "đạt" : "ĐỎ "} ${cau}`);
  if (!dat) loi.push(cau);
};
const goc = mkdtempSync(path.join(os.tmpdir(), "ht82-e5-"));
let soCay = 0;
/**
 * Cây tạm cho tệp test VH5: `scripts` và `docs/ops` là bản chép (chỗ cấy lỗi), phần còn lại là liên kết về cây này. `docs` và `pipeline`
 * là thư mục thật chứa liên kết, vì `git check-ignore` không đi qua liên kết. `sua` = [[tệp, cũ, mới]…], chuỗi cũ phải có đúng một lần.
 */
function cay(sua = []) {
  const d = path.join(goc, `c${++soCay}`);
  const CHEP = new Set(["scripts", "docs/ops", ".gitignore", "_acceptance/don-bao-dong-gia"]);
  const dat = (f) => {
    if (CHEP.has(f)) cpSync(path.join(ROOT, f), path.join(d, f), { recursive: true });
    else if (["docs", "pipeline", "_acceptance"].includes(f)) {
      mkdirSync(path.join(d, f));
      for (const con of readdirSync(path.join(ROOT, f))) if (con !== "logs") dat(`${f}/${con}`);
    } else symlinkSync(path.join(ROOT, f), path.join(d, f));
  };
  mkdirSync(d);
  for (const f of git("ls-tree", "--name-only", "HEAD").trim().split("\n")) dat(f);
  execFileSync("git", ["init", "-q", d]);
  for (const [f, cu, moi] of sua) {
    const s = readFileSync(path.join(d, f), "utf8");
    if (s.split(cu).length !== 2) throw new Error(`lỗi cấy không áp được: ${f}: ${cu}`);
    writeFileSync(path.join(d, f), s.replace(cu, moi));
  }
  return d;
}
/** Chạy test theo mẫu tên; trả ca xanh, ca tự bỏ qua, ca đỏ vì khẳng định, ca đỏ vì lý do khác (gồm tệp không nạp được). */
const chay = (d, tep, mau, env = {}) =>
  new Promise((xong) => {
    const e = { ...process.env, ...env };
    delete e.NODE_TEST_CONTEXT;
    execFile(process.execPath, ["--test", "--test-reporter=tap", ...(mau ? ["--test-name-pattern", mau] : []), tep], { cwd: d, env: e, encoding: "utf8", maxBuffer: 1 << 28 }, (_, ra) => {
      const kq = { xanh: [], boQua: [], do: [], khac: [] };
      const khoi = ra.split(/^(?=\s*(?:not )?ok \d+ - )/m);
      for (const k of khoi) {
        const m = k.match(/^\s*(not )?ok \d+ - (.*?)(?: # .*)?\n/);
        if (!m || m[2].endsWith(".mjs") && !m[1]) continue;
        if (/ # SKIP/.test(m[0])) kq.boQua.push(m[2]);
        else if (!m[1]) kq.xanh.push(m[2]);
        else if (/ERR_ASSERTION/.test(k)) kq.do.push(m[2]);
        else if (!/subtestsFailed/.test(k)) kq.khac.push(m[2]);
      }
      xong(kq);
    });
  });
/** Chạy song song có trần, giữ thứ tự. */
async function songSong(ds, tran = 6) {
  const ra = [];
  let i = 0;
  await Promise.all(Array.from({ length: tran }, async () => {
    while (i < ds.length) {
      const k = i++;
      ra[k] = await ds[k]();
    }
  }));
  return ra;
}
/** Tên mọi ca, gồm ca đặt tên bằng khuôn `…${ten}…` trong vòng lặp (giữ nguyên chữ khuôn). Lời gọi test() nào không đọc được tên thì dừng. */
const tenCa = (s) => {
  const ten = [...s.matchAll(/^ *test\((?:"(VH5-(?:[^"\\]|\\.)*)"|`(VH5-[^`]*)`)/gm)].map((m) => m[1] ?? m[2]);
  const goi = (s.match(/^ *test\(/gm) ?? []).length;
  if (ten.length !== goi) throw new Error(`đọc được ${ten.length} tên trên ${goi} lời gọi test()`);
  return ten;
};
/** Tên ca hay khuôn tên → biểu thức khớp trọn tên lúc chạy. */
const khop = (ten) => new RegExp(`^${ten.split(/\$\{[^}]*\}/).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join(".+")}$`);

async function phan1() {
  // Ca đổi tên, viết trước: chỉ bỏ con số khỏi tên.
  const DOI_TEN = {
    "VH5-AC-3 thuần: bảng 18 job so từng dòng với bảng viết tay": "VH5-AC-3 thuần: bảng job so từng dòng với bảng viết tay",
    "VH5-AC-3 ngưỡng: mỗi job chuỗi ngưỡng−1 rồi xanh → 0 mở; chuỗi = ngưỡng → 1 mở, thêm 3 lượt đỏ vẫn 1 (36 ca)": "VH5-AC-3 ngưỡng: mỗi job chuỗi ngưỡng−1 rồi xanh → 0 mở; chuỗi = ngưỡng → 1 mở, thêm 3 lượt đỏ vẫn 1 (hai ca mỗi job)",
    "VH5-AC-3 chiều đỏ: >= thành > → 18 ca «bằng ngưỡng» đỏ": "VH5-AC-3 chiều đỏ: >= thành > → mọi ca «bằng ngưỡng» đỏ",
    "VH5-AC-8 63 gói khớp khuôn đóng, tên đúng bảng, đủ ba dòng số, soát tầng A rỗng, workflow nhận cả 63": "VH5-AC-8 mọi gói khớp khuôn đóng, tên đúng bảng, đủ ba dòng số, soát tầng A rỗng, workflow nhận hết",
    "VH5-AC-8 runbook có mục Job hỏng với đủ 21 tên; chiều đỏ: dòng nhật ký thô trong thân lệch khuôn": "VH5-AC-8 runbook có mục Job hỏng với đủ mọi tên; chiều đỏ: dòng nhật ký thô trong thân lệch khuôn",
  };
  const cu = git("show", `${GOC}:${T_VH5}`);
  const moi = readFileSync(path.join(ROOT, T_VH5), "utf8");
  const sai = (a, b) => {
    const mong = a.map((t) => DOI_TEN[t] ?? t);
    return [...mong.filter((t) => !b.includes(t)), ...b.filter((t) => !mong.includes(t))];
  };
  const [a, b] = [tenCa(cu), tenCa(moi)];
  xet(a.length > 50 && a.length === b.length && sai(a, b).length === 0, `(1) tên ca VH5: ${a.length} trước, ${b.length} sau, ghép một-một, ${Object.keys(DOI_TEN).length} ca đổi tên`);
  xet(sai(a, b.slice(1)).length === 1, "(1) chiều đỏ: mất một ca thì phép ghép báo đúng một");
  const boQua = (s) => (s.match(/\bskip\b|\btodo\b|\.only\b/g) ?? []).length;
  xet(boQua(moi) <= boQua(cu), `(1) chữ skip/todo/only: ${boQua(cu)} trước, ${boQua(moi)} sau`);
  xet(git("diff", "--name-only", GOC, "--", "_acceptance/don-bao-dong-gia").trim() === "" && git("status", "--porcelain", "--", "_acceptance/don-bao-dong-gia").trim() === "", "(1) hồ sơ VH5 không đổi tệp nào");
  console.log(`(1) diff trọn của ${T_VH5}:\n${git("diff", "-U0", GOC, "--", T_VH5)}`);
}

const HET_BANG = "  ].map(dong),\n);\n\nexport const CHUA_BAT";
const HET_CHUA = "  ].map(dong),\n);\n\n/** Mọi tên";
const BO = '.filter((j) => j.ten !== process.env.BO_DONG)';
const SUA_BO = [
  [JOB, HET_BANG, HET_BANG.replace(".map(dong)", `.map(dong)${BO}`)],
  [JOB, HET_CHUA, HET_CHUA.replace(".map(dong)", `.map(dong)${BO}`)],
];

async function phan23() {
  const bo = cay(SUA_BO);
  const o = [
    // [ca bị sửa, lỗi cấy, cây, biến môi trường]
    ["VH5-AC-3 thuần: bảng job", "đổi ngưỡng của smoke", cay([[JOB, 'ten: "smoke", nguong: 1', 'ten: "smoke", nguong: 3']])],
    ["VH5-AC-3 ngưỡng: mỗi job", "bảng thật thiếu một dòng", bo, { BO_DONG: "smoke" }],
    ["VH5-AC-3 chiều đỏ: >= thành >", "một job mở không theo ngưỡng", cay([[XET, "if (st.lien >= j.nguong ||", 'if ((j.ten === "smoke" && st.lien >= 1) || st.lien >= j.nguong ||']])],
    ["VH5-AC-4 thuần: 23 nhãn chụp", "nhãn ngoài bản chụp ở bảng chưa bật", cay([[JOB, HET_CHUA, HET_CHUA.replace("  ].map", '    { nhan: "job-la", ten: "job-la", lyDo: "x" },\n  ].map')]])],
    ["VH5-AC-8 mọi gói", "danh sách tên thiếu một tên", cay([[JOB, "...BANG_JOB.map((j) => j.ten), ...BUOC_MODEL]", '...BANG_JOB.map((j) => j.ten).filter((t) => t !== "smoke"), ...BUOC_MODEL]']])],
    ["VH5-AC-9 chuỗi trích", "bảng thật thiếu một dòng không có dữ liệu", bo, { BO_DONG: "colima-tu-len" }],
  ];
  const lanh = cay();
  await songSong(o.map(([ca, cay_, d, env]) => async () => {
    const mau = `^${ca.replace(/[>=]/g, ".")}`;
    const [x, p] = [await chay(lanh, T_VH5, mau), await chay(d, T_VH5, mau, env)];
    xet(x.xanh.length === 1 && !x.do.length && !x.khac.length, `(2) «${ca}» cây lành: xanh`);
    xet(p.do.length === 1 && p.do[0].startsWith(ca) && !p.khac.length, `(2) «${ca}» ← ${cay_}: đỏ vì khẳng định ở chính ca ấy`);
  }));
  const MAU = "^VH5-AC-[34] thuần";
  const nen = await chay(bo, T_VH5, MAU, { BO_DONG: "" });
  xet(nen.xanh.length === 2 && !nen.do.length, "(3) đối chứng: không bỏ dòng nào thì xanh");
  const dong = [...BANG_JOB, ...CHUA_BAT].map((j) => j.ten);
  const kq = await songSong(dong.map((ten) => () => chay(bo, T_VH5, MAU, { BO_DONG: ten })), 8);
  const lot = dong.filter((_, i) => !kq[i].do.length || kq[i].khac.length);
  xet(dong.length === 25 && lot.length === 0, `(3) bỏ lần lượt ${dong.length} dòng (${BANG_JOB.length} + ${CHUA_BAT.length}): ${dong.length - lot.length} lượt có ca đỏ vì khẳng định${lot.length ? `; lọt: ${lot}` : ""}`);
}

async function phan4() {
  const thuc = [JOB, HET_BANG, HET_BANG.replace("  ].map", '    { nhan: "job-thu", ten: "job-thu", nguong: 1 },\n  ].map')];
  const tay = [T_VH5, "];\nconst SO_JOB", '  ["job-thu", "job-thu", 1, []],\n];\nconst SO_JOB'];
  const rb = [RB, "| `doc-gop-hang-ngay` |", "| `job-thu` | job thử | 1 | xem nhật ký |\n| `doc-gop-hang-ngay` |"];
  // Trọn tệp, chia nhóm chạy cùng lúc: riêng ca phát lại với thước thật đã hơn hai phút. Tổng số ca so với số ca của tệp ở dưới.
  const dDu = cay([thuc, tay, rb]);
  const NHOM = ["^VH5-AC-(1|3|4|8|10) ", "^VH5-AC-2 ", "^VH5-AC-(5|6|7) ", "^VH5-AC-9 (?!phát lại)", "^VH5-AC-9 phát lại .*không thước", "^VH5-AC-9 phát lại (?!.*không thước)"];
  const [nhom, thieuRb, thieuTay] = await Promise.all([
    Promise.all(NHOM.map((m) => chay(dDu, T_VH5, m))),
    chay(cay([thuc, tay]), T_VH5, "^VH5-AC-(3|4|8) "),
    chay(cay([thuc, rb]), T_VH5, "^VH5-AC-(3|4|8) "),
  ]);
  const gop = (k) => nhom.flatMap((x) => x[k]);
  const ten = tenCa(readFileSync(path.join(ROOT, T_VH5), "utf8")).map(khop);
  const daChay = [...gop("xanh"), ...gop("boQua")];
  // Mọi tên trong tệp đều đã chạy, và mọi ca đã chạy đều có tên trong tệp, không ca nào chạy hai lần.
  const du = ten.every((re) => daChay.some((t) => re.test(t))) && daChay.every((t) => ten.some((re) => re.test(t))) && new Set(daChay).size === daChay.length;
  // Ca duy nhất được tự bỏ qua: ca đọc nhật ký thật, trên máy không phải máy thu.
  const boQuaLa = gop("boQua").filter((t) => !t.startsWith("VH5-AC-9 trên máy thu"));
  const hong = [...gop("do"), ...gop("khac"), ...boQuaLa];
  xet(hong.length === 0 && du, `(4) thêm job thử ở ba chỗ, chạy trọn tệp test VH5: ${gop("xanh").length} trên ${daChay.length + gop("do").length + gop("khac").length} ca xanh, đủ ${ten.length} tên của tệp, ${gop("boQua").length} tự bỏ qua${hong.map((t) => `; hỏng: ${t}`).join("")}`);
  xet(thieuRb.do.length === 1 && thieuRb.do[0].startsWith("VH5-AC-8 runbook"), `(4) thiếu dòng runbook: đỏ đúng ở ca runbook`);
  xet(thieuTay.do.some((t) => t.startsWith("VH5-AC-3 thuần")), `(4) thiếu dòng bảng viết tay: đỏ ở ${thieuTay.do.length} ca, gồm ca so từng dòng`);
}

async function phan5() {
  const d = cay();
  rmSync(path.join(d, "scripts/lib/canh-bao"), { recursive: true });
  mkdirSync(path.join(d, "cu"));
  writeFileSync(path.join(d, "cu.tar"), execFileSync("git", ["archive", GOC, "scripts/lib/canh-bao", "scripts/canh-bao-day.mjs", "scripts/canh-bao-day/goi-lenh.mjs"], { cwd: ROOT, maxBuffer: 1 << 28 }));
  execFileSync("tar", ["-xf", path.join(d, "cu.tar"), "-C", d]);
  xet(!readFileSync(path.join(d, XET), "utf8").includes("luotDay"), "(5) cây mang mã trước hàng này");
  const NANG = "^HT82-AC-3 trạng thái của mã cũ";
  const [cu, moi, doi, nang] = await Promise.all([
    chay(d, T_MOI, "^HT82-AC-3 bốn ca"),
    chay(ROOT, T_MOI, "^HT82-AC-3 bốn ca"),
    chay(d, T_MOI, "^HT82-AC-2 phiên mới"),
    chay(ROOT, T_MOI, NANG, { HT82_MA_CU: path.join(d, "scripts/canh-bao-day.mjs") }),
  ]);
  xet(nang.xanh.length === 1 && nang.do.length === 0, "(5) tệp trạng thái do chính mã trước hàng này ghi, mã này đọc tiếp: không đếm lại, có mốc ngay lượt sau");
  xet(cu.xanh.length === 1 && moi.xanh.length === 1, "(5) bốn ca không phải phiên mới: mã trước và mã này cùng cho đúng số việc và số đỏ liền đã khai");
  xet(doi.do.length === 1, "(5) đối chứng: ca phiên mới đỏ trên mã trước hàng này");
}

try {
  await phan1();
  await Promise.all([phan23(), phan4(), phan5()]);
} finally {
  rmSync(goc, { recursive: true, force: true });
}
console.log(loi.length ? `KHÔNG ĐẠT: ${loi.length} mục đỏ` : "ĐẠT");
process.exit(loi.length ? 1 : 0);
