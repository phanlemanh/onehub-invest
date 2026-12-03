// PL38 AC-10 — lệnh đo trên bộ mồi. bash db/db-thu.sh oneinvest_suite_pl38o --chay-trong node --test … pipeline/tests/do-s06-cho-thanh-tin.itest.mjs
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { do_, MAU_IT_NHAT } from "../scripts/do-s06-cho-thanh-tin.mjs";
import { banSao, gieoNen, moClient, tin, TRONG_CUM } from "./pl38-gieo.mjs";

let c;
before(async () => { if (TRONG_CUM) c = await moClient(); });
after(async () => { await c?.end(); });
const t = (ten, fn) => test(ten, { skip: !TRONG_CUM && "chỉ chạy dưới --chay-trong", timeout: 120_000 }, fn);
test("PL38 chạy trong cụm dùng một lần", () => assert.ok(TRONG_CUM));
const TU = new Date(Date.now() - 6 * 3_600_000);
const thu = (id, phut) => c.query("UPDATE stg_chotot_ads SET captured_at = now() - make_interval(mins => $2) WHERE list_id = $1", [id, phut]);
/** Tin đã thành tin: phát biểu ghi `sau` phút kể từ lúc thu. */
async function thanh(id, phut, sau) {
  await tin(c, id); await thu(id, phut);
  await c.query(`INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen, source, originating_system_key) VALUES ($1, 'rent_lt', now(), now(), 'S06', $2)`, [`pl38-${id}`, String(id)]);
  await c.query(`INSERT INTO field_assertions (subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at, created_at)
    VALUES ($1, 'bedrooms', '2', 'fact', 'source_field', 'thử', 'rooms', '{}', now(), now() - make_interval(mins => $2))`, [`S06:${id}`, phut - sau]);
}
async function mau(sau = 5) { for (let i = 0; i < MAU_IT_NHAT; i++) await thanh(1000 + i, 120, sau); }
/** Lượt thu đủ: snapshot khác, tin thành tin `phut` phút trước. */
async function luotDu(id, phut) {
  await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('pl38-du', 'hcmc', 'chotot', '{"coverage":{"notes":["hcmc"]}}') ON CONFLICT DO NOTHING`);
  await thanh(id, phut + 5, 5);
  await c.query("UPDATE stg_chotot_ads SET snapshot_id = 'pl38-du' WHERE list_id = $1", [id]);
}
t("PL38-AC-10 đếm đúng tin kẹt của lượt đuôi", async () => {
  await gieoNen(c); await mau();
  await tin(c, 1); await thu(1, 16);          // kẹt
  await tin(c, 2); await thu(2, 14);          // chưa quá 15 phút
  await tin(c, 3, { gia: 0 }); await thu(3, 60);
  await luotDu(4, 180);
  await tin(c, 5); await thu(5, 60);
  await c.query("UPDATE stg_chotot_ads SET snapshot_id = 'pl38-du' WHERE list_id = 5"); // lượt quét đủ
  const k = await do_(c, { tu: TU });
  assert.deepEqual([k.ket, k.mau, k.ma], [1, MAU_IT_NHAT, 1], JSON.stringify(k));
});
t("PL38-AC-10 đạt, quá trần p90, chưa đủ mẫu, lượt đầy đủ vừa chạy", async () => {
  await gieoNen(c); await mau();
  assert.equal((await do_(c, { tu: TU })).ma, 0);
  await luotDu(4, 30);
  assert.equal((await do_(c, { tu: TU })).ma, 3, "lượt đầy đủ trong 1 giờ");
  await gieoNen(c); await mau(40);
  assert.equal((await do_(c, { tu: TU })).ma, 1, "p90 quá 10 phút");
  await gieoNen(c);
  assert.equal((await do_(c, { tu: TU })).ma, 3, "0 tin đuôi sau mốc");
});
t("PL38-AC-10 phiên chỉ đọc", async () => {
  await gieoNen(c);
  const cau = [];
  await do_({ query: (q, ...a) => { cau.push(String(q)); return c.query(q, ...a); } }, { tu: TU });
  assert.equal(cau[0], "BEGIN READ ONLY");
});
t("PL38-AC-10 đỏ: bản sao bỏ mốc 15 phút", async () => {
  await gieoNen(c); await mau();
  await tin(c, 2); await thu(2, 14);
  const M = await banSao("scripts/do-s06-cho-thanh-tin.mjs", [["AND s.captured_at < now() - interval '${PHUT_KET} minutes'", ""]]);
  assert.equal((await do_(c, { tu: TU })).ket, 0);
  assert.equal((await M.do_(c, { tu: TU })).ket, 1);
});
