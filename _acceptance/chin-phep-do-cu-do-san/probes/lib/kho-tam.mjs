// kho-tam.mjs — bản chép tạm của kho cho các ca gài lỗi của HT99. Không sửa cây làm việc. Bản chép lấy ở HEAD: tệp chưa commit không có mặt.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, symlinkSync, writeFileSync, chmodSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
/** Tên giả đứng thay tên nguồn; không phải tên nguồn thật nào. */
export const TEN_GIA = "zetatingia";

export function khoTam(nhan = "ht99-") {
  const goc = mkdtempSync(join(tmpdir(), nhan));
  const dir = join(goc, "kho");
  execFileSync("git", ["clone", "--quiet", "--shared", ROOT, dir], { stdio: ["ignore", "ignore", "pipe"] });
  const git = (...a) => execFileSync("git", ["-C", dir, "-c", "user.name=ht99", "-c", "user.email=ht99@local.test", "-c", "core.hooksPath=/dev/null", ...a],
    { encoding: "utf8", stdio: ["pipe", "pipe", "pipe"], maxBuffer: 1 << 28 });
  git("checkout", "--quiet", "--detach", execFileSync("git", ["-C", ROOT, "rev-parse", "HEAD"], { encoding: "utf8" }).trim());
  for (const m of ["pipeline", "collector"]) if (existsSync(join(ROOT, m, "node_modules"))) symlinkSync(join(ROOT, m, "node_modules"), join(dir, m, "node_modules"));
  /** Commit mới nằm ngay trên `cha`, thêm hay đổi các tệp { đường: nội dung }. Không đụng cây đang đứng. */
  const commitTren = (cha, tep) => {
    const env = { ...process.env, GIT_INDEX_FILE: join(goc, `idx-${Math.random().toString(36).slice(2)}`),
      GIT_AUTHOR_NAME: "ht99", GIT_AUTHOR_EMAIL: "ht99@local.test", GIT_COMMITTER_NAME: "ht99", GIT_COMMITTER_EMAIL: "ht99@local.test" };
    const g = (input, ...a) => execFileSync("git", ["-C", dir, ...a], { encoding: "utf8", env, input, stdio: ["pipe", "pipe", "pipe"] }).trim();
    g("", "read-tree", cha);
    for (const [p, nd] of Object.entries(tep)) g("", "update-index", "--add", "--cacheinfo", `100644,${g(nd, "hash-object", "-w", "--stdin")},${p}`);
    return g("", "commit-tree", g("", "write-tree"), "-p", cha, "-m", "commit gai loi cua HT99");
  };
  return { goc, dir, git, commitTren, xoa: () => rmSync(goc, { recursive: true, force: true }) };
}

/** Bộ soát tên giả (đúng mặt ngoài của tin-soat.mjs: đọc mẩu tách bằng NUL ở stdin, xuất soat và napTuDien) và docker giả (bảng nguồn có
 *  đúng một tên TEN_GIA; `ten` rỗng thì cả hai rỗng). Trả biến môi trường cho phép 2 và phép 7. Không chạm DB nào. */
export function moiTruongTenGia(goc, ten = [TEN_GIA]) {
  const b = join(goc, "bin"); mkdirSync(b, { recursive: true });
  const luoi = join(goc, "luoi-gia.mjs");
  writeFileSync(luoi, `import { readFileSync, realpathSync } from "node:fs";
import { pathToFileURL } from "node:url";
export const napTuDien = () => ${JSON.stringify(ten)};
export const soat = (s, td) => td.filter((t) => s.includes(t)).map(() => ({ code: "S99", lop: 1 }));
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) process.exit(soat(readFileSync(0, "utf8"), napTuDien()).length ? 1 : 0);
`);
  writeFileSync(join(b, "docker"), `#!/bin/sh\ncat >/dev/null\n${ten.map((t) => `echo ${t}\n`).join("")}`); chmodSync(join(b, "docker"), 0o755);
  return { TIN_SOAT: luoi, PATH: `${b}:${process.env.PATH}` };
}

/** Chạy một lệnh, gom cả hai luồng ra. */
export const chay = (lenh, args, { cwd, env = {} } = {}) => new Promise((xong) => {
  const p = spawn(lenh, args, { cwd, env: { ...process.env, ...env } }); let out = "";
  p.stdout.on("data", (d) => { out += d; }); p.stderr.on("data", (d) => { out += d; });
  p.on("error", (e) => xong({ ma: 127, out: String(e) })); p.on("close", (ma) => xong({ ma: ma ?? 1, out }));
});

/** Chạy các việc với tối đa `toiDa` việc cùng lúc, giữ thứ tự kết quả. */
export async function songSong(viec, toiDa = 6) {
  const kq = new Array(viec.length); let i = 0;
  await Promise.all(Array.from({ length: Math.min(toiDa, viec.length) }, async () => { while (i < viec.length) { const j = i++; kq[j] = await viec[j](); } }));
  return kq;
}
export const cuoi = (s, n = 600) => s.trim().slice(-n);
