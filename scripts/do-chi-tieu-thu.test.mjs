// do-chi-tieu-thu.test.mjs — BT31-AC-2: phép đo không chạy được thì tệp bọc thoát khác 0 và nói hỏng ở bước nào; đo ra ô đỏ thì vẫn thoát 0.
// Nhà giả riêng, không chạm DB hay kênh tin. Ca «không nối được DB» và ca «chết lúc nạp» gọi hai thước THẬT, nên mã thoát giả không lệch mã thật.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

const HERE = import.meta.dirname;
const BOC = readFileSync(path.join(HERE, "do-chi-tieu-thu.sh"), "utf8");
const DB = "localhost:5433/oneinvest", KHONG_AI_NGHE = "127.0.0.1:1/oneinvest";

const SONG = "sống — bản thu mới nhất 12 phút trước";
const TUOI = (gio, ma, nhip = SONG) => `console.log(JSON.stringify([{ code: "S06", city: "vn", ageHours: ${gio}, sloHours: 30 }])); console.error("Nhịp sống S03: ${nhip}"); process.exitCode = ${ma};`;
const S09 = (lenh) => `case "$*" in *stg_s09_danh_ba*) ${lenh} ;; *) cat >/dev/null; echo "S06|tin mới|9" ;; esac`;
const TRE = (phan, ma) => `console.log("S06  2026-12-28  9  9  9  9  0  0  0  ${phan}"); process.exitCode = ${ma};`;
const LANH = { tuoi: TUOI(5, 0), tre: TRE("xanh", 0), docker: 'case "$*" in *" -f -"*) cat >/dev/null; echo "S06|tin mới|9" ;; *) echo 40 ;; esac', dang: "" };
const that = (ten) => ({ that: path.join(HERE, ten) });

function chay(sua = {}, boc = BOC) {
  const nha = mkdtempSync(path.join(os.tmpdir(), "bt31-do-")), goc = path.join(nha, "dev/onehub-invest"), ops = path.join(goc, "research-local/ops");
  try {
    for (const d of [path.join(goc, "scripts/lib"), ops, path.join(nha, ".local/bin")]) mkdirSync(d, { recursive: true });
    const c = { ...LANH, ...sua };
    const dat = (dich, n) => (typeof n === "string" ? writeFileSync(dich, n) : symlinkSync(n.that, dich));
    dat(path.join(goc, "scripts/check-freshness.mjs"), c.tuoi);
    dat(path.join(goc, "scripts/thuoc-dang-den-invest.mjs"), c.tre);
    dat(path.join(goc, "scripts/lib/job-step.sh"), that("lib/job-step.sh"));
    dat(path.join(ops, "do-chi-tieu-thu.sql"), "select 1;\n");
    dat(path.join(ops, "do-chi-tieu-thu-xu-ly.mjs"), `console.log("hậu xử lý", process.argv.slice(3).join(" ")); if (process.argv.includes("--dang")) { ${c.dang} }`);
    dat(path.join(nha, ".local/bin/node"), { that: process.execPath });
    dat(path.join(nha, ".local/bin/docker"), `#!/bin/bash\n${c.docker}\n`);
    chmodSync(path.join(nha, ".local/bin/docker"), 0o755);
    dat(path.join(nha, "sync.log"), "sync xong 2026-12-28T01:05:00.000Z (run 20261228010000-ab12)\n");
    assert.equal(boc.split(DB).length, 2, "tệp bọc phải đặt địa chỉ DB đúng một chỗ");
    dat(path.join(nha, "boc.sh"), boc.replace(DB, KHONG_AI_NGHE));
    const r = spawnSync("/bin/bash", [path.join(nha, "boc.sh"), "--dang"], {
      encoding: "utf8", timeout: 60_000, env: { HOME: nha, PATH: "/usr/bin:/bin", CLOUD_SYNC_LOG: path.join(nha, "sync.log"), NODE_PATH: process.env.NODE_PATH ?? "" },
    });
    const ngay = readdirSync(path.join(ops, "chi-tieu"));
    assert.equal(ngay.length, 1, "phải để lại đúng một tệp ngày");
    const buoc = [...r.stderr.matchAll(/^JOB STEP \[do-chi-tieu-thu\] bước ([\w-]+) mã (\d+) /gm)].map((m) => [m[1], Number(m[2])]);
    return { ma: r.status, buoc: Object.fromEntries(buoc), day: buoc.map(([b]) => b), tep: readFileSync(path.join(ops, "chi-tieu", ngay[0]), "utf8"), ra: r.stdout };
  } finally { rmSync(nha, { recursive: true, force: true }); }
}

/** Lượt phải chạy đủ bốn bước, hỏng đúng các bước nêu tên, và tệp ngày không lẫn dòng giờ. Trả tên điều đầu tiên sai, hoặc null. */
function sai(r, ma, hong) {
  if (JSON.stringify(r.day) !== JSON.stringify(["do-tuoi", "do-so-luong", "do-tre", "dang"])) return `dãy bước ${r.day}`;
  if (JSON.stringify(Object.keys(r.buoc).filter((b) => r.buoc[b] !== 0)) !== JSON.stringify(hong)) return `bước hỏng ${JSON.stringify(r.buoc)}`;
  if (ma === 0 ? r.ma !== 0 : r.ma !== r.buoc[hong[0]]) return `mã thoát ${r.ma}`;
  if (!["== 1.", "== 2.", "== 3."].every((p) => r.tep.includes(p)) || r.tep.includes("JOB ")) return "tệp ngày";
  return r.ra.includes("hậu xử lý") ? null : "bước đăng không chạy";
}

const CA = {
  "đo được hết": [{}, 0, []],
  "độ tươi thoát 1 kèm JSON vì có nguồn quá hạn": [{ tuoi: TUOI(90, 1) }, 0, []],
  "nhịp S03 đứt, thước thoát 1 vì quá hạn": [{ tuoi: TUOI(5, 1, "đứt — 400 phút không có bản thu mới") }, 0, []],
  "câu đo S09 lỗi": [{ docker: S09('echo "ERROR: câu S09" >&2; exit 3') }, 1, ["do-tuoi"]],
  "câu đo S09 chạy mà ra rỗng": [{ docker: S09("echo") }, 1, ["do-tuoi"]],
  "không đọc được nhịp S03": [{ tuoi: TUOI(5, 0, "không đo được — vắng thư mục bản thu") }, 1, ["do-tuoi"]],
  "độ trễ thoát 1 vì có ô đỏ": [{ tre: TRE("đỏ", 1) }, 0, []],
  "không nối được DB, hai thước thật": [
    { tuoi: that("check-freshness.mjs"), tre: that("thuoc-dang-den-invest.mjs"), docker: 'echo "could not connect" >&2; exit 2' }, 1, ["do-tuoi", "do-so-luong", "do-tre"]],
  "câu đếm lỗi giữa chừng": [{ docker: 'case "$*" in *ON_ERROR_STOP=1*) echo "ERROR: câu đếm" >&2; exit 3 ;; *" -f -"*) echo "ERROR: câu đếm" >&2 ;; *) echo 40 ;; esac' }, 1, ["do-so-luong"]],
  "độ trễ thoát 2": [{ tre: "process.exitCode = 2;" }, 1, ["do-tre"]],
  "thước trễ thật chết lúc nạp": [{ tre: readFileSync(path.join(HERE, "thuoc-dang-den-invest.mjs"), "utf8") }, 1, ["do-tre"]],
  "bước đăng hỏng": [{ dang: "process.exitCode = 1;" }, 1, ["dang"]],
};
for (const [ten, [sua, ma, hong]] of Object.entries(CA)) {
  test(`BT31-AC-2 ${ten}`, () => {
    const r = chay(sua);
    assert.equal(sai(r, ma, hong), null, JSON.stringify(r, null, 1));
    // Hỏng phải do DB vắng, không phải do thước thiếu thư viện: hai mã thoát ấy trùng nhau.
    if (sua.docker?.includes("could not connect")) assert.match(r.tep + spawnSync(process.execPath, [path.join(HERE, "check-freshness.mjs"), "--json"], {
      encoding: "utf8", env: { ...process.env, WEBHOOK_URL: "", DATABASE_URL: BOC.match(/^export DATABASE_URL=(\S+)$/m)[1].replace(DB, KHONG_AI_NGHE) } }).stderr, /ECONNREFUSED/);
  });
}

const HONG = Object.keys(CA).filter((k) => CA[k][1] !== 0);
const PHA = [
  ["luôn thoát 0", 'exit "$JOB_RC"', "exit 0", HONG],
  ["mọi mã 1 là hỏng", '  [ "${ma[0]}" -le 1 ] || return "${ma[0]}"', '  [ "${ma[0]}" -eq 0 ] || return "${ma[0]}"', ["độ trễ thoát 1 vì có ô đỏ"]],
  ["mọi mã 1 là hỏng, độ tươi", "ma=${PIPESTATUS[1]}", "ma=${PIPESTATUS[0]}", ["độ tươi thoát 1 kèm JSON vì có nguồn quá hạn", "nhịp S03 đứt, thước thoát 1 vì quá hạn"]],
  ["bỏ mã của câu S09", '  [ "$ma" -ne 0 ] || ma=$ma_s09\n', "", ["câu đo S09 lỗi", "câu đo S09 chạy mà ra rỗng"]],
  ["câu S09 ra rỗng là đạt", '  [ -n "$s09" ] || [ "$ma_s09" -ne 0 ] || ma_s09=1\n', "", ["câu đo S09 chạy mà ra rỗng"]],
  ["nhịp S03 không đọc được là đạt", '; [ "$ma" -ne 0 ] || ma=1\n', "\n", ["không đọc được nhịp S03"]],
  ["mọi mã 1 là đạt", '  [ "${ma[2]}" -eq 0 ]\n', "  return 0\n", ["thước trễ thật chết lúc nạp"]],
];
for (const [ten, tu, thanh, doi] of PHA) {
  test(`BT31-AC-2 chiều đỏ: bản ${ten}`, () => {
    assert.equal(BOC.split(tu).length, 2, "bản phá phải sửa đúng một chỗ");
    const pha = BOC.replace(tu, () => thanh);
    assert.deepEqual(Object.entries(CA).filter(([, [sua, ma, hong]]) => sai(chay(sua, pha), ma, hong)).map(([k]) => k), doi);
  });
}
