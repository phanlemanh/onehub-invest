// Test thuần của buoc-3.mjs — DB giả, bộ dựng giả, đích giả; không DB thật, không cloud, không model.
//   node --test _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-3.test.mjs
import assert from "node:assert/strict";
import test from "node:test";

import { chay, gbTrong, quyetDinh, tinhChiPhi, TEP_TRAN, tepLuot, trancua } from "./buoc-3.mjs";

const M = "gateway:anthropic/claude-haiku-5.5";

test("tinhChiPhi: giá niêm yết, model lạ vào thieuGia", () => {
  const r = tinhChiPhi([{ model: M, goi: 200, tok_vao: 104379, tok_ra: 39415 }]);
  assert.equal(r.goi, 200);
  assert.ok(Math.abs(r.usd - 0.0301454) < 1e-6, String(r.usd));
  const la = tinhChiPhi([{ model: "x/y", goi: 3, tok_vao: 1, tok_ra: 1 }]);
  assert.deepEqual(la.thieuGia, ["x/y"]);
  assert.equal(la.usd, 0);
});

test("trancua: lấy dòng cuối của bước; thiếu, sai khuôn, thiếu lời → ném", () => {
  const t = [{ buoc: "3b", tran_usd: 2, loi: "a" }, { buoc: "3b", tran_usd: 3, loi: "b" }];
  assert.equal(trancua(t, "3b"), 3);
  assert.throws(() => trancua(t, "3a"), /chưa có trần/);
  assert.throws(() => trancua([{ buoc: "3a", tran_usd: "1", loi: "x" }], "3a"), /sai khuôn/);
  assert.throws(() => trancua([{ buoc: "3a", tran_usd: 1, loi: " " }], "3a"), /thiếu lời/);
});

test("quyetDinh: vượt trần → 1; ước lô kế vượt → 3; hết tin → 0; còn chỗ → đi tiếp", () => {
  assert.equal(quyetDinh({ usd: 3.1, tinDaXet: 100, lo: 500, tran: 3, conTin: true }).ma, 1);
  assert.match(quyetDinh({ usd: 3.1, tinDaXet: 100, lo: 500, tran: 3, conTin: true }).ly_do, /vượt trần: 3\.1000 > 3/);
  assert.equal(quyetDinh({ usd: 2.9, tinDaXet: 1000, lo: 500, tran: 3, conTin: true }).ma, 3);
  assert.equal(quyetDinh({ usd: 0.1, tinDaXet: 500, lo: 500, tran: 3, conTin: false }).ma, 0);
  assert.equal(quyetDinh({ usd: 0.1, tinDaXet: 500, lo: 500, tran: 3, conTin: true }).dung, false);
});

/** DB giả: trả tin theo con trỏ, ghi lại mọi câu; chi phí đọc từ `chiPhi()` mỗi lần. */
function dbGia({ tin, chiPhi, nem } = {}) {
  const vet = [];
  return {
    vet,
    async moPg() {
      return {
        async query(sql, p) {
          vet.push(sql.trim().split(/\s+/).slice(0, 2).join(" "));
          if (/DISTINCT o\.offer_id/.test(sql)) return { rows: tin.filter((x) => x > p[0]).slice(0, p[1]).map((offer_id) => ({ offer_id })) };
          if (/FROM ai_calls/.test(sql)) return { rows: chiPhi() };
          if (sql === "COMMIT" && nem) throw new Error("nổ");
          return { rows: [] };
        },
        async end() { vet.push("end"); },
      };
    },
  };
}

function boTep(ban) {
  const tep = new Map(Object.entries(ban));
  return { tep, docJson: (t, macDinh) => (tep.has(t) ? structuredClone(tep.get(t)) : macDinh), ghiJson: (t, v) => tep.set(t, structuredClone(v)) };
}

const ENV = { DATABASE_URL: "postgres://oneinvest:oneinvest@localhost:5433/oneinvest", AI_GATEWAY_API_KEY: "KHOA-BI-MAT-pb40-7f3e" };
const KHOA_GIA = ENV.AI_GATEWAY_API_KEY;
const TRAN = [{ buoc: "3b", tran_usd: 3, loi: "Duyệt bước 3b" }, { buoc: "3a", tran_usd: 1, loi: "Duyệt bước 3a" }];

test("chay: rào trước khi chạm gì — thiếu lời, sai DB, thiếu khoá, thiếu trần → 2", async () => {
  const log = [];
  const t = boTep({ [TEP_TRAN]: TRAN });
  const base = { log: (s) => log.push(s), ...t, moPg: async () => { throw new Error("không được mở DB"); } };
  assert.equal(await chay(["chay"], { ...base, env: ENV }), 2);
  assert.equal(await chay(["chay", "--da-co-loi-manh"], { ...base, env: { ...ENV, DATABASE_URL: ENV.DATABASE_URL.replace(/oneinvest$/, "oneinvest_x") } }), 2);
  assert.equal(await chay(["chay", "--da-co-loi-manh"], { ...base, env: { ...ENV, AI_GATEWAY_API_KEY: "" } }), 2);
  assert.equal(await chay(["chay", "--da-co-loi-manh"], { ...base, ...boTep({ [TEP_TRAN]: [TRAN[1]] }), env: ENV }), 2);
  assert.ok(log.length > 0, "có nhật ký để soát");
  assert.ok(!log.join("\n").includes(KHOA_GIA), "khoá không lọt nhật ký");
});

test("chay: theo lô, con trỏ đi tới, dừng trước trần, nối tiếp từ con trỏ", async () => {
  let usd = 0;
  const tin = Array.from({ length: 10 }, (_, i) => `t${String(i).padStart(2, "0")}`);
  const db = dbGia({ tin, chiPhi: () => [{ model: M, goi: 1, tok_vao: usd * 1e7, tok_ra: 0 }] });
  const bay = { dungAnhCongKhai: async (_c, o) => { usd += 1; return { tin: o.offerIds.length, cong_khai: 1, loi_model: 0, day_loi: 0, goi_model: o.offerIds.length }; }, goiModelQuaAgent: async () => ({}) };
  const t = boTep({ [TEP_TRAN]: TRAN });
  const log = [];
  let gio = 0;
  const d = { log: (s) => log.push(s), ...t, env: ENV, moPg: db.moPg, bay, docTrong: () => 20, dich: { day: async () => {} }, bayGio: () => `2026-12-18T00:00:0${gio++}Z` };
  // Mỗi lô 3 tin tốn 1 USD; sau lô 2 đã 2 USD, ước lô kế 1 USD → 3 = trần, chưa vượt → lô 3; sau lô 3 đã 3 USD, ước 1 → dừng 3.
  assert.equal(await chay(["chay", "--da-co-loi-manh", "--lo", "3"], d), 3);
  const luot = t.tep.get(tepLuot("3b"));
  assert.equal(luot.con_tro, "t08");
  assert.equal(luot.lo.length, 3);
  assert.ok(luot.den, "có giờ cuối");
  assert.match(log.at(-1), /dừng trước trần/);
  assert.equal(db.vet.filter((x) => x === "COMMIT").length, 3);
  // Nối tiếp: nâng trần lên 10 USD, lượt mới đi từ t09 (một tin còn lại) rồi hết tin.
  t.tep.set(TEP_TRAN, [...TRAN, { buoc: "3b", tran_usd: 10, loi: "Duyệt nâng trần" }]);
  assert.equal(await chay(["chay", "--da-co-loi-manh", "--lo", "3"], d), 0);
  const luot2 = t.tep.get(tepLuot("3b"));
  assert.equal(luot2.con_tro, "t09");
  assert.equal(luot2.lo.length, 4);
  assert.equal(luot2.run_id, luot.run_id, "cùng một lượt");
});

test("chay: lô lỗi → lùi giao dịch của lô, con trỏ không đi, thoát 1", async () => {
  const db = dbGia({ tin: ["a", "b"], chiPhi: () => [], nem: true });
  const bay = { dungAnhCongKhai: async (_c, o) => ({ tin: o.offerIds.length, cong_khai: 0, loi_model: 0, day_loi: 0, goi_model: 0 }), goiModelQuaAgent: async () => ({}) };
  const t = boTep({ [TEP_TRAN]: TRAN });
  assert.equal(await chay(["chay", "--da-co-loi-manh"], { log: () => {}, ...t, env: ENV, moPg: db.moPg, bay, docTrong: () => 20, dich: {}, bayGio: () => "2026-12-18T00:00:00Z" }), 1);
  assert.ok(db.vet.includes("ROLLBACK"));
  assert.equal(t.tep.get(tepLuot("3b")).con_tro, "");
});

test("chay: hết trần chung giữa lô → giữ phần đã xét, con trỏ không đi, thoát mã của trần (HT87)", async () => {
  const db = dbGia({ tin: ["a", "b", "c", "d"], chiPhi: () => [] });
  let goi = 0;
  const bay = { dungAnhCongKhai: async (_c, o) => { goi++; return { tin: 1, cong_khai: 0, loi_model: 0, day_loi: 0, goi_model: 0, dung: "hết trần chung tiền model", ma_dung: 4 }; }, goiModelQuaAgent: async () => ({}) };
  const t = boTep({ [TEP_TRAN]: TRAN });
  const log = [];
  assert.equal(await chay(["chay", "--da-co-loi-manh", "--lo", "2"], { log: (s) => log.push(s), ...t, env: ENV, moPg: db.moPg, bay, docTrong: () => 20, dich: {}, bayGio: () => "2026-12-18T00:00:00Z" }), 4);
  assert.equal(goi, 1, "không chạy lô kế");
  assert.ok(db.vet.includes("COMMIT"));
  assert.equal(t.tep.get(tepLuot("3b")).con_tro, "");
  assert.match(log.at(-1), /hết trần chung/);
  assert.ok(!log.some((l) => /hết tin/.test(l)));
});

test("chi-phi: so trần đã ký; vượt → 1 «vượt trần»; thiếu lượt, sai DB, 0 lời gọi → 1", async () => {
  const log = [];
  const mo = (dong) => async () => ({ query: async (sql) => ({ rows: /ai_calls/.test(sql) ? dong : [] }), end: async () => {} });
  const tep = (luot) => boTep({ [TEP_TRAN]: TRAN, [tepLuot("3a")]: luot });
  const luot = { db: "oneinvest_suite_act_mau", tu: "2026-12-18T00:00:00Z", den: "2026-12-18T01:00:00Z" };
  const dong = [{ model: M, goi: 200, tok_vao: 104379, tok_ra: 39415 }];
  assert.equal(await chay(["chi-phi", "--buoc", "3a"], { log: (s) => log.push(s), ...tep(luot), moPg: mo(dong) }), 0);
  assert.match(log.at(-1), /200 lời gọi · 0\.03015 USD/);
  assert.equal(await chay(["chi-phi", "--buoc", "3a"], { log: (s) => log.push(s), ...boTep({ [TEP_TRAN]: [{ buoc: "3a", tran_usd: 0.01, loi: "x" }], [tepLuot("3a")]: luot }), moPg: mo(dong) }), 1);
  assert.match(log.at(-1), /^vượt trần: 0\.03015 > 0\.01$/);
  assert.equal(await chay(["chi-phi", "--buoc", "3a"], { log: () => {}, ...boTep({ [TEP_TRAN]: TRAN }), moPg: mo(dong) }), 1);
  assert.equal(await chay(["chi-phi", "--buoc", "3a"], { log: () => {}, ...tep({ ...luot, db: "oneinvest" }), moPg: mo(dong) }), 1);
  assert.equal(await chay(["chi-phi", "--buoc", "3a"], { log: () => {}, ...tep(luot), moPg: mo([]) }), 1);
  assert.equal(await chay(["chi-phi", "--buoc", "3a"], { log: () => {}, ...tep(luot), moPg: mo([{ model: "x", goi: 1, tok_vao: 1, tok_ra: 1 }]) }), 1);
});

test("chi-phi không --buoc: đo mọi bước có tệp lượt; không tệp nào → 1; một bước đỏ là đỏ", async () => {
  const mo = (dong) => async () => ({ query: async (sql) => ({ rows: /ai_calls/.test(sql) ? dong : [] }), end: async () => {} });
  const dong = [{ model: M, goi: 10, tok_vao: 1000, tok_ra: 1000 }];
  const l3a = { db: "oneinvest_suite_act_mau", tu: "2026-12-18T00:00:00Z", den: "2026-12-18T01:00:00Z" };
  const l3b = { db: "oneinvest", tu: "2026-12-18T02:00:00Z", den: "2026-12-18T03:00:00Z" };
  const log = [];
  assert.equal(await chay(["chi-phi"], { log: (s) => log.push(s), ...boTep({ [TEP_TRAN]: TRAN, [tepLuot("3a")]: l3a, [tepLuot("3b")]: l3b }), moPg: mo(dong) }), 0);
  assert.equal(log.filter((s) => /^chi-phi 3[ab]:/.test(s)).length, 2);
  assert.equal(await chay(["chi-phi"], { log: () => {}, ...boTep({ [TEP_TRAN]: TRAN }), moPg: mo(dong) }), 1);
  assert.equal(await chay(["chi-phi"], { log: () => {}, ...boTep({ [TEP_TRAN]: [TRAN[1]], [tepLuot("3a")]: l3a, [tepLuot("3b")]: l3b }), moPg: mo(dong) }), 1);
});

test("to-ghep: chọn theo hạt, ổn định, đủ N; thiếu ảnh → 1; hạt sai khuôn → 2; HTML không chứa gì ngoài khoá mờ", async () => {
  const dong = Array.from({ length: 40 }, (_, i) => ({ media_key: `m${String(i).padStart(21, "0")}`, object_key: `o${String(i).padStart(21, "0")}.webp` }));
  const mo = (rows) => async () => ({ query: async (sql) => ({ rows: /media_public/.test(sql) ? rows : [] }), end: async () => {} });
  const ghi = [];
  const d = (rows) => ({ log: () => {}, moPg: mo(rows), env: {}, thuMuc: "/khong-ghi", mkdir: () => {}, ghiTep: (t, h) => ghi.push([t, h]) });
  assert.equal(await chay(["to-ghep", "--hat", "h1"], d(dong)), 0);
  assert.equal(await chay(["to-ghep", "--hat", "h1"], d([...dong].reverse())), 0);
  assert.equal(ghi[0][1], ghi[1][1], "cùng hạt → cùng tờ, không phụ thuộc thứ tự đọc");
  assert.equal((ghi[0][1].match(/<img /g) ?? []).length, 30);
  assert.equal(await chay(["to-ghep", "--hat", "h1"], d(dong.slice(0, 10))), 1);
  assert.equal(await chay(["to-ghep", "--hat", "h 1"], d(dong)), 2);
});

test("rào ổ: gbTrong đọc df; dưới 8 GB hay không đọc được → dừng trước lô, thoát 4; lô đã xong giữ nguyên", async () => {
  assert.equal(Math.round(gbTrong("Filesystem 1024-blocks Used Available Capacity Mounted\n/dev/vdb1 123530192 96314880 20907528 83% /var/lib/postgresql") * 10) / 10, 19.9);
  assert.equal(gbTrong("rác"), null);
  const tin = ["a", "b", "c", "d"];
  const db = dbGia({ tin, chiPhi: () => [] });
  let goi = 0;
  const bay = { dungAnhCongKhai: async (_c, o) => { goi++; return { tin: o.offerIds.length, cong_khai: 0, loi_model: 0, day_loi: 0, goi_model: 0 }; }, goiModelQuaAgent: async () => ({}) };
  const o = [20, 7.9];
  const t = boTep({ [TEP_TRAN]: TRAN });
  const log = [];
  assert.equal(await chay(["chay", "--da-co-loi-manh", "--lo", "2"], { log: (s) => log.push(s), ...t, env: ENV, moPg: db.moPg, bay, docTrong: () => o.shift(), dich: {}, bayGio: () => "2026-12-18T00:00:00Z" }), 4);
  assert.equal(goi, 1, "chỉ lô đầu chạy");
  assert.match(log.at(-1), /ổ DB còn 7\.9 GB < 8 GB/);
  assert.equal(t.tep.get(tepLuot("3b")).con_tro, "b");
  assert.equal(t.tep.get(tepLuot("3b")).lo[0].o_trong_gb, 20);
  const t2 = boTep({ [TEP_TRAN]: TRAN });
  assert.equal(await chay(["chay", "--da-co-loi-manh"], { log: () => {}, ...t2, env: ENV, moPg: dbGia({ tin, chiPhi: () => [] }).moPg, bay, docTrong: () => { throw new Error("không có docker"); }, dich: {}, bayGio: () => "x" }), 4);
});
