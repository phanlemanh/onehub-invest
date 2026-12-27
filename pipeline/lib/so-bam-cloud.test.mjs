// HT10 cloud-sync-tang-dan-va-tran — phần thuần (không DB) của sổ băm, chọn kiểu lượt, kéo dòng con và câu tráo theo khoá.
// Phần chạy trên Postgres (tráo thật bằng role sync_swap) ở pipeline/sync-cloud-tang-dan-pg.test.mjs.
import assert from "node:assert/strict";
import { test } from "node:test";
import { bamTuDien, bienKieu, bienSo, chonKieu, COT_GIO_CHUNG, danhDauChay, docCauHinhTep, docSo, ghiHong, ghiSo, gioVn, khoaVaBam, quaNhieu, soSanh, tangThuLai } from "./so-bam-cloud.mjs";
import { buildDeltaSwapSql, keoCon, mgmtExec } from "../sync-cloud.mjs";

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

test("HT85-AC-1/keo-giu: cha ở bảng giữ-chỗ sửa tại chỗ, không bị xoá → không kéo con; con đổi ở bảng thường vẫn kéo cháu", () => {
  const day = new Map([
    ["areas", [dong({ id: "a", ten: "moi" })]],
    ["listings", [dong({ id: 1, area_id: "a", n: "x" }), dong({ id: 2, area_id: "a", n: "moi" })]],
    ["nights", [dong({ listing_id: 1, night: "d1" }), dong({ listing_id: 2, night: "d1" })]],
  ]);
  const K = { areas: ["id"], listings: ["id"], nights: ["listing_id", "night"] };
  const cu = { areas: [dong({ id: "a", ten: "cu" })], listings: [day.get("listings")[0], dong({ id: 2, area_id: "a", n: "cu" })], nights: day.get("nights") };
  const so = { bang: new Map(Object.keys(K).map((b) => [b, soSanh(cu[b], K[b]).moi])) };
  const dung = () => new Map(Object.keys(K).map((b) => [b, { pkCols: K[b], ...soSanh(day.get(b), K[b], so.bang.get(b)) }]));
  const fkCot = [{ src: "listings", dst: "areas", cotCon: ["area_id"], cotCha: ["id"] }, { src: "nights", dst: "listings", cotCon: ["listing_id"], cotCha: ["id"] }];
  const b = dung();
  assert.equal(keoCon({ bangSo: b, day, so, fkCot, thuTu: Object.keys(K), giu: { areas: ["id"] } }), 1);
  assert.deepEqual([b.get("listings").guiPk, b.get("nights").guiPk], [['{"id":2}'], ['{"listing_id":2,"night":"d1"}']]);
  assert.equal(keoCon({ bangSo: dung(), day, so, fkCot, thuTu: Object.keys(K) }), 3, "đối chứng: coi areas là bảng thường thì kéo cả listing 1 và hai đêm");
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

// ---- HT85 bat-lai-dong-bo-tang-dan ----
const TOT = Object.freeze({ trangThai: "tot", lyDo: null, tuDien: "d1", tronNgay: "2026-12-24", luotNhan: "r9", thuLai: 0, epTron: null });
const chon = (so = {}, them = {}) =>
  chonKieu({ so: { ...TOT, ...so }, tuDien: "d1", now: new Date("2026-12-24T05:00:00Z"), env: { CLOUD_SYNC_KIEU: "tang-dan" }, dauCloud: "r9", lechSo: [], ...them });

test("HT85-AC-4/ly-do: mỗi trạng thái của sổ cho đúng một lý do chép trọn; mọi thứ tốt thì tăng dần", () => {
  assert.deepEqual(chon(), { kieu: "tang-dan", lyDo: null });
  const ca = [
    [{ epTron: "x" }, {}, "ép một lượt trọn"],
    [{ trangThai: "hong", lyDo: "pha read" }, {}, "lượt trước hỏng ở pha read"],
    [{ trangThai: "hong", lyDo: "ghi sổ r1 hỏng: x" }, {}, "sổ hong: ghi sổ r1 hỏng: x"],
    [{ trangThai: "rong" }, {}, "sổ rong"],
    [{ luotNhan: null }, {}, "sổ chưa có mã lượt"],
    [{}, { dauCloud: null }, "không đọc được mã lượt trên cloud"],
    [{}, { dauCloud: "r8" }, "mã lượt trên cloud khác sổ"],
    [{ thuLai: 3 }, {}, "ba lượt liền gửi hỏng"],
    [{}, { lechSo: [{ bang: "sale_offers", cloud: 7, so: 6 }, { bang: "nights", cloud: 1, so: 2 }] }, "cloud khác sổ: sale_offers 7 so 6, nights 1 so 2"],
    [{ tuDien: "d0" }, {}, "từ điển che đổi"],
    [{ tronNgay: "2026-12-23" }, {}, "đối soát ngày 2026-12-24"],
  ];
  for (const [so, them, lyDo] of ca) assert.deepEqual(chon(so, them), { kieu: "tron", lyDo });
  assert.equal(chon({ thuLai: 2 }).kieu, "tang-dan", "hai lượt gửi hỏng thì còn thử tăng dần");
  // Hai lý do cùng đúng: in lý do đứng trước trong danh sách.
  for (let i = 0; i + 1 < ca.length; i++) {
    if (ca[i][0].trangThai && ca[i + 1][0].trangThai) continue;
    const them = { ...ca[i + 1][1], ...ca[i][1] };
    assert.equal(chon({ ...ca[i + 1][0], ...ca[i][0] }, them).lyDo, ca[i][2], `«${ca[i][2]}» phải đứng trước «${ca[i + 1][2]}»`);
  }
  assert.equal(chon({ epTron: "x" }, { co: { tron: true } }).lyDo, "--tron");
  assert.equal(chon({ epTron: "x" }, { env: {} }).lyDo, "CLOUD_SYNC_KIEU=(vắng)");
});

/** Client giả ghi lại câu và đối số; `tra` trả dòng theo câu. */
const cGia = (tra = () => []) => {
  const cau = [];
  return { cau, query: async (q, v) => (cau.push([q.replace(/\s+/g, " ").trim(), v]), { rows: tra(q, v) ?? [] }) };
};

test("HT85-AC-3/ghi-so: lượt trọn chỉ thay sổ của bảng nó gửi; bảng bị bỏ qua về băm rỗng, còn khoá; lượt tăng dần không đụng bảng khác", async () => {
  const bang = new Map([["a", { moi: new Map([["1", "aA=="]]), gui: [], xoa: [] }], ["b", { moi: new Map(), gui: [], xoa: [] }]]);
  const c = cGia();
  await ghiSo(c, { runId: "r2", bang, tuDien: "d2", tron: true, tronNgay: "2026-12-24", daDoc: { epTron: "e1", mo: new Map([["a", { tho: "{m}" }]]) } });
  const xoaSo = c.cau.filter(([q]) => /DELETE FROM cloud_sync_ledger( |$)/.test(q));
  assert.deepEqual(xoaSo, [["DELETE FROM cloud_sync_ledger WHERE tbl = ANY($1::text[])", [["a", "b"]]]], "lượt trọn không được xoá cả sổ");
  assert.deepEqual(c.cau.filter(([q]) => q.startsWith("UPDATE")), [["UPDATE cloud_sync_ledger SET h = '' WHERE tbl <> ALL($1::text[]) AND h <> ''", [["a", "b"]]]]);
  const meta = c.cau.filter(([q]) => q.includes("cloud_sync_ledger_meta"));
  assert.deepEqual(meta.filter(([q]) => q.startsWith("DELETE")), [
    ["DELETE FROM cloud_sync_ledger_meta WHERE k IN ('hong', 'thu_lai', 'chan')", undefined],
    ["DELETE FROM cloud_sync_ledger_meta WHERE k = $1 AND v = $2", ["ep_tron", "e1"]],
    ["DELETE FROM cloud_sync_ledger_meta WHERE k = $1 AND v = $2", ["mo:a", "{m}"]],
  ], "lệnh ép và lệnh mở chỉ xoá đúng chữ lượt này đã đọc");
  assert.deepEqual(meta.filter(([q]) => q.startsWith("INSERT")).map(([, v]) => v), [["tu_dien", "d2"], ["luot_nhan", "r2"], ["tron_ngay", "2026-12-24"]]);
  assert.equal(c.cau.at(0)[0], "BEGIN");
  assert.equal(c.cau.at(-1)[0], "COMMIT");
  const d = cGia();
  await ghiSo(d, { runId: "r3", bang, tuDien: "d2" });
  assert.ok(!d.cau.some(([q]) => q.startsWith("UPDATE")));
});

test("HT85-AC-4/dau: máy thu chưa có bảng sổ thì dấu hỏng và số lần thử không ghi gì, không ném; có thì ghi pha", async () => {
  const vang = cGia((q) => (q.includes("to_regclass") ? [{ co: false }] : []));
  await ghiHong(vang, "read");
  assert.equal(await tangThuLai(vang), 0);
  assert.ok(vang.cau.every(([q]) => q.includes("to_regclass")));
  const co = cGia((q) => (q.includes("to_regclass") ? [{ co: true }] : [{ v: "2" }]));
  await ghiHong(co, "scan");
  assert.deepEqual(co.cau.at(-1)[1], ["pha scan"]);
  assert.equal(await tangThuLai(co), 2);
});

test("HT85-AC-4/dang-chay: còn dấu của lượt trước thì ghi cờ hỏng rồi mới đặt dấu mới; không còn thì chỉ đặt dấu; bắt đầu gửi thì gỡ dấu", async () => {
  const lam = async (con) => {
    const c = cGia((q) => (q.includes("to_regclass") ? [{ co: true }] : q.startsWith("SELECT 1") && con ? [{}] : []));
    await danhDauChay(c, "r7");
    return c.cau.filter(([q]) => q.startsWith("INSERT")).map(([q, v]) => [q.match(/VALUES \('(\w+)'/)[1], v[0]]);
  };
  assert.deepEqual(await lam(true), [["hong", "pha truoc-gui"], ["dang_chay", "r7"]]);
  assert.deepEqual(await lam(false), [["dang_chay", "r7"]]);
  const c = cGia((q) => (q.includes("to_regclass") ? [{ co: true }] : [{ v: "1" }]));
  await tangThuLai(c);
  assert.ok(c.cau.some(([q]) => q === "DELETE FROM cloud_sync_ledger_meta WHERE k = 'dang_chay'"));
});

test("HT85-AC-6/ma-loi: lỗi của Postgres qua cổng quản trị mang mã SQLSTATE; lỗi của chính cổng thì không", async () => {
  const goi = (status, body) => mgmtExec("x", { retries: 0, fetchImpl: async () => new Response(body, { status }) })("SELECT 1").then(() => null, (e) => e.code);
  assert.equal(await goi(400, '{"message":"Failed to run sql query: ERROR:  57014: canceling statement due to statement timeout"}'), "57014");
  assert.equal(await goi(400, '{"message":"Failed to run sql query: ERROR:  23503: violates"}'), "23503");
  assert.equal(await goi(504, "<html>upstream timeout</html>"), undefined);
});

test("HT85-AC-6/kieu: công tắc vắng, tron, tang-dan thì nhận; gõ sai, có nháy, có dấu cách, rỗng thì ném, nêu tên biến", () => {
  for (const v of [undefined, "tron", "tang-dan"]) assert.doesNotThrow(() => bienKieu({ CLOUD_SYNC_KIEU: v }));
  for (const v of ["tangdan", '"tang-dan"', "tang-dan ", ""]) assert.throws(() => bienKieu({ CLOUD_SYNC_KIEU: v }), /CLOUD_SYNC_KIEU/);
});

test("HT85-AC-4/doc-so: đọc đủ trạng thái mới, đếm theo bảng ở cả hai lối; chữ JSON hỏng không làm sập", async () => {
  const meta = { tu_dien: "d1", luot_nhan: "r1", thu_lai: "2", ep_tron: "e", chan: '{"a":{"xoa":4,"so":6}}', "mo:a": '{"xoa":4,"luc":"x"}', "mo:b": "hỏng" };
  const tra = (q) => {
    if (q.includes("to_regclass")) return [{ co: true }];
    if (q.includes("_meta")) return Object.entries(meta).map(([k, v]) => ({ k, v }));
    if (q.includes("GROUP BY")) return [{ tbl: "a", n: "2" }, { tbl: "b", n: "1" }];
    return [{ tbl: "a", pk: "1", h: "x" }, { tbl: "a", pk: "2", h: "y" }, { tbl: "b", pk: "1", h: "z" }];
  };
  for (const doc of [true, false]) {
    const so = await docSo(cGia(tra), { doc });
    assert.equal(so.trangThai, "tot");
    assert.deepEqual([so.luotNhan, so.thuLai, so.epTron, so.soDong], ["r1", 2, "e", 3]);
    assert.deepEqual([...so.demBang], [["a", 2], ["b", 1]], `đếm theo bảng, doc=${doc}`);
    assert.deepEqual(so.chan, { a: { xoa: 4, so: 6 } });
    assert.deepEqual(so.mo.get("a"), { xoa: 4, luc: "x", tho: '{"xoa":4,"luc":"x"}' });
    assert.deepEqual(so.mo.get("b"), { tho: "hỏng" });
  }
});

test("HT85-AC-1/qua-nhieu: đúng N thì gửi phần đổi, N+1 thì chép trọn; thiếu thời gian thì chép trọn, kể cả khi không gì đổi", () => {
  const v = { daChay: 60, tran: 240, doiToiDa: 200000, giayNghin: 0.6 };
  assert.equal(quaNhieu({ ...v, dong: 200000 }), null);
  assert.equal(quaNhieu({ ...v, dong: 200001 }), "đổi 200001 dòng, quá 200000");
  assert.equal(quaNhieu({ ...v, dong: 200000, daChay: 130 }), "không đủ thời gian: đã 130.0 s, ước thêm 120.0 s, trần 240 s");
  assert.equal(quaNhieu({ ...v, dong: 0 }), null);
  assert.match(quaNhieu({ ...v, dong: 0, daChay: 300 }), /^không đủ thời gian: đã 300\.0 s/);
});

test("HT85-AC-6/tep: chỉ ba biến của lượt được đọc từ tệp; dòng cuối thắng; giá trị rỗng hay sai giữ nguyên để bị bắt, nêu tên biến", () => {
  const tep = "KHOA_GIA=abc\nCLOUD_SYNC_KIEU=tron\nCLOUD_SYNC_KIEU=tang-dan\r\n# CLOUD_SYNC_TRAN_GIAY=1\nCLOUD_SYNC_TRAN_GIAY=\nCLOUD_SYNC_TRON_GIO=9\nCLOUD_SYNC_DOI_TOI_DA=12";
  const o = docCauHinhTep(tep);
  assert.deepEqual(o, { CLOUD_SYNC_KIEU: "tang-dan", CLOUD_SYNC_TRAN_GIAY: "", CLOUD_SYNC_DOI_TOI_DA: "12" });
  assert.throws(() => bienSo(o, "CLOUD_SYNC_TRAN_GIAY", 100), /CLOUD_SYNC_TRAN_GIAY/);
  assert.equal(bienSo(o, "CLOUD_SYNC_DOI_TOI_DA", 200000), 12);
  assert.deepEqual(docCauHinhTep("KHOA_GIA=abc"), {});
});
