#!/usr/bin/env node
// khong-khoa-cloud.mjs — chạy TRƯỚC mọi lệnh NG5 nạp sync-cloud.mjs (E7 --kho). Còn thấy khoá cloud trong môi trường, trong ~/.oneinvest/cloud.env
// hay trong tệp .env của cây thì thoát 3. Chỉ in tên chỗ và có hay không, không bao giờ in giá trị.
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const MAU = /^(SUPABASE|CLOUD|VERCEL)_[A-Z0-9_]*(TOKEN|KEY|PASSWORD|SECRET|URL)[A-Z0-9_]*$/;
const thay = Object.keys(process.env).filter((k) => MAU.test(k)).map((k) => `biến ${k}`);
if (existsSync(path.join(homedir(), ".oneinvest/cloud.env"))) thay.push("tệp ~/.oneinvest/cloud.env");
for (const t of [".env", "app/.env", "app/.env.local", "pipeline/.env"]) {
  const f = path.join(GOC, t);
  if (!existsSync(f)) continue;
  const co = readFileSync(f, "utf8").split("\n").map((d) => d.match(/^\s*(?:export\s+)?([A-Za-z0-9_]+)\s*=\s*\S/)?.[1]).filter((k) => k && MAU.test(k));
  if (co.length) thay.push(`tệp ${t} (${co.length} khoá)`);
}
console.log(thay.length ? `khoá cloud: CÓ — ${thay.join(" · ")}` : "khoá cloud: không");
process.exit(thay.length ? 3 : 0);
