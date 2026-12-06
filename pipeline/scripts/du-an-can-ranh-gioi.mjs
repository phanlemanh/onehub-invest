// du-an-can-ranh-gioi.mjs — hồ sơ s06-du-an-len-tin-can (DS2), AC-4 / E4: vòng này chỉ ghi properties(project_node, enrichment_log) và
// chỉ thêm dòng ops_audit cho công tắc. Ba luật trên các dòng THÊM của nhánh so với merge-base (cây làm việc, kể cả tệp chưa theo dõi):
//   ghi_bang       — câu INSERT INTO · UPDATE · DELETE FROM · CREATE [OR REPLACE] VIEW|TABLE nhắm bảng ngoài tập cho phép
//                    {UPDATE properties, INSERT INTO ops_audit}; CREATE VIEW/TABLE nào cũng đỏ.
//   cot_properties — câu UPDATE properties gán cột ngoài {project_node, enrichment_log}.
//   cloud_doi      — pipeline/sync-cloud.mjs hay pipeline/lib/sync-cloud-*.mjs đổi.
// Chỉ quét tệp mã (.mjs .cjs .js .ts .sql .sh); tệp sinh (LO-TRINH.html), tài liệu và _acceptance/ không tính. Tệp thước (tests/,
// *.test.mjs, *.itest.mjs, -fixture.mjs) và chính tệp này cũng không: test dựng mồi trên DB của riêng lượt.
//   node pipeline/scripts/du-an-can-ranh-gioi.mjs [--base origin/main]
//   node pipeline/scripts/du-an-can-ranh-gioi.mjs --doi-chung   bốn bản phá (ghi field_assertions · CREATE VIEW · UPDATE properties SET
//       street · đổi sync-cloud), mỗi bản phải đỏ đúng luật của nó và nêu tệp + bảng; bản thật phải xanh. Bản phá ghi ra
//       .acceptance-runs/s06-du-an-len-tin-can/ranh-gioi-doi-chung/.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const git = (root, ...a) => execFileSync("git", ["-C", root, ...a], { encoding: "utf8", maxBuffer: 64 << 20 });

export const CHO_PHEP = Object.freeze([["UPDATE", "properties"], ["INSERT INTO", "ops_audit"]]);
export const COT_CHO_PHEP = Object.freeze(["project_node", "enrichment_log"]);
export const TEP_CLOUD = Object.freeze([/^pipeline\/sync-cloud\.mjs$/, /^pipeline\/lib\/sync-cloud-[^/]+\.mjs$/]);
export const LUAT = Object.freeze(["ghi_bang", "cot_properties", "cloud_doi"]);
const BO_QUA = /(?:^|\/)tests\/|\.i?test\.mjs$|-fixture\.mjs$|\.md$|^_acceptance\/|^pipeline\/scripts\/du-an-can-ranh-gioi\.mjs$/;
const MA = /\.(?:mjs|cjs|js|ts|sql|sh)$/;
// Từ khoá SQL viết hoa (nếp của kho); chữ thường là mã JS («update», «insert») nên không tính.
const CAU_GHI = /\b(INSERT\s+INTO|UPDATE|DELETE\s+FROM)\s+(?:ONLY\s+)?(?:public\.)?([a-z_][a-z0-9_]*)/g;
const CAU_TAO = /\bCREATE\s+(?:OR\s+REPLACE\s+)?(?:TEMP(?:ORARY)?\s+)?(VIEW|TABLE)\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:public\.|pg_temp\.)?([a-z_][a-z0-9_]*)/g;

/** Tên cột được gán ở mệnh đề SET (chỉ phép gán ở độ sâu ngoặc 0, trước FROM/WHERE/RETURNING). */
export function cotGan(cauSau) {
  const het = cauSau.search(/\b(?:FROM|WHERE|RETURNING)\b/);
  const set = het < 0 ? cauSau : cauSau.slice(0, het);
  const phan = [];
  let sau = 0;
  let cur = "";
  for (const ch of set) {
    if (ch === "(") sau++;
    if (ch === ")") sau--;
    if (ch === "," && sau === 0) { phan.push(cur); cur = ""; } else cur += ch;
  }
  phan.push(cur);
  return phan.map((p) => p.match(/^\s*([a-z_][a-z0-9_]*)\s*=/)?.[1]).filter(Boolean);
}

/** Vi phạm trên { tepDoi: string[], themTheoTep: { tệp: chữ các dòng thêm } }. */
export function quet({ tepDoi, themTheoTep }) {
  const vp = [];
  for (const f of tepDoi) if (TEP_CLOUD.some((m) => m.test(f))) vp.push({ luat: "cloud_doi", tep: f, bang: "-" });
  for (const [f, chu] of Object.entries(themTheoTep)) {
    if (BO_QUA.test(f) || !MA.test(f)) continue;
    for (const m of chu.matchAll(CAU_GHI)) {
      const lenh = m[1].replace(/\s+/g, " ");
      const bang = m[2];
      if (!CHO_PHEP.some(([l, b]) => l === lenh && b === bang)) { vp.push({ luat: "ghi_bang", tep: f, bang, lenh }); continue; }
      if (lenh === "UPDATE" && bang === "properties") {
        const sau = chu.slice(m.index + m[0].length).replace(/^\s+(?:[a-z_]+\s+)?SET\b/, "");
        for (const cot of cotGan(sau)) if (!COT_CHO_PHEP.includes(cot)) vp.push({ luat: "cot_properties", tep: f, bang: `properties.${cot}`, lenh });
      }
    }
    for (const m of chu.matchAll(CAU_TAO)) vp.push({ luat: "ghi_bang", tep: f, bang: m[2], lenh: `CREATE ${m[1]}` });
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

/** Bốn bản phá trên diff thật: mỗi bản một luật. */
export function banPha({ tepDoi, themTheoTep }) {
  const LIB = "pipeline/lib/du-an-can.mjs";
  const them = (cau) => ({ tepDoi: [...tepDoi, LIB], themTheoTep: { ...themTheoTep, [LIB]: `${themTheoTep[LIB] ?? ""}\n  await q.query(\`${cau}\`);\n` } });
  return [
    { ten: "ghi field_assertions", luat: "ghi_bang", bang: "field_assertions", tep: LIB,
      ...them("INSERT INTO field_assertions (subject_key, field, value) VALUES ($1, 'project_node_id', $2)") },
    { ten: "CREATE VIEW", luat: "ghi_bang", bang: "property_project", tep: LIB,
      ...them("CREATE OR REPLACE VIEW property_project AS SELECT id, project_node FROM properties") },
    { ten: "UPDATE properties SET street", luat: "cot_properties", bang: "properties.street", tep: LIB,
      ...them("UPDATE properties SET street = NULL, project_node = $2 WHERE id = $1") },
    { ten: "đổi sync-cloud", luat: "cloud_doi", bang: "-", tep: "pipeline/sync-cloud.mjs",
      tepDoi: [...tepDoi, "pipeline/sync-cloud.mjs"], themTheoTep },
  ];
}

function main(argv) {
  const root = git(dirname(fileURLToPath(import.meta.url)), "rev-parse", "--show-toplevel").trim();
  const i = argv.indexOf("--base");
  const base = i >= 0 ? argv[i + 1] : "origin/main";
  const that = docDiff(root, base);
  const vp = quet(that);
  console.log(`du-an-can-ranh-gioi: base ${base} (merge-base ${that.mb.slice(0, 9)}) · ${that.tepDoi.length} tệp đổi`);
  if (!argv.includes("--doi-chung")) {
    for (const v of vp) console.log(`  ĐỎ ${inVp(v)}`);
    console.log(vp.length ? `du-an-can-ranh-gioi: ${vp.length} vi phạm` : "du-an-can-ranh-gioi: sạch — chỉ UPDATE properties(project_node, enrichment_log), INSERT INTO ops_audit; sync-cloud không đổi");
    return vp.length ? 1 : 0;
  }
  if (vp.length) {
    for (const v of vp) console.log(`  ĐỎ ${inVp(v)}`);
    console.log("du-an-can-ranh-gioi --doi-chung: bản thật đã đỏ — không đối chứng được");
    return 1;
  }
  const ra = join(root, ".acceptance-runs/s06-du-an-len-tin-can/ranh-gioi-doi-chung");
  mkdirSync(ra, { recursive: true });
  let hong = 0;
  for (const [k, b] of banPha(that).entries()) {
    writeFileSync(join(ra, `pha-${k + 1}.txt`), `${b.ten}\n${b.tep}\n\n${b.themTheoTep[b.tep] ?? "(tệp đổi, không dòng thêm)"}`);
    const v = quet(b);
    const dung = v.length > 0 && v.every((x) => x.luat === b.luat) && v.some((x) => x.tep === b.tep && x.bang === b.bang);
    if (!dung) hong++;
    console.log(`  ${dung ? "đỏ đúng" : "SAI"} — ${b.ten}: ${v.map(inVp).join(" · ") || "xanh"}`);
  }
  console.log(hong ? `du-an-can-ranh-gioi --doi-chung: ${hong} bản phá không đỏ đúng luật` : `du-an-can-ranh-gioi --doi-chung: 4/4 bản phá đỏ đúng luật, bản thật xanh`);
  // Mã thoát 1 = phép quét bắt được bản phá (kỳ vọng của đối chứng, E4); bản phá lọt thì thoát 3 để không lẫn với «đỏ đúng».
  return hong ? 3 : 1;
}

const isMain = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) process.exitCode = main(process.argv.slice(2));
