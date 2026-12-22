// HT27 E7 (AC-7) — lệnh thật check-freshness.mjs ở chế độ đầy đủ trên DB của RIÊNG lượt.
// Chạy: bash db/db-thu.sh oneinvest_suite_ht27 --chay node _acceptance/cloud-sync-hong-phai-bao/rang/cli-db.mjs
// Từ chối chạy khi DATABASE_URL không trỏ một DB oneinvest_suite_* (không bao giờ ghi lên DB chung).
// Probe tạo lược đồ ht27_trong với source_registry LIKE bảng gốc, 0 dòng (không nguồn nào đỏ), rồi chạy sáu lượt
// {hỏng, ổn, vắng} × {chữ, --json} với WEBHOOK_URL máy chủ giả tại máy; sao lưu và nhịp sống trỏ thư mục rỗng để không
// đổi mã thoát. Chiều đỏ: ca hỏng với CLOUD_SYNC_HONG_N=3 → thoát 0, 0 POST. Thoát 0 = đạt, 1 = đỏ, 2 = không chạy được.
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const LENH = path.join(GOC, "scripts/check-freshness.mjs");
const LUOC_DO = "ht27_trong";
const NOW = new Date("2026-12-20T12:00:00.000Z");
const phutTruoc = (p) => new Date(NOW.getTime() - p * 60_000);

const url = process.env.DATABASE_URL ?? "";
const tenDb = url.split("?")[0].split("/").pop();
if (!/^oneinvest_suite_[a-z0-9_]+$/.test(tenDb ?? "")) {
  console.error(`cli-db: DATABASE_URL phải trỏ DB của riêng lượt (oneinvest_suite_*), đang là «${tenDb || "(trống)"}» — chạy qua db/db-thu.sh --chay`);
  process.exit(2);
}

const require = createRequire(path.join(GOC, "app/package.json"));
const pg = require("pg");

const luot = (t, ma) => [
  `sync bắt đầu ${t.toISOString()}`,
  `JOB STEP [cloud-sync] bước sync-cloud mã ${ma} giây 12 nhanh 0`,
  ...(ma !== 0 ? [`JOB FAIL [cloud-sync] bước sync-cloud mã ${ma}`] : []),
  "JOB STEP [cloud-sync] bước push-ops-facts mã 0 giây 3 nhanh 0",
];

function chay(env, args) {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, [LENH, ...args], { env, stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    let err = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (err += d));
    const hen = setTimeout(() => p.kill("SIGKILL"), 60_000);
    p.on("close", (code) => {
      clearTimeout(hen);
      resolve({ code, stdout: out, stderr: err });
    });
  });
}

const tam = mkdtempSync(path.join(realpathSync(tmpdir()), "ht27-clidb-"));
const posts = [];
const sv = http.createServer((req, res) => {
  let b = "";
  req.on("data", (d) => (b += d));
  req.on("end", () => {
    posts.push(b);
    res.end("ok");
  });
});
const client = new pg.Client({ connectionString: url });
let loi = 0;
const ghi = (ok, dong) => {
  console.log(`${ok ? "ĐẠT" : "ĐỎ "} ${dong}`);
  if (!ok) loi++;
};

try {
  await client.connect();
  await client.query(`DROP SCHEMA IF EXISTS ${LUOC_DO} CASCADE`);
  await client.query(`CREATE SCHEMA ${LUOC_DO}`);
  await client.query(`CREATE TABLE ${LUOC_DO}.source_registry (LIKE public.source_registry INCLUDING ALL)`);
  await new Promise((r) => sv.listen(0, "127.0.0.1", r));

  const fHong = path.join(tam, "hong.log");
  const fOn = path.join(tam, "on.log");
  writeFileSync(fHong, [...luot(phutTruoc(40), 1), ...luot(phutTruoc(10), 137)].join("\n") + "\n");
  writeFileSync(fOn, [...luot(phutTruoc(40), 0), ...luot(phutTruoc(10), 1)].join("\n") + "\n");
  for (const d of ["sao-luu", "snapshots"]) mkdirSync(path.join(tam, d));
  const env = {
    PATH: process.env.PATH, HOME: process.env.HOME, LANG: "en_US.UTF-8", DATABASE_URL: url,
    WEBHOOK_URL: `http://127.0.0.1:${sv.address().port}/hook`,
    SAO_LUU_THU_MUC: path.join(tam, "sao-luu"), NHIP_SONG_THU_MUC: path.join(tam, "snapshots"),
  };
  const CA = [
    ["hong", fHong], ["on", fOn], ["vang", path.join(tam, "khong-co.log")],
  ];
  let dat = 0;
  for (const [tt, f] of CA)
    for (const json of [false, true]) {
      const ten = `${tt} × ${json ? "json" : "chữ"}`;
      const truoc = posts.length;
      const r = await chay({ ...env, CLOUD_SYNC_LOG: f }, ["--now", NOW.toISOString(), "--schema", LUOC_DO, ...(json ? ["--json"] : [])]);
      const mong = tt === "hong" ? 1 : 0;
      const dongs = [...r.stdout.split("\n"), ...r.stderr.split("\n")].filter((l) => l.includes("Đồng bộ cloud"));
      const vaoErr = tt === "hong" || json;
      const dungLuong = dongs.length === 1 && (vaoErr ? r.stderr : r.stdout).includes(dongs[0]);
      const soPost = posts.length - truoc;
      const postDung = soPost === mong && (mong === 0 || JSON.parse(posts.at(-1)).text.includes("⚠️ Đồng bộ cloud: hỏng"));
      let jsonDung = true;
      if (json) {
        try {
          const v = JSON.parse(r.stdout);
          jsonDung = Array.isArray(v) && v.length === 0;
        } catch {
          jsonDung = false;
        }
      }
      const ok = r.code === mong && dungLuong && postDung && jsonDung;
      ghi(ok, `${ten}: thoát ${r.code} (mong ${mong}) · ${dongs.length} dòng «Đồng bộ cloud» ở ${vaoErr ? "stderr" : "stdout"}: ${dungLuong} · POST ${soPost} (mong ${mong}) · json mảng rỗng: ${jsonDung}`);
      if (!ok) console.log(`    stdout: ${r.stdout.trim().slice(0, 400)}\n    stderr: ${r.stderr.trim().slice(0, 400)}`);
      if (ok) dat++;
    }
  console.log(`HT27-AC-7: ${dat}/6 lượt đạt`);

  const truoc = posts.length;
  const r = await chay({ ...env, CLOUD_SYNC_LOG: fHong, CLOUD_SYNC_HONG_N: "3" }, ["--now", NOW.toISOString(), "--schema", LUOC_DO]);
  ghi(r.code === 0 && posts.length === truoc, `chiều đỏ: ca hỏng với CLOUD_SYNC_HONG_N=3 → thoát ${r.code} (mong 0), POST ${posts.length - truoc} (mong 0)`);
} catch (e) {
  console.error(`cli-db: không chạy được — ${e?.message ?? e}`);
  process.exitCode = 2;
} finally {
  await client.query(`DROP SCHEMA IF EXISTS ${LUOC_DO} CASCADE`).catch(() => {});
  await client.end().catch(() => {});
  sv.close();
  rmSync(tam, { recursive: true, force: true });
}
if (process.exitCode !== 2) process.exitCode = loi === 0 ? 0 : 1;
