// sync-cloud-tang-dan-pg.test.mjs — HT10 cloud-sync-tang-dan-va-tran (E1, E2, E4, E5, E6, E7 phần cụm thử). Lượt sync thật
// (runMain) giữa DB lượt (máy thu, dựng từ migration, có 153) và DB «cloud» chép từ nó rồi nắn theo catalog ghim của HT47; bước tráo
// chạy bằng role sync_swap thật qua một kết nối Postgres. CHỈ chạy trong cụm PostGIS dùng một lần:
//   bash db/db-thu.sh oneinvest_suite_ht10 --chay-trong node --test --test-concurrency=1 pipeline/sync-cloud-tang-dan-pg.test.mjs
// Dữ liệu thử ghi bằng câu SQL lên bảng bản ghi của máy thu (sale_offer_records, listing_records…) — view sống và bộ lọc con theo
// cha của sync làm phần còn lại. Tên nguồn trong từ điển là tên giả.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as SC from "./sync-cloud.mjs";
import {
  BAT, chay, dau, dauSo, dotBien, dungCum, GOC, lechHaiPhia, moCap, NGAY2, NGAY3_0300, NGAY3_1000, q, t, themTin, TRONG_CUM, TU_DIEN,
} from "./tests-lib/cum-cloud.mjs";

dungCum();

test("HT10-AC-0 chạy trong cụm dùng một lần — không bao giờ trên cụm dùng chung", () => {
  assert.ok(TRONG_CUM, "thiếu DB_THU_CONTAINER/DATABASE_URL: chạy bằng bash db/db-thu.sh oneinvest_suite_ht10 --chay-trong …");
});

/** Đổi N dòng trên máy thu: 3 tin thêm (o7–o9), 2 tin sửa (o2, o3 last_seen), 1 tin nghỉ (o6, kéo theo hạng giá và căn ↔ tin). */
async function doiN(lc) {
  for (const id of ["o7", "o8", "o9"]) await themTin(lc, id);
  await lc.query("UPDATE sale_offer_records SET last_seen = '2026-12-02T00:00:00Z' WHERE offer_id IN ('o2', 'o3')");
  await lc.query("UPDATE sale_offer_records SET retired_at = now(), retired_reason = 'het_trong_luot' WHERE offer_id = 'o6'");
}

t("HT10-AC-1/doi-n: trọn rồi đổi 3 thêm, 2 sửa, 1 nghỉ → tin gửi 5, xoá 1; hai phía bằng nhau; lượt lặp 0 dòng; chiều đỏ bỏ dòng sửa", async () => {
  const cap = await moCap();
  const a = await chay(cap);
  assert.equal(a.code, 0, a.log.slice(-800));
  assert.equal(a.kq.kieu, "tron", "sổ rỗng → lượt trọn");
  assert.match(a.log, /sync xong .*leak gate PASS; kieu tron$/m);
  await doiN(cap.lc);
  const b = await chay(cap);
  assert.equal(b.code, 0, b.log.slice(-800));
  assert.equal(b.kq.kieu, "tang-dan");
  assert.equal(b.kq.soGui.sale_offers, 5, "tin gửi = 3 thêm + 2 sửa");
  assert.equal(b.kq.soXoa.sale_offers, 1, "tin xoá = 1 nghỉ");
  assert.equal(b.kq.soGui.offer_price_rank, 3);
  assert.equal(b.kq.soXoa.offer_price_rank, 1);
  assert.equal(b.kq.soXoa.property_offers, 1, "căn ↔ tin của tin nghỉ rời theo cha");
  for (const [tb, n] of Object.entries(b.kq.soGui)) if (!["sale_offers", "offer_price_rank"].includes(tb)) assert.equal(n, 0, `bảng ${tb} không đổi mà gửi ${n} dòng`);
  assert.ok(b.kq.swapVao.gui && !("counts" in b.kq.swapVao), "lượt tăng dần dùng câu tráo theo khoá");
  assert.equal(cap.ghiPg.at(-1), SC.buildDeltaSwapSql(b.kq.swapVao), "câu gửi bằng nguyên văn buildDeltaSwapSql");
  assert.deepEqual(await lechHaiPhia(cap, { sale_offers: ["last_seen", [["o2"], ["o3"], ["o7"]]] }), []);
  // Chiều đỏ của phép so (M5.MSA #3): sửa tay một ô trên cloud ở bảng KHÁC sale_offers (căn p1) và một cột không phải last_seen của
  // tin o4 → phép so theo dòng phải nêu đúng hai dòng; trả lại thì sạch.
  const v0 = (await cap.admin.query("SELECT verification FROM properties WHERE id = $1", [GOC.p1])).rows[0].verification;
  const p0 = (await cap.admin.query("SELECT price_vnd FROM sale_offers WHERE offer_id = 'o4'")).rows[0].price_vnd;
  await cap.admin.query("UPDATE properties SET verification = 'verified' WHERE id = $1", [GOC.p1]);
  await cap.admin.query("UPDATE sale_offers SET price_vnd = price_vnd + 1 WHERE offer_id = 'o4'");
  const sai = await lechHaiPhia(cap);
  assert.ok(sai.some((x) => x.startsWith("properties lệch dòng")), `phép so không thấy ô sửa ở properties: ${sai.join("; ")}`);
  assert.ok(sai.some((x) => /^sale_offers lệch dòng .*o4/.test(x)), `phép so không thấy price_vnd của o4: ${sai.join("; ")}`);
  await cap.admin.query("UPDATE properties SET verification = $2 WHERE id = $1", [GOC.p1, v0]);
  await cap.admin.query("UPDATE sale_offers SET price_vnd = $1 WHERE offer_id = 'o4'", [p0]);
  assert.deepEqual(await lechHaiPhia(cap), [], "trả lại mà vẫn lệch");
  const c = await chay(cap);
  assert.equal(c.code, 0, c.log.slice(-500));
  assert.equal(Object.values(c.kq.soGui).reduce((x, y) => x + y, 0), 0, "lượt lặp không đổi gì thì 0 dòng gửi");
  assert.equal(Object.values(c.kq.soXoa).reduce((x, y) => x + y, 0), 0);
  // Tính lại trọn hạng giá (đổi computed_at, run_id của mọi dòng, số không đổi) → 0 dòng gửi.
  await cap.lc.query("UPDATE offer_price_rank SET computed_at = now() + interval '1 hour', run_id = 'r9'");
  const d = await chay(cap);
  assert.equal(d.kq.soGui.offer_price_rank, 0, "cột giờ chung không sinh dòng đổi");
  // Chiều đỏ: bỏ dòng sửa (đã có trong sổ) khỏi tập gửi → ca so hai phía nêu bảng và khoá lệch.
  const cap2 = await moCap();
  assert.equal((await chay(cap2)).code, 0);
  await doiN(cap2.lc);
  const mut = await dotBien([["    bangSo.set(ct, { pkCols, ...r });", "    bangSo.set(ct, { pkCols, ...r, gui: r.gui.filter((_, i) => !so.bang.get(ct)?.has(r.guiPk[i])), guiPk: r.guiPk.filter((p) => !so.bang.get(ct)?.has(p)) });"]]);
  const m = await chay(cap2, { mod: mut });
  assert.equal(m.code, 0, m.log.slice(-500));
  const lech = await lechHaiPhia(cap2, { sale_offers: ["last_seen", [["o2"], ["o3"]]] });
  assert.ok(lech.some((x) => x.startsWith('sale_offers {"offer_id":"o2"} last_seen')), `đột biến không bị bắt: ${lech.join("; ")}`);
});

t("HT10-AC-1/tu-dien: đổi từ điển che → lượt kế trọn", async () => {
  const cap = await moCap();
  assert.equal((await chay(cap)).code, 0);
  const b = await chay(cap, { sourceEntries: [...TU_DIEN, { code: "S10", realName: "Nguonkhac Gia", wholeOnly: false }] });
  assert.equal(b.code, 0, b.log.slice(-500));
  assert.equal(b.kq.kieu, "tron");
  assert.match(b.log, /kiểu lượt: tron \(từ điển che đổi\)/);
});

t("HT10-AC-5/khong-khoa: bảng không khoá chính trên cloud được tráo TRỌN RIÊNG trong lượt tăng dần, không ghi sổ; bảng khác vẫn tăng dần; chiều đỏ bỏ xoá trọn → nhân dòng", async () => {
  // GS phán (2) 02/12 (đổi phán vòng 3): không đẩy cả lượt thành trọn. market_metrics là bảng lá: bỏ khoá chính trên cloud giả và cho
  // máy thu hai dòng; không ghim danh sách bảng không khoá (cloud giả cũng có thể có bảng khác không khoá — VT1).
  const bang = "market_metrics";
  const cap = await moCap();
  await cap.lc.query(`INSERT INTO market_metrics (area_id, month, revenue) VALUES ('vn-a', '2026-11-01', 1), ('vn-b', '2026-11-01', 2)`);
  const { rows: [k] } = await cap.admin.query(`SELECT conname FROM pg_constraint WHERE conrelid = 'public.${bang}'::regclass AND contype = 'p'`);
  assert.ok(k, `tiền đề: ${bang} trên cloud giả phải có khoá chính để bỏ`);
  await cap.admin.query(`ALTER TABLE public.${bang} DROP CONSTRAINT ${q(k.conname)}`);
  assert.equal((await chay(cap)).code, 0);
  const demCloud = async () => (await cap.admin.query(`SELECT count(*)::int n FROM public.${bang}`)).rows[0].n;
  assert.equal(await demCloud(), 2);
  // Lượt tăng dần: đổi một tin (bảng có khoá) và một dòng market_metrics.
  await cap.lc.query("UPDATE sale_offer_records SET last_seen = '2026-12-09T00:00:00Z' WHERE offer_id = 'o5'");
  await cap.lc.query("UPDATE market_metrics SET revenue = 9 WHERE area_id = 'vn-a'");
  const b = await chay(cap);
  assert.equal(b.code, 0, b.log.slice(-800));
  assert.equal(b.kq.kieu, "tang-dan", "bảng không khoá không được đẩy cả lượt thành trọn");
  assert.match(b.log, new RegExp(`bảng không có khoá chính — tráo trọn riêng, không ghi sổ: .*\\b${bang}\\b`));
  assert.equal(b.kq.soGui[bang], 2, "bảng không khoá gửi mọi dòng");
  assert.equal(b.kq.soGui.sale_offers, 1, "bảng có khoá vẫn chỉ gửi dòng đổi");
  assert.equal(await demCloud(), 2, "xoá trọn rồi chèn trọn: không nhân dòng");
  assert.equal((await cap.admin.query(`SELECT revenue::int r FROM public.${bang} WHERE area_id = 'vn-a'`)).rows[0].r, 9);
  assert.equal((await cap.lc.query("SELECT count(*)::int n FROM cloud_sync_ledger WHERE tbl = $1", [bang])).rows[0].n, 0, "không ghi sổ bảng không khoá");
  // Chiều đỏ: bỏ câu xoá trọn → lượt tăng dần kế chèn thêm → cloud nhân dòng.
  const mut = await dotBien([["      than.push(`  DELETE FROM public.${q(t)};`);\n      continue;", "      continue;"]]);
  await cap.lc.query("UPDATE sale_offer_records SET last_seen = '2026-12-10T00:00:00Z' WHERE offer_id = 'o5'");
  const m = await chay(cap, { mod: mut });
  assert.equal(m.code, 0, m.log.slice(-500));
  assert.equal(await demCloud(), 4, "đối chứng: bỏ xoá trọn mà cloud không nhân dòng — ca không phân biệt");
});

t("HT10-AC-2/tu-tro: sửa nút cha có con, cháu (asset_nodes.parent_id NO ACTION) → lượt tăng dần xong, hai phía khớp; chiều đỏ bỏ tự trỏ → 23503", async () => {
  const nut = async (lc) => {
    const cha = (await lc.query("INSERT INTO asset_nodes (node_type, name, slug) VALUES ('project', 'ht10-cha', 'ht10-cha') RETURNING id")).rows[0].id;
    const con = (await lc.query("INSERT INTO asset_nodes (node_type, name, slug, parent_id) VALUES ('subzone', 'ht10-con', 'ht10-con', $1) RETURNING id", [cha])).rows[0].id;
    await lc.query("INSERT INTO asset_nodes (node_type, name, slug, parent_id) VALUES ('building', 'ht10-chau', 'ht10-chau', $1)", [con]);
    return cha;
  };
  const cap = await moCap();
  const cha = await nut(cap.lc);
  assert.equal((await chay(cap)).code, 0);
  await cap.lc.query("UPDATE asset_nodes SET name = 'ht10-cha-moi' WHERE id = $1", [cha]);
  const b = await chay(cap);
  assert.equal(b.code, 0, b.log.slice(-800));
  assert.equal(b.kq.kieu, "tang-dan");
  assert.equal((await cap.admin.query("SELECT name FROM asset_nodes WHERE id = $1", [cha])).rows[0].name, "ht10-cha-moi");
  assert.equal((await cap.admin.query("SELECT count(*)::int n FROM asset_nodes WHERE slug LIKE 'ht10-%'")).rows[0].n, 3, "con, cháu còn trên cloud");
  assert.deepEqual(await lechHaiPhia(cap), []);
  // Chiều đỏ: mã vòng 1 bỏ khoá ngoại tự trỏ trong keoCon → DELETE nút cha khi con trên cloud còn trỏ → 23503, lượt lùi.
  const cap2 = await moCap();
  const cha2 = await nut(cap2.lc);
  assert.equal((await chay(cap2)).code, 0);
  await cap2.lc.query("UPDATE asset_nodes SET name = 'ht10-cha-moi' WHERE id = $1", [cha2]);
  const mut = await dotBien([["      if (f.dst !== cha || !bangSo.has(f.src)) continue;", "      if (f.dst !== cha || f.src === cha || !bangSo.has(f.src)) continue;"]]);
  const m = await chay(cap2, { mod: mut });
  assert.equal(m.code, 1, "đối chứng: bỏ tự trỏ mà lượt vẫn xong — ca không phân biệt");
  assert.match(m.log, /foreign key|23503|asset_nodes/i);
});

t("HT10-AC-2/con-cha: tin nghỉ kéo con; căn đổi gửi lại căn ↔ tin (CASCADE); giữ-chỗ ON CONFLICT không xoá dòng được tham chiếu; chiều đỏ đảo thứ tự xoá", async () => {
  const cap = await moCap();
  assert.equal((await chay(cap)).code, 0);
  await cap.lc.query("UPDATE sale_offer_records SET retired_at = now(), retired_reason = 'het_trong_luot' WHERE offer_id = 'o6'");
  await cap.lc.query("UPDATE properties SET verification = 'verified' WHERE id = $1", [GOC.p1]);
  await cap.lc.query("UPDATE areas SET name = 'A moi' WHERE id = 'vn-a'");
  const b = await chay(cap);
  assert.equal(b.code, 0, b.log.slice(-800));
  assert.equal(b.kq.kieu, "tang-dan");
  assert.match(b.log, /gửi lại 1 dòng con của dòng cha đổi/, "căn p1 đổi → căn ↔ tin (p1, o1) gửi lại");
  const po = (await cap.admin.query("SELECT offer_id FROM property_offers WHERE property_id = $1 ORDER BY 1", [GOC.p1])).rows.map((r) => r.offer_id);
  assert.deepEqual(po, ["o1"], "căn ↔ tin của tin nghỉ rời, của tin sống còn sau CASCADE");
  assert.equal((await cap.admin.query("SELECT count(*)::int n FROM offer_price_rank WHERE offer_id = 'o6'")).rows[0].n, 0);
  assert.equal((await cap.admin.query("SELECT name FROM areas WHERE id = 'vn-a'")).rows[0].name, "A moi", "giữ-chỗ đi ON CONFLICT DO UPDATE");
  assert.equal((await cap.admin.query("SELECT count(*)::int n FROM ref_thu")).rows[0].n, 1, "dòng tham chiếu từ ngoài FILL còn");
  assert.deepEqual(await lechHaiPhia(cap), []);
  // Căn pz ở vn-z nghỉ cùng phường: con (căn ↔ tin) → căn → phường; đảo thứ tự xoá thì vỡ khoá ngoại properties → areas.
  const doiVnZ = async (lc) => {
    await lc.query("DELETE FROM property_offers WHERE property_id = $1", [GOC.pz]);
    await lc.query("DELETE FROM properties WHERE id = $1", [GOC.pz]);
    await lc.query("DELETE FROM areas WHERE id = 'vn-z'");
  };
  await doiVnZ(cap.lc);
  const c = await chay(cap);
  assert.equal(c.code, 0, c.log.slice(-800));
  assert.equal((await cap.admin.query("SELECT count(*)::int n FROM areas WHERE id = 'vn-z'")).rows[0].n, 0);
  const cap2 = await moCap();
  assert.equal((await chay(cap2)).code, 0);
  await doiVnZ(cap2.lc);
  const mut = await dotBien([["  for (const t of plan.deleteOrder) {\n    const keep = !!plan.keep[t];", "  for (const t of plan.insertOrder) {\n    const keep = !!plan.keep[t];"]]);
  const truoc = await dau(cap2);
  const m = await chay(cap2, { mod: mut });
  assert.equal(m.code, 1);
  assert.match(m.log, /SYNC FAIL \[swap\] .*(foreign key|khoá ngoại|violates)/i);
  assert.deepEqual(await dau(cap2), truoc, "tráo lỗi lùi sạch");
});

// HT85 (bat-lai-dong-bo-tang-dan): lượt hỏng để lại cờ, nên lượt kế chép trọn. Bốn ca HT10-AC-4/so, AC-6/tran, AC-6/doc, AC-7/chan đổi theo,
// nêu tên trong decisions.jsonl của hàng ấy. Phép đo cũ giữ: BĂM sổ không đổi một dòng, cloud lùi sạch.
/** Phần dữ liệu của dấu sổ: băm mọi dòng, số dòng, từ điển, mã lượt, ngày đối soát — bỏ cờ hỏng và số lần gửi. */
const loiSo = ({ h, n, meta: { hong, thu_lai, ...meta } }) => ({ h, n, meta });
/** Gỡ cờ hỏng để ca kế vẫn đo đường tăng dần (lượt kế thật sẽ chép trọn — đo ở HT85-AC-4). */
const goCo = (cap) => cap.lc.query("DELETE FROM cloud_sync_ledger_meta WHERE k IN ('hong', 'thu_lai')");

t("HT10-AC-4/so: tráo xong ghi sổ; tráo lỗi băm sổ không đổi, có cờ hỏng; đứt sau khi gửi → lượt kế thấy mã lượt khác sổ, trọn; chiều đỏ ghi sổ trước tráo", async () => {
  const cap = await moCap();
  assert.equal((await chay(cap)).code, 0);
  const so1 = await dauSo(cap);
  assert.ok(so1.n > 0 && so1.meta.tu_dien && !so1.meta.hong, "lượt trọn dựng sổ");
  await doiN(cap.lc);
  // Tráo ném lỗi trong khối (SQLSTATE) → băm sổ, cloud không đổi; cờ hỏng nêu pha.
  const truoc = await dau(cap);
  const loi = await chay(cap, { moc: { suaTrao: (s) => s.replace("\nEND $tang$;", "\n  PERFORM 1 / 0;\nEND $tang$;") } });
  assert.equal(loi.code, 1);
  assert.match(loi.log, /SYNC FAIL \[swap\]/);
  assert.deepEqual(loiSo(await dauSo(cap)), loiSo(so1), "sổ không đổi một dòng");
  assert.equal((await dauSo(cap)).meta.hong, "pha swap");
  assert.deepEqual(await dau(cap), truoc, "cloud lùi sạch");
  // Tráo xong → sổ mang băm mới.
  const ok = await chay(cap);
  assert.equal(ok.code, 0, ok.log.slice(-500));
  assert.notEqual((await dauSo(cap)).h, so1.h);
  // Đứt sau khi gửi: câu tráo chạy (COMMIT) rồi kết nối báo lỗi không mã → sổ hỏng → lượt kế trọn.
  await cap.lc.query("UPDATE sale_offer_records SET last_seen = '2026-12-05T00:00:00Z' WHERE offer_id = 'o4'");
  const that = cap.swapConn();
  const dut = { async connect() { const c = await that.connect(); return { query: async (s) => { await c.query(s); throw new Error("Connection terminated unexpectedly"); }, lui: c.lui, dong: c.dong }; } };
  const d = await chay(cap, { swapConn: dut });
  assert.equal(d.code, 1);
  assert.equal((await dauSo(cap)).meta.hong, undefined, "không rõ đã COMMIT thì không đoán: lượt kế so mã lượt");
  const k = await chay(cap);
  assert.equal(k.code, 0, k.log.slice(-500));
  assert.equal(k.kq.kieu, "tron");
  assert.match(k.log, /kiểu lượt: tron \(mã lượt trên cloud khác sổ\)/);
  assert.equal((await dauSo(cap)).meta.hong, undefined, "lượt trọn xoá cờ hỏng");
  // Chiều đỏ: ghi sổ TRƯỚC tráo → ca «tráo lỗi» thấy sổ đổi.
  const cap2 = await moCap();
  assert.equal((await chay(cap2)).code, 0);
  await doiN(cap2.lc);
  const s2 = await dauSo(cap2);
  const mut = await dotBien([["  let conn = null;\n  if (swapConn?.vang)", "  await ghiSo(local, { runId, bang: new Map([...bangSo].map(([t, b]) => [t, { moi: b.moi, gui: b.guiPk, xoa: b.xoa }])), tuDien, tron: kieu === \"tron\" });\n  let conn = null;\n  if (swapConn?.vang)"]]);
  const m = await chay(cap2, { mod: mut, moc: { suaTrao: (s) => s.replace("\nEND $tang$;", "\n  PERFORM 1 / 0;\nEND $tang$;") } });
  assert.equal(m.code, 1);
  assert.notEqual((await dauSo(cap2)).h, s2.h, "đối chứng: ghi sổ trước tráo thì sổ đổi dù tráo lỗi");
});

t("HT10-AC-5/doi-soat: 03:00 VN lượt đầu trong ngày trọn, kéo về dòng sửa tay trên cloud; lượt sau cùng ngày tăng dần; --tron ép trọn", async () => {
  const cap = await moCap();
  assert.equal((await chay(cap, { now: NGAY2 })).code, 0);
  assert.equal((await dauSo(cap)).meta.tron_ngay, "2026-12-02");
  await cap.admin.query("UPDATE sale_offers SET price_vnd = 1 WHERE offer_id = 'o1'");
  const tang = await chay(cap, { now: NGAY2 });
  assert.equal(tang.kq.kieu, "tang-dan");
  assert.equal((await cap.admin.query("SELECT price_vnd::text v FROM sale_offers WHERE offer_id = 'o1'")).rows[0].v, "1", "tăng dần không thấy dòng sửa tay");
  const ds = await chay(cap, { now: NGAY3_0300 });
  assert.equal(ds.code, 0, ds.log.slice(-500));
  assert.equal(ds.kq.kieu, "tron");
  assert.match(ds.log, /kiểu lượt: tron \(đối soát ngày 2026-12-03\)/);
  assert.equal((await cap.admin.query("SELECT price_vnd::text v FROM sale_offers WHERE offer_id = 'o1'")).rows[0].v, "1000000000", "lượt trọn kéo về bằng máy thu");
  assert.equal((await dauSo(cap)).meta.tron_ngay, "2026-12-03");
  const sau = await chay(cap, { now: NGAY3_1000 });
  assert.equal(sau.kq.kieu, "tang-dan", "lượt thứ hai cùng ngày sau 03:00 là tăng dần");
  const ep = await chay(cap, { now: NGAY3_1000, co: { tron: true } });
  assert.equal(ep.kq.kieu, "tron");
  assert.match(ep.log, /kiểu lượt: tron \(--tron\)/);
  const tat = await chay(cap, { now: NGAY3_1000, env: { CLOUD_SYNC_KIEU: "tron" } });
  assert.equal(tat.kq.kieu, "tron", "đường lùi CLOUD_SYNC_KIEU=tron");
});

t("HT10-AC-6/tran: quá trần ở pha đọc; giữ tráo quá phần còn lại → lùi; K câu ngắn trong khối DO tổng vượt → lùi, dưới trần → COMMIT; chiều đỏ bỏ DO", async () => {
  const cap = await moCap();
  assert.equal((await chay(cap)).code, 0);
  await doiN(cap.lc);
  // (a) trần rất nhỏ: vượt ngay ở pha đọc.
  const a = await chay(cap, { env: { ...BAT, CLOUD_SYNC_TRAN_GIAY: "0.001" }, runId: "ht10tran1" });
  assert.equal(a.code, 1);
  assert.match(a.log, /SYNC FAIL \[tran\] .*ở pha read/);
  assert.equal((await cap.admin.query("SELECT count(*)::int n FROM sync_stage.rows WHERE run_id = 'ht10tran1'")).rows[0].n, 0);
  assert.equal(JSON.parse(readFileSync(cap.stateFile, "utf8")).ket_cuc, "qua-tran");
  // (b) móc giữ giao dịch tráo lâu hơn phần trần còn lại → Postgres lùi, cloud và sổ không đổi.
  const truoc = await dau(cap);
  assert.equal((await dauSo(cap)).meta.hong, "pha tran");
  await goCo(cap);
  const so = await dauSo(cap);
  const b = await chay(cap, { env: { ...BAT, CLOUD_SYNC_TRAN_GIAY: "20" }, swapPause: 40, runId: "ht10tranb" });
  assert.equal(b.code, 1, b.log.slice(-500));
  assert.match(b.log, /SYNC FAIL \[tran\] .*trong tráo/);
  assert.equal(await stageCon(cap, "ht10tranb"), 0, "(b) staging của lượt quá trần phải được dọn");
  assert.deepEqual(await dau(cap), truoc);
  assert.deepEqual(loiSo(await dauSo(cap)), loiSo(so));
  assert.equal((await dauSo(cap)).meta.hong, "pha tran");
  await goCo(cap);
  assert.equal(JSON.parse(readFileSync(cap.stateFile, "utf8")).ket_cuc, "qua-tran");
  // (c) K câu ngắn trong khối: 6 × 4 s > phần còn lại (~< 20 s) → lùi; 2 × 4 s → COMMIT.
  const ngu = (k) => (s) => s.replace("\nEND $tang$;", `\n${"  PERFORM pg_sleep(4);\n".repeat(k)}END $tang$;`);
  const c = await chay(cap, { env: { ...BAT, CLOUD_SYNC_TRAN_GIAY: "20" }, moc: { suaTrao: ngu(6) }, runId: "ht10tranc" });
  assert.equal(c.code, 1, c.log.slice(-500));
  assert.match(c.log, /SYNC FAIL \[tran\]/);
  assert.equal(await stageCon(cap, "ht10tranc"), 0, "(c) staging của lượt quá trần phải được dọn");
  await goCo(cap);
  assert.deepEqual(await dau(cap), truoc);
  const ngoai = (k) => (s) => s.replace("\nINSERT INTO sync_stage.swaps", `\n${"SELECT pg_sleep(4);\n".repeat(k)}INSERT INTO sync_stage.swaps`);
  // Cùng 6 câu nhưng nằm NGOÀI khối (mỗi câu dưới trần) → câu kiểm tổng trước COMMIT vẫn lùi (soát mã vòng 5, F1).
  const n = await chay(cap, { env: { ...BAT, CLOUD_SYNC_TRAN_GIAY: "20" }, moc: { suaTrao: ngoai(6) }, runId: "ht10trann" });
  assert.equal(n.code, 1, n.log.slice(-500));
  assert.match(n.log, /SYNC FAIL \[tran\] .*trong tráo.*tổng thời gian tráo vượt/);
  assert.equal(await stageCon(cap, "ht10trann"), 0, "(c) staging của lượt có câu ngoài khối phải được dọn");
  assert.deepEqual(await dau(cap), truoc);
  assert.deepEqual(loiSo(await dauSo(cap)), loiSo(so));
  assert.equal((await dauSo(cap)).meta.hong, "pha tran");
  await goCo(cap);
  // Chiều đỏ: bỏ câu kiểm tổng (mã vòng 5) → giao dịch COMMIT dù tổng vượt trần.
  const r = await chay(cap, { env: { ...BAT, CLOUD_SYNC_TRAN_GIAY: "20" }, moc: { suaTrao: (s) => boHan(ngoai(6)(s)) } });
  assert.equal(r.code, 0, `đối chứng: câu rời ngoài khối DO phải COMMIT (trần tính từng câu) — ${r.log.slice(-300)}`);
  await doiN2(cap.lc);
  const ok = await chay(cap, { env: { ...BAT, CLOUD_SYNC_TRAN_GIAY: "20" }, moc: { suaTrao: ngu(2) } });
  assert.equal(ok.code, 0, ok.log.slice(-500));
  // (d) Lượt TRỌN (M5.MSA S4 vòng 1 #2): thân tráo trọn cũng trong một khối DO — K câu ngắn trong khối vượt trần trọn → lùi;
  // cùng K câu ngoài khối (dạng câu rời của mã vòng 1) → COMMIT; 2 câu → COMMIT.
  const TRON = { ...BAT, CLOUD_SYNC_KIEU: "tron", CLOUD_SYNC_TRAN_TRON_GIAY: "20" };
  const nguTron = (k) => (s) => s.replace("\nEND $chk$;", `\n${"  PERFORM pg_sleep(4);\n".repeat(k)}END $chk$;`);
  await doiN2b(cap.lc);
  const truocD = await dau(cap);
  const d = await chay(cap, { env: TRON, moc: { suaTrao: nguTron(6) }, runId: "ht10trand" });
  assert.equal(d.code, 1, d.log.slice(-500));
  assert.equal(d.kq?.kieu ?? "tron", "tron");
  assert.match(d.log, /SYNC FAIL \[tran\] .*trong tráo/);
  assert.equal(await stageCon(cap, "ht10trand"), 0, "(d) staging của lượt trọn quá trần phải được dọn");
  assert.deepEqual(await dau(cap), truocD, "(d) lượt trọn quá trần mà cloud đổi");
  // Chiều đỏ (M5.MSA vòng 2): đột biến buildSwapSql về dạng câu rời của mã vòng 1 (thân ra ngoài khối DO) và cấy 6 câu ngủ RỜI giữa
  // thân → mỗi câu dưới trần nên giao dịch COMMIT dù tổng vượt trần. Cùng 6 câu ngủ trong khối (mã thật, ngay trên) thì lùi.
  const roiCoHan = (s) => s.replace("\nINSERT INTO sync_stage.swaps", `\n${"SELECT pg_sleep(4);\n".repeat(6)}INSERT INTO sync_stage.swaps`);
  const dn = await chay(cap, { env: TRON, moc: { suaTrao: roiCoHan }, runId: "ht10trandn" });
  assert.equal(dn.code, 1, dn.log.slice(-500));
  assert.match(dn.log, /SYNC FAIL \[tran\] .*trong tráo.*tổng thời gian tráo vượt/);
  assert.deepEqual(await dau(cap), truocD, "(d) câu ngoài khối của lượt trọn vượt tổng mà cloud đổi");
  const cauRoi = await dotBien([["${than.map((x) => `  ${x}`).join(\"\\n\")}\nEND $chk$;`);", "END $chk$;`);\n  lines.push(...than.map((x) => x.replace(/^PERFORM /, \"SELECT \")));"]]);
  const nguRoi = (k) => (s) => s.replace("\nDELETE FROM public.", `\n${"SELECT pg_sleep(4);\n".repeat(k)}DELETE FROM public.`);
  await doiN2b(cap.lc);
  const rd = await chay(cap, { mod: cauRoi, env: TRON, moc: { suaTrao: (s) => boHan(nguRoi(6)(s)) } });
  assert.equal(rd.code, 0, `đối chứng (d): câu rời của lượt trọn COMMIT dù tổng vượt trần — ${rd.log.slice(-300)}`);
  await doiN2(cap.lc);
  const okd = await chay(cap, { env: TRON, moc: { suaTrao: nguTron(2) } });
  assert.equal(okd.code, 0, okd.log.slice(-500));
});
/** Đột biến về mã vòng 5: bỏ câu kiểm tổng thời gian trước COMMIT. */
function boHan(s) {
  const x = s.replace(/\nDO \$han\$[\s\S]*?END \$han\$;/, "");
  assert.notEqual(x, s, "đột biến: không thấy câu kiểm tổng");
  return x;
}
const TRAN_DOC = 6;
t("HT10-AC-6/doc: câu đọc bị trần huỷ → SYNC FAIL [tran], trạng thái qua-tran; chiều đỏ mã vòng 5 → [read]; câu đọc bị người huỷ → [read]", async () => {
  const cap = await moCap();
  assert.equal((await chay(cap)).code, 0);
  const truoc = await dau(cap);
  const so = await dauSo(cap);
  const env = { ...BAT, CLOUD_SYNC_TRAN_GIAY: String(TRAN_DOC) };
  /** Giữ khoá một bảng trong lúc chạy `fn`: câu đọc bảng ấy đứng tới khi bị huỷ. */
  const khoa = async (fn) => {
    await cap.lc.query("BEGIN");
    await cap.lc.query("LOCK TABLE sale_offer_records IN ACCESS EXCLUSIVE MODE");
    try { return await fn(); } finally { await cap.lc.query("ROLLBACK"); }
  };
  const a = await khoa(() => chay(cap, { env, runId: "ht10doc" }));
  assert.equal(a.code, 1, a.log.slice(-500));
  assert.match(a.log, /SYNC FAIL \[tran\] .*ở pha read: .*statement timeout/);
  assert.equal(JSON.parse(readFileSync(cap.stateFile, "utf8")).ket_cuc, "qua-tran");
  assert.equal(await stageCon(cap, "ht10doc"), 0);
  assert.deepEqual(await dau(cap), truoc);
  assert.deepEqual(loiSo(await dauSo(cap)), loiSo(so));
  assert.equal((await dauSo(cap)).meta.hong, "pha tran");
  await goCo(cap);
  const cu = await dotBien([['if (e.code === "57014" && conLai() <= 1)', "if (false)"]]);
  const r = await khoa(() => chay(cap, { env, mod: cu }));
  assert.match(r.log, /SYNC FAIL \[read\] /, "đối chứng: mã vòng 5 báo [read]");
  await goCo(cap);
  // Người huỷ câu khi trần còn nhiều: vẫn là lỗi đọc.
  const h = await khoa(async () => {
    const luot = chay(cap, { env: { ...BAT, CLOUD_SYNC_TRAN_GIAY: "90" } });
    for (let i = 0; i < 60; i++) {
      const { rowCount } = await cap.admin.query("SELECT pg_cancel_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND wait_event_type = 'Lock'", [cap.may]);
      if (rowCount) break;
      await new Promise((x) => setTimeout(x, 500));
    }
    return luot;
  });
  assert.equal(h.code, 1);
  assert.match(h.log, /SYNC FAIL \[read\] /);
});
const stageCon = async (cap, runId) => (await cap.admin.query("SELECT count(*)::int n FROM sync_stage.rows WHERE run_id = $1", [runId])).rows[0].n;
async function doiN2b(lc) {
  await lc.query("UPDATE sale_offer_records SET last_seen = '2026-12-08T00:00:00Z' WHERE offer_id = 'o4'");
}
async function doiN2(lc) {
  await lc.query("UPDATE sale_offer_records SET last_seen = '2026-12-07T00:00:00Z' WHERE offer_id = 'o5'");
}

t("HT10-AC-7/chan: tên nguồn, S16 trong dòng đổi → dừng, 0 staging; cột ngoài CLOUD_ALLOW, anon đọc được → dừng; xoá > 50 % → chặn tụt; leak gate sau tráo tăng dần", async () => {
  const cap = await moCap();
  assert.equal((await chay(cap)).code, 0);
  // Tên nguồn trong dòng đổi, tắt che (lối thử) → bộ chặn dừng trước khi gửi.
  await cap.lc.query("UPDATE sale_offer_records SET street_raw = 'ngõ Nguonthu Gia 3' WHERE offer_id = 'o1'");
  const a = await chay(cap, { che: false, runId: "ht10chan1" });
  assert.equal(a.code, 1);
  assert.match(a.log, /SYNC FAIL \[scan\] .*sale_offers\.street_raw/);
  assert.equal((await cap.admin.query("SELECT count(*)::int n FROM sync_stage.rows WHERE run_id = 'ht10chan1'")).rows[0].n, 0);
  await cap.lc.query("UPDATE sale_offer_records SET street_raw = NULL WHERE offer_id = 'o1'");
  // Mã S16 trong dòng đổi.
  // snapshot_id là khoá ngoại tới airbnb_snapshots (103): gieo một snapshot GIẢ mang mã S16 — không dùng snapshot_id thật (tầng A).
  await cap.lc.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('ht10-thu-s16', 'vn', 'S16', '{}')
    ON CONFLICT DO NOTHING`);
  await cap.lc.query("INSERT INTO stg_s16_khu (snapshot_id, du_an, khu_id) VALUES ('ht10-thu-s16', 'x', 'KHUS16X9')").catch(async () => {
    const cot = (await cap.lc.query(`SELECT column_name c, udt_name u FROM information_schema.columns WHERE table_name = 'stg_s16_khu' AND is_nullable = 'NO' AND column_default IS NULL`)).rows;
    throw new Error(`không gieo được stg_s16_khu: cột bắt buộc ${cot.map((x) => `${x.c}:${x.u}`).join(", ")}`);
  });
  await cap.lc.query("UPDATE sale_offer_records SET block_raw = 'KHUS16X9' WHERE offer_id = 'o2'");
  const b = await chay(cap, { runId: "ht10chan2" });
  assert.equal(b.code, 1);
  assert.match(b.log, /SYNC FAIL \[scan\]/);
  assert.equal((await cap.admin.query("SELECT count(*)::int n FROM sync_stage.rows WHERE run_id = 'ht10chan2'")).rows[0].n, 0);
  await cap.lc.query("UPDATE sale_offer_records SET block_raw = NULL WHERE offer_id = 'o2'");
  // Cột ngoài CLOUD_ALLOW trên «cloud».
  await cap.admin.query("ALTER TABLE sale_offers ADD COLUMN cot_la text");
  const c = await chay(cap);
  assert.equal(c.code, 1);
  assert.match(c.log, /cot_la/);
  await cap.admin.query("ALTER TABLE sale_offers DROP COLUMN cot_la");
  // anon đọc được.
  await cap.admin.query("GRANT SELECT ON sale_offers TO anon");
  const d = await chay(cap);
  assert.equal(d.code, 1);
  assert.match(d.log, /anon/);
  await cap.admin.query("REVOKE SELECT ON sale_offers FROM anon");
  // Lớp chặn TỔNG DÒNG (ca riêng): 4 tin nghỉ, không tin mới → sale_offers còn 2/6 dòng < 50 % của cloud → chặn.
  await cap.lc.query("UPDATE sale_offer_records SET retired_at = now(), retired_reason = 'het_trong_luot' WHERE offer_id IN ('o1', 'o2', 'o3', 'o4')");
  const e = await chay(cap);
  assert.equal(e.code, 1);
  assert.match(e.log, /SYNC FAIL \[shrink\] .*sale_offers \(4 khoá trên 6\)/);
  await cap.lc.query("UPDATE sale_offer_records SET retired_at = NULL, retired_reason = NULL WHERE offer_id IN ('o1', 'o2', 'o3', 'o4')");
  // Xoá theo SỔ (M5.MSA #5) — ca riêng của lớp chặn mới: 4 tin nghỉ + 4 tin mới, tổng dòng mọi bảng KHÔNG tụt (chọn o3–o6: chỉ o6 có
  // căn ↔ tin, property_offers còn 2/3 ≥ 50 %) mà sale_offers xoá 4/6 khoá sổ (67 %) → chặn, thông điệp nêu sổ.
  const NGHI = ["o3", "o4", "o5", "o6"];
  await cap.lc.query("UPDATE sale_offer_records SET retired_at = now(), retired_reason = 'het_trong_luot' WHERE offer_id = ANY($1)", [NGHI]);
  for (const id of ["x1", "x2", "x3", "x4"]) await themTin(cap.lc, id);
  const e2 = await chay(cap, { runId: "ht10chan5" });
  assert.equal(e2.code, 1, e2.log.slice(-500));
  const [{ n: conSong }] = (await cap.lc.query("SELECT count(*)::int n FROM sale_offers")).rows;
  assert.equal(conSong, 6, "tổng dòng không tụt: chỉ sổ băm thấy được lần mất này");
  assert.match(e2.log, /^ {2}CHẶN XOÁ sale_offers: 4 khoá trên 6; mở: node scripts\/cloud-sync-kieu\.mjs mo-chan --bang sale_offers --xoa 4 /m);
  assert.match(e2.log, /SYNC FAIL \[shrink\] .*sale_offers \(4 khoá trên 6\)/);
  assert.equal((await cap.admin.query("SELECT count(*)::int n FROM sync_stage.rows WHERE run_id = 'ht10chan5'")).rows[0].n, 0);
  // Đối chứng: xoá 1 khoá + 4 mới thì đi qua cả hai lớp chặn tụt.
  await cap.lc.query("UPDATE sale_offer_records SET retired_at = NULL, retired_reason = NULL WHERE offer_id = ANY($1)", [["o3", "o4", "o5"]]);
  const e3 = await chay(cap);
  assert.doesNotMatch(e3.log, /SYNC FAIL \[shrink\]/, "đối chứng: xoá 1 khoá mà vẫn bị chặn tụt");
  await cap.lc.query("UPDATE sale_offer_records SET retired_at = NULL, retired_reason = NULL WHERE offer_id = 'o6'");
  // Leak gate chạy sau tráo tăng dần: đếm lời gọi leak gate (câu soát bảng stg_/airdna trên cloud) sau câu tráo.
  await doiN2(cap.lc);
  const truocMgmt = cap.ghiMgmt.length;
  const f = await chay(cap);
  assert.equal(f.code, 0, f.log.slice(-500));
  assert.equal(f.kq.kieu, "tang-dan");
  assert.match(f.log, /leak gate PASS; kieu tang-dan/);
  const sau = cap.ghiMgmt.slice(truocMgmt);
  const nap = sau.findLastIndex((x) => x.includes("INSERT INTO sync_stage.rows"));
  const leak = sau.findLastIndex((x) => x.includes("table_name LIKE 'airdna%'"));
  assert.ok(nap >= 0 && leak > nap, `leak gate phải chạy sau nạp và tráo (nạp ${nap}, leak ${leak})`);
  assert.ok(cap.ghiPg.length >= 1, "tráo đi đường Postgres");
});
