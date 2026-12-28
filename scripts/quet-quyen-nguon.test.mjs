// quet-quyen-nguon.test.mjs — BT11 (AC-8): không chỗ nào tự ghi nguồn nào được hiện ngoài sổ `source_rights`. Chạy ở CI, chặn gộp.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bam, docMien, doiChieu, khoa, loiBao, quet, quetChu } from "./quet-quyen-nguon.mjs";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CHO = quet(GOC), MIEN = docMien(GOC);
const LOI_RA = "app/src/lib/bt11-cay.ts", NAP = "pipeline/import-bt11-cay.mjs";
const BT11B = ["db/migrations/164_project_public_profiles.sql", "db/migrations/173_danh_ba_len_cloud.sql", "db/migrations/181_ban_chieu_bo_so_bu.sql", "pipeline/lib/s16-soat.mjs", "pipeline/sync-cloud.mjs"];

test("BT11-AC-8 cây hiện tại: không chỗ khai quyền ngoài sổ, mọi miễn có lý do và còn khớp", () => {
  const kq = doiChieu(CHO, MIEN);
  assert.equal(loiBao(kq), "");
  assert.deepEqual([...new Set(kq.bt11b.map((m) => m.path))].sort(), BT11B);
  const dem = (ds) => ds.reduce((n, m) => n + m.so_lan, 0);
  assert.equal(dem(kq.bt11b) + dem(kq.khac), CHO.length);
  console.log(`BT11-AC-8 chỗ khai quyền ngoài sổ: ${kq.la.length} · BT11b: ${dem(kq.bt11b)} · lý do khác: ${dem(kq.khac)}`);
});

test("BT11-AC-8 bốn dạng ghi cứng, ở lối ra và ở tệp nạp: đỏ, nêu tệp:dòng, chỉ chỗ khai", () => {
  const CAY = ['const a = x.source !== "S02";', "const b = `o.source <> ALL(ARRAY['S02', 'S08'])`;", 'const c = ["S03", "S06"];', "const d = `source IN ('S03', 'S05')`;"];
  let n = 0;
  for (const p of [LOI_RA, NAP]) for (const dong of CAY) {
    const la = quetChu(p, `// dòng đầu "S02", "S08"\n\n${dong}\n`);
    assert.deepEqual(la.map((c) => [c.path, c.line, c.dong]), [[p, 3, dong]]);
    const bao = loiBao(doiChieu([...CHO, ...la], MIEN));
    const mau = JSON.stringify({ path: p, dong, so_lan: 1, loai: "khac", ly_do: "" });
    assert.equal(bao, [
      `${p}:3  ${dong}`,
      "  là quyền hiển thị thì đọc từ sổ bằng `sourcesAllowed(loại, mặt)`, sổ ở `pipeline/mappings.yaml` khối `source_rights`",
      "  vì lý do khác thì thêm mục này vào `scripts/quet-quyen-nguon.mien.json`:",
      `  ${mau}`,
      `  dòng có tên nguồn thật thì thay "dong" bằng "bam":"${bam(dong)}"`,
      "Chạy lại: node --test scripts/quet-quyen-nguon.test.mjs",
    ].join("\n"));
    // Mục dán được: điền lý do là xanh, để trống là đỏ.
    assert.match(loiBao(doiChieu([...CHO, ...la], [...MIEN, JSON.parse(mau)])), /thiếu lý do/);
    assert.equal(loiBao(doiChieu([...CHO, ...la], [...MIEN, { ...JSON.parse(mau), ly_do: "thử" }])), "");
    // Khai bằng băm thì cũng xanh, và lời báo không nhắc lại chữ của dòng.
    const { dong: _, ...bo } = JSON.parse(mau);
    assert.equal(loiBao(doiChieu([...CHO, ...la], [...MIEN, { ...bo, bam: bam(dong), ly_do: "thử" }])), "");
    assert.ok(!loiBao(doiChieu(CHO, [...MIEN, { ...bo, bam: bam(dong), ly_do: "thử" }])).includes(dong));
    n++;
  }
  assert.equal(n, 8);
});

test("BT11-AC-8 viết tay lại danh sách nguồn ẩn vào chính tệp lối ra của cổng, API: đỏ đúng tệp ấy", () => {
  const RA = {
    "app/src/lib/offers-public.ts": ['sourcesAllowed("listings", "portal")', '["S03", "S05", "S06"]'],
    "data-api/src/routes/listings.ts": ["taoListingsRoute(SOURCE_RIGHTS)", 'taoListingsRoute(["S02", "S08"])'],
  };
  for (const [p, [a, b]] of Object.entries(RA)) {
    const chu = readFileSync(path.join(GOC, p), "utf8");
    assert.equal(chu.split(a).length, 2, `${p}: không còn chỗ đọc sổ để cấy`);
    const sau = CHO.filter((c) => c.path !== p).concat(quetChu(p, chu.replace(a, () => b)));
    assert.deepEqual(doiChieu(sau, MIEN).la.map((c) => c.path), [p]);
    // Thêm một danh sách mà không đụng chỗ đọc sổ cũng đỏ.
    assert.deepEqual(doiChieu([...CHO.filter((c) => c.path !== p), ...quetChu(p, `${chu}\nconst x = ["S02", "S08"];\n`)], MIEN).la.map((c) => c.path), [p]);
  }
});

test("BT11-AC-8 chọn đúng một nguồn: đỏ ở lối ra, bỏ qua ở tệp nạp; kiểm khuôn mã và chú thích không tính", () => {
  const mot = 'if (o.source === "S03") f();';
  assert.equal(quetChu(LOI_RA, mot).length, 1);
  assert.equal(quetChu(NAP, mot).length, 0);
  assert.equal(quetChu(LOI_RA, 'const s = new Set(["S01"]);').length, 1);
  for (const lanh of ["const re = /^S[0-9]{2}$/;", '// nguồn "S02", "S08"', "/* \"S02\",\n \"S08\" */", "const x = PERIODS[0];"]) assert.deepEqual(quetChu(LOI_RA, lanh), [], lanh);
  assert.deepEqual(quetChu("db/migrations/999_x.sql", "-- lùi: source IN ('S03', 'S05')\nSELECT 1;"), []);
  // Danh sách xuống dòng vẫn thấy, tính ở dòng của mã đầu.
  assert.deepEqual(quetChu(NAP, 'const x = [\n  "S03",\n  "S05",\n];').map((c) => c.line), [2]);
});

test("BT11-AC-8 «/*», «//» trong chuỗi, khuôn chữ, biểu thức chính quy không mở chú thích; chú thích thật vẫn bỏ", () => {
  const DS = 'const x = ["S03", "S06"];';
  for (const truoc of ['const d = "GET /docs/*";', "const d = '/a/*' + \"it's\";", "const d = `${goc}/*`;", "const d = `a ${b ? `/*${c}` : \"}\"} d`;", "const re = /\\/\\*[\"'`]/;", 'const u = "x //y";'])
    assert.deepEqual(quetChu(NAP, `${truoc}\n${DS}\nconst z = 1; /* hết */\n`).map((c) => c.line), [2], truoc);
  assert.deepEqual(quetChu(LOI_RA, `return <p>Don't</p>;\n${DS}`).map((c) => c.line), [2]);
  assert.deepEqual(quetChu("db/migrations/999_x.sql", "SELECT '/*';\nSELECT source IN ('S03', 'S05'); /* 'S01', 'S02' */").map((c) => c.line), [2]);
  assert.deepEqual(quetChu(NAP, "const q = `SELECT 1\n  -- nguồn 'S03', 'S05'\n`;\n/* `\n \"S03\", \"S05\" */"), []);
});

test("BT11-AC-8 các cách viết khác của cùng một luật: đỏ ở mọi nơi hoặc chỉ ở lối ra, đúng như khai", () => {
  const MOI_NOI = ['const q = "o.source IS DISTINCT FROM \'S02\'";', "x.source !== `S02`;", "const an = { S02: true };", 'const an = { "S02": false };', 'const ds = "S02,S08".split(",");',
    "const q = \"source = ANY('{S03,S06}')\";", '![\"S02\"].includes(x);', '!(x.source === "S02");', 'x === "S03" || x === "S10";', "const q = \"source = 'S03' OR source = 'S10'\";", "const q = \"source NOT LIKE 'S02%'\";"];
  const CHI_LOI_RA = ['an.add("S02");', "const q = \"source IS NOT DISTINCT FROM 'S03'\";", "const q = \"source LIKE 'S03%'\";", "const q = \"source = ANY('{S03}')\";"];
  for (const d of MOI_NOI) for (const p of [LOI_RA, NAP]) assert.equal(quetChu(p, d).length, 1, `${p}: ${d}`);
  for (const d of CHI_LOI_RA) assert.deepEqual([LOI_RA, NAP].map((p) => quetChu(p, d).length), [1, 0], d);
  for (const lanh of ['const nhan = { S02: "Hiệu chuẩn" };', 'const chu = "S03 và S06 là nguồn tin";', "case \"S0x\": f();"]) assert.deepEqual(quetChu(LOI_RA, lanh), [], lanh);
});

test("BT11-AC-8 miễn không lý do, thừa, sai loại, sai số lần: đỏ", () => {
  const sua = (f) => { const m = structuredClone(MIEN); f(m); return loiBao(doiChieu(CHO, m)); };
  assert.match(sua((m) => { m[0].ly_do = " "; }), /thiếu lý do/);
  assert.match(sua((m) => { m[0].loai = "x"; }), /loại «x» lạ/);
  assert.match(sua((m) => m.push({ path: LOI_RA, dong: "không có", so_lan: 1, loai: "khac", ly_do: "thử" })), /khai 1 lần, thấy 0/);
  assert.match(sua((m) => { m[0].so_lan++; }), /khai \d+ lần, thấy \d+/);
  assert.match(sua((m) => m.push(m[0])), /khai hai lần/);
  assert.ok(sua((m) => m.splice(0, 1)).startsWith(`${MIEN[0].path}:`), "bỏ một miễn thì chỗ ấy phải hiện lại");
});

/** Chỗ ghi quyền của mã trước vòng, theo bảng phủ ca §4 của thiết kế: tệp → các dòng, viết trước. Q3 dòng 100 là nhánh thuê ngắn hạn luôn trả S01. */
const Q = {
  Q1: { "pipeline/mappings.yaml": [1133] },
  Q2: { "app/src/lib/offers-filters.ts": [2, 10, 12], "app/src/lib/offers-public.ts": [9, 53] },
  Q3: { "data-api/src/routes/listings.ts": [7, 100, 379], "data-api/src/app.ts": [7, 70] },
  Q4: { "data-api/src/routes/listings.ts": [240] },
  Q5: { "pipeline/anh-cong-khai.mjs": [57, 191] },
  Q6: { "pipeline/lib/dien-tich-suy-ra.mjs": [326] },
  Q7: { "app/src/components/ops/collections/collections-tiles.tsx": [49], "app/src/components/ops/collections/collections-view.tsx": [67, 158], "app/src/components/ops/collections/feeds-grid.tsx": [34] },
  Q8: { "data-api/src/lib/ten-toa.ts": [7] },
};
const SHA = path.join(GOC, "_acceptance/quyen-dung-cua-nguon-mot-cho/rang/goc.txt");
const sha = existsSync(SHA) ? readFileSync(SHA, "utf8").trim() : "";
let coGoc = false;
try { execFileSync("git", ["-C", GOC, "cat-file", "-e", `${sha}^{commit}`], { stdio: "ignore" }); coGoc = true; } catch { /* bản clone nông */ }

test("BT11-AC-8 đối chứng: mã trước vòng nêu đủ Q1–Q8", { skip: coGoc ? false : "bản clone không có commit trước vòng" }, () => {
  const d = mkdtempSync(path.join(tmpdir(), "bt11-quet-"));
  try {
    const goi = execFileSync("git", ["-C", GOC, "archive", sha, "--", "app/src", "data-api/src", "agent/src", "pipeline", "db/migrations"], { maxBuffer: 1 << 29 });
    execFileSync("tar", ["-C", d, "-xf", "-"], { input: goi });
    const truoc = quet(d);
    const mienNay = new Set(MIEN.map(khoa));
    for (const [q, tep] of Object.entries(Q)) for (const [p, dong] of Object.entries(tep)) {
      const thay = truoc.filter((c) => c.path === p && (q === "Q4") === (c.dang === "trả ảnh không hỏi quyền"));
      assert.deepEqual(thay.map((c) => c.line), dong, `${q}: ${p}`);
      console.log(`BT11-AC-8 ${q} ${p}: ${thay.map((c) => c.line).join(", ")}`);
    }
    assert.ok(truoc.filter((c) => !mienNay.has(khoa(c))).length >= 8, "mã trước vòng phải đỏ với danh sách miễn hiện nay");
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});
