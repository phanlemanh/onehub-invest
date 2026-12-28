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
    async taoDb() { const t = `${ten}_c${++so}`; await ql.query(`CREATE DATABASE ${t} TEMPLATE ${ten}`); return u(t); },
    dong: () => ql.end(),
  };
}
