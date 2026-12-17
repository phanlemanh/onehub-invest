// nguyen-van-theo-tin.itest.mjs — PL37 E1–E3 trên DB của riêng lượt (bản chép máy thu + migration 159). Mỗi ca trong BEGIN … ROLLBACK.
// Chạy: bash db/db-thu.sh oneinvest_suite_pl37 --chay agent/node_modules/.bin/tsx --tsconfig app/tsconfig.json --test --test-concurrency=1 pipeline/tests/nguyen-van-theo-tin.itest.mjs
// Dòng đọc gộp dựng bằng bên ghi thật của agent (dongNhan + SQL_GHI_DOC, kiemTrich tính trich_ok); ô writer không tự sinh
// (trich_ok trái với câu trích) cấy bằng jsonb_set sau khi ghi và ghi rõ trong tên ô.
import { strict as assert } from "node:assert";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";

import pg from "pg";

import { SQL_GHI_DOC } from "../../agent/src/enrich/doc-toan-bo.ts";
import { dongNhan } from "../../agent/src/enrich/doc-gop-s03/chay.ts";
import { pool as poolApp } from "../../app/src/lib/db.ts";
import { dealsSql } from "../../app/src/lib/deals.ts";
import { buocNguyenVan, docDauVao, tinhNguyenVan } from "../lib/nguyen-van-theo-tin-ghi.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) throw new Error("nguyen-van-theo-tin.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*");

let c;
// DB của riêng lượt chép từ DB máy thu, chưa có migration chưa gộp: tự áp 148 (view gắn VT1, khi vắng) và 159 (hai cột PL37, khi vắng). Cả hai
// chạy lại an toàn (CREATE OR REPLACE VIEW, ADD COLUMN IF NOT EXISTS).
const MIG = (f) => readFileSync(new URL(`../../db/migrations/${f}`, import.meta.url), "utf8");
before(async () => {
  c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  if (!(await c.query(`SELECT to_regclass('offer_registry_link') IS NOT NULL AS co`)).rows[0].co) await c.query(MIG("148_gan_tin_len_cloud.sql"));
  // Chỉ khi thiếu cột: sau 169 (TS1) và 170 (CG12) view mang thêm cột, thân view của 159 sẽ bị từ chối.
  if (!(await c.query(`SELECT count(*)::int AS n FROM pg_attribute WHERE attrelid = 'sale_offers'::regclass AND attname = 'building_name_post' AND NOT attisdropped`)).rows[0].n) await c.query(MIG("159_nguyen_van_theo_tin.sql"));
});
after(async () => { await c?.end(); await poolApp.end().catch(() => {}); });
async function ca(fn) { await c.query("BEGIN"); try { await fn(); } finally { await c.query("ROLLBACK"); } }

/** Tin S03 căn hộ theo trạng thái gắn, đúng `n` bài có chữ trong stg (lấy chữ bài mới nhất). */
async function tinMau(trangThai, n = 1) {
  const dk = trangThai === null ? "ob.status IS NULL" : "ob.status = $1";
  const { rows } = await c.query(
    `SELECT o.offer_id, o.post_ids FROM sale_offers o LEFT JOIN offer_building ob USING (offer_id)
      WHERE o.source = 'S03' AND o.property_type = 'apartment' AND ${dk} AND cardinality(o.post_ids) = ${n}
        AND (SELECT count(DISTINCT z.post_id) FROM stg_zalo_posts z WHERE z.post_id = ANY (o.post_ids) AND length(z.text) > 80) = ${n}
      ORDER BY o.offer_id LIMIT 1`, trangThai === null ? [] : [trangThai]);
  assert.ok(rows[0], `không có tin mẫu trạng thái ${trangThai ?? "chưa gắn"} với ${n} bài trên bản chép`);
  const t = rows[0];
  const { rows: bai } = await c.query(
    `SELECT DISTINCT ON (post_id) post_id, text FROM stg_zalo_posts WHERE post_id = ANY ($1) ORDER BY post_id, captured_at DESC`, [t.post_ids]);
  return { ...t, bai };
}

/** Ghi một dòng đọc gộp qua bên ghi thật. `o` = {building?, subzone?} mỗi ô {v, cc, trich}. */
async function ghiDoc(post, o) {
  const the = { post_id: post.post_id, text_hash: createHash("sha256").update(post.text).digest("hex"), group_name: null, group_note: null,
    text: post.text, anh: [], anh_thieu: 0 };
  const nhom = { khoa: "pl37", gateway: "pl37-thu", duong: ["gateway"], gia: { vao: 0, ra: 0 }, o: Object.keys(o) };
  const kq = { gateway: "pl37-thu", json: Object.fromEntries(Object.entries(o).map(([k, x]) => [k, { trich_ok: null, ...x }])), json_ok: true,
    error_kind: null, vao: 0, ra: 0, usd: 0, usd_gateway: 0, ms: 1 };
  const { rows } = await c.query(`${SQL_GHI_DOC} RETURNING label_id`,
    dongNhan(the, nhom, kq, { sha: "pl37" }, "pl37-itest"));
  return rows[0]?.label_id;
}
const motTin = async (t) => tinhNguyenVan(await docDauVao(c, { offerIds: [t.offer_id] }))[0] ?? { toa: null, pk: null };

/** Một từ của chữ bài làm giá trị «có trong bài»: đoạn 4–12 ký tự chữ/số đầu tiên. */
const tuTrongBai = (chu) => (chu.match(/[\p{L}\p{N}.]{4,12}/u) ?? [])[0];

test("PL37-AC-1 ma trận 64 ô qua bên ghi thật: chỉ ô chu_bai·trich_ok·trong-bai·trong-trich đạt, cho toà và phân khu", async () => {
  const t = await tinMau(null);
  const post = t.bai[0];
  const tu = tuTrongBai(post.text);
  assert.ok(tu, "chữ bài không có từ nào làm giá trị");
  const i = post.text.indexOf(tu);
  const trichTrong = post.text.slice(Math.max(0, i - 10), i + tu.length + 10);
  let so = 0, dat = 0;
  for (const truong of ["building", "subzone"]) for (const cc of ["chu_bai", "kien_thuc_nghe", "ngu_canh_nhom", "anh"])
    for (const ok of [true, false]) for (const trongBai of [true, false]) for (const trongTrich of [true, false]) {
      const trich = trongBai ? trichTrong : "toà QQ7.77 hướng nam view sông";
      const v = trongTrich ? (trongBai ? tu : "QQ7.77") : "ZZ9.99";
      const ten = `${truong}·${cc}·trich_ok=${ok}·${trongBai ? "trong-bai" : "ngoai-bai"}·${trongTrich ? "trong-trich" : "ngoai-trich"}`;
      const mong = cc === "chu_bai" && ok && trongBai && trongTrich;
      await ca(async () => {
        const id = await ghiDoc(post, { [truong]: { v, cc, trich } });
        // trich_ok do kiemTrich tính; ô mà trục trich_ok trái với kết quả writer thì cấy sau ghi (ô writer không tự sinh).
        await c.query(`UPDATE silver_labels SET probabilities = jsonb_set(probabilities, $2, to_jsonb($3::boolean)) WHERE label_id = $1`,
          [id, `{o,${truong},trich_ok}`, ok]);
        const r = await motTin(t);
        const got = truong === "building" ? r.toa : r.pk;
        assert.equal(got, mong ? tu : null, `ô ${ten}`);
      });
      so++; if (mong) dat++;
    }
  assert.equal(so, 64); assert.equal(dat, 2);
});

test("PL37-AC-1 đối chứng đỏ: ô cấy có câu trích thật mà giá trị khác câu trích không được điền", async () => {
  const t = await tinMau(null);
  const post = t.bai[0];
  const tu = tuTrongBai(post.text);
  const i = post.text.indexOf(tu);
  await ca(async () => {
    await ghiDoc(post, { building: { v: "ZZ9.99", cc: "chu_bai", trich: post.text.slice(i, i + tu.length) } });
    assert.equal((await motTin(t)).toa, null, "ô chu_bai·trong-bai·ngoai-trich lọt vào cột");
  });
});

test("PL37-AC-2 tin hai bài: cùng toà một giá trị, hai toà NULL, một bài trượt không ảnh hưởng", async () => {
  const t = await tinMau(null, 2);
  const [a, b] = t.bai;
  // Giá trị cấy vào cuối chữ bài ngay trong giao dịch, nên câu trích «toà <v>» là câu có thật.
  for (const [ten, va, vb, mong] of [["cung-toa", "S2.05", "s2.05", "s2.05"], ["hai-toa", "S2.05", "S3.01", null], ["mot-truot", "S2.05", null, "S2.05"]]) {
    await ca(async () => {
      for (const [p, v, luc] of [[a, va, "2026-11-01"], [b, vb, "2026-11-02"]]) {
        await c.query(`UPDATE stg_zalo_posts SET text = $2 || ' toà ' || $3 || ' bán', posted_at = $4 WHERE post_id = $1`, [p.post_id, p.text, v ?? "", luc]);
        const chu = `${p.text} toà ${v ?? ""} bán`;
        await ghiDoc({ ...p, text: chu }, { building: v ? { v, cc: "chu_bai", trich: `toà ${v}` } : { v: "S9.09", cc: "ngu_canh_nhom", trich: "toà S9.09" } });
      }
      assert.equal((await motTin(t)).toa, mong, `ca ${ten}`);
    });
  }
});

/** Tin S03 căn hộ theo trạng thái và mức gắn của offer_building, có ít nhất một bài có chữ. */
async function tinTheoMuc(status, muc) {
  const { rows } = await c.query(
    `SELECT o.offer_id, o.post_ids FROM sale_offers o JOIN offer_building ob USING (offer_id)
      WHERE o.source = 'S03' AND o.property_type = 'apartment' AND ob.status = $1 AND ($2::text IS NULL OR ob.muc = $2)
        AND EXISTS (SELECT 1 FROM stg_zalo_posts z WHERE z.post_id = ANY (o.post_ids) AND length(z.text) > 80)
      ORDER BY o.offer_id LIMIT 1`, [status, muc]);
  assert.ok(rows[0], `không có tin mẫu ${status}/${muc ?? "-"} trên bản chép`);
  return { ...rows[0], bai: await moiBai(rows[0].post_ids) };
}
/** MỌI bài của tin có dòng stg (bản mới nhất) — bước điền đọc tất cả, nên ô cấy phải phủ tất cả. */
async function moiBai(postIds) {
  const { rows } = await c.query(
    `SELECT DISTINCT ON (post_id) post_id, text FROM stg_zalo_posts WHERE post_id = ANY ($1) ORDER BY post_id, captured_at DESC`, [postIds]);
  return rows;
}
/**
 * Cấy cùng một toà, một phân khu đạt chuẩn vào MỌI bài của tin: nối «toà S7.77 phân khu Khu Cam bán» vào chữ bài (trong giao dịch) rồi ghi ô qua bên ghi thật.
 * Tin xung đột có các bài nêu toà khác nhau, và bản đọc thật của chúng mâu thuẫn — cấy một bài thì luật AC-2 đúng là trả NULL
 * (lỗi vòng 2 nằm ở ca test, không ở bước điền); phủ mọi bài thì tin có đúng một toà đạt chuẩn.
 */
async function cayDat(t) {
  for (const p of await moiBai(t.post_ids)) {
    const chu = `${p.text ?? ""} toà S7.77 phân khu Khu Cam bán`;
    await c.query(`UPDATE stg_zalo_posts SET text = $2 WHERE post_id = $1`, [p.post_id, chu]);
    await ghiDoc({ ...p, text: chu }, { building: { v: "S7.77", cc: "chu_bai", trich: "toà S7.77" }, subzone: { v: "Khu Cam", cc: "chu_bai", trich: "phân khu Khu Cam" } });
  }
}

test("PL37-AC-3 tin gắn mức toà, mức vùng giữ NULL; xung đột và chưa gắn được điền; không bảng gắn, phát biểu, block_raw, so giá nào đổi", async () => {
  const toa = await tinTheoMuc("gan", "toa");
  const vung = await tinTheoMuc("gan", "vung");
  const xd = await tinTheoMuc("xung_dot", null);
  const chua = await tinMau(null);
  const bam = async (sql, p = []) => createHash("sha256").update(JSON.stringify((await c.query(sql, p)).rows)).digest("hex");
  const BANG = {
    offer_building: ["SELECT * FROM offer_building ORDER BY offer_id"],
    offer_registry_link: ["SELECT * FROM offer_registry_link ORDER BY offer_id"],
    field_assertions: ["SELECT subject_key, field, value, rule_id, retracted_at FROM field_assertions ORDER BY 1, 2, 3, 4"],
    sale_offers_tru_hai_cot: ["SELECT to_jsonb(o) - 'building_name_post' - 'subdivision_name_post' AS r FROM sale_offers o ORDER BY offer_id"],
    // So giá theo toà: chạy đúng câu danh sách của app (dealsSql thật), không dò chữ trong mã.
    so_gia_deals: [dealsSql(), [0, 2000]],
  };
  await ca(async () => {
    for (const t of [toa, vung, xd, chua]) await cayDat(t);
    const truoc = {}; for (const [k, [s, p]] of Object.entries(BANG)) truoc[k] = await bam(s, p);
    // Bước điền thật, trong giao dịch của ca (không tự COMMIT) — để SAVEPOINT và ROLLBACK của ca còn hiệu lực.
    await buocNguyenVan(c, { tuGiaoDich: false });
    for (const [k, [s, p]] of Object.entries(BANG)) assert.equal(await bam(s, p), truoc[k], `bảng ${k} đổi sau bước điền`);
    const { rows } = await c.query(`SELECT offer_id, building_name_post, subdivision_name_post FROM sale_offers WHERE offer_id = ANY ($1)`,
      [[toa.offer_id, vung.offer_id, xd.offer_id, chua.offer_id]]);
    const theo = Object.fromEntries(rows.map((r) => [r.offer_id, [r.building_name_post, r.subdivision_name_post]]));
    assert.deepEqual(theo[toa.offer_id], [null, null], `tin gắn mức toà ${toa.offer_id} mang giá trị nguyên văn`);
    assert.deepEqual(theo[vung.offer_id], [null, null], `tin gắn mức vùng ${vung.offer_id} mang giá trị nguyên văn`);
    assert.deepEqual(theo[xd.offer_id], ["S7.77", "Khu Cam"], `tin xung đột ${xd.offer_id} không được điền đúng (xét như tin chưa gắn)`);
    assert.deepEqual(theo[chua.offer_id], ["S7.77", "Khu Cam"], `tin chưa gắn ${chua.offer_id} không được điền đúng (đối chứng dương)`);
    // Đối chứng đỏ của phép so giá: một câu danh sách đọc cột mới phải đổi băm sau bước điền.
    const hong = `SELECT offer_id, building_name_post FROM sale_offers WHERE offer_id = ANY ($1) ORDER BY offer_id`;
    const ids = [[xd.offer_id, chua.offer_id]];
    await c.query("SAVEPOINT dc");
    await c.query(`UPDATE sale_offer_records SET building_name_post = NULL WHERE offer_id = ANY ($1)`, ids);
    const bamTruoc = await bam(hong, ids);
    await c.query("ROLLBACK TO SAVEPOINT dc");
    assert.notEqual(await bam(hong, ids), bamTruoc, "đối chứng: câu đọc cột nguyên văn phải thấy bước điền");
  });
});

test("PL37-AC-3 đối chứng đỏ: bản sao điền cả tin đã gắn bị bắt", async () => {
  const gan = await tinMau("gan");
  const vao = { tin: [{ offer_id: gan.offer_id, post_ids: gan.post_ids }], bai: new Map(gan.bai.map((p) => [p.post_id, { chu: p.text, luc: "", o: { building: { v: tuTrongBai(p.text), cc: "chu_bai", trich: p.text, trich_ok: true } } }])) };
  const hong = tinhNguyenVan(vao)[0];
  assert.notEqual(hong.toa, null, "bản hỏng (bỏ lọc status) điền tin đã gắn");
  const that = await docDauVao(c, { offerIds: [gan.offer_id] });
  assert.equal(that.tin.length, 0, `docDauVao thật vẫn đưa tin đã gắn ${gan.offer_id} vào tập xét`);
});
