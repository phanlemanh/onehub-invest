// chay-ca.mjs <tệp test> <tiền tố tên ca> <số ca> — chạy đúng các ca ấy; thiếu ca, ca đỏ hay ca bị bỏ qua là chưa đạt.
import { spawnSync } from "node:child_process";
const [tep, tien, n] = process.argv.slice(2);
const env = { ...process.env };
delete env.NODE_TEST_CONTEXT;
const r = spawnSync(process.execPath, ["--test", "--test-reporter=tap", `--test-name-pattern=^${tien}`, tep], { encoding: "utf8", env, maxBuffer: 1 << 27 });
process.stdout.write(r.stdout);
process.stderr.write(r.stderr);
const dong = r.stdout.split("\n").map((l) => l.trim()).filter((l) => /^(not )?ok \d+ - /.test(l) && l.replace(/^(not )?ok \d+ - /, "").startsWith(tien));
const dat = dong.filter((l) => l.startsWith("ok ") && !/# SKIP/i.test(l)).length;
const ok = r.status === 0 && dat === Number(n) && dong.length === Number(n);
console.log(`${ok ? "ĐẠT" : "CHƯA ĐẠT"}: ${dat}/${n} ca «${tien.trim()}» chạy và đạt, mã ${r.status}`);
process.exitCode = ok ? 0 : 1;
