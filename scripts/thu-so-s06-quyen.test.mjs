// thu-so-s06-quyen.test.mjs — BT12 nấc 2 (claudedp-2912-11): cổng quyền ở đầu lượt
// thu số S06. Tệp test RIÊNG theo chỉnh claudedp-2912-12 — phép đo đã ký đếm đúng 56 ca
// ở thu-so-s06-run.test.mjs (tệp ấy chỉ thêm bước phát tệp quyền, không thêm ca).
// Người đọc THẬT qua node-shim (chạy thật collector/contract/quyen-thu.mjs chép vào cây);
// tệp quyền tạm qua QUYEN_THU_TEP; không DB, không mạng, không trình duyệt.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = new URL("../", import.meta.url).pathname.replace(/\/$/, "");
const BASH = "/bin/bash";
const NGAY = "2026-12-29";
const NGUON_NGUOI_DOC = join(REPO, "collector", "contract", "quyen-thu.mjs");

// Môi trường một ca: cây repo giả (wrapper + người đọc) + shim node (lời cổng chạy thật,
// lời bộ thu ghi argv và đáp SHIM_RC) + tệp env 600 + khoá/mark/log trong thư mục tạm.
function moiTruong() {
  const home = mkdtempSync(join(tmpdir(), "s06-quyen-"));
  const bin = join(home, "bin");
  mkdirSync(bin);
  mkdirSync(join(home, "tmp")); // TMPDIR của wrapper: mktemp -d dưới đây
  const root = join(home, "repo");
  mkdirSync(join(root, "scripts"), { recursive: true });
  mkdirSync(join(root, "collector", "contract"), { recursive: true });
  mkdirSync(join(root, "state"), { recursive: true });
  copyFileSync(join(REPO, "scripts", "thu-so-s06-run.sh"), join(root, "scripts", "thu-so-s06-run.sh"));
  copyFileSync(NGUON_NGUOI_DOC, join(root, "collector", "contract", "quyen-thu.mjs"));
  const logGoi = join(home, "goi");
  writeFileSync(join(bin, "node"), `#!/bin/bash
case "$*" in *quyen-thu.mjs*) exec "${process.execPath}" "$@" ;; esac
echo "$*" >> "${logGoi}.argv"
exit "\${SHIM_RC:-0}"
`, { mode: 0o755 });
  const markDir = join(home, "dau");
  const tepEnv = join(home, "env", "s06-thu-so.env");
  mkdirSync(join(home, "env"));
  mkdirSync(markDir);
  writeFileSync(tepEnv, "S06_WEB_BASE=https://goc-vi-du.invalid\n", { mode: 0o600 });
  const tepQuyen = join(home, "quyen.json");
  writeFileSync(tepQuyen, JSON.stringify({ schemaVersion: 1, phat_luc: new Date().toISOString(), nguon: { S06: { chay: true, ly_do: "", don_vi: [] } } }));
  const khoa = join(root, "state", "thu-so-s06", "khoa-luot");
  const env = {
    PATH: `${bin}:/usr/bin:/bin`,
    HOME: home,
    TMPDIR: join(home, "tmp"),
    ONEHUB_TRINH_DUYET: "cft",
    ONEHUB_BROWSER_CFT: join(bin, "node"),
    S06_TIN_TRONG_NGAY: "4",
    THU_SO_S06_GOC: join(root, "state", "thu-so-s06"),
    THU_SO_S06_KHOA: khoa,
    THU_SO_S06_MARK_DIR: markDir,
    THU_SO_S06_LOG: join(home, "log", "thu-so-s06.log"),
    THU_SO_S06_ENV_TEP: tepEnv,
    THU_SO_S06_SCRIPT: "/trong-kho/pipeline/thu-so-s06.mjs",
    THU_SO_S06_NGAY: NGAY,
    THU_SO_S06_TRUC_TIEN: "1",
    QUYEN_THU_TEP: tepQuyen,
  };
  const doc = (f) => (existsSync(f) ? readFileSync(f, "utf8") : "");
  return {
    home, khoa, markDir, tepQuyen, env,
    chay(envThem = {}) {
      return spawnSync(BASH, [join(root, "scripts", "thu-so-s06-run.sh")], { env: { ...env, ...envThem }, encoding: "utf8", timeout: 40_000 });
    },
    soLgoiThu() { return doc(`${logGoi}.argv`).trim() ? doc(`${logGoi}.argv`).trim().split("\n").length : 0; },
    dongLoi(chu) { return ((arguments[1]?.stdout ?? "") + (arguments[1]?.stderr ?? "")).split("\n").filter((d) => d.includes(chu)); },
  };
}

// ---- bốn ca của bảng lời giao + ca chung dấu dừng ngày ----

test("BT12 cổng S06 ca 1: được thu → bộ thu gọi đúng một lần, thoát 0", () => {
  const mt = moiTruong();
  const r = mt.chay();
  assert.equal(r.status, 0, `thoát 0 (được ${r.status}): ${r.stderr}`);
  assert.equal(mt.soLgoiThu(), 1, `bộ thu gọi đúng một lần (thấy ${mt.soLgoiThu()})`);
  rmSync(mt.home, { recursive: true, force: true });
});

test("BT12 cổng S06 ca 2: nguồn tạm dừng → 0 lời gọi, thoát 0, một dòng mã nguồn + lý do, khoá nhả, không ghim", () => {
  const mt = moiTruong();
  writeFileSync(mt.tepQuyen, JSON.stringify({ schemaVersion: 1, phat_luc: new Date().toISOString(), nguon: { S06: { chay: false, ly_do: "nguon-paused", don_vi: [] } } }));
  const r = mt.chay();
  assert.equal(r.status, 0, `bỏ lượt thoát 0 (được ${r.status}): ${r.stderr}`);
  assert.equal(mt.soLgoiThu(), 0, `0 lời gọi bộ thu — có ${mt.soLgoiThu()}`);
  const cacDong = (r.stdout ?? "").split("\n").filter((d) => d.includes("S06") && d.includes("nguon-paused") && d.includes("bỏ qua lượt thu"));
  assert.equal(cacDong.length, 1, `đúng một dòng bỏ qua — thấy ${cacDong.length}: ${JSON.stringify(cacDong)}`);
  assert.equal(existsSync(mt.khoa), false, "khoá lượt đã nhả");
  assert.ok(!r.stderr.includes("JOB "), `không in dòng ghim: ${r.stderr}`);
  rmSync(mt.home, { recursive: true, force: true });
});

test("BT12 cổng S06 ca 3: tệp quyền vắng → 0 lời gọi, thoát 1, một dòng lý do, khoá nhả, không ghim", () => {
  const mt = moiTruong();
  const r = mt.chay({ QUYEN_THU_TEP: join(mt.home, "khong-ton-tai.json") });
  assert.equal(r.status, 1, `thoát 1 fail-closed (được ${r.status}): ${r.stderr}`);
  assert.equal(mt.soLgoiThu(), 0, `0 lời gọi bộ thu — có ${mt.soLgoiThu()}`);
  const cacDong = ((r.stdout ?? "") + (r.stderr ?? "")).split("\n").filter((d) => d.includes("quyen-thu S06 lỗi") && d.includes("quyen-vang"));
  assert.equal(cacDong.length, 1, `một dòng lý do — thấy ${cacDong.length}`);
  assert.equal(existsSync(mt.khoa), false, "khoá lượt đã nhả");
  assert.ok(!r.stderr.includes("JOB "), `không in dòng ghim: ${r.stderr}`);
  rmSync(mt.home, { recursive: true, force: true });
});

test("BT12 cổng S06 ca 4: tệp quyền quá 24 giờ → như tệp vắng, thoát 1, khoá nhả", () => {
  const mt = moiTruong();
  const tep = join(mt.home, "quyen-cu.json");
  writeFileSync(tep, JSON.stringify({ schemaVersion: 1, phat_luc: new Date(Date.now() - 25 * 3600 * 1000).toISOString(), nguon: { S06: { chay: true, ly_do: "", don_vi: [] } } }));
  const r = mt.chay({ QUYEN_THU_TEP: tep });
  assert.equal(r.status, 1, `thoát 1 (được ${r.status}): ${r.stderr}`);
  assert.equal(mt.soLgoiThu(), 0, "0 lời gọi bộ thu");
  const cacDong = ((r.stdout ?? "") + (r.stderr ?? "")).split("\n").filter((d) => d.includes("quyen-thu S06 lỗi") && d.includes("quyen-qua-han"));
  assert.equal(cacDong.length, 1, `một dòng lý do — thấy ${cacDong.length}`);
  assert.equal(existsSync(mt.khoa), false, "khoá lượt đã nhả");
  rmSync(mt.home, { recursive: true, force: true });
});

test("BT12 cổng S06 ca chung: có dấu dừng ngày mà tệp quyền vắng → vẫn thoát 0 như nay", () => {
  const mt = moiTruong();
  mkdirSync(mt.markDir, { recursive: true });
  writeFileSync(join(mt.markDir, `thu-so-s06-dung-ngay-${NGAY}`), NGAY);
  const r = mt.chay({ QUYEN_THU_TEP: join(mt.home, "khong-ton-tai.json") });
  assert.equal(r.status, 0, `dấu dừng thắng cổng — thoát 0 (được ${r.status}): ${r.stderr}`);
  assert.equal(mt.soLgoiThu(), 0, "không gọi bộ thu");
  rmSync(mt.home, { recursive: true, force: true });
});
