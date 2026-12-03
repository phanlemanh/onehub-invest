// PL38 AC-10 — lệnh đo trên bộ mồi. bash db/db-thu.sh oneinvest_suite_pl38o --chay-trong node --test … pipeline/tests/do-s06-cho-thanh-tin.itest.mjs
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { do_, docSoLuot, MAU_IT_NHAT } from "../scripts/do-s06-cho-thanh-tin.mjs";
import { donBo, gieoNen, PIPE, tin, TRONG_CUM } from "./pl38-gieo.mjs";

let c;
after(() => donBo(c));
const t = (ten, fn) => test(ten, { skip: !TRONG_CUM && "chỉ chạy dưới --chay-trong", timeout: 120_000 }, fn);
test("PL38 chạy trong cụm dùng một lần", () => assert.ok(TRONG_CUM));
const PHUT = 60_000;
const thu = (id, phut) => c.query("UPDATE stg_chotot_ads SET captured_at = now() - make_interval(mins => $2) WHERE list_id = $1", [id, phut]);
const dong = (phutTruoc, d) => JSON.stringify({ luc: new Date(Date.now() - phutTruoc * PHUT).toISOString(), ...d });
const tep = () => join(mkdtempSync(join(tmpdir(), "pl38-so-")), "so.jsonl");
/** Bộ mồi: `n` tin đuôi thu 120′ trước, lượt nhỏ ghi sau `sau` phút; một lượt nhỏ mở đầu 300′ trước làm mốc. Trả các dòng nhật ký. */
async function mau({ n = MAU_IT_NHAT, sau = 5 } = {}) {
  const ids = [];
  for (let i = 0; i < n; i++) {
    const id = 1000 + i;
    await tin(c, id); await thu(id, 120);
    await c.query(`INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen, source, originating_system_key) VALUES ($1, 'rent_lt', now(), now(), 'S06', $2)`, [`pl38-${id}`, String(id)]);
    ids.push(String(id));
  }
  return [dong(300, { loai: "nho", list_ids: ["1"] }), dong(120 - sau, { loai: "nho", list_ids: ids })];
}
const DAY = (phut) => dong(phut, { loai: "day-du", moc: "xong" });
/** Chạy CLI thật. */
function cli(dongs, { args = [], tepLenh = join(PIPE, "scripts/do-s06-cho-thanh-tin.mjs") } = {}) {
  const f = tep();
  if (dongs) writeFileSync(f, dongs.map((d) => d + "\n").join(""));
  const r = spawnSync(process.execPath, [tepLenh, ...args], { env: { ...process.env, S06_SO_LUOT: f }, encoding: "utf8" });
  return { ma: r.status, ra: r.stdout + r.stderr };
}
/** Bản sao CLI đột biến trên đĩa trong lúc chạy `fn`. */
async function voiCli(thay, fn) {
  const goc = join(PIPE, "scripts/do-s06-cho-thanh-tin.mjs");
  let ma = readFileSync(goc, "utf8");
  for (const [cu, moi] of thay) { assert.ok(ma.includes(cu), `đột biến không khớp: «${cu}»`); ma = ma.replace(cu, () => moi); }
  const sao = goc.replace(/\.mjs$/, `.dotbien-${process.pid}.mjs`);
  writeFileSync(sao, ma);
  try { return await fn(sao); } finally { unlinkSync(sao); }
}

t("PL38-AC-10 đếm đúng tin kẹt của lượt đuôi", async () => {
  c = await gieoNen(c); const so = await mau();
  await tin(c, 1); await thu(1, 16);          // kẹt
  await tin(c, 2); await thu(2, 14);          // chưa quá 15 phút
  await tin(c, 3, { gia: 0 }); await thu(3, 60);
  await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('pl38-du', 'hcmc', 'chotot', '{"coverage":{"notes":["hcmc"]}}')`);
  await tin(c, 5); await thu(5, 60);
  await c.query("UPDATE stg_chotot_ads SET snapshot_id = 'pl38-du' WHERE list_id = 5"); // lượt quét đủ
  const r = cli(so);
  assert.equal(r.ma, 1, r.ra);
  assert.match(r.ra, /chưa thành tin: 1 \(nền 859\)/);
});
t("PL38-AC-10 lệnh không tham số: mốc là lượt nhỏ đầu tiên, đạt thì thoát 0", async () => {
  c = await gieoNen(c);
  const r = cli(await mau());
  assert.equal(r.ma, 0, r.ra);
  assert.match(r.ra, /mốc bắt đầu: \d{4}-/);
  assert.match(r.ra, /qua lượt nhỏ: 20 tin, trung vị 5\.0′, p90 5\.0′/);
  assert.doesNotMatch(r.ra, /chưa đủ mẫu/);
});
t("PL38-AC-10 quá trần p90 thì thoát 1", async () => {
  c = await gieoNen(c);
  const r = cli(await mau({ sau: 40 }));
  assert.equal(r.ma, 1, r.ra);
});
const THIEU = [
  ["chưa có lượt nhỏ", async () => { await mau(); return [DAY(180)]; }, /chưa đủ mẫu: nhật ký chưa có lượt nhỏ nào/],
  ["nhật ký vắng", async () => { await mau(); return null; }, /chưa đủ mẫu: nhật ký chưa có lượt nhỏ nào/],
  ["19 tin", () => mau({ n: MAU_IT_NHAT - 1 }), /chưa đủ mẫu: cần ít nhất 20 tin, mới có 19/],
  ["tin do lượt đầy đủ ghi, không có tên trong dòng lượt nhỏ", async () => { const s = await mau(); return [s[0], DAY(115)]; }, /chưa đủ mẫu: cần ít nhất 20 tin, mới có 0/],
  ["lượt đầy đủ vừa bắt đầu, không gặp tin mới nào", async () => [...await mau(), dong(30, { loai: "day-du", moc: "bat-dau" })], /chưa đủ mẫu: lượt đầy đủ chạy trong 1 giờ qua/],
];
for (const [ten, gieo, mauCau] of THIEU) t(`PL38-AC-10 chưa đủ mẫu: ${ten}`, async () => {
  c = await gieoNen(c);
  const r = cli(await gieo());
  assert.equal(r.ma, 3, r.ra);
  assert.match(r.ra, mauCau);
});
t("PL38-AC-10 lượt đầy đủ cách hơn 1 giờ không chặn; --tu lấy mốc muộn hơn bỏ tin thu trước mốc; --tu sai thoát 2", async () => {
  c = await gieoNen(c);
  const so = await mau();
  assert.equal(cli([...so, DAY(70)]).ma, 0);
  assert.equal(cli(so, { args: ["--tu", new Date(Date.now() - 60 * PHUT).toISOString()] }).ma, 3);
  assert.equal(cli(so, { args: ["--tu", "hôm qua"] }).ma, 2);
});
t("PL38-AC-10 dòng lượt thật: lượt nhỏ ghi tên tin, lượt đầy đủ ghi bắt đầu và xong, lượt rỗng không ghi", async () => {
  c = await gieoNen(c); await tin(c, 1);
  const f = tep();
  const chay = (...a) => assert.equal(spawnSync(process.execPath, [join(PIPE, "transform-chotot.mjs"), ...a], { env: { ...process.env, S06_SO_LUOT: f } }).status, 0);
  chay("--phan-moi"); chay("--phan-moi"); chay();
  assert.deepEqual(docSoLuot(f).map(({ loai, moc, list_ids }) => ({ loai, moc, list_ids })), [
    { loai: "nho", moc: undefined, list_ids: ["1"] }, { loai: "day-du", moc: "bat-dau", list_ids: undefined }, { loai: "day-du", moc: "xong", list_ids: undefined }]);
});
t("PL38-AC-10 phiên chỉ đọc", async () => {
  c = await gieoNen(c);
  const cau = [];
  await do_({ query: (q, ...a) => { cau.push(String(q)); return c.query(q, ...a); } }, { so: [] });
  assert.equal(cau[0], "BEGIN READ ONLY");
});
const DO = [
  ["bỏ mốc 15 phút", [["AND s.captured_at < now() - interval '${PHUT_KET} minutes'", ""]], async () => { const s = await mau(); await tin(c, 2); await thu(2, 14); return s; }, 0],
  ["không phân biệt lượt đầy đủ", [["gioDayDu !== null && gioDayDu < GIO_CACH", "false"]], async () => [...await mau(), DAY(30)], 3],
  ["tính cả tin không có tên trong lượt nhỏ", [[" AND s.list_id = ANY($2::bigint[])", " AND cardinality($2::bigint[]) >= 0"], ["(gioThanh.get(r.id) - r.captured_at.getTime())", "((gioThanh.get(r.id) ?? r.captured_at.getTime()) - r.captured_at.getTime())"]],
    async () => { const s = await mau(); return [s[0], DAY(115)]; }, 3],
  ["thoát 0 khi chưa đủ mẫu", [["process.exit(k.ma);", "process.exit(0);"]], () => mau({ n: 3 }), 3],
];
for (const [ten, thay, gieo, dung] of DO) t(`PL38-AC-10 đỏ: bản sao ${ten}`, async () => {
  c = await gieoNen(c);
  const so = await gieo();
  assert.equal(cli(so).ma, dung, "bản thật phải đúng");
  await voiCli(thay, (sao) => assert.notEqual(cli(so, { tepLenh: sao }).ma, dung, "bản sao phải cho kết quả khác"));
});
t("PL38-AC-10 đỏ: bản sao bỏ câu «chưa đủ mẫu»", async () => {
  c = await gieoNen(c);
  const so = await mau({ n: 3 });
  assert.match(cli(so).ra, /chưa đủ mẫu/);
  await voiCli([["if (k.lyDo) console.log(`chưa đủ mẫu: ${k.lyDo}`);", ""]], (sao) => assert.doesNotMatch(cli(so, { tepLenh: sao }).ra, /chưa đủ mẫu/));
});
