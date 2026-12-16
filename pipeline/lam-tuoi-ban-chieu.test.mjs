// lam-tuoi-ban-chieu.test.mjs — DN8 sửa đồng bộ danh bạ (danh-ba-len-cloud-sua-dong-bo) AC-4: làm tươi bản chiếu theo tuổi trong
// tác vụ cloud-sync.
// Chạy: bash db/db-thu.sh oneinvest_suite_dn4l --chay node --test --test-concurrency=1 pipeline/lam-tuoi-ban-chieu.test.mjs
// Ca DB chạy trên DB của riêng lượt (chép máy thu) + 175 qua apDanhBaCloud; ca «chưa áp 175» dùng search_path chỉ gồm một lược đồ rỗng
// nên không phụ thuộc bản chép đã áp 175 hay chưa. Ca tác vụ chép NGUYÊN scripts/cloud-sync.sh + scripts/lib/job-step.sh vào cây tạm,
// `node` giả ghi nhãn bước (khuôn scripts/cloud-sync-nhip.test.mjs), không chạm DB. Thông điệp ghim «DN8-AC-4 …».
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";
import pg from "pg";

import { lamTuoiNeuCu } from "./lam-tuoi-ban-chieu.mjs";
import { apDanhBaCloud } from "./lib/ap-danh-ba-cloud.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CLI = path.join(REPO, "pipeline/lam-tuoi-ban-chieu.mjs");
const TEP = "scripts/cloud-sync.sh";
const DB = process.env.DATABASE_URL ?? "";
const coDb = { skip: /\/oneinvest_suite_[a-z0-9_]+$/.test(DB.split("?")[0]) ? false : "thiếu DATABASE_URL oneinvest_suite_* — chạy qua db/db-thu.sh --chay" };
const KHOA = randomBytes(24).toString("hex");
const SCRATCH = mkdtempSync(path.join(realpathSync(tmpdir()), "lam-tuoi-ban-chieu-"));
const im = () => {};

let c;
before(async () => {
  if (coDb.skip) return;
  await apDanhBaCloud(DB, { khoa: KHOA });
  c = new pg.Client({ connectionString: DB });
  await c.connect();
  await c.query("SELECT set_config('onehub.danh_ba_khoa', $1, false)", [KHOA]);
});
after(async () => {
  await c?.end();
  rmSync(SCRATCH, { recursive: true, force: true });
});
const lamLuc = async () => (await c.query("SELECT lam_luc FROM danh_ba_chieu_phien")).rows[0].lam_luc.getTime();
const voiOption = (url, opt) => {
  const u = new URL(url);
  u.searchParams.set("options", `${u.searchParams.get("options") ? `${u.searchParams.get("options")} ` : ""}${opt}`);
  return u.toString();
};

test("DN8-AC-4/chua-175: máy thu chưa áp 175 → bỏ qua một dòng, CLI thoát 0", coDb, async () => {
  const schema = `dn8l${process.pid}`;
  await c.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE; CREATE SCHEMA ${schema}`);
  try {
    const r = spawnSync(process.execPath, [CLI, "--neu-cu", "72000"], {
      encoding: "utf8", env: { ...process.env, DATABASE_URL: voiOption(DB, `-c search_path=${schema}`) },
    });
    assert.equal(r.status, 0, `DN8-AC-4 chưa áp 175 mà CLI thoát ${r.status}: ${r.stderr}`);
    const dong = r.stdout.split("\n").filter(Boolean);
    assert.equal(dong.length, 1, `DN8-AC-4 chưa áp 175 phải in đúng một dòng: ${r.stdout}`);
    assert.match(dong[0], /bỏ qua — máy thu chưa áp db\/migrations\/175/);
  } finally {
    await c.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
  }
});

test("DN8-AC-4/con-non: vừa làm tươi, ngưỡng 72000 → còn non, lam_luc không đổi", coDb, async () => {
  await c.query("UPDATE danh_ba_chieu_phien SET lam_luc = now()");
  const truoc = await lamLuc();
  const dong = [];
  const kq = await lamTuoiNeuCu({ client: c, neuCuGiay: 72000, log: (s) => dong.push(s) });
  assert.equal(kq.ket, "con-non", `DN8-AC-4 vừa làm tươi mà kết cục ${kq.ket}`);
  assert.equal(await lamLuc(), truoc, "DN8-AC-4 còn non mà lam_luc đổi");
  assert.match(dong.join("\n"), /còn non/);
});

test("DN8-AC-4/da-cu: lam_luc lùi 21 giờ → làm tươi, in số dòng và số giây, lam_luc mới", coDb, async () => {
  await c.query("UPDATE danh_ba_chieu_phien SET lam_luc = now() - interval '21 hours'");
  const truoc = await lamLuc();
  const dong = [];
  const kq = await lamTuoiNeuCu({ client: c, neuCuGiay: 72000, log: (s) => dong.push(s) });
  assert.equal(kq.ket, "da-lam-tuoi", `DN8-AC-4 bản chiếu 21 giờ mà kết cục ${kq.ket}`);
  assert.ok((await lamLuc()) > truoc, "DN8-AC-4 đã làm tươi mà lam_luc không đổi");
  assert.match(dong.join("\n"), /xong [0-9.]+ s · .*registry_units [0-9]+/);
});

test("DN8-AC-4/dang-chay: lượt khác đang giữ khoá → bỏ qua, không lỗi", coDb, async () => {
  await c.query("UPDATE danh_ba_chieu_phien SET lam_luc = now() - interval '21 hours'");
  const giu = new pg.Client({ connectionString: DB });
  await giu.connect();
  try {
    await giu.query("SELECT pg_advisory_lock(hashtext('lam_tuoi_ban_chieu'))");
    const kq = await lamTuoiNeuCu({ client: c, neuCuGiay: 72000, log: im });
    assert.equal(kq.ket, "dang-chay", `DN8-AC-4 hai lượt chồng nhau mà kết cục ${kq.ket}`);
  } finally {
    await giu.end();
  }
});

test("DN8-AC-4/doi-so: thiếu hay sai --neu-cu → thoát 2, không chạm DB", () => {
  for (const a of [[], ["--neu-cu"], ["--neu-cu", "20h"], ["--neu-cu", "-1"]]) {
    const r = spawnSync(process.execPath, [CLI, ...a], { encoding: "utf8", env: { ...process.env, DATABASE_URL: "postgres://x@127.0.0.1:1/x" } });
    assert.equal(r.status, 2, `DN8-AC-4 đối số ${JSON.stringify(a)} thoát ${r.status}`);
  }
});

// ----------------------------------------------------------------------------- tác vụ cloud-sync (không DB) --
const NODE_SHIM = `#!/bin/bash
step=""
for a in "$@"; do case "$a" in *.mjs|*.js) [ -z "$step" ] && { step="$(basename "$a")"; step="\${step%.*}"; };; esac; done
[ -z "$step" ] && step=node
echo "$step" >> "$CALLS"
IFS=',' read -ra items <<< "\${FAIL_STEPS:-}"
for it in "\${items[@]}"; do name="\${it%%:*}"; c="\${it#*:}"; [ "$c" = "$it" ] && c=3; [ "$name" = "$step" ] && { echo "boom" >&2; exit "$c"; }; done
exit 0
`;
/** Cây tạm chứa bản chép nguyên tệp bọc (`sua` đột biến đúng một chỗ). */
function cay(ten, sua) {
  const root = mkdtempSync(path.join(SCRATCH, `${ten}-`));
  for (const rel of [TEP, "scripts/lib/job-step.sh"]) {
    mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    copyFileSync(path.join(REPO, rel), path.join(root, rel));
  }
  if (sua) {
    const f = path.join(root, TEP);
    const goc = readFileSync(f, "utf8");
    const moi = sua(goc);
    assert.notEqual(moi, goc, `đột biến «${ten}» không đổi gì — mỏ neo đã đổi?`);
    writeFileSync(f, moi);
  }
  mkdirSync(path.join(root, ".shim-bin"), { recursive: true });
  writeFileSync(path.join(root, ".shim-bin/node"), NODE_SHIM);
  chmodSync(path.join(root, ".shim-bin/node"), 0o755);
  mkdirSync(path.join(root, ".home"), { recursive: true });
  mkdirSync(path.join(root, "pipeline/logs"), { recursive: true });
  return root;
}
function chay(root, env = {}) {
  const calls = path.join(root, ".calls");
  writeFileSync(calls, "");
  const r = spawnSync("/bin/bash", [path.join(root, TEP)], {
    cwd: root, encoding: "utf8", env: { PATH: `${path.join(root, ".shim-bin")}:/usr/bin:/bin`, HOME: path.join(root, ".home"), CALLS: calls, ...env },
  });
  return { code: r.status, stderr: r.stderr, nhan: readFileSync(calls, "utf8").split("\n").filter(Boolean) };
}
const WARN = "JOB WARN [cloud-sync] bước lam-tuoi-ban-chieu mã 1";

test("DN8-AC-4/loi-khong-hong-ma: làm tươi hỏng → tác vụ thoát 0, một dòng JOB WARN", () => {
  const r = chay(cay("loi"), { FAIL_STEPS: "lam-tuoi-ban-chieu:1" });
  assert.equal(r.code, 0, `DN8-AC-4 làm tươi hỏng làm tác vụ thoát ${r.code}: ${r.stderr}`);
  assert.equal(r.stderr.split("\n").filter((l) => l === WARN).length, 1, `DN8-AC-4 thiếu dòng «${WARN}»: ${r.stderr}`);
  assert.ok(r.nhan.includes("push-ops-facts"), "DN8-AC-4 làm tươi hỏng mà bước sau không chạy");
});

test("DN8-AC-4/sync-hong-van-hong: sync-cloud hỏng → tác vụ thoát 1, bước làm tươi vẫn được gọi", () => {
  const r = chay(cay("sync-hong"), { FAIL_STEPS: "sync-cloud:1" });
  assert.equal(r.code, 1, `DN8-AC-4 sync hỏng mà tác vụ thoát ${r.code}`);
  assert.ok(r.nhan.includes("lam-tuoi-ban-chieu"), "DN8-AC-4 sync hỏng mà không gọi bước làm tươi");
});

test("DN8-AC-4/thu-tu-job: làm tươi đứng ngay sau job_run sync-cloud, mang ngưỡng mặc định 72000, ngoài job_run", () => {
  const dong = readFileSync(path.join(REPO, TEP), "utf8").split("\n");
  const iSync = dong.findIndex((l) => /^job_run cloud-sync sync-cloud node /.test(l));
  const iLam = dong.findIndex((l) => l.includes("lam-tuoi-ban-chieu.mjs"));
  assert.ok(iSync >= 0 && iLam > iSync, `DN8-AC-4 bước làm tươi phải đứng sau sync-cloud (dòng ${iLam + 1} so ${iSync + 1})`);
  assert.ok(dong[iLam].includes("${CLOUD_SYNC_CHIEU_TUOI_GIAY:-72000}"), "DN8-AC-4 thiếu ngưỡng ${CLOUD_SYNC_CHIEU_TUOI_GIAY:-72000}");
  assert.ok(!/job_run/.test(dong[iLam]), "DN8-AC-4 bước làm tươi không được qua job_run");
  const iThoat = dong.findIndex((l) => /^if \[ "\$phu" = 0 \]; then exit/.test(l));
  assert.ok(iThoat > iLam, "DN8-AC-4 bước làm tươi phải chạy cả ở lượt chỉ sync (trước lối thoát sớm của bước phụ)");
});

test("DN8-AC-4/do-job-run: bản chép gọi làm tươi qua job_run → làm tươi hỏng kéo tác vụ thoát 1 (chiều đỏ)", () => {
  const r = chay(cay("do-job-run", (s) => s.replace('node "$ROOT/pipeline/lam-tuoi-ban-chieu.mjs"',
    'job_run cloud-sync lam-tuoi-ban-chieu node "$ROOT/pipeline/lam-tuoi-ban-chieu.mjs"')), { FAIL_STEPS: "lam-tuoi-ban-chieu:1" });
  assert.equal(r.code, 1, `DN8-AC-4 chiều đỏ: qua job_run thì tác vụ phải thoát 1, nhận ${r.code}`);
});
