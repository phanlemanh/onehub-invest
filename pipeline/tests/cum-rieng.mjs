// cum-rieng.mjs — HT109: cho một bộ thử đòi cụm PostGIS dùng một lần (role là của cả cụm) chạy chung nửa với các tệp thử khác. Nạp TRƯỚC
// cum-cloud.mjs (mô-đun ấy đọc biến môi trường lúc nạp); mọi việc ở đây chạy đồng bộ nên thứ tự `import` là đủ.
//   · dưới db/db-thu.sh --chay-trong (test:a, test:b, chạy riêng): cụm của lượt, có DB_THU_CONTAINER;
//   · CI của GitHub: service PostGIS của job cũng dùng một lần;
//   · còn lại (npm test trên DB chép ở cụm thật): KHÔNG phải cụm dùng một lần, bộ thử tự bỏ qua, không câu nào chạy.
// Mỗi tiến trình thử dùng một DB riêng dựng từ migration: bộ dựng cum-cloud ghi dữ liệu vào DB của lượt và ngắt mọi kết nối tới nó.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { after } from "node:test";
import { fileURLToPath } from "node:url";
import pg from "pg";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const CI_GITHUB = process.env.GITHUB_ACTIONS === "true" && process.env.CI === "true";
export const DUNG_MOT_LAN = !!process.env.DB_THU_CONTAINER || CI_GITHUB;
const TEN = `oneinvest_suite_cum_rieng_${process.pid}`;
let goc = null;
let roleCu = null;

const chay = (lenh, env) => {
  const r = spawnSync(process.execPath, lenh, { cwd: path.join(ROOT, "pipeline"), encoding: "utf8", env: { ...process.env, ...env } });
  if (r.status !== 0) throw new Error(`dựng DB riêng hỏng (mã ${r.status}): ${String(r.stderr).trim().split("\n").slice(-3).join(" · ").slice(0, 400)}`);
  return r.stdout.trim();
};
if (DUNG_MOT_LAN) {
  goc = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
  const u = new URL(goc);
  u.pathname = `/${TEN}`;
  // In các role đã có, để lúc dọn chỉ gỡ role do bộ dựng thêm vào.
  const co = chay(["--input-type=module", "-e", `import pg from "pg"; const c = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c.connect();
    const { rows } = await c.query("SELECT rolname FROM pg_roles"); await c.query('CREATE DATABASE "${TEN}"'); await c.end(); console.log(JSON.stringify(rows.map((r) => r.rolname)));`], { DATABASE_URL: goc });
  chay([path.join(ROOT, "scripts/ci-db-init.mjs")], { DATABASE_URL: u.toString() });
  process.env.DATABASE_URL = u.toString();
  process.env.DB_THU_CONTAINER ??= "ci-github";
  roleCu = new Set(JSON.parse(co));
}

/** Gọi sau dungCum(): xoá mọi DB và role bộ thử đã thêm vào cụm, để tệp thử chạy sau thấy cụm như trước. */
export function donCum() {
  after(async () => {
    if (!DUNG_MOT_LAN) return;
    const c = new pg.Client({ connectionString: goc });
    await c.connect();
    try {
      for (const { d } of (await c.query("SELECT datname d FROM pg_database WHERE datname = ANY($1) OR datname LIKE $2 OR datname LIKE $3",
        [[TEN, "may_goc", "cloud_mau"], `may\\_${process.pid}\\_%`, `cloud\\_${process.pid}\\_%`])).rows) await c.query(`DROP DATABASE "${d}" WITH (FORCE)`);
      for (const { r } of (await c.query("SELECT rolname r FROM pg_roles")).rows) if (!roleCu.has(r)) await c.query(`DROP ROLE "${r}"`);
      await c.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sync_swap') THEN ALTER ROLE sync_swap PASSWORD NULL; END IF; END $$");
    } finally {
      await c.end();
    }
  });
}
