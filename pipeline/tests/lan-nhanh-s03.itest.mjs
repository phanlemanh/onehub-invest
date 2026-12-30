// lan-nhanh-s03.itest.mjs — PL22 Việc 3 (AC-1, AC-8): lượt nhanh, đối soát đêm, công tắc trên DB dựng từ migration, bộ dựng tin thật.
// COMMIT thật nên chỉ chạy trên cụm dùng một lần, từ chối DB đã có bài S03:
//   bash db/db-thu.sh oneinvest_suite_pl22 --chay-trong node --test pipeline/tests/lan-nhanh-s03.itest.mjs
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";

import pg from "pg";

import { docNhanhS03 } from "../../scripts/lib/canh-bao/nhat-ky-luot.mjs";
import { chayLenh, docCheDo, doiSoat, luot } from "../lan-nhanh-s03.mjs";

const URL_DB = process.env.DATABASE_URL ?? "";
const DIR = mkdtempSync(join(tmpdir(), "pl22-ln-db-"));
let c;
const im = async (fn) => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return await fn(); } finally { console.log = l; console.warn = w; } };

before(async () => {
  assert.ok(URL_DB, "thiếu DATABASE_URL — chạy qua db/db-thu.sh --chay-trong");
  c = new pg.Client({ connectionString: URL_DB });
  await c.connect();
  assert.equal((await c.query("SELECT count(*)::int AS n FROM stg_zalo_posts")).rows[0].n, 0, "DB đã có bài S03: chỉ chạy trên cụm dùng một lần");
  await c.query("INSERT INTO ops_audit (actor, action, env, detail) VALUES ('test:pl22', 'phat-bieu:cat-chuyen', 'local', '{}')");
  await c.query("INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('pl22-thu', 'hanoi', 's03-thu', '{}')");
  await bai("a1", "Bán căn hộ chung cư 2 phòng ngủ 71.3m2 giá 3.95 tỷ tầng 12", "2026-12-20T03:00:00Z");
  await bai("b1", "Bán căn hộ chung cư 3 phòng ngủ 88.1m2 giá 5.15 tỷ", "2026-12-20T04:00:00Z");
});
after(async () => { await c?.end(); rmSync(DIR, { recursive: true, force: true }); });

const bai = (id, text, luc) => c.query(
  `INSERT INTO stg_zalo_posts (post_id, snapshot_id, agent_id, group_name, author_hash, text, posted_at, sender_id, sender_name)
   VALUES ($1, 'pl22-thu', 'openclaw-hook', 'Nhóm PL22', 'agent-pl22', $2, $3, 'u-pl22', 'Người thử')`, [id, text, luc]);
const tin = async () => (await c.query("SELECT offer_id, xmin::text AS x, price_vnd::text AS gia, bedrooms, post_ids FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL ORDER BY offer_id")).rows;
const chay = async (fn) => { const dong = []; const r = await im(() => fn(c, { log: (x) => dong.push(x) })); return { r, dong }; };

test("PL22-V3/luot-hai-lan: lượt đầu dựng tin, lượt hai không bài mới thì ghi 0 và không dòng tin nào bị ghi lại", async () => {
  const mot = await chay(luot);
  assert.equal(mot.r.kq.ghi.tin, 2, "hai bài phải thành hai tin");
  assert.match(mot.dong[0], /^LƯỢT NHANH S03 xong \d{4}-\d\d-\d\dT.*Z: [\d.]+s .* tin ghi 2 /);
  const truoc = await tin();
  const hai = await chay(luot);
  assert.equal(hai.r.kq.ghi.tin, 0);
  assert.equal(hai.r.kq.ghi.phat_bieu, 0);
  assert.equal(hai.r.kq.ghi.phan_xu_het, null);
  assert.deepEqual(await tin(), truoc, "xmin của mọi tin phải đứng yên");
});

test("PL22-V3/luot-bai-moi: một bài mới thì chỉ tin của nó được ghi", async () => {
  await chay(luot);
  const truoc = new Map((await tin()).map((t) => [t.offer_id, t.x]));
  await bai("c1", "Bán căn hộ chung cư 1 phòng ngủ 45.5m2 giá 2.2 tỷ", "2026-12-21T03:00:00Z");
  const r = await chay(luot);
  assert.equal(r.r.kq.ghi.tin, 1);
  const sau = await tin();
  assert.equal(sau.length, 3);
  const moi = sau.filter((t) => !truoc.has(t.offer_id));
  assert.deepEqual(moi.map((t) => t.post_ids), [["c1"]]);
});

test("PL22-AC-8/doi-soat: không lệch in 0, kể cả có bài mới; tin bị sửa mà lượt nhanh không thấy thì in 1 và sửa lại", async () => {
  await chay(luot); // ca chạy một mình cũng phải có tin nền
  const soTin = (await tin()).length;
  const yen = await chay(doiSoat);
  assert.equal(yen.r.khac, 0);
  await bai("d1", "Bán căn hộ chung cư 2 phòng ngủ 60.2m2 giá 3.1 tỷ", "2026-12-22T03:00:00Z");
  const coMoi = await chay(doiSoat);
  assert.equal(coMoi.r.khac, 0, "bài mới không được tính là lệch");
  assert.equal((await tin()).length, soTin + 1);
  const [t] = await tin();
  await c.query("UPDATE sale_offer_records SET bedrooms = 9 WHERE offer_id = $1", [t.offer_id]);
  // Mốc phải qua khỏi các phát biểu vừa sinh, không thì tin ấy nằm trong biên hai giờ và lượt nhanh tự sửa.
  await c.query("UPDATE cloud_sync_ledger_meta SET v = jsonb_set(v::jsonb, '{moc}', to_jsonb(clock_timestamp() + interval '3 hours'))::text WHERE k = 's03_phan_xu'");
  const lech = await chay(doiSoat);
  assert.equal(lech.r.khac, 1);
  assert.match(lech.dong[0], /^ĐỐI SOÁT ĐÊM S03: 1 tin khác/);
  // Bộ đọc của cảnh báo đọc đúng dòng thật: 0 không mở, 1 mở.
  assert.deepEqual([yen, lech].map((x) => docNhanhS03(x.dong.join("\n")).doiSoat?.khac), [0, 1]);
  assert.equal((await tin()).find((x) => x.offer_id === t.offer_id).bedrooms, t.bedrooms);
});

test("PL22-AC-8/cong-tac: vắng là tat; bật nap, từ chối day khi tăng dần tắt và không ghi gì; tắt", async () => {
  const tep = join(DIR, "cloud.env");
  writeFileSync(tep, "CLOUD_SYNC_KIEU=tron\n", { mode: 0o600 });
  const docTep = (chu) => ({ CLOUD_SYNC_KIEU: /^CLOUD_SYNC_KIEU=(.*)$/m.exec(chu)?.[1] });
  const goi = async (...argv) => { const ra = []; const ma = await chayLenh(argv, { dbUrl: URL_DB, tepCauHinh: tep, docTep, log: (x) => ra.push(x), err: (x) => ra.push(x) }); return { ma, ra }; };
  const dem = async () => (await c.query("SELECT count(*)::int AS n FROM ops_audit WHERE action = 's03:lan-nhanh'")).rows[0].n;
  assert.deepEqual(await goi("che-do"), { ma: 0, ra: ["tat"] });
  assert.equal((await goi("bat", "--toi", "nap", "--ly-do", "thử")).ma, 0);
  assert.equal(await docCheDo(c), "nap");
  const truoc = await dem();
  const tc = await goi("bat", "--toi", "day", "--ly-do", "thử");
  assert.equal(tc.ma, 2);
  assert.match(tc.ra[0], /tăng dần đang tắt/);
  assert.equal(await dem(), truoc, "bị từ chối thì không được ghi dòng nào");
  writeFileSync(tep, "CLOUD_SYNC_KIEU=tang-dan\n");
  assert.equal((await goi("bat", "--toi", "day", "--ly-do", "thử")).ma, 0);
  assert.equal(await docCheDo(c), "day");
  assert.equal((await goi("xem")).ma, 0);
  assert.equal((await goi("tat", "--ly-do", "thử")).ma, 0);
  assert.equal(await docCheDo(c), "tat");
  await c.query("INSERT INTO ops_audit (actor, action, env, detail) VALUES ('x', 's03:lan-nhanh', 'local', '{\"che_do\":\"la\"}')");
  assert.equal(await docCheDo(c), "tat", "giá trị lạ là tắt");
});
