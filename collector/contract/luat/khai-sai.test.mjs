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

  // Loại khác, hay phiên bản khác: có lỗi, đủ meta đúng kiểu mà vẫn HỎNG, và chỉ vì payload.
  const chung = { duAnId: "da-1", duong: "đ", status: 200, loi: "http 500" };
  const quyCan = { ...chung, trang: 2, size: 200, soCanNhan: 0, tongNguon: 0 };
  for (const [kind, version, meta] of [
    ["tang", 16, { ...chung, toaId: "t1", toaTen: "T1", soTang: 1 }],
    ["toa", 16, { ...chung, duAnTen: "D", soToa: 1 }],
    ["can-cao-tang", 16, { ...chung, toaId: "t1", toaTen: "T1", tangId: "g1", tangTen: "G1", soCan: 0 }],
    ["quy-can", 15, quyCan],
  ]) {
    const x = dungBan({ nguon: "s09-danh-ba", city: "vn", kind, version, items: [{ source: "s09-danh-ba", sourceId: "m-1", kind, fetchedAt: "2026-12-23T02:00:00.000Z", meta, payload: null }] });
    const rx = kiemSnapshot(x.tam, BANG_TEN);
    assert.notEqual(rx.thoat, 0, `${kind}@${version}: payload null phải HỎNG`);
    assert.match(doc(rx), /payload/, `${kind}@${version}`);
    assert.doesNotMatch(doc(rx), /: meta |meta\./, `${kind}@${version}: chỉ được hỏng vì payload:\n${doc(rx)}`);
    rmSync(x.goc, { recursive: true, force: true });
  }
});

test("E9-e: payload null có lỗi nhưng meta sai kiểu, null hay thiếu → HỎNG, nêu đủ trường", () => {
  const items = [{
    source: "s09-danh-ba", sourceId: "trang-3", kind: "quy-can", fetchedAt: "2026-12-23T02:00:00.000Z",
    meta: { duAnId: null, trang: "x", size: 200, soCanNhan: 0, loi: "http 500" }, payload: null,
  }];
  const b = dungBan({ nguon: "s09-danh-ba", city: "vn", kind: "quy-can", version: 16, items });
  const r = kiemSnapshot(b.tam, BANG_TEN);
  assert.notEqual(r.thoat, 0, "meta hỏng phải HỎNG dù payload được miễn");
  assert.deepEqual([...doc(r).matchAll(/'(\w+)'/g)].map((x) => x[1]).filter((t) => t in items[0].meta || t === "tongNguon").sort(), ["duAnId", "tongNguon", "trang"], doc(r));
  rmSync(b.goc, { recursive: true, force: true });
});
