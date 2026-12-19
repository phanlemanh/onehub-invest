// noi-s06-ranh-gioi.mjs — hồ sơ noi-du-an-s06 (DA7), AC-8 / E8: mã mới của vòng chỉ ghi bốn bảng danh bạ nối mã nguồn và không chạm
// migration, app, sync-cloud, view. Hai luật trên các dòng THÊM của nhánh so với merge-base (cây làm việc, kể cả tệp chưa theo dõi):
//   ghi_bang — câu INSERT INTO · UPDATE · DELETE FROM nhắm bảng ngoài {INSERT INTO, UPDATE} × {project_links, project_link_rules,
//              registry_aliases, asset_nodes}; câu CREATE · ALTER · DROP VIEW|TABLE nào cũng đỏ (gồm view s06_offer_project).
//   vung_cam — tệp đổi nằm ở db/migrations/, app/, pipeline/sync-cloud.mjs hay pipeline/lib/sync-cloud-*.mjs.
// Chỉ quét tệp mã (.mjs .cjs .js .ts .sql .sh); tài liệu, _acceptance/ và tệp thước (tests/, *.test.mjs, *.itest.mjs, -fixture.mjs,
// chính tệp này) không tính: test dựng mồi trên DB của riêng lượt.
//   node pipeline/scripts/noi-s06-ranh-gioi.mjs [--base origin/main]
//   node pipeline/scripts/noi-s06-ranh-gioi.mjs --doi-chung   bốn bản phá (UPDATE sale_offer_records · CREATE VIEW s06_offer_project ·
//       đổi sync-cloud · thêm migration), mỗi bản dựng trên một CÂY TẠM (git worktree tách ở HEAD, sửa hay thêm tệp thật trong đó) rồi
//       đi qua đúng bộ đọc diff docDiff như bản thật; mỗi bản phải đỏ đúng luật và nêu tệp + bảng. Bản thật phải xanh.
// Đối chứng dương (mọi lượt): bộ đọc diff phải thấy pipeline/noi-du-an-s06.mjs và ít nhất một câu INSERT INTO project_link_rules
// trong dòng thêm của nó (lệnh áp tờ); không thấy thì thoát 2 — «sạch» trên diff rỗng không phải bằng chứng.
// Mã thoát: thường 0 sạch · 1 vi phạm · 2 đối chứng dương hỏng; --doi-chung 1 = bốn bản phá đỏ đúng luật (kỳ vọng) · 3 = bản phá lọt
// · 2 = đối chứng dương hỏng hay bản thật đã đỏ.
import { execFileSync } from "node:child_process";
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const git = (root, ...a) => execFileSync("git", ["-C", root, ...a], { encoding: "utf8", maxBuffer: 64 << 20 });

// Bốn bảng được ghi, viết liền thành một chuỗi (không mảng chuỗi: vocab-lint nhận nhầm mảng tên là trục từ vựng).
export const BANG_GHI = "project_links project_link_rules registry_aliases asset_nodes";
const DUOC_GHI = new Set(BANG_GHI.split(" "));
const LENH_GHI = new Set(["INSERT INTO", "UPDATE"]);
export const VUNG_CAM = Object.freeze([/^db\/migrations\//, /^app\//, /^pipeline\/sync-cloud\.mjs$/, /^pipeline\/lib\/sync-cloud-[^/]+\.mjs$/]);
export const LUAT = Object.freeze({ ghiBang: "ghi_bang", vungCam: "vung_cam" });
const BO_QUA = /(?:^|\/)tests\/|\.i?test\.mjs$|-fixture\.mjs$|\.md$|^_acceptance\/|^pipeline\/scripts\/noi-s06-ranh-gioi\.mjs$/;
const MA = /\.(?:mjs|cjs|js|ts|sql|sh)$/;
// Từ khoá SQL viết hoa (nếp của kho); chữ thường là mã JS nên không tính.
const CAU_GHI = /\b(INSERT\s+INTO|UPDATE|DELETE\s+FROM)\s+(?:ONLY\s+)?(?:public\.)?([a-z_][a-z0-9_]*)/g;
const CAU_DDL = /\b(CREATE\s+(?:OR\s+REPLACE\s+)?(?:TEMP(?:ORARY)?\s+)?(?:MATERIALIZED\s+)?|ALTER\s+|DROP\s+)(VIEW|TABLE)\s+(?:IF\s+(?:NOT\s+)?EXISTS\s+)?(?:public\.|pg_temp\.)?([a-z_][a-z0-9_]*)/g;

/** Vi phạm trên { tepDoi: string[], themTheoTep: { tệp: chữ các dòng thêm } }. */
export function quet({ tepDoi, themTheoTep }) {
  const vp = [];
  for (const f of tepDoi) if (VUNG_CAM.some((m) => m.test(f))) vp.push({ luat: LUAT.vungCam, tep: f, bang: "-" });
  for (const [f, chu] of Object.entries(themTheoTep)) {
    if (BO_QUA.test(f) || !MA.test(f)) continue;
    for (const m of chu.matchAll(CAU_GHI)) {
      const lenh = m[1].replace(/\s+/g, " ");
      if (!(LENH_GHI.has(lenh) && DUOC_GHI.has(m[2]))) vp.push({ luat: LUAT.ghiBang, tep: f, bang: m[2], lenh });
    }
    for (const m of chu.matchAll(CAU_DDL)) vp.push({ luat: LUAT.ghiBang, tep: f, bang: m[3], lenh: `${m[1].trim().replace(/\s+/g, " ")} ${m[2]}` });
  }
  return vp;
}

/** Tệp đổi và chữ các dòng thêm theo tệp, so merge-base của base với cây làm việc (kể cả tệp chưa theo dõi). */
export function docDiff(root, base) {
  const mb = git(root, "merge-base", base, "HEAD").trim();
  const tepDoi = git(root, "diff", "--name-only", mb).split("\n").filter(Boolean);
  const moi = git(root, "ls-files", "--others", "--exclude-standard").split("\n").filter(Boolean);
  const themTheoTep = {};
  let tep = null;
  for (const d of git(root, "diff", "-U0", "--no-color", mb).split("\n")) {
    if (d.startsWith("+++ ")) { tep = d === "+++ /dev/null" ? null : d.slice(6); continue; }
    if (tep && d.startsWith("+")) themTheoTep[tep] = (themTheoTep[tep] ?? "") + d.slice(1) + "\n";
  }
  for (const f of moi) { tepDoi.push(f); themTheoTep[f] = readFileSync(join(root, f), "utf8"); }
  return { mb, tepDoi, themTheoTep };
}

const inVp = (v) => `${v.luat}: ${v.tep} → ${v.bang}${v.lenh ? ` (${v.lenh})` : ""}`;

export const LENH = "pipeline/noi-du-an-s06.mjs";

/** Đối chứng dương: bộ đọc diff thấy lệnh của vòng và ít nhất một câu INSERT INTO project_link_rules. Trả lời lỗi, hoặc null. */
export function kiemDuong({ tepDoi, themTheoTep }) {
  if (!tepDoi.includes(LENH)) return `bộ đọc diff không thấy ${LENH} trong tệp đổi`;
  const n = [...(themTheoTep[LENH] ?? "").matchAll(CAU_GHI)].filter((m) => m[1].startsWith("INSERT") && m[2] === "project_link_rules").length;
  return n > 0 ? null : `bộ đọc diff không thấy câu ghi project_link_rules nào trong dòng thêm của ${LENH}`;
}

/** Bốn bản phá: mỗi bản một phép sửa hay thêm TỆP THẬT trong cây tạm. */
export const BAN_PHA = Object.freeze([
  { ten: "ghi sale_offer_records", luat: LUAT.ghiBang, bang: "sale_offer_records", tep: LENH,
    chen: "\nexport async function phaDa7(q) {\n  await q.query(`UPDATE sale_offer_records SET retired_at = now() WHERE offer_id = $1`, ['x']);\n}\n" },
  { ten: "CREATE VIEW s06_offer_project", luat: LUAT.ghiBang, bang: "s06_offer_project", tep: "pipeline/lib/noi-du-an-s06-quyet.mjs",
    chen: "\nexport const PHA_DA7 = `CREATE OR REPLACE VIEW s06_offer_project AS SELECT 1 AS offer_id`;\n" },
  { ten: "đổi sync-cloud", luat: LUAT.vungCam, bang: "-", tep: "pipeline/sync-cloud.mjs", chen: "\n// bản phá DA7: đổi sync-cloud\n" },
  { ten: "thêm migration", luat: LUAT.vungCam, bang: "-", tep: "db/migrations/999_pha_da7.sql", chen: "-- bản phá DA7: thêm migration\nSELECT 1;\n" },
]);

/** Dựng cây tạm ở HEAD, áp từng bản phá vào tệp thật, đọc lại bằng docDiff. Trả [{ ...bản phá, doc }]. */
export function chayBanPha(root, base) {
  const tam = mkdtempSync(join(tmpdir(), "da7-ranh-gioi-"));
  const cay = join(tam, "cay");
  git(root, "worktree", "add", "--detach", "--quiet", cay, "HEAD");
  try {
    return BAN_PHA.map((b) => {
      git(cay, "checkout", "--quiet", "--", ".");
      git(cay, "clean", "-fdq", "--", "db/migrations");
      appendFileSync(join(cay, b.tep), b.chen);
      return { ...b, doc: docDiff(cay, base) };
    });
  } finally {
    git(root, "worktree", "remove", "--force", cay);
    rmSync(tam, { recursive: true, force: true });
  }
}

function main(argv) {
  const root = git(dirname(fileURLToPath(import.meta.url)), "rev-parse", "--show-toplevel").trim();
  const i = argv.indexOf("--base");
  const base = i >= 0 ? argv[i + 1] : "origin/main";
  const that = docDiff(root, base);
  const vp = quet(that);
  console.log(`noi-s06-ranh-gioi: base ${base} (merge-base ${that.mb.slice(0, 9)}) · ${that.tepDoi.length} tệp đổi`);
  const loiDuong = kiemDuong(that);
  if (loiDuong) { console.log(`noi-s06-ranh-gioi: ĐỐI CHỨNG DƯƠNG HỎNG — ${loiDuong}`); return 2; }
  if (!argv.includes("--doi-chung")) {
    for (const v of vp) console.log(`  ĐỎ ${inVp(v)}`);
    console.log(vp.length ? `noi-s06-ranh-gioi: ${vp.length} vi phạm`
      : `noi-s06-ranh-gioi: sạch — chỉ INSERT INTO, UPDATE trên ${BANG_GHI.split(" ").join(", ")}; không đổi migration, app, sync-cloud, view`);
    return vp.length ? 1 : 0;
  }
  if (vp.length) {
    for (const v of vp) console.log(`  ĐỎ ${inVp(v)}`);
    console.log("noi-s06-ranh-gioi --doi-chung: bản thật đã đỏ — không đối chứng được");
    return 2;
  }
  const ra = join(tmpdir(), `da7-ranh-gioi-doi-chung-${process.pid}`);
  mkdirSync(ra, { recursive: true });
  let hong = 0;
  for (const [k, b] of chayBanPha(root, base).entries()) {
    writeFileSync(join(ra, `pha-${k + 1}.txt`), `${b.ten}\n${b.tep}\n\n${b.doc.themTheoTep[b.tep] ?? "(tệp đổi, không dòng thêm)"}`);
    const v = quet(b.doc);
    const dung = v.length > 0 && v.every((x) => x.luat === b.luat) && v.some((x) => x.tep === b.tep && x.bang === b.bang);
    if (!dung) hong++;
    console.log(`  ${dung ? "đỏ đúng" : "SAI"} — ${b.ten}: ${v.map(inVp).join(" · ") || "xanh"}`);
  }
  console.log(`noi-s06-ranh-gioi --doi-chung: chữ bản phá ở ${ra}`);
  console.log(hong ? `noi-s06-ranh-gioi --doi-chung: ${hong} bản phá không đỏ đúng luật`
    : `noi-s06-ranh-gioi --doi-chung: ${BAN_PHA.length}/${BAN_PHA.length} bản phá đỏ đúng luật, bản thật xanh`);
  // Thoát 1 = phép quét bắt được mọi bản phá (kỳ vọng của đối chứng, E8); bản phá lọt thì 3 để không lẫn với «đỏ đúng».
  return hong ? 3 : 1;
}

const isMain = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) process.exitCode = main(process.argv.slice(2));
