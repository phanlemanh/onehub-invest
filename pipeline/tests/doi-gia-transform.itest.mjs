// doi-gia-transform.itest.mjs — GT6 doi-gia-cung-can AC-1, AC-5 trên lượt nạp S03 thật (runTransformZalo) và trigger 059 sau 176.
// DB của riêng lượt (db/db-thu.sh oneinvest_suite_* --chay) — bản chép máy thu; chỉ chạy trên M5 hay dưới khoá s4. Mỗi ca trong
// BEGIN … ROLLBACK: khoá tư vấn 33033 (bẫy #6 của pipeline/CLAUDE.md), nạp 176 trong giao dịch (idempotent), xoá bài S03 sẵn có rồi chỉ
// cấy bài mồi viết tay. Chữ bài viết ngắn theo dạng bài thật (kho công khai: không chép chữ bài thật vào test).
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test, before, after } from "node:test";

import pg from "pg";

import { runTransformZalo } from "../transform-zalo.mjs";
import { CONG_TAC_DOI_GIA } from "../lib/gom-tin.mjs";
import { SQL_LICH_SU } from "../lib/lich-su-gia.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) {
  throw new Error("doi-gia-transform.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*, không chạy trên oneinvest");
}
const MIG = readFileSync(new URL("../../db/migrations/176_doi_gia_cung_can.sql", import.meta.url), "utf8");
const SNAP = "hanoi__zalo-agent__2099-12-18T000000";
const MAU = "Bán căn hộ S1.0612 2pn 69m2 giá {gia}"; // mã căn đầy đủ: mã toà + trục đòi mọi bài ghi tầng nên không tới nhánh gộp
const GIA = { A: ["3,2 tỷ", 3_200_000_000], B: ["3,0 tỷ", 3_000_000_000], C: ["3,1 tỷ", 3_100_000_000], M: ["40tr/m2", null] };

let c;
before(async () => { c = new pg.Client({ connectionString: DB_URL }); await c.connect(); });
after(async () => { await c?.end(); });
const mot = async (sql, p = []) => (await c.query(sql, p)).rows[0];
const nhieu = async (sql, p = []) => (await c.query(sql, p)).rows;

/** Một ca: giao dịch riêng, 176 đã nạp, kho bài S03 rỗng, một snapshot mồi; lùi hết khi xong. */
async function ca(fn, { xoaBai = true } = {}) {
  await c.query("BEGIN");
  try {
    await c.query("SELECT pg_advisory_xact_lock(33033)");
    await c.query(MIG);
    if (xoaBai) {
      await c.query("DELETE FROM stg_zalo_posts");
      await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ($1, 'hanoi', 'zalo-agent', '{}')
                     ON CONFLICT (snapshot_id) DO NOTHING`, [SNAP]);
    }
    await fn();
  } finally {
    await c.query("ROLLBACK");
  }
}

/** Lượt nạp im lặng, bỏ móc bài ảnh (GT9 không thuộc vòng này); trả mọi dòng log. */
async function nap(tuyChon = {}) {
  const log = console.log, warn = console.warn, dong = [];
  console.log = (...a) => dong.push(a.join(" "));
  console.warn = (...a) => dong.push(a.join(" "));
  try { await runTransformZalo(c, { docBaiAnh: null, ...tuyChon }); return dong; } finally { console.log = log; console.warn = warn; }
}

let so = 0;
/** Cấy một bài giá A hay B ở ngày thứ `ngay` của tháng 11/2026 (08:00 UTC); trả { post_id, at }. */
async function bai(gia, ngay, { sender = "s_gt6_a", nhom = "g_gt6" } = {}) {
  const post_id = `t_gt6_${process.pid}_${++so}`;
  const at = new Date(Date.UTC(2026, 10, ngay, 8)).toISOString();
  await c.query(
    `INSERT INTO stg_zalo_posts (post_id, snapshot_id, agent_id, group_name, conversation_id, sender_id, text, posted_at, media_files)
     VALUES ($1, $2, 'openclaw-hook', 'Nhóm mồi GT6', $3, $4, $5, $6, '[]'::jsonb)`,
    [post_id, SNAP, nhom, sender, MAU.replace("{gia}", GIA[gia][0]), at]);
  return { post_id, at };
}

/** Tin sống chạm các bài đã cấy. */
const tinSong = (ids) => nhieu(
  `SELECT offer_id, post_ids, price_vnd, area_m2, original_list_price, previous_list_price, price_change_timestamp
     FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL AND post_ids && $1::text[] ORDER BY offer_id`, [ids]);
/** Mọi offer_id (cả tin đã nghỉ) từng chạm các bài đã cấy. */
const moiKhoa = async (ids) => (await nhieu(
  `SELECT offer_id FROM sale_offer_records WHERE source = 'S03' AND post_ids && $1::text[]`, [ids])).map((r) => r.offer_id);
/** Dòng price_change ListPrice của các tin ấy (có khoá bài và không khoá), theo thứ tự ghi. */
const lichSu = async (ids) => nhieu(
  `SELECT resource_record_key, previous_value, new_value, modification_timestamp, originating_system_history_key AS khoa
     FROM history_transactional WHERE field_name = 'ListPrice' AND change_type = 'price_change' AND resource_record_key = ANY($1::text[])
    ORDER BY id`, [await moiKhoa(ids)]);
/** Ảnh chụp so được: tập bài mỗi tin sống (đã sắp), giá, diện tích, ba cột tín hiệu, đếm lịch sử có khoá và không khoá. */
async function chup(ids) {
  const tin = (await tinSong(ids)).map((t) => ({
    bai: [...t.post_ids].filter((p) => ids.includes(p)).sort(), gia: t.price_vnd == null ? null : Number(t.price_vnd), dt: t.area_m2 == null ? null : Number(t.area_m2),
    goc: t.original_list_price, truoc: t.previous_list_price, luc: t.price_change_timestamp,
  })).sort((a, b) => a.bai.join().localeCompare(b.bai.join()));
  const ls = await lichSu(ids);
  return { tin, coKhoa: ls.filter((r) => r.khoa != null).length, khongKhoa: ls.filter((r) => r.khoa == null).length };
}
const congTac = (bat) => c.query(`INSERT INTO ops_audit (actor, action, env, detail) VALUES ('test:gt6', $1, 'local', $2::jsonb)`,
  [CONG_TAC_DOI_GIA, JSON.stringify({ bat, ly_do: "itest GT6" })]);
const iso = (d) => new Date(d).toISOString();

test("GT6-AC-5 hai pha A·A·B rồi A: đúng 2 dòng price_change có khoá bài, nạp lần ba +0", async () => {
  await ca(async () => {
    const a1 = await bai("A", 1), a2 = await bai("A", 3), b = await bai("B", 5);
    const log1 = await nap({ gom: "bat", doiGia: "bat" });
    assert.ok(log1.some((d) => d.startsWith("đổi giá (GT6): BẬT")), "pha 1: lượt không bật GT6 (thiếu dòng log «đổi giá (GT6): BẬT»)");
    let ids = [a1.post_id, a2.post_id, b.post_id];
    let tin = await tinSong(ids);
    assert.equal(tin.length, 1, `pha 1: A·A·B cùng người cùng mã căn phải là MỘT tin, thấy ${tin.length}`);
    assert.equal(Number(tin[0].price_vnd), GIA.B[1], "pha 1: giá tin = giá bài mới nhất (B)");
    assert.equal(Number(tin[0].original_list_price), GIA.A[1], "pha 1: original_list_price = giá bài đầu (A)");
    assert.equal(Number(tin[0].previous_list_price), GIA.A[1], "pha 1: previous_list_price = A");
    assert.equal(iso(tin[0].price_change_timestamp), b.at, "pha 1: price_change_timestamp = posted_at bài B");
    let ls = await lichSu(ids);
    assert.equal(ls.length, 1, `pha 1: mong 1 dòng price_change (A→B), thấy ${ls.length}`);
    assert.deepEqual([ls[0].khoa, ls[0].previous_value, ls[0].new_value, iso(ls[0].modification_timestamp)],
      [b.post_id, String(GIA.A[1]), String(GIA.B[1]), b.at], "pha 1: dòng A→B mang post_id, posted_at của bài B");

    // Pha 2: bài giá A tới ở lượt sau — giá của tin đã có đổi B→A (UPDATE price_vnd, đường trigger 059 bị biến phiên chặn).
    const a3 = await bai("A", 7);
    ids = [...ids, a3.post_id];
    await nap({ gom: "bat", doiGia: "bat" });
    tin = await tinSong(ids);
    assert.equal(tin.length, 1, `pha 2: vẫn một tin, thấy ${tin.length}`);
    assert.equal(Number(tin[0].price_vnd), GIA.A[1], "pha 2: giá tin = A (bài mới nhất)");
    assert.equal(Number(tin[0].previous_list_price), GIA.B[1], "pha 2: previous_list_price = B");
    ls = await lichSu(ids);
    assert.equal(ls.length, 2, `GT6-AC-5 pha 2: mong đúng 2 dòng price_change (A→B, B→A), thấy ${ls.length} (dòng không khoá bài: ${ls.filter((r) => r.khoa == null).length})`);
    assert.ok(ls.every((r) => r.khoa != null), "pha 2: trigger 059 sinh dòng không khoá bài trong lượt bật");
    assert.deepEqual([ls[1].khoa, ls[1].previous_value, ls[1].new_value, iso(ls[1].modification_timestamp)],
      [a3.post_id, String(GIA.B[1]), String(GIA.A[1]), a3.at], "pha 2: dòng B→A mang post_id, posted_at của bài cuối");

    // Nạp lần ba: không thêm dòng.
    await nap({ gom: "bat", doiGia: "bat" });
    assert.equal((await lichSu(ids)).length, 2, "GT6-AC-5 nạp lần ba thêm dòng lịch sử");
  });
});

test("GT6-AC-5 trigger 059 sau 176: tin S06 đổi price_vnd không biến phiên → 1 dòng; có biến bat → 0", async () => {
  await ca(async () => {
    const s06 = await mot(`SELECT offer_id, price_vnd FROM sale_offer_records
                            WHERE source = 'S06' AND price_vnd IS NOT NULL ORDER BY offer_id LIMIT 1`);
    assert.ok(s06, "bản chép không có tin S06 có giá — không đo được ô này");
    const dem = async () => Number((await mot(
      `SELECT count(*) AS n FROM history_transactional WHERE resource_record_key = $1 AND field_name = 'ListPrice' AND change_type = 'price_change'`,
      [s06.offer_id])).n);
    const n0 = await dem();
    await c.query("UPDATE sale_offer_records SET price_vnd = price_vnd + 1000000 WHERE offer_id = $1", [s06.offer_id]);
    assert.equal(await dem() - n0, 1, "tin S06 không biến phiên: trigger 059 phải ghi đúng một dòng");
    await c.query(SQL_LICH_SU.tatTrigger);
    await c.query("UPDATE sale_offer_records SET price_vnd = price_vnd + 1000000 WHERE offer_id = $1", [s06.offer_id]);
    assert.equal(await dem() - n0, 1, "biến phiên bat: trigger 059 không được ghi thêm dòng");
  }, { xoaBai: false });
});

test("GT6-AC-1 GT6 tắt (tham số, dòng công tắc tắt, bật mà hai tầng tắt) = đường GT5; công tắc bật qua DB → khoá GT6 có tác dụng", async () => {
  await ca(async () => {
    const ds = [await bai("A", 1), await bai("A", 3), await bai("B", 5)];
    const ids = ds.map((x) => x.post_id);
    const thu = async (tuyChon, truoc = async () => {}) => {
      await c.query("SAVEPOINT gt6");
      try { await truoc(); await nap(tuyChon); return await chup(ids); } finally { await c.query("ROLLBACK TO SAVEPOINT gt6"); }
    };
    const gt5 = await thu({ gom: "bat", doiGia: "tat" });
    assert.equal(gt5.tin.length, 2, `GT6 tắt: A·A·B phải ra hai tin như GT5 (giá trong khoá), thấy ${gt5.tin.length}`);
    assert.equal(gt5.coKhoa, 0, "GT6 tắt: không được ghi dòng lịch sử có khoá bài");
    assert.ok(gt5.tin.every((t) => t.goc == null && t.truoc == null && t.luc == null), "GT6 tắt: ba cột tín hiệu phải giữ trống");
    assert.deepEqual(await thu({ gom: "bat" }, () => congTac(false)), gt5, "GT6-AC-1 dòng công tắc tắt khác đường GT5");
    const haiTangTat = await thu({ gom: "tat", doiGia: "bat" });
    assert.deepEqual(haiTangTat, await thu({ gom: "tat", doiGia: "tat" }), "GT6-AC-1 bật mà hai tầng tắt phải bằng lượt hai tầng tắt");
    assert.equal(haiTangTat.coKhoa, 0, "bật mà hai tầng tắt: không được ghi lịch sử có khoá bài");
    // Đối chứng dương: dòng công tắc mới nhất bật (đọc qua DB, không tham số) → một tin.
    const bat = await thu({ gom: "bat" }, async () => { await congTac(false); await congTac(true); });
    assert.equal(bat.tin.length, 1, `GT6-AC-1 dòng công tắc mới nhất bật: mong một tin (khoá GT6 có tác dụng), thấy ${bat.tin.length}`);
    assert.equal(bat.coKhoa, 1, "công tắc bật: mong một dòng lịch sử A→B");
  });
});

test("GT6 RF-4 offer_id đổi giữa hai lượt (hai tin GT5 gộp thành một) → không nhân dòng ở khoá cũ", async () => {
  await ca(async () => {
    const a = await bai("A", 1), b = await bai("B", 5);
    const ids = [a.post_id, b.post_id];
    await nap({ gom: "bat", doiGia: "tat" });
    const truoc = (await tinSong(ids)).map((t) => t.offer_id);
    assert.equal(truoc.length, 2, "lượt GT6 tắt: hai tin");
    await nap({ gom: "bat", doiGia: "bat" });
    await nap({ gom: "bat", doiGia: "bat" });
    const sau = await tinSong(ids);
    assert.equal(sau.length, 1, "lượt GT6 bật: một tin");
    const ls = await lichSu(ids);
    assert.equal(ls.filter((r) => r.khoa === b.post_id).length, 1, `RF-4: bài B phải có đúng một dòng lịch sử có khoá, thấy ${ls.filter((r) => r.khoa === b.post_id).length}`);
    const cu = truoc.filter((k) => k !== sau[0].offer_id);
    assert.equal(ls.filter((r) => cu.includes(r.resource_record_key) && r.khoa != null).length, 0, "RF-4: khoá cũ (tin đã nghỉ) nhận dòng lịch sử có khoá bài");
  });
});

// ---- Trước khi bật: ba lỗi của lượt chấm 5 (AC-9 bài muộn, AC-1 bật rồi tắt, AC-4 giá/m²) và lùi 176 rồi áp lại ----
const BAT = { gom: "bat", doiGia: "bat" };
const cap3 = (ls) => ls.map((r) => [r.khoa, r.previous_value, r.new_value]).sort();
const S = (g) => String(GIA[g][1]);

for (const [ten, giua, mong] of [
  ["giá thứ ba", "C", (c, b) => [[c, S("A"), S("C")], [b, S("C"), S("B")]]],
  ["cùng giá mới", "B", (c) => [[c, S("A"), S("B")]]],
]) {
  test(`GT6-AC-9 bài muộn ${ten} chen giữa: lịch sử bằng chuỗi dựng lại`, async () => {
    await ca(async () => {
      const a = await bai("A", 1), b = await bai("B", 5);
      await nap(BAT);
      assert.deepEqual(cap3(await lichSu([a.post_id, b.post_id])), [[b.post_id, S("A"), S("B")]], "trước bài muộn");
      const c1 = await bai(giua, 3);
      const ids = [a.post_id, b.post_id, c1.post_id];
      await nap(BAT);
      const tin = await tinSong(ids);
      assert.equal(tin.length, 1, "vẫn một tin");
      const ls = await lichSu(ids);
      assert.deepEqual(cap3(ls), mong(c1.post_id, b.post_id).sort());
      assert.equal(String(tin[0].previous_list_price), [...ls].sort((x, y) => x.modification_timestamp - y.modification_timestamp).at(-1).previous_value, "tín hiệu khớp dòng cuối");
    });
  });
}

test("GT6-AC-1 bật rồi tắt = chưa từng bật; bật lại ra đúng như lần bật đầu", async () => {
  await ca(async () => {
    const ds = [await bai("A", 1), await bai("B", 5), await bai("A", 9)];
    const ids = ds.map((x) => x.post_id);
    await nap({ gom: "bat", doiGia: "tat" });
    const chuaBat = await chup(ids);
    await nap(BAT);
    const bat1 = await chup(ids);
    assert.equal(bat1.coKhoa, 2, "đối chứng: lượt bật có hai dòng theo bài");
    await nap({ gom: "bat", doiGia: "tat" });
    assert.deepEqual(await chup(ids), chuaBat, "tắt sau khi bật phải bằng lúc chưa từng bật");
    await nap(BAT);
    assert.deepEqual(await chup(ids), bat1, "bật lại phải bằng lần bật đầu");
  });
});

test("GT6-AC-4 bài mới nhất chỉ ghi giá/m² thấp hơn hẳn: thành tin riêng mang đúng giá/m²", async () => {
  await ca(async () => {
    const a = await bai("A", 1), m = await bai("M", 5);
    await nap(BAT);
    const tin = await nhieu(`SELECT post_ids, price_vnd, price_perm2 FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL
                              AND post_ids && $1::text[]`, [[a.post_id, m.post_id]]);
    assert.equal(tin.length, 2, "giá 40tr/m2 khác 3,2 tỷ / 69 m²: hai tin");
    assert.equal(Number(tin.find((t) => t.post_ids.includes(m.post_id)).price_perm2), 40_000_000);
  });
});

test("GT6 lùi 176 rồi áp lại, bật tiếp: không nhân đôi dòng lịch sử", async () => {
  await ca(async () => {
    const a = await bai("A", 1), b = await bai("B", 5);
    const ids = [a.post_id, b.post_id];
    await nap(BAT);
    const truoc = cap3(await lichSu(ids));
    await c.query(readFileSync(new URL("../../db/migrations/lui/176_doi_gia_cung_can.sql", import.meta.url), "utf8"));
    await c.query(MIG);
    await nap(BAT);
    assert.deepEqual(cap3(await lichSu(ids)), truoc);
  });
});

// ---- GT17 AC-4: dòng của trigger 059 không bị coi là dòng theo bài ----
test("GT17-AC-4 dòng 059 trùng giá cũ, giá mới với một lần đổi: còn nguyên id và mọi cột qua bật, tắt", async () => {
  await ca(async () => {
    const ids = [(await bai("A", 1)).post_id, (await bai("B", 5)).post_id];
    await nap(BAT);
    const [tin] = await tinSong(ids);
    // Giờ ghi là giờ nạp, không phải giờ đăng bài: đó là dấu duy nhất phân biệt với dòng theo bài mất khoá sau khi lùi 176.
    const { id } = await mot(`INSERT INTO history_transactional (resource_record_key, field_name, previous_value, new_value, change_type, modification_timestamp)
      VALUES ($1, 'ListPrice', $2, $3, 'price_change', now()) RETURNING id`, [tin.offer_id, S("A"), S("B")]);
    const doc = async () => (await mot("SELECT to_jsonb(h) AS dong FROM history_transactional h WHERE id = $1", [id]))?.dong;
    const goc = await doc();
    for (const [ten, doiGia, coKhoa] of [["bật", "bat", 1], ["tắt", "tat", 0]]) {
      await nap({ gom: "bat", doiGia });
      assert.deepEqual(await doc(), goc, `lượt ${ten}: dòng 059 phải còn nguyên`);
      assert.equal((await lichSu(ids)).filter((r) => r.khoa != null).length, coKhoa, `lượt ${ten}: số dòng có khoá bài`);
    }
  });
});

test("GT17-AC-4 tắt khi chưa từng có vết mà giá đổi thật: trigger 059 vẫn ghi đúng một dòng", async () => {
  await ca(async () => {
    const ids = [(await bai("A", 1)).post_id];
    await nap({ gom: "bat", doiGia: "tat" });
    // Dựng lệch: tin đang mang giá B (sửa im, không qua trigger), bài ghi giá A; lượt nạp tắt đưa về A là một lần đổi giá thật.
    await c.query("SELECT set_config('onehub.gia_tu_bai', 'bat', true)");
    await c.query("UPDATE sale_offer_records SET price_vnd = $1 WHERE offer_id = $2", [GIA.B[1], (await tinSong(ids))[0].offer_id]);
    await c.query("SELECT set_config('onehub.gia_tu_bai', '', true)");
    assert.equal((await lichSu(ids)).length, 0, "đối chứng: chưa có dòng nào trước lượt nạp");
    await nap({ gom: "bat", doiGia: "tat" });
    assert.deepEqual((await lichSu(ids)).map((r) => [r.khoa, r.previous_value, r.new_value]), [[null, S("B"), S("A")]]);
  });
});
