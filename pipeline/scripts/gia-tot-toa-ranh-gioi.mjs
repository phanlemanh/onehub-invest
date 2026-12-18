// gia-tot-toa-ranh-gioi.mjs — hồ sơ gia-tot-cap-toa (CG11), AC-8: diff của hàng so với điểm tách khỏi base KHÔNG chạm đường lên
// cloud, data-api, hai API deals, các câu hạng cấp dự án đang chạy (420, 422, 423, 425); và không dòng thêm nào ngoài tệp hồ sơ chứa
// tên nguồn thật (đọc source_registry local, chỉ đọc, không in tên). Đếm cả tệp chưa theo dõi. Danh sách tên rỗng → thoát 1.
//   node pipeline/scripts/gia-tot-toa-ranh-gioi.mjs --base origin/main
//   node pipeline/scripts/gia-tot-toa-ranh-gioi.mjs --doi-chung   hai cây tạm: sửa 423 → tep_cam=1; thêm dòng mang tên nguồn → ten_nguon=1;
//                                                                 đỏ đúng cả hai thì thoát 0
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import pg from "pg";

const git = (root, ...a) => execFileSync("git", ["-C", root, ...a], { encoding: "utf8", maxBuffer: 64 << 20 });
/** Tệp cấm chạm (lối B, GS chốt 01/12): đường cloud, data-api, hai API deals, bốn câu hạng cấp dự án. */
export const CAM = [
  /^pipeline\/sync-cloud\.mjs$/,
  /^data-api\//,
  /^app\/src\/app\/api\/v1\/deals\//,
  /^pipeline\/sql\/42[0235]_/,
];
const HO_SO = /^(_acceptance\/|LO-TRINH\.html$|PRODUCT-MAP\.md$)/;

/** Đếm thuần trên danh sách tệp đổi + dòng thêm theo tệp. */
export function dem({ tep, themTheoTep, tenNguon }) {
  const mau = tenNguon.map((t) => new RegExp(`(?<![a-z0-9_./-])${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z0-9_./-])`));
  const coTen = (dong) => dong.filter((l) => mau.some((m) => m.test(l.toLowerCase()))).length;
  const theoNhom = (hoSo) => Object.entries(themTheoTep).filter(([f]) => HO_SO.test(f) === hoSo).flatMap(([, d]) => d);
  const cham = tep.filter((f) => CAM.some((m) => m.test(f)));
  return { tep_cam: cham.length, ten_nguon: coTen(theoNhom(false)), ten_nguon_ho_so: coTen(theoNhom(true)), cham };
}

function docDiff(root, base) {
  const moi = git(root, "ls-files", "--others", "--exclude-standard").split("\n").filter(Boolean);
  const tep = [...new Set([...git(root, "diff", "--name-only", base).split("\n"), ...moi].filter(Boolean))];
  const themTheoTep = {};
  let hien = null;
  for (const l of git(root, "diff", "-U0", base).split("\n")) {
    if (l.startsWith("+++ ")) hien = l.slice(6);
    else if (l.startsWith("+") && hien) (themTheoTep[hien] ??= []).push(l.slice(1));
  }
  for (const f of moi) themTheoTep[f] = readFileSync(join(root, f), "utf8").split("\n");
  return { tep, themTheoTep };
}

async function tenNguonLocal() {
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  await c.connect();
  try {
    await c.query("SET default_transaction_read_only = on");
    const { rows } = await c.query("SELECT real_name FROM source_registry WHERE real_name IS NOT NULL");
    return rows.map((r) => String(r.real_name).toLowerCase().trim()).filter((t) => t.length >= 4);
  } finally {
    await c.end();
  }
}

function cayTam(fn) {
  const tam = mkdtempSync(join(tmpdir(), "cg11-ranh-gioi-"));
  try {
    git(tam, "init", "-q");
    const f423 = join(tam, "pipeline/sql/423_project_source_baseline.sql");
    mkdirSync(dirname(f423), { recursive: true });
    writeFileSync(f423, "-- goc\n");
    git(tam, "add", ".");
    git(tam, "-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "base");
    fn(tam, f423);
    return docDiff(tam, "HEAD");
  } finally {
    rmSync(tam, { recursive: true, force: true });
  }
}

async function main() {
  const a = process.argv.slice(2);
  const tenNguon = await tenNguonLocal();
  if (tenNguon.length === 0) {
    console.log("KẾT: không đọc được tên nguồn nào từ source_registry — không soát được, không cho qua");
    return 1;
  }
  if (a.includes("--doi-chung")) {
    const d1 = dem({ ...cayTam((_t, f) => writeFileSync(f, "-- sua\n")), tenNguon });
    const d2 = dem({ ...cayTam((t) => writeFileSync(join(t, "moi.mjs"), `const x = "${tenNguon[0]}";\n`)), tenNguon });
    const ok = d1.tep_cam === 1 && d2.ten_nguon === 1 && d2.tep_cam === 0;
    console.log(`doi-chung: tep_cam=${d1.tep_cam} ten_nguon=${d2.ten_nguon} → ${ok ? "đỏ đúng" : "KHÔNG đỏ"}`);
    return ok ? 0 : 1;
  }
  const i = a.indexOf("--base");
  const root = git(process.cwd(), "rev-parse", "--show-toplevel").trim();
  const base = git(root, "merge-base", "HEAD", i >= 0 ? a[i + 1] : "origin/main").trim();
  const kq = dem({ ...docDiff(root, base), tenNguon });
  console.log(`tep_cam=${kq.tep_cam}${kq.cham.length ? ` (${kq.cham.join(", ")})` : ""}`);
  console.log(`ten_nguon=${kq.ten_nguon}`);
  console.log(`ten_nguon_ho_so=${kq.ten_nguon_ho_so}`);
  const hong = kq.tep_cam || kq.ten_nguon;
  console.log(hong ? "KẾT: vượt ranh giới" : "KẾT: trong ranh giới");
  return hong ? 1 : 0;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then((m) => process.exit(m), (e) => { console.error(e); process.exit(2); });
}
