// noi.test.mjs — ZC33: script lịch S05 thật gọi bộ thu S05 thật, trong một cây giả. DB tạm trên cụm dùng một lần, nhà cung cấp giả nghe ở
// cổng riêng, HOME giả. Bộ nạp và ba bước chế biến là bản rỗng. Không gọi nguồn, không đụng :5433, snapshot hay state thật.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const KHO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const pg = createRequire(path.join(KHO, "pipeline/package.json"))("pg");
const GOC = process.env.TEST_DATABASE_URL_ADMIN;
if (!GOC) throw new Error("noi.test: chỉ chạy qua db/db-thu.sh --chay-trong (thiếu TEST_DATABASE_URL_ADMIN)");
const TEN = `zc33_noi_${process.pid}_${Date.now()}`;
const DB = Object.assign(new URL(GOC), { pathname: `/${TEN}` }).toString();
const THU = readFileSync(path.join(KHO, "pipeline/apify-facebook-collector.mjs"), "utf8");

const chayDb = async (url, ...cau) => {
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    for (const s of cau) await c.query(s);
  } finally {
    await c.end();
  }
};
before(async () => {
  await chayDb(GOC, `CREATE DATABASE ${TEN}`);
  await chayDb(DB,
    "CREATE TABLE source_registry (code text PRIMARY KEY, status text NOT NULL, reason text, resume_when timestamptz)",
    "CREATE TABLE source_groups (id serial PRIMARY KEY, source_code text NOT NULL, group_key text NOT NULL, status text NOT NULL, params jsonb NOT NULL DEFAULT '{}')",
    "INSERT INTO source_registry (code, status) VALUES ('S05', 'paused')",
    "INSERT INTO source_groups (source_code, group_key, status) VALUES ('S05', 'nhom-thu', 'active')");
});
after(() => chayDb(GOC, `DROP DATABASE IF EXISTS ${TEN} WITH (FORCE)`));

/** Một lượt lịch với bộ thu `thu`, nguồn S05 ở trạng thái `trangThai`, khoá nạp chung do một tiến trình sống giữ. */
async function luot(trangThai, thu = THU) {
  await chayDb(DB, `UPDATE source_registry SET status = '${trangThai}' WHERE code = 'S05'`);
  const d = mkdtempSync(path.join(os.tmpdir(), "zc33-noi-"));
  const loiGoi = [];
  const srv = http.createServer((q, r) => {
    loiGoi.push(q.url);
    r.end(JSON.stringify({ data: { id: "r1", status: "SUCCEEDED", defaultDatasetId: "d1" } }));
  });
  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
  const goc = `http://127.0.0.1:${srv.address().port}`;
  const giu = spawn(process.execPath, ["-e", "setInterval(()=>{},1000)"], { stdio: "ignore" });
  try {
    for (const t of ["scripts/lib", "pipeline/logs/apify-daily.state.lock", "collector/snapshots/hanoi", "nha/.oneinvest", "nha/.openclaw/credentials", "nha/.local/node-v24.21.0/bin"]) mkdirSync(path.join(d, t), { recursive: true });
    for (const t of ["scripts/apify-facebook-daily.sh", "scripts/lib/job-step.sh"]) copyFileSync(path.join(KHO, t), path.join(d, t));
    for (const t of ["lib", "node_modules"]) symlinkSync(path.join(KHO, "pipeline", t), path.join(d, "pipeline", t));
    writeFileSync(path.join(d, "pipeline/apify-facebook-collector.mjs"), thu);
    for (const t of ["import-airbnb", "transform-fb", "refresh-bait-gap", "xep-hang-gia"]) writeFileSync(path.join(d, `pipeline/${t}.mjs`), "");
    writeFileSync(path.join(d, "nha/.oneinvest/cloud.env"), "APIFY_TOKEN=gia\nAPIFY_ACTOR_ID=gia\n");
    writeFileSync(path.join(d, "nha/.openclaw/credentials/oneinvest-agent.key"), "gia");
    writeFileSync(path.join(d, "nha/.local/node-v24.21.0/bin/sleep"), "#!/bin/sh\nexit 0\n", { mode: 0o755 });
    const khoa = path.join(d, "pipeline/logs/apify-daily.state.lock");
    writeFileSync(path.join(khoa, "pid"), `${giu.pid}\n`);
    writeFileSync(path.join(khoa, "luc"), `${Math.floor(Date.now() / 1000)}\n`);
    const kq = await new Promise((xong) => {
      const p = spawn("bash", [path.join(d, "scripts/apify-facebook-daily.sh")], {
        env: { PATH: process.env.PATH, HOME: path.join(d, "nha"), DATABASE_URL: DB, APIFY_API: `${goc}/apify`, COLLECTOR_URL: goc },
      });
      let ra = "";
      for (const l of [p.stdout, p.stderr]) l.on("data", (b) => (ra += b));
      const gio = setTimeout(() => p.kill("SIGKILL"), 60_000);
      p.on("close", (ma) => { clearTimeout(gio); xong({ ma, ra }); });
    });
    return { ...kq, loiGoi: loiGoi.length, khoaCon: existsSync(path.join(khoa, "pid")) && readFileSync(path.join(khoa, "pid"), "utf8").trim() === String(giu.pid) };
  } finally {
    giu.kill("SIGKILL");
    srv.close();
    rmSync(d, { recursive: true, force: true });
  }
}

const DONG = /^S05 tạm dừng theo vòng đời/m;
function kiemTamDung(kq) {
  if (kq.loiGoi !== 0) throw new Error(`ZC33-AC-4 lượt tạm dừng vẫn gọi nhà cung cấp (${kq.loiGoi} lần)`);
  assert.equal(kq.ma, 0, kq.ra);
  assert.match(kq.ra, DONG);
  assert.equal(kq.khoaCon, true);
}

test("ZC33-AC-1 nối thật: nguồn tạm dừng, khoá bận → thoát 0, không gọi nhà cung cấp, khoá còn nguyên", async () => {
  kiemTamDung(await luot("paused"));
});

test("ZC33-AC-4 đối chứng dương: nguồn mở thì cùng nhà cung cấp giả ấy nhận lời gọi", async () => {
  const kq = await luot("active");
  assert.ok(kq.loiGoi > 0, kq.ra);
  assert.doesNotMatch(kq.ra, DONG);
});

test("ZC33-AC-4 chiều đỏ: bộ thu bỏ bước xét tạm dừng thì phép kiểm đỏ đúng câu", async () => {
  const [a, b] = ["if (!kq.run) {", "GROUPS = await loadGroups(dbc);"];
  for (const t of [a, b]) assert.equal(THU.split(t).length, 2, `bản phá: không thấy đúng một chỗ «${t}»`);
  const pha = THU.replace(a, "if (false) {").replace(b, 'GROUPS = ["nhom-thu"];');
  await assert.rejects(async () => kiemTamDung(await luot("paused", pha)), /ZC33-AC-4 lượt tạm dừng vẫn gọi nhà cung cấp/);
});
