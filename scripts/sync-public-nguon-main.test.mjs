// PB39 đẩy công khai chỉ từ main (data-api-day-cong-khai-tu-main) — tools/sync-public.sh chỉ đưa ra hai kho công khai nội
// dung của main vừa fetch từ origin, đứng nhánh nào cũng vậy.
// Mọi lượt chạy trên kho git giả trong thư mục tạm: origin.git và hai kho công khai giả là kho bare cục bộ; hai địa chỉ kho
// thật được đổi hướng sang kho giả bằng url.<kho giả>.insteadOf trong môi trường của lượt, GIT_ALLOW_PROTOCOL=file chặn mọi
// giao thức mạng của git, shim gh/curl/ssh ghi nhật ký rồi thoát 1. Không DB, không mạng, không ghi vào kho thật.
// SYNC_PUBLIC_SH=<tệp> chạy cùng bộ ca trên một bản script khác (probe bản PB36 của hồ sơ dùng biến này).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, copyFileSync, chmodSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const GOC = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const SH = process.env.SYNC_PUBLIC_SH ?? join(GOC, "tools/sync-public.sh");
const URL_DATA_API = "https://github.com/phanlemanh/vnre-data-api.git";
const URL_APP = "https://github.com/phanlemanh/onehub-invest-app.git";
const CHUA_GOP = "CHUA_GOP";
const LA_ENV = /(^|\/)[^/]*\.env[^/]*$/;

function moiTruong(tmp, pubData, pubApp, shim, shimLog) {
  const env = {};
  for (const [k, v] of Object.entries(process.env)) if (!k.startsWith("GIT_")) env[k] = v;
  const home = join(tmp, "home");
  mkdirSync(home, { recursive: true });
  return {
    ...env,
    HOME: home,
    PATH: `${shim}:${process.env.PATH}`,
    SHIM_LOG: shimLog,
    GIT_CONFIG_GLOBAL: "/dev/null",
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_ALLOW_PROTOCOL: "file",
    GIT_CONFIG_COUNT: "2",
    GIT_CONFIG_KEY_0: `url.file://${pubData}.insteadOf`,
    GIT_CONFIG_VALUE_0: URL_DATA_API,
    GIT_CONFIG_KEY_1: `url.file://${pubApp}.insteadOf`,
    GIT_CONFIG_VALUE_1: URL_APP,
    GIT_AUTHOR_NAME: "pb39-test",
    GIT_AUTHOR_EMAIL: "pb39-test@local.test",
    GIT_COMMITTER_NAME: "pb39-test",
    GIT_COMMITTER_EMAIL: "pb39-test@local.test",
  };
}

const ghi = (goc, tep, chu) => {
  mkdirSync(dirname(join(goc, tep)), { recursive: true });
  writeFileSync(join(goc, tep), chu);
};

// Kho giả: main A trên origin, rồi main B mới hơn (kho làm việc vẫn có origin/main = A); nhánh feat/chua-gop từ A mang mã
// chưa gộp và tệp chưa commit ở data-api/, app/, overlay; hai kho công khai giả mỗi kho có sẵn một commit trên main.
export function dungKhoGia({ originChet = false } = {}) {
  const tmp = mkdtempSync(join(tmpdir(), "pb39-"));
  const origin = join(tmp, "origin.git");
  const seed = join(tmp, "seed");
  const lam = join(tmp, "lam");
  const pubData = join(tmp, "pub-data-api.git");
  const pubApp = join(tmp, "pub-app.git");
  const shim = join(tmp, "shim");
  const shimLog = join(tmp, "shim.log");
  mkdirSync(shim);
  for (const ten of ["gh", "curl", "ssh"]) {
    writeFileSync(join(shim, ten), '#!/bin/sh\necho "$0 $*" >> "$SHIM_LOG"\nexit 1\n');
    chmodSync(join(shim, ten), 0o755);
  }
  writeFileSync(shimLog, "");
  const env = moiTruong(tmp, pubData, pubApp, shim, shimLog);
  const git = (cwd, ...a) => execFileSync("git", a, { cwd, env, encoding: "utf8" }).trim();

  git(tmp, "init", "-q", "--bare", "-b", "main", origin);
  git(tmp, "clone", "-q", origin, seed);
  git(seed, "checkout", "-q", "-b", "main");
  ghi(seed, "data-api/src/contract/openapi.ts", 'export const API_VERSION = "1.0.0";\n');
  ghi(seed, "data-api/README.md", "VNRE Data API — main A\n");
  ghi(seed, "app/x.txt", "app main A\n");
  ghi(seed, "app/.env.example", "KHOA=\n");
  ghi(seed, "tools/public-overlay/app/src/lib/db.ts", "// stub main A\n");
  ghi(seed, "tools/public-overlay/app/.env.overlay", "STUB=1\n");
  git(seed, "add", "-A");
  git(seed, "commit", "-q", "-m", "main A");
  git(seed, "push", "-q", "origin", "main");
  git(tmp, "clone", "-q", origin, lam);
  ghi(seed, "data-api/src/contract/openapi.ts", 'export const API_VERSION = "1.0.1";\n');
  ghi(seed, "data-api/README.md", "VNRE Data API — main B\n");
  ghi(seed, "app/x.txt", "app main B\n");
  git(seed, "add", "-A");
  git(seed, "commit", "-q", "-m", "main B");
  git(seed, "push", "-q", "origin", "main");
  const mainSha = git(tmp, "--git-dir", origin, "rev-parse", "main");

  git(lam, "checkout", "-q", "-b", "feat/chua-gop");
  ghi(lam, "data-api/README.md", `VNRE Data API — ${CHUA_GOP}\n`);
  ghi(lam, "data-api/src/contract/openapi.ts", `export const API_VERSION = "9.9.9-${CHUA_GOP}";\n`);
  ghi(lam, "app/x.txt", `app ${CHUA_GOP}\n`);
  ghi(lam, "app/chi-nhanh.txt", `${CHUA_GOP}\n`);
  ghi(lam, "tools/public-overlay/app/src/lib/db.ts", `// ${CHUA_GOP}\n`);
  git(lam, "add", "-A");
  git(lam, "commit", "-q", "-m", "chua gop");
  for (const tep of ["data-api/chua-luu.txt", "app/chua-luu.txt", "tools/public-overlay/app/chua-luu.txt"]) ghi(lam, tep, `${CHUA_GOP}\n`);

  for (const [bare, tep] of [[pubData, "README.md"], [pubApp, "cu-se-mat.txt"]]) {
    const s = join(tmp, `seed-${tep}`);
    git(tmp, "init", "-q", "--bare", "-b", "main", bare);
    git(tmp, "clone", "-q", bare, s);
    git(s, "checkout", "-q", "-b", "main");
    ghi(s, tep, "lần đẩy trước\n");
    git(s, "add", "-A");
    git(s, "commit", "-q", "-m", "lần đẩy trước");
    git(s, "push", "-q", "origin", "main");
  }
  const dauData = git(tmp, "--git-dir", pubData, "rev-parse", "main");
  if (originChet) git(lam, "remote", "set-url", "origin", `file://${join(tmp, "khong-co", "origin.git")}`);
  return { tmp, origin, lam, pubData, pubApp, shimLog, mainSha, dauData, env, git };
}

export function chayScript(kho, args, shPath = SH) {
  mkdirSync(join(kho.lam, "tools"), { recursive: true });
  copyFileSync(shPath, join(kho.lam, "tools/sync-public.sh"));
  return spawnSync("bash", ["tools/sync-public.sh", ...args], { cwd: kho.lam, env: kho.env, encoding: "utf8", timeout: 60_000 });
}

const raMang = (kho) =>
  readFileSync(kho.shimLog, "utf8").split("\n").filter(Boolean).map((d) => `PB39 ra mạng: ${d}`);

// Chạy khô: ref cục bộ phải mang đúng cây data-api của main trên origin, API_VERSION của main, sha main trên stdout.
export function kiemChayKho(kho, r, { canhBao = true } = {}) {
  const loi = [];
  if (r.status !== 0) return [`PB39 chạy khô thoát ${r.status}: ${r.stderr}`];
  const g = (...a) => kho.git(kho.lam, ...a);
  const cay = g("rev-parse", "refs/sync-public/chay-kho^{tree}");
  const cayMain = kho.git(kho.tmp, "--git-dir", kho.origin, "rev-parse", "main:data-api");
  if (cay !== cayMain) loi.push(`PB39 cây data-api khác main: ${cay} ≠ ${cayMain}`);
  const loiCommit = g("log", "-1", "--format=%B", "refs/sync-public/chay-kho");
  if (!loiCommit.includes("1.0.1") || loiCommit.includes(CHUA_GOP)) loi.push(`PB39 API_VERSION khác main: ${loiCommit.trim()}`);
  if (!r.stdout.includes(kho.mainSha)) loi.push("PB39 thiếu sha main trên stdout");
  if (canhBao && !(r.stdout.includes("cảnh báo") && r.stdout.includes("feat/chua-gop"))) loi.push("PB39 thiếu cảnh báo nhánh");
  if (!canhBao && r.stdout.includes("cảnh báo")) loi.push("PB39 cảnh báo khi đứng đúng main");
  return [...loi, ...raMang(kho)];
}

// origin không tới được: dừng, không ref, stderr mang lời lỗi của bước fetch.
export function kiemFetchLoi(kho, r) {
  const coRef = spawnSync("git", ["rev-parse", "-q", "--verify", "refs/sync-public/chay-kho"], { cwd: kho.lam, env: kho.env }).status === 0;
  if (r.status === 0 || coRef || !/fatal: .*origin|does not appear to be a git repository/.test(r.stderr)) {
    return [`PB39 fetch lỗi mà không dừng: thoát ${r.status}, ref ${coRef ? "có" : "không"}`];
  }
  return raMang(kho);
}

const lsTree = (kho, gitDir, rev, tienTo = "") => {
  const m = new Map();
  const ra = kho.git(kho.tmp, "--git-dir", gitDir, "ls-tree", "-r", rev, ...(tienTo ? [tienTo] : []));
  for (const dong of ra.split("\n").filter(Boolean)) {
    const [dau, duong] = dong.split("\t");
    m.set(tienTo ? duong.slice(tienTo.length + 1) : duong, dau.split(" ")[2]);
  }
  return m;
};

// Đẩy thường: kho data-api giả nhận cây main:data-api lên đầu cũ; kho app giả nhận main:app phủ overlay của main, bỏ *.env*.
export function kiemDayKho(kho, r) {
  if (r.status !== 0) return [`PB39 đẩy thoát ${r.status}: ${r.stderr}`];
  const loi = [];
  const cayMain = kho.git(kho.tmp, "--git-dir", kho.origin, "rev-parse", "main:data-api");
  const cay = kho.git(kho.tmp, "--git-dir", kho.pubData, "rev-parse", "main^{tree}");
  if (cay !== cayMain) loi.push(`PB39 cây data-api khác main: ${cay} ≠ ${cayMain}`);
  const cha = kho.git(kho.tmp, "--git-dir", kho.pubData, "rev-parse", "main^");
  if (cha !== kho.dauData) loi.push(`PB39 cha kho data-api sai: ${cha} ≠ ${kho.dauData}`);

  const app = lsTree(kho, kho.origin, "main", "app");
  const ovl = lsTree(kho, kho.origin, "main", "tools/public-overlay/app");
  if (![...app.keys(), ...ovl.keys()].some((d) => LA_ENV.test(d))) loi.push("PB39 fixture thiếu tệp .env");
  const kyVong = new Map([...app, ...ovl].filter(([d]) => !LA_ENV.test(d)));
  const thuc = lsTree(kho, kho.pubApp, "main");
  for (const [d, b] of kyVong) if (thuc.get(d) !== b) loi.push(`PB39 kho app lệch cây main: ${d}`);
  for (const [d, b] of thuc) {
    if (LA_ENV.test(d)) loi.push(`PB39 lọc .env hỏng: ${d}`);
    else if (kyVong.get(d) !== b) loi.push(`PB39 kho app lệch cây main: ${d}`);
    if (kho.git(kho.tmp, "--git-dir", kho.pubApp, "cat-file", "-p", b).includes(CHUA_GOP)) loi.push(`PB39 kho app mang mã chưa gộp: ${d}`);
  }
  const loiApp = kho.git(kho.tmp, "--git-dir", kho.pubApp, "log", "-1", "--format=%B", "main");
  if (!loiApp.includes(kho.mainSha.slice(0, 9))) loi.push(`PB39 lời commit app thiếu sha main: ${loiApp.trim()}`);
  return [...loi, ...raMang(kho)];
}

// Rào: lượt test không ghi vào kho thật chứa tệp này (script chỉ ghi ref dưới refs/sync-public/).
const chupKhoThat = () =>
  ["for-each-ref refs/sync-public", "config --list --local"]
    .map((c) => spawnSync("git", ["-C", GOC, ...c.split(" ")], { encoding: "utf8" }).stdout)
    .join("\n--\n");
let khoThatTruoc = "";
before(() => {
  assert.ok(existsSync(SH), `PB39 không thấy script dưới test: ${SH}`);
  khoThatTruoc = chupKhoThat();
});
after(() => {
  assert.equal(chupKhoThat(), khoThatTruoc, "PB39 ghi vào kho thật");
});

test("PB39-AC-1 chạy khô từ nhánh chưa gộp dựng cây main", () => {
  const kho = dungKhoGia();
  assert.deepEqual(kiemChayKho(kho, chayScript(kho, ["--chay-kho"])), []);
});

test("PB39-AC-1 đứng main mới không cảnh báo", () => {
  const kho = dungKhoGia();
  kho.git(kho.lam, "checkout", "-q", "main");
  kho.git(kho.lam, "pull", "-q", "--ff-only", "origin", "main");
  assert.deepEqual(kiemChayKho(kho, chayScript(kho, ["--chay-kho"]), { canhBao: false }), []);
});

test("PB39-AC-1 origin không tới được thì dừng", () => {
  const kho = dungKhoGia({ originChet: true });
  assert.deepEqual(kiemFetchLoi(kho, chayScript(kho, ["--chay-kho"])), []);
});

test("PB39-AC-2 đẩy thường tới hai kho giả chỉ nhận cây main", () => {
  const kho = dungKhoGia();
  assert.deepEqual(kiemDayKho(kho, chayScript(kho, [])), []);
});

// AC-3: cài lại từng đường lọt vào bản sao script → thước phải đỏ với đúng thông điệp. Đột biến không áp được (chữ gốc
// không có đúng một lần) thì ném lỗi thay vì lặng lẽ chạy bản lành.
export function dotBien(ten, tu, thanh, shPath = SH) {
  const goc = readFileSync(shPath, "utf8");
  if (goc.split(tu).length !== 2) throw new Error(`PB39 đột biến không áp: ${ten}`);
  const dir = mkdtempSync(join(tmpdir(), "pb39-db-"));
  const ra = join(dir, "sync-public.sh");
  writeFileSync(ra, goc.replace(tu, () => thanh));
  return ra;
}

const DONG_FETCH = `git fetch --quiet origin main || { echo "sync-public: không fetch được origin main — dừng, không dựng, không đẩy gì" >&2; exit 1; }
MAIN="$(git rev-parse 'FETCH_HEAD^{commit}')"`;
const DOT_BIEN = [
  { ten: "cay-tu-head", tu: 'CAY="$(git rev-parse "$MAIN:data-api")"', thanh: 'CAY="$(git rev-parse HEAD:data-api)"', ca: "kho", tin: "PB39 cây data-api khác main" },
  { ten: "api-version-cay-lam-viec", tu: 'git show "$MAIN:data-api/src/contract/openapi.ts" |', thanh: "cat data-api/src/contract/openapi.ts |", ca: "kho", tin: "PB39 API_VERSION khác main" },
  { ten: "app-cay-lam-viec", tu: 'git archive "$MAIN" app | tar -x -C "$TMP"', thanh: `rsync -a --exclude '*.env*' app/ "$TMP/app/"`, ca: "day", tin: "PB39 kho app lệch cây main" },
  { ten: "overlay-cay-lam-viec", tu: 'git archive "$MAIN" tools/public-overlay/app | tar -x -C "$OVL"', thanh: 'mkdir -p "$OVL/tools/public-overlay" && rsync -a tools/public-overlay/app/ "$OVL/tools/public-overlay/app/"', ca: "day", tin: "PB39 kho app lệch cây main: src/lib/db.ts" },
  { ten: "bo-loc-env", tu: `find "$TMP/app" -name '*.env*' -delete`, thanh: "true", ca: "day", tin: "PB39 lọc .env hỏng" },
  { ten: "fetch-loi-ve-head", tu: DONG_FETCH, thanh: 'git fetch --quiet origin main || true\nMAIN="$(git rev-parse HEAD)"', ca: "chet", tin: "PB39 fetch lỗi mà không dừng" },
  { ten: "main-cuc-bo", tu: DONG_FETCH, thanh: `MAIN="$(git rev-parse 'origin/main^{commit}')"`, ca: "kho", tin: "PB39 cây data-api khác main" },
];

test("PB39-AC-3 đột biến đường lọt làm thước đỏ", async (t) => {
  for (const d of DOT_BIEN) await t.test(d.ten, () => {
    const sh = dotBien(d.ten, d.tu, d.thanh);
    const kho = dungKhoGia({ originChet: d.ca === "chet" });
    const r = chayScript(kho, d.ca === "day" ? [] : ["--chay-kho"], sh);
    const loi = d.ca === "day" ? kiemDayKho(kho, r) : d.ca === "chet" ? kiemFetchLoi(kho, r) : kiemChayKho(kho, r);
    assert.ok(loi.some((l) => l.startsWith(d.tin)), `đột biến ${d.ten} không làm thước đỏ «${d.tin}»: ${JSON.stringify(loi)}`);
  });
});
