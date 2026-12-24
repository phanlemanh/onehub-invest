// AC-2 (E3): luật kết luận của lệnh đo HT94, trên các bản gom dựng sẵn. Mỗi ca đỏ đòi đúng mã thoát và đúng tên lượt.
import assert from "node:assert/strict";
import { test } from "node:test";
import { boMaDung, choPhepCham, ketLuanPhatTrien, ketLuanSanXuat, NOI, soChu } from "./luat-do.mjs";

const LUOT = [{ ten: "a", dau: "dấu a" }, { ten: "b", dau: "dấu b" }, { ten: "c", dau: "dấu c", mien: "trang không có ô tên" }];
const gom = (ten, them = {}) => ({ mo: true, man: `đầu\ndấu ${ten}\ncuối`, html: "<p>", dap: ["{}"], tinh: ["let x"], khung: ["{}"], console: [], loi: [], ms: [100, 110, 120], ...them });
const bo = (sua = {}) => Object.fromEntries(LUOT.map((l) => [l.ten, gom(l.ten, sua[l.ten])]));
const LOT = { a: { khung: ["x Zorvane y"] }, b: { khung: ["QUIXOBEL"] } };
const pt = (o = {}) => ketLuanPhatTrien({ luot: LUOT, truoc: bo(LOT), sau: bo(), chan: 1, ...o });
const la = (r, ma, ...chu) => { assert.equal(r.ma, ma, r.cuoi); for (const c of chu) assert.ok([...r.dong, r.cuoi].join("\n").includes(c), `thiếu «${c}» trong ${r.cuoi}`); };

test("phát triển: trước vòng lọt đủ, sau vòng sạch → đạt", () => la(pt(), 0, "ĐẠT — sau vòng 0/3 lượt lọt, trước vòng 2/3 lượt lọt, 1 lượt khai không lọt được, chỗ chặn chạy 1 lần"));

test("phát triển: tên giả ở từng nơi nhận → 1, nêu lượt và nơi", () => {
  const vao = { HTML: { html: "plimtara" }, "lời đáp": { dap: ["{}", "a_Plimtara"] }, "gói mã": { tinh: ["zorvane.vn"] }, "khung WebSocket": { khung: ["quixobel"] }, console: { console: ["Zorvane"] } };
  assert.deepEqual(Object.keys(vao), Object.keys(NOI));
  for (const [noi, sua] of Object.entries(vao)) la(pt({ sau: bo({ b: sua }) }), 1, "TRƯỢT ở b", `LỌT ở ${noi}`);
});

test("phát triển: phép đo rỗng → 3, nêu lượt", () => {
  la(pt({ truoc: bo({ a: LOT.a }) }), 3, "RỖNG ở b", "không khai lý do");
  la(pt({ truoc: bo({ ...LOT, c: { khung: ["zorvane"] } }) }), 3, "RỖNG ở c", "lại lọt");
  la(pt({ sau: bo({ a: { khung: [] } }) }), 3, "RỖNG ở a", "không nhận khung");
  la(pt({ sau: bo({ b: { man: "trang trống" } }) }), 3, "RỖNG ở b", "dấu riêng không hiện");
  const nhieu = ["a", "b", "c", "d"].map((ten) => ({ ten, dau: "dấu", mien: "x" }));
  const g = Object.fromEntries(nhieu.map((l) => [l.ten, gom(l.ten)]));
  la(ketLuanPhatTrien({ luot: nhieu, truoc: g, sau: g, chan: 1 }), 3, "khai 4 lượt không lọt được, tối đa 3");
});

test("phát triển: một lượt không mở được, hay vắng bản gom → 2; chỗ chặn không chạy → 1", () => {
  la(pt({ sau: bo({ a: { mo: false } }) }), 2, "không mở được a");
  const thieu = bo(LOT); delete thieu.b;
  la(pt({ truoc: thieu }), 2, "không mở được b");
  la(pt({ chan: 0 }), 1, "chỗ chặn chạy 0 lần");
});

test("sản xuất: giống, sạch, không chậm → đạt; mỗi điều hỏng → đỏ nêu lượt", () => {
  const sx = (o = {}) => ketLuanSanXuat({ luot: LUOT, truoc: bo(), sau: bo(), chan: 0, ...o });
  la(sx(), 0, "bản sản xuất 0/3 lượt lọt, 3/3 lượt hiện dấu riêng, chỗ chặn chạy 0 lần, 3/3 lượt giống bản trước vòng");
  la(sx({ sau: bo({ a: { html: "zorvane" } }) }), 1, "TRƯỢT ở a");
  la(sx({ sau: bo({ b: { html: "<b>" } }) }), 1, "TRƯỢT ở b", "KHÁC");
  la(sx({ sau: bo({ c: { ms: [170, 171, 172] } }) }), 1, "TRƯỢT ở c", "CHẬM");
  la(sx({ sau: bo({ c: { ms: [150, 151, 152] } }) }), 0);
  la(sx({ chan: 1 }), 1, "chỗ chặn");
  la(sx({ sau: bo({ a: { man: "" } }) }), 3, "RỖNG ở a");
  la(sx({ sau: bo({ a: { mo: false } }) }), 2, "không mở được a");
  assert.deepEqual([choPhepCham(100), choPhepCham(900)], [50, 90]);
});

test("bỏ mã lần dựng: chỉ bỏ băm, giữ chữ", () => {
  assert.equal(boMaDung('<script src="/_next/static/chunks/0a1.js"></script>'), boMaDung('<script src="/_next/static/chunks/9f_z.js"></script>'));
  assert.equal(boMaDung('{"b":"Ab-1"}'), boMaDung('{"b":"Zz_9"}'));
  assert.notEqual(boMaDung("<p>giá 5 tỷ</p>"), boMaDung("<p>giá 6 tỷ</p>"));
});

test("so chữ: bỏ qua giờ chạy, bắt một chữ khác, bắt lỗi console mới, bắt quá 5 chỗ giờ", () => {
  const so = (sau) => soChu({ luot: LUOT, truoc: bo({ a: { man: "Cập nhật 3 phút trước\nGiá 5 tỷ" } }), sau: bo(sau) });
  la(so({ a: { man: "Cập nhật 4 phút trước\nGiá 5 tỷ" } }), 0, "ĐẠT 3/3 lượt giống chữ, 0 lỗi console mới");
  la(so({ a: { man: "Cập nhật 3 phút trước\nGiá 6 tỷ" } }), 1, "a: dòng 2 khác chữ");
  la(so({ a: { man: "Cập nhật 3 phút trước" } }), 1, "a: số dòng");
  la(so({ a: { man: "Cập nhật 3 phút trước\nGiá 5 tỷ" }, b: { loi: ["x"] } }), 1, "b: 1 lỗi console mới");
  la(so({ a: { man: "" } }), 1, "a: số dòng");
  const gio = (n) => bo({ a: { man: Array.from({ length: 6 }, () => `${n} giờ`).join("\n") } });
  la(soChu({ luot: LUOT, truoc: gio(1), sau: gio(2) }), 1, "6 chỗ khác theo đồng hồ");
  la(soChu({ luot: LUOT, truoc: bo({ a: { man: "" } }), sau: bo({ a: { man: "" } }) }), 1, "bản gom rỗng");
});
