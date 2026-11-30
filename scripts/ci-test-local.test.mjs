// ci-test-local.test.mjs — hồ sơ ci-test-local-chay-user-thuong (HT53), ca «CTU-AC-n». Container node của ci-test-local chạy
// bằng uid:gid của tiến trình gọi, không bao giờ root: root bỏ qua chmod nên ca đo quyền tệp (QV-AC-5) đỏ giả trên soát M5.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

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

// Phép thử chạy NGAY TRONG container, ở /tmp cục bộ của nó — đúng chỗ QV-AC-5 ghi (tmpdir() của tiến trình node trong
// container). Không ghi qua thư mục mount: trên Colima (virtiofs) chính host chặn tệp 0444 nên cả root cũng bị chặn, còn thư
// mục không mount (/var/folders, S4 vòng 1 trên M5) làm mọi lệnh ghi hỏng vì thư mục. Script in mốc cho TỪNG bước: BI_CHAN chỉ
// được tính khi ghi đầu và chmod đã thành, một tệp 0644 bên cạnh vẫn ghi được, và đọc lại ra đúng nội dung.
const GOC = path.join(path.dirname(new URL(import.meta.url).pathname), "..");
export const KICH_BAN_QUYEN = [
  "id -u",
  "D=$(mktemp -d /tmp/ctu-XXXXXX)",
  "if echo a > $D/cfg; then echo GHI_DAU_OK; else echo GHI_DAU_HONG; fi",
  "if chmod 0444 $D/cfg; then echo CHMOD_OK; else echo CHMOD_HONG; fi",
  "if echo b >> $D/cfg 2>/dev/null; then echo GHI_DUOC; else echo BI_CHAN; fi",
  "if echo c > $D/mo 2>/dev/null; then echo MO_GHI_DUOC; else echo MO_BI_CHAN; fi",
  `echo "$(tr '\\n' , < $D/cfg)|$(cat $D/mo 2>/dev/null)|"`,
].join("; ");

/** Đọc kết quả một lượt chạy kịch bản: đòi đủ mốc ghi đầu, chmod, tệp 0644 ghi được và đọc lại; trả kết luận về tệp 0444. */
export function docKetQuaQuyen(stdout) {
  const d = stdout.trim().split("\n");
  if (d[1] !== "GHI_DAU_OK") throw new Error(`KHONG DO DUOC: ghi đầu hỏng (${d[1]}) — thư mục thử không ghi được`);
  if (d[2] !== "CHMOD_OK") throw new Error(`KHONG DO DUOC: chmod hỏng (${d[2]})`);
  if (d[4] !== "MO_GHI_DUOC") throw new Error(`KHONG DO DUOC: tệp 0644 bên cạnh cũng không ghi được (${d[4]})`);
  const [cfg, mo] = (d[5] ?? "").split("|");
  if (mo !== "c") throw new Error(`KHONG DO DUOC: đọc lại tệp 0644 không ra nội dung đã ghi (${d[5]})`);
  return { uid: d[0], ket: d[3], cfg };
}

test("CTU-AC-3 bộ đọc kết quả: thiếu mốc ghi đầu, chmod, tệp 0644 hay đọc lại thì KHONG DO DUOC, không ra BI_CHAN", () => {
  assert.deepEqual(docKetQuaQuyen("501\nGHI_DAU_OK\nCHMOD_OK\nBI_CHAN\nMO_GHI_DUOC\na,|c|\n"), { uid: "501", ket: "BI_CHAN", cfg: "a," });
  // Đúng hình dạng vòng 1 trên M5: thư mục không ghi được, mọi lệnh ghi hỏng — bản trước vẫn ra BI_CHAN.
  assert.throws(() => docKetQuaQuyen("501\nGHI_DAU_HONG\nCHMOD_HONG\nBI_CHAN\nMO_BI_CHAN\n||\n"), /KHONG DO DUOC: ghi đầu hỏng/);
  assert.throws(() => docKetQuaQuyen("501\nGHI_DAU_OK\nCHMOD_HONG\nGHI_DUOC\nMO_GHI_DUOC\na,b,|c|\n"), /chmod hỏng/);
  assert.throws(() => docKetQuaQuyen("501\nGHI_DAU_OK\nCHMOD_OK\nBI_CHAN\nMO_BI_CHAN\na,||\n"), /tệp 0644/);
  assert.throws(() => docKetQuaQuyen("501\nGHI_DAU_OK\nCHMOD_OK\nBI_CHAN\nMO_GHI_DUOC\n"), /đọc lại tệp 0644/);
});

test("CTU-AC-3 container thật: id -u bằng uid gọi, ghi vào tệp 0444 bị từ chối; đối chứng root ghi được", { skip: BO_QUA_DOCKER, timeout: 300_000 }, () => {
  // Gắn gốc kho như chayJob; kịch bản không ghi gì vào /repo (thư mục thử ở /tmp của container).
  const chay = (args) => {
    const r = spawnSync("docker", args, { encoding: "utf8" });
    assert.equal(r.status, 0, `container không chạy được: ${r.stderr}`);
    return docKetQuaQuyen(r.stdout);
  };
  const u = chay(lenhDocker({ repo: GOC, node: "24", script: KICH_BAN_QUYEN, nguoi: nguoiChay() }));
  assert.equal(u.uid, String(process.getuid()), "container không chạy đúng uid của tiến trình gọi");
  assert.equal(u.ket, "BI_CHAN", "user thường mà ghi được vào tệp 0444");
  assert.equal(u.cfg, "a,", "tệp 0444 bị ghi thêm");
  // Đối chứng dương: cùng kịch bản, container root (lệnh cũ trước HT53) ghi được — đúng nguyên nhân QV-AC-5 đỏ trên soát M5.
  const g = chay(["run", "--rm", "-v", `${GOC}:/repo`, "-w", "/repo", "node:24", "bash", "-c", KICH_BAN_QUYEN]);
  assert.equal(g.uid, "0", "đối chứng: lệnh cũ phải chạy bằng root");
  assert.equal(g.ket, "GHI_DUOC", "đối chứng: root phải ghi được tệp 0444, không thì ca này không phân biệt được");
  assert.equal(g.cfg, "a,b,", "đối chứng: lần ghi của root phải vào tệp");
});
