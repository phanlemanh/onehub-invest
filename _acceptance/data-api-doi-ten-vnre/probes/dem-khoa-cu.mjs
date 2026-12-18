#!/usr/bin/env node
// PB36 (data-api-doi-ten-vnre) E13 — AC-5 trước khi gộp: số khoá còn hiệu lực (chưa thu hồi, chưa hết hạn) có key_prefix họ
// khoá cũ, trên DB máy thu và trên cloud, phải bằng 0. Chỉ ĐỌC; không in khoá, không in tên khách.
//   node dem-khoa-cu.mjs --in-sql                          in câu SQL (giám sát chạy phần cloud qua Management API, chỉ đọc)
//   node dem-khoa-cu.mjs [--may-thu] [--cloud <n> --gio-cloud <ISO>]   (lệnh của E13; vắng cờ thì là --may-thu)
//        số cloud lấy từ cờ, hoặc từ biến PB36_CLOUD_KHOA_CU và PB36_CLOUD_GIO, hoặc từ tệp probes/so-cloud.json (lời khai lần đếm trước)
//        đếm trên DB máy thu (docker exec one-invest-db qua TCP 127.0.0.1 — socket bị peer auth, chỉ đọc) rồi đặt cạnh số cloud giám sát đã đếm; thoát 0 khi cả hai = 0
//   node dem-khoa-cu.mjs --tu-kiem                         chiều đỏ của luật quyết (không chạm DB)
// Đối chứng dương (Trong-1… Trong-3, Cổng Bằng chứng vòng 1): trước khi đếm thật, cùng câu SQL chạy trên một BẢNG TẠM cùng tên
// (pg_temp đứng đầu search_path nên che bảng thật trong phiên ấy) có cấy sáu dòng — họ cũ còn hiệu lực, đã thu hồi, đã hết hạn,
// hết hạn ngày mai, bẫy dấu gạch dưới, họ mới — rồi ROLLBACK: phải ra đúng 2, và bản bỏ thoát `\_` phải ra 3. Không ghi bảng thật.
// Vế cloud vẫn là số giám sát đọc qua Management API (chỉ đọc) — cùng câu SQL mà đối chứng này đã chứng.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Tên DB máy thu, theo đúng luật nguồn của db/db-thu.sh (S4-r3, chấm trên M5): biến DB_THU_NGUON → dòng DB_THU_NGUON= trong tệp vai
// máy (HAI_MAY_ENV, mặc định ~/.config/onehub/hai-may.env) → oneinvest. Tác tử chấm không nhận biến môi trường của phiên, nên tệp vai
// máy là đường tới được nó. Mac mini không khai → oneinvest; M5 khai bản chép oneinvest_may_thu. Chỉ đổi chỗ đếm, không đổi câu đếm.
function tenDbMayThu() {
  let ten = process.env.DB_THU_NGUON || "";
  if (!ten) {
    const tep = process.env.HAI_MAY_ENV || join(homedir(), ".config/onehub/hai-may.env");
    if (existsSync(tep)) {
      const dong = readFileSync(tep, "utf8").split("\n").map((d) => d.match(/^(?:export\s+)?DB_THU_NGUON=(.*)$/)).filter(Boolean);
      if (dong.length) ten = dong[dong.length - 1][1].replace(/["' \r]/g, "");
    }
  }
  ten = ten || "oneinvest";
  if (!/^oneinvest(_[a-z0-9_]+)?$/.test(ten) || /^oneinvest_suite_/.test(ten)) {
    console.error(`AC-5 tên DB máy thu không hợp lệ «${ten}» (phải là oneinvest hoặc oneinvest_<…>, không phải DB thử)`);
    process.exit(2);
  }
  return ten;
}
const DB_MAY_THU = tenDbMayThu();

const HO_CU = "oh" + "k_";
export const SQL =
  "SELECT count(*)::int AS n FROM api_keys WHERE key_prefix LIKE '" + HO_CU.replace("_", "\\_") + "%' " +
  "AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at > now())";

/** Luật quyết: 0 khi cả hai số là số nguyên 0; 1 khi một bên khác 0; 2 khi thiếu số. */
export function quyet(mayThu, cloud) {
  if (!Number.isInteger(mayThu) || !Number.isInteger(cloud)) return 2;
  return mayThu === 0 && cloud === 0 ? 0 : 1;
}

const a = process.argv.slice(2);
const lay = (co) => { const i = a.indexOf(co); return i >= 0 ? a[i + 1] : undefined; };

if (a.includes("--in-sql")) {
  console.log(SQL + ";");
  process.exit(0);
}
if (a.includes("--tu-kiem")) {
  const ca = [[0, 0, 0], [1, 0, 1], [0, 3, 1], [Number.NaN, 0, 2], [0, undefined, 2]];
  const sai = ca.filter(([m, c, mong]) => quyet(m, c) !== mong);
  if (sai.length) { console.error(`AC-5 luật quyết sai ở ${sai.length} ca`); process.exit(1); }
  console.log(`AC-5 luật quyết đúng ${ca.length}/${ca.length} ca (khác 0 thì dừng gộp, thiếu số thì không quyết)`);
  process.exit(0);
}
/** Chạy các câu trong MỘT phiên psql của DB máy thu (mỗi câu một -c, -q bỏ thẻ lệnh); trả các dòng số in ra. */
function psql(cau) {
  const out = execFileSync(
    "docker",
    ["exec", "-e", "PGPASSWORD=oneinvest", "one-invest-db", "psql", "-h", "127.0.0.1", "-U", "oneinvest", "-d", DB_MAY_THU, "-v", "ON_ERROR_STOP=1", "-qtA", ...cau.flatMap((c) => ["-c", c])],
    { encoding: "utf8" },
  );
  return out.split("\n").map((s) => s.trim()).filter((s) => /^\d+$/.test(s)).map(Number);
}
const SQL_KHONG_THOAT = SQL.replace("\\_", "_");
const CAY = [
  `('${HO_CU}live_conhieuluc', NULL, NULL)`,
  `('${HO_CU}test_dathuhoi', now(), NULL)`,
  `('${HO_CU}live_dahethan', NULL, now() - interval '1 day')`,
  `('${HO_CU}live_hetngaymai', NULL, now() + interval '1 day')`,
  `('${HO_CU.slice(0, -1)}Xlive_bay', NULL, NULL)`,
  "('vnre_live_homoi', NULL, NULL)",
].join(", ");
const doiChung = psql([
  "BEGIN",
  "CREATE TEMP TABLE api_keys (key_prefix text, revoked_at timestamptz, expires_at timestamptz)",
  `INSERT INTO api_keys VALUES ${CAY}`,
  SQL,
  SQL_KHONG_THOAT,
  "ROLLBACK",
]);
if (doiChung[0] !== 2 || doiChung[1] !== 3) {
  console.error(`AC-5 đối chứng câu đếm hỏng: bảng tạm cấy 2 khoá họ cũ còn hiệu lực ra ${doiChung[0]}, bản bỏ thoát ra ${doiChung[1]} (mong 2 và 3)`);
  process.exit(1);
}
console.log("AC-5 đối chứng câu đếm: bảng tạm cấy 6 dòng → 2 khoá họ cũ còn hiệu lực (đúng); bản bỏ thoát dấu gạch dưới ra 3 (bị bắt)");
const gioMayThu = new Date().toISOString();
const mayThu = psql(["BEGIN READ ONLY", SQL, "COMMIT"])[0];
// Số cloud: cờ → biến → tệp so-cloud.json cạnh probe (S4-r3: tác tử chấm không nhận biến của phiên). Tệp là LỜI KHAI của một lần
// đếm trước (chỉ đọc qua Management API), không phải số đo trong lượt chấm này — probe nói rõ nguồn nào được dùng.
let soCloud, gioCloud, nguonCloud;
const vacant = (v) => v === undefined || v === "";
if (!vacant(lay("--cloud"))) { soCloud = lay("--cloud"); gioCloud = lay("--gio-cloud"); nguonCloud = "cờ --cloud"; }
else if (!vacant(process.env.PB36_CLOUD_KHOA_CU)) { soCloud = process.env.PB36_CLOUD_KHOA_CU; gioCloud = process.env.PB36_CLOUD_GIO; nguonCloud = "biến PB36_CLOUD_KHOA_CU"; }
else {
  const tep = join(dirname(fileURLToPath(import.meta.url)), "so-cloud.json");
  if (existsSync(tep)) {
    const k = JSON.parse(readFileSync(tep, "utf8"));
    soCloud = k.khoa_cu === undefined ? undefined : String(k.khoa_cu);
    gioCloud = k.gio;
    nguonCloud = `tệp probes/so-cloud.json — lời khai từ lần đếm trước (${k.doc_boi ?? "không ghi người đếm"}), KHÔNG phải số đo trong lượt chấm này`;
  }
}
const cloud = vacant(soCloud) ? undefined : Number(soCloud);
gioCloud = gioCloud ?? "không ghi";
console.log(`AC-5 DB máy thu đã đếm: ${DB_MAY_THU} (container one-invest-db, BEGIN READ ONLY)`);
console.log(`AC-5 nguồn số cloud: ${nguonCloud ?? "không có (cờ, biến, tệp đều vắng)"}`);
console.log(`AC-5 khoá họ cũ còn hiệu lực: máy thu ${Number.isInteger(mayThu) ? mayThu : "không đọc được"} (${gioMayThu}) · cloud ${cloud ?? "chưa có số"} (${gioCloud})`);
const kq = quyet(mayThu, cloud);
if (kq === 1) console.error("AC-5 còn khoá họ cũ hiệu lực — dừng gộp, báo giám sát");
if (kq === 2) console.error("AC-5 thiếu số — chưa quyết được");
process.exit(kq);
