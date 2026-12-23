// e7-e8.mjs — hồ sơ pipeline-that-chia-phan, E7 (AC-7 trần giờ hai ca) và E8 (AC-8 không động bên ngoài).
// Phép so neo vào hai mốc của chính hồ sơ (rang/moc.json: goc = commit gốc của nhánh, chot = commit chốt mã), không neo vào main:
// việc sau sửa hợp lệ các tệp này không làm hồ sơ đỏ. Mỗi lượt tự chạy chiều đỏ và đối chứng trên kho git giả.
//   node e7-e8.mjs E7 | E8
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const GOC = path.resolve(import.meta.dirname, "../../..");
const git = (kho, ...a) => execFileSync("git", ["-C", kho, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const thu = (kho, ...a) => spawnSync("git", ["-C", kho, ...a], { encoding: "utf8" });

const TEP_79 = "pipeline/scripts/transform-zalo-loai-tin-doi-chieu.test.mjs";
const TEP_AC8 = "pipeline/scripts/test-posts.test.mjs";
const NGOAI = ["_acceptance/config.yaml", "pipeline/package.json", "scripts/pipeline-that.test.mjs", "scripts/vai-may.test.mjs",
  "scripts/pipeline-that-hang-ngay.test.mjs", "scripts/suite-neu-doi.test.mjs", "scripts/db-thu.test.mjs"];

/** Dòng thêm, bớt của diff một tệp giữa hai mốc. */
function dongDoi(kho, a, b, tep) {
  return git(kho, "diff", "--unified=0", a, b, "--", tep).split("\n")
    .filter((l) => /^[+-]/.test(l) && !/^(\+\+\+|---) /.test(l)).map((l) => l.slice(1));
}
const daGop = (kho, chot, main) => thu(kho, "merge-base", "--is-ancestor", chot, main).status === 0;

/** E7: lỗi (mảng chuỗi) của hai tệp test ở kho `kho` với mốc `moc`. */
export function loiE7(kho, moc, main = "origin/main") {
  const loi = [];
  if (!moc.chot) return ["moc.json chưa ghi commit chốt"];
  const choPhep = [/^\s*\/\//, /^\s*$/, /^const TRAN_79 = [\d_]+;$/, /^test\("AC-8 thước dư lượng bắt được tin giả", \{ timeout: [\d_]+ \}, async \(\) => \{$/];
  for (const tep of [TEP_79, TEP_AC8]) {
    for (const l of dongDoi(kho, moc.goc, moc.chot, tep)) if (!choPhep.some((re) => re.test(l))) loi.push(`${tep}: dòng đổi ngoài trần và chú thích: ${l.trim()}`);
  }
  const ban79 = git(kho, "show", `${moc.chot}:${TEP_79}`);
  const tran = ban79.match(/^const TRAN_79 = ([\d_]+);$/m)?.[1]?.replaceAll("_", "");
  if (tran !== "2700000") loi.push(`trần SLT-DC-7/9 đọc ra ${tran ?? "không thấy"} ms, phải 2.700.000`);
  if (!/kiemLuoi\(c, TRAN_79 \/ 1000, "ca 7\/9"\)/.test(ban79) || !/if \(v !== `\$\{tranGiay \+ 30\}s`\)/.test(ban79)) {
    loi.push("lưới máy chủ của SLT-DC-7/9 không còn tính từ trần cộng 30 giây");
  }
  const tranAc8 = git(kho, "show", `${moc.chot}:${TEP_AC8}`).match(/test\("AC-8 thước dư lượng bắt được tin giả", \{ timeout: ([\d_]+) \}/)?.[1]?.replaceAll("_", "");
  if (tranAc8 !== "1350000") loi.push(`trần AC-8 đọc ra ${tranAc8 ?? "không thấy"} ms, phải 1.350.000`);
  if (!daGop(kho, moc.chot, main)) {
    for (const tep of [TEP_79, TEP_AC8]) {
      if (thu(kho, "diff", "--quiet", moc.chot, "HEAD", "--", tep).status !== 0) loi.push(`${tep} ở HEAD khác bản ở commit chốt (nhánh chưa vào main)`);
    }
  }
  return loi;
}

/** E8: lỗi của «không động bên ngoài» ở kho `kho`. */
export function loiE8(kho, moc, main = "origin/main") {
  if (!moc.chot) return ["moc.json chưa ghi commit chốt"];
  const doi = git(kho, "diff", "--name-only", moc.goc, moc.chot).split("\n").filter(Boolean);
  const loi = NGOAI.filter((t) => doi.includes(t)).map((t) => `tệp ngoài vùng đổi giữa commit gốc và commit chốt: ${t}`);
  if (!daGop(kho, moc.chot, main)) {
    // So với điểm nhánh lấy main gần nhất, không so với commit chốt: nhánh lấy main về thì tệp hàng khác đã đổi trên main không phải của hồ sơ này.
    const nen = git(kho, "merge-base", "HEAD", main).trim();
    const sau = git(kho, "diff", "--name-only", nen, "HEAD").split("\n").filter(Boolean);
    for (const t of NGOAI.filter((x) => sau.includes(x))) loi.push(`tệp ngoài vùng do nhánh này đổi (nhánh chưa vào main): ${t}`);
  }
  return loi;
}

/** Kho giả: commit gốc có đủ tệp, nhánh đổi theo `doiNhanh`; `gop` thì main chứa commit chốt rồi `sauGop` đổi thêm trên main. */
function khoGia(doiNhanh, { gop = false, sauGop = null, layMain = false, sauLay = null } = {}) {
  const k = mkdtempSync(path.join(tmpdir(), "ptc-e78-"));
  git(k, "init", "-q", "-b", "main");
  git(k, "config", "user.email", "t@t"); git(k, "config", "user.name", "t");
  const ghi = (tep, nd) => { mkdirSync(path.dirname(path.join(k, tep)), { recursive: true }); writeFileSync(path.join(k, tep), nd); };
  // Bỏ chuỗi kết nối có mật khẩu khỏi bản chép: hook chặn khoá của máy công ty (M5) từ chối commit chứa nó. Hai mốc cùng đổi nên diff không đổi.
  const ban = (tep, rev) => git(GOC, "show", `${rev}:${tep}`).replace(/postgres:\/\/[^"\s`]*/g, "postgres://gia");
  const moc = JSON.parse(readFileSync(path.join(GOC, "_acceptance/pipeline-that-chia-phan/rang/moc.json"), "utf8"));
  for (const t of [TEP_79, TEP_AC8]) ghi(t, ban(t, moc.goc));
  for (const t of NGOAI) ghi(t, `# ${t}\n`);
  git(k, "add", "-A"); git(k, "commit", "-qm", "goc");
  const goc = git(k, "rev-parse", "HEAD").trim();
  git(k, "checkout", "-qb", "nhanh");
  for (const t of [TEP_79, TEP_AC8]) ghi(t, ban(t, moc.chot));
  doiNhanh?.(ghi, k);
  git(k, "add", "-A"); git(k, "commit", "-qm", "chot");
  const chot = git(k, "rev-parse", "HEAD").trim();
  if (gop) {
    git(k, "checkout", "-q", "main"); git(k, "merge", "-q", "--no-ff", "-m", "gop", "nhanh");
    if (sauGop) { sauGop(ghi, k); git(k, "add", "-A"); git(k, "commit", "-qm", "hang sau"); }
  }
  if (layMain) { // main đổi tệp ngoài vùng, nhánh lấy main về; `sauLay` là phần nhánh tự sửa thêm sau đó
    git(k, "checkout", "-q", "main"); ghi("_acceptance/config.yaml", "# hàng khác đổi trên main\n"); git(k, "add", "-A"); git(k, "commit", "-qm", "hang khac");
    git(k, "checkout", "-q", "nhanh"); git(k, "merge", "-q", "--no-ff", "-m", "lay main", "main");
    if (sauLay) { sauLay(ghi, k); git(k, "add", "-A"); git(k, "commit", "-qm", "sua them"); }
  }
  return { k, moc: { goc, chot } };
}

function tuKiem(e) {
  const loi = [];
  const ham = e === "E7" ? loiE7 : loiE8;
  // Chiều đỏ: nhánh đổi thêm đúng thứ hồ sơ cấm.
  const hong = e === "E7"
    ? khoGia((ghi, k) => ghi(TEP_AC8, readFileSync(path.join(k, TEP_AC8), "utf8").replace('"AC-8 thước không thấy offer giả"', '"AC-8 đã nới"')))
    : khoGia((ghi) => ghi("_acceptance/config.yaml", "# đổi\n"));
  const lHong = ham(hong.k, hong.moc, "main");
  const mong = e === "E7" ? /test-posts\.test\.mjs: dòng đổi ngoài trần và chú thích: .*AC-8 đã nới/ : /_acceptance\/config\.yaml/;
  if (!lHong.some((l) => mong.test(l))) loi.push(`chiều đỏ không đỏ đúng chỗ: ${JSON.stringify(lHong)}`);
  // Đối chứng: đã gộp, hàng sau sửa tiếp trên main → vẫn xanh.
  const sau = e === "E7"
    ? khoGia(null, { gop: true, sauGop: (ghi) => ghi(TEP_AC8, "// hàng sau viết lại tệp\n") })
    : khoGia(null, { gop: true, sauGop: (ghi) => ghi("_acceptance/config.yaml", "# hàng sau\n") });
  const lSau = ham(sau.k, sau.moc, "main");
  if (lSau.length) loi.push(`đối chứng (đã gộp, hàng sau sửa) phải xanh mà đỏ: ${JSON.stringify(lSau)}`);
  if (e === "E8") {
    const lay = khoGia(null, { layMain: true });
    const lLay = ham(lay.k, lay.moc, "main");
    if (lLay.length) loi.push(`đối chứng (nhánh lấy main, hàng khác đã đổi tệp ngoài vùng) phải xanh mà đỏ: ${JSON.stringify(lLay)}`);
    const them = khoGia(null, { layMain: true, sauLay: (ghi) => ghi("scripts/db-thu.test.mjs", "# nhánh tự sửa\n") });
    const lThem = ham(them.k, them.moc, "main");
    if (!lThem.some((l) => l.includes("scripts/db-thu.test.mjs"))) loi.push(`chiều đỏ (nhánh tự sửa sau khi lấy main) không đỏ: ${JSON.stringify(lThem)}`);
  }
  return loi;
}

const e = process.argv[2];
if (e !== "E7" && e !== "E8") { console.error("e7-e8: cần E7 hoặc E8"); process.exit(2); }
const moc = JSON.parse(readFileSync(path.join(import.meta.dirname, "moc.json"), "utf8"));
const loi = [...(e === "E7" ? loiE7(GOC, moc) : loiE8(GOC, moc)), ...tuKiem(e).map((l) => `tự kiểm: ${l}`)];
if (e === "E8" && !loi.length) {
  // Năm tệp test canh bộ chạy phải xanh trên cây hiện tại (db-thu.test có ca chạm Postgres :5433 — eval chạy riêng trên máy phát triển).
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(process.execPath, ["--test", "--test-concurrency=1", ...NGOAI.filter((t) => t.endsWith(".test.mjs"))], { cwd: GOC, env, encoding: "utf8", stdio: "inherit" });
  if (r.status !== 0) loi.push(`năm tệp test canh bộ chạy không xanh (mã ${r.status})`);
}
for (const l of loi) console.log(`${e} ĐỎ: ${l}`);
if (!loi.length) console.log(`${e} xanh — mốc ${moc.goc.slice(0, 9)}..${moc.chot.slice(0, 9)}`);
process.exit(loi.length ? 1 : 0);
