#!/usr/bin/env node
// dong-thoi.mjs — PB13 (eval E9, GS phán 30/11): ba lệnh đo của hàng — khoá `pb13` (test luoc-do), `pb13_mau`, `pb13_pha` — chạy
// ĐỒNG THỜI như kit chấm chạy chúng, mỗi lệnh trên cụm PostGIS dùng một lần của riêng nó. Đạt khi cả ba thoát 0 và lượt không để
// lại role hay grant onehub_data_api mới trên cụm dùng chung one-invest-db (chỉ đọc; role có sẵn thì dùng lại — GS phán 02/12). Lệnh rút từ chính _acceptance/config.yaml, không chép tay.
// In «dong-thoi: 3 lệnh đồng thời đều thoát 0; cụm dùng chung không còn role onehub_data_api» (thoát 0) hoặc từng dòng «PB13 …» (thoát 1).
import { spawn, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const cfg = readFileSync(path.join(ROOT, "_acceptance", "config.yaml"), "utf8");
const lenh = (k) => {
  const m = new RegExp(`^    ${k}: "((?:[^"\\\\]|\\\\.)*)"`, "m").exec(cfg);
  if (!m) { console.log(`PB13 dong-thoi: config thiếu khoá ${k}`); process.exit(2); }
  return m[1].replace(/\\"/g, '"');
};
const KHOA = ["pb13", "pb13_mau", "pb13_pha"];
const chay = (k) => new Promise((ok) => {
  const p = spawn("bash", ["-c", lenh(k)], { cwd: ROOT, env: { ...process.env, DATABASE_URL: "" }, stdio: ["ignore", "pipe", "pipe"] });
  let ra = "";
  p.stdout.on("data", (d) => { ra += d; });
  p.stderr.on("data", (d) => { ra += d; });
  p.on("close", (rc) => ok({ k, rc, ra }));
});
// Trạng thái role trên cụm dùng chung (chỉ đọc): role có không, và tập DB còn grant cho nó (bảng, schema, quyền DB).
const psqlChung = (db, sql) => spawnSync("docker", ["exec", "-e", "PGPASSWORD=oneinvest", "-e", "PGOPTIONS=-c default_transaction_read_only=on",
  "one-invest-db", "psql", "-h", "127.0.0.1", "-U", "oneinvest", "-d", db, "-Atc", sql], { encoding: "utf8" });
// DB của chính lượt: tên DB thử rút từ ba lệnh (db-thu.sh có thể nối hậu tố) — grant ở DB khác trên cụm dùng chung là của lượt
// khác chạy cùng lúc, không tính (ghim 02/12: E9 đỏ oan vì oneinvest_suite_pipeline_that_<pid> của phiên khác).
const tenDb = (k) => {
  const l = lenh(k);
  // Lệnh gọi thẳng một probe (`node <tệp>.mjs`) thì tên DB thử nằm trong tệp ấy.
  const tep = l.match(/\b(_acceptance\/[\w./-]+\.mjs)\b/g) ?? [];
  return [l, ...tep.map((t) => readFileSync(path.join(ROOT, t), "utf8"))].flatMap((x) => x.match(/oneinvest_suite_[a-z0-9_]+/g) ?? []);
};
const TIEN_TO = [...new Set(KHOA.flatMap(tenDb))];
const cuaLuot = (db) => TIEN_TO.some((t) => db === t || db.startsWith(`${t}_`));
const trangThai = () => {
  const r = psqlChung("postgres", "SELECT count(*) FROM pg_roles WHERE rolname = 'onehub_data_api'");
  if (r.status !== 0) return null;
  const coRole = Number(r.stdout.trim()) > 0;
  const grant = new Set();
  if (coRole) {
    const ds = psqlChung("postgres", "SELECT datname FROM pg_database WHERE NOT datistemplate AND datallowconn");
    if (ds.status !== 0) return null;
    for (const db of ds.stdout.split("\n").filter(Boolean).filter(cuaLuot)) {
      const g = psqlChung(db, `SELECT (SELECT count(*) FROM information_schema.role_table_grants WHERE grantee = 'onehub_data_api')
        + (SELECT count(*) FROM pg_namespace n WHERE has_schema_privilege('onehub_data_api', n.oid, 'USAGE') AND n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname <> 'public')
        + (SELECT count(*) FROM pg_policies WHERE 'onehub_data_api' = ANY(roles))`);
      if (g.status === 0 && Number(g.stdout.trim()) > 0) grant.add(db);
    }
  }
  return { coRole, grant };
};
// GS phán 02/12: role là đối tượng của cả cụm, suite khác (db-thu.sh --chay áp 141) có thể đã dựng sẵn — có sẵn thì dùng lại,
// không đòi vắng. Lượt này chỉ đỏ khi chính nó để lại dấu: role chưa có mà sau lượt có, hoặc DB nào trên cụm dùng chung có
// thêm grant cho role so với trước lượt. Không DROP gì trên cụm dùng chung.
const soSanh = (truoc, sau) => {
  const l = [];
  if (!truoc.coRole && sau.coRole) l.push("PB13 role sót trên cụm dùng chung: onehub_data_api (lượt này tạo)");
  const moi = [...sau.grant].filter((d) => !truoc.grant.has(d));
  if (moi.length) l.push(`PB13 grant sót trên cụm dùng chung: onehub_data_api ở ${moi.join(", ")}`);
  return l;
};
// Chiều đỏ của phép so, chạy trước mọi lệnh.
{
  const a = soSanh({ coRole: false, grant: new Set() }, { coRole: true, grant: new Set() });
  const b = soSanh({ coRole: true, grant: new Set(["x"]) }, { coRole: true, grant: new Set(["x", "y"]) });
  const c = soSanh({ coRole: true, grant: new Set(["x"]) }, { coRole: true, grant: new Set(["x"]) });
  if (!TIEN_TO.length || !cuaLuot(`${TIEN_TO[0]}_123`) || cuaLuot("oneinvest_suite_pipeline_that_85490")) {
    console.log(`PB13 dong-thoi: lọc DB của lượt sai (tiền tố ${TIEN_TO.join(", ") || "rỗng"})`); process.exit(2);
  }
  if (a.length !== 1 || !a[0].includes("lượt này tạo") || b.length !== 1 || !b[0].includes(" y") || c.length !== 0) {
    console.log("PB13 dong-thoi: chiều đỏ của phép so trước/sau sai"); process.exit(2);
  }
  console.log(`# chiều đỏ: role mới → đỏ; grant mới ở DB y → đỏ; giữ nguyên → không đỏ; DB của lượt: ${TIEN_TO.join(", ")}`);
}

const truoc = trangThai();
if (!truoc) { console.log("PB13 dong-thoi: không đọc được cụm one-invest-db"); process.exit(1); }
console.log(`# trước lượt: role ${truoc.coRole ? "có sẵn (dùng lại)" : "chưa có"}, DB có grant: ${truoc.grant.size}`);

const loi = [];
const kq = await Promise.all(KHOA.map(chay));
for (const r of kq) {
  console.log(JSON.stringify({ khoa: r.k, rc: r.rc }));
  if (r.rc !== 0) {
    loi.push(`PB13 lệnh đồng thời đỏ: ${r.k} (${r.rc})`);
    console.log(r.ra.split("\n").filter((l) => /PB13 |^\s*✖ |tuple concurrently|db-thu|pha:|mau:/.test(l)).slice(0, 12).join("\n"));
  }
}
const sau = trangThai();
if (!sau) loi.push("PB13 dong-thoi: không đọc được cụm one-invest-db");
else loi.push(...soSanh(truoc, sau));
if (loi.length) { for (const l of loi) console.log(l); process.exit(1); }
console.log("dong-thoi: 3 lệnh đồng thời đều thoát 0; cụm dùng chung không thêm role hay grant onehub_data_api");
