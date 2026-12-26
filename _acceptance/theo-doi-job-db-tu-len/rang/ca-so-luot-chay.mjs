#!/usr/bin/env node
/**
 * HT82 AC-8 (E9) — ca SLC-AC-6 «bộ cảnh báo tự tìm thấy» của BT5 cho cùng kết quả ở mọi máy, và không yếu đi. Cần DB dùng một lần:
 *   bash db/db-thu.sh oneinvest_suite_ht82_slc --chay-trong node _acceptance/theo-doi-job-db-tu-len/rang/ca-so-luot-chay.mjs
 * Mỗi mục là một cây tạm rút từ HEAD (không đụng cây này), launchd của máy được thay bằng một launchctl giả «máy» đứng trong PATH ngoài:
 * máy đã nạp nhãn của bộ nạp, máy không nạp, máy không có launchctl.
 *   (1) test mới: xanh ở cả ba kiểu máy, và trên launchd thật của máy đang chạy
 *   (2) test cũ (trước hàng này) trên mã mới: đỏ ở cả ba — lý do phải sửa; test cũ trên mã cũ: đỏ ở máy đã nạp nhãn — ca đỏ thật 23/12
 *   (3) test mới không yếu đi: bộ cảnh báo câm về JOB FAIL → đỏ; in thêm một dòng mang tên job → đỏ; launchctl giả của ca không được đọc → đỏ
 * Chiều đỏ «bỏ tệp lịch» nằm sẵn trong chính ca ấy. Thoát 0 đạt · 1 đỏ · 2 không đo được.
 */
import { execFile, execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const CU = "284b1ff4d"; // main ngay trước hàng này: đã có BT5, chưa có HT82
const TEP = "pipeline/scripts/so-luot-chay.test.mjs";
const CA = "SLC-AC-6 lượt nạp hỏng qua chay.sh";
const git = (...a) => execFileSync("git", a, { cwd: ROOT, maxBuffer: 1 << 28 });
if (!/\/oneinvest_suite_/.test(process.env.DATABASE_URL ?? "")) {
  console.log("không đo được: cần DB dùng một lần (xem lệnh ở đầu tệp)");
  process.exit(2);
}
try {
  git("cat-file", "-e", `${CU}^{commit}`);
} catch {
  console.log(`không đo được: kho này không có commit ${CU}`);
  process.exit(2);
}

const loi = [];
const xet = (dat, cau) => {
  console.log(`${dat ? "đạt" : "ĐỎ "} ${cau}`);
  if (!dat) loi.push(cau);
};
const goc = mkdtempSync(path.join(os.tmpdir(), "ht82-e9-"));
let so = 0;
/** Cây tạm từ commit `ban`; `sua` = [[tệp, cũ, mới]…], chuỗi cũ phải có đúng một lần; `test` = commit lấy tệp test. */
function cay(ban, { sua = [], test = ban } = {}) {
  const d = path.join(goc, `c${++so}`);
  mkdirSync(d);
  execFileSync("tar", ["-xf", "-", "-C", d], { input: git("archive", ban, "scripts", "pipeline", "db/migrations", "app/package.json") });
  writeFileSync(path.join(d, TEP), git("show", `${test}:${TEP}`));
  symlinkSync(path.join(ROOT, "pipeline/node_modules"), path.join(d, "pipeline/node_modules"));
  if (existsSync(path.join(ROOT, "app/node_modules"))) symlinkSync(path.join(ROOT, "app/node_modules"), path.join(d, "app/node_modules"));
  for (const [f, cu, moi] of sua) {
    const s = readFileSync(path.join(d, f), "utf8");
    if (s.split(cu).length !== 2) throw new Error(`lỗi cấy không áp được: ${f}: ${cu}`);
    writeFileSync(path.join(d, f), s.replace(cu, () => moi));
  }
  return d;
}

/** launchctl của «máy»: thư mục đứng đầu PATH của tiến trình test; null = launchd thật. */
const may = (ten, than) => {
  const d = path.join(goc, `may-${ten}`);
  mkdirSync(d);
  writeFileSync(path.join(d, "launchctl"), `#!/bin/sh\n${than}\n`);
  chmodSync(path.join(d, "launchctl"), 0o755);
  return d;
};
const dong = (nhan) => `printf -- '-\\t0\\tcom.oneinvest.${nhan}\\n'`;
const IN = "printf '\\tstate = not running\\n\\truns = 14\\n\\tlast exit code = 0\\n'";
const MAY = {
  "đã nạp nhãn": may("nap", `case "$1" in list) ${dong("cloud-sync")}; ${dong("so-luot-chay")};; print) ${IN};; esac`),
  "không nạp nhãn": may("vang", `case "$1" in list) ${dong("cloud-sync")};; print) ${IN};; esac`),
  "không có launchctl": may("loi", "exit 127"),
};

/** "xanh", "đỏ: <dòng khẳng định>" hay "không chạy". */
const chay = (d, thuMucMay, mau = `^${CA}`) =>
  new Promise((xong) => {
    const env = { ...process.env, ...(thuMucMay ? { PATH: `${thuMucMay}:${process.env.PATH}` } : {}) };
    delete env.NODE_TEST_CONTEXT;
    execFile(process.execPath, ["--test", "--test-reporter=tap", "--test-name-pattern", mau, TEP], { cwd: d, env, encoding: "utf8", maxBuffer: 1 << 28 }, (_, ra) => {
      const so = (k) => Number(ra.match(new RegExp(`^# ${k} (\\d+)$`, "m"))?.[1] ?? 0);
      if (so("pass") > 0 && so("fail") === 0) return xong({ kq: "xanh", n: so("pass") });
      if (so("fail") > 0 && /ERR_ASSERTION/.test(ra)) return xong({ kq: "đỏ", n: so("fail"), ra });
      xong({ kq: "không chạy", n: 0, ra });
    });
  });

try {
  const moi = cay("HEAD");
  const testCu = cay("HEAD", { test: CU });
  const maCu = cay(CU);
  const cam = cay("HEAD", { sua: [["scripts/lib/canh-bao/dieu-kien.mjs", "JOB FAIL mới của job «${job}»", "JOB FAIL mới"]] });
  const them = cay("HEAD", { sua: [["scripts/lib/canh-bao/xet-job.mjs", "  const ds = goiLenh.lietKe();\n", '  const ds = goiLenh.lietKe();\n  warn.push("WARN canh-bao: so-luot-chay dòng thừa");\n']] });
  const lot = cay("HEAD", { sua: [[TEP, "PATH: `${bin}:${process.env.PATH}`", "PATH: process.env.PATH"]] });
  const viec = [
    ...Object.entries(MAY).map(([ten, m]) => [`(1) test mới, máy ${ten}`, moi, m, "xanh"]),
    ["(1) test mới, launchd thật của máy này", moi, null, "xanh"],
    ...Object.entries(MAY).map(([ten, m]) => [`(2) test cũ trên mã mới, máy ${ten}`, testCu, m, "đỏ"]),
    ["(2) test cũ trên mã cũ, máy đã nạp nhãn", maCu, MAY["đã nạp nhãn"], "đỏ"],
    ["(2) test cũ trên mã cũ, máy không nạp nhãn", maCu, MAY["không nạp nhãn"], "xanh"],
    ["(3) bộ cảnh báo không nêu tên job hỏng", cam, MAY["đã nạp nhãn"], "đỏ"],
    ["(3) bộ cảnh báo in thêm một dòng mang tên job", them, MAY["đã nạp nhãn"], "đỏ"],
    ["(3) ca đọc launchctl của máy thay cho launchctl giả", lot, MAY["đã nạp nhãn"], "đỏ"],
  ];
  const kq = [];
  for (let i = 0; i < viec.length; i += 4) kq.push(...(await Promise.all(viec.slice(i, i + 4).map(([, d, m]) => chay(d, m)))));
  viec.forEach(([ten, , , mong], i) => {
    xet(kq[i].kq === mong && kq[i].n === 1, `${ten}: ${kq[i].kq}`);
    if (kq[i].kq === "không chạy") console.log(kq[i].ra.split("\n").slice(-25).join("\n"));
  });
  const tron = await chay(moi, null, "^SLC-AC-6 ");
  const n = (readFileSync(path.join(ROOT, TEP), "utf8").match(/^test\("SLC-AC-6 /gm) ?? []).length;
  xet(tron.kq === "xanh" && n > 0 && tron.n === n, `(1) mọi ca SLC-AC-6: ${tron.n} trên ${n} ca, ${tron.kq}`);
} finally {
  rmSync(goc, { recursive: true, force: true });
}
console.log(loi.length ? `KHÔNG ĐẠT: ${loi.length} mục đỏ` : "ĐẠT");
process.exit(loi.length ? 1 : 0);
