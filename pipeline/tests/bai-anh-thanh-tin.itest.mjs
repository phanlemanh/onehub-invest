// bai-anh-thanh-tin.itest.mjs — GT9 bai-anh-thanh-tin-s03: migration 119 và lượt nạp S03 thật với móc bài ảnh.
// DB của riêng lượt (db/db-thu.sh oneinvest_suite_gt9 --chay) — bản chép máy thu. `before` áp 119 hai lần (idempotent) trên DB
// thử đó; mỗi ca trong BEGIN … ROLLBACK, xoá bài và nhãn sẵn có trong giao dịch rồi chỉ cấy bài mồi viết tay.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test, before, after } from "node:test";

import pg from "pg";

import { runTransformZalo } from "../transform-zalo.mjs";
import { localReadSql } from "../sync-cloud.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) {
  throw new Error("bai-anh-thanh-tin.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*, không chạy trên oneinvest");
}
const MIG = new URL("../../db/migrations/119_s03_image_reads.sql", import.meta.url);
const SNAP = "hanoi__zalo-agent__2099-11-19T000000";

let c;
before(async () => {
  c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  const sql = readFileSync(MIG, "utf8");
  await c.query(sql);
  await c.query(sql);
});
after(async () => { await c?.end(); });
const mot = async (sql, p = []) => (await c.query(sql, p)).rows[0];
const nhieu = async (sql, p = []) => (await c.query(sql, p)).rows;

/** Một ca: giao dịch riêng, kho bài và nhãn S03 rỗng, một snapshot mồi; lùi hết khi xong. */
async function ca(fn) {
  await c.query("BEGIN");
  try {
    await c.query("DELETE FROM stg_zalo_posts");
    await c.query("DELETE FROM silver_labels WHERE source_code = 'S03'");
    await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ($1, 'hanoi', 'zalo-agent', '{}')
                   ON CONFLICT (snapshot_id) DO NOTHING`, [SNAP]);
    await fn();
  } finally {
    await c.query("ROLLBACK");
  }
}

/** Lượt nạp im lặng; trả mọi dòng log và cảnh báo. */
async function nap() {
  const log = console.log, warn = console.warn, dong = [];
  console.log = (...a) => dong.push(a.join(" "));
  console.warn = (...a) => dong.push(a.join(" "));
  try { await runTransformZalo(c); return dong; } finally { console.log = log; console.warn = warn; }
}

let so = 0;
const ma = (t) => `t_gt9_${process.pid}_${t}_${++so}`;
/** Cấy một bài; ảnh là danh sách băm tệp. */
async function bai({ text = "https://f.zalo/x.jpg", at = "2026-11-16T03:00:00Z", sender = "s_gt9_a", nhom = "g_gt9", anh = [] } = {}) {
  const post_id = ma("bai");
  await c.query(
    `INSERT INTO stg_zalo_posts (post_id, snapshot_id, agent_id, group_name, conversation_id, sender_id, text, posted_at, media_files)
     VALUES ($1, $2, 'openclaw-hook', 'Nhóm mồi GT9', $3, $4, $5, $6, $7::jsonb)`,
    [post_id, SNAP, nhom, sender, text, at, JSON.stringify(anh.map((sha256, i) => ({ file: `media/${post_id}_${i}.jpg`, sha256 })))]);
  return post_id;
}
const O = (ghi = {}) => {
  const goc = {
    kind: "sale", price_min_vnd: 3_200_000_000, price_max_vnd: null, area_m2: 70, bedrooms: 2, multi_unit: "no", seller_phone: null,
    building: null, ...ghi,
  };
  return Object.fromEntries(Object.entries(goc).map(([k, v]) => [k, { v, cc: "anh", trich: k === "price_min_vnd" ? (ghi.trich ?? "") : "" }]));
};
/** Cấy nhãn đọc gộp dg3-s03-v3 cho một bài. */
async function nhan(post_id, ghi = {}, { intent = "offer", json_ok = true } = {}) {
  const { trich, ...o } = ghi;
  return (await mot(
    `INSERT INTO silver_labels (source_code, post_id, text_hash, model, prompt_version, listing_intent, probabilities, json_ok, run_id)
     VALUES ('S03', $1, 'gt9', 'gt9-model', 'dg3-s03-v3', $2, $3::jsonb, $4, 'gt9-itest') RETURNING label_id`,
    [post_id, intent, JSON.stringify({ o: O({ ...o, trich }) }), json_ok])).label_id;
}
const batCongTac = (fromDate = null) => c.query("UPDATE s03_image_read_switch SET enabled = true, from_date = $1", [fromDate]);
const tatCongTac = () => c.query("UPDATE s03_image_read_switch SET enabled = false");
const tinCua = (post_id) => mot(`SELECT * FROM sale_offers WHERE source = 'S03' AND $1 = ANY(post_ids)`, [post_id]);
const tinS03 = () => nhieu(`SELECT offer_id, kind, price_vnd, area_m2, bedrooms, seller_ref, confidence, post_ids FROM sale_offers
                             WHERE source = 'S03' ORDER BY offer_id`);
const so_ = (post_id) => mot(`SELECT * FROM s03_image_post_reads WHERE post_id = $1`, [post_id]);

test("GT9-AC-6 cột sổ: đúng danh sách cột, không có cột chữ bài, tên, SĐT", async () => {
  const cot = (await nhieu(`SELECT column_name FROM information_schema.columns WHERE table_name = 's03_image_post_reads'
                             ORDER BY ordinal_position`)).map((r) => r.column_name);
  assert.deepEqual(cot, ["post_id", "label_id", "label_post_id", "model", "prompt_version", "file_sha256", "rule_version", "outcome",
    "reason", "read_at"]);
  for (const cam of ["text", "sender_name", "seller_phone", "seller_name"]) assert.ok(!cot.includes(cam), cam);
  const cong = await nhieu("SELECT enabled, from_date FROM s03_image_read_switch");
  assert.deepEqual(cong, [{ enabled: false, from_date: null }], "công tắc có sẵn đúng một dòng tắt");
});

test("GT9-AC-6 sổ: một dòng mỗi bài đủ trường, chạy lại không nhân dòng, nhãn đổi thì cập nhật dòng", async () => {
  await ca(async () => {
    // Một tin chữ giữ lượt nạp khác rỗng khi bài ảnh bị chặn (writeOffers không đối soát lượt rỗng).
    await bai({ text: "Bán căn 2PN 75m2 giá 4,1 tỷ", sender: "s_gt9_chu6", at: "2026-11-15T03:00:00Z" });
    const p = await bai({ anh: ["h_gt9_1"] });
    const lab = await nhan(p);
    await batCongTac();
    await nap();
    const d = await so_(p);
    assert.equal(d.label_id, String(lab)); assert.equal(d.label_post_id, p); assert.equal(d.model, "gt9-model");
    assert.equal(d.prompt_version, "dg3-s03-v3"); assert.deepEqual(d.file_sha256, ["h_gt9_1"]); assert.equal(d.rule_version, "bai-anh@1");
    assert.equal(d.outcome, "accepted"); assert.equal(d.reason, null);
    await nap();
    assert.equal((await mot(`SELECT count(*)::int n FROM s03_image_post_reads WHERE post_id = $1`, [p])).n, 1);
    // Review Focus 1: nhãn mới về giữa hai lượt đổi kết quả → cập nhật đúng dòng.
    await c.query(`UPDATE silver_labels SET probabilities = $2::jsonb WHERE post_id = $1`, [p, JSON.stringify({ o: O({ multi_unit: "yes" }) })]);
    await nap();
    const d2 = await so_(p);
    assert.equal(d2.outcome, "rejected"); assert.equal(d2.reason, "nhieu-can");
    assert.equal((await mot(`SELECT count(*)::int n FROM s03_image_post_reads WHERE post_id = $1`, [p])).n, 1);
  });
});

test("GT9-AC-1 công tắc tắt hoặc thiếu bảng: tập tin và từng cột giống hệt lượt không móc, sổ không có dòng mới", async () => {
  await ca(async () => {
    const chu = await bai({ text: "Bán căn 2PN 75m2 giá 4,1 tỷ", sender: "s_gt9_chu", at: "2026-11-15T03:00:00Z" });
    const anh = await bai({ anh: ["h_gt9_ac1"] });
    await nhan(anh);
    await nap();
    const tat = await tinS03();
    assert.ok(tat.some((t) => t.post_ids.includes(chu)));
    assert.ok(!tat.some((t) => t.post_ids.includes(anh)));
    assert.equal((await mot("SELECT count(*)::int n FROM s03_image_post_reads")).n, 0);
    // Thiếu bảng công tắc: đổi tên trong giao dịch, lượt nạp coi như tắt.
    await c.query("ALTER TABLE s03_image_read_switch RENAME TO s03_image_read_switch_an");
    await nap();
    assert.deepEqual(await tinS03(), tat);
  });
});

test("GT9-AC-2 công tắc bật: đúng một tin mang ô của nhãn, người đăng của bài, độ tin medium; chạy lại giữ nguyên", async () => {
  await ca(async () => {
    const p = await bai({ sender: "s_gt9_ac2" });
    // Có giá trần trong khoảng 10% để tin phải mang giá thấp (đột biến lấy giá cao thì đỏ ở price_vnd).
    await nhan(p, { kind: "rent_lt", price_min_vnd: 15_000_000, price_max_vnd: 15_500_000, area_m2: 60, bedrooms: 2 });
    await batCongTac();
    await nap();
    const t = await tinCua(p);
    assert.ok(t, "có tin");
    assert.equal(t.kind, "rent_lt", "kind"); assert.equal(Number(t.price_vnd), 15_000_000, "price_vnd"); assert.equal(Number(t.area_m2), 60, "area_m2");
    assert.equal(t.bedrooms, 2, "bedrooms"); assert.equal(t.seller_ref, "s_gt9_ac2", "seller_ref"); assert.equal(t.confidence, "medium", "confidence");
    const truoc = await tinS03();
    await nap();
    assert.deepEqual(await tinS03(), truoc, "offer_id và giá trị giữ nguyên khi chạy lại");
  });
});

test("GT9-AC-4 năm bài cùng tệp của hai người, một bài mang nhãn: một tin chứa cả năm bài, người đăng bài sớm nhất", async () => {
  await ca(async () => {
    const ids = [];
    for (const [i, s] of ["s_gt9_A", "s_gt9_B", "s_gt9_B", "s_gt9_A", "s_gt9_B"].entries()) {
      ids.push(await bai({ sender: s, at: `2026-11-16T0${i + 1}:00:00Z`, anh: ["h_gt9_ac4"] }));
    }
    await nhan(ids[2]);
    await batCongTac();
    await nap();
    const t = await tinCua(ids[0]);
    assert.ok(t);
    assert.deepEqual([...t.post_ids].sort(), [...ids].sort());
    assert.equal(t.seller_ref, "s_gt9_A");
  });
});

test("GT9-AC-5 trùng tin chữ cùng người: không sinh tin mới, tin chữ không đổi; giá lệch trên 2% thì tin riêng", async () => {
  await ca(async () => {
    const chu = await bai({ text: "Bán căn 2PN giá 3,2 tỷ", sender: "s_gt9_ac5", at: "2026-11-14T03:00:00Z" });
    const trung = await bai({ sender: "s_gt9_ac5", at: "2026-11-16T03:00:00Z", nhom: "g_gt9_khac" });
    const khac = await bai({ sender: "s_gt9_ac5", at: "2026-11-16T04:00:00Z", nhom: "g_gt9_khac" });
    const khacPhong = await bai({ sender: "s_gt9_ac5", at: "2026-11-16T05:00:00Z", nhom: "g_gt9_khac" });
    await nhan(trung, { price_min_vnd: 3_230_000_000 });
    await nhan(khac, { price_min_vnd: 3_400_000_000 });
    // Cùng người, cùng giá, nhưng 3PN mâu thuẫn tin chữ 2PN: căn khác, phải thành tin riêng (đột biến bỏ so số phòng thì đỏ).
    await nhan(khacPhong, { price_min_vnd: 3_200_000_000, bedrooms: 3 });
    await nap();
    const tinChuTruoc = await tinCua(chu);
    await batCongTac();
    await nap();
    assert.equal((await so_(trung)).reason, "trung-tin-chu");
    assert.equal(await tinCua(trung), undefined);
    const tinChuSau = await tinCua(chu);
    for (const k of ["offer_id", "kind", "price_vnd", "area_m2", "bedrooms", "seller_ref", "post_ids"]) assert.deepEqual(tinChuSau[k], tinChuTruoc[k], k);
    assert.ok(await tinCua(khac), "giá lệch trên 2% vẫn thành tin riêng");
    assert.ok(await tinCua(khacPhong), "bedrooms: số phòng mâu thuẫn tin chữ vẫn thành tin riêng");
  });
});

test("GT9-AC-7 tắt rồi bật lại: tin đọc từ ảnh nghỉ rồi sống lại đúng mã, tin chữ giữ nguyên", async () => {
  await ca(async () => {
    const chu = await bai({ text: "Bán căn 2PN 75m2 giá 4,1 tỷ", sender: "s_gt9_chu7", at: "2026-11-15T03:00:00Z" });
    const p = await bai({ sender: "s_gt9_ac7" });
    await nhan(p);
    await batCongTac();
    await nap();
    const t = await tinCua(p);
    const chuTruoc = await tinCua(chu);
    await tatCongTac();
    await nap();
    assert.equal(await tinCua(p), undefined, "tin đọc từ ảnh nghỉ");
    assert.deepEqual(await tinCua(chu), chuTruoc, "tin chữ giữ từng cột");
    await batCongTac();
    await nap();
    assert.equal((await tinCua(p)).offer_id, t.offer_id, "sống lại đúng mã");
  });
});

test("GT9-AC-7 from_date theo ngày Việt Nam: biên 16:59Z và 17:00Z", async () => {
  await ca(async () => {
    const truoc = await bai({ sender: "s_gt9_t", at: "2026-11-14T16:59:59Z" });
    const sau = await bai({ sender: "s_gt9_s", at: "2026-11-14T17:00:00Z" });
    await nhan(truoc); await nhan(sau, { price_min_vnd: 3_300_000_000 });
    await batCongTac("2026-11-15");
    await nap();
    assert.equal(await so_(truoc), undefined);
    assert.ok(await tinCua(sau));
  });
});

// Tiêm lỗi đúng câu của móc: bọc client.query, câu khớp mẫu thì ném. Lượt phải ném trước bước ghi tin, nên kho tin không đổi
// ngay cả khi chưa hoàn lại; lỗi nêu điểm hỏng.
for (const [diem, mau] of [
  ["đọc nhãn", /FROM silver_labels WHERE source_code = 'S03' AND prompt_version/],
  ["đọc băm", /jsonb_typeof\(media_files\) = 'array'/],
  ["ghi sổ", /INSERT INTO s03_image_post_reads/],
]) {
  test(`GT9-AC-7 lỗi ${diem} khi công tắc bật: cả lượt dừng, không tin nào đổi, lỗi nêu điểm hỏng`, async () => {
    await ca(async () => {
      const p = await bai({ sender: "s_gt9_loi" });
      await nhan(p);
      await batCongTac();
      const tinTruoc = await tinS03();
      const goc = c.query;
      c.query = function (sql, ...r) {
        if (typeof sql === "string" && mau.test(sql)) return Promise.reject(new Error("tiêm lỗi"));
        return goc.call(this, sql, ...r);
      };
      try {
        await assert.rejects(nap(), (e) => e.message.includes(`GT9 bài ảnh: lỗi ${diem}`));
      } finally {
        c.query = goc;
      }
      assert.deepEqual(await tinS03(), tinTruoc, "không tin nào đổi");
    });
  });
}

// AC-8: chạy đúng câu đọc thật của sync-cloud trên DB thử. Một người bán có cả tin chữ lẫn tin ảnh (Review Focus 5), một người
// bán chỉ có tin ảnh; một nhà gắn cả hai loại tin, một nhà chỉ gắn tin ảnh.
test("GT9-AC-8 sync-cloud: không dòng nào của tin đọc từ ảnh rời máy, tin chữ và người bán có tin chữ vẫn lên", async () => {
  await ca(async () => {
    const chu = await bai({ text: "Bán căn 2PN 75m2 giá 4,1 tỷ lh 0912345678", sender: "s_gt9_ac8", at: "2026-11-15T03:00:00Z" });
    const anhCung = await bai({ sender: "s_gt9_ac8", at: "2026-11-16T03:00:00Z", nhom: "g_gt9_khac" });
    const anhRieng = await bai({ sender: "s_gt9_ac8b", at: "2026-11-16T04:00:00Z" });
    await nhan(anhCung, { price_min_vnd: 6_000_000_000, seller_phone: "0912345678" });
    await nhan(anhRieng, { price_min_vnd: 7_000_000_000, seller_phone: "0987654321" });
    // View sellers chỉ gồm SĐT có trong danh bạ người (registry_aliases kind sdt): cấy cả hai số để nhánh sellers được đo thật.
    await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES
      ('pty_01GT9AAAAAAAAAAAAAAAAAAAAA', 'sdt', '+84912345678', 'S03'), ('pty_01GT9BBBBBBBBBBBBBBBBBBBBB', 'sdt', '+84987654321', 'S03')
      ON CONFLICT DO NOTHING`);
    await batCongTac();
    await nap();
    const [tChu, tCung, tRieng] = [await tinCua(chu), await tinCua(anhCung), await tinCua(anhRieng)];
    assert.ok(tChu && tCung && tRieng, "đủ ba tin");
    const anhIds = (await nhieu("SELECT offer_id FROM s03_image_offer_ids")).map((r) => r.offer_id);
    assert.deepEqual(anhIds.sort(), [tCung.offer_id, tRieng.offer_id].sort());
    const nhaChung = (await mot("INSERT INTO properties DEFAULT VALUES RETURNING id")).id;
    const nhaAnh = (await mot("INSERT INTO properties DEFAULT VALUES RETURNING id")).id;
    await c.query("INSERT INTO property_offers (property_id, offer_id) VALUES ($1, $2), ($1, $3), ($4, $5)",
      [nhaChung, tChu.offer_id, tCung.offer_id, nhaAnh, tRieng.offer_id]);
    for (const t of [tChu, tCung, tRieng]) {
      await c.query("INSERT INTO offer_price_rank (offer_id, kind, run_id) VALUES ($1, $2, 'gt9-itest')", [t.offer_id, t.kind]);
    }
    const doc = async (t) => (await nhieu(localReadSql(t, "*", { coAnh: true }))).map((r) => JSON.parse(r.j));
    const offers = (await doc("sale_offers")).map((r) => r.offer_id);
    assert.ok(offers.includes(tChu.offer_id), "tin chữ lên");
    for (const t of [tCung, tRieng]) assert.ok(!offers.includes(t.offer_id), "tin đọc từ ảnh ở lại");
    for (const bang of ["property_offers", "offer_price_rank"]) {
      const ids = (await doc(bang)).map((r) => r.offer_id);
      assert.ok(ids.includes(tChu.offer_id), `${bang}: dòng tin chữ lên`);
      for (const t of [tCung, tRieng]) assert.ok(!ids.includes(t.offer_id), `${bang}: dòng tin ảnh ở lại`);
    }
    const nha = (await doc("properties")).map((r) => String(r.id));
    assert.ok(nha.includes(String(nhaChung)), "nhà có tin chữ lên");
    assert.ok(!nha.includes(String(nhaAnh)), "nhà chỉ gắn tin ảnh ở lại");
    const hash = async (o) => (await mot("SELECT seller_phone_hash h FROM sale_offers WHERE offer_id = $1", [o])).h;
    const nguoi = (await doc("sellers")).map((r) => r.phone_hash);
    const [hChu, hRieng] = [await hash(tChu.offer_id), await hash(tRieng.offer_id)];
    assert.ok(hChu && hRieng, "ca mồi phải có SĐT ở cả hai người bán để đo sellers");
    assert.ok(nguoi.includes(hChu), "người bán có tin chữ vẫn lên (Review Focus 5)");
    assert.ok(!nguoi.includes(hRieng), "người bán chỉ có tin ảnh ở lại");
    const tatCa = (await nhieu(localReadSql("sellers", "*"))).map((r) => JSON.parse(r.j).phone_hash);
    assert.ok(tatCa.includes(hRieng), "đối chứng: không lọc thì người bán chỉ có tin ảnh có trong view");
  });
});
