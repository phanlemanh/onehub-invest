// Ca thử của lệnh bọc rang/tren-m5.sh và lệnh tải ảnh rang/tai-anh-m5.sh, cả hai chiều. Docker và script kiểm đều là đồ giả trong thư mục tạm: không gọi Docker thật.
import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const GOC = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "tren-m5.sh"), "utf8");
const GOC_TAI = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "tai-anh-m5.sh"), "utf8");
const BOC = "_acceptance/db-tu-khoi-dong/rang/tren-m5.sh";

// Dựng một kho giả, chạy lệnh bọc, trả mã thoát, chữ in và mọi lời gọi docker hay script kiểm.
function chay({ vai, mode = "cleanup", thieu = "", ma = GOC, thoat = 0 }) {
  const t = mkdtempSync(join(tmpdir(), "ht7-boc-"));
  try {
    for (const d of [dirname(BOC), "scripts", "bin", "nha/.config/onehub"]) mkdirSync(join(t, d), { recursive: true });
    writeFileSync(join(t, BOC), ma);
    writeFileSync(join(t, "scripts/check-db-autostart.sh"), `echo "kiem $1" >> "$NHAT_KY"\nexit ${thoat}\n`);
    writeFileSync(join(t, "bin/docker"), '#!/bin/bash\necho "docker $*" >> "$NHAT_KY"\n[ "$2" != inspect ] || [ "$3" != "$THIEU" ]\n');
    chmodSync(join(t, "bin/docker"), 0o755);
    if (vai !== undefined) writeFileSync(join(t, "nha/.config/onehub/hai-may.env"), vai);
    const nk = join(t, "nhat-ky");
    const r = spawnSync("bash", [join(t, BOC), ...(mode === null ? [] : [mode])], {
      encoding: "utf8", env: { PATH: `${join(t, "bin")}:/usr/bin:/bin`, HOME: join(t, "nha"), NHAT_KY: nk, THIEU: thieu },
    });
    return { ma: r.status, chu: r.stdout + r.stderr, goi: existsSync(nk) ? readFileSync(nk, "utf8").trim().split("\n") : [] };
  } finally { rmSync(t, { recursive: true, force: true }); }
}

test("vai M5: chạy đúng chế độ được giao, trả nguyên mã thoát của script kiểm", () => {
  for (const mode of ["restart", "cleanup"]) {
    const r = chay({ vai: "VAI=may-phat-trien\n", mode });
    assert.equal(r.ma, 0, r.chu);
    assert.deepEqual(r.goi, ["docker image inspect docker:28-dind", "docker image inspect alpine:3.20", `kiem ${mode}`]);
  }
  assert.equal(chay({ vai: "VAI=may-phat-trien\n", thoat: 7 }).ma, 7, "script kiểm đỏ thì lệnh bọc phải đỏ theo");
});

test("mọi vai khác: từ chối, không gọi docker lần nào", () => {
  for (const vai of ["VAI=may-thu\n", undefined, "", "VAI=\n", "VAI=may-phat-trien-2\n", "#VAI=may-phat-trien\n", "VAI=may-phat-trien\nVAI=may-thu\n"]) {
    for (const mode of ["restart", "cleanup"]) {
      const r = chay({ vai, mode });
      assert.equal(r.ma, 1, `vai ${JSON.stringify(vai)}: ${r.chu}`);
      assert.match(r.chu, /^FAIL từ chối: vai máy/);
      assert.deepEqual(r.goi, [], `vai ${JSON.stringify(vai)} đã gọi ${r.goi}`);
    }
  }
});

test("thiếu ảnh thì dừng, không tải và không chạy script kiểm", () => {
  for (const a of ["docker:28-dind", "alpine:3.20"]) {
    const r = chay({ vai: "VAI=may-phat-trien\n", thieu: a });
    assert.equal(r.ma, 1); assert.ok(r.chu.includes(`thiếu ảnh ${a}`), r.chu);
    assert.ok(r.goi.every((g) => g.startsWith("docker image inspect ")), String(r.goi));
  }
});

test("chế độ ngoài hai chế độ dựng container thì từ chối", () => {
  const r = chay({ vai: "VAI=may-phat-trien\n", mode: "live" });
  assert.equal(r.ma, 2); assert.deepEqual(r.goi, []);
});

test("chiều đỏ: gỡ dòng chặn vai thì ở máy thu lệnh gọi docker và script kiểm", () => {
  const hong = GOC.split("\n").filter((l) => !l.startsWith('[ "$VAI" = may-phat-trien ]')).join("\n");
  assert.notEqual(hong, GOC, "không tìm thấy dòng chặn vai để gỡ");
  const r = chay({ vai: "VAI=may-thu\n", ma: hong });
  assert.equal(r.ma, 0); assert.ok(r.goi.includes("kiem cleanup"), "phép thử không phân biệt được lệnh bọc mất rào");
});

test("lệnh tải ảnh: vai M5 chỉ tải ảnh còn thiếu trong hai ảnh được phép; vai khác không gọi docker", () => {
  const du = chay({ vai: "VAI=may-phat-trien\n", ma: GOC_TAI, mode: null });
  assert.equal(du.ma, 0, du.chu); assert.ok(!du.goi.some((g) => g.startsWith("docker pull")), String(du.goi));
  for (const a of ["docker:28-dind", "alpine:3.20"]) {
    const r = chay({ vai: "VAI=may-phat-trien\n", ma: GOC_TAI, mode: null, thieu: a });
    assert.deepEqual(r.goi.filter((g) => g.startsWith("docker pull")), [`docker pull -q ${a}`]);
  }
  for (const vai of ["VAI=may-thu\n", undefined, ""]) {
    const r = chay({ vai, ma: GOC_TAI, mode: null, thieu: "alpine:3.20" });
    assert.equal(r.ma, 1); assert.match(r.chu, /^FAIL từ chối: vai máy/); assert.deepEqual(r.goi, []);
  }
});
