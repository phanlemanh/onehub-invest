// so-luot-chay-ket-luot.test.mjs — BT33 luot-ngan-hien-xong-ngay: ca có DB. Mỗi ca một schema riêng, search_path CHỈ có schema ấy. Nhật ký của
// Đồng bộ máy chủ do chính scripts/cloud-sync.sh in (so-luot-chay-cloud-sync-gia.mjs).
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { appendFileSync, cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { pathToFileURL } from "node:url";

import pg from "pg";

import { chotDbThu } from "../lib/db-thu-chot.mjs";
import { napJob } from "../so-luot-chay/nap.mjs";
import { SHA_GOC, sinhLogDongBo } from "./so-luot-chay-cloud-sync-gia.mjs";
import { GOC, MUC_THAT, chuPlist } from "./so-luot-chay-tep-boc.mjs";

const DB_URL = chotDbThu({ ten: "so-luot-chay-ket-luot.test", khiThieu: "bo-qua" });
const doc = (tep) => readFileSync(path.join(GOC, tep), "utf8");
const SQL_182 = () => [doc("db/migrations/178_so_luot_chay.sql"), doc("db/migrations/182_so_luot_chay_theo_lich.sql")];
const sql186 = () => doc("db/migrations/186_luot_ngan_hien_xong_ngay.sql");
const sqlLui = () => doc("db/migrations/lui/lui-186.sql");
/** Đỉnh main lúc nhánh lấy về: bộ nạp trước vòng này. */
const THU_MUC_NAP = path.join(GOC, "pipeline/so-luot-chay");
const NAP = path.join(THU_MUC_NAP, "nap.mjs");
const PHUT = 60_000;
const BA_GIO = 180 * PHUT;

let stt = 0;
const donDep = [];
after(async () => {
  for (const f of donDep) await f();
});
async function schemaRieng(ten, sql = [...SQL_182(), sql186()]) {
  const schema = `bt33_${ten}_${process.pid}_${++stt}`;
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
  const d = mkdtempSync(path.join(os.tmpdir(), "bt33-"));
  donDep.push(async () => rmSync(d, { recursive: true, force: true }));
  return d;
}
function pha(chu, tu, thanh) {
  assert.equal(chu.split(tu).length, 2, `bản phá: không thấy đúng một chỗ «${tu}»`);
  return chu.replace(tu, () => thanh);
}
/** Bản sao bộ nạp của cây, phá đúng một chỗ ở mỗi tệp; `goc`: tệp lấy từ commit gốc. */
function napPha(doi, goc = []) {
  const d = thuMucTam();
  cpSync(THU_MUC_NAP, path.join(d, "so-luot-chay"), { recursive: true });
  symlinkSync(path.join(GOC, "pipeline/node_modules"), path.join(d, "node_modules"));
  for (const t of goc) writeFileSync(path.join(d, "so-luot-chay", t), docGoc(t));
  for (const [ten, [tu, thanh]] of Object.entries(doi)) {
    const f = path.join(d, "so-luot-chay", ten);
    writeFileSync(f, pha(readFileSync(f, "utf8"), tu, thanh));
  }
  return path.join(d, "so-luot-chay/nap.mjs");
}
const docGoc = (tep) => execFileSync("git", ["-C", GOC, "show", `${SHA_GOC}:pipeline/so-luot-chay/${tep}`]);
/** Bộ nạp trọn của commit gốc. */
const napGoc = () => napPha({}, ["job.mjs", "job-theo-lich.mjs", "doc.mjs", "gom.mjs", "kiem.mjs", "lich.mjs", "phu.mjs", "nap.mjs"]);

const CS = MUC_THAT.find((m) => m.schedule === "cloud-sync");
const X = "buoc-la-x";
const iso = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, "Z");
/** Một lượt dựng, mỗi bước một giây, bước đầu bắt đầu lúc `tu` (ms). `hong`: tên bước ra mã 7. */
const luot = (tu, buoc, { muc = CS, hong = null } = {}) => buoc.map((b, i) =>
  `JOB STEP [${muc.job}] bước ${b} mã ${b === hong ? 7 : 0} giây 1 nhanh 0 luc ${iso(Math.floor(tu / 1000) * 1000 + (i + 1) * 1000)}\n`).join("");

/** Máy giả: đủ tệp lịch và log. Lịch không nêu trong `chu` có một lượt lành để `--kiem` có dòng so; `buocCua` chọn chuỗi bước của lượt ấy. */
function dungMay(chu = {}, buocCua = (m) => m.steps) {
  const lich = thuMucTam();
  const log = {};
  for (const m of MUC_THAT) {
    log[m.schedule] ??= path.join(lich, `${m.schedule}.log`);
    writeFileSync(path.join(lich, `${m.label}.plist`), chuPlist(m.label, log[m.schedule]));
    appendFileSync(log[m.schedule], chu[m.schedule] ?? luot(Date.now() - 10 * PHUT, buocCua(m), { muc: m }));
  }
  return { log, args: ["--lich", lich] };
}
function chay(tep, args, url) {
  return new Promise((xong) => {
    const p = spawn(process.execPath, [tep, ...args], { env: { PATH: process.env.PATH, HOME: process.env.HOME, DATABASE_URL: url } });
    let ra = "";
    for (const luong of [p.stdout, p.stderr]) luong.on("data", (b) => (ra += b));
    p.on("close", (ma) => xong({ ma, ra }));
  });
}
const cacLuot = async (client, lich = "cloud-sync") => (await client.query(`SELECT r.* FROM job_runs r
  JOIN (SELECT schedule, job, run_key, min(id) AS dau FROM job_step_runs GROUP BY 1, 2, 3) d USING (schedule, job, run_key) WHERE r.schedule = $1 ORDER BY d.dau`, [lich])).rows;
const tt = async (client) => (await cacLuot(client)).map((r) => r.status);
/** Mọi giờ trong sổ lùi đi `ms`: cùng lượt ấy, nhìn lại sau chừng ấy thời gian. */
const giaDi = (client, ms) => client.query("UPDATE job_step_runs SET started_at = started_at - $1 * interval '1 millisecond', ended_at = ended_at - $1 * interval '1 millisecond'", [ms]);
const demDong = async (client) => (await client.query("SELECT count(*)::int AS n FROM job_step_runs")).rows[0].n;
const ghi = (chu = "") => {
  const log = path.join(thuMucTam(), "cloud-sync.log");
  writeFileSync(log, chu);
  return log;
};
const napDongBo = (client, log, nap = napJob, them = {}) => nap(client, CS.khai, { log, ...them });
const phaiDo = (hua, cau) => assert.rejects(hua, (e) => {
  assert.ok(e.message.includes(cau), `đáng lẽ đỏ «${cau}», lại ra: ${e.message}`);
  return true;
});

// ---- AC-1 ----

async function kiemMotBuoc(ten, sql) {
  const { client, url } = await schemaRieng(ten, sql);
  const mot = sinhLogDongBo("mot-buoc");
  const may = dungMay({ "cloud-sync": luot(Date.now() - 40 * PHUT, CS.steps) + mot });
  const kq = await chay(NAP, may.args, url);
  assert.equal(kq.ma, 0, kq.ra);
  const [, cuoi] = await cacLuot(client);
  assert.equal(cuoi.status, "ok", `BT33 lượt ngắn còn open: đang là ${cuoi.status}`);
  assert.deepEqual([cuoi.steps_seen, cuoi.steps_expected, await tt(client)], [1, 11, ["ok", "ok"]]);
  return { client };
}

test("BT33-AC-1 lượt một bước vừa kết là ok ngay ở lần nạp kế tiếp; hỏng thì failed; lượt chỉ có bước đầu của chuỗi đủ thì open rồi incomplete", async () => {
  await kiemMotBuoc("motbuoc");
  const { client } = await schemaRieng("motbuochong");
  await napDongBo(client, ghi(luot(Date.now() - 40 * PHUT, CS.steps) + sinhLogDongBo("mot-buoc").replace("bước sync-cloud mã 0", "bước sync-cloud mã 7")));
  assert.deepEqual((await cacLuot(client)).map((r) => [r.status, r.failed_step]), [["ok", null], ["failed", "sync-cloud"]]);
  const dau = await schemaRieng("buocdau");
  await napDongBo(dau.client, ghi(luot(Date.now() - PHUT, CS.steps.slice(0, 1))));
  assert.deepEqual(await tt(dau.client), ["open"]);
  await giaDi(dau.client, BA_GIO);
  assert.deepEqual(await tt(dau.client), ["incomplete"]);
});

test("BT33-AC-1 chiều đỏ: cùng nhật ký trên view của 182", async () => {
  await phaiDo(kiemMotBuoc("motbuocdo", SQL_182()), "BT33 lượt ngắn còn open");
});

// ---- AC-2 ----

const DAU = /^bước đo: .*, bỏ trong lượt này$/m;

test("BT33-AC-2 hai lối bốn bước của tệp bọc là ok ngay; dấu tới sau lần nạp đã ghi bước bốn thì lần nạp sau nhận; không dấu thì open rồi incomplete", async () => {
  for (const loi of ["vua-do", "khoa-do"]) {
    const chu = sinhLogDongBo(loi);
    assert.match(chu, DAU, loi);
    const tron = await schemaRieng("bontron");
    await napDongBo(tron.client, ghi(chu));
    assert.deepEqual((await cacLuot(tron.client)).map((r) => [r.steps_seen, r.status]), [[4, "ok"]], loi);

    const { client } = await schemaRieng("bonmuon");
    const cat = chu.search(DAU);
    const log = ghi(chu.slice(0, cat));
    await napDongBo(client, log);
    assert.deepEqual(await tt(client), ["open"], loi);
    // Lần nạp rơi giữa lúc dòng dấu đang ghi dở.
    appendFileSync(log, chu.slice(cat, cat + 20));
    await napDongBo(client, log);
    assert.deepEqual(await tt(client), ["open"], `${loi}, dấu dở dang`);
    appendFileSync(log, chu.slice(cat + 20));
    assert.equal((await napDongBo(client, log, napJob, { thu: true })).them, 0);
    assert.deepEqual(await tt(client), ["open"], "chạy thử không được ghi dấu");
    assert.equal((await napDongBo(client, log)).them, 0);
    assert.deepEqual(await tt(client), ["ok"], loi);
  }
  const { client } = await schemaRieng("bonkhongdau");
  await napDongBo(client, ghi(sinhLogDongBo("vua-do").replace(DAU, "")));
  assert.deepEqual(await tt(client), ["open"]);
  await giaDi(client, BA_GIO);
  assert.deepEqual(await tt(client), ["incomplete"]);
});

async function kiemTungDong(ten, nap = napJob) {
  const { client } = await schemaRieng(ten);
  const log = ghi();
  const ra = [];
  for (const d of sinhLogDongBo("du").trimEnd().split("\n")) {
    appendFileSync(log, `${d}\n`);
    if ((await napDongBo(client, log, nap)).them) ra.push((await tt(client)).at(-1));
  }
  assert.ok(!ra.slice(0, -1).includes("ok"), `BT33 ra ok rồi rút lại: ${ra.join(" ")}`);
  assert.deepEqual(ra, [...Array(10).fill("open"), "ok"]);
}
/** Lượt bốn bước chết, không dấu; lượt sau là lượt một bước, dòng đầu của nó cũng kết bằng «bỏ trong lượt này». */
async function kiemDauLuotSau(ten, nap = napJob) {
  const { client } = await schemaRieng(ten);
  await napDongBo(client, ghi(luot(Date.now() - 20 * PHUT, CS.shortForms[1]) + sinhLogDongBo("mot-buoc")), nap);
  const ra = await tt(client);
  assert.notEqual(ra[0], "ok", "BT33 dấu của lượt sau làm lượt bốn bước đứng trước thành đã kết");
  assert.deepEqual(ra, ["incomplete", "ok"]);
}

test("BT33-AC-2 lượt đủ 11 bước nạp từng dòng không ra ok rồi rút lại; dòng bỏ bước phụ của lượt sau không phải dấu của lượt trước", async () => {
  await kiemTungDong("tungdong");
  await kiemDauLuotSau("dauluotsau");
});

test("BT33-AC-2 chiều đỏ: coi bốn bước là kết không cần dấu; nhận mọi dòng «bỏ trong lượt này»", async () => {
  const nap = async (doi) => (await import(pathToFileURL(napPha(doi)))).napJob;
  await phaiDo(kiemTungDong("tungdongdo", await nap({ "gom.mjs": ["return !conDai || coDau;", "return true;"] })), "BT33 ra ok rồi rút lại");
  await phaiDo(kiemDauLuotSau("dauluotsaudo", await nap({ "gom.mjs": ["d.startsWith(dauKet)", "true"] })), "BT33 dấu của lượt sau");
});

test("BT33-AC-2 ô đã kết chỉ được tính lại khi có căn cứ: tắt ô mã cũ bật sớm; dòng đã rời nhật ký hay ô trống thì giữ nguyên", async () => {
  const { client } = await schemaRieng("tinhlai");
  const o = async () => (await client.query("SELECT ends_run FROM job_step_runs ORDER BY id DESC LIMIT 1")).rows[0].ends_run;
  const chu = luot(Date.now() - PHUT, CS.shortForms[1]);
  const log = ghi(chu);
  await napDongBo(client, log);
  await client.query("UPDATE job_step_runs SET ends_run = true WHERE step_no = 4");
  await napDongBo(client, log);
  assert.equal(await o(), false, "nhật ký không có dấu thì ô mã cũ bật phải tắt");
  await client.query("UPDATE job_step_runs SET ends_run = true WHERE step_no = 4");
  writeFileSync(log, "");
  await napDongBo(client, log);
  assert.equal(await o(), true, "dòng đã rời nhật ký");
  await client.query("UPDATE job_step_runs SET ends_run = NULL WHERE step_no = 4");
  writeFileSync(log, chu + "bước đo: job giờ chạy lúc x, bỏ trong lượt này\n");
  await napDongBo(client, log);
  assert.equal(await o(), null, "ô trống của dòng thời 178");
});

// ---- AC-3 ----

const T = () => Date.now() - 100 * PHUT;
/** Bốn chuỗi của ca chính: [tên, mỗi phần tử là một lượt dựng, mong đợi]. */
const CHUOI = () => {
  const t = T();
  const coX = [X, ...CS.steps];
  return [
    ["hỏng rồi chạy tiếp", [luot(t, CS.steps), luot(t + 15 * PHUT, coX, { hong: X }), luot(t + 30 * PHUT, coX)], ["ok", "failed", "ok"]],
    ["hai lần hỏng dừng", [luot(t, CS.steps), luot(t + 15 * PHUT, [X], { hong: X }), luot(t + 30 * PHUT, [X], { hong: X }), luot(t + 90 * PHUT, coX)],
      ["ok", "failed", "failed", "ok"]],
    ["hỏng dừng rồi gỡ bước", [luot(t, CS.steps), luot(t + 15 * PHUT, [X], { hong: X }), luot(t + 30 * PHUT, CS.steps)], ["ok", "failed", "ok"]],
  ];
};
async function kiemChuoi(so, tep = NAP, { tungDong = false } = {}) {
  const [ten, chu, mong] = CHUOI()[so];
  const { client, url } = await schemaRieng(`la${so}`);
  const may = dungMay({ "cloud-sync": tungDong ? "" : chu.join("") });
  const ma = [];
  for (const d of tungDong ? chu.join("").trimEnd().split("\n") : [""]) {
    if (d) appendFileSync(may.log["cloud-sync"], `${d}\n`);
    const kq = await chay(tep, may.args, url);
    ma.push(kq.ma);
    assert.ok([0, 3].includes(kq.ma), kq.ra);
    assert.equal(kq.ma === 3, d === "" || d.includes(X), `bộ nạp phải báo bước lạ bằng mã 3: ${kq.ra}`);
  }
  assert.ok(ma.includes(3));
  const ra = await cacLuot(client);
  assert.notEqual(ra[0].status, "failed", `BT33 lượt trước bị hỏng oan: ${ten}`);
  assert.deepEqual(ra.map((r) => r.status), mong, ten);
  for (const r of ra.filter((x) => x.status === "failed")) assert.deepEqual([r.failed_step, r.failed_exit_code], [X, 7], ten);
}

test("BT33-AC-3 bước lạ đứng đầu lượt sau và hỏng: lượt sau failed nêu đúng bước ấy, lượt trước giữ ok; nạp gộp và nạp từng dòng như nhau", async () => {
  await Promise.all(CHUOI().flatMap((_, i) => [kiemChuoi(i), kiemChuoi(i, NAP, { tungDong: true })]));
});

test("BT33-AC-3 lượt bốn bước có dấu tới muộn rồi bước lạ đứng đầu lượt kế: ok và một lượt riêng", async () => {
  const { client } = await schemaRieng("lamuon");
  const chu = sinhLogDongBo("khoa-do", { lui: 20 * PHUT });
  const cat = chu.search(DAU);
  const log = ghi(chu.slice(0, cat));
  await napDongBo(client, log);
  appendFileSync(log, chu.slice(cat) + luot(Date.now() - 5 * PHUT, [X], { hong: X }));
  assert.equal((await napDongBo(client, log)).ma, 3);
  assert.deepEqual((await cacLuot(client)).map((r) => [r.status, r.failed_step]), [["ok", null], ["failed", X]]);
});

test("BT33-AC-3 chiều đỏ: luật gom của commit gốc; theo bên gần giờ hơn; bỏ vế đã kết; so dạng tính cả bước lạ", async () => {
  await phaiDo(kiemChuoi(0, napPha({ "nap.mjs": ['import { coDauKet, ganLuot, hetDay } from "./gom.mjs";',
    'import { ganLuot } from "./gom.mjs";\nconst coDauKet = () => false, hetDay = () => true;'] }, ["gom.mjs"])), "BT33 lượt trước bị hỏng oan");
  // Bước lạ về bên nào gần giờ hơn, không xét lượt trước đã kết.
  await phaiDo(kiemChuoi(1, napPha({ "gom.mjs": ["    if (nghi > NGHI_CUNG_LUOT_MS) return luot.ket || sauQuayDau;\n", ""] })), "BT33 lượt trước bị hỏng oan");
  // Nạp từng dòng thì chưa thấy bước đứng sau: chỉ còn vế «đã kết» giữ lượt trước.
  await phaiDo(kiemChuoi(1, napPha({ "gom.mjs": ["return luot.ket || sauQuayDau;", "return sauQuayDau;"] }), { tungDong: true }), "BT33 lượt trước bị hỏng oan");
  // Lượt thứ hai có bước lạ: dạng tính cả bước lạ thì nó không bao giờ «đã kết», bước lạ của lượt thứ ba rơi vào nó.
  const t = T();
  const chu = luot(t, CS.steps) + luot(t + 15 * PHUT, [X, ...CS.steps]) + luot(t + 30 * PHUT, [X], { hong: X });
  const chay3 = async (tep) => {
    const { client } = await schemaRieng("dangla");
    await napDongBo(client, ghi(chu), (await import(pathToFileURL(tep))).napJob);
    assert.deepEqual(await tt(client), ["ok", "ok", "failed"], "lượt thứ ba");
  };
  await chay3(NAP);
  await phaiDo(chay3(napPha({ "gom.mjs": ["if (so[i] !== null) luot.day.push(r.step);", "luot.day.push(r.step);"] })), "lượt thứ ba");
});

// ---- AC-5 ----

const viewDef = async ({ client, schema }) => (await client.query("SELECT pg_get_viewdef($1::regclass) AS d", [`${schema}.job_runs`])).rows[0].d;
const cot = async ({ client, schema }) => (await client.query(`SELECT table_name, ordinal_position, column_name, data_type, is_nullable FROM information_schema.columns
  WHERE table_schema = $1 ORDER BY 1, 2`, [schema])).rows;
const rang = async ({ client, schema }) => (await client.query("SELECT conrelid::regclass::text AS b, conname, pg_get_constraintdef(oid) AS d FROM pg_constraint WHERE connamespace = $1::regnamespace ORDER BY 1, 2", [schema])).rows;
const dongHaiBang = async ({ client }) => (await client.query("SELECT (SELECT string_agg(t::text, E'\\n' ORDER BY id) FROM job_step_runs t) AS a, (SELECT string_agg(t::text, E'\\n' ORDER BY id) FROM job_step_rejects t) AS b")).rows[0];

async function kiemMigration(ten, sql) {
  const s = await schemaRieng(ten, SQL_182());
  const nay = Date.now();
  await napDongBo(s.client, ghi(luot(nay - 60 * PHUT, CS.steps) + luot(nay - 30 * PHUT, CS.steps.slice(0, 2)) + "JOB STEP [cloud-sync] bước cụt\n" + luot(nay - PHUT, ["sync-cloud"])));
  const truoc = { view: await viewDef(s), cot: await cot(s), rang: await rang(s), dong: await dongHaiBang(s) };
  assert.ok(truoc.dong.a && truoc.dong.b, "sổ mẫu phải có dòng ở cả hai bảng");
  for (const lan of [1, 2]) {
    await s.client.query(sql);
    assert.deepEqual(await cot(s), truoc.cot, "BT33 view đổi cột");
    assert.deepEqual([await rang(s), await dongHaiBang(s)], [truoc.rang, truoc.dong], `áp lần ${lan}`);
  }
  assert.notEqual(await viewDef(s), truoc.view);
  await s.client.query(sqlLui());
  assert.equal(await viewDef(s), truoc.view, "lùi phải trả đúng view của 182");
  assert.deepEqual([await cot(s), await rang(s), await dongHaiBang(s)], [truoc.cot, truoc.rang, truoc.dong]);
}

test("BT33-AC-5 migration 186 chỉ đổi định nghĩa view, áp hai lần như một, lùi trả đúng view 182; chiều đỏ: view thêm một cột", async () => {
  await kiemMigration("migration", sql186());
  await phaiDo(kiemMigration("migrationdo", pha(sql186(), "last_step, schedule\n  FROM xep", "last_step, schedule, ends_run\n  FROM xep")), "BT33 view đổi cột");
});

test("BT33-AC-5 bộ nạp mới chạy trên view 182: thoát 0, --kiem 0, mọi lượt của lịch cũ cùng trạng thái với bộ nạp cũ", async () => {
  const chu = luot(Date.now() - 60 * PHUT, CS.steps) + luot(Date.now() - 30 * PHUT, CS.steps.slice(0, 5)) + sinhLogDongBo("mot-buoc");
  const kq = [];
  for (const tep of [napGoc(), NAP]) {
    const { client, url } = await schemaRieng("viewcu", SQL_182());
    // Bộ nạp của commit gốc chưa biết bước đẩy riêng (PL22): lịch S03 đêm lấy chuỗi trước bước ấy, chuỗi cả hai bộ nạp coi là xong. Lịch 15 phút
    // không còn chuỗi nào như vậy nên lấy lượt mới xong hai bước, cả hai bộ nạp coi là đang chạy.
    const chuoiChung = { "s03-nap-15phut": (m) => m.steps.slice(0, 2), "s03-nap-dem": (m) => m.oldSteps };
    const may = dungMay({ "cloud-sync": chu }, (m) => (m.steps.includes("day-rieng") ? chuoiChung[m.schedule](m) : m.steps));
    const nap = await chay(tep, may.args, url);
    const kiem = await chay(tep, [...may.args, "--kiem"], url);
    assert.deepEqual([nap.ma, kiem.ma], [0, 0], nap.ra + kiem.ra);
    kq.push((await client.query("SELECT schedule, status, steps_seen, count(*)::int AS n FROM job_runs GROUP BY 1, 2, 3 ORDER BY 1, 2, 3")).rows);
  }
  // Bộ nạp cũ không biết lịch khai sau commit gốc: phần chung phải y hệt, phần thêm phải đúng là các lịch ấy và lành.
  const cu = new Set(kq[0].map((r) => r.schedule)), them = kq[1].filter((r) => !cu.has(r.schedule));
  assert.deepEqual(kq[1].filter((r) => cu.has(r.schedule)), kq[0]);
  assert.deepEqual(them.map((r) => [r.schedule, r.status]), [...new Set(MUC_THAT.map((m) => m.schedule))].filter((l) => !cu.has(l)).sort().map((l) => [l, "ok"]));
  assert.ok(kq[1].some((r) => r.schedule === "cloud-sync" && r.status === "open"));
});

/** Sổ do bộ nạp cũ ghi khi Đồng bộ máy chủ đang ở bước bốn, rồi áp vòng này. `napTruoc`: có nạp một lần giữa kéo mã và áp view không. */
async function kiemThuTuAp(ten, { napTruoc }) {
  const { client } = await schemaRieng(ten, SQL_182());
  const luc = Date.now() - PHUT;
  const log = ghi(luot(luc, CS.shortForms[1]));
  await napDongBo(client, log, (await import(pathToFileURL(napGoc()))).napJob);
  assert.equal((await client.query("SELECT ends_run FROM job_step_runs WHERE step_no = 4")).rows[0].ends_run, true, "bộ nạp cũ bật ô ở bước bốn");
  if (napTruoc) await napDongBo(client, log);
  await client.query(sql186());
  assert.notDeepEqual(await tt(client), ["ok"], "BT33 đang chạy mà ok");
  assert.deepEqual(await tt(client), ["open"]);
  await giaDi(client, BA_GIO);
  assert.deepEqual(await tt(client), ["incomplete"]);
  await giaDi(client, -BA_GIO);
  appendFileSync(log, luot(luc + 4000, CS.steps.slice(4)));
  assert.equal((await napDongBo(client, log)).them, 7);
  assert.deepEqual(await tt(client), ["ok"]);
  assert.equal(await demDong(client), 11);
}

test("BT33-AC-5 lượt đang ở bước bốn do bộ nạp cũ ghi: nạp bằng bản mới rồi mới áp view thì vẫn open; chiều đỏ: bỏ lần nạp ấy", async () => {
  await kiemThuTuAp("thutu", { napTruoc: true });
  await phaiDo(kiemThuTuAp("thutudo", { napTruoc: false }), "BT33 đang chạy mà ok");
});
