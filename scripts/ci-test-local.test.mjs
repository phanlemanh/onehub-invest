// ci-test-local.test.mjs — hồ sơ ci-test-local-chay-user-thuong (HT53), ca «CTU-AC-n». Container node của ci-test-local chạy
// bằng uid:gid của tiến trình gọi, không bao giờ root: root bỏ qua chmod nên ca đo quyền tệp (QV-AC-5) đỏ giả trên soát M5.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { lenhDocker, nguoiChay } from "./ci-test-local.mjs";

const BO_QUA_DOCKER = process.env.CI === "true" ? "CI không chạy container node riêng (ci-test-local là công cụ máy)" : false;

test("CTU-AC-1 nguoiChay: uid:gid của tiến trình gọi, HOME ghi được; root thì dừng có tên", () => {
  // Ma trận viết trước: hai user thường, root, thiếu uid.
  assert.deepEqual(nguoiChay(() => 501, () => 20), { user: "501:20", home: "/tmp/ci-home" });
  assert.deepEqual(nguoiChay(() => 1001, () => 1001), { user: "1001:1001", home: "/tmp/ci-home" });
  assert.throws(() => nguoiChay(() => 0, () => 0), /đang chạy bằng root/);
  assert.throws(() => nguoiChay(() => undefined, () => 20), /không đọc được uid\/gid/);
  // Tiến trình test này: không phải root, đúng uid thật.
  assert.equal(nguoiChay().user, `${process.getuid()}:${process.getgid()}`);
});

test("CTU-AC-2 lenhDocker: --user đứng trước ảnh node, HOME đặt và tạo trước script; thiếu user hay user root thì ném", () => {
  const nguoi = { user: "501:20", home: "/tmp/ci-home" };
  const a = lenhDocker({ netArgs: ["--network", "container:pg"], envArgs: ["-e", "CI=true"], repo: "/r", node: "24", script: "echo x", nguoi });
  const iUser = a.indexOf("--user");
  const iAnh = a.indexOf("node:24");
  assert.ok(iUser > 0 && iUser < iAnh, `--user phải đứng trước ảnh node: ${a.join(" ")}`);
  assert.equal(a[iUser + 1], "501:20");
  assert.ok(a.includes("HOME=/tmp/ci-home"), "thiếu HOME ghi được");
  assert.equal(a.at(-1), 'mkdir -p "$HOME"\necho x', "script phải tạo HOME trước lệnh của job");
  assert.deepEqual(a.slice(a.indexOf("-v"), a.indexOf("-v") + 4), ["-v", "/r:/repo", "-w", "/repo"]);
  // Chiều đỏ: thiếu người chạy, hay người chạy là root.
  assert.throws(() => lenhDocker({ repo: "/r", node: "24", script: "x" }), /phải có --user khác root/);
  assert.throws(() => lenhDocker({ repo: "/r", node: "24", script: "x", nguoi: { user: "0:0", home: "/root" } }), /phải có --user khác root/);
});

test("CTU-AC-3 container thật: id -u bằng uid gọi, ghi vào tệp 0444 bị từ chối; đối chứng root ghi được", { skip: BO_QUA_DOCKER, timeout: 300_000 }, () => {
  const repo = mkdtempSync(path.join(tmpdir(), "ctu-"));
  try {
    // Cùng phép thử của QV-AC-5 «cfg-chi-doc»: chmod 0444 rồi ghi.
    const script = 'id -u; echo a > /repo/cfg; chmod 0444 /repo/cfg; if echo b >> /repo/cfg 2>/dev/null; then echo GHI_DUOC; else echo BI_CHAN; fi; rm -f /repo/cfg';
    const chay = (args) => spawnSync("docker", args, { encoding: "utf8" });
    const r = chay(lenhDocker({ repo, node: "24", script, nguoi: nguoiChay() }));
    assert.equal(r.status, 0, `container user thường không chạy được: ${r.stderr}`);
    const dong = r.stdout.trim().split("\n");
    assert.equal(dong[0], String(process.getuid()), "container không chạy đúng uid của tiến trình gọi");
    assert.equal(dong.at(-1), "BI_CHAN", "user thường mà ghi được vào tệp 0444");
    // Đối chứng dương: cùng script, container root (lệnh cũ trước HT53) ghi được — đúng nguyên nhân QV-AC-5 đỏ trên soát M5.
    const goc = chay(["run", "--rm", "-v", `${repo}:/repo`, "-w", "/repo", "node:24", "bash", "-c", script]);
    assert.equal(goc.status, 0, `container root không chạy được: ${goc.stderr}`);
    const dongGoc = goc.stdout.trim().split("\n");
    assert.equal(dongGoc[0], "0", "đối chứng: lệnh cũ phải chạy bằng root");
    assert.equal(dongGoc.at(-1), "GHI_DUOC", "đối chứng: root phải ghi được tệp 0444, không thì ca này không phân biệt được");
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});
