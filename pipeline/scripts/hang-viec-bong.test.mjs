// hang-viec-bong.test.mjs — BT7 hang-viec-chay-bong-s06: ca có DB. Mỗi ca một schema riêng, search_path CHỈ có schema ấy, nên không đụng bảng thật.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { afterEach, test } from "node:test";
import { fileURLToPath } from "node:url";

import pg from "pg";

import { chotDbThu } from "../lib/db-thu-chot.mjs";
import { CHUOI } from "../hang-viec/chuoi.mjs";
import { doiChieu, ganChan, tachDoan } from "../hang-viec/doi-chieu.mjs";
import { CLOUD_ALLOW, FILL } from "../sync-cloud.mjs";
import { BC, BO_THU, BUOC_NAP, CHU, DS, GAN, LOAI, MOC, NAM, NHIP, NGAY7, O_BAO, O_SO, PHUT, T0, TEP_GOI, chuLuot, dungQuang, ghiLuot, ghiSnap, idCua, lap, luc, soTu } from "./hang-viec-bong-mau.mjs";
import { JOB_STEP_SH } from "./so-luot-chay-log-that.mjs";
import { MUC_THAT, chuPlist } from "./so-luot-chay-tep-boc.mjs";

const DB_URL = chotDbThu({ ten: "hang-viec-bong.test", khiThieu: "bo-qua" });
const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const doc = (tep) => readFileSync(path.join(GOC, tep), "utf8");
const sql178 = () => doc("db/migrations/178_so_luot_chay.sql");
const sql182 = () => doc("db/migrations/182_so_luot_chay_theo_lich.sql");
const sql185 = () => doc("db/migrations/185_hang_viec.sql");
const sqlLui = () => doc("db/migrations/lui/lui-185.sql");

let stt = 0;
const donDep = [];
// Dọn sau từng ca: giữ kết nối của mọi ca tới cuối thì vượt trần 100 kết nối của Postgres.
afterEach(async () => {
  for (const f of donDep.splice(0)) await f();
});
async function schemaRieng(ten, sql = [sql178(), sql182(), sql185()]) {
  const schema = `hvb_${ten}_${process.pid}_${++stt}`;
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
function pha(chu, tu, thanh) {
  assert.equal(chu.split(tu).length, 2, `bản phá: không thấy đúng một chỗ «${tu}»`);
  return chu.replace(tu, () => thanh);
}

// ---- Máy giả: sổ nguồn, thư mục snapshot, log, và lệnh bóng gọi như tiến trình thật ----

function thuMucTam() {
  const d = mkdtempSync(path.join(os.tmpdir(), "hvb-"));
  donDep.push(async () => rmSync(d, { recursive: true, force: true }));
  return d;
}
/** Hai bảng sổ nguồn, đủ cột mà bộ thu, tệp bọc và bóng đọc. `vtat` đã tắt từ trước. */
const sqlNguon = (ds) => `CREATE TABLE source_registry (code text PRIMARY KEY, status text NOT NULL);
  CREATE TABLE source_groups (id serial PRIMARY KEY, source_code text NOT NULL, group_key text NOT NULL, params jsonb NOT NULL, status text NOT NULL);
  INSERT INTO source_registry VALUES ('S06', 'active');
  INSERT INTO source_groups (source_code, group_key, params, status) VALUES ('S06', 'vtat', '{"region_v2": 99}', 'paused'),
    ${ds.map((v, i) => `('S06', '${v}', '{"region_v2": ${100 + i}, "cityCode": "X${i}"}', 'active')`).join(", ")};`;
const BONG = path.join(GOC, "pipeline/hang-viec/bong.mjs");
function chayLenh(lenh, args, env) {
  return new Promise((xong) => {
    const p = spawn(lenh, args, { env: { PATH: process.env.PATH, HOME: process.env.HOME, ...env } });
    let ra = "";
    for (const luong of [p.stdout, p.stderr]) luong.on("data", (b) => (ra += b));
    p.on("close", (ma) => xong({ ma, ra }));
  });
}
const chay = (tep, args, url, env = {}) => chayLenh(process.execPath, [tep, ...args], { DATABASE_URL: url, ...env });
/** Một máy: schema có 185 và sổ nguồn, thư mục snapshot trống, log trống. `nhip(phút)` gọi bóng thật với đồng hồ đặt sẵn, phải thoát 0. */
async function dungMay(ten, { ds = DS, tep = BONG } = {}) {
  const s = await schemaRieng(ten, [sql178(), sql182(), sql185(), sqlNguon(ds)]);
  const d = thuMucTam();
  const [snap, log] = [path.join(d, "snap"), path.join(d, "lenh-cu.log")];
  mkdirSync(snap);
  writeFileSync(log, "");
  const goi = (gio, ...args) => chay(tep, ["--snap", snap, "--log", log, "--luc", gio.toISOString(), ...args], s.url);
  const nhip = async (phut, ...args) => {
    const kq = await goi(phut instanceof Date ? phut : luc(phut), ...args);
    assert.equal(kq.ma, 0, kq.ra);
    assert.ok(!kq.ra.includes(LOAI) && !BC.some((b) => kq.ra.includes(b)), `in tên mang tên nguồn: ${ten}`);
    return kq.ra;
  };
  const dot = async () => (await s.client.query(`SELECT b.*, COALESCE((SELECT array_agg(COALESCE(split_part(i.snapshot_id, '__', 1), i.step) ORDER BY i.step_no) FROM work_items i WHERE i.batch_id = b.id), '{}') AS buoc
    FROM work_batches b WHERE decision <> 'marker' ORDER BY id`)).rows;
  return { ...s, snap, log, goi, nhip, dot };
}
/** Bản sao mã của bóng để phá: `doi` = { <tệp trong hang-viec>: [từ, thành] }; trả đường bong.mjs. */
function bongPha(doi) {
  const d = thuMucTam();
  for (const t of ["hang-viec", "so-luot-chay", "lib"]) cpSync(path.join(GOC, "pipeline", t), path.join(d, t), { recursive: true });
  symlinkSync(path.join(GOC, "pipeline/node_modules"), path.join(d, "node_modules"));
  for (const [ten, [tu, thanh]] of Object.entries(doi)) {
    const f = path.join(d, "hang-viec", ten);
    writeFileSync(f, pha(readFileSync(f, "utf8"), tu, thanh));
  }
  return path.join(d, "hang-viec/bong.mjs");
}
/** Chạy `viec` trên từng phần tử, mỗi lúc tối đa `rong` cái; ném lỗi đầu tiên sau khi mọi cái đã xong, để không còn việc chạy lẫn sang ca sau. */
async function songSong(ds, viec, rong = 6) {
  const [hang, loi] = [[...ds], []];
  await Promise.all(Array.from({ length: rong }, async () => {
    while (hang.length > 0) await viec(hang.shift()).catch((e) => loi.push(e));
  }));
  if (loi.length > 0) throw loi[0];
}

// ---- AC-1: quyết khi đủ vùng ----

const DS1 = ["nam", "bac", "tay", "dong", "giua", "rong"]; // không theo chữ cái; «rong» luôn rỗng
const NAM1 = DS1.slice(0, 5).map((v, i) => [v, 9 * (i + 1)]);
const homQua = (vung) => vung.map(([v, x]) => [v, x - 1440]);
async function kiemQuyetDuVung(tep) {
  const m = await dungMay("duvung", { ds: DS1, tep });
  ghiLuot(m.snap, homQua(NAM1), { bat: -1440 });
  assert.match(await m.nhip(MOC), /đặt mốc đo/);
  for (const [i, [v, xong]] of NAM1.entries()) {
    ghiSnap(m.snap, v, { xong, chu: CHU(DS1.slice(0, i + 1)) });
    await m.nhip(xong + 4);
    assert.equal((await m.dot()).length, 0, `quyết sớm: sau vùng ${i + 1}`);
  }
  assert.match(await m.nhip(45 + 6), /quyết 1, còn chờ vùng 0/, "chờ thừa: vùng luôn rỗng");
  const truoc = await m.dot();
  assert.equal(truoc.length, 1, "chờ thừa: vùng luôn rỗng");
  assert.deepEqual(truoc[0].buoc, [...NAM1.map(([v]) => v), ...BC], "sai thứ tự");
  assert.deepEqual([truoc[0].decision, truoc[0].missing_regions, truoc[0].regions, truoc[0].batch_key], ["run", [], DS1, luc(0).toISOString()]);
  assert.deepEqual([truoc[0].eligible_at, truoc[0].decided_at], [luc(50), luc(51)]);
  await m.nhip(66);
  assert.deepEqual(await m.dot(), truoc, "chạy lại nhịp thêm dòng");
}
test("HVB-AC-1 vùng xong lần lượt: chưa đủ vùng thì không ghi gì, đủ thì một quyết định mười bước đúng thứ tự, gọi lại thêm 0", () => kiemQuyetDuVung());

test("HVB-AC-1 chiều đỏ: quyết ngay khi thấy snapshot đầu, đợi vùng cuối luôn rỗng, xếp vùng theo chữ cái", async () => {
  const CHO = "const cho = sau.length === 0 ? 0 : sau.some((v) => thuong.has(v)) ? CHO_VUNG_THIEU : CHO_VUNG_RONG;";
  await songSong([
    [[CHO, "const cho = 0;"], /quyết sớm/],
    [[CHO, "const cho = sau.length === 0 ? 0 : 1e6 * PHUT;"], /chờ thừa/],
    [["const nap = dsVung.flatMap(", "const nap = [...dsVung].sort().flatMap("], /sai thứ tự/],
  ], ([doi, loi]) => assert.rejects(kiemQuyetDuVung(bongPha({ "quyet.mjs": doi })), loi));
});

test("HVB-AC-1 hai đợt cùng chờ ra hai quyết định theo giờ thu; bốn nhịp gọi cùng lúc vẫn một quyết định mỗi đợt", async () => {
  const m = await dungMay("haidot");
  ghiLuot(m.snap, homQua(NAM), { bat: -1440 });
  await m.nhip(MOC);
  ghiLuot(m.snap, NAM.map(([v, x]) => [v, x + 50]), { bat: 50 });
  ghiLuot(m.snap, NAM.slice(0, 4), { bat: 0 }); // thiếu vùng năm: chờ tới phút 96
  await m.nhip(94);
  assert.equal((await m.dot()).length, 0);
  const ra = await Promise.all([1, 2, 3, 4].map(() => m.nhip(101)));
  assert.ok(ra.some((x) => x.includes("quyết 2")), ra.join("\n"));
  assert.deepEqual((await m.dot()).map((d) => [d.started_at, d.decision, d.missing_regions]), [[luc(0), "run", ["v5"]], [luc(50), "run", []]]);
});

test("HVB-AC-1 bóng nghỉ ba ngày: một nhịp quyết bù đủ đợt, đúng thứ tự, dưới 5 giây trên hơn 1.000 snapshot", async () => {
  const m = await dungMay("bu");
  await m.nhip(MOC);
  for (let i = 0; i < 1000; i += 1) ghiSnap(m.snap, "v3", { bat: -60 - 5 * i, xong: -58 - 5 * i });
  for (const i of [5, 0, 3, 1, 4, 2]) ghiLuot(m.snap, NAM.map(([v, x]) => [v, x + i * NHIP]), { bat: i * NHIP });
  const t = performance.now();
  const ra = await m.nhip(5 * NHIP + 60);
  const giay = (performance.now() - t) / 1000;
  assert.ok(giay < 5, `nhịp bù mất ${giay.toFixed(1)} giây`);
  assert.match(ra, /quyết 6,/);
  assert.deepEqual((await m.dot()).map((d) => d.started_at), [0, 1, 2, 3, 4, 5].map((i) => luc(i * NHIP)));
  assert.equal((await m.client.query("SELECT count(*)::int AS n FROM work_batches WHERE decision = 'skip'")).rows[0].n, 0, "đợt trước mốc thành dòng");
});

// ---- AC-2 qua DB: đợt bỏ qua có dòng và lý do ----

test("HVB-AC-2 đợt thử và manifest hỏng ghi một dòng bỏ qua kèm lý do, không bước nào; --thu không ghi gì", async () => {
  const m = await dungMay("boqua");
  ghiLuot(m.snap, homQua(NAM), { bat: -1440 });
  assert.match(await m.nhip(MOC, "--thu"), /chạy thử, không ghi — đợt gần nhất .* dự kiến: chạy: nạp v1, v2, v3, v4, v5 rồi 5 bước chế biến/);
  assert.equal((await m.client.query("SELECT count(*)::int AS n FROM work_batches")).rows[0].n, 0, "--thu có ghi");
  await m.nhip(MOC);
  ghiSnap(m.snap, "v3", { xong: 9 });
  const hong = ghiSnap(m.snap, "v1", { xong: 12, tho: "{" });
  assert.match(await m.nhip(30, "--thu"), /chạy thử, không ghi — .*quyết 2/);
  assert.equal((await m.dot()).length, 0, "--thu có ghi");
  await m.nhip(30);
  assert.deepEqual((await m.dot()).map((d) => [d.decision, d.reason, d.buoc]), [["skip", "khong-phai-luot-hang-ngay", []], ["skip", "manifest-hong", []]]);
  assert.equal((await m.dot())[1].batch_key, hong);
  await m.nhip(45);
  assert.equal((await m.dot()).length, 2);
});

// ---- AC-3: bộ thu thật, mạng giả có lỗi ----

const CHU_THU = readFileSync(path.join(GOC, BO_THU), "utf8");
const bien = (duoi) => new RegExp(`process\\.env\\.(\\w+_${duoi})\\b`).exec(CHU_THU)[1];
// Bộ thu chờ vài giây giữa hai lần thử lại: rút ngắn đồng hồ chờ của tiến trình, không sửa bộ thu.
const NHANH = "data:text/javascript,const s=globalThis.setTimeout;globalThis.setTimeout=(f,t,...a)=>s(f,t/100,...a)";
const phutNay = () => (Date.now() - T0) / PHUT;
/** Chạy bộ thu thật vào thư mục snapshot và log của máy. `loi(vùng, lần gọi thứ mấy của vùng)` trả mã HTTP khác 200 để cấy lỗi. */
async function thuThat(m, ds, { loi = () => 200, tin = 3 } = {}) {
  const dem = new Map();
  const may = http.createServer((q, r) => {
    const u = new URL(q.url, "http://x");
    const i = Number(u.searchParams.get("region_v2")) - 100;
    dem.set(i, (dem.get(i) ?? 0) + 1);
    const ma = loi(ds[i], dem.get(i));
    const muc = `${i}${u.searchParams.get("cg")}${u.searchParams.get("st") === "s" ? 1 : 2}`;
    const ads = u.searchParams.get("page") === "1" ? Array.from({ length: tin }, (_, k) => ({ list_id: Number(`${muc}${1000 + k}`), region_v2: 100 + i, subject: `tin ${k}`, price: 1e9 + k, size: 50 })) : [];
    r.writeHead(ma, { "content-type": "application/json" });
    r.end(JSON.stringify({ ads }));
  });
  await new Promise((xong) => may.listen(0, "127.0.0.1", xong));
  const kq = await chayLenh(process.execPath, ["--import", NHANH, path.join(GOC, BO_THU)], {
    DATABASE_URL: m.url, [bien("SNAP_ROOT")]: m.snap, [bien("API")]: `http://127.0.0.1:${may.address().port}/`, [bien("JITTER")]: "0",
  });
  await new Promise((xong) => may.close(xong));
  appendFileSync(m.log, kq.ra);
  const xong = readdirSync(m.snap).flatMap((v) => readdirSync(path.join(m.snap, v)).map((id) => path.join(m.snap, v, id, "manifest.json")))
    .map((f) => new Date(JSON.parse(readFileSync(f, "utf8")).finishedAt));
  return { ma: kq.ma, ra: kq.ra, cuoi: new Date(Math.max(...xong)) };
}
const sau = (d, phut) => new Date(d.getTime() + phut * PHUT);
const DS3 = ["bon", "ba", "hai", "mot"];
/** Máy có đủ bốn vùng hôm qua và đã đặt mốc trước lúc thu. */
async function mayThu(ten, tep) {
  const m = await dungMay(ten, { ds: DS3, tep });
  const p = phutNay();
  ghiLuot(m.snap, DS3.map((v, i) => [v, p - 1440 + i]), { bat: p - 1441 });
  await m.nhip(p - 1);
  return m;
}
async function kiemThieuGiua(tep) {
  const m = await mayThu("thieugiua", tep);
  const { ma, cuoi } = await thuThat(m, DS3, { loi: (v) => (v === "ba" ? 500 : 200) });
  assert.equal(ma, 4, "vùng lỗi thì bộ thu thoát 4 (ZC43)");
  await m.nhip(sau(cuoi, 0.01));
  const [d, thua] = await m.dot();
  assert.ok(d && !thua, "đợt chưa được quyết");
  assert.equal(d.decision, "run", "đợt bị bỏ qua");
  assert.deepEqual([d.missing_regions, d.buoc], [["ba"], ["bon", "hai", "mot", ...BC]]);
}
async function kiemThieuCuoi(tep) {
  const m = await mayThu("thieucuoi", tep);
  const { ma, cuoi } = await thuThat(m, DS3, { loi: (v) => (v === "mot" ? 500 : 200) });
  assert.equal(ma, 4, "vùng lỗi thì bộ thu thoát 4 (ZC43)");
  await m.nhip(sau(cuoi, 59));
  assert.equal((await m.dot()).length, 0, "quyết sớm");
  await m.nhip(sau(cuoi, 61));
  const [d] = await m.dot();
  assert.ok(d, "đợt treo");
  assert.deepEqual([d.decision, d.missing_regions, d.buoc], ["run", ["mot"], ["bon", "ba", "hai", ...BC]]);
}
test("HVB-AC-3 bộ thu thật, vùng lỗi 500: thiếu vùng giữa thì quyết ngay khi vùng cuối xong, thiếu vùng cuối thì 59 phút chờ, 61 phút chạy", () => Promise.all([kiemThieuGiua(), kiemThieuCuoi()]));

test("HVB-AC-3 bộ thu thật bị chặn 429 giữa lượt, và vùng tắt giữa lượt thu", async () => {
  const chan = async () => {
    const m = await mayThu("chan429");
    const { ma, cuoi } = await thuThat(m, DS3, { loi: (v, lan) => (v === "hai" && lan > 4 ? 429 : 200) });
    assert.equal(ma, 3, "bộ thu phải dừng cả lượt");
    await m.nhip(sau(cuoi, 59));
    assert.equal((await m.dot()).length, 0);
    await m.nhip(sau(cuoi, 61));
    const [d] = await m.dot();
    assert.deepEqual([d.decision, d.missing_regions, d.buoc], ["run", ["mot"], ["bon", "ba", "hai", ...BC]]);
  };
  const tat = async () => {
    const m = await mayThu("vungtat");
    const { cuoi } = await thuThat(m, DS3);
    await m.client.query("UPDATE source_groups SET status = 'paused' WHERE group_key = 'ba'");
    await m.nhip(sau(cuoi, 0.01));
    const [d] = await m.dot();
    assert.deepEqual([d.decision, d.missing_regions, d.regions, d.buoc], ["run", [], ["bon", "hai", "mot"], ["bon", "hai", "mot", ...BC]]);
  };
  const chanDau = async () => {
    const m = await mayThu("chandau");
    const { ma, cuoi } = await thuThat(m, DS3, { loi: (v, lan) => (lan > 4 ? 429 : 200) }); // hai mục xong, chặn ở trang đầu của mục ba
    assert.equal(ma, 3, "bộ thu phải dừng cả lượt");
    await m.nhip(sau(cuoi, 61));
    const [d] = await m.dot();
    assert.deepEqual([d.decision, d.buoc], ["run", ["bon", ...BC]]);
    await m.nhip(sau(cuoi, 182));
    assert.equal((await m.dot())[0].mismatch_reason, "nap-hong", "bị chặn ở vùng đầu phải là nạp hỏng");
  };
  await Promise.all([chan(), tat(), chanDau()]);
});

test("HVB-AC-3 vùng đầu tắt khi mới thu xong nó, cả nguồn tạm dừng đúng lúc có nhịp: đợt vẫn được quyết chạy khi thu xong", async () => {
  const thu = async (tat, bat, buoc) => {
    const m = await dungMay("tatsom");
    ghiLuot(m.snap, homQua(NAM), { bat: -1440 });
    await m.nhip(MOC);
    ghiLuot(m.snap, NAM.slice(0, 1));
    await m.client.query(tat);
    await m.nhip(15);
    assert.equal((await m.dot()).length, 0, "bỏ qua cả đợt giữa lượt thu");
    if (bat) await m.client.query(bat);
    for (const [i, [v, xong]] of NAM.slice(1).entries()) ghiSnap(m.snap, v, { xong, chu: CHU(DS.slice(0, i + 2)) });
    await m.nhip(51);
    const [d] = await m.dot();
    assert.deepEqual([d.decision, d.missing_regions, d.buoc], ["run", [], [...buoc, ...BC]]);
  };
  await thu("UPDATE source_groups SET status = 'paused' WHERE group_key = 'v1'", null, ["v2", "v3", "v4", "v5"]);
  await thu("UPDATE source_registry SET status = 'paused'", "UPDATE source_registry SET status = 'active'", ["v1", "v2", "v3", "v4", "v5"]);
});

test("HVB-AC-2 nghỉ thu lâu rồi thu thử cùng một vùng hai lần: cả hai đều bỏ qua, ở cùng nhịp hay khác nhịp", async () => {
  for (const nhip of [[400], [70, 400]]) {
    const m = await dungMay("thuthu");
    await m.nhip(MOC);
    ghiSnap(m.snap, "v3", { xong: 9 });
    for (const p of nhip.slice(0, -1)) await m.nhip(p);
    ghiSnap(m.snap, "v3", { bat: 200, xong: 209 });
    await m.nhip(nhip.at(-1));
    assert.deepEqual((await m.dot()).map((d) => d.decision), ["skip", "skip"], "đợt thử thành chạy");
  }
});

test("HVB-AC-2 nghỉ thu lâu rồi lọc hai vùng hai lần: cả hai đều bỏ qua", async () => {
  const m = await dungMay("loc");
  await m.nhip(MOC);
  for (const bat of [0, 200]) ghiLuot(m.snap, [["v2", bat + 9], ["v4", bat + 18]], { bat });
  await m.nhip(400);
  assert.deepEqual((await m.dot()).map((d) => d.decision), ["skip", "skip"], "đợt lọc vùng thành chạy");
});

test("HVB-AC-3 chiều đỏ: bỏ trần 60 phút, chỉ đọc vùng của snapshot", () => Promise.all([
  assert.rejects(kiemThieuCuoi(bongPha({ "quyet.mjs": ["const CHO_VUNG_THIEU = 60 * PHUT;", "const CHO_VUNG_THIEU = 1e6 * PHUT;"] })), /đợt treo/),
  assert.rejects(kiemThieuGiua(bongPha({ "quyet.mjs": ["[...d.ghiChu, cuoi.vung]", "d.snap.map((s) => s.vung)"] })), /đợt bị bỏ qua/),
]));

// ---- AC-5: đối chiếu, log do job_step thật in, sổ do bộ nạp thật ghi ----

/** Nối chữ vào log; dòng bước do chính job_step in. `hong`: dòng bước thứ hai in hỏng khuôn. */
async function inLog(m, chu, { hong = false } = {}) {
  let n = 0;
  const lenh = chu.split(/(?<=\n)/).map((d) => {
    const b = /^JOB STEP \[([^\]]+)\] bước (\S+) mã (\d+)/.exec(d);
    if (!b) return `printf '%s' '${d}'`;
    n += 1;
    if (hong && n === 2) return `echo 'JOB STEP [${b[1]}] bước ${b[2]} mã'`;
    const gon = d.endsWith("\n") ? "" : " | tr -d '\\n'";
    // Dòng do job_step in; chỉ giờ kết bước là đặt lại cho đúng giờ của ca, vì đồng hồ của ca không phải đồng hồ máy.
    return `{ job_step ${b[1]} ${b[2]} sh -c 'exit ${b[3]}' 2>&1 | grep '^JOB STEP' | sed 's/ luc [^ ]*/ luc ${/ luc (\S+)/.exec(d)[1]}/'; }${gon}`;
  });
  const kq = await chayLenh("bash", ["-c", `. "$1"\nexec >>"$2" 2>&1\n${lenh.join("\n")}\nexit 0`, "in-log", JOB_STEP_SH, m.log], {});
  assert.equal(kq.ma, 0, kq.ra);
}
const NAP_SO = path.join(GOC, "pipeline/so-luot-chay/nap.mjs");
const napSo = (m) => chay(NAP_SO, ["--log", m.log], m.url);
const ketQua = async (m, khoa = luc(0)) => {
  const d = (await m.dot()).find((x) => +x.started_at === +khoa);
  assert.ok(d, "đợt chưa có quyết định");
  if (d.result === null) return null;
  assert.ok(d.trace && d.compared_at, "kết quả nào cũng có dấu vết");
  return d.result === "match" ? "match" : d.mismatch_reason;
};
async function motO([ca, chu, { cu = [], now = 100, db, dot, thu = NAM }, dung], tep) {
  const m = await dungMay("o", { tep });
  ghiLuot(m.snap, homQua(NAM), { bat: -1440 });
  for (const id of cu) ghiSnap(m.snap, id.split("__")[0], { bat: -701, xong: -700 });
  await m.nhip(MOC);
  if (dot && dot.snap[0].soMuc === 0) ghiSnap(m.snap, "v1", { xong: 9, chu: [] });
  else ghiLuot(m.snap, thu, { bat: 0 });
  await inLog(m, chu, { hong: db === "hong" });
  if (db !== "chua-nap") assert.equal((await napSo(m)).ma, db === "hong" ? 3 : 0, ca);
  // Có bản cũ của vùng sáu thì nó là vùng thường có dữ liệu: bóng chờ đủ 60 phút.
  const quyetLuc = cu.length > 0 ? 106 : thu === NAM ? 51 : thu.at(-1)[1] + 61;
  await m.nhip(quyetLuc);
  assert.equal(await ketQua(m), null, `so quyết định trong chính nhịp của nó: ${ca}`);
  for (const s of dot?.snap.filter((x) => !NAM.some(([v]) => v === x.vung)) ?? []) ghiSnap(m.snap, s.vung, { bat: 0, xong: (s.finishedAt - T0) / PHUT, chu: CHU(DS) });
  await m.nhip(Math.max(now, quyetLuc + 1));
  const kq = await ketQua(m);
  if (dung === null) assert.equal(kq, null, `kết luận sớm: ${ca}`);
  else assert.equal(kq, dung, ca);
}
const O_DB = O_SO.filter(([, , { db }]) => db !== "bo");
test("HVB-AC-5 mỗi cách lệnh cũ kết thúc cho đúng một kết quả, qua job_step, bộ nạp sổ và bóng thật", async () => {
  let n = 0;
  await songSong(O_DB, async (o) => {
    await motO(o);
    n += 1;
  });
  assert.equal(n, O_DB.length, "có ô không được thử");
  assert.deepEqual(O_SO.filter((o) => !O_DB.includes(o)).map(([ca]) => ca), ["vùng thường có dữ liệu tới sau quyết định"], "ô chỉ thử được ở bộ thuần");
  assert.deepEqual([...new Set(O_DB.map((o) => o[3]))].sort(), ["khong-ro", "match", "nap-hong", "nap-lai-ban-cu", "ngoai-lich", null, "vung-moi"].sort());
});

test("HVB-AC-5 một lượt chạy tiếp dần: giữa thu, giữa nạp, giữa chế biến đều để trống; xong thì khớp", async () => {
  const m = await dungMay("dandan");
  ghiLuot(m.snap, homQua(NAM), { bat: -1440 });
  await m.nhip(MOC);
  const dong = chuLuot({ snap: NAM.map(([v, x]) => idCua(v, x)) }).split(/(?<=\n)/);
  const them = async (tu, den, phut) => {
    await inLog(m, dong.slice(tu, den).join(""));
    await napSo(m);
    await m.nhip(phut);
  };
  for (const [i, [v, xong]] of NAM.slice(0, 3).entries()) ghiSnap(m.snap, v, { xong, chu: CHU(DS.slice(0, i + 1)) });
  await them(0, 4, 30);
  assert.equal((await m.dot()).length, 0, "quyết giữa lúc thu");
  for (const [i, [v, xong]] of NAM.slice(3).entries()) ghiSnap(m.snap, v, { xong, chu: CHU(DS.slice(0, i + 4)) });
  await them(4, 8, 51);
  await m.nhip(60);
  assert.equal(await ketQua(m), null, "kết luận sớm: giữa nạp");
  await them(8, 13, 75);
  assert.equal(await ketQua(m), null, "kết luận sớm: giữa chế biến");
  await them(13, 16, 90);
  assert.equal(await ketQua(m), "match");
});

test("HVB-AC-5 thu tay bị chặn rồi lượt lịch cũng bị chặn: đợt đã chốt ngoài lịch không giữ chỗ của lượt lịch", async () => {
  const m = await dungMay("haichan");
  ghiLuot(m.snap, homQua(NAM), { bat: -1440 });
  await inLog(m, chuLuot({ snap: NAM.map(([v, x]) => idCua(v, x - 1440)), buoc: [] }));
  await m.nhip(MOC);
  ghiSnap(m.snap, "v1", { bat: 0, xong: 9, chu: [] });
  await m.nhip(75);
  await m.nhip(200);
  assert.equal(await ketQua(m), "ngoai-lich");
  ghiSnap(m.snap, "v1", { bat: 300, xong: 309, chu: [] });
  await inLog(m, chuLuot({ snap: [], buoc: [], chan: ["v1", 3] }));
  await m.nhip(375);
  await m.nhip(500);
  assert.equal(await ketQua(m, luc(300)), "nap-hong", "lượt lịch bị chặn mất khỏi số đếm");
});

test("HVB-AC-5 chiều đỏ: bỏ luật đóng lượt thì kết luận sớm", async () => {
  const tep = bongPha({ "doi-chieu.mjs": ["if (!dong) return null;", ""] });
  const o = O_DB.find(([ca]) => ca === "đang nạp");
  await assert.rejects(motO(o, tep), /kết luận sớm: đang nạp/);
});

// ---- AC-6: báo cáo ----

/** Quãng chạy bóng trên đĩa, trong sổ và trong DB. Dòng quyết định ghi thẳng; đường nhịp thật tới báo cáo có ca riêng bên dưới. */
async function dungBao(ds, { now = NGAY7, matSo = false, moc = [{ at: luc(MOC), reason: "bật lần đầu" }] }, tep) {
  const m = await dungMay("bao", { tep });
  const q = dungQuang(ds);
  ghiLuot(m.snap, homQua(NAM), { bat: -1440 });
  for (const d of q.dot) ghiLuot(m.snap, d.snap.map((s) => [s.vung, (s.finishedAt - T0) / PHUT]), { bat: (d.startedAt - T0) / PHUT });
  writeFileSync(m.log, q.chu);
  assert.equal((await napSo(m)).ma, 0);
  for (const x of moc) await m.nhip(x.at, "--dat-moc", x.reason);
  const [doan, soLuot] = [tachDoan(Buffer.from(q.chu), CHUOI), soTu(q.chu)];
  for (const b of q.batches) {
    const kq = b.ep ?? (b.decision === "run" && !b.cho ? doiChieu(b, { dot: q.dot.find((d) => d.key === b.key), doan, biChan: ganChan(q.dot, doan), so: soLuot, gioXong: q.gioXong, ganDay: GAN, now: luc(now) }) : null);
    await m.client.query(`INSERT INTO work_batches (chain, source_code, batch_key, started_at, snapshots, regions, decision, reason, rule_version, eligible_at, decided_at, result, mismatch_reason, trace, compared_at)
      VALUES ($1, 'S06', $2, $3, $4, $5, $6, $7, 1, $8, $9, $10, $11, $12, $13)`, [CHUOI.chain, b.key, b.startedAt, b.snapshots, b.regions, b.decision, b.decision === "skip" ? b.reason : null, b.eligibleAt, b.decidedAt,
      kq?.result ?? null, kq?.reason ?? null, kq && JSON.stringify(kq.trace), kq && luc(now)]);
  }
  if (matSo) await m.client.query("DELETE FROM job_step_runs");
  return m;
}
const CHU_SO = { luot: /lượt (\d+) ·/, chayTron: /chạy trọn (\d+)/, khop: /khớp (\d+)/, dungHan: /đúng hạn (\d+)\)/, muon: /muộn (\d+)/, lech: /lệch có lý do (\d+)/, khongRo: /không rõ (\d+)/, boSot: /bỏ sót (\d+)/,
  hong: /hỏng ở bước nạp (\d+)/, dangChay: /đang chạy (\d+)/, choQuyet: /chờ quyết (\d+)/, choSo: /chờ so (\d+)/, khongSnap: /không ra snapshot (\d+)/, ngoaiLich: /ngoài lịch (\d+)/, boQua: /đợt bỏ qua (\d+)/ };
async function motBao([ca, ds, tuy = {}, ma, dung], tep) {
  const m = await dungBao(ds, tuy, tep);
  const kq = await m.goi(luc(tuy.now ?? NGAY7), "--bao-cao");
  assert.equal(kq.ma, ma, `mã thoát: ${ca}\n${kq.ra}`);
  const nay = kq.ra.split("\n").filter((d) => !d.startsWith("mốc trước")).join("\n");
  for (const [k, v] of Object.entries(dung)) assert.equal(Number(CHU_SO[k].exec(nay)[1]), v, `${ca}: ${k}\n${kq.ra}`);
  assert.equal(kq.ra.includes("KẾT LUẬN"), ma !== 4, ca);
  assert.ok(!kq.ra.includes(LOAI), "in tên loại snapshot");
  return kq.ra;
}
test("HVB-AC-6 mỗi cảnh một mã thoát và con số của lệnh --bao-cao thật", async () => {
  await songSong(O_BAO, (o) => motBao(o));
  const ra = await motBao(["gọi tên lượt", [...lap(14), "khong-ro"], { now: 8 * 1440 }, 1, { khongRo: 1 }]);
  assert.ok(ra.includes(`lượt ${luc(14 * NHIP).toISOString().slice(0, 16)}Z: khong-ro`), ra);
});

test("HVB-AC-6 bảy ngày bằng nhịp thật: 14 lượt, mỗi lượt một nhịp quyết một nhịp so, rồi báo cáo thoát 0; đặt mốc mới thì về chưa đủ, số mốc cũ vẫn in", async () => {
  const m = await dungMay("bayngay");
  const q = dungQuang(lap(14));
  ghiLuot(m.snap, homQua(NAM), { bat: -1440 });
  for (const d of q.dot) ghiLuot(m.snap, d.snap.map((s) => [s.vung, (s.finishedAt - T0) / PHUT]), { bat: (d.startedAt - T0) / PHUT });
  writeFileSync(m.log, q.chu);
  assert.equal((await napSo(m)).ma, 0);
  await m.nhip(MOC);
  for (let i = 0; i < 14; i += 1) {
    await m.nhip(i * NHIP + 51);
    await m.nhip(i * NHIP + 66);
  }
  const kq = await m.goi(luc(NGAY7), "--bao-cao");
  assert.equal(kq.ma, 0, kq.ra);
  assert.match(kq.ra, /khớp 14 \(đúng hạn 14\)[\s\S]*giữa 6 phút, lớn nhất 6 phút[\s\S]*KẾT LUẬN: khớp ở cả 14 lượt/);
  await m.nhip(NGAY7 + 1, "--dat-moc", "sửa luật chờ");
  const moi = await m.goi(luc(NGAY7 + 60), "--bao-cao");
  assert.equal(moi.ma, 4, moi.ra);
  assert.match(moi.ra, /\(sửa luật chờ\)[\s\S]*mốc trước .*bật lần đầu.*khớp 14/);
});

test("HVB-AC-6 chiều đỏ: đếm từ bảng của bóng thay vì từ log thì mất bỏ sót", async () => {
  const tep = bongPha({ "bao-cao.mjs": ["for (const [key, cua] of luot) {", "for (const [key, cua] of [...luot].filter(([k]) => chay.has(k))) {"] });
  await assert.rejects(motBao(O_BAO.find(([ca]) => ca === "14 khớp, 1 bỏ sót"), tep), /mã thoát: 14 khớp, 1 bỏ sót/);
});

test("HVB-AC-6 chưa áp 185: nhịp thoát 0, --bao-cao và --dat-moc thoát 2; chưa có mốc thì báo cáo «chưa bật»; log vắng thì vẫn quyết rồi thoát 1", async () => {
  const chua = await schemaRieng("chuaap", [sql178(), sql182(), sqlNguon(DS)]);
  for (const [args, ma] of [[[], 0], [["--thu"], 0], [["--bao-cao"], 2], [["--dat-moc", "x"], 2]]) {
    const kq = await chay(BONG, ["--snap", "/khong-co", ...args], chua.url);
    assert.deepEqual([kq.ma, /chưa áp 185/.test(kq.ra)], [ma, true], kq.ra);
  }
  const m = await dungMay("logvang");
  assert.deepEqual([(await m.goi(luc(0), "--bao-cao")).ma, /chưa bật/.test((await m.goi(luc(0), "--bao-cao")).ra)], [4, true]);
  ghiLuot(m.snap, homQua(NAM), { bat: -1440 });
  await m.nhip(MOC);
  ghiLuot(m.snap, NAM, { bat: 0 });
  await m.nhip(51);
  ghiLuot(m.snap, NAM.map(([v, x]) => [v, x + NHIP]), { bat: NHIP });
  rmSync(m.log);
  const kq = await m.goi(luc(NHIP + 51));
  assert.equal(kq.ma, 1, kq.ra);
  assert.match(kq.ra, /log của lệnh hằng ngày không đọc được \(ENOENT\)/);
  assert.ok(!kq.ra.includes(m.log), "in đường log");
  assert.equal((await m.dot()).length, 2, "log vắng làm mất quyết định");
});

// ---- AC-7: bóng chỉ đọc, chỉ ghi hai bảng, không khởi tiến trình ----

/** Mọi tệp trong kho mà `tep` nhập, và mọi gói ngoài. */
function cayNhap(tep, da = new Map()) {
  if (da.has(tep)) return da;
  const chu = readFileSync(tep, "utf8");
  da.set(tep, chu);
  for (const [, ten] of chu.matchAll(/^\s*(?:import|export)\b[^;]*?["']([^"']+)["'];/gm)) {
    if (ten.startsWith(".")) cayNhap(path.resolve(path.dirname(tep), ten), da);
    else da.set(ten, "");
  }
  return da;
}
function kiemCayNhap(tep) {
  const cay = cayNhap(tep);
  const ngoai = [...cay.keys()].filter((t) => !path.isAbsolute(t));
  assert.ok(ngoai.includes("pg") && cay.size > 10, "đối chứng: đọc được cây nhập");
  assert.deepEqual(ngoai.filter((t) => /child_process|worker_threads|cluster/.test(t)), [], "bóng chạy việc");
  const viec = new Set(TEP_GOI.filter((t) => !t.startsWith("pipeline/lib/")).map((t) => path.basename(t)));
  assert.ok(viec.size >= 7, "đối chứng: đọc được các tệp lệnh cũ gọi");
  assert.deepEqual([...cay.keys()].filter((t) => viec.has(path.basename(t))), [], "bóng chạy việc");
  // Lời gọi import() duy nhất được có là `pg` trong phần CLI của lib/vong-doi.mjs.
  for (const [t, chu] of cay) assert.ok(!/\bimport\(/.test(chu.replaceAll('import("pg")', "")), `bóng chạy việc: import() ở ${path.basename(t)}`);
}
test("HVB-AC-7 cây nhập của bóng không có tiến trình con, không có tệp nạp hay chế biến; chiều đỏ", () => {
  kiemCayNhap(BONG);
  const moc = 'import pg from "pg";';
  assert.throws(() => kiemCayNhap(bongPha({ "bong.mjs": [moc, `${moc}\nimport { spawn } from "node:child_process";`] })), /bóng chạy việc/);
});

test("HVB-AC-7 đủ năm chế độ chạy được dưới vai chỉ ghi hai bảng, bảng khác không đổi dòng nào", async () => {
  const m = await dungMay("vai");
  const vai = `hvb_vai_${process.pid}`;
  await m.client.query(`CREATE ROLE ${vai} LOGIN PASSWORD '${vai}'; GRANT USAGE ON SCHEMA ${m.schema} TO ${vai}; GRANT SELECT ON ALL TABLES IN SCHEMA ${m.schema} TO ${vai};
    GRANT INSERT, UPDATE ON work_batches, work_items TO ${vai}`);
  donDep.unshift(async () => m.client.query(`DROP OWNED BY ${vai}; DROP ROLE ${vai}`));
  const u = new URL(m.url);
  [u.username, u.password] = [vai, vai];
  ghiLuot(m.snap, homQua(NAM), { bat: -1440 });
  ghiLuot(m.snap, NAM, { bat: 0 });
  await inLog(m, chuLuot({ snap: NAM.map(([v, x]) => idCua(v, x)) }));
  await napSo(m);
  const dem = async () => {
    const { rows } = await m.client.query("SELECT table_name AS t FROM information_schema.tables WHERE table_schema = $1 AND table_type = 'BASE TABLE' AND table_name NOT LIKE 'work\\_%' ORDER BY 1", [m.schema]);
    return Promise.all(rows.map(async ({ t }) => [t, (await m.client.query(`SELECT count(*)::int AS n, md5(string_agg(x::text, '' ORDER BY x::text)) AS bam FROM ${t} x`)).rows[0]]));
  };
  const truoc = await dem();
  assert.deepEqual(truoc.map(([t]) => t), ["job_step_rejects", "job_step_runs", "source_groups", "source_registry"]);
  for (const [phut, args, ma] of [[MOC, []], [51, []], [66, []], [80, ["--thu"]], [81, ["--bao-cao"], 4], [82, ["--dat-moc", "thử"]], [83, ["--phat-lai"]]]) {
    const kq = await chay(BONG, ["--snap", m.snap, "--log", m.log, "--luc", luc(phut).toISOString(), ...args], u.href);
    assert.equal(kq.ma, ma ?? 0, `${args}: ${kq.ra}`);
  }
  assert.equal(await ketQua(m), "match");
  assert.deepEqual(await dem(), truoc, "bóng ghi bảng khác");
  await assert.rejects(async () => {
    const c = new pg.Client({ connectionString: u.href });
    await c.connect();
    try {
      await c.query("DELETE FROM source_groups");
    } finally {
      await c.end();
    }
  }, /permission denied/, "đối chứng: vai này đúng là không ghi được bảng khác");
});

const BANG_NAP = [...new Set([...readFileSync(path.join(GOC, BUOC_NAP), "utf8").matchAll(/INSERT INTO (\w+)/g)].map((x) => x[1]))];
const sqlBangNap = BANG_NAP.map((b) => `CREATE TABLE ${b} (LIKE public.${b} INCLUDING ALL);`).join("\n");
/** Chặn nhịp ở lần ghi thứ hai rồi đọc khoá nó đang giữ: ngoài hai bảng của bóng chỉ được có khoá đọc. */
async function kiemKhoa(tep) {
  const m = await dungMay("khoa2", { tep });
  await m.client.query(sqlBangNap);
  ghiLuot(m.snap, homQua(NAM), { bat: -1440 });
  await m.nhip(MOC);
  ghiLuot(m.snap, NAM, { bat: 0 });
  await m.client.query("BEGIN; LOCK TABLE work_items IN ACCESS EXCLUSIVE MODE");
  const dang = m.nhip(51);
  let khoa = [];
  for (let i = 0; i < 60 && khoa.length === 0; i += 1) {
    await new Promise((xong) => setTimeout(xong, 25));
    khoa = (await m.client.query(`SELECT l.relation::regclass::text AS bang, l.mode FROM pg_locks l JOIN pg_class c ON c.oid = l.relation JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = $1 AND l.granted AND c.relkind = 'r' AND l.pid IN (SELECT pid FROM pg_locks WHERE NOT granted AND relation = 'work_items'::regclass)`, [m.schema])).rows;
  }
  await m.client.query("ROLLBACK");
  await dang;
  assert.ok(khoa.some((k) => k.bang === "work_batches" && k.mode === "RowExclusiveLock") && khoa.some((k) => k.bang === "source_groups"), `đối chứng: bắt được nhịp đang ghi: ${JSON.stringify(khoa)}`);
  assert.deepEqual(khoa.filter((k) => !k.bang.startsWith("work_") && k.mode !== "AccessShareLock"), [], "bóng giữ khoá");
}
test("HVB-AC-7 giữa nhịp chỉ giữ khoá đọc ngoài hai bảng của nó; chiều đỏ: giữ khoá ghi trên bảng nạp", async () => {
  await kiemKhoa();
  const cho = "async function docVung(client) {";
  await assert.rejects(kiemKhoa(bongPha({ "bong.mjs": [cho, `${cho}\n  await client.query("LOCK TABLE ${BANG_NAP.at(-1)} IN EXCLUSIVE MODE");`] })), /bóng giữ khoá/);
});

test("HVB-AC-7 nạp một snapshot bằng bước nạp thật, có và không có bóng gọi liên tục: bảng đích giống từng ô", async () => {
  const nap = async (m, dir, coBong) => {
    await m.client.query(sqlBangNap);
    let [xong, n] = [false, 0];
    const goi = coBong ? [1, 2].map(async () => {
      while (!xong) {
        const kq = await chay(BONG, ["--snap", m.snap, "--log", m.log], m.url);
        assert.equal(kq.ma, 0, kq.ra);
        n += 1;
      }
    }) : [];
    const kq = await chay(path.join(GOC, BUOC_NAP), [dir], m.url);
    xong = true;
    await Promise.all(goi);
    assert.equal(kq.ma, 0, kq.ra);
    const bang = [];
    for (const b of BANG_NAP) {
      const { rows: cot } = await m.client.query("SELECT column_name AS c FROM information_schema.columns WHERE table_schema = $1 AND table_name = $2 AND COALESCE(column_default, '') !~ 'now\\(|nextval' ORDER BY ordinal_position", [m.schema, b]);
      const { rows } = await m.client.query(`SELECT ${cot.map((x) => `"${x.c}"`)} FROM ${b} ORDER BY 1`);
      assert.ok(rows.length > 0, b);
      bang.push(rows);
    }
    return { bang, n };
  };
  const [a, b] = [await mayThu("napkhong"), await mayThu("napco")];
  await thuThat(a, DS3, { tin: 400 });
  const moiNhat = (v) => path.join(a.snap, v, readdirSync(path.join(a.snap, v)).sort().at(-1));
  const dir = DS3.map(moiNhat).find((d) => JSON.parse(readFileSync(path.join(d, "manifest.json"), "utf8")).counts?.items > 0);
  cpSync(a.snap, b.snap, { recursive: true });
  const [khong, co] = [await nap(a, dir, false), await nap(b, dir, true)];
  assert.ok(co.n >= 2, "đối chứng: bóng có chạy trong lúc nạp");
  assert.ok(khong.bang.some((x) => x.length > 1000), "đối chứng: snapshot đủ lớn");
  assert.deepEqual(co.bang, khong.bang);
});

// ---- AC-8: móc vào lịch 15 phút ----

const S06 = MUC_THAT.find((m) => m.schedule === CHUOI.chain);
/** Bản chép cây đủ để chay.sh chạy, với HOME riêng: mọi lịch có tệp lịch, log của lệnh hằng ngày có một lượt đủ. `bong`, `nap`: chữ thay cho tệp thật. */
async function dungLich(ten, { bong, nap, bat = true, co185 = true, doi = [] } = {}) {
  const s = await schemaRieng(ten, [sql178(), sql182(), ...(co185 ? [sql185()] : []), sqlNguon(DS)]);
  const d = thuMucTam();
  const [cay, nha] = [path.join(d, "cay"), path.join(d, "nha")];
  for (const t of ["pipeline/hang-viec", "pipeline/so-luot-chay", "pipeline/lib", "scripts/lib"]) cpSync(path.join(GOC, t), path.join(cay, t), { recursive: true });
  symlinkSync(path.join(GOC, "pipeline/node_modules"), path.join(cay, "pipeline/node_modules"));
  mkdirSync(path.join(cay, "collector/snapshots"), { recursive: true });
  const lich = path.join(nha, "Library/LaunchAgents");
  mkdirSync(lich, { recursive: true });
  for (const m of MUC_THAT) {
    const log = path.join(nha, `${m.schedule}.log`);
    writeFileSync(path.join(lich, `${m.label}.plist`), chuPlist(m.label, log));
    if (!existsSync(log)) writeFileSync(log, "");
  }
  writeFileSync(path.join(nha, `${S06.schedule}.log`), chuLuot({ snap: NAM.map(([v, x]) => idCua(v, x)) }));
  const congTac = path.join(nha, ".config/onehub/hang-viec-bong.on");
  if (bat) {
    mkdirSync(path.dirname(congTac), { recursive: true });
    writeFileSync(congTac, "");
  }
  if (bong) writeFileSync(path.join(cay, "pipeline/hang-viec/bong.mjs"), bong);
  if (nap) writeFileSync(path.join(cay, "pipeline/so-luot-chay/nap.mjs"), nap);
  const sh = path.join(cay, "pipeline/so-luot-chay/chay.sh");
  for (const [tu, thanh] of doi) writeFileSync(sh, pha(readFileSync(sh, "utf8"), tu, thanh));
  const goi = async (...args) => {
    const t = performance.now();
    const kq = await chayLenh("/bin/bash", [sh, ...args], { HOME: nha, DATABASE_URL: s.url });
    return { ...kq, giay: (performance.now() - t) / 1000 };
  };
  const so = async () => (await s.client.query("SELECT * FROM job_step_runs ORDER BY id")).rows.map(({ id, loaded_at, ...r }) => r);
  return { ...s, cay, nha, congTac, goi, so };
}
const HONG = "process.exitCode = 1;";
const TREO = (tep) => `import { writeFileSync } from "node:fs"; writeFileSync(${JSON.stringify(tep)}, String(process.pid)); for (;;);`;
const THOAT = (ma) => `process.exitCode = ${ma};`;
const GOI_TEN = /hàng việc bóng hỏng, sổ lượt chạy đã nạp xong/;
const soNen = async () => {
  const m = await dungLich("nen", { bat: false });
  assert.equal((await m.goi()).ma, 0);
  const so = await m.so();
  assert.equal(so.length, 5, "đối chứng: lượt nền nạp đủ năm bước");
  return so;
};
const conSong = (tep) => {
  try {
    process.kill(Number(readFileSync(tep, "utf8")), 0);
    return true;
  } catch (e) {
    if (e.code === "ESRCH") return false;
    throw e;
  }
};

test("HVB-AC-8 bóng thoát 1, treo cứng, chậm 10 giây, bị tắt, chưa áp 185: sổ vẫn nạp như không có bóng, mã lịch 20, 21, 0, 0, 0; nạp hỏng thì mã nạp thắng", async () => {
  const nen = await soNen();
  const pid = path.join(thuMucTam(), "pid");
  const cham = `await new Promise((x) => setTimeout(x, 10_000)); console.log("chậm mà xong");`;
  const o = [
    ["thoat1", { bong: HONG }, 20, /hàng việc bóng hỏng: thoát 1 \(mã 20\)/],
    ["treo", { bong: TREO(pid) }, 21, /hàng việc bóng hỏng: quá 20 giây, đã dừng \(mã 21\)/],
    ["cham", { bong: cham }, 0, /chậm mà xong/],
    ["tat", { bat: false }, 0, /hàng việc bóng: đang tắt/],
    ["chua185", { co185: false }, 0, /hàng việc bóng: chưa áp 185/],
    ["that", {}, 0, /hàng việc bóng S06: đặt mốc đo/],
  ];
  const viec = o.map(async ([ten, tuy, ma, chu]) => {
    const m = await dungLich(ten, tuy);
    const kq = await m.goi();
    assert.equal(kq.ma, ma, `${ten}: ${kq.ra}`);
    assert.match(kq.ra, chu, ten);
    assert.equal(GOI_TEN.test(kq.ra), ma !== 0, ten);
    assert.deepEqual(await m.so(), nen, `sổ khác lượt không có bóng: ${ten}`);
    if (ten === "treo") {
      assert.ok(kq.giay < 25, `treo ${kq.giay.toFixed(1)} giây`);
      assert.ok(!conSong(pid), "sót tiến trình con");
    }
  });
  const thang = [1, 2, 3].flatMap((ma) => [HONG, TREO(path.join(thuMucTam(), "pid"))].map(async (bong) => {
    const kq = await (await dungLich("thang", { bong, nap: THOAT(ma) })).goi();
    assert.equal(kq.ma, ma, `mã bóng che mã nạp: ${kq.ra}`);
    assert.ok(/hàng việc bóng hỏng/.test(kq.ra) && !GOI_TEN.test(kq.ra), kq.ra);
  }));
  await Promise.all([...viec, ...thang]);
});

test("HVB-AC-8 gọi kèm đối số thì bóng không chạy; tắt công tắc thì lượt kế hết đỏ; tài liệu cảnh báo gọi tên bóng ở mã 20, 21", async () => {
  const m = await dungLich("doiso", { bong: HONG });
  const kem = await m.goi("--thu");
  assert.deepEqual([kem.ma, /hàng việc bóng/.test(kem.ra)], [0, false], kem.ra);
  for (const lan of [1, 2]) assert.equal((await m.goi()).ma, 20, `lượt ${lan}`);
  rmSync(m.congTac);
  assert.equal((await m.goi()).ma, 0, "tắt mà còn báo");
  const dong = doc("docs/ops/canh-bao-day.md").split("\n").filter((d) => d.startsWith("| `so-luot-chay` |"));
  assert.equal(dong.length, 1);
  assert.match(dong[0], /Mã 20, 21 chỉ là hàng việc bóng .*sổ đã nạp xong.*hang-viec-bong\.on/, "không gọi tên bóng");
});

test("HVB-AC-8 chiều đỏ trên bản sao chay.sh", async () => {
  const GOI_NAP = 'job_step so-luot-chay nap node "$ROOT/pipeline/so-luot-chay/nap.mjs" "$@"\n';
  const GOI_BONG = 'node "$ROOT/pipeline/hang-viec/bong.mjs"';
  await Promise.all([
    assert.rejects(async () => {
      const m = await dungLich("dotruoc", { bong: HONG, doi: [[GOI_NAP, `${GOI_BONG} || exit 20\n${GOI_NAP}`]] });
      await m.goi();
      assert.equal((await m.so()).length, 5, "sổ thiếu dòng");
    }, /sổ thiếu dòng/),
    assert.rejects(async () => {
      const m = await dungLich("doma", { bong: HONG, nap: THOAT(3), doi: [['if [ "$rc" -ne 0 ]; then exit "$rc"; fi\n', ""]] });
      assert.equal((await m.goi()).ma, 3, "mã bóng che mã nạp");
    }, /mã bóng che mã nạp/),
    assert.rejects(async () => {
      const m = await dungLich("doten", { bong: HONG, doi: [["hàng việc bóng hỏng, sổ lượt chạy đã nạp xong", "hỏng"]] });
      assert.match((await m.goi()).ra, GOI_TEN, "không gọi tên bóng");
    }, /không gọi tên bóng/),
    assert.rejects(async () => {
      const m = await dungLich("dotat", { bong: HONG, bat: false, doi: [['  echo "hàng việc bóng: đang tắt"\n  exit "$rc"\n', "  :\n"]] });
      assert.equal((await m.goi()).ma, 0, "tắt mà còn báo");
    }, /tắt mà còn báo/),
  ]);
});

// ---- AC-9: migration 185 và tệp lùi ----

/** Mọi vật của lược đồ `public` và schema của ca, mỗi vật một dòng chữ; so hai ảnh là so từng cột, khoá, chỉ mục, trigger, hàm, view. */
const luocDo = async ({ client, schema }) => (await client.query(`
  WITH ns AS (SELECT oid, nspname FROM pg_namespace WHERE nspname IN ('public', $1)),
       rel AS (SELECT c.oid, c.relkind, ns.nspname || '.' || c.relname AS ten FROM pg_class c JOIN ns ON ns.oid = c.relnamespace)
  SELECT concat_ws(' | ', 'cot', ten, a.attnum, a.attname, format_type(a.atttypid, a.atttypmod), a.attnotnull, pg_get_expr(d.adbin, d.adrelid)) AS x
    FROM rel JOIN pg_attribute a ON a.attrelid = rel.oid AND a.attnum > 0 AND NOT a.attisdropped LEFT JOIN pg_attrdef d ON (d.adrelid, d.adnum) = (a.attrelid, a.attnum)
   WHERE relkind IN ('r', 'p', 'v', 'm')
  UNION ALL SELECT concat_ws(' | ', 'khoa', ten, conname, pg_get_constraintdef(k.oid)) FROM rel JOIN pg_constraint k ON k.conrelid = rel.oid
  UNION ALL SELECT concat_ws(' | ', 'chi-muc', ten, pg_get_indexdef(rel.oid)) FROM rel WHERE relkind = 'i'
  UNION ALL SELECT concat_ws(' | ', 'trigger', ten, tgname, tgenabled, pg_get_triggerdef(t.oid)) FROM rel JOIN pg_trigger t ON t.tgrelid = rel.oid AND NOT t.tgisinternal
  UNION ALL SELECT concat_ws(' | ', 'view', ten, pg_get_viewdef(rel.oid)) FROM rel WHERE relkind IN ('v', 'm')
  UNION ALL SELECT concat_ws(' | ', 'ham', ns.nspname || '.' || proname, pg_get_function_identity_arguments(p.oid), md5(prosrc)) FROM pg_proc p JOIN ns ON ns.oid = p.pronamespace
  ORDER BY 1`, [schema])).rows.map((r) => r.x);

const LUC = "2026-12-24T07:00:00Z";
const CHEN_DOT = `INSERT INTO work_batches (chain, source_code, batch_key, started_at, snapshots, regions, missing_regions, decision, reason, rule_version, eligible_at, decided_at)
  VALUES ('s06-ngay', 'S06', $1, $2, $3, $4, '{}', $5, $6, 1, $2, $2) RETURNING id`;
const CHEN_BUOC = "INSERT INTO work_items (batch_id, step_no, step, snapshot_id) VALUES ($1, $2, $3, $4)";
/** Một đợt đúng khuôn, ghi trong một giao dịch: chạy (hai bước), bỏ qua, hoặc mốc. */
async function themDot(client, khoa, loai = "run") {
  await client.query("BEGIN");
  const lyDo = { run: null, skip: "manifest-hong", marker: "bật lần đầu" }[loai];
  const { id } = (await client.query(CHEN_DOT, [khoa, LUC, loai === "run" ? ["a"] : [], loai === "run" ? ["v1"] : [], loai, lyDo])).rows[0];
  if (loai === "run") {
    await client.query(CHEN_BUOC, [id, 1, "nap", "a"]);
    await client.query(CHEN_BUOC, [id, 2, "b2", null]);
  }
  await client.query("COMMIT");
  return id;
}
const CAM = /185: quyết định đã ghi, không sửa không xoá/;
const KHOP = "UPDATE work_batches SET result = 'match', trace = '{}', compared_at = now() WHERE id = $1";

/** Mọi phép sửa, xoá sau khi quyết định đã ghi đều bị DB từ chối; đối chiếu chỉ điền được một lần. */
async function kiemKhoaQuyetDinh(client) {
  const [chay, boQua, moc] = [await themDot(client, "k1"), await themDot(client, "k2", "skip"), await themDot(client, "k3", "marker")];
  const chup = async () => JSON.stringify([(await client.query("SELECT * FROM work_batches ORDER BY id")).rows, (await client.query("SELECT * FROM work_items ORDER BY id")).rows]);
  const cam = async (cau, thamSo = []) => {
    const truoc = await chup();
    let loi = null;
    await client.query(cau, thamSo).catch((e) => (loi = e));
    assert.ok(loi, `sửa được quyết định: ${cau}`);
    assert.match(loi.message, CAM, cau);
    assert.equal(await chup(), truoc, cau);
  };
  const phep = [
    ["UPDATE work_batches SET decision = 'skip', reason = 'manifest-hong' WHERE id = $1", [chay]],
    ["UPDATE work_batches SET snapshots = '{b}' WHERE id = $1", [chay]],
    ["UPDATE work_batches SET decided_at = decided_at - interval '1 hour' WHERE id = $1", [chay]],
    ["UPDATE work_batches SET regions = '{v2}', result = 'match', trace = '{}', compared_at = now() WHERE id = $1", [chay]],
    ["UPDATE work_batches SET reason = 'khac' WHERE id = $1", [moc]],
    [KHOP, [boQua]],
    [KHOP, [moc]],
    ["DELETE FROM work_batches WHERE id = $1", [boQua]],
    ["DELETE FROM work_batches WHERE id = $1", [moc]],
    ["TRUNCATE work_batches, work_items"],
    ["UPDATE work_items SET step_no = 9 WHERE batch_id = $1 AND step_no = 2", [chay]],
    ["DELETE FROM work_items WHERE batch_id = $1", [chay]],
    ["TRUNCATE work_items"],
    [CHEN_BUOC, [chay, 3, "them-sau", null]],
  ];
  for (const [cau, thamSo] of phep) await cam(cau, thamSo);
  await client.query(KHOP, [chay]);
  await cam("UPDATE work_batches SET result = 'mismatch', mismatch_reason = 'khong-ro' WHERE id = $1", [chay]);
  await cam("UPDATE work_batches SET result = NULL, trace = NULL, compared_at = NULL WHERE id = $1", [chay]);
  return phep.length + 2;
}

test("HVB-AC-9 áp 185 hai lần chỉ thêm vật của nó, không vật cũ nào đổi; lùi thì lược đồ bằng ảnh chụp trước, lùi lần hai không lỗi", async () => {
  const s = await schemaRieng("ap", [sql178(), sql182()]);
  const truoc = await luocDo(s);
  assert.ok(truoc.length > 50);
  await s.client.query(sql185());
  const sau = await luocDo(s);
  assert.deepEqual(truoc.filter((x) => !sau.includes(x)), [], "185 đổi vật cũ");
  const moi = sau.filter((x) => !truoc.includes(x));
  assert.deepEqual(moi.filter((x) => !new RegExp(`\\| ${s.schema}\\.(work_batches|work_items|work_decision_)`).test(x)), [], "185 thêm vật lạ");
  assert.deepEqual([...new Set(moi.filter((x) => x.startsWith("cot")).map((x) => x.split(" | ")[1]))].sort(), [`${s.schema}.work_batches`, `${s.schema}.work_items`]);
  const id = await themDot(s.client, "giu");
  await s.client.query(sql185());
  assert.deepEqual(await luocDo(s), sau, "áp lần hai đổi lược đồ");
  assert.equal((await s.client.query("SELECT count(*)::int AS n FROM work_items WHERE batch_id = $1", [id])).rows[0].n, 2, "áp lần hai mất dòng");
  for (const lan of [1, 2]) {
    await s.client.query(sqlLui());
    assert.deepEqual(await luocDo(s), truoc, `lùi lần ${lan}`);
  }
  await s.client.query(sql185());
  assert.deepEqual(await luocDo(s), sau, "áp lại sau khi lùi");
});

test("HVB-AC-9 quyết định và mốc đã ghi thì DB từ chối sửa, xoá, thêm bước; đối chiếu chỉ điền một lần", async () => {
  const { client } = await schemaRieng("khoa");
  assert.equal(await kiemKhoaQuyetDinh(client), 16);
});

test("HVB-AC-9 chiều đỏ: bỏ từng trigger thì ca sửa quyết định đỏ", async () => {
  const ten = [...sql185().matchAll(/^CREATE OR REPLACE TRIGGER (\w+)/gm)].map((m) => m[1]);
  assert.equal(ten.length, 5);
  for (const t of ten) {
    const { client } = await schemaRieng("phatrg");
    const bang = (await client.query("SELECT tgrelid::regclass::text AS b FROM pg_trigger WHERE tgname = $1 AND tgrelid IN ('work_batches'::regclass, 'work_items'::regclass)", [t])).rows[0].b;
    await client.query(`DROP TRIGGER ${t} ON ${bang}`);
    await assert.rejects(kiemKhoaQuyetDinh(client), /sửa được quyết định/, t);
  }
});

test("HVB-AC-9 dòng sai khuôn bị từ chối; một đợt một quyết định; mode chỉ nhận shadow", async () => {
  const { client } = await schemaRieng("khuon");
  const chen = (doi) => {
    const o = { chain: "s06-ngay", source_code: "S06", batch_key: `k${++stt}`, started_at: LUC, decision: "run", reason: null, rule_version: 1, eligible_at: LUC, decided_at: LUC, ...doi };
    return client.query(`INSERT INTO work_batches (${Object.keys(o)}) VALUES (${Object.keys(o).map((_, i) => `$${i + 1}`)}) RETURNING id`, Object.values(o));
  };
  await chen({ batch_key: "mot" });
  const sai = [
    [{ batch_key: "mot" }, /work_batches_batch_key/],
    [{ decision: "wait" }, /work_batches_decision_check/],
    [{ source_code: "ten-nguon" }, /work_batches_source_check/],
    [{ decision: "skip" }, /work_batches_reason_check/],
    [{ decision: "skip", reason: "ly-do-la" }, /work_batches_reason_check/],
    [{ reason: "manifest-hong" }, /work_batches_reason_check/],
    [{ started_at: null }, /work_batches_run_times_check/],
    [{ eligible_at: null }, /work_batches_run_times_check/],
    [{ result: "mismatch", compared_at: LUC }, /work_batches_result_check/],
    [{ result: "match", mismatch_reason: "khong-ro", compared_at: LUC }, /work_batches_result_check/],
    [{ result: "match" }, /work_batches_result_check/],
    [{ mismatch_reason: "ly-do-la", result: "mismatch", compared_at: LUC }, /work_batches_mismatch_reason_check/],
  ];
  for (const [doi, loi] of sai) await assert.rejects(chen(doi), loi, JSON.stringify(doi));
  await client.query("BEGIN");
  const { id } = (await chen({})).rows[0];
  await assert.rejects(client.query("INSERT INTO work_items (batch_id, step_no, step, mode) VALUES ($1, 1, 'b', 'run')", [id]), /work_items_mode_check/);
  await client.query("ROLLBACK");
});

test("HVB-AC-9 đường cloud không đọc hai bảng này", () => {
  for (const b of ["work_batches", "work_items"]) assert.ok(!FILL.includes(b) && !(b in CLOUD_ALLOW), b);
  assert.ok(FILL.includes("sale_offers"), "đối chứng: danh sách đọc được");
});
