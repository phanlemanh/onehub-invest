// s03-loc-gia-thue-sai.itest.mjs — hồ sơ _acceptance/s03-loc-gia-thue-sai (PL44), AC-5: qua transform-zalo thật. Pha luật PL43 tiêm
// qua `luatPl43` tái lập ba lỗi (chiều đỏ); pha luật PL44 (mặc định của đường chạy thật): bài bán «cắt 700tr» không thành tin, «6tr5,»
// giá 6,5 triệu, câu tìm «KH 1 nữ …» không thành tin, tin thuê thật «Villa … 100tr/ tháng» y nguyên; lần hai không đổi dòng nào.
// Chỉ chạy trên DB của riêng lượt (`db/db-thu.sh oneinvest_suite_pl44 --chay`), trong BEGIN…ROLLBACK; stg bị xoá TRONG giao dịch.
// Fixture viết tay, khoá `pl44_…`; chữ bài «cắt 700tr» là câu thật đầy đủ (DB máy thu 28/11) có vế «- 700tr» làm giá.
import { strict as assert } from "node:assert";
import { test } from "node:test";

import pg from "pg";

import { napPhatBieu } from "../lib/nap-045.mjs";
import { NHANH, nhanhCuaBai } from "../lib/nhanh-bai-s03.mjs";
import { LUAT_PL43, runTransformZalo } from "../transform-zalo.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
const SNAP = "hanoi__zalo-agent__2099-06-06T000000";

const CAT = ["pl44_cat", "pl44_nguoi_a", "2099-06-06T01:00:00Z", "Căn 2n era lankmark cắt 700tr Thanh toán tiến độ . Gốc 4.630 - 700tr = 3.930 Ib ngay cho e"];
const TR5 = ["pl44_tr5", "pl44_nguoi_b", "2099-06-06T02:00:00Z", "1PN+ NTCB 6tr5, 1/12 ở được"];
const TIM = ["pl44_tim", "pl44_nguoi_c", "2099-06-06T03:00:00Z", "KH 1 nữ 1/12 in Stu full 7tr khu tropical"];
const VILLA = ["pl44_villa", "pl44_nguoi_d", "2099-06-06T04:00:00Z", "Villa T13 8PN Giá 100tr/ tháng"];
const BAI = [CAT, TR5, TIM, VILLA];
const IDS = BAI.map((b) => b[0]);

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
  assert.equal(s.length, 1, `PL44-AC-5 ${pha}: bài ${id} cần đúng một tin sống, có ${s.length}`);
  return s[0];
};

test("PL44-AC-5 transform thật: luật PL43 tái lập ba lỗi → luật PL44 bỏ tin bán và câu tìm, sửa giá «6tr5,», giữ tin Villa, chạy lại không đổi",
  { timeout: 900_000 }, async () => {
    assert.match(DB_URL, /\/oneinvest_suite_[a-z0-9_]+$/, "PL44-AC-5 chỉ chạy trên DB của riêng lượt oneinvest_suite_<bộ>");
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
           VALUES ($1, $2, 'openclaw-hook', 'Nhóm thử PL44', 'pl44-nhom', $3, $4, $5, $5)`, [id, SNAP, text, gio, nguoi]);
      }

      // (1) Luật PL43 tiêm qua tham số khai — chiều đỏ: fixture phải tái lập đúng ba lỗi.
      await imLog(() => runTransformZalo(c, { luatPl43: LUAT_PL43 }));
      const s1 = await anh(c);
      const cat1 = motTin(s1, CAT[0], "pha luật PL43");
      assert.deepEqual([cat1.kind, cat1.price_vnd], ["rent_lt", "700000000"], `PL44-AC-5 pha luật PL43: bài «${CAT[3]}» không là tin thuê 700 triệu — fixture không tái lập lỗi`);
      const tr51 = motTin(s1, TR5[0], "pha luật PL43");
      assert.deepEqual([tr51.kind, tr51.price_vnd], ["rent_lt", "6000000"], `PL44-AC-5 pha luật PL43: bài «${TR5[3]}» không đọc 6 triệu — fixture không tái lập lỗi`);
      assert.equal(motTin(s1, TIM[0], "pha luật PL43").kind, "rent_lt", `PL44-AC-5 pha luật PL43: câu tìm «${TIM[3]}» không thành tin thuê — fixture không tái lập lỗi`);
      const villa1 = motTin(s1, VILLA[0], "pha luật PL43");
      assert.deepEqual([villa1.kind, villa1.price_vnd], ["rent_lt", "100000000"], "PL44-AC-5 pha luật PL43: tin Villa không là tin thuê 100 triệu");

      // (2) Luật PL44 (mặc định của đường chạy thật).
      await imLog(() => runTransformZalo(c));
      const s2 = await anh(c);
      assert.deepEqual(songCua(s2, CAT[0]), [], `PL44-AC-5 luật PL44: bài bán «${CAT[3]}» vẫn là tin`);
      const tr52 = motTin(s2, TR5[0], "luật PL44");
      assert.deepEqual([tr52.kind, tr52.price_vnd], ["rent_lt", "6500000"], `PL44-AC-5 luật PL44: bài «${TR5[3]}» sai loại hay giá`);
      assert.deepEqual(songCua(s2, TIM[0]), [], `PL44-AC-5 luật PL44: câu tìm «${TIM[3]}» vẫn là tin`);
      assert.equal(nhanhCuaBai({ post_id: TIM[0], text: TIM[3] }, new Set()), NHANH.yeuCau, "PL44-AC-5: câu tìm không rơi vào nhánh yeu-cau");
      assert.deepEqual(s2.find((o) => o.offer_id === villa1.offer_id), villa1, "PL44-AC-5 luật PL44: tin Villa đổi");

      // Chạy lại luật PL44: không đổi dòng nào.
      await imLog(() => runTransformZalo(c));
      assert.deepEqual(await anh(c), s2, "PL44-AC-5 luật PL44 chạy lần hai đổi bảng tin");
    } finally {
      await c.query("ROLLBACK").catch(() => {});
      await c.end();
    }
  });
