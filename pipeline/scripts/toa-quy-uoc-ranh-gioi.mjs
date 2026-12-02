// toa-quy-uoc-ranh-gioi.mjs — hồ sơ ghi-suy-ra-tu-quy-uoc-nhom (GCQ2), AC-8 / E8: vòng này chỉ ghi phát biểu toà rule
// quy-uoc-nhom-toa. Bốn luật trên diff của nhánh so với điểm tách khỏi base (đếm cả tệp chưa theo dõi):
//   ghi_bang_cam — dòng thêm mang câu ghi (INSERT INTO · UPDATE · DELETE FROM) nhắm sale_offer_records, group_address_cards, hai bảng
//                  quy ước GCQ1, eval_labels. Tệp thước (tests/, *.test.mjs, *.itest.mjs, *-fixture.mjs) và chính tệp này không tính:
//                  fixture dựng ca trong BEGIN … ROLLBACK trên DB của riêng lượt.
//   cloud_doi    — pipeline/sync-cloud.mjs hay pipeline/lib/sync-cloud-*.mjs (danh sách bảng lên cloud) đổi.
//   ten_nguon    — dòng thêm ở bất kỳ tệp nào chứa tên nguồn thật (đọc source_registry local, chỉ đọc, không in tên). Danh sách rỗng
//                  → thoát 1.
//   field_khac   — bước ghi (pipeline/lib/toa-quy-uoc-nhom.mjs) dùng field phát biểu khác universal_property_id (`ASSERTION_FIELD.x`
//                  hay khoá `field: "x"`).
//   node pipeline/scripts/toa-quy-uoc-ranh-gioi.mjs --base origin/main
//   node pipeline/scripts/toa-quy-uoc-ranh-gioi.mjs --doi-chung   bốn cây tạm, mỗi luật một bản phá; mỗi bản phải đỏ đúng tên luật của
//                                                                 nó và chỉ luật đó, thiếu một là cả lệnh đỏ
// Lưu ý: trước khi GCQ1 vào main, diff so với origin/main còn mang mã GCQ1 (lệnh nạp quy ước ghi bảng quy ước) — chạy sau khi GCQ1
// gộp, hoặc `--base <nhánh GCQ1>`. Khuôn: quy-uoc-nhom-ranh-gioi.mjs (GCQ1).
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import pg from "pg";

const git = (root, ...a) => execFileSync("git", ["-C", root, ...a], { encoding: "utf8", maxBuffer: 64 << 20 });

export const BANG_CAM = Object.freeze([
  "sale_offer_records", "group_address_cards", "group_writing_conventions", "group_writing_convention_status", "eval_labels",
]);
export const TEP_CLOUD = Object.freeze([/^pipeline\/sync-cloud\.mjs$/, /^pipeline\/lib\/sync-cloud-[^/]+\.mjs$/]);
export const TEP_BUOC_GHI = "pipeline/lib/toa-quy-uoc-nhom.mjs";
const CAU_GHI = new RegExp(`\\b(?:INSERT\\s+INTO|UPDATE|DELETE\\s+FROM)\\s+(?:ONLY\\s+)?(?:public\\.)?(?:${BANG_CAM.join("|")})\\b`, "i");
const TEP_THUOC = /(?:^|\/)tests\/|\.i?test\.mjs$|-fixture\.mjs$|^pipeline\/scripts\/toa-quy-uoc-ranh-gioi\.mjs$/;
const FIELD_DUNG = "universal_property_id";
const FIELD_DUNG_MA = /ASSERTION_FIELD\.(\w+)|\bfield\s*:\s*["'`](\w+)["'`]/g;
export const LUAT = Object.freeze(["ghi_bang_cam", "cloud_doi", "ten_nguon", "field_khac"]);

/** Field phát biểu khác universal_property_id mà mã bước ghi dùng. */
export function fieldKhac(nguon) {
  return [...String(nguon ?? "").matchAll(FIELD_DUNG_MA)].map((m) => m[1] ?? m[2]).filter((f) => f !== FIELD_DUNG);
}

/** Đếm thuần trên danh sách tệp đổi + dòng thêm theo tệp + nguồn bước ghi. */
export function dem({ tep, themTheoTep, tenNguon, nguonBuocGhi }) {
  const mau = tenNguon.map((t) => new RegExp(`(?<![a-z0-9_./-])${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z0-9_./-])`));
  const ghi = Object.entries(themTheoTep).filter(([f]) => !TEP_THUOC.test(f))
    .flatMap(([f, d]) => d.filter((l) => CAU_GHI.test(l)).map(() => f));
  const ten = Object.values(themTheoTep).flatMap((d) => d).filter((l) => mau.some((m) => m.test(l.toLowerCase()))).length;
  const cham = tep.filter((f) => TEP_CLOUD.some((m) => m.test(f)));
  const khac = fieldKhac(nguonBuocGhi);
  return { ghi_bang_cam: ghi.length, cloud_doi: cham.length, ten_nguon: ten, field_khac: khac.length, tep_ghi: [...new Set(ghi)], cham, khac };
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
  const buoc = join(root, TEP_BUOC_GHI);
  return { tep, themTheoTep, nguonBuocGhi: existsSync(buoc) ? readFileSync(buoc, "utf8") : "" };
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

/** Cây git tạm có bước ghi lành ở base; `fn` phá một chỗ rồi đọc diff. */
function cayTam(fn) {
  const tam = mkdtempSync(join(tmpdir(), "gcq2-ranh-gioi-"));
  try {
    git(tam, "init", "-q");
    const buoc = join(tam, TEP_BUOC_GHI);
    mkdirSync(dirname(buoc), { recursive: true });
    writeFileSync(buoc, `const d = { field: ASSERTION_FIELD.${FIELD_DUNG} };\n`);
    writeFileSync(join(tam, "pipeline/sync-cloud.mjs"), "// goc\n");
    git(tam, "add", ".");
    git(tam, "-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "base");
    fn(tam, buoc);
    return docDiff(tam, "HEAD");
  } finally {
    rmSync(tam, { recursive: true, force: true });
  }
}

/** Bốn bản phá, mỗi luật một bản; trả kết quả từng bản và cờ «đỏ đúng cả bốn». Tên nguồn chỉ đi vào cây tạm, không in. */
export function doiChung(tenNguon) {
  const cauGhi = ["UPDATE", BANG_CAM[0]].join(" "); // dựng chuỗi để tệp này không tự mang câu ghi
  const ban = {
    ghi_bang_cam: cayTam((t) => writeFileSync(join(t, "pipeline/lib/pha.mjs"), `await c.query("${cauGhi} SET kind = 'sale'");\n`)),
    cloud_doi: cayTam((t) => writeFileSync(join(t, "pipeline/sync-cloud.mjs"), "// them bang\n")),
    ten_nguon: cayTam((t) => writeFileSync(join(t, "moi.mjs"), `const x = "${tenNguon[0]}";\n`)),
    field_khac: cayTam((_t, buoc) => writeFileSync(buoc, `const d = { field: ASSERTION_FIELD.${FIELD_DUNG} };\nconst e = { field: ASSERTION_FIELD.project_node_id };\n`)),
  };
  const kq = {};
  let ok = true;
  for (const luat of LUAT) {
    const d = dem({ ...ban[luat], tenNguon });
    kq[luat] = d;
    if (!(d[luat] > 0 && LUAT.filter((l) => l !== luat).every((l) => d[l] === 0))) ok = false;
  }
  return { ok, kq };
}

async function main() {
  const a = process.argv.slice(2);
  const tenNguon = await tenNguonLocal();
  if (tenNguon.length === 0) {
    console.log("KẾT: không đọc được tên nguồn nào từ source_registry — không soát được, không cho qua");
    return 1;
  }
  const dong = (d) => LUAT.map((l) => `${l}=${d[l]}`).join(" ");
  if (a.includes("--doi-chung")) {
    const { ok, kq } = doiChung(tenNguon);
    for (const luat of LUAT) console.log(`doi-chung ${luat}: ${dong(kq[luat])} → ${kq[luat][luat] > 0 ? `đỏ ${luat}` : "KHÔNG đỏ"}`);
    console.log(ok ? "KẾT: đối chứng đỏ đúng cả bốn luật" : "KẾT: đối chứng hỏng — có luật không đỏ hay đỏ sai tên");
    return ok ? 0 : 1;
  }
  const i = a.indexOf("--base");
  const root = git(process.cwd(), "rev-parse", "--show-toplevel").trim();
  const base = git(root, "merge-base", "HEAD", i >= 0 ? a[i + 1] : "origin/main").trim();
  const kq = dem({ ...docDiff(root, base), tenNguon });
  console.log(`ghi_bang_cam=${kq.ghi_bang_cam}${kq.tep_ghi.length ? ` (${kq.tep_ghi.join(", ")})` : ""}`);
  console.log(`cloud_doi=${kq.cloud_doi}${kq.cham.length ? ` (${kq.cham.join(", ")})` : ""}`);
  console.log(`ten_nguon=${kq.ten_nguon}`);
  console.log(`field_khac=${kq.field_khac}${kq.khac.length ? ` (${[...new Set(kq.khac)].join(", ")})` : ""}`);
  const hong = LUAT.some((l) => kq[l]);
  console.log(hong ? "KẾT: vượt ranh giới" : "KẾT: trong ranh giới");
  return hong ? 1 : 0;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then((m) => process.exit(m), (e) => { console.error(e.message ?? e); process.exit(2); });
}
