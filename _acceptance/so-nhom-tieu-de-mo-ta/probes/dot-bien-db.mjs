// dot-bien-db.mjs — ON19 Task 1 bước 5: phá từng đột biến khai trong `expected` của E1, E2, E2d, E3 trên BẢN SAO cây
// (git archive HEAD → thư mục tạm, `git init` + `git add` để ca bên ghi chạy được git grep), chạy đúng ca của
// pipeline/scripts/so-nhom-tieu-de.itest.mjs, đòi ca đỏ VÀ thông điệp đỏ chứa chuỗi ghim. Bản lành chạy trước: phải xanh.
// Chạy từ gốc kho, sau commit (bản sao lấy HEAD), trên cụm dùng một lần:
//   bash db/db-thu.sh oneinvest_suite_on19p --chay-trong node _acceptance/so-nhom-tieu-de-mo-ta/probes/dot-bien-db.mjs [--chi <mã>]
// Ghi kết quả: … | tee _acceptance/so-nhom-tieu-de-mo-ta/probes/dot-bien-db.txt
// Thoát 1 khi bản lành đỏ, một đột biến không áp được (chuỗi gốc không khớp đúng một lần) hay một đột biến không làm ca đỏ
// với đúng thông điệp ghim.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const ROOT = resolve(new URL("../../..", import.meta.url).pathname);
if (!/\/oneinvest_suite_[a-z0-9_]+(\?.*)?$/.test(process.env.TEST_DATABASE_URL_ADMIN ?? "")) {
  console.error("dot-bien-db: cần TEST_DATABASE_URL_ADMIN trỏ DB oneinvest_suite_* (chạy qua db/db-thu.sh … --chay-trong)");
  process.exit(2);
}
const MIG = "db/migrations/142_so_nhom_tieu_de_mo_ta.sql";
const ITEST = "pipeline/scripts/so-nhom-tieu-de.itest.mjs";
/** Thư mục của bản sao: đủ cho itest (pipeline, db) và cho tập tệp ghi sổ của ca bên ghi (app/src, scripts). */
const CAY = ["pipeline", "db", "app/src", "scripts", ".gitignore"];

/** Mỗi đột biến: eval, ca chạy (mẫu tên ca), chuỗi ghim phải có trong thông điệp đỏ, tệp, chuỗi gốc (khớp đúng một lần) →
 * chuỗi thay; hoặc `tao` = tệp mới cùng nội dung. */
const DOT_BIEN = [
  { ma: "E1-bo-if-not-exists", eval: "E1", ca: "ON19-AC-1", ghim: "ON19-AC-1", tep: MIG,
    goc: "ADD COLUMN IF NOT EXISTS title text;", thay: "ADD COLUMN title text;" },
  { ma: "E2-bo-trigger-khoa-ten-goc", eval: "E2", ca: "ON19-AC-2 khoá tên gốc", ghim: "ON19-AC-2 khoá tên gốc", tep: MIG,
    goc: "  CREATE TRIGGER collection_units_khoa_ten_goc\n    BEFORE UPDATE OF original_name ON collection_units\n"
      + "    FOR EACH ROW EXECUTE FUNCTION collection_units_khoa_ten_goc();\n",
    thay: "" },
  { ma: "E3-bo-trigger-truncate", eval: "E3", ca: "ON19-AC-3", ghim: "ON19-AC-3 truncate", tep: MIG,
    goc: "  CREATE TRIGGER collection_unit_meta_history_khong_truncate\n    BEFORE TRUNCATE ON collection_unit_meta_history\n"
      + "    FOR EACH STATEMENT EXECUTE FUNCTION collection_unit_meta_history_chi_them();\n",
    thay: "" },
  { ma: "E2d-set-original-name", eval: "E2d", ca: "ON19-AC-2 bên ghi", ghim: "pipeline/khai-so-nhom.mjs", tep: "pipeline/khai-so-nhom.mjs",
    goc: '"UPDATE collection_units SET market_codes = $2, note = $3,',
    thay: '"UPDATE collection_units SET original_name = $1, market_codes = $2, note = $3,' },
  { ma: "E2d-tep-ghi-la", eval: "E2d", ca: "ON19-AC-2 bên ghi", ghim: "pipeline/ghi-so-la.mjs", tep: "pipeline/ghi-so-la.mjs",
    tao: '// tệp ghi sổ lạ của phép phá thử ON19\nexport const ghi = (c, ma, x) => c.query("UPDATE collection_units SET note = $2 WHERE unit_code = $1", [ma, x]);\n' },
];

const i = process.argv.indexOf("--chi");
const chon = i > 0 ? DOT_BIEN.filter((d) => d.ma === process.argv[i + 1]) : DOT_BIEN;
if (!chon.length) { console.error(`dot-bien-db: không có đột biến ${process.argv[i + 1]}`); process.exit(2); }

/** Bản sao cây ở HEAD, chỉ mục git dựng mới (không commit, không chạy hook), node_modules của pipeline trỏ về bản thật. */
function banSao() {
  const dir = mkdtempSync(join(tmpdir(), "on19-dot-bien-db-"));
  const tar = execFileSync("git", ["-C", ROOT, "archive", "HEAD", ...CAY], { maxBuffer: 1 << 30 });
  execFileSync("tar", ["-x", "-C", dir], { input: tar, maxBuffer: 1 << 30 });
  symlinkSync(join(ROOT, "pipeline/node_modules"), join(dir, "pipeline/node_modules"));
  execFileSync("git", ["init", "-q"], { cwd: dir });
  execFileSync("git", ["add", "-A"], { cwd: dir });
  return dir;
}

function chay(dir, ca) {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(process.execPath, ["--test", "--test-concurrency=1", "--test-reporter=spec", "--test-name-pattern", ca, ITEST], {
    cwd: dir, env, encoding: "utf8", maxBuffer: 1 << 28,
  });
  const out = `${r.stdout}\n${r.stderr}`;
  const so = (k) => Number((out.match(new RegExp(`^ℹ ${k} (\\d+)`, "m")) ?? [])[1] ?? NaN);
  const loi = [...out.matchAll(/^\s*((?:AssertionError|Error)\b[^\n]*)$/gm)].map((m) => m[1].trim());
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
    if (d.tao != null) {
      if (existsSync(p)) { console.log(`DOT BIEN KHONG AP DUOC ${d.ma}: ${d.tep} đã có`); hong++; continue; }
      writeFileSync(p, d.tao);
    } else {
      const s = readFileSync(p, "utf8");
      const n = s.split(d.goc).length - 1;
      if (n !== 1) { console.log(`DOT BIEN KHONG AP DUOC ${d.ma}: chuỗi gốc khớp ${n} lần`); hong++; continue; }
      writeFileSync(p, s.replace(d.goc, () => d.thay));
    }
    const r = chay(dir, d.ca);
    const trung = r.loi.find((l) => l.includes(d.ghim));
    if (r.fail > 0 && trung) console.log(`ok ${d.ma} (${d.eval}): ${d.ca} đỏ ${r.fail}/${r.tests} — «${trung.slice(0, 220)}»`);
    else if (r.fail > 0) {
      console.log(`DOT BIEN DO SAI CHO ${d.ma} (${d.eval}): ${d.ca} đỏ nhưng không thông điệp nào chứa «${d.ghim}» — ${r.loi.slice(0, 3).join(" | ")}`);
      hong++;
    } else { console.log(`DOT BIEN KHONG DO ${d.ma} (${d.eval}): ${d.ca} ${r.pass}/${r.tests} xanh`); hong++; }
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
if (hong) process.exit(1);
console.log(`DOT BIEN DB OK — ${chon.length} đột biến làm đúng ca đỏ với thông điệp ghim`);
