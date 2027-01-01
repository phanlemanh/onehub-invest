// node --test scripts/s01-giua-tuan.test.mjs
// ZC42 (claudedp-2912-4): thứ Tư S01 quét đủ 15 trang thay lượt thử một trang; trang 1 ra 0 thẻ thì lượt báo hỏng.
// Tệp bọc scripts/smoke-daily.sh chạy THẬT trong cây tạm với node, npm, sleep, curl, date giả; không gọi nguồn, không
// mở trình duyệt, không chạm DB. Chọn ca theo tên: --test-name-pattern=ZC42-AC-1 (E1), ZC42-AC-2 (E2), ZC42-AC-3 (E3),
// ZC42-AC-5 (E5). Ca «chiều đỏ» tự dựng bản phá trong thư mục tạm rồi đòi bộ kiểm của ca dương đỏ đúng tên.
// Ca cần ngày bắt đầu thì vá hằng GIUA_TUAN_TU trong BẢN CHÉP ở thư mục tạm; tệp bọc không đọc biến môi trường.
// S01_GIUA_TUAN_TEP_BOC=<tệp> chạy với bản tệp bọc khác. Bản trước vòng (commit 80a754b1d) nằm trong hồ sơ, ở TEP_TRUOC: đối chứng
// «giống hệt bản trước» của AC-2 và hai ca đỏ trước (AC-1 trần một trang; AC-3 thoát 0 với «0 cards»).
// AC-4 (E4): lệnh kiểm chuẩn đầu ra xét lượt Chủ nhật y như khi không có lượt thứ Tư; hàm thật, thư mục bản thu mẫu.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chonBanKiem, docNhip, lietKe } from "./chuan-dau-ra/ban-thu.mjs";
import { xetNhip } from "./chuan-dau-ra/xet.mjs";

const REPO = fileURLToPath(new URL("../", import.meta.url)).replace(/\/$/, "");
const TEP_BOC = process.env.S01_GIUA_TUAN_TEP_BOC || path.join(REPO, "scripts/smoke-daily.sh");
const TEP_TRUOC = path.join(REPO, "_acceptance/s01-quet-them-giua-tuan/truoc/smoke-daily.sh");
const SCRATCH = mkdtempSync(path.join(realpathSync(tmpdir()), "s01-giua-tuan-"));
after(() => rmSync(SCRATCH, { recursive: true, force: true }));

const docTepBoc = () => readFileSync(TEP_BOC, "utf8");
const docTepTruoc = () => readFileSync(TEP_TRUOC, "utf8");

// ---------------------------------------------------------------- bộ lệnh giả --
// node giả chỉ đóng vai cổng vòng đời: ghi lời gọi (tên tệp bỏ đường dẫn và đuôi), thoát theo VONG_DOI_RC.
const NODE_SHIM = `#!/bin/bash
step=""
for a in "$@"; do case "$a" in *.mjs) step="$(basename "$a")"; step="\${step%.*}"; break;; esac; done
# BT12: cổng quyền nay qua quyen-thu.mjs; nhãn giữ tên cũ để phần khẳng định không đổi.
[ "$step" = quyen-thu ] && step=vong-doi
echo "node:\${step:-?} \${*: -1}" >> "$CALLS"
echo "{\\"code\\":\\"X\\",\\"run\\":\\"chay\\",\\"ly_do\\":\\"chay\\"}"
exit "\${VONG_DOI_RC:-0}"
`;
// npm giả ghi lời gọi, đổ toàn bộ môi trường nó nhận được ra ENV_NPM, in đầu ra bộ thu giả (NPM_OUT), thoát theo NPM_RC.
const NPM_SHIM = `#!/bin/bash
echo "npm:$*" >> "$CALLS"
env > "$ENV_NPM"
cat "\${NPM_OUT:-/dev/null}"
exit "\${NPM_RC:-0}"
`;
const SLEEP_SHIM = `#!/bin/bash
echo "sleep $*" >> "$CALLS"
exit 0
`;
const CURL_SHIM = `#!/bin/bash
echo "curl" >> "$CALLS"
exit 0
`;
// Đồng hồ giả chỉ trả lời +%u và +%F theo DATE_U, DATE_F (vắng thì thứ Năm 07/01/2027); còn lại chuyển cho date thật vì
// job_step cũng dùng date.
const DATE_SHIM = `#!/bin/bash
case "\${1:-}" in +%u) echo "\${DATE_U:-4}"; exit 0 ;; +%F) echo "\${DATE_F:-2027-01-07}"; exit 0 ;; esac
exec /bin/date "$@"
`;
// mktemp giả: mktemp của macOS với -t bỏ qua TMPDIR, nên tệp tạm của tệp bọc smoke rơi ngoài thư mục tạm của test.
const MKTEMP_SHIM = `#!/bin/bash
if [ "\${1:-}" = "-t" ]; then exec /usr/bin/mktemp -p "\${TMPDIR:-/tmp}" "\$2.XXXXXX"; fi
exec /usr/bin/mktemp "$@"
`;

/** Dựng cây tạm: tệp bọc (bản chỉ định, có thể vá ngày bắt đầu) + thư viện job-step.sh (luôn từ kho) + tệp giả. */
function cay({ noiDung, batDau } = {}) {
  const root = mkdtempSync(path.join(SCRATCH, "cay-"));
  let chu = noiDung ?? docTepBoc();
  let coHangBatDau = false;
  if (batDau !== undefined) {
    const HANG = /^GIUA_TUAN_TU=".*"$/mu;
    coHangBatDau = HANG.test(chu);
    chu = chu.replace(HANG, `GIUA_TUAN_TU="${batDau}"`);
  }
  mkdirSync(path.join(root, "scripts/lib"), { recursive: true });
  mkdirSync(path.join(root, "collector"), { recursive: true });
  writeFileSync(path.join(root, "scripts/smoke-daily.sh"), chu, { mode: 0o755 });
  copyFileSync(path.join(REPO, "scripts/lib/job-step.sh"), path.join(root, "scripts/lib/job-step.sh"));
  const bin = path.join(root, ".shim-bin");
  mkdirSync(bin);
  for (const [ten, than] of [["node", NODE_SHIM], ["npm", NPM_SHIM], ["sleep", SLEEP_SHIM], ["curl", CURL_SHIM], ["date", DATE_SHIM], ["mktemp", MKTEMP_SHIM]]) {
    writeFileSync(path.join(bin, ten), than, { mode: 0o755 });
  }
  mkdirSync(path.join(root, ".home"), { recursive: true });
  return { root, coHangBatDau };
}

const KHOA_BO_QUA = new Set(["CALLS", "ENV_NPM", "NPM_OUT", "NPM_RC", "VONG_DOI_RC", "DATE_U", "DATE_F", "HOME", "TMPDIR", "PATH", "PWD", "OLDPWD", "_", "SHLVL"]);
/** Môi trường npm giả nhận được, bỏ các khoá của bộ thử (đường dẫn tạm đổi theo cây). */
function docEnv(tep) {
  const o = {};
  for (const l of readFileSync(tep, "utf8").split("\n")) {
    const i = l.indexOf("=");
    if (i > 0 && !KHOA_BO_QUA.has(l.slice(0, i))) o[l.slice(0, i)] = l.slice(i + 1);
  }
  return o;
}

/** Chạy tệp bọc trong cây tạm. TMPDIR riêng để tìm tệp tạm của tệp bọc (đầu ra bộ thu đổi vào đó). */
let lan = 0;
function chay({ root }, { u = "4", f = "2027-01-07", vongDoi = 0, boThu = "", maBoThu = 0, moiTruong = {} } = {}) {
  const n = ++lan;
  const calls = path.join(root, `.calls-${n}`);
  const envNpm = path.join(root, `.env-npm-${n}`);
  const npmOut = path.join(root, `.npm-out-${n}`);
  const tmp = path.join(root, `.tmp-${n}`);
  writeFileSync(calls, "");
  writeFileSync(envNpm, "");
  writeFileSync(npmOut, boThu);
  mkdirSync(tmp, { recursive: true });
  const r = spawnSync("/bin/bash", [path.join(root, "scripts/smoke-daily.sh")], {
    cwd: root,
    encoding: "utf8",
    timeout: 30_000,
    env: {
      PATH: `${root}/.shim-bin:/usr/bin:/bin`,
      HOME: path.join(root, ".home"),
      TMPDIR: tmp,
      CALLS: calls,
      ENV_NPM: envNpm,
      NPM_OUT: npmOut,
      NPM_RC: String(maBoThu),
      VONG_DOI_RC: String(vongDoi),
      DATE_U: u,
      DATE_F: f,
      ...moiTruong,
    },
  });
  return {
    code: r.status,
    stdout: r.stdout,
    stderr: r.stderr,
    ra: r.stdout + r.stderr,
    calls: readFileSync(calls, "utf8").split("\n").filter(Boolean),
    env: docEnv(envNpm),
    log: readdirSync(tmp).map((x) => readFileSync(path.join(tmp, x), "utf8")).join("\n"),
  };
}

// ------------------------------------------------------------------ đọc ghim --
const RE_STEP = /^JOB STEP \[([^\]]+)\] bước (\S+) mã (\d+) giây (\d+) nhanh ([01]) luc (\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z)$/;
const RE_FAIL = /^JOB FAIL \[([^\]]+)\] bước (\S+) mã (\d+)$/;
const buocGhim = (r) => r.stderr.split("\n").map((l) => l.match(RE_STEP)).filter(Boolean).map((m) => ({ job: m[1], buoc: m[2], ma: Number(m[3]) }));
const dongFail = (r) => r.stderr.split("\n").map((l) => l.match(RE_FAIL)).filter(Boolean).map((m) => `JOB FAIL [${m[1]}] bước ${m[2]} mã ${m[3]}`);
/** Mọi dòng bắt đầu bằng «JOB » trong stderr phải là dòng ghim đúng khuôn (không dòng lệch, không dòng cắt). */
const kiemKhuonJob = (r, ten) => {
  const lech = r.stderr.split("\n").filter((l) => l.startsWith("JOB ") && !RE_STEP.test(l) && !RE_FAIL.test(l));
  assert.deepEqual(lech, [], `${ten}: mọi dòng JOB phải đúng khuôn của scripts/lib/job-step.sh`);
};

// -------------------------------------------------- đầu ra giả của bộ thu danh sách --
const TIEN_TO = "[airbnb-discovery/hanoi]";
const SNAP_GIA = "hanoi__airbnb-discovery__20270106T121500123";
/**
 * Đầu ra giả theo đúng khuôn dòng của bộ thu (ca «khuôn dòng» soi từng khuôn với chính mã bộ thu). `the` = số thẻ
 * từng trang; `done` = [số mục, số tệp] hay null (bộ thu bỏ qua); `skip` = dòng skip của scheduler (không tiền tố).
 */
function boThu({ the = [18], tongTrang = the.length, done = [241, 1], skip = "", dung = "stop: đạt MAX_PAGES=15" } = {}) {
  const dong = [`${TIEN_TO} start`];
  let tong = 0;
  the.forEach((soThe, i) => {
    tong += soThe;
    dong.push(`${TIEN_TO} page ${i + 1}: ${soThe} cards, +${soThe} new → total ${tong}`);
    if (i === 0) dong.push(`${TIEN_TO} phát hiện ${tongTrang} trang`);
  });
  if (skip) dong.push(`${TIEN_TO} ${skip}`);
  if (done) dong.push(`${TIEN_TO} ${dung}`, `${TIEN_TO} done: ${done[0]} items, ${done[1]} file(s) → ${SNAP_GIA}`);
  return dong.join("\n") + "\n";
}
const SKIP_CUA_SO = "skip: ngoài cửa sổ giờ hoạt động 19-23 (CONDUCT_WINDOW=off để chạy tay)";
const SKIP_TRAN_NGAY = "skip: vượt cap ngày 600 items (CONDUCT_DAILY_MAX) — đã dùng 600";

// ------------------------------------------------------------------ hằng kịch bản --
const BAT_DAU = "2026-12-30"; // thứ Tư
const THU_TU_DUNG = { u: "3", f: BAT_DAU };
const THU_TU_KE = { u: "3", f: "2027-01-06" };
const THU_NAM = { u: "4", f: "2027-01-07" };
const GOI_BO_THU = "npm:run collect -- collect --city hanoi --source airbnb-discovery";
const DU_15_TRANG = Array.from({ length: 15 }, () => 18); // 270 thẻ thô, 241 căn không trùng

// =========================================================== AC-1: lượt giữa tuần ==
/** Bộ kiểm của một lượt giữa tuần lành: một lần nghỉ trước, bộ thu gọi một lần với trần 15 trang và không CONDUCT_*. */
function kiemAc1(r, ten = "lượt giữa tuần") {
  assert.equal(r.code, 0, `${ten}: lượt giữa tuần lành phải thoát 0\n${r.ra}`);
  assert.equal(r.calls[0], "node:vong-doi S01", `${ten}: cổng nguồn chạy trước như cũ`);
  const iNpm = r.calls.findIndex((c) => c.startsWith("npm:"));
  assert.ok(iNpm > 0, `${ten}: bộ thu danh sách phải được gọi (thấy ${JSON.stringify(r.calls)})`);
  assert.equal(r.calls.filter((c) => c.startsWith("npm:")).length, 1, `${ten}: bộ thu được gọi đúng một lần`);
  assert.equal(r.calls[iNpm], GOI_BO_THU, `${ten}: lời gọi bộ thu như cũ`);
  const truoc = r.calls.slice(1, iNpm);
  assert.equal(truoc.length, 1, `${ten}: giữa cổng và bộ thu phải có đúng một lần nghỉ (thấy ${JSON.stringify(truoc)})`);
  const m = truoc[0].match(/^sleep (\d+)$/u);
  assert.ok(m, `${ten}: phải có đúng một lần sleep trước bộ thu (thấy «${truoc[0]}»)`);
  assert.ok(Number(m[1]) >= 0 && Number(m[1]) <= 1799, `${ten}: đối số sleep là số nguyên 0–1799 (thấy ${m[1]})`);
  assert.equal(r.env.AIRBNB_DISCOVERY_MAX_PAGES, "15", `${ten}: trần trang của lượt giữa tuần là 15`);
  assert.equal(r.env.CONDUCT_JITTER, undefined, `${ten}: CONDUCT_JITTER không được đặt (nghỉ 2–15 giây giữa trang theo mặc định bộ thu)`);
  assert.equal(r.env.CONDUCT_WINDOW, undefined, `${ten}: CONDUCT_WINDOW không được đặt (cửa sổ 19–23 còn hiệu lực)`);
  assert.deepEqual(buocGhim(r), [{ job: "smoke", buoc: "thu-br", ma: 0 }], `${ten}: một dòng ghim thu-br mã 0`);
  assert.deepEqual(dongFail(r), [], `${ten}: không có dòng JOB FAIL`);
  kiemKhuonJob(r, ten);
}

for (const [ten, ngay] of [["thứ Tư đúng ngày bắt đầu", THU_TU_DUNG], ["thứ Tư kế tiếp", THU_TU_KE]]) {
  test(`ZC42-AC-1 ${ten}: nghỉ ngẫu nhiên một lần trước, bộ thu gọi đúng một lần với trần 15 trang và không CONDUCT_* (kể cả khi môi trường ngoài đã đặt), in «15 trang, 241 căn», thoát 0`, () => {
    const c = cay({ batDau: BAT_DAU });
    assert.ok(c.coHangBatDau, "tệp bọc phải có hàng GIUA_TUAN_TU để vá ngày bắt đầu");
    // môi trường ngoài đã đặt «0» và «off»; locale UTF-8 trên bash 3.2 (bẫy biến đứng cạnh chữ có dấu)
    const r = chay(c, { ...ngay, boThu: boThu({ the: DU_15_TRANG }), moiTruong: { CONDUCT_JITTER: "0", CONDUCT_WINDOW: "off", LC_ALL: "en_US.UTF-8" } });
    kiemAc1(r, ten);
    const dong = r.ra.split("\n").filter((l) => /\d+ trang, \d+ căn/u.test(l));
    assert.equal(dong.length, 1, `${ten}: in đúng một dòng số trang và số căn (thấy ${dong.length} dòng)`);
    assert.match(dong[0], /15 trang, 241 căn/u, `${ten}: dòng kết phải ghi «15 trang, 241 căn»`);
    assert.doesNotMatch(r.ra, /270|cảnh báo/u, `${ten}: không in tổng thẻ thô thay số căn, không cảnh báo khi đủ trang`);
    assert.match(dong[0], /OK/u, `${ten}: dòng kết là dòng OK`);
  });
}

test("ZC42-AC-1 lượt giữa tuần chỉ 9 trang: có cảnh báo kèm số trang, vẫn thoát 0 và dòng ghim mã 0", () => {
  const r = chay(cay({ batDau: BAT_DAU }), { ...THU_TU_KE, boThu: boThu({ the: Array.from({ length: 9 }, () => 18), done: [150, 1], dung: "stop: hết trang theo footer" }) });
  kiemAc1(r, "9 trang");
  assert.match(r.ra, /cảnh báo[^\n]*9 trang/u, "phải có dòng cảnh báo ghi đúng 9 trang");
  assert.doesNotMatch(r.ra, /15 trang/u, "không được ghi 15 trang");
});

// Ca nạp scheduler thật của kho (chưa dựng): mã TypeScript đọc bằng --experimental-transform-types của Node, trong tiến
// trình con có đồng hồ và hẹn giờ giả. Mỗi lời lấy lượt của bộ thu giả ghi giờ đồng hồ giả; khoảng cách giữa hai lời cho
// biết có nghỉ giữa chúng hay không.
const SCHEDULER_TS = path.join(REPO, "collector/src/core/scheduler.ts");
const HOOK_TS = path.join(SCRATCH, "nap-ts-hook.mjs");
writeFileSync(HOOK_TS, `import { registerHooks } from "node:module";
// specifier ".js" của mã nguồn TypeScript không có tệp thì đọc ".ts" cùng tên
registerHooks({ resolve(s, c, n) { try { return n(s, c); } catch (e) { if (s.startsWith(".") && s.endsWith(".js")) return n(s.slice(0, -3) + ".ts", c); throw e; } } });
`);
const GIA_SCHEDULER = path.join(SCRATCH, "scheduler-gia.mjs");
writeFileSync(GIA_SCHEDULER, `import { mock } from "node:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [tepScheduler, cauHinh] = process.argv.slice(2);
const { gio, random } = JSON.parse(cauHinh);
const dong = [];
console.log = (...a) => dong.push(a.join(" "));
const { runCollector } = await import(tepScheduler);
const { jitterMs } = await import(pathToFileURL(path.join(path.dirname(tepScheduler), "conduct.ts")).href);
Math.random = () => random;
const menGia = jitterMs();
// Scheduler đọc ghi tệp THẬT trước khi đặt hẹn giờ giả, nên phải chờ tới khi nó đặt xong: chờ bằng số vòng cố định thì máy chậm đặt hẹn giờ
// sau lần tick cuối, không ai đánh thức nó và tiến trình thoát mã 13 (HT124). \`hen\`: số hẹn giờ giả đã đặt.
const choThat = setTimeout, TRAN_CHO_MS = 20_000;
let hen = 0;
const batGio = (now) => {
  mock.timers.enable({ apis: ["Date", "setTimeout"], now });
  const gia = globalThis.setTimeout;
  hen = 0;
  globalThis.setTimeout = (...a) => { hen += 1; return gia(...a); };
};
const choToi = async (dat, dangCho) => {
  const han = performance.now() + TRAN_CHO_MS;
  while (!dat()) {
    if (performance.now() > han) throw new Error("quá " + TRAN_CHO_MS / 1000 + " giây vẫn chưa thấy: " + dangCho);
    await new Promise((r) => choThat(r, 1));
  }
};
batGio(new Date(gio[0], gio[1] - 1, gio[2], gio[3], gio[4]));
const lay = [];
const collector = {
  id: "gia-discovery", requestsPerSecond: 1000,
  async collect(ctx) {
    await ctx.rateLimit.take(); lay.push(Date.now());
    await ctx.rateLimit.take(); lay.push(Date.now());
    return { items: [], coverage: { discovered: 0, captured: 0, failed: 0, methods: {}, notes: [] } };
  },
};
const d = mkdtempSync(path.join(tmpdir(), "zc42-scheduler-"));
const flush = async () => { for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r)); };
let xong = null; // kết cục của lượt đang chạy
const chay = () => { xong = null; runCollector({ city: { id: "hanoi", name: "Ha Noi", country: "vn" }, collector, snapshotRoot: path.join(d, "snap"), stateDir: path.join(d, "state") })
  .then(() => { xong = "xong"; }, (e) => { xong = "loi: " + e.message; }); };
chay();
await choToi(() => hen >= 1 || lay.length >= 2 || xong !== null, "lần nghỉ thứ nhất được đặt, hoặc hai lời lấy lượt xong");
await flush(); const chuaNghi = [...lay];
mock.timers.tick(Math.max(0, menGia - 1)); await flush(); const truocGio = [...lay];
mock.timers.tick(1); await flush(); const dungGio = [...lay];
mock.timers.tick(menGia - 1); await flush(); const giuaNghi = [...lay];
mock.timers.tick(1); await flush(); const sauNghi = [...lay];
mock.timers.tick(60000);
await choToi(() => xong !== null, "lượt 20:10 kết thúc");
const ketQua = xong;
const dongToi = [...dong];
lay.length = 0; dong.length = 0;
mock.timers.reset();
batGio(new Date(gio[0], gio[1] - 1, gio[2], 23, 10));
chay();
await choToi(() => hen >= 1 || xong !== null, "lượt 23:10 kết thúc hoặc đặt một lần nghỉ");
await flush();
const ketQuaToi = xong ?? "chưa xong: đang nghỉ giữa hai lời lấy lượt";
rmSync(d, { recursive: true, force: true });
process.stdout.write(JSON.stringify({ menGia, chuaNghi, truocGio, dungGio, giuaNghi, sauNghi, ketQua, dongToi, ketQuaToi, dongChieu: [...dong], layChieu: [...lay] }) + "\\n");
`);

/** Chạy scheduler thật với môi trường `moi` (CONDUCT_JITTER, CONDUCT_WINDOW) ở 20:10 và 23:10 của cùng một ngày. */
function chayScheduler(moi, gio = [2027, 1, 6, 20, 10], random = 0.5) {
  const env = { PATH: process.env.PATH };
  for (const k of ["CONDUCT_JITTER", "CONDUCT_WINDOW"]) if (moi?.[k] !== undefined) env[k] = moi[k];
  const r = spawnSync(process.execPath, ["--no-warnings", "--experimental-transform-types", "--import", HOOK_TS, GIA_SCHEDULER, SCHEDULER_TS, JSON.stringify({ gio, random })], { encoding: "utf8", timeout: 60_000, env });
  assert.equal(r.status, 0, `tiến trình scheduler giả phải thoát 0 (Node ${process.version} cần cờ --experimental-transform-types)\n${r.stderr.slice(-800)}`);
  return JSON.parse(r.stdout.trim().split("\n").at(-1));
}

test("ZC42-AC-1 scheduler thật của kho với môi trường tệp bọc truyền cho bộ thu: 20:10 chạy và nghỉ 2–15 giây giữa hai lời lấy lượt; 23:10 bỏ qua", () => {
  const r = chay(cay({ batDau: BAT_DAU }), { ...THU_TU_KE, boThu: boThu({ the: DU_15_TRANG }) });
  kiemAc1(r);
  const kq = chayScheduler(r.env);
  assert.equal(kq.ketQua, "xong", `20:10 trong cửa sổ 19–23: lượt chạy tới nơi (thấy ${kq.ketQua})`);
  assert.ok(kq.dongToi.some((l) => /start$/u.test(l)) && kq.dongToi.some((l) => /done: 0 items/u.test(l)), `20:10: scheduler ghi «start» và «done»`);
  assert.ok(kq.menGia >= 2000 && kq.menGia <= 15000, `thời gian nghỉ giữa hai lời lấy lượt trong 2–15 giây (thấy ${kq.menGia})`);
  assert.deepEqual(kq.chuaNghi, [], "chưa tới giờ nghỉ: chưa có lời lấy lượt nào xong");
  assert.deepEqual(kq.truocGio, [], "trừ 1 ms nữa mới đủ giờ nghỉ: vẫn chưa xong lời lấy lượt thứ nhất");
  assert.equal(kq.dungGio.length, 1, `đủ giờ nghỉ: xong đúng một lời lấy lượt (thấy ${kq.dungGio.length})`);
  assert.equal(kq.giuaNghi.length, 1, "trừ 1 ms nữa mới đủ giờ nghỉ thứ hai: lời lấy lượt thứ hai vẫn chưa xong");
  assert.equal(kq.sauNghi.length, 2, "đủ giờ nghỉ thứ hai: xong lời lấy lượt thứ hai — hai lời lấy lượt cách nhau đúng thời gian nghỉ");
  assert.equal(kq.ketQuaToi, "xong", "23:10 ngoài cửa sổ: scheduler bỏ qua, không ném lỗi");
  assert.ok(kq.dongChieu.some((l) => l.endsWith(SKIP_CUA_SO)), `23:10: scheduler ghi dòng bỏ qua «${SKIP_CUA_SO}»`);
  assert.ok(!kq.dongChieu.some((l) => /start$/u.test(l)), "23:10: bộ thu không được gọi");
  assert.deepEqual(kq.layChieu, [], "23:10: không lời lấy lượt nào");

  // đối chứng: cùng mã, môi trường ngày thường (tắt nghỉ, tắt cửa sổ) thì 23:10 vẫn chạy và hai lời lấy lượt sát nhau
  const doiChung = chayScheduler({ CONDUCT_JITTER: "0", CONDUCT_WINDOW: "off" }, [2027, 1, 6, 23, 10]);
  assert.equal(doiChung.ketQua, "xong", "đối chứng 23:10 với cửa sổ tắt: chạy");
  assert.equal(doiChung.chuaNghi.length, 2, "đối chứng: hai lời lấy lượt xong ngay, không nghỉ giữa chúng");
  assert.deepEqual([doiChung.truocGio.length, doiChung.dungGio.length], [2, 2], "đối chứng: hai lời lấy lượt xong ngay từ đầu, không nghỉ giữa chúng");
});

// ---------------------------------------------------------------- AC-1: chiều đỏ --
/** Các bản phá dựng từ tệp bọc hiện hành; mỗi phần tử: [tên, hàm phá, chữ phải có trong lời đỏ]. */
const PHA_AC1 = [
  ["cho trần 1 trang", (s) => s.replace("TRAN_TRANG=15", "TRAN_TRANG=1"), "trần trang của lượt giữa tuần là 15"],
  ["bỏ sleep", (s) => s.replace(/^( *)sleep \$\(\(RANDOM % 1800\)\)$/mu, "$1:"), "phải có đúng một lần nghỉ"],
  ["còn CONDUCT_JITTER=0", (s) => s.replace("env -u CONDUCT_WINDOW -u CONDUCT_JITTER", "env -u CONDUCT_WINDOW CONDUCT_JITTER=0"), "CONDUCT_JITTER không được đặt"],
];
for (const [ten, pha, chuDo] of PHA_AC1) {
  test(`ZC42-AC-1 chiều đỏ: bản phá ${ten} → đỏ có tên`, () => {
    const goc = docTepBoc();
    const x = pha(goc);
    assert.notEqual(x, goc, "phá phải đổi được chữ tệp bọc");
    const r = chay(cay({ noiDung: x, batDau: BAT_DAU }), { ...THU_TU_KE, boThu: boThu({ the: DU_15_TRANG }) });
    assert.throws(() => kiemAc1(r), new RegExp(chuDo, "u"));
  });
}

test("ZC42-AC-1 chiều đỏ: tệp bọc trước vòng cho trần một trang, không phải 15", () => {
  const r = chay(cay({ noiDung: docTepTruoc(), batDau: BAT_DAU }), { ...THU_TU_KE, boThu: boThu({ the: DU_15_TRANG }) });
  assert.equal(r.code, 0, `bản trước vòng phải chạy lành, không phải vỡ\n${r.ra}`);
  assert.deepEqual(r.calls, ["node:vong-doi S01", GOI_BO_THU], "bản trước vòng phải gọi bộ thu đúng một lần, không nghỉ");
  assert.equal(r.env.AIRBNB_DISCOVERY_MAX_PAGES, "1", "bản trước vòng cho trần đúng một trang vào thứ Tư");
  assert.throws(() => kiemAc1(r), "bộ kiểm của lượt giữa tuần phải đỏ trên bản trước vòng");
});

// ========================================================= AC-2: ngày thường ==
/** Bộ kiểm của một lượt ngày thường: y như bản trước vòng — cổng, bộ thu một trang với jitter 0, window off, không nghỉ. */
function kiemAc2(r, ten) {
  assert.equal(r.code, 0, `${ten}: lượt lành phải thoát 0\n${r.ra}`);
  assert.deepEqual(r.calls, ["node:vong-doi S01", GOI_BO_THU], `${ten}: cổng rồi bộ thu, không nghỉ, không gọi gì khác`);
  assert.equal(r.env.AIRBNB_DISCOVERY_MAX_PAGES, "1", `${ten}: trần một trang như trước vòng`);
  assert.equal(r.env.CONDUCT_JITTER, "0", `${ten}: CONDUCT_JITTER=0 như trước vòng`);
  assert.equal(r.env.CONDUCT_WINDOW, "off", `${ten}: CONDUCT_WINDOW=off như trước vòng`);
  assert.deepEqual(buocGhim(r), [{ job: "smoke", buoc: "thu-br", ma: 0 }], `${ten}: một dòng ghim thu-br mã 0`);
  assert.deepEqual(dongFail(r), [], `${ten}: không có dòng JOB FAIL`);
  kiemKhuonJob(r, ten);
}
/** Bộ kiểm của cổng: đóng (3) → chỉ gọi cổng, thoát 0, không in dòng JOB; lỗi (2) → thoát 1. */
function kiemCong(r, ten, maVongDoi) {
  assert.deepEqual([r.code, r.calls], [maVongDoi === 3 ? 0 : 1, ["node:vong-doi S01"]], `${ten}: cổng trả ${maVongDoi} → chỉ gọi cổng, không nghỉ, không gọi bộ thu`);
  assert.deepEqual(r.stderr.split("\n").filter((l) => l.startsWith("JOB ")), [], `${ten}: cổng chặn thì không in dòng JOB`);
}

const SAU_BAT_DAU = [
  ["thứ Năm", "4", "2026-12-31"], ["thứ Sáu", "5", "2027-01-01"], ["thứ Bảy", "6", "2027-01-02"],
  ["Chủ nhật", "7", "2027-01-03"], ["thứ Hai", "1", "2027-01-04"], ["thứ Ba", "2", "2027-01-05"],
];

test("ZC42-AC-2 sáu ngày khác sau ngày bắt đầu, thứ Tư ngay trước ngày bắt đầu, và ngày bắt đầu để trống: sổ lời gọi và môi trường bộ thu y như bản trước vòng (một trang, jitter 0, window off, không nghỉ)", () => {
  const tinhHuong = [
    ...SAU_BAT_DAU.map(([t, u, f]) => [t, { u, f, batDau: BAT_DAU }]),
    ["thứ Tư ngay trước ngày bắt đầu", { u: "3", f: "2026-12-23", batDau: BAT_DAU }],
    ["ngày bắt đầu để trống vào thứ Tư", { ...THU_TU_KE, batDau: "" }],
  ];
  for (const [ten, th] of tinhHuong) {
    const c = cay({ batDau: th.batDau });
    assert.ok(c.coHangBatDau, `${ten}: tệp bọc phải có hàng GIUA_TUAN_TU để vá`);
    const r = chay(c, { u: th.u, f: th.f, boThu: boThu() });
    kiemAc2(r, ten);
    assert.match(r.stdout, /smoke: OK \(\d+ cards trang 1\)/u, `${ten}: dòng kết cũ vẫn in`);
    const t = chay(cay({ noiDung: docTepTruoc() }), { u: th.u, f: th.f, boThu: boThu() });
    assert.deepEqual({ calls: r.calls, env: r.env }, { calls: t.calls, env: t.env }, `${ten}: sổ lời gọi và môi trường bộ thu phải giống hệt bản trước vòng`);
  }
});

test("ZC42-AC-2 nguồn tạm dừng: cổng trả 3 → không gọi bộ thu, không nghỉ, thoát 0 ở thứ Tư lẫn thứ Năm; cổng lỗi (2) → thoát 1", () => {
  for (const [ten, ngay] of [["thứ Tư", THU_TU_KE], ["thứ Năm", THU_NAM]]) {
    const dong = chay(cay({ batDau: BAT_DAU }), { ...ngay, vongDoi: 3, moiTruong: { CONDUCT_JITTER: "0", CONDUCT_WINDOW: "off" } });
    kiemCong(dong, ten, 3);
    assert.match(dong.stdout, /bỏ qua lượt thu/u, `${ten}: cổng đóng in dòng bỏ qua`);
    kiemCong(chay(cay({ batDau: BAT_DAU }), { ...ngay, vongDoi: 2 }), ten, 2);
  }
});

// ---------------------------------------------------------------- AC-2: chiều đỏ --
test("ZC42-AC-2 chiều đỏ: bản phá bỏ điều kiện ngày bắt đầu → đỏ ở ca thứ Tư trước ngày bắt đầu", () => {
  const goc = docTepBoc();
  const x = goc.replace(/\[\[ "\$\(date \+%F\)"[^\n]*\]\]/u, "true");
  assert.notEqual(x, goc, "phá phải đổi được chữ tệp bọc");
  const r = chay(cay({ noiDung: x, batDau: BAT_DAU }), { u: "3", f: "2026-12-23", boThu: boThu() });
  assert.equal(r.code, 0, `bản phá vẫn phải chạy lành, không phải vỡ\n${r.ra}`);
  assert.equal(r.env.AIRBNB_DISCOVERY_MAX_PAGES, "15", "bỏ điều kiện ngày thì lượt 15 trang chạy sớm");
  assert.throws(() => kiemAc2(r, "thứ Tư ngay trước ngày bắt đầu"), /thứ Tư ngay trước ngày bắt đầu: cổng rồi bộ thu, không nghỉ, không gọi gì khác/u);
});

test("ZC42-AC-2 chiều đỏ: bản phá đặt sleep trước cổng nguồn → đỏ ở ca cổng đóng", () => {
  const goc = docTepBoc();
  const x = goc.replace(/^(VD|QT)_RC=0$/mu, (dong) => `sleep $((RANDOM % 1800))\n${dong}`);
  assert.notEqual(x, goc, "phá phải đổi được chữ tệp bọc");
  const r = chay(cay({ noiDung: x, batDau: BAT_DAU }), { ...THU_TU_KE, vongDoi: 3 });
  assert.throws(() => kiemCong(r, "thứ Tư", 3), /thứ Tư: cổng trả 3/u);
});

// ========================================================= AC-3: lượt báo hỏng ==
/** Bộ kiểm của một lượt báo hỏng: thoát khác 0, nhật ký có chữ `chu`, dòng JOB STEP mang mã `ma` kèm JOB FAIL. */
function kiemHong(r, { ten, chu = "0 thẻ", ma = 1 }) {
  assert.notEqual(r.code, 0, `${ten}: lượt phải thoát khác 0 (thấy ${r.code})\n${r.ra}`);
  assert.match(r.ra, new RegExp(chu, "u"), `${ten}: nhật ký phải có chữ «${chu}»`);
  const b = buocGhim(r);
  assert.equal(b.length, 1, `${ten}: đúng một dòng ghim thu-br`);
  assert.equal(b[0]?.buoc, "thu-br", `${ten}: dòng ghim của bước thu`);
  assert.equal(b[0]?.ma, ma, `${ten}: dòng JOB STEP phải mang mã hỏng ${ma} (thấy ${b[0]?.ma})`);
  assert.deepEqual(dongFail(r), [`JOB FAIL [smoke] bước thu-br mã ${ma}`], `${ten}: phải có dòng JOB FAIL của bước thu`);
  kiemKhuonJob(r, ten);
}

for (const [ten, ngay, batDau] of [["thứ Năm", THU_NAM, undefined], ["thứ Tư", THU_TU_KE, BAT_DAU]]) {
  test(`ZC42-AC-3 trang 1 có khung thẻ mà 0 thẻ (${ten}): thoát khác 0, có chữ «0 thẻ», JOB STEP mang mã khác 0 kèm JOB FAIL`, () => {
    const r = chay(cay({ batDau }), { ...ngay, boThu: boThu({ the: [0, 0], done: [0, 1], dung: "stop: không còn listing mới (2 trang liên tiếp)" }) });
    kiemHong(r, { ten: `0 thẻ, ${ten}` });
    assert.match(r.log, /page 1: 0 cards/u, "tự kiểm: đầu ra giả có đúng dòng «page 1: 0 cards»");
  });
  test(`ZC42-AC-3 trang 1 ra 0 rồi trang 2 ra 18 (${ten}): vẫn báo hỏng`, () => {
    const r = chay(cay({ batDau }), { ...ngay, boThu: boThu({ the: [0, 18], done: [18, 1] }) });
    kiemHong(r, { ten: `trang 1 ra 0 rồi trang 2 ra 18, ${ten}` });
  });
}

test("ZC42-AC-3 số thẻ in ra là số thẻ thật của trang 1: 18 thì in 18", () => {
  const r = chay(cay(), { ...THU_NAM, boThu: boThu({ the: [18] }) });
  assert.equal(r.code, 0, r.ra);
  assert.deepEqual(r.stdout.split("\n").filter((l) => /^smoke: OK/u.test(l)), ["smoke: OK (18 cards trang 1)"], "dòng kết in 18, không phải số «1» của chữ «page 1»");
});

test("ZC42-AC-3 trang 10 ra 0 mà trang 1 có thẻ thì không tính là trang 1 ra 0", () => {
  const the = [...Array.from({ length: 9 }, () => 18), 0];
  const nam = chay(cay(), { ...THU_NAM, boThu: boThu({ the }) });
  assert.equal(nam.code, 0, nam.ra);
  assert.match(nam.stdout, /smoke: OK \(18 cards trang 1\)/u, "ngày thường: vẫn OK với 18 thẻ");
  const tu = chay(cay({ batDau: BAT_DAU }), { ...THU_TU_KE, boThu: boThu({ the, done: [162, 1], dung: "stop: không tìm thấy link trang kế" }) });
  assert.equal(tu.code, 0, tu.ra);
  assert.match(tu.ra, /cảnh báo[^\n]*10 trang/u, "thứ Tư: 10 trang là dưới trần nên cảnh báo, vẫn thoát 0");
  for (const r of [nam, tu]) {
    assert.doesNotMatch(r.ra, /0 thẻ/u, "không được báo «0 thẻ»");
    assert.deepEqual(dongFail(r), []);
  }
});

test("ZC42-AC-3 thứ Tư mà bộ thu không mở trang nào (ngoài cửa sổ giờ, hết trần ngày): thoát khác 0 kèm lý do, JOB STEP mã khác 0", () => {
  for (const skip of [SKIP_CUA_SO, SKIP_TRAN_NGAY]) {
    const r = chay(cay({ batDau: BAT_DAU }), { ...THU_TU_KE, boThu: boThu({ the: [], done: null, skip }) });
    kiemHong(r, { ten: `thứ Tư, ${skip.slice(0, 24)}…`, chu: "lượt giữa tuần mà bộ thu không mở trang nào" });
    assert.ok(r.ra.includes(skip), "phải in nguyên dòng skip của bộ thu làm lý do");
    assert.doesNotMatch(r.ra, /0 thẻ/u, "không có dòng trang 1 thì không được nói «0 thẻ»");
  }
});

test("ZC42-AC-3 thứ Năm không có dòng trang 1: thoát 0 kèm cảnh báo như cũ, dòng ghim mã 0", () => {
  const r = chay(cay(), { ...THU_NAM, boThu: boThu({ the: [], done: null }) });
  assert.equal(r.code, 0, r.ra);
  assert.deepEqual(buocGhim(r), [{ job: "smoke", buoc: "thu-br", ma: 0 }]);
  assert.match(r.stderr, /smoke: WARN — 0 card\/selector không khớp/u, "dòng cảnh báo cũ vẫn in");
  assert.deepEqual(dongFail(r), []);
});

for (const [ten, boThuX] of [["ở trang 1 (trống hẳn)", ""], ["ở trang 9 (đứt giữa chừng)", boThu({ the: Array.from({ length: 9 }, () => 18), done: null })]]) {
  test(`ZC42-AC-3 bộ thu đổ vỡ thoát 7 ${ten}: thoát 1, dòng JOB STEP mã 7 kèm JOB FAIL`, () => {
    for (const [ngay, batDau] of [[THU_NAM, undefined], [THU_TU_KE, BAT_DAU]]) {
      const r = chay(cay({ batDau }), { ...ngay, boThu: boThuX, maBoThu: 7 });
      assert.equal(r.code, 1, "tệp bọc thoát 1 như trước vòng");
      assert.match(r.stderr, /smoke: collector CRASH/u, "dòng lỗi cũ vẫn in");
      assert.deepEqual(buocGhim(r), [{ job: "smoke", buoc: "thu-br", ma: 7 }], "dòng ghim mang đúng mã của bộ thu");
      assert.deepEqual(dongFail(r), ["JOB FAIL [smoke] bước thu-br mã 7"]);
      kiemKhuonJob(r, ten);
    }
  });
}

/** Thay mọi ${biểu thức} của một khuôn trong mã bộ thu bằng giá trị đọc từ `phamVi` (đường dẫn dấu chấm). */
function dungKhuon(khuon, phamVi) {
  return khuon.replace(/\$\{([\w.]+)\}/gu, (_, bieu) => {
    const gt = bieu.split(".").reduce((o, k) => o?.[k], phamVi);
    assert.notEqual(gt, undefined, `khuôn «${khuon}» dùng biến «${bieu}» chưa có trong phạm vi giả`);
    return String(gt);
  });
}

test("ZC42-AC-3 đầu ra giả chép đúng khuôn dòng của bộ thu; khuôn «page N: M cards», «done: N items» hay «skip:» trong mã bộ thu đổi thì đỏ", () => {
  const discovery = readFileSync(path.join(REPO, "collector/src/collectors/airbnb-discovery.ts"), "utf8");
  const scheduler = readFileSync(path.join(REPO, "collector/src/core/scheduler.ts"), "utf8");
  const phamVi = {
    collector: { id: "airbnb-discovery" }, city: { id: "hanoi" },
    pages: 1, cards: { length: 18 }, newIds: 18, all: { size: 18 },
    manifest: { counts: { items: 241 }, files: { length: 1 }, snapshotId: SNAP_GIA },
    WINDOW: "19-23", DAILY_MAX: 600, budget: { used: 600 }, message: "ghi lai",
  };
  const khuonLog = scheduler.match(/console\.log\(`(\[[^`]*)`/u)?.[1];
  assert.equal(khuonLog, "[${collector.id}/${city.id}]", "scheduler in mỗi dòng với tiền tố [id bộ thu/id thành phố]");
  const dongGia = boThu({ the: [18], done: [241, 1], skip: "" }).split("\n").filter((l) => !/phát hiện|stop:/u.test(l)).map((l) => l.slice(TIEN_TO.length + 1));
  assert.equal(TIEN_TO, dungKhuon(khuonLog, phamVi), "tiền tố giả bằng khuôn tiền tố của scheduler");
  const khuonTrang = discovery.match(/log\(`(page [^`]*)`\)/u)?.[1];
  assert.ok(khuonTrang, "bộ thu phải còn dòng log «page …»");
  assert.equal(dongGia[1], dungKhuon(khuonTrang, phamVi), "dòng «page 1: 18 cards, +18 new → total 18» chép đúng khuôn bộ thu");
  const khuonDone = scheduler.match(/`(done: [^`]*)`/u)?.[1];
  assert.ok(khuonDone, "scheduler phải còn dòng «done: …»");
  assert.equal(dongGia[2], dungKhuon(khuonDone, phamVi), "dòng «done: N items» chép đúng khuôn scheduler");
  const khuonSkip = [...scheduler.matchAll(/log\(`(skip: [^`]*)`\)/gu)].map((m) => m[1]);
  assert.deepEqual(khuonSkip.map((k) => dungKhuon(k, phamVi)), [SKIP_CUA_SO, SKIP_TRAN_NGAY, "skip: ghi lai — raw do bộ chạy tự ghi"], "hai dòng skip giả chép đúng hai khuôn skip đầu của scheduler (khuôn thứ ba là của bộ chạy tự ghi, ngoài lượt này)");
});

// ---------------------------------------------------------------- AC-3: chiều đỏ --
test("ZC42-AC-3 chiều đỏ: tệp bọc trước vòng thoát 0 với «0 cards» và in 1 khi trang có 18 thẻ", () => {
  const khongThe = chay(cay({ noiDung: docTepTruoc() }), { ...THU_NAM, boThu: boThu({ the: [0, 0] }) });
  assert.equal(khongThe.code, 0, "bản trước vòng: trang 1 ra 0 thẻ mà vẫn thoát 0");
  assert.match(khongThe.log, /page 1: 0 cards/u, "tự kiểm: đầu ra giả có đúng dòng «page 1: 0 cards»");
  assert.throws(() => kiemHong(khongThe, { ten: "bản trước vòng" }), /bản trước vòng: lượt phải thoát khác 0/u);
  const mot = chay(cay({ noiDung: docTepTruoc() }), { ...THU_NAM, boThu: boThu({ the: [18] }) });
  assert.match(mot.stdout, /smoke: OK \(1 cards trang 1\)/u, "bản trước vòng: in số «1» của chữ «page 1» thay cho 18 thẻ");
});

test("ZC42-AC-3 chiều đỏ: bản phá xét số thẻ sau job_step → đỏ vì dòng JOB STEP vẫn mã 0", () => {
  const goc = docTepBoc();
  const dau = goc.indexOf("  # Số thẻ của đúng dòng");
  const cuoi = goc.indexOf("  return 0\n}\n", dau);
  const chen = goc.indexOf("fi\n", goc.indexOf("if ! job_step smoke thu-br"));
  assert.ok(dau > 0 && cuoi > dau && chen > cuoi, "tệp bọc phải có khối xét trong hàm bước và lời gọi job_step");
  // khối xét dời ra sau job_step; «return 1» ngoài hàm thành «exit 1» để bản phá vẫn thoát khác 0 như lời nó hứa
  const khoi = goc.slice(dau, cuoi).replaceAll("return 1;", "exit 1;");
  const x = `${goc.slice(0, dau)}  return 0\n}\n${goc.slice(cuoi + "  return 0\n}\n".length, chen + 3)}${khoi}${goc.slice(chen + 3)}`;
  const r = chay(cay({ noiDung: x }), { ...THU_NAM, boThu: boThu({ the: [0, 0] }) });
  assert.notEqual(r.code, 0, "tự kiểm: bản phá vẫn thoát khác 0 — chỉ dòng JOB STEP là nói sai");
  assert.throws(() => assert.notEqual(buocGhim(r)[0]?.ma, 0, "xét sau job_step: dòng JOB STEP phải mang mã hỏng"), /xét sau job_step: dòng JOB STEP phải mang mã hỏng/u);
  assert.deepEqual(dongFail(r), [], "bản phá: không có dòng JOB FAIL dù lượt báo hỏng");
  // tệp bọc hiện hành: mọi phép xét số thẻ nằm trong thân hàm bước
  const than = goc.slice(goc.indexOf("buoc_thu_br() {"), goc.indexOf("\n}\n", goc.indexOf("buoc_thu_br() {")));
  assert.ok(than.includes("page 1: ([0-9]+) cards"), "phép đọc số thẻ trang 1 phải nằm trong thân hàm bước");
  assert.ok(!goc.slice(goc.indexOf("\n}\n", goc.indexOf("buoc_thu_br() {"))).includes("page 1: ([0-9]+) cards"), "sau hàm bước không được xét lại số thẻ");
});

// ======================================== AC-4: lệnh kiểm chuẩn đầu ra với tuần có lượt thứ Tư ==
const MUC_S01 = JSON.parse(readFileSync(path.join(REPO, "scripts/chuan-dau-ra/muc-chuan.json"), "utf8")).S01;
// Ghi chú số trang lấy từ chính mã bộ thu: lệnh kiểm chuẩn đọc số trang ở đó.
const GHI_CHU = /`\$\{pages\}( trang [^`]*)`/u.exec(readFileSync(path.join(REPO, "collector/src/collectors/airbnb-discovery.ts"), "utf8"))?.[1];

/** Giờ Việt Nam của tháng 01/2027 → mốc ms; ngày 0 hay âm lùi sang tháng 12. Ngày 3, 10, 17 là Chủ nhật; 6, 13 là thứ Tư. */
const luc = (ngay, gio = "20:00") => Date.parse(`2027-01-01T${gio}:00+07:00`) + (ngay - 1) * 24 * 3600e3;
/** Một bản thu danh sách S01. `kieu`: lanh | rong (bộ thu thấy 0 thẻ, đóng gói 0 mục) | do (đứt, để lại bản dở). */
const ban = (ngay, gio, trang, kieu = "lanh", muc = trang * 16) => ({ at: luc(ngay, gio), trang, kieu, muc });
const chuNhat = (ngay, kieu, trang = 15) => ban(ngay, "19:45", trang, kieu);
const thuTu = (ngay, kieu, trang = 15) => ban(ngay, "20:20", trang, kieu);
const thuNghiem = (tu, den, tru = []) => Array.from({ length: den - tu + 1 }, (_, i) => tu + i).filter((d) => !tru.includes(d)).map((d) => ban(d, "20:00", 1));

/** Dựng kho bản thu theo khuôn tên thư mục và tệp mô tả thật, chỉ gồm bản có trước `now`; trả danh sách do lietKe thật đọc. */
function khoBan(ds, now) {
  const goc = mkdtempSync(path.join(SCRATCH, "kho-"));
  for (const b of ds.filter((x) => x.at < now)) {
    const ten = `hanoi__airbnb-discovery__${new Date(b.at).toISOString().replace(/[:.Z]/gu, "")}`;
    const dir = path.join(goc, "hanoi", b.kieu === "do" ? `.${ten}.partial` : ten);
    mkdirSync(dir, { recursive: true });
    const items = b.kieu === "lanh" ? b.muc : 0;
    const coverage = b.kieu === "do" ? { discovered: 0, captured: 0, failed: 0, methods: {}, notes: ["run failed"] }
      : { discovered: items, captured: items, failed: 0, methods: {}, notes: [`${b.trang}${GHI_CHU}`] };
    writeFileSync(path.join(dir, "manifest.json"), JSON.stringify({ startedAt: new Date(b.at).toISOString(), counts: { items }, coverage, files: [], ...(b.kieu === "do" ? { error: "Timeout 30000ms exceeded" } : {}) }));
  }
  return lietKe(goc, { now }).map((b) => ({ ...b, code: "S01" })); // chuan-dau-ra.mjs gắn mã nguồn trước khi chọn bản
}
/** Dấu hỏng lệnh kiểm chuẩn đặt vào sáng (08:00) ngày `ngay`: danh sách giờ Việt Nam của bản mang dấu. */
function dauSang(ds, ngay, chon = chonBanKiem) {
  const now = luc(ngay, "08:00");
  const kho = khoBan(ds, now);
  assert.equal(kho.length, ds.filter((x) => x.at < now).length, "tự kiểm: lietKe thật phải đọc đủ bản mẫu");
  return [...chon(kho, { now }).dut.keys()].map((d) => new Date(kho.find((b) => b.dir === d).at + 7 * 3600e3).toISOString().slice(5, 16)).sort();
}
const nhip = (ds, ngay) => { const now = luc(ngay, "23:00"); return xetNhip("S01", MUC_S01, { scan: docNhip(khoBan(ds, now), { now }) }); };

const TUAN_LANH = [chuNhat(3), ...thuNghiem(3, 12, [6]), thuTu(6), chuNhat(10)];
const DAU_CN = "01-10T19:45", DAU_T4 = "01-06T20:20";
/** Chủ nhật 10/01 hỏng. Mỗi lịch: [tên, các lượt thứ Tư, các bản còn lại]; bỏ các lượt thứ Tư đi là lịch đối chứng. */
const LICH_CN_HONG = [
  ["thứ Tư kế lành 15 trang", [thuTu(6), thuTu(13)], [chuNhat(3), chuNhat(10, "do"), chuNhat(17), ...thuNghiem(3, 18, [6, 13])]],
  ["thứ Tư kế lành 2 trang", [thuTu(6), thuTu(13, "lanh", 2)], [chuNhat(3), chuNhat(10, "do"), chuNhat(17), ...thuNghiem(3, 18, [6, 13])]],
  ["Chủ nhật trước không để lại bản nào", [thuTu(6)], [chuNhat(-11), chuNhat(-4), chuNhat(10, "do"), ...thuNghiem(-4, 12, [6])]],
];
function kiemChuNhatHong(chon = chonBanKiem) {
  for (const [ten, tu, conLai] of LICH_CN_HONG) for (const sang of [11, 12, 14]) {
    if (sang === 14 && tu.length < 2) continue;
    const doiChung = dauSang([...conLai, ...tu.map((b) => ({ ...b, at: b.at - 20 * 60e3, trang: 1, kieu: "lanh", muc: 18 }))], sang, chon);
    assert.deepEqual(doiChung, [DAU_CN], `tự kiểm, ${ten}, sáng ${sang}/01: lịch không có lượt thứ Tư có dấu Chủ nhật`);
    assert.deepEqual(dauSang([...conLai, ...tu], sang, chon), [DAU_CN], `${ten}, sáng ${sang}/01: dấu Chủ nhật hỏng phải còn như lịch không có lượt thứ Tư`);
  }
}

test("ZC42-AC-4 tuần lành có lượt thứ Tư và lượt Chủ nhật: không dấu hỏng, ô nhịp và trần đạt với mức chuẩn thật", () => {
  assert.ok(GHI_CHU, "bộ thu phải còn ghi chú «N trang …» trong tệp mô tả");
  for (const sang of [7, 8, 10, 11, 12]) assert.deepEqual(dauSang(TUAN_LANH, sang), [], `sáng ${sang}/01: tuần lành không có dấu`);
  assert.equal(nhip(TUAN_LANH, 6).verdict, "dat", "tối thứ Tư: một lượt, 240 mục, trong trần");
  assert.equal(nhip(TUAN_LANH, 10).verdict, "dat", "tối Chủ nhật: hai lượt, trong trần");
  assert.equal(nhip([...TUAN_LANH, ban(6, "08:00", 1), ban(6, "12:00", 1)], 6).verdict, "lech", "cấy ba lượt trong ngày thứ Tư: phải lệch");
  assert.equal(nhip([...TUAN_LANH.filter((b) => b.at !== luc(6, "20:20")), ban(6, "20:20", 15, "lanh", 601)], 6).verdict, "lech", "cấy 601 mục trong ngày thứ Tư: phải lệch");
});

test("ZC42-AC-4 lượt thứ Tư hỏng, ba dạng (bản dở; 0 mục 1 trang; 0 mục 2 trang): sáng thứ Năm có dấu", () => {
  for (const [ten, b] of [["bản dở", thuTu(6, "do")], ["0 mục, 1 trang", thuTu(6, "rong", 1)], ["0 mục, 2 trang", thuTu(6, "rong", 2)]])
    assert.deepEqual(dauSang([chuNhat(3), ...thuNghiem(3, 5), b], 7), [DAU_T4], `thứ Tư hỏng dạng ${ten}: sáng thứ Năm phải có dấu`);
});

test("ZC42-AC-4 lượt Chủ nhật hỏng: dấu giống hệt lịch không có lượt thứ Tư, và Chủ nhật lành kế tiếp thì hết", () => {
  kiemChuNhatHong();
  for (const [ten, tu, conLai] of LICH_CN_HONG.slice(0, 2)) assert.deepEqual(dauSang([...conLai, ...tu], 18), [], `${ten}: Chủ nhật 17/01 lành thì sáng 18/01 hết dấu`);
});

test("ZC42-AC-4 chiều đỏ: lệnh kiểm chuẩn không tách lượt thứ Tư (như trước vòng) → đỏ vì mất dấu Chủ nhật", async () => {
  const thuMuc = mkdtempSync(path.join(SCRATCH, "ban-pha-"));
  cpSync(path.join(REPO, "scripts/chuan-dau-ra"), path.join(thuMuc, "scripts/chuan-dau-ra"), { recursive: true });
  cpSync(path.join(REPO, "scripts/lib"), path.join(thuMuc, "scripts/lib"), { recursive: true });
  const tep = path.join(thuMuc, "scripts/chuan-dau-ra/ban-thu.mjs");
  const goc = readFileSync(tep, "utf8");
  const x = goc.replace('laGiuaTuan(b.at) ? "giua-tuan" : "tuan"', '"tuan"');
  assert.notEqual(x, goc, "phá phải đổi được chữ lệnh kiểm chuẩn");
  writeFileSync(tep, x);
  const pha = await import(pathToFileURL(tep).href);
  assert.throws(() => kiemChuNhatHong(pha.chonBanKiem), /dấu Chủ nhật hỏng phải còn/u);
  const [, tu, conLai] = LICH_CN_HONG[2];
  assert.deepEqual(dauSang([...conLai, ...tu], 11, pha.chonBanKiem), [], "bản phá mất cả dấu khi Chủ nhật trước không để lại bản nào");
});

test("ZC42-AC-2 ngày bắt đầu ghi trong tệp thật là trống hoặc một ngày thứ Tư có thật", () => {
  const kiem = (chu) => {
    const ngay = /^GIUA_TUAN_TU="(.*)"$/mu.exec(chu)?.[1];
    assert.ok(ngay !== undefined, "tệp bọc phải có hàng GIUA_TUAN_TU");
    if (ngay === "") return;
    const d = new Date(`${ngay}T00:00:00Z`);
    assert.ok(/^\d{4}-\d\d-\d\d$/u.test(ngay) && !Number.isNaN(+d) && d.toISOString().startsWith(ngay) && d.getUTCDay() === 3, `«${ngay}» không phải một ngày thứ Tư`);
  };
  kiem(docTepBoc());
  for (const x of ["2027-01-07", "2027-13-06", "06/01/2027", "2027-1-6"]) assert.throws(() => kiem(`GIUA_TUAN_TU="${x}"`), /không phải một ngày thứ Tư/u, x);
});

// ================================================= AC-5: ca kiểm có sẵn + một bước thu --
const HAI_TEP = ["scripts/in-gio-tung-buoc.test.mjs", "pipeline/scripts/cong-tac-that-v2.test.mjs"];
/** Những tệp hai bộ kiểm có sẵn đọc từ gốc cây khi chạy (chúng dựng cây tạm riêng từ đó). */
const TEP_CAY = [...HAI_TEP, "scripts/airdna-daily.sh", "scripts/smoke-daily.sh", "scripts/s08-danh-muc/s08-weekly.sh", "scripts/thu-duoi-s06.sh", "scripts/chotot-daily.sh", "scripts/lib/job-step.sh", "scripts/lib/tier-a-source-names.mjs", "pipeline/lib/mask-source-names.mjs", "pipeline/scripts/weekly-with-jitter.sh"];
// Chữ đồng hồ giả trong hai tệp kiểm có sẵn (hai tệp phải viết giống nhau). in-gio-tung-buoc tự đặt PATH cho tệp bọc nên
// đồng hồ ngoài không với tới; bản phá đỏ của AC-5 thay chữ này bằng đồng hồ nói thứ Tư — tức chạy thật vào một thứ Tư.
const GIO_DOI_CHIEU = 'case "\\${1:-}" in +%u) echo 4; exit 0 ;; +%F) echo 2027-01-07; exit 0 ;; esac';
const GIO_NOI_THU_TU = 'case "\\${1:-}" in +%u) echo 3; exit 0 ;; +%F) echo 2027-01-06; exit 0 ;; esac';

/** Cây tạm cho hai bộ kiểm có sẵn: tệp bọc vá ngày bắt đầu (nên «thứ Tư sau ngày bắt đầu» có nghĩa), `batDau` sai thì để trống; tệp khác chép nguyên. */
function cayChoCaSan(pha = {}, { batDau = true } = {}) {
  const root = mkdtempSync(path.join(SCRATCH, "ca-san-"));
  for (const rel of TEP_CAY) {
    let chu = readFileSync(path.join(REPO, rel), "utf8");
    if (rel === "scripts/smoke-daily.sh") chu = chu.replace(/^GIUA_TUAN_TU=".*"$/mu, `GIUA_TUAN_TU="${batDau ? BAT_DAU : ""}"`);
    if (pha[rel]) chu = pha[rel](chu);
    mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    writeFileSync(path.join(root, rel), chu);
  }
  cpSync(path.join(REPO, "db/migrations"), path.join(root, "db/migrations"), { recursive: true });
  return root;
}

/** Danh sách ca và kết quả từ bản TAP: «ok tên» / «not ok tên». */
const docTap = (tap) => [...tap.matchAll(/^\s*(ok|not ok) \d+ - (.*)$/gmu)].map((m) => `${m[1]} ${m[2].replace(/ \( [\d.]+ms\)$/u, "").replace(/ # SKIP.*$/u, "")}`);

/**
 * Chạy lại trọn hai bộ kiểm có sẵn trong cây tạm, dưới đồng hồ ngoài `u`/`f` (đứng đầu PATH; hai bộ kiểm có đồng hồ giả
 * riêng của chúng) và một sleep ngoài chỉ ghi vết: gọi được tới nó nghĩa là có lần ngủ thật.
 */
function chayLai(root, { u, f }) {
  const bin = path.join(root, ".bin-ngoai");
  mkdirSync(bin);
  writeFileSync(path.join(bin, "date"), DATE_SHIM, { mode: 0o755 });
  writeFileSync(path.join(bin, "sleep"), `#!/bin/bash\necho "sleep $*" >> "$VET_NGU"\nexit 0\n`, { mode: 0o755 });
  const vet = path.join(root, ".vet-ngu");
  const tmp = path.join(root, ".tmp");
  writeFileSync(vet, "");
  mkdirSync(tmp);
  const kq = { vet: "" };
  for (const tep of HAI_TEP) {
    const r = spawnSync(process.execPath, ["--test", "--test-reporter=tap", tep], {
      cwd: root,
      encoding: "utf8",
      timeout: 240_000,
      env: { PATH: `${bin}:${process.env.PATH}`, HOME: root, TMPDIR: tmp, VET_NGU: vet, DATE_U: u, DATE_F: f, CI: "true" },
    });
    kq[tep] = { code: r.status, danhSach: docTap(r.stdout), ra: r.stdout + r.stderr };
  }
  kq.vet = readFileSync(vet, "utf8").split("\n").filter(Boolean);
  return kq;
}
const caDo = (kq) => HAI_TEP.flatMap((tep) => kq[tep].danhSach.filter((x) => x.startsWith("not ok")).map((x) => `${path.basename(tep)}: ${x}`));

test("ZC42-AC-5 hai tệp ca có sẵn (in-gio-tung-buoc, cong-tac-that-v2) chạy lại trọn dưới đồng hồ giả thứ Tư sau ngày bắt đầu và thứ Năm: cùng danh sách ca, cùng kết quả, không lần sleep thật nào", () => {
  const tu = chayLai(cayChoCaSan(), THU_TU_KE);
  const nam = chayLai(cayChoCaSan(), THU_NAM);
  for (const [ten, kq] of [["thứ Tư", tu], ["thứ Năm", nam]]) {
    for (const tep of HAI_TEP) {
      assert.equal(kq[tep].code, 0, `${ten}, ${path.basename(tep)}: bộ kiểm có sẵn phải thoát 0\n${caDo(kq).join("\n")}\n${kq[tep].ra.slice(-600)}`);
      assert.deepEqual(caDo(kq), [], `${ten}, ${path.basename(tep)}: không ca nào đỏ`);
    }
    assert.deepEqual(kq.vet, [], `${ten}: không lần sleep nào gọi tới được sleep ngoài`);
  }
  assert.ok(tu[HAI_TEP[0]].danhSach.length >= 20 && tu[HAI_TEP[1]].danhSach.length >= 3, `phải chạy trọn hai tệp (thấy ${tu[HAI_TEP[0]].danhSach.length} và ${tu[HAI_TEP[1]].danhSach.length} ca)`);
  for (const tep of HAI_TEP) assert.deepEqual(tu[tep].danhSach, nam[tep].danhSach, `${path.basename(tep)}: danh sách ca và kết quả như nhau ở thứ Tư và thứ Năm`);
});

test("ZC42-AC-5 chiều đỏ: đồng hồ giả của hai tệp ca có sẵn không còn ghim ngày thường (nói thứ Tư) thì lượt thứ Tư đỏ — có lần nghỉ, bước thu đổi; ngày bắt đầu để trống thì vẫn xanh", () => {
  const khongGhim = (s) => {
    assert.ok(s.includes(GIO_DOI_CHIEU), "tệp kiểm có sẵn phải có đồng hồ giả ghim ngày thường");
    return s.replace(GIO_DOI_CHIEU, GIO_NOI_THU_TU);
  };
  const pha = Object.fromEntries(HAI_TEP.map((tep) => [tep, khongGhim]));
  const tu = chayLai(cayChoCaSan(pha), THU_TU_KE);
  assert.ok(tu.vet.length > 0, "không ghim ngày: tệp bọc đã gọi sleep ở thứ Tư (ngủ thật nếu không có sleep ngoài)");
  assert.ok(caDo(tu).length > 0, `không ghim ngày: phải có ca đỏ ở thứ Tư (thấy ${JSON.stringify(caDo(tu))})`);
  const khongNgay = chayLai(cayChoCaSan(pha, { batDau: false }), THU_TU_KE);
  assert.deepEqual([caDo(khongNgay), khongNgay.vet], [[], []], "đối chứng: cùng bản phá mà ngày bắt đầu để trống thì thứ Tư vẫn là lượt một trang, xanh");
});

test("ZC42-AC-5 tệp bọc có đúng một lời gọi job_step smoke thu-br; bản phá viết hai lời gọi thì đỏ", () => {
  const dem = (chu) => chu.split("\n").filter((l) => !/^\s*#/u.test(l)).filter((l) => /\bjob_step smoke thu-br\b/u.test(l)).length;
  const kiem = (chu) => assert.equal(dem(chu), 1, "tệp bọc phải có đúng một lời gọi job_step smoke thu-br");
  const goc = docTepBoc();
  kiem(goc);
  const x = goc.replace("buoc_thu_br() {\n", "buoc_thu_br() {\n  job_step smoke thu-br true\n");
  assert.notEqual(x, goc, "phá phải đổi được chữ tệp bọc");
  assert.throws(() => kiem(x), /đúng một lời gọi job_step smoke thu-br/u);
});
