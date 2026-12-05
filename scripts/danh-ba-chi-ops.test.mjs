// danh-ba-chi-ops.test.mjs — DN4 danh-ba-len-cloud: mã S16 lấy bằng đăng nhập lên cloud CHỈ cho /ops (Mạnh gõ ở phiên GS 05/12 11:14:22Z, ROADMAP mục 73
// «DN4: mã S16 đăng nhập lên cloud chỉ /ops — đồng ý»; sổ _acceptance/danh-ba-len-cloud/decisions.jsonl).
// Mã S16 chỉ nằm trong bí danh vật thể, lên cloud dưới tên registry_object_aliases (RENAME của pipeline/sync-cloud.mjs). Thước:
//   1. trong app/src và data-api/src, chỉ tệp dưới vùng Ops được nhắc tên bảng ấy;
//   2. tên cloud của bí danh khác «registry_aliases» — data-api mở đường danh bạ khi có bảng tên đó (danhBaCoMat), nên trên cloud nó
//      vẫn trả 503 thay vì đọc mã nguồn;
//   3. bốn bảng danh bạ (buildings, stacks, units, registry_aliases) không có người đọc MỚI ngoài vùng Ops: tệp ngoài vùng đọc một bảng
//      (FROM/JOIN/to_regclass) mà không có trong DOC_CO_SAN là đỏ. DOC_CO_SAN ghi đúng tệp, đúng bảng, lý do — người đọc có từ trước DN4.
// Chạy: node --test scripts/danh-ba-chi-ops.test.mjs (thuần, không DB).
import { strict as assert } from "node:assert";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";

const GOC = join(import.meta.dirname, "..");
const BANG_OPS = "registry_object_aliases";
/** Vùng được đọc bảng chỉ /ops: mã của các trang /ops/** và thư viện riêng của chúng. */
export const VUNG_OPS = ["app/src/app/ops/", "app/src/components/ops/", "app/src/lib/ops/"];

/** Bốn bảng danh bạ vật thể lên cloud ở DN4 (tên máy thu). */
export const BON_BANG = ["buildings", "stacks", "units", "registry_aliases"];
/**
 * Người đọc có từ trước DN4 ngoài vùng Ops — tệp → bảng được đọc, kèm lý do. Không mục nào đọc mã S16: mã nằm ở bí danh kind
 * `ma_nguon`, lên cloud tên registry_object_aliases, nên câu đọc `registry_aliases` của các tệp này trên cloud không thấy bảng.
 */
export const DOC_CO_SAN = Object.freeze({
  // CG14 (Invest): tên toà = bí danh kind 'ten'; buildings chỉ để biết khoá toà có thật.
  "app/src/lib/deals-toa.ts": ["buildings", "registry_aliases"],
  // data-api: tên toà kind 'ten'; chạy ở máy thu, trên cloud không có bảng registry_aliases.
  "data-api/src/lib/ten-toa.ts": ["registry_aliases"],
  // data-api route danh bạ: mở khi danhBaCoMat() thấy registry_aliases và field_assertions — trên cloud không có, trả 503.
  "data-api/src/routes/properties.ts": ["buildings", "registry_aliases", "units"],
});

/** Bảng trong `bang` mà mã `src` đọc (FROM/JOIN, có hay không `public.`, hoặc to_regclass). */
export function bangDoc(src, bang = BON_BANG) {
  return bang.filter((t) => new RegExp(`\\b(?:FROM|JOIN)\\s+(?:public\\.)?"?${t}"?\\b|to_regclass\\('(?:public\\.)?${t}'\\)`, "i").test(src));
}

/** Đọc bốn bảng ngoài vùng Ops mà DOC_CO_SAN không cho: ["<tệp>: <bảng>"]. */
export function docMoiNgoaiOps(cay = ["app/src", "data-api/src"], goc = GOC, choPhep = DOC_CO_SAN) {
  const ra = [];
  for (const c of cay) {
    for (const p of tep(join(goc, c))) {
      const r = relative(goc, p);
      if (VUNG_OPS.some((v) => r.startsWith(v))) continue;
      for (const t of bangDoc(readFileSync(p, "utf8"))) if (!(choPhep[r] ?? []).includes(t)) ra.push(`${r}: ${t}`);
    }
  }
  return ra.sort();
}

function tep(goc) {
  const ra = [];
  const di = (d) => {
    for (const f of readdirSync(d)) {
      if (f === "node_modules" || f.startsWith(".")) continue;
      const p = join(d, f);
      if (statSync(p).isDirectory()) di(p);
      else if (/\.(ts|tsx|mjs|js|sql)$/.test(f)) ra.push(p);
    }
  };
  di(goc);
  return ra;
}

/** Tệp ngoài vùng Ops nhắc tên bảng chỉ /ops: [đường tương đối gốc kho]. `cay` = các thư mục quét. */
export function ngoaiVungOps(cay = ["app/src", "data-api/src"], goc = GOC) {
  const ra = [];
  for (const c of cay) {
    for (const p of tep(join(goc, c))) {
      const r = relative(goc, p);
      if (VUNG_OPS.some((v) => r.startsWith(v))) continue;
      if (readFileSync(p, "utf8").includes(BANG_OPS)) ra.push(r);
    }
  }
  return ra.sort();
}

test("DN4-S16/chi-ops: ngoài vùng Ops không tệp nào đọc registry_object_aliases", () => {
  assert.deepEqual(ngoaiVungOps(), [], "tệp Invest hay data-api đọc bảng mang mã S16 đăng nhập");
});

test("DN4-S16/chi-ops: đối chứng — tệp cấy ngoài vùng Ops bị nêu tên, tệp trong vùng không", async () => {
  const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const g = mkdtempSync(join(tmpdir(), "dn4-chi-ops-"));
  try {
    for (const [d, f] of [["app/src/app/(app)/x", "page.tsx"], ["app/src/lib/ops/registry", "doc.ts"], ["data-api/src/routes", "p.ts"]]) {
      mkdirSync(join(g, d), { recursive: true });
      writeFileSync(join(g, d, f), `const q = "SELECT value FROM ${BANG_OPS}";\n`);
    }
    assert.deepEqual(ngoaiVungOps(undefined, g), ["app/src/app/(app)/x/page.tsx", "data-api/src/routes/p.ts"]);
  } finally {
    rmSync(g, { recursive: true, force: true });
  }
});

test("DN4-S16/chi-ops: bí danh lên cloud không mang tên registry_aliases — data-api giữ 503 trên cloud", async () => {
  const sc = await import(pathToFileURL(join(GOC, "pipeline/sync-cloud.mjs")).href);
  assert.ok(sc.FILL.includes("registry_aliases"), "tiền đề: bí danh vật thể có trong FILL");
  assert.equal(sc.RENAME("registry_aliases"), BANG_OPS, "tên cloud của bí danh phải là registry_object_aliases");
  assert.ok(!sc.FILL.map(sc.RENAME).includes("registry_aliases"), "một bảng FILL lên cloud dưới tên registry_aliases");
  const api = readFileSync(join(GOC, "data-api/src/routes/properties.ts"), "utf8");
  assert.match(api, /to_regclass\('public\.registry_aliases'\)/, "danhBaCoMat của data-api phải còn đòi registry_aliases");
  const { BANG_CHI_OPS_S16 } = await import(pathToFileURL(join(GOC, "pipeline/lib/s16-soat.mjs")).href);
  assert.deepEqual([...BANG_CHI_OPS_S16], [BANG_OPS], "bộ soát S16 chỉ miễn đúng bảng chỉ /ops");
});

test("DN4-S16/chi-ops: bốn bảng danh bạ không có người đọc mới ngoài vùng Ops", () => {
  assert.deepEqual(docMoiNgoaiOps(), [], "tệp Invest hay data-api mới đọc bảng danh bạ vật thể — chỉ /ops được đọc (ROADMAP mục 73)");
  // Danh sách cho phép không được thừa: mỗi mục phải còn là người đọc thật, không thì gỡ.
  for (const [f, bang] of Object.entries(DOC_CO_SAN)) {
    assert.deepEqual(bangDoc(readFileSync(join(GOC, f), "utf8")).sort(), [...bang].sort(), `DOC_CO_SAN lệch với mã của ${f}`);
  }
});

test("DN4-S16/chi-ops: đối chứng — tệp mới ngoài vùng Ops đọc bốn bảng thì đỏ, trong vùng Ops hay chỉ nhắc tên thì không", async () => {
  const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const g = mkdtempSync(join(tmpdir(), "dn4-bon-bang-"));
  try {
    const cay = [
      ["app/src/lib", "moi.ts", "SELECT 1 FROM public.units u JOIN stacks s USING (stack_key)"],
      ["app/src/lib/ops", "doc.ts", "SELECT 1 FROM buildings"],
      ["data-api/src/routes", "r.ts", "SELECT to_regclass('public.buildings')"],
      ["app/src/lib", "chi-nhac.ts", "// units và buildings chỉ là chữ trong chú thích"],
      ["app/src/lib", "deals-toa.ts", "SELECT 1 FROM buildings; SELECT 1 FROM units"],
    ];
    for (const [d, f, x] of cay) {
      mkdirSync(join(g, d), { recursive: true });
      writeFileSync(join(g, d, f), x);
    }
    assert.deepEqual(docMoiNgoaiOps(undefined, g, { "app/src/lib/deals-toa.ts": ["buildings"] }),
      ["app/src/lib/deals-toa.ts: units", "app/src/lib/moi.ts: stacks", "app/src/lib/moi.ts: units", "data-api/src/routes/r.ts: buildings"]);
  } finally {
    rmSync(g, { recursive: true, force: true });
  }
});
