#!/usr/bin/env node
// dong-thoi.mjs — PB13 (eval E9, GS phán 30/11): ba lệnh đo của hàng — khoá `pb13` (test luoc-do), `pb13_mau`, `pb13_pha` — chạy
// ĐỒNG THỜI như kit chấm chạy chúng, mỗi lệnh trên cụm PostGIS dùng một lần của riêng nó. Đạt khi cả ba thoát 0 và sau lượt không
// còn role onehub_data_api trên cụm dùng chung one-invest-db (chỉ đọc). Lệnh rút từ chính _acceptance/config.yaml, không chép tay.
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
const roleConLai = () => {
  const r = spawnSync("docker", ["exec", "-e", "PGPASSWORD=oneinvest", "-e", "PGOPTIONS=-c default_transaction_read_only=on", "one-invest-db",
    "psql", "-h", "127.0.0.1", "-U", "oneinvest", "-d", "postgres", "-Atc", "SELECT count(*) FROM pg_roles WHERE rolname = 'onehub_data_api'"], { encoding: "utf8" });
  return r.status === 0 ? Number(r.stdout.trim()) : NaN;
};

const loi = [];
const kq = await Promise.all(KHOA.map(chay));
for (const r of kq) {
  console.log(JSON.stringify({ khoa: r.k, rc: r.rc }));
  if (r.rc !== 0) {
    loi.push(`PB13 lệnh đồng thời đỏ: ${r.k} (${r.rc})`);
    console.log(r.ra.split("\n").filter((l) => /PB13 |^\s*✖ |tuple concurrently|db-thu|pha:|mau:/.test(l)).slice(0, 12).join("\n"));
  }
}
const con = roleConLai();
if (Number.isNaN(con)) loi.push("PB13 dong-thoi: không đọc được cụm one-invest-db");
else if (con !== 0) loi.push(`PB13 role sót trên cụm dùng chung: onehub_data_api (${con})`);
if (loi.length) { for (const l of loi) console.log(l); process.exit(1); }
console.log("dong-thoi: 3 lệnh đồng thời đều thoát 0; cụm dùng chung không còn role onehub_data_api");
