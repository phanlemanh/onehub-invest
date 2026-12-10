// so-nhom-doi-chung.mjs — ON19 E2b (AC-2, GS phán 01/12): hồi quy của bộ ca SN-AC-* (PL12) đo bằng ĐỐI CHỨNG với nền main.
// Ba ca SN-AC-1/2/10 đã đỏ sẵn trên main (lỗi của hồ sơ so_nhom cũ, GS cắt hàng nền riêng), nên «mọi ca xanh» không đạt được;
// thước đổi thành: tập ca đỏ trên nhánh ⊆ tập ca đỏ trên nền main cùng lệnh. Tệp test không sửa.
//   A — nền: `git archive <merge-base HEAD origin/main>`, chạy nguyên `node --test scripts/so-nhom.itest.mjs`.
//   B — nhánh: `git archive HEAD`, fixture của BẢN SAO áp thêm 142 ngay sau 047 + 048 (lược đồ tạm mang 142), chạy cùng lệnh.
//   C — đối chứng thật: như B nhưng sau 142 bỏ cột `note` của sổ — phải sinh ca đỏ mới, probe phải gọi tên nó.
// Chạy từ gốc kho trên cụm dùng một lần:
//   bash db/db-thu.sh oneinvest_suite_on19s --chay-trong node _acceptance/so-nhom-tieu-de-mo-ta/probes/so-nhom-doi-chung.mjs
// Thoát 0 + «SO-NHOM DOI CHUNG OK» khi B ⊆ A và C bị bắt; thoát 1 kèm tên ca khi nhánh đỏ thêm ca hoặc đối chứng không đỏ.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "../../..");
const FIXTURE = "pipeline/scripts/so-nhom-fixture.mjs";
const GOC_048 = "    await chay048(admin);\n  });";

/** Ca đỏ thêm trên nhánh so với nền (tên ca). Hàm thuần — đối chứng tự kiểm bên dưới. */
export function caDoThem(nen, nhanh) {
  return [...nhanh].filter((t) => !nen.has(t)).sort();
}

function banSao(ref, sauMigration) {
  const dir = mkdtempSync(join(tmpdir(), "on19-so-nhom-"));
  const tar = execFileSync("git", ["-C", ROOT, "archive", ref, "app", "pipeline", "db", "scripts"], { maxBuffer: 1 << 30 });
  execFileSync("tar", ["-x", "-C", dir], { input: tar });
  for (const m of ["app", "pipeline"]) {
    if (existsSync(join(ROOT, m, "node_modules"))) symlinkSync(join(ROOT, m, "node_modules"), join(dir, m, "node_modules"));
  }
  if (sauMigration != null) {
    const f = join(dir, FIXTURE);
    const src = readFileSync(f, "utf8");
    if (src.split(GOC_048).length !== 2) throw new Error(`so-nhom-doi-chung: chỗ chèn 142 khớp ${src.split(GOC_048).length - 1} lần trong ${FIXTURE}`);
    const m142 = join(dir, "db/migrations/142_so_nhom_tieu_de_mo_ta.sql");
    if (!existsSync(m142)) throw new Error("so-nhom-doi-chung: bản sao nhánh thiếu db/migrations/142_so_nhom_tieu_de_mo_ta.sql");
    const them = `    await chay048(admin);\n    await admin.query(readFileSync(${JSON.stringify(m142)}, "utf8"));\n${sauMigration ? `    await admin.query(${JSON.stringify(sauMigration)});\n` : ""}  });`;
    writeFileSync(f, src.replace(GOC_048, them));
  }
  return dir;
}

/** Chạy bộ ca so-nhom trên bản sao; trả { tests, fail, do: Set<tên ca đỏ> }. */
function chay(dir) {
  const r = spawnSync("node", ["--test", "--test-reporter=tap", "--test-concurrency=1", "scripts/so-nhom.itest.mjs"], {
    cwd: join(dir, "pipeline"), env: process.env, encoding: "utf8", maxBuffer: 1 << 28,
  });
  const out = `${r.stdout}\n${r.stderr}`;
  const so = (k) => Number((out.match(new RegExp(`^# ${k} (\\d+)`, "m")) ?? [])[1] ?? NaN);
  const doCa = new Set([...out.matchAll(/^\s*not ok \d+ - (.+?)\s*$/gm)].map((m) => m[1]).filter((t) => !t.endsWith(".mjs")));
  return { tests: so("tests"), fail: so("fail"), do: doCa, out };
}

// Đối chứng hàm thuần: ca mới đỏ phải được gọi tên, ca đỏ sẵn không tính.
const tu = caDoThem(new Set(["SN-AC-1 a", "SN-AC-2 b"]), new Set(["SN-AC-1 a", "SN-AC-7 moi"]));
if (tu.length !== 1 || tu[0] !== "SN-AC-7 moi") { console.error(`so-nhom-doi-chung: hàm so hỏng (${JSON.stringify(tu)})`); process.exit(1); }

const nen = execFileSync("git", ["-C", ROOT, "merge-base", "HEAD", "origin/main"], { encoding: "utf8" }).trim();
console.log(`nền ${nen} · nhánh ${execFileSync("git", ["-C", ROOT, "rev-parse", "HEAD"], { encoding: "utf8" }).trim()}`);
const loi = [];
const ket = {};
for (const [ten, ref, sau] of [["A nền", nen, null], ["B nhánh+142", "HEAD", ""], ["C đối chứng", "HEAD", "ALTER TABLE collection_units DROP COLUMN note CASCADE"]]) {
  const dir = banSao(ref, sau);
  try { ket[ten] = chay(dir); } finally { rmSync(dir, { recursive: true, force: true }); }
  const k = ket[ten];
  console.log(`${ten}: ${k.tests} ca, ${k.fail} đỏ — ${[...k.do].sort().join(" · ") || "không ca đỏ"}`);
  if (!(k.tests > 0)) { loi.push(`${ten}: không chạy được ca nào`); console.log(k.out.slice(-2000)); }
}
const them = caDoThem(ket["A nền"].do, ket["B nhánh+142"].do);
if (them.length) loi.push(`nhánh đỏ thêm ${them.length} ca so với nền: ${them.join(" · ")}`);
const batDuoc = caDoThem(ket["B nhánh+142"].do, ket["C đối chứng"].do);
if (!batDuoc.length) loi.push("đối chứng bỏ cột note không sinh ca đỏ mới — thước không phân biệt được nhánh hỏng");
else console.log(`đối chứng bắt được: ${batDuoc.join(" · ")}`);
if (loi.length) { for (const l of loi) console.error(`so-nhom-doi-chung: ĐỎ — ${l}`); process.exit(1); }
console.log(`SO-NHOM DOI CHUNG OK — nhánh không đỏ thêm ca nào (đỏ sẵn trên nền: ${ket["A nền"].do.size})`);
