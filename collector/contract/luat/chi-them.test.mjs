// chi-them.test.mjs — E8 BT4 lần 1 (claudedp-2512-8): lệnh luật chỉ-thêm.
// Dựng repo git tạm: gốc là bảng khuôn rút gọn (chỉ KIEU_TRUONG, import được);
// nhánh làm việc sửa bảng: (a) chỉ thêm khoá mới → thoát 0; (b) đổi kiểu khoá cũ
// → thoát 1 kèm khoá phẳng; (c) xoá khoá cũ → thoát 1; (d) --goc không đọc được
// → thoát 2; (e) có mẫu ở gốc thì dòng «cặp khuôn» đếm đúng.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync, execSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, cpSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const CHI_THEM = fileURLToPath(new URL("./chi-them.mjs", import.meta.url));

const BANG_GOC = `export const KIEU_TRUONG = {
  "S99": {
    "loai-a": {
      meta: {
        "string": ["truong-bat-buoc"],
        "any": ["loi"],
      },
      payload: {
        "array": ["data"],
      },
    },
  },
};
`;

function dungRepo(bangLamViec, { mau = false } = {}) {
  const goc = mkdtempSync(join(tmpdir(), "chi-them-test-"));
  const git = (args) => execSync(`git ${args}`, { cwd: goc, encoding: "utf8" });
  mkdirSync(join(goc, "collector", "contract", "luat"), { recursive: true });
  writeFileSync(join(goc, "collector", "contract", "hop-dong.mjs"), BANG_GOC);
  if (mau) {
    mkdirSync(join(goc, "collector", "contract", "mau", "s99-loai-a-v1"), { recursive: true });
    writeFileSync(join(goc, "collector", "contract", "mau", "s99-loai-a-v1", "v1.json"), "{}");
  }
  git('init -q && git config user.email z@l && git config user.name z');
  git('add -A && git commit -qm goc');
  writeFileSync(join(goc, "collector", "contract", "hop-dong.mjs"), bangLamViec);
  return { goc, git };
}

const chay = (cwd, args) => spawnSync(process.execPath, [CHI_THEM, ...args], { cwd, encoding: "utf8" });

test("E8a: chỉ thêm khoá mới → thoát 0, in dòng chỉ-thêm", () => {
  const moi = `export const KIEU_TRUONG = {
  "S99": {
    "loai-a": {
      meta: {
        "string": ["truong-bat-buoc"],
        "any": ["loi"],
      },
      payload: {
        "array": ["data"],
        "object": ["meta"],
      },
    },
    "loai-moi": {
      meta: { "string": ["truong-moi"] },
      payload: { "array": ["data"] },
    },
  },
};
`;
  const { goc } = dungRepo(moi);
  const r = chay(goc, ["--goc", "HEAD"]);
  assert.equal(r.status, 0, `phải thoát 0:\n${r.stderr}`);
  assert.match(r.stdout, /CHỈ THÊM — 0 khoá đổi\/xoá · [1-9] khoá mới/);
  assert.match(r.stdout, /gốc [0-9a-f]{40} · [0-9]+ cặp khuôn · [0-9]+ tệp mẫu/);
  rmSync(goc, { recursive: true, force: true });
});

test("E8b: đổi kiểu khoá cũ → thoát 1 kèm khoá phẳng cũ → mới", () => {
  const moi = `export const KIEU_TRUONG = {
  "S99": {
    "loai-a": {
      meta: {
        "string": ["truong-bat-buoc"],
        "any": ["loi"],
      },
      payload: {
        "object": ["data"],
      },
    },
  },
};
`;
  const { goc } = dungRepo(moi);
  const r = chay(goc, ["--goc", "HEAD"]);
  assert.equal(r.status, 1, "đổi kiểu khoá cũ phải thoát 1");
  assert.match(r.stderr, /S99\/loai-a\/payload\.data: array → object/);
  rmSync(goc, { recursive: true, force: true });
});

test("E8c: xoá khoá cũ → thoát 1", () => {
  const moi = `export const KIEU_TRUONG = {
  "S99": {
    "loai-a": {
      meta: {
        "string": ["truong-bat-buoc"],
        "any": ["loi"],
      },
      payload: {},
    },
  },
};
`;
  const { goc } = dungRepo(moi);
  const r = chay(goc, ["--goc", "HEAD"]);
  assert.equal(r.status, 1, "xoá khoá cũ phải thoát 1");
  assert.match(r.stderr, /→ \(xoá\)/);
  rmSync(goc, { recursive: true, force: true });
});

test("E8d: gốc không đọc được → thoát 2", () => {
  const { goc } = dungRepo(BANG_GOC);
  const r = chay(goc, ["--goc", "khong-ton-tai-xyz"]);
  assert.equal(r.status, 2, "gốc hỏng phải thoát 2");
  rmSync(goc, { recursive: true, force: true });
});

test("E8e: có mẫu ở gốc → dòng «cặp khuôn» đếm đúng", () => {
  const { goc } = dungRepo(BANG_GOC, { mau: true }); // mẫu commit cùng gốc
  const r = chay(goc, ["--goc", "HEAD"]);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /· 1 cặp khuôn · [0-9]+ tệp mẫu/);
  assert.ok(!r.stdout.includes("0 cặp mẫu ở gốc"), "có mẫu thì không in «0 cặp mẫu ở gốc»");
  rmSync(goc, { recursive: true, force: true });
});

test("E8f: 0 mẫu ở gốc → in «0 cặp mẫu ở gốc»", () => {
  const { goc } = dungRepo(BANG_GOC);
  const r = chay(goc, ["--goc", "HEAD"]);
  assert.equal(r.status, 0);
  assert.ok(r.stdout.includes("0 cặp mẫu ở gốc"), `0 mẫu ở gốc phải in rõ:\n${r.stdout}`);
  rmSync(goc, { recursive: true, force: true });
});
