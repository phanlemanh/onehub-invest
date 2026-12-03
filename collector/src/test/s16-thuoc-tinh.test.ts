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

test("sinhScriptTrong: nhúng giá trị base/cookie, không còn chữ BASE(", async () => {
  const mod = await import(GOC.href);
  const s = (mod as any).sinhScriptTrong("https://base-fake", "ck-gia", "/tmp/state", 5, "/tmp/out.jsonl");
  assert.ok(!s.includes("BASE("), "không còn gọi BASE( trong script con");
  assert.ok(s.includes('"https://base-fake"'), "base nhúng giá trị");
  assert.ok(s.includes('"ck-gia"'), "cookie nhúng giá trị");
  // vòng 5: CK chỉ được dùng để TRUYỀN đối số (ck: CK), thân callback dùng
  // tenCookie — không tham chiếu biến ngoài ngữ cảnh trình duyệt
  for (const dong of (s as string).split("\n")) {
    if (dong.includes("CK") && !/\b(ck|tenCookie): CK\b/.test(dong) && !dong.includes("const CK =")) {
      assert.fail("CK dùng sai chỗ: " + dong.trim().slice(0, 100));
    }
  }
  assert.ok(!s.includes("\\s*"), "không còn \\s bị nuốt trong mẫu");

  // chạy THÂN callback thật (lấy từ script sinh ra) qua new Function với
  // document giả — xác minh token decode đúng mà không cần trình duyệt
  const dongCookie = (s as string).split("\n").find((d: string) => d.includes('document.cookie.split("; ")'));
  assert.ok(dongCookie, "thân callback có dòng lấy cookie");
  const loiCookie = dongCookie.trim();
  const fn = new Function("tenCookie", "document", loiCookie + "\nreturn ck ? decodeURIComponent(ck) : null;");
  const taiLieuGia = { cookie: "ck-gia=a%2Bb; khac=x" };
  assert.equal(fn("ck-gia", taiLieuGia), "a+b", "decode a%2Bb → a+b");
  assert.equal(fn("ten-khac", taiLieuGia), null, "tên cookie khác → không có token");
});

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

test("thiếu env S16_BASE / S16_COOKIE_NAME → ném rõ", async () => {
  const { s16ThuocTinh } = await import(GOC.href);
  const thu = await mkdtemp(join(tmpdir(), "s16-test3-"));
  const luuB = process.env.S16_BASE, luuC = process.env.S16_COOKIE_NAME;
  delete process.env.S16_BASE; delete process.env.S16_COOKIE_NAME;
  process.env.S16_THU_MUC = thu;
  const ctx: any = { paths: { snapshotRoot: thu, stateDir: thu } };
  await assert.rejects(() => s16ThuocTinh.collect(ctx as never), /S16_BASE/);
  process.env.S16_BASE = "https://base-fake";
  await assert.rejects(() => s16ThuocTinh.collect(ctx as never), /S16_COOKIE_NAME/);
  await rm(thu, { recursive: true, force: true });
  delete process.env.S16_THU_MUC; delete process.env.S16_BASE; delete process.env.S16_COOKIE_NAME;
});

test("bộ thu giả hết-việc → collect trả 0 item, notes ghi rõ", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s16-test2-"));
  // state tối thiểu: ket-qua rỗng (0 mã hợp lệ) → hàng đợi rỗng → hetViec
  await writeFile(join(thu, "ma-kich-ket-qua.jsonl"), "", "utf8");
  await writeFile(join(thu, "todo-9-du-an.json"), JSON.stringify({ todo: {} }), "utf8");
  await writeFile(join(thu, "da-lap-db.jsonl"), "", "utf8");
  process.env.S16_THU_MUC = thu;
  process.env.S16_BASE = "https://base-fake";
  process.env.S16_COOKIE_NAME = "ck-gia";
  process.env.S16_KHOA_TUOI_PHUT = "190";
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
  delete process.env.S16_BASE;
  delete process.env.S16_COOKIE_NAME;
  delete process.env.S16_KHOA_TUOI_PHUT;
});

test("bộ thu trong exit 1 → ném LOI (không trả im lặng)", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s16-loi-"));
  process.env.S16_THU_MUC = thu;
  process.env.S16_BASE = "https://base-fake";
  process.env.S16_COOKIE_NAME = "ck-gia";
  const gia = join(thu, "ego-gia.sh");
  await writeFile(gia, '#!/bin/sh\nprintf \'%s\\n\' \'{"xong":true}\' > "$S16_OUT_JSONL"\nexit 1\n', { mode: 0o755 });
  process.env.S16_EGO_CMD = gia;
  const { s16ThuocTinh } = await import(GOC.href);
  const ctx: any = { city: { id: "vn", name: "VN", country: "vn", center: [0, 0] }, checkpoint: { get: () => undefined, set: () => {}, save: async () => {} }, rateLimit: { take: async () => {} }, log: () => {}, paths: { snapshotRoot: thu, stateDir: thu } };
  await assert.rejects(() => s16ThuocTinh.collect(ctx), /LOI: bộ thu trong thoát 1/);
  await rm(thu, { recursive: true, force: true });
  delete process.env.S16_THU_MUC;
  delete process.env.S16_BASE;
  delete process.env.S16_COOKIE_NAME;
  delete process.env.S16_EGO_CMD;
});

// 0312-23 mở lại điểm (5): S16 cùng lớp lỗi mất item với S10 — collect() ném
// (mã 4/5/mã lạ) phải ĐÍNH items + coverage để scheduler ghi phần đã thu.
test("collect() thật: ego giả thoát 4 → ném MAT-PHIEN kèm phần đã thu", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s16-collect-"));
  process.env.S16_THU_MUC = thu;
  process.env.S16_BASE = "https://base-fake";
  process.env.S16_COOKIE_NAME = "ck-gia";
  const gia = join(thu, "ego-gia.sh");
  await writeFile(gia, `#!/bin/sh
cat >> "$S16_OUT_JSONL" <<'J'
{"source":"s16-mngt","kind":"mngt-can-chi-tiet","sourceId":"da|ma1","fetchedAt":"2026-12-03T00:00:00Z","meta":{"duAn":"da"},"payload":{"a":1}}
J
exit 4
`, { mode: 0o755 });
  process.env.S16_EGO_CMD = gia;
  const { s16ThuocTinh } = await import(GOC.href);
  const ctx: any = { city: { id: "vn", name: "VN", country: "vn", center: [0, 0] }, checkpoint: { get: () => undefined, set: () => {}, save: async () => {} }, rateLimit: { take: async () => {} }, log: () => {}, paths: { snapshotRoot: thu, stateDir: thu } };
  try {
    await assert.rejects(() => s16ThuocTinh.collect(ctx), (e: any) =>
      e?.MAT_PHIEN === true && Array.isArray(e?.items) && e.items.length === 1 && e?.coverage && e.coverage.methods["property-prepare"] === 1,
      "thoát 4 phải ném MAT-PHIEN kèm 1 item đã thu + coverage",
    );
  } finally {
    await rm(thu, { recursive: true, force: true });
    delete process.env.S16_THU_MUC;
    delete process.env.S16_BASE;
    delete process.env.S16_COOKIE_NAME;
    delete process.env.S16_EGO_CMD;
  }
});
