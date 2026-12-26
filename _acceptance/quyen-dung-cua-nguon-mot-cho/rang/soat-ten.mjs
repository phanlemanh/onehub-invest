// soat-ten.mjs — BT11 E11 (AC-10): năm bộ soát tên nguồn có sẵn vẫn xanh; luật 5, ROADMAP và ghi chú sổ từ vựng trỏ về một sổ.
// Bộ soát tài liệu data-api đọc tên thật từ source_registry của DATABASE_URL, nên lệnh chạy dưới db/db-thu.sh --chay.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { GOC } from "./ban-sao.mjs";

const YAML = (await import(pathToFileURL(createRequire(path.join(GOC, "pipeline/package.json")).resolve("yaml")).href)).default;
const doc = (f) => readFileSync(path.join(GOC, f), "utf8");
const MUC = "mục 84";
/** Khối của ROADMAP: một mục, một gạch đầu dòng hay một hàng bảng, kèm số dòng. */
function khoi(t) {
  const ra = [];
  t.split("\n").forEach((d, i) => { if (!ra.length || /^\s*([-*] |\d+\. |\||#)/.test(d) || d === "") ra.push({ dong: i + 1, chu: d }); else ra.at(-1).chu += `\n${d}`; });
  return ra;
}
/** Luật thứ n của mục «Luật bất biến»: tìm theo số thứ tự trong đúng mục ấy (tệp còn danh sách đánh số khác). Không thấy thì rỗng. */
function luatSo(agents, n) {
  const muc = agents.split(/^## /m).find((m) => m.startsWith("Luật bất biến\n")) ?? "";
  const dau = muc.search(new RegExp(`^${n}\\. `, "m")), het = muc.search(new RegExp(`^${n + 1}\\. `, "m"));
  return dau < 0 || het < dau ? "" : muc.slice(dau, het);
}
/** Kiểm chữ trên ba văn bản; trả danh sách lỗi. */
export function kiemChu({ agents, roadmap, yaml }) {
  const loi = [];
  const luat5 = luatSo(agents, 5);
  if (!/`source_rights`[^]*`pipeline\/mappings\.yaml`/.test(luat5) || !luat5.includes(MUC)) loi.push("AGENTS.md luật 5: không trỏ tới source_rights và mục 84");
  const ks = khoi(roadmap);
  const d84 = ks.findIndex((k) => /^84\. /.test(k.chu)), het = ks.findIndex((k, i) => i > d84 && /^(#|\d+\. )/.test(k.chu));
  const m84 = d84 < 0 ? [] : ks.slice(d84, het < 0 ? undefined : het);
  const chu84 = m84.map((k) => k.chu).join("\n");
  for (const c of ["BT11 quyền dùng của nguồn một chỗ", "source_rights", "«BT11 kế hoạch: duyệt; bộ quét: chặn; đoạn luật 5: duyệt»"]) if (!chu84.includes(c)) loi.push(`ROADMAP mục 84: thiếu «${c}»`);
  // Khối nào nói S08, S10, S16 «nội bộ» thì phải dẫn về mục 84. Mục 38 bỏ luật nội bộ, không khai luật nội bộ.
  let dem = 0;
  for (const k of ks) {
    if (m84.includes(k) || /^38\. /.test(k.chu) || !/\bS(08|10|16)\b/.test(k.chu) || !/chỉ nội bộ|dùng nội bộ/.test(k.chu.replace(/\*\*/g, ""))) continue;
    dem++;
    if (!k.chu.includes(MUC)) loi.push(`ROADMAP dòng ${k.dong}: nói quyền S08, S10 hoặc S16 mà không trỏ ${MUC}`);
  }
  if (dem < 3) loi.push(`ROADMAP: chỉ ${dem} khối nói quyền S08, S10, S16, cần ít nhất 3 — phép đo rỗng`);
  const nguon = YAML.parse(yaml).sources;
  for (const s of ["S08", "S10", "S16"]) {
    const p = nguon?.[s]?.policy;
    if (!p) loi.push(`mappings.yaml ${s}: không thấy policy`);
    else if (!p.includes("source_rights") || !p.includes(MUC)) loi.push(`mappings.yaml ${s}: policy không trỏ source_rights, ${MUC}`);
  }
  return loi;
}

const that = { agents: doc("AGENTS.md"), roadmap: doc("docs/ROADMAP.md"), yaml: doc("pipeline/mappings.yaml") };
let hong = false;
const loi = kiemChu(that);
for (const l of loi) { hong = true; console.error(`ĐỎ ${l}`); }
if (!loi.length) console.log("E11 chữ: luật 5, mục 84, mọi dòng ROADMAP và ba ghi chú policy đều trỏ về sổ");

// ---- chiều đỏ: bỏ từng con trỏ ở bản sao trong bộ nhớ thì phép kiểm phải nêu đúng chỗ
const goc = new Set(loi);
const cat = (f, i) => { let n = -1; return { ...that, [f]: that[f].replaceAll(MUC, (m) => (++n === i ? "mục kia" : m)) }; };
let do1 = 0;
for (const [f, nhan] of [["agents", "AGENTS.md"], ["roadmap", "ROADMAP dòng"], ["yaml", "mappings.yaml"]]) {
  const n = that[f].split(MUC).length - 1;
  for (let i = 0; i < n; i++) {
    const moi = kiemChu(cat(f, i)).filter((l) => !goc.has(l));
    if (moi.length === 1 && moi[0].startsWith(nhan)) { do1++; console.log(`E11 chiều đỏ: ${moi[0]}`); }
  }
}
// Bỏ hẳn đoạn sổ quyền, đổi số của luật, hay dời đoạn sang luật khác thì luật 5 phải đỏ, không được trỏ nhờ chỗ khác.
const doanSo = that.agents.match(/\n   \*\*Quyền dùng của từng nguồn khai ở một sổ\*\*[^]*?(?=\n\d+\. )/)?.[0] ?? "";
for (const [ten, agents] of [["bỏ đoạn sổ quyền", that.agents.replace(doanSo, "")], ["mất số thứ tự của luật 5", that.agents.replace(/^5\. /gm, "- ")],
  ["đoạn nằm ở luật 6", that.agents.replace(doanSo, "").replace(/(\n6\. [^\n]*)/, (m) => m + doanSo)]]) {
  if (doanSo && agents !== that.agents && kiemChu({ ...that, agents }).some((l) => l.startsWith("AGENTS.md luật 5"))) console.log(`E11 chiều đỏ: ${ten} → luật 5 đỏ`);
  else { hong = true; console.error(`ĐỎ chiều đỏ của luật 5 không đỏ: ${ten}`); }
}
// Sàn: 1 ở luật 5, 2 ở ROADMAP, 3 ở ghi chú policy.
if (do1 < 6) { hong = true; console.error(`ĐỎ chiều đỏ của phép kiểm chữ: ${do1} chỗ, cần ít nhất 6`); }

for (const [ten, tep, dong] of [["Invest", "check-invest-tier-a.mjs"], ["Ops", null], ["mã data-api", "data-api-ten-nguon.mjs"],
  ["tài liệu data-api", "data-api-docs-ten-nguon.mjs"], ["bề mặt API", "check-api-surface.mjs", ["static"]]]) {
  const doi = tep ? [path.join("scripts", tep), ...(dong ?? [])]
    : ["--input-type=module", "-e", `import{checkOpsTierA}from"./scripts/check-ops-tier-a.mjs";const r=checkOpsTierA({root:process.cwd()});console.log("tệp",Array.isArray(r.files)?r.files.length:r.files,"· vi phạm",r.hits.length,"· đối chứng",r.positive);process.exit(r.hits.length||!r.positive?1:0)`];
  const r = spawnSync(process.execPath, doi, { cwd: GOC, encoding: "utf8", timeout: 300_000, maxBuffer: 1 << 26 });
  console.log(`E11 soát ${ten}: thoát ${r.status}`);
  if (r.status !== 0) { hong = true; console.error((r.stdout + r.stderr).slice(-1500)); }
}
process.exitCode = hong ? 1 : 0;
