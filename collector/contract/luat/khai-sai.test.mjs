// khai-sai.test.mjs — E9 BT4 lần 1 (claudedp-2512-8): bốn ca giả trên bản thu giả
// chứng các khai sai đã sửa: S03 tin thiếu người gửi ĐẠT; S09 quỹ căn không luôn mang
// duong/status ĐẠT; S09 quy-can payload null kèm meta.loi chữ khác rỗng ĐẠT; payload
// null không đủ điều kiện HỎNG.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { kiemSnapshot } from "../kiem.mjs";

const BANG_TEN = new Map([["s09-danh-ba", "S09"], ["s03-bai", "S03"]]);

function dungBan({ nguon, city, kind, version, items }) {
  const goc = mkdtempSync(join(tmpdir(), `khai-sai-${nguon.replace(/[^a-z0-9]/g, "")}-`));
  // khuôn tên thư mục: <thành phố>__<nguồn>__<giờ> — thành phố khớp khai city
  const ten = `${city}__${nguon}__${kind}-gia`;
  const tam = join(goc, ten);
  mkdirSync(tam, { recursive: true });
  const zip = gzipSync(Buffer.from(JSON.stringify(items)));
  const bam = createHash("sha256").update(zip).digest("hex");
  const m = {
    snapshotId: ten, city, source: nguon,
    startedAt: "2026-12-23T02:10:00.000Z", finishedAt: "2026-12-23T02:10:40.000Z",
    schemaVersion: version, counts: { items: items.length }, coverage: {},
    files: [{ name: "items-0001.json.gz", sha256: bam, bytes: zip.length }],
  };
  writeFileSync(join(tam, "items-0001.json.gz"), zip);
  writeFileSync(join(tam, "manifest.json"), JSON.stringify(m));
  return { tam, goc };
}

const doc = (r) => r.stdout.split("\n").filter((d) => d.startsWith("LỆCH")).join(" | ");

test("E9-a: S03 tin thiếu người gửi (ba trường null) → ĐẠT", () => {
  const items = [{
    source: "s03-bai", sourceId: "ma-1", kind: "post", fetchedAt: "2026-12-23T02:00:00.000Z",
    meta: { agent: "ag", city: "hn", group: "gr", kev: {}, ts: "2026-12-23T02:00:00.000Z" },
    payload: { agent_id: "a1", conversationId: null, group: "gr", text: "chữ bài", senderId: null, senderName: null, media: null },
  }];
  const b = dungBan({ nguon: "s03-bai", city: "hanoi", kind: "post", version: 6, items });
  const r = kiemSnapshot(b.tam, BANG_TEN);
  assert.equal(r.thoat, 0, `tin thiếu người gửi phải ĐẠT:\n${doc(r)}`);
  rmSync(b.goc, { recursive: true, force: true });
});

test("E9-b: S09 quỹ căn không luôn mang duong/status → ĐẠT", () => {
  const items = [{
    source: "s09-danh-ba", sourceId: "trang-0", kind: "quy-can", fetchedAt: "2026-12-23T02:00:00.000Z",
    meta: { duAnId: "da-1", trang: 0, size: 200, soCanNhan: 1, tongNguon: 1, loi: "" },
    payload: { data: [{ id: "c1" }], meta: { code: "200" } },
  }];
  const b = dungBan({ nguon: "s09-danh-ba", city: "vn", kind: "quy-can", version: 16, items });
  const r = kiemSnapshot(b.tam, BANG_TEN);
  assert.equal(r.thoat, 0, `quỹ căn không mang duong/status phải ĐẠT:\n${doc(r)}`);
  rmSync(b.goc, { recursive: true, force: true });
});

test("E9-c: S09 quy-can payload null kèm meta.loi chữ khác rỗng → ĐẠT", () => {
  const items = [{
    source: "s09-danh-ba", sourceId: "trang-1", kind: "quy-can", fetchedAt: "2026-12-23T02:00:00.000Z",
    meta: { duAnId: "da-1", trang: 1, size: 200, soCanNhan: 0, tongNguon: 0, loi: "trang không có căn" },
    payload: null,
  }];
  const b = dungBan({ nguon: "s09-danh-ba", city: "vn", kind: "quy-can", version: 16, items });
  const r = kiemSnapshot(b.tam, BANG_TEN);
  assert.equal(r.thoat, 0, `payload null đủ điều kiện phải ĐẠT:\n${doc(r)}`);
  rmSync(b.goc, { recursive: true, force: true });
});

test("E9-d: S09 quy-can payload null KHÔNG đủ điều kiện (loi rỗng) → HỎNG; loại khác payload null → HỎNG", () => {
  const items = [{
    source: "s09-danh-ba", sourceId: "trang-2", kind: "quy-can", fetchedAt: "2026-12-23T02:00:00.000Z",
    meta: { duAnId: "da-1", trang: 2, size: 200, soCanNhan: 0, tongNguon: 0, loi: "" },
    payload: null,
  }];
  const b = dungBan({ nguon: "s09-danh-ba", city: "vn", kind: "quy-can", version: 16, items });
  const r = kiemSnapshot(b.tam, BANG_TEN);
  assert.notEqual(r.thoat, 0, `payload null thiếu điều kiện phải HỎNG:
${doc(r)}`);
  assert.ok(doc(r).includes("meta.loi"), `phải gọi meta.loi:\n${doc(r)}`);
  rmSync(b.goc, { recursive: true, force: true });

  // loại khác (tang) payload null → vẫn HỎNG
  const items2 = [{
    source: "s09-danh-ba", sourceId: "toa-1", kind: "tang", fetchedAt: "2026-12-23T02:00:00.000Z",
    meta: { duAnId: "da-1", toaId: "t1", toaTen: "T1", duong: "đ", status: 200, loi: "" },
    payload: null,
  }];
  const b2 = dungBan({ nguon: "s09-danh-ba", city: "vn", kind: "tang", version: 16, items: items2 });
  const r2 = kiemSnapshot(b2.tam, BANG_TEN);
  assert.notEqual(r2.thoat, 0, "loại khác payload null phải HỎNG");
  rmSync(b2.goc, { recursive: true, force: true });
});
