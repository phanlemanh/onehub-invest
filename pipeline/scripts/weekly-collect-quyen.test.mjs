// weekly-collect-quyen.test.mjs — BT12 nấc 1 (claudedp-2612-4): chạy THẬT tệp
// weekly-collect.sh trên cây tạm với npm giả — lô 2 thoát 3 (cổng quyền chặn) →
// có dòng dừng vòng lô, bước chế biến vẫn chạy, thoát 0; lô thoát 1 → tệp thoát 1.
// Không gọi nguồn, không mạng, không DB; HOME + TMPDIR trong tmp.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync, chmodSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const SCRIPT = join(REPO, "pipeline", "scripts", "weekly-collect.sh");

/** npm giả: lần gọi 1 (discovery) in danh sách ghim; lần gọi listing theo QUYEN_RC:
 *  lô 1 ra 25 items; lô 2 in câu chặn của cli rồi thoát QUYEN_RC (mặc định 3). */
const NPM_GIA = `#!/bin/bash
dem="\$(cat "\$NPM_DEM" 2>/dev/null || echo 0)"; dem=\$((dem+1)); echo "\$dem" > "\$NPM_DEM"
args="$*"
case "\$args" in
  *airbnb-discovery*)
    echo "[airbnb-discovery] done: 246 items, 1 file(s) → hanoi__gia-discovery__20270101T000000"
    exit 0 ;;
  *airbnb-listing*)
    if [ "\$dem" -le 2 ]; then
      echo "[airbnb-listing] done: 25 items, 1 file(s) → hanoi__gia-listing__20270101T0000\$dem"
      exit 0
    fi
    echo '{"code":3,"run":false,"ly_do":"nguon-paused","tuoi_giay":0} — nguồn S01 không được thu (nguon-paused)'
    exit "\${QUYEN_RC:-3}"
  ;;
esac
exit 0
`;

function cayGia({ quyenRc = "3" } = {}) {
  const root = mkdtempSync(join(tmpdir(), "wc-quyen-"));
  for (const d of ["pipeline/scripts", "pipeline/logs", "collector/snapshots/hanoi", "collector/dist"]) mkdirSync(join(root, d), { recursive: true });
  copyFileSync(SCRIPT, join(root, "pipeline", "scripts", "weekly-collect.sh"));
  chmodSync(join(root, "pipeline", "scripts", "weekly-collect.sh"), 0o755);
  copyFileSync(join(REPO, "pipeline", "finalize-hanoi.sh"), join(root, "pipeline", "finalize-hanoi.sh"));
  writeFileSync(join(root, "pipeline", "finalize-hanoi.sh"), '#!/usr/bin/env bash\necho "FINALIZE ĐÃ CHẠY"\n');
  const bin = join(root, "bin");
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(bin, "npm"), NPM_GIA);
  chmodSync(join(bin, "npm"), 0o755);
  writeFileSync(join(bin, "sleep"), "#!/bin/bash\nexit 0\n");
  chmodSync(join(bin, "sleep"), 0o755);
  writeFileSync(join(root, "npm-dem"), "0");
  // file listing giả mà lô lôi ra — đủ khuôn để vòng lô tiếp
  return { root, bin, quyenRc, don: () => rmSync(root, { recursive: true, force: true }) };
}

function chay(cay, { quyenRc } = {}) {
  // tệp weekly-collect.sh `exec >>` chuyển hết đầu ra vào log ngày — đọc TỆP LOG,
  // không đọc stdout (soát lần 2, điểm c).
  const logDir = join(cay.root, "pipeline", "logs");
  mkdirSync(logDir, { recursive: true });
  const r = spawnSync("bash", [join(cay.root, "pipeline", "scripts", "weekly-collect.sh"), "hanoi"], {
    encoding: "utf8", timeout: 60_000,
    env: {
      ...process.env,
      PATH: `${cay.bin}:${process.env.PATH ?? ""}`,
      HOME: cay.root,
      NPM_DEM: join(cay.root, "npm-dem"),
      QUYEN_RC: quyenRc ?? cay.quyenRc,
      LOG: logDir,
    },
  });
  const cacLog = readdirSync(logDir).filter((f) => f.startsWith("weekly-hanoi-")).sort();
  const out = cacLog.length ? readFileSync(join(logDir, cacLog.at(-1)), "utf8") : "";
  return { code: r.status, out };
}

test("lô 1 đạt, lô 2 bị chặn quyền (thoát 3) → có dòng dừng vòng lô, bước chế biến vẫn chạy, thoát 0", () => {
  const cay = cayGia();
  try {
    const r = chay(cay);
    assert.equal(r.code, 0, `phải thoát 0 (được ${r.code}); out: ${r.out.slice(-600)}`);
    assert.match(r.out, /lô 2 bị chặn quyền — dừng vòng lô, giữ bản thu các lô trước/);
    assert.match(r.out, /nguồn S01 không được thu/, "in đúng câu cli");
    assert.match(r.out, /FINALIZE ĐÃ CHẠY/, "bước chế biến vẫn chạy");
    assert.doesNotMatch(r.out, /lô .* thoát 1/, "tệp không chết ở ống grep");
  } finally {
    cay.don();
  }
});

test("lô thoát 1 (lỗi khác) → tệp thoát 1 như hành vi hôm nay", () => {
  const cay = cayGia();
  try {
    const r = chay(cay, { quyenRc: "1" });
    assert.equal(r.code, 1, `phải thoát 1 (được ${r.code})`);
    assert.doesNotMatch(r.out, /dừng vòng lô/, "lỗi khác không in dòng dừng vòng lô quyền");
    assert.doesNotMatch(r.out, /FINALIZE ĐÃ CHẠY/, "lô lỗi → không tới bước chế biến");
  } finally {
    cay.don();
  }
});
