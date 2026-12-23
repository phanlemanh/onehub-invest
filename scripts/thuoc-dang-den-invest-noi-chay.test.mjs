// HT86 thuoc-tt1-theo-chu-giu-cho — phần KHÔNG cần DB, nên chạy ở mọi nơi: AC-3 (mã giữ chỗ trong điều kiện hiện của cổng), AC-5 (máy
// không có nơi dựng DB thì từng ca DB của thước bỏ qua có tên), AC-6 (tệp test tự thoát trước khi khai ca phải có tên trong danh sách).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

import { rutVisible, veThay } from "./thuoc-dang-den-invest-visible.mjs";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(DIR, "..");
const TEP_DB = path.join(DIR, "thuoc-dang-den-invest.db.test.mjs");
const tam = [];
const lam = (ten) => { const d = mkdtempSync(path.join(tmpdir(), ten)); tam.push(d); return d; };
after(() => { for (const d of tam) rmSync(d, { recursive: true, force: true }); });

// ---------- AC-3 ----------

const TEP_APP = ["offers-filters.ts", "vocab.generated.ts", "offers-public.ts"];
/** Bản sao ba tệp app mà bộ rút đọc, với offers-public.ts qua `doi`. */
function banSaoApp(doi) {
  const goc = lam("ht86-app-");
  mkdirSync(path.join(goc, "app/src/lib"), { recursive: true });
  for (const t of TEP_APP) cpSync(path.join(ROOT, "app/src/lib", t), path.join(goc, "app/src/lib", t));
  const tep = path.join(goc, "app/src/lib/offers-public.ts");
  const cu = readFileSync(tep, "utf8");
  const moi = doi(cu);
  assert.notEqual(moi, cu, "bản sao không đổi gì: mẫu thay đã lạc hậu");
  writeFileSync(tep, moi);
  return goc;
}

test("HT86-AC-3 VISIBLE thay hết mã giữ chỗ, và vế diện tích của câu đo đúng câu của cổng", () => {
  const v = rutVisible();
  assert.doesNotMatch(v, /__[A-Z]|\$\{/);
  const dai = veThay(readFileSync(path.join(ROOT, "app/src/lib/offers-public.ts"), "utf8")).get("__DIEN_TICH__");
  assert.match(dai, /offer_area_band/);
  assert.ok(v.includes(dai), "VISIBLE đã thay không mang vế dải");
  assert.ok(readFileSync(path.join(ROOT, "pipeline/sql/460_thuoc-do-tre.sql"), "utf8").includes(dai), "vế diện tích của 460_thuoc-do-tre.sql lệch cổng");
});

test("HT86-AC-3 chiều đỏ: cổng thêm mã giữ chỗ lạ, hay mất vế thay → lỗi nêu tên mã", () => {
  const la = banSaoApp((s) => s.replace("AND __DIEN_TICH__ AND", "AND __DIEN_TICH__ AND __LA__ AND"));
  assert.throws(() => rutVisible(la), /mã giữ chỗ chưa biết thay: __LA__$/);
  const mat = banSaoApp((s) => s.replace('.replaceAll("__DIEN_TICH__", co ? DIEN_TICH_DAI : DIEN_TICH_CU)', ""));
  assert.throws(() => rutVisible(mat), /mã giữ chỗ chưa biết thay: __DIEN_TICH__$/);
});

test("HT86-AC-3 câu đo giữ nguyên ba phần chiếu mà thước vòng phút BT22 vá để lấy từng tin", () => {
  const bt22 = readFileSync(path.join(ROOT, "scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs"), "utf8");
  const va = [...bt22.slice(bt22.indexOf("function sql460TungTin()")).matchAll(/^ {4}\["(SELECT [^"]+)", "SELECT /gm)].map((m) => m[1]);
  assert.equal(va.length, 3, "không đọc được ba chỗ vá của BT22");
  const sql = readFileSync(path.join(ROOT, "pipeline/sql/460_thuoc-do-tre.sql"), "utf8");
  assert.deepEqual(va.filter((s) => sql.split(s).length !== 2), []);
});

// ---------- AC-5 ----------

/** Tên ca khai trong tệp, đọc từ mã: `ca("…"` và ma trận `ca(\`…${ten}…\``. */
function tenCaKhai(tep = TEP_DB) {
  const src = readFileSync(tep, "utf8");
  const thang = [...src.matchAll(/^ca\("((?:[^"\\]|\\.)*)"/gm)].map((m) => m[1]);
  const moc = src.slice(src.indexOf("const DOT_BIEN_MOC = ["));
  const maTran = [...moc.slice(0, moc.indexOf("\n];")).matchAll(/^ {2}\["([^"]+)".*\["(\w+)"\]\],$/gm)].map((m) => `HT86-AC-2 chiều đỏ: ${m[1]} → ca đỏ nêu «${m[2]}»`);
  assert.equal(maTran.length, 3, "ma trận đột biến mốc không còn ba dòng");
  assert.doesNotMatch(src, /^\s*test\(/m, "ca DB phải khai bằng ca(…), không test(…) trần");
  return [...thang, ...maTran];
}

// Ghi mọi lần mở socket TCP của tiến trình con ra tệp: «không kết nối nào» đo bằng đếm, không suy từ mã thoát.
const GHI_SOCKET = `import net from "node:net"; import { appendFileSync } from "node:fs";
const cu = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (...a) { appendFileSync(process.env.HT86_SOCKET, "noi\\n"); return cu.apply(this, a); };`;

/** Chạy một tệp test ở tiến trình con với môi trường tối thiểu (không CI, không GITHUB_ACTIONS). */
function chayTep(tep, env = {}) {
  const d = lam("ht86-con-");
  writeFileSync(path.join(d, "socket.mjs"), GHI_SOCKET);
  writeFileSync(path.join(d, "noi.txt"), "");
  const r = spawnSync(process.execPath, ["--import", pathToFileURL(path.join(d, "socket.mjs")).href, "--test-reporter=tap", tep], {
    encoding: "utf8", timeout: 120_000, cwd: ROOT,
    env: { PATH: process.env.PATH, HOME: process.env.HOME, HT86_SOCKET: path.join(d, "noi.txt"), ...env },
  });
  return { ma: r.status, out: r.stdout + r.stderr, noi: readFileSync(path.join(d, "noi.txt"), "utf8").split("\n").filter(Boolean).length };
}

/** Phép kiểm AC-5 trên đầu ra tap: mọi ca khai có dòng SKIP kèm lý do, không ca nào chạy. */
function kiemBoQua(r, ten) {
  const loi = [];
  const dong = r.out.split("\n").map((l) => l.replaceAll("\\#", "#"));
  for (const t of ten) if (!dong.some((l) => /^ok \d+ - /.test(l) && l.includes(`- ${t} # SKIP không có nơi dựng DB thử`))) loi.push(`thiếu tên ca: ${t}`);
  const so = (k) => Number(new RegExp(`^# ${k} (\\d+)$`, "m").exec(r.out)?.[1] ?? NaN);
  if (so("skipped") !== ten.length) loi.push(`skipped ${so("skipped")} ≠ ${ten.length}`);
  if (so("pass") !== 0 || so("fail") !== 0) loi.push(`có ca chạy: pass ${so("pass")}, fail ${so("fail")}`);
  if (r.ma !== 0) loi.push(`thoát ${r.ma}`);
  if (r.noi !== 0) loi.push(`mở ${r.noi} kết nối`);
  return loi;
}

test("HT86-AC-5 không có nơi dựng DB: từng ca DB của thước bỏ qua có tên và lý do, không mở kết nối nào", () => {
  const ten = tenCaKhai();
  assert.ok(ten.length >= 20, `chỉ rút được ${ten.length} tên ca`);
  assert.deepEqual(kiemBoQua(chayTep(TEP_DB), ten), []);
});

test("HT86-AC-5 URL oneinvest bị từ chối trước kết nối đầu; đối chứng: DB thử thì có mở kết nối", () => {
  const chung = chayTep(TEP_DB, { DATABASE_URL: "postgres://127.0.0.1:1/oneinvest" });
  assert.equal(chung.ma, 2, chung.out);
  assert.match(chung.out, /từ chối — DB 'oneinvest' không phải DB thử/);
  assert.equal(chung.noi, 0);
  const thu = chayTep(TEP_DB, { DATABASE_URL: "postgres://127.0.0.1:1/oneinvest_suite_x" });
  assert.ok(thu.noi > 0, "bộ đếm kết nối không đếm được gì");
  assert.notEqual(thu.ma, 0);
});

test("HT86-AC-5 chiều đỏ: tệp trả lại lối thoát sớm → đỏ «thiếu tên ca»", () => {
  const g = lam("ht86-som-");
  mkdirSync(path.join(g, "scripts"));
  for (const t of readdirSync(DIR)) if (t !== path.basename(TEP_DB)) symlinkSync(path.join(DIR, t), path.join(g, "scripts", t));
  for (const t of ["pipeline", "app"]) symlinkSync(path.join(ROOT, t), path.join(g, t));
  const src = readFileSync(TEP_DB, "utf8");
  const moi = src.replace("const ca = (ten, fn) =>", "if (NOI.boQua) process.exit(0);\nconst ca = (ten, fn) =>");
  assert.notEqual(moi, src);
  const tep = path.join(g, "scripts", path.basename(TEP_DB));
  writeFileSync(tep, moi);
  const ten = tenCaKhai();
  const loi = kiemBoQua(chayTep(tep), ten);
  assert.equal(loi.filter((l) => l.startsWith("thiếu tên ca")).length, ten.length, loi.join("\n"));
});

// ---------- AC-6 ----------

// Tệp được phép tự thoát khi thiếu DB. Cả hai chạy thật ở lượt chấm (bước scripts dựng DB thử), chỉ vắng trên GitHub.
const KHAI_TU_THOAT = {
  "check-freshness.test.mjs": "chạy thật ở bước scripts của lượt chấm; trên GitHub job không cấp DB thử",
  "nhip-song-db.test.mjs": "chạy thật ở bước scripts của lượt chấm; trên GitHub job không cấp DB thử",
};

const ts = createRequire(path.join(ROOT, "app/package.json"))("typescript");

/**
 * Tệp có tự thoát êm ở mức tệp không, đọc trên cây cú pháp: `process.exit()` trống, mã 0 hay mã tính ra lúc chạy; gọi thẳng, qua hàm
 * khai trong tệp, hay qua `chotDbThu({ khiThieu: "bo-qua" })`. Mã khác 0 viết thẳng thì bộ chạy test tự đỏ, không tính. Thân hàm chỉ
 * xét khi hàm được gọi ở mức tệp; chuỗi mẫu và thân ca không tính. Không bắt tệp bọc ca trong `if` rồi im lặng.
 */
function tuThoat(src) {
  const goc = ts.createSourceFile("t.mjs", src, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const ham = new Map();
  const laHam = (n) => ts.isFunctionDeclaration(n) || ts.isFunctionExpression(n) || ts.isArrowFunction(n) || ts.isMethodDeclaration(n);
  (function gom(n) {
    if (ts.isFunctionDeclaration(n) && n.name) ham.set(n.name.text, n.body);
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer && laHam(n.initializer)) ham.set(n.name.text, n.initializer.body);
    ts.forEachChild(n, gom);
  })(goc);
  const daXet = new Set();
  const xet = (n) => {
    if (laHam(n)) return false;
    if (ts.isCallExpression(n)) {
      const ten = n.expression.getText(goc);
      const a = n.arguments[0];
      if (ten === "process.exit" && !(a && ts.isNumericLiteral(a) && a.text !== "0")) return true;
      if (ten === "chotDbThu" && a && /khiThieu:\s*["']bo-qua["']/.test(a.getText(goc))) return true;
      if (ham.has(ten) && !daXet.has(ten)) {
        daXet.add(ten);
        if (xetThan(ham.get(ten))) return true;
      }
    }
    return ts.forEachChild(n, (x) => xet(x) || undefined) ?? false;
  };
  const xetThan = (than) => xet(than);
  return xet(goc);
}

const quet = (tep) => tep.filter(([, src]) => tuThoat(src)).map(([ten]) => ten).sort();
const tepThat = () => readdirSync(DIR).filter((t) => t.endsWith(".test.mjs")).map((t) => [t, readFileSync(path.join(DIR, t), "utf8")]);

test("HT86-AC-6 tệp tự thoát phải khai: tập quét được bằng đúng danh sách", () => {
  assert.deepEqual(quet(tepThat()), Object.keys(KHAI_TU_THOAT).sort(), "tệp test tự thoát trước khi khai ca — cho từng ca `skip` kèm lý do, hoặc khai tên ở KHAI_TU_THOAT");
});

test("HT86-AC-6 chiều đỏ: bốn dạng thoát, mỗi dạng cấy một tệp thì quét nêu đúng tên; đối chứng không bị bắt", () => {
  const ca = 'test("x", () => {});';
  const CAY = {
    "thang-0.test.mjs": `if (!process.env.DB) { console.log("bỏ qua"); process.exit(0); }\n${ca}`,
    "trong.test.mjs": `if (!process.env.DB) process.exit();\n${ca}`,
    "ham-phu.test.mjs": `const dung = () => { process.exit(0); };\nfunction kiem() { if (!process.env.DB) dung(); }\nkiem();\n${ca}`,
    "chot.test.mjs": `const URL_DB = chotDbThu({ ten: "x", khiThieu: "bo-qua" });\n${ca}`,
  };
  for (const [ten, src] of Object.entries(CAY)) assert.deepEqual(quet([[ten, src]]), [ten]);
  const LANH = {
    "chuoi-mau.test.mjs": "const kich = `if (a) process.exit(0);`;\nconst b = 'process.exit(0)';\n" + ca,
    "than-ca.test.mjs": 'test("x", () => { process.exit(0); });',
    "ma-2.test.mjs": `if (!process.env.DB) process.exit(2);\n${ca}`,
    "ham-khong-goi.test.mjs": `const dung = () => process.exit(0);\n${ca}`,
  };
  for (const [ten, src] of Object.entries(LANH)) assert.deepEqual(quet([[ten, src]]), [], ten);
  const that = tepThat();
  assert.deepEqual(quet([...that, ["thang-0.test.mjs", CAY["thang-0.test.mjs"]]]).filter((t) => !(t in KHAI_TU_THOAT)), ["thang-0.test.mjs"]);
});
