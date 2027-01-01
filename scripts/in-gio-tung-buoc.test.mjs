// node --test scripts/in-gio-tung-buoc.test.mjs
// ZC36 (claudedp-2312-4): tệp bọc lịch thu in giờ từng bước bằng dòng JOB STEP của scripts/lib/job-step.sh.
// Bốn tệp ở đây: lịch S02 hằng ngày (tác vụ s02-ngay), thu hằng tuần (collector), thu hằng tuần danh mục
// (s08-danh-muc), smoke. Tệp thu đuôi S06 có ca riêng ở scripts/thu-duoi-s06.test.mjs (dùng sẵn bộ shim ở đó).
// Lệnh giả đứng đầu PATH (node, npm, curl, sleep) ghi dãy lời gọi và hỏng theo FAIL_STEP=<nhãn>[:mã]; cổng vòng đời
// giả thoát theo VONG_DOI_RC. Tệp bọc và thư viện chép NGUYÊN vào cây tạm. Không gọi nguồn, không mạng, không DB.
// IN_GIO_TEP_BOC=<thư mục> trỏ tới bản tệp bọc khác (đo đỏ trước trên bản cũ); vắng thì lấy bản trong kho.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, test } from "node:test";
import { findSourceNames, sourceRegistrySeeds } from "./lib/tier-a-source-names.mjs";

const REPO = fileURLToPath(new URL("../", import.meta.url)).replace(/\/$/, "");
const GOC = process.env.IN_GIO_TEP_BOC || REPO;
const SCRATCH = mkdtempSync(path.join(realpathSync(tmpdir()), "in-gio-tung-buoc-"));
after(() => rmSync(SCRATCH, { recursive: true, force: true }));

// ---------------------------------------------------------------- bộ lệnh giả --
// Nhãn bước trong sổ lời gọi: tên tệp .mjs/.js đầu tiên trong đối số (bỏ đuôi), gộp các biến thể cùng vai trò
// (rotate, transform, import, dq) để ca không chép tên tệp của làn thu.
const NODE_SHIM = `#!/bin/bash
step=""
for a in "$@"; do case "$a" in *.mjs|*.js) step="$(basename "$a")"; step="\${step%.*}"; break;; esac; done
[ -z "$step" ] && step=node
case "$step" in *-rotate) step=rotate;; transform-*) step=transform;; import-*) step=import;; dq-*) step=dq;; esac
# BT12 nấc 1: cổng quyền qua quyen-thu.mjs — nhãn giữ nguyên tên cũ; lời node -e
# đọc tuổi của cổng không tính là một bước.
[ "$step" = quyen-thu ] && step=vong-doi
echo "node:$step" >> "$CALLS"
code=0
case "\${FAIL_STEP:-}" in "$step"|"$step":*) code="\${FAIL_STEP#*:}"; [ "$code" = "$FAIL_STEP" ] && code=1 ;; esac
if [ "$code" -ne 0 ]; then echo "Error: connect ECONNREFUSED 127.0.0.1:5433 (giả)" >&2; exit "$code"; fi
if [ "$step" = vong-doi ]; then
  echo "{\\"code\\":\\"X\\",\\"run\\":\\"chay\\",\\"ly_do\\":\\"nguon-paused\\"}"
  exit "\${VONG_DOI_RC:-0}"
fi
[ "$step" = rotate ] && { echo "\${ROTATE_OUT-vn-hanoi}"; exit 0; }
exit 0
`;
const NPM_SHIM = `#!/bin/bash
echo "npm:$*" >> "$CALLS"
case " $* " in *" collect "*) echo "page 1: \${CARDS-12} cards" ;; esac
code=0
case "\${FAIL_STEP:-}" in npm|npm:*) code="\${FAIL_STEP#*:}"; [ "$code" = "$FAIL_STEP" ] && code=1 ;; esac
if [ "$code" -ne 0 ]; then echo "npm ERR! giả" >&2; exit "$code"; fi
exit 0
`;
const CURL_SHIM = `#!/bin/bash
echo "curl" >> "$CALLS"
exit 0
`;
const SLEEP_SHIM = `#!/bin/bash
echo "sleep $*" >> "$CALLS"
exit 0
`;
const PGREP_SHIM = `#!/bin/bash
exit 1
`;
// mktemp giả: mktemp của macOS với -t bỏ qua TMPDIR (dùng _CS_DARWIN_USER_TEMP_DIR), nên tệp tạm của tệp bọc smoke
// sẽ rơi vào thư mục tạm thật của người dùng, ngoài thư mục tạm riêng của test. Shim đưa nó về TMPDIR của test.
const MKTEMP_SHIM = `#!/bin/bash
if [ "\${1:-}" = "-t" ]; then exec /usr/bin/mktemp -p "\${TMPDIR:-/tmp}" "\$2.XXXXXX"; fi
exec /usr/bin/mktemp "$@"
`;
// ZC42: đồng hồ giả — chỉ trả lời +%u và +%F (thứ Năm, ngày thường); còn lại chuyển cho date thật vì job_step cũng dùng.
// Tệp bọc smoke nay chọn lượt theo ngày trong tuần; không ghim ngày thì ca smoke đỏ mọi thứ Tư từ ngày bắt đầu.
const DATE_SHIM = `#!/bin/bash
case "\${1:-}" in +%u) echo 4; exit 0 ;; +%F) echo 2027-01-07; exit 0 ;; esac
exec /bin/date "$@"
`;

/** Dựng cây tạm: chép nguyên tệp (theo GOC) + thư viện job-step.sh (luôn từ kho) + tệp giả; trả gốc. */
function cay(name, { copy = [], dirs = [], files = {} }) {
  const root = mkdtempSync(path.join(SCRATCH, `${name}-`));
  for (const rel of copy) {
    mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    copyFileSync(path.join(GOC, rel), path.join(root, rel));
  }
  mkdirSync(path.join(root, "scripts/lib"), { recursive: true });
  copyFileSync(path.join(REPO, "scripts/lib/job-step.sh"), path.join(root, "scripts/lib/job-step.sh"));
  for (const d of dirs) mkdirSync(path.join(root, d), { recursive: true });
  for (const [rel, body] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    writeFileSync(path.join(root, rel), body);
  }
  const bin = path.join(root, ".shim-bin");
  mkdirSync(bin);
  for (const [ten, than] of [["node", NODE_SHIM], ["npm", NPM_SHIM], ["curl", CURL_SHIM], ["sleep", SLEEP_SHIM], ["pgrep", PGREP_SHIM], ["mktemp", MKTEMP_SHIM], ["date", DATE_SHIM]]) {
    writeFileSync(path.join(bin, ten), than, { mode: 0o755 });
    chmodSync(path.join(bin, ten), 0o755);
  }
  mkdirSync(path.join(root, ".home"), { recursive: true });
  return root;
}

/** Chạy tệp bọc trong cây tạm. TMPDIR riêng để tìm tệp tạm của tệp bọc (smoke đổi đầu ra bộ thu vào đó). */
let lan = 0;
function chay(root, script, env = {}, args = []) {
  const calls = path.join(root, `.calls-${++lan}`);
  writeFileSync(calls, "");
  const tmp = path.join(root, ".tmp");
  mkdirSync(tmp, { recursive: true });
  const r = spawnSync("/bin/bash", [path.join(root, script), ...args], {
    cwd: root,
    env: {
      PATH: `${root}/.shim-bin:/usr/bin:/bin`,
      HOME: path.join(root, ".home"),
      TMPDIR: tmp,
      CALLS: calls,
      FAIL_STEP: "",
      VONG_DOI_RC: "0",
      ...env,
    },
    encoding: "utf8",
    timeout: 30_000,
  });
  return {
    code: r.status,
    stdout: r.stdout,
    stderr: r.stderr,
    calls: readFileSync(calls, "utf8").split("\n").filter(Boolean),
    tmp,
  };
}

// ------------------------------------------------------------------ đọc ghim --
const RE_STEP = /^JOB STEP \[([^\]]+)\] bước (\S+) mã (\d+) giây (\d+) nhanh ([01]) luc (\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z)$/;
const RE_FAIL = /^JOB FAIL \[([^\]]+)\] bước (\S+) mã (\d+)$/;
/** Dãy bước ghim được, theo đúng thứ tự in: [{ job, buoc, ma }]. */
const buocGhim = (r) => r.stderr.split("\n").map((l) => l.match(RE_STEP)).filter(Boolean).map((m) => ({ job: m[1], buoc: m[2], ma: Number(m[3]) }));
const dongFail = (r) => r.stderr.split("\n").map((l) => l.match(RE_FAIL)).filter(Boolean).map((m) => `JOB FAIL [${m[1]}] bước ${m[2]} mã ${m[3]}`);
const coJob = (r) => r.stderr.split("\n").filter((l) => l.startsWith("JOB "));
/** Mọi dòng bắt đầu bằng «JOB » trong stderr phải là dòng ghim đúng khuôn (không dòng lệch, không dòng cắt). */
const kiemKhuon = (r) => {
  const lech = r.stderr.split("\n").filter((l) => l.startsWith("JOB ") && !RE_STEP.test(l) && !RE_FAIL.test(l));
  assert.deepEqual(lech, [], "mọi dòng JOB phải đúng khuôn của scripts/lib/job-step.sh");
};
const ds = (job, ...nhan) => nhan.map((buoc) => ({ job, buoc, ma: 0 }));

// ================================================ 1. lịch S02 hằng ngày (s02-ngay) ==
const TEP_1 = "scripts/airdna-daily.sh";
const SNAP_1 = "collector/snapshots/vn/vn__airdna-research__20261023T000000";

function cay1({ dist = true, snap = true } = {}) {
  const root = cay("s02-ngay", { copy: [TEP_1], dirs: ["pipeline/lib", ...(snap ? [SNAP_1] : [])] });
  if (dist) {
    mkdirSync(path.join(root, "collector/dist"), { recursive: true });
    writeFileSync(path.join(root, "collector/dist/cli.js"), "");
  }
  return root;
}

test("s02-ngay: mọi bước lành → bốn dòng ghim đúng thứ tự (chon-vung, thu, transform, do-phu) mã 0, thoát 0, không có JOB FAIL", () => {
  const r = chay(cay1(), TEP_1);
  assert.equal(r.code, 0, r.stderr);
  assert.deepEqual(r.calls, ["node:vong-doi", "node:rotate", "node:cli", "node:transform", "node:dq"], "dãy lời gọi phải như trước khi sửa");
  assert.deepEqual(buocGhim(r), ds("s02-ngay", "chon-vung", "thu", "transform", "do-phu"));
  assert.deepEqual(dongFail(r), []);
  kiemKhuon(r);
});

test("s02-ngay: thiếu bản dựng → bước dung in dòng ghim trước chon-vung, thoát 0", () => {
  const r = chay(cay1({ dist: false }), TEP_1);
  assert.equal(r.code, 0, r.stderr);
  assert.equal(r.calls[1], "npm:run build", "bước dựng bản dựng vẫn chạy khi thiếu dist");
  assert.deepEqual(buocGhim(r), ds("s02-ngay", "dung", "chon-vung", "thu", "transform", "do-phu"));
});

test("s02-ngay: thiếu bản dựng mà bước dựng hỏng (thoát 9) → dòng dung mã 9 kèm JOB FAIL, thoát 9 như trước khi sửa, không chạy bước nào sau", () => {
  // bẫy (a) ở dạng chuỗi `||`: gọi trần thì set -e làm lượt chết trước khi in dòng ghim
  const r = chay(cay1({ dist: false }), TEP_1, { FAIL_STEP: "npm:9" });
  assert.equal(r.code, 9, r.stderr);
  assert.deepEqual(buocGhim(r), [{ job: "s02-ngay", buoc: "dung", ma: 9 }]);
  assert.deepEqual(dongFail(r), ["JOB FAIL [s02-ngay] bước dung mã 9"]);
  assert.deepEqual(r.calls, ["node:vong-doi", "npm:run build"], "không gọi bước nào sau bước dựng hỏng");
  kiemKhuon(r);
});

test("s02-ngay: dạng ngắn — vòng xoay không còn thị trường → chỉ một dòng chon-vung, thoát 0", () => {
  const r = chay(cay1(), TEP_1, { ROTATE_OUT: "" });
  assert.equal(r.code, 0, r.stderr);
  assert.deepEqual(buocGhim(r), ds("s02-ngay", "chon-vung"));
  assert.deepEqual(r.calls, ["node:vong-doi", "node:rotate"], "không gọi bộ thu");
});

test("s02-ngay: thu xong mà phép liệt kê không thấy snapshot mới → hai dòng chon-vung, thu; thoát 1 như trước khi sửa", () => {
  // Hành vi cũ, giữ nguyên: tệp có set -e + pipefail nên phép gán SNAP từ `ls | head` không khớp gì làm lượt kết thúc
  // ngay, trước dòng «không thấy snapshot mới» — không chạy transform và bước đo. Mã thoát là mã của `ls` khi không
  // khớp gì: 1 trên macOS (máy thu), 2 với ls của GNU (runner CI). Đo ngay trên máy đang chạy, và ghim 1 cho macOS.
  const maLs = spawnSync("bash", ["-c", 'ls -td "$1"/khong-co__* 2>/dev/null', "bash", SCRATCH]).status;
  assert.ok(maLs > 0, `ls không khớp gì phải thoát khác 0 (được ${maLs})`);
  if (process.platform === "darwin") assert.equal(maLs, 1, "máy thu chạy macOS: ls không khớp gì thoát 1");
  const r = chay(cay1({ snap: false }), TEP_1);
  assert.equal(r.code, maLs, `mã thoát như trước khi sửa (được ${r.code})\n${r.stdout}\n${r.stderr}`);
  assert.deepEqual(buocGhim(r), ds("s02-ngay", "chon-vung", "thu"));
  assert.deepEqual(dongFail(r), [], "không có bước hỏng: hai dòng ghim đều mã 0");
  assert.deepEqual(r.calls, ["node:vong-doi", "node:rotate", "node:cli"], "không chạy transform và bước đo");
  assert.ok(!r.stderr.includes("không thấy snapshot mới"), "hành vi cũ: lượt kết thúc trước dòng ấy");
  assert.ok(!/\+07:00 done/u.test(r.stdout), "hành vi cũ: không in dòng kết «done»");
});

for (const [nhan, ma, conLai] of [
  ["node:cli", 3, ["node:transform", "node:dq"]],
  ["node:transform", 2, ["node:dq"]],
]) {
  test(`s02-ngay: bước hỏng (${nhan} thoát ${ma}) → dòng ghim mã ${ma} kèm JOB FAIL, thoát ${ma} như trước khi sửa, không chạy bước sau`, () => {
    const r = chay(cay1(), TEP_1, { FAIL_STEP: `${nhan.slice(5)}:${ma}` });
    assert.equal(r.code, ma, `mã thoát phải là mã của bước hỏng (được ${r.code})\n${r.stderr}`);
    const b = buocGhim(r);
    const ten = nhan === "node:cli" ? "thu" : "transform";
    assert.equal(b.at(-1)?.buoc, ten);
    assert.equal(b.at(-1)?.ma, ma);
    assert.deepEqual(dongFail(r), [`JOB FAIL [s02-ngay] bước ${ten} mã ${ma}`]);
    for (const c of conLai) assert.ok(!r.calls.includes(c), `bước ${c} không được gọi sau bước hỏng`);
    kiemKhuon(r);
  });
}

test("s02-ngay: bước chọn vùng hỏng (thoát 4) → dòng chon-vung mã 4, thoát 4 như trước khi sửa", () => {
  const r = chay(cay1(), TEP_1, { FAIL_STEP: "rotate:4" });
  assert.equal(r.code, 4, r.stderr);
  assert.deepEqual(buocGhim(r), [{ job: "s02-ngay", buoc: "chon-vung", ma: 4 }]);
  assert.deepEqual(dongFail(r), ["JOB FAIL [s02-ngay] bước chon-vung mã 4"]);
});

test("s02-ngay: cổng vòng đời từ chối (3) → thoát 0, không in dòng JOB nào; cổng lỗi (2) → thoát 1, không in dòng JOB nào", () => {
  const dong = chay(cay1(), TEP_1, { VONG_DOI_RC: 3 });
  assert.equal(dong.code, 0, dong.stderr);
  assert.match(dong.stdout, /bỏ qua lượt thu/u);
  assert.deepEqual(coJob(dong), [], "cổng đóng là nhịp không có việc");
  const loi = chay(cay1(), TEP_1, { VONG_DOI_RC: 2 });
  assert.equal(loi.code, 1, loi.stderr);
  assert.deepEqual(coJob(loi), []);
});

// ================================================ 2. thu hằng tuần (collector) ==
const TEP_2 = "pipeline/scripts/weekly-with-jitter.sh";
const COLLECT_GIA = `#!/bin/bash
echo "weekly-collect$(printf ' «%s»' "$@")" >> "$CALLS"
echo "ra-thuong-tu-collect"
echo "ra-loi-tu-collect" >&2
exit "\${WEEKLY_RC:-0}"
`;
const cay2 = () => cay("collector", { copy: [TEP_2], files: { "pipeline/scripts/weekly-collect.sh": COLLECT_GIA } });

test("collector: mọi bước lành → MỘT dòng ghim thu-tuan mã 0 sau lúc ngủ, thoát 0; đối số chuyển nguyên vẹn cho bước thu tuần", () => {
  const r = chay(cay2(), TEP_2, {}, ["ha-noi", "x y"]);
  assert.equal(r.code, 0, r.stderr);
  assert.ok(/^sleep \d+$/u.test(r.calls[1]), "lúc ngủ ngẫu nhiên vẫn chạy sau cổng và trước bước thu, và không tính vào bước");
  assert.deepEqual(r.calls.slice(2), ["weekly-collect «ha-noi» «x y»"]);
  assert.deepEqual(buocGhim(r), ds("collector", "thu-tuan"));
  assert.deepEqual(dongFail(r), []);
  kiemKhuon(r);
  // đầu ra của bước thu tuần đi qua nguyên vẹn (không rơi vào dòng ghim); dòng ghim ở stderr = log launchd
  assert.match(r.stdout, /ra-thuong-tu-collect/u);
  assert.match(r.stderr, /ra-loi-tu-collect/u);
});

test("collector: bước thu tuần hỏng (thoát 5) → dòng ghim thu-tuan mã 5 kèm JOB FAIL ở log launchd, thoát 5 như trước khi sửa", () => {
  const r = chay(cay2(), TEP_2, { WEEKLY_RC: 5 });
  assert.equal(r.code, 5, `mã thoát của bước thu tuần phải thành mã thoát của tệp bọc (được ${r.code})\n${r.stderr}`);
  assert.deepEqual(buocGhim(r), [{ job: "collector", buoc: "thu-tuan", ma: 5 }]);
  assert.deepEqual(dongFail(r), ["JOB FAIL [collector] bước thu-tuan mã 5"]);
  kiemKhuon(r);
});

test("collector: cổng vòng đời từ chối (3) → thoát 0, không ngủ, không gọi bước thu tuần, không in dòng JOB nào", () => {
  const r = chay(cay2(), TEP_2, { VONG_DOI_RC: 3 });
  assert.equal(r.code, 0, r.stderr);
  assert.deepEqual(r.calls, ["node:vong-doi"], "chỉ gọi cổng vòng đời");
  assert.deepEqual(coJob(r), []);
});

// ============================================ 3. thu hằng tuần danh mục (s08-danh-muc) ==
const TEP_3 = "scripts/s08-danh-muc/s08-weekly.sh";
const SNAP_3 = "collector/snapshots/vn/vn__s08-danh-muc__20261220T000000";
const cay3 = (snap = true) => cay("s08-danh-muc", {
  copy: [TEP_3],
  dirs: ["collector", ...(snap ? [SNAP_3] : [])],
  files: { ".home/.oneinvest/s08.env": "S08_API_BASE=https://example.test\n" },
});

test("s08-danh-muc: mọi bước lành → hai dòng ghim thu, nap mã 0, thoát 0", () => {
  const r = chay(cay3(), TEP_3);
  assert.equal(r.code, 0, r.stderr);
  assert.deepEqual(r.calls, ["node:vong-doi", "node:cli", "node:import"], "dãy lời gọi phải như trước khi sửa");
  assert.deepEqual(buocGhim(r), ds("s08-danh-muc", "thu", "nap"));
  assert.deepEqual(dongFail(r), []);
  assert.match(r.stdout, /thu \+ nạp xong \(vn__s08-danh-muc__/u, "dòng kết cũ vẫn in");
  kiemKhuon(r);
});

for (const [nhan, ten, conLai] of [["cli:4", "thu", ["node:import"]], ["import:2", "nap", []]]) {
  test(`s08-danh-muc: bước hỏng (${ten}, lệnh thoát ${nhan.slice(-1)}) → dòng ghim mã khác 0 kèm JOB FAIL, thoát 1 như trước khi sửa`, () => {
    const r = chay(cay3(), TEP_3, { FAIL_STEP: nhan });
    assert.equal(r.code, 1, `tệp bọc thoát 1 ở bước hỏng (được ${r.code})\n${r.stderr}`);
    const b = buocGhim(r);
    assert.equal(b.at(-1)?.buoc, ten);
    assert.equal(b.at(-1)?.ma, Number(nhan.slice(-1)));
    assert.deepEqual(dongFail(r), [`JOB FAIL [s08-danh-muc] bước ${ten} mã ${nhan.slice(-1)}`]);
    for (const c of conLai) assert.ok(!r.calls.includes(c), `bước ${c} không được gọi sau bước hỏng`);
    kiemKhuon(r);
  });
}

test("s08-danh-muc: thu xong mà không thấy snapshot → chỉ dòng thu mã 0, thoát 1 như trước khi sửa", () => {
  const r = chay(cay3(false), TEP_3);
  assert.equal(r.code, 1, r.stderr);
  assert.deepEqual(buocGhim(r), ds("s08-danh-muc", "thu"));
  assert.ok(!r.calls.includes("node:import"));
});

test("s08-danh-muc: cổng vòng đời từ chối (3) → thoát 0, không in dòng JOB nào", () => {
  const r = chay(cay3(), TEP_3, { VONG_DOI_RC: 3 });
  assert.equal(r.code, 0, r.stderr);
  assert.deepEqual(coJob(r), []);
});

// ============================================================ 4. smoke (smoke) ==
const TEP_4 = "scripts/smoke-daily.sh";
const cay4 = () => cay("smoke", { copy: [TEP_4], dirs: ["collector"] });
/** Tệp tạm của tệp bọc smoke (nơi đầu ra bộ thu được đổi vào): nội dung gộp của mọi tệp trong TMPDIR riêng. */
const tapTam = (r) => readdirSync(r.tmp).map((f) => readFileSync(path.join(r.tmp, f), "utf8")).join("\n");

test("smoke: mọi bước lành → một dòng ghim thu-br mã 0 ở log launchd, KHÔNG rơi vào tệp tạm của bộ thu, thoát 0", () => {
  const r = chay(cay4(), TEP_4, { CARDS: 12 });
  assert.equal(r.code, 0, r.stderr);
  assert.equal(r.calls[0], "node:vong-doi");
  assert.ok(r.calls[1]?.startsWith("npm:run collect"), "bước smoke vẫn gọi bộ thu danh sách một trang");
  assert.deepEqual(buocGhim(r), ds("smoke", "thu-br"));
  assert.deepEqual(dongFail(r), []);
  assert.match(r.stdout, /smoke: OK \(\d+ cards trang 1\)/u, "dòng kết cũ vẫn in");
  // bẫy (c): dòng ghim phải ở ngoài phần đổi đầu ra — tệp tạm chỉ có đầu ra của bộ thu
  const tam = tapTam(r);
  assert.match(tam, /page 1: 12 cards/u, "tệp tạm nhận đầu ra của bộ thu như trước");
  assert.ok(!tam.includes("JOB "), "tệp tạm không được chứa dòng ghim");
  kiemKhuon(r);
});

test("smoke: bộ thu đổ vỡ (thoát 7) → dòng ghim thu-br mã 7 kèm JOB FAIL ở log launchd, thoát 1 như trước khi sửa", () => {
  const r = chay(cay4(), TEP_4, { FAIL_STEP: "npm:7" });
  assert.equal(r.code, 1, r.stderr);
  assert.deepEqual(buocGhim(r), [{ job: "smoke", buoc: "thu-br", ma: 7 }]);
  assert.deepEqual(dongFail(r), ["JOB FAIL [smoke] bước thu-br mã 7"]);
  assert.match(r.stderr, /smoke: collector CRASH/u, "dòng lỗi cũ vẫn in");
  assert.ok(!tapTam(r).includes("JOB "), "tệp tạm không được chứa dòng ghim");
  kiemKhuon(r);
});

test("smoke: bộ thu không in số card (đổi markup hoặc bị chặn) → vẫn thoát 0 với dòng thu-br mã 0 và dòng WARN cũ", () => {
  const r = chay(cay4(), TEP_4, { CARDS: "" });
  assert.equal(r.code, 0, r.stderr);
  assert.deepEqual(buocGhim(r), ds("smoke", "thu-br"));
  assert.match(r.stderr, /smoke: WARN/u);
});

test("smoke: cổng vòng đời từ chối (3) → thoát 0, không gọi bộ thu, không in dòng JOB nào", () => {
  const r = chay(cay4(), TEP_4, { VONG_DOI_RC: 3 });
  assert.equal(r.code, 0, r.stderr);
  assert.deepEqual(r.calls, ["node:vong-doi"]);
  assert.deepEqual(coJob(r), []);
});

// ================================================== luật chung của bốn tệp bọc ==
test("bốn tệp bọc: thư viện job-step.sh vắng hoặc hỏng → vẫn chạy đủ bước như có thư viện, cảnh báo một dòng, không dòng JOB", () => {
  const CANH_BAO = "⚠️ không nạp được scripts/lib/job-step.sh — lượt vẫn chạy, không in giờ từng bước";
  const boNgu = (r) => r.calls.map((l) => l.replace(/^sleep \d+$/u, "sleep <ngẫu nhiên>"));
  const HONG = { [TEP_1]: { FAIL_STEP: "transform:4" }, [TEP_2]: { WEEKLY_RC: "6" }, [TEP_3]: { FAIL_STEP: "import" }, [TEP_4]: { FAIL_STEP: "npm:7" } };
  for (const [tep, cayX] of [[TEP_1, cay1], [TEP_2, cay2], [TEP_3, () => cay3()], [TEP_4, cay4]]) {
    const du = chay(cayX(), tep);
    assert.equal(du.code, 0, `${tep}: đối chứng có thư viện phải thoát 0 (${du.stderr})`);
    assert.ok(du.calls.length > 1 && coJob(du).length > 0 && !du.stderr.includes(CANH_BAO), `${tep}: đối chứng phải có lời gọi và dòng JOB`);
    for (const [kieu, lam] of [["vắng", (f) => rmSync(f)], ["hỏng cú pháp", (f) => writeFileSync(f, "job_step() {\n")]]) {
      const root = cayX();
      lam(path.join(root, "scripts/lib/job-step.sh"));
      const r = chay(root, tep);
      assert.equal(r.code, 0, `${tep}, thư viện ${kieu}: lượt phải thoát 0 như có thư viện (${r.stderr})`);
      assert.deepEqual(boNgu(r), boNgu(du), `${tep}, thư viện ${kieu}: dãy lời gọi phải y như có thư viện`);
      assert.equal(r.stderr.split(CANH_BAO).length, 2, `${tep}, thư viện ${kieu}: đúng một dòng cảnh báo`);
      assert.deepEqual(coJob(r), [], `${tep}, thư viện ${kieu}: không dòng JOB nào`);
    }
    // cổng đóng khi vắng thư viện: im như trước, không cảnh báo (phép đo của hồ sơ cong-tac-that đòi đúng một dòng)
    const dong = cayX();
    rmSync(path.join(dong, "scripts/lib/job-step.sh"));
    const d = chay(dong, tep, { VONG_DOI_RC: "3" });
    assert.deepEqual([d.code, d.stderr], [0, ""], `${tep}: cổng đóng khi vắng thư viện phải thoát 0 và không in gì ở stderr`);
    // bước hỏng khi vắng thư viện: mã thoát vẫn y như có thư viện
    const hong = [cayX(), cayX()];
    rmSync(path.join(hong[1], "scripts/lib/job-step.sh"));
    const [a, b] = hong.map((root) => chay(root, tep, HONG[tep]));
    assert.notEqual(a.code, 0, `${tep}: ca bước hỏng phải thoát khác 0`);
    assert.equal(b.code, a.code, `${tep}: bước hỏng khi vắng thư viện phải cùng mã thoát`);
  }
});

test("năm tệp bọc: nhãn bước và tên tác vụ không mang tên nguồn thật", () => {
  // tên tác vụ điều phối giao; nhãn bước lấy từ chính các lời gọi job_step trong tệp bọc. Danh sách tên thật đọc từ
  // db/migrations qua scripts/lib/tier-a-source-names.mjs (không viết cứng tên vào test).
  const danhSach = sourceRegistrySeeds();
  assert.ok(findSourceNames(`${danhSach[1].realName}-x`, danhSach).length > 0, "tự kiểm: bộ tìm phải nhận diện được tên thật");
  for (const tep of [TEP_1, TEP_2, TEP_3, TEP_4]) {
    const goc = readFileSync(path.join(REPO, tep), "utf8");
    const goi = [...goc.replace(/^\s*#.*$/gmu, "").matchAll(/job_step ([\w-]\S*) (\S+) /gu)];
    assert.ok(goi.length > 0 && goi.length === goc.match(/^[^#\n]*\bjob_(?:step|run)(?:_ghi)? [\w-]/gmu).length, `${tep}: phải rút được nhãn của mọi lời gọi (được ${goi.length})`);
    const loi = goi.flatMap((m) => findSourceNames(`${m[1]} ${m[2]}`, danhSach).map((x) => x.code));
    assert.deepEqual(loi, [], `${tep}: tên tác vụ và nhãn bước phải gọi nguồn bằng mã, không bằng tên thật`);
  }
  // thu đuôi S06 ghi qua hai hàm riêng buoc, buoc_ghi và tên tác vụ TAC_VU
  const duoi = readFileSync(path.join(REPO, "scripts/thu-duoi-s06.sh"), "utf8");
  const nhan = [...duoi.matchAll(/(?:buoc_ghi|buoc) ([a-z][\w-]*) /gu)].map((m) => m[1]);
  assert.deepEqual([...new Set(nhan)].sort(), ["cat-moc", "chon-nap", "doc-vung", "nap", "thu", "transform"], "phải rút được đủ sáu nhãn thật");
  const tacVu = duoi.match(/^TAC_VU=(\S+)/mu)?.[1];
  assert.ok(tacVu, "tệp bọc phải khai TAC_VU (tên tác vụ trong dòng ghim)");
  for (const x of [...nhan, tacVu]) assert.deepEqual(findSourceNames(x, danhSach), [], `«${x}» phải gọi nguồn bằng mã, không bằng tên thật`);
});
