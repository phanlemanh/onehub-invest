/**
 * Test 0112-2 vòng 2: snapshot do scheduler THẬT tạo (fixture fetch/ego) được
 * bộ nạp tương ứng NHẬN ở bước kiểm manifest — s09 (nguồn s09-danh-ba, schema
 * 16) và s16 (nguồn s16-*, schema 14, sha256 từng tệp).
 * CONDUCT_WINDOW=off để scheduler không skip ngoài cửa sổ.
 */
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.CONDUCT_WINDOW = "off";

test("scheduler thật: snapshot s09-danh-ba schema 16 — bộ nạp S09 nhận (nguồn + schema)", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s09-sched-"));
  const tsv = join(thu, "du-an.tsv");
  await writeFile(tsv, "id\tten\tslug\ttinh\nid-A\tA\ta\tHN\n", "utf8");
  process.env.S09_CHANNEL_BASE = "https://channel-fake";
  process.env.S09_QUY_CAN_DU_AN = tsv;
  process.env.S09_EP_INVENTORIES = "/fake-ep";
  process.env.S09_EP_BODY_MAU = '{"pid":[<id>],"loai":"G"}';
  const { s09QuyCan } = await import("../collectors/s09-quy-can.js");
  const { runCollector } = await import("../core/scheduler.js");
  const origFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ code: 200, data: [{ ma: 1 }], meta: { total: 1 } }), { status: 200 })) as typeof fetch;
  try {
    await runCollector({ city: { id: "vn", name: "VN", country: "vn", center: [0, 0] }, collector: s09QuyCan, snapshotRoot: thu, stateDir: thu });
    const ten = readdirSync(join(thu, "vn")).find((n: string) => n.startsWith("vn__s09-danh-ba__"));
    assert.ok(ten, "đã sinh snapshot");
    const m = JSON.parse(readFileSync(join(thu, "vn", ten, "manifest.json"), "utf8"));
    assert.equal(m.source, "s09-danh-ba", "nguồn đúng bộ nạp S09 đòi");
    assert.equal(m.schemaVersion, 16, "schema 16 trong khoảng bộ nạp nhận");
  } finally {
    globalThis.fetch = origFetch;
    delete process.env.S09_CHANNEL_BASE;
    delete process.env.S09_QUY_CAN_DU_AN;
    delete process.env.S09_EP_INVENTORIES;
    delete process.env.S09_EP_BODY_MAU;
    await rm(thu, { recursive: true, force: true });
  }
});

test("scheduler thật: snapshot s16-thuoc-tinh schema 14 — bộ nạp chi-tiet nhận (s16-* + sha256)", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s16-sched-"));
  process.env.S16_THU_MUC = thu;
  const gia = join(thu, "ego-gia.sh");
  await writeFile(gia, '#!/bin/sh\nprintf \'%s\\n\' \'{"source":"s16-mngt","sourceId":"p|u1","kind":"mngt-can-chi-tiet","fetchedAt":"2026-12-01T02:00:00Z","meta":{},"payload":{}}\' \'{"xong":true}\' > "$S16_OUT_JSONL"\nexit 0\n', { mode: 0o755 });
  process.env.S16_EGO_CMD = gia;
  process.env.S16_BASE = "https://base-fake";
  const { s16ThuocTinh } = await import("../collectors/s16-thuoc-tinh.js");
  const { runCollector } = await import("../core/scheduler.js");
  try {
    await runCollector({ city: { id: "vn", name: "VN", country: "vn", center: [0, 0] }, collector: s16ThuocTinh, snapshotRoot: thu, stateDir: thu });
    const ten = readdirSync(join(thu, "vn")).find((n: string) => n.startsWith("vn__s16-thuoc-tinh__"));
    assert.ok(ten, "đã sinh snapshot");
    const m = JSON.parse(readFileSync(join(thu, "vn", ten, "manifest.json"), "utf8"));
    assert.equal(m.schemaVersion, 14, "schema 14 bộ nạp chi-tiet nhận");
    assert.ok(String(m.source).startsWith("s16-"), "nguồn s16-*");
    assert.ok((m.files ?? []).every((f: any) => f.sha256 && f.bytes > 0), "từng tệp có sha256+bytes");
    assert.ok((m.files ?? []).some((f: any) => /^items-\d+\.json\.gz$/.test(f.name)), "có tệp items");
  } finally {
    delete process.env.S16_THU_MUC;
    delete process.env.S16_EGO_CMD;
    delete process.env.S16_BASE;
    await rm(thu, { recursive: true, force: true });
  }
});
