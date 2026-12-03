/**
 * Test s09-quy-can (claudedp-0112-2 giai đoạn 2): quét trang TỪ 0, payload
 * nguyên văn, item rỗng vẫn ghi, 403 → ném tiền tố CHAN-, trần lời.
 * Env tầng A cô lập trong test (S09_CHANNEL_BASE + TSV tạm), fetch giả.
 */
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const GOC = new URL("../collectors/s09-quy-can.js", import.meta.url);

test("s09-quy-can: quét trang từ 0 tới đủ total, payload nguyên văn, item rỗng vẫn ghi", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s09-quy-can-test-"));
  const tsv = join(thu, "du-an.tsv");
  await writeFile(tsv, "id\tten\tslug\ttinh\nid-A\tA\ta\tHN\nid-B\tB\tb\tHN\n", "utf8");
  process.env.S09_CHANNEL_BASE = "https://channel-fake";
  process.env.S09_QUY_CAN_DU_AN = tsv;
  process.env.S09_EP_INVENTORIES = "/fake-ep";
  process.env.S09_EP_BODY_MAU = '{"pid":[<id>],"loai":"G"}';
  delete process.env.S09_QUY_CAN_GIOI_HAN;

  const cacLoi = await import(GOC.href);
  const { s09QuyCan } = await import(GOC.href);
  void cacLoi;

  const cacLoiGoi: string[] = [];
  const origFetch = globalThis.fetch;
  globalThis.fetch = (async (url: string | URL, init?: RequestInit) => {
    const u = String(url) + " " + String(init?.body ?? "");
    cacLoiGoi.push(u);
    void u; // phân lời theo thứ tự gọi (trang 0 → 1)
    const goiA = cacLoiGoi.filter((x) => x.includes("page=0")).length;
    if (goiA === 1 && cacLoiGoi.length <= 2) {
      return new Response(JSON.stringify({ code: 200, data: [{ ma: 1 }, { ma: 2 }], meta: { total: 3 } }), { status: 200 });
    }
    if (u.includes("page=1")) {
      return new Response(JSON.stringify({ code: 200, data: [{ ma: 3 }], meta: { total: 3 } }), { status: 200 });
    }
    return new Response(JSON.stringify({ code: 200, data: [], meta: { total: 0 } }), { status: 200 });
  }) as typeof fetch;

  const ctx = { city: { id: "vn", name: "VN", country: "vn", center: [0, 0] }, checkpoint: { get: () => undefined, set: () => {}, save: async () => {} }, rateLimit: { take: async () => {} }, log: () => {}, paths: { snapshotRoot: thu, stateDir: thu } };
  try {
    const { items, coverage } = await s09QuyCan.collect(ctx as never);
    assert.equal(cacLoiGoi[0].includes("page=0"), true, "trang đầu là 0");
    assert.ok(items.length >= 3, "mỗi phản hồi một item kể cả rỗng");
    assert.equal(items[0].kind, "quy-can");
    assert.deepEqual((items[0].payload as { data: unknown[] }).data, [{ ma: 1 }, { ma: 2 }], "payload nguyên văn");
    assert.ok(cacLoiGoi.some((u) => u.includes('"pid":["id-A"]')), "mẫu body đã thay <id>");
    assert.ok(coverage.methods["ep-danh-muc-can"] >= 3);
  } finally {
    globalThis.fetch = origFetch;
    await rm(thu, { recursive: true, force: true });
  }
});

test("s09-quy-can: 403 → ném tiền tố CHAN-403 (CLI ánh xạ mã thoát)", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s09-quy-can-test2-"));
  const tsv = join(thu, "du-an.tsv");
  await writeFile(tsv, "id\tten\nid-A\tA\n", "utf8");
  process.env.S09_CHANNEL_BASE = "https://channel-fake";
  process.env.S09_QUY_CAN_DU_AN = tsv;
  process.env.S09_EP_INVENTORIES = "/fake-ep";
  process.env.S09_EP_BODY_MAU = '{"pid":[<id>],"loai":"G"}';
  const { s09QuyCan } = await import(GOC.href);
  const origFetch = globalThis.fetch;
  globalThis.fetch = (async () => new Response("blocked", { status: 403 })) as typeof fetch;
  const ctx = { city: { id: "vn", name: "VN", country: "vn", center: [0, 0] }, checkpoint: { get: () => undefined, set: () => {}, save: async () => {} }, rateLimit: { take: async () => {} }, log: () => {}, paths: { snapshotRoot: thu, stateDir: thu } };
  try {
    await assert.rejects(() => s09QuyCan.collect(ctx as never), /CHAN-403/);
  } finally {
    globalThis.fetch = origFetch;
    await rm(thu, { recursive: true, force: true });
  }
});

test("s09-quy-can: trần lời đếm CẢ lần thử lại (0312-24) — 1 lời chính với 1 lần mạng lỗi = 2 lần gửi, dừng ở trần 1", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s09-quy-can-test3-"));
  const tsv = join(thu, "du-an.tsv");
  await writeFile(tsv, "id\tten\nid-A\tA\nid-B\tB\n", "utf8");
  process.env.S09_CHANNEL_BASE = "https://channel-fake";
  process.env.S09_QUY_CAN_DU_AN = tsv;
  process.env.S09_EP_INVENTORIES = "/fake-ep";
  process.env.S09_EP_BODY_MAU = '{"pid":[<id>],"loai":"G"}';
  process.env.S09_QUY_CAN_GIOI_HAN = "1";
  const { s09QuyCan } = await import(GOC.href);
  const origFetch = globalThis.fetch;
  let soGui = 0;
  globalThis.fetch = (async () => {
    soGui++;
    if (soGui === 1) throw new TypeError("fetch failed (mạng)"); // thử lại 1 lần sau 5s
    return new Response(JSON.stringify({ code: 200, data: [{ ma: 1 }], meta: { total: 1 } }), { status: 200 });
  }) as typeof fetch;
  const ctx = { city: { id: "vn", name: "VN", country: "vn", center: [0, 0] }, checkpoint: { get: () => undefined, set: () => {}, save: async () => {} }, rateLimit: { take: async () => {} }, log: () => {}, paths: { snapshotRoot: thu, stateDir: thu } };
  try {
    const { items, coverage } = await s09QuyCan.collect(ctx as never);
    assert.equal(soGui, 2, "1 lời chính tiêu 2 lần gửi HTTP (1 thử lại)");
    assert.equal(coverage.methods["ep-danh-muc-can"], 2, "trần đếm tổng lần gửi (soGui)");
    assert.equal(items.length, 1, "trần 1 lời → chỉ dự án A, không qua dự án B");
  } finally {
    globalThis.fetch = origFetch;
    delete process.env.S09_QUY_CAN_GIOI_HAN;
    await rm(thu, { recursive: true, force: true });
  }
});
