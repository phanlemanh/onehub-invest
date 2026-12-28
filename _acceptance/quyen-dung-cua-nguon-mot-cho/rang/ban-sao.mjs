// ban-sao.mjs — BT11: bản sao cây mã để phá sổ quyền rồi chạy vật thật trong đó; không bao giờ đụng cây làm việc.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const RANG = path.dirname(fileURLToPath(import.meta.url));
export const GOC = path.resolve(RANG, "../../..");
/** Commit của nhánh chính ngay trước vòng. */
export const SHA_TRUOC = readFileSync(path.join(RANG, "goc.txt"), "utf8").trim();
const YAML = (await import(pathToFileURL(createRequire(path.join(GOC, "pipeline/package.json")).resolve("yaml")).href)).default;

// pipeline không cài tsx: trỏ thẳng bản của app để chạy được trong thư mục nào của cây cũng được.
const TSX = pathToFileURL(createRequire(path.join(GOC, "app/package.json")).resolve("tsx")).href;

const DUONG = ["AGENTS.md", "CONTEXT.md", "docs/ROADMAP.md", "agent/src", "app/src", "app/package.json", "app/tsconfig.json",
  "data-api/src", "data-api/test", "data-api/package.json", "data-api/tsconfig.json", "pipeline", "scripts", "db"];
const SINH = ["pipeline/lib/vocab.generated.mjs", "agent/src/vocab.generated.ts", "app/src/lib/vocab.generated.ts", "data-api/src/contract/vocab.generated.ts"];

const tam = [];
process.on("exit", () => { for (const d of tam) rmSync(d, { recursive: true, force: true }); });
function thuMuc(ten) {
  const d = mkdtempSync(path.join(tmpdir(), `bt11-${ten}-`));
  tam.push(d);
  return d;
}
function noiGoi(d) {
  for (const m of ["app", "data-api", "pipeline"]) {
    const nm = path.join(GOC, m, "node_modules");
    if (!existsSync(nm)) throw new Error(`thiếu ${m}/node_modules — cài trước khi đo`);
    symlinkSync(nm, path.join(d, m, "node_modules"));
  }
  return d;
}
const hoSoCanCu = () => {
  const so = YAML.parse(readFileSync(path.join(GOC, "pipeline/mappings.yaml"), "utf8")).source_rights;
  return [...new Set(so.flatMap((m) => Object.values(m.basis ?? {}).flatMap(Object.values)))].filter((r) => r.startsWith("ho-so:")).map((r) => `_acceptance/${r.slice(6)}/contract.md`);
};

/** Bản sao của cây đang đứng, gồm cả tệp chưa commit. */
export function cayHienTai(ten = "sau") {
  const d = thuMuc(ten);
  const ds = execFileSync("git", ["-C", GOC, "ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", ...DUONG, ...hoSoCanCu()], { maxBuffer: 1 << 26 });
  const goi = execFileSync("tar", ["-C", GOC, "--null", "-T", "-", "-cf", "-"], { input: ds, maxBuffer: 1 << 29 });
  execFileSync("tar", ["-C", d, "-xf", "-"], { input: goi });
  return noiGoi(d);
}
/** Cây của nhánh chính ngay trước vòng. */
export function cayTruoc() {
  const d = thuMuc("truoc");
  const goi = execFileSync("git", ["-C", GOC, "archive", SHA_TRUOC, "--", ...DUONG], { maxBuffer: 1 << 29 });
  execFileSync("tar", ["-C", d, "-xf", "-"], { input: goi });
  assert.ok(!readFileSync(path.join(d, "pipeline/mappings.yaml"), "utf8").includes("source_rights:"), "cây trước vòng đã có sổ quyền — goc.txt sai");
  return noiGoi(d);
}

const bamCay = (d) => {
  const ds = execFileSync("find", [d, "-type", "f", "-not", "-path", "*/node_modules/*"], { encoding: "utf8", maxBuffer: 1 << 26 }).trim().split("\n");
  return new Map(ds.map((f) => [path.relative(d, f), createHash("sha256").update(readFileSync(f)).digest("hex")]));
};

/** Đặt quyền của một ô (danh sách giá trị), bỏ căn cứ của giá trị bị rút. */
export function datQuyen(so, code, loai, giaTri) {
  const m = so.find((x) => x.code === code);
  assert.ok(m, `sổ không có ${code}`);
  m[loai] = giaTri;
  for (const x of Object.keys(m.basis?.[loai] ?? {})) if (!giaTri.includes(x)) delete m.basis[loai][x];
}

/** Bản sao có sổ đổi bằng `sua(so)` rồi sinh lại bằng chính bộ sinh. Chỉ sổ và tệp máy sinh được phép đổi. */
export function caySua(ten, sua) {
  const d = cayHienTai(ten);
  const truoc = bamCay(d);
  const f = path.join(d, "pipeline/mappings.yaml");
  const y = YAML.parse(readFileSync(f, "utf8"));
  sua(y.source_rights);
  writeFileSync(f, YAML.stringify(y));
  const r = spawnSync(process.execPath, [path.join(d, "pipeline/vocab.mjs"), "--root", d, "--write"], { encoding: "utf8" });
  assert.equal(r.status, 0, `bộ sinh phải thoát 0 ở bản «${ten}»: ${r.stderr}`);
  const sau = bamCay(d);
  const doi = [...new Set([...truoc.keys(), ...sau.keys()])].filter((k) => truoc.get(k) !== sau.get(k)).sort();
  assert.deepEqual(doi, ["pipeline/mappings.yaml", ...SINH].sort(), `bản «${ten}» đổi tệp ngoài sổ và tệp máy sinh`);
  return d;
}

/** Chạy một tệp đo trong một cây (`.mts` qua tsx), trả JSON ở dòng cuối. */
export function doTrong(cay, mod, tep, env = {}) {
  const r = spawnSync(process.execPath, [...(tep.endsWith(".mts") ? ["--import", TSX] : []), path.join(RANG, tep)], {
    cwd: path.join(cay, mod), encoding: "utf8", maxBuffer: 1 << 28, timeout: 600_000,
    env: { ...process.env, NODE_ENV: "test", BT11_CAY: cay, ...env },
  });
  const dong = r.stdout.trim().split("\n").filter((l) => l.startsWith("KQ ")).pop();
  if (r.status !== 0 || !dong) throw new Error(`${tep} trong ${path.basename(cay)} thoát ${r.status}: ${r.stderr.slice(-2500)}`);
  return JSON.parse(dong.slice(3));
}

export const tepTam = (ten) => { const d = thuMuc(ten); mkdirSync(d, { recursive: true }); return d; };
