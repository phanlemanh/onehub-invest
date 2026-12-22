#!/usr/bin/env node
// chup-launchctl.mjs — VH5 (don-bao-dong-gia) Task 1: chụp kết cục launchd của mọi nhãn com.oneinvest.* trên máy thu làm fixture.
// Chỉ gọi `launchctl list` và `launchctl print`. Mỗi nhãn chỉ giữ các dòng cấp một (đúng một tab) state, runs, last exit code,
// last exit reason, last terminating signal — phần còn lại của đầu ra (có biến môi trường) bị bỏ ngay, không lưu, không in.
// Khoá của tệp ra là băm sha256 của nhãn đầy đủ: kho công khai không chép nhãn nào (ba nhãn mang tên nguồn thật).
//
//   node _acceptance/don-bao-dong-gia/do/chup-launchctl.mjs [--ra <thư mục>]   (mặc định ../fixtures)
//   → launchctl-2112.json = { [băm nhãn]: "<các dòng giữ lại>" } · nhan-23.json = [băm nhãn, …] (sắp xếp)
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const i = process.argv.indexOf("--ra");
const RA = i > 0 ? process.argv[i + 1] : path.join(DIR, "..", "fixtures");
export const DONG_GIU = /^\t(state|runs|last exit code|last exit reason|last terminating signal) = .*$/;
const bam = (s) => createHash("sha256").update(s).digest("hex");

const ds = spawnSync("launchctl", ["list"], { encoding: "utf8", timeout: 5000 });
if (ds.status !== 0) {
  console.error("chup-launchctl: launchctl list thất bại");
  process.exit(1);
}
const nhan = ds.stdout.split("\n").map((l) => l.split("\t")[2]).filter((x) => x && x.startsWith("com.oneinvest.")).sort();
if (!nhan.length) {
  console.error("chup-launchctl: không có nhãn com.oneinvest.* trên máy này");
  process.exit(2);
}
const ra = {};
const uid = process.getuid();
for (const n of nhan) {
  const r = spawnSync("launchctl", ["print", `gui/${uid}/${n}`], { encoding: "utf8", timeout: 5000 });
  if (r.status !== 0) {
    console.error(`chup-launchctl: launchctl print lỗi ở một nhãn (băm ${bam(n).slice(0, 12)})`);
    process.exit(1);
  }
  ra[bam(n)] = r.stdout.split("\n").filter((l) => DONG_GIU.test(l)).join("\n");
}
mkdirSync(RA, { recursive: true });
writeFileSync(path.join(RA, "launchctl-2112.json"), `${JSON.stringify(ra, null, 1)}\n`);
writeFileSync(path.join(RA, "nhan-23.json"), `${JSON.stringify(Object.keys(ra).sort(), null, 1)}\n`);
// Đọc lại: không dòng nào ngoài năm khuôn.
const lai = Object.values(ra).flatMap((s) => s.split("\n")).filter((l) => l && !DONG_GIU.test(l));
console.log(`chup-launchctl: ${nhan.length} nhãn · dòng lạ khuôn ${lai.length}`);
process.exit(lai.length ? 1 : 0);
