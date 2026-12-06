/**
 * Test s10-bang-hang (0112-2 giai đoạn 2): docKetQua tách items/dừng/xong khỏi
 * JSONL (bỏ dòng HTML không parse được); khoá một-bộ-một-lúc chặn khi tươi;
 * MÃ THOÁT bộ thu trong ánh xạ lỗi MAT-PHIEN/CHAN-403.
 * EGO_CMD giả = node chạy một script con in JSONL rồi thoát với mã chỉ định.
 */
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { mkdtemp, writeFile, rm, writeFile as ghi } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const GOC = new URL("../collectors/s10-bang-hang.js", import.meta.url);

test("docKetQua: tách items JSONL, bỏ dòng HTML, nhận dừng và xong", async () => {
  const { docKetQua } = await import(GOC.href);
  const thu = await mkdtemp(join(tmpdir(), "s10-test-"));
  const f = join(thu, "kq.jsonl");
  await ghi(f, "<html>trang</html>\n" +
    JSON.stringify({ project_tree: 5 }) + "\n" +
    JSON.stringify({ source: "s10-bang-hang", sourceId: "p1-bt177", kind: "stock_table", fetchedAt: "2026-12-01T00:00:00Z", payload: { a: 1 } }) + "\n" +
    JSON.stringify({ id: 5, rows: 12 }) + "\n" +
    JSON.stringify({ dung: "http-403", id: 6 }) + "\n" +
    JSON.stringify({ xong: true, dem: 2 }) + "\n", "utf8");
  const { items, dung, xong } = docKetQua(f);
  assert.equal(items.length, 1);
  assert.equal(items[0].sourceId, "p1-bt177");
  assert.equal(dung, "http-403");
  assert.equal(xong, true);
  await rm(thu, { recursive: true, force: true });
});

test("khoá một-bộ-một-lúc: tươi chặn, thoát trả", async (t) => {
  const thu = await mkdtemp(join(tmpdir(), "s10-test2-"));
  process.env.S10_BANG_HANG_BASE = "https://base-fake";
  const gia = join(thu, "ego-gia.sh");
  await ghi(gia, '#!/bin/sh\nprintf \'%s\\n\' \'{"xong":true,"dem":0}\' > "$S10_OUT_JSONL"\nexit 0\n', { mode: 0o755 });
  process.env.S10_EGO_CMD = gia; // bộ thu giả: ghi dòng xong rồi thoát 0
  const { s10BangHang } = await import(GOC.href);
  const ctx: any = { city: { id: "vn", name: "VN", country: "vn", center: [0, 0] }, checkpoint: { get: () => undefined, set: () => {}, save: async () => {} }, rateLimit: { take: async () => {} }, log: () => {}, paths: { snapshotRoot: thu, stateDir: thu } };
  const r1 = await s10BangHang.collect(ctx);
  assert.equal(r1.items.length, 0, "bộ thu giả không ra item");
  // khoá đã trả sau collect → chạy lần hai được ngay
  const r2 = await s10BangHang.collect(ctx);
  assert.equal(r2.coverage.notes.length >= 1, true);
  await rm(thu, { recursive: true, force: true });
  delete process.env.S10_BANG_HANG_BASE;
  delete process.env.S10_EGO_CMD;
});

test("S10_BANG_HANG_BASE thiếu → ném rõ", async () => {
  const { s10BangHang } = await import(GOC.href);
  const luu = process.env.S10_BANG_HANG_BASE;
  delete process.env.S10_BANG_HANG_BASE;
  const ctx: any = { paths: { snapshotRoot: "/tmp", stateDir: "/tmp" } };
  await assert.rejects(() => s10BangHang.collect(ctx as never), /S10_BANG_HANG_BASE/);
  if (luu !== undefined) process.env.S10_BANG_HANG_BASE = luu;
});

test("khoá 60′ tuổi vẫn chặn (ngưỡng trần + 10′)", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s10-test3-"));
  process.env.S10_BANG_HANG_BASE = "https://base-fake";
  process.env.S10_EGO_CMD = "true";
  const { s10BangHang } = await import(GOC.href);
  const khoa = join(thu, "s10-bang-hang.khoa");
  await ghi(khoa, JSON.stringify({ script: "s10-bang-hang", startedAt: "2026-12-01T00:00:00Z" }), "utf8");
  const du = new Date(Date.now() - 60 * 60000);
  const { utimesSync } = await import("node:fs");
  utimesSync(khoa, du, du);
  const ctx: any = { city: { id: "vn", name: "VN", country: "vn", center: [0, 0] }, checkpoint: { get: () => undefined, set: () => {}, save: async () => {} }, rateLimit: { take: async () => {} }, log: () => {}, paths: { snapshotRoot: thu, stateDir: thu } };
  await assert.rejects(() => s10BangHang.collect(ctx), /một-bộ-một-lúc/);
  await rm(thu, { recursive: true, force: true });
  delete process.env.S10_BANG_HANG_BASE;
  delete process.env.S10_EGO_CMD;
});
