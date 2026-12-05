#!/usr/bin/env node
// khong-doi.mjs — NG1 E7 (AC-7): nhánh không đổi câu đọc của app, migration 148, tờ catchup cloud của VT1, và các dòng sync-cloud
// nhắc offer_registry_link / registry_buildings giống hệt origin/main. --thu-pha: giả thêm một dòng diff offers-public.ts → phải đỏ.
// Không chạm DB.
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const CAM = [
  [/^app\/src\/lib\/offers-public\.ts$/, "app/src/lib/offers-public.ts"],
  [/^app\/src\/components\/listing\//, "app/src/components/listing/*"],
  [/^db\/migrations\/148_/, "db/migrations/148_*"],
  [/^docs\/ops\/cloud-schema-catchup-.*-gan-tin\.sql$/, "docs/ops/cloud-schema-catchup-*-gan-tin.sql"],
];
const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 64 << 20 });

export function loiTep(tep) {
  return tep.flatMap((t) => CAM.filter(([re]) => re.test(t)).map(([, ten]) => `đổi tệp cấm ${t} (vùng ${ten})`));
}
export const dongNhac = (src) => src.split("\n").filter((d) => /offer_registry_link|registry_buildings/.test(d));

function main() {
  const thuPha = process.argv.includes("--thu-pha");
  const tep = git("diff", "--name-only", "origin/main...HEAD").split("\n").filter(Boolean);
  if (thuPha) tep.push("app/src/lib/offers-public.ts");
  const loi = loiTep(tep);
  const cu = dongNhac(git("show", "origin/main:pipeline/sync-cloud.mjs"));
  const moi = dongNhac(git("show", "HEAD:pipeline/sync-cloud.mjs"));
  if (JSON.stringify(cu) !== JSON.stringify(moi)) loi.push(`pipeline/sync-cloud.mjs: dòng nhắc offer_registry_link/registry_buildings khác origin/main (${cu.length} → ${moi.length} dòng)`);
  console.log(`khong-doi: ${tep.length} tệp đổi so origin/main; sync-cloud ${moi.length} dòng nhắc hai tên${thuPha ? " (--thu-pha)" : ""}`);
  for (const l of loi) console.log(`FAIL ${l}`);
  if (!loi.length) console.log("ok   không đổi câu đọc app, 148, catchup cloud, sync-cloud");
  process.exit(loi.length ? 1 : 0);
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
