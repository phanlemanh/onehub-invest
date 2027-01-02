#!/usr/bin/env node
// dot-bien-e2e.mjs — E10 (AC-7) của HT99: phép 9 phải đỏ khi bản test hôm nay thôi cách ly tiến trình thật, và khi đối chứng «bản cũ phải đỏ»
// bị làm cho xanh. Hai bản chép của kho, chạy lần lượt vì mỗi lượt đều dựng một tiến trình giả cùng tên lượt nạp ngày.
import { existsSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { moCum } from "./lib/db-luot.mjs";
import { chay, cuoi, khoTam, ROOT } from "./lib/kho-tam.mjs";

const P9 = "_acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/e2e-khi-quet-du-song.mjs", TEST = "pipeline/scripts/thu-duoi-chon-nap-e2e.test.mjs";
const CA = [
  ["bỏ pgrep giả khỏi bản test hôm nay", TEST, "return `${shim}:${process.env.PATH ?? \"\"}`;", "return process.env.PATH ?? \"\";", "BAN CAY DO"],
  ["đặt pgrep giả cho cả nhánh phải đỏ", P9, "const cu = spawnSync(process.execPath, [\"--test\", banCu], { encoding: \"utf8\", env: process.env,",
    "const s2 = join(T, \"shim2\"); mkdirSync(s2); writeFileSync(join(s2, \"pgrep\"), \"#!/bin/sh\\nexit 1\\n\", { mode: 0o755 });\n  const cu = spawnSync(process.execPath, [\"--test\", banCu], { encoding: \"utf8\", env: { ...process.env, PATH: `${s2}:${process.env.PATH}` },", "BAN CU KHONG DO"],
];
const cum = await moCum(), kho = khoTam("ht99-e2e-");
let hong = 0;
try {
  for (const [i, [ten, tep, tim, thay, muon]] of CA.entries()) {
    const d = join(kho.goc, `ca-${i}`), url = await cum.taoDb();
    kho.git("worktree", "add", "--quiet", "--detach", d, "HEAD");
    if (!existsSync(join(d, "pipeline/node_modules"))) symlinkSync(join(ROOT, "pipeline/node_modules"), join(d, "pipeline/node_modules"));
    const s = readFileSync(join(d, tep), "utf8");
    if (s.split(tim).length !== 2) throw new Error(`KHONG TIM THAY CHO PHA: ${ten}`);
    writeFileSync(join(d, tep), s.replace(tim, () => thay));
    const r = await chay("node", [P9], { cwd: d, env: { DATABASE_URL: url, TEST_DATABASE_URL_ADMIN: url } });
    const dung = r.ma === 1 && r.out.includes(muon) && /E2E-CACH-LY DO \(1\)/.test(r.out);
    if (!dung) hong++;
    console.log(`${dung ? "đạt" : "HỎNG"} ${ten} · thoát ${r.ma} · ${r.out.includes(muon) ? "in" : "THIẾU"} «${muon}»`);
    if (!dung) console.log(cuoi(r.out, 1500));
  }
} catch (e) { hong++; console.log(`PROBE HONG: ${e.message}`); }
finally { await cum.dong(); kho.xoa(); }
console.log(hong ? `DOT BIEN E2E HONG (${hong})` : "DOT BIEN E2E OK");
process.exit(hong ? 1 : 0);
