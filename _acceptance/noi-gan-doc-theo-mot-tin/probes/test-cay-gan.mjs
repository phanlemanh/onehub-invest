#!/usr/bin/env node
// test-cay-gan.mjs — NG1 E13 (AC-10): test cấy nguồn gắn rồi đọc lại phải làm tươi bảng tính sẵn trước khi đọc, và chạy xanh trên DB
// lượt có migration mới. Danh sách rút bằng luật grep của AC-10 trên cây lúc chạy (không danh sách viết tay).
// Chạy: bash db/db-thu.sh oneinvest_suite_ng1g --chay node _acceptance/noi-gan-doc-theo-mot-tin/probes/test-cay-gan.mjs
// --thu-pha: soát bản chép một tệp đã gỡ lời gọi làm tươi (không chạy DB) → phải nêu tên tệp, thoát 1.
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const GOC = fileURLToPath(new URL("../../../", import.meta.url));
const NGUON = /INSERT INTO (field_assertions|buildings|asset_nodes|units|stacks|registry_aliases)\b/;
const DOC = /getPublicOffer|offer_registry_link|listing\/\[id\]/;
const LAM_TUOI = /lam_tuoi_offer_registry_link|lamTuoiNeuCo|apGanTin/;
const PHAM_VI = ["app/tests/*.test.tsx", "pipeline/*.test.mjs", "pipeline/**/*.test.mjs", "pipeline/**/*.itest.mjs"];

export function rutDanhSach() {
  const tep = execFileSync("git", ["ls-files", "--", ...PHAM_VI], { cwd: GOC, encoding: "utf8" }).split("\n").filter(Boolean);
  return tep.filter((t) => { const s = readFileSync(GOC + t, "utf8"); return NGUON.test(s) && DOC.test(s); }).sort();
}
export const thieuLamTuoi = (tep, docTep) => tep.filter((t) => !LAM_TUOI.test(docTep(t)));

async function main() {
  const thuPha = process.argv.includes("--thu-pha");
  const ds = rutDanhSach();
  console.log(`test-cay-gan: ${ds.length} tệp trong diện AC-10`);
  for (const t of ds) console.log(`  ${t}`);
  if (thuPha) {
    const nan = ds.find((t) => t.startsWith("app/")) ?? ds[0];
    const doc = (t) => { const s = readFileSync(GOC + t, "utf8"); return t === nan ? s.replace(new RegExp(LAM_TUOI.source, "g"), "/*gỡ*/") : s; };
    const thieu = thieuLamTuoi(ds, doc);
    for (const t of thieu) console.log(`FAIL ${t}: không gọi làm tươi bảng gắn trước khi đọc (--thu-pha)`);
    process.exit(thieu.length ? 1 : 0);
  }
  const thieu = thieuLamTuoi(ds, (t) => readFileSync(GOC + t, "utf8"));
  for (const t of thieu) console.log(`FAIL ${t}: không gọi làm tươi bảng gắn trước khi đọc`);
  if (thieu.length) process.exit(1);

  const url = process.env.DATABASE_URL ?? "";
  const pg = createRequire(GOC + "pipeline/package.json")("pg");
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  const { rows: [{ db }] } = await c.query("SELECT current_database() AS db");
  console.log(`test-cay-gan: DB đích ${db}`);
  if (!/^oneinvest_suite_[a-z0-9_]+$/.test(db)) { console.log(`FAIL DB đích ${db} không phải DB lượt`); await c.end(); process.exit(1); }
  const { apGanTin } = await import(pathToFileURL(GOC + "pipeline/lib/gan-tin-tinh-san.mjs").href);
  await apGanTin(c);
  await c.end();

  // Test đọc DB qua localDbUrl() bỏ qua DATABASE_URL (ghi nhớ 03/12): đặt cả TEST_DATABASE_URL_ADMIN về DB lượt.
  const env = { ...process.env, DATABASE_URL: url, TEST_DATABASE_URL_ADMIN: url };
  let hong = 0;
  for (const t of ds) {
    const app = t.startsWith("app/");
    const r = spawnSync(process.execPath, app ? ["--import", "tsx", "--test", t.slice(4)] : ["--test", "--test-concurrency=1", t],
      { cwd: app ? GOC + "app" : GOC, env, encoding: "utf8", maxBuffer: 64 << 20 });
    const tom = (r.stdout + r.stderr).split("\n").filter((d) => /^ℹ (pass|fail|skipped) /.test(d)).join(" · ");
    console.log(`${r.status === 0 ? "ok  " : "FAIL"} ${t} (mã ${r.status}) ${tom}`);
    if (r.status !== 0) { hong += 1; console.log((r.stdout + r.stderr).split("\n").filter((d) => /✖|Error|lỗi/.test(d)).slice(0, 8).join("\n")); }
  }
  process.exit(hong ? 1 : 0);
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main().catch((e) => { console.error(e); process.exit(1); });
