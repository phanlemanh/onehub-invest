// pham-vi.mjs — PB44-AC-10: tệp đổi từ merge-base với origin/main (kể cả cây làm việc) chỉ thuộc danh sách của AC-10. Có nghĩa trước khi gộp.
// Chiều đỏ cấy vào danh sách, không ghi tệp nào.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const SLUG = "dat-tra-nhom-land";
const VUNG = [
  /^data-api\/src\/contract\/(?:listing|property|openapi)\.ts$/, /^data-api\/src\/docs\/tham-chieu\.ts$/, /^data-api\/README\.md$/, /^data-api\/test\//,
  /^pipeline\/mappings\.yaml$/, /^db\/migrations\/184_loai_hinh_dat_nhom_land\.sql$/, /^db\/migrations\/lui\/lui-184\.sql$/,
  /^app\/tests\/(?:can-gia-cung-loai-db|gia-tot-du-an-doc|hang-gia-doc)\.test\.tsx$/, new RegExp(`^_acceptance/${SLUG}/`),
  new RegExp(`^docs/superpowers/(?:specs|plans)/\\d{4}-\\d{2}-\\d{2}-${SLUG}(?:-design)?\\.md$`),
  /^docs\/ROADMAP\.md$/, /^docs\/plan\/lo-trinh\.json$/, /^PRODUCT-MAP\.md$/, /^LO-TRINH\.html$/, /^_acceptance\/so-gioi-han\.tsv$/,
];
const git = (...a) => execFileSync("git", ["-C", GOC, ...a], { encoding: "utf8", maxBuffer: 1 << 28 }).trim();
const dong = (s) => s.split("\n").filter(Boolean);
const goc = git("merge-base", "HEAD", "origin/main");
const doi = [...new Set([...dong(git("diff", "--no-renames", "--name-only", goc)), ...dong(git("ls-files", "--others", "--exclude-standard"))])].sort();
const ngoai = (ds) => ds.filter((f) => !VUNG.some((re) => re.test(f))).map((f) => `PB44 tệp ngoài phạm vi: ${f}`);
const loi = ngoai(doi);
// Lộ trình: chỉ hàng PB44 được thêm hay đổi.
const hang = (chu) => {
  const m = new Map();
  const di = (x) => {
    if (x && typeof x === "object") {
      if (x.ma && x.cau_giao) m.set(x.ma, JSON.stringify(x));
      Object.values(x).forEach(di);
    }
  };
  di(JSON.parse(chu));
  return m;
};
const LT = "docs/plan/lo-trinh.json";
const truoc = hang(git("show", `${goc}:${LT}`)), sau = hang(readFileSync(path.join(GOC, LT), "utf8"));
const hangLa = [...new Set([...truoc.keys(), ...sau.keys()])].filter((k) => k !== "PB44" && truoc.get(k) !== sau.get(k));
if (hangLa.length) loi.push(`PB44 lộ trình đổi hàng khác: ${hangLa.join(", ")}`);
// Sổ giới hạn do bộ công cụ tự ghi sau lượt chấm: chỉ được thêm dòng của hồ sơ này.
const SO = "_acceptance/so-gioi-han.tsv";
const dongLa = (a, b) => [...dong(a).filter((d) => !dong(b).includes(d)), ...dong(b).filter((d) => !dong(a).includes(d) && !d.startsWith(`${SLUG}#`))];
const soTruoc = git("show", `${goc}:${SO}`), soSau = readFileSync(path.join(GOC, SO), "utf8").trim();
if (dongLa(soTruoc, soSau).length) loi.push(`PB44 sổ giới hạn đổi dòng ngoài hồ sơ này: ${dongLa(soTruoc, soSau).length} dòng`);
const nen = dongLa(soTruoc, soSau).length;
if (dongLa(soTruoc, `${soSau}\nho-so-khac#may-1\tx`).length !== nen + 1 || dongLa(`${soTruoc}\nho-so-khac#may-1\tx`, soSau).length !== nen + 1) loi.push("PB44 chiều đỏ sổ giới hạn không đỏ");
if (dongLa(soTruoc, `${soSau}\n${SLUG}#may-1\tx`).length !== nen) loi.push("PB44 sổ giới hạn chặn cả dòng của hồ sơ này");
console.log(`merge-base ${goc.slice(0, 9)} · ${doi.length} tệp đổi`);
const CAY = "app/src/lib/offers-public.ts";
if (!ngoai([...doi, CAY]).includes(`PB44 tệp ngoài phạm vi: ${CAY}`)) loi.push("PB44 chiều đỏ phạm vi không đỏ");
for (const x of loi) console.error(x);
console.log(loi.length ? `PHẠM VI ĐỎ ${loi.length}` : "PHẠM VI ĐẠT");
process.exit(loi.length ? 1 : 0);
