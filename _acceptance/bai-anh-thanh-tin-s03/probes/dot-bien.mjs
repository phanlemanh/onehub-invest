// dot-bien.mjs — GT9 Task 3 bước 5: phá từng đột biến khai trong `expected` của E1, E2, E4, E5, E7 trên BẢN SAO cây
// (git archive HEAD → thư mục tạm), chạy đúng ca itest, đòi ca đỏ và in thông điệp đỏ. Bản lành chạy trước: phải xanh.
// Chạy từ gốc kho, trên DB của riêng lượt:
//   bash db/db-thu.sh oneinvest_suite_gt9 --chay node _acceptance/bai-anh-thanh-tin-s03/probes/dot-bien.mjs [--chi <mã>]
// Thoát 1 khi bản lành đỏ, một đột biến không áp được (chuỗi gốc không khớp đúng một lần) hay một đột biến không làm ca đỏ.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const ROOT = resolve(new URL("../../..", import.meta.url).pathname);
const DB = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB)) {
  console.error("dot-bien: cần DATABASE_URL trỏ DB oneinvest_suite_* (chạy qua db/db-thu.sh … --chay)");
  process.exit(2);
}
const LIB = "pipeline/lib/bai-anh-thanh-tin.mjs";
const ITEST = "tests/bai-anh-thanh-tin.itest.mjs";

/** Mỗi đột biến: eval, ca phải đỏ (mẫu tên ca), tệp, chuỗi gốc (khớp đúng một lần), chuỗi thay. */
const DOT_BIEN = [
  { ma: "E1-moc-chay-khi-tat", eval: "E1", ca: "GT9-AC-1", tep: LIB,
    goc: "if (!cong?.enabled) return rong;", thay: "if (false) return rong;" },
  { ma: "E2-gia-thap-sang-cao", eval: "E2", ca: "GT9-AC-2", tep: LIB,
    goc: 'const gia = soNguyenDuong(giaTri(o, "price_min_vnd"));', thay: 'const gia = soNguyenDuong(giaTri(o, "price_max_vnd") ?? giaTri(o, "price_min_vnd"));' },
  { ma: "E2-ma-moi-moi-luot", eval: "E2", ca: "GT9-AC-2", tep: LIB,
    goc: "post: { ...post, sender_id: senderId },", thay: "post: { ...post, post_id: `${post.post_id}:${Date.now()}`, sender_id: senderId }," },
  { ma: "E4-bo-neo-nguoi-dang", eval: "E4", ca: "GT9-AC-4", tep: LIB,
    goc: "const senderId = neo.get(chon.nhan.label_id) ?? p.sender_id ?? null;", thay: "const senderId = p.sender_id ?? null;" },
  { ma: "E5-noi-nguong-2pt", eval: "E5", ca: "GT9-AC-5", tep: LIB,
    goc: "const LECH_GIA_TRUNG = 0.02;", thay: "const LECH_GIA_TRUNG = 0.2;" },
  { ma: "E5-bo-so-so-phong", eval: "E5", ca: "GT9-AC-5", tep: LIB,
    goc: "return doc.bedrooms == null || c.bedrooms == null || c.bedrooms === doc.bedrooms;", thay: "return true;" },
  { ma: "E5-bo-so-khoa-gom", eval: "E5", ca: "GT9-AC-5", tep: LIB,
    goc: "khoa.has(repostKey(dong, { ...dong.post, sender_id: s }))", thay: "false",
    // Tương đương: khoá gom của bài ảnh (phuong null) luôn mang người đăng, cùng giá và cùng số phòng — mọi bài khớp khoá đều đã
    // khớp trungTinChu (cùng người, giá lệch 0%, số phòng không mâu thuẫn). Không fixture thật nào làm ca đỏ; giữ khoá làm lớp phòng.
    tuongDuong: "khoá gom ⊂ trungTinChu khi bài ảnh không có phường" },
  // Vòng 3 (30/11): bài ảnh so trùng theo cả người neo lẫn người đăng thật — bỏ vế người thật thì ô «neo-khac-nguoi» của ma trận
  // AC-5 thành tin trùng.
  { ma: "E5-bo-so-nguoi-that", eval: "E5", ca: "GT9-AC-5", tep: LIB,
    goc: "const nguoiSo = [...new Set([senderId, p.sender_id ?? senderId])];", thay: "const nguoiSo = [senderId];" },
  { ma: "E7-ngay-theo-utc", eval: "E7", ca: "GT9-AC-7 from_date", tep: LIB,
    goc: "new Date(`${fromDate}T00:00:00+07:00`)", thay: "new Date(`${fromDate}T00:00:00Z`)" },
  { ma: "E7-nuot-loi-tra-rong", eval: "E7", ca: "GT9-AC-7 lỗi", tep: LIB,
    goc: "try { return await fn(); } catch (e) { throw new Error(`GT9 bài ảnh: lỗi ${diem}: ${e.message}`, { cause: e }); }",
    thay: "try { return await fn(); } catch { return { rows: [] }; }" },
];

const i = process.argv.indexOf("--chi");
const chon = i > 0 ? DOT_BIEN.filter((d) => d.ma === process.argv[i + 1]) : DOT_BIEN;

/** Bản sao cây ở HEAD + phần đang sửa của hai thư mục, node_modules trỏ về bản thật. */
function banSao() {
  const dir = mkdtempSync(join(tmpdir(), "gt9-dot-bien-"));
  const tar = execFileSync("git", ["-C", ROOT, "archive", "HEAD", "pipeline", "db", "_acceptance/bai-anh-thanh-tin-s03"], { maxBuffer: 1 << 30 });
  execFileSync("tar", ["-x", "-C", dir], { input: tar });
  symlinkSync(join(ROOT, "pipeline/node_modules"), join(dir, "pipeline/node_modules"));
  return dir;
}

function chay(dir, ca) {
  const r = spawnSync("node", ["--test", "--test-name-pattern", ca, ITEST], {
    cwd: join(dir, "pipeline"), env: { ...process.env, DATABASE_URL: DB }, encoding: "utf8", maxBuffer: 1 << 28,
  });
  const out = `${r.stdout}\n${r.stderr}`;
  const so = (k) => Number((out.match(new RegExp(`^ℹ ${k} (\\d+)`, "m")) ?? [])[1] ?? NaN);
  const loi = [...out.matchAll(/(AssertionError[^\n]*|Error: GT9[^\n]*|^\s+[+-] .*$)/gm)].map((m) => m[1].trim());
  return { tests: so("tests"), pass: so("pass"), fail: so("fail"), loi, out };
}

console.log(`root ${ROOT} sha ${execFileSync("git", ["-C", ROOT, "rev-parse", "HEAD"], { encoding: "utf8" }).trim()}`);
let hong = 0;
const lanh = banSao();
try {
  for (const ca of [...new Set(chon.map((d) => d.ca))]) {
    const r = chay(lanh, ca);
    if (!(r.tests > 0 && r.fail === 0)) { console.log(`BAN LANH DO ${ca}: tests ${r.tests} fail ${r.fail}`); console.log(r.out.slice(-3000)); hong++; }
    else console.log(`ban lanh ${ca}: ${r.pass}/${r.tests} xanh`);
  }
} finally { rmSync(lanh, { recursive: true, force: true }); }
if (hong) process.exit(1);

for (const d of chon) {
  const dir = banSao();
  try {
    const p = join(dir, d.tep);
    const s = readFileSync(p, "utf8");
    const n = s.split(d.goc).length - 1;
    if (n !== 1) { console.log(`DOT BIEN KHONG AP DUOC ${d.ma}: chuỗi gốc khớp ${n} lần`); hong++; continue; }
    writeFileSync(p, s.replace(d.goc, d.thay));
    const r = chay(dir, d.ca);
    if (d.tuongDuong) {
      if (r.fail > 0) console.log(`ok ${d.ma} (${d.eval}): đột biến khai tương đương lại làm ca đỏ — xem lại lời khai`);
      else console.log(`tuong duong ${d.ma} (${d.eval}): ${d.ca} ${r.pass}/${r.tests} xanh như khai — ${d.tuongDuong}`);
      continue;
    }
    if (r.fail > 0) console.log(`ok ${d.ma} (${d.eval}): ${d.ca} đỏ ${r.fail}/${r.tests} — «${(r.loi[0] ?? "(không bắt được thông điệp)").slice(0, 220)}»`);
    else { console.log(`DOT BIEN KHONG DO ${d.ma} (${d.eval}): ${d.ca} ${r.pass}/${r.tests} xanh`); hong++; }
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
if (hong) process.exit(1);
console.log(`DOT BIEN OK — ${chon.filter((x) => !x.tuongDuong).length} đột biến làm ca đỏ, ${chon.filter((x) => x.tuongDuong).length} khai tương đương`);
