// so-luot-chay.test.mjs — BT5 so-luot-chay-s06: ca có DB của sổ lượt chạy. Mỗi ca một schema riêng, search_path CHỈ có schema ấy,
// nên không đụng bảng thật dù chạy dưới db-thu.sh --chay (bản chép) hay --chay-trong (cụm dùng một lần).
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

import pg from "pg";

import { chotDbThu } from "../lib/db-thu-chot.mjs";
import { JOBS } from "../so-luot-chay/job.mjs";
import { FILL } from "../sync-cloud.mjs";

const DB_URL = chotDbThu({ ten: "so-luot-chay.test", khiThieu: "bo-qua" });
const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const TEP_178 = path.join(GOC, "db/migrations/178_so_luot_chay.sql");
const sql178 = () => readFileSync(TEP_178, "utf8");

let stt = 0;
const donDep = [];
after(async () => {
  for (const f of donDep) await f();
});

/** Schema riêng của một ca. `migration`: chữ SQL áp vào (null = để trống, đóng vai DB chưa áp). `url` dùng cho tiến trình con. */
async function schemaRieng(ten, { migration = sql178() } = {}) {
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
  line_hash: "a", repeat_no: 1,
};
async function chen(client, them = {}) {
  const d = { ...DONG, ...them };
  const cot = Object.keys(d);
  await client.query(`INSERT INTO job_step_runs (${cot.join(", ")}) VALUES (${cot.map((_, i) => `$${i + 1}`).join(", ")})`, Object.values(d));
}

const COT = {
  job_step_runs: ["id", "job", "source_code", "step", "step_no", "steps_expected", "exit_code", "duration_seconds", "fast_run", "started_at",
    "ended_at", "run_key", "log_file", "log_offset", "line_hash", "repeat_no", "loaded_at"],
  job_step_rejects: ["id", "job", "log_file", "line_head", "line_hash", "repeat_no", "first_seen_at"],
  job_runs: ["job", "source_code", "run_key", "started_at", "ended_at", "steps_seen", "steps_expected", "status", "failed_step",
    "failed_exit_code", "last_step"],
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
  await client.query(sql178());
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
    return `JOB STEP [chotot-daily] bước ${S06.steps[n - 1]} mã ${ma[n] ?? 0} giây ${giay} nhanh 0${luc}\n`;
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
  const thieuKhoa = pha(sql178(), "  CONSTRAINT job_step_runs_line_key UNIQUE (job, line_hash, repeat_no),\n", "");
  const { client, url } = await schemaRieng("trungdo", { migration: thieuKhoa });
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
