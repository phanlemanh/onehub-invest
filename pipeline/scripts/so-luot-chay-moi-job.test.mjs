// so-luot-chay-moi-job.test.mjs — BT6 so-luot-chay-moi-job: ca có DB. Mỗi ca một schema riêng, search_path CHỈ có schema ấy, nên không đụng
// bảng thật. Tên tác vụ, bước, nhãn mang tên nguồn được rút lúc chạy từ tệp có thật trong kho (so-luot-chay-tep-boc.mjs).
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { pathToFileURL } from "node:url";

import pg from "pg";

import { chotDbThu } from "../lib/db-thu-chot.mjs";
import { napJob } from "../so-luot-chay/nap.mjs";
import { JOB_STEP_SH } from "./so-luot-chay-log-that.mjs";
import { GOC, MUC_THAT, chuPlist } from "./so-luot-chay-tep-boc.mjs";

const DB_URL = chotDbThu({ ten: "so-luot-chay-moi-job.test", khiThieu: "bo-qua" });
const doc = (tep) => readFileSync(path.join(GOC, tep), "utf8");
const sql178 = () => doc("db/migrations/178_so_luot_chay.sql");
const sql182 = () => doc("db/migrations/182_so_luot_chay_theo_lich.sql");
const sql186 = () => doc("db/migrations/186_luot_ngan_hien_xong_ngay.sql");
const sqlLui = () => doc("db/migrations/lui/lui-182.sql");
/** Gốc của vòng: mã nạp của BT5, đã ở main. */
const SHA_GOC = "284b1ff4d";
const THU_MUC_NAP = path.join(GOC, "pipeline/so-luot-chay");
const NAP = path.join(THU_MUC_NAP, "nap.mjs");
const PHUT = 60_000;

let stt = 0;
const donDep = [];
after(async () => {
  for (const f of donDep) await f();
});

async function schemaRieng(ten, sql = [sql178(), sql182(), sql186()]) {
  const schema = `slm_${ten}_${process.pid}_${++stt}`;
  const url = `${DB_URL}${DB_URL.includes("?") ? "&" : "?"}options=-c%20search_path%3D${schema}`;
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  donDep.push(async () => {
    await client.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await client.end();
  });
  await client.query(`CREATE SCHEMA ${schema}`);
  for (const s of sql) await client.query(s);
  return { client, url, schema };
}
function thuMucTam() {
  const d = mkdtempSync(path.join(os.tmpdir(), "slm-"));
  donDep.push(async () => rmSync(d, { recursive: true, force: true }));
  return d;
}
function pha(chu, tu, thanh) {
  assert.equal(chu.split(tu).length, 2, `bản phá: không thấy đúng một chỗ «${tu}»`);
  return chu.replace(tu, () => thanh);
}
/** Bản sao bộ nạp để phá: `doi` = { "<tệp>": [từ, thành] }; trả đường nap.mjs. */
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
/** Bộ nạp của BT5 ở sha gốc, chạy như tiến trình thật. */
function napBt5() {
  const d = thuMucTam();
  mkdirSync(path.join(d, "so-luot-chay"));
  symlinkSync(path.join(GOC, "pipeline/node_modules"), path.join(d, "node_modules"));
  for (const f of ["job", "doc", "gom", "nap", "kiem"]) {
    writeFileSync(path.join(d, `so-luot-chay/${f}.mjs`), execFileSync("git", ["-C", GOC, "show", `${SHA_GOC}:pipeline/so-luot-chay/${f}.mjs`]));
  }
  return path.join(d, "so-luot-chay/nap.mjs");
}
function chay(tep, args, url) {
  return new Promise((xong) => {
    const p = spawn(process.execPath, [tep, ...args], { env: { PATH: process.env.PATH, HOME: process.env.HOME, DATABASE_URL: url } });
    let ra = "";
    for (const luong of [p.stdout, p.stderr]) luong.on("data", (b) => (ra += b));
    p.on("close", (ma) => xong({ ma, ra }));
  });
}

// ---- Log mẫu ----

const iso = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, "Z");
const lamTron = (ms) => Math.floor(ms / 1000) * 1000;
const mucCua = (ten) => MUC_THAT.find((m) => m.ten === ten);
const S06 = MUC_THAT.find((m) => m.schedule === "s06-ngay");
/** Chữ của một lượt: mỗi bước 10 giây, bước cuối kết thúc lúc `xong` (ms); `gio: false` là dòng cũ không giờ. `ma`: { <bước>: mã }. */
function luot(muc, { buoc = muc.steps, xong = Date.now(), ma = {}, gio = true, giay = 10, nhanh = 0 } = {}) {
  return buoc.map((b, i) => `JOB STEP [${muc.job}] bước ${b} mã ${ma[b] ?? 0} giây ${giay} nhanh ${nhanh}`
    + `${gio ? ` luc ${iso(lamTron(xong) - (buoc.length - 1 - i) * giay * 1000)}` : ""}\n`).join("");
}
/** Máy giả: mọi tệp lịch có sổ, thật nhãn, mỗi lịch một log. `chu`: { <lịch>: chữ log }; `vang`: lịch không có log. */
function dungMay(chu, { vang = [] } = {}) {
  const lich = thuMucTam();
  const log = {};
  for (const m of MUC_THAT) {
    log[m.schedule] ??= path.join(lich, `${m.schedule}.log`);
    writeFileSync(path.join(lich, `${m.label}.plist`), chuPlist(m.label, log[m.schedule]));
    if (!vang.includes(m.schedule)) writeFileSync(log[m.schedule], chu[m.schedule] ?? "");
  }
  return { log, args: ["--lich", lich] };
}
/** Mỗi lịch một lượt lành kết thúc lúc `xong`; lượt đêm mang tác vụ con lồng trước bước cuối cùng của cha. */
function logLanh(xong = Date.now()) {
  const dem = mucCua("s03-nap-dem");
  const con = luot(mucCua("s03-nap-dem/doc-gop"), { xong: xong - 20_000 });
  const cha = luot(dem, { xong }).split("\n").slice(0, -1);
  return {
    ...Object.fromEntries(MUC_THAT.map((m) => [m.schedule, luot(m, { xong })])),
    "s03-nap-dem": `${cha.slice(0, -2).join("\n")}\n${con}${cha.slice(-2).join("\n")}\n`,
  };
}
const dem = async (client, bang = "job_step_runs") => (await client.query(`SELECT count(*)::int AS n FROM ${bang}`)).rows[0].n;
const cacLuot = async (client, dieuKien = "true") => (await client.query(`SELECT r.* FROM job_runs r
  JOIN (SELECT schedule, job, run_key, min(id) AS dau FROM job_step_runs GROUP BY 1, 2, 3) d USING (schedule, job, run_key) WHERE ${dieuKien} ORDER BY d.dau`)).rows;
const chup = async (client, bang, bo = []) => (await client.query(`SELECT * FROM ${bang} ORDER BY id`)).rows
  .map((r) => JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k]) => !bo.includes(k)))));
const cotCua = async ({ client, schema }) => (await client.query(`SELECT table_name, column_name, is_nullable, data_type FROM information_schema.columns
  WHERE table_schema = $1 AND table_name <> 'job_step_lich_182' ORDER BY table_name, ordinal_position`, [schema])).rows;
const khoaCua = async ({ client, schema }) => (await client.query(`SELECT conname, pg_get_constraintdef(oid) AS d FROM pg_constraint
  WHERE connamespace = $1::regnamespace AND conrelid <> COALESCE(to_regclass('job_step_lich_182'), 0) AND contype IN ('u', 'c', 'p') ORDER BY 1`, [schema])).rows;
const MOI = ["schedule", "ends_run"];

// ---- AC-1: migration và tệp lùi ----

/** Log S06 cũ và mới: ok không giờ, failed, incomplete, open. */
const logS06 = () => luot(S06, { gio: false }) + luot(S06, { xong: Date.now() - 9 * 3600_000, ma: { [S06.steps[2]]: 7 } })
  + luot(S06, { xong: Date.now() - 6 * 3600_000, buoc: S06.steps.slice(0, 2) }) + "JOB STEP [" + S06.job + "] bước cụt\n"
  + luot(S06, { buoc: S06.steps.slice(0, 3) });
const trangThai = async (client) => (await client.query("SELECT job, run_key, status, failed_step, failed_exit_code, last_step, steps_seen, steps_expected FROM job_runs ORDER BY job, run_key")).rows;

test("SLM-AC-1 áp 182 trên sổ của BT5: ô cũ và trạng thái y nguyên, đúng lịch, áp lần hai không đổi gì, nạp lại log cũ thêm 0", async () => {
  const s = await schemaRieng("ap", [sql178()]);
  const { client, url } = s;
  const may = dungMay({ "s06-ngay": logS06() });
  const cu = await chay(napBt5(), ["--log", may.log["s06-ngay"]], url);
  assert.equal(cu.ma, 3, cu.ra);
  const truoc = [await chup(client, "job_step_runs"), await chup(client, "job_step_rejects"), await trangThai(client)];
  assert.deepEqual(truoc[2].map((r) => r.status).sort(), ["failed", "incomplete", "ok", "open"]);
  assert.equal(truoc[1].length, 1);
  for (const lan of [1, 2]) {
    await client.query(sql182());
    assert.deepEqual([await chup(client, "job_step_runs", MOI), await chup(client, "job_step_rejects", MOI), await trangThai(client)], truoc, `áp lần ${lan}`);
    const lich = await client.query("SELECT DISTINCT schedule FROM (SELECT schedule FROM job_step_runs UNION ALL SELECT schedule FROM job_step_rejects) x");
    assert.deepEqual(lich.rows, [{ schedule: "s06-ngay" }]);
  }
  const n = await dem(client);
  const lai = await chay(NAP, ["--log", may.log["s06-ngay"]], url);
  assert.equal(lai.ma, 0, lai.ra);
  assert.match(lai.ra, /thêm 0 dòng bước/);
  assert.equal(await dem(client), n);
});

test("SLM-AC-1 dòng cũ không phải S06 thì 182 dừng, không đoán lịch, không đổi lược đồ", async () => {
  const s = await schemaRieng("ladong", [sql178()]);
  const truoc = await cotCua(s);
  await s.client.query(`INSERT INTO job_step_runs (job, step, steps_expected, exit_code, duration_seconds, fast_run, run_key, log_file, log_offset, line_hash, repeat_no)
    VALUES ('tac-vu-la', 'b', 1, 0, 1, false, 'r', 'x.log', 0, 'h', 1)`);
  await assert.rejects(s.client.query(sql182()), /182: 1 dòng không rõ lịch/);
  await s.client.query("ROLLBACK");
  assert.deepEqual(await cotCua(s), truoc);
});

test("SLM-AC-1 sổ có đủ mọi lịch: lùi về đúng lược đồ 178, không mất dòng, mã BT5 nạp tiếp được; áp lại thì lịch và dấu kết về đúng chỗ", async () => {
  const goc = await schemaRieng("moc", [sql178()]);
  const s = await schemaRieng("luiduoc");
  const { client, url } = s;
  const chu = logLanh();
  chu["s06-ngay"] = logS06();
  const may = dungMay(chu);
  assert.equal((await chay(NAP, may.args, url)).ma, 3);
  assert.equal((await client.query("SELECT count(DISTINCT schedule)::int AS n FROM job_step_runs")).rows[0].n, new Set(MUC_THAT.map((m) => m.schedule)).size);
  const day = [await chup(client, "job_step_runs"), await chup(client, "job_step_rejects")];
  const cu = [await chup(client, "job_step_runs", MOI), await chup(client, "job_step_rejects", MOI)];
  const tt = await cacLuot(client);

  await client.query(sqlLui());
  assert.deepEqual([await cotCua(s), await khoaCua(s)], [await cotCua(goc), await khoaCua(goc)]);
  assert.deepEqual([await chup(client, "job_step_runs"), await chup(client, "job_step_rejects")], cu);
  appendFileSync(may.log["s06-ngay"], luot(S06, { buoc: S06.steps.slice(3), xong: Date.now() + 20_000 }));
  const bt5 = await chay(napBt5(), ["--log", may.log["s06-ngay"]], url);
  assert.equal(bt5.ma, 0, bt5.ra);
  assert.match(bt5.ra, /thêm 2 dòng bước/);

  await client.query(sql182());
  assert.equal((await client.query("SELECT to_regclass('job_step_lich_182') AS t")).rows[0].t, null);
  const sau = await chup(client, "job_step_runs");
  assert.deepEqual(sau.slice(0, day[0].length), day[0]);
  assert.deepEqual(await chup(client, "job_step_rejects"), day[1]);
  assert.deepEqual(sau.slice(day[0].length).map((r) => [JSON.parse(r).schedule, JSON.parse(r).ends_run]), [["s06-ngay", null], ["s06-ngay", null]]);
  assert.deepEqual((await cacLuot(client, "r.schedule <> 's06-ngay'")).map((r) => r.status), tt.filter((r) => r.schedule !== "s06-ngay").map((r) => r.status));
  const lai = await chay(NAP, may.args, url);
  assert.equal(lai.ma, 0, lai.ra);
  assert.equal(await dem(client), sau.length);
});

test("SLM-AC-1 hai lịch có dòng trùng khoá cũ: tệp lùi dừng, nói số dòng, không đổi gì", async () => {
  const s = await schemaRieng("luitrung");
  const chen = (schedule) => s.client.query(`INSERT INTO job_step_runs (job, step, steps_expected, exit_code, duration_seconds, fast_run, run_key, log_file, log_offset, line_hash, repeat_no, schedule)
    VALUES ('a', 'b', 1, 0, 1, false, 'r', 'x.log', 0, 'h', 1, $1)`, [schedule]);
  await chen("mot");
  await chen("hai");
  const truoc = [await cotCua(s), await khoaCua(s), await chup(s.client, "job_step_runs")];
  await assert.rejects(s.client.query(sqlLui()), /không lùi được: 1 dòng trùng khoá cũ/);
  await s.client.query("ROLLBACK");
  assert.deepEqual([await cotCua(s), await khoaCua(s), await chup(s.client, "job_step_runs")], truoc);
});

/** Hai lịch S03 in cùng tác vụ, có thể ra hai dòng giống hệt: cả hai phải vào sổ. */
async function kiemHaiLichCungDong(ten, sql) {
  const { client, url } = await schemaRieng(ten, sql);
  const dongChung = luot(mucCua("s03-nap-15phut"), { buoc: [mucCua("s03-nap-15phut").steps[0]], gio: false });
  const may = dungMay({ ...logLanh(), "s03-nap-15phut": dongChung, "s03-nap-dem": dongChung });
  await chay(NAP, may.args, url);
  const n = (await client.query("SELECT count(*)::int AS n FROM job_step_runs WHERE schedule LIKE 's03-%'")).rows[0].n;
  if (n !== 2) throw new Error(`SLM-AC-1 thiếu dòng: hai lịch cùng nội dung, sổ có ${n}`);
}

test("SLM-AC-1 hai lịch cùng một nội dung dòng là hai dòng sổ; chiều đỏ: khoá thiếu lịch thì mất một", async () => {
  await kiemHaiLichCungDong("cungdong");
  const thieu = pha(sql182(), "job_step_runs_line_key UNIQUE (schedule, job, line_hash, repeat_no)", "job_step_runs_line_key UNIQUE (job, line_hash, repeat_no)");
  await assert.rejects(kiemHaiLichCungDong("cungdongdo", [sql178(), thieu]), /SLM-AC-1 thiếu dòng: hai lịch cùng nội dung, sổ có 1/);
});

test("SLM-AC-1 mã mới trên lược đồ 178: thoát 2, nói «chưa áp 182», không ghi dòng nào", async () => {
  const { client, url } = await schemaRieng("chuaap", [sql178()]);
  const may = dungMay(logLanh());
  for (const them of [[], ["--kiem"], ["--thu"]]) {
    const kq = await chay(NAP, [...may.args, ...them], url);
    assert.equal(kq.ma, 2, kq.ra);
    assert.match(kq.ra, /chưa áp 182 \(db\/migrations\/182_so_luot_chay_theo_lich\.sql\)/);
  }
  assert.deepEqual([await dem(client), await dem(client, "job_step_rejects")], [0, 0]);
});

// ---- AC-2: mỗi dòng ghim một dòng sổ, và lệnh kiểm ----

test("SLM-AC-2 log do job_step THẬT in cho mọi mục: từng ô bằng giá trị đọc độc lập từ chữ log; --kiem đủ mọi mục, thoát 0", async () => {
  const { client, url } = await schemaRieng("that");
  const may = dungMay({});
  const HONG = 3;
  for (const m of MUC_THAT) {
    const lenh = m.steps.map((b, i) => `job_step ${m.job} ${b} bash -c 'exit ${m.ten === "nap-s05" && i === 1 ? HONG : 0}'`).join("\n");
    execFileSync("bash", ["-c", `. "$1"\nexec 2>>"$2"\n${lenh}\nexit 0`, "sinh", JOB_STEP_SH, may.log[m.schedule]], { env: { PATH: process.env.PATH } });
  }
  const kq = await chay(NAP, may.args, url);
  assert.equal(kq.ma, 0, kq.ra);
  let tong = 0;
  for (const m of MUC_THAT) {
    const dong = readFileSync(may.log[m.schedule], "utf8").split("\n").filter((l) => l.startsWith(`JOB STEP [${m.job}] `));
    assert.equal(dong.length, m.steps.length, m.ten);
    const so = (await client.query("SELECT * FROM job_step_runs WHERE schedule = $1 AND job = $2 ORDER BY id", [m.schedule, m.job])).rows;
    assert.equal(so.length, dong.length, m.ten);
    dong.forEach((l, i) => {
      const [, buoc, ma, giay, luc] = / bước (\S+) mã (\d+) giây (\d+) nhanh 0 luc (\S+)$/.exec(l);
      const r = so[i];
      assert.deepEqual([r.source_code, r.step, r.step_no, r.steps_expected, r.exit_code, r.duration_seconds, r.fast_run, iso(r.ended_at.getTime()), r.log_file, r.line_hash, r.ends_run],
        [m.source, buoc, i + 1, m.steps.length, Number(ma), Number(giay), false, luc, `${m.schedule}.log`, createHash("sha256").update(l).digest("hex"),
          i === m.steps.length - 1], `${m.ten} dòng ${i}`);
      assert.equal(r.started_at.getTime(), r.ended_at.getTime() - Number(giay) * 1000);
      tong += 1;
    });
  }
  assert.equal(tong, await dem(client));
  assert.equal(so0(await cacLuot(client, "r.source_code IS NULL")), 6);
  const kiem = await chay(NAP, [...may.args, "--kiem"], url);
  assert.equal(kiem.ma, 0, kiem.ra);
  assert.deepEqual(kiem.ra.trimEnd().split("\n"), MUC_THAT.map((m) =>
    `${m.khai.ten ?? m.job}: trong log ${m.steps.length} · trong sổ ${m.steps.length} (100%) · không đọc được 0 · chờ nạp 0 · lượt 7 ngày 1 · không rõ ngày 0`));
});
const so0 = (ds) => ds.length;

test("SLM-AC-2 số lượt 7 ngày bỏ lượt 8 ngày tuổi; lượt không giờ vào ô không rõ ngày, kể cả khi đứng sau dòng có giờ", async () => {
  const { url } = await schemaRieng("bayngay");
  const cs = mucCua("cloud-sync");
  const NGAY = 24 * 60 * PHUT;
  const chu = logLanh();
  chu["cloud-sync"] = luot(cs, { gio: false }) + luot(cs, { xong: Date.now() - 8 * NGAY }) + luot(cs, { xong: Date.now() - 6 * NGAY })
    + luot(cs, { xong: Date.now() - 3 * 60 * PHUT }) + luot(cs, { gio: false, giay: 11 });
  const may = dungMay(chu);
  assert.equal((await chay(NAP, may.args, url)).ma, 0);
  const kq = await chay(NAP, [...may.args, "--kiem"], url);
  assert.equal(kq.ma, 0, kq.ra);
  assert.match(kq.ra, /^cloud-sync: trong log 55 · trong sổ 55 \(100%\) · không đọc được 0 · chờ nạp 0 · lượt 7 ngày 2 · không rõ ngày 2$/m);
});

test("SLM-AC-2 dòng chưa nạp in 29 phút trước là chờ nạp, mã 0; 31 phút trước là thiếu dòng, mã 1", async () => {
  for (const [phut, ma, cho, thieu] of [[29, 0, 1, 0], [31, 1, 0, 1]]) {
    const { url } = await schemaRieng(`cho${phut}`);
    const may = dungMay(logLanh(Date.now() - 50 * PHUT));
    assert.equal((await chay(NAP, may.args, url)).ma, 0);
    appendFileSync(may.log["so-luot-chay"], luot(mucCua("so-luot-chay"), { xong: Date.now() - phut * PHUT }));
    const kq = await chay(NAP, [...may.args, "--kiem"], url);
    assert.equal(kq.ma, ma, kq.ra);
    assert.match(kq.ra, new RegExp(`^so-luot-chay: trong log 2 · trong sổ 1 \\(50,0%\\) · không đọc được 0 · chờ nạp ${cho} · `, "m"));
    assert.equal((kq.ra.match(/thiếu dòng/g) ?? []).length, thieu);
  }
});

test("SLM-AC-2 chiều đỏ: xoá một dòng sổ của từng mục thì --kiem thoát 1, gọi đúng mục, đúng số dòng, không in chữ mang tên nguồn", async () => {
  for (const m of MUC_THAT) {
    const { client, url } = await schemaRieng("xoa");
    const may = dungMay(logLanh(Date.now() - 50 * PHUT));
    assert.equal((await chay(NAP, may.args, url)).ma, 0);
    await client.query("DELETE FROM job_step_runs WHERE id = (SELECT max(id) FROM job_step_runs WHERE schedule = $1 AND job = $2)", [m.schedule, m.job]);
    const kq = await chay(NAP, [...may.args, "--kiem"], url);
    assert.equal(kq.ma, 1, m.ten);
    const cuoi = readFileSync(may.log[m.schedule], "utf8").split("\n").findLastIndex((l) => l.startsWith(`JOB STEP [${m.job}] `)) + 1;
    const dong = kq.ra.split("\n").filter((l) => l.includes("thiếu dòng"));
    assert.equal(dong.length, 1, kq.ra);
    assert.ok(dong[0].startsWith(`${m.khai.ten ?? m.job}: thiếu dòng ${cuoi}`), dong[0]);
    if (m.khai.job !== m.job || m.khai.steps.some((b, i) => b !== m.steps[i])) assert.ok(!kq.ra.includes("JOB STEP"), "mục khai bằng băm mà in chữ dòng");
  }
});

// ---- AC-3: lượt không lẫn giữa lịch và giữa tác vụ ----

const TU = Date.now() - 5 * 3600_000;
/** Hai lịch S03 xen kẽ giờ (ba lượt 15 phút, hai lượt đêm), lượt đêm lồng tác vụ con có một lượt hỏng. `phan`: "dau" cắt giữa lượt cuối. */
function logXenKe(phan) {
  const nhanh = mucCua("s03-nap-15phut");
  const demMuc = mucCua("s03-nap-dem");
  const con = mucCua("s03-nap-dem/doc-gop");
  const luotDem = (xong, maCon) => {
    const d = luot(demMuc, { xong }).split("\n").slice(0, -1);
    return [...d.slice(0, 6), ...luot(con, { xong: xong - 15_000, ma: maCon, giay: 5 }).split("\n").slice(0, -1), ...d.slice(6)];
  };
  const cat = (ds, bo) => `${(phan === "dau" ? ds.slice(0, -bo) : ds).join("\n")}\n`;
  return {
    ...logLanh(TU),
    "s03-nap-15phut": cat([0, 30, 60].flatMap((p) => luot(nhanh, { xong: TU + p * PHUT, nhanh: 1 }).split("\n").slice(0, -1)), 3),
    "s03-nap-dem": cat([...luotDem(TU + 15 * PHUT, {}), ...luotDem(TU + 61 * PHUT, { "hom-kia": 1 })], 4),
  };
}
/** Nạp hai chặng (log dở rồi log đủ) theo thứ tự `thuTu`; mỗi lượt chỉ được có bước của đúng một log và một tác vụ, số lượt bằng khi nạp riêng. */
async function kiemLan(ten, thuTu, tep = NAP) {
  const { client, url } = await schemaRieng(ten);
  const { napJob: nap } = await import(pathToFileURL(tep));
  const may = dungMay(logXenKe("dau"));
  const ba = MUC_THAT.filter((m) => m.schedule.startsWith("s03-"));
  for (const phan of ["dau", "du"]) {
    const chu = logXenKe(phan);
    for (const m of thuTu.map((i) => ba[i])) {
      writeFileSync(may.log[m.schedule], chu[m.schedule]);
      await nap(client, m.khai, { log: may.log[m.schedule] });
    }
  }
  const doi = { "s03-nap-15phut": [3, nhom(3, "ok")], "s03-nap-dem": [2, nhom(2, "ok")], "s03-nap-dem/doc-gop": [2, ["ok", "failed"]] };
  for (const m of ba) {
    const buoc = (await client.query(`SELECT r.schedule, r.job, r.run_key, r.log_file, r.step FROM job_step_runs r WHERE r.log_file = $1 AND r.step = ANY($2)`, [`${m.schedule}.log`, m.steps])).rows;
    const khoa = new Set(buoc.map((r) => `${r.schedule}|${r.job}|${r.run_key}`));
    const cua = (await client.query("SELECT schedule || '|' || job || '|' || run_key AS k, array_agg(DISTINCT log_file) AS log, array_agg(step ORDER BY id) AS steps FROM job_step_runs GROUP BY 1")).rows
      .filter((r) => khoa.has(r.k));
    if (khoa.size !== doi[m.ten][0] || cua.some((r) => r.log.length > 1 || r.steps.some((b) => !m.steps.includes(b)))) {
      throw new Error(`SLM-AC-3 lượt lẫn: ${m.ten} có ${khoa.size} lượt, đợi ${doi[m.ten][0]}`);
    }
    assert.deepEqual((await client.query("SELECT status FROM job_runs WHERE schedule = $1 AND job = $2 ORDER BY started_at", [m.schedule, m.job])).rows.map((r) => r.status), doi[m.ten][1], m.ten);
  }
  assert.ok(url);
}
const nhom = (n, tt) => Array(n).fill(tt);

test("SLM-AC-3 hai lịch cùng tên xen kẽ giờ, tác vụ con lồng trong lượt cha: mọi thứ tự nạp ra cùng số lượt; con hỏng thì cha vẫn ok", async () => {
  for (const [i, thuTu] of [[0, 1, 2], [2, 1, 0], [1, 0, 2]].entries()) await kiemLan(`lan${i}`, thuTu);
});

test("SLM-AC-3 chiều đỏ: gom chỉ theo tên, hay gom chỉ theo lịch, đều ra lượt lẫn", async () => {
  const theoTen = napPha({ "nap.mjs": ["const schedule = lichCua(khai);", 'const schedule = "chung";'] });
  await assert.rejects(kiemLan("lanten", [0, 1, 2], theoTen), /SLM-AC-3 lượt lẫn: /);
  const theoLich = napPha({ "nap.mjs": ["docLog(readFileSync(log), job)",
    "((b) => ({ rows: tenTrongLog(b).flatMap((t) => docLog(b, t).rows).sort((x, y) => x.offset - y.offset), rejects: [] }))(readFileSync(log))"] });
  await assert.rejects(kiemLan("lanlich", [0, 1, 2], theoLich), /SLM-AC-3 lượt lẫn: /);
});

// ---- AC-4: ma trận mục × hình dạng lượt ----

const bo = (ds, b) => ds.filter((x) => x !== b);
/** Chuỗi nay là chuỗi cũ nối thêm đúng một bước cuối: lượt trọn chuỗi cũ còn «đang chạy» tới khi quá mức chờ bước mới, rồi là xong (BT35). */
const cuLaDoanDau = (m) => m.oldSteps?.length === m.steps.length - 1 && m.oldSteps.every((b, i) => b === m.steps[i]);
/**
 * Bảng viết trước: mỗi mục × mỗi dạng của trục B một ô. Ô `null`: mục không có dạng ấy, khai báo cũng phải không có. Hai trạng thái là của lượt
 * vừa xong và của cùng lượt khi đã quá ba giờ.
 */
const DANG = {
  "đủ chuỗi nay": (m) => ({ buoc: m.steps, doi: ["ok", "ok"] }),
  "đủ chuỗi cũ": (m) => m.oldSteps && { buoc: m.oldSteps, doi: cuLaDoanDau(m) ? ["open", "ok"] : ["ok", "ok"] },
  "dạng ngắn một": (m) => m.shortForms && { buoc: m.shortForms[0], doi: ["ok", "ok"] },
  // Đoạn đầu của chuỗi dài hơn và nhật ký không có dòng tệp bọc in lúc bỏ bước đo: lượt đang chạy hoặc đã chết (BT33).
  "dạng ngắn hai": (m) => m.shortForms?.[1] && { buoc: m.shortForms[1], doi: ["open", "incomplete"] },
  "mới xong bước đầu": (m) => (m.steps.length > 1 ? { buoc: m.steps.slice(0, 1), doi: ["open", "incomplete"] } : null),
  "thiếu bước cuối": (m) => (m.steps.length > 1 ? { buoc: m.steps.slice(0, -1), doi: ["open", cuLaDoanDau(m) ? "ok" : "incomplete"] } : null),
  "thiếu bước giữa": (m) => (m.steps.length > 2 ? { buoc: bo(m.steps, m.steps[1]), doi: ["open", "incomplete"] } : null),
  "hỏng bước đầu": (m) => ({ buoc: m.steps, ma: { [m.steps[0]]: 7 }, doi: ["failed", "failed"] }),
  "hỏng bước cuối": (m) => ({ buoc: m.steps, ma: { [m.steps.at(-1)]: 9 }, doi: ["failed", "failed"] }),
};
// Bốn lịch thu của ZC36 (s02-ngay có một) và ba lịch của ZC37, bốn lịch của BT31 không có dạng ngắn; bốn lịch chỉ có một bước.
const KHONG_DANG_NGAN = ["collector", "smoke", "s08-danh-muc", "thu-duoi-s06", "thu-so-s06", "s09-danh-ba", "s10-bang-hang",
  "do-chi-tieu-thu", "sao-luu-ssd", "sao-luu-ssd-kiem", "sao-luu-ssd-kiem-db"];
const MOT_BUOC = ["so-luot-chay", "collector", "smoke", "thu-so-s06"];
const KHONG_CO = {
  "đủ chuỗi cũ": ["s06-ngay", "cloud-sync", "s03-nap-dem/doc-gop", "nap-s05", "so-luot-chay", "s02-ngay", ...KHONG_DANG_NGAN],
  "dạng ngắn một": ["s06-ngay", "s03-nap-dem", "s03-nap-dem/doc-gop", "nap-s05", "so-luot-chay", ...KHONG_DANG_NGAN],
  "dạng ngắn hai": ["s02-ngay", "s06-ngay", "s03-nap-15phut", "s03-nap-dem", "s03-nap-dem/doc-gop", "nap-s05", "so-luot-chay", ...KHONG_DANG_NGAN],
  "mới xong bước đầu": MOT_BUOC,
  "thiếu bước cuối": MOT_BUOC,
  "thiếu bước giữa": ["s03-nap-dem/doc-gop", "s08-danh-muc", "s09-danh-ba", "s10-bang-hang", "sao-luu-ssd-kiem", "sao-luu-ssd-kiem-db", ...MOT_BUOC],
};
const motTrangThai = async (client, m) => {
  const { rows } = await client.query("SELECT status, failed_step, failed_exit_code FROM job_runs WHERE schedule = $1 AND job = $2", [m.schedule, m.job]);
  assert.equal(rows.length, 1, `${m.ten}: một lượt mà ra ${rows.length}`);
  return rows[0];
};

test("SLM-AC-4 ma trận 19 mục × 9 dạng × 2 tuổi: nạp trọn và nạp từng dòng ra cùng kết luận, không bước nào ra ok rồi rút lại", async () => {
  const { client } = await schemaRieng("matran");
  const log = path.join(thuMucTam(), "mau.log");
  let so = 0;
  for (const m of MUC_THAT) {
    for (const [ten, tao] of Object.entries(DANG)) {
      const o = tao(m);
      so += 1;
      if (!o) {
        assert.ok(KHONG_CO[ten]?.includes(m.ten), `${m.ten} × ${ten}: ô bỏ trống mà bảng không khai`);
        continue;
      }
      assert.ok(!KHONG_CO[ten]?.includes(m.ten), `${m.ten} × ${ten}: bảng khai không có mà lại có`);
      for (const [i, tuoi] of [0, 3 * 60 * PHUT].entries()) {
        const chu = luot(m, { buoc: o.buoc, ma: o.ma, xong: Date.now() - tuoi });
        const o1 = `${m.ten} × ${ten} × ${i ? "ba giờ trước" : "vừa xong"}`;
        await client.query("TRUNCATE job_step_runs");
        writeFileSync(log, chu);
        await napJob(client, m.khai, { log });
        const tron = await motTrangThai(client, m);
        assert.equal(tron.status, o.doi[i], o1);
        const hong = Object.entries(o.ma ?? {})[0];
        assert.deepEqual([tron.failed_step, tron.failed_exit_code], hong ?? [null, null], o1);
        await client.query("TRUNCATE job_step_runs");
        writeFileSync(log, "");
        let daOk = false;
        for (const d of chu.split("\n").slice(0, -1)) {
          appendFileSync(log, `${d}\n`);
          await napJob(client, m.khai, { log });
          const { status } = await motTrangThai(client, m);
          // Lượt ba giờ trước là lượt đã dừng hẳn; nạp từng dòng khi ấy không phải cảnh thật nên chỉ xét kết luận cuối.
          if (!i) assert.ok(!daOk || status === "ok", `${o1}: ra ok rồi rút lại`);
          if (!i) daOk ||= status === "ok";
        }
        assert.equal((await motTrangThai(client, m)).status, o.doi[i], `${o1}, nạp từng dòng`);
      }
    }
  }
  assert.equal(so, 19 * 9);
});

test("SLM-AC-4 lượt có lượt mới hơn thì hết open ngay: dạng ngắn đã kết là ok, lượt cụt thành incomplete", async () => {
  const { client } = await schemaRieng("moihon");
  const cs = mucCua("cloud-sync");
  const log = path.join(thuMucTam(), "mau.log");
  const nay = Date.now();
  writeFileSync(log, [cs.shortForms[1], cs.steps.slice(0, 1), cs.steps.slice(0, 5), cs.shortForms[0], cs.shortForms[0], cs.steps.slice(0, 2)]
    .map((buoc, i) => luot(cs, { buoc, xong: nay - (60 - i * 12) * PHUT }) + (i === 0 ? "bước đo: lượt đo khác đang chạy, bỏ trong lượt này\n" : "")).join(""));
  await napJob(client, cs.khai, { log });
  // Lượt thứ tư đứng sau lượt cụt năm bước nên tách được: sync-cloud quay lại bước 2.
  assert.deepEqual((await cacLuot(client)).map((r) => [r.steps_seen, r.status]), [[4, "ok"], [1, "incomplete"], [5, "incomplete"], [1, "ok"], [1, "ok"], [2, "open"]]);
});

test("SLM-AC-4 lượt chết ở bước đầu rồi lượt một bước tới trong hai giờ: gộp làm một, incomplete, không bao giờ ok", async () => {
  const { client } = await schemaRieng("gopcut");
  const cs = mucCua("cloud-sync");
  const log = path.join(thuMucTam(), "mau.log");
  writeFileSync(log, luot(cs, { buoc: cs.steps.slice(0, 1), xong: Date.now() - 200 * PHUT }) + luot(cs, { buoc: ["sync-cloud"], xong: Date.now() - 185 * PHUT }));
  await napJob(client, cs.khai, { log });
  assert.deepEqual((await cacLuot(client)).map((r) => [r.steps_seen, r.status]), [[2, "incomplete"]]);
});

/** Lượt S03 thiếu bước mới, SAU khi bước ấy đã xuất hiện, phải là incomplete; lượt đứng trước thì ok. */
async function kiemChuoiCu(ten, tep, { haiLan }) {
  const { client } = await schemaRieng(ten);
  const { napJob: nap } = await import(pathToFileURL(tep));
  const m = mucCua("s03-nap-dem");
  const log = path.join(thuMucTam(), "mau.log");
  const lui = (gio) => Date.now() - gio * 3600_000;
  const dau = luot(m, { buoc: m.oldSteps, gio: false }) + luot(m, { buoc: m.oldSteps, xong: lui(12) }) + luot(m, { xong: lui(9) });
  const sau = luot(m, { buoc: m.oldSteps, xong: lui(6) });
  if (haiLan) {
    writeFileSync(log, dau);
    await nap(client, m.khai, { log });
  }
  // Lần hai log đã bị cắt đầu: bước mới chỉ còn thấy trong sổ.
  writeFileSync(log, haiLan ? sau : dau + sau);
  await nap(client, m.khai, { log });
  const tt = (await cacLuot(client)).map((r) => r.status);
  if (tt.at(-1) === "ok") throw new Error("SLM-AC-4 lượt thiếu bước mới hiện xanh");
  assert.deepEqual(tt, ["ok", "ok", "ok", "incomplete"]);
}

test("SLM-AC-4 chuỗi cũ chỉ đủ khi đứng trước lần đầu bước mới xuất hiện, tính theo log lẫn theo sổ; chiều đỏ: nhận chuỗi cũ ở mọi vị trí", async () => {
  for (const haiLan of [false, true]) await kiemChuoiCu(`chuoicu${Number(haiLan)}`, NAP, { haiLan });
  const tep = napPha({ "gom.mjs": ["(conChuoiCu && trung(luot.day, oldSteps))", "(oldSteps !== null && trung(luot.day, oldSteps))"] });
  await assert.rejects(kiemChuoiCu("chuoicudo", tep, { haiLan: false }), /SLM-AC-4 lượt thiếu bước mới hiện xanh/);
});

// ---- AC-8: một mục hỏng không kéo mục khác ----

const demLich = async (client) => Object.fromEntries((await client.query("SELECT schedule, count(*)::int AS n FROM job_step_runs GROUP BY 1")).rows.map((r) => [r.schedule, r.n]));
const DU = MUC_THAT.reduce((a, m) => ({ ...a, [m.schedule]: (a[m.schedule] ?? 0) + m.steps.length }), {});

test("SLM-AC-8 log mọi lịch lành: thoát 0, đủ dòng, không gọi tên mục nào là hỏng", async () => {
  const { client, url } = await schemaRieng("lanh");
  const may = dungMay(logLanh());
  const kq = await chay(NAP, may.args, url);
  assert.equal(kq.ma, 0, kq.ra);
  assert.deepEqual(kq.ra.trimEnd().split("\n"), MUC_THAT.map((m) => `${m.khai.ten ?? m.job}: thêm ${m.steps.length} dòng bước`));
  assert.deepEqual(await demLich(client), DU);
});

test("SLM-AC-8 một log vắng, một log lệch khuôn: bốn lịch kia nạp đủ, mã khác 0, gọi đúng tên hai mục; --kiem cũng vậy", async () => {
  const { client, url } = await schemaRieng("hong");
  const chu = logLanh();
  chu["cloud-sync"] += "JOB STEP [cloud-sync] bước sync-cloud mã\n";
  const may = dungMay(chu, { vang: ["nap-s05"] });
  const kq = await chay(NAP, may.args, url);
  assert.equal(kq.ma, 3, kq.ra);
  assert.match(kq.ra, /^so-luot-chay: log vắng: nap-s05 \(ENOENT\)$/m);
  assert.match(kq.ra, /^cloud-sync: dòng 12 không đọc được: JOB STEP \[cloud-sync\] bước sync-cloud mã$/m);
  assert.equal(kq.ra.split("\n").filter((l) => l && !/: thêm \d+ dòng bước$/.test(l)).length, 2, kq.ra);
  const { "nap-s05": _, ...conLai } = DU;
  assert.deepEqual(await demLich(client), conLai);
  const lai = await chay(NAP, may.args, url);
  assert.equal(lai.ma, 2, "dòng lệch khuôn chỉ báo một lần, log vắng thì lượt nào cũng báo");
  const kiem = await chay(NAP, [...may.args, "--kiem"], url);
  assert.equal(kiem.ma, 2, kiem.ra);
  assert.match(kiem.ra, /log vắng: nap-s05/);
});

test("SLM-AC-8 mục khai bằng băm mà có dòng lệch khuôn hay bước lạ: báo số dòng và băm, không in chữ dòng", async () => {
  const { url } = await schemaRieng("chekin");
  const s5 = mucCua("nap-s05");
  const chu = logLanh();
  chu["nap-s05"] += `JOB STEP [${s5.job}] bước buoc-kin mã 0 giây 1 nhanh 0\nJOB STEP [${s5.job}] bước cụt\n`;
  const kq = await chay(NAP, dungMay(chu).args, url);
  assert.equal(kq.ma, 3, kq.ra);
  assert.match(kq.ra, /^nap-s05: dòng 6 không đọc được$/m);
  assert.match(kq.ra, new RegExp(`^nap-s05: bước lạ: ${createHash("sha256").update("buoc-kin").digest("hex").slice(0, 8)}$`, "m"));
  for (const kin of [s5.job, "buoc-kin", "JOB STEP"]) assert.ok(!kq.ra.includes(kin));
});

test("lịch không cài: mã 2 gọi tên, mục khác vẫn nạp; hai lịch cùng tác vụ trỏ một log: mục sau dừng, không nhân đôi dòng", async () => {
  const { client, url } = await schemaRieng("vang");
  const may = dungMay(logLanh());
  rmSync(path.join(may.args[1], `${mucCua("cloud-sync").label}.plist`));
  const kq = await chay(NAP, may.args, url);
  assert.equal(kq.ma, 2, kq.ra);
  assert.match(kq.ra, /^so-luot-chay: lịch vắng: cloud-sync$/m);
  const { "cloud-sync": _, ...conLai } = DU;
  assert.deepEqual(await demLich(client), conLai);

  const trung = await schemaRieng("trungnhan");
  const may1 = dungMay(logLanh());
  writeFileSync(path.join(may1.args[1], "com.oneinvest.ban-sao.plist"), chuPlist(mucCua("cloud-sync").label, "/khong/co.log"));
  const kq1 = await chay(NAP, may1.args, trung.url);
  assert.equal(kq1.ma, 2, kq1.ra);
  assert.match(kq1.ra, /^so-luot-chay: lịch trùng nhãn: cloud-sync$/m);
  assert.deepEqual(await demLich(trung.client), conLai);

  const hai = await schemaRieng("cunglog");
  const may2 = dungMay(logLanh());
  const loiTat = path.join(thuMucTam(), "loi-tat.log");
  symlinkSync(may2.log["s03-nap-15phut"], loiTat);
  writeFileSync(path.join(may2.args[1], `${mucCua("s03-nap-dem").label}.plist`), chuPlist(mucCua("s03-nap-dem").label, loiTat));
  const kq2 = await chay(NAP, may2.args, hai.url);
  assert.equal(kq2.ma, 2, kq2.ra);
  assert.match(kq2.ra, /^so-luot-chay: hai lịch cùng log: s03-nap-15phut, s03-nap-dem$/m);
  assert.deepEqual((await demLich(hai.client))["s03-nap-dem"], undefined);
});

test("tệp bọc đổi tên tác vụ: log có dòng ghim mà không khớp khai báo thì mã 3, không im lặng; log lồng tác vụ con chưa in thì không báo", async () => {
  const { url } = await schemaRieng("tenla");
  const chu = logLanh();
  chu["cloud-sync"] = chu["cloud-sync"].replaceAll("[cloud-sync]", "[cloud-sync-moi]");
  chu["s03-nap-dem"] = luot(mucCua("s03-nap-dem"));
  const LA = ["cloud-sync: tên tác vụ lạ: dòng JOB STEP mới nhất của log không khớp khai báo nào"];
  const kq = await chay(NAP, dungMay(chu).args, url);
  assert.equal(kq.ma, 3, kq.ra);
  assert.deepEqual(kq.ra.match(/^.*tên tác vụ lạ.*$/gm), LA);

  // Log thật nối thêm: dòng tên cũ còn nguyên ở trên, tên mới nằm dưới.
  const noi = await schemaRieng("tenlanoi");
  const du = logLanh();
  const may = dungMay({ ...du, "cloud-sync": du["cloud-sync"] + chu["cloud-sync"] });
  for (const lan of [1, 2]) {
    const k = await chay(NAP, may.args, noi.url);
    assert.equal(k.ma, 3, `lượt ${lan}: ${k.ra}`);
    assert.deepEqual(k.ra.match(/^.*tên tác vụ lạ.*$/gm), LA);
  }
  assert.deepEqual(await demLich(noi.client), DU);
});
