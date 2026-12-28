// so-luot-chay-thuan.test.mjs — BT5 so-luot-chay-s06: ca KHÔNG DB của sổ lượt chạy (khai job, bộ đọc dòng `JOB STEP`). CI chạy tệp này.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { constants, accessSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

import { docLog } from "../so-luot-chay/doc.mjs";
import { ganLuot } from "../so-luot-chay/gom.mjs";
import { JOBS } from "../so-luot-chay/job.mjs";
import { BUOC_THAT, LUOT_CU, sinhLogThat } from "./so-luot-chay-log-that.mjs";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const TMP = mkdtempSync(path.join(tmpdir(), "slc-thuan-"));
after(() => rmSync(TMP, { recursive: true, force: true }));

const JOB = "chotot-daily";
const bam = (b) => createHash("sha256").update(b).digest("hex");
const log = (...dong) => Buffer.from(dong.map((d) => `${d}\n`).join(""), "utf8");


test("SLC-AC-2 dòng cũ không giờ: đủ năm bước, đúng bước, mã, giây; hai ô giờ trống", () => {
  const { rows, rejects } = docLog(log("mở đầu lượt", ...LUOT_CU, "kết thúc"), JOB);
  assert.deepEqual(rejects, []);
  assert.deepEqual(rows.map((r) => [r.step, r.exitCode, r.seconds, r.fastRun, r.startedAt, r.endedAt, r.lineNo, r.repeatNo]), [
    ["transform-chotot", 0, 646, false, null, null, 2, 1],
    ["transform-media", 0, 21, false, null, null, 3, 1],
    ["refresh-bait-gap", 0, 23, false, null, null, 4, 1],
    ["resolve-properties", 0, 10, false, null, null, 5, 1],
    ["xep-hang-gia", 0, 24, false, null, null, 6, 1],
  ]);
});

test("SLC-AC-2 dòng có luc: kết thúc đúng luc, bắt đầu bằng kết thúc trừ số giây; mã khác 0 và lượt nhanh đọc đúng", () => {
  const { rows, rejects } = docLog(log("JOB STEP [chotot-daily] bước transform-media mã 7 giây 62 nhanh 1 luc 2026-12-21T22:31:02Z"), JOB);
  assert.deepEqual(rejects, []);
  assert.equal(rows.length, 1);
  const [r] = rows;
  assert.deepEqual([r.step, r.exitCode, r.seconds, r.fastRun], ["transform-media", 7, 62, true]);
  assert.equal(r.endedAt.toISOString(), "2026-12-21T22:31:02.000Z");
  assert.equal(r.startedAt.toISOString(), "2026-12-21T22:30:00.000Z");
});

// E2: số dòng có `luc` mà bộ đọc phải trả trên log job_step thật — thiếu là bộ đọc bỏ sót dòng mới.
function kiemDuDongLuc(rows, soMongDoi) {
  const coLuc = rows.filter((r) => r.endedAt).length;
  if (coLuc !== soMongDoi) throw new Error(`SLC-AC-2 thiếu dòng có luc (đọc ${coLuc}, cần ${soMongDoi})`);
}

test("SLC-AC-2 log do job_step THẬT in (source nguyên job-step.sh): đúng dòng, mã, giây, luc nằm giữa hai đồng hồ của test; dòng cũ hai giờ trống; job khác vắng", () => {
  const { buf, t0, t1 } = sinhLogThat(path.join(TMP, "that.log"));
  const { rows, rejects } = docLog(buf, JOB);
  assert.equal(rejects.length, 0);
  const buocJob = BUOC_THAT.filter(([job]) => job === JOB);
  assert.equal(rows.length, LUOT_CU.length + buocJob.length);
  const cu = rows.slice(0, LUOT_CU.length);
  assert.deepEqual(cu.map((r) => [r.step, r.exitCode, r.seconds]), LUOT_CU.map((d) => { const m = / bước (\S+) mã (\d+) giây (\d+)/.exec(d); return [m[1], +m[2], +m[3]]; }));
  for (const r of cu) { assert.equal(r.startedAt, null); assert.equal(r.endedAt, null); }
  const moi = rows.slice(LUOT_CU.length);
  kiemDuDongLuc(rows, buocJob.length);
  buocJob.forEach(([, nhan, ma, ngu], i) => {
    const r = moi[i];
    assert.equal(r.step, nhan);
    assert.equal(r.exitCode, ma);
    assert.ok(r.seconds >= ngu && r.seconds <= ngu + 1, `${nhan}: giây ${r.seconds}`);
    assert.ok(r.endedAt.getTime() >= Math.floor(t0 / 1000) * 1000 && r.endedAt.getTime() <= t1, `${nhan}: luc ${r.endedAt.toISOString()} ngoài [${t0}, ${t1}]`);
    assert.equal(r.startedAt.getTime(), r.endedAt.getTime() - r.seconds * 1000);
  });
  assert.equal(moi.length, buocJob.length, "dòng của job khác lọt vào");
});

test("SLC-AC-2 chiều đỏ: bộ đọc neo cột nhanh ở cuối dòng bỏ sót dòng có luc trên cùng log → đỏ ghim", async () => {
  const goc = readFileSync(path.join(GOC, "pipeline/so-luot-chay/doc.mjs"), "utf8");
  const dot = goc.replace(/nhanh \(\[01\]\)\(\?: luc [^$]*\$\//, ["nhanh ", "([01])$/"].join(""));
  assert.notEqual(dot, goc, "đột biến không áp được — khuôn bộ đọc đã đổi");
  const tep = path.join(TMP, "doc-dot-bien.mjs");
  writeFileSync(tep, dot);
  const { docLog: docDot } = await import(tep);
  const { buf } = sinhLogThat(path.join(TMP, "that-do.log"));
  const { rows } = docDot(buf, JOB);
  assert.throws(() => kiemDuDongLuc(rows, BUOC_THAT.filter(([job]) => job === JOB).length), /SLC-AC-2 thiếu dòng có luc/);
});

test("SLC-AC-2 dòng của job khác, kể cả tên bắt đầu giống, không vào dòng đọc được lẫn dòng lỗi", () => {
  const { rows, rejects } = docLog(log(
    "JOB STEP [chotot-daily-2] bước transform-chotot mã 0 giây 1 nhanh 0",
    "JOB STEP [zalo-import] bước import mã 0 giây 1 nhanh 0",
    "JOB FAIL [chotot-daily] bước transform-chotot mã 7",
    LUOT_CU[0],
  ), JOB);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].lineNo, 4);
  assert.deepEqual(rejects, []);
});

test("SLC-AC-2 vị trí tính bằng byte khi log có chữ tiếng Việt đứng trước; dấu băm là của byte dòng", () => {
  const buf = log("Đã nạp 1.203 tin, bỏ 4 tin trùng — xong", ...LUOT_CU);
  const { rows } = docLog(buf, JOB);
  assert.equal(rows.length, 5);
  for (const [i, r] of rows.entries()) {
    const dong = Buffer.from(LUOT_CU[i], "utf8");
    assert.deepEqual(buf.subarray(r.offset, r.offset + dong.length), dong);
    assert.equal(r.lineHash, bam(dong));
  }
});

test("SLC-AC-2 dòng thường có byte hỏng không làm bộ đọc lỗi và không đổi kết quả", () => {
  const hong = Buffer.concat([Buffer.from("tiến độ "), Buffer.from([0xff, 0x00, 0xc4]), Buffer.from(" 40%\n")]);
  const { rows, rejects } = docLog(Buffer.concat([hong, log(...LUOT_CU)]), JOB);
  assert.deepEqual(rejects, []);
  assert.deepEqual(rows.map((r) => r.lineHash), docLog(log(...LUOT_CU), JOB).rows.map((r) => r.lineHash));
  assert.equal(rows[0].offset, hong.length);
});

test("SLC-AC-2 dòng giống hệt nhau được đánh số lần xuất hiện, riêng cho từng nội dung", () => {
  const { rows } = docLog(log(...LUOT_CU, ...LUOT_CU, LUOT_CU[0]), JOB);
  assert.deepEqual(rows.map((r) => r.repeatNo), [1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3]);
});

test("SLC-AC-3 dòng ghim sai khuôn thành dòng lỗi có số dòng và 120 ký tự đầu, không bị bỏ im lặng", () => {
  const sai = [
    "JOB STEP [chotot-daily] bước transform-chotot mã 0 giây",
    "tiền tố lạ JOB STEP [chotot-daily] bước transform-chotot mã 0 giây 1 nhanh 0",
    "JOB STEP [chotot-daily] bước transform-chotot mã 0 giây 1 nhanh 0 luc 2026-02-30T00:00:00Z",
    "JOB STEP [chotot-daily] bước transform-chotot mã 0 giây 1 nhanh 0 luc 2026-12-21T25:00:00Z",
    `JOB STEP [chotot-daily] bước ${"x".repeat(200)} thừa`,
    "JOB STEP [chotot-daily] bước a\u0000b mã 0 giây 1 nhanh 2",
  ];
  const { rows, rejects } = docLog(log(LUOT_CU[0], ...sai), JOB);
  assert.equal(rows.length, 1);
  assert.deepEqual(rejects.map((r) => r.lineNo), [2, 3, 4, 5, 6, 7]);
  assert.equal(rejects[0].head, sai[0]);
  assert.equal(rejects[4].head, sai[4].slice(0, 120));
  assert.ok(rejects[5].head.includes("a\uFFFDb") && !rejects[5].head.includes("\u0000"), "byte NUL phải được thay trước khi vào Postgres");
  assert.equal(rejects[2].lineHash, bam(Buffer.from(sai[2], "utf8")));
  assert.ok(rejects.every((r) => r.repeatNo === 1));
});

test("SLC-AC-3 dòng cuối chưa có dấu xuống dòng thì chưa đọc; log rỗng ra hai danh sách rỗng", () => {
  const { rows, rejects } = docLog(Buffer.from(`${LUOT_CU[0]}\n${LUOT_CU[1].slice(0, 40)}`, "utf8"), JOB);
  assert.deepEqual([rows.length, rejects.length], [1, 0]);
  assert.deepEqual(docLog(Buffer.alloc(0), JOB), { rows: [], rejects: [] });
});

test("SLC-AC-3 giá trị Postgres không nhận được (NUL trong tên bước, số quá lớn) là dòng lỗi, không làm hỏng cả lượt nạp", () => {
  const { rows, rejects } = docLog(log(
    "JOB STEP [chotot-daily] bước a\u0000b mã 0 giây 1 nhanh 0",
    "JOB STEP [chotot-daily] bước transform-chotot mã 0 giây 99999999999 nhanh 0",
    LUOT_CU[0],
  ), JOB);
  assert.deepEqual([rows.length, rejects.map((r) => r.lineNo)], [1, [1, 2]]);
});

const NHAC = ". Thêm bước thì ghi chuỗi trước đó vào oldSteps, cùng PR";

/**
 * Dãy bước rút từ chính tệp bọc, so với khai của job. Lấy MỌI lời gọi ghi dòng JOB STEP ngoài chú thích, dù thụt lề,
 * đứng sau lệnh khác hay tên job viết kiểu khác: lời gọi nào không đọc ra đúng tên job thì cũng là lệch.
 */
function kiemChuoiBuoc(chuTepBoc, khai) {
  const ma = chuTepBoc.replace(/(^|\s)#.*$/gm, "$1");
  const goi = [...ma.matchAll(/\bjob_(?:run|step|step_ghi)\s+(\S+)\s+(\S+)/g)].map((m) => [m[1], m[2]]);
  assert.ok(goi.length > 0, "không rút được bước nào từ tệp bọc");
  assert.deepEqual(goi, khai.steps.map((b) => [khai.job, b]), `SLC-AC-7 chuỗi bước lệch tệp bọc: ${khai.schedule}${NHAC}`);
}

test("SLC-AC-7 khai job đúng tên, nguồn, log và chuỗi bước của tệp bọc", () => {
  assert.equal(JOBS.length, 1);
  const [khai] = JOBS;
  assert.deepEqual([khai.job, khai.source, khai.log], [JOB, "S06", "pipeline/logs/chotot.log"]);
  const chu = readFileSync(path.join(GOC, "scripts/chotot-daily.sh"), "utf8");
  kiemChuoiBuoc(chu, khai);
  // Chiều đỏ theo LỚP «mọi cách tệp bọc ghi thêm một bước», không theo một dạng viết.
  const them = {
    "đầu dòng": `job_run ${JOB} buoc-moi node x.mjs`,
    "thụt lề trong if": `if true; then\n  job_run ${JOB} buoc-moi node x.mjs\nfi`,
    "sau &&": `true && job_run ${JOB} buoc-moi node x.mjs`,
    "job_step": `job_step ${JOB} buoc-moi node x.mjs`,
    "job_step_ghi": `job_step_ghi ${JOB} buoc-moi 0 1`,
    "tên job trong nháy": `job_run "${JOB}" buoc-moi node x.mjs`,
    "tên job qua biến": 'job_run "$TEN_JOB" buoc-moi node x.mjs',
  };
  for (const [cach, dong] of Object.entries(them)) {
    assert.throws(() => kiemChuoiBuoc(`${chu}\n${dong}\n`, khai), /SLC-AC-7 chuỗi bước lệch tệp bọc: s06-ngay\. .*oldSteps/, `lọt: ${cach}`);
  }
  kiemChuoiBuoc(`${chu}\n# job_run ${JOB} buoc-cu node x.mjs\ntrue # job_run ${JOB} buoc-cu\n`, khai);
});

test("SLC-AC-7 bộ đọc không đổi nội dung hay mtime của log", () => {
  const tep = path.join(TMP, "chotot.log");
  writeFileSync(tep, log(...LUOT_CU));
  const truoc = [bam(readFileSync(tep)), statSync(tep).mtimeMs];
  assert.equal(docLog(readFileSync(tep), JOB).rows.length, 5);
  assert.deepEqual([bam(readFileSync(tep)), statSync(tep).mtimeMs], truoc);
});

const BUOC = ["b1", "b2", "b3"];
const gio = (chu) => (chu ? new Date(`2026-12-20T${chu}:00Z`) : null);
/** Dòng đã tách, đủ cho phép gom: bước, giờ bắt đầu, giờ kết thúc, vị trí. */
const dong = (step, bd, kt, offset = 0) => ({ step, startedAt: gio(bd), endedAt: gio(kt), offset });
const gom = (moi, them = {}) => ganLuot(moi, { cuoi: null, steps: BUOC, daCo: new Set(), ...them });
const khoa = (ds) => ds.map((r) => r.runKey);

test("SLC-AC-5 gom lượt: số bước quay lại thì mở lượt mới; khoá là giờ bắt đầu; ghi số bước và số bước đòi hỏi", () => {
  const kq = gom([dong("b1", "05:30", "05:31"), dong("b3", "05:31", "05:32"), dong("b2", "05:40", "05:41")]);
  assert.deepEqual(khoa(kq), ["2026-12-20T05:30:00.000Z", "2026-12-20T05:30:00.000Z", "2026-12-20T05:40:00.000Z"]);
  assert.deepEqual(kq.map((r) => [r.step, r.stepNo, r.stepsExpected]), [["b1", 1, 3], ["b3", 3, 3], ["b2", 2, 3]]);
});

test("SLC-AC-5 gom lượt: cùng bước lặp lại là lượt mới; dòng không giờ lấy khoá theo vị trí", () => {
  assert.deepEqual(khoa(gom([dong("b1", null, null, 10), dong("b2", null, null, 80), dong("b2", null, null, 150)])), ["log:10", "log:10", "log:150"]);
});

test("SLC-AC-5 gom lượt: cách dòng trước quá 2 giờ là lượt mới, dù số bước đi tới; đúng 2 giờ thì chưa", () => {
  assert.equal(new Set(khoa(gom([dong("b1", "05:30", "05:31"), dong("b2", "07:31", "07:32")]))).size, 1);
  assert.equal(new Set(khoa(gom([dong("b1", "05:30", "05:31"), dong("b2", "07:32", "07:33")]))).size, 2);
});

test("SLC-AC-5 gom lượt: bước lạ nối vào lượt đang mở, không đổi số bước gần nhất", () => {
  const kq = gom([dong("b2", "05:30", "05:31"), dong("la", "05:31", "05:32"), dong("b3", "05:32", "05:33"), dong("la", "05:33", "05:34"), dong("b3", "05:35", "05:36")]);
  assert.deepEqual(kq.map((r) => r.stepNo), [2, null, 3, null, 3]);
  assert.deepEqual(khoa(kq).map((k) => k === kq[0].runKey), [true, true, true, true, false]);
});

test("SLC-AC-5 gom lượt: nối tiếp lượt cuối trong sổ, hoặc mở lượt mới khi số bước quay lại", () => {
  const cuoi = { runKey: "cu", stepNo: 2, endedAt: gio("05:31") };
  assert.deepEqual(khoa(gom([dong("b3", "05:31", "05:32")], { cuoi })), ["cu"]);
  assert.deepEqual(khoa(gom([dong("b1", "05:40", "05:41")], { cuoi })), ["2026-12-20T05:40:00.000Z"]);
  assert.deepEqual(khoa(gom([dong("b1", "05:40", "05:41")], { cuoi: { runKey: "chi-buoc-la", stepNo: null, endedAt: gio("05:39") } })), ["chi-buoc-la"]);
  assert.deepEqual(gom([], { cuoi }), []);
});

test("SLC-AC-5 gom lượt: khoá đã có thì thêm hậu tố, không nhập hai lượt làm một; tập khoá đầu vào không bị đổi", () => {
  const daCo = new Set(["log:0", "log:0#2"]);
  assert.deepEqual(khoa(gom([dong("b1", null, null, 0)], { daCo, cuoi: { runKey: "log:0#2", stepNo: 3, endedAt: null } })), ["log:0#3"]);
  assert.deepEqual([...daCo], ["log:0", "log:0#2"]);
  assert.deepEqual(khoa(gom([dong("b1", null, null, 5), dong("b1", null, null, 5)])), ["log:5", "log:5#2"]);
});

const MUC_AP = ["Lệnh áp", "Số chạy thử", "Sao lưu trước", "Cách lùi", "Lệnh kiểm sau"];
/** Hồ sơ áp phải có đủ năm mục, mục nào cũng có nội dung: thiếu một thì chữ ký không phủ việc áp. */
function kiemHoSoAp(chu) {
  const muc = new Map(chu.split(/^## /m).slice(1).map((m) => {
    const [dau, ...than] = m.split("\n");
    return [dau.replace(/^\d+\. /, "").trim(), than.join("\n").trim()];
  }));
  const thieu = MUC_AP.filter((m) => !muc.get(m));
  if (thieu.length) throw new Error(`SLC-AC-9 hồ sơ áp thiếu mục: ${thieu.join(", ")}`);
}

test("SLC-AC-9 hồ sơ áp đủ năm mục có nội dung; chiều đỏ: bỏ hay để rỗng một mục thì đỏ gọi tên", () => {
  const chu = readFileSync(path.join(GOC, "_acceptance/so-luot-chay-s06/ap-may-thu.md"), "utf8");
  kiemHoSoAp(chu);
  assert.throws(() => kiemHoSoAp(chu.replace(/^## \d+\. Cách lùi$/m, "## 4. Khác")), /SLC-AC-9 hồ sơ áp thiếu mục: Cách lùi$/);
  assert.throws(() => kiemHoSoAp(chu.replace(/(^## \d+\. Lệnh kiểm sau\n)[\s\S]*/m, "$1")), /SLC-AC-9 hồ sơ áp thiếu mục: Lệnh kiểm sau$/);
});

const docPlist = (tep) => JSON.parse(execFileSync("python3", ["-c",
  "import json,plistlib,sys; print(json.dumps(plistlib.loads(sys.stdin.buffer.read()), default=str))"], { input: readFileSync(tep), encoding: "utf8" }));

test("SLC-AC-9 tệp mẫu lịch: 15 phút, gọi chay.sh có thật và chạy được, log riêng; không tệp nào tự cài", () => {
  const dir = path.join(GOC, "pipeline/so-luot-chay");
  const p = docPlist(path.join(dir, "com.oneinvest.so-luot-chay.plist"));
  assert.equal(p.Label, "com.oneinvest.so-luot-chay");
  assert.equal(p.StartInterval, 900);
  assert.equal(p.ProgramArguments.at(-1), "__ROOT__/pipeline/so-luot-chay/chay.sh");
  accessSync(p.ProgramArguments.at(-1).replace("__ROOT__", GOC), constants.X_OK);
  assert.match(p.StandardErrorPath, /^__ROOT__\/pipeline\/logs\/[^/]+\.log$/);
  assert.equal(p.StandardOutPath, p.StandardErrorPath);
  const cron = path.join(GOC, "pipeline/cron");
  const lichKhac = readdirSync(cron).filter((f) => f.endsWith(".plist"));
  assert.ok(lichKhac.length > 0, "không đọc được lịch nào ở pipeline/cron");
  for (const f of lichKhac) assert.ok(!readFileSync(path.join(cron, f), "utf8").includes(path.basename(p.StandardErrorPath)), `${f} dùng chung log`);
  for (const f of readdirSync(dir)) assert.doesNotMatch(readFileSync(path.join(dir, f), "utf8"), /launchctl/, f);
});
