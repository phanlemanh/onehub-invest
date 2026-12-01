/**
 * Test s07-danh-muc (0112-2 giai đoạn 2): driver mỏng — thiếu env ném rõ;
 * bộ chạy giả thoát 3/5 → coverage.notes mang mã + lý do; items luôn rỗng
 * (raw do bộ chạy tự ghi); tep wrapper được dọn.
 */
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const GOC = new URL("../collectors/s07-danh-muc.js", import.meta.url);

const ctxGia = (thu: string) => ({ city: { id: "vn", name: "VN", country: "vn", center: [0, 0] }, checkpoint: { get: () => undefined, set: () => {}, save: async () => {} }, rateLimit: { take: async () => {} }, log: () => {}, paths: { snapshotRoot: thu, stateDir: thu } });

test("thiếu env S07_STATE_DIR → ném rõ", async () => {
  const { s07DanhMuc } = await import(GOC.href);
  const luu = process.env.S07_STATE_DIR;
  delete process.env.S07_STATE_DIR;
  await assert.rejects(() => s07DanhMuc.collect(ctxGia("/tmp") as never), /S07_STATE_DIR/);
  if (luu !== undefined) process.env.S07_STATE_DIR = luu;
});

test("bộ chạy giả thoát 5 (bị chặn) → notes mang lý do, items rỗng, wrapper dọn", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s07-test-"));
  // chay-lo.js giả = tệp JS thoát 5
  await writeFile(join(thu, "chay-lo.js"), "// bộ chạy giả\n", "utf8");
  process.env.S07_STATE_DIR = thu;
  const gia = join(thu, "ego-gia.sh");
  await writeFile(gia, "#!/bin/sh\nexit $S07_FAKE_EXIT\n", { mode: 0o755 });
  process.env.S07_EGO_CMD = gia;
  process.env.S07_FAKE_EXIT = "5";
  const { s07DanhMuc } = await import(GOC.href);
  const { items, coverage } = await s07DanhMuc.collect(ctxGia(thu) as never);
  assert.equal(items.length, 0, "items rỗng — raw do bộ chạy tự ghi");
  assert.ok(coverage.notes.some((n: string) => /exit 5/.test(n)), coverage.notes.join(" | "));
  assert.equal(coverage.failed, 1);
  const con = (await import("node:fs")).readdirSync(tmpdir()).filter((f) => f.startsWith("s07-wrapper-"));
  assert.equal(con.length, 0, "wrapper đã dọn");
  await rm(thu, { recursive: true, force: true });
  delete process.env.S07_STATE_DIR;
  delete process.env.S07_EGO_CMD;
  delete process.env.S07_FAKE_EXIT;
});

test("bộ chạy giả thoát 3 (đang nghỉ) → không tính failed", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s07-test3-"));
  await writeFile(join(thu, "chay-lo.js"), "// bộ chạy giả\n", "utf8");
  process.env.S07_STATE_DIR = thu;
  const gia = join(thu, "ego-gia.sh");
  await writeFile(gia, "#!/bin/sh\nexit $S07_FAKE_EXIT\n", { mode: 0o755 });
  process.env.S07_EGO_CMD = gia;
  process.env.S07_FAKE_EXIT = "3";
  const { s07DanhMuc } = await import(GOC.href);
  const { coverage } = await s07DanhMuc.collect(ctxGia(thu) as never);
  assert.equal(coverage.failed, 0);
  assert.ok(coverage.notes.some((n: string) => /đang nghỉ cooldown/.test(n)));
  await rm(thu, { recursive: true, force: true });
  delete process.env.S07_STATE_DIR;
  delete process.env.S07_EGO_CMD;
  delete process.env.S07_FAKE_EXIT;
});
