// nguon-kho.itest.mjs — NK2 thước vận hành nguồn kho, ca trên DB (_acceptance/thuoc-van-hanh-nguon-kho E1, E2, E4, E6, E7, E9).
// Chạy dưới `db/db-thu.sh oneinvest_suite_nk2_db --chay-trong` (cụm PostGIS dùng một lần, DB trống từ migration — probes/db.sh).
// Nguồn thử mã K91…K95 (family stock) + bảng nạp thử nk2_t_*; ca chạy job thật `node pipeline/do-lam-giau.mjs` nên fixture được
// COMMIT, mỗi ca dựng lại nền. Câu đếm độc lập viết ở đây, không gọi 605.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

import { buocNguonKho, tinhNguonKho, TEN_KIEM } from "../lib/nguon-kho.mjs";
import { ngayVn } from "../lib/do-hang-ngay.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
let c;
before(async () => {
  if (!process.env.DATABASE_URL) throw new Error("thiếu DATABASE_URL — chạy qua probes/db.sh (DB của riêng lượt)");
  c = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  const { rows: [r] } = await c.query("SELECT current_database() AS db");
  if (r.db === "oneinvest") throw new Error("DATABASE_URL trỏ DB oneinvest dùng chung — dùng DB thử");
});
after(async () => { await c?.end(); });

const BANG = ["nk2_t_a", "nk2_t_b", "nk2_t_c"];
/** Nền: xoá nguồn thử, bảng thử, dòng đo của nguồn thử; dựng lại ba bảng rỗng. */
async function nen() {
  await c.query("DELETE FROM source_registry WHERE code LIKE 'K9%'");
  await c.query("DELETE FROM dq_check_results WHERE entity LIKE 'K9%'");
  await c.query("DELETE FROM airbnb_snapshots WHERE source = 'nk2-thu'");
  for (const b of BANG) await c.query(`DROP TABLE IF EXISTS ${b}; CREATE TABLE ${b} (id serial, snapshot_id text NOT NULL)`);
}
const nguon = (code, status, bang = []) =>
  c.query("INSERT INTO source_registry (code, real_name, label_vi, status, family, stg_tables) VALUES ($1, NULL, $1, $2, 'stock', $3)", [code, status, bang]);
async function lanThu(snap, luc, theoBang) {
  if (luc) await c.query("INSERT INTO airbnb_snapshots (snapshot_id, city, source, collected_at, manifest) VALUES ($1, 'vn', 'nk2-thu', $2, '{}')", [snap, luc]);
  for (const [b, n] of Object.entries(theoBang)) await c.query(`INSERT INTO ${b} (snapshot_id) SELECT $1 FROM generate_series(1, $2)`, [snap, n]);
}
const job = (args = ["--write"], env = {}) => spawnSync(process.execPath, ["pipeline/do-lam-giau.mjs", ...args], {
  cwd: ROOT, encoding: "utf8", env: { ...process.env, ...env }, timeout: 300_000,
});
const dongKho = async (where = "") => (await c.query(
  `SELECT id, entity, status, detail, checked_at FROM dq_check_results WHERE check_name = $1 AND entity LIKE 'K9%' ${where} ORDER BY entity, id`, [TEN_KIEM])).rows
  .map((r) => ({ ...r, detail: JSON.parse(r.detail) }));
async function trongGiaoDich(fn) {
  await c.query("BEGIN");
  try { return await fn(); } finally { await c.query("ROLLBACK"); }
}
const homNay = ngayVn(Date.now());

test("NK2-AC-1 job thật --write: một dòng mỗi nguồn kho ngày VN; chạy lại thay số; ngày khác và dòng do3-* giữ nguyên", async () => {
  await nen();
  await nguon("K91", "active", ["nk2_t_a"]);
  await nguon("K92", "active", ["nk2_t_b"]);
  await nguon("K93", "active", []);
  await nguon("K94", "draft", ["nk2_t_c"]);
  await nguon("K95", "completed", ["nk2_t_c"]);
  await lanThu("nk2-s1", "2026-12-01T00:00:00Z", { nk2_t_a: 3 });
  const { rows: [cu] } = await c.query(`INSERT INTO dq_check_results (checked_at, check_name, entity, status, detail)
    VALUES (now() - interval '3 days', $1, 'K91', 'pass', '{"cu":1}') RETURNING id, detail`, [TEN_KIEM]);
  const { rows: [do3] } = await c.query(`INSERT INTO dq_check_results (check_name, entity, status, detail)
    VALUES ('do3-nk2-gac', 'K91', 'pass', '{"gac":1}') RETURNING id, detail`);

  const r1 = job();
  const l1 = await dongKho(`AND (checked_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = '${homNay}'`);
  assert.deepEqual(l1.map((r) => [r.entity, r.status, r.detail.ngay]),
    [["K91", "pass", homNay], ["K92", "fail", homNay], ["K93", "warn", homNay], ["K94", "skip", homNay], ["K95", "skip", homNay]],
    `NK2-AC-1 lượt 1: ${r1.stderr}`);

  await lanThu("nk2-s2", "2026-12-02T00:00:00Z", { nk2_t_a: 5 });
  job();
  const l2 = await dongKho(`AND (checked_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = '${homNay}'`);
  assert.deepEqual(l2.map((r) => [r.entity, r.detail.tong_dong]), [["K91", 8], ["K92", 0], ["K93", 0], ["K94", 0], ["K95", 0]], "NK2-AC-1 lượt 2: vẫn năm dòng, số mới");
  const { rows: giu } = await c.query("SELECT id, detail FROM dq_check_results WHERE id = ANY ($1) ORDER BY id", [[cu.id, do3.id]]);
  assert.deepEqual(giu, [cu, do3].sort((a, b) => a.id - b.id), "NK2-AC-1 dòng ngày khác và dòng do3-* giữ id và detail");

  // Chiều đỏ: bỏ điều kiện ngày ở bước xoá thì dòng ngày khác mất — ca trên bắt được.
  await trongGiaoDich(async () => {
    await buocNguonKho({ client: c, write: true, dotBien: "bo-dieu-kien-ngay" });
    const { rows } = await c.query("SELECT 1 FROM dq_check_results WHERE id = $1", [cu.id]);
    assert.equal(rows.length, 0, "NK2-AC-1 đột biến bỏ điều kiện ngày phải xoá dòng ngày khác");
  });
});

test("NK2-AC-1 mép ngày: NK2_NOW=2026-12-20T18:30:00Z ghi ngày 2026-12-21; dòng ngày 2026-12-20 giữ nguyên; đột biến UTC xoá nó", async () => {
  await nen();
  await nguon("K91", "active", ["nk2_t_a"]);
  await lanThu("nk2-s1", "2026-12-01T00:00:00Z", { nk2_t_a: 2 });
  const { rows: [h20] } = await c.query(`INSERT INTO dq_check_results (checked_at, check_name, entity, status, detail)
    VALUES ('2026-12-20T10:00:00Z', $1, 'K91', 'pass', '{"ngay":"2026-12-20"}') RETURNING id, detail`, [TEN_KIEM]);
  const r = job(["--write"], { NK2_NOW: "2026-12-20T18:30:00Z" });
  const ds = await dongKho();
  assert.deepEqual(ds.map((x) => [x.id === h20.id ? "cu" : "moi", x.detail.ngay]), [["cu", "2026-12-20"], ["moi", "2026-12-21"]], `NK2-AC-1 mép ngày: ${r.stderr}`);
  await trongGiaoDich(async () => {
    await buocNguonKho({ client: c, write: true, now: new Date("2026-12-20T18:30:00Z"), dotBien: "ngay-utc" });
    const { rows } = await c.query("SELECT 1 FROM dq_check_results WHERE id = $1", [h20.id]);
    assert.equal(rows.length, 0, "NK2-AC-1 đột biến ngày UTC phải xoá dòng của ngày 2026-12-20");
  });
});

test("NK2-AC-2 ba lần thu trên hai bảng: lần gần, lần trước, biến động, tổng khớp câu đếm độc lập; snapshot thiếu giờ có luc null", async () => {
  await nen();
  await nguon("K91", "active", ["nk2_t_a", "nk2_t_b"]);
  await lanThu("nk2-s1", "2026-12-01T00:00:00Z", { nk2_t_a: 3, nk2_t_b: 2 });
  await lanThu("nk2-s2", "2026-12-02T00:00:00Z", { nk2_t_a: 4 });
  await lanThu("nk2-s0-khong-gio", null, { nk2_t_a: 1, nk2_t_b: 1 });
  await trongGiaoDich(async () => {
    await buocNguonKho({ client: c, write: true });
    const [d] = (await dongKho()).map((r) => r.detail);
    // Câu đếm độc lập: lần có giờ mới nhất là lần gần; lần trước là lần có giờ liền trước; tổng = count(*) hai bảng.
    const { rows: [k] } = await c.query(`WITH s AS (SELECT snapshot_id, collected_at FROM airbnb_snapshots WHERE source = 'nk2-thu'),
        g AS (SELECT snapshot_id, collected_at FROM s ORDER BY collected_at DESC LIMIT 1),
        t AS (SELECT snapshot_id FROM s ORDER BY collected_at DESC OFFSET 1 LIMIT 1)
      SELECT (SELECT count(*) FROM nk2_t_a WHERE snapshot_id = (SELECT snapshot_id FROM g))::int AS gan_a,
             (SELECT count(*) FROM nk2_t_b WHERE snapshot_id = (SELECT snapshot_id FROM g))::int AS gan_b,
             (SELECT count(*) FROM nk2_t_a WHERE snapshot_id = (SELECT snapshot_id FROM t))::int
               + (SELECT count(*) FROM nk2_t_b WHERE snapshot_id = (SELECT snapshot_id FROM t))::int AS truoc,
             (SELECT count(*) FROM nk2_t_a)::int + (SELECT count(*) FROM nk2_t_b)::int AS tong,
             (SELECT collected_at FROM g) AS luc`);
    const ky = {
      lan_gan: { luc: new Date(k.luc).toISOString(), theo_bang: { nk2_t_a: k.gan_a }, dong: k.gan_a + k.gan_b },
      lan_truoc_dong: k.truoc, bien_dong: k.gan_a + k.gan_b - k.truoc, tong_dong: k.tong, lan_thu: 3,
    };
    const thuc = { lan_gan: d.lan_gan, lan_truoc_dong: d.lan_truoc.dong, bien_dong: d.bien_dong.dong, tong_dong: d.tong_dong, lan_thu: d.lan_thu };
    assert.deepEqual(thuc, ky, "NK2-AC-2 số trên dòng lệch câu đếm độc lập");
    assert.equal(d.bien_dong.ti_le, Math.round(((k.gan_a + k.gan_b - k.truoc) / k.truoc) * 10000) / 10000, "NK2-AC-2 ti_le");
    // Chiều đỏ: bên đếm bỏ một bảng (đột biến dem-bo-bang của bước thật) → CHÍNH phép so trên ném, thông điệp nêu khoá lệch.
    const [dot] = await tinhNguonKho(c, { dotBien: "dem-bo-bang" });
    const thucDot = { lan_gan: dot.detail.lan_gan, lan_truoc_dong: dot.detail.lan_truoc?.dong, bien_dong: dot.detail.bien_dong?.dong,
      tong_dong: dot.detail.tong_dong, lan_thu: dot.detail.lan_thu };
    assert.throws(() => assert.deepEqual(thucDot, ky, "NK2-AC-2 số trên dòng lệch câu đếm độc lập"),
      (e) => /lệch câu đếm độc lập/.test(e.message) && /tong_dong/.test(e.message), "NK2-AC-2 đối chứng: đếm bỏ một bảng phải làm phép so đỏ nêu tong_dong");
    // Snapshot thiếu giờ: có mặt trong số lần thu, luc null, không thành lần gần.
    // Lần thiếu giờ được đếm (lan_thu 3, dòng của nó vào tong_dong) mà không thành lần gần hay lần trước: cả hai mang giờ
    // của hai snapshot có airbnb_snapshots — xếp nó là mới nhất thì lan_gan.luc thành null và ca này đỏ.
    const { rows: [gio] } = await c.query("SELECT array_agg(collected_at ORDER BY collected_at DESC) AS g FROM airbnb_snapshots WHERE source = 'nk2-thu'");
    assert.deepEqual([d.lan_gan.luc, d.lan_truoc.luc], gio.g.map((x) => new Date(x).toISOString()), "NK2-AC-2 lần thiếu giờ không chiếm lần gần, lần trước");
  });
});

test("NK2-AC-3 bảng khai không có thật → bang-thieu nêu tên; hai bảng rỗng → nap-0-dong; thêm một dòng thì hết", async () => {
  await nen();
  await nguon("K91", "active", ["nk2_khong_co_bang"]);
  await nguon("K92", "active", ["nk2_t_a", "nk2_t_b"]);
  await trongGiaoDich(async () => {
    await buocNguonKho({ client: c, write: true });
    const ds = Object.fromEntries((await dongKho()).map((r) => [r.entity, r]));
    assert.deepEqual([ds.K91.status, ds.K91.detail.bang_thieu, ds.K91.detail.canh_bao.map((x) => x.ma)],
      ["fail", ["nk2_khong_co_bang"], ["bang-thieu", "nap-0-dong"]], "NK2-AC-3 bang-thieu");
    assert.deepEqual([ds.K92.status, ds.K92.detail.canh_bao.map((x) => x.ly_do)], ["fail", ["đã khai 2 bảng nạp, 0 dòng"]], "NK2-AC-3 nap-0-dong");
    await lanThu("nk2-s1", "2026-12-01T00:00:00Z", { nk2_t_a: 1 });
    await buocNguonKho({ client: c, write: true });
    const k92 = (await dongKho()).find((r) => r.entity === "K92");
    assert.deepEqual([k92.status, k92.detail.canh_bao], ["pass", []], "NK2-AC-3 đối chứng: thêm một dòng thì nap-0-dong biến mất");
  });
});

test("NK2-AC-4 cấy lần thu 30 dòng sau 40 → co-rut fail; cấy 40 → không", async () => {
  for (const [moi, ky] of [[30, ["fail", ["co-rut"]]], [40, ["pass", []]]]) {
    await nen();
    await nguon("K91", "active", ["nk2_t_a"]);
    await lanThu("nk2-s1", "2026-12-01T00:00:00Z", { nk2_t_a: 40 });
    await lanThu("nk2-s2", "2026-12-02T00:00:00Z", { nk2_t_a: moi });
    await trongGiaoDich(async () => {
      await buocNguonKho({ client: c, write: true });
      const [r] = await dongKho();
      assert.deepEqual([r.status, r.detail.canh_bao.map((x) => x.ma)], ky, `NK2-AC-4 lần mới ${moi}`);
    });
  }
});

test("NK2-AC-4 lần thu mới nạp 0 dòng → co-rut −100%, lần gần nhất là chính nó; đột biến bỏ lần rỗng → thẻ vẫn đạt", async () => {
  await nen();
  await nguon("K91", "active", ["nk2_t_a"]);
  await c.query("UPDATE source_registry SET source_ids = '{nk2-thu}' WHERE code = 'K91'");
  await lanThu("nk2-s1", "2026-12-01T00:00:00Z", { nk2_t_a: 40 });
  await lanThu("nk2-s2", "2026-12-02T00:00:00Z", {});
  // Nguồn không khai source_ids: snapshot 0 dòng không nhận ra được — giới hạn đã khai, ca ghim hành vi đang có.
  await nguon("K92", "active", ["nk2_t_b"]);
  await lanThu("nk2-s1", null, { nk2_t_b: 40 });
  await trongGiaoDich(async () => {
    await buocNguonKho({ client: c, write: true });
    const ds = Object.fromEntries((await dongKho()).map((r) => [r.entity, r]));
    assert.deepEqual([ds.K91.status, ds.K91.detail.canh_bao.map((x) => x.ly_do), ds.K91.detail.lan_gan, ds.K91.detail.lan_truoc.dong],
      ["fail", ["lần gần nhất ít hơn lần trước 40 dòng (−100,0%)"], { luc: "2026-12-02T00:00:00.000Z", theo_bang: {}, dong: 0 }, 40], "NK2-AC-4 lần thu 0 dòng");
    assert.deepEqual([ds.K92.status, ds.K92.detail.lan_gan.dong], ["pass", 40], "NK2-AC-4 nguồn không khai source_ids giữ hành vi cũ");
    const dot = (await tinhNguonKho(c, { dotBien: "bo-lan-rong" })).find((t) => t.code === "K91");
    assert.deepEqual([dot.status, dot.detail.lan_gan.dong], ["pass", 40], "NK2-AC-4 đối chứng: bỏ lần rỗng thì thẻ trở lại đạt");
  });
});

test("NK2-AC-5 snapshot_id mang tên thật không vào detail; tên thật trong bảng khai → không ghi, JOB WARN; sổ rỗng → dừng", async () => {
  const { rows: [so] } = await c.query("SELECT real_name FROM source_registry WHERE real_name IS NOT NULL AND length(real_name) >= 4 ORDER BY code LIMIT 1");
  assert.ok(so, "NK2-AC-5 DB thử phải có ít nhất một tên nguồn thật trong sổ (hạt giống migration)");
  await nen();
  await nguon("K91", "active", ["nk2_t_a"]);
  const snap = `${so.real_name}__nk2__20261201`;
  await lanThu(snap, "2026-12-01T00:00:00Z", { nk2_t_a: 2 });
  await trongGiaoDich(async () => {
    await buocNguonKho({ client: c, write: true });
    const ds = await dongKho();
    assert.ok(ds.length === 1 && !JSON.stringify(ds[0].detail).includes(snap), "NK2-AC-5 detail không chứa snapshot_id");
  });
  // Cấy tên thật vào tên bảng nạp khai: job thật không ghi dòng nào và in đúng dòng cảnh báo.
  await nen();
  await nguon("K91", "active", [so.real_name]);
  const r = job();
  assert.match(r.stderr, /JOB WARN \[nguon-kho\] LO TEN NGUON/, "NK2-AC-5 stderr phải có JOB WARN [nguon-kho] LO TEN NGUON");
  assert.equal((await dongKho()).length, 0, "NK2-AC-5 không dòng kho-luot-thu nào được ghi khi rò");
  // Chiều đỏ: bỏ chanLo thì bước không chặn.
  await trongGiaoDich(async () => {
    await buocNguonKho({ client: c, write: true, dotBien: "bo-chan-lo" });
    assert.equal((await dongKho()).length, 1, "NK2-AC-5 đột biến bỏ chanLo phải ghi được (ca chặn ở trên bắt đột biến)");
  });
  // Sổ nguồn không tên nào → job thật dừng, in JOB WARN, không ghi. Sổ rỗng được COMMIT (job chạy tiến trình riêng) rồi
  // trả lại tên từ bảng tạm của phiên này; đối chứng cùng sổ rỗng mà bỏ chanLo thì ghi được — phép đếm 0 ở trên đỏ được.
  await nen();
  await nguon("K91", "active", ["nk2_t_a"]);
  await lanThu("nk2-s1", "2026-12-01T00:00:00Z", { nk2_t_a: 2 });
  await c.query("CREATE TEMP TABLE nk2_so_luu AS SELECT code, real_name, source_ids FROM source_registry");
  try {
    await c.query("UPDATE source_registry SET real_name = NULL, source_ids = '{}'");
    const rong = job();
    assert.match(rong.stderr, /JOB WARN \[nguon-kho\].*LO TEN NGUON/, `NK2-AC-5 sổ rỗng: stderr phải có JOB WARN [nguon-kho]: ${rong.stderr}`);
    assert.equal((await dongKho()).length, 0, "NK2-AC-5 sổ rỗng: không dòng kho-luot-thu nào được ghi");
    await trongGiaoDich(async () => {
      await buocNguonKho({ client: c, write: true, dotBien: "bo-chan-lo" });
      assert.equal((await dongKho()).length, 1, "NK2-AC-5 đối chứng sổ rỗng: bỏ chanLo thì ghi được");
    });
  } finally {
    await c.query("UPDATE source_registry s SET real_name = l.real_name, source_ids = l.source_ids FROM nk2_so_luu l WHERE l.code = s.code");
    await c.query("DROP TABLE nk2_so_luu");
  }
});

test("NK2-AC-6 bước lỗi chỉ JOB WARN: mã thoát và dòng do3-* như lượt lành; DB thiếu 086 vẫn đo; không --write không ghi", async () => {
  await nen();
  await nguon("K91", "active", ["nk2_t_a"]);
  await lanThu("nk2-s1", "2026-12-01T00:00:00Z", { nk2_t_a: 2 });
  const do3 = async () => (await c.query(`SELECT check_name, entity, status FROM dq_check_results WHERE check_name LIKE 'do3-%'
    AND (checked_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = '${homNay}' ORDER BY 1, 2, 3`)).rows;
  const lanh = job();
  const d1 = await do3();
  // Mốc dương: lượt lành phải lành thật — DO3 thoát 0 và ghi dòng do3-* — thì phép «bằng lượt lành» mới có nghĩa.
  assert.equal(lanh.status, 0, `NK2-AC-6 lượt lành phải thoát 0: ${lanh.stderr}`);
  assert.ok(d1.length > 0, "NK2-AC-6 lượt lành phải có dòng do3-*");
  // Xoá dòng của lượt lành trước: dòng do3-* đọc ở dưới phải do CHÍNH lượt lỗi ghi, không phải còn sót từ lượt trước.
  await c.query("DELETE FROM dq_check_results WHERE check_name LIKE 'do3-%'");
  assert.equal((await do3()).length, 0, "NK2-AC-6 trước lượt lỗi không còn dòng do3-* nào");
  const loi = job(["--write"], { NK2_DOT_BIEN: "loi" });
  assert.deepEqual([loi.status, await do3()], [lanh.status, d1], "NK2-AC-6 mã thoát và dòng do3-* bằng lượt lành");
  assert.equal((loi.stderr.match(/JOB WARN \[nguon-kho\]/g) ?? []).length, 1, `NK2-AC-6 đúng một dòng JOB WARN: ${loi.stderr}`);

  // DB thiếu bảng 086: DO3 in CHUA-AP-086, bước nguồn kho vẫn ghi.
  await c.query("DELETE FROM dq_check_results WHERE entity LIKE 'K9%'");
  await c.query("ALTER TABLE enrichment_value_state RENAME TO nk2_evs_tam");
  try {
    const r = job();
    assert.match(r.stdout, /CHUA-AP-086/, "NK2-AC-6 DO3 phải in CHUA-AP-086");
    assert.equal((await dongKho()).length, 1, `NK2-AC-6 thiếu 086 vẫn có dòng kho-luot-thu: ${r.stderr}`);
  } finally {
    await c.query("ALTER TABLE nk2_evs_tam RENAME TO enrichment_value_state");
  }

  await c.query("DELETE FROM dq_check_results WHERE entity LIKE 'K9%'");
  const kg = job([]);
  assert.match(kg.stdout, /nguon-kho .*\(không ghi\)/, "NK2-AC-6 không --write in tóm tắt «không ghi»");
  assert.equal((await dongKho()).length, 0, "NK2-AC-6 không --write → 0 dòng kho-luot-thu");
});
