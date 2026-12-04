// db-thu-khong-treo.test.mjs — hồ sơ _acceptance/db-thu-khong-treo: dựng DB thử không đỏ oan vì mở cùng lúc và không treo khi đỏ.
// Không Postgres: máy chủ giả ở tiến trình riêng trả lời lệch nhịp và ghi sổ kết nối, câu lệnh. Mã đo là db-thu-dbv.mjs THẬT, chép vào
// cây tạm vì nó gọi scripts/ci-db-init.mjs theo vị trí của chính nó; trong cây tạm bước dựng lược đồ là lệnh ngủ.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

const GOC = join(import.meta.dirname, "../..");
const DBV = readFileSync(join(import.meta.dirname, "db-thu-dbv.mjs"), "utf8");
const tam = [];
after(() => { for (const d of tam) rmSync(d, { recursive: true, force: true }); });

const MAY_CHU = `
import net from "node:net";
const m = (t, b = Buffer.alloc(0)) => { const h = Buffer.alloc(5); h.write(t); h.writeInt32BE(b.length + 4, 1); return Buffer.concat([h, b]); };
const R = m("R", Buffer.alloc(4)), Z = m("Z", Buffer.from("I")), C = m("C", Buffer.from("OK\\0"));
const tre = (f) => setTimeout(f, Math.random() * 6);
net.createServer((s) => {
  console.log("MO"); let dau = true;
  s.on("error", () => {}); s.on("close", () => console.log("DONG"));
  s.on("data", (d) => {
    if (dau) {
      dau = false;
      // TRE_NOI=<đuôi tên DB>: trả lời bắt tay của kết nối tới DB ấy sau TRE_NOI_MS — giữ kết nối «đang mở dở» (AC-4).
      const db = /database\0([^\0]+)/.exec(String(d))?.[1] ?? "";
      const cham = process.env.TRE_NOI && db.endsWith(process.env.TRE_NOI);
      (cham ? (f) => setTimeout(f, Number(process.env.TRE_NOI_MS)) : tre)(() => s.writable && s.write(Buffer.concat([R, Z])));
      return;
    }
    if (d[0] === 0x58) { s.end(); return; }
    if (d[0] === 0x51) { console.log("SQL " + d.subarray(5, d.length - 1)); tre(() => s.writable && s.write(Buffer.concat([C, Z]))); }
  });
}).listen(0, "127.0.0.1", function () { console.log("CONG " + this.address().port); });`;

/** Chạy `than` (mã của một tệp test) trong cây tạm với db-thu-dbv.mjs (qua `sua`) và bước dựng lược đồ `init`; tối đa `tran` ms. */
async function chay(than, { sua = (s) => s, init = "await new Promise((r) => setTimeout(r, 600));", tran = 15_000, env = {}, mayChu = {} } = {}) {
  const t = mkdtempSync(join(tmpdir(), "db-thu-treo-"));
  tam.push(t);
  for (const d of ["pipeline/scripts", "scripts", "db/migrations"]) mkdirSync(join(t, d), { recursive: true });
  symlinkSync(realpathSync(join(GOC, "pipeline/node_modules")), join(t, "pipeline/node_modules"));
  writeFileSync(join(t, "pipeline/scripts/db-thu-dbv.mjs"), sua(DBV));
  writeFileSync(join(t, "scripts/ci-db-init.mjs"), init);
  writeFileSync(join(t, "pipeline/scripts/ca.mjs"), `
import { after, before, test } from "node:test";
import pg from "pg";
import * as dbv from "./db-thu-dbv.mjs";
const TEN = (k) => "oneinvest_dbv_treo_" + k, K = ["a", "b", "c", "d", "e", "f"];
test("ca", () => { console.log("CA-CHAY"); });
${than}`);
  writeFileSync(join(t, "may-chu.mjs"), MAY_CHU);
  const mc = spawn(process.execPath, [join(t, "may-chu.mjs")], { env: { ...process.env, ...mayChu }, stdio: ["ignore", "pipe", "inherit"] });
  let so = "";
  mc.stdout.on("data", (d) => { so += d; });
  try {
    while (!/CONG \d+/.test(so)) await new Promise((r) => setTimeout(r, 20));
    const t0 = Date.now();
    const p = spawn(process.execPath, [join(t, "pipeline/scripts/ca.mjs")], {
      env: { ...process.env, NODE_TEST_CONTEXT: "", DBV_PG_SERVER: `postgres://a:a@localhost:${so.match(/CONG (\d+)/)[1]}`, ...env },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let ra = "";
    p.stdout.on("data", (d) => { ra += d; });
    p.stderr.on("data", (d) => { ra += d; });
    let treo = false;
    const hen = setTimeout(() => { treo = true; p.kill("SIGKILL"); }, tran);
    const ma = await new Promise((r) => p.on("close", r));
    clearTimeout(hen);
    await new Promise((r) => setTimeout(r, 150));
    const ten = (kieu) => [...new Set([...so.matchAll(new RegExp(`SQL ${kieu} (\\S+)`, "g"))].map((x) => x[1]))].sort();
    const dong = so.split("\n");
    /** DB được tạo mà câu cuối chạm tới nó không phải DROP. */
    const sot = ten("CREATE DATABASE").filter((n) => !/^SQL DROP/.test(dong.filter((l) => l.startsWith("SQL ") && l.split(/\s+/).includes(n)).at(-1)));
    const soTep = join(t, "scripts/so.txt");
    return { so: existsSync(soTep) ? readFileSync(soTep, "utf8") : "", ma, treo, ra, ms: Date.now() - t0, mo: dong.filter((l) => l === "MO").length, dong: dong.filter((l) => l === "DONG").length, tao: ten("CREATE DATABASE"), sot };
  } finally { mc.kill("SIGKILL"); }
}

// Kiểu cũ của năm tệp: mở cùng lúc, nhớ kết nối sau khi mở.
const KIEU_CU = `
const db = {};
const moDb = async (k) => { const c = new pg.Client({ connectionString: await dbv.taoDbThu(TEN(k)) }); await c.connect(); db[k] = c; };
before(async () => { await Promise.all(K.map(moDb)); });
after(async () => { for (const [k, c] of Object.entries(db)) { await c.end().catch(() => {}); await dbv.xoaDbThu(TEN(k)); } });`;
const kieuMoi = (truocMoi = "", opt = "") => `
const kho = dbv.khoDbThu();
before(async () => { for (const k of K) { ${truocMoi} await kho.noi(await kho.tao(TEN(k))); } }${opt});
after(async () => { await kho.dong(); });`;
/** Bản db-thu-dbv trước hàng này: bước dựng lược đồ chặn vòng sự kiện. */
const chanVong = (s) => {
  const m = s.match(/const p = chayTep\([\s\S]*?await p;/);
  assert.ok(m, "khuôn đột biến chặn vòng sự kiện không khớp db-thu-dbv.mjs");
  return s.replace(m[0], `execFileSync(process.execPath, [join(GOC, "scripts/ci-db-init.mjs"), "--migrations", dir], { env: { ...process.env, DATABASE_URL: url }, stdio: ["ignore", "pipe", "pipe"] });`);
};
const sach = (r, ten) => {
  assert.equal(r.treo, false, `${ten}: treo quá trần\n${r.ra}`);
  assert.equal(r.mo, r.dong, `${ten}: mở ${r.mo} kết nối, đóng ${r.dong}`);
  assert.deepEqual(r.sot, [], `${ten}: sót DB`);
};

// Đối chứng cấy (vòng 1 M5 04/12): chặn vòng sự kiện tự gây ETIMEDOUT tuỳ nhịp máy — 0/7 trên M5, 0/3 trên Mac mini 04/12 dù 8/8
// lúc dò. Ca này cấy đúng lỗi ấy vào một DB nên luôn tái hiện phần hỏng thật của kiểu cũ: Promise.all đỏ sớm, after() chạy, các DB
// còn lại mở kết nối muộn không ai đóng → tiến trình treo.
test("DTT-AC-1 đối chứng đỏ: bản cũ mở cùng lúc, một DB đỏ ETIMEDOUT (cấy) → kết nối mở muộn không ai đóng, treo", async () => {
  const cay = (s) => { const m = s.replace("export async function taoDbThu(ten, { signal, ...opts } = {}) {", '$&\n  if (ten.endsWith("_b")) throw Object.assign(new Error("connect ETIMEDOUT (cấy)"), { code: "ETIMEDOUT" });'); assert.notEqual(m, s); return m; };
  const r = await chay(KIEU_CU, { sua: (s) => cay(chanVong(s)), tran: 12_000 });
  assert.equal(r.treo, true, `kiểu cũ không treo: mã ${r.ma}\n${r.ra}`);
});
for (let i = 1; i <= 3; i++) test(`DTT-AC-1 mở cùng lúc trên bản mới, lần ${i}: xanh, tự thoát`, async () => {
  const r = await chay(KIEU_CU);
  assert.equal(r.ma, 0, r.ra);
  assert.match(r.ra, /CA-CHAY/);
  sach(r, "mở cùng lúc");
});
test("DTT-AC-2 kho mở lần lượt: xanh, đóng và xoá đủ sáu DB", async () => {
  const r = await chay(kieuMoi());
  assert.equal(r.ma, 0, r.ra);
  assert.equal(r.tao.length, 6);
  sach(r, "kho");
});
for (const [ten, cu, moi, mau] of [
  ["không xoá DB", "for (const t of ten) await xoaDbThu(t).catch((e) => loi.push(e));", "", /sót DB/],
  ["không đóng kết nối", "c.on(\"error\", () => {}); await c.end().catch(() => {});", "", /treo quá trần|đóng/],
]) test(`DTT-AC-2 đối chứng đỏ: kho ${ten} thì bị bắt`, async () => {
  const r = await chay(kieuMoi(), { sua: (s) => { assert.ok(s.includes(cu), `khuôn «${cu}» không khớp`); return s.replace(cu, moi); } });
  assert.throws(() => sach(r, "đột biến"), mau);
});
test("DTT-AC-2 đòi mở sáu cùng lúc qua kho: vẫn dựng lần lượt; kho bỏ hàng đợi thì thấy chồng nhau", async () => {
  const than = `const kho = dbv.khoDbThu();
before(async () => { await Promise.all(K.map(async (k) => kho.noi(await kho.tao(TEN(k))))); });
after(async () => { await kho.dong(); });`;
  const init = `import { appendFileSync } from "node:fs"; const f = new URL("./so.txt", import.meta.url);
appendFileSync(f, "V"); await new Promise((r) => setTimeout(r, 300)); appendFileSync(f, "R");`;
  const so = async (o) => { const r = await chay(than, { init, ...o }); assert.equal(r.ma, 0, r.ra); return r.so; };
  assert.equal(await so({}), "VR".repeat(6));
  assert.match(await so({ sua: (s) => { const m = s.replace("const p = hang.then(() => {", "const p = Promise.resolve().then(() => {"); assert.notEqual(m, s); return m; } }), /VV/);
});
test("DTT-AC-3 cấy lỗi giữa chừng (DB thứ tư): đỏ đúng lỗi cấy, tự thoát, không sót", async () => {
  const r = await chay(kieuMoi(`if (k === "d") throw new Error("LOI-CAY");`));
  assert.equal(r.ma, 1, r.ra);
  assert.match(r.ra, /LOI-CAY/);
  assert.equal(r.tao.length, 3);
  sach(r, "cấy lỗi");
});
test("DTT-AC-3 bước dựng lược đồ đứng mãi: đỏ ở trần giờ, gọi tên DB, tự thoát", async () => {
  const r = await chay(kieuMoi(), { init: "setInterval(() => {}, 1000);", env: { DBV_TRAN_MS: "2000" } });
  assert.equal(r.ma, 1, r.ra);
  assert.match(r.ra, /taoDbThu oneinvest_dbv_treo_a: dựng lược đồ quá 2000 ms/);
  assert.ok(r.ms < 8_000, `${r.ms} ms`);
  sach(r, "đứng mãi");
});
test("DTT-AC-3 ép trần 1 ms: chỉ bước dựng lược đồ quá trần, CREATE và DROP vẫn chạy, không sót; trần chung thì bị bắt", async () => {
  const o = { env: { DBV_TRAN_MS: "1" } };
  const r = await chay(kieuMoi(), o);
  assert.equal(r.ma, 1, r.ra);
  assert.match(r.ra, /dựng lược đồ quá 1 ms/);
  assert.equal(r.tao.length, 1);
  sach(r, "ép trần");
  const cu = await chay(kieuMoi(), { ...o, sua: (s) => { const m = s.replace("query_timeout: TRAN_QT_MS + 5_000", "query_timeout: TRAN_MS"); assert.notEqual(m, s); return m; } });
  assert.doesNotMatch(cu.ra, /dựng lược đồ quá 1 ms/);
});
test("DTT-AC-3 một DB không xoá được: các DB khác vẫn được xoá và after() đỏ; dừng ở lỗi đầu thì bị bắt", async () => {
  const hong = (s) => { const m = s.replace("export async function xoaDbThu(ten) {", '$&\n  if (ten.endsWith("_a")) throw new Error("KHONG-XOA");'); assert.notEqual(m, s); return m; };
  const r = await chay(kieuMoi(), { sua: hong });
  assert.equal(r.ma, 1, r.ra);
  assert.match(r.ra, /1 DB thử không xoá được/);
  assert.deepEqual(r.sot, ["oneinvest_dbv_treo_a"]);
  const cu = await chay(kieuMoi(), { sua: (s) => { const m = hong(s).replace("await xoaDbThu(t).catch((e) => loi.push(e));", "await xoaDbThu(t);"); return m; } });
  assert.equal(cu.sot.length, 6);
});
const NOI_MUON = { init: "", mayChu: { TRE_NOI: "_a", TRE_NOI_MS: "3000" } };
test("DTT-AC-4 before() hết giờ khi đang mở dở (lúc dựng, lúc nối): after() huỷ, đóng kết nối mở muộn, xoá DB", async () => {
  const r = await chay(kieuMoi("", ", { timeout: 1500 }"));
  assert.equal(r.ma, 1, r.ra);
  assert.ok(r.tao.length >= 2 && r.tao.length < 6, `phải đang mở dở: ${r.tao}`);
  assert.ok(r.ms < 8_000, `${r.ms} ms`);
  sach(r, "mở muộn");
  // DB đầu dựng xong ngay, bắt tay của kết nối tới nó trả lời sau 3 giây: trần 1,5 giây rơi đúng lúc kho.noi() đang chờ.
  const n = await chay(kieuMoi("", ", { timeout: 1500 }"), NOI_MUON);
  assert.equal(n.ma, 1, n.ra);
  assert.deepEqual(n.tao, ["oneinvest_dbv_treo_a"], "phải dừng khi đang nối DB đầu");
  assert.ok(n.ms < 8_000, `${n.ms} ms`);
  sach(n, "kết nối tới muộn");
});
test("DTT-AC-4 đối chứng đỏ: kho không huỷ và không nhớ kết nối thì cùng ca hết giờ bị bắt (lúc dựng, lúc nối)", async () => {
  const r = await chay(kieuMoi("", ", { timeout: 1500 }"), {
    sua: (s) => { const m = s.replace("noi.add(c);", "").replace('huy.abort(new Error("kho DB thử đã đóng"));\n      await hang;', ""); assert.notEqual(m, s); return m; },
  });
  assert.throws(() => sach(r, "đột biến"), /treo quá trần|đóng|sót DB/);
  const NHO = "noi.add(c);", CHAN = "if (huy.signal.aborted) { await c.end().catch(() => {}); huy.signal.throwIfAborted(); }";
  const n = await chay(kieuMoi("", ", { timeout: 1500 }"), { ...NOI_MUON, sua: (s) => {
    assert.ok(s.includes(NHO) && s.includes(CHAN), "khuôn đột biến không khớp");
    return s.replace(NHO, "").replace(CHAN, "");
  } });
  assert.throws(() => sach(n, "đột biến nối"), /treo quá trần|đóng/);
});

/** Chỗ dựng nhiều DB thử cùng lúc trong một tệp test: `Promise.all(` mà đối số gọi taoDbThu, moDb hay kho.tao. */
const cungLuc = (s) => [...s.matchAll(/Promise\.all(?:Settled)?\(([\s\S]{0,400}?)\);/g)].filter((m) => /\b(?:taoDbThu|moDb)\b|\bkho\.tao\b|\btao\(/.test(m[1])).length;
test("DTT-AC-5 không tệp test nào dựng nhiều DB thử cùng lúc (quét pipeline, app, scripts)", () => {
  assert.equal(cungLuc('await Promise.all([taoDbThu(TEN("a")), moDb("b")]);'), 1, "đối chứng: phép quét phải thấy kiểu cũ");
  assert.equal(cungLuc(KIEU_CU), 1, "đối chứng: phép quét phải thấy Promise.all(K.map(moDb))");
  assert.equal(cungLuc("await Promise.all(K.map(kho.tao));"), 1, "đối chứng: phép quét phải thấy hàm truyền thẳng");
  const tep = ["pipeline/scripts", "pipeline/tests", "pipeline", "app/tests", "scripts"].flatMap((d) => readdirSync(join(GOC, d))
    .filter((f) => /test\.(mjs|ts|tsx)$/.test(f) && f !== "db-thu-khong-treo.test.mjs").map((f) => join(d, f)));
  assert.ok(tep.length > 100, `quét ${tep.length} tệp`);
  assert.deepEqual(tep.filter((f) => cungLuc(readFileSync(join(GOC, f), "utf8"))), []);
});
