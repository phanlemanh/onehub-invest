// DB riêng cho ca DB của thước TT1 (HT86): tệp ca ghi thật vào bảng, nên không dùng chung DB với tệp test chạy song song.
// Ba nơi dựng được, đều là server của chính lượt chạy:
//   - DATABASE_URL trỏ DB thử (oneinvest_suite_* của db/db-thu.sh, oneinvest_ci_scripts_<pid> của bước scripts lượt chấm);
//   - job `scripts` của GitHub (GITHUB_ACTIONS=true, không DATABASE_URL): service Postgres của job ở .github/workflows/ci-test.yml.
// Nơi khác: không dựng, từng ca bỏ qua có tên và lý do. DATABASE_URL trỏ tên khác DB thử (vd `oneinvest`) → từ chối trước kết nối.
// Mọi lệnh tạo, xoá chạy từ DB `postgres`, chỉ chạm DB tên oneinvest_suite_tt1_<pid>.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { lyDoTuChoi } from "../../pipeline/lib/db-thu-chot.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
/** Service `postgres` của job scripts. TT1_GITHUB_CONG chỉ cho phép đo dựng lại môi trường ấy ở cổng khác. */
export const SERVICE_GITHUB = Object.freeze({ user: "oneinvest", pass: "oneinvest", cong: 5433 });

/** Quyết nơi dựng: `{ url }` (server dựng DB), `{ boQua: lý do }`, hay `{ tuChoi: lý do }`. Không kết nối. */
export function noiDung(env = process.env) {
  if (env.DATABASE_URL) {
    const lyDo = lyDoTuChoi(env.DATABASE_URL);
    return lyDo ? { tuChoi: lyDo } : { url: env.DATABASE_URL };
  }
  if (env.GITHUB_ACTIONS === "true") {
    const { user, pass, cong } = SERVICE_GITHUB;
    return { url: `postgres://${user}:${pass}@localhost:${env.TT1_GITHUB_CONG || cong}/postgres` };
  }
  return { boQua: "không có nơi dựng DB thử (cần DATABASE_URL của DB thử, hay job GitHub) — chạy qua db/db-thu.sh oneinvest_suite_tt1 --chay-trong" };
}

const doiTen = (url, ten) => {
  const u = new URL(url);
  u.pathname = `/${ten}`;
  return u.toString();
};

function chayInit(url) {
  return new Promise((xong, hong) => {
    const con = spawn(process.execPath, [path.join(ROOT, "scripts/ci-db-init.mjs")], { env: { ...process.env, DATABASE_URL: url }, stdio: ["ignore", "pipe", "pipe"] });
    let ra = "";
    con.stdout.on("data", (b) => (ra += b));
    con.stderr.on("data", (b) => (ra += b));
    con.on("error", hong);
    con.on("close", (ma) => (ma === 0 ? xong() : hong(new Error(`dựng DB từ migration lỗi (mã ${ma}): ${ra.trim().split("\n").slice(-3).join(" · ")}`))));
  });
}

/** Tạo DB riêng, áp mọi migration. Trả `{ url, ten, xoa }`; lỗi giữa chừng thì tự xoá DB rồi ném. */
export async function dungDbRieng(noi) {
  const pg = createRequire(path.join(ROOT, "app/package.json"))("pg");
  const ten = `oneinvest_suite_tt1_${process.pid}`;
  const quanTri = async (cau) => {
    const c = new pg.Client({ connectionString: doiTen(noi.url, "postgres"), connectionTimeoutMillis: 10_000 });
    await c.connect();
    try {
      await c.query(cau);
    } finally {
      await c.end();
    }
  };
  let daXoa = null;
  const xoa = () => (daXoa ??= quanTri(`DROP DATABASE IF EXISTS ${ten} WITH (FORCE)`));
  // Bị ngắt giữa lượt thì xoá DB rồi mới thoát; SIGKILL thì lượt dọn mồ côi của db/db-thu.sh nhận tên oneinvest_suite_*_<pid>.
  for (const [sig, ma] of [["SIGTERM", 143], ["SIGINT", 130]]) process.once(sig, () => xoa().catch(() => {}).finally(() => process.exit(ma)));
  await quanTri(`CREATE DATABASE ${ten} TEMPLATE template0`);
  try {
    const url = doiTen(noi.url, ten);
    await chayInit(url);
    return { url, ten, xoa };
  } catch (e) {
    await xoa();
    throw e;
  }
}
