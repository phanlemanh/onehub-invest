// HT114 E7 (AC-7): so với mã ở commit ngay trước HT114. Nằm ở hồ sơ, không ở bộ test chung: bộ chung ghim commit cũ thì mọi PR sửa
// hợp lệ workflow hay job dead-man về sau đều đỏ oan. Chạy bằng rang/ca.sh cu.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";

import { chayLuot } from "../../../scripts/dead-man.mjs";
import { CAY, GOC, TAM, doc, san, sau, thanVoi } from "../../../scripts/fixtures/dead-man-san.mjs";

const CU = "80a754b1d"; // main trước HT114
const cu = (tep) => execFileSync("git", ["show", `${CU}:${tep}`], { cwd: GOC, encoding: "utf8" });

test("HT114-AC-7 hai tệp test của VH4 giống từng byte bản trước HT114", () => {
  for (const tep of ["scripts/dead-man.test.mjs", "scripts/dead-man-workflow.test.mjs"]) assert.ok(doc(tep) === cu(tep), `${tep} đã đổi`);
});

// 12 giờ, mỗi 30′ một lượt: khoẻ → ngừng đẩy → hồi → S03 đứt → route hỏng → route lành, S03 còn đứt → S03 nối lại.
const CHUOI = Array.from({ length: 24 }, (_, i) => {
  const bayGio = sau(30 * (i + 1));
  const tuoi = (o = {}) => ({ than: thanVoi({ pushed: sau(-5, bayGio), ...o }) });
  if (i < 2) return tuoi();
  if (i < 8) return { than: thanVoi({ pushed: sau(55) }) };
  if (i < 10) return tuoi();
  const dut = { connected: false, down: sau(300) };
  if (i < 15) return tuoi(dut);
  if (i < 18) return { status: 500 };
  return i < 21 ? tuoi(dut) : tuoi();
});
async function chayChuoi(chay, { henGio = false } = {}) {
  const s = await san();
  try {
    const viec = [];
    for (const [i, o] of CHUOI.entries()) {
      const bayGio = sau(30 * (i + 1));
      viec.push(await s.luot(bayGio, { ...o, chay, henGio, goi: [bayGio, sau(-15, bayGio)] }));
    }
    return { goi: s.goi(), nk: s.nk, viec };
  } finally { await s.dong(); }
}

test("HT114-AC-7 biến tắt: chuỗi lời gọi gh, nhật ký và việc đã làm trong 12 giờ bằng mã trước HT114; biến bật và nhịp khoẻ: chỉ thêm một lời đọc mỗi lượt", async () => {
  const d = mkdtempSync(path.join(TAM, "cu-"));
  for (const t of CAY.filter((x) => x !== "lib/dead-man-hen-gio.mjs")) { mkdirSync(path.dirname(path.join(d, t)), { recursive: true }); writeFileSync(path.join(d, t), cu(`scripts/${t}`)); }
  const chayCu = (await import(pathToFileURL(path.join(d, "dead-man.mjs")).href)).chayLuot;
  const [a, b, c] = await Promise.all([chayChuoi(chayCu), chayChuoi(chayLuot), chayChuoi(chayLuot, { henGio: true })]);
  const loaiViec = new Set(a.viec.flatMap((v) => v.viec.map((x) => `${x.khoa} ${x.viec}`)));
  for (const v of ["dm-facts mo", "dm-facts dong", "dm-s03 mo", "dm-s03 dong", "dm-doc-hong mo", "dm-doc-hong giu", "dm-doc-hong dong"]) assert.ok(loaiViec.has(v), `chuỗi thử không đi qua «${v}»`);
  assert.deepEqual(b, a);
  assert.deepEqual(c.goi.filter((x) => x.argv[0] !== "api"), a.goi);
  assert.equal(c.goi.length - a.goi.length, CHUOI.length);
});

test("HT114-AC-7 workflow chỉ thêm đúng một dòng, trong env của bước chạy", () => {
  const moi = doc(".github/workflows/dead-man.yml").split("\n");
  const truoc = cu(".github/workflows/dead-man.yml").split("\n");
  const them = moi.filter((l) => l.includes("DEAD_MAN_HEN_GIO"));
  assert.deepEqual(them, ["          DEAD_MAN_HEN_GIO: ${{ vars.DEAD_MAN_HEN_GIO }}"]);
  assert.deepEqual(moi.filter((l) => !them.includes(l)), truoc);
});
