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

// Phạm vi «trong vòng» của rào này là đúng các tệp mã PR #717 (hồ sơ thuoc-tinh-nguon-s06) đã đổi. Bản đầu quét mọi tệp mã
// của diff merge-base..HEAD, nên sau khi gộp nó chặn mọi nhánh về sau, kể cả DDL trên lược đồ tạm của DB thử (NG5 vòng 1).
// GS thu hẹp ngày 20/12 (sổ quyết định danh-ba-nguoi-len-cloud); regex và chiều đỏ giữ nguyên.
const TEP_HO_SO = Object.freeze([
  "agent/src/vocab.generated.ts",
  "app/src/components/listing/offer-body.tsx",
  "app/src/lib/offers-filters.ts",
  "app/src/lib/offers-public.ts",
  "app/src/lib/vocab.generated.ts",
  "pipeline/lib/dac-trung-s06.mjs",
  "pipeline/lib/nap-045.mjs",
  "pipeline/lib/vocab.generated.mjs",
  "pipeline/sync-cloud.mjs",
  "pipeline/transform-chotot.mjs",
  "scripts/suite-neu-doi.mjs",
]);
const laDongDdl = (l) => l.startsWith("+") && /api\.supabase\.com|ALTER TABLE|CREATE TABLE|DROP TABLE/i.test(l);

/** Dòng DDL đầu tiên mỗi tệp của hồ sơ trong diff; `diffCua(f)` trả chữ diff của tệp f. */
function dongDdlHoSo(tepDoi, diffCua) {
  const ra = [];
  for (const f of tepDoi.filter((x) => TEP_HO_SO.includes(x))) {
    const hit = diffCua(f).split("\n").find(laDongDdl);
    if (hit !== undefined) ra.push(`${f}: ${hit}`);
  }
  return ra;
}

test("diff nhánh không thêm lời gọi DDL hay Management API vào tệp mã của hồ sơ (không lệnh cloud nào chạy trong vòng)", () => {
  const base = execFileSync("git", ["merge-base", "HEAD", "origin/main"], { cwd: GOC, encoding: "utf8" }).trim();
  const tep = execFileSync("git", ["diff", "--name-only", base, "HEAD"], { cwd: GOC, encoding: "utf8" }).split("\n").filter(Boolean);
  const diffCua = (f) => execFileSync("git", ["diff", base, "HEAD", "--", f], { cwd: GOC, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  assert.deepEqual(dongDdlHoSo(tep, diffCua), [], "tệp của hồ sơ thêm lời gọi DDL hay Management API");
});

test("chiều đỏ: tệp của hồ sơ thêm ALTER TABLE thì rào đỏ; tệp ngoài hồ sơ không thuộc phạm vi rào", () => {
  const diff = { "pipeline/sync-cloud.mjs": "+  await exec(\"ALTER TABLE public.sale_offers ADD COLUMN x text\");", "pipeline/scripts/khac.mjs": "+ALTER TABLE t DISABLE TRIGGER g" };
  assert.deepEqual(dongDdlHoSo(Object.keys(diff), (f) => diff[f]), ["pipeline/sync-cloud.mjs: +  await exec(\"ALTER TABLE public.sale_offers ADD COLUMN x text\");"]);
  assert.deepEqual(dongDdlHoSo(["pipeline/sync-cloud.mjs"], () => "+// không có DDL"), []);
});
