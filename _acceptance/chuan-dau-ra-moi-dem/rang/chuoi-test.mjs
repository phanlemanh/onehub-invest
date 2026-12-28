// chuoi-test.mjs <cây> <tệp kết quả> — E11: chạy hai tệp test sẵn có của DO3 và NK2 trong một cây, trên DB chép của riêng lượt, ghi số ca ra tệp.
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { chotDbThu } from "../../../pipeline/lib/db-thu-chot.mjs";

chotDbThu({ ten: "chuoi-test" });
const [cay, ra] = process.argv.slice(2), env = { ...process.env };
delete env.NODE_TEST_CONTEXT;
const t0 = Date.now();
const r = spawnSync(process.execPath, ["--test", "--test-concurrency=1", "--test-reporter=tap", "scripts/do-lam-giau.test.mjs", "scripts/nguon-kho.test.mjs"], { cwd: path.join(cay, "pipeline"), encoding: "utf8", env, maxBuffer: 1 << 27 });
const so = (k) => Number(r.stdout.match(new RegExp(`^# ${k} (\\d+)`, "m"))?.[1]);
const kq = { ma: r.status, pass: so("pass"), fail: so("fail"), skipped: so("skipped") };
console.log(r.stdout.split("\n").filter((l) => /^\s*not ok|# SKIP/.test(l)).join("\n"));
console.log(`${Math.round((Date.now() - t0) / 1e3)} giây ${JSON.stringify(kq)}`);
writeFileSync(ra, JSON.stringify(kq));
