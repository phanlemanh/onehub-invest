// GT6 doi-gia-cung-can AC-2, AC-3: bước gộp đổi giá chạy sau gom hai tầng. Ma trận viết trước, một assert kết quả mỗi ô.
// Bài mẫu đi đúng đường của transform bước 2–3 (docBaiS03 → nhanBaiS03 → suyLoaiBaiS03 → giá/m²), như test GT5: không gán tay trường
// nào bộ gom đọc. Chữ viết ngắn theo dạng bài thật (kho công khai: không chép chữ bài vào test).
import { test } from "node:test";
import { strict as assert } from "node:assert";
import { gomHaiTang, gomDoiGia } from "../lib/gom-tin-hai-tang.mjs";
import { dungTuDien } from "../lib/gom-tin-phan-khu.mjs";
import { gatSo, docBaiS03, nhanBaiS03, suyLoaiBaiS03, lyDoGiaPhiLy } from "../transform-zalo.mjs";
import { banSaoMoDun } from "../tests/fixtures/ban-sao-mo-dun.mjs";

const TD = dungTuDien([
  { du_an: "16", name: "The Origami", aliases: [], bi_danh: ["ori"] },
  { du_an: "16", name: "The Rainbow", aliases: [], bi_danh: ["rb"] },
]);
let n = 0;
const ngayIso = (ngay) => new Date(Date.UTC(2026, 10, ngay, 8)).toISOString();

function docThat(text) {
  const { chu, pr } = docBaiS03(text);
  const nhan = nhanBaiS03(chu);
  if (nhan) throw new Error(`bài mẫu không tới bước gom (nhãn dạng bài «${nhan}»): ${text}`);
  suyLoaiBaiS03(pr, chu, {});
  if (!pr.kind) throw new Error(`bài mẫu không tới bước gom (không ra loại tin): ${text}`);
  if (lyDoGiaPhiLy(pr)) throw new Error(`bài mẫu không tới bước gom (giá phi lý): ${text}`);
  if (!pr.pricePerm2Vnd && pr.priceVnd && pr.areaM2) pr.pricePerm2Vnd = Math.round(pr.priceVnd / pr.areaM2);
  if (pr.priceVnd == null && pr.pricePerm2Vnd == null) throw new Error(`bài mẫu không tới bước gom (không có giá): ${text}`);
  return pr;
}
function bai(text, { sender = "u1", ngay = 1 } = {}) {
  return { ...docThat(text), post: { post_id: `p${String(++n).padStart(4, "0")}`, posted_at: ngayIso(ngay), sender_id: sender, text } };
}
const OPTS = { tuDien: TD, gatSo };
const gt5 = (ds) => gomHaiTang(ds, OPTS);
const gt6 = (ds) => gomDoiGia(gomHaiTang(ds, OPTS), OPTS);
/** Bài một giá A, bài hai giá B (ngày sau); `mau` có chỗ «{gia}». */
const cap = (mauA, mauB = mauA, oB = {}) => [bai(mauA.replace("{gia}", "3,2 tỷ")), bai(mauB.replace("{gia}", "3,0 tỷ"), { ngay: 5, ...oB })];

// ---- AC-2 năm ô chỉ khác giá theo lớp mã ----
const O_LOP = [
  ["toa-can", "Bán căn Origami S1.0612 2pn 69m2 giá {gia}", 1],
  ["toa-so-dai", "Bán căn Origami S1206 2pn 69m2 giá {gia}", 1],
  ["toa-hoac-ma-tin", "Bán căn Origami mã VH1234 2pn 69m2 giá {gia}", 1],
  ["toa", "Bán căn Origami toà S10 2pn 69m2 giá {gia}", 2],
  ["không mã", "Bán căn Origami 2pn 69m2 giá {gia}", 2],
];
for (const [o, mau, mong] of O_LOP) {
  test(`GT6-AC-2 chỉ khác giá, mã ${o} → ${mong} tin`, () => {
    const ds = cap(mau);
    assert.equal(gt5(ds).length, 2, `ô ${o}: GT5 phải ra hai tin (giá trong khoá) — bài mẫu không đúng ô`);
    assert.equal(gt6(ds).length, mong, `GT6-AC-2 ô ${o}: mong ${mong} tin`);
  });
}

// ---- AC-2 sáu ô khác giá cộng một trường có ở cả hai bên → 2 tin ----
const BASE = "Bán căn Origami S1.0612 2pn 69m2 giá {gia}";
const O_THEM = [
  ["loại", BASE, "Cho thuê căn Origami S1.0612 2pn 69m2 giá 15tr", {}],
  ["số phòng", BASE, "Bán căn Origami S1.0612 3pn 69m2 giá {gia}", {}],
  ["diện tích", BASE, "Bán căn Origami S1.0612 2pn 75m2 giá {gia}", {}],
  ["phân khu", BASE, "Bán căn Rainbow S1.0612 2pn 69m2 giá {gia}", {}],
  ["tập mã", BASE, "Bán căn Origami S1.0712 2pn 69m2 giá {gia}", {}],
  ["người", BASE, BASE, { sender: "u9" }],
];
for (const [o, a, b, oB] of O_THEM) {
  test(`GT6-AC-2 khác giá cộng khác ${o} → 2 tin`, () => assert.equal(gt6(cap(a, b, oB)).length, 2, `GT6-AC-2 ô khác ${o}: mong 2 tin`));
}

// ---- AC-2 ba ô thiếu một trường ở một bên (Hỏi-5: bằng nhau hoặc thiếu một bên) → 1 tin ----
const O_THIEU = [
  ["phân khu", "Bán căn S1.0612 2pn 69m2 giá {gia}"],
  ["số phòng", "Bán căn Origami S1.0612 69m2 giá {gia}"],
  ["diện tích", "Bán căn Origami S1.0612 2pn giá {gia}"],
];
for (const [o, b] of O_THIEU) {
  test(`GT6-AC-2 khác giá, thiếu ${o} một bên → 1 tin`, () => {
    const ds = cap(BASE, b);
    assert.equal(gt5(ds).length, 2, `ô thiếu ${o}: GT5 phải ra hai tin`);
    assert.equal(gt6(ds).length, 1, `GT6-AC-2 ô thiếu ${o}: mong 1 tin`);
  });
}

// ---- AC-3 trục cộng diện tích (Hỏi-2: chỉ cùng tầng ra một tin) ----
const TRUC = (tang) => `Bán căn Origami trục S1xx06${tang ? ` tầng ${tang}` : ""} 2pn 69m2 giá {gia}`;
test("GT6-AC-3 bài mẫu trục đọc ra tầng", () => assert.equal(bai(TRUC(12).replace("{gia}", "3 tỷ")).floor != null, true, "bộ đọc phải ra tầng"));
test("GT6-AC-3 cùng tầng → 1 tin", () => assert.equal(gt6(cap(TRUC(12))).length, 1, "GT6-AC-3 cùng tầng: mong 1 tin"));
test("GT6-AC-3 khác tầng → 2 tin", () => assert.equal(gt6(cap(TRUC(12), TRUC(15))).length, 2, "GT6-AC-3 khác tầng: mong 2 tin"));
test("GT6-AC-3 thiếu tầng → 2 tin", () => assert.equal(gt6(cap(TRUC(null))).length, 2, "GT6-AC-3 thiếu tầng: mong 2 tin"));
test("GT6-AC-3 thiếu tầng một bên → 2 tin", () => assert.equal(gt6(cap(TRUC(12), TRUC(null))).length, 2, "GT6-AC-3 thiếu tầng một bên: mong 2 tin"));
// Báo cáo vòng 4 (AC-3, mức vừa): khoá tầng hai của GT5 không có tầng, nên một tin GT5 cùng giá có thể gồm bài tầng 12 và bài không ghi
// tầng; bài thiếu tầng có thể là căn khác cùng trục. Trục chỉ gộp khi MỌI bài của tin ghi tầng, như mã dạng tên toà.
test("GT6-AC-3 trục, một bài trong tin thiếu tầng → không gộp", () => {
  const tin = (gia, ...tang) => ({ banChu: 1, doiGia: false, items: tang.map((x, i) => bai(TRUC(x).replace("{gia}", gia), { ngay: i + 1 })) });
  assert.equal(gomDoiGia([tin("3,0 tỷ", 12, 12), tin("2,9 tỷ", 12)], OPTS).length, 1, "đối chứng: mọi bài ghi tầng 12 thì gộp");
  assert.equal(gomDoiGia([tin("3,0 tỷ", 12, null), tin("2,9 tỷ", 12)], OPTS).length, 2, "GT6-AC-3 trục, một bài thiếu tầng: mong 2 tin");
});

// ---- AC-2 mã dạng tên toà: chỉ gộp khi MỌI bài ghi cùng tầng (tên toà không phải mã căn, CONTEXT.md «Tòa») ----
const TEN_TOA = (ma, tang) => `Bán căn Origami ${ma}${tang ? ` tầng ${tang}` : ""} 2pn 69m2 giá {gia}`;
for (const ma of ["S1.06", "R1.01", "S106"]) {
  const O_TANG = [["cùng tầng", 12, 12, 1], ["khác tầng", 12, 15, 2], ["thiếu tầng một bên", 12, null, 2], ["thiếu tầng hai bên", null, null, 2]];
  for (const [o, t1, t2, mong] of O_TANG) {
    test(`GT6-AC-2 mã dạng tên toà ${ma}, ${o} → ${mong} tin`, () => {
      const ds = cap(TEN_TOA(ma, t1), TEN_TOA(ma, t2));
      assert.equal(gt5(ds).length, 2, `ô ${ma} ${o}: GT5 phải ra hai tin`);
      assert.equal(gt6(ds).length, mong, `GT6-AC-2 ô ${ma} ${o}: mong ${mong} tin`);
    });
  }
}
test("GT6-AC-2 tên toà, một bài trong tin thiếu tầng → không gộp", () => {
  const tin = (gia, ...tang) => ({ banChu: 1, doiGia: false, items: tang.map((x, i) => bai(TEN_TOA("S1.06", x).replace("{gia}", gia), { ngay: i + 1 })) });
  assert.equal(gomDoiGia([tin("3,2 tỷ", 12, 12), tin("3,0 tỷ", 12)], OPTS).length, 1, "đối chứng: mọi bài ghi tầng 12 thì gộp");
  assert.equal(gomDoiGia([tin("3,2 tỷ", 12, null), tin("3,0 tỷ", 12)], OPTS).length, 2, "một bài thiếu tầng: mong 2 tin");
});
test("GT6-AC-2 tên toà kèm mã tin môi giới, không tầng → 1 tin (mã tin đủ nhận căn)", () =>
  assert.equal(gt6(cap("Bán căn Origami S1.06 mã VH12345 2pn 69m2 giá {gia}")).length, 1));

// ---- Review Focus ----
// Tin vắng diện tích đứng đầu cụm: không lấp trường thì cụm giữ «vắng», nhận cả 69 lẫn 75 (bắc cầu).
test("GT6 RF-1 ba tin dt vắng, 69, 75 cùng mã → 2 tin (không bắc cầu)", () => {
  const ds = [bai("Bán căn Origami S1.0612 2pn giá 3,2 tỷ"), bai(BASE.replace("{gia}", "3,1 tỷ"), { ngay: 3 }),
    bai("Bán căn Origami S1.0612 2pn 75m2 giá 3,0 tỷ", { ngay: 5 })];
  assert.equal(gt5(ds).length, 3, "RF-1: GT5 phải ra ba tin");
  assert.equal(gt6(ds).length, 2, "GT6 RF-1: mong 2 tin");
});
test("GT6 RF-5 «s1.0612» và «S1.0612» khác giá → 1 tin", () =>
  assert.equal(gt6(cap("Bán căn Origami s1.0612 2pn 69m2 giá {gia}", BASE)).length, 1, "GT6 RF-5: mong 1 tin"));
test("GT6 tin gộp: bài sắp theo ngày, doiGia true, banChu cộng dồn", () => {
  const [t] = gt6(cap(BASE));
  assert.deepEqual([t.doiGia, t.banChu, t.items.map((x) => x.priceVnd)], [true, 2, [3.2e9, 3.0e9]]);
});
test("GT6 tin không mã đầy đủ giữ nguyên object GT5", () => {
  const tin = gt5(cap(O_LOP[3][1]));
  const ra = gomDoiGia(tin, OPTS);
  assert.ok(ra.every((t) => tin.includes(t) && t.doiGia === false), "tin không đổi phải là chính object GT5");
});

// ---- Trước khi bật (AC-4): bài chỉ ghi giá/m² mang giá khác thì không được nuốt vào tin rồi mất giá ----
const M2 = "Bán căn Origami S1.0612 2pn 69m2 giá {gia}";
const boGia = (...bo) => bo.map(([gia, ngay]) => bai(M2.replace("{gia}", gia), { ngay }));
const dang = (tin) => tin.map((t) => t.items.map((it) => it.post.posted_at.slice(8, 10)).join("+")).sort();
const O_M2 = [
  ["bài mới nhất chỉ ghi giá/m² thấp hơn hẳn → đứng riêng", [["3,2 tỷ", 1], ["40tr/m2", 5]], ["01", "05"]],
  ["bài chỉ ghi giá/m² khớp giá đang rao (làm tròn) → vẫn gộp", [["3,2 tỷ", 1], ["46tr/m2", 5]], ["01+05"]],
  ["khớp giá lúc ấy dù sau đó giá đổi → vẫn gộp", [["3,2 tỷ", 1], ["46tr/m2", 3], ["3,0 tỷ", 5]], ["01+03+05"]],
  ["bài giá/m² lệch ở giữa đứng riêng, hai bài giá đồng vẫn gộp", [["3,2 tỷ", 1], ["40tr/m2", 3], ["3,0 tỷ", 5]], ["01+05", "03"]],
  ["bài đầu chỉ ghi giá/m² lệch giá bài sau → đứng riêng", [["40tr/m2", 1], ["3,2 tỷ", 5]], ["01", "05"]],
  ["giá/m² cao hơn hẳn → đứng riêng", [["3,2 tỷ", 1], ["52tr/m2", 5]], ["01", "05"]],
  ["khớp giá mới sau một lần đổi giá → gộp cả ba", [["3,2 tỷ", 1], ["3,0 tỷ", 5], ["43,5tr/m2", 7]], ["01+05+07"]],
  ["chỉ khớp giá cũ sau một lần đổi giá → đứng riêng", [["3,2 tỷ", 1], ["3,0 tỷ", 5], ["46,4tr/m2", 7]], ["01+05", "07"]],
];
const oM2 = (gom, [o, bo, mong]) => assert.deepEqual(dang(gom(gt5(boGia(...bo)), OPTS)), mong, `ô «${o}»`);
for (const O of O_M2) test(`GT6-AC-4 ${O[0]}`, () => oM2(gomDoiGia, O));
const oThieuDt = (gom) => {
  const ds = [bai("Bán căn Origami S1.0612 2pn giá 3,2 tỷ"), bai("Bán căn Origami S1.0612 2pn giá 46tr/m2", { ngay: 5 })];
  assert.equal(gom(gt5(ds), OPTS).length, 2, "ô «không có diện tích»: mong 2 tin");
};
test("GT6-AC-4 bài chỉ ghi giá/m², cả tin không có diện tích: không so được giá → đứng riêng", () => oThieuDt(gomDoiGia));
const oDtCuaTin = (gom) => {
  const ds = [bai("Bán căn Origami S1.0612 2pn 69m2 giá 3,2 tỷ"), bai("Bán căn Origami S1.0612 2pn giá 46tr/m2", { ngay: 5 })];
  assert.deepEqual([ds[1].areaM2 ?? null, gom(gt5(ds), OPTS).length], [null, 1], "ô «bài giá/m² không ghi diện tích»: mong 1 tin");
};
test("GT17-AC-5 bài chỉ ghi giá/m² mà không ghi diện tích: so bằng diện tích của tin → vẫn gộp", () => oDtCuaTin(gomDoiGia));
// Không bài nào ghi giá đồng thì không có gì để so: hai giá/m² khác nhau vẫn là một tin đổi giá.
const oKhongGiaDong = (gom) => {
  const ds = boGia(["46tr/m2", 1], ["40tr/m2", 5]);
  assert.deepEqual(ds.map((x) => x.priceVnd ?? null), [null, null], "bài mẫu phải không có giá đồng");
  assert.equal(gt5(ds).length, 2, "GT5 phải ra hai tin");
  assert.deepEqual(dang(gom(gt5(ds), OPTS)), ["01+05"], "ô «cụm không có giá đồng»: mong 1 tin");
};
test("GT17-AC-5 cụm không bài nào ghi giá đồng → không loại tin nào", () => oKhongGiaDong(gomDoiGia));

const LIB = new URL("../lib/gom-tin-hai-tang.mjs", import.meta.url);
/** Tên các ô đỏ khi chạy bộ ô AC-5 bằng `gom`. */
const oDo = (gom) => [...O_M2.map((O) => [O[0], () => oM2(gom, O)]), ["không có diện tích", () => oThieuDt(gom)], ["bài giá/m² không ghi diện tích", () => oDtCuaTin(gom)], ["cụm không có giá đồng", () => oKhongGiaDong(gom)]]
  .filter(([, chay]) => { try { chay(); return false; } catch { return true; } }).map(([o]) => o);
test("GT17-AC-5 đối chứng: mã đang chấm không ô nào đỏ", () => assert.deepEqual(oDo(gomDoiGia), []));
test("GT17-AC-5 chiều đỏ: bỏ bước loại tin lệch giá thì đỏ đúng các ô đứng riêng", async () => {
  const m = await banSaoMoDun(LIB, "const lech = tinGiaM2Lech(c.tin, c.f.dt);", "const lech = new Set();");
  assert.deepEqual(oDo(m.gomDoiGia), [...O_M2.filter(([, , mong]) => mong.length > 1).map(([o]) => o), "không có diện tích"]);
});
for (const [ten, cu, moi, mong] of [
  ["chỉ bắt lệch xuống", "Math.abs(it.pricePerm2Vnd * m2 - gia)", "(gia - it.pricePerm2Vnd * m2)", [O_M2[5][0], O_M2[7][0]]],
  ["luôn so với bài giá đồng đầu tiên", "(coGia.filter((x) => sapBai(x, it) < 0).at(-1) ?? coGia[0]).priceVnd", "coGia[0].priceVnd", [O_M2[6][0], O_M2[7][0]]],
  ["chỉ dùng diện tích bài tự ghi", "it.areaM2 ?? dt", "it.areaM2", ["bài giá/m² không ghi diện tích"]],
]) test(`GT17-AC-5 chiều đỏ: ${ten} thì đỏ đúng ô của nó`, async () => assert.deepEqual(oDo((await banSaoMoDun(LIB, cu, moi)).gomDoiGia), mong));
test("GT17-AC-5 chiều đỏ: bỏ chỗ chặn cụm không có giá đồng thì đỏ đúng ô ấy", async () => {
  const m = await banSaoMoDun(LIB, "!coGia.length ? [] : ", "");
  assert.deepEqual(oDo(m.gomDoiGia), ["cụm không có giá đồng"]);
});
