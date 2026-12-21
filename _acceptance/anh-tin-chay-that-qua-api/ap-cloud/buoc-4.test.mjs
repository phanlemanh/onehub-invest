// Test thuần của buoc-4.mjs — nhật ký sync, máy thu, cloud đều giả; host giả là chuỗi do test đặt.
//   node --test _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-4.test.mjs
import assert from "node:assert/strict";
import test from "node:test";

import { batDauRun, chay, luotSyncSau, soatDong } from "./buoc-4.mjs";

const K = (i) => `k${String(i).padStart(21, "0")}`;
const dong = (i, them = {}) => ({ media_key: K(i), originating_system_name: "S03", resource_record_key: `o${i}`, object_key: `${K(i)}.webp`, ...them });
const LOG = [
  "sync xong 2026-12-18T09:55:00.000Z (run 20261218094433-aaaaaa): 1 dòng; leak gate PASS; kieu delta",
  "sync xong 2026-12-18T10:12:00.000Z (run 20261218100200-bbbbbb): 1 dòng; leak gate PASS; kieu delta",
].join("\n");

test("batDauRun, luotSyncSau: lấy lượt đầu tiên bắt đầu sau giờ cuối lượt đủ", () => {
  assert.equal(batDauRun("20261218100200-bbbbbb").toISOString(), "2026-12-18T10:02:00.000Z");
  assert.equal(batDauRun("xx"), null);
  assert.equal(luotSyncSau(LOG, "2026-12-18T10:00:00Z").run, "20261218100200-bbbbbb");
  assert.equal(luotSyncSau(LOG, "2026-12-18T11:00:00Z"), null);
  assert.equal(luotSyncSau(LOG.replace(/leak gate PASS; kieu delta$/, "kieu delta"), "2026-12-18T10:00:00Z").leak_pass, false);
});

test("soatDong: khuôn khoá và host nguồn, lỗi không chứa host", () => {
  assert.deepEqual(soatDong([dong(1)], ["nguon-gia.example"]), []);
  const l = soatDong([dong(2, { object_key: "abc.webp" }), dong(3, { resource_record_key: "x-NGUON-GIA.example-y" })], ["nguon-gia.example"]);
  assert.equal(l.length, 2);
  assert.match(l[0], /object_key sai khuôn ở dòng k0+2/);
  assert.match(l[1], /resource_record_key mang host nguồn ở dòng k0+3/);
  assert.ok(!l.join(" ").includes("nguon-gia"));
});

const base = (them = {}) => ({
  luot: { den: "2026-12-18T10:00:00Z" }, logSync: LOG, log: () => {},
  mayThu: async () => ({ so: 2, host: ["nguon-gia.example"] }), docCloud: async () => [dong(1), dong(2)], ...them,
});

test("kiem-sau: đạt khi đủ bốn điều; chiều đỏ từng điều", async () => {
  const log = [];
  assert.equal(await chay(["kiem-sau"], base({ log: (s) => log.push(s) })), 0);
  assert.match(log.at(-1), /kiểm sau: đạt/);
  assert.match(log[0], /12\.0 phút sau lượt đủ/);
  // lệch số dòng → in hai số
  const l2 = [];
  assert.equal(await chay(["kiem-sau"], base({ log: (s) => l2.push(s), mayThu: async () => ({ so: 3, host: ["nguon-gia.example"] }) })), 1);
  assert.ok(l2.some((s) => /số dòng lệch: cloud 2, máy thu 3/.test(s)));
  // cấy host nguồn vào bản sao ảnh chụp cloud
  const l3 = [];
  assert.equal(await chay(["kiem-sau"], base({ log: (s) => l3.push(s), docCloud: async () => [dong(1), dong(2, { originating_system_name: "nguon-gia.example" })] })), 1);
  assert.ok(l3.some((s) => /media_public\.originating_system_name mang host nguồn ở dòng k0+2/.test(s)));
  assert.ok(!l3.join("\n").includes("nguon-gia"));
  // sync quá 15 phút, không leak gate PASS, chưa có sync, chưa xong lượt
  assert.equal(await chay(["kiem-sau"], base({ luot: { den: "2026-12-18T09:40:00Z" }, logSync: LOG.split("\n")[0] })), 0);
  assert.equal(await chay(["kiem-sau"], base({ luot: { den: "2026-12-18T09:30:00Z" }, logSync: LOG.split("\n")[0].replace("09:55", "09:59") })), 1);
  assert.equal(await chay(["kiem-sau"], base({ logSync: LOG.replace(/leak gate PASS; kieu delta$/, "kieu delta") })), 1);
  assert.equal(await chay(["kiem-sau"], base({ luot: { den: "2026-12-18T11:00:00Z" } })), 1);
  assert.equal(await chay(["kiem-sau"], base({ luot: {} })), 1);
  // không đọc được host nào → đỏ, không coi là sạch
  assert.equal(await chay(["kiem-sau"], base({ mayThu: async () => ({ so: 2, host: [] }) })), 1);
});

test("soatDong: cột chữ dò cả nhãn riêng của host; cột khoá ngẫu nhiên chỉ dò host đầy đủ", () => {
  const host = ["anh1.nguongia-cdn.example"];
  assert.match(soatDong([dong(4, { resource_record_key: "offer_NGUONGIA-cdn_1" })], host).join(" "), /resource_record_key mang host nguồn/);
  assert.deepEqual(soatDong([dong(5, { media_key: "nguongia-cdnAAAAAAAAAAA" })], host).filter((l) => l.includes("host")), []);
});

test("cay-thu: dòng thật sạch, cấy host và nhãn thì bắt đủ; host rỗng → đỏ; bộ dò bỏ nhãn → đỏ", async () => {
  const host = ["anh1.nguongia-cdn.example", "www.nguongia.example"];
  const log = [];
  assert.equal(await chay(["cay-thu"], { log: (s) => log.push(s), mayThuCay: async () => ({ dong: [dong(1), dong(2)], host }) }), 0, log.join("\n"));
  assert.match(log.at(-2), /dòng thật 2: báo nhầm bước 4 0, bước 6 0 · cấy (\d+) chỗ, bắt \1/);
  assert.ok(!log.join("\n").includes("nguongia"));
  assert.equal(await chay(["cay-thu"], { log: () => {}, mayThuCay: async () => ({ dong: [dong(1)], host: [] }) }), 1);
  const ban = await chay(["cay-thu"], { log: () => {}, mayThuCay: async () => ({ dong: [dong(1), dong(2, { originating_system_name: "nguongia" })], host }) });
  assert.equal(ban, 1, "dòng thật mang nhãn host → báo, không coi là sạch");
});
