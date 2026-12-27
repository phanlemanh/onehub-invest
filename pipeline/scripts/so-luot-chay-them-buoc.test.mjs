// so-luot-chay-them-buoc.test.mjs — BT35 them-buoc-cuoi-khong-hong-luot-cu: ca có DB, trên view của 186. Dòng nhật ký do chính scripts/lib/job-step.sh
// in, chỉ thay đồng hồ. Mỗi ô là một lịch riêng trong cùng một schema, nên các ô không thấy nhau.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { pathToFileURL } from "node:url";

import pg from "pg";

import { chotDbThu } from "../lib/db-thu-chot.mjs";
import { napJob } from "../so-luot-chay/nap.mjs";
import { sinhLogDongBo } from "./so-luot-chay-cloud-sync-gia.mjs";
import { GOC, MUC_THAT } from "./so-luot-chay-tep-boc.mjs";

const DB_URL = chotDbThu({ ten: "so-luot-chay-them-buoc.test", khiThieu: "bo-qua" });
/** «Mã cũ» của evals.yaml: đỉnh main lúc mở vòng. */
const SHA_CU = "9ea91f1cde34ba672dd706a63118e06d6c8e33a9";
const PHUT = 60_000;
const BA_GIO = 180 * PHUT;
const [N1, N2] = ["buoc-moi-mot", "buoc-moi-hai"];

const donDep = [];
after(async () => {
  for (const f of donDep) await f();
});
let stt = 0;
async function moSo(ten) {
  const schema = `bt35_${ten}_${process.pid}_${++stt}`;
  const client = new pg.Client({ connectionString: `${DB_URL}${DB_URL.includes("?") ? "&" : "?"}options=-c%20search_path%3D${schema}` });
  await client.connect();
  donDep.push(async () => {
    await client.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await client.end();
  });
  await client.query(`CREATE SCHEMA ${schema}`);
  for (const t of ["178_so_luot_chay", "182_so_luot_chay_theo_lich", "186_luot_ngan_hien_xong_ngay"]) {
    await client.query(readFileSync(path.join(GOC, `db/migrations/${t}.sql`), "utf8"));
  }
  return client;
}
function thuMucTam() {
  const d = mkdtempSync(path.join(os.tmpdir(), "bt35-"));
  donDep.push(async () => rmSync(d, { recursive: true, force: true }));
  return d;
}
const TAM = thuMucTam();
let soTep = 0;
const tepLog = (chu = "") => {
  const f = path.join(TAM, `${++soTep}.log`);
  writeFileSync(f, chu);
  return f;
};

/** Bộ nạp ở bản sao: `cu` lấy trọn mã cũ, `gom` hay `nap` sửa đúng một chỗ. */
async function ban({ cu = false, ...doi }) {
  const d = thuMucTam();
  cpSync(path.join(GOC, "pipeline/so-luot-chay"), path.join(d, "so-luot-chay"), { recursive: true });
  symlinkSync(path.join(GOC, "pipeline/node_modules"), path.join(d, "node_modules"));
  if (cu) for (const t of ["doc", "gom", "job", "job-theo-lich", "kiem", "lich", "nap", "phu"]) {
    writeFileSync(path.join(d, "so-luot-chay", `${t}.mjs`), execFileSync("git", ["-C", GOC, "show", `${SHA_CU}:pipeline/so-luot-chay/${t}.mjs`]));
  }
  for (const [ten, [tu, thanh]] of Object.entries(doi)) {
    const f = path.join(d, "so-luot-chay", `${ten}.mjs`);
    const chu = readFileSync(f, "utf8");
    assert.equal(chu.split(tu).length, 2, `bản phá: không thấy đúng một chỗ «${tu}»`);
    writeFileSync(f, chu.replace(tu, () => thanh));
  }
  return (await import(pathToFileURL(path.join(d, "so-luot-chay/nap.mjs")))).napJob;
}
const THOAT_SOM = ["if (luotCuoi?.ket && !ket)", "if (luotCuoi?.ket && !ket && rows.some((r) => khoaDong(r) === `${cuoi.line_hash}#${cuoi.repeat_no}`))"];
async function phaiDo(hua, cau) {
  let loi = null;
  await hua.catch((e) => (loi = e));
  assert.ok(loi?.message.startsWith(cau), `đáng lẽ đỏ «${cau}», lại ra: ${loi?.message}`);
  return loi.o;
}
/** Đỏ có danh sách ô, để so với danh sách viết trước. */
function hetO(cau, doO) {
  if (doO.length) throw Object.assign(new Error(`${cau}: ${doO.join(" | ")}`), { o: doO });
}

// ---- Nhật ký dựng ----

const muc = (ten) => MUC_THAT.find((m) => m.ten === ten);
const [S06, S02, S05, CS] = ["s06-ngay", "s02-ngay", "nap-s05", "cloud-sync"].map(muc);
const NGAN02 = S02.shortForms[0];
const them = (m, moi, shortForms = m.khai.shortForms) => ({ ...m.khai, steps: [...m.khai.steps, ...moi], oldSteps: m.khai.steps, shortForms });
/** Ba dạng của evals.yaml: khai báo trước, khai báo sau, dãy bước của lượt theo chuỗi cũ, các bước mới. */
const DANG = {
  "một bước cuối": { m: S06, cu: S06.khai, moi: them(S06, [N1]), day: S06.steps, buocMoi: [N1] },
  "hai bước cuối": { m: S06, cu: S06.khai, moi: them(S06, [N1, N2]), day: S06.steps, buocMoi: [N1, N2] },
  "dạng ngắn S02": { m: S02, cu: S02.khai, moi: them(S02, [N1], [[...S02.khai.shortForms[0], N1]]), day: NGAN02, buocMoi: [N1] },
};
const iso = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, "Z");
/** `ds`: [tác vụ, bước, mã, giây, giờ kết (ms)]. Dòng do job_step_ghi in ra, `date` trả giờ đã cho. */
function inDong(ds) {
  const lenh = 'date() { echo "$GIO"; }; . "$0"; while read -r j b m s GIO; do job_step_ghi "$j" "$b" "$m" "$s"; done';
  const kq = spawnSync("/bin/bash", ["-c", lenh, path.join(GOC, "scripts/lib/job-step.sh")], {
    input: ds.map(([j, b, m, s, g]) => `${j} ${b} ${m} ${s} ${iso(g)}\n`).join(""), encoding: "utf8", env: { PATH: process.env.PATH },
  });
  assert.equal(kq.stderr.split("\n").length - 1, ds.length, kq.stderr.slice(0, 300));
  return kq.stderr;
}
/** Một lượt, mỗi bước một giây, bước cuối kết lúc `ket` (ms). `hong`: tên bước ra mã 7. */
const luot = (m, buoc, ket, { hong = null } = {}) => inDong(buoc.map((b, i) => [m.job, b, b === hong ? 7 : 0, 1, ket - (buoc.length - 1 - i) * 1000]));

const lich = (khai, ten) => ({ ...khai, schedule: ten });
const cacLuot = async (db, ten) => (await db.query(`SELECT r.run_key, r.status FROM job_runs r
  JOIN (SELECT schedule, job, run_key, min(id) AS dau FROM job_step_runs WHERE schedule = $1 GROUP BY 1, 2, 3) d USING (schedule, job, run_key) ORDER BY d.dau`, [ten])).rows;
const tt = async (db, ten) => (await cacLuot(db, ten)).map((r) => r.status);

// ---- AC-1 ----

const LUOT_SAU = { "mới có bước đầu": (d) => d.day.slice(0, 1), "đã chạy tới bước mới": (d) => [...d.day, ...d.buocMoi] };
const VAO_SO = ["trước, còn", "trước, cắt", "sau, còn", "sau, cắt", "cùng lần"];
const tenO = (...x) => x.join(" / ");

async function maTranLuotSau(nap) {
  const db = await moSo("luotsau");
  const nay = Date.now();
  const doO = [];
  let so = 0;
  for (const [tenDang, d] of Object.entries(DANG)) for (const [tenSau, buocSau] of Object.entries(LUOT_SAU)) {
    const truoc = luot(d.m, d.day, nay - 30 * PHUT);
    const sau = luot(d.m, buocSau(d), nay - 5 * PHUT);
    for (const cach of VAO_SO) {
      const ten = tenO(tenDang, tenSau, cach);
      const log = tepLog(truoc);
      if (cach !== "cùng lần") {
        await nap(db, lich(cach.startsWith("trước") ? d.cu : d.moi, ten), { log, luc: nay - 29 * PHUT });
        if (cach.endsWith("cắt")) writeFileSync(log, "");
      }
      appendFileSync(log, sau);
      await nap(db, lich(d.moi, ten), { log, luc: nay });
      const ra = await tt(db, ten);
      assert.equal(ra.length, 2, ten);
      if (ra[0] !== "ok") doO.push(ten);
      so += 1;
    }
  }
  assert.equal(so, 30, "số khẳng định bằng số ô");
  hetO("BT35 lượt trọn chuỗi cũ thành dở", doO);
}
const cacO = (loc) => Object.keys(DANG).flatMap((d) => Object.keys(LUOT_SAU).flatMap((s) => VAO_SO.filter((v) => loc(d, s, v)).map((v) => tenO(d, s, v))));
const sauDoi = (v) => v.startsWith("sau") || v === "cùng lần";

test("BT35-AC-1 lượt sau mở thì lượt trọn chuỗi cũ là ok: 3 dạng × 2 lượt sau × 5 cách vào sổ", async () => {
  await maTranLuotSau(napJob);
});

test("BT35-AC-1 chiều đỏ: mã cũ; không suy dạng ngắn; xét bước mới trên cả lần nạp; thoát sớm khi dòng không còn trong nhật ký", async () => {
  const cau = "BT35 lượt trọn chuỗi cũ thành dở";
  // Mã cũ còn tắt ô đã bật của lượt ngắn S02 nạp trước khi khai báo đổi, khi dòng ấy còn trong nhật ký.
  assert.deepEqual(await phaiDo(maTranLuotSau(await ban({ cu: true })), cau), cacO((d, s, v) => sauDoi(v) || (d === "dạng ngắn S02" && v === "trước, còn")));
  assert.deepEqual(await phaiDo(maTranLuotSau(await ban({ gom: ["[dang.oldSteps, ...nganCu(dang)]", "[dang.oldSteps]"] })), cau),
    cacO((d, s, v) => d === "dạng ngắn S02" && v !== "trước, cắt"));
  assert.deepEqual(await phaiDo(maTranLuotSau(await ban({ gom: ["oldSteps !== null && !daCoBuocMoi }", "oldSteps !== null && !daCoBuocMoi && !moi.some((r) => buocMoi.has(r.step)) }"] })), cau),
    cacO((d, s, v) => s === "đã chạy tới bước mới" && sauDoi(v)));
  assert.deepEqual(await phaiDo(maTranLuotSau(await ban({ nap: THOAT_SOM })), cau), cacO((d, s, v) => v === "sau, cắt"));
});

// ---- AC-2 ----

/** Lượt mới nhất ở hai mốc quanh 100 phút, nhìn bằng view thật. */
async function kiemMoc(nap) {
  const db = await moSo("moc");
  for (const [cach, mong] of [[95, "open"], [101, "ok"]]) {
    const ten = `mốc ${cach}`;
    const nay = Date.now();
    await nap(db, lich(DANG["một bước cuối"].moi, ten), { log: tepLog(luot(S06, S06.steps, nay - cach * PHUT)), luc: nay });
    const ra = await tt(db, ten);
    if (mong === "ok" && ra[0] !== "ok") throw new Error(`BT35 lượt mới nhất không kết: ${ra}`);
    assert.deepEqual(ra, [mong], ten);
  }
}

/** Nạp mỗi 15 phút, lệch pha `pha` so với lúc lượt xong; đọc view ở từng phút 0 tới 135. Mỗi phút dời mọi giờ của lịch thay cho chờ. */
async function moPhong(db, nap, pha, { hong = null } = {}) {
  const ten = `pha ${pha}${hong ? " hỏng" : ""}`;
  const khai = lich(DANG["một bước cuối"].moi, ten);
  const log = tepLog(luot(S06, S06.steps, Date.now() - pha * PHUT, { hong }));
  let daKet = false;
  const lech = [];
  for (let phut = 0; phut <= 135; phut += 1) {
    if (phut > pha) {
      await db.query(`WITH m AS (SELECT $2::timestamptz - max(ended_at) AS d FROM job_step_runs WHERE schedule = $1)
        UPDATE job_step_runs SET started_at = started_at + m.d, ended_at = ended_at + m.d FROM m WHERE schedule = $1`, [ten, new Date(Date.now() - phut * PHUT)]);
    }
    if (phut % 15 === pha) {
      await nap(db, khai, { log });
      daKet ||= phut >= 100;
    }
    if (phut < pha) continue;
    const [ra] = await tt(db, ten);
    if (ra === "incomplete") throw new Error(`BT35 hiện dở trong lúc chờ nạp: ${ten}, phút ${phut}`);
    const mong = hong ? "failed" : daKet ? "ok" : "open";
    if (ra !== mong) lech.push(`phút ${phut}: ${ra}, đợi ${mong}`);
  }
  assert.deepEqual(lech, [], ten);
}
async function moiPha(nap, cac = Array.from({ length: 15 }, (_, i) => i)) {
  const db = await moSo("pha");
  for (const p of cac) await moPhong(db, nap, p);
}

const O_QUA_GIO = ["một bước cuối", "dạng ngắn S02"].flatMap((d) => ["còn", "đã cắt"].flatMap((n) => ["trước", "sau"].map((v) => [d, n, v])));
async function maTranQuaGio(nap) {
  const db = await moSo("quagio");
  const nay = Date.now();
  const doO = [];
  for (const o of O_QUA_GIO) {
    const [tenDang, nhatKy, vao] = o;
    const d = DANG[tenDang];
    const ten = tenO(...o);
    const log = tepLog(luot(d.m, d.day, nay - 101 * PHUT));
    await nap(db, lich(vao === "trước" ? d.cu : d.moi, ten), { log, luc: nay - 95 * PHUT });
    if (nhatKy === "đã cắt") writeFileSync(log, "");
    await nap(db, lich(d.moi, ten), { log, luc: nay });
    if ((await tt(db, ten)).join() !== "ok") doO.push(ten);
  }
  hetO("BT35 lượt mới nhất không kết", doO);
}

const O_TOI_MUON = [60, 130].flatMap((phut) => [0, 7].flatMap((ma) => ["mỗi 15 phút", "gộp"].map((cach) => [phut, ma, cach])));
async function maTranToiMuon(nap) {
  const db = await moSo("toimuon");
  const goc = Math.floor((Date.now() - 300 * PHUT) / 1000) * 1000;
  const d = DANG["một bước cuối"];
  const doO = [];
  const maLuot = {};
  for (const o of O_TOI_MUON) {
    const [phut, ma, cach] = o;
    const ten = tenO(...o);
    const khai = lich(d.moi, ten);
    const [dau, cuoi] = [luot(d.m, d.day, goc), inDong([[d.m.job, N1, ma, phut * 60, goc + phut * PHUT]])];
    const log = tepLog(cach === "gộp" ? dau + cuoi : dau);
    let daNoi = cach === "gộp";
    for (let t = daNoi ? 150 : 5; t <= 150; t += 15) {
      if (!daNoi && t >= phut) {
        appendFileSync(log, cuoi);
        daNoi = true;
      }
      await nap(db, khai, { log, luc: goc + t * PHUT });
      if (!daNoi && t >= 100) assert.deepEqual(await tt(db, ten), ["ok"], `${ten}: phải đã cho kết trước khi bước mới tới`);
    }
    const ra = await cacLuot(db, ten);
    if (ra.length !== 1) doO.push(ten);
    else {
      assert.equal(ra[0].status, ma ? "failed" : "ok", ten);
      (maLuot[`${phut}/${ma}`] ??= new Set()).add(ra[0].run_key);
    }
  }
  hetO("BT35 bước mới tách thành lượt riêng", doO);
  assert.deepEqual(Object.values(maLuot).map((s) => s.size), [1, 1, 1, 1], "hai cách nạp cùng mã lượt");
}

test("BT35-AC-2 lượt mới nhất: 95 phút thì open, 101 phút thì ok; dòng không ghi giờ thì open tới khi lượt sau mở", async () => {
  await kiemMoc(napJob);
  const db = await moSo("khonggio");
  const khai = lich(DANG["một bước cuối"].moi, "không giờ");
  const chu = luot(S06, S06.steps, Date.now() - 500 * PHUT).replace(/ luc \S+$/gm, "");
  const log = tepLog(chu);
  await napJob(db, khai, { log });
  assert.deepEqual(await tt(db, "không giờ"), ["open"]);
  appendFileSync(log, luot(S06, S06.steps.slice(0, 1), Date.now() - PHUT));
  await napJob(db, khai, { log });
  assert.deepEqual(await tt(db, "không giờ"), ["ok", "open"]);
});

test("BT35-AC-2 nạp mỗi 15 phút với 15 độ lệch pha, nhìn từng phút 0 tới 135: không lúc nào dở; bước cuối hỏng thì failed ở mọi phút", async () => {
  await moiPha(napJob);
  await moPhong(await moSo("phahong"), napJob, 7, { hong: S06.steps.at(-1) });
});

test("BT35-AC-2 quá 100 phút: 2 dạng × 2 nhật ký × 2 lúc vào sổ; tác vụ khai bằng băm mà nhật ký đã cắt hết cũng kết", async () => {
  assert.equal(O_QUA_GIO.length, 8);
  await maTranQuaGio(napJob);
  assert.ok(S05.khai.job.startsWith("sha256:"));
  const db = await moSo("bam");
  const nay = Date.now();
  const khai = lich(them(S05, [N1]), "băm");
  const log = tepLog(luot(S05, S05.steps, nay - 101 * PHUT));
  await napJob(db, khai, { log, luc: nay - 95 * PHUT });
  assert.notDeepEqual(await tt(db, "băm"), ["ok"]);
  writeFileSync(log, "");
  await napJob(db, khai, { log, luc: nay, thu: true });
  assert.notDeepEqual(await tt(db, "băm"), ["ok"], "chạy thử không được ghi ô nào");
  await napJob(db, khai, { log, luc: nay });
  assert.deepEqual(await tt(db, "băm"), ["ok"]);
});

test("BT35-AC-2 bước mới lần đầu tới ở phút 60 hay 130 × mã 0 hay 7 × hai cách nạp: đúng một lượt, bước ấy quyết trạng thái", async () => {
  assert.equal(O_TOI_MUON.length, 8);
  await maTranToiMuon(napJob);
});

test("BT35-AC-2 chiều đỏ: chờ 120 phút; bỏ luật quá giờ; thoát sớm khi dòng không còn trong nhật ký; ô đã kết cắt lượt", async () => {
  await phaiDo(moiPha(await ban({ gom: ["CHO_BUOC_MOI_MS = 100 *", "CHO_BUOC_MOI_MS = 120 *"] }), [7]), "BT35 hiện dở trong lúc chờ nạp");
  await phaiDo(kiemMoc(await ban({ gom: ["  if (cho && quaCho(luot.endedAt, luc)) choKet();\n", ""] })), "BT35 lượt mới nhất không kết");
  assert.deepEqual(await phaiDo(maTranQuaGio(await ban({ nap: THOAT_SOM })), "BT35 lượt mới nhất không kết"),
    O_QUA_GIO.filter(([, n, v]) => n === "đã cắt" && v === "sau").map((o) => tenO(...o)));
  assert.deepEqual(await phaiDo(maTranToiMuon(await ban({ gom: ["if (luot === null) return true;", "if (luot === null || (cuoi?.ket && luot.runKey === cuoi.runKey)) return true;"] })),
    "BT35 bước mới tách thành lượt riêng"), O_TOI_MUON.filter(([p, , c]) => p === 130 && c === "mỗi 15 phút").map((o) => tenO(...o)));
});

// ---- AC-3 ----

const O_DA_THAY = ["một bước cuối", "dạng ngắn S02"].flatMap((d) => ["qua sổ", "hai lượt cùng lần", "ba lượt cùng lần"].flatMap((q) => [0, 7].map((ma) => [d, q, ma])));
/** Lượt đầu chạy tới bước mới, lượt hai dừng ngay trước nó, rồi ba giờ trôi qua, rồi lượt ba mở. Đọc view sau từng lần nạp. */
async function kiemDaThay(nap) {
  const db = await moSo("dathay");
  const doO = [];
  for (const o of O_DA_THAY) {
    const [tenDang, qua, ma] = o;
    const d = DANG[tenDang];
    const ten = tenO(...o);
    const khai = lich(d.moi, ten);
    const nay = Date.now();
    const [mot, hai] = [luot(d.m, [...d.day, N1], nay - 30 * PHUT, { hong: ma ? N1 : null }), luot(d.m, d.day, nay - 10 * PHUT)];
    const ba = luot(d.m, d.day.slice(0, 1), nay);
    const log = tepLog(mot);
    const ra = [];
    const doc = async () => ra.push((await tt(db, ten))[1]);
    if (qua === "qua sổ") await nap(db, khai, { log, luc: nay - 20 * PHUT });
    appendFileSync(log, qua === "ba lượt cùng lần" ? hai + ba : hai);
    await nap(db, khai, { log, luc: nay });
    await doc();
    if (qua === "ba lượt cùng lần") {
      if (ra[0] === "ok") doO.push(ten);
      else assert.deepEqual(ra, ["incomplete"], ten);
      continue;
    }
    await db.query("UPDATE job_step_runs SET started_at = started_at - interval '3 hours', ended_at = ended_at - interval '3 hours' WHERE schedule = $1", [ten]);
    await doc();
    await nap(db, khai, { log, luc: nay });
    await doc();
    appendFileSync(log, ba);
    await nap(db, khai, { log, luc: nay });
    await doc();
    assert.equal((await tt(db, ten))[0], ma ? "failed" : "ok", ten);
    if (ra.includes("ok")) doO.push(ten);
    else assert.deepEqual(ra, ["open", "incomplete", "incomplete", "incomplete"], ten);
  }
  hetO("BT35 lượt thiếu bước mới thành xong", doO);
}

test("BT35-AC-3 bước mới đã từng xuất hiện, dù hỏng: lượt sau dừng trước nó thì open rồi incomplete, không lần nạp nào ok", async () => {
  assert.equal(O_DA_THAY.length, 12);
  await kiemDaThay(napJob);
});

test("BT35-AC-3 lượt trọn chuỗi mới nạp từng dòng: open tới bước mới, rồi ok và không quay về open", async () => {
  const db = await moSo("tungdong");
  for (const [tenDang, d] of Object.entries(DANG)) {
    const log = tepLog();
    const ra = [];
    for (const dong of luot(d.m, [...d.day, ...d.buocMoi], Date.now() - PHUT).trimEnd().split("\n")) {
      appendFileSync(log, `${dong}\n`);
      await napJob(db, lich(d.moi, tenDang), { log });
      ra.push((await tt(db, tenDang)).join());
    }
    assert.deepEqual(ra, [...Array(ra.length - 1).fill("open"), "ok"], tenDang);
  }
});

test("BT35-AC-3 chiều đỏ: bỏ điều kiện «chưa bước mới nào từng xuất hiện», tính theo sổ và tính theo lần nạp", async () => {
  const cau = "BT35 lượt thiếu bước mới thành xong";
  const tru = (loc) => O_DA_THAY.filter((o) => loc(o[1] === "ba lượt cùng lần")).map((o) => tenO(...o));
  assert.deepEqual(await phaiDo(kiemDaThay(await ban({ nap: ["      daCoBuocMoi,\n", ""] })), cau), tru((ba) => !ba));
  assert.deepEqual(await phaiDo(kiemDaThay(await ban({ gom: ["if (buocMoi.has(r.step)) dang.conChuoiCu = false;", ""] })), cau), tru((ba) => ba));
});

// ---- AC-5 ----

/** Mọi nhật ký dựng của ba tiêu chí trên: [tên, khai báo mới, chữ]. */
function moiNhatKy() {
  const t = Math.floor((Date.now() - 400 * PHUT) / 1000) * 1000;
  const ra = [];
  for (const [ten, d] of Object.entries(DANG)) {
    const du = [...d.day, ...d.buocMoi];
    for (const [tenSau, sau] of Object.entries(LUOT_SAU)) ra.push([`${ten}, lượt sau ${tenSau}`, d.moi, luot(d.m, d.day, t) + luot(d.m, sau(d), t + 25 * PHUT)]);
    ra.push([`${ten}, chỉ một lượt`, d.moi, luot(d.m, d.day, t)]);
    for (const ma of [0, 7]) {
      for (const phut of [60, 130]) ra.push([`${ten}, bước mới phút ${phut} mã ${ma}`, d.moi, luot(d.m, d.day, t) + inDong(d.buocMoi.map((b, i) => [d.m.job, b, ma, i ? 0 : phut * 60, t + phut * PHUT]))]);
      ra.push([`${ten}, bước mới đã thấy mã ${ma}`, d.moi, luot(d.m, du, t, { hong: ma ? N1 : null }) + luot(d.m, d.day, t + 20 * PHUT) + luot(d.m, d.day.slice(0, 1), t + 40 * PHUT)]);
    }
  }
  return ra;
}

test("BT35-AC-5 nạp gộp, nạp từng dòng và nạp lại ra cùng mã lượt, cùng trạng thái; nạp lại thêm 0 dòng", async () => {
  const db = await moSo("ondinh");
  const ds = moiNhatKy();
  assert.equal(ds.length, 27);
  for (const [ten, khai, chu] of ds) {
    const [gop, tung] = [`${ten} gộp`, `${ten} từng dòng`];
    const log = tepLog(chu);
    await napJob(db, lich(khai, gop), { log });
    const mau = await cacLuot(db, gop);
    assert.equal((await napJob(db, lich(khai, gop), { log })).them, 0, ten);
    assert.deepEqual(await cacLuot(db, gop), mau, `${ten}: nạp lại`);
    const dan = tepLog();
    for (const dong of chu.trimEnd().split("\n")) {
      appendFileSync(dan, `${dong}\n`);
      await napJob(db, lich(khai, tung), { log: dan, luc: Date.parse(/ luc (\S+)$/.exec(dong)[1]) });
    }
    assert.equal((await napJob(db, lich(khai, tung), { log: dan })).them, 0, ten);
    assert.deepEqual(await cacLuot(db, tung), mau, `${ten}: nạp từng dòng`);
  }
});

async function kiemKhongRut(nap) {
  const db = await moSo("khongrut");
  const d = DANG["dạng ngắn S02"];
  const nay = Date.now();
  const log = tepLog(luot(d.m, d.day, nay - 10 * PHUT));
  await nap(db, lich(d.cu, "s02"), { log, luc: nay });
  assert.deepEqual(await tt(db, "s02"), ["ok"]);
  for (let i = 0; i < 3; i += 1) {
    await nap(db, lich(d.moi, "s02"), { log, luc: nay + i * PHUT });
    const [ra] = await tt(db, "s02");
    if (ra !== "ok") throw new Error(`BT35 xong rồi rút lại: ${ra}`);
  }
}
const BON = CS.khai.shortForms[1];
const HAI_KHAI = { "chỉ dạng đủ": CS.khai.shortForms, "cả dạng bốn bước": [CS.khai.shortForms[0], [...BON, N1]] };
async function kiemBonBuoc(nap) {
  const db = await moSo("bonbuoc");
  const DAU = /^bước đo: .*, bỏ trong lượt này$/m;
  const coDau = sinhLogDongBo("vua-do", { lui: 30 * PHUT });
  assert.match(coDau, DAU);
  for (const [ten, ngan] of Object.entries(HAI_KHAI)) for (const [dau, chu] of [["có dấu", coDau], ["không dấu", coDau.replace(DAU, "")]]) {
    const khai = lich(them(CS, [N1], ngan), tenO(ten, dau));
    const log = tepLog(chu);
    const ra = [];
    await nap(db, khai, { log });
    ra.push((await tt(db, khai.schedule))[0]);
    appendFileSync(log, sinhLogDongBo("mot-buoc"));
    await nap(db, khai, { log });
    ra.push((await tt(db, khai.schedule))[0]);
    if (dau === "không dấu" && ra.includes("ok")) throw new Error(`BT35 lượt bốn bước không dấu thành xong: ${khai.schedule}`);
    assert.deepEqual(ra, dau === "có dấu" ? ["ok", "ok"] : ["open", "incomplete"], khai.schedule);
  }
}

test("BT35-AC-5 lượt ngắn S02 đã ok thì khai báo đổi không làm nó mở lại; lượt bốn bước của Đồng bộ máy chủ vẫn cần dòng dấu", async () => {
  await kiemKhongRut(napJob);
  await kiemBonBuoc(napJob);
});

test("BT35-AC-5 chiều đỏ: tắt ô đã kết khi khai báo đổi; bỏ điều kiện đoạn đầu", async () => {
  await phaiDo(kiemKhongRut(await ban({ gom: ["if (luot.daKet && choBuocMoi(", "if (false && choBuocMoi("] })), "BT35 xong rồi rút lại");
  await phaiDo(kiemBonBuoc(await ban({ gom: [" && !cu.some((d) => laDauCua(day, d))", ""] })), "BT35 lượt bốn bước không dấu thành xong");
});
