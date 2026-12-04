// HT10 cloud-sync-tang-dan-va-tran — phần thuần (không DB) của sổ băm, chọn kiểu lượt, kéo dòng con và câu tráo theo khoá.
// Phần chạy trên Postgres (tráo thật bằng role sync_swap) ở pipeline/sync-cloud-tang-dan-pg.test.mjs.
import assert from "node:assert/strict";
import { test } from "node:test";
import { bamTuDien, chonKieu, COT_GIO_CHUNG, docSo, gioVn, khoaVaBam, soSanh } from "./so-bam-cloud.mjs";
import { buildDeltaSwapSql, keoCon } from "../sync-cloud.mjs";

const dong = (o) => JSON.stringify(o);

test("HT10-AC-1/bam: khoá giữ nguyên chữ của dòng; cột giờ chung không vào băm; đổi một ô thì băm đổi", () => {
  const a = khoaVaBam('{"offer_id":"x1","price":1.50,"computed_at":"2026-12-01T10:00:00","run_id":"r1"}', ["offer_id"], COT_GIO_CHUNG.offer_price_rank);
  const b = khoaVaBam('{"offer_id":"x1","price":1.50,"computed_at":"2026-12-02T10:00:00","run_id":"r2"}', ["offer_id"], COT_GIO_CHUNG.offer_price_rank);
  const c = khoaVaBam('{"offer_id":"x1","price":1.5,"computed_at":"2026-12-01T10:00:00","run_id":"r1"}', ["offer_id"], COT_GIO_CHUNG.offer_price_rank);
  assert.equal(a.pk, '{"offer_id":"x1"}');
  assert.equal(a.h, b.h, "tính lại trọn chỉ đổi cột giờ chung thì băm không đổi");
  assert.notEqual(a.h, c.h, "chữ số khác (1.50 → 1.5) là dòng đổi");
  assert.equal(khoaVaBam('{"listing_id":7,"night":"2026-12-03","p":1}', ["listing_id", "night"]).pk, '{"listing_id":7,"night":"2026-12-03"}');
  assert.throws(() => khoaVaBam('{"a":1}', ["offer_id"]), /thiếu cột khoá offer_id/);
});

test("HT10-AC-1/so-sanh: 3 thêm, 2 sửa, 1 nghỉ → 5 dòng gửi, 1 khoá xoá; lặp lại 0 dòng", () => {
  const cu = [1, 2, 3, 4, 5, 6].map((i) => dong({ id: `t${i}`, v: i }));
  const so = soSanh(cu, ["id"]).moi;
  const moi = [
    ...[1, 2, 3, 4].map((i) => dong({ id: `t${i}`, v: i })),
    dong({ id: "t5", v: 50 }),
    dong({ id: "t6", v: 60 }),
    ...[7, 8, 9].map((i) => dong({ id: `t${i}`, v: i })),
  ].filter((r) => !r.includes('"t4"'));
  const r = soSanh(moi, ["id"], so);
  assert.deepEqual(r.guiPk.sort(), ['{"id":"t5"}', '{"id":"t6"}', '{"id":"t7"}', '{"id":"t8"}', '{"id":"t9"}']);
  assert.deepEqual(r.xoa, ['{"id":"t4"}']);
  assert.equal(r.soGiu, 3);
  const lap = soSanh(moi, ["id"], r.moi);
  assert.equal(lap.gui.length, 0);
  assert.equal(lap.xoa.length, 0);
  assert.throws(() => soSanh([dong({ id: "a" }), dong({ id: "a" })], ["id"]), /khoá trùng/);
});

test("HT10-AC-1/gio-chung: cột giờ chung mang hơn một giá trị thì soSanh nêu cột", () => {
  const rows = [dong({ offer_id: "a", computed_at: "1" }), dong({ offer_id: "b", computed_at: "2" })];
  assert.deepEqual(soSanh(rows, ["offer_id"], new Map(), COT_GIO_CHUNG.offer_price_rank).gioKhac, ["computed_at"]);
  assert.deepEqual(soSanh(rows.slice(0, 1), ["offer_id"], new Map(), COT_GIO_CHUNG.offer_price_rank).gioKhac, []);
});

test("HT10-AC-5/chon-kieu: công tắc, --tron, sổ, từ điển, giờ đối soát 03:00 VN", () => {
  const tot = { trangThai: "tot", tuDien: "d1", tronNgay: "2026-12-02" };
  const bat = { CLOUD_SYNC_KIEU: "tang-dan" };
  const luc = (iso) => new Date(iso);
  assert.equal(chonKieu({ so: tot, tuDien: "d1", now: luc("2026-12-02T05:00:00Z"), env: {} }).kieu, "tron", "vắng công tắc = trọn");
  assert.equal(chonKieu({ so: tot, tuDien: "d1", now: luc("2026-12-02T05:00:00Z"), env: { CLOUD_SYNC_KIEU: "tron" } }).kieu, "tron");
  assert.equal(chonKieu({ so: tot, tuDien: "d1", now: luc("2026-12-02T05:00:00Z"), env: bat }).kieu, "tang-dan");
  assert.equal(chonKieu({ so: tot, tuDien: "d1", now: luc("2026-12-02T05:00:00Z"), env: bat, co: { tron: true } }).lyDo, "--tron");
  assert.match(chonKieu({ so: { ...tot, trangThai: "hong", lyDo: "đứt" }, tuDien: "d1", env: bat }).lyDo, /sổ hong: đứt/);
  assert.equal(chonKieu({ so: { ...tot, trangThai: "rong" }, tuDien: "d1", env: bat }).kieu, "tron");
  assert.equal(chonKieu({ so: tot, tuDien: "d2", now: luc("2026-12-02T05:00:00Z"), env: bat }).lyDo, "từ điển che đổi");
  // 02:59 VN ngày 03/12 (19:59Z 02/12): chưa tới giờ → tăng dần; 03:00 VN (20:00Z) → trọn đối soát; đã đối soát ngày ấy → tăng dần.
  assert.equal(chonKieu({ so: tot, tuDien: "d1", now: luc("2026-12-02T19:59:00Z"), env: bat }).kieu, "tang-dan");
  assert.equal(chonKieu({ so: tot, tuDien: "d1", now: luc("2026-12-02T20:00:00Z"), env: bat }).lyDo, "đối soát ngày 2026-12-03");
  assert.equal(chonKieu({ so: { ...tot, tronNgay: "2026-12-03" }, tuDien: "d1", now: luc("2026-12-02T20:30:00Z"), env: bat }).kieu, "tang-dan");
  assert.equal(chonKieu({ so: tot, tuDien: "d1", now: luc("2026-12-02T20:00:00Z"), env: { ...bat, CLOUD_SYNC_TRON_GIO: "05" } }).kieu, "tang-dan");
  assert.deepEqual(gioVn(luc("2026-12-02T17:00:00Z")), { ngay: "2026-12-03", gio: 0 });
  assert.notEqual(bamTuDien([{ code: "S01", realName: "A", wholeOnly: false }]), bamTuDien([{ code: "S01", realName: "A", wholeOnly: true }]));
});

test("HT10-AC-2/keo-con: cha đổi kéo dòng con trỏ vào nó (cả cháu); cha mới không kéo", () => {
  const day = new Map([
    ["listings", [dong({ id: 1, n: "a2" }), dong({ id: 2, n: "b" }), dong({ id: 3, n: "c" })]],
    ["nights", [dong({ listing_id: 1, night: "d1" }), dong({ listing_id: 1, night: "d2" }), dong({ listing_id: 2, night: "d1" }), dong({ listing_id: 3, night: "d1" })]],
  ]);
  const soCu = new Map([
    ["listings", soSanh([dong({ id: 1, n: "a" }), dong({ id: 2, n: "b" })], ["id"]).moi],
    ["nights", soSanh(day.get("nights").slice(0, 3), ["listing_id", "night"]).moi],
  ]);
  const so = { bang: soCu };
  const bangSo = new Map([
    ["listings", { pkCols: ["id"], ...soSanh(day.get("listings"), ["id"], soCu.get("listings")) }],
    ["nights", { pkCols: ["listing_id", "night"], ...soSanh(day.get("nights"), ["listing_id", "night"], soCu.get("nights")) }],
  ]);
  assert.deepEqual(bangSo.get("nights").guiPk, ['{"listing_id":3,"night":"d1"}'], "trước khi kéo: chỉ đêm của tin mới");
  const fkCot = [{ src: "nights", dst: "listings", cotCon: ["listing_id"], cotCha: ["id"] }];
  const them = keoCon({ bangSo, day, so, fkCot, thuTu: ["listings", "nights"] });
  assert.equal(them, 2);
  assert.deepEqual(bangSo.get("nights").guiPk.sort(), ['{"listing_id":1,"night":"d1"}', '{"listing_id":1,"night":"d2"}', '{"listing_id":3,"night":"d1"}']);
  assert.throws(() => keoCon({ bangSo, day, so, fkCot: [{ ...fkCot[0], cotCha: ["khac"] }], thuTu: ["listings"] }), /không trỏ đúng khoá chính/);
});

test("HT10-AC-2/tu-tro: nút cha đổi kéo con và cháu (asset_nodes.parent_id); nút không dính dáng không kéo; con kéo theo kéo cả bảng con khác", () => {
  const day = new Map([
    ["asset_nodes", [dong({ id: 1, ten: "cha-moi" }), dong({ id: 2, ten: "con", parent_id: 1 }), dong({ id: 3, ten: "chau", parent_id: 2 }),
      dong({ id: 4, ten: "le" }), dong({ id: 5, ten: "con-le", parent_id: 4 })]],
    ["buildings", [dong({ k: "b1", node: 3 }), dong({ k: "b2", node: 5 })]],
  ]);
  const cu = [dong({ id: 1, ten: "cha" }), ...day.get("asset_nodes").slice(1)];
  const soCu = new Map([["asset_nodes", soSanh(cu, ["id"]).moi], ["buildings", soSanh(day.get("buildings"), ["k"]).moi]]);
  const so = { bang: soCu };
  const dung = () => new Map([
    ["asset_nodes", { pkCols: ["id"], ...soSanh(day.get("asset_nodes"), ["id"], soCu.get("asset_nodes")) }],
    ["buildings", { pkCols: ["k"], ...soSanh(day.get("buildings"), ["k"], soCu.get("buildings")) }],
  ]);
  const fkCot = [
    { src: "buildings", dst: "asset_nodes", cotCon: ["node"], cotCha: ["id"] },
    { src: "asset_nodes", dst: "asset_nodes", cotCon: ["parent_id"], cotCha: ["id"] },
  ];
  const bangSo = dung();
  assert.deepEqual(bangSo.get("asset_nodes").guiPk, ['{"id":1}'], "trước khi kéo: chỉ nút cha đổi");
  assert.equal(keoCon({ bangSo, day, so, fkCot, thuTu: ["asset_nodes", "buildings"] }), 3);
  assert.deepEqual(bangSo.get("asset_nodes").guiPk.sort(), ['{"id":1}', '{"id":2}', '{"id":3}'], "con và cháu của nút đổi phải gửi lại");
  assert.deepEqual(bangSo.get("buildings").guiPk, ['{"k":"b1"}'], "toà trỏ vào cháu (bị xoá, chèn lại) phải gửi lại; toà của nhánh khác thì không");
  // Chiều đỏ: bỏ khoá tự trỏ (như mã vòng 1) → con, cháu và toà của cháu không được kéo — DELETE nút cha gặp 23503 trên cloud.
  const b2 = dung();
  keoCon({ bangSo: b2, day, so, fkCot: fkCot.filter((f) => f.src !== f.dst), thuTu: ["asset_nodes", "buildings"] });
  assert.deepEqual(b2.get("asset_nodes").guiPk, ['{"id":1}']);
  assert.deepEqual(b2.get("buildings").guiPk, []);
});

test("HT10-AC-5/khong-khoa-sql: bảng không khoá trong lượt tăng dần xoá trọn rồi chèn trọn; bảng có khoá vẫn xoá theo khoá; bảng không đọc thì không đụng", () => {
  const plan = { insertOrder: ["listings", "market_metrics", "nights"], deleteOrder: ["nights", "market_metrics", "listings"], keep: {} };
  const sql = buildDeltaSwapSql({
    runId: "r1", readAt: "x", plan, columns: { listings: ["id"], market_metrics: ["m", "v"], nights: ["listing_id", "night"] },
    pks: { listings: ["id"], nights: ["listing_id", "night"] }, gui: { listings: 1, market_metrics: 4, nights: 0 }, xoa: {}, timeoutS: 10,
  });
  assert.match(sql, /  DELETE FROM public\."market_metrics";\n/, "bảng không khoá phải xoá trọn");
  assert.match(sql, /INSERT INTO public\."market_metrics" \("m", "v"\)/, "bảng không khoá phải chèn mọi dòng đã nạp");
  assert.match(sql, /DELETE FROM public\."listings" d USING sync_stage\.rows s/, "bảng có khoá vẫn xoá theo khoá");
  assert.doesNotMatch(sql, /DELETE FROM public\."nights";/, "bảng có khoá không bao giờ xoá trọn");
  const vang = buildDeltaSwapSql({ runId: "r1", readAt: "x", plan, columns: { listings: ["id"] }, pks: { listings: ["id"] }, gui: { listings: 1 }, xoa: {}, timeoutS: 10 });
  assert.doesNotMatch(vang, /(DELETE FROM|INSERT INTO) public\."market_metrics"/, "bảng không khoá mà lượt không đọc thì không đụng");
});

test("HT10-AC-6/delta-sql: một khối DO chứa kiểm, xoá (con trước cha), chèn (cha trước con); giữ-chỗ ON CONFLICT, không xoá dòng gửi", () => {
  const plan = { insertOrder: ["areas", "listings", "nights"], deleteOrder: ["nights", "listings", "areas"], keep: { areas: ["id"] } };
  const sql = buildDeltaSwapSql({
    runId: "20261202000000-abcd",
    readAt: "2026-12-02 00:00:00+00",
    plan,
    columns: { areas: ["id", "name"], listings: ["id", "n"], nights: ["listing_id", "night"] },
    pks: { areas: ["id"], listings: ["id"], nights: ["listing_id", "night"] },
    gui: { areas: 1, listings: 2, nights: 0 },
    xoa: { areas: 1, listings: 1, nights: 3 },
    timeoutS: 42,
  });
  assert.equal((sql.match(/^BEGIN;$/gm) ?? []).length, 1);
  assert.equal((sql.match(/^COMMIT;$/gm) ?? []).length, 1);
  assert.ok(sql.includes("SET LOCAL statement_timeout = '42s';"));
  const than = sql.match(/DO \$tang\$[\s\S]*END \$tang\$;/)[0];
  assert.ok(/DELETE FROM public\."nights"[\s\S]*DELETE FROM public\."listings"[\s\S]*DELETE FROM public\."areas"/.test(than), "xoá con trước cha, trong khối");
  assert.ok(/INSERT INTO public\."areas"[\s\S]*INSERT INTO public\."listings"/.test(than), "chèn cha trước con, trong khối");
  assert.ok(!than.includes('INSERT INTO public."nights"'), "bảng không có dòng gửi thì không chèn");
  assert.match(than, /DELETE FROM public\."areas"[^;]*s\.tbl = '-areas'/, "giữ-chỗ chỉ xoá khoá vắng");
  assert.match(than, /DELETE FROM public\."listings"[^;]*s\.tbl IN \('listings', '-listings'\)/, "bảng thường xoá khoá vắng và khoá gửi");
  assert.match(than, /INSERT INTO public\."areas"[^;]*ON CONFLICT \("id"\) DO UPDATE SET "name" = EXCLUDED\."name"/);
  assert.match(than, /staging lệch -nights: % ≠ 3/);
  // Ngoài khối chỉ còn câu ngắn cố định — thân không rơi ra ngoài.
  const ngoai = sql.replace(than, "");
  assert.ok(!/DELETE FROM public\.|INSERT INTO public\./.test(ngoai), "không câu tráo nào ngoài khối DO");
});

test("HT10-AC-5/vang-theo-search-path: docSo tra bảng sổ theo search_path như câu đọc; thiếu ở lược đồ đang trỏ thì «vang», không đọc", async () => {
  const cau = [];
  const c = { query: async (q) => { cau.push(q); return { rows: [{ co: false }] }; } };
  const so = await docSo(c);
  assert.equal(so.trangThai, "vang");
  assert.equal(cau.length, 1, "vang thì không chạy câu đọc sổ nào");
  assert.ok(!/to_regclass\('public\./.test(cau[0]), `kiểm bảng gắn cứng lược đồ public trong khi câu đọc theo search_path: ${cau[0]}`);
  assert.match(cau[0], /to_regclass\('cloud_sync_ledger'\)/);
  assert.match(cau[0], /to_regclass\('cloud_sync_ledger_meta'\)/);
});
