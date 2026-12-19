// dot-bien-app.mjs — ON19 Task 2 bước 7: phá từng đột biến khai trong `expected` của E4–E8 trên BẢN SAO cây (git archive
// HEAD → thư mục tạm), chạy đúng ca app/tests/so-nhom-tieu-de.test.tsx, đòi ca đỏ và in thông điệp đỏ. Bản lành chạy trước:
// phải xanh. Cơ chế như _acceptance/bai-anh-thanh-tin-s03/probes/dot-bien.mjs (GT9). Chạy từ gốc kho, trên cụm dùng một lần:
//   bash db/db-thu.sh oneinvest_suite_on19m --chay-trong node _acceptance/so-nhom-tieu-de-mo-ta/probes/dot-bien-app.mjs [--chi <mã>]
// Ghi kết quả vào probes/dot-bien-app.txt (… | tee). Thoát 1 khi bản lành đỏ, một đột biến không áp được (chuỗi gốc không
// khớp đúng một lần) hay một đột biến không làm ca đỏ.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const ROOT = resolve(new URL("../../..", import.meta.url).pathname);
const DB = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB)) {
  console.error("dot-bien-app: cần DATABASE_URL trỏ DB oneinvest_suite_* (chạy qua db/db-thu.sh … --chay-trong)");
  process.exit(2);
}
const LIB = "app/src/lib/so-nhom-tieu-de.ts";
const ROUTE = "app/src/app/api/v1/ops/source-groups/title/route.ts";
const TEST = "tests/so-nhom-tieu-de.test.tsx";

/** Mỗi đột biến: eval, ca phải đỏ (mẫu tên ca), tệp, các cặp [chuỗi gốc (khớp đúng một lần), chuỗi thay]. */
const DOT_BIEN = [
  { ma: "E4-bo-insert-history", eval: "E4", ca: "ON19-AC-4", tep: LIB, doi: [[
    "    await c.query(\n      `INSERT INTO collection_unit_meta_history (unit_code, version, actor, before, after) VALUES ($1, $2, $3, $4::jsonb, $5::jsonb)`,\n      [unitCode, version, actor, JSON.stringify(truoc), JSON.stringify(sau)],\n    )\n",
    "",
  ]] },
  { ma: "E5-bo-so-phien-ban", eval: "E5", ca: "ON19-AC-5", tep: LIB, doi: [[
    "if (cu.meta_version !== expectedVersion) {", "if (false) {",
  ]] },
  { ma: "E5-thieu-phien-ban-la-bo-qua", eval: "E5", ca: "ON19-AC-5", tep: LIB, doi: [
    ["if (!unitCode || !Number.isInteger(ev) || (ev as number) < 0) {",
      "if (!unitCode || (ev !== undefined && (!Number.isInteger(ev) || (ev as number) < 0))) {"],
    ["if (cu.meta_version !== expectedVersion) {", "if (ev !== undefined && cu.meta_version !== expectedVersion) {"],
  ] },
  // Hai đột biến ở POST của route riêng: đổi khoá sang ops.read (cho bearer) · bỏ hẳn cổng kiemQuyen, đọc người thẳng từ phiên.
  // Cả hai để bearer qua cổng; thư viện không có người → 401 thay vì 403, ca «ON19-AC-6 bearer» đỏ.
  { ma: "E6-route-ops-read", eval: "E6", ca: "ON19-AC-6", tep: ROUTE, doi: [[
    'export async function POST(req: Request) {\n  const q = await kiemQuyen(req, "unit.title_edit");',
    'export async function POST(req: Request) {\n  const q = await kiemQuyen(req, "ops.read");',
  ]] },
  { ma: "E6-route-bo-cong", eval: "E6", ca: "ON19-AC-6", tep: ROUTE, doi: [[
    'export async function POST(req: Request) {\n  const q = await kiemQuyen(req, "unit.title_edit");\n  if (!q.ok) return q.res;\n',
    'export async function POST(req: Request) {\n  const q = { nguoi: await (await import("@/lib/auth")).nguoiTuRequest(req) };\n',
  ]] },
  { ma: "E7-bo-find-source-names", eval: "E7", ca: "ON19-AC-7", tep: LIB, doi: [[
    "const ma = [...new Set(findSourceNames(v, tenNguon).map((h) => h.code))]", "const ma: string[] = []",
  ]] },
  { ma: "E8-commit-truoc-audit", eval: "E8", ca: "ON19-AC-8", tep: LIB, doi: [[
    '    await ghiAuditTrong(c, actor, "unit.update_meta", { thao_tac: "set-title", unit_code: unitCode, version, from: truoc, to: sau })\n    await c.query("COMMIT")\n',
    '    await c.query("COMMIT")\n    await ghiAuditTrong(c, actor, "unit.update_meta", { thao_tac: "set-title", unit_code: unitCode, version, from: truoc, to: sau })\n',
  ]] },
];

const i = process.argv.indexOf("--chi");
const chon = i > 0 ? DOT_BIEN.filter((d) => d.ma === process.argv[i + 1]) : DOT_BIEN;

/** Bản sao cây ở HEAD (app, pipeline, db), node_modules trỏ về bản thật. */
function banSao() {
  const dir = mkdtempSync(join(tmpdir(), "on19-dot-bien-app-"));
  const tar = execFileSync("git", ["-C", ROOT, "archive", "HEAD", "app", "pipeline", "db", "scripts"], { maxBuffer: 1 << 30 });
  execFileSync("tar", ["-x", "-C", dir], { input: tar });
  for (const m of ["app", "pipeline"]) {
    if (existsSync(join(ROOT, m, "node_modules"))) symlinkSync(join(ROOT, m, "node_modules"), join(dir, m, "node_modules"));
  }
  return dir;
}

function chay(dir, ca) {
  const r = spawnSync("node", ["--import", "tsx", "--test", "--test-name-pattern", ca, TEST], {
    cwd: join(dir, "app"), env: process.env, encoding: "utf8", maxBuffer: 1 << 28,
  });
  const out = `${r.stdout}\n${r.stderr}`;
  const so = (k) => Number((out.match(new RegExp(`^ℹ ${k} (\\d+)`, "m")) ?? [])[1] ?? NaN);
  // Thông điệp đỏ: dòng «error: …» của node:test dưới ca hỏng (mang chữ ghim ON19-AC-n của assert).
  const loi = [...out.matchAll(/^\s+error: (.*)$/gm)].map((m) => m[1].trim());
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
    let s = readFileSync(p, "utf8");
    let apDuoc = true;
    for (const [goc, thay] of d.doi) {
      const n = s.split(goc).length - 1;
      if (n !== 1) { console.log(`DOT BIEN KHONG AP DUOC ${d.ma}: chuỗi gốc khớp ${n} lần — «${goc.slice(0, 80)}»`); apDuoc = false; break; }
      s = s.replace(goc, thay);
    }
    if (!apDuoc) { hong++; continue; }
    writeFileSync(p, s);
    const r = chay(dir, d.ca);
    if (r.fail > 0) console.log(`ok ${d.ma} (${d.eval}): ${d.ca} đỏ ${r.fail}/${r.tests} — «${(r.loi[0] ?? "(không bắt được thông điệp)").slice(0, 220)}»`);
    else { console.log(`DOT BIEN KHONG DO ${d.ma} (${d.eval}): ${d.ca} ${r.pass}/${r.tests} xanh`); hong++; }
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
if (hong) process.exit(1);
console.log(`DOT BIEN APP OK — ${chon.length} đột biến làm ca đỏ`);
