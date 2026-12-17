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

test("s09-quy-can: trần 1 — lời chính mạng lỗi cũng KHÔNG thử lại (tổng gửi 1, không vượt trần; 0312-23 lần 2)", async () => {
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
    if (soGui === 1) throw new TypeError("fetch failed (mạng)"); // hết ngân sách → không thử lại
    return new Response(JSON.stringify({ code: 200, data: [{ ma: 1 }], meta: { total: 1 } }), { status: 200 });
  }) as typeof fetch;
  const ctx = { city: { id: "vn", name: "VN", country: "vn", center: [0, 0] }, checkpoint: { get: () => undefined, set: () => {}, save: async () => {} }, rateLimit: { take: async () => {} }, log: () => {}, paths: { snapshotRoot: thu, stateDir: thu } };
  try {
    const { items, coverage } = await s09QuyCan.collect(ctx as never);
    assert.equal(soGui, 1, "trần 1 → tổng gửi đúng 1 (thử lại nằm trong trần)");
    assert.equal(coverage.methods["ep-danh-muc-can"], 1, "trần đếm tổng lần gửi (soGui)");
    assert.equal(items.length, 1, "item rỗng (loi) vẫn ghi cho dự án A");
  } finally {
    globalThis.fetch = origFetch;
    delete process.env.S09_QUY_CAN_GIOI_HAN;
    await rm(thu, { recursive: true, force: true });
  }
});

// 0312-23 MỞ LẠI LẦN 2: nguồn giả LỖI LIÊN TIẾP (mọi lời đều mạng lỗi) — đếm số lời
// THẬT, trần 1, 2, 150: tổng lần gửi KHÔNG BAO GIỜ quá trần; đỏ trên 5b91fe221
// (goiMotLan thử lại không biết ngân sách → trần 1 gửi 2).
for (const trần of [1, 2, 150]) {
  test(`s09 trần ${trần} + nguồn lỗi liên tiếp — tổng gửi <= trần`, async () => {
    const thu = await mkdtemp(join(tmpdir(), "s09-tran-"));
    const tsv = join(thu, "du-an.tsv");
    await writeFile(tsv, "id\tten\nid-A\tA\nid-B\tB\n", "utf8");
    process.env.S09_CHANNEL_BASE = "https://channel-fake";
    process.env.S09_QUY_CAN_DU_AN = tsv;
    process.env.S09_EP_INVENTORIES = "/fake-ep";
    process.env.S09_EP_BODY_MAU = '{"pid":[<id>],"loai":"G"}';
    process.env.S09_QUY_CAN_GIOI_HAN = String(trần);
    const { s09QuyCan } = await import(GOC.href);
    const origFetch = globalThis.fetch;
    let soGui = 0;
    globalThis.fetch = (async () => { soGui++; throw new TypeError("fetch failed (lỗi liên tiếp)"); }) as typeof fetch;
    const ctx = { city: { id: "vn", name: "VN", country: "vn", center: [0, 0] }, checkpoint: { get: () => undefined, set: () => {}, save: async () => {} }, rateLimit: { take: async () => {} }, log: () => {}, paths: { snapshotRoot: thu, stateDir: thu } };
    try {
      const { coverage } = await s09QuyCan.collect(ctx as never);
      assert.ok(soGui <= trần, `tổng gửi ${soGui} phải <= trần ${trần}`);
      assert.equal(coverage.methods["ep-danh-muc-can"], soGui, "methods đếm đúng tổng gửi thật");
    } finally {
      globalThis.fetch = origFetch;
      delete process.env.S09_QUY_CAN_GIOI_HAN;
      await rm(thu, { recursive: true, force: true });
    }
  });
}

test("s09 403 → ném CHAN-403 ĐÍNH phần đã thu (err.items) cho scheduler ghi snapshot", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s09-403-"));
  const tsv = join(thu, "du-an.tsv");
  await writeFile(tsv, "id\tten\nid-A\tA\nid-B\tB\n", "utf8");
  process.env.S09_CHANNEL_BASE = "https://channel-fake";
  process.env.S09_QUY_CAN_DU_AN = tsv;
  process.env.S09_EP_INVENTORIES = "/fake-ep";
  process.env.S09_EP_BODY_MAU = '{"pid":[<id>],"loai":"G"}';
  delete process.env.S09_QUY_CAN_GIOI_HAN;
  const { s09QuyCan } = await import(GOC.href);
  const origFetch = globalThis.fetch;
  let goiThu = 0;
  globalThis.fetch = (async () => {
    goiThu++;
    if (goiThu === 1) return new Response(JSON.stringify({ code: 200, data: [{ ma: 1 }], meta: { total: 1 } }), { status: 200 });
    return new Response("blocked", { status: 403 }); // dự án B chạm 403
  }) as typeof fetch;
  const ctx = { city: { id: "vn", name: "VN", country: "vn", center: [0, 0] }, checkpoint: { get: () => undefined, set: () => {}, save: async () => {} }, rateLimit: { take: async () => {} }, log: () => {}, paths: { snapshotRoot: thu, stateDir: thu } };
  try {
    await assert.rejects(() => s09QuyCan.collect(ctx as never), (e: any) =>
      /^CHAN-403/.test(String(e?.message)) && Array.isArray(e?.items) && e.items.length === 1 && e?.coverage
      && String(e.coverage.notes.join(" ")).includes("id-B"),
      "403 phải ném kèm item dự án A đã thu + coverage notes nêu dự án B chưa thu",
    );
  } finally {
    globalThis.fetch = origFetch;
    await rm(thu, { recursive: true, force: true });
  }
});

test("s09 chạm trần → coverage notes ghi rõ dự án chưa thu (không hiểu nhầm hết căn)", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s09-cat-"));
  const tsv = join(thu, "du-an.tsv");
  await writeFile(tsv, "id\tten\nid-A\tA\nid-B\tB\nid-C\tC\n", "utf8");
  process.env.S09_CHANNEL_BASE = "https://channel-fake";
  process.env.S09_QUY_CAN_DU_AN = tsv;
  process.env.S09_EP_INVENTORIES = "/fake-ep";
  process.env.S09_EP_BODY_MAU = '{"pid":[<id>],"loai":"G"}';
  process.env.S09_QUY_CAN_GIOI_HAN = "1";
  const { s09QuyCan } = await import(GOC.href);
  const origFetch = globalThis.fetch;
  globalThis.fetch = (async () => new Response(JSON.stringify({ code: 200, data: [{ ma: 1 }], meta: { total: 1 } }), { status: 200 })) as typeof fetch;
  const ctx = { city: { id: "vn", name: "VN", country: "vn", center: [0, 0] }, checkpoint: { get: () => undefined, set: () => {}, save: async () => {} }, rateLimit: { take: async () => {} }, log: () => {}, paths: { snapshotRoot: thu, stateDir: thu } };
  try {
    const { coverage } = await s09QuyCan.collect(ctx as never);
    const chuoiNotes = coverage.notes.join(" ");
    assert.ok(chuoiNotes.includes("id-B") && chuoiNotes.includes("id-C"), `notes phải liệt kê dự án chưa thu: ${chuoiNotes}`);
    assert.ok(chuoiNotes.includes("trần"), "notes phải nói rõ cắt vì trần");
  } finally {
    globalThis.fetch = origFetch;
    delete process.env.S09_QUY_CAN_GIOI_HAN;
    await rm(thu, { recursive: true, force: true });
  }
});

// 0312-23 LẦN 3 điểm (3): soLoi khai 0 không bao giờ tăng — dự án lỗi mạng/5xx
// vẫn failed 0, meta.loi 5xx là null, notes không nêu dự án hỏng. Phải đếm vào
// failed + notes; đỏ trên 728802fb0.
test("s09 5xx → coverage.failed tăng + notes nêu dự án hỏng + meta.loi không null", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s09-5xx-"));
  const tsv = join(thu, "du-an.tsv");
  await writeFile(tsv, "id\tten\nid-A\tA\nid-B\tB\n", "utf8");
  process.env.S09_CHANNEL_BASE = "https://channel-fake";
  process.env.S09_QUY_CAN_DU_AN = tsv;
  process.env.S09_EP_INVENTORIES = "/fake-ep";
  process.env.S09_EP_BODY_MAU = '{"pid":[<id>],"loai":"G"}';
  delete process.env.S09_QUY_CAN_GIOI_HAN;
  const { s09QuyCan } = await import(GOC.href);
  const origFetch = globalThis.fetch;
  let goiThu = 0;
  globalThis.fetch = (async () => {
    goiThu++;
    if (goiThu === 1) return new Response(JSON.stringify({ code: 200, data: [{ ma: 1 }], meta: { total: 1 } }), { status: 200 });
    return new Response("server error", { status: 500 }); // dự án B 5xx
  }) as typeof fetch;
  const ctx = { city: { id: "vn", name: "VN", country: "vn", center: [0, 0] }, checkpoint: { get: () => undefined, set: () => {}, save: async () => {} }, rateLimit: { take: async () => {} }, log: () => {}, paths: { snapshotRoot: thu, stateDir: thu } };
  try {
    const { items, coverage } = await s09QuyCan.collect(ctx as never);
    assert.ok(coverage.failed >= 1, `coverage.failed phải đếm dự án hỏng (thực tế ${coverage.failed})`);
    assert.ok(coverage.notes.join(" ").includes("id-B"), "notes phải nêu dự án hỏng id-B");
    const itB = items.find((x: any) => x.sourceId === "id-B");
    assert.ok(itB, "dự án B vẫn có item (payload nguyên văn kể cả 5xx)");
    assert.ok(itB.meta?.loi, "meta.loi của 5xx phải khác null");
  } finally {
    globalThis.fetch = origFetch;
    await rm(thu, { recursive: true, force: true });
  }
});

test("s09 mạng lỗi cả 3 lần thử lại → failed tăng + notes nêu dự án hỏng", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s09-mang-"));
  const tsv = join(thu, "du-an.tsv");
  await writeFile(tsv, "id\tten\nid-A\tA\nid-B\tB\n", "utf8");
  process.env.S09_CHANNEL_BASE = "https://channel-fake";
  process.env.S09_QUY_CAN_DU_AN = tsv;
  process.env.S09_EP_INVENTORIES = "/fake-ep";
  process.env.S09_EP_BODY_MAU = '{"pid":[<id>],"loai":"G"}';
  delete process.env.S09_QUY_CAN_GIOI_HAN;
  const { s09QuyCan } = await import(GOC.href);
  const origFetch = globalThis.fetch;
  let goiThu = 0;
  globalThis.fetch = (async () => {
    goiThu++;
    if (goiThu === 1) return new Response(JSON.stringify({ code: 200, data: [{ ma: 1 }], meta: { total: 1 } }), { status: 200 });
    throw new TypeError("fetch failed (mạng)");
  }) as typeof fetch;
  const ctx = { city: { id: "vn", name: "VN", country: "vn", center: [0, 0] }, checkpoint: { get: () => undefined, set: () => {}, save: async () => {} }, rateLimit: { take: async () => {} }, log: () => {}, paths: { snapshotRoot: thu, stateDir: thu } };
  try {
    const { coverage } = await s09QuyCan.collect(ctx as never);
    assert.ok(coverage.failed >= 1, "mạng lỗi cả 3 lần cũng phải đếm failed");
    assert.ok(coverage.notes.join(" ").includes("id-B"), "notes phải nêu dự án hỏng id-B");
  } finally {
    globalThis.fetch = origFetch;
    await rm(thu, { recursive: true, force: true });
  }
});
