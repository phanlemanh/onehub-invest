// AC-2 (E3): luật kết luận của lệnh đo HT94, trên các bản gom dựng sẵn. Mỗi ca đỏ đòi đúng mã thoát và đúng tên lượt.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { boMaDung, noiDung, choPhepCham, ketLuanPhatTrien, ketLuanSanXuat, NOI, soChu } from "./luat-do.mjs";
import { LUOT as LUOT_THAT } from "./luot.mjs";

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
  la(sx({ sau: bo({ a: { mo: false } }) }), 3, "không mở được a");
  assert.deepEqual([choPhepCham(100), choPhepCham(900)], [50, 90]);
});

test("bỏ mã lần dựng: chỉ bỏ băm, giữ chữ", () => {
  assert.equal(boMaDung('<script src="/_next/static/chunks/0a1.js"></script>'), boMaDung('<script src="/_next/static/chunks/9f_z.js"></script>'));
  assert.equal(boMaDung('{"b":"Ab-1"}'), boMaDung('{"b":"Zz_9"}'));
  assert.notEqual(boMaDung("<p>giá 5 tỷ</p>"), boMaDung("<p>giá 6 tỷ</p>"));
});

test("nội dung sản xuất: bỏ thứ tự mảnh, mã yêu cầu, giờ lúc đo; bắt một giá trị đổi hay thêm", () => {
  const TU = Date.parse("2026-12-24T09:00:00Z");
  const g = (flight, html = "<body><p>Giá 5 tỷ</p></body>") => ({ html, dap: [`<script>self.__next_f.push([1,${JSON.stringify(flight.slice(0, 9))}])</script><script>self.__next_f.push([1,${JSON.stringify(flight.slice(9))}])</script>`] });
  const A = '1:I[362160,["/_next/static/chunks/a.js"],"Khung"]\n2:{"ten":"Lan","gia":5,"moc":"2026-12-24T09:10:00.000Z","truoc":"2026-12-01T00:00:00Z"}\n';
  const B = 'a:{"ten":"Lan","gia":5,"moc":"2026-12-24T09:11:07.000Z","truoc":"2026-12-01T00:00:00Z"}\nb:I[27201,["/_next/static/chunks/z.js"],"Khung"]\n';
  const goc = noiDung(g(A), TU);
  assert.ok(goc.includes("Lan") && goc.includes("gia=5"));
  assert.deepEqual(noiDung(g(B), TU), goc);
  for (const [tu, den] of [['"gia":5', '"gia":6'], ["Lan", "Lam"], ["2026-12-01", "2026-12-02"], ['"gia":5', '"gia":5,"them":"zz"']]) assert.notDeepEqual(noiDung(g(B.replace(tu, den)), TU), goc, `${tu} → ${den}`);
  assert.notDeepEqual(noiDung(g(A, "<body><p>Giá 6 tỷ</p></body>"), TU), goc);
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

test("mười chín lượt mở phủ đúng danh sách trang của ca HT94-AC-3", () => {
  const { trang } = JSON.parse(readFileSync(new URL("../../../app/tests/giau-ten-tho-dev.trang.json", import.meta.url), "utf8"));
  assert.equal(LUOT_THAT.length, 19);
  assert.equal(new Set(LUOT_THAT.map((l) => l.ten)).size, 19);
  assert.deepEqual([...new Set(LUOT_THAT.map((l) => l.tep))].sort(), trang.map((t) => t.tep).sort());
});

test("lượt có bấm: lọt ở phần mở trang không tính, dấu có sẵn trước cú bấm không tính", () => {
  const luot = [{ ten: "a", dau: "dấu a" }, { ten: "b", dau: "dấu b", bam: "nút" }];
  const phan = (khung) => ({ html: "", dap: [], tinh: [], console: [], khung });
  const bam = (them = {}) => gom("b", { manTruocBam: "đầu", manSauBam: "dấu b", khung: ["x Zorvane"], sauBam: phan(["y Zorvane"]), ...them });
  const sach = () => ({ a: gom("a"), b: bam({ khung: ["{}"], sauBam: phan(["{}"]) }) });
  const chay = (b, o = {}) => ketLuanPhatTrien({ luot, truoc: { a: gom("a", LOT.a), b }, sau: sach(), chan: 1, ...o });
  la(chay(bam()), 0, "trước vòng 2/2 lượt lọt");
  la(chay(bam({ sauBam: phan(["{}"]) })), 3, "RỖNG", "b", "không lọt mà không khai lý do");
  la(chay(bam({ sauBam: phan([]) })), 3, "không nhận khung WebSocket");
  la(chay(bam({ manTruocBam: "đầu dấu b" })), 3, "dấu riêng không hiện trên màn");
  const lenh = [luot[0], { ...luot[1], dauDap: "dấu đáp" }], dap = { sauBam: { ...phan(["y Zorvane"]), dap: ["dấu đáp"] } };
  la(chay(bam(), { luot: lenh }), 3, "dấu riêng không hiện trên màn");
  la(chay(bam(dap), { luot: lenh, sau: { a: gom("a"), b: bam({ khung: ["{}"], sauBam: { ...phan(["{}"]), dap: ["dấu đáp"] } }) } }), 0, "ĐẠT");
  // Mã sau vòng thì tính cả phần mở trang.
  la(chay(bam(), { sau: { ...sach(), b: bam({ sauBam: phan(["{}"]) }) } }), 1, "TRƯỢT ở b");
});
