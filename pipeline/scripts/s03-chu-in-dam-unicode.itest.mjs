// s03-chu-in-dam-unicode.itest.mjs — hồ sơ _acceptance/s03-chu-in-dam-unicode-doc-nham-thue (PL46), AC-5: qua transform-zalo thật.
// Pha luật cũ (chữ đọc = chữ gốc, tiêm qua `chuDoc`) tái lập lỗi (chiều đỏ); pha PL46 (mặc định của đường chạy thật, hai lần): bài bán
// in đậm là tin bán giá tỷ, bài thuê in đậm thành tin thuê, câu tìm in đậm không thành tin; ba bài thường giữ `offer_id`, loại, giá của
// pha luật cũ (một bài đi nhánh khoá gom theo chữ `text:`); `stg_zalo_posts.text` không đổi byte nào; lần chạy hai không đổi dòng nào.
// Chỉ chạy trên DB của riêng lượt (`db/db-thu.sh oneinvest_suite_pl46 --chay`), trong BEGIN…ROLLBACK; stg bị xoá TRONG giao dịch.
import { strict as assert } from "node:assert";
import { test } from "node:test";

import pg from "pg";

import { napPhatBieu } from "../lib/nap-045.mjs";
import { NHANH, nhanhCuaBai } from "../lib/nhanh-bai-s03.mjs";
import { chuDocS03, docBaiS03, repostKey, runTransformZalo } from "../transform-zalo.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
const SNAP = "hanoi__zalo-agent__2099-07-07T000000";

const BAN = ["pl46_ban", "pl46_nguoi_a", "2099-07-07T01:00:00Z", "🏠 𝐇𝐀̀𝐍𝐆 𝐁𝐀́𝐍 #RAINBOW 1PN+ 💰 𝐆𝐈𝐀́ 𝐁𝐀́𝐍: 2,15 𝐭𝐲̉ BTP"];
const THUE = ["pl46_thue", "pl46_nguoi_b", "2099-07-07T02:00:00Z", "𝐂𝐇𝐎 𝐓𝐇𝐔𝐄̂ - ORI - Căn 2PN 2WC - 𝐆𝐢𝐚́ 𝟴𝘁𝗿"];
const TIM = ["pl46_tim", "pl46_nguoi_c", "2099-07-07T03:00:00Z", "𝐊𝐇𝐀́𝐂𝐇 𝐂𝐀̂̀𝐍 1PN+ / FULL / 8TR / KHU BS ORI"];
// Bài thường mang ký tự NFKC đổi («‼», «…», «²»); hai bài cuối không người gửi, không SĐT → khoá gom nhánh `text:`. Chúng là một
// cặp đăng lại chỉ khác «65m²» / «65m2»: `normText` giữ «²», nên khoá băm chữ gốc tách hai bài thành hai tin, còn khoá băm chữ NFKC
// gộp chúng làm một — khi đó một bài mất tin cũ, đổi offer_id. offer_id thừa kế theo bài (assignStickyIds), nên chỉ đổi cách GOM mới
// đổi được offer_id; ca chạy chính đột biến ấy (pha 3, trong SAVEPOINT) và đòi nó đỏ đúng bài này (vòng 2, finding AC-5).
const THUONG = [
  ["pl46_thuong_cham", "pl46_nguoi_d", "2099-07-07T04:00:00Z", "Cho thuê căn 2PN 60m2 view hồ… giá 9tr/tháng"],
  ["pl46_thuong_than", "pl46_nguoi_e", "2099-07-07T05:00:00Z", "Cho thuê studio 30m2 full đồ‼ giá 6tr"],
  ["pl46_thuong_text", null, "2099-07-07T06:00:00Z", "Bán căn 2PN 65m² giá 3,2 tỷ"],
  ["pl46_thuong_text2", null, "2099-07-07T06:30:00Z", "Bán căn 2PN 65m2 giá 3,2 tỷ"],
];
const BAI = [BAN, THUE, TIM, ...THUONG];
const IDS = BAI.map((b) => b[0]);
const CHU_GOC = (t) => t ?? "";

async function imLog(fn) {
  const goc = console.log;
  console.log = () => {};
  try { return await fn(); } finally { console.log = goc; }
}

/** Tin S03 (kể cả đã nghỉ) chứa bài fixture — một dòng mỗi tin. */
async function anh(c) {
  const { rows } = await c.query(
    `SELECT offer_id, kind, price_vnd::text, post_ids, n_reposts, retired_at IS NOT NULL AS nghi, retired_reason, retired_at::text
       FROM sale_offer_records WHERE source = 'S03' AND post_ids && $1::text[] ORDER BY offer_id`, [IDS]);
  return rows;
}
const songCua = (ds, id) => ds.filter((o) => o.post_ids.includes(id) && !o.nghi);
const motTin = (ds, id, pha) => {
  const s = songCua(ds, id);
  assert.equal(s.length, 1, `PL46-AC-5 ${pha}: bài ${id} cần đúng một tin sống, có ${s.length}`);
  return s[0];
};
const md5Chu = async (c) => (await c.query("SELECT post_id, md5(text) AS h FROM stg_zalo_posts WHERE post_id = ANY($1) ORDER BY post_id", [IDS])).rows;

test("PL46-AC-5 transform thật: luật cũ tái lập lỗi chữ kiểu → luật PL46 sửa ba bài in đậm, giữ ba bài thường và chữ lưu, chạy lại không đổi",
  { timeout: 900_000 }, async () => {
    assert.match(DB_URL, /\/oneinvest_suite_[a-z0-9_]+$/, "PL46-AC-5 chỉ chạy trên DB của riêng lượt oneinvest_suite_<bộ>");
    // Bài thường không người gửi, không SĐT phải đi nhánh khoá gom theo chữ — in tên nhánh để người đọc thấy.
    const [idText, , , chuText] = THUONG[2];
    const khoa = repostKey(docBaiS03(chuText).pr, { text: chuText, sender_id: null });
    assert.match(khoa, /\|text:/, `PL46-AC-5: bài ${idText} không đi nhánh khoá text:`);
    assert.notEqual(repostKey(docBaiS03(chuText).pr, { text: chuDocS03(chuText), sender_id: null }), khoa,
      `PL46-AC-5 đối chứng: khoá text: của bài ${idText} không đổi khi băm chữ NFKC — ca không bắt được đột biến khoá gom`);
    console.log(`PL46-AC-5 nhánh khoá: text: (${idText})`);

    const c = new pg.Client({ connectionString: DB_URL });
    await c.connect();
    try {
      await c.query("BEGIN");
      await c.query("SELECT pg_advisory_xact_lock(33033)");
      await napPhatBieu(c);
      await c.query("INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ($1, 'hanoi', 'zalo-agent', '{}') ON CONFLICT (snapshot_id) DO NOTHING", [SNAP]);
      await c.query("DELETE FROM stg_zalo_posts");
      for (const [id, nguoi, gio, text] of BAI) {
        await c.query(
          `INSERT INTO stg_zalo_posts (post_id, snapshot_id, agent_id, group_name, conversation_id, text, posted_at, sender_id, sender_name)
           VALUES ($1, $2, 'openclaw-hook', 'Nhóm thử PL46', 'pl46-nhom', $3, $4, $5, $5)`, [id, SNAP, text, gio, nguoi]);
      }
      const chuTruoc = await md5Chu(c);

      // (1) Luật cũ: chữ đọc = chữ gốc — chiều đỏ của lỗi.
      await imLog(() => runTransformZalo(c, { chuDoc: CHU_GOC }));
      const s1 = await anh(c);
      const ban1 = songCua(s1, BAN[0]);
      assert.ok(ban1.every((o) => o.kind !== "sale" || o.price_vnd == null),
        `PL46-AC-5 pha luật cũ: bài bán in đậm đã là tin bán có giá — fixture không tái lập lỗi`);
      assert.deepEqual(songCua(s1, THUE[0]), [], "PL46-AC-5 pha luật cũ: bài thuê in đậm đã thành tin — fixture không tái lập lỗi");
      const thuong1 = Object.fromEntries(THUONG.map(([id]) => [id, motTin(s1, id, "pha luật cũ")]));

      // (2) Luật PL46 (mặc định của đường chạy thật).
      await imLog(() => runTransformZalo(c));
      const s2 = await anh(c);
      const ban2 = motTin(s2, BAN[0], "luật PL46");
      assert.deepEqual([ban2.kind, ban2.price_vnd], ["sale", "2150000000"], `PL46-AC-5 luật PL46: bài «${BAN[3]}» không là tin bán 2,15 tỷ`);
      const thue2 = motTin(s2, THUE[0], "luật PL46");
      assert.deepEqual([thue2.kind, thue2.price_vnd], ["rent_lt", "8000000"], `PL46-AC-5 luật PL46: bài «${THUE[3]}» không là tin thuê 8 triệu`);
      assert.deepEqual(songCua(s2, TIM[0]), [], `PL46-AC-5 luật PL46: câu tìm «${TIM[3]}» vẫn là tin`);
      assert.equal(nhanhCuaBai({ post_id: TIM[0], text: TIM[3] }, new Set()), NHANH.yeuCau, "PL46-AC-5: câu tìm in đậm không rơi vào nhánh yeu-cau");
      for (const [id, , , text] of THUONG) {
        const o = motTin(s2, id, "luật PL46");
        const g = thuong1[id];
        assert.deepEqual([o.offer_id, o.kind, o.price_vnd], [g.offer_id, g.kind, g.price_vnd],
          `PL46-AC-5 luật PL46: bài thường ${id} («${text}») đổi offer_id, loại hay giá`);
      }
      assert.deepEqual(await md5Chu(c), chuTruoc, "PL46-AC-5: stg_zalo_posts.text đổi");
      assert.notEqual(chuDocS03(BAN[3]), BAN[3], "PL46-AC-5: chữ đọc của bài bán in đậm phải khác chữ gốc");

      // Chạy lại luật PL46: không đổi dòng nào.
      await imLog(() => runTransformZalo(c));
      assert.deepEqual(await anh(c), s2, "PL46-AC-5 luật PL46 chạy lần hai đổi bảng tin");

      // (3) Đối chứng dương: đột biến «khoá gom băm chữ NFKC» phải làm vòng giữ offer_id ở trên đỏ, gọi tên bài thường bị đổi.
      await c.query("SAVEPOINT pl46_dot_bien");
      await imLog(() => runTransformZalo(c, { chuKhoaGom: chuDocS03 }));
      const s3 = await anh(c);
      const doi = THUONG.filter(([id]) => { const s = songCua(s3, id); return s.length !== 1 || s[0].offer_id !== thuong1[id].offer_id; })
        .map(([id]) => id);
      console.log(`PL46-AC-5 đột biến khoá gom NFKC: bài thường đổi offer_id ${JSON.stringify(doi)}`);
      assert.ok(doi.includes(idText) || doi.includes(THUONG[3][0]),
        `PL46-AC-5 đối chứng dương: đột biến «khoá gom băm chữ NFKC» không đổi offer_id của cặp ${idText} / ${THUONG[3][0]} — ca không bắt được đột biến`);
      await c.query("ROLLBACK TO SAVEPOINT pl46_dot_bien");
    } finally {
      await c.query("ROLLBACK").catch(() => {});
      await c.end();
    }
  });
