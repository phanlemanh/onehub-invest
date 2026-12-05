// danh-ba-chi-ops.test.mjs — DN4 danh-ba-len-cloud: mã S16 lấy bằng đăng nhập lên cloud CHỈ cho /ops (Mạnh gõ ở phiên P4 05/12
// «DN4: mã S16 đăng nhập lên cloud chỉ /ops — đồng ý»; sổ _acceptance/danh-ba-len-cloud/decisions.jsonl).
// Mã S16 chỉ nằm trong bí danh vật thể, lên cloud dưới tên registry_object_aliases (RENAME của pipeline/sync-cloud.mjs). Thước:
//   1. trong app/src và data-api/src, chỉ tệp dưới vùng Ops được nhắc tên bảng ấy;
//   2. tên cloud của bí danh khác «registry_aliases» — data-api mở đường danh bạ khi có bảng tên đó (danhBaCoMat), nên trên cloud nó
//      vẫn trả 503 thay vì đọc mã nguồn.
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
