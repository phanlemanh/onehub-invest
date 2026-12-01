// noi-du-an-s09-luat.itest.mjs — DA66 the-luat-s09-theo-mau-bam E3 (AC-3) + E4 (AC-4): lệnh luật S09 trên DB thử
// oneinvest_dbv_tl66_<pid> dựng từ db/migrations (db-thu-dbv.mjs), xoá khi xong. Không bao giờ đụng DB `oneinvest`.
// Chạy: node --test --test-concurrency=1 pipeline/scripts/noi-du-an-s09-luat.itest.mjs
// Tên dự án trong fixture là tên giả. Mỗi ca chạy trong một giao dịch rồi ROLLBACK; lệnh luật đi đường SAVEPOINT («ngoai»).
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import pg from "pg";
import { taoDbThu, xoaDbThu } from "./db-thu-dbv.mjs";
import { KIND_GOI_1, SOURCE_ID_DANH_MUC_GOI_1 } from "../lib/s09-danh-ba-can.mjs";
import { buocS09DanhBa } from "../lib/s09-dung.mjs";
import { apTheLuatS09, daoTheLuatS09, dungTheLuatS09 } from "../noi-du-an-s09-luat.mjs";

export const TEN = `oneinvest_dbv_tl66_${process.pid}`;
let db;
const SNAP = "q66__s09-danh-ba__luat";
const T1 = "2026-11-21T00:00:00Z", T2 = "2026-11-21T01:00:00Z";
const TEN_DA = { a: "TL66 Luật Một", b: "TL66 Luật Hai", c: "TL66 Luật Ba" };

const dongStg = (dong, data, fetchedAt) => db.query(
  `INSERT INTO stg_s09_danh_ba (snapshot_id, dong, kind, source_id, payload, meta, fetched_at) VALUES ($1, $2, $3, $4, $5::jsonb, '{}'::jsonb, $6)`,
  [SNAP, dong, KIND_GOI_1.danhMuc, SOURCE_ID_DANH_MUC_GOI_1, JSON.stringify({ code: "200", data }), fetchedAt]);
const duAn = (k) => ({ id: `q66-${k}`, name: TEN_DA[k], project_locations: [{ province: "Hà Nội", province_code: "01" }] });
let demKhoa = 0;
const dung = (buoc = buocS09DanhBa) => buoc(db, { noi: {}, noiS16: {}, log: () => {}, taoKhoa: (t) => `${t}_${String(++demKhoa).padStart(26, "0")}` });
const NGOAI = { giaoDich: "ngoai", noi: {} };

before(async () => {
  db = new pg.Client({ connectionString: await taoDbThu(TEN) });
  await db.connect();
  await db.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ($1, 'vn', 's09-danh-ba', '{}')`, [SNAP]);
});
after(async () => { await db?.end().catch(() => {}); await xoaDbThu(TEN); });

async function fixture(cacDuAn = ["a", "b"]) {
  const N = {};
  for (const k of ["a", "b", "c"]) {
    N[k] = (await db.query(
      `INSERT INTO asset_nodes (node_type, name, slug, aliases, area_ids, dd_field, meta)
       VALUES ('project', $2, $1, '{}', '{}', 'SubdivisionName', '{}') RETURNING id::int AS id`, [`q66-n${k}`, TEN_DA[k]])).rows[0].id;
  }
  await dongStg(1, cacDuAn.map(duAn), T1);
  return N;
}

/** Dấu ba bảng lệnh luật ghi (số dòng + md5 nội dung). */
async function dau() {
  const md5 = async (sql) => (await db.query(`SELECT count(*)::int AS n, md5(coalesce(string_agg(x::text, '|' ORDER BY x::text), '')) AS h FROM (${sql}) x`)).rows[0];
  return {
    luat: await md5("SELECT id, source, can_cu, mau_bam, so_ma, decided_by, dao_by, dao_at IS NULL AS song FROM project_link_rules"),
    link: await md5("SELECT source, source_project_id, asset_node_id, status, can_cu, ly_do, rule_id FROM project_links"),
    the: await md5("SELECT item_type, item_id, status, decided_by, decision_note, evidence FROM review_queue"),
  };
}
const linkS09 = async () => Object.fromEntries((await db.query(
  "SELECT source_project_id AS p, asset_node_id::int AS n, status, can_cu, ly_do, rule_id::int AS r FROM project_links WHERE source = 'S09'")).rows
  .map((r) => [r.p, r]));
const theLuat = async () => (await db.query(
  "SELECT item_id, status, decided_by, decision_note, evidence FROM review_queue WHERE item_type = 'entity_match' AND item_id LIKE 's09-luat-du-an:%' ORDER BY created_at, item_id")).rows;

/** Nạp bản chép có đột biến của một tệp (tệp ẩn cùng thư mục để import tương đối còn đúng), import xong thì xoá. */
let demDot = 0;
async function napDotBien(tep, thay) {
  let ma = readFileSync(tep, "utf8");
  for (const [a, b] of thay) { if (!ma.includes(a)) throw new Error(`đột biến không khớp: ${a.slice(0, 60)}`); ma = ma.replace(a, b); }
  const dich = join(tep, "..", `.tl66-cu-${process.pid}-${++demDot}.mjs`);
  writeFileSync(dich, ma);
  try { return await import(pathToFileURL(dich).href); } finally { rmSync(dich, { force: true }); }
}
const LENH = join(import.meta.dirname, "../noi-du-an-s09-luat.mjs");
const DUNG = join(import.meta.dirname, "../lib/s09-dung.mjs");

/** Lỗi của chuỗi «áp → áp lại → đảo → dựng → áp sau đảo» với bộ hàm `f`; rỗng = đạt. */
async function loiChuoiDao(f, N) {
  const loi = [];
  const t = await dungTheLuatS09(db, NGOAI);
  const k1 = await f.apTheLuatS09(db, { bam: t.bam, nguoi: "nguoi-thu", ...NGOAI });
  const truoc = await linkS09();
  const capTruoc = ["q66-a", "q66-b"].map((p) => `${p}>${truoc[p]?.n}`).join(",");
  await f.daoTheLuatS09(db, { ruleId: k1.rule_id, nguoi: "nguoi-thu", giaoDich: "ngoai" });
  const sau = await linkS09();
  if (["q66-a", "q66-b"].map((p) => `${p}>${sau[p]?.n}`).join(",") !== capTruoc) loi.push("nút của cặp mất sau đảo");
  if (!["q66-a", "q66-b"].every((p) => sau[p]?.status === "chua_noi" && sau[p]?.ly_do === "dao-luat")) loi.push("đảo: dòng nối không về chua_noi · dao-luat");
  const the = await theLuat();
  if (the.find((x) => x.evidence?.mau_bam === t.bam)?.status !== "pending") loi.push("đảo: thẻ của luật không về pending");
  await dung();
  if ((await theLuat()).filter((x) => x.evidence?.mau_bam === t.bam).length !== 1) loi.push("dựng sau đảo sinh thẻ trùng băm");
  const k2 = await f.apTheLuatS09(db, { bam: t.bam, nguoi: "nguoi-thu", ...NGOAI });
  if (k2.khongDoi || k2.rule_id === k1.rule_id) loi.push("áp lại sau đảo ra khongDoi thay vì luật mới");
  return loi;
}

test("TL66-3 DA66 E3 (AC-3): --the chỉ đọc; --ap đúng băm ghi luật, nối, duyệt thẻ; áp lại khongDoi; ba lỗi có tên 0 ghi; --dao giữ nút, thẻ về pending, áp sau đảo là luật mới", async () => {
  await db.query("BEGIN");
  try {
    const N = await fixture();
    await dung();
    const d0 = await dau();
    const t = await dungTheLuatS09(db, NGOAI);
    assert.match(t.bam, /^[0-9a-f]{64}$/);
    assert.equal(t.so_ma, 2);
    assert.deepEqual(await dau(), d0, "--the ghi vào DB");

    for (const [a, maLoi] of [[{ bam: "0".repeat(64), nguoi: "x" }, "bam-lech"], [{ bam: "abc", nguoi: "x" }, "bam-sai-khuon"], [{ bam: t.bam, nguoi: " " }, "thieu-nguoi"]]) {
      await assert.rejects(apTheLuatS09(db, { ...a, ...NGOAI }), (e) => e.message.startsWith(maLoi), `thiếu lỗi ${maLoi}`);
      assert.deepEqual(await dau(), d0, `${maLoi}: lệnh ghi vào DB`);
    }

    await db.query("SAVEPOINT tl3");
    const k = await apTheLuatS09(db, { bam: t.bam, nguoi: "nguoi-thu", ...NGOAI });
    assert.equal(k.khongDoi, false);
    const { rows: [luat] } = await db.query("SELECT source, can_cu, mau_bam, so_ma, decided_by FROM project_link_rules WHERE id = $1", [k.rule_id]);
    assert.deepEqual(luat, { source: "S09", can_cu: "S09-the-luat-du-an", mau_bam: t.bam, so_ma: 2, decided_by: "nguoi-thu" });
    const L = await linkS09();
    for (const p of ["a", "b"]) assert.deepEqual([L[`q66-${p}`].status, L[`q66-${p}`].can_cu, L[`q66-${p}`].r, L[`q66-${p}`].n], ["noi", "the-luat", k.rule_id, N[p]]);
    const th = (await theLuat()).find((x) => x.evidence?.mau_bam === t.bam);
    assert.equal(th.status, "approved");
    assert.equal(th.decided_by, "nguoi-thu");
    const d1 = await dau();
    const k2 = await apTheLuatS09(db, { bam: t.bam, nguoi: "nguoi-thu", ...NGOAI });
    assert.equal(k2.khongDoi, true, "áp lần hai không ra khongDoi");
    assert.deepEqual(await dau(), d1, "áp lần hai ghi vào DB");

    // Đảo + áp sau đảo.
    await db.query("ROLLBACK TO SAVEPOINT tl3");
    await db.query("SAVEPOINT tl3b");
    const demNut = async () => (await db.query("SELECT count(*)::int AS n FROM asset_nodes")).rows[0].n;
    const nut0 = await demNut();
    assert.deepEqual(await loiChuoiDao({ apTheLuatS09, daoTheLuatS09 }, N), []);
    assert.equal(await demNut(), nut0, "đảo hay áp lại đổi số nút");

    // Chiều đỏ 1: --dao xoá nút của cặp.
    await db.query("ROLLBACK TO SAVEPOINT tl3b");
    await db.query("SAVEPOINT tl3c");
    const dot1 = await napDotBien(LENH, [["UPDATE project_links SET status = 'chua_noi', ly_do = $3, updated_at = now()",
      "UPDATE project_links SET status = 'chua_noi', ly_do = $3, asset_node_id = NULL, updated_at = now()"]]);
    assert.ok((await loiChuoiDao(dot1, N)).includes("nút của cặp mất sau đảo"), "đột biến xoá nút khi đảo phải đỏ");
    // Chiều đỏ 2: khongDoi theo mọi luật kể cả đã đảo.
    await db.query("ROLLBACK TO SAVEPOINT tl3c");
    const dot2 = await napDotBien(LENH, [["AND can_cu = $2 AND mau_bam = $3 AND dao_at IS NULL\",", "AND can_cu = $2 AND mau_bam = $3\","]]);
    assert.ok((await loiChuoiDao(dot2, N)).includes("áp lại sau đảo ra khongDoi thay vì luật mới"), "đột biến khongDoi theo luật đã đảo phải đỏ");
  } finally {
    await db.query("ROLLBACK");
  }
});

test("TL66-4 DA66 E4 (AC-4): thẻ luật cũ khác băm thành deferred trỏ thẻ mới; approved, rejected giữ nguyên; --ap băm cũ là bam-lech; đỏ khi bỏ bước hoãn", async () => {
  await db.query("BEGIN");
  try {
    await fixture(["a"]);
    // Hai thẻ luật đã quyết từ trước (mã giả): không được đổi.
    for (const [id, st] of [["s09-luat-du-an:00000000000000aa", "approved"], ["s09-luat-du-an:00000000000000bb", "rejected"]]) {
      await db.query(`INSERT INTO review_queue (item_type, item_id, title, evidence, status, decision_note) VALUES ('entity_match', $1, 'cũ', '{"mau_bam":"x"}', $2, 'ghi-chu-cu')`, [id, st]);
    }
    await dung();
    const theA = (await theLuat()).find((x) => x.status === "pending");
    assert.ok(theA, "lượt đầu không có thẻ luật chờ");
    await dongStg(2, [duAn("a"), duAn("b")], T2);
    await db.query("SAVEPOINT tl4");
    await dung();
    const ds = await theLuat();
    const cu = ds.find((x) => x.item_id === theA.item_id), moi = ds.find((x) => x.status === "pending");
    assert.ok(moi && moi.item_id !== theA.item_id, "không có thẻ mới khác băm");
    assert.equal(cu.status, "deferred", "thẻ cũ khác băm không thành deferred");
    assert.ok(String(cu.decision_note).includes(moi.item_id), "ghi chú thẻ cũ không trỏ thẻ mới");
    for (const [id, st] of [["s09-luat-du-an:00000000000000aa", "approved"], ["s09-luat-du-an:00000000000000bb", "rejected"]]) {
      const x = ds.find((y) => y.item_id === id);
      assert.deepEqual([x.status, x.decision_note], [st, "ghi-chu-cu"], `thẻ ${st} bị đổi`);
    }
    const d0 = await dau();
    await assert.rejects(apTheLuatS09(db, { bam: theA.evidence.mau_bam, nguoi: "nguoi-thu", ...NGOAI }), (e) => e.message.startsWith("bam-lech"));
    assert.deepEqual(await dau(), d0, "--ap băm cũ ghi vào DB");

    // Chiều đỏ: bỏ bước hoãn (mã trước DA66) → thẻ cũ vẫn pending.
    await db.query("ROLLBACK TO SAVEPOINT tl4");
    const dot = await napDotBien(DUNG, [["AND status = 'pending' AND item_id IS DISTINCT FROM $2", "AND false AND item_id IS DISTINCT FROM $2"]]);
    await dung(dot.buocS09DanhBa);
    assert.equal((await theLuat()).find((x) => x.item_id === theA.item_id)?.status, "pending", "đột biến bỏ bước hoãn phải để thẻ cũ pending (chiều đỏ của E4)");
  } finally {
    await db.query("ROLLBACK");
  }
});
