// so-luot-chay-ket-luot-thuan.test.mjs — BT33 luot-ngan-hien-xong-ngay, phần không cần DB: khi nào một lượt ngắn là đã kết, và bước chưa khai
// thuộc lượt nào. Bảng 12 dòng × 2 cách nạp chép từ §5 của bản thiết kế.
import assert from "node:assert/strict";
import { test } from "node:test";

import { docLog } from "../so-luot-chay/doc.mjs";
import { coDauKet, ganLuot } from "../so-luot-chay/gom.mjs";
import { MUC } from "../so-luot-chay/job-theo-lich.mjs";

const CS = MUC.find((m) => m.schedule === "cloud-sync");
const A = CS.steps;
const [MOT, BON] = CS.shortForms;
const NEN = { steps: A, shortForms: CS.shortForms, dauKet: CS.dauKet };
const DAU_DO = "bước đo: job giờ chạy lúc 2026-12-25 10:00, bỏ trong lượt này";
const DAU_PHU = "bước phụ: chạy lúc 2026-12-25 10:00, bỏ trong lượt này";
const [X, Y] = ["buoc-la-x", "buoc-la-y"];

const T0 = Date.UTC(2026, 11, 25, 3, 0, 0);
/** Một dãy bước, mỗi bước một giây, bước đầu bắt đầu ở giây `tu`. `gio: false`: dòng không ghi giờ. */
const luot = (tu, buoc, { gio = true } = {}) => buoc.map((step, i) => ({
  step, offset: tu * 1000 + i, startedAt: gio ? new Date(T0 + (tu + i) * 1000) : null, endedAt: gio ? new Date(T0 + (tu + i + 1) * 1000) : null,
}));
const napGop = (moi) => ganLuot(moi, { cuoi: null, daCo: new Set(), ...NEN });
/** Mỗi dòng một lần nạp, lượt cuối đọc lại từ «sổ» như nap.mjs làm. */
function napTungDong(moi) {
  const so = [];
  for (const r of moi) {
    const khoa = so.at(-1)?.runKey;
    const cua = so.filter((s) => s.runKey === khoa);
    const cuoi = cua.length === 0 ? null : {
      runKey: khoa, stepNo: Math.max(0, ...cua.map((s) => s.stepNo ?? 0)) || null, endedAt: cua.at(-1).endedAt, steps: cua.map((s) => s.step), ket: cua.at(-1).endsRun,
    };
    so.push(...ganLuot([r], { cuoi, daCo: new Set(so.map((s) => s.runKey)), ...NEN }));
  }
  return so;
}
const cacLuot = (dong) => [...Map.groupBy(dong, (r) => r.runKey).values()].map((ds) => ds.map((r) => r.step));

// [tên dòng, các chuỗi dựng, mong đợi khi nạp gộp, mong đợi khi nạp từng dòng]. Mỗi chuỗi một phần tử trong hai cột mong đợi.
const BANG = [
  ["đầu lượt sau, lượt trước đã kết, nghỉ trên 60 giây, có bước sau", [[...luot(0, A), ...luot(900, [X, ...A])]], [[A, [X, ...A]]], [[A, [X, ...A]]]],
  ["đầu lượt sau, lượt trước đã kết, hỏng rồi dừng", [
    [...luot(0, A), ...luot(900, [X]), ...luot(1800, [X, ...A])], [...luot(0, A), ...luot(900, [X]), ...luot(1800, A)]],
  [[A, [X], [X, ...A]], [A, [X], A]], [[A, [X], [X, ...A]], [A, [X], A]]],
  ["hai lượt liền cùng hỏng ở bước ấy", [[...luot(0, A), ...luot(900, [X]), ...luot(1800, [X]), ...luot(5400, [X, ...A])]],
    [[A, [X], [X], [X, ...A]]], [[A, [X], [X], [X, ...A]]]],
  ["lượt trước đã kết, nghỉ 13 giây, có bước sau", [[...luot(0, A), ...luot(24, [X, ...A])]], [[A, [X, ...A]]], [[[...A, X], A]]],
  ["lượt trước đã kết, nghỉ 13 giây, hỏng rồi dừng", [[...luot(0, A), ...luot(24, [X])]], [[[...A, X]]], [[[...A, X]]]],
  ["lượt trước còn dở, có bước sau", [[...luot(0, A.slice(0, 5)), ...luot(900, [X, ...A])]], [[A.slice(0, 5), [X, ...A]]], [[[...A.slice(0, 5), X], A]]],
  ["lượt trước còn dở, hỏng rồi dừng", [[...luot(0, A.slice(0, 5)), ...luot(900, [X])]], [[[...A.slice(0, 5), X]]], [[[...A.slice(0, 5), X]]]],
  ["hai bước lạ liền nhau đầu lượt sau", [[...luot(0, A), ...luot(900, [X, Y, ...A])]], [[A, [X, Y, ...A]]], [[A, [X, Y, ...A]]]],
  ["giữa chuỗi", [luot(0, [...A.slice(0, 5), X, ...A.slice(5)])], [[[...A.slice(0, 5), X, ...A.slice(5)]]], [[[...A.slice(0, 5), X, ...A.slice(5)]]]],
  ["cuối chuỗi, liền sau bước cuối", [luot(0, [...A, X])], [[[...A, X]]], [[[...A, X]]]],
  ["cuối lượt một bước, sau 300 giây không in giờ", [[...luot(0, MOT), ...luot(301, [X])]], [[MOT, [X]]], [[MOT, [X]]]],
  ["dòng không ghi giờ", [[...luot(0, A, { gio: false }), ...luot(900, [X, ...A], { gio: false })]], [[[...A, X], A]], [[[...A, X], A]]],
];

test("BT33-AC-3 bảng bước chưa khai: 12 dòng × 2 cách nạp, mỗi ô ra đúng lượt đã khai", () => {
  let o = 0;
  for (const [ten, chuoi, gop, tung] of BANG) {
    for (const [cach, nap, mong] of [["nạp gộp", napGop, gop], ["nạp từng dòng", napTungDong, tung]]) {
      const co = chuoi.map((c) => cacLuot(nap(c)));
      const oan = co.some((ds, i) => ds[0].includes(X) && !mong[i][0].includes(X));
      assert.deepEqual(co, mong, `${oan ? "BT33 lượt trước bị hỏng oan: " : ""}${ten}, ${cach}`);
      o += 1;
    }
  }
  assert.equal(o, 24);
});

test("BT33-AC-3 lượt sau vẫn tách được khi mọi lượt đều có bước lạ: so dạng bỏ qua bước chưa khai", () => {
  const moi = [0, 900, 1800, 2700].flatMap((tu) => luot(tu, tu === 0 ? A : [X, ...A]));
  for (const nap of [napGop, napTungDong]) {
    assert.deepEqual(cacLuot(nap(moi)), [A, [X, ...A], [X, ...A], [X, ...A]]);
    assert.deepEqual(nap(moi).map((r) => r.endsRun).filter(Boolean).length, 4);
  }
});

test("BT33-AC-3 đồng hồ lùi: bước lạ bắt đầu trước giờ kết của bước đứng trước thì ở lại lượt ấy", () => {
  const moi = [...luot(0, A), ...luot(A.length - 5, [X])];
  for (const nap of [napGop, napTungDong]) assert.deepEqual(cacLuot(nap(moi)), [[...A, X]]);
});

test("BT33-AC-3 bước lạ dính vào đuôi lượt đã kết thì lượt ấy vẫn là đã kết", () => {
  const bon = luot(0, BON);
  bon[3].boQua = [DAU_DO];
  for (const nap of [napGop, napTungDong]) {
    const kq = nap([...bon, ...luot(17, [X])]);
    assert.deepEqual(cacLuot(kq), [[...BON, X]]);
    assert.deepEqual(kq.map((r) => r.endsRun), [false, false, false, true, true]);
  }
});

const ket = (buoc, boQua) => {
  const moi = luot(0, buoc);
  if (boQua) moi[moi.length - 1].boQua = boQua;
  return napGop(moi).map((r) => r.endsRun);
};

test("BT33-AC-2 dấu kết: dạng là đoạn đầu của chuỗi dài hơn thì phải có dòng tệp bọc in lúc bỏ bước đo", () => {
  assert.deepEqual(ket(BON, [DAU_DO]), [false, false, false, true]);
  assert.deepEqual(ket(BON, [DAU_DO, DAU_PHU]), [false, false, false, true]);
  assert.deepEqual(ket(BON), [false, false, false, false], "BT33 ra ok rồi rút lại");
  assert.deepEqual(ket(BON, [DAU_PHU]), [false, false, false, false], "BT33 dấu của lượt sau");
  assert.deepEqual(ket(A), A.map((_, i) => i === A.length - 1), "BT33 ra ok rồi rút lại");
  assert.equal(ket([...A.slice(0, 5), X, ...A.slice(5)]).at(-1), true);
  assert.deepEqual(ket(MOT), [true]);
  assert.deepEqual(ket(A.slice(0, 1)), [false]);
  assert.equal(coDauKet({ boQua: [DAU_DO] }, undefined), false, "lịch không khai dấu thì không dòng nào là dấu");
  assert.equal(coDauKet({}, CS.dauKet), false);
});

const dongGhim = (buoc, giay) => `JOB STEP [cloud-sync] bước ${buoc} mã 0 giây 1 nhanh 0 luc 2026-12-25T03:00:0${giay}Z\n`;

test("BT33-AC-2 bộ đọc giữ dòng dấu cho đúng bước đứng trước nó", () => {
  const doc = (chu) => docLog(Buffer.from(chu, "utf8"), "cloud-sync").rows.map((r) => r.boQua);
  assert.deepEqual(doc(`${dongGhim(BON[3], 4)}${DAU_DO}\nxong lượt\n${DAU_PHU}\n${dongGhim(MOT[0], 9)}`), [[DAU_DO, DAU_PHU], undefined]);
  assert.deepEqual(doc(`${DAU_PHU}\n${dongGhim(MOT[0], 9)}`), [undefined], "dấu đứng trước mọi dòng bước không thuộc bước nào");
  assert.deepEqual(doc(`${dongGhim(BON[3], 4)}${DAU_DO}`), [undefined], "dòng đang ghi dở chưa phải dấu");
  assert.deepEqual(doc(`${dongGhim(BON[3], 4)}JOB STEP [cloud-sync] bước cụt\n${DAU_DO}\n`), [undefined], "dấu đứng sau dòng ghim không đọc được");
  assert.deepEqual(doc(`${dongGhim(BON[3], 4)}JOB STEP [tac-vu-khac] bước b mã 0 giây 1 nhanh 0\n${DAU_DO}\n`), [[DAU_DO]]);
});
