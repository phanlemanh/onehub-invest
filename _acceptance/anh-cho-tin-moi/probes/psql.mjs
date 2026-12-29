#!/usr/bin/env node
// psql.mjs — AC7: chạy một tệp SQL CHỈ ĐỌC trên bản chép DB máy thu trên M5 (oneinvest_may_thu).
// Mỗi phiên đặt default_transaction_read_only và trần 90 giây một câu. Không in dữ liệu tầng A: tệp SQL chỉ được đếm.
//   node _acceptance/anh-cho-tin-moi/probes/psql.mjs <tệp.sql>
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
const dau = "SET default_transaction_read_only = on; SET statement_timeout = '90s';\n\\timing off\n";
const r = spawnSync("docker", ["exec", "-i", "one-invest-db", "psql", "-d", process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@127.0.0.1:5432/oneinvest_may_thu", "-X", "-P", "pager=off"], { input: dau + readFileSync(process.argv[2], "utf8"), encoding: "utf8" });
process.stdout.write(r.stdout ?? ""); process.stderr.write(r.stderr ?? ""); process.exit(r.status ?? 1);
