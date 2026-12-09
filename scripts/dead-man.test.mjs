// VH4 E3 (AC-4, AC-5, AC-6): bảng điều kiện dead-man và lượt chạy với route giả, gh giả, đồng hồ giả. Thuần, không DB.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { KHOA_DM, LoiKhuon, NGUONG_DM, docThan, xet } from "./lib/dead-man.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const T0 = new Date("2026-12-04T12:00:00.000Z");
const truoc = (phut) => new Date(T0.getTime() - phut * 60000).toISOString();
const than = ({ tuoi = 10, connected = true, s03 = null } = {}) =>
  docThan({ pushed_at: tuoi === null ? null : truoc(tuoi), s03: { connected, down_since: s03 === null ? null : truoc(s03) } });

// ---- AC-4: ma trận viết trước ----
const MA_TRAN = [
  { ten: "tuổi 89", than: than({ tuoi: 89 }), do: [], boQua: [] },
  { ten: "tuổi 90", than: than({ tuoi: 90 }), do: [], boQua: [] },
  { ten: "tuổi 91", than: than({ tuoi: 91 }), do: ["dm-facts"], boQua: [] },
  { ten: "vắng pushed_at", than: than({ tuoi: null }), do: ["dm-facts"], boQua: [] },
  { ten: "S03 false 59′", than: than({ connected: false, s03: 59 }), do: [], boQua: [] },
  { ten: "S03 false 61′", than: than({ connected: false, s03: 61 }), do: ["dm-s03"], boQua: [] },
  { ten: "S03 null", than: than({ connected: null, s03: 120 }), do: [], boQua: [] },
  { ten: "S03 true", than: than({ connected: true, s03: 120 }), do: [], boQua: [] },
  { ten: "facts 91′ + S03 false 61′", than: than({ tuoi: 91, connected: false, s03: 61 }), do: ["dm-facts"], boQua: [] },
  { ten: "VH1 facts-cu mở + tuổi 91", than: than({ tuoi: 91 }), mo: ["facts-cu"], do: ["dm-facts"], boQua: ["dm-facts"] },
  { ten: "VH1 s03 mở + S03 61′", than: than({ connected: false, s03: 61 }), mo: ["s03"], do: ["dm-s03"], boQua: ["dm-s03"] },
];

test("AC-4 xet: ma trận viết trước", () => {
  let soAssert = 0;
  for (const o of MA_TRAN) {
    const r = xet({ than: o.than, bayGio: T0, issueMo: new Set(o.mo ?? []) });
    assert.deepEqual({ do: [...r.do], boQua: [...r.boQua] }, { do: o.do, boQua: o.boQua }, `ô «${o.ten}»`);
    soAssert++;
  }
  assert.equal(soAssert, MA_TRAN.length);
});

test("AC-4 ngưỡng một chỗ: số 90, 60 chỉ trong khối NGUONG_DM", () => {
  assert.deepEqual({ ...NGUONG_DM }, { factsPhut: 90, s03Phut: 60 });
  for (const tep of ["lib/dead-man.mjs", "dead-man.mjs"]) {
    const nguon = readFileSync(path.join(HERE, tep), "utf8")
      .split("\n")
      .filter((l) => !/^\s*(\/\/|\*|\/\*\*)/.test(l) && !l.includes("export const NGUONG_DM"))
      .map((l) => l.replace(/\/\/.*$/, ""))
      .join("\n");
    assert.doesNotMatch(nguon, /(?<![\w.])(90|60)(?![\w.])/, `${tep} viết ngưỡng ngoài NGUONG_DM`);
  }
});

test("AC-4 docThan: thừa khoá, sai kiểu thì ném gọi tên", () => {
  const lanh = { pushed_at: truoc(1), s03: { connected: true, down_since: null } };
  assert.deepEqual(Object.keys(docThan(lanh)), ["pushedAt", "connected", "downSince"]);
  assert.throws(() => docThan({ ...lanh, payload: {} }), (e) => e instanceof LoiKhuon && /payload/.test(e.message));
  assert.throws(() => docThan({ ...lanh, s03: { connected: "false", down_since: null } }), (e) => e instanceof LoiKhuon && /connected/.test(e.message));
  assert.throws(() => docThan({ pushed_at: "hôm qua", s03: lanh.s03 }), (e) => e instanceof LoiKhuon && /pushed_at/.test(e.message));
  assert.throws(() => docThan({ pushed_at: null }), (e) => e instanceof LoiKhuon && /s03/.test(e.message));
  assert.equal(KHOA_DM.docHong, "dm-doc-hong");
});
