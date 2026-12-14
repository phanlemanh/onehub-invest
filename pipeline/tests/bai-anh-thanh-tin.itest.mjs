// bai-anh-thanh-tin.itest.mjs — GT9 bai-anh-thanh-tin-s03: migration 119 và lượt nạp S03 thật với móc bài ảnh.
// DB của riêng lượt (db/db-thu.sh oneinvest_suite_gt9 --chay) — bản chép máy thu. `before` áp 119 hai lần (idempotent) trên DB
// thử đó; mỗi ca trong BEGIN … ROLLBACK, xoá bài và nhãn sẵn có trong giao dịch rồi chỉ cấy bài mồi viết tay.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test, before, after } from "node:test";

import pg from "pg";

import { runTransformZalo } from "../transform-zalo.mjs";
import { baiAnhThanhBaiDoc } from "../lib/bai-anh-thanh-tin.mjs";
import { localReadSql, locTinAnh } from "../sync-cloud.mjs";
import { BAI_PHU_TEP_CHUNG, LUAT_AC3, MA_TRAN_AC3, TU_NGAY_AC3, oNhan } from "./fixtures/bai-anh-ma-tran-ac3.mjs";
import { banSaoMoDun } from "./fixtures/ban-sao-mo-dun.mjs";

const LIB = new URL("../lib/bai-anh-thanh-tin.mjs", import.meta.url);
const SYNC = new URL("../sync-cloud.mjs", import.meta.url);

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
    await c.query("DELETE FROM s03_image_post_reads");
    await c.query("UPDATE s03_image_read_switch SET enabled = false, from_date = NULL");
    await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ($1, 'hanoi', 'zalo-agent', '{}')
                   ON CONFLICT (snapshot_id) DO NOTHING`, [SNAP]);
    await fn();
  } finally {
    await c.query("ROLLBACK");
  }
}

/** Lượt nạp im lặng; trả mọi dòng log và cảnh báo. `docBaiAnh: null` là lượt bỏ móc; truyền hàm của bản sao lib là lượt đột biến. */
async function nap(tuyChon = {}) {
  const log = console.log, warn = console.warn, dong = [];
  console.log = (...a) => dong.push(a.join(" "));
  console.warn = (...a) => dong.push(a.join(" "));
  try { await runTransformZalo(c, tuyChon); return dong; } finally { console.log = log; console.warn = warn; }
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
/** Cấy nhãn đọc gộp dg3-s03-v3 cho một bài; `o` là ô nhãn đã dựng. */
async function nhanO(post_id, o, { intent = "offer", json_ok = true } = {}) {
  return (await mot(
    `INSERT INTO silver_labels (source_code, post_id, text_hash, model, prompt_version, listing_intent, probabilities, json_ok, run_id)
     VALUES ('S03', $1, 'gt9', 'gt9-model', 'dg3-s03-v3', $2, $3::jsonb, $4, 'gt9-itest') RETURNING label_id`,
    [post_id, intent, JSON.stringify({ o }), json_ok])).label_id;
}
/** Cấy nhãn đọc gộp dg3-s03-v3 cho một bài từ giá trị thô. */
async function nhan(post_id, ghi = {}, tuyChon = {}) {
  const { trich, ...o } = ghi;
  return nhanO(post_id, O({ ...o, trich }), tuyChon);
}
const batCongTac = (fromDate = null) => c.query("UPDATE s03_image_read_switch SET enabled = true, from_date = $1", [fromDate]);
const tatCongTac = () => c.query("UPDATE s03_image_read_switch SET enabled = false");
const tinCua = (post_id) => mot(`SELECT * FROM sale_offers WHERE source = 'S03' AND $1 = ANY(post_ids)`, [post_id]);
const tinS03 = () => nhieu(`SELECT offer_id, kind, price_vnd, area_m2, bedrooms, seller_ref, confidence, post_ids FROM sale_offers
                             WHERE source = 'S03' ORDER BY offer_id`);
const so_ = (post_id) => mot(`SELECT * FROM s03_image_post_reads WHERE post_id = $1`, [post_id]);
const soCacDong = () => nhieu("SELECT post_id, label_id, outcome, reason FROM s03_image_post_reads ORDER BY post_id");
/** Bản ghi tin S03 chạm các bài đã cấy, cả tin đã nghỉ: offer_id → mọi cột của sale_offer_records. */
const banGhi = async (ids) => new Map((await nhieu(
  `SELECT offer_id, to_jsonb(r) AS r FROM sale_offer_records r WHERE source = 'S03' AND post_ids && $1::text[] ORDER BY offer_id`, [ids],
)).map((x) => [x.offer_id, x.r]));
/** Phát biểu sống của các bài đã cấy, bỏ mã dòng và các mốc giờ ghi. */
const phatBieu = (ids) => nhieu(
  `SELECT subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence FROM field_assertions
    WHERE retracted_at IS NULL AND subject_key = ANY($1::text[])
    ORDER BY subject_key, field, value, method, method_version NULLS FIRST, rule_id NULLS FIRST, evidence::text`, [ids.map((p) => `S03:${p}`)]);
/** offer_id lệch giữa hai ảnh chụp banGhi: chỉ có ở một bên, hoặc khác ít nhất một cột (kèm tên cột). */
function lechTin(a, b) {
  const out = [];
  for (const id of [...new Set([...a.keys(), ...b.keys()])].sort()) {
    if (!a.has(id) || !b.has(id)) { out.push(`${id} (chỉ ở ${a.has(id) ? "bản trước" : "bản sau"})`); continue; }
    const x = a.get(id), y = b.get(id);
    const cot = [...new Set([...Object.keys(x), ...Object.keys(y)])].filter((k) => JSON.stringify(x[k]) !== JSON.stringify(y[k]));
    if (cot.length) out.push(`${id} (${cot.join(", ")})`);
  }
  return out;
}
/** Số tin đang sống ở bản trước mà bản sau cho nghỉ, và số tin sống ở bản sau mà bản trước không sống. */
function demDoi(truoc, sau) {
  const song = (m, id) => m.has(id) && m.get(id).retired_at === null;
  const ids = [...new Set([...truoc.keys(), ...sau.keys()])];
  return { nghi: ids.filter((id) => song(truoc, id) && !song(sau, id)).length, moi: ids.filter((id) => !song(truoc, id) && song(sau, id)).length };
}
/** Kết quả một bài ảnh sau lượt nạp: mã lý do của sổ; null khi sổ accepted và bài nằm trong một tin sống. */
async function ketQuaBai(post_id) {
  const [s, t] = [await so_(post_id), await tinCua(post_id)];
  if (!s) return t ? "khong-so-co-tin" : "khong-xet";
  if (s.outcome === "accepted") return t ? null : "accepted-khong-tin";
  return t ? `${s.reason}-co-tin` : s.reason;
}
/** Chạy `fn` trong một savepoint rồi lùi: lượt đột biến không để lại gì cho lượt sau. */
async function thuRoiLui(fn) {
  await c.query("SAVEPOINT gt9_thu");
  try { return await fn(); } finally { await c.query("ROLLBACK TO SAVEPOINT gt9_thu"); }
}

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

test("GT9-AC-1 công tắc tắt hoặc thiếu bảng: tin, từng cột, phát biểu giống hệt lượt bỏ móc, sổ không có dòng mới", async () => {
  await ca(async () => {
    const chu = await bai({ text: "Bán căn 2PN 75m2 giá 4,1 tỷ", sender: "s_gt9_chu", at: "2026-11-15T03:00:00Z" });
    const anh = await bai({ anh: ["h_gt9_ac1"] });
    await nhan(anh);
    const ids = [chu, anh];
    const soDong = async () => (await mot("SELECT count(*)::int n FROM s03_image_post_reads")).n;
    // Vật đối chiếu: lượt bỏ móc, transform không gọi mô-đun bài ảnh.
    await nap({ docBaiAnh: null });
    const goc = { tin: await banGhi(ids), pb: await phatBieu(ids) };
    assert.ok([...goc.tin.values()].some((r) => r.post_ids.includes(chu) && r.retired_at === null), "GT9-AC-1 đối chứng dương: lượt bỏ móc có tin chữ sống");
    assert.ok(![...goc.tin.values()].some((r) => r.post_ids.includes(anh)), "GT9-AC-1 lượt bỏ móc không có tin của bài ảnh");
    assert.ok(goc.pb.length > 0, "GT9-AC-1 đối chứng dương: lượt bỏ móc có phát biểu để so");
    const soVoiGoc = async (luot) => {
      const lech = lechTin(goc.tin, await banGhi(ids));
      assert.deepEqual(lech, [], `GT9-AC-1 ${luot}: offer_id lệch so với lượt bỏ móc: ${lech.join("; ")}`);
      const pb = await phatBieu(ids);
      assert.deepEqual(pb, goc.pb, `GT9-AC-1 ${luot}: phát biểu lệch so với lượt bỏ móc (${goc.pb.length} → ${pb.length} dòng)`);
      assert.equal(await soDong(), 0, `GT9-AC-1 ${luot}: sổ dấu vết có dòng mới`);
    };
    await nap();
    await soVoiGoc("công tắc tắt");
    // Thiếu bảng công tắc: đổi tên trong giao dịch, lượt nạp coi như tắt.
    await c.query("ALTER TABLE s03_image_read_switch RENAME TO s03_image_read_switch_an");
    await nap();
    await soVoiGoc("thiếu bảng công tắc");
  });
});

// AC-3: cùng ma trận viết trước với test thuần (tests/fixtures/bai-anh-ma-tran-ac3.mjs), ở đây chạy transform thật và đọc sổ
// s03_image_post_reads. Mỗi ô một bài, một người đăng, một tệp; ô «tệp mang hai nhãn» nhận nhãn qua hai bài phụ đăng trước ngày bật.
async function cayAc3() {
  const baiCua = new Map();
  for (const [i, o] of MA_TRAN_AC3.entries()) {
    const p = await bai({ sender: `s_gt9_ac3_${i}`, at: o.gio, nhom: "g_gt9_ac3", anh: [o.tepChung ? "h_gt9_ac3_chung" : `h_gt9_ac3_${i}`] });
    baiCua.set(o.id, p);
    if (!o.tepChung) await nhanO(p, oNhan(o.ghi), { intent: o.intent, json_ok: o.json_ok });
  }
  const phu = [];
  for (const ph of BAI_PHU_TEP_CHUNG) {
    const p = await bai({ sender: `s_gt9_ac3_${ph.id}`, at: ph.gio, nhom: "g_gt9_ac3", anh: ["h_gt9_ac3_chung"] });
    phu.push(p);
    await nhanO(p, oNhan(ph.ghi));
  }
  await batCongTac(TU_NGAY_AC3);
  return { baiCua, phu };
}
const ketQuaAc3 = async (baiCua) => new Map(await Promise.all(MA_TRAN_AC3.map(async (o) => [o.id, await ketQuaBai(baiCua.get(o.id))])));

test("GT9-AC-3 ma trận viết trước qua transform: ô chặn không thành tin và sổ ghi đúng lý do, bốn ô đối chứng thành tin", async () => {
  await ca(async () => {
    const { baiCua, phu } = await cayAc3();
    await nap();
    const kq = await ketQuaAc3(baiCua);
    let daKiem = 0;
    for (const o of MA_TRAN_AC3) {
      assert.equal(kq.get(o.id), o.ly_do, `GT9-AC-3 ô ${o.id}: phải ${o.ly_do ? `bị chặn, sổ ghi ${o.ly_do}` : "thành tin, sổ accepted"}`);
      daKiem++;
    }
    assert.equal(daKiem, MA_TRAN_AC3.length, "GT9-AC-3 số assert bằng số ô");
    for (const p of phu) assert.equal(await so_(p), undefined, "GT9-AC-3 bài phụ đăng trước ngày bật không được xét");
  });
});

/**
 * Một lượt AC-3 trong savepoint với móc `docBaiAnh` (lib thật hay bản gỡ luật). Sổ được chụp ngay sau móc, trước bước ghi tin: gỡ một
 * luật có thể cho ô lọt tới bước ghi với giá trị mà bảng tin không nhận (gỡ thieu-loai → kind rỗng → 23502 NOT NULL), lượt dừng ở
 * ràng buộc mà vẫn đọc được kết quả từng ô trên sổ. Lỗi không phải ràng buộc (lớp 23) hay lỗi trước khi sổ được chụp thì ném lại.
 * @returns {{ so: Map<string, string>, du: Map<string, string|null>|null, loi: Error|null }} `so`: mã lý do hay «accepted» theo sổ;
 *   `du`: kết quả đủ như ketQuaBai (có tin sống hay không), null khi lượt dừng ở ràng buộc.
 */
async function luotAc3(baiCua, docBaiAnh) {
  let chup = null;
  const moc = async (client, vao) => {
    const r = await docBaiAnh(client, vao);
    chup = new Map((await client.query("SELECT post_id, outcome, reason FROM s03_image_post_reads WHERE post_id = ANY($1::text[])",
      [[...baiCua.values()]])).rows.map((x) => [x.post_id, x]));
    return r;
  };
  return thuRoiLui(async () => {
    let loi = null;
    try { await nap({ docBaiAnh: moc }); } catch (e) { loi = e; }
    const db = loi?.code ? loi : loi?.cause;
    if (loi && !(chup && typeof db?.code === "string" && db.code.startsWith("23"))) throw loi;
    const so = new Map(MA_TRAN_AC3.map((o) => {
      const s = chup.get(baiCua.get(o.id));
      return [o.id, !s ? "khong-xet" : s.outcome === "accepted" ? "accepted" : s.reason];
    }));
    // Sau lỗi, giao dịch hỏng tới khi lùi savepoint: không đọc kho tin.
    const du = loi ? null : await ketQuaAc3(baiCua);
    return { so, du, loi: db ?? null };
  });
}

test("GT9-AC-3 gỡ từng luật chặn trên bản sao lib, chạy qua transform: đúng các ô mang mã đó đổi kết quả", async () => {
  await ca(async () => {
    const { baiCua } = await cayAc3();
    const lanh = await luotAc3(baiCua, baiAnhThanhBaiDoc);
    assert.equal(lanh.loi, null, "GT9-AC-3 vật lành: lượt nạp với lib thật phải chạy xong");
    for (const [r, cu, moi] of LUAT_AC3) {
      const m = await banSaoMoDun(LIB, cu, moi);
      const pha = await luotAc3(baiCua, m.baiAnhThanhBaiDoc);
      const muon = MA_TRAN_AC3.filter((o) => o.ly_do === r).map((o) => o.id);
      // Lượt dừng ở ràng buộc: so trên sổ (lượt lành quy về cùng mức sổ); dòng hỏng phải thuộc một ô mang mã của luật bị gỡ.
      const [a, b] = pha.du ? [lanh.du, pha.du] : [lanh.so, pha.so];
      const doi = MA_TRAN_AC3.filter((o) => b.get(o.id) !== a.get(o.id)).map((o) => o.id);
      const dung = pha.loi ? ` — lượt ghi dừng ở ràng buộc ${pha.loi.code} (${pha.loi.column ?? pha.loi.constraint ?? "?"}) vì ô mang mã ${r} lọt tới bước ghi tin` : "";
      assert.deepEqual(doi, muon, `GT9-AC-3 bỏ luật ${r}: ô đổi [${doi}] phải đúng các ô mang mã ${r} [${muon}]${dung}`);
      if (pha.loi) {
        const cuaO = muon.filter((id) => new RegExp(`${baiCua.get(id)}(?![0-9])`).test(pha.loi.detail ?? ""));
        assert.ok(cuaO.length > 0, `GT9-AC-3 bỏ luật ${r}: lượt ghi dừng ở ràng buộc ${pha.loi.code} nhưng dòng hỏng không thuộc ô mang mã ${r} [${muon}]: ${pha.loi.detail}`);
      }
    }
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

// Vế «bài có nhãn riêng thì dùng nhãn riêng» của AC-4 (vòng 5 chỉ ra db.sh không đo vế này): hai bài cùng tệp, mỗi bài một nhãn giá
// khác nhau; bài thứ ba không nhãn đụng hai nhãn nên là nhan-xung-dot. Mỗi bài có nhãn phải đi với đúng nhãn của nó, sổ lẫn tin.
test("GT9-AC-4 bài có nhãn riêng dùng nhãn riêng: sổ và giá tin theo nhãn của chính bài", async () => {
  await ca(async () => {
    const a1 = await bai({ sender: "s_gt9_ac4_A", at: "2026-11-16T01:00:00Z", anh: ["h_gt9_ac4_rieng"] });
    const a2 = await bai({ sender: "s_gt9_ac4_B", at: "2026-11-16T02:00:00Z", anh: ["h_gt9_ac4_rieng"] });
    const b = await bai({ sender: "s_gt9_ac4_C", at: "2026-11-16T03:00:00Z", anh: ["h_gt9_ac4_rieng"] });
    const l1 = await nhan(a1);
    const l2 = await nhan(a2, { price_min_vnd: 5_000_000_000 });
    await batCongTac();
    await nap();
    const [s1, s2, sb] = [await so_(a1), await so_(a2), await so_(b)];
    assert.equal(sb?.reason, "nhan-xung-dot", "bài không nhãn đụng hai nhãn");
    assert.equal(s1?.outcome, "accepted"); assert.equal(Number(s1.label_id), Number(l1), "a1 dùng nhãn của chính a1");
    assert.equal(s2?.outcome, "accepted"); assert.equal(Number(s2.label_id), Number(l2), "a2 dùng nhãn của chính a2");
    const [t1, t2] = [await tinCua(a1), await tinCua(a2)];
    assert.ok(t1 && t2, "mỗi bài có nhãn thành tin");
    assert.notEqual(t1.offer_id, t2.offer_id, "hai nhãn khác giá là hai tin");
    assert.equal(Number(t1.price_vnd), 3_200_000_000, "giá tin a1 theo nhãn a1");
    assert.equal(Number(t2.price_vnd), 5_000_000_000, "giá tin a2 theo nhãn a2");
  });
});

// AC-5: ma trận viết trước. Tin chữ: người s_gt9_ac5, SĐT 0912345678, bán 900 triệu, 70 m², 2 PN. Giá nền dưới 1 tỷ để ô «khác loại»
// có cùng giá mà không thành giá thuê phi lý: chỉ loại tin khác. Mỗi ô một bài ảnh ở nhóm khác (không ghép vào bài chữ theo cửa sổ).
// `cot` là cột mà ô đo, nêu trong thông điệp. Bốn ô trùng không sinh tin, sổ ghi trung-tin-chu; bốn ô không trùng thành tin riêng.
// Ô «neo-khac-nguoi» (S4 vòng 2): bài neo của người khác (s_gt9_ac5_neo) đăng trước cùng tệp nên tin gộp mang người neo (AC-4);
// bài của ô do chính người có tin chữ đăng, phải đụng tin chữ của người đăng thật dù người neo không có tin chữ nào.
const MA_TRAN_AC5 = [
  { id: "trung-cung-nguoi", trung: true, cot: "seller_ref", sender: "s_gt9_ac5", ghi: { price_min_vnd: 905_000_000 } },
  { id: "trung-cung-sdt", trung: true, cot: "seller_phone", sender: "s_gt9_ac5_sdt", ghi: { price_min_vnd: 900_000_000, seller_phone: "0912345678" } },
  { id: "trung-cung-khoa-gom", trung: true, cot: "repostKey", sender: "s_gt9_ac5", ghi: { price_min_vnd: 900_000_000 } },
  { id: "neo-khac-nguoi", trung: true, cot: "sender_id thật", sender: "s_gt9_ac5", neo: "s_gt9_ac5_neo", ghi: { price_min_vnd: 900_000_000 } },
  { id: "khac-gia", trung: false, cot: "price_vnd", sender: "s_gt9_ac5", ghi: { price_min_vnd: 950_000_000 } },
  { id: "khac-loai", trung: false, cot: "kind", sender: "s_gt9_ac5", ghi: { kind: "rent_lt", price_min_vnd: 900_000_000 } },
  { id: "khac-phong", trung: false, cot: "bedrooms", sender: "s_gt9_ac5", ghi: { price_min_vnd: 900_000_000, bedrooms: 3 } },
  { id: "khac-nguoi", trung: false, cot: "seller_ref", sender: "s_gt9_ac5_khac", ghi: { price_min_vnd: 900_000_000 } },
];
// Đột biến trên bản sao lib, mỗi cái chỉ được đổi đúng các ô khai. Không có «bỏ so khoá gom»: khi bài ảnh không có phường, khoá gom
// trùng thì trungTinChu cũng trùng (cùng người, giá lệch 0%, số phòng khớp), nên ô cùng khoá gom vẫn xanh — đột biến tương đương.
const DOT_BIEN_AC5 = [
  ["noi-nguong-2pt", "const LECH_GIA_TRUNG = 0.02;", "const LECH_GIA_TRUNG = 0.2;", ["khac-gia"]],
  ["bo-so-so-phong", "return doc.bedrooms == null || c.bedrooms == null || c.bedrooms === doc.bedrooms;", "return true;", ["khac-phong"]],
  ["bo-so-loai", "if (!cungNguoi || c.kind !== doc.kind || !c.priceVnd) return false;", "if (!cungNguoi || !c.priceVnd) return false;", ["khac-loai"]],
  ["bo-so-sdt", " || (nguoi.phone && (c.phones ?? []).includes(nguoi.phone))", "", ["trung-cung-sdt"]],
  // Chỉ so theo người neo: bài của người có tin chữ, mang bộ ảnh người khác đăng trước, lọt thành tin gộp vào tin của người neo.
  ["bo-so-nguoi-that", "p.sender_id ?? senderId]", "senderId]", ["neo-khac-nguoi"]],
];

async function cayAc5() {
  const chu = await bai({ text: "Bán căn 2PN 70m2 giá 900 triệu lh 0912345678", sender: "s_gt9_ac5", at: "2026-11-14T03:00:00Z" });
  const baiCua = new Map();
  for (const [i, o] of MA_TRAN_AC5.entries()) {
    const tep = `h_gt9_ac5_${i}`;
    // Bài neo đăng trước bài của ô một giờ, cùng tệp, cùng nội dung nhãn: người neo của nhãn là người đăng bài neo.
    if (o.neo) await nhanO(await bai({ sender: o.neo, at: `2026-11-16T0${i}:00:00Z`, nhom: "g_gt9_khac", anh: [tep] }), oNhan(o.ghi));
    const p = await bai({ sender: o.sender, at: `2026-11-16T0${i + 1}:00:00Z`, nhom: "g_gt9_khac", anh: [tep] });
    baiCua.set(o.id, p);
    await nhanO(p, oNhan(o.ghi));
  }
  return { chu, baiCua };
}
const ketQuaAc5 = async (baiCua) => new Map(await Promise.all(MA_TRAN_AC5.map(async (o) => [o.id, await ketQuaBai(baiCua.get(o.id))])));

test("GT9-AC-5 ma trận trùng tin chữ: bốn ô trùng không sinh tin, tin chữ bằng lượt bỏ móc; bốn ô không trùng thành tin riêng", async () => {
  await ca(async () => {
    const { chu, baiCua } = await cayAc5();
    await nap({ docBaiAnh: null });
    const goc = await banGhi([chu]);
    const tChu = await tinCua(chu);
    assert.ok(tChu, "GT9-AC-5 tiền đề: bài chữ thành tin");
    assert.equal(Number(tChu.price_vnd), 900_000_000, "GT9-AC-5 tiền đề: tin chữ giá 900 triệu");
    assert.ok(tChu.seller_phone, "GT9-AC-5 tiền đề: tin chữ có SĐT để đo ô cùng SĐT");
    await batCongTac();
    await nap();
    const lech = lechTin(goc, await banGhi([chu]));
    assert.deepEqual(lech, [], `GT9-AC-5 tin chữ đổi so với lượt bỏ móc: ${lech.join("; ")}`);
    let daKiem = 0;
    for (const o of MA_TRAN_AC5) {
      const p = baiCua.get(o.id);
      if (o.trung) {
        assert.equal(await ketQuaBai(p), "trung-tin-chu", `GT9-AC-5 ô ${o.id} (${o.cot}): phải trùng tin chữ, không sinh tin`);
      } else {
        const t = await tinCua(p);
        assert.equal(await ketQuaBai(p), null, `GT9-AC-5 ô ${o.id} (${o.cot}): không trùng thì phải thành tin`);
        assert.deepEqual(t.post_ids, [p], `GT9-AC-5 ô ${o.id} (${o.cot}): phải là tin riêng, chỉ mang bài ảnh của ô`);
        assert.notEqual(t.offer_id, tChu.offer_id, `GT9-AC-5 ô ${o.id} (${o.cot}): không được gộp vào tin chữ`);
      }
      daKiem++;
    }
    assert.equal(daKiem, MA_TRAN_AC5.length, "GT9-AC-5 số assert bằng số ô");
    assert.equal(MA_TRAN_AC5.filter((o) => o.trung).length, 4, "GT9-AC-5 ma trận khai bốn ô trùng");
  });
});

test("GT9-AC-5 đột biến luật so trùng trên bản sao lib, chạy qua transform: đúng ô đo cột đó đổi kết quả", async () => {
  await ca(async () => {
    const { baiCua } = await cayAc5();
    await batCongTac();
    const lanh = await thuRoiLui(async () => { await nap(); return ketQuaAc5(baiCua); });
    for (const [ma, cu, moi, muon] of DOT_BIEN_AC5) {
      const m = await banSaoMoDun(LIB, cu, moi);
      const pha = await thuRoiLui(async () => { await nap({ docBaiAnh: m.baiAnhThanhBaiDoc }); return ketQuaAc5(baiCua); });
      const doi = MA_TRAN_AC5.filter((o) => pha.get(o.id) !== lanh.get(o.id)).map((o) => o.id);
      const cot = MA_TRAN_AC5.filter((o) => muon.includes(o.id)).map((o) => o.cot);
      assert.deepEqual(doi, muon, `GT9-AC-5 đột biến ${ma} (${cot}): ô đổi [${doi}] phải là [${muon}]`);
    }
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

// Tiêm lỗi đúng câu của móc: bọc client.query, câu khớp mẫu thì ném. Mỗi ca có đối chứng dương trên cùng kho: đang có một tin đọc
// từ ảnh sống và một bài ảnh mới; lượt không lỗi sinh tin cho bài mới và ghi sổ, nên có thay đổi để hoàn lại. Lượt lỗi được bọc như
// main() của transform (lỗi thì ROLLBACK, ở đây ROLLBACK TO SAVEPOINT): lượt phải ném, lỗi nêu điểm hỏng, sau hoàn lại thì kho tin
// và sổ đúng như trước. Điểm «ghi sổ» cho câu ghi chạy thật rồi mới ném: sổ đã có dòng mới trong giao dịch, hoàn lại phải xoá nó.
// Lượt nào nuốt lỗi mà chạy xong thì đỏ, thông điệp nêu số tin đọc từ ảnh bị cho nghỉ.
for (const [diem, mau, cach] of [
  ["đọc nhãn", /FROM silver_labels WHERE source_code = 'S03' AND prompt_version/, "truoc"],
  ["đọc băm", /jsonb_typeof\(media_files\) = 'array'/, "truoc"],
  ["ghi sổ", /INSERT INTO s03_image_post_reads/, "sau"],
]) {
  test(`GT9-AC-7 lỗi ${diem} khi công tắc bật: lượt lành đổi kho, lượt lỗi dừng và hoàn lại, không tin nào đổi, lỗi nêu điểm hỏng`, async () => {
    await ca(async () => {
      const chu = await bai({ text: "Bán căn 2PN 75m2 giá 4,1 tỷ", sender: "s_gt9_loi_chu", at: "2026-11-15T03:00:00Z" });
      const p1 = await bai({ sender: "s_gt9_loi1", anh: ["h_gt9_loi1"] });
      await nhan(p1);
      await batCongTac();
      await nap();
      assert.ok(await tinCua(p1), `GT9-AC-7 ${diem} tiền đề: tin đọc từ ảnh đang sống`);
      const p2 = await bai({ sender: "s_gt9_loi2", at: "2026-11-16T05:00:00Z", anh: ["h_gt9_loi2"] });
      await nhan(p2, { price_min_vnd: 3_500_000_000 });
      const ids = [chu, p1, p2];
      const truoc = await banGhi(ids);
      const soTruoc = await soCacDong();

      // Đối chứng dương: lượt không lỗi trên cùng kho thì có tin sinh và sổ có dòng mới.
      await thuRoiLui(async () => {
        await nap();
        const d = demDoi(truoc, await banGhi(ids));
        assert.ok(d.moi >= 1 && (await tinCua(p2)), `GT9-AC-7 ${diem} đối chứng dương: lượt không lỗi phải sinh tin cho bài ảnh mới`);
        assert.ok(await so_(p2), `GT9-AC-7 ${diem} đối chứng dương: lượt không lỗi phải ghi sổ bài ảnh mới`);
      });
      assert.deepEqual(lechTin(truoc, await banGhi(ids)), [], `GT9-AC-7 ${diem} tiền đề: lùi savepoint trả kho về như trước`);

      await c.query("SAVEPOINT gt9_loi");
      let soTrongLuot = null;
      const goc = c.query;
      c.query = function (sql, ...r) {
        if (typeof sql === "string" && mau.test(sql)) {
          if (cach === "truoc") return Promise.reject(new Error("tiêm lỗi"));
          return goc.call(this, sql, ...r).then(async () => {
            soTrongLuot = (await goc.call(this, "SELECT count(*)::int n FROM s03_image_post_reads WHERE post_id = $1", [p2])).rows[0].n;
            throw new Error("tiêm lỗi");
          });
        }
        return goc.call(this, sql, ...r);
      };
      let loi = null;
      try { await nap(); } catch (e) { loi = e; } finally { c.query = goc; }
      if (!loi) {
        const d = demDoi(truoc, await banGhi(ids));
        await c.query("ROLLBACK TO SAVEPOINT gt9_loi");
        assert.fail(`GT9-AC-7 lỗi ${diem}: lượt không dừng — ${d.nghi} tin đọc từ ảnh bị cho nghỉ, ${d.moi} tin mới`);
      }
      assert.ok(loi.message.includes(`GT9 bài ảnh: lỗi ${diem}`), `GT9-AC-7 lỗi ${diem}: thông điệp không nêu điểm hỏng: ${loi.message}`);
      if (cach === "sau") assert.equal(soTrongLuot, 1, `GT9-AC-7 ${diem}: câu ghi sổ phải đã ghi dòng mới trước khi lỗi (có thứ để hoàn lại)`);
      await c.query("ROLLBACK TO SAVEPOINT gt9_loi");
      const lech = lechTin(truoc, await banGhi(ids));
      assert.deepEqual(lech, [], `GT9-AC-7 lỗi ${diem}: tin đổi sau khi hoàn lại: ${lech.join("; ")}`);
      assert.deepEqual(await soCacDong(), soTruoc, `GT9-AC-7 lỗi ${diem}: sổ dấu vết đổi sau khi hoàn lại`);
    });
  });
}

// AC-8: chạy câu đọc thật của sync-cloud trên DB thử, với bộ lọc do locTinAnh dò view 119 — đúng hàm syncOnce dùng để quyết `coAnh`.
// Kho: một người bán có cả tin chữ lẫn tin ảnh (Review Focus 5), một người bán chỉ có tin ảnh (hai tin), hai tin chữ đã nghỉ. Nhà: gắn
// tin chữ + tin ảnh, chỉ gắn tin ảnh, gắn tin ảnh + tin chữ đã nghỉ (rò S4 vòng 1), chỉ gắn tin chữ đã nghỉ (không được lọc quá tay).
// property_offers giữ UNIQUE(offer_id) (098): mỗi tin gắn đúng một nhà, nên mỗi nhà có tin riêng — vòng 2 gắn cùng tin ảnh và cùng
// tin nghỉ vào hai nhà, chèn trùng khoá ở bước dựng (E8 đỏ 23505).
async function dungAc8() {
  const chu = await bai({ text: "Bán căn 2PN 75m2 giá 4,1 tỷ lh 0912345678", sender: "s_gt9_ac8", at: "2026-11-15T03:00:00Z" });
  const chuNghi = await bai({ text: "Bán căn 3PN 90m2 giá 5,5 tỷ", sender: "s_gt9_ac8c", at: "2026-11-15T04:00:00Z" });
  const chuNghi2 = await bai({ text: "Bán căn 1PN 50m2 giá 2,5 tỷ", sender: "s_gt9_ac8e", at: "2026-11-15T05:00:00Z" });
  const anhCung = await bai({ sender: "s_gt9_ac8", at: "2026-11-16T03:00:00Z", nhom: "g_gt9_khac" });
  const anhRieng = await bai({ sender: "s_gt9_ac8b", at: "2026-11-16T04:00:00Z" });
  const anhRieng2 = await bai({ sender: "s_gt9_ac8b", at: "2026-11-16T05:00:00Z" });
  await nhan(anhCung, { price_min_vnd: 6_000_000_000, seller_phone: "0912345678" });
  await nhan(anhRieng, { price_min_vnd: 7_000_000_000, seller_phone: "0987654321" });
  await nhan(anhRieng2, { price_min_vnd: 8_000_000_000, seller_phone: "0987654321" });
  // View sellers chỉ gồm SĐT có trong danh bạ người (registry_aliases kind sdt): cấy cả hai số để nhánh sellers được đo thật.
  await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES
    ('pty_01GT9AAAAAAAAAAAAAAAAAAAAA', 'sdt', '+84912345678', 'S03'), ('pty_01GT9BBBBBBBBBBBBBBBBBBBBB', 'sdt', '+84987654321', 'S03')
    ON CONFLICT DO NOTHING`);
  await batCongTac();
  await nap();
  const [tChuNghi, tChuNghi2] = [await tinCua(chuNghi), await tinCua(chuNghi2)];
  assert.ok(tChuNghi && tChuNghi2, "GT9-AC-8 tiền đề: hai bài chữ sẽ nghỉ đều thành tin");
  // Hai tin chữ nghỉ theo đường thật: bài rời stg, lượt nạp sau đối soát cho nghỉ.
  await c.query("DELETE FROM stg_zalo_posts WHERE post_id = ANY($1::text[])", [[chuNghi, chuNghi2]]);
  await nap();
  assert.equal(await tinCua(chuNghi), undefined, "GT9-AC-8 tiền đề: tin chữ nghỉ thứ nhất đã nghỉ");
  assert.equal(await tinCua(chuNghi2), undefined, "GT9-AC-8 tiền đề: tin chữ nghỉ thứ hai đã nghỉ");
  const [tChu, tCung, tRieng, tRieng2] = [await tinCua(chu), await tinCua(anhCung), await tinCua(anhRieng), await tinCua(anhRieng2)];
  assert.ok(tChu && tCung && tRieng && tRieng2, "GT9-AC-8 tiền đề: đủ bốn tin sống");
  const anh = [tCung, tRieng, tRieng2].map((t) => t.offer_id);
  assert.equal(new Set(anh).size, 3, "GT9-AC-8 tiền đề: ba bài ảnh là ba tin riêng");
  const anhIds = (await nhieu("SELECT offer_id FROM s03_image_offer_ids")).map((r) => r.offer_id);
  assert.deepEqual(anhIds.sort(), [...anh].sort(), "GT9-AC-8 tiền đề: view 119 đúng ba tin đọc từ ảnh");
  const nhaMoi = async () => (await mot("INSERT INTO properties DEFAULT VALUES RETURNING id")).id;
  const nha = { chung: await nhaMoi(), anh: await nhaMoi(), anhNghi: await nhaMoi(), nghi: await nhaMoi() };
  // Mỗi tin một nhà (UNIQUE offer_id): soát trước để lỗi dựng nêu tin nào đã có nhà, không để 23505 mờ.
  const gan = [[nha.chung, tChu.offer_id], [nha.chung, tCung.offer_id], [nha.anh, tRieng.offer_id], [nha.anhNghi, tRieng2.offer_id],
    [nha.anhNghi, tChuNghi.offer_id], [nha.nghi, tChuNghi2.offer_id]];
  assert.equal(new Set(gan.map(([, o]) => o)).size, gan.length, "GT9-AC-8 dựng: mỗi tin chỉ gắn một nhà");
  const coNha = (await nhieu("SELECT offer_id FROM property_offers WHERE offer_id = ANY($1::text[])", [gan.map(([, o]) => o)])).map((r) => r.offer_id);
  assert.deepEqual(coNha, [], `GT9-AC-8 dựng: tin đã có nhà trước khi gắn: ${coNha.join(", ")}`);
  for (const [n, o] of gan) await c.query("INSERT INTO property_offers (property_id, offer_id) VALUES ($1, $2)", [n, o]);
  for (const t of [tChu, tCung, tRieng, tRieng2]) {
    await c.query("INSERT INTO offer_price_rank (offer_id, kind, run_id) VALUES ($1, $2, 'gt9-itest')", [t.offer_id, t.kind]);
  }
  const hash = async (o) => (await mot("SELECT seller_phone_hash h FROM sale_offers WHERE offer_id = $1", [o])).h;
  const [hChu, hRieng] = [await hash(tChu.offer_id), await hash(tRieng.offer_id)];
  assert.ok(hChu && hRieng, "GT9-AC-8 tiền đề: ca mồi phải có SĐT ở cả hai người bán để đo sellers");
  return { tChu, tCung, tRieng, tRieng2, nha, hChu, hRieng };
}

/** Mọi chỗ câu đọc của mô-đun sync `mod` với bộ lọc `loc` để dòng tin đọc từ ảnh rời máy, hay giữ lại dòng phải lên. Rỗng = đúng. */
async function viPhamAc8(mod, loc, k) {
  // Chỉ đọc cột khoá: mệnh đề lọc nằm trong FROM nên không phụ thuộc danh sách cột; bảng tin của bản chép có hàng chục nghìn dòng.
  const COT = { properties: '"id"', sellers: '"phone_hash"' };
  const doc = async (t) => (await nhieu(mod.localReadSql(t, COT[t] ?? '"offer_id"', loc))).map((r) => JSON.parse(r.j));
  const v = [];
  const anh = [k.tCung.offer_id, k.tRieng.offer_id, k.tRieng2.offer_id];
  for (const bang of ["sale_offers", "property_offers", "offer_price_rank"]) {
    const ids = (await doc(bang)).map((r) => r.offer_id);
    if (!ids.includes(k.tChu.offer_id)) v.push(`${bang}: dòng tin chữ không lên`);
    for (const o of anh) if (ids.includes(o)) v.push(`${bang}: dòng tin đọc từ ảnh ${o} rời máy`);
  }
  const nha = new Set((await doc("properties")).map((r) => String(r.id)));
  if (!nha.has(String(k.nha.chung))) v.push("properties: nhà có tin chữ sống không lên");
  if (!nha.has(String(k.nha.nghi))) v.push("properties: nhà chỉ còn tin chữ đã nghỉ bị giữ lại (lọc quá tay)");
  if (nha.has(String(k.nha.anh))) v.push("properties: nhà chỉ gắn tin đọc từ ảnh rời máy");
  if (nha.has(String(k.nha.anhNghi))) v.push("properties: nhà gắn tin đọc từ ảnh + tin đã nghỉ rời máy");
  const nguoi = (await doc("sellers")).map((r) => r.phone_hash);
  if (!nguoi.includes(k.hChu)) v.push("sellers: người bán có tin chữ không lên");
  if (nguoi.includes(k.hRieng)) v.push("sellers: người bán chỉ có tin đọc từ ảnh rời máy");
  return v;
}

test("GT9-AC-8 sync-cloud: câu đọc thật, bộ lọc do locTinAnh dò view; không dòng nào của tin đọc từ ảnh rời máy, tin chữ vẫn lên", async () => {
  await ca(async () => {
    const k = await dungAc8();
    const loc = await locTinAnh(c);
    assert.deepEqual(loc, { coAnh: true }, "GT9-AC-8 locTinAnh phải thấy view 119 trên DB thử");
    const v = await viPhamAc8({ localReadSql }, loc, k);
    assert.deepEqual(v, [], `GT9-AC-8 vật lành: ${v.join("; ")}`);
    // Đối chứng dò view: DB chưa có view thì locTinAnh trả tắt, và khi ấy dòng tin đọc từ ảnh có trong câu đọc.
    // Hai nhánh (vòng 4): mất view mà còn sổ 119 → đóng khi hỏng (ném); mất cả view lẫn sổ (DB trước 119) → trả tắt.
    await thuRoiLui(async () => {
      await c.query("ALTER VIEW s03_image_offer_ids RENAME TO s03_image_offer_ids_an");
      await assert.rejects(() => locTinAnh(c), /thiếu view s03_image_offer_ids/,
        "GT9-AC-8 locTinAnh phải dừng khi có sổ bài ảnh mà mất view lọc");
      await c.query("ALTER TABLE s03_image_post_reads RENAME TO s03_image_post_reads_an");
      assert.deepEqual(await locTinAnh(c), { coAnh: false }, "GT9-AC-8 locTinAnh phải đọc view trên chính DB");
    });
    const tatCa = (await nhieu(localReadSql("sellers", '"phone_hash"'))).map((r) => JSON.parse(r.j).phone_hash);
    assert.ok(tatCa.includes(k.hRieng), "GT9-AC-8 đối chứng: không lọc thì người bán chỉ có tin ảnh có trong view");
  });
});

// Đột biến trên bản sao sync-cloud.mjs, cùng kho: mỗi cái phải làm viPhamAc8 nêu đúng bảng của nó.
const DOT_BIEN_AC8 = [
  ["do-view-hong", "return { coAnh: anh?.ok === true };", "return { coAnh: false };",
    ["sale_offers:", "property_offers:", "offer_price_rank:", "properties:", "sellers:"]],
  ...["sale_offers", "property_offers", "offer_price_rank", "properties", "sellers"]
    .map((t) => [`bo-loc-${t}`, `\n  ${t}: \``, `\n  ${t}_bo: \``, [`${t}:`]]),
  // Bản trước sửa rò: vế «tin khác» đếm cả tin đã nghỉ, nên nhà gắn tin ảnh + tin nghỉ lên cloud.
  ["properties-dem-tin-nghi", '\n                    AND po.${q("offer_id")} IN (SELECT ${q("offer_id")} FROM ${q("sale_offers")})', "",
    ["properties: nhà gắn tin đọc từ ảnh + tin đã nghỉ rời máy"]],
  // Vế đầu không đòi có tin ảnh: nhà chỉ còn tin nghỉ bị giữ lại.
  ["properties-giu-nha-tin-nghi", '\n                     AND po.${q("offer_id")} IN (${TIN_ANH}))', ")",
    ["properties: nhà chỉ còn tin chữ đã nghỉ bị giữ lại (lọc quá tay)"]],
];

test("GT9-AC-8 đột biến bộ lọc trên bản sao sync-cloud: dò view hỏng, bỏ lọc từng bảng, vế nhà đếm tin nghỉ đều đỏ, nêu tên bảng", async () => {
  await ca(async () => {
    const k = await dungAc8();
    for (const [ma, cu, moi, phaiCo] of DOT_BIEN_AC8) {
      const m = await banSaoMoDun(SYNC, cu, moi);
      const v = await viPhamAc8(m, await m.locTinAnh(c), k);
      for (const p of phaiCo) {
        assert.ok(v.some((x) => x.startsWith(p)), `GT9-AC-8 đột biến ${ma}: phải nêu «${p}», có [${v.join("; ")}]`);
      }
    }
  });
});
