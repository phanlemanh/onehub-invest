// do-cloud.mjs — ten-du-an-tren-tin E12 (AC-10). CHẠY SAU KHI PR GỘP VÀ VERCEL TRIỂN KHAI, không chạy trong lượt chấm
// (evals.yaml: status not-run). Chỉ đọc: chạy chính probe máy thu (do-may-thu.mts — loader thật, toàn tập) trỏ vào DB cloud qua
// chuỗi kết nối chỉ đọc, rồi đếm tin có tên dự án bằng countProjectNamedOffers so câu đếm độc lập của CG7 (dem-ten-du-an.sql).
//   VT0_CLOUD_DB_URL=<chuỗi kết nối chỉ đọc tới cloud> node _acceptance/ten-du-an-tren-tin/probes/do-cloud.mjs
// Thoát 0 chỉ khi cả hai phép so lệch 0. Mốc 30/11: 10.645 tin có tên dự án, 4.734 tin có chữ toà.
import { spawnSync } from "node:child_process";
import { join } from "node:path";

const URL_CLOUD = process.env.VT0_CLOUD_DB_URL;
if (!URL_CLOUD) {
  console.error("thiếu VT0_CLOUD_DB_URL (chuỗi kết nối chỉ đọc tới DB cloud)");
  process.exit(2);
}
const GOC = join(import.meta.dirname, "../../..");
const chay = (tep, env) =>
  spawnSync(process.execPath, ["--import", "./app/node_modules/tsx/dist/esm/index.mjs", tep], {
    cwd: GOC, stdio: "inherit", env: { ...process.env, TSX_TSCONFIG_PATH: "app/tsconfig.json", ...env },
  }).status;
const a = spawnSync(process.execPath, ["--import", "tsx", "../_acceptance/ten-du-an-tren-tin/probes/do-may-thu.mts"], {
  cwd: join(GOC, "app"), stdio: "inherit", env: { ...process.env, VT0_DB_URL: URL_CLOUD },
}).status;
const b = chay("_acceptance/can-gia-tot-tren-invest/probes/do-may-thu.mts", { CG7_DB_URL: URL_CLOUD });
process.exit(a === 0 && b === 0 ? 0 : 1);
