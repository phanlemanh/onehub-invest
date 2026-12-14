// do-cloud.mjs — hang-gia-tren-trang-tin E11 (AC-9). CHẠY SAU KHI PR GỘP VÀ VERCEL TRIỂN KHAI, không chạy trong lượt chấm
// (evals.yaml: status not-run). Chỉ đọc: chạy chính probe máy thu (do-may-thu.mts — loader thật, toàn tập, so dem-hang.sql) trỏ
// vào DB cloud qua chuỗi kết nối chỉ đọc. Số ghim của probe là số bản chép M5 ngày 01/12; trên cloud xét phần «lệch 0 mọi ô».
//   HG1_CLOUD_DB_URL=<chuỗi kết nối chỉ đọc tới cloud> node _acceptance/hang-gia-tren-trang-tin/probes/do-cloud.mjs
import { spawnSync } from "node:child_process";
import { join } from "node:path";

const URL_CLOUD = process.env.HG1_CLOUD_DB_URL;
if (!URL_CLOUD) {
  console.error("thiếu HG1_CLOUD_DB_URL (chuỗi kết nối chỉ đọc tới DB cloud)");
  process.exit(2);
}
const GOC = join(import.meta.dirname, "../../..");
const r = spawnSync(process.execPath, ["--import", "tsx", "../_acceptance/hang-gia-tren-trang-tin/probes/do-may-thu.mts"], {
  cwd: join(GOC, "app"), stdio: "inherit", env: { ...process.env, HG1_DB_URL: URL_CLOUD },
});
process.exit(r.status ?? 1);
