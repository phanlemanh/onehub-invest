// PL38 AC-9 — lượt không cờ: cùng câu SQL, cùng thứ tự, cùng kết quả với bản gốc (merge-base với origin/main).
//   bash db/db-thu.sh oneinvest_suite_pl38d --chay-trong node --test --test-concurrency=1 pipeline/tests/transform-chotot-day-du.itest.mjs …
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import * as T from "../transform-chotot.mjs";
import { chup, gieoNen, im, moClient, PIPE, tin, TEN_NGUON_GIA, TRONG_CUM } from "./pl38-gieo.mjs";

const git = (...a) => execFileSync("git", ["-C", PIPE, ...a], { encoding: "utf8" });
/** PL38_GOC: sha gốc; vắng thì cha của commit đầu tiên thêm KHOA_S06 (còn đúng sau khi gộp main). */
const goc = () => process.env.PL38_GOC ?? `${git("log", "--reverse", "--format=%H", "-S", "export const KHOA_S06", "--", "transform-chotot.mjs").split("\n")[0]}^`;
let c;
before(async () => { if (TRONG_CUM) c = await moClient(); });
after(async () => { await c?.end(); });

/** Nạp ba tệp của bản gốc dưới tên khác, đổi import trỏ sang nhau. */
async function banGoc() {
  const hau = `.goc-${process.pid}.mjs`;
  const ten = ["lib/sdt-trong-chuoi.mjs", "gan-sdt-s06.mjs", "transform-chotot.mjs"];
  for (const f of ten) {
    let ma = git("show", `${goc()}:pipeline/${f}`);
    if (f === "transform-chotot.mjs") ma = ma.replace("./lib/sdt-trong-chuoi.mjs", `./lib/sdt-trong-chuoi${hau}`).replace("./gan-sdt-s06.mjs", `./gan-sdt-s06${hau}`);
    writeFileSync(join(PIPE, f.replace(/\.mjs$/, hau)), ma);
  }
  try { return await import(pathToFileURL(join(PIPE, `transform-chotot${hau}`)).href); }
  finally { for (const f of ten) unlinkSync(join(PIPE, f.replace(/\.mjs$/, hau))); }
}
async function chay(M) {
  const cau = [];
  const boc = { query: (sql, ...a) => { cau.push(String(sql).replace(/\s+/g, " ").trim()); return c.query(sql, ...a); } };
  await c.query("SAVEPOINT s");
  const { kq } = await im(() => M.runTransformChotot(boc));
  const anh = await chup(c);
  await c.query("ROLLBACK TO SAVEPOINT s");
  return { cau, kq, anh };
}
test("PL38-AC-9 lượt đầy đủ không đổi", { skip: !TRONG_CUM && "chỉ chạy dưới --chay-trong", timeout: 300_000 }, async () => {
  await gieoNen(c);
  await tin(c, 1, { so: "+84900000001", tk: "A" });
  await tin(c, 2, { tk: "A" });
  await tin(c, 3, { duong: "Hẻm 0900 000 002" });
  await tin(c, 4, { payload: { block: `Toà ${TEN_NGUON_GIA}` } });
  await tin(c, 5, { vung: "vn-vung-la", loai: "s", gia: 3e9 });
  await c.query("BEGIN");
  try {
    const cu = await chay(await banGoc());
    const moi = await chay(T);
    assert.ok(cu.cau.length > 10, `bản gốc gửi ${cu.cau.length} câu`);
    assert.deepEqual(moi.cau, cu.cau, "PL38-AC-9 câu SQL hay thứ tự đổi");
    assert.deepEqual(moi.kq, cu.kq);
    assert.deepEqual(moi.anh, cu.anh);
  } finally { await c.query("ROLLBACK"); }
});
test("PL38 chạy trong cụm dùng một lần", () => assert.ok(TRONG_CUM));
