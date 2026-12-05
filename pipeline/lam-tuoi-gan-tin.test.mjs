// lam-tuoi-gan-tin.test.mjs — NG1 noi-gan-doc-theo-mot-tin AC-4: bước làm tươi đứng trước sync-cloud trong cloud-sync.sh, «bỏ qua» khi
// chưa áp migration, in them/sua/xoa khi có hàm, hỏng không chặn sync-cloud, tuổi bảng đọc được (đỏ khi > 30′).
// Chạy: bash db/db-thu.sh oneinvest_suite_ng1l --chay node --test --test-concurrency=1 pipeline/lam-tuoi-gan-tin.test.mjs
import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

import pg from "pg";

import { apGanTin } from "./lib/gan-tin-tinh-san.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) throw new Error("lam-tuoi-gan-tin.test: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*");
const BUOC = fileURLToPath(new URL("./lam-tuoi-gan-tin.mjs", import.meta.url));
const CLOUD_SYNC = fileURLToPath(new URL("../scripts/cloud-sync.sh", import.meta.url));
const TAM = mkdtempSync(join(tmpdir(), "ng1-lam-tuoi-"));

const chay = (args, env = {}) => spawnSync(process.execPath, [BUOC, ...args], { encoding: "utf8", env: { ...process.env, ...env } });

/** Lỗi thứ tự trong văn bản cloud-sync.sh (rỗng = đạt). */
function loiThuTu(sh) {
  const dong = sh.split("\n");
  const lt = dong.findIndex((d) => /^job_run cloud-sync lam-tuoi-gan-tin\b/.test(d));
  const sc = dong.findIndex((d) => /^job_run cloud-sync sync-cloud\b/.test(d));
  if (lt < 0) return ["thiếu bước lam-tuoi-gan-tin"];
  if (sc < 0) return ["thiếu bước sync-cloud"];
  return lt < sc ? [] : ["làm tươi sau sync-cloud"];
}

let c;
before(async () => { c = new pg.Client({ connectionString: DB_URL }); await c.connect(); });
after(async () => { await c?.end(); });

test("NG1-AC-4 cloud-sync.sh làm tươi trước sync-cloud", () => {
  const sh = readFileSync(CLOUD_SYNC, "utf8");
  assert.deepEqual(loiThuTu(sh), []);
  const dao = sh.split("\n");
  const i = dao.findIndex((d) => /^job_run cloud-sync lam-tuoi-gan-tin\b/.test(d));
  const j = dao.findIndex((d) => /^job_run cloud-sync sync-cloud\b/.test(d));
  [dao[i], dao[j]] = [dao[j], dao[i]];
  assert.deepEqual(loiThuTu(dao.join("\n")), ["làm tươi sau sync-cloud"], "đảo hai dòng mà ca không nêu");
});

test("NG1-AC-4 DB chưa có hàm thì bỏ qua, thoát 0", () => {
  // DB bảo trì `postgres` cùng máy chủ không bao giờ có hàm làm tươi — đứng thay DB «chưa áp migration», chỉ đọc.
  const r = chay([], { DATABASE_URL: DB_URL.replace(/\/[^/]+$/, "/postgres") });
  assert.equal(r.status, 0, r.stderr);
  const dong = r.stdout.trim().split("\n");
  assert.equal(dong.length, 1, `phải đúng một dòng: ${r.stdout}`);
  assert.match(dong[0], /bỏ qua/);
});

test("NG1-AC-4 có hàm thì in them/sua/xoa, thoát 0", async () => {
  await apGanTin(c);
  const r = chay([]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^lam-tuoi-gan-tin: them \d+ · sua \d+ · xoa \d+ · [\d.]+ s$/m);
  const { rows } = await c.query("SELECT * FROM lam_tuoi_offer_registry_link()");
  assert.deepEqual(Object.keys(rows[0]), ["them", "sua", "xoa"], "gọi thẳng hàm phải trả ba cột");
});

test("NG1-AC-4 DATABASE_URL hỏng thì thoát khác 0", () => {
  const r = chay([], { DATABASE_URL: "postgres://oneinvest:oneinvest@127.0.0.1:1/oneinvest_suite_hong" });
  assert.notEqual(r.status, 0, "kết nối hỏng mà bước thoát 0");
});

test("NG1-AC-4 bước làm tươi hỏng thì sync-cloud vẫn chạy", () => {
  const thuTu = join(TAM, "thu-tu.txt");
  const gia = join(TAM, "job-step-gia.sh");
  writeFileSync(thuTu, "");
  writeFileSync(gia, `JOB_RC=\${JOB_RC:-0}
job_run() {
  echo "$2" >> "$NG1_THU_TU"
  local rc=0; [ "$2" = lam-tuoi-gan-tin ] && rc=1
  if [ "$rc" -ne 0 ] && [ "$JOB_RC" -eq 0 ]; then JOB_RC=$rc; fi
  return 0
}
`);
  // Chạy bản chép trong cây tạm: ROOT suy từ chỗ tệp, nên dấu bước phụ của HT10 (pipeline/logs/cloud-sync-phu.last) ghi vào cây tạm,
  // không chạm cây thật; cây tạm không có dấu nên lượt chạy đủ bước.
  mkdirSync(join(TAM, "scripts"), { recursive: true });
  const banChep = join(TAM, "scripts/cloud-sync.sh");
  copyFileSync(CLOUD_SYNC, banChep);
  const r = spawnSync("bash", [banChep], { encoding: "utf8", env: { ...process.env, JOB_STEP_SH: gia, NG1_THU_TU: thuTu } });
  const buoc = readFileSync(thuTu, "utf8").trim().split("\n");
  assert.ok(buoc.indexOf("lam-tuoi-gan-tin") >= 0 && buoc.indexOf("sync-cloud") > buoc.indexOf("lam-tuoi-gan-tin"),
    `thứ tự bước: ${buoc.join(" → ")}`);
  assert.ok(buoc.includes("push-ops-facts"), "các bước sau vẫn chạy");
  assert.equal(r.status, 1, "mã thoát là mã hỏng đầu tiên (bước làm tươi)");
});

test("NG1-AC-4 tuổi bảng đọc được, đỏ khi quá 30 phút", async () => {
  await apGanTin(c);
  await c.query("SELECT * FROM lam_tuoi_offer_registry_link()");
  const r = chay(["--tuoi"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /tuổi [\d.]+ phút/);
  const cu = new Date(Date.now() - 31 * 60000).toISOString().replace(/\.\d+Z$/, "Z");
  await c.query(`COMMENT ON TABLE offer_registry_link IS 'nguồn v_offer_registry_link; làm tươi ${cu}'`);
  try {
    const r2 = chay(["--tuoi"]);
    assert.equal(r2.status, 1, `cấy giờ cũ 31′ mà --tuoi không đỏ: ${r2.stdout}`);
  } finally {
    await c.query("SELECT * FROM lam_tuoi_offer_registry_link()");
  }
});
