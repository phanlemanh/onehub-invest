// thuoc-tinh-s06-cloud.test.mjs — E6 của TS1 (thuoc-tinh-nguon-s06), AC-9: đường lên cloud chuẩn bị sẵn, không chạy.
// Test thuần, không chạm DB: đọc CLOUD_ALLOW, tệp DDL cloud và tờ áp của hồ sơ; rà diff nhánh không thêm lời gọi cloud vào mã.
import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { CLOUD_ALLOW, PII_EXCLUDE, SOURCE_EXCLUDE } from "../sync-cloud.mjs";

const GOC = join(import.meta.dirname, "..", "..");
const HO_SO = join(GOC, "_acceptance", "thuoc-tinh-nguon-s06", "ap-cloud");
const COT = ["direction_faces", "furnished", "documents_available"];
const DDL = readFileSync(join(HO_SO, "169_cloud_sale_offers.sql"), "utf8");
const AP = readFileSync(join(HO_SO, "ap.md"), "utf8");

/** Câu SQL của tệp (bỏ chú thích dòng), mỗi câu một phần tử, đã gộp khoảng trắng. */
const cauCua = (sql) => sql.replace(/--.*$/gm, "").split(";").map((c) => c.replace(/\s+/g, " ").trim()).filter(Boolean);
const ADD = /^ALTER TABLE public\.sale_offers ADD COLUMN IF NOT EXISTS ([a-z_]+) text$/;

/** Soát tệp DDL: trả {la: câu không phải ADD COLUMN đúng khuôn, cot: cột đã thêm}. */
function soatDdl(sql) {
  const cau = cauCua(sql);
  return { la: cau.filter((c) => !ADD.test(c)), cot: cau.map((c) => ADD.exec(c)?.[1]).filter(Boolean) };
}

test("ba cột mới nằm trong CLOUD_ALLOW.sale_offers, không nằm trong danh sách loại", () => {
  for (const c of COT) {
    assert.ok(CLOUD_ALLOW.sale_offers.includes(c), `CLOUD_ALLOW.sale_offers thiếu ${c}`);
    assert.ok(![...(PII_EXCLUDE.sale_offers ?? []), ...(SOURCE_EXCLUDE.sale_offers ?? [])].includes(c), `${c} nằm trong danh sách loại`);
  }
});

test("tệp DDL cloud chỉ có ADD COLUMN IF NOT EXISTS cho đúng ba cột trên public.sale_offers", () => {
  const { la, cot } = soatDdl(DDL);
  assert.deepEqual(la, [], `câu lạ trong tệp DDL: ${la.join(" | ")}`);
  assert.deepEqual([...cot].sort(), [...COT].sort());
});

test("chiều đỏ: tệp DDL có thêm câu khác ADD COLUMN thì soát in đúng câu ấy", () => {
  for (const cay of [
    "GRANT SELECT ON public.sale_offers TO anon;",
    "ALTER TABLE public.sale_offers DROP COLUMN seller_phone;",
    "UPDATE public.sale_offers SET furnished = 'x';",
  ]) {
    const { la } = soatDdl(`${DDL}\n${cay}\n`);
    assert.deepEqual(la, [cay.replace(/;$/, "")], cay);
  }
  // Thêm một cột thứ tư đúng khuôn: câu không lạ, nhưng tập cột lệch.
  const { cot } = soatDdl(`${DDL}\nALTER TABLE public.sale_offers ADD COLUMN IF NOT EXISTS view text;`);
  assert.notDeepEqual([...cot].sort(), [...COT].sort());
});

test("tờ áp cloud đủ năm mục và trích nguyên văn lời Hỏi-2", () => {
  for (const muc of ["## Lệnh áp", "## Số chạy thử", "## Sao lưu trước", "## Cách lùi", "## Lệnh kiểm sau"]) {
    assert.ok(AP.includes(muc), `ap.md thiếu mục ${muc}`);
  }
  assert.ok(AP.includes("«có, áp sau khi gộp theo tờ áp»"), "ap.md thiếu lời Hỏi-2 nguyên văn");
  assert.match(AP, /DROP COLUMN IF EXISTS direction_faces/, "cách lùi phải bỏ đúng ba cột");
  for (const c of COT) assert.ok(AP.includes(c), `ap.md không nhắc ${c}`);
});

test("diff nhánh không thêm lời gọi DDL hay Management API vào tệp mã (không lệnh cloud nào chạy trong vòng)", () => {
  const laTepMa = (f) => /\.(mjs|cjs|js|ts|tsx|sh)$/.test(f) && !f.startsWith("_acceptance/")
    && !/(^|\/)(tests?|__tests__|fixtures?)\//.test(f) && !/\.(test|itest|spec)\.[a-z]+$/.test(f);
  const laDongDdl = (l) => l.startsWith("+") && /api\.supabase\.com|ALTER TABLE|CREATE TABLE|DROP TABLE/i.test(l);
  const base = execFileSync("git", ["merge-base", "HEAD", "origin/main"], { cwd: GOC, encoding: "utf8" }).trim();
  const tep = execFileSync("git", ["diff", "--name-only", base, "HEAD"], { cwd: GOC, encoding: "utf8" }).split("\n").filter(Boolean).filter(laTepMa);
  for (const f of tep) {
    const hit = execFileSync("git", ["diff", base, "HEAD", "--", f], { cwd: GOC, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 })
      .split("\n").find(laDongDdl);
    assert.equal(hit, undefined, `${f} thêm lời gọi DDL hay Management API: ${hit}`);
  }
});
