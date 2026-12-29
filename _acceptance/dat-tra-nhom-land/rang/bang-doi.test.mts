/** PB44-AC-4 (dat-tra-nhom-land) — bảng loại căn của API (PROPERTY_SUB_TYPE) và của sổ (mappings.yaml property_sub_type) giống nhau từng mã. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { PROPERTY_SUB_TYPE } from "../../../data-api/src/contract/property.ts";

const GOC = new URL("../../../", import.meta.url);
const YAML = createRequire(new URL("pipeline/package.json", GOC))("yaml");
const so = YAML.parse(readFileSync(new URL("pipeline/mappings.yaml", GOC), "utf8")).api_extensions.property.property_sub_type as Record<string, string | null>;

type Bang = Readonly<Record<string, string | null>>;
const soat = (a: Bang, b: Bang) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => !(k in a) || !(k in b) || a[k] !== b[k]).map((k) => `PB44 hai bản bảng đổi lệch: ${k}`);

test("PB44-AC-4 hai bản bảng đổi: giống nhau, đất để trống", () => {
  assert.ok(Object.keys(so).length >= 6, "PB44 không đọc được bảng ở sổ");
  assert.deepEqual(soat(PROPERTY_SUB_TYPE, so), []);
  assert.equal(so.land, null, "PB44 sổ còn loại con cho đất");
  assert.deepEqual(soat({ ...PROPERTY_SUB_TYPE, land: "Unimproved Land" }, so), ["PB44 hai bản bảng đổi lệch: land"]);
});
