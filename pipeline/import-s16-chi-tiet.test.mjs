// import-s16-chi-tiet.test.mjs — 0312-23 lần 2 điểm (4): scheduler nay ghi bản DỞ (dừng
// giữa chừng) với manifest.error — bộ nạp phải TỪ CHỐI bản dở như bản đủ (khuôn
// import-s09-danh-ba), kiểm TRƯỚC khi mở DB. Trên 5b91fe221 test này ĐỎ: docChiTietThuMuc
// chưa tồn tại và napChiTietThuMuc không kiểm manifest.error (bản dở nạp như bản đủ).
import { test } from "node:test";
import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { docChiTietThuMuc } from "./import-s16-chi-tiet.mjs";

function taoSnapshot({ error = undefined } = {}) {
  const thuMuc = mkdtempSync(join(tmpdir(), "s16-chi-tiet-nap-"));
  const item = {
    source: "s16-vinhomes-market", kind: "mngt-can-chi-tiet", sourceId: "da|ma1", fetchedAt: null,
    meta: { duAn: "da", khu: "khu-a", toa: "T1" },
    payload: { proj: "da", khu: "khu-a", tower: "T1", unitNumber: "ma1", areaUsing: 10 },
  };
  const buf = gzipSync(Buffer.from(JSON.stringify([item])));
  const files = [{ name: "items-0001.json.gz", sha256: createHash("sha256").update(buf).digest("hex"), bytes: buf.length }];
  writeFileSync(join(thuMuc, "items-0001.json.gz"), buf);
  const manifest = { snapshotId: "vn__s16-vinhomes-market__2026-12-03T000000000", source: "s16-vinhomes-market", schemaVersion: 14, city: "vn", files, ...(error ? { error } : {}) };
  writeFileSync(join(thuMuc, "manifest.json"), JSON.stringify(manifest));
  return thuMuc;
}

test("bản DỞ manifest.error → từ chối nạp TRƯỚC khi mở DB (khuôn import-s09)", () => {
  const thuMuc = taoSnapshot({ error: "bị chặn HTTP 403 sau 5 lời" });
  try {
    assert.throws(() => docChiTietThuMuc(thuMuc), /manifest ghi error/);
  } finally {
    rmSync(thuMuc, { recursive: true, force: true });
  }
});

test("bản đủ (không error) → docChiTietThuMuc trả items nguyên văn", () => {
  const thuMuc = taoSnapshot();
  try {
    const { items } = docChiTietThuMuc(thuMuc);
    assert.equal(items.length, 1);
    assert.equal(items[0].payload.unitNumber, "ma1");
  } finally {
    rmSync(thuMuc, { recursive: true, force: true });
  }
});
