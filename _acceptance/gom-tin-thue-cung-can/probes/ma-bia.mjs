// ma-bia.mjs — kho công khai: mã căn, mã môi giới dùng trong ca kiểm và hồ sơ GT21 không được trùng mã nào trong bài của tin S03 đang sống.
// Chạy ở M5 trên bản chép DB máy thu (chỉ đọc, từ chối DB máy thu). Chỉ in số đếm, không in mã. Tên toà, mã che tầng và mốc năm không tính: chúng không chỉ vào một căn.
// Dòng cũ trong decisions.jsonl đếm riêng, không làm đỏ: sổ chỉ được ghi thêm. Thoát 1 khi có mã trùng, 2 khi không đo được.
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { gatSo } from "../../../pipeline/transform-zalo.mjs";

const HO = "_acceptance/gom-tin-thue-cung-can", DB = process.env.GT21_DB ?? "oneinvest_may_thu";
const TEP = [`${HO}/contract.md`, `${HO}/evals.yaml`, `${HO}/ho-so-ap.md`, `${HO}/gap-probe.md`, ...readdirSync(`${HO}/probes`).map((f) => `${HO}/probes/${f}`), "pipeline/lib/nhom-cung-can.mjs", "pipeline/lib/doc-tin-cung-can.mjs",
  "pipeline/scripts/nhom-cung-can-thue.test.mjs", "app/tests/deals-nhom-thue.test.tsx", "docs/superpowers/plans/2027-01-01-gom-tin-thue-cung-can.md", "docs/superpowers/specs/2026-12-30-gom-tin-thue-cung-can-design.md"];

/** Mã tới số căn hay mã môi giới trong một đoạn chữ, bỏ dấu nối. */
function maTrong(chu) {
  const ra = new Set();
  for (const [m] of chu.normalize("NFKC").toUpperCase().matchAll(/(?<![\p{L}\p{N}])[A-Z]{1,4}\d{1,6}(?:[A-Z]\d(?!\d))?(?:[._-]\d{1,6})*(?: \d{2}\.\d{2})?[A-Z]?(?![\p{L}\p{N}])/gu)) {
    const [dau, ...sau] = m.split(/[ ._-]/), so = (dau.match(/\d+/) ?? [""])[0].length, chuCai = dau.match(/^[A-Z]+/)[0].length, duoi = sau.join("").replace(/\D/g, "").length;
    const moiGioi = !duoi && (chuCai === 1 ? so >= 5 : so >= 5 || (so === 4 && !/[0-3]\d$/.test(dau))), can = duoi >= 3 || (duoi === 2 && so >= 3);
    if ((moiGioi || can) && !/^[A-Z]+\d{0,2}20[23]\d$/.test(m.replace(/[ ._-]/g, ""))) ra.add(m.replace(/[ ._-]/g, ""));
  }
  return ra;
}
const dem = (bia, that) => [...bia].filter((m) => that.has(m)).length;

const pg = createRequire(path.resolve("pipeline/package.json"))("pg");
if (!/^oneinvest_/.test(DB)) { console.log("ĐỎ: chỉ đo trên bản chép, không đo trên DB máy thu"); process.exit(2); }
const c = new pg.Client({ host: "localhost", port: 5433, user: "oneinvest", password: "oneinvest", database: DB, options: "-c default_transaction_read_only=on" });
await c.connect();
const { rows } = await c.query(`SELECT text FROM stg_zalo_posts WHERE post_id IN (SELECT unnest(post_ids) FROM sale_offers WHERE source = 'S03') AND text <> ''`);
await c.end();
const that = new Set(rows.flatMap((r) => [...maTrong(gatSo(r.text))])), bia = new Set(TEP.flatMap((f) => [...maTrong(readFileSync(f, "utf8"))]));
if (rows.length < 1000 || that.size < 100 || bia.size < 50) { console.log(`ĐỎ: đọc được quá ít (${rows.length} bài, ${that.size} mã thật, ${bia.size} mã trong hồ sơ)`); process.exit(2); }
// Chiều đỏ: thêm một mã có thật vào tập mã bịa thì số trùng phải tăng đúng một.
const n = dem(bia, that), cay = [...that].find((m) => !bia.has(m));
if (dem(new Set([...bia, cay]), that) !== n + 1) { console.log("ĐỎ: phép kiểm mù, thêm một mã thật mà số trùng không tăng"); process.exit(2); }
console.log(`${rows.length} bài của tin S03 đang sống, ${that.size} mã; ${bia.size} mã trong ca kiểm và hồ sơ GT21, trùng ${n}; dòng cũ trong sổ quyết định trùng ${dem(maTrong(readFileSync(`${HO}/decisions.jsonl`, "utf8")), that)}`);
console.log(n ? "ĐỎ: có mã trùng tin đang sống, đổi sang mã khác" : "XANH: không mã nào trùng");
process.exit(n ? 1 : 0);
