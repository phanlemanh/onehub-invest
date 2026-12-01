/**
 * Test s16-thuoc-tinh (0112-2 giai đoạn 2): docKetQua tách items/dừng/hết-việc;
 * thiếu env state → ném rõ; bộ thu giả (EGO_CMD) ghi hàng-đợi-rỗng → hetViec.
 * Env state S16 tạm trỏ thư mục test có đủ tệp state giả.
 */
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { mkdtemp, writeFile, rm, chmod } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const GOC = new URL("../collectors/s16-thuoc-tinh.js", import.meta.url);

test("docKetQua: tách items/dung/hetViec/hangDoi khỏi JSONL", async () => {
  const { docKetQua } = await import(GOC.href);
  const thu = await mkdtemp(join(tmpdir(), "s16-test-"));
  const f = join(thu, "kq.jsonl");
  await writeFile(f, [
    JSON.stringify({ hangDoi: 7 }),
    JSON.stringify({ source: "s16-mngt", sourceId: "p|u", kind: "mngt-can-chi-tiet", fetchedAt: "2026-12-01T00:00:00Z", meta: {}, payload: {} }),
    JSON.stringify({ hetViec: true }),
    JSON.stringify({ xong: true }),
  ].join("\n"), "utf8");
  const { items, hetViec, xong, hangDoi } = docKetQua(f);
  assert.equal(items.length, 1);
  assert.equal(items[0].sourceId, "p|u");
  assert.equal(hetViec, true);
  assert.equal(xong, true);
  assert.equal(hangDoi, 7);
  await rm(thu, { recursive: true, force: true });
});

test("thiếu env S16_THU_MUC → ném rõ", async () => {
  const { s16ThuocTinh } = await import(GOC.href);
  const luu = process.env.S16_THU_MUC;
  delete process.env.S16_THU_MUC;
  const ctx: any = { paths: { snapshotRoot: "/tmp", stateDir: "/tmp" } };
  await assert.rejects(() => s16ThuocTinh.collect(ctx as never), /S16_THU_MUC/);
  if (luu !== undefined) process.env.S16_THU_MUC = luu;
});

test("bộ thu giả hết-việc → collect trả 0 item, notes ghi rõ", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s16-test2-"));
  // state tối thiểu: ket-qua rỗng (0 mã hợp lệ) → hàng đợi rỗng → hetViec
  await writeFile(join(thu, "ma-kich-ket-qua.jsonl"), "", "utf8");
  await writeFile(join(thu, "todo-9-du-an.json"), JSON.stringify({ todo: {} }), "utf8");
  await writeFile(join(thu, "da-lap-db.jsonl"), "", "utf8");
  process.env.S16_THU_MUC = thu;
  const gia = join(thu, "ego-gia.sh");
  await writeFile(gia, '#!/bin/sh\nprintf \'%s\\n\' \'{"hangDoi":0}\' \'{"hetViec":true}\' \'{"xong":true}\' > "$S16_OUT_JSONL"\nexit 0\n', { mode: 0o755 });
  process.env.S16_EGO_CMD = gia;
  const { s16ThuocTinh } = await import(GOC.href);
  const ctx: any = { city: { id: "vn", name: "VN", country: "vn", center: [0, 0] }, checkpoint: { get: () => undefined, set: () => {}, save: async () => {} }, rateLimit: { take: async () => {} }, log: () => {}, paths: { snapshotRoot: thu, stateDir: thu } };
  const { items, coverage } = await s16ThuocTinh.collect(ctx);
  assert.equal(items.length, 0);
  assert.ok(coverage.notes.some((n: string) => /hàng đợi rỗng/.test(n)));
  await rm(thu, { recursive: true, force: true });
  delete process.env.S16_THU_MUC;
  delete process.env.S16_EGO_CMD;
});
