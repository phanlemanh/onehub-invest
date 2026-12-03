// sao-luu-lui.test.mjs — hồ sơ sao-luu-lui-gan-toa AC-1, AC-2: hàm thuần và mã thoát, client giả, không chạm DB.
//   node --test pipeline/scripts/bi-danh-toa/sao-luu-lui.test.mjs
import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

import { TAT_CA_NGUON } from "../../lib/ghep-tin-danh-muc.mjs";
import { chay, khoa, lech, loiBanSaoLuu } from "./sao-luu-lui.mjs";

const TM = mkdtempSync(join(tmpdir(), "sao-luu-lui-"));
after(() => rmSync(TM, { recursive: true, force: true }));
const dong = (i, them = {}) => ({ subject_key: `S03:p${i}`, field: "universal_property_id", value: `upi-${i}`, evidence_tier: "inferred",
  method: "e1_rule", method_version: "ghep-toa@1", rule_id: TAT_CA_NGUON[0], evidence: { nguon: "cot", ten: `T${i}` }, ...them });
const tep = (ten, noi) => { const f = join(TM, ten); writeFileSync(f, JSON.stringify(noi)); return f; };
const banTot = (ds, db = "oneinvest") => ({ db, rule_id: [...TAT_CA_NGUON], luc: "2026-12-04T00:00:00Z", dong: ds });

/** Client giả chỉ biết câu đọc tập sống và câu đặt phiên chỉ đọc; câu khác là ca hỏng. */
function client(song) {
  const cau = [];
  return { cau, async query(q) {
    cau.push(q.replace(/\s+/g, " "));
    if (q.startsWith("SET default_transaction_read_only = on")) return { rows: [] };
    if (q.startsWith("SELECT subject_key")) return { rows: song };
    throw new Error(`câu không được phép: ${q.slice(0, 60)}`);
  } };
}
async function goi(lenh, f, song, db = "oneinvest") {
  const in_ = [], bao = [], c = client(song);
  const ma = await chay(lenh, f, { c, db, log: (s) => in_.push(s), bao: (s) => bao.push(s) });
  return { ma, in_, bao, cau: c.cau };
}

test("SLL-1: khoá dòng không phụ thuộc thứ tự khoá của căn cứ, và phân biệt từng thành phần", () => {
  assert.equal(khoa(dong(1, { evidence: { ten: "T1", nguon: "cot" } })), khoa(dong(1)));
  for (const them of [{ subject_key: "S03:x" }, { field: "subzone_node_id" }, { value: "u" }, { rule_id: TAT_CA_NGUON[1] }, { evidence: { nguon: "cot" } }]) {
    assert.notEqual(khoa(dong(1, them)), khoa(dong(1)), `khoá không thấy ${Object.keys(them)}`);
  }
});

test("SLL-1: lệch đếm cả hai chiều", () => {
  assert.equal(lech([dong(1), dong(2)], [dong(1), dong(2)]), 0);
  assert.equal(lech([dong(1)], [dong(1), dong(2)]), 1, "dòng thừa phải được đếm");
  assert.equal(lech([dong(1), dong(2)], [dong(1)]), 1, "dòng thiếu phải được đếm");
  assert.equal(lech([dong(1)], [dong(2)]), 2);
});

test("SLL-2: --sao-luu ghi đủ tập sống kèm tên DB và bốn rule_id, trong phiên chỉ đọc; tệp cũ không bị ghi đè", async () => {
  const f = join(TM, "sl.json");
  const r = await goi("--sao-luu", f, [dong(1), dong(2, { rule_id: TAT_CA_NGUON[2] })]);
  assert.equal(r.ma, 0);
  assert.match(r.in_[0], /^sao-luu: 2 dòng · /);
  assert.match(r.cau[0], /^SET default_transaction_read_only = on/);
  const sl = JSON.parse(readFileSync(f, "utf8"));
  assert.equal(sl.db, "oneinvest");
  assert.deepEqual(sl.rule_id, [...TAT_CA_NGUON]);
  assert.equal(sl.dong.length, 2);
  await assert.rejects(goi("--sao-luu", f, [dong(1)]), /EEXIST/);
  assert.equal(JSON.parse(readFileSync(f, "utf8")).dong.length, 2, "bản sao lưu cũ phải còn nguyên");
});

test("SLL-2: tập sống rỗng thì không có bản sao lưu, thoát 4", async () => {
  const f = join(TM, "rong.json");
  const r = await goi("--sao-luu", f, []);
  assert.equal(r.ma, 4);
  assert.throws(() => readFileSync(f), /ENOENT/);
});

test("SLL-3: --so thoát 0 khi bằng, thoát 1 kèm số lệch khi khác, không lệnh ghi nào", async () => {
  const f = tep("so.json", banTot([dong(1), dong(2)]));
  assert.deepEqual(await goi("--so", f, [dong(2), dong(1)]).then(({ ma, in_ }) => ({ ma, in_ })), { ma: 0, in_: ["lech tap sau lui: 0"] });
  const r = await goi("--so", f, [dong(1), dong(2), dong(3)]);
  assert.deepEqual({ ma: r.ma, in_: r.in_ }, { ma: 1, in_: ["lech tap sau lui: 1"] });
  assert.equal(r.cau.filter((q) => !q.startsWith("SET default") && !q.startsWith("SELECT")).length, 0);
});

test("SLL-4: --lui từ chối tệp không dùng được, thoát 4 trước khi chạm DB ghi", async () => {
  const ca = [
    ["DB khác", banTot([dong(1)], "oneinvest_khac"), /tệp của DB «oneinvest_khac», DB đích «oneinvest»/],
    ["rỗng", banTot([]), /không có dòng nào/],
    ["thiếu rule_id", { ...banTot([dong(1)]), rule_id: [TAT_CA_NGUON[0]] }, /thiếu rule_id/],
    ["rule_id lạ", banTot([dong(1, { rule_id: "ghep-can-x" })]), /rule_id lạ ghep-can-x/],
  ];
  for (const [ten, noi, mau] of ca) {
    const r = await goi("--lui", tep(`lui-${ca.findIndex((x) => x[0] === ten)}.json`, noi), [dong(9)]);
    assert.equal(r.ma, 4, ten);
    assert.match(r.bao.join("\n"), mau, ten);
    assert.equal(r.cau.length, 0, `${ten}: không câu SQL nào được chạy`);
  }
  assert.equal(loiBanSaoLuu(banTot([dong(1)])), null, "đối chứng: bản tốt được nhận");
});

test("SLL-5: lệnh thật — «hỏng» thoát 5 chứ không thoát 1, sai đối số thoát 2", () => {
  const chayLenh = (...a) => spawnSync(process.execPath, [fileURLToPath(new URL("./sao-luu-lui.mjs", import.meta.url)), ...a],
    { encoding: "utf8", env: { PATH: process.env.PATH, DATABASE_URL: "postgres://x:x@127.0.0.1:1/x" } });
  assert.equal(chayLenh().status, 2);
  assert.equal(chayLenh("--xoa", "a.json").status, 2);
  const r = chayLenh("--so", join(TM, "khong-co.json"));
  assert.equal(r.status, 5, r.stderr);
  assert.match(r.stderr, /^sao-luu-lui: lỗi — /m);
});

test("SLL-6: công cụ chỉ nhập hai mô-đun có ở main trước DA75, nên chạy được trước khi gộp và sau khi hoàn lại DA75", () => {
  const s = readFileSync(fileURLToPath(new URL("./sao-luu-lui.mjs", import.meta.url)), "utf8");
  const nhap = [...s.matchAll(/from "(\.[^"]+)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(nhap, ["../../lib/ghep-tin-danh-muc-ghi.mjs", "../../lib/ghep-tin-danh-muc.mjs"]);
  assert.deepEqual([...TAT_CA_NGUON], ["ghep-toa-cot", "ghep-toa-cot-chuan", "ghep-toa-chu-model", "ghep-toa-model"], "bốn rule_id của tập");
});
