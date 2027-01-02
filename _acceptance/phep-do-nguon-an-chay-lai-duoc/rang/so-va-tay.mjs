// so-va-tay.mjs — HT106 E8 (AC-5): hai phần mà phép của BT11 không phủ khi data-api-tin-hien-thi/E1, E2 nghỉ.
//  (1) tệp sinh khớp sổ quyền trên CÂY THẬT (sửa sổ mà quên sinh lại); (2) không tệp mã nào trong scripts/, pipeline/ (cả thư mục con)
//  viết liền hai mã S02, S08. Chiều đỏ cùng lượt chạy trên bản sao, không ghi cây làm việc.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { cayHienTai, datQuyen } from "../../quyen-dung-cua-nguon-mot-cho/rang/ban-sao.mjs";
import { GOC } from "./ho-so.mjs";

const YAML = createRequire(path.join(GOC, "pipeline/package.json"))("yaml");
const loi = [];
const kiemSo = (goc) => {
  const r = spawnSync(process.execPath, [path.join(goc, "pipeline/vocab.mjs"), "--root", goc, "--check"], { encoding: "utf8" });
  return { ma: r.status, chu: `${r.stdout}${r.stderr}` };
};
const CAP = /["'`]S02["'`]\s*,\s*["'`]S08["'`]|["'`]S08["'`]\s*,\s*["'`]S02["'`]/;
const LA_MA = /\.(m?js|cjs|tsx?|sql|sh)$/, BO = /\.(test|itest)\.|(^|\/)vocab\.generated\./;
/** Tệp mã trong scripts/, pipeline/ mà git thấy (kể cả chưa commit), và tệp viết liền hai mã. */
function quet(goc, tep) {
  const ds = tep.filter((f) => LA_MA.test(f) && !BO.test(f));
  return { so: ds.length, dinh: ds.filter((f) => CAP.test(readFileSync(path.join(goc, f), "utf8"))) };
}
const tep = execFileSync("git", ["-C", GOC, "ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", "scripts", "pipeline"], { encoding: "utf8", maxBuffer: 1 << 26 }).split("\0").filter(Boolean);

const that = kiemSo(GOC);
console.log(`so: ${that.chu.trim().split("\n").pop()}`);
if (that.ma !== 0 || !/vocab --check: (\d+)\/\1 đích khớp sổ/.test(that.chu)) loi.push("tệp sinh không khớp sổ quyền trên cây thật");
const q = quet(GOC, tep);
console.log(`tay: quét ${q.so} tệp mã trong scripts/ và pipeline/, ${q.dinh.length} tệp viết liền S02, S08`);
for (const f of q.dinh) loi.push(`danh sách nguồn viết tay: ${f}`);
if (q.so <= 100) loi.push(`phép quét rỗng: ${q.so} tệp`);

// chiều đỏ
const cay = cayHienTai("ht106-so");
const f = path.join(cay, "pipeline/mappings.yaml");
const y = YAML.parse(readFileSync(f, "utf8"));
writeFileSync(f, YAML.stringify(y));
const nguyen = kiemSo(cay);
if (nguyen.ma !== 0) loi.push(`đối chứng: bản sao chưa đổi quyền mà --check thoát ${nguyen.ma}: ${nguyen.chu.trim().split("\n")[0]}`);
datQuyen(y.source_rights, "S05", "listings", ["portal"]);
writeFileSync(f, YAML.stringify(y));
const doi = kiemSo(cay);
const neu = "data-api/src/contract/vocab.generated.ts";
if (doi.ma === 0 || !doi.chu.includes(`lệch sổ — ${neu}`)) loi.push("thước không đỏ: rút quyền API của S05 mà không sinh lại");
else console.log(`chieu-do: rút quyền API của S05 không sinh lại → --check thoát ${doi.ma}, nêu ${neu}`);
for (const [ten, chu] of [["pipeline/scripts/x.mjs", 'export const AN = ["S02", "S08"];\n'], ["scripts/x.sh", "NGUON=('S08', 'S02')\n"]]) {
  mkdirSync(path.dirname(path.join(cay, ten)), { recursive: true });
  writeFileSync(path.join(cay, ten), chu);
  const r = quet(cay, [...tep, ten]).dinh;
  if (r.join() !== [...q.dinh, ten].join()) loi.push(`thước không đỏ: cấy cặp mã vào ${ten} mà ra «${r.join(", ")}»`);
  else console.log(`chieu-do: cấy cặp mã vào ${ten} → đỏ đúng tệp`);
  writeFileSync(path.join(cay, ten), "");
}
for (const l of loi) console.log(`ĐỎ ${l}`);
console.log(loi.length ? `so-va-tay: ${loi.length} lỗi` : "so-va-tay: đạt");
process.exit(loi.length ? 1 : 0);
