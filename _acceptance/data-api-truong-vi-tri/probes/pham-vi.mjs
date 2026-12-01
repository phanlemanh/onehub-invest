#!/usr/bin/env node
// data-api-truong-vi-tri AC-8 (tĩnh): tệp đổi từ merge-base với origin/main (kể cả cây làm việc) chỉ thuộc vùng của hàng;
// không db/migrations, pipeline; route-layers.ts không đổi; README liệt sáu khoá mới. Chiều đỏ trên bản chép, không ghi tệp.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const SLUG = "data-api-truong-vi-tri";
const KHOA = ["buildingName", "unitFloorLocation", "streetName", "stories", "frontageLength", "subdivisionName"];
const VUNG = [
  /^data-api\/src\/routes\//, /^data-api\/src\/contract\//, /^data-api\/src\/lib\//, /^data-api\/src\/db\//, /^data-api\/src\/app\.ts$/, /^data-api\/test\//, /^data-api\/README\.md$/, /^data-api\/CLAUDE\.md$/,
  new RegExp(`^_acceptance/${SLUG}/`), /^_acceptance\/config\.yaml$/,
  new RegExp(`^docs/superpowers/(specs|plans)/\\d{4}-\\d{2}-\\d{2}-${SLUG}(-design)?\\.md$`),
  /^PRODUCT-MAP\.md$/, /^LO-TRINH\.html$/,
];
const CAM = [/^db\/migrations\//, /^pipeline\//];
const git = (...a) => execFileSync("git", a, { cwd: ROOT, encoding: "utf8" }).trim();
const goc = git("merge-base", "HEAD", "origin/main");
let sai = 0;
const kiem = (ok, m) => { console.log(`${ok ? "ok  " : "FAIL"} ${m}`); if (!ok) sai++; };

const doi = [...new Set([
  ...git("diff", "--name-only", goc).split("\n"),
  ...git("ls-files", "--others", "--exclude-standard").split("\n"),
].filter(Boolean))].sort();
const ngoai = (ds) => ds.filter((f) => !VUNG.some((re) => re.test(f)) || CAM.some((re) => re.test(f)));
console.log(`# merge-base ${goc.slice(0, 8)} · ${doi.length} tệp đổi: ${doi.join(", ")}`);
kiem(ngoai(doi).length === 0, `chỉ chạm vùng của hàng${ngoai(doi).length ? ` — ngoài vùng: ${ngoai(doi).join(", ")}` : ""}`);
const cay = ngoai([...doi, "db/migrations/x.sql"]);
kiem(cay.includes("db/migrations/x.sql"), `CHIEU DO VUNG: cấy db/migrations/x.sql → luật vùng gọi tên ${cay.join(", ")}`);
kiem(!doi.includes("data-api/src/contract/route-layers.ts"), "data-api/src/contract/route-layers.ts không đổi");
// Config: chỉ thêm khoá executors dapi_tvt*.
const cfg = git("diff", goc, "--", "_acceptance/config.yaml").split("\n").filter((l) => /^[+-][^+-]/.test(l));
const cfgLa = cfg.filter((l) => !/^\+\s+dapi_tvt[a-z_]*: /.test(l));
kiem(cfgLa.length === 0, `_acceptance/config.yaml chỉ thêm khoá dapi_tvt*${cfgLa.length ? ` — lạ: ${cfgLa.join(" | ")}` : ""}`);

// Mọi paths của evals.yaml thuộc vùng hoặc danh sách chỉ-đọc.
const CHI_DOC = ["pipeline/sync-cloud.mjs", "pipeline/mappings.yaml"];
const evalsSrc = readFileSync(path.join(ROOT, `_acceptance/${SLUG}/evals.yaml`), "utf8");
const pathsKhai = [...evalsSrc.matchAll(/paths: \[([^\]]*)\]/g)].flatMap((m) => [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]));
const thuoc = (g) => CHI_DOC.includes(g) || VUNG.some((re) => re.test(g.replace(/\*\*$/, "x")));
const pLa = pathsKhai.filter((g) => !thuoc(g));
kiem(pathsKhai.length >= 8 && pLa.length === 0, `${pathsKhai.length} paths của evals.yaml thuộc vùng hoặc chỉ-đọc${pLa.length ? ` — lạ: ${pLa.join(", ")}` : ""}`);

// Quan hệ «khoá có dòng trong bảng khoá của mục #### Listing» — không phải «chuỗi có ở đâu đó trong README»
// (README gốc đã có buildingName, subdivisionName, unitFloorLocation ở bảng Building/Property khác).
const readme = readFileSync(path.join(ROOT, "data-api/README.md"), "utf8");
/** Vị trí đề mục kế (cấp 1–4) sau `tu`; không có → hết tệp. */
const deMucKe = (s, tu) => { const m = /\n#{1,4} /.exec(s.slice(tu)); return m ? tu + m.index : s.length; };
const bangListing = (s) => {
  const dau = s.indexOf("#### Listing");
  if (dau < 0) return [];
  return s.slice(dau, deMucKe(s, dau + 1)).split("\n").filter((l) => l.startsWith("| `"));
};
const thieu = (s) => {
  const dong = bangListing(s).map((l) => l.split("|")[1] ?? "");
  return KHOA.filter((k) => !dong.some((o) => o.includes(`\`${k}\``)));
};
kiem(thieu(readme).length === 0, `README (bảng khoá Listing) liệt sáu khoá mới${thieu(readme).length ? ` — thiếu: ${thieu(readme).join(", ")}` : ""}`);
// Chiều đỏ: bản chép bỏ ba dòng bảng mới — ba khoá vẫn có ở bảng khác của README mà vẫn phải bị gọi tên.
const dauL = readme.indexOf("#### Listing");
const cuoiL = deMucKe(readme, dauL + 1);
const laDongMoi = (l) => l.startsWith("| `") && KHOA.some((k) => l.split("|")[1]?.includes(`\`${k}\``));
const boDongMoi = readme.slice(0, dauL) + readme.slice(dauL, cuoiL).split("\n").filter((l) => !laDongMoi(l)).join("\n") + readme.slice(cuoiL);
const hong = thieu(boDongMoi);
kiem(KHOA.every((k) => hong.includes(k)) && KHOA.some((k) => boDongMoi.includes(k)),
  `CHIEU DO README: bản chép bỏ dòng bảng mới → gọi tên ${hong.join(", ")} (khoá vẫn có ở bảng khác: ${KHOA.filter((k) => boDongMoi.includes(k)).join(", ")})`);

console.log(sai ? `PHAM VI FAIL ${sai}` : "PHAM VI PASS");
process.exit(sai ? 1 : 0);
