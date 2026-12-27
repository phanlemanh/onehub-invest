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
function chay({ vai, mode = "cleanup", thieu = "", ma = GOC, thoat = 0, chet = "" }) {
  const t = mkdtempSync(join(tmpdir(), "ht7-boc-"));
  try {
    for (const d of [dirname(BOC), "scripts", "bin", "nha/.config/onehub"]) mkdirSync(join(t, d), { recursive: true });
    writeFileSync(join(t, BOC), ma);
    writeFileSync(join(t, "scripts/check-db-autostart.sh"), `echo "kiem $1" >> "$NHAT_KY"\nexit ${thoat}\n`);
    writeFileSync(join(t, "bin/docker"), '#!/bin/bash\necho "docker $*" >> "$NHAT_KY"\n[ -z "$CHET" ] || { echo "Cannot connect to the Docker daemon" >&2; exit 1; }\nif [ "$2" = inspect ] && [ "$3" != -f ]; then [ "$THIEU" != moi-anh ] && [ "$3" != "$THIEU" ]; fi\n');
    chmodSync(join(t, "bin/docker"), 0o755);
    if (vai !== undefined) writeFileSync(join(t, "nha/.config/onehub/hai-may.env"), vai);
    const nk = join(t, "nhat-ky");
    const r = spawnSync("bash", [join(t, BOC), ...(mode === null ? [] : [mode])], {
      encoding: "utf8", env: { PATH: `${join(t, "bin")}:/usr/bin:/bin`, HOME: join(t, "nha"), NHAT_KY: nk, THIEU: thieu, CHET: chet },
    });
    return { ma: r.status, chu: r.stdout + r.stderr, goi: existsSync(nk) ? readFileSync(nk, "utf8").trim().split("\n") : [] };
  } finally { rmSync(t, { recursive: true, force: true }); }
}

test("vai M5: chạy đúng chế độ được giao, trả nguyên mã thoát của script kiểm", () => {
  for (const mode of ["restart", "cleanup"]) {
    const r = chay({ vai: "VAI=may-phat-trien\n", mode });
    assert.equal(r.ma, 0, r.chu);
    assert.deepEqual(r.goi, ["docker info", "docker image inspect docker:28-dind", "docker image inspect alpine:3.20", `kiem ${mode}`]);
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
    assert.ok(r.goi.every((g) => g === "docker info" || g.startsWith("docker image inspect ")), String(r.goi));
  }
});

test("Docker không trả lời thì nói đúng nguyên nhân kèm lỗi thật, không báo thiếu ảnh, không chạy script kiểm", () => {
  const r = chay({ vai: "VAI=may-phat-trien\n", chet: "1" });
  assert.equal(r.ma, 1); assert.match(r.chu, /^FAIL Docker không trả lời trên máy này: Cannot connect to the Docker daemon/);
  assert.ok(!r.chu.includes("thiếu ảnh"), r.chu); assert.deepEqual(r.goi, ["docker info"]);
});

test("chế độ ngoài hai chế độ dựng container thì từ chối", () => {
  // Danh sách chế độ rút từ chính dòng hướng dẫn của script kiểm, để thêm chế độ mới thì ca này tự phủ.
  const kiem = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../../../scripts/check-db-autostart.sh"), "utf8");
  const moi = kiem.match(/dùng: \$0 ([a-z|-]+)/)[1].split("|");
  assert.ok(moi.includes("restart") && moi.includes("cleanup") && moi.length >= 7, String(moi));
  for (const mode of [...moi.filter((m) => m !== "restart" && m !== "cleanup"), "", "restart cleanup", null]) {
    const r = chay({ vai: "VAI=may-phat-trien\n", mode });
    assert.equal(r.ma, 2, `chế độ ${mode}: ${r.chu}`); assert.deepEqual(r.goi, [], `chế độ ${mode}`);
  }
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
  // Mọi ảnh đều thiếu: danh sách tải phải bằng đúng hai ảnh Mạnh cho. Chiều đỏ: cấy ảnh thứ ba thì phép so phải thấy.
  const HAI = ["docker pull -q docker:28-dind", "docker pull -q alpine:3.20"];
  const taiHet = (ma) => chay({ vai: "VAI=may-phat-trien\n", ma, mode: null, thieu: "moi-anh" }).goi.filter((g) => /^docker pull\b/.test(g));
  assert.deepEqual(taiHet(GOC_TAI), HAI);
  const ba = GOC_TAI.replace("docker:28-dind alpine:3.20;", "docker:28-dind alpine:3.20 ubuntu:24.04;");
  assert.notEqual(ba, GOC_TAI); assert.deepEqual(taiHet(ba), [...HAI, "docker pull -q ubuntu:24.04"]);
  for (const vai of ["VAI=may-thu\n", undefined, ""]) {
    const r = chay({ vai, ma: GOC_TAI, mode: null, thieu: "alpine:3.20" });
    assert.equal(r.ma, 1); assert.match(r.chu, /^FAIL từ chối: vai máy/); assert.deepEqual(r.goi, []);
  }
});
