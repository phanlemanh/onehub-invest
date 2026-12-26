// chay-ca.mjs (<tệp test> <tiền tố tên ca> <số ca>)… — chạy đúng các ca ấy; thiếu ca, thừa ca hay ca bị bỏ qua là chưa đạt.
import { spawnSync } from "node:child_process";

const doi = process.argv.slice(2);
const env = { ...process.env };
delete env.NODE_TEST_CONTEXT;
let hong = doi.length === 0 || doi.length % 3 !== 0;
for (let i = 0; i + 2 < doi.length; i += 3) {
  const [tep, tien, n] = doi.slice(i, i + 3);
  // Tiền tố kết bằng chữ số thì chữ số theo sau là ca khác: «SL-AC-1» không được kéo «SL-AC-10» vào; «QT1-» thì nhận «QT1-49».
  const mau = `^${tien}${/[0-9]$/.test(tien) ? "(?![0-9])" : ""}`;
  const r = spawnSync(process.execPath, ["--test", "--test-reporter=tap", `--test-name-pattern=${mau}`, tep], { encoding: "utf8", env, maxBuffer: 1 << 27 });
  process.stdout.write(r.stdout);
  process.stderr.write(r.stderr);
  const dong = r.stdout.split("\n").filter((l) => /^(not )?ok \d+ - /.test(l) && new RegExp(mau).test(l.replace(/^(not )?ok \d+ - /, "")));
  const dat = dong.filter((l) => l.startsWith("ok ") && !/# (SKIP|TODO)/i.test(l)).length;
  const ok = r.status === 0 && dat === Number(n) && dong.length === Number(n);
  console.log(`${ok ? "ĐẠT" : "CHƯA ĐẠT"}: ${dat}/${n} ca «${tien}» chạy và đạt, mã ${r.status}`);
  hong ||= !ok;
}
process.exitCode = hong ? 1 : 0;
