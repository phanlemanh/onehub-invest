// so-luot-chay.test.mjs — BT5 so-luot-chay-s06: ca có DB của sổ lượt chạy. Mỗi ca một schema riêng, search_path CHỈ có schema ấy,
// nên không đụng bảng thật dù chạy dưới db-thu.sh --chay (bản chép) hay --chay-trong (cụm dùng một lần).
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

import pg from "pg";

import { NGUON_MAC_DINH } from "../../scripts/lib/canh-bao/doc-nguon.mjs";
import { chotDbThu } from "../lib/db-thu-chot.mjs";
import { JOBS } from "../so-luot-chay/job.mjs";
import { FILL } from "../sync-cloud.mjs";
import { BUOC_THAT, LUOT_CU, sinhLogThat } from "./so-luot-chay-log-that.mjs";

const DB_URL = chotDbThu({ ten: "so-luot-chay.test", khiThieu: "bo-qua" });
const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const TEP_178 = path.join(GOC, "db/migrations/178_so_luot_chay.sql");
const sql178 = () => readFileSync(TEP_178, "utf8");
const TEP_182 = path.join(GOC, "db/migrations/182_so_luot_chay_theo_lich.sql");
const sql182 = () => readFileSync(TEP_182, "utf8");

let stt = 0;
const donDep = [];
after(async () => {
  for (const f of donDep) await f();
});

/** Schema riêng của một ca. `migration`: chữ SQL áp vào (null = để trống, đóng vai DB chưa áp), rồi `sau182`. `url` dùng cho tiến trình con. */
async function schemaRieng(ten, { migration = sql178(), sau182 = sql182() } = {}) {
  const schema = `slc_${ten}_${process.pid}_${++stt}`;
  const url = `${DB_URL}${DB_URL.includes("?") ? "&" : "?"}options=-c%20search_path%3D${schema}`;
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  donDep.push(async () => {
    await client.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await client.end();
  });
  await client.query(`CREATE SCHEMA ${schema}`);
  if (migration !== null) await client.query(migration);
  if (migration !== null) await client.query(sau182);
  return { client, url, schema };
}

/** Thay đúng một chỗ trong chữ nguồn; không thấy chỗ ấy thì bản phá không phá gì, nên báo lỗi. */
function pha(chu, tu, thanh) {
  assert.equal(chu.split(tu).length, 2, `bản phá: không thấy đúng một chỗ «${tu}»`);
  return chu.replace(tu, () => thanh);
}

const DONG = {
  job: "chotot-daily", source_code: "S06", step: "transform-chotot", step_no: 1, steps_expected: 5, exit_code: 0, duration_seconds: 3,
  fast_run: false, started_at: "2026-12-20T22:30:00Z", ended_at: "2026-12-20T22:30:03Z", run_key: "r1", log_file: "chotot.log", log_offset: 0,
  line_hash: "a", repeat_no: 1, schedule: "s06-ngay",
};
async function chen(client, them = {}) {
  const d = { ...DONG, ...them };
  const cot = Object.keys(d);
  await client.query(`INSERT INTO job_step_runs (${cot.join(", ")}) VALUES (${cot.map((_, i) => `$${i + 1}`).join(", ")})`, Object.values(d));
}

const COT = {
  job_step_runs: ["id", "job", "source_code", "step", "step_no", "steps_expected", "exit_code", "duration_seconds", "fast_run", "started_at",
    "ended_at", "run_key", "log_file", "log_offset", "line_hash", "repeat_no", "loaded_at", "schedule", "ends_run"],
  job_step_rejects: ["id", "job", "log_file", "line_head", "line_hash", "repeat_no", "first_seen_at", "schedule"],
  job_runs: ["job", "source_code", "run_key", "started_at", "ended_at", "steps_seen", "steps_expected", "status", "failed_step",
    "failed_exit_code", "last_step", "schedule"],
};
const cotCua = async (client, schema, ten) =>
  (await client.query("SELECT column_name FROM information_schema.columns WHERE table_schema = $1 AND table_name = $2 ORDER BY ordinal_position", [schema, ten]))
    .rows.map((r) => r.column_name);
async function bamBang(client) {
  const { rows } = await client.query("SELECT * FROM job_step_runs ORDER BY id");
  return createHash("sha256").update(JSON.stringify(rows)).digest("hex");
}

/** Dòng chỉ có một trong hai giờ phải bị đúng ràng buộc giờ từ chối. */
async function kiemGioNuaVoi(client) {
  for (const [i, them] of [{ started_at: null }, { ended_at: null }].entries()) {
    let loi = null;
    try {
      await chen(client, { ...them, line_hash: `nua-${i}` });
    } catch (e) {
      loi = e;
    }
    if (loi === null) throw new Error("SLC-AC-1 giờ trống một nửa lọt vào sổ");
    assert.equal(loi.constraint, "job_step_runs_times_check");
  }
}

test("SLC-AC-1 hai bảng và view đúng cột; áp lại không lỗi, không đổi dòng nào", async () => {
  const { client, schema } = await schemaRieng("cot");
  for (const [ten, cot] of Object.entries(COT)) assert.deepEqual(await cotCua(client, schema, ten), cot, ten);
  for (const i of [1, 2, 3]) await chen(client, { step_no: i, line_hash: `h${i}` });
  const truoc = await bamBang(client);
  await client.query(sql182());
  assert.equal(await bamBang(client), truoc);
  assert.equal((await client.query("SELECT count(*)::int AS n FROM job_step_runs")).rows[0].n, 3);
});

test("SLC-AC-1 giờ trống một nửa bị từ chối; đủ hai giờ và trống cả hai được nhận", async () => {
  const { client } = await schemaRieng("gio");
  await chen(client, { line_hash: "du" });
  await chen(client, { line_hash: "trong", started_at: null, ended_at: null });
  await kiemGioNuaVoi(client);
  assert.equal((await client.query("SELECT count(*)::int AS n FROM job_step_runs")).rows[0].n, 2);
});

test("SLC-AC-1 chiều đỏ: migration bỏ ràng buộc giờ thì phép kiểm đỏ đúng câu", async () => {
  const thieu = pha(sql178(), "CHECK ((started_at IS NULL) = (ended_at IS NULL))", "CHECK (true)");
  const { client } = await schemaRieng("giodo", { migration: thieu });
  await assert.rejects(kiemGioNuaVoi(client), /SLC-AC-1 giờ trống một nửa lọt vào sổ/);
});

test("SLC-AC-1 cùng dòng, cùng lần xuất hiện không vào hai lần; mã nguồn sai khuôn bị từ chối", async () => {
  const { client } = await schemaRieng("khoa");
  await chen(client);
  await assert.rejects(chen(client), (e) => e.constraint === "job_step_runs_line_key");
  await chen(client, { repeat_no: 2 });
  await chen(client, { line_hash: "b", source_code: null });
  await assert.rejects(chen(client, { line_hash: "c", source_code: "chotot" }), (e) => e.constraint === "job_step_runs_source_check");
});

test("SLC-AC-1 khối lùi trong hồ sơ áp bỏ sạch ba tên, rồi áp lại được", async () => {
  const { client } = await schemaRieng("lui");
  await chen(client);
  const hoSo = readFileSync(path.join(GOC, "_acceptance/so-luot-chay-s06/ap-may-thu.md"), "utf8");
  const khoi = hoSo.split(/^## \d+\. Cách lùi$/m)[1]?.match(/```sql\n([\s\S]*?)```/)?.[1];
  assert.ok(khoi, "không thấy khối sql ở mục Cách lùi");
  await client.query(khoi);
  const con = async () => (await client.query("SELECT t FROM unnest($1::text[]) t WHERE to_regclass(t) IS NOT NULL", [Object.keys(COT)])).rows.length;
  assert.equal(await con(), 0);
  await client.query(sql178());
  assert.equal(await con(), 3);
});

test("SLC-AC-1 không tên nào trong ba tên nằm trong danh sách đẩy lên cloud", () => {
  assert.ok(FILL.includes("areas"), "không đọc được danh sách FILL thật");
  for (const ten of Object.keys(COT)) assert.ok(!FILL.includes(ten), `${ten} nằm trong FILL`);
});

const trangThai = async (client) =>
  (await client.query("SELECT run_key, status, failed_step, failed_exit_code, last_step, steps_seen, steps_expected FROM job_runs ORDER BY started_at, run_key")).rows;

test("SLC-AC-5 khuôn trạng thái của view: hỏng, đủ, thiếu có lượt sau, đang chạy, quá 2 giờ", async () => {
  const { client } = await schemaRieng("view");
  const gio = (phut) => new Date(Date.now() - phut * 60_000).toISOString();
  const buoc = (luot, n, them = {}) => chen(client, {
    run_key: luot, step: `b${n}`, step_no: n, steps_expected: 3, line_hash: `${luot}-${n}`, started_at: gio(1), ended_at: gio(1), ...them,
  });
  for (const n of [1, 2, 3]) await buoc("a-du", n);
  await buoc("b-hong", 1);
  await buoc("b-hong", 2, { exit_code: 3 });
  await buoc("b-hong", 3, { exit_code: 9 });
  await buoc("c-cat", 1);
  // khai job đổi 3 → 4 bước giữa lượt: số đòi hỏi là của dòng đầu
  for (const n of [1, 2, 3]) await buoc("d-doi-khai", n, { steps_expected: n === 3 ? 4 : 3 });
  await buoc("e-do", 1);
  // bước lạ không được đếm là bước đã khai
  await buoc("e-do", 9, { step_no: null, step: "la" });
  const kq = Object.fromEntries((await trangThai(client)).map((r) => [r.run_key, r]));
  assert.deepEqual(Object.fromEntries(Object.entries(kq).map(([k, r]) => [k, r.status])),
    { "a-du": "ok", "b-hong": "failed", "c-cat": "incomplete", "d-doi-khai": "ok", "e-do": "open" });
  assert.deepEqual([kq["b-hong"].failed_step, kq["b-hong"].failed_exit_code, kq["b-hong"].last_step], ["b2", 3, "b3"]);
  assert.deepEqual([kq["c-cat"].failed_step, kq["c-cat"].last_step], [null, "b1"]);
  assert.equal(kq["e-do"].steps_seen, 1);
  const doiGio = (phut) => client.query("UPDATE job_step_runs SET started_at = $1, ended_at = $1 WHERE run_key = 'e-do'", [gio(phut)]);
  const cua = async (k) => (await trangThai(client)).find((r) => r.run_key === k).status;
  await doiGio(119);
  assert.equal(await cua("e-do"), "open");
  await doiGio(121);
  assert.equal(await cua("e-do"), "incomplete");
  await client.query("UPDATE job_step_runs SET started_at = NULL, ended_at = NULL WHERE run_key = 'e-do'");
  assert.equal(await cua("e-do"), "open", "dòng cũ không giờ: coi là đang chạy tới khi có lượt sau");
});

// ---- Bộ nạp chạy như tiến trình thật ----
const THU_MUC_NAP = path.join(GOC, "pipeline/so-luot-chay");
const NAP = path.join(THU_MUC_NAP, "nap.mjs");
const [S06] = JOBS;

function thuMucTam() {
  const d = mkdtempSync(path.join(os.tmpdir(), "slc-"));
  donDep.push(async () => rmSync(d, { recursive: true, force: true }));
  return d;
}

/** Chạy một lệnh, trả mã thoát và cả hai luồng ra. DATABASE_URL luôn tường minh, không thừa hưởng của phiên. */
function chayLenh(lenh, args, env) {
  return new Promise((xong) => {
    const p = spawn(lenh, args, { env: { PATH: process.env.PATH, HOME: process.env.HOME, ...env } });
    let ra = "";
    for (const luong of [p.stdout, p.stderr]) luong.on("data", (b) => (ra += b));
    p.on("close", (ma) => xong({ ma, ra }));
  });
}
const nap = (url, log, args = [], tep = NAP) => chayLenh(process.execPath, [tep, "--log", log, ...args], { DATABASE_URL: url });

/** Bản sao bộ nạp để phá: `doi` = { "<tệp>": [từ, thành] }. */
function napPha(doi) {
  const d = thuMucTam();
  cpSync(THU_MUC_NAP, path.join(d, "so-luot-chay"), { recursive: true });
  symlinkSync(path.join(GOC, "pipeline/node_modules"), path.join(d, "node_modules"));
  for (const [ten, [tu, thanh]] of Object.entries(doi)) {
    const f = path.join(d, "so-luot-chay", ten);
    writeFileSync(f, pha(readFileSync(f, "utf8"), tu, thanh));
  }
  return path.join(d, "so-luot-chay/nap.mjs");
}

const iso = (d) => d.toISOString().replace(".000Z", "Z");
/** Chữ các dòng bước của một lượt: bước đầu bắt đầu lúc `tu`, mỗi bước 60 giây. `gio: false` = dòng cũ. `ma`: { <số bước>: mã }. */
function luot(tu, { buoc = [1, 2, 3, 4, 5], ma = {}, gio = true, giay = 60 } = {}) {
  return buoc.map((n) => {
    const luc = gio ? ` luc ${iso(new Date(new Date(tu).getTime() + n * giay * 1000))}` : "";
    const nhanh = 0;
    return `JOB STEP [chotot-daily] bước ${S06.steps[n - 1]} mã ${ma[n] ?? 0} giây ${giay} nhanh ${nhanh}${luc}\n`;
  }).join("");
}
function tepLog(chu, d = thuMucTam()) {
  const f = path.join(d, "chotot.log");
  writeFileSync(f, chu);
  return f;
}
const dem = async (client, bang = "job_step_runs") => (await client.query(`SELECT count(*)::int AS n FROM ${bang}`)).rows[0].n;
const docSo = async (client) => (await client.query("SELECT * FROM job_step_runs ORDER BY id")).rows;

test("SLC-AC-2 qua DB: từng ô của dòng cũ và dòng có giờ vào sổ đúng; giờ đúng khi phiên DB ở múi giờ Việt Nam", async () => {
  const { client, url } = await schemaRieng("nap");
  const dau = "[transform] 12 tin đã đổi giá\n";
  const cu = luot(null, { gio: false, buoc: [1] });
  const log = tepLog(dau + cu + luot("2026-12-20T22:30:00Z", { buoc: [1, 2], ma: { 2: 7 } }));
  const kq = await nap(url, log);
  assert.equal(kq.ma, 0, kq.ra);
  await client.query("SET timezone = 'Asia/Ho_Chi_Minh'");
  const so = await docSo(client);
  const o = ({ job, source_code, step, step_no, steps_expected, exit_code, duration_seconds, fast_run, started_at, ended_at, run_key, log_file, log_offset, repeat_no }) =>
    [job, source_code, step, step_no, steps_expected, exit_code, duration_seconds, fast_run, started_at && iso(started_at), ended_at && iso(ended_at), run_key, log_file, Number(log_offset), repeat_no];
  const b0 = Buffer.byteLength(dau);
  const b1 = b0 + Buffer.byteLength(cu);
  const b2 = b1 + Buffer.byteLength(luot("2026-12-20T22:30:00Z", { buoc: [1] }));
  assert.deepEqual(so.map(o), [
    ["chotot-daily", "S06", "transform-chotot", 1, 5, 0, 60, false, null, null, `log:${b0}`, "chotot.log", b0, 1],
    ["chotot-daily", "S06", "transform-chotot", 1, 5, 0, 60, false, "2026-12-20T22:30:00Z", "2026-12-20T22:31:00Z", "2026-12-20T22:30:00.000Z", "chotot.log", b1, 1],
    ["chotot-daily", "S06", "transform-media", 2, 5, 7, 60, false, "2026-12-20T22:31:00Z", "2026-12-20T22:32:00Z", "2026-12-20T22:30:00.000Z", "chotot.log", b2, 1],
  ]);
  assert.equal(so[0].line_hash, createHash("sha256").update(cu.trimEnd()).digest("hex"));
});

test("SLC-AC-2 qua DB trên log do job_step THẬT in (cùng log của E2): nap.mjs như tiến trình thật, từng ô bằng giá trị đọc độc lập từ chữ log; giờ đúng ở múi giờ Việt Nam", async () => {
  const { client, url } = await schemaRieng("napthat");
  const d = thuMucTam();
  const tep = path.join(d, "chotot.log");
  sinhLogThat(tep);
  const kq = await nap(url, tep);
  assert.equal(kq.ma, 0, kq.ra);
  await client.query("SET timezone = 'Asia/Ho_Chi_Minh'");
  const so = await docSo(client);
  // Giá trị biết trước: đọc thẳng chữ log bằng biểu thức riêng của ca, không qua doc.mjs.
  const dong = readFileSync(tep, "utf8").split("\n").filter((l) => l.startsWith("JOB STEP [chotot-daily]"));
  const buocJob = BUOC_THAT.filter(([job]) => job === "chotot-daily");
  assert.equal(dong.length, LUOT_CU.length + buocJob.length);
  assert.equal(so.length, dong.length);
  const dauMoi = new Date(/ luc (\S+)$/.exec(dong[LUOT_CU.length])[1]).getTime() - Number(/ giây (\d+)/.exec(dong[LUOT_CU.length])[1]) * 1000;
  dong.forEach((l, i) => {
    const [, buoc, ma, giay, luc] = / bước (\S+) mã (\d+) giây (\d+) nhanh 0(?: luc (\S+))?$/.exec(l);
    const r = so[i];
    assert.equal(r.job, "chotot-daily");
    assert.equal(r.source_code, "S06");
    assert.equal(r.step, buoc);
    assert.equal(r.step_no, S06.steps.indexOf(buoc) + 1);
    assert.equal(r.exit_code, Number(ma));
    assert.equal(r.duration_seconds, Number(giay));
    assert.equal(r.fast_run, false);
    if (i < LUOT_CU.length) {
      assert.equal(r.started_at, null); assert.equal(r.ended_at, null);
      assert.equal(r.run_key, `log:${so[0].log_offset}`);
    } else {
      assert.equal(iso(r.ended_at), luc);
      assert.equal(r.started_at.getTime(), new Date(luc).getTime() - Number(giay) * 1000);
      assert.equal(r.run_key, new Date(dauMoi).toISOString());
      assert.equal(r.exit_code, buocJob[i - LUOT_CU.length][2]);
    }
  });
});

const L1 = "2026-12-20T22:30:00Z";
const L2 = "2026-12-21T07:00:00Z";
/** Nạp hai lần cùng một log: lần hai không được thêm dòng nào. */
async function kiemNapLai(client, url, log, tep = NAP) {
  for (const _ of [1, 2]) {
    const kq = await nap(url, log, [], tep);
    assert.equal(kq.ma, 0, kq.ra);
  }
  const n = await dem(client);
  const mong = readFileSync(log, "utf8").split("\n").length - 1;
  if (n > mong) throw new Error(`SLC-AC-4 nạp lại sinh dòng trùng: ${n} dòng, log có ${mong}`);
  assert.equal(n, mong);
}

test("SLC-AC-4 nạp lại thêm 0; nối thêm một lượt thì thêm đúng 5", async () => {
  const { client, url } = await schemaRieng("lai");
  const log = tepLog(luot(L1));
  await kiemNapLai(client, url, log);
  appendFileSync(log, luot(L2));
  assert.equal((await nap(url, log)).ma, 0);
  assert.equal(await dem(client), 10);
  assert.deepEqual((await trangThai(client)).map((r) => r.status), ["ok", "ok"]);
});

test("SLC-AC-4 dòng đang ghi dở chưa vào sổ; ghi nốt thì vào đúng một dòng đủ trường", async () => {
  const { client, url } = await schemaRieng("dogiua");
  const chu = luot(L1, { buoc: [1, 2] });
  const log = tepLog(chu.slice(0, -12));
  assert.equal((await nap(url, log)).ma, 0);
  assert.equal(await dem(client), 1);
  appendFileSync(log, chu.slice(-12));
  assert.equal((await nap(url, log)).ma, 0);
  const so = await docSo(client);
  assert.deepEqual([so.length, so[1].step, so[1].step_no, iso(so[1].ended_at)], [2, "transform-media", 2, "2026-12-20T22:32:00Z"]);
});

test("SLC-AC-4 hai tiến trình nạp cùng lúc trên sổ trống: đủ một lượt, cả hai thoát 0", async () => {
  const { client, url } = await schemaRieng("cunglut");
  const log = tepLog(luot(L1));
  const kq = await Promise.all([nap(url, log), nap(url, log)]);
  assert.deepEqual(kq.map((k) => k.ma), [0, 0], kq.map((k) => k.ra).join("\n"));
  assert.equal(await dem(client), 5);
  assert.equal((await trangThai(client)).length, 1);
});

test("SLC-AC-4 hai dòng giống hệt nhau là hai dòng sổ; cùng bước cùng giờ khác mã cũng là hai", async () => {
  const mot = luot(null, { gio: false, buoc: [1] });
  const giong = await schemaRieng("giong");
  await kiemNapLai(giong.client, giong.url, tepLog(mot + mot));
  const khac = await schemaRieng("khacma");
  await kiemNapLai(khac.client, khac.url, tepLog(luot(L1, { buoc: [1] }) + luot(L1, { buoc: [1], ma: { 1: 7 } })));
});

test("SLC-AC-4 chiều đỏ: bỏ khoá duy nhất và bỏ phép tra sổ thì nạp lại sinh dòng trùng", async () => {
  const thieuKhoa = pha(sql182(), "ALTER TABLE job_step_runs ADD CONSTRAINT job_step_runs_line_key UNIQUE (schedule, job, line_hash, repeat_no);\n", "");
  const { client, url } = await schemaRieng("trungdo", { sau182: thieuKhoa });
  const tep = napPha({ "nap.mjs": ["rows.filter((r) => !daNap.has(khoaDong(r)))", "rows"] });
  await assert.rejects(kiemNapLai(client, url, tepLog(luot(L1)), tep), /SLC-AC-4 nạp lại sinh dòng trùng/);
});

test("SLC-AC-4 --thu chạy trọn rồi không ghi gì; gọi qua đường symlink vẫn nạp", async () => {
  const { client, url } = await schemaRieng("thu");
  const log = tepLog(luot(L1));
  const thu = await nap(url, log, ["--thu"]);
  assert.equal(thu.ma, 0, thu.ra);
  assert.match(thu.ra, /chạy thử.*thêm 5/);
  assert.equal(await dem(client), 0);
  const d = thuMucTam();
  symlinkSync(GOC, path.join(d, "kho"));
  const kq = await nap(url, log, [], path.join(d, "kho/pipeline/so-luot-chay/nap.mjs"));
  assert.equal(kq.ma, 0, kq.ra);
  assert.equal(await dem(client), 5);
});

/** Nạp, nạp lại rồi kiểm bằng tiến trình thật: tệp log phải còn nguyên nội dung và giờ sửa. */
async function kiemLogNguyen(url, tep = NAP) {
  const log = tepLog(luot(L1) + "dòng của lệnh khác\n");
  const cu = new Date("2026-12-01T00:00:00Z");
  utimesSync(log, cu, cu);
  const dau = () => [createHash("sha256").update(readFileSync(log)).digest("hex"), statSync(log).mtimeMs, statSync(log).size];
  const truoc = dau();
  for (const args of [[], [], ["--kiem"], ["--thu"]]) {
    const kq = await nap(url, log, args, tep);
    assert.equal(kq.ma, 0, kq.ra);
  }
  if (JSON.stringify(dau()) !== JSON.stringify(truoc)) throw new Error("SLC-AC-7 bộ nạp đổi tệp log");
}

test("SLC-AC-7 bộ nạp chạy thật không đổi nội dung hay giờ sửa của log; chiều đỏ: bản sao chạm vào log thì đỏ", async () => {
  await kiemLogNguyen((await schemaRieng("nguyen")).url);
  const doc = "docLog(readFileSync(log), job)";
  for (const [i, cham] of ["utimesSync(log, new Date(), new Date())", 'appendFileSync(log, "x\\n")'].entries()) {
    const tep = napPha({ "nap.mjs": [doc, `docLog(((await import("node:fs")).${cham}, readFileSync(log)), job)`] });
    await assert.rejects(kiemLogNguyen((await schemaRieng(`nguyendo${i}`)).url, tep), /SLC-AC-7 bộ nạp đổi tệp log/);
  }
});

test("nhiều job: job trước có dòng lỗi, thiếu dòng hay vắng log thì job sau vẫn được nạp và so; giữ mã khác 0 đầu tiên", async () => {
  const d = thuMucTam();
  const log = tepLog(luot(L1), d);
  const truoc = path.join(d, "truoc.log");
  writeFileSync(truoc, "JOB STEP [job-truoc] bước b1 mã\n");
  const khai = (ten) => path.join(path.basename(d), ten);
  const tep = napPha({ "job.mjs": ["export const JOBS = [\n", `export const JOBS = [\n  { job: "job-truoc", source: "S05", log: ${JSON.stringify(khai("truoc.log"))}, steps: ["b1"] },\n`] });
  writeFileSync(path.join(path.dirname(tep), "job.mjs"), pha(readFileSync(path.join(path.dirname(tep), "job.mjs"), "utf8"), '"pipeline/logs/chotot.log"', JSON.stringify(khai("chotot.log"))));
  const chay = (url, ...args) => chayLenh(process.execPath, [tep, "--lich", d, ...args], { DATABASE_URL: url });

  const a = await schemaRieng("haijob");
  const loi = await chay(a.url);
  assert.equal(loi.ma, 3, loi.ra);
  assert.match(loi.ra, /chotot-daily: thêm 5 dòng bước/);
  assert.equal(await dem(a.client), 5);
  await a.client.query("DELETE FROM job_step_runs WHERE step_no = 2");
  const so = await chay(a.url, "--kiem");
  assert.equal(so.ma, 1, so.ra);
  assert.match(so.ra, /job-truoc: /);
  assert.match(so.ra, /chotot-daily: trong log 5 · trong sổ 4/);

  rmSync(truoc);
  const b = await schemaRieng("haijobvang");
  const vang = await chay(b.url);
  assert.equal(vang.ma, 2, vang.ra);
  assert.match(vang.ra, /so-luot-chay: log vắng: truoc\.log/);
  assert.equal(await dem(b.client), 5);
  assert.ok(readFileSync(log, "utf8").length > 0);
});

// ---- Kiểm 100 % ----
const CUT = "JOB STEP [chotot-daily] bước transform-media mã\n";
const kiem = (url, log, tep) => nap(url, log, ["--kiem"], tep);
/** Nạp rồi kiểm; trả đầu ra của lệnh kiểm. */
async function napRoiKiem(ten, chu) {
  const { client, url } = await schemaRieng(ten);
  const log = tepLog(chu);
  await nap(url, log);
  return { client, url, log, kq: await kiem(url, log) };
}

test("SLC-AC-3 đủ dòng: thoát 0, hai số bằng nhau, 100%; xoá một dòng sổ: thoát 1, gọi tên đúng dòng", async () => {
  const { client, url, log, kq } = await napRoiKiem("kiemdu", luot(L1) + luot(L2));
  assert.equal(kq.ma, 0, kq.ra);
  assert.match(kq.ra, /trong log 10 · trong sổ 10 \(100%\) · không đọc được 0/);
  await client.query("DELETE FROM job_step_runs WHERE id = (SELECT id FROM job_step_runs ORDER BY id OFFSET 6 LIMIT 1)");
  const thieu = await kiem(url, log);
  assert.equal(thieu.ma, 1);
  assert.match(thieu.ra, /trong log 10 · trong sổ 9 \(90,0%\)/);
  assert.match(thieu.ra, /thiếu dòng 7: JOB STEP \[chotot-daily\] bước transform-media .* luc 2026-12-21T07:02:00Z/);
  assert.equal(thieu.ra.match(/thiếu dòng/g).length, 1);
});

test("SLC-AC-3 phần trăm làm tròn xuống: thiếu 1 trên 2000 dòng vẫn dưới 100", async () => {
  const { client, url, log } = await napRoiKiem("tronxuong", luot(null, { gio: false }).repeat(400));
  await client.query("DELETE FROM job_step_runs WHERE id = (SELECT max(id) FROM job_step_runs)");
  assert.match((await kiem(url, log)).ra, /trong log 2000 · trong sổ 1999 \(99,9%\)/);
});

test("SLC-AC-3 không có gì để so, hoặc chưa nạp: thoát 1, không bao giờ in 100%", async () => {
  const { url } = await schemaRieng("kiemtrong");
  for (const [log, cau] of [[tepLog("xong\n"), /không có dòng JOB STEP nào để so/], [tepLog(luot(L1)), /trong sổ 0 \(0,0%\)/]]) {
    const kq = await kiem(url, log);
    assert.equal(kq.ma, 1);
    assert.match(kq.ra, cau);
    assert.doesNotMatch(kq.ra, /100%/);
  }
});

test("SLC-AC-3 dòng không đọc được đã ghi: thoát 0 nhưng dưới 100%, đếm đúng số", async () => {
  for (const [ten, chu, n, cau] of [
    ["cut", luot(L1) + CUT, 1, /\(83,3%\)/], ["dinh", luot(L1) + "đang nạp 12 " + luot(L2, { buoc: [1] }), 1, /\(83,3%\)/], ["haicut", CUT + CUT + luot(L1), 2, /\(71,4%\)/],
  ]) {
    const { kq } = await napRoiKiem(ten, chu);
    assert.equal(kq.ma, 0, kq.ra);
    assert.match(kq.ra, new RegExp(`không đọc được ${n}\\b`), ten);
    assert.match(kq.ra, cau, ten);
  }
});

test("SLC-AC-3 dòng cụt giữa chữ có dấu, dòng cụt có NUL: ghi một lần, kiểm thoát 0", async () => {
  const cutDau = Buffer.concat([Buffer.from("JOB STEP [chotot-daily] b"), Buffer.from("ướ").subarray(0, 3), Buffer.from("\n")]);
  const { client, url, log, kq } = await napRoiKiem("cutdau", Buffer.concat([cutDau, Buffer.from("JOB STEP [chotot-daily] \0 bước\n"), Buffer.from(luot(L1))]));
  assert.equal(kq.ma, 0, kq.ra);
  assert.match(kq.ra, /không đọc được 2\b/);
  assert.equal((await nap(url, log)).ma, 0);
  assert.equal(await dem(client, "job_step_rejects"), 2);
});

test("SLC-AC-3 log bị cắt đầu sau khi nạp vẫn 100%; dòng cuối chưa xuống dòng không tính", async () => {
  const { url, log } = await napRoiKiem("kiemcat", luot(L1) + luot(L2));
  writeFileSync(log, luot(L2));
  assert.match((await kiem(url, log)).ra, /trong log 5 · trong sổ 5 \(100%\)/);
  appendFileSync(log, "JOB STEP [chotot-daily] bước transform-ch");
  const kq = await kiem(url, log);
  assert.equal(kq.ma, 0);
  assert.match(kq.ra, /trong log 5 · /);
});

test("SLC-AC-3 chiều đỏ: bộ đọc bỏ dòng mã khác 0 thì phép kiểm độc lập gọi ra", async () => {
  const { url } = await schemaRieng("kiemdo");
  const tep = napPha({ "doc.mjs": ["if (tach) rows.push({ ...tach, ...vi });", "if (tach) tach.exitCode === 0 && rows.push({ ...tach, ...vi });"] });
  const log = tepLog(luot(L1, { ma: { 4: 7 } }));
  assert.equal((await nap(url, log, [], tep)).ma, 0);
  const kq = await kiem(url, log, tep);
  assert.throws(() => assert.equal(kq.ma, 0, `SLC-AC-3 sổ thiếu dòng: ${kq.ra}`), /SLC-AC-3 sổ thiếu dòng: .*thiếu dòng 4: .* mã 7 /s);
});

// ---- Lỗi nói to, mỗi lỗi một lần ----
const haiBang = async (client) => [await dem(client), await dem(client, "job_step_rejects")];

test("SLC-AC-6 log vắng: thoát 2, gọi tên tệp, không ghi", async () => {
  const { client, url } = await schemaRieng("logvang");
  for (const args of [[], ["--kiem"]]) {
    const kq = await nap(url, path.join(thuMucTam(), "khong-co.log"), args);
    assert.equal(kq.ma, 2);
    assert.match(kq.ra, /log vắng: khong-co\.log/);
  }
  assert.deepEqual(await haiBang(client), [0, 0]);
});

test("SLC-AC-6 chưa áp migration: thoát 2, nói «chưa áp 178»", async () => {
  const { url } = await schemaRieng("chuaap", { migration: null });
  for (const args of [[], ["--kiem"]]) {
    const kq = await nap(url, tepLog(luot(L1)), args);
    assert.equal(kq.ma, 2);
    assert.match(kq.ra, /chưa áp 178/);
  }
});

test("SLC-AC-6 không nối được DB: thoát 1, không nói «chưa áp», không in chuỗi kết nối", async () => {
  const kq = await nap(["postgres:/", ["nguoi", "matma"].join(":") + "@127.0.0.1:1", "khongco"].join("/"), tepLog(luot(L1)));
  assert.equal(kq.ma, 1);
  assert.match(kq.ra, /không nối được DB/);
  assert.doesNotMatch(kq.ra, /chưa áp|matma|postgres:\/\//);
});

test("SLC-AC-6 dòng cụt: báo 3 một lần, phần còn lại vẫn nạp; dòng cụt mới, kể cả giống hệt, lại báo 3", async () => {
  const { client, url } = await schemaRieng("dongcut");
  const log = tepLog(luot(L1, { buoc: [1] }) + CUT + luot(L1, { buoc: [2] }));
  const mot = await nap(url, log);
  assert.equal(mot.ma, 3);
  assert.match(mot.ra, /dòng 2 không đọc được: JOB STEP \[chotot-daily\] bước transform-media mã/);
  assert.deepEqual(await haiBang(client), [2, 1]);
  const hai = await nap(url, log);
  assert.equal(hai.ma, 0);
  assert.doesNotMatch(hai.ra, /không đọc được/);
  appendFileSync(log, CUT);
  const ba = await nap(url, log);
  assert.equal(ba.ma, 3);
  assert.match(ba.ra, /dòng 4 không đọc được/);
  assert.equal(ba.ra.match(/không đọc được/g).length, 1);
  appendFileSync(log, "đang nạp 12 " + luot(L2, { buoc: [1] }));
  const bon = await nap(url, log);
  assert.equal(bon.ma, 3);
  assert.match(bon.ra, /dòng 5 không đọc được: đang nạp 12 JOB STEP/);
  assert.deepEqual(await haiBang(client), [2, 3]);
});

test("SLC-AC-6 bước lạ: vẫn vào sổ với step_no trống, báo 3 một lần; --thu báo như thật mà không ghi", async () => {
  const { client, url } = await schemaRieng("buocla");
  const log = tepLog(luot(L1, { buoc: [1] }) + "JOB STEP [chotot-daily] bước buoc-moi mã 0 giây 1 nhanh 0 luc 2026-12-20T22:31:30Z\n" + luot(L1, { buoc: [2] }));
  const thu = await nap(url, log, ["--thu"]);
  assert.equal(thu.ma, 3);
  assert.deepEqual(await haiBang(client), [0, 0]);
  const mot = await nap(url, log);
  assert.equal(mot.ma, 3);
  assert.match(mot.ra, /bước lạ: buoc-moi/);
  assert.deepEqual((await docSo(client)).map((r) => [r.step, r.step_no]), [["transform-chotot", 1], ["buoc-moi", null], ["transform-media", 2]]);
  const hai = await nap(url, log);
  assert.equal(hai.ma, 0);
  assert.doesNotMatch(hai.ra, /bước lạ/);
});

// launchctl giả: chỉ có nhãn của bộ nạp, lượt gần nhất thoát 2. Bộ cảnh báo đọc launchd từ VH5, nên để launchd thật của máy chạy test
// lọt vào thì số dòng mang tên job đổi theo máy.
const LAUNCHCTL_GIA = `#!/bin/sh
case "$1" in
  list) printf 'PID\\tStatus\\tLabel\\n-\\t2\\tcom.oneinvest.so-luot-chay\\n' ;;
  print) printf '\\tstate = not running\\n\\truns = 1\\n\\tlast exit code = 2\\n' ;;
  *) exit 64 ;;
esac
`;

/** Bộ cảnh báo VH1 phải tự tìm ra log của bộ nạp qua tệp lịch đã cài, và đọc được dòng hỏng của nó. */
async function kiemCanhBao(nha, url) {
  const nguon = NGUON_MAC_DINH(GOC, nha);
  const log = nguon.jobLogs.find((l) => l.endsWith("/so-luot-chay.log"));
  if (!log) throw new Error("SLC-AC-6 bộ cảnh báo không thấy log của bộ nạp");
  const trangThaiTep = path.join(nha, "trang-thai.json");
  writeFileSync(trangThaiTep, JSON.stringify({ vach: { [log]: 0 } }));
  // Chạy đúng lệnh thật ở chế độ khô, DB truyền tường minh, launchctl giả đứng đầu PATH. Job chưa bật cảnh báo thì ra WARN, bật rồi (VH5) thì ra «thu: mo».
  const bin = path.join(nha, "bin");
  mkdirSync(bin, { recursive: true });
  writeFileSync(path.join(bin, "launchctl"), LAUNCHCTL_GIA);
  chmodSync(path.join(bin, "launchctl"), 0o755);
  const kq = await chayLenh(process.execPath, [path.join(GOC, "scripts/canh-bao-day.mjs"), "--thu", "--home", nha, "--trang-thai", trangThaiTep], { DATABASE_URL: url, PATH: `${bin}:${process.env.PATH}` });
  const goiTen = kq.ra.split("\n").filter((d) => d.includes("so-luot-chay"));
  // Job ở bảng theo dõi (HT82) thì chế độ khô in thêm đúng một dòng kê kết cục launchd; «mã 2» chứng rằng lượt này đọc launchctl giả.
  // Tách dòng ấy ra, còn lại vẫn phải đúng một dòng: mọi dòng khác mang tên job đều làm ca này đỏ.
  const ke = goiTen.filter((d) => d.startsWith("thu: job "));
  assert.deepEqual(ke, ["thu: job so-luot-chay — mã 2"], kq.ra);
  const bao = goiTen.filter((d) => !ke.includes(d));
  assert.equal(bao.length, 1, kq.ra);
  assert.match(bao[0], /^(?:thu: mo |WARN canh-bao: JOB FAIL mới của job «so-luot-chay»)/);
}

test("SLC-AC-6 lượt nạp hỏng qua chay.sh thành dòng JOB FAIL mà bộ cảnh báo tự tìm thấy; chiều đỏ: bỏ tệp lịch", async () => {
  const { url } = await schemaRieng("canhbao");
  const nha = thuMucTam();
  const agents = path.join(nha, "Library/LaunchAgents");
  mkdirSync(agents, { recursive: true });
  mkdirSync(path.join(nha, "pipeline/logs"), { recursive: true });
  const lich = path.join(agents, "com.oneinvest.so-luot-chay.plist");
  writeFileSync(lich, readFileSync(path.join(THU_MUC_NAP, "com.oneinvest.so-luot-chay.plist"), "utf8").replaceAll("__ROOT__", nha));
  const kq = await chayLenh("/bin/bash", [path.join(THU_MUC_NAP, "chay.sh"), "--log", path.join(nha, "khong-co.log")], { DATABASE_URL: url });
  assert.equal(kq.ma, 2, kq.ra);
  assert.match(kq.ra, /^JOB FAIL \[so-luot-chay\] bước nap mã 2$/m);
  writeFileSync(path.join(nha, "pipeline/logs/so-luot-chay.log"), kq.ra);
  await kiemCanhBao(nha, url);
  rmSync(lich);
  await assert.rejects(kiemCanhBao(nha, url), /SLC-AC-6 bộ cảnh báo không thấy log của bộ nạp/);
});

test("SLC-AC-6 chay.sh gọi qua symlink tới gốc kho vẫn nạp, log sạch thoát 0", async () => {
  const { client, url } = await schemaRieng("chaysh");
  const d = thuMucTam();
  symlinkSync(GOC, path.join(d, "kho"));
  const kq = await chayLenh("/bin/bash", [path.join(d, "kho/pipeline/so-luot-chay/chay.sh"), "--log", tepLog(luot(L1))], { DATABASE_URL: url });
  assert.equal(kq.ma, 0, kq.ra);
  assert.match(kq.ra, /JOB STEP \[so-luot-chay\] bước nap mã 0/);
  assert.equal(await dem(client), 5);
});

// ---- Log bị cắt hay bị thay ----
const CU = luot(null, { gio: false });
/** Nạp `truoc`, thay log bằng `sau`, nạp lại: số dòng thêm phải đúng `mong`, dòng cũ còn nguyên. */
async function kiemCat(ten, truoc, sau, mong, tep = NAP) {
  const { client, url } = await schemaRieng(ten);
  const log = tepLog(truoc);
  assert.equal((await nap(url, log, [], tep)).ma, 0);
  const cu = await docSo(client);
  writeFileSync(log, sau);
  assert.equal((await nap(url, log, [], tep)).ma, 0);
  const moi = await docSo(client);
  if (moi.length - cu.length > mong) throw new Error(`SLC-AC-8 cắt log sinh dòng trùng: thêm ${moi.length - cu.length}, đợi ${mong}`);
  assert.equal(moi.length - cu.length, mong);
  assert.deepEqual(moi.slice(0, cu.length), cu);
  return client;
}

test("SLC-AC-8 cắt đầu log, còn hay không còn dòng cũ: thêm 0", async () => {
  await kiemCat("cat1", CU + luot(L1) + luot(L2), luot(L1, { buoc: [4, 5] }) + luot(L2), 0);
  await kiemCat("cat2", CU + CU + luot(L1), luot(null, { gio: false, buoc: [3, 4, 5] }) + luot(L1), 0);
});

test("SLC-AC-8 cắt đầu giữa một lượt đang chạy: thêm đúng 3 bước còn lại, vẫn một lượt đủ bước", async () => {
  const client = await kiemCat("cat3", CU + luot(L1, { buoc: [1, 2] }), luot(L1, { buoc: [2, 3, 4, 5] }), 3);
  assert.deepEqual((await trangThai(client)).filter((r) => r.run_key.startsWith("2026")).map((r) => [r.status, r.steps_seen]), [["ok", 5]]);
});

test("SLC-AC-8 thay bằng tệp mới, ngắn hơn hay dài hơn: thêm đúng lượt mới, dòng cũ còn", async () => {
  await kiemCat("thay1", CU + luot(L1), luot(L2), 5);
  await kiemCat("thay2", luot(L1), "khởi động lại\n".repeat(200) + luot(L2), 5);
});

test("SLC-AC-8 hai tệp log thay nhau, mỗi tệp một lượt không giờ ở byte 0: hai lượt, không nhập làm một", async () => {
  const client = await kiemCat("haitep", luot(null, { gio: false }), luot(null, { gio: false, giay: 61 }), 5);
  assert.deepEqual((await trangThai(client)).map((r) => [r.run_key, r.status]), [["log:0", "ok"], ["log:0#2", "ok"]]);
});

test("SLC-AC-8 chiều đỏ: khoá dòng theo vị trí byte thì cắt log sinh dòng trùng", async () => {
  const tep = napPha({ "doc.mjs": ['createHash("sha256").update(dong)', 'createHash("sha256").update(String(offset))'] });
  await assert.rejects(kiemCat("catdo", CU + luot(L1), luot(L1), 0, tep), /SLC-AC-8 cắt log sinh dòng trùng/);
});

// ---- Câu «lượt nào hỏng ở bước nào» ----
const DU = [1, 2, 3, 4, 5];
/** Chín lượt nối tiếp: bước chạy, mã từng bước, dòng bị mất; kết luận đợi viết trước. */
const MA_TRAN = [
  { buoc: DU, doi: ["ok", null, null, 5] },
  { buoc: DU, ma: { 1: 7 }, doi: ["failed", 1, 7, 5] },
  { buoc: DU, ma: { 4: 7 }, doi: ["failed", 4, 7, 5] },
  { buoc: DU, ma: { 2: 3, 5: 9 }, doi: ["failed", 2, 3, 5] },
  { buoc: DU, ma: { 5: 7 }, doi: ["failed", 5, 7, 5] },
  { buoc: [1, 2], doi: ["incomplete", null, null, 2] },
  { buoc: DU, doi: ["ok", null, null, 5] },
  { buoc: DU, mat: 2, doi: ["incomplete", null, null, 5] },
  { buoc: [1, 2, 3], doi: ["open", null, null, 3] },
];
const MONG = MA_TRAN.map(({ doi: [tt, hong, ma, cuoi] }) => [tt, hong && S06.steps[hong - 1], ma, S06.steps[cuoi - 1]]);

/** Log của cả ma trận do job_run thật in, không sleep. */
async function logMaTran() {
  const lenh = MA_TRAN.map(({ buoc, ma = {}, mat }) => buoc.map((n) =>
    `job_run chotot-daily ${S06.steps[n - 1]} bash -c 'exit ${ma[n] ?? 0}'${n === mat ? " 2>/dev/null" : ""}`).join("\n")).join("\n");
  const kq = await chayLenh("/bin/bash", ["-c", `. "${GOC}/scripts/lib/job-step.sh"\n${lenh}`], {});
  assert.equal(kq.ma, 0, kq.ra);
  return kq.ra;
}
const cacLuot = async (client) => (await client.query(`SELECT r.* FROM job_runs r
  JOIN (SELECT run_key, min(id) AS dau FROM job_step_runs GROUP BY run_key) d USING (run_key) ORDER BY d.dau`)).rows;
const ketLuan = (rows) => rows.map((r) => [r.status, r.failed_step, r.failed_exit_code, r.last_step]);

/** Câu đo chép nguyên văn từ mục «Đường đo» của hợp đồng. */
function cauDo() {
  const m = readFileSync(path.join(GOC, "_acceptance/so-luot-chay-s06/contract.md"), "utf8").match(/`(SELECT \* FROM job_runs WHERE [^`]+)`/);
  assert.ok(m, "không thấy câu đo trong contract.md");
  return m[1];
}

test("SLC-AC-5 ma trận chín lượt, dòng cũ không giờ do job_run thật in: đúng bảng viết trước, câu đo trả đúng 6 lượt", async () => {
  const { client, url } = await schemaRieng("matrancu");
  const log = tepLog((await logMaTran()).replace(/ luc \S+$/gm, ""));
  const kq = await nap(url, log);
  assert.equal(kq.ma, 0, kq.ra);
  assert.deepEqual(ketLuan(await cacLuot(client)), MONG);
  const hong = (await client.query(cauDo())).rows;
  assert.deepEqual(hong.map((r) => r.status).sort(), ["failed", "failed", "failed", "failed", "incomplete", "incomplete"]);
  appendFileSync(log, luot(null, { gio: false }));
  assert.equal((await nap(url, log)).ma, 0);
  assert.deepEqual((await cacLuot(client)).slice(-2).map((r) => r.status), ["incomplete", "ok"]);
});

test("SLC-AC-5 ma trận chín lượt CÓ GIỜ do job_run thật in, không sleep: đúng bảng viết trước, câu đo đúng 6 lượt; lùi lượt còn dở 2 giờ 1 phút thì vào câu đo, 1 giờ 59 phút thì vẫn mở; nối thêm một lượt thì lượt còn dở thành thiếu bước", async () => {
  const { client, url } = await schemaRieng("matrangio");
  const log = tepLog(await logMaTran());
  const kq = await nap(url, log);
  assert.equal(kq.ma, 0, kq.ra);
  const truoc = await cacLuot(client);
  assert.ok(truoc.every((r) => r.started_at && r.ended_at), "lượt không mang giờ");
  assert.deepEqual(ketLuan(truoc), MONG);
  const hong = async () => (await client.query(cauDo())).rows;
  assert.deepEqual((await hong()).map((r) => r.status).sort(), ["failed", "failed", "failed", "failed", "incomplete", "incomplete"]);
  const conDo = truoc.at(-1).run_key;
  const lui = (khoang) => client.query("UPDATE job_step_runs SET started_at = started_at - $1::interval, ended_at = ended_at - $1::interval WHERE run_key = $2", [khoang, conDo]);
  await lui("2 hours 1 minute");
  const sau201 = (await cacLuot(client)).at(-1);
  assert.equal(sau201.status, "incomplete");
  assert.ok((await hong()).some((r) => r.run_key === conDo), "lượt quá 2 giờ không vào câu đo");
  await lui("-2 minutes");
  assert.equal((await cacLuot(client)).at(-1).status, "open");
  appendFileSync(log, luot(iso(new Date(Math.floor(Date.now() / 1000) * 1000))));
  assert.equal((await nap(url, log)).ma, 0);
  const cuoi = await cacLuot(client);
  assert.deepEqual(cuoi.slice(-2).map((r) => [r.run_key === conDo, r.status]), [[true, "incomplete"], [false, "ok"]]);
});

/** Hai lượt khởi cùng một giây vẫn là hai lượt: một hỏng, một xanh. */
async function kiemCungGiay(ten, tep = NAP) {
  const { client, url } = await schemaRieng(ten);
  const kq = await nap(url, tepLog(luot(L1, { giay: 0, ma: { 3: 7 } }) + luot(L1, { giay: 0 })), [], tep);
  assert.equal(kq.ma, 0, kq.ra);
  const rows = await cacLuot(client);
  if (rows.length !== 2) throw new Error(`SLC-AC-5 hai lượt bị nhập làm một: ${rows.length} lượt`);
  assert.deepEqual(rows.map((r) => [r.status, r.steps_seen]), [["failed", 5], ["ok", 5]]);
}

test("SLC-AC-5 hai lượt khởi cùng giây là hai lượt; chiều đỏ: bỏ hậu tố thì nhập làm một", async () => {
  await kiemCungGiay("cunggiay");
  const tep = napPha({ "gom.mjs": ["for (let n = 2; khoaDaDung.has(runKey); n += 1) runKey = `${goc}#${n}`;", ""] });
  await assert.rejects(kiemCungGiay("cunggiaydo", tep), /SLC-AC-5 hai lượt bị nhập làm một/);
});

/** Lượt mất dòng bước 2 mà bước cuối xanh không được coi là xanh. */
async function kiemThieuBuoc(ten, sau182) {
  const { client, url } = await schemaRieng(ten, { sau182 });
  assert.equal((await nap(url, tepLog(luot(L1, { buoc: [1, 3, 4, 5] }) + luot(L2)))).ma, 0);
  const [thieu, du] = await cacLuot(client);
  if (thieu.status === "ok") throw new Error("SLC-AC-5 lượt thiếu bước hiện xanh");
  assert.deepEqual([thieu.status, du.status], ["incomplete", "ok"]);
}

test("SLC-AC-5 lượt thiếu bước không xanh; chiều đỏ: view chỉ nhìn bước cuối thì đỏ", async () => {
  await kiemThieuBuoc("thieubuoc", sql182());
  const lech = pha(sql182(), "count(DISTINCT step_no)::integer ", "max(step_no)::integer ");
  await assert.rejects(kiemThieuBuoc("thieubuocdo", lech), /SLC-AC-5 lượt thiếu bước hiện xanh/);
});

test("SLC-AC-5 hai lượt cụt liền nhau không ghép thành một lượt xanh", async () => {
  const { client, url } = await schemaRieng("haicutlien");
  assert.equal((await nap(url, tepLog(luot(L1, { buoc: [1] }) + luot(L2, { buoc: [2, 3, 4, 5] })))).ma, 0);
  assert.deepEqual((await cacLuot(client)).map((r) => [r.status, r.steps_seen]), [["incomplete", 1], ["incomplete", 4]]);
});

test("SLC-AC-5 tệp bọc thêm bước thứ sáu: lượt cũ và lượt đang nạp dở giữ kết luận, lượt mới thiếu bước sáu không xanh", async () => {
  const { client, url } = await schemaRieng("saubuoc");
  const log = tepLog(luot(L1) + luot("2026-12-21T01:00:00Z", { buoc: [1, 2] }));
  assert.equal((await nap(url, log)).ma, 0);
  const tep = napPha({ "job.mjs": ['"xep-hang-gia"', '"xep-hang-gia", "buoc-sau"'] });
  appendFileSync(log, luot("2026-12-21T01:00:00Z", { buoc: [3, 4, 5] }) + luot(L2));
  const kq = await nap(url, log, [], tep);
  assert.equal(kq.ma, 0, kq.ra);
  const rows = await cacLuot(client);
  assert.deepEqual(rows.map((r) => [r.steps_seen, r.steps_expected]), [[5, 5], [5, 5], [5, 6]]);
  assert.deepEqual(rows.slice(0, 2).map((r) => r.status), ["ok", "ok"]);
  assert.notEqual(rows[2].status, "ok");
});
