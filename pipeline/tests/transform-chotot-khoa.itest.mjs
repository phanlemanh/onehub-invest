// PL38 AC-6, AC-7 — khoá giữa lượt nhỏ và lượt đầy đủ, lỗi giữa chừng. Tiến trình thật, CHỈ trong cụm dùng một lần:
//   bash db/db-thu.sh oneinvest_suite_pl38k --chay-trong node --test --test-concurrency=1 pipeline/tests/transform-chotot-khoa.itest.mjs
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { KHOA_S06 } from "../transform-chotot.mjs";
import { chup, donBo, gieoNen, moClient, PIPE, tin, TEN_NGUON_GIA, TRONG_CUM } from "./pl38-gieo.mjs";

let c;
after(() => donBo(c));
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
async function voiBanSao(thay, fn) {
  let ma = readFileSync(TEP, "utf8");
  for (const [cu, moi] of thay) { assert.ok(ma.includes(cu), `đột biến không khớp: «${cu}»`); ma = ma.replace(cu, () => moi); }
  const sao = TEP.replace(/\.mjs$/, `.dotbien-khoa-${process.pid}.mjs`);
  writeFileSync(sao, ma);
  try { return await fn(sao); } finally { unlinkSync(sao); }
}

/** Nền tranh khoá: tin cũ 201 (tài khoản A, chưa có số), tin mới 1 cùng tài khoản mang số. Lượt nào cũng phải UPDATE dòng 201. */
async function gieoTranh() {
  c = await gieoNen(c);
  await tin(c, 201, { tk: "A" });
  assert.equal((await mo([]).xong).ma, 0);
  await tin(c, 1, { tk: "A", so: "+84900000001" });
}
/** Phiên thứ ba giữ khoá DÒNG 201, trả hàm nhả: lượt đụng dòng ấy sẽ đứng giữa giao dịch, tay vẫn cầm khoá tư vấn. */
async function giuDong() {
  const g = await moClient();
  await g.query("BEGIN");
  const { rowCount } = await g.query("SELECT 1 FROM sale_offer_records WHERE source = 'S06' AND originating_system_key = '201' FOR UPDATE");
  assert.equal(rowCount, 1);
  return async () => { await g.query("ROLLBACK"); await g.end(); };
}
/** Khoá tư vấn KHOA_S06 trong DB của ca: số phiên đang giữ, số phiên đang chờ. */
const khoaTuVan = async () => (await c.query(`SELECT count(*) FILTER (WHERE granted)::int AS giu, count(*) FILTER (WHERE NOT granted)::int AS cho FROM pg_locks
  WHERE locktype = 'advisory' AND objid = $1 AND database = (SELECT oid FROM pg_database WHERE datname = current_database())`, [KHOA_S06])).rows[0];
/** Số phiên đang đứng chờ khoá dòng hay giao dịch. */
const dungDong = async () => (await c.query(`SELECT count(*)::int n FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock' AND wait_event IN ('transactionid', 'tuple')`)).rows[0].n;
async function toi(dk, cau, ms = 8000) {
  for (const t0 = Date.now(); Date.now() - t0 < ms;) { if (await dk()) return; await cho(50); }
  assert.fail(`PL38-AC-6 không thấy: ${cau}`);
}
/** Lượt nhỏ thật đứng giữa giao dịch; lượt đầy đủ thật gọi vào. Đòi lượt đầy đủ CHỜ khoá tư vấn, rồi cả hai xong. */
async function nhoGiuDayDuCho(tepNho = TEP) {
  await gieoTranh();
  const nhaDong = await giuDong();
  try {
    const n = mo(["--phan-moi"], tepNho);
    await toi(async () => (await dungDong()) === 1, "lượt nhỏ đứng ở khoá dòng");
    const d = mo([]);
    await toi(async () => { const k = await khoaTuVan(); return k.giu === 1 && k.cho === 1; }, "lượt nhỏ giữ khoá tư vấn và lượt đầy đủ chờ khoá ấy", 4000);
    assert.deepEqual([n.p.exitCode, d.p.exitCode], [null, null]);
    await nhaDong();
    const [rn, rd] = await Promise.all([n.xong, d.xong]);
    assert.deepEqual([rn.ma, rd.ma], [0, 0], rn.ra + rd.ra);
    assert.match(rn.ra, /lượt nhỏ S06: 1 tin/);
  } finally { await nhaDong().catch(() => {}); }
}
/** Lượt đầy đủ thật đứng giữa chừng; lượt nhỏ thật gọi vào. Đòi lượt nhỏ nhường, thoát 0, không ghi. */
async function dayDuGiuNhoNhuong(tepDayDu = TEP) {
  await gieoTranh();
  const nhaDong = await giuDong();
  let d;
  try {
    d = mo([], tepDayDu);
    await toi(async () => (await dungDong()) === 1, "lượt đầy đủ đứng ở khoá dòng");
    const truoc = await chup(c);
    const r = await Promise.race([nho(), cho(9000).then(() => ({ ma: null, ra: "lượt nhỏ không trả lời trong 9 giây" }))]);
    assert.equal(r.ma, 0, `PL38-AC-6 ${r.ra}`);
    assert.match(r.ra, /nhường lượt đầy đủ/, "PL38-AC-6 lượt nhỏ phải nhường");
    assert.deepEqual(await chup(c), truoc, "PL38-AC-6 nhường mà vẫn ghi");
  } finally { await nhaDong().catch(() => {}); await d?.xong; }
  assert.equal((await d.xong).ma, 0, (await d.xong).ra);
}
t("PL38-AC-6 lượt nhỏ thật giữ khoá, lượt đầy đủ thật chờ rồi chạy trọn", () => nhoGiuDayDuCho());
t("PL38-AC-6 lượt đầy đủ thật giữ khoá, lượt nhỏ thật nhường, thoát 0, không ghi", () => dayDuGiuNhoNhuong());
const XIN_NHO = "SELECT pg_try_advisory_lock($1) AS co";
t("PL38-AC-6 đỏ: lượt nhỏ không xin khoá", () => voiBanSao([[XIN_NHO, "SELECT $1::int IS NOT NULL AS co"]],
  (sao) => assert.rejects(nhoGiuDayDuCho(sao), /PL38-AC-6 không thấy: lượt nhỏ giữ khoá/)));
t("PL38-AC-6 đỏ: lượt nhỏ xin khoá rồi nhả trước khi ghi", () => voiBanSao([["await client.query(\"SET lock_timeout = '10s'\");", "await client.query(\"SET lock_timeout = '10s'\"); await client.query('SELECT pg_advisory_unlock($1)', [KHOA_S06]);"]],
  (sao) => assert.rejects(nhoGiuDayDuCho(sao), /PL38-AC-6 không thấy: lượt nhỏ giữ khoá/)));
t("PL38-AC-6 đỏ: lượt đầy đủ không xin khoá", () => voiBanSao([['await client.query("SELECT pg_advisory_lock($1)", [KHOA_S06]);', ""]],
  (sao) => assert.rejects(dayDuGiuNhoNhuong(sao), /PL38-AC-6 lượt nhỏ không trả lời trong 9 giây/)));
t("PL38-AC-6 đỏ: lượt đầy đủ xin khoá rồi nhả trước khi ghi", () => voiBanSao([['await client.query("SELECT pg_advisory_lock($1)", [KHOA_S06]);', 'await client.query("SELECT pg_advisory_lock($1)", [KHOA_S06]); await client.query("SELECT pg_advisory_unlock($1)", [KHOA_S06]);']],
  (sao) => assert.rejects(dayDuGiuNhoNhuong(sao), /PL38-AC-6 lượt nhỏ không trả lời trong 9 giây/)));
t("PL38-AC-6 lượt đầy đủ thật bị giết khi đang giữ khoá thì lượt kế lấy được khoá", async () => {
  await gieoTranh();
  const nhaDong = await giuDong();
  const d = mo([]);
  await toi(async () => (await dungDong()) === 1, "lượt đầy đủ đứng ở khoá dòng");
  assert.match((await nho()).ra, /nhường/);
  d.p.kill("SIGKILL");
  await d.xong;
  await nhaDong();
  await toi(async () => (await khoaTuVan()).giu === 0, "khoá tư vấn tự nhả");
  const r = await nho();
  assert.equal(r.ma, 0, r.ra);
  // Lượt bị giết đã tự commit tin 1 trước khi đứng: lượt kế chạy được (0 hay 1 tin), không còn nhường.
  assert.doesNotMatch(r.ra, /nhường/);
});

/** Cấy `loi` (trả hàm gỡ), chạy lượt nhỏ: phải thoát khác 0 VÌ lỗi đã cấy, không dòng nào đổi; gỡ rồi chạy lại phải ghi đủ. */
async function kiemLoi({ loi, mauLoi, go, tep, du }) {
  const truoc = await chup(c);
  const hoan = await loi();
  let r, sau;
  try { r = await nho(tep); sau = await chup(c); } finally { await hoan(); }
  assert.notEqual(r.ma, 0, `PL38-AC-7 phải thoát khác 0: ${r.ra}`);
  assert.match(r.ra, mauLoi, "PL38-AC-7 phải hỏng vì lỗi đã cấy");
  assert.deepEqual(sau, truoc, "PL38-AC-7 lỗi mà vẫn ghi");
  await go?.();
  const l = await nho();
  assert.equal(l.ma, 0, l.ra);
  assert.equal(Object.keys((await chup(c)).tin).length, du, "PL38-AC-7 lượt kế phải ghi đủ");
}
/** Trigger ném ở đúng một bước. `so`: số dòng phát biểu S06 đã ghi trong giao dịch lúc ném (chứng bước trước đã chạy). */
const cayTrigger = (dk) => async () => {
  await c.query(`CREATE FUNCTION pl38_nem() RETURNS trigger LANGUAGE plpgsql AS $$ DECLARE n int; BEGIN
      SELECT count(*) INTO n FROM field_assertions WHERE subject_key LIKE 'S06:%' AND retracted_at IS NULL;
      RAISE EXCEPTION 'pl38 cấy lỗi, đã ghi % phát biểu', n; END $$`);
  await c.query(`CREATE TRIGGER pl38_nem BEFORE ${dk} FOR EACH ROW EXECUTE FUNCTION pl38_nem()`);
  return () => c.query(`DROP TRIGGER pl38_nem ON ${dk.split(" ON ")[1]}; DROP FUNCTION pl38_nem()`);
};
const gieoLoi = async () => { c = await gieoNen(c); await tin(c, 1, { so: "+84900000001" }); await tin(c, 2, { loai: "s", gia: 3e9 }); };
const BUOC = {
  "ghi phát biểu": ["INSERT ON field_assertions", /pl38 cấy lỗi, đã ghi 0 phát biểu/],
  "phân xử": ["UPDATE OF bedrooms ON sale_offer_records", /pl38 cấy lỗi, đã ghi [1-9]\d* phát biểu/],
  "gán số": ["UPDATE OF seller_phone ON sale_offer_records", /pl38 cấy lỗi, đã ghi [1-9]\d* phát biểu/],
};
for (const [ten, [dk, mauLoi]] of Object.entries(BUOC)) {
  t(`PL38-AC-7 lỗi ở bước ${ten}: không ghi dòng nào, lượt kế ghi đủ`, async () => {
    await gieoLoi();
    await kiemLoi({ loi: cayTrigger(dk), mauLoi, du: 2 });
  });
  t(`PL38-AC-7 đỏ: lỗi ở bước ${ten}, bản sao bỏ giao dịch để lại dòng dở`, async () => {
    await gieoLoi();
    await voiBanSao([['await client.query("BEGIN");', ""], ['await client.query("COMMIT");', ""]],
      (sao) => assert.rejects(kiemLoi({ loi: cayTrigger(dk), mauLoi, tep: sao, du: 2 }), /PL38-AC-7 lỗi mà vẫn ghi/));
  });
}
const khoaDong = async () => { const nha = await giuDong(); return nha; };
t("PL38-AC-7 phiên khác giữ khoá một dòng quá 10 giây", async () => {
  await gieoTranh();
  await kiemLoi({ loi: khoaDong, mauLoi: /lock timeout/, du: 2 });
});
t("PL38-AC-7 đỏ: bản sao bỏ trần chờ khoá thì không hỏng vì lock timeout", async () => {
  await gieoTranh();
  await voiBanSao([["await client.query(\"SET lock_timeout = '10s'\");", ""], ["SET statement_timeout = '60s'", "SET statement_timeout = '14s'"]],
    (sao) => assert.rejects(kiemLoi({ loi: khoaDong, mauLoi: /lock timeout/, tep: sao, du: 2 }), /PL38-AC-7 phải hỏng vì lỗi đã cấy/));
});
const gieo51 = async () => { c = await gieoNen(c); for (let i = 0; i < 51; i++) await tin(c, 500 + i, { payload: { block: `Toà ${TEN_NGUON_GIA}` } }); };
const go51 = async () => { for (let i = 0; i < 51; i++) await tin(c, 500 + i, { payload: {} }); };
t("PL38-AC-7 quá trần 50 ô mang tên nguồn", async () => {
  await gieo51();
  await kiemLoi({ loi: async () => async () => {}, mauLoi: /vượt trần 50/, go: go51, du: 51 });
});
t("PL38-AC-7 đỏ: bản sao nâng trần tên nguồn thì không hỏng", async () => {
  await gieo51();
  await voiBanSao([["export const TRAN_TEN_NGUON = 50;", "export const TRAN_TEN_NGUON = 5000;"]],
    (sao) => assert.rejects(kiemLoi({ loi: async () => async () => {}, mauLoi: /vượt trần 50/, go: go51, tep: sao, du: 51 }), /PL38-AC-7 phải thoát khác 0/));
});
