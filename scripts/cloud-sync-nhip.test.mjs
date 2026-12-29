// node --test scripts/cloud-sync-nhip.test.mjs
// HT10 cloud-sync-tang-dan-va-tran E9: scripts/cloud-sync.sh chạy sync-cloud mỗi lượt, bốn bước phụ (ha-bung-het-han,
// refresh-data-flow, push-ops-facts, khối bước đo) giữ nhịp 15′ bằng dấu pipeline/logs/cloud-sync-phu.last. Khuôn của
// scripts/cloud-sync-do.test.mjs: chép NGUYÊN tệp bọc thật + job-step.sh vào cây tạm; `node` giả ghi nhãn bước; `date` giả trả
// FAKE_NOW cho `date +%s` (ô biên 900 giây không chập chờn). Chiều đỏ: bản chép tệp bọc đột biến đúng một chỗ.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, test } from "node:test";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRATCH = mkdtempSync(path.join(realpathSync(tmpdir()), "cloud-sync-nhip-"));
after(() => rmSync(SCRATCH, { recursive: true, force: true }));

const TEP = "scripts/cloud-sync.sh";
const NOW = 1_800_000_000;
const DU = [
  "ha-bung-het-han", "sync-cloud", "lam-tuoi-ban-chieu", "lam-tuoi-so-du-an", "refresh-data-flow", "push-ops-facts",
  "trang-thai-chao", "bac-du-lieu --write", "do-danh-ba-sdt --write", "do-the-duyet --write",
  "mau-soat-cuon-chieu", "do-hang-ngay --write", "do-lam-giau --write",
];

const NODE_SHIM = `#!/bin/bash
step=""; flag=""
for a in "$@"; do case "$a" in *.mjs|*.js) [ -z "$step" ] && { step="$(basename "$a")"; step="\${step%.*}"; };; --write) flag=" --write";; esac; done
[ -z "$step" ] && step=node
echo "$step$flag" >> "$CALLS"
IFS=',' read -ra items <<< "\${FAIL_STEPS:-}"
for it in "\${items[@]}"; do name="\${it%%:*}"; c="\${it#*:}"; [ "$c" = "$it" ] && c=3; [ "$name" = "$step" ] && { echo "boom" >&2; exit "$c"; }; done
exit 0
`;
const DATE_SHIM = `#!/bin/bash
if [ "$#" -eq 1 ] && [ "$1" = "+%s" ]; then echo "$FAKE_NOW"; exit 0; fi
exec /bin/date "$@"
`;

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
  writeFileSync(path.join(root, ".shim-bin/date"), DATE_SHIM);
  chmodSync(path.join(root, ".shim-bin/node"), 0o755);
  chmodSync(path.join(root, ".shim-bin/date"), 0o755);
  mkdirSync(path.join(root, ".home"), { recursive: true });
  mkdirSync(path.join(root, "pipeline/logs"), { recursive: true });
  return root;
}
const dauPhu = (root) => path.join(root, "pipeline/logs/cloud-sync-phu.last");

function chay(root, { dau, env = {} } = {}) {
  if (dau !== undefined) writeFileSync(dauPhu(root), `${dau}\n`);
  const calls = path.join(root, `.calls-${Math.random().toString(36).slice(2)}`);
  writeFileSync(calls, "");
  const r = spawnSync("/bin/bash", [path.join(root, TEP)], {
    cwd: root, encoding: "utf8",
    env: { PATH: `${path.join(root, ".shim-bin")}:/usr/bin:/bin`, HOME: path.join(root, ".home"), CALLS: calls, FAKE_NOW: String(NOW), ...env },
  });
  return { code: r.status, stdout: r.stdout, stderr: r.stderr, nhan: readFileSync(calls, "utf8").split("\n").filter(Boolean) };
}

/** Phép kiểm một ô dấu; trả null khi đúng, chuỗi tên lỗi khi sai (dùng chung cho bản thật và bản đột biến). */
function kiemO(root, o) {
  const r = chay(root, { dau: o.dau });
  if (r.code !== 0) return `thoát ${r.code}: ${r.stderr}`;
  if (o.ky === "mot") {
    if (JSON.stringify(r.nhan) !== JSON.stringify(["sync-cloud", "lam-tuoi-ban-chieu", "lam-tuoi-so-du-an"])) return "dấu tươi mà vẫn chạy bước phụ";
    if (!/bước phụ: chạy lúc/.test(r.stdout)) return "thiếu dòng báo bỏ bước phụ";
    if (readFileSync(dauPhu(root), "utf8").trim() !== String(o.dau)) return "lượt chỉ sync mà ghi lại dấu";
  } else {
    if (JSON.stringify(r.nhan) !== JSON.stringify(DU)) return "dấu cũ/vắng/rác mà bỏ bước phụ";
    if (!existsSync(dauPhu(root)) || readFileSync(dauPhu(root), "utf8").trim() !== String(NOW)) return "chạy bước phụ mà không ghi dấu giờ lượt";
  }
  return null;
}

const O = [
  { ten: "vang", ky: "du" },
  { ten: "tuoi", dau: NOW - 60, ky: "mot" },
  { ten: "sat-bien", dau: NOW - 899, ky: "mot" },
  { ten: "cu-900", dau: NOW - 900, ky: "du" },
  { ten: "rac", dau: "abc", ky: "du" },
];

test("HT10-AC-9/nhip: ma trận dấu bước phụ — vắng · tươi · sát biên · cũ 900 · rác (kèm chiều đỏ)", () => {
  for (const o of O) assert.equal(kiemO(cay(`o-${o.ten}`), o), null, `ô ${o.ten}`);
  const le = cay("do-le", (s) => s.replace('-lt "${CLOUD_SYNC_PHU_TUOI_GIAY:-900}"', '-le "${CLOUD_SYNC_PHU_TUOI_GIAY:-900}"'));
  assert.equal(kiemO(le, O[3]), "dấu cũ/vắng/rác mà bỏ bước phụ", "đột biến biên -le phải đỏ ở ô cũ 900");
  const boDau = cay("do-bo-dau", (s) => s.replace("  phu=0\n", "  :\n"));
  assert.equal(kiemO(boDau, O[1]), "dấu tươi mà vẫn chạy bước phụ", "đột biến bỏ cờ phải đỏ ở ô tươi");
});

test("HT10-AC-9/nhip: hai lượt liền (nhịp 2′) — lượt đầu chạy đủ, lượt sau chỉ sync-cloud; CLOUD_SYNC_PHU_TUOI_GIAY đổi ngưỡng", () => {
  const root = cay("hai-luot");
  assert.deepEqual(chay(root).nhan, DU);
  assert.deepEqual(chay(root).nhan, ["sync-cloud", "lam-tuoi-ban-chieu", "lam-tuoi-so-du-an"]);
  assert.deepEqual(chay(root, { env: { CLOUD_SYNC_PHU_TUOI_GIAY: "0" } }).nhan, DU, "ngưỡng 0 → mọi lượt chạy đủ (nhịp 15′ như hôm nay)");
});

test("HT10-AC-9/nhip: bước hỏng → mã hỏng đầu tiên, bước sau vẫn chạy; dấu tươi + sync-cloud hỏng → chỉ sync-cloud, mã của nó", () => {
  const a = cay("hong-phu");
  const r = chay(a, { env: { FAIL_STEPS: "push-ops-facts:5,bac-du-lieu:7" } });
  assert.equal(r.code, 5);
  assert.deepEqual(r.nhan, DU, "các bước sau vẫn chạy");
  assert.match(r.stderr + r.stdout, /JOB FAIL \[cloud-sync\] bước push-ops-facts mã 5/);
  const b = cay("hong-sync");
  const s = chay(b, { dau: NOW - 30, env: { FAIL_STEPS: "sync-cloud:4" } });
  assert.equal(s.code, 4);
  assert.deepEqual(s.nhan, ["sync-cloud", "lam-tuoi-ban-chieu", "lam-tuoi-so-du-an"]);
});
