/**
 * PB43-AC-8 (so-nha-khong-ra-ngoai) — tài liệu API nói đúng điều `streetName` trả: đã bỏ số nhà, số ngõ, có thể null.
 * Test thuần: DATABASE_URL trỏ địa chỉ không ai nghe, không câu truy vấn nào chạy.
 *   cd data-api && node --import tsx --test test/ten-duong-hop-dong.test.ts
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

process.env.DATABASE_URL = "postgres://127.0.0.1:1/pb43_khong_dung";
delete process.env.DATA_API_KEYS;
process.env.NODE_ENV = "test";
const { default: app } = await import("../src/app.js");
const README = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../README.md"), "utf8");

/** Dòng bảng khoá Listing của README có `streetName`. */
const dongReadme = (s: string) => s.slice(s.indexOf("#### Listing")).split("\n").find((l) => l.startsWith("| `") && l.includes("`streetName`")) ?? "";
function soatReadme(s: string): string[] {
  const d = dongReadme(s), loi: string[] = [];
  if (/as written on the listing/i.test(d)) loi.push("PB43 README còn hứa nguyên văn");
  // Dò chữ thì câu phủ định cũng khớp, nên câu «NOT removed», «never null» bị bắt riêng.
  if (!/house numbers and alley numbers[^.;|]*removed/i.test(d) || /\bnot\b[^.;|]*removed|never/i.test(d)) loi.push("PB43 README chưa nói bỏ số nhà, số ngõ");
  if (!/`null`/.test(d)) loi.push("PB43 README chưa nói có thể null");
  return loi;
}
function soatMoTa(moTa: string): string[] {
  const loi: string[] = [];
  if (!/bỏ số nhà(?: và|,) số ngõ/.test(moTa) || /(?:chưa|không) bỏ|không bao giờ/.test(moTa)) loi.push("PB43 openapi chưa nói bỏ số nhà, số ngõ");
  if (!/null/.test(moTa)) loi.push("PB43 openapi chưa nói có thể null");
  return loi;
}

test("PB43-AC-8 openapi và README nói đúng về streetName", async () => {
  const doc = (await (await app.request("/openapi.json")).json()) as any;
  const p = doc.components?.schemas?.Listing?.properties?.streetName;
  assert.ok(p, "PB43 openapi thiếu streetName");
  // Đọc riêng câu mô tả: kiểu của trường luôn có chữ null nên không được tính là lời nói.
  assert.deepEqual(soatMoTa(p.description ?? ""), []);
  assert.deepEqual(soatReadme(README), []);
  // Chiều đỏ: dòng README trước hàng này, đặt lại vào đúng chỗ.
  const cu = README.replace(dongReadme(README), "| `buildingName`, `unitFloorLocation`, `streetName` | BuildingName, UnitFloorLocation, StreetName (text as written on the listing) | — |");
  assert.ok(soatReadme(cu).includes("PB43 README còn hứa nguyên văn"));
  assert.ok(soatReadme(README.replace(dongReadme(README), dongReadme(README).replace(/removed/i, "NOT removed"))).includes("PB43 README chưa nói bỏ số nhà, số ngõ"));
  assert.equal(soatMoTa("chưa bỏ số nhà và số ngõ; không bao giờ null").length, 1);
  assert.equal(soatMoTa("tên đường trên tin (street_raw)").length, 2);
  assert.deepEqual(soatMoTa("đã bỏ số nhà, giữ số ngõ; null khi không có"), ["PB43 openapi chưa nói bỏ số nhà, số ngõ"]);
  assert.deepEqual(soatMoTa((p.description as string).replace(/null/g, "trống")), ["PB43 openapi chưa nói có thể null"]);
});
