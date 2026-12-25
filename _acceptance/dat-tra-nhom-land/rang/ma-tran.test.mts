/**
 * PB44-AC-3 (dat-tra-nhom-land) — bảng loại hình của cây so với bảng ở commit mốc: chỉ hai ô đất đổi, loại lạ không thành đất.
 * Không chạm DB. Ma trận 15 ô đọc qua API nằm ở data-api/test/listing-reso.test.ts (PB2-AC-4), chay.sh ma-tran chạy cả hai.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { loaiHinh as cuaCay } from "../../../data-api/src/contract/listing.ts";
import { napMoc } from "./moc-cu.mjs";

type Ham = (kind: string, loai: string | null) => { propertyType: string | null; propertySubType: string | null };
const cuaMoc = ((await napMoc("src/contract/listing.ts")) as { loaiHinh: Ham }).loaiHinh;

const LOAI = ["apartment", "house", "land", "commercial", "room", "unknown", null];
const O: [string, string | null][] = [...["sale", "rent_lt"].flatMap((k) => LOAI.map((l): [string, string | null] => [k, l])), ["rent_st", null]];
const DAT = ["sale × land", "rent_lt × land"];
const ten = ([k, l]: [string, string | null]) => `${k} × ${l}`;

/** Ô khác mốc mà không phải đất, và ô đất chưa đổi. */
function soatO(ham: Ham): string[] {
  return O.flatMap((o) => {
    const doi = JSON.stringify(ham(...o)) !== JSON.stringify(cuaMoc(...o));
    if (doi && !DAT.includes(ten(o))) return [`PB44 đổi ngoài ô đất: ${ten(o)}`];
    return !doi && DAT.includes(ten(o)) ? [`PB44 ô đất chưa đổi: ${ten(o)}`] : [];
  });
}
function soatLoaiLa(ham: Ham): string[] {
  return ["sale", "rent_lt"].flatMap((k) => [null, "unknown", "kho_xuong"].filter((l) => ham(k, l).propertyType === "Land").map((l) => `PB44 loại lạ bị trả thành đất: ${k} × ${l}`));
}

test("PB44-AC-3 ma trận: đúng hai ô đất đổi so với mốc", () => {
  assert.equal(O.length, 15);
  assert.deepEqual(soatO(cuaCay), []);
  for (const k of ["sale", "rent_lt"]) assert.deepEqual(cuaCay(k, "land"), { propertyType: "Land", propertySubType: null });
  // Chiều đỏ: mã ở mốc, và bản đổi thêm ô mặt bằng cho thuê.
  assert.deepEqual(soatO(cuaMoc), DAT.map((o) => `PB44 ô đất chưa đổi: ${o}`));
  const doiThem: Ham = (k, l) => (k === "rent_lt" && l === "commercial" ? { propertyType: "Land", propertySubType: null } : cuaCay(k, l));
  assert.deepEqual(soatO(doiThem), ["PB44 đổi ngoài ô đất: rent_lt × commercial"]);
});

test("PB44-AC-3 loại trống, chưa rõ, ngoài sổ không thành đất", () => {
  assert.deepEqual(soatLoaiLa(cuaCay), []);
  const roiVeDat: Ham = (k, l) => (l === "kho_xuong" ? { propertyType: "Land", propertySubType: null } : cuaCay(k, l));
  assert.deepEqual(soatLoaiLa(roiVeDat), ["PB44 loại lạ bị trả thành đất: sale × kho_xuong", "PB44 loại lạ bị trả thành đất: rent_lt × kho_xuong"]);
});
