// GT17 bat-doi-gia-cung-can: lệnh bật, tắt hai công tắc gom tin S03 có kiểm điều kiện (thuần, không DB).
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { HO_SO_CAN_KY, congTacGoTay, thieuDeBat, doiCongTac } from "../lib/gom-tin-cong-tac.mjs";

const DU = Object.freeze({ hoSoThieu: [], co176: true, gom: "bat", doiGia: "tat", dangNap: false, cayChinh: true });
const [GT17, PL20, GT8] = HO_SO_CAN_KY;
const O = [
  ["doi-gia", {}, []],
  ["doi-gia", { gom: "tat" }, ["gt5-chua-bat"]],
  ["doi-gia", { co176: false }, ["chua-ap-176"]],
  ["doi-gia", { hoSoThieu: [GT17] }, ["ho-so-chua-ky"]],
  ["doi-gia", { dangNap: true }, ["dang-nap"]],
  ["doi-gia", { cayChinh: false }, ["cay-khong-chinh"]],
  ["hai-tang", { gom: "tat", cayChinh: false }, ["cay-khong-chinh"]],
  ["doi-gia", { gom: "tat", co176: false, hoSoThieu: [GT17], dangNap: true }, ["ho-so-chua-ky", "gt5-chua-bat", "chua-ap-176", "dang-nap"]],
  ["hai-tang", { gom: "tat" }, []],
  ["hai-tang", { gom: "tat", co176: false }, []],
  ["hai-tang", { gom: "tat", hoSoThieu: [GT17] }, ["ho-so-chua-ky"]],
  ["hai-tang", { gom: "tat", hoSoThieu: [PL20] }, ["ho-so-chua-ky"]],
  ["hai-tang", { gom: "tat", hoSoThieu: [GT8, PL20] }, ["ho-so-chua-ky", "ho-so-chua-ky"]],
  ["hai-tang", { gom: "tat", dangNap: true }, ["dang-nap"]],
  ["hai-tang", { gom: "tat", doiGia: "bat" }, ["doi-gia-dang-bat"]],
];
for (const [ct, lech, mong] of O) {
  test(`GT17 điều kiện bật ${ct}: ${JSON.stringify(lech)} → ${mong.length ? mong.join(", ") : "đủ"}`, () =>
    assert.deepEqual(thieuDeBat(ct, { ...DU, ...lech }).map((x) => x.ma), mong));
}

/** Client giả: ghi mọi câu, trả trạng thái khai. */
const gia = (tt) => {
  const cau = [];
  return { cau, query: async (sql, p) => {
    cau.push([sql, p]);
    if (sql.includes("pg_try_advisory")) return { rows: [{ duoc: !tt.dangNap, db: tt.db ?? "oneinvest" }] };
    if (sql.includes("DISTINCT ON")) return { rows: tt.dong ?? [] };
    if (sql.includes("to_regclass")) return { rows: [{ co: true }] };
    if (sql.includes("information_schema")) return { rows: [{ co: tt.co176 }] };
    if (sql.includes("INSERT INTO ops_audit")) return { rows: [{ id: "9" }] };
    if (sql.includes("gom-tin:hai-tang")) return { rows: tt.gom === "bat" ? [{ id: 1, detail: { bat: true } }] : [] };
    if (sql.includes("gom-tin:doi-gia")) return { rows: tt.doiGia === "bat" ? [{ id: 2, detail: { bat: true } }] : [] };
    return { rows: [] };
  } };
};
const dongGhi = (c) => c.cau.filter(([s]) => s.includes("INSERT INTO ops_audit"));

test("GT17 thiếu điều kiện thì không ghi dòng nào", async () => {
  const c = gia({ ...DU, co176: false });
  const kq = await doiCongTac(c, { congTac: "doi-gia", bat: true, lyDo: "thử", hoSoThieu: [], cayChinh: true });
  assert.deepEqual([kq.id, kq.thieu.map((x) => x.ma), dongGhi(c).length], [null, ["chua-ap-176"], 0]);
});
test("GT17 đủ điều kiện thì ghi đúng một dòng, mang trạng thái lúc bật", async () => {
  const c = gia(DU);
  const kq = await doiCongTac(c, { congTac: "doi-gia", bat: true, lyDo: "thử", hoSoThieu: [], cayChinh: true });
  assert.equal(kq.id, "9");
  assert.equal(dongGhi(c).length, 1);
  const [, [, action, detail]] = dongGhi(c)[0];
  assert.equal(action, "gom-tin:doi-gia");
  assert.deepEqual(JSON.parse(detail), { bat: true, ly_do: "thử", dieu_kien: { gom: "bat", doiGia: "tat", co176: true, hoSoThieu: [], dangNap: false, cayChinh: true } });
});
test("GT17 tắt không cần điều kiện nào", async () => {
  const c = gia({ ...DU, co176: false, gom: "tat", doiGia: "bat", dangNap: true });
  const kq = await doiCongTac(c, { congTac: "doi-gia", bat: false, lyDo: "lùi", hoSoThieu: [GT17], cayChinh: true });
  assert.deepEqual([kq.id, dongGhi(c).length], ["9", 1]);
});

test("GT17 đang có lượt nạp thì không bật, không ghi dòng nào", async () => {
  const c = gia({ ...DU, dangNap: true });
  const kq = await doiCongTac(c, { congTac: "doi-gia", bat: true, lyDo: "thử", hoSoThieu: [], cayChinh: true });
  assert.deepEqual([kq.id, kq.thieu.map((x) => x.ma), dongGhi(c).length], [null, ["dang-nap"], 0]);
});
test("GT17 cảnh báo đúng dòng bật gõ tay; dòng do lệnh ghi và dòng tắt thì không", async () => {
  const dong = (action, id, actor, bat) => ({ action, id, actor, detail: { bat } });
  const c = gia({ ...DU, dong: [dong("gom-tin:hai-tang", "7", "ai-do", true), dong("gom-tin:doi-gia", "8", "cong-tac-gom-tin", true)] });
  assert.deepEqual(await congTacGoTay(c), [{ action: "gom-tin:hai-tang", id: "7" }]);
  assert.deepEqual(await congTacGoTay(gia({ ...DU, dong: [dong("gom-tin:hai-tang", "9", "ai-do", false)] })), []);
});

test("GT17 điều kiện checkout chính chỉ áp ở DB thật oneinvest, không áp ở DB thử", async () => {
  const goi = (db) => doiCongTac(gia({ ...DU, db }), { congTac: "doi-gia", bat: true, lyDo: "thử", hoSoThieu: [], cayChinh: false });
  assert.deepEqual((await goi("oneinvest")).thieu.map((x) => x.ma), ["cay-khong-chinh"]);
  assert.deepEqual((await goi("oneinvest_gt6_x")).thieu, []);
});

const LENH = fileURLToPath(new URL("../cong-tac-gom-tin.mjs", import.meta.url));
for (const [ten, co] of [
  ["công tắc lạ", ["gia-tot", "bat", "--ly-do", "x"]],
  ["trạng thái lạ", ["doi-gia", "on", "--ly-do", "x"]],
  ["thiếu lý do", ["doi-gia", "bat"]],
  ["lý do rỗng", ["doi-gia", "bat", "--ly-do", "--thu"]],
  ["cờ lạ --dry-run", ["hai-tang", "bat", "--ly-do", "x", "--dry-run"]],
  ["--thu gõ sai", ["hai-tang", "bat", "--ly-do", "x", "--thử"]],
  ["tham số thừa", ["hai-tang", "bat", "doi-gia", "--ly-do", "x"]],
  ["lý do không có nháy", ["hai-tang", "bat", "--ly-do", "chặng", "một"]],
  ["lý do khai hai lần", ["hai-tang", "bat", "--ly-do", "x", "--ly-do", "y"]],
]) {
  test(`GT17 cờ sai (${ten}) → thoát 2 trước khi mở DB`, () => {
    const r = spawnSync(process.execPath, [LENH, ...co], { encoding: "utf8", env: { ...process.env, DATABASE_URL: "postgres://x:x@localhost:1/x" } });
    assert.equal(r.status, 2, r.stderr);
  });
}
