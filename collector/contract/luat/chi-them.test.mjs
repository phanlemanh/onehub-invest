// chi-them.test.mjs — E8 BT4 lần 1 (claudedp-2512-8): lệnh luật chỉ-thêm.
// Dựng repo git tạm: gốc là bảng khuôn rút gọn (chỉ KIEU_TRUONG, import được);
// nhánh làm việc sửa bảng: (a) chỉ thêm khoá mới → thoát 0; (b) đổi kiểu khoá cũ
// → thoát 1 kèm khoá phẳng; (c) xoá khoá cũ → thoát 1; (d) --goc không đọc được
// → thoát 2; (e) có mẫu ở gốc thì dòng «cặp khuôn» đếm đúng.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync, execSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, cpSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const CHI_THEM = fileURLToPath(new URL("./chi-them.mjs", import.meta.url));

const BANG_HOP_DONG = readFileSync(
  fileURLToPath(new URL("../hop-dong.mjs", import.meta.url)),
  "utf8",
);

function dungRepo(bangHopDong, { mau = false, bangLamViec = null } = {}) {
  const goc = mkdtempSync(join(tmpdir(), "chi-them-test-"));
  const git = (args) => execSync(`git ${args}`, { cwd: goc, encoding: "utf8" });
  mkdirSync(join(goc, "collector", "contract", "luat"), { recursive: true });
  // commit gốc: bảng chưa sửa (đúng luồng thực — gốc là bảng trước vòng)
  writeFileSync(join(goc, "collector", "contract", "hop-dong.mjs"), bangHopDong);
  if (mau) {
    mkdirSync(join(goc, "collector", "contract", "mau", "s99-loai-a-v1"), { recursive: true });
    writeFileSync(join(goc, "collector", "contract", "mau", "s99-loai-a-v1", "v1.json"), "{}");
  }
  git('init -q && git config user.email z@l && git config user.name z');
  git('add -A && git commit -qm goc');
  // bảng làm việc ghi SAU commit gốc (--goc HEAD so đĩa với bảng chưa sửa)
  if (bangLamViec !== null) writeFileSync(join(goc, "collector", "contract", "hop-dong.mjs"), bangLamViec);
  const hopDongMoi = join(goc, "collector", "contract", "hop-dong.mjs");
  return { goc, git, hopDongMoi };
}

const chay = (cwd, args) => spawnSync(process.execPath, [CHI_THEM, ...args], { cwd, encoding: "utf8" });

const THEM_NGUON_MOI = `
HOP_DONG.nguon["s99-mau"] = { ma: "S99", city: "vn", schemaVersions: [1], kinds: ["loai-moi"] };
KIEU_TRUONG["s99-mau"] = { "loai-moi": { meta: { "string": ["truong-moi"] }, payload: { "array": ["data"] } } };
`;

test("E8a: chỉ thêm nguồn mới → thoát 0, in dòng chỉ-thêm", () => {
  const { goc, hopDongMoi } = dungRepo(BANG_HOP_DONG, { bangLamViec: BANG_HOP_DONG + THEM_NGUON_MOI });
  const r = chay(goc, ["--goc", "HEAD"]);
  assert.equal(r.status, 0, `phải thoát 0:\n${r.stderr}`);
  assert.match(r.stdout, /gốc [0-9a-f]{40} · [0-9]+ cặp khuôn · [0-9]+ mẫu/);
  assert.ok(!r.stderr.includes("TRÁI LUẬT"), `chỉ-thêm không được đỏ:\n${r.stderr}`);
  rmSync(goc, { recursive: true, force: true });
});

const DOI_KIEU = `
// đổi kiểu: số → chuỗi trên một trường bắt buộc của s16
KIEU_TRUONG["s16-thuoc-tinh"]["mngt-can-chi-tiet"].payload["string"].push("bedroom");
KIEU_TRUONG["s16-thuoc-tinh"]["mngt-can-chi-tiet"].payload["number"] = KIEU_TRUONG["s16-thuoc-tinh"]["mngt-can-chi-tiet"].payload["number"].filter((x) => x !== "bedroom");
`;

test("E8b: đổi kiểu khoá cũ → thoát 1 kèm khoá phẳng cũ → mới", () => {
  const { goc, hopDongMoi } = dungRepo(BANG_HOP_DONG, { bangLamViec: BANG_HOP_DONG + DOI_KIEU });
  const r = chay(goc, ["--goc", "HEAD"]);
  assert.equal(r.status, 1, "đổi kiểu khoá cũ phải thoát 1");
  assert.match(r.stderr, /bedroom.*number.*string/u);
  rmSync(goc, { recursive: true, force: true });
});

test("E8c: xoá trường khỏi bảng kiểu → thoát 1 nêu khoá phẳng", () => {
  const bangGoc = BANG_HOP_DONG;
  const bangLamViec = bangGoc.replace('"bathroom", "bedroom"', '"bedroom"');
  assert.notEqual(bangLamViec, bangGoc, "fixture phải có chuỗi bathroom, bedroom");
  const { goc, hopDongMoi } = dungRepo(bangGoc, { bangLamViec });
  void hopDongMoi;
  const r = chay(goc, ["--goc", "HEAD"]);
  assert.equal(r.status, 1, "xoá trường bắt buộc phải thoát 1");
  assert.match(r.stderr, /bathroom/);
  rmSync(goc, { recursive: true, force: true });
});

test("E8d: gốc không đọc được → thoát 2", () => {
  const { goc } = dungRepo(BANG_HOP_DONG);
  const r = chay(goc, ["--goc", "khong-ton-tai-xyz"]);
  assert.equal(r.status, 2, "gốc hỏng phải thoát 2");
  rmSync(goc, { recursive: true, force: true });
});

test("E8e: có mẫu ở gốc → dòng «cặp khuôn» đếm đúng", () => {
  const { goc } = dungRepo(BANG_HOP_DONG, { mau: true });
  const r = chay(goc, ["--goc", "HEAD"]);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /· [0-9]+ cặp khuôn · [0-9]+ mẫu/);
  assert.ok(!r.stdout.includes("0 cặp mẫu ở gốc"), "có mẫu thì không in «0 cặp mẫu ở gốc»");
  rmSync(goc, { recursive: true, force: true });
});

test("E8f: 0 mẫu ở gốc → in «0 cặp mẫu ở gốc»", () => {
  const { goc } = dungRepo(BANG_HOP_DONG);
  const r = chay(goc, ["--goc", "HEAD"]);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /· 0 mẫu/, `0 mẫu ở gốc phải in rõ:\n${r.stdout}`);
  rmSync(goc, { recursive: true, force: true });
});
