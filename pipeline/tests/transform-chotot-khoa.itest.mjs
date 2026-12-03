// PL38 AC-6, AC-7 — khoá giữa lượt nhỏ và lượt đầy đủ, lỗi giữa chừng. Tiến trình thật, CHỈ trong cụm dùng một lần:
//   bash db/db-thu.sh oneinvest_suite_pl38k --chay-trong node --test --test-concurrency=1 pipeline/tests/transform-chotot-khoa.itest.mjs
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { KHOA_S06 } from "../transform-chotot.mjs";
import { chup, gieoNen, moClient, PIPE, tin, TEN_NGUON_GIA, TRONG_CUM } from "./pl38-gieo.mjs";

let c;
before(async () => { if (TRONG_CUM) c = await moClient(); });
after(async () => { await c?.end(); });
const t = (ten, fn) => test(ten, { skip: !TRONG_CUM && "chỉ chạy dưới --chay-trong", timeout: 300_000 }, fn);
test("PL38 chạy trong cụm dùng một lần", () => assert.ok(TRONG_CUM));

const TEP = join(PIPE, "transform-chotot.mjs");
/** Mở tiến trình; trả { p, xong: Promise<{ ma, ra }> }. */
function mo(args, tep = TEP) {
  const p = spawn(process.execPath, [tep, ...args], { env: process.env });
  let ra = "";
  p.stdout.on("data", (d) => { ra += d; });
  p.stderr.on("data", (d) => { ra += d; });
  return { p, xong: new Promise((ok) => p.on("close", (ma) => ok({ ma, ra }))) };
}
const nho = (tep) => mo(["--phan-moi"], tep).xong;
const cho = (ms) => new Promise((r) => setTimeout(r, ms));
async function gieo() { await gieoNen(c); await tin(c, 1); await tin(c, 2, { loai: "s", gia: 3e9 }); }
/** Một phiên giữ khoá tư vấn, trả hàm nhả. */
async function giuKhoa() {
  const g = await moClient();
  await g.query("SELECT pg_advisory_lock($1)", [KHOA_S06]);
  return () => g.end();
}
async function voiBanSao(thay, fn) {
  let ma = readFileSync(TEP, "utf8");
  for (const [cu, moi] of thay) { assert.ok(ma.includes(cu), `đột biến không khớp: «${cu}»`); ma = ma.replace(cu, () => moi); }
  const sao = TEP.replace(/\.mjs$/, `.dotbien-khoa-${process.pid}.mjs`);
  writeFileSync(sao, ma);
  try { return await fn(sao); } finally { unlinkSync(sao); }
}

t("PL38-AC-6 khoá bị giữ: lượt nhỏ nhường, thoát 0, không ghi", async () => {
  await gieo();
  const nha = await giuKhoa();
  const truoc = await chup(c);
  const r = await nho();
  assert.equal(r.ma, 0, r.ra);
  assert.match(r.ra, /nhường lượt đầy đủ/);
  assert.deepEqual(await chup(c), truoc);
  await nha();
});
t("PL38-AC-6 đỏ: bản sao không xin khoá vẫn ghi khi khoá bị giữ", async () => {
  await gieo();
  const nha = await giuKhoa();
  const r = await voiBanSao([["SELECT pg_try_advisory_lock($1) AS co", "SELECT $1::int IS NOT NULL AS co"]], (sao) => nho(sao));
  assert.equal(r.ma, 0, r.ra);
  assert.ok(Object.keys((await chup(c)).tin).length > 0, "bản sao phải ghi, để ca nhường ở trên là phép đo thật");
  await nha();
});
t("PL38-AC-6 lượt đầy đủ chờ khoá rồi chạy trọn", async () => {
  await gieo();
  const nha = await giuKhoa();
  const d = mo([]);
  await cho(3000);
  assert.equal(d.p.exitCode, null, "lượt đầy đủ phải đang chờ");
  assert.equal(Object.keys((await chup(c)).tin).length, 0, "chờ mà đã ghi");
  await nha();
  const r = await d.xong;
  assert.equal(r.ma, 0, r.ra);
  assert.equal(Object.keys((await chup(c)).tin).length, 2);
});
t("PL38-AC-6 tiến trình giữ khoá bị giết thì lượt kế lấy được khoá", async () => {
  await gieo();
  const p = spawn(process.execPath, ["--input-type=module", "-e",
    `import pg from "pg"; const c = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c.connect();
     await c.query("SELECT pg_advisory_lock(${KHOA_S06})"); console.log("giu"); setInterval(() => {}, 1000);`], { cwd: PIPE, env: process.env });
  await new Promise((ok) => p.stdout.once("data", ok));
  assert.match((await nho()).ra, /nhường/);
  p.kill("SIGKILL");
  await new Promise((ok) => p.on("close", ok));
  await cho(1000);
  const r = await nho();
  assert.equal(r.ma, 0, r.ra);
  assert.match(r.ra, /2 tin/);
});

async function kiemLoi(loi, go, tep) {
  const truoc = await chup(c);
  const hoan = await loi();
  const r = await nho(tep);
  const sau = await chup(c);
  await hoan();
  assert.notEqual(r.ma, 0, `phải thoát khác 0: ${r.ra}`);
  assert.deepEqual(sau, truoc, "PL38-AC-7 lỗi mà vẫn ghi");
  await go?.();
  const l = await nho();
  assert.equal(l.ma, 0, l.ra);
  return r;
}
const phanXuNem = async () => {
  await c.query(`CREATE FUNCTION pl38_nem() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'pl38 cấy lỗi'; END $$`);
  await c.query("CREATE TRIGGER pl38_nem BEFORE INSERT ON field_assertions FOR EACH ROW EXECUTE FUNCTION pl38_nem()");
  return () => c.query("DROP TRIGGER pl38_nem ON field_assertions; DROP FUNCTION pl38_nem()");
};
t("PL38-AC-7 bước sau ném: không ghi dòng nào, lượt kế ghi đủ", async () => {
  await gieo();
  await kiemLoi(phanXuNem);
  assert.equal(Object.keys((await chup(c)).tin).length, 2);
});
t("PL38-AC-7 đỏ: bản sao bỏ BEGIN thì lỗi để lại dòng dở", async () => {
  await gieo();
  await assert.rejects(voiBanSao([['await client.query("BEGIN");', ""], ['await client.query("COMMIT");', ""]], (sao) => kiemLoi(phanXuNem, null, sao)), /PL38-AC-7/);
});
t("PL38-AC-7 khoá dòng quá 10 giây", async () => {
  await gieo();
  const g = await moClient();
  const r = await kiemLoi(async () => {
    await g.query("BEGIN");
    await g.query("LOCK TABLE sale_offer_records IN SHARE ROW EXCLUSIVE MODE");
    return async () => { await g.query("ROLLBACK"); };
  });
  await g.end();
  assert.match(r.ra, /lock timeout/);
  assert.equal(Object.keys((await chup(c)).tin).length, 2);
});
t("PL38-AC-7 quá trần 50 ô mang tên nguồn", async () => {
  await gieoNen(c);
  for (let i = 0; i < 51; i++) await tin(c, 500 + i, { payload: { block: `Toà ${TEN_NGUON_GIA}` } });
  const r = await kiemLoi(async () => async () => {}, async () => {
    for (let i = 0; i < 51; i++) await tin(c, 500 + i, { payload: {} });
  });
  assert.match(r.ra, /vượt trần 50/);
  assert.equal(Object.keys((await chup(c)).tin).length, 51);
});
