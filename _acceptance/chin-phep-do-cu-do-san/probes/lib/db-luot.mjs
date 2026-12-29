// db-luot.mjs — mỗi ca đột biến một DB riêng, chép từ DB trống của cụm dùng một lần (db-thu.sh --chay-trong). Từ chối mọi cụm khác.
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT } from "./kho-tam.mjs";

export async function moCum() {
  const goc = process.env.DATABASE_URL ?? "", ten = goc.split("/").pop()?.split("?")[0] ?? "";
  if (!process.env.DB_THU_CONTAINER || !/^oneinvest_suite_ht99[a-z0-9_]*$/.test(ten)) {
    console.log(`tu choi DB: «${ten || "(trống)"}» — chỉ chạy dưới db-thu.sh oneinvest_suite_ht99… --chay-trong`); process.exit(2);
  }
  const pg = (await import(pathToFileURL(join(ROOT, "pipeline/node_modules/pg/lib/index.js")).href)).default;
  const u = (t) => { const x = new URL(goc); x.pathname = `/${t}`; return x.toString(); };
  const ql = new pg.Client({ connectionString: u("postgres") }); await ql.connect();
  let so = 0;
  return {
    /** Tạo tuần tự các DB trước khi chạy: bản mẫu không được có ai nối vào. */
    async taoDb() {
      const t = `${ten}_c${++so}`;
      // Tiến trình nền của cụm (pg_cron) giữ một kết nối vào bản mẫu → «being accessed by other users». Khoá cửa vào, ngắt kết nối cũ, chép, mở lại.
      await ql.query(`ALTER DATABASE ${ten} ALLOW_CONNECTIONS false`);
      try {
        for (let lan = 1; ; lan++) {
          await ql.query("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND pid <> pg_backend_pid()", [ten]);
          try { await ql.query(`CREATE DATABASE ${t} TEMPLATE ${ten}`); break; } catch (e) { if (e.code !== "55006" || lan >= 5) throw e; }
        }
      } finally { await ql.query(`ALTER DATABASE ${ten} ALLOW_CONNECTIONS true`); }
      return u(t);
    },
    dong: () => ql.end(),
  };
}
