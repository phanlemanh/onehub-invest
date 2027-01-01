import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import * as SC_HT10 from "./sync-cloud.mjs";

import {
  ADVISORY_KEY,
  CHILD_OF_LIVE,
  CATCHUP_060,
  CLOUD_ALLOW,
  cotCamTrongAllow,
  BANG_CAM_FILL,
  bangCamTrongFill,
  KIEU_DICH_CHO_QUA,
  RENAME,
  SHRINK_AUDIT,
  PII_EXCLUDE,
  SOURCE_EXCLUDE,
  assertNoTag,
  buildSwapSql,
  runMain,
  chunkRows,
  dichKhongPhaiBang,
  dollarTag,
  khoaNguoiBanNgoaiFill,
  kieuBangSql,
  localTypes,
  mgmtExec,
  piiColumnLeaks,
  planTables,
  pool,
  scanSourceNames,
  selectList,
  shrinkVerdict,
  syncOnce,
  BANG_TUY_CHON,
  FILL as FILL_CG9,
  childFilterSql,
  localReadSql,
  IMAGE_ONLY_ROWS,
  NGOAI_LE_TIN_ANH,
  bangConThieuLocTinAnh,
  locTinAnh,
} from "./sync-cloud.mjs";
import { banSaoMoDun } from "./tests/fixtures/ban-sao-mo-dun.mjs";

// cloud-sync-atomic (_acceptance/cloud-sync-atomic) — lõi thuần của sync nguyên tử.

// FK đo trên cloud 2026-10-23 (chỉ đọc) — hình dạng thật của kế hoạch tráo.
const CLOUD_FKS = [
  { src: "ref_calib_market_metrics", dst: "ref_calib_markets" },
  { src: "ref_calib_scores", dst: "ref_calib_markets" },
  { src: "areas", dst: "areas" },
  { src: "listing_stats", dst: "listings" },
  { src: "listings", dst: "areas" },
  { src: "market_asset_stats", dst: "areas" },
  { src: "market_metrics", dst: "areas" },
  { src: "nights", dst: "listings" },
  { src: "sale_offers", dst: "areas" },
  { src: "saved_markets", dst: "areas" },
  { src: "saved_markets", dst: "users" },
  { src: "sessions", dst: "users" },
  { src: "asset_nodes", dst: "asset_nodes" },
  { src: "properties", dst: "asset_nodes" },
  { src: "property_offers", dst: "properties" },
];
const FILL_CLOUD = [
  "areas", "listings", "market_metrics", "listing_stats", "nights", "sale_offers",
  "asset_nodes", "properties", "property_offers", "ref_calib_markets", "ref_calib_scores",
  "ref_calib_market_metrics",
];
const PKS = { areas: ["id"], listings: ["id"], nights: ["listing_id", "night"] };

test("danh sách cho phép không giao danh sách loại (PII_EXCLUDE, SOURCE_EXCLUDE)", () => {
  for (const [t, allow] of Object.entries(CLOUD_ALLOW)) {
    for (const c of [...(PII_EXCLUDE[t] ?? []), ...(SOURCE_EXCLUDE[t] ?? [])]) {
      assert.ok(!allow.includes(c), `${t}.${c} vừa cho phép vừa bị loại`);
    }
  }
  // đối chứng dương: danh sách cho phép thật sự có cột (không rỗng hằng-đúng)
  assert.ok(CLOUD_ALLOW.sale_offers.includes("offer_id"));
});

test("selectList: cột chưa duyệt ở lại máy, seller_ref chuẩn hoá, cột loại vắng", () => {
  const r = selectList("sale_offers", ["offer_id", "seller_ref", "source", "listing_url", "new_col"]);
  assert.deepEqual(r.cols, ["offer_id", "seller_ref", "source"]);
  assert.deepEqual(r.unapproved, ["new_col"]);
  assert.match(r.sql, /substring\("seller_ref" from '\(\[0-9\]\+\)\$'\)/);
  assert.match(r.sql, /"source" \|\| ':'/);
  assert.doesNotMatch(r.sql, /listing_url|new_col/);
  // bảng không phải người bán: mọi cột, không danh sách cho phép
  const n = selectList("nights", ["listing_id", "night", "price"]);
  assert.deepEqual(n.cols, ["listing_id", "night", "price"]);
  assert.deepEqual(n.unapproved, []);
});

// tin-rao-tren-invest E1 — ma trận viết trước: mỗi ô là một cột, gửi hay ở lại. Số assert bằng số ô.
const MA_TRAN_COT = [
  ["sale_offers", "seller_name", "gui", "TEN O LAI MAY"],
  ["sale_offers", "seller_phone", "gui", "SDT O LAI MAY"],
  ["sale_offers", "stories", "gui", "SO TANG O LAI MAY"],
  ["sale_offers", "frontage_length", "gui", "MAT TIEN O LAI MAY"],
  ["sellers", "name", "o_lai", "TEN BANG SELLERS LEN CLOUD"],
  ["properties", "seller_name", "o_lai", "TEN BANG PROPERTIES LEN CLOUD"],
  ["sale_offers", "listing_url", "o_lai", "URL NGUON LEN CLOUD"],
  ["properties", "photos", "o_lai", "ANH NGUON LEN CLOUD"],
  ["sale_offers", "cot_moi_chua_khai", "o_lai", "COT CHUA KHAI LEN CLOUD"],
];

test("so-ghep-s06 E6: nhãn số chưa xác minh gửi, xuất xứ ở lại máy", () => {
  const { cols, unapproved } = selectList("sale_offers", ["offer_id", "seller_phone_inferred", "field_provenance"]);
  assert.deepEqual(cols, ["offer_id", "seller_phone_inferred"]);
  assert.deepEqual(unapproved, ["field_provenance"]);
});

function viPhamMaTran() {
  const out = [];
  for (const [bang, cot, ky_vong, thong_diep] of MA_TRAN_COT) {
    const gui = selectList(bang, [cot], [], ["token-gia"]).cols.includes(cot);
    if (gui !== (ky_vong === "gui")) out.push(thong_diep);
  }
  return out;
}

test("E1 ma trận cột: bốn cột tin rao gửi, cột còn lại ở lại máy; số ô đúng chín", () => {
  assert.equal(MA_TRAN_COT.length, 9);
  assert.deepEqual(viPhamMaTran(), []);
});

test("E1 đối chứng: giữ seller_phone trong danh sách loại thì ô SĐT đỏ", () => {
  PII_EXCLUDE.sale_offers = ["seller_phone"];
  try {
    assert.deepEqual(viPhamMaTran(), ["SDT O LAI MAY"]);
  } finally {
    delete PII_EXCLUDE.sale_offers;
  }
});

test("E1 piiColumnLeaks: bốn cột mới trên cloud sạch, cột khác đỏ", async () => {
  const execVoi = (them) => async (sql) => {
    if (sql.includes("information_schema.columns")) {
      return [...CLOUD_ALLOW.sale_offers, ...them].map((c) => ({ t: "sale_offers", c }));
    }
    return [{ r: null }];
  };
  for (const c of ["seller_name", "seller_phone", "stories", "frontage_length"]) {
    assert.ok(CLOUD_ALLOW.sale_offers.includes(c), `${c} chưa trong danh sách cho phép`);
  }
  assert.deepEqual(await piiColumnLeaks(execVoi([])), []);
  assert.deepEqual(await piiColumnLeaks(execVoi(["cot_la"])), ["cột ngoài danh sách cho phép: sale_offers.cot_la"]);
});

test("E2 selectList: thiếu danh sách token thì tên, số thành NULL, không gửi giá trị chưa che", () => {
  const { sql, cols } = selectList("sale_offers", ["offer_id", "seller_name", "seller_phone"]);
  assert.deepEqual(cols, ["offer_id", "seller_name", "seller_phone"]);
  assert.match(sql, /NULL::text AS "seller_name"/);
  assert.match(sql, /NULL::text AS "seller_phone"/);
});

test("E2 selectList: token có nháy đơn và ký tự regex đi qua an toàn; biến thể ngắn chỉ khớp nguyên từ", () => {
  const { sql } = selectList("sale_offers", ["seller_name"], [], ["O'Neil.*(x)", "Abc"]);
  assert.ok(sql.includes("o''neil"), "nháy đơn phải được thoát");
  assert.ok(sql.includes("' abc '"), "biến thể ngắn phải khớp nguyên từ");
});

test("planTables: cha trước con, xoá ngược lại, areas giữ-chỗ vì saved_markets", () => {
  const p = planTables({ fill: FILL_CLOUD, fks: CLOUD_FKS, pks: PKS });
  const at = (t) => p.insertOrder.indexOf(t);
  assert.equal(p.insertOrder.length, FILL_CLOUD.length);
  assert.ok(at("areas") < at("listings") && at("listings") < at("nights") && at("listings") < at("listing_stats"));
  assert.ok(at("asset_nodes") < at("properties") && at("properties") < at("property_offers"));
  assert.ok(at("ref_calib_markets") < at("ref_calib_scores"));
  assert.deepEqual(p.deleteOrder, [...p.insertOrder].reverse());
  assert.deepEqual(p.keep, { areas: ["id"] });
});

test("planTables: vòng FK giữa hai bảng sync → lỗi ghim; bảng giữ-chỗ không khoá → lỗi ghim", () => {
  assert.throws(
    () => planTables({ fill: ["a", "b"], fks: [{ src: "a", dst: "b" }, { src: "b", dst: "a" }], pks: {} }),
    /vòng FK giữa các bảng sync: a, b/,
  );
  assert.throws(
    () => planTables({ fill: ["a"], fks: [{ src: "x", dst: "a" }], pks: {} }),
    /bảng giữ-chỗ a không có khoá chính/,
  );
});

test("chunkRows: chia theo byte thân yêu cầu; dòng quá lớn → lỗi ghim", () => {
  const row = { v: "x".repeat(380) };
  const chunks = chunkRows([row, row, row], 1000);
  assert.equal(chunks.length, 2);
  assert.equal(JSON.parse(chunks[0]).length + JSON.parse(chunks[1]).length, 3);
  for (const c of chunks) assert.ok(Buffer.byteLength(JSON.stringify(c)) <= 1000);
  assert.throws(() => chunkRows([{ v: "x".repeat(2000) }], 1000), /dòng quá lớn/);
  assert.deepEqual(chunkRows([], 1000), []);
});

test("dollarTag/assertNoTag: dữ liệu chứa thẻ của lượt → dừng", () => {
  const tag = dollarTag("20261023-abc123");
  assert.equal(tag, "$sync_20261023abc123$");
  assert.throws(() => assertNoTag(`[{"a":"${tag}"}]`, tag), /thẻ dollar-quote/);
  assert.doesNotThrow(() => assertNoTag('[{"a":"$x$"}]', tag));
});

test("buildSwapSql: một giao dịch, DELETE trước INSERT, upsert giữ-chỗ, không DDL", () => {
  const plan = planTables({ fill: FILL_CLOUD, fks: CLOUD_FKS, pks: PKS });
  const columns = Object.fromEntries(FILL_CLOUD.map((t) => [t, ["id", "v"]]));
  const counts = Object.fromEntries(FILL_CLOUD.map((t) => [t, 3]));
  const sql = buildSwapSql({ runId: "r1", readAt: "2026-10-23 01:00:00+00", plan, counts, columns, pause: 2 });
  assert.match(sql, /^BEGIN;/);
  assert.match(sql, /COMMIT;$/);
  assert.match(sql, /> interval '300 seconds' THEN[^;]*ERRCODE = '57014';\s+END IF;\s+END \$han\$;\nCOMMIT;$/, "câu kiểm tổng đứng ngay trước COMMIT");
  assert.equal(sql.match(/BEGIN;/g).length, 1);
  assert.equal(sql.match(/COMMIT;/g).length, 1);
  assert.ok(sql.includes(`pg_advisory_xact_lock(${ADVISORY_KEY})`));
  assert.ok(sql.indexOf('DELETE FROM public."nights";') < sql.indexOf('INSERT INTO public."nights"'));
  const sleepAt = sql.indexOf("pg_sleep(2)");
  for (const m of sql.matchAll(/DELETE FROM public\."[a-z_]+";/g)) assert.ok(m.index < sleepAt, `${m[0]} sau pg_sleep`);
  assert.ok(sleepAt < sql.indexOf("INSERT INTO public."), "pg_sleep phải nằm giữa DELETE và INSERT");
  assert.ok(!sql.includes('DELETE FROM public."areas";'), "areas không bị xoá trọn");
  assert.match(sql, /INSERT INTO public\."areas" .* ON CONFLICT \("id"\) DO UPDATE SET "v" = EXCLUDED\."v"/s);
  assert.match(sql, /DELETE FROM public\."areas" d WHERE NOT EXISTS/);
  assert.match(sql, /read_at > '2026-10-23 01:00:00\+00'::timestamptz/);
  assert.match(sql, /staging lệch nights: % ≠ 3/);
  assert.doesNotMatch(sql, /\b(TRUNCATE|CREATE|DROP|ALTER)\b/);
  const noPause = buildSwapSql({ runId: "r1", readAt: "x", plan, counts, columns, pause: 0 });
  assert.ok(!noPause.includes("pg_sleep"));
  assert.throws(() => buildSwapSql({ runId: "r'1", readAt: "x", plan, counts, columns }), /run_id không hợp lệ/);
});

test("scanSourceNames: trúng token không phân biệt hoa thường; danh sách rỗng → null", () => {
  assert.equal(scanSourceNames('{"a":"X-Foo:1"}', ["x-foo"]), "x-foo");
  assert.equal(scanSourceNames('{"a":"bar"}', ["x-foo"]), null);
  assert.equal(scanSourceNames('{"a":"X-Foo"}', []), null);
});

test("scanSourceNames: token ngắn (< 4) so theo ranh giới từ — không bỏ qua, không trúng giữa từ", () => {
  assert.equal(scanSourceNames('{"a":"ngõ Abc 3"}', ["abc"]), "abc");
  assert.equal(scanSourceNames('{"a":"abc-xyz"}', ["abc"]), "abc");
  assert.equal(scanSourceNames('{"a":"xabcx"}', ["abc"]), null);
  assert.equal(scanSourceNames('{"a":"a.b"}', ["a.b"]), "a.b");
});

test("pool: một job lỗi → không job mới nào bắt đầu, chỉ trả về khi mọi worker đã dừng", async () => {
  const started = [];
  let running = 0;
  let maxAfterReject = 0;
  const items = Array.from({ length: 12 }, (_, i) => i);
  const p = pool(items, 3, async (x) => {
    started.push(x);
    running++;
    await new Promise((r) => setTimeout(r, 5));
    running--;
    if (x === 1) throw new Error("mẻ 1 gãy");
  });
  await assert.rejects(p, /mẻ 1 gãy/);
  maxAfterReject = running;
  assert.equal(maxAfterReject, 0, "còn worker chạy sau khi pool trả về");
  assert.ok(started.length <= 4, `đã bắt đầu ${started.length} job sau khi job 1 gãy`);
  // đối chứng: không lỗi thì chạy đủ
  const all = [];
  await pool(items, 3, async (x) => all.push(x));
  assert.equal(all.length, 12);
});

test("localTypes: date/timestamp giữ nguyên chuỗi, kiểu khác theo node-pg", () => {
  assert.equal(localTypes.getTypeParser(1082, "text")("2026-10-01"), "2026-10-01");
  assert.equal(localTypes.getTypeParser(1114, "text")("2026-10-01 07:00:00"), "2026-10-01 07:00:00");
  assert.equal(localTypes.getTypeParser(23, "text")("42"), 42);
});

test("mgmtExec: 429/503 thử lại rồi thành công; retry:false không lặp; 400 ném ngay", async () => {
  const mk = (statuses) => {
    const calls = [];
    const fetchImpl = async (_u, init) => {
      calls.push(JSON.parse(init.body).query);
      const s = statuses.shift();
      return { ok: s === 200, status: s, json: async () => [{ ok: 1 }], text: async () => `err ${s}` };
    };
    return { calls, fetchImpl };
  };
  const a = mk([429, 503, 200]);
  assert.deepEqual(await mgmtExec("t", { fetchImpl: a.fetchImpl, sleep: async () => {} })("SELECT 1"), [{ ok: 1 }]);
  assert.equal(a.calls.length, 3);
  const b = mk([503, 200]);
  await assert.rejects(mgmtExec("t", { fetchImpl: b.fetchImpl, sleep: async () => {} })("SWAP", { retry: false }), /mgmt 503/);
  assert.equal(b.calls.length, 1);
  const c = mk([400]);
  await assert.rejects(mgmtExec("t", { fetchImpl: c.fetchImpl, sleep: async () => {} })("X"), /mgmt 400: err 400/);
  const d = mk([503, 503, 503]);
  await assert.rejects(mgmtExec("t", { fetchImpl: d.fetchImpl, retries: 2, sleep: async () => {} })("X"), /mgmt 503/);
  assert.equal(d.calls.length, 3);
});

// canonical-khong-tin-gia AC-10 — chặn tụt cho qua khi bảng co vì một lượt dọn có audit khớp số. Từ SD3 sellers là view
// và SHRINK_AUDIT thôi khai sellers; ma trận đo cơ chế bằng bản đồ audit truyền vào (như sellers khai trước SD3).
const NOW = new Date("2026-10-24T00:15:00Z");
const MAP_CU = { sellers: "bait-gap:sellers-orphan" };
const orphanAudit = (remaining, hoursAgo = 0.25) => ({
  action: MAP_CU.sellers, at: new Date(NOW - hoursAgo * 3600_000), detail: { deleted: 989, remaining },
});
const AC10_MATRIX = [
  ["(1) sellers tụt, audit khớp trong 24h", { table: "sellers", local: 54, cloud: 1043, audits: [orphanAudit(54)] }, true],
  ["(2) sellers tụt, remaining lệch 1", { table: "sellers", local: 54, cloud: 1043, audits: [orphanAudit(55)] }, false],
  ["(3) sellers tụt, audit cũ hơn 24h", { table: "sellers", local: 54, cloud: 1043, audits: [orphanAudit(54, 25)] }, false],
  ["(4) sellers tụt, không audit", { table: "sellers", local: 54, cloud: 1043, audits: [] }, false],
  ["(5) sale_offers tụt kèm audit sellers", { table: "sale_offers", local: 100, cloud: 12615, audits: [orphanAudit(100)] }, false],
  ["(6) không tụt", { table: "sellers", local: 1040, cloud: 1043, audits: [] }, true],
];

test("AC-10 chặn tụt có audit", () => {
  let n = 0;
  for (const [name, args, ok] of AC10_MATRIX) {
    assert.equal(shrinkVerdict({ ...args, now: NOW, auditMap: MAP_CU }).ok, ok, `AC-10 ${ok ? "chặn oan" : "cho qua tụt không giải thích được"}: ${name}`);
    n++;
  }
  assert.equal(n, 6, "AC-10 ma trận phải đủ 6 ô");
  assert.match(shrinkVerdict({ ...AC10_MATRIX[3][1], now: NOW, auditMap: MAP_CU }).reason, /local tụt sellers: 54 < 50% của 1043/);
});

test("SD3 SHRINK_AUDIT thôi khai sellers: audit mồ côi cũ không còn miễn trừ tụt sellers", () => {
  assert.equal("sellers" in SHRINK_AUDIT, false, "SD3 SHRINK_AUDIT còn mục sellers");
  assert.equal(shrinkVerdict({ ...AC10_MATRIX[0][1], now: NOW }).ok, false, "SD3 tụt sellers vẫn được miễn bằng audit đời trước");
  // Đối chứng dương: cùng ô với bản đồ đời trước thì qua — phép đo phân biệt được.
  assert.equal(shrinkVerdict({ ...AC10_MATRIX[0][1], now: NOW, auditMap: MAP_CU }).ok, true);
});

test("AC-10 chiều đỏ: bỏ so remaining thì ô (2) cho qua", () => {
  const loose = (a) => (a.table in MAP_CU && a.audits.length > 0) || shrinkVerdict({ ...a, auditMap: MAP_CU }).ok;
  const wrong = AC10_MATRIX.filter(([, args, ok]) => loose({ ...args, now: NOW }) !== ok).map(([name]) => name);
  assert.deepEqual(wrong, ["(2) sellers tụt, remaining lệch 1", "(3) sellers tụt, audit cũ hơn 24h"]);
});

// ---- NH1 media-canonical-reso AC-9 (E10): bảng media chỉ ở máy thu ----
const { FILL, leakGate } = await import("./sync-cloud.mjs");

/** Ném khi danh sách bảng sync có bảng media (URL ảnh S06 mang tên miền nguồn — tầng A). */
function kiemFill(fill) {
  if (fill.includes("media")) throw new Error("media không được vào FILL");
}

/** exec giả cho leakGate: bảng media vắng (null) hay có n dòng; mọi kiểm khác sạch. */
function execGia(media) {
  return async (sql) => {
    if (/table_name LIKE 'stg_%'/.test(sql)) return [];
    const reg = sql.match(/to_regclass\('(?:public\.)?([a-z_]+)'\)/);
    if (reg) return [{ r: reg[1] === "media" && media !== null ? "media" : null }];
    if (/FROM public\."media"/.test(sql)) return [{ n: media }];
    if (/FROM pg_roles WHERE rolname = 'anon'/.test(sql)) return [{ n: 1 }];
    if (/count\(\*\)/.test(sql)) return [{ n: 0 }];
    return [];
  };
}

test("NH-AC-9 media không lên cloud", async () => {
  kiemFill(FILL);
  assert.throws(() => kiemFill([...FILL, "media"]), /media không được vào FILL/);
  const mediaLeaks = async (m) => (await leakGate(execGia(m))).filter((l) => l.startsWith("media"));
  assert.deepEqual(await mediaLeaks(3), ["media=3"], "cloud có bảng media có dòng → vi phạm");
  assert.deepEqual(await mediaLeaks(null), [], "bảng vắng → sạch");
  assert.deepEqual(await mediaLeaks(0), [], "bảng rỗng → sạch");
  const { readdirSync, readFileSync, statSync } = await import("node:fs");
  const path = await import("node:path");
  const goc = new URL("../data-api/src/", import.meta.url).pathname;
  const tep = [];
  const di = (d) => {
    for (const f of readdirSync(d)) {
      const p = path.join(d, f);
      if (statSync(p).isDirectory()) di(p);
      else if (/\.(ts|mts|js|mjs)$/.test(f)) tep.push(p);
    }
  };
  di(goc);
  assert.ok(tep.length > 0, "không quét được data-api/src");
  for (const p of tep) assert.doesNotMatch(readFileSync(p, "utf8"), /FROM media\b|media_url/, `data-api nhắc bảng media: ${p}`);
});

// sellers-view-len-cloud (_acceptance/sellers-view-len-cloud) — chốt kiểu bảng đích cloud + khoá người bán trong FILL.

test("SVC E1 ma trận kiểu bảng đích: r, p qua; v, m, f chặn", () => {
  const o = (kind) => dichKhongPhaiBang([{ t: "sellers", kind }]);
  assert.deepEqual(o("r"), [], "bảng thường bị chặn oan");
  assert.deepEqual(o("p"), [], "bảng phân vùng bị chặn oan");
  assert.deepEqual(o("v"), ["sellers"], "view lọt");
  assert.deepEqual(o("m"), ["sellers"], "materialized view lọt");
  assert.deepEqual(o("f"), ["sellers"], "bảng ngoại lọt");
  assert.match(kieuBangSql(["sellers"]), /relkind/);
  // Đối chứng đỏ: tập cho qua có thêm 'v' thì ô view không còn chặn — phép thử phân biệt được.
  const loi = (cho) => [{ t: "sellers", kind: "v" }].filter((r) => !cho.includes(r.kind)).map((r) => r.t);
  assert.deepEqual(loi([...KIEU_DICH_CHO_QUA, "v"]), [], "DICH LA VIEW: đối chứng không phân biệt");
});

/** exec giả của cloud: trả relkind theo bảng; ghi mọi câu nhận được. */
function cloudGia(kindOf, { thieu = [] } = {}) {
  const calls = [];
  const ten = FILL.map(RENAME).filter((t) => !thieu.includes(t));
  const exec = async (sql) => {
    calls.push(sql);
    if (sql.includes("to_regclass('sync_stage.rows')")) return [{ r: "sync_stage.rows", s: "sync_stage.swaps" }];
    if (sql.includes("relkind")) return ten.map((t) => ({ t, kind: kindOf(t) }));
    if (sql.includes("information_schema.columns")) return ten.map((t) => ({ t, c: "id", gen: false }));
    return [];
  };
  return { exec, calls };
}

test("SVC E1 đường thật: sellers là view → syncOnce dừng ở pha catalog, không gửi dòng nào lên staging", async () => {
  const { exec, calls } = cloudGia((t) => (t === "sellers" ? "v" : "r"));
  await assert.rejects(syncOnce({ local: null, exec, log: () => {} }), (e) => {
    assert.equal(e.phase, "catalog");
    assert.match(e.message, /sellers/);
    assert.ok(e.message.includes(CATCHUP_060.split("/").pop()), "thông điệp không trỏ tệp catch-up 060");
    return true;
  });
  assert.equal(calls.filter((s) => /INSERT INTO sync_stage\.rows/i.test(s)).length, 0, "đã ghi staging trước khi chặn");
});

test("SVC E1 bảng FILL vắng trên cloud giữ lỗi «cloud thiếu bảng» có sẵn", async () => {
  const { exec } = cloudGia(() => "r", { thieu: ["sellers"] });
  await assert.rejects(syncOnce({ local: null, exec, log: () => {} }), /cloud thiếu bảng: sellers/);
});

test("SVC E8 mọi cột khoá người bán lên cloud nằm trong bảng FILL (tráo cùng một giao dịch)", () => {
  const khoa = Object.entries(CLOUD_ALLOW).flatMap(([t, cols]) => cols.filter((c) => /phone_hash$/.test(c)).map((c) => `${t}.${c}`));
  for (const k of ["sale_offers.seller_phone_hash", "sellers.phone_hash", "properties.seller_phone_hash"])
    assert.ok(khoa.includes(k), `thiếu cột khoá ${k}`);
  assert.deepEqual(khoaNguoiBanNgoaiFill(), [], "KHOA MO COI");
  // Đối chứng đỏ: một bảng ngoài FILL mang khoá người bán.
  const lech = khoaNguoiBanNgoaiFill({ ...CLOUD_ALLOW, ghi_chu_ops: ["id", "seller_phone_hash"] });
  assert.deepEqual(lech, ["ghi_chu_ops.seller_phone_hash"], "KHOA MO COI: đối chứng không phân biệt");
});

// bang-hang-gia-m2 (_acceptance/bang-hang-gia-m2) — CG9-AC-8: bảng hạng giá lên cloud như bảng con của tin sống; cloud chưa có
// bảng thì lượt sync bỏ qua đúng bảng ấy, bảng khác vẫn chép; bảng FILL khác vắng vẫn dừng «cloud thiếu bảng».

test("CG9-AC-8 offer_price_rank trong FILL, chép như bảng con của tin sống, không cột lộ tên nguồn", () => {
  assert.ok(FILL_CG9.includes("offer_price_rank"), "offer_price_rank chưa vào FILL");
  assert.equal(childFilterSql("offer_price_rank"), ` WHERE "offer_id" IN (SELECT "offer_id" FROM "sale_offers")`,
    "phải lọc theo tin sống như property_offers");
  const cot = ["offer_id", "kind", "property_type", "bedrooms", "thuoc", "gia_tri", "cap", "nut", "pn_nhom", "n", "trung_vi", "p20",
    "hang_pct", "duoi_trung_vi_pct", "nhan", "can_xac_minh", "ly_do", "computed_at", "run_id"];
  const sel = selectList("offer_price_rank", cot);
  assert.deepEqual(sel.cols, cot, "mọi cột của bảng hạng lên cloud (không cột nào mang tên nguồn)");
  assert.deepEqual(sel.unapproved, []);
  // Đối chứng: cột lộ tên nguồn của sale_offers vẫn bị giữ lại — selectList không mở mọi cột.
  assert.ok(!selectList("sale_offers", ["offer_id", "listing_url"]).cols.includes("listing_url"));
});

test("CG9-AC-8 cloud chưa có offer_price_rank: bỏ qua một dòng, không dừng ở catalog; đối chứng bảng khác vắng vẫn dừng", async () => {
  assert.ok(BANG_TUY_CHON.has("offer_price_rank"));
  const { exec, calls } = cloudGia(() => "r", { thieu: ["offer_price_rank"] });
  const log = [];
  await assert.rejects(syncOnce({ local: null, exec, log: (s) => log.push(s) }), (e) => {
    assert.notEqual(e.phase, "catalog", `không được dừng ở catalog: ${e.message}`);
    assert.doesNotMatch(e.message, /cloud thiếu bảng/);
    return true;
  });
  assert.ok(log.some((l) => l.includes("bỏ qua offer_price_rank — cloud chưa có bảng")), `log: ${log.join(" | ")}`);
  assert.ok(calls.some((s) => s.includes("relkind")), "đã qua bước kiểm kiểu bảng");
  const doiChung = cloudGia(() => "r", { thieu: ["offer_price_rank", "sellers"] });
  await assert.rejects(syncOnce({ local: null, exec: doiChung.exec, log: () => {} }), /cloud thiếu bảng: sellers/);
});

// so-so-tren-man-theo-ngay (_acceptance/so-so-tren-man-theo-ngay) — SM1-AC-6: số mốc S03 lên cloud trong khối dataFlow, dòng của bảng đo ở lại máy thu.
test("SM1-AC-6 câu đọc dq_check_results loại đúng dòng s03-moc-ngay, bảng khác không đổi", () => {
  const loc = ` WHERE "check_name" IS DISTINCT FROM 's03-moc-ngay'`;
  assert.equal(childFilterSql("dq_check_results"), loc, "s03-moc-ngay phải ở lại máy thu");
  assert.ok(localReadSql("dq_check_results", `"id"`).includes(`FROM "dq_check_results"${loc}) x`), "câu đọc thật phải mang bộ lọc");
  assert.equal(childFilterSql("areas"), "", "bảng không khai lọc giữ nguyên");
  assert.equal(childFilterSql("offer_price_rank"), ` WHERE "offer_id" IN (SELECT "offer_id" FROM "sale_offers")`, "lọc cha sống giữ nguyên");
});

// ---- CG12 huong-view-noi-that E7b · AC-7: bốn cột lên cloud (ba cột TS1 169 + view 170), xuất xứ không bao giờ lên, tệp catch-up
// của CG12 chỉ thêm view (ba cột kia đi theo hồ sơ áp cloud của TS1).
const BON_COT_HVN = ["direction_faces", "furnished", "documents_available", "view"];
test("HVN-AC-7 CLOUD_ALLOW.sale_offers có đủ bốn cột lọc", () => {
  for (const c of BON_COT_HVN) assert.ok(CLOUD_ALLOW.sale_offers.includes(c), `HVN-AC-7: CLOUD_ALLOW.sale_offers thiếu ${c}`);
  const { cols, unapproved } = selectList("sale_offers", ["offer_id", ...BON_COT_HVN, "field_provenance"]);
  assert.deepEqual(cols, ["offer_id", ...BON_COT_HVN], "HVN-AC-7: bốn cột phải gửi");
  assert.deepEqual(unapproved, ["field_provenance"], "HVN-AC-7: field_provenance phải ở lại máy");
});

test("HVN-AC-7 tệp catch-up chỉ ADD COLUMN IF NOT EXISTS cột view", () => {
  const sql = readFileSync(new URL("../docs/ops/cloud-schema-catchup-2026-12-02-huong-view.sql", import.meta.url), "utf8")
    .replace(/--.*$/gm, "").split(";").map((x) => x.replace(/\s+/g, " ").trim()).filter(Boolean);
  assert.deepEqual(sql, [
    'ALTER TABLE sale_offers ADD COLUMN IF NOT EXISTS "view" text[]',
  ], "HVN-AC-7: tệp catch-up có câu ngoài câu ADD COLUMN view");
});

test("HVN-AC-7 chiều đỏ: field_provenance trong CLOUD_ALLOW thì ca cột cấm đỏ", () => {
  assert.deepEqual(cotCamTrongAllow(), [], "HVN-AC-7: danh sách hiện tại phải sạch");
  const pha = { ...CLOUD_ALLOW, sale_offers: [...CLOUD_ALLOW.sale_offers, "field_provenance"] };
  assert.deepEqual(cotCamTrongAllow(pha), ["sale_offers.field_provenance"], "HVN-AC-7: ca cột cấm không đỏ khi field_provenance lọt vào");
});

// ---- AC1 anh-tin-cong-khai E6 · AC-6: media_public lên cloud đủ cột, media và media_anh_kiem không lên.
test("ACT-AC-6 media_public lên đủ cột, media và media_anh_kiem không lên", () => {
  assert.ok(FILL_CG9.includes("media_public"), "ACT-AC-6: FILL thiếu media_public");
  for (const t of ["media", "media_anh_kiem"]) assert.ok(!FILL_CG9.includes(t), `ACT-AC-6: ${t} trong FILL`);
  assert.ok(BANG_TUY_CHON.has("media_public"), "ACT-AC-6: media_public chưa được phép vắng trên cloud trước khi áp DDL");
  // Cột thật sync gửi (qua CLOUD_ALLOW, PII_EXCLUDE, SOURCE_EXCLUDE): đủ bảy cột PB4 + created_at, không cột chưa duyệt.
  const COT_PUBLIC = ["media_key", "originating_system_name", "resource_record_key", "media_order", "object_key", "image_width", "image_height", "created_at"];
  const gui = selectList("media_public", COT_PUBLIC);
  assert.deepEqual(gui.cols, COT_PUBLIC, `ACT-AC-6: sync gửi cột media_public khác bảy cột + created_at — ${gui.cols.join(",")}`);
  const ddl = readFileSync(new URL("../docs/ops/cloud-schema-catchup-2026-12-02-media-public.sql", import.meta.url), "utf8").replace(/--.*$/gm, "");
  const cot = [...ddl.matchAll(/^\s+([a-z_]+)\s+(text|integer|timestamptz)\b/gm)].map((m) => m[1]);
  assert.deepEqual(cot, ["media_key", "originating_system_name", "resource_record_key", "media_order", "object_key", "image_width", "image_height", "created_at"],
    "ACT-AC-6: cột media_public trên cloud khác bảy cột PB4 + created_at");
  assert.ok(!/url|host|local_file/i.test(ddl), "ACT-AC-6: DDL cloud nhắc URL hay đường kho thô");
  // Ràng buộc CHECK/UNIQUE của media_public trên cloud y hệt 157 (FK tới bảng local không lên cloud, bỏ qua).
  const rang = (sql) => Object.fromEntries([...sql.matchAll(/CONSTRAINT (media_public_\w+) (CHECK|UNIQUE) (\(.*\))/g)].map((m) => [m[1], `${m[2]} ${m[3]}`]));
  const mig = readFileSync(new URL("../db/migrations/157_media_public.sql", import.meta.url), "utf8").replace(/--.*$/gm, "");
  const goc157 = rang(mig.slice(0, mig.indexOf("CREATE TABLE IF NOT EXISTS media_anh_kiem")));
  assert.ok(Object.keys(goc157).length >= 6, "ACT-AC-6: không rút được ràng buộc media_public của 157");
  assert.deepEqual(rang(ddl), goc157, "ACT-AC-6: ràng buộc media_public trên cloud khác 157");
});

test("ACT-AC-6 catch-up chỉ tạo media_public và thu quyền anon, authenticated; quyền sync_swap ở tệp riêng", () => {
  const ddl = readFileSync(new URL("../docs/ops/cloud-schema-catchup-2026-12-02-media-public.sql", import.meta.url), "utf8").replace(/--.*$/gm, "");
  const cau = ddl.split(";").map((x) => x.trim()).filter(Boolean);
  assert.equal(cau.length, 2, `ACT-AC-6: tệp catch-up phải có đúng hai câu (tạo bảng, thu quyền) — có ${cau.length}`);
  assert.match(cau[0], /^CREATE TABLE IF NOT EXISTS media_public \(/, "ACT-AC-6: câu đầu phải tạo media_public");
  assert.match(cau[1], /^REVOKE ALL ON media_public FROM anon, authenticated$/, "ACT-AC-6: DDL cloud không thu quyền anon, authenticated của media_public");
  const grant = readFileSync(new URL("../docs/ops/cloud-grant-2026-12-02-media-public-sync-swap.sql", import.meta.url), "utf8").replace(/--.*$/gm, "");
  assert.match(grant, /GRANT SELECT, INSERT, DELETE ON media_public TO sync_swap;/, "ACT-AC-6: thiếu quyền sync_swap trên media_public");
  assert.doesNotMatch(grant, /\b(anon|authenticated)\b/, "ACT-AC-6: tệp quyền sync_swap cấp cho anon hay authenticated");
});

test("ACT-AC-6 media_public chỉ lên cùng tin sống (con của sale_offers trong CHILD_OF_LIVE)", () => {
  assert.deepEqual(CHILD_OF_LIVE.media_public, ["resource_record_key", "sale_offers", "offer_id"], "ACT-AC-6: media_public không lọc theo tin sống — ảnh của tin đã nghỉ vẫn lên cloud");
});

test("ACT-AC-6 chiều đỏ: media_anh_kiem trong FILL thì nêu tên bảng", () => {
  assert.deepEqual(bangCamTrongFill(), [], "ACT-AC-6: FILL hiện tại phải sạch");
  assert.deepEqual(bangCamTrongFill([...FILL_CG9, "media_anh_kiem"]), ["media_anh_kiem"], "ACT-AC-6: ca bảng cấm không đỏ");
  assert.deepEqual([...BANG_CAM_FILL], ["media", "media_anh_kiem"]);
});

test("HT10-AC-8 dongXong: khuôn dòng lượt xong của runMain giữ phần đầu TT1 và nối «; kieu <kiểu>»", () => {
  const d = SC_HT10.dongXong({ runId: "20261203030000-0a1b2c", total: 7, counts: { a: 3, b: 4 }, timings: { read: 1.25, swap: 2 } , kieu: "tang-dan" },
    new Date("2026-12-03T03:00:00Z"), new Date("2026-12-03T03:01:00.500Z"));
  assert.equal(d, "sync xong 2026-12-03T03:01:00.500Z (run 20261203030000-0a1b2c): 7 dòng, 2 bảng; read 1.3s · swap 2.0s; tổng 60.5s; leak gate PASS; kieu tang-dan");
  assert.match(d, /^sync xong (\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z) \(run (\d{14})-[0-9a-f]+\)/, "phần đầu khớp khuôn TT1");
});

test("HT10 swapPgConn: lỗi pg qua kết nối tráo giữ mã SQLSTATE, mật khẩu vẫn bị che", async () => {
  const { swapPgConn } = await import("./sync-cloud.mjs");
  const MK = "mk-bi-mat-123";
  for (const code of ["22012", "57014"]) {
    class Client {
      on() {}
      async connect() {}
      async end() {}
      async query() { const e = new Error(`lỗi với ${MK}`); e.code = code; throw e; }
    }
    const c = await swapPgConn({ host: "h", port: 1, user: "u", password: MK }, { Client, ssl: false }).connect();
    await assert.rejects(c.query("SELECT 1"), (e) => e.code === code && !e.message.includes(MK) && e.message.includes("***"));
  }
  // Lỗi không mã (đứt kết nối) vẫn không mã — nhánh tráo coi là «không rõ đã COMMIT».
  class Dut { on() {} async connect() {} async end() {} async query() { throw new Error("Connection terminated unexpectedly"); } }
  const d = await swapPgConn({ host: "h", port: 1, user: "u", password: MK }, { Client: Dut, ssl: false }).connect();
  await assert.rejects(d.query("SELECT 1"), (e) => e.code === undefined);
});

test("HT10 daLuiChac: mã SQLSTATE thường = đã lùi; 08xxx, 57P0x, XXxxx và không mã = không chắc", async () => {
  const { daLuiChac } = await import("./sync-cloud.mjs");
  for (const c of ["22012", "23503", "57014", "40001", "P0001"]) assert.equal(daLuiChac(c), true, c);
  for (const c of ["08006", "08003", "57P01", "57P02", "57P03", "XX000", "XX001", undefined, "", "ECONNRESET"]) assert.equal(daLuiChac(c), false, String(c));
});

test("HT10 E10 runDoToc: DB đích thiếu bảng/view của FILL → thoát 2 nêu tên, không chạy lượt khô", async () => {
  const { runDoToc } = await import("./sync-cloud.mjs");
  const loi = [];
  const local = { query: async (sql, v) => (/to_regclass/.test(sql) ? { rows: v[0].filter((t) => t === "offer_registry_link" || t === "registry_buildings").map((t) => ({ t })) } : assert.fail("không được đọc gì khác")) };
  const ma = await runDoToc({ local, err: (s) => loi.push(s), out: () => {}, fill: ["sale_offers", "offer_registry_link", "registry_buildings"] });
  assert.equal(ma, 2);
  assert.match(loi.join("\n"), /thiếu 2 bảng\/view của FILL: offer_registry_link, registry_buildings — áp migration/);
});

// HT10 AC-6 (soát mã vòng 5, G3): mã cũ để NaN lọt, trần và lượt đối soát mất mà không báo.
const BIEN_SAI = {
  CLOUD_SYNC_TRAN_GIAY: ["", "abc", "0", "-5", "10s", "NaN"],
  CLOUD_SYNC_TRAN_TRON_GIAY: ["", "abc", "0", "-5", "10s", "NaN"],
  CLOUD_SYNC_TRON_GIO: ["", "abc", "24", "-1", "1.5", "10s", "NaN"],
};
for (const [ten, sai] of Object.entries(BIEN_SAI)) for (const v of sai) {
  test(`HT10-AC-6/bien: ${ten}=${JSON.stringify(v)} → dừng ngay, nêu tên và giá trị, không lời gọi nào`, async () => {
    let goi = 0;
    const dem = async () => { goi++; throw new Error("không được gọi"); };
    const loi = [];
    const ma = await runMain({ local: { query: dem }, exec: dem, sourceEntries: [], env: { [ten]: v }, out: () => {}, err: (x) => loi.push(x) });
    assert.equal(ma, 1);
    assert.match(loi.join("\n"), new RegExp(`SYNC FAIL \\[env\\] .*${ten}=${JSON.stringify(v)} không hợp lệ`));
    assert.equal(goi, 0);
  });
}
test("HT10-AC-6/bien: giờ đối soát 0, 23, 03 được nhận — qua bước kiểm biến, tới lời gọi catalog", async () => {
  for (const v of ["0", "23", "03"]) {
    let goi = 0;
    const loi = [];
    const dem = async () => { goi++; throw new Error("cloud giả"); };
    assert.equal(await runMain({ local: { query: dem }, exec: dem, sourceEntries: [], env: { CLOUD_SYNC_TRON_GIO: v }, out: () => {}, err: (x) => loi.push(x) }), 1);
    assert.match(loi.join("\n"), /SYNC FAIL \[catalog\] /, v);
    assert.ok(goi > 0, v);
  }
});


// bai-anh-thanh-tin-s03 (_acceptance/bai-anh-thanh-tin-s03) — GT9-AC-8: tin S03 đọc từ ảnh ở lại máy thu khi DB đã áp 119.
test("GT9-AC-8 câu đọc: chưa có view 119 thì không đổi; có view thì tám bảng loại tin đọc từ ảnh, bảng con giữ lọc cha sống", () => {
  for (const t of ["sale_offers", "sellers", "properties", "areas"]) assert.equal(childFilterSql(t), childFilterSql(t, { coAnh: false }), t);
  assert.equal(childFilterSql("sale_offers"), "", "chưa áp 119: sale_offers lên đủ như cũ");
  for (const t of ["sale_offers", "property_offers", "offer_price_rank", "offer_registry_link", "media_public", "offer_area_band", "properties", "sellers"]) {
    assert.ok(childFilterSql(t, { coAnh: true }).includes('"s03_image_offer_ids"'), `${t} phải lọc tin đọc từ ảnh`);
    assert.ok(localReadSql(t, '"x"', { coAnh: true }).includes(childFilterSql(t, { coAnh: true })), `câu đọc thật của ${t} mang bộ lọc`);
  }
  assert.ok(childFilterSql("offer_price_rank", { coAnh: true }).startsWith(' WHERE "offer_id" IN (SELECT "offer_id" FROM "sale_offers") AND '),
    "bảng con giữ lọc cha sống");
  assert.equal(childFilterSql("areas", { coAnh: true }), "", "bảng khác không đổi");
  assert.equal(childFilterSql("dq_check_results", { coAnh: true }), ` WHERE "check_name" IS DISTINCT FROM 's03-moc-ngay'`);
  assert.deepEqual(Object.keys(IMAGE_ONLY_ROWS).sort(),
    ["media_public", "offer_area_band", "offer_price_rank", "offer_registry_link", "properties", "property_offers", "sale_offers", "sellers"]);
  for (const t of ["s03_image_read_switch", "s03_image_post_reads", "s03_image_offer_ids"]) assert.ok(!FILL_CG9.includes(t), `${t} không đồng bộ`);
});

// GT9-AC-8 đường thật của syncOnce: cờ `coAnh` của câu đọc do syncOnce tự dò (locTinAnh) trên DB local, không đặt tay. Lượt khô với local
// giả: trả đủ câu trước pha đọc, ghi câu đọc từng bảng, ném ở bảng cuối để dừng lượt. Cặp hai chiều: bản lành mang bộ lọc đúng khi DB
// có view 119 và không mang khi chưa có; bản sao bỏ nối cờ hoặc dò luôn tắt thì đỏ, thông điệp nêu tên bảng.
const BANG_ANH = ["sale_offers", "property_offers", "offer_price_rank", "properties", "sellers"];
async function cauDocSyncOnce(mod, coView) {
  const doc = [];
  const local = {
    query: async (sql) => {
      if (sql.includes("to_regclass('s03_image_offer_ids')")) return { rows: [{ ok: coView }] };
      if (sql.includes("transaction_timestamp()::text")) return { rows: [{ t: "2026-11-30 00:00:00+00" }] };
      if (sql.includes("to_regclass('public.ops_audit')")) return { rows: [{ ok: false }] };
      if (sql.includes("information_schema.columns")) return { rows: BANG_ANH.map((t) => ({ t, c: t === "properties" ? "id" : t === "sellers" ? "phone_hash" : "offer_id", u: "text" })) };
      if (sql.startsWith("SELECT row_to_json")) {
        doc.push(sql);
        if (doc.length === BANG_ANH.length) throw new Error("dung-thu-gt9");
      }
      return { rows: [] };
    },
  };
  const exec = async () => { throw new Error("lượt khô không được gọi cloud"); };
  await assert.rejects(mod.syncOnce({ local, exec, log: () => {}, kho: true, fill: BANG_ANH, sourceTokens: ["tenthu"], sourceEntries: [],
    kieu: "tron", so: { trangThai: "rong", bang: new Map() } }),
    (e) => e.phase === "read" && e.message.includes("dung-thu-gt9"));
  return new Map(BANG_ANH.map((t, i) => [t, doc[i] ?? ""]));
}
/** Bảng mà câu đọc của syncOnce lệch với kỳ vọng: có view thì phải mang bộ lọc tin ảnh, chưa có view thì không. */
async function lechSyncOnce(mod) {
  const v = [];
  for (const coView of [true, false]) {
    const cau = await cauDocSyncOnce(mod, coView);
    for (const t of BANG_ANH) {
      if (cau.get(t).includes('"s03_image_offer_ids"') !== coView) v.push(`${t} (${coView ? "có" : "chưa có"} view 119)`);
    }
  }
  return v;
}

// GT9-AC-8 đóng khi hỏng (S4 vòng 3): có sổ bài ảnh mà thiếu view lọc thì locTinAnh ném và syncOnce dừng trước câu đọc nào;
// chưa áp 119 (không sổ, không view) vẫn chạy như cũ. Đột biến bỏ phép chặn trên bản sao thì đỏ, thông điệp nêu tên ca.
test("GT9-AC-8 thiếu view lọc mà có sổ bài ảnh: dừng đồng bộ, không câu đọc nào chạy; bản sao bỏ chặn thì đỏ", async () => {
  const chung = (ok, so) => ({ query: async () => ({ rows: [{ ok, so }] }) });
  assert.deepEqual(await locTinAnh(chung(false, false)), { coAnh: false }, "GT9-AC-8 đóng khi hỏng: chưa áp 119 phải chạy như cũ");
  assert.deepEqual(await locTinAnh(chung(true, true)), { coAnh: true });
  await assert.rejects(locTinAnh(chung(false, true)), /thiếu view s03_image_offer_ids/, "GT9-AC-8 đóng khi hỏng: locTinAnh phải ném");
  const doc = [];
  const local = {
    query: async (sql) => {
      if (sql.includes("to_regclass('s03_image_offer_ids')")) return { rows: [{ ok: false, so: true }] };
      if (sql.includes("transaction_timestamp()::text")) return { rows: [{ t: "2026-11-30 00:00:00+00" }] };
      if (sql.includes("to_regclass('public.ops_audit')")) return { rows: [{ ok: false }] };
      if (sql.includes("information_schema.columns")) return { rows: BANG_ANH.map((t) => ({ t, c: "offer_id", u: "text" })) };
      if (sql.startsWith("SELECT row_to_json")) doc.push(sql);
      return { rows: [] };
    },
  };
  const exec = async () => { throw new Error("lượt khô không được gọi cloud"); };
  await assert.rejects((await import("./sync-cloud.mjs")).syncOnce({ local, exec, log: () => {}, kho: true, fill: BANG_ANH, sourceTokens: ["tenthu"], sourceEntries: [],
    kieu: "tron", so: { trangThai: "rong", bang: new Map() } }),
    /thiếu view s03_image_offer_ids/, "GT9-AC-8 đóng khi hỏng: syncOnce phải dừng");
  assert.deepEqual(doc, [], "GT9-AC-8 đóng khi hỏng: không câu đọc nào được chạy trước khi dừng");
  const hong = await banSaoMoDun(new URL("./sync-cloud.mjs", import.meta.url), "if (anh?.ok !== true && anh?.so === true) {", "if (false) {");
  assert.deepEqual(await hong.locTinAnh(chung(false, true)), { coAnh: false },
    "GT9-AC-8 đóng khi hỏng, đột biến bỏ chặn: bản sao phải mở toang (đối chứng của phép đo)");
});

test("GT9-AC-8 syncOnce tự dò view 119 qua locTinAnh rồi nối bộ lọc vào câu đọc từng bảng; bản sao bỏ cờ hay dò hỏng thì đỏ", async () => {
  assert.deepEqual(await locTinAnh({ query: async () => ({ rows: [{ ok: true }] }) }), { coAnh: true });
  assert.deepEqual(await locTinAnh({ query: async () => ({ rows: [{ ok: false }] }) }), { coAnh: false });
  const lanh = await lechSyncOnce(await import("./sync-cloud.mjs"));
  assert.deepEqual(lanh, [], `GT9-AC-8 vật lành: câu đọc lệch ở ${lanh.join(", ")}`);
  const url = new URL("./sync-cloud.mjs", import.meta.url);
  for (const [ma, cu, moi] of [
    ["bo-noi-co", "localReadSql(t, list, locAnh)", "localReadSql(t, list)"],
    ["do-luon-tat", "return { coAnh: anh?.ok === true };", "return { coAnh: false };"],
  ]) {
    const v = await lechSyncOnce(await banSaoMoDun(url, cu, moi));
    assert.deepEqual(v, BANG_ANH.map((t) => `${t} (có view 119)`), `GT9-AC-8 đột biến ${ma}: phải lệch ở cả năm bảng khi có view, có [${v.join(", ")}]`);
  }
});

// chan-tin-anh-len-cloud (_acceptance/chan-tin-anh-len-cloud, HT69): hai bảng con media_public, offer_area_band từng thiếu bộ lọc tin
// đọc từ ảnh. Kỳ vọng viết tay nguyên câu, không dựng từ mô-đun.
const HT69_LOC_CHA = {
  media_public: ` WHERE "resource_record_key" IN (SELECT "offer_id" FROM "sale_offers")`,
  offer_area_band: ` WHERE "offer_id" IN (SELECT "offer_id" FROM "sale_offers")`,
};
const HT69_LOC_ANH = {
  media_public: ` AND "resource_record_key" NOT IN (SELECT "offer_id" FROM "s03_image_offer_ids")`,
  offer_area_band: ` AND "offer_id" NOT IN (SELECT "offer_id" FROM "s03_image_offer_ids")`,
};
/** Ô (bảng × có view hay chưa) mà mệnh đề WHERE lệch câu viết tay. */
function ht69LechCauDoc(mod) {
  const lech = [];
  for (const t of Object.keys(HT69_LOC_CHA)) for (const coAnh of [false, true]) {
    const can = HT69_LOC_CHA[t] + (coAnh ? HT69_LOC_ANH[t] : "");
    if (mod.childFilterSql(t, { coAnh }) !== can || !mod.localReadSql(t, '"x"', { coAnh }).includes(`FROM "${t}"${can})`)) {
      lech.push(`${t} (${coAnh ? "có" : "chưa có"} view 119)`);
    }
  }
  return lech;
}
test("HT69-AC-1 câu đọc hai bảng: media_public, offer_area_band loại tin đọc từ ảnh khi có view, giữ nguyên khi chưa có", async () => {
  assert.deepEqual(ht69LechCauDoc(await import("./sync-cloud.mjs")), []);
});
test("HT69-AC-1 chiều đỏ: bỏ từng mục thì lệch đúng bảng đó", async () => {
  for (const [t, cot] of [["media_public", "resource_record_key"], ["offer_area_band", "offer_id"]]) {
    const sao = await banSaoMoDun(new URL("./sync-cloud.mjs", import.meta.url), `  ${t}: \`\${q("${cot}")} NOT IN (\${TIN_ANH})\`,\n`, "");
    assert.deepEqual(ht69LechCauDoc(sao), [`${t} (có view 119)`]);
  }
});

const HT69_BANG_CON = ["media_public", "offer_area_band", "offer_price_rank", "offer_registry_link", "property_offers"];
test("HT69-AC-2 mọi bảng con của tin có bộ lọc tin đọc từ ảnh", () => {
  const con = Object.entries(CHILD_OF_LIVE).filter(([t, [, cha]]) => cha === "sale_offers" && FILL_CG9.includes(t)).map(([t]) => t).sort();
  assert.deepEqual(con, HT69_BANG_CON, "tập bảng con của sale_offers trong FILL đổi — thêm mục IMAGE_ONLY_ROWS rồi sửa danh sách này");
  assert.deepEqual(NGOAI_LE_TIN_ANH, {}, "ngoại lệ phải rỗng (Hỏi-1, Mạnh 21/12)");
  const thieu = bangConThieuLocTinAnh();
  assert.deepEqual(thieu, [], `IMAGE_ONLY_ROWS thiếu bảng con của tin: ${thieu.join(", ")} — dòng con của tin đọc từ ảnh sẽ lên cloud`);
});
test("HT69-AC-2 chiều đỏ: bỏ từng mục, mục rỗng, so sai cột, bảng con mới — mỗi ca nêu đúng một bảng", () => {
  for (const t of HT69_BANG_CON) {
    const { [t]: _bo, ...loc } = IMAGE_ONLY_ROWS;
    assert.deepEqual(bangConThieuLocTinAnh({ loc }), [t], `bỏ mục ${t}`);
  }
  assert.deepEqual(bangConThieuLocTinAnh({ loc: { ...IMAGE_ONLY_ROWS, media_public: "" } }), ["media_public"], "mục rỗng");
  assert.deepEqual(bangConThieuLocTinAnh({ loc: { ...IMAGE_ONLY_ROWS, media_public: IMAGE_ONLY_ROWS.sale_offers } }), ["media_public"], "so sai cột");
  const con = { ...CHILD_OF_LIVE, bang_con_moi: ["offer_id", "sale_offers", "offer_id"] };
  assert.deepEqual(bangConThieuLocTinAnh({ con, fill: [...FILL_CG9, "bang_con_moi"] }), ["bang_con_moi"], "bảng con mới");
  assert.deepEqual(bangConThieuLocTinAnh({ con }), [], "bảng ngoài FILL không lên cloud nên không soát");
});
test("HT69-AC-2 nằm trong npm test: package.json gọi tệp này", () => {
  const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));
  assert.ok(pkg.scripts.test.includes("'sync-cloud.test.mjs'"), "npm test của pipeline không chạy sync-cloud.test.mjs");
});

// ---------------------------------------------------------------- HT115 AC-8: dòng hỏng nói vì sao không tới được cloud
const KHOA_THU = "khoa-thu-ht115-khong-that";
const { mayChuGia, MA_KHONG_TOI } = await import("./tests/cum-cloud.mjs");
/** Một lượt runMain mà mọi lời gọi cloud đi qua mgmtExec thật tới `url`. Máy thu không được đụng tới: cloud hỏng ở câu đầu. */
async function luotTrucTiep({ url, fetchImpl }, mod = SC_HT10) {
  const out = [];
  const local = { query: async () => { throw new Error("máy thu không được hỏi trước câu đầu của cloud"); } };
  const exec = mod.mgmtExec(KHOA_THU, { url, fetchImpl, sleep: async () => {} });
  const ma = await mod.runMain({ local, exec, sourceEntries: [], env: {}, out: (x) => out.push(x), err: (x) => out.push(x), ghiSoBat: false });
  return { ma, chu: out.join("\n"), dong: out.filter((x) => x.startsWith("SYNC FAIL")) };
}
function kiemDongHong(ten, r, ma) {
  assert.equal(r.ma, 1, ten);
  assert.equal(r.dong.length, 1, ten);
  assert.match(r.dong[0], new RegExp(`^SYNC FAIL \\[catalog\\] \\S+: fetch failed — không tới được cloud \\(${ma}\\), chưa gửi gì$`), `HT115 ${ten}: dòng hỏng «${r.dong[0]}»`);
}
function kiemKin(ten, chu) {
  assert.doesNotMatch(chu, /\b\d{1,3}(?:\.\d{1,3}){3}\b/, `HT115 ${ten}: lộ địa chỉ IP`);
  assert.doesNotMatch(chu, /\.invalid|localhost|https?:\/\//, `HT115 ${ten}: lộ tên máy chủ`);
  assert.ok(!chu.includes(KHOA_THU), `HT115 ${ten}: lộ khoá`);
}
const TEN_MIEN = { url: "https://ht115-khong-co.invalid/", fetchImpl: fetch };

for (const [kieu, ma] of Object.entries(MA_KHONG_TOI)) {
  test(`HT115-AC-8/${kieu}: dòng hỏng có mã ${ma} và «chưa gửi gì», không lộ địa chỉ hay khoá`, async () => {
    const may = await mayChuGia(kieu);
    try {
      const r = await luotTrucTiep(may);
      kiemDongHong(kieu, r, ma);
      kiemKin(kieu, r.chu);
    } finally {
      await may.dong();
    }
  });
}
test("HT115-AC-8/ten-mien: tên miền không có thật ra ENOTFOUND, không in tên miền", async () => {
  const r = await luotTrucTiep(TEN_MIEN);
  kiemDongHong("ten-mien", r, "(?:ENOTFOUND|EAI_AGAIN)");
  kiemKin("ten-mien", r.chu);
});
test("HT115-AC-8/khong-ma: lỗi không có mã, hay mã lạ khuôn, in «không rõ», không in chữ gốc của lý do", async () => {
  for (const cause of [undefined, new Error("rơi ở 10.0.0.9"), { code: "connect 10.0.0.9" }, { code: 7 }]) {
    const r = await luotTrucTiep({ url: "x", fetchImpl: async () => { throw Object.assign(new TypeError("fetch failed"), { cause }); } });
    kiemDongHong("khong-ma", r, "không rõ");
    kiemKin("khong-ma", r.chu);
  }
});
test("HT115-AC-8/than-html: cloud trả 200 mà thân là trang lỗi thì không phải «không tới được cloud»", async () => {
  const fetchImpl = async () => new Response("<!DOCTYPE html><html></html>", { status: 200 });
  const r = await luotTrucTiep({ url: "x", fetchImpl });
  assert.equal(r.ma, 1);
  assert.match(r.dong[0], /^SYNC FAIL \[catalog\] /);
  assert.doesNotMatch(r.chu, /chưa gửi gì|không tới được cloud/);
});
test("HT115-AC-8/dau-loi: lỗi máy chủ mang loiMayChu, lỗi có mã của DB thì không; chữ lỗi của mgmtExec giữ nguyên", async () => {
  const loi = async (status, than) => {
    const e = await SC_HT10.mgmtExec("t", { fetchImpl: async () => new Response(than, { status }), retries: 0, sleep: async () => {} })("X").then(() => null, (x) => x);
    return [e.message, e.loiMayChu, e.khongToi, e.code];
  };
  const DB = '{"message":"Failed to run sql query: ERROR:  42501: permission denied"}';
  assert.deepEqual(await loi(500, "hong"), ["mgmt 500: hong", 500, undefined, undefined]);
  assert.deepEqual(await loi(544, "hong"), ["mgmt 544: hong", 544, undefined, undefined]);
  assert.deepEqual(await loi(429, "hong"), ["mgmt 429: hong", 429, undefined, undefined]);
  assert.deepEqual(await loi(500, DB), [`mgmt 500: ${DB}`, undefined, undefined, "42501"]);
  assert.deepEqual(await loi(401, "hong"), ["mgmt 401: hong", undefined, undefined, undefined]);
  const may = await mayChuGia("tu-choi");
  const e = await SC_HT10.mgmtExec("t", may)("X").then(() => null, (x) => x);
  assert.deepEqual([e.message, e.khongToi, e.loiMayChu], ["fetch failed", "ECONNREFUSED", undefined], "lỗi mạng ở pha gửi giữ chữ cũ");
});
test("HT115-AC-8/bon-bo-doc: lệnh đo nhịp, thước 24 giờ, kho cảnh báo, đuôi nhật ký đọc dòng mới như dòng cũ", async () => {
  const { docLoi, tomTat } = await import("../scripts/do-nhip-cloud-sync.mjs");
  const { dungLuot } = await import("../scripts/check-freshness.mjs");
  const { catLuot, docChanXoa, xetChu } = await import("../scripts/lib/canh-bao/nhat-ky-luot.mjs");
  const { lastMeaningfulLine } = await import("./lib/last-log-line.mjs");
  const cu = readFileSync(new URL("../scripts/fixtures/dong-bo-tang-dan/cloud-sync-2912.txt", import.meta.url), "utf8");
  const may = await mayChuGia("tu-choi");
  const duoi = (await luotTrucTiep(may)).dong[0].replace(/^SYNC FAIL \[catalog\] \S+: /, "");
  const moi = cu.replace(/^(SYNC FAIL \[catalog\] \S+: )fetch failed$/gm, (_, d) => d + duoi);
  assert.equal(moi.split(duoi).length - 1, 14, "tiền đề: 14 dòng đổi chữ");
  const den = new Date("2026-12-29T13:25:00Z");
  const doc = (chu) => {
    const { luot } = catLuot("cloud-sync", chu, false);
    return { loi: docLoi(chu), nhip: tomTat(chu, { den }), luot: dungLuot(chu), cat: luot.replaceAll(duoi, "fetch failed"), xet: xetChu(luot, { ma: 1, biDung: false, tron: true }), chan: docChanXoa(chu) };
  };
  assert.deepEqual(doc(moi), doc(cu));
  const dut = (chu) => chu.slice(0, chu.indexOf("\n", chu.lastIndexOf("SYNC FAIL [catalog]")) + 1);
  assert.deepEqual(doc(dut(moi)), doc(dut(cu)));
  assert.equal(lastMeaningfulLine(dut(moi)).replace(duoi, "fetch failed"), lastMeaningfulLine(dut(cu)));
});
test("HT115-AC-8/chieu-do: bản sao in nguyên chữ lý do thì phép quét địa chỉ đỏ", async () => {
  const mod = await banSaoMoDun(new URL("./sync-cloud.mjs", import.meta.url), "không tới được cloud (${e.khongToi}), chưa gửi gì`)", "không tới được cloud (${e.cause?.message}), chưa gửi gì`)");
  const may = await mayChuGia("tu-choi");
  const r = await luotTrucTiep(may, mod);
  assert.throws(() => kiemKin("chieu-do", r.chu), /lộ địa chỉ IP/);
});
