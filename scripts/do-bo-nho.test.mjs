// node --test scripts/do-bo-nho.test.mjs
// HT130 chua-bo-nho-cho-luot-dong-bo: trần bộ nhớ riêng của bước sync-cloud, dòng `BO NHO` của tệp đo, cảnh báo đọc dòng ấy.
// Không DB, không cloud, không nạp pipeline/sync-cloud.mjs. Tệp bọc chạy NGUYÊN trong cây tạm với `node` giả (khuôn
// scripts/cloud-sync-nhip.test.mjs); ca cần Node thật thì vỏ giả chuyển riêng bước sync-cloud sang Node thật với một tệp giả.
// Mỗi tiêu chí có ca `chieu-do`: bản chép bị sửa đúng một chỗ thì cùng phép kiểm phải đỏ.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { appendFileSync, chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import Module from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, test } from "node:test";
import { isDeepStrictEqual } from "node:util";

import { BANG_JOB, TEN_JOB, TIEN_TO } from "./lib/canh-bao/job.mjs";
import { dongGoi } from "./lib/canh-bao/gui.mjs";
import { KHUON_DONG, soan } from "./lib/canh-bao/soan.mjs";
import { docEntries, soat } from "./lib/canh-bao/soat.mjs";
import { lapViec } from "./lib/canh-bao/so-viec.mjs";
import * as XET from "./lib/canh-bao/xet-job.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRATCH = mkdtempSync(path.join(realpathSync(tmpdir()), "do-bo-nho-"));
after(() => rmSync(SCRATCH, { recursive: true, force: true }));
const TEP_BOC = "scripts/cloud-sync.sh";
const TEP_DO = "scripts/lib/do-bo-nho.cjs";
const DONG_GOI = 'job_run cloud-sync sync-cloud node "$ROOT/pipeline/sync-cloud.mjs"';
const MOI_BUOC = [
  "ha-bung-het-han", "sync-cloud", "lam-tuoi-ban-chieu", "lam-tuoi-so-du-an", "refresh-data-flow", "push-ops-facts", "trang-thai-chao",
  "bac-du-lieu", "do-danh-ba-sdt", "do-the-duyet", "mau-soat-cuon-chieu", "do-hang-ngay", "do-lam-giau",
];
const KHUON = /^BO NHO \[cloud-sync\] ma (\d+) giu (\d+) MB tran (\d+) MB ti-le (\d+) rss (\d+) MB don (\d+)$/;

/** Sửa chữ đúng một chỗ; mỏ neo không còn thì báo ngay thay vì cho ca đỏ xanh giả. */
const thay = (cu, moi) => (s) => {
  assert.ok(s.includes(cu), `mỏ neo đã đổi: «${cu.slice(0, 60)}»`);
  return s.replace(cu, () => moi);
};

// Vỏ `node`: ghi «bước<TAB>NODE_OPTIONS» (vắng thì chữ <vắng>) rồi thoát 0. SYNC_THAT=1 thì bước sync-cloud chạy Node thật.
const VO_NODE = `#!/bin/bash
buoc=node
for a in "$@"; do case "$a" in *.mjs) buoc="$(basename "$a" .mjs)"; break;; esac; done
printf '%s\\t%s\\n' "$buoc" "\${NODE_OPTIONS-<vắng>}" >> "$CALLS"
if [ "$buoc" = sync-cloud ] && [ "\${SYNC_THAT:-}" = 1 ]; then exec "$NODE_THAT" "$@"; fi
exit 0
`;
function cay({ ten = "cay", sua, suaDo, boDo = false, sync = "" } = {}) {
  const root = mkdtempSync(path.join(SCRATCH, `${ten}-`));
  const ghi = (rel, chu) => { mkdirSync(path.dirname(path.join(root, rel)), { recursive: true }); writeFileSync(path.join(root, rel), chu); };
  const goc = (rel) => readFileSync(path.join(REPO, rel), "utf8");
  ghi(TEP_BOC, sua ? sua(goc(TEP_BOC)) : goc(TEP_BOC));
  ghi("scripts/lib/job-step.sh", goc("scripts/lib/job-step.sh"));
  if (!boDo) ghi(TEP_DO, suaDo ? suaDo(goc(TEP_DO)) : goc(TEP_DO));
  ghi("pipeline/sync-cloud.mjs", sync);
  ghi(".shim-bin/node", VO_NODE);
  chmodSync(path.join(root, ".shim-bin/node"), 0o755);
  mkdirSync(path.join(root, ".home"), { recursive: true });
  return root;
}
function chayBoc(root, env = {}) {
  const calls = path.join(root, ".calls");
  writeFileSync(calls, "");
  rmSync(path.join(root, "pipeline/logs"), { recursive: true, force: true }); // không còn dấu bước phụ: lượt nào cũng chạy đủ bước
  const r = spawnSync("/bin/bash", [path.join(root, TEP_BOC)], {
    cwd: root, encoding: "utf8", timeout: 60_000,
    env: { PATH: `${path.join(root, ".shim-bin")}:/usr/bin:/bin`, HOME: path.join(root, ".home"), CALLS: calls, NODE_THAT: process.execPath, ...env },
  });
  const goi = readFileSync(calls, "utf8").split("\n").filter(Boolean).map((l) => l.split("\t"));
  return { ma: r.status, ra: r.stdout, loi: r.stderr, goi, dongDo: r.stderr.split("\n").filter((l) => l.startsWith("BO NHO")) };
}
const cuaBuoc = (r, buoc) => r.goi.find(([b]) => b === buoc)?.[1];

/** AC-1: chỉ bước sync-cloud nhận trần và tệp đo; bước khác thấy đúng giá trị có sẵn. Trả chuỗi lỗi, null khi đúng. */
function kiemChiBuocSync(root, { env = {}, tran = 8192, san } = {}) {
  const r = chayBoc(root, { ...env, ...(san === undefined ? {} : { NODE_OPTIONS: san }) });
  if (r.ma !== 0) return `thoát ${r.ma}: ${r.loi}`;
  if (JSON.stringify(r.goi.map(([b]) => b)) !== JSON.stringify(MOI_BUOC)) return `danh sách bước đổi: ${r.goi.map(([b]) => b).join(" ")}`;
  const o = cuaBuoc(r, "sync-cloud");
  if (!o.split(" ").includes(`--max-old-space-size=${tran}`)) return `bước sync-cloud thiếu trần ${tran}: ${o}`;
  if (!o.includes(`--require "${path.join(root, TEP_DO)}"`)) return `bước sync-cloud thiếu tệp đo: ${o}`;
  if (san !== undefined && !o.startsWith(`${san} `)) return `bước sync-cloud mất giá trị có sẵn: ${o}`;
  for (const [b, v] of r.goi) if (b !== "sync-cloud" && v !== (san ?? "<vắng>")) return `bước ${b} nhận NODE_OPTIONS «${v}»`;
  return null;
}

test("HT130-AC-1/chi-buoc-sync: chỉ bước sync-cloud nhận trần 8192 và tệp đo, mười bước còn lại và hai lệnh làm tươi không nhận", () => {
  assert.equal(kiemChiBuocSync(cay()), null);
  const dong = readFileSync(path.join(REPO, TEP_BOC), "utf8").split("\n").filter((l) => l.includes("sync-cloud.mjs\""));
  assert.deepEqual(dong, [DONG_GOI], "dòng gọi sync-cloud phải giữ nguyên từng chữ");
});

test("HT130-AC-1/doi-tran: biến đặt 4096, 6144, 16384 thì trần đổi theo, không in gì", () => {
  for (const v of ["4096", "6144", "16384"]) {
    const root = cay();
    assert.equal(kiemChiBuocSync(root, { env: { CLOUD_SYNC_HEAP_MB: v }, tran: v }), null, v);
    assert.doesNotMatch(chayBoc(root, { CLOUD_SYNC_HEAP_MB: v }).loi, /CLOUD_SYNC_HEAP_MB/, v);
  }
});

test("HT130-AC-1/gia-tri-xau: vắng hay rỗng ra 8192 im lặng; giá trị sai ra 8192 kèm đúng một dòng báo", () => {
  const root = cay();
  for (const [env, baoMay] of [
    [{}, 0], [{ CLOUD_SYNC_HEAP_MB: "" }, 0],
    ...["tám", "-8192", "2048", "4095", "16385", "81920", "08192", "8192MB", "8192 ", "8192.5", "99999999999999999999", "8192\n9000"].map((v) => [{ CLOUD_SYNC_HEAP_MB: v }, 1]),
  ]) {
    assert.equal(kiemChiBuocSync(root, { env }), null, JSON.stringify(env));
    const bao = chayBoc(root, env).loi.split("\n").filter((l) => l.includes("CLOUD_SYNC_HEAP_MB"));
    assert.equal(bao.length, baoMay, `${JSON.stringify(env)}: ${bao.join(" | ")}`);
  }
});

const IN_TRAN = 'import v8 from "node:v8"; console.log("TRAN " + Math.round(v8.getHeapStatistics().heap_size_limit / 1048576));';
test("HT130-AC-1/node-that: tiến trình sync-cloud thật đọc heap_size_limit 8.384 MB", () => {
  const r = chayBoc(cay({ sync: IN_TRAN }), { SYNC_THAT: "1" });
  assert.equal(r.ma, 0, r.loi);
  assert.match(r.ra, /^TRAN 8384$/m);
  assert.equal(r.dongDo.length, 1, r.loi);
  assert.equal(r.dongDo[0].match(KHUON)?.[3], "8384");
});

test("HT130-AC-1/dau-cach: đường kho có dấu cách thì tệp đo vẫn nạp được", () => {
  const r = chayBoc(cay({ ten: "kho co dau cach", sync: IN_TRAN }), { SYNC_THAT: "1" });
  assert.equal(r.ma, 0, r.loi);
  assert.equal(r.dongDo.length, 1, r.loi);
});

test("HT130-AC-1/node-options-co-san: giá trị người chạy đặt sẵn còn hiệu lực ở mọi bước và trả lại nguyên sau bước đồng bộ", () => {
  assert.equal(kiemChiBuocSync(cay(), { san: "--no-warnings --stack-size=900" }), null);
  const r = chayBoc(cay(), { NODE_OPTIONS: "" });
  assert.equal(cuaBuoc(r, "push-ops-facts"), "", "biến có sẵn mà rỗng thì vẫn là rỗng, không bị gỡ");
});

test("HT130-AC-1/chieu-do: bỏ cờ trần, hay quên gỡ biến sau bước, thì đỏ và nêu tên bước", () => {
  assert.match(kiemChiBuocSync(cay({ sua: thay("--max-old-space-size=", "--stack-trace-limit=") })) ?? "", /sync-cloud thiếu trần/);
  assert.match(kiemChiBuocSync(cay({ sua: thay("unset NODE_OPTIONS", ":") })) ?? "", /bước lam-tuoi-ban-chieu nhận NODE_OPTIONS/);
});

// ------------------------------------------------------------------ AC-2: dòng đo ở năm kết cục
const KET_CUC = [
  ["xong", "globalThis.a = 1;", 0],
  ["process.exit(1)", "process.exit(1);", 1],
  ["lỗi ném ra", 'throw new Error("SYNC hỏng");', 1],
  ["promise hỏng", 'Promise.reject(new Error("SYNC hỏng")); await new Promise((r) => setTimeout(r, 50));', 1],
  ["process.exitCode = 1", "process.exitCode = 1;", 1],
  ["process.exit(3)", "process.exit(3);", 3],
];
/** Chép tệp đo (có thể đã sửa) ra chỗ riêng. */
function tepDo(sua) {
  const f = path.join(mkdtempSync(path.join(SCRATCH, "do-")), "do-bo-nho.cjs");
  const goc = readFileSync(path.join(REPO, TEP_DO), "utf8");
  writeFileSync(f, sua ? sua(goc) : goc);
  return f;
}
function chayNode(do_, chu, { co = [], truoc = [] } = {}) {
  const f = path.join(mkdtempSync(path.join(SCRATCH, "con-")), "con.mjs");
  writeFileSync(f, chu);
  const r = spawnSync(process.execPath, [...co, ...truoc.flatMap((t) => ["--require", t]), "--require", do_, f], { encoding: "utf8", timeout: 60_000, env: { PATH: process.env.PATH } });
  return { ma: r.status, ra: r.stdout, loi: r.stderr, dongDo: r.stderr.split("\n").filter((l) => l.includes("BO NHO")) };
}
function kiemNamKetCuc(do_) {
  for (const [ten, chu, ma] of KET_CUC) {
    const r = chayNode(do_, chu);
    if (r.ma !== ma) return `${ten}: mã thoát ${r.ma}, đúng ra ${ma}`;
    if (r.dongDo.length !== 1) return `${ten}: ${r.dongDo.length} dòng đo`;
    const m = r.dongDo[0].match(KHUON);
    if (!m) return `${ten}: dòng đo sai khuôn «${r.dongDo[0]}»`;
    if (Number(m[1]) !== ma) return `${ten}: dòng ghi mã ${m[1]}, mã thật ${ma}`;
  }
  return null;
}

test("HT130-AC-2/ket-cuc: mỗi kết cục in đúng một dòng khớp khuôn, mã trong dòng bằng mã thoát thật", () => {
  assert.equal(kiemNamKetCuc(tepDo()), null);
});

test("HT130-AC-2/so-do: số giữ, trần, tỉ lệ và RSS hợp nhau trên một tiến trình giữ 200 MB", () => {
  const r = chayNode(tepDo(), "const a = []; for (let i = 0; i < 40; i++) a.push(new Array(655360).fill(i + 0.5)); globalThis.a = a;", { co: ["--max-old-space-size=1000"] });
  const [, , giu, tran, tiLe, rss, don] = r.dongDo[0].match(KHUON).map(Number);
  assert.ok(giu >= 180 && giu <= 260, r.dongDo[0]);
  assert.equal(tiLe, Math.round((giu / tran) * 100), r.dongDo[0]);
  assert.ok(tran >= 1000 && tran < 1300 && rss > giu && don > 0, r.dongDo[0]);
});

test("HT130-AC-2/khong-don: tiến trình không dọn rác lần nào vẫn in dòng, với don 0", () => {
  const r = chayNode(tepDo(), "", { co: ["--min-semi-space-size=64", "--max-semi-space-size=64"] });
  assert.match(r.dongDo[0] ?? "", /^BO NHO \[cloud-sync\] ma 0 giu 0 MB tran \d+ MB ti-le 0 rss \d+ MB don 0$/);
});

test("HT130-AC-2/luong-con: luồng con của tiến trình không in thêm dòng nào", () => {
  const f = tepDo();
  const chu = 'import { Worker } from "node:worker_threads"; await new Promise((r) => new Worker("0", { eval: true }).on("exit", r));';
  assert.equal(chayNode(f, chu).dongDo.length, 1);
});

// Đầu ra lỗi là ống mà bên đọc đã đóng: ghi vào đó là EPIPE.
function maKhiOngDut(do_, ma) {
  const f = path.join(mkdtempSync(path.join(SCRATCH, "ong-")), "con.mjs");
  writeFileSync(f, `await new Promise((r) => setTimeout(r, 300)); process.exit(${ma});`);
  const r = spawnSync("/bin/bash", ["-c", 'exec 3>&1; { "$1" --require "$2" "$3" 2>&1 >/dev/null; echo "$?" >&3; } | /usr/bin/true', "_", process.execPath, do_, f], { encoding: "utf8", timeout: 30_000 });
  return Number(r.stdout.trim());
}
test("HT130-AC-2/dau-ra-dong: đầu ra lỗi đã đóng lúc thoát thì mất dòng đo, mã thoát không đổi", () => {
  for (const ma of [0, 3]) assert.equal(maKhiOngDut(tepDo(), ma), ma);
});

test("HT130-AC-2/chieu-do: in hai dòng, thêm một chữ tự do, hay bỏ lưới bắt lỗi lúc ghi thì đỏ", () => {
  const ghi = "fs.writeSync(2, dong);";
  assert.match(kiemNamKetCuc(tepDo(thay(ghi, `${ghi} ${ghi}`))) ?? "", /2 dòng đo/);
  assert.match(kiemNamKetCuc(tepDo(thay(ghi, 'fs.writeSync(2, dong.replace("\\n", " ok\\n"));'))) ?? "", /sai khuôn/);
  assert.notEqual(maKhiOngDut(tepDo(thay(ghi, "process.nextTick(() => {}); try { fs.writeSync(2, dong); } catch { process.exitCode = 9; }")), 0), 0);
});

// ------------------------------------------------------------------ AC-3: phép đo hỏng không làm hỏng lượt
const vaGC = (ham) => `const v8 = require("node:v8"); const G = v8.GCProfiler; v8.GCProfiler = class { constructor() { this.g = new G(); } start() { ${ham === "start" ? 'throw new Error("cấy lúc bật")' : "this.g.start()"}; } stop() { ${ham === "stop" ? 'throw new Error("cấy lúc thoát")' : "return this.g.stop()"}; } };`;
/** Chạy trọn tệp bọc với Node thật ở bước sync-cloud; trả chuỗi lỗi, null khi lượt không bị phép đo làm hỏng. */
function kiemLuotSong(tuyChon, { va, dongBao }) {
  for (const ma of [0, 3]) {
    const root = cay({ ...tuyChon, sync: `${IN_TRAN} console.log("TOI CUOI"); process.exitCode = ${ma};` });
    const env = { SYNC_THAT: "1" };
    if (va) { writeFileSync(path.join(root, "va.cjs"), vaGC(va)); env.NODE_OPTIONS = `--require "${path.join(root, "va.cjs")}"`; }
    const r = chayBoc(root, env);
    if (!/TOI CUOI/.test(r.ra)) return `mã ${ma}: bước sync-cloud không chạy tới cùng (thoát ${r.ma})`;
    if (r.ma !== ma) return `mã ${ma}: tệp bọc thoát ${r.ma}`;
    if (!/^TRAN 8384$/m.test(r.ra)) return `mã ${ma}: mất trần`;
    if (r.goi.length !== MOI_BUOC.length) return `mã ${ma}: các bước sau không chạy đủ`;
    if (JSON.stringify(r.dongDo) !== JSON.stringify(dongBao)) return `mã ${ma}: dòng BO NHO là ${JSON.stringify(r.dongDo)}`;
  }
  return null;
}
const MAT_DO = ["BO NHO [cloud-sync] mất phép đo: không đọc được scripts/lib/do-bo-nho.cjs, lượt vẫn chạy"];
test("HT130-AC-3/tep-vang: tệp đo vắng thì lượt vẫn chạy, vẫn có trần, và có đúng một dòng báo mất phép đo", () => {
  assert.equal(kiemLuotSong({ boDo: true }, { dongBao: MAT_DO }), null);
});
test("HT130-AC-3/loi-luc-bat: bộ ghi dọn rác ném lỗi lúc bật thì lượt giữ nguyên mã thoát, không có dòng đo", () => {
  assert.equal(kiemLuotSong({}, { va: "start", dongBao: [] }), null);
});
test("HT130-AC-3/loi-luc-thoat: bộ ghi dọn rác ném lỗi lúc thoát thì lượt giữ nguyên mã thoát, không có dòng đo", () => {
  assert.equal(kiemLuotSong({}, { va: "stop", dongBao: [] }), null);
});
test("HT130-AC-3/chieu-do: thêm cờ mà không kiểm tệp thì ca tệp vắng đỏ với mã 1", () => {
  assert.match(kiemLuotSong({ boDo: true, sua: thay('if [ -r "$DO_BO_NHO" ]; then', "if true; then") }, { dongBao: MAT_DO }) ?? "", /không chạy tới cùng \(thoát 1\)/);
});

// ------------------------------------------------------------------ AC-5: cảnh báo «Bộ nhớ đồng bộ cloud»
const KHOA = "job-fail:cloud-sync-bo-nho", KHOA_CU = "job-fail:cloud-sync";
const PHUT = 60_000;
// Chữ thật của Node, rút từ một lần tràn thật của mô hình (probes/mo-hinh.mjs, trần 200 MB, 02/01/2027).
const CHU_TRAN = "FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory\n----- Native stack trace -----\n";
const daIn = new Map();
/** Dòng BO NHO do CHÍNH tệp đo in, với số heap giả: tiLe phần trăm của trần 8.384 MB, don = 0 thì không có lần dọn nào. */
function dongDo(tiLe, ma = 0, don = 1) {
  const k = `${tiLe}/${ma}/${don}`;
  if (!daIn.has(k)) {
    const va = path.join(mkdtempSync(path.join(SCRATCH, "va-")), "va.cjs");
    writeFileSync(va, `const v8 = require("node:v8"); const T = 8384 * 1048576; v8.getHeapStatistics = () => ({ heap_size_limit: T });
v8.GCProfiler = class { start() {} stop() { return { statistics: Array(${don}).fill({ gcType: "MarkSweepCompact", afterGC: { heapStatistics: { usedHeapSize: T * ${tiLe / 100} } } }) }; } };`);
    const r = chayNode(path.join(REPO, TEP_DO), `process.exitCode = ${ma};`, { truoc: [va] });
    assert.match(r.dongDo[0] ?? "", KHUON);
    daIn.set(k, `${r.dongDo[0]}\n`);
  }
  return daIn.get(k);
}
/** Một lượt cloud-sync theo khuôn dòng thật của máy thu. `giua` là chữ tiến trình in trước lúc thoát. */
function luot(kieu, ma, giua = "") {
  const chon = { tron: "  kiểu đặt: tang-dan\n  kiểu lượt: tron (đối soát ngày 2027-01-02); trần 1500 s\n", "tang-dan": "  kiểu đặt: tang-dan\n  kiểu lượt: tang-dan; trần 240 s; đổi quá 200000 dòng thì chép trọn\n" };
  chon["doi-kieu"] = `${chon["tang-dan"]}  đổi kiểu: tron (đổi 565000 dòng, quá 200000); trần 1500 s\n`;
  chon["chua-chon"] = "  kiểu đặt: tang-dan\n";
  const ket = ma === 0 ? "sync xong 2027-01-02T00:52:32.765Z (run 20270102005117-7f7373): 2428008 dòng, 32 bảng\n" : ma === 1 ? "SYNC FAIL [stage] 2027-01-02T00:52:32.765Z: 502\n" : "";
  return {
    ma, chu: `JOB STEP [cloud-sync] bước ha-bung-het-han mã 0 giây 0 nhanh 0 luc 2027-01-02T00:51:17Z\nsync bắt đầu 2027-01-02T00:51:17.798Z\n${chon[kieu]}${ket}${giua}` +
      `JOB STEP [cloud-sync] bước sync-cloud mã ${ma} giây 75 nhanh 0 luc 2027-01-02T00:52:32Z\n${ma ? `JOB FAIL [cloud-sync] bước sync-cloud mã ${ma}\n` : ""}lam-tuoi-ban-chieu: còn non (6.3 giờ < 20.0 giờ)\nJOB STEP [cloud-sync] bước do-lam-giau mã 0 giây 4 nhanh 0 luc 2027-01-02T00:56:51Z\n`,
  };
}
const do_ = (kieu, tiLe, ma = 0) => luot(kieu, ma, dongDo(tiLe, ma));
const TRAN = luot("tron", 134, CHU_TRAN);

/** Bộ đẩy với launchd giả chỉ có job cloud-sync; nơi nhận là danh sách việc mở, nhắc, đóng. */
function boDay({ X = XET, chuCu = "", issue = [] } = {}) {
  const nk = mkdtempSync(path.join(SCRATCH, "nk-"));
  const tep = path.join(nk, "cloud-sync.log");
  writeFileSync(tep, chuCu);
  const bang = BANG_JOB.filter((j) => j.ten === "cloud-sync");
  const nhan = `${TIEN_TO}cloud-sync`;
  let may = { runs: chuCu ? 1 : 0, ma: 0 };
  const goiLenh = {
    lietKe: () => [nhan],
    inJob: () => `\tstate = not running\n\truns = ${may.runs}\n\tlast exit code = ${may.runs ? may.ma : "(never exited)"}\n`,
    thuoc: () => ({ ma: 0, ra: "Đồng bộ cloud: ổn — giả\n", loi: "" }),
  };
  let t = Date.parse("2027-01-02T00:00:00Z");
  const o = { tt: null, dieuKien: {}, mo: [], nhac: [], dong: [] };
  for (const k of issue) o.dieuKien[k] = { mo: true, moLuc: new Date(t).toISOString(), baoCuoi: new Date(t).toISOString(), hoiLien: 0, nguon: null };
  o.buoc = (n = 1) => {
    for (let i = 0; i < n; i++) {
      t += 5 * PHUT;
      const j = X.xetJob({ goiLenh, trangThai: o.tt === null ? null : JSON.parse(JSON.stringify(o.tt)), dangMo: new Set(Object.keys(o.dieuKien)), bayGio: new Date(t), thuMucLog: nk, bang, chuaBat: [] });
      const { viec, trangThaiMoi } = lapViec({ do: j.do, khongXet: j.khongXet, trangThaiCu: o.dieuKien, bayGio: new Date(t) });
      o.tt = j.trangThaiMoi;
      o.dieuKien = trangThaiMoi;
      for (const v of viec) o[v.viec].push(v);
    }
  };
  /** Một hay nhiều lượt chạy xong giữa hai lần đẩy; bộ đẩy xét ba lần để luật «hai lần hồi liền mới đóng» kịp đóng. */
  o.luot = (...ds) => {
    for (const l of ds) { appendFileSync(tep, l.chu); may = { runs: may.runs + 1, ma: l.ma }; }
    o.buoc(3);
  };
  /** Tệp trạng thái mất, và nhật ký vừa xoay nên không còn lượt cũ nào để đọc lại. */
  o.matTrangThai = () => { o.tt = null; writeFileSync(tep, ""); };
  o.dangMo = (k = KHOA) => k in o.dieuKien;
  o.viecCua = (viec, k = KHOA) => o[viec].filter((v) => v.khoa === k);
  o.buoc();
  return o;
}
const dongCua = (v) => soan(v).than.split("\n");
const coDong = (v, dau) => dongCua(v).find((l) => l.startsWith(dau));
const LY_DO = {
  "ti-le": (n) => `Lý do: lượt đồng bộ dùng ${n}% trần bộ nhớ`,
  tran: "Lý do: lượt đồng bộ đã tràn bộ nhớ (mã 134)",
  "tu-huy": "Lý do: bước đồng bộ tự huỷ (mã 134), chưa rõ vì sao",
  "khong-do": "Lý do: hai lượt chép trọn liền không đo được bộ nhớ",
};
/** Phiên đã mở cảnh báo bằng một lượt trọn 85%. */
function daMo(tuyChon) {
  const b = boDay(tuyChon);
  b.luot(do_("tron", 85));
  assert.ok(b.dangMo(), "bối cảnh: cảnh báo phải đang mở");
  return b;
}

test("HT130-AC-5/nguong: 69% không mở; 70% mở ngay lượt đầu và nêu tỉ lệ, ở cả ba kiểu lượt và cả lượt hỏng mã 1", () => {
  for (const kieu of ["tron", "tang-dan", "doi-kieu"]) {
    const a = boDay(); a.luot(do_(kieu, 69));
    assert.deepEqual([a.mo.length, a.dangMo()], [0, false], kieu);
    for (const ma of [0, 1]) {
      const b = boDay(); b.luot(do_(kieu, 70, ma));
      assert.deepEqual([b.viecCua("mo").length, b.mo.length], [1, 1], `${kieu} mã ${ma}`);
      assert.equal(coDong(b.mo[0], "Lý do:"), LY_DO["ti-le"](70));
    }
  }
});

test("HT130-AC-5/tran: mã 134 kèm chữ tràn của Node mở ngay và nói đã tràn", () => {
  const b = boDay(); b.luot(TRAN);
  assert.equal(b.viecCua("mo").length, 1);
  assert.equal(coDong(b.viecCua("mo")[0], "Lý do:"), LY_DO.tran);
});

test("HT130-AC-5/tu-huy: mã 134 không có chữ tràn thì mở và nói chưa rõ vì sao; chữ tràn của lượt khác không tính sang", () => {
  const b = boDay(); b.luot(luot("tang-dan", 134));
  assert.equal(coDong(b.viecCua("mo")[0], "Lý do:"), LY_DO["tu-huy"]);
  const c = boDay(); c.luot(luot("tron", 1, CHU_TRAN), luot("tron", 134));
  assert.equal(coDong(c.viecCua("mo")[0], "Lý do:"), LY_DO["tu-huy"]);
});

test("HT130-AC-5/giu: đang mở thì lượt tăng dần 30%, lượt trọn hỏng ở 50%, lượt chưa chọn kiểu, lượt bị ngắt đều giữ", () => {
  for (const [ten, l] of [["tăng dần 30", do_("tang-dan", 30)], ["trọn mã 1 ở 50", do_("tron", 50, 1)], ["chưa chọn kiểu", do_("chua-chon", 20)], ["mã 137", luot("tron", 137)], ["tăng dần thiếu dòng", luot("tang-dan", 0)]]) {
    const b = daMo(); b.luot(l);
    assert.ok(b.dangMo(), ten);
    assert.equal(b.viecCua("dong").length, 0, ten);
  }
});

test("HT130-AC-5/dong: lượt trọn xong 50% thì đóng, lượt đổi kiểu xong 50% thì đóng, 69% cũng đóng", () => {
  for (const l of [do_("tron", 50), do_("doi-kieu", 50), do_("tron", 69)]) {
    const b = daMo(); b.luot(l);
    assert.deepEqual([b.dangMo(), b.viecCua("dong").length], [false, 1]);
  }
  const c = boDay(); c.luot(TRAN); c.luot(do_("tron", 50));
  assert.equal(c.dangMo(), false, "mở vì tràn cũng đóng bằng cùng luật");
});

test("HT130-AC-5/mat-do: đang mở mà lượt trọn xong thiếu dòng đo, hay có don 0, thì giữ", () => {
  for (const l of [luot("tron", 0), luot("tron", 0, dongDo(0, 0, 0)), luot("tron", 0, "BO NHO [cloud-sync] mất phép đo: không đọc được scripts/lib/do-bo-nho.cjs, lượt vẫn chạy\n")]) {
    const b = daMo(); b.luot(l);
    assert.ok(b.dangMo());
    b.luot(l);
    assert.ok(b.dangMo());
    assert.equal(b.viecCua("mo").length, 1);
  }
});

test("HT130-AC-5/khong-do: một lượt trọn không đo được thì chưa mở, hai lượt liền thì mở, xen lượt tăng dần cũng vậy; đo lại được thì đếm lại từ đầu", () => {
  const mat = luot("tron", 0), don0 = luot("tron", 0, dongDo(0, 0, 0));
  const a = boDay(); a.luot(mat);
  assert.equal(a.dangMo(), false);
  a.luot(don0);
  assert.equal(coDong(a.viecCua("mo")[0], "Lý do:"), LY_DO["khong-do"]);
  a.luot(do_("tang-dan", 30)); assert.ok(a.dangMo());
  a.luot(do_("tron", 50)); assert.equal(a.dangMo(), false);
  const b = boDay(); b.luot(mat); b.luot(do_("tang-dan", 30)); b.luot(luot("tang-dan", 0)); b.luot(mat);
  assert.ok(b.dangMo(), "xen tăng dần vẫn là hai lượt trọn liền");
  const c = boDay(); c.luot(mat); c.luot(do_("tron", 50)); c.luot(mat);
  assert.equal(c.dangMo(), false);
  const d = boDay(); d.luot(luot("tang-dan", 0)); d.luot(luot("tang-dan", 0)); d.luot(luot("tang-dan", 0));
  assert.equal(d.dangMo(), false, "lượt tăng dần thiếu dòng không đếm");
});

test("HT130-AC-5/hai-luot: hai lượt giữa hai lần đẩy, lượt đầu 85% và lượt sau tăng dần thì vẫn mở; trọn 50% đứng sau thì không", () => {
  const a = boDay(); a.luot(do_("tron", 85), do_("tang-dan", 30));
  assert.equal(coDong(a.viecCua("mo")[0], "Lý do:"), LY_DO["ti-le"](85));
  const b = boDay(); b.luot(do_("tron", 85), do_("tron", 50));
  assert.equal(b.mo.length, 0);
  const c = boDay(); c.luot(luot("tron", 0), luot("tron", 0));
  assert.ok(c.dangMo(), "hai lượt trọn không đo được trong một lần đọc");
});

test("HT130-AC-5/ngat-137: lượt bị ngắt bằng SIGKILL không mở cảnh báo bộ nhớ", () => {
  const b = boDay(); b.luot(luot("tron", 137));
  assert.equal(b.viecCua("mo").length, 0);
});

test("HT130-AC-5/luot-chet: lượt chết giữa chừng không có dòng kết bước thì số của nó không tính sang lượt sau", () => {
  const chet = { ma: 0, chu: `sync bắt đầu 2027-01-02T00:00:00.000Z\n  kiểu lượt: tron (đối soát ngày 2027-01-02); trần 1500 s\n${dongDo(85)}${CHU_TRAN}` };
  const b = boDay(); b.luot(chet, luot("tang-dan", 134));
  assert.equal(coDong(b.viecCua("mo")[0], "Lý do:"), LY_DO["tu-huy"]);
});

test("HT130-AC-5/mat-trang-thai: mất tệp trạng thái mà cảnh báo đang mở thì giữ, tới khi một lượt trọn xong dưới 70%", () => {
  const b = daMo();
  b.matTrangThai();
  b.buoc(3); assert.ok(b.dangMo());
  b.luot(do_("tang-dan", 30)); assert.ok(b.dangMo());
  b.luot(do_("tron", 50)); assert.equal(b.dangMo(), false);
});

test("HT130-AC-5/lan-doc-dau: lần đọc đầu thấy nhiều lượt cũ không có dòng đo thì không mở; từ lần đọc sau mới đếm", () => {
  const cu = luot("tron", 0).chu.repeat(3);
  const b = boDay({ chuCu: cu });
  assert.equal(b.mo.length, 0);
  b.luot(luot("tron", 0)); assert.equal(b.mo.length, 0);
  b.luot(luot("tron", 0)); assert.equal(b.viecCua("mo").length, 1);
  const c = boDay({ chuCu: `${cu}${do_("tron", 85).chu}` });
  assert.equal(c.viecCua("mo").length, 1, "số đo được trong phần cũ vẫn tính");
});

test("HT130-AC-5/nhac: đang mở vì tỉ lệ mà lượt sau tràn thì nhắc ngay, nói đã tràn; tỉ lệ đổi thì không nhắc thêm", () => {
  const b = daMo(); b.luot(do_("tron", 88));
  assert.equal(b.nhac.length, 0);
  b.luot(TRAN);
  const n = b.viecCua("nhac");
  assert.equal(n.length, 1);
  assert.equal(coDong(n[0], "Lý do:"), LY_DO.tran);
  b.luot(TRAN);
  assert.equal(b.viecCua("nhac").length, 1);
});

test("HT130-AC-5/cloud-sync-cu: cảnh báo cloud-sync sẵn có vẫn mở sau hai lượt hỏng liền, không sớm hơn", () => {
  const b = boDay(); b.luot(TRAN);
  assert.equal(b.dangMo(KHOA_CU), false);
  b.luot(TRAN);
  assert.equal(b.viecCua("mo", KHOA_CU).length, 1);
  assert.match(soan(b.viecCua("mo", KHOA_CU)[0]).tieu_de, /^\[canh-bao\] Job nền thất bại — cloud-sync$/);
});

test("HT130-AC-5/chu: tiêu đề riêng, mọi dòng khớp khuôn đóng, qua bộ soát chữ; tên mới có dòng ở sổ tay người trực", () => {
  assert.ok(!TEN_JOB.includes("cloud-sync-bo-nho"), "tên mới đứng ngoài danh sách tên của «Job nền thất bại»");
  assert.ok(XET.laKhoaVH5(KHOA), "khoá phải được nhận khi chỉ còn issue, mất tệp trạng thái");
  const ENTRIES = docEntries(REPO);
  assert.ok(ENTRIES.length > 0);
  const kd = boDay(); kd.luot(luot("tron", 0)); kd.luot(luot("tron", 0));
  const th = boDay(); th.luot(luot("tron", 134));
  const tr = boDay(); tr.luot(TRAN);
  const ds = [daMo(), kd, th, tr].map((b) => b.viecCua("mo")[0]);
  const dg = daMo(); dg.luot(do_("tron", 50)); ds.push(dg.viecCua("dong")[0]);
  for (const v of ds) {
    const g = soan(v);
    assert.equal(g.tieu_de, "[canh-bao] Bộ nhớ đồng bộ cloud");
    assert.doesNotMatch(`${g.tieu_de}\n${g.than}`, /thất bại|undefined|null|NaN/);
    for (const l of [g.tieu_de, ...g.than.split("\n")]) assert.ok(KHUON_DONG.some((re) => re.test(l)), `dòng lệch khuôn «${l}»`);
    assert.deepEqual(soat([dongGoi(v, g)], ENTRIES).chan, []);
    assert.ok(dongCua(v).includes("Tín hiệu: " + (v.viec === "dong" ? "—" : "BO-NHO")));
    assert.equal(coDong(v, "Lý do:") !== undefined, v.viec !== "dong");
  }
  const rb = readFileSync(path.join(REPO, "docs/ops/canh-bao-day.md"), "utf8");
  assert.equal(rb.split("\n").filter((l) => l.startsWith("| `cloud-sync-bo-nho` |")).length, 1);
});

/** Chép thư mục cảnh báo ra chỗ tạm, sửa một chỗ trong một tệp, nạp bản sửa. */
async function banSua(tep, cu, moi) {
  const d = mkdtempSync(path.join(SCRATCH, "cb-"));
  cpSync(path.join(REPO, "scripts/lib/canh-bao"), d, { recursive: true });
  const f = path.join(d, tep);
  writeFileSync(f, thay(cu, moi)(readFileSync(f, "utf8")));
  return import(path.join(d, "xet-job.mjs"));
}
test("HT130-AC-5/chieu-do: cho lượt tăng dần đóng được, hạ ngưỡng, hay đếm cả lượt cũ ở lần đọc đầu, thì kết quả phải khác", async () => {
  const dongDuoc = await banSua("xet-job.mjs", "l.tron && l.ma === 0 && l.do", "l.ma === 0 && l.do");
  const a = daMo({ X: dongDuoc }); a.luot(do_("tang-dan", 30));
  assert.equal(a.dangMo(), false, "bản sửa phải đóng nhầm");
  const nguong = await banSua("job.mjs", "BO_NHO_MO = 70", "BO_NHO_MO = 69");
  const b = boDay({ X: nguong }); b.luot(do_("tron", 69));
  assert.ok(b.dangMo(), "bản sửa phải mở nhầm ở 69%");
  const demCu = await banSua("xet-job.mjs", "if (lanDau) continue;", "");
  assert.ok(boDay({ X: demCu, chuCu: luot("tron", 0).chu.repeat(3) }).dangMo(), "bản sửa phải mở oan ở lần đọc đầu");
});

// ------------------------------------------------------------------ AC-7: bên đọc nhật ký không lệch vì dòng BO NHO
const TEP_THAT = "_acceptance/chua-bo-nho-cho-luot-dong-bo/probes/nhat-ky-that.txt";
const KHUON_KET = /^(?=JOB STEP \[cloud-sync\] bước sync-cloud mã )/gm;
/** Mọi tệp (trừ test) trong scripts/ và pipeline/ nhắc nhật ký đồng bộ hay biến trỏ nó → phép đọc nào dưới đây phủ nó. */
const BEN_NHAC = {
  "pipeline/cron/com.oneinvest.cloud-sync.plist": "lịch: nơi ghi, không đọc",
  "pipeline/push-ops-facts.mjs": "ops-facts",
  "pipeline/scripts/do-sync-ban-chieu.luot-that.json": "số đo đã lưu, không đọc",
  "scripts/audit-all.sh": "gọi lại check-freshness.mjs",
  "scripts/canh-bao-day/acceptance.mjs": "bo-day",
  "scripts/canh-bao-day/goi-lenh.mjs": "gọi lại check-freshness.mjs",
  "scripts/check-freshness.mjs": "thuoc",
  "scripts/cloud-sync-kieu.mjs": "xem",
  "scripts/lib/canh-bao/doc-nguon.mjs": "bo-day",
  "scripts/lib/canh-bao/job.mjs": "khai tên tệp; đọc ở nhat-ky-luot.mjs, đo ở AC-5",
  "scripts/lib/canh-bao/xet-job.mjs": "chuyển đường tệp cho lệnh thước; phần đọc lượt đo ở AC-5",
  "scripts/thuoc-dang-den-invest-that.mjs": "dang-den",
  "scripts/thuoc-dang-den-invest.mjs": "dang-den",
  "scripts/thuoc-vong-phut/thuoc-vong-phut.mjs": "dang-den",
};
/** Bảy bên đọc trên cùng một đoạn nhật ký. Mỗi phần: `so` lượt đọc được và `ra` là kết quả để so. Không DB thật: `pg` của lệnh xem là bản giả. */
async function baybenDoc(chu) {
  const d = mkdtempSync(path.join(SCRATCH, "doc-"));
  const logs = path.join(d, "pipeline/logs"), tep = path.join(logs, "cloud-sync.log"), env = path.join(d, "cloud.env");
  const now = new Date("2027-01-01T21:55:00.000Z");
  mkdirSync(logs, { recursive: true });
  writeFileSync(tep, chu); utimesSync(tep, now, now);
  writeFileSync(env, "CLOUD_SYNC_KIEU=tang-dan\n", { mode: 0o600 });
  const nap = (rel) => import(path.join(REPO, rel));
  const [cf, kieu, so, den, facts, nguon, nhip] = await Promise.all(["scripts/check-freshness.mjs", "scripts/cloud-sync-kieu.mjs", "pipeline/so-luot-chay/doc.mjs",
    "scripts/thuoc-dang-den-invest.mjs", "pipeline/push-ops-facts.mjs", "scripts/lib/canh-bao/doc-nguon.mjs", "scripts/do-nhip-cloud-sync.mjs"].map(nap));
  const ra = {};
  const r = cf.docCloudSync({ now, env: {}, tep });
  ra.thuoc = { so: cf.dungLuot(chu, now).length, ra: [r, cf.dongCloudSync(r), cf.dungLuot(chu, now)] };
  const dong = [];
  const that = Module._load;
  Module._load = function (ten, ...con) {
    if (ten === "pg") return { Client: class { async connect() {} async end() {} async query() { return { rows: [{ co: null }] }; } } };
    return that.call(this, ten, ...con);
  };
  let ma;
  try { ma = await kieu.chayLenh(["xem"], { tep: env, dbUrl: "gia", logTep: tep, now, out: (l) => dong.push(l), err: (l) => dong.push(l) }); } finally { Module._load = that; }
  assert.equal(ma, 0, dong.join(" | "));
  ra.xem = { so: dong.some((l) => /^lượt gần nhất: tang-dan, mã 0/.test(l)) ? 1 : 0, ra: dong };
  const log = so.docLog(Buffer.from(chu), "cloud-sync");
  const boVi = (ds) => ds.map(({ offset, lineNo, ...x }) => x); // vị trí trong tệp tất nhiên dời; nội dung thì không
  ra["so-luot-chay"] = { so: log.rows.length, ra: [boVi(log.rows), boVi(log.rejects)] };
  ra["dang-den"] = { so: den.docLuotSync(chu).length, ra: den.docLuotSync(chu) };
  const may = (await facts.scheduler({ root: d, probe: async () => "no" })).find((j) => j.id === "cloud-sync");
  ra["ops-facts"] = { so: may.lastLogAt ? 1 : 0, ra: may };
  const th = await nguon.docTinHieu({ cloudSync: tep }, { bayGio: now });
  ra["bo-day"] = { so: th.tinHieu.factsCuoi ? 1 : 0, ra: th };
  const t = nhip.tomTat(chu, { den: now });
  ra.nhip = { so: nhip.docLuot(chu).length, ra: [t, nhip.inTomTat(t)] };
  return ra;
}
const chen = (chu, dong) => chu.replace(KHUON_KET, () => dong);
const lech = (a, b) => Object.keys(a).filter((k) => !isDeepStrictEqual(a[k], b[k]));

test("HT130-AC-7/bay-ben-doc: bảy bên đọc cho cùng kết quả trên đoạn nhật ký thật có và không có dòng BO NHO", async () => {
  const chu = readFileSync(path.join(REPO, TEP_THAT), "utf8");
  for (const [ten, re] of [["lượt trọn", /^ {2}kiểu lượt: tron/m], ["lượt tăng dần", /^ {2}kiểu lượt: tang-dan/m], ["lượt hỏng", /^SYNC FAIL /m]]) assert.match(chu, re, `đoạn mẫu thiếu ${ten}`);
  const co = chen(chu, dongDo(56));
  assert.equal(co.split("\n").filter((l) => KHUON.test(l)).length, chu.match(KHUON_KET).length, "mỗi dòng kết bước có đúng một dòng đo đứng trước");
  const [a, b] = [await baybenDoc(chu), await baybenDoc(co)];
  assert.equal(Object.keys(a).length, 7);
  for (const k of Object.keys(a)) assert.ok(a[k].so > 0, `${k} không đọc được lượt nào`);
  for (const k of Object.keys(a)) assert.deepEqual(b[k], a[k], k);
});

test("HT130-AC-7/danh-sach: mọi tệp nhắc nhật ký đồng bộ đều nằm trong danh sách viết trước", () => {
  const tim = (rieng) => spawnSync("git", ["-C", REPO, "grep", "-lE", "cloud-sync\\.log|CLOUD_SYNC_LOG|duongLogMacDinh", "--", ...rieng], { encoding: "utf8" }).stdout.split("\n").filter(Boolean);
  const nay = tim(["scripts", "pipeline"]).filter((t) => !/\.test\.m?js$/.test(t)).sort();
  assert.deepEqual(nay, Object.keys(BEN_NHAC).sort());
});

test("HT130-AC-7/chieu-do: dòng chèn mang chữ «JOB STEP» thì có bên đọc lệch", async () => {
  const chu = readFileSync(path.join(REPO, TEP_THAT), "utf8");
  const sai = lech(await baybenDoc(chu), await baybenDoc(chen(chu, `JOB STEP [cloud-sync] ${dongDo(56)}`)));
  assert.ok(sai.includes("so-luot-chay"), `bên lệch: ${sai.join(", ") || "không có"}`);
});
