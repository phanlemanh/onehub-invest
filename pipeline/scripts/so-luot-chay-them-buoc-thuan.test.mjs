// so-luot-chay-them-buoc-thuan.test.mjs — BT35 them-buoc-cuoi-khong-hong-luot-cu, phần không cần DB: khai thêm bước ở cuối chuỗi thì lượt trọn
// chuỗi cũ kết khi lượt sau mở hoặc khi quá 100 phút. Luật: docs/superpowers/specs/2026-12-27-them-buoc-cuoi-khong-hong-luot-cu-design.md §3.
import assert from "node:assert/strict";
import { test } from "node:test";

import { CHO_BUOC_MOI_MS, choBuocMoi, ganLuot, hetDay, quaCho } from "../so-luot-chay/gom.mjs";
import { MUC } from "../so-luot-chay/job-theo-lich.mjs";

const PHUT = 60_000;
const [N, X] = ["buoc-moi", "buoc-la"];
const T0 = Date.UTC(2026, 11, 27, 3, 0, 0);
const CU = ["a", "b", "c"];
const MOI = { steps: [...CU, N], oldSteps: CU };
const NGAN = { ...MOI, shortForms: [["b", "c", N]] };
const CS = MUC.find((m) => m.schedule === "cloud-sync");
const BON = CS.shortForms[1];

/** Một dãy bước, mỗi bước một giây, bước đầu bắt đầu ở phút `tu`. `dai`: bước cuối kéo dài chừng ấy phút. */
const luot = (tu, buoc, { gio = true, dai = 0, ma = 0, boQua } = {}) => buoc.map((step, i) => {
  const cuoi = i === buoc.length - 1;
  return {
    step, exitCode: cuoi ? ma : 0, offset: tu * 1000 + i, ...(cuoi && boQua ? { boQua: [boQua] } : {}),
    startedAt: gio ? new Date(T0 + tu * PHUT + i * 1000) : null, endedAt: gio ? new Date(T0 + tu * PHUT + (i + 1) * 1000 + (cuoi ? dai * PHUT : 0)) : null,
  };
});
const gom = (moi, khai, them = {}) => ganLuot(moi, { cuoi: null, daCo: new Set(), ...khai, ...them });
/** Mỗi lượt: [các bước, đã kết chưa]. */
const cac = (dong) => [...Map.groupBy(dong, (r) => r.runKey).values()].map((ds) => [ds.map((r) => r.step).join(" "), ds.at(-1).endsRun]);

test("BT35-AC-1 lượt trọn chuỗi cũ kết ngay khi lượt sau mở, dù lượt sau đã chạy tới bước mới; dạng ngắn cũng vậy", () => {
  for (const [khai, day] of [[MOI, CU], [NGAN, CU], [NGAN, ["b", "c"]]]) {
    for (const sau of [[day[0]], [...day, N]]) {
      const kq = cac(gom([...luot(0, day), ...luot(15, sau)], khai));
      assert.deepEqual(kq, [[day.join(" "), true], [sau.join(" "), sau.includes(N)]], "BT35 lượt trọn chuỗi cũ thành dở");
    }
  }
  assert.deepEqual(cac(gom([...luot(0, CU), ...luot(15, CU), ...luot(30, CU)], MOI)).map((l) => l[1]), [true, true, false]);
});

test("BT35-AC-2 lượt mới nhất chờ đúng 100 phút kể từ bước cuối; dòng không ghi giờ thì chờ lượt sau", () => {
  assert.equal(CHO_BUOC_MOI_MS, 100 * PHUT);
  const het = +luot(0, CU).at(-1).endedAt;
  for (const [cach, mong] of [[0, false], [100 * PHUT - 1, false], [100 * PHUT, true], [101 * PHUT, true]]) {
    assert.equal(cac(gom(luot(0, CU), MOI, { luc: het + cach }))[0][1], mong, `cách ${cach / PHUT} phút`);
    assert.equal(quaCho(new Date(het), het + cach), mong);
  }
  assert.equal(quaCho(null, het), false);
  const cu = luot(0, CU, { gio: false });
  assert.deepEqual(cac(gom(cu, MOI, { luc: het + 900 * PHUT })), [["a b c", false]]);
  assert.deepEqual(cac(gom([...cu, ...luot(9, ["a"], { gio: false })], MOI))[0], ["a b c", true]);
  assert.deepEqual(cac(gom(luot(0, CU.slice(0, 2)), MOI, { luc: het + 900 * PHUT })), [["a b", false]], "lượt dở không kết vì quá giờ");
});

test("BT35-AC-2 lượt đã nằm trong sổ: lượt sau mở hay quá mức chờ thì ô cuoi.ket được bật; bước mới tới tiếp thì không", () => {
  const cho = luot(0, CU);
  const chay = (moi, cach) => {
    const cuoi = { runKey: "cu", stepNo: 3, endedAt: cho.at(-1).endedAt, steps: CU, ket: false };
    ganLuot(moi, { cuoi, daCo: new Set(["cu"]), ...MOI, luc: new Date(+cuoi.endedAt + cach * PHUT) });
    return cuoi.ket;
  };
  assert.deepEqual([chay([], 99), chay([], 100), chay(luot(15, ["a"]), 15), chay(luot(1, [N]), 200), chay(luot(20, [X]), 30)], [false, true, true, false, false]);
});

test("BT35-AC-5 ô đã ghi là kết thì khai báo đổi không tắt nó, trừ dạng cần dòng dấu", () => {
  const dang = { ...NGAN, conChuoiCu: true };
  for (const day of [CU, ["b", "c"]]) assert.deepEqual([hetDay({ day, daKet: true }, dang, false), hetDay({ day }, dang, false)], [true, false], "BT35 xong rồi rút lại");
  assert.equal(hetDay({ day: CU, daKet: true }, { ...dang, conChuoiCu: false }, false), false);
  assert.equal(hetDay({ day: BON, daKet: true }, { steps: CS.steps, shortForms: CS.shortForms }, false), false);
});

test("BT35-AC-2 bước mới tới muộn vẫn vào đúng lượt đã cho kết; bước chưa khai thì nạp gộp và nạp từng nhịp gán như nhau", () => {
  const cho = luot(0, CU);
  const cuoi = { runKey: "cu", stepNo: 3, endedAt: cho.at(-1).endedAt, steps: CU, ket: true };
  const tiep = (dong) => ganLuot(dong, { cuoi, daCo: new Set(["cu"]), ...MOI }).map((r) => r.runKey === "cu");
  const dai = [{ ...luot(0, [N], { dai: 130 })[0], startedAt: cho.at(-1).endedAt }];
  assert.deepEqual(tiep(dai), [true], "BT35 bước mới tách thành lượt riêng");
  assert.equal(cac(gom([...cho, ...dai], MOI)).length, 1);
  for (const [phut, cungLuot] of [[70, true], [110, false]]) {
    const la = luot(phut, [X]);
    assert.deepEqual([tiep(la)[0], cac(gom([...cho, ...la], MOI)).length === 1], [cungLuot, cungLuot], `bước chưa khai sau ${phut} phút`);
  }
});

test("BT35-AC-3 bước mới đã từng xuất hiện, dù hỏng, thì lượt dừng trước nó không bao giờ là đã kết", () => {
  for (const [khai, day] of [[MOI, CU], [NGAN, ["b", "c"]]]) {
    for (const ma of [0, 7]) {
      const kq = cac(gom([...luot(0, [...day, N], { ma }), ...luot(15, day), ...luot(30, day)], khai, { luc: T0 + 900 * PHUT }));
      assert.deepEqual(kq.map((l) => l[1]), [true, false, false], "BT35 lượt thiếu bước mới thành xong");
    }
    const quaSo = gom([...luot(15, day), ...luot(30, day)], khai, { daCoBuocMoi: true, luc: T0 + 900 * PHUT });
    assert.deepEqual(cac(quaSo).map((l) => l[1]), [false, false], "BT35 lượt thiếu bước mới thành xong");
  }
});

test("BT35-AC-5 dạng cũ là đoạn đầu của dạng cũ khác thì vẫn cần dòng dấu: bốn bước của Đồng bộ máy chủ", () => {
  const nen = { steps: [...CS.steps, N], oldSteps: CS.steps, dauKet: CS.dauKet };
  const dau = `${CS.dauKet}job giờ chạy lúc x, bỏ trong lượt này`;
  for (const khai of [{ ...nen, shortForms: CS.shortForms }, { ...nen, shortForms: [CS.shortForms[0], [...BON, N]] }]) {
    const kq = (boQua) => cac(gom([...luot(0, BON, { boQua }), ...luot(15, CS.steps), ...luot(30, ["sync-cloud"])], khai)).map((l) => l[1]);
    assert.deepEqual(kq(), [false, true, true], "BT35 lượt bốn bước không dấu thành xong");
    assert.deepEqual(kq(dau), [true, true, true]);
    assert.deepEqual(cac(gom(luot(0, BON), khai, { luc: T0 + 900 * PHUT })), [[BON.join(" "), false]], "BT35 lượt bốn bước không dấu thành xong");
  }
});

test("BT35-AC-5 dạng ngắn khai mới cùng lúc với bước cuối: bỏ bước mới còn đoạn đầu của chuỗi cũ thì lượt chết ở đó vẫn dở", () => {
  // Hình khai báo S03 khi thêm bước đẩy riêng: chuỗi đủ dài thêm một bước, và có thêm lối tắt nhảy thẳng tới bước ấy.
  const khai = { ...MOI, shortForms: [["a", "b", N]] };
  assert.deepEqual(cac(gom([...luot(0, CU), ...luot(15, ["a", "b"]), ...luot(30, ["a", "b", N]), ...luot(45, CU)], khai, { luc: T0 + 900 * PHUT })),
    [["a b c", true], ["a b", false], [`a b ${N}`, true], ["a b c", false]]);
  // Chuỗi trước đó phải là chuỗi NGAY trước: khai lùi hai đời thì bước của đời giữa đã từng chạy, nên lượt cũ không được nhận.
  assert.deepEqual(cac(gom([...luot(0, CU), ...luot(15, CU)], { ...khai, oldSteps: ["a", "c"] })).map((l) => l[1]), [false, false]);
});

test("BT35-AC-5 lịch không khai chuỗi trước, thêm bước ở giữa, hay dạng ngắn chỉ gồm bước mới: luật mới không chạm tới", () => {
  assert.equal(choBuocMoi({ day: ["thu"] }, { steps: ["thu", "nap"], conChuoiCu: false }), false);
  assert.deepEqual(cac(gom([...luot(0, ["thu"]), ...luot(15, ["thu", "nap"])], { steps: ["thu", "nap"] })).map((l) => l[1]), [false, true]);
  const giua = { steps: ["a", N, "b", "c"], oldSteps: CU, shortForms: [["b", "c"], [N]] };
  assert.equal(choBuocMoi({ day: CU }, { ...giua, conChuoiCu: true }), false);
  assert.deepEqual(cac(gom(luot(0, CU), giua)), [["a b c", true]]);
  assert.equal(choBuocMoi({ day: [] }, { ...giua, conChuoiCu: true }), false);
});
