// Test thuần của HT58 chep-db-m5-nap-khong-can-passwd (không DB, không mạng): nạp mô-đun khi không có dòng passwd.
// Container của ci-test-local chạy bằng uid không có dòng passwd → os.userInfo() ném ENOENT.
//   node --test --test-concurrency=1 scripts/chep-db-sang-m5-nap.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const MOD = path.join(DIR, "chep-db-sang-m5.mjs");
const KIEM = path.join(DIR, "chep-db-sang-m5-kiem.mjs");
const DONG_CU = "export const NHA = os.userInfo().homedir;";

const nemPasswd = () => { const e = new Error("uv_os_get_passwd returned ENOENT (no such file or directory)"); e.code = "ENOENT"; throw e; };
let lan = 0;
const napMoi = (tep) => import(`${pathToFileURL(tep).href}?ht58=${++lan}`);

async function voiUserInfo(gia, fn) {
  const goc = os.userInfo;
  os.userInfo = gia;
  try { return await fn(); } finally { os.userInfo = goc; }
}

async function voiHome(home, fn) {
  const goc = process.env.HOME;
  process.env.HOME = home;
  try { return await fn(); } finally { if (goc === undefined) delete process.env.HOME; else process.env.HOME = goc; }
}

// Tiến trình con chạy runner riêng: bỏ NODE_TEST_CONTEXT của runner cha, không thì con nói giao thức nội bộ thay cho TAP.
const khongNgCanhTest = () => { const env = { ...process.env }; delete env.NODE_TEST_CONTEXT; return env; };

const nhaCo = (vai) => {
  const d = mkdtempSync(path.join(os.tmpdir(), "ht58-nha-"));
  mkdirSync(path.join(d, ".config", "onehub"), { recursive: true });
  writeFileSync(path.join(d, ".config", "onehub", "hai-may.env"), `VAI=${vai}\nKHOA_DAY=~/.ssh/k\n`);
  return d;
};

test("HT58-AC-1: os.userInfo ném ENOENT → nạp chep-db-sang-m5.mjs và -kiem.mjs không ném", async () => {
  await voiUserInfo(nemPasswd, async () => {
    const m = await napMoi(MOD);
    assert.equal(typeof m.docCauHinh, "function");
    const k = await napMoi(KIEM);
    assert.equal(typeof k.docAp, "function");
  });
});

test("HT58-AC-1-do: bản sao có lại hằng NHA tính lúc nạp → nạp ném ENOENT (thước bắt được lỗi cũ)", async () => {
  const goc = readFileSync(MOD, "utf8");
  assert.ok(!goc.includes(DONG_CU), "mô-đun thật không được còn hằng NHA tính lúc nạp");
  // Bản sao nằm cạnh mô-đun thật để mọi đường tương đối (REPO, NHAN_SH) giữ nguyên nghĩa; tên tạm theo pid, xoá ngay.
  const d = mkdtempSync(path.join(os.tmpdir(), "ht58-do-"));
  const banSao = path.join(d, "chep-db-sang-m5.mjs");
  copyFileSync(MOD, banSao);
  writeFileSync(banSao, `${readFileSync(banSao, "utf8")}\n${DONG_CU}\n`);
  await voiUserInfo(nemPasswd, async () => {
    await assert.rejects(() => napMoi(banSao), (e) => e.code === "ENOENT" && /uv_os_get_passwd/.test(e.message));
  });
});

test("HT58-AC-2: thiếu passwd, $HOME có cấu hình → docCauHinh() ném lỗi có tên, không đọc ở $HOME", async () => {
  const { docCauHinh, nhaTheoPasswd } = await napMoi(MOD);
  const home = nhaCo("tu-home");
  await voiHome(home, () => voiUserInfo(nemPasswd, async () => {
    assert.throws(() => nhaTheoPasswd(), /thư mục nhà theo passwd.*không rơi về \$HOME/);
    assert.throws(() => docCauHinh(), /thư mục nhà theo passwd/);
  }));
});

test("HT58-AC-2-duong: passwd trả nhà A, $HOME là B → docCauHinh() đọc ở A, mở ~ theo A", async () => {
  const { docCauHinh } = await napMoi(MOD);
  const a = nhaCo("tu-passwd");
  const b = nhaCo("tu-home");
  const cfg = await voiHome(b, () => voiUserInfo(() => ({ homedir: a, username: "x", uid: 1, gid: 1, shell: null }), () => docCauHinh()));
  assert.equal(cfg.VAI, "tu-passwd");
  assert.equal(cfg.KHOA_DAY, path.join(a, ".ssh", "k"));
});

test("HT58-AC-2-thieu-tep: thiếu passwd, tệp đã chỉ định không có → {} mà không đụng passwd", async () => {
  const { docCauHinh } = await napMoi(MOD);
  await voiUserInfo(nemPasswd, async () => {
    assert.deepEqual(docCauHinh(path.join(os.tmpdir(), "ht58-khong-co", "hai-may.env")), {});
  });
});

test("HT58-AC-3: cả tiến trình test thiếu passwd → scripts/chep-db-sang-m5.test.mjs 11/11 qua", () => {
  const d = mkdtempSync(path.join(os.tmpdir(), "ht58-preload-"));
  const preload = path.join(d, "thieu-passwd.mjs");
  writeFileSync(preload, [
    'import os from "node:os";',
    'os.userInfo = () => { const e = new Error("uv_os_get_passwd returned ENOENT"); e.code = "ENOENT"; throw e; };',
    'try { os.userInfo(); } catch (e) { if (e.code === "ENOENT") process.stderr.write("HT58-GIA-LAP-THIEU-PASSWD\\n"); }',
    "",
  ].join("\n"));
  const r = spawnSync(process.execPath, ["--import", pathToFileURL(preload).href, "--test", "--test-reporter=tap", "--test-concurrency=1",
    path.join(DIR, "chep-db-sang-m5.test.mjs")], { encoding: "utf8", cwd: path.join(DIR, ".."), timeout: 120_000, env: khongNgCanhTest() });
  const ra = `${r.stdout}\n${r.stderr}`;
  assert.match(ra, /HT58-GIA-LAP-THIEU-PASSWD/, "tệp giả lập không chạy — thước không đo gì");
  assert.match(ra, /^# pass 11$/m, ra.slice(-2000));
  assert.match(ra, /^# fail 0$/m, ra.slice(-2000));
  assert.equal(r.status, 0, ra.slice(-2000));
});
