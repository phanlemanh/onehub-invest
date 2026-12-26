// quyen-nguon.test.mjs — BT11 quyền dùng của nguồn một chỗ: sổ `source_rights`, bộ kiểm, bảng đường đọc. Ca thuần, không DB.
// Ca BT11-AC-n ↔ _acceptance/quyen-dung-cua-nguon-mot-cho/evals.yaml. Bản hỏng dựng bằng cách đột biến sổ THẬT một chỗ.
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import YAML from "yaml";
import { capCongKhai, docQuyen, DUONG_DOC, DUONG_SUY, GIA_TRI, kiemCanCu, kiemDuongDoc, LOAI, MA_BAT_BUOC } from "../lib/quyen-nguon.mjs";
import { SOURCE_RIGHTS, sourcesAllowed } from "../lib/vocab.generated.mjs";
import { CAP_DO } from "../../_acceptance/quyen-dung-cua-nguon-mot-cho/rang/o-do.mjs";

const GOC = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const doc = (p) => readFileSync(join(GOC, p), "utf8");
const SO = doc("pipeline/mappings.yaml");
const QUYEN = docQuyen(YAML.parse(SO));
const DICH = ["pipeline/lib/vocab.generated.mjs", "agent/src/vocab.generated.ts", "app/src/lib/vocab.generated.ts", "data-api/src/contract/vocab.generated.ts", "CONTEXT.md"];
const HO_SO = [...new Set(QUYEN.flatMap((m) => Object.values(m.basis ?? {}).flatMap(Object.values)))]
  .filter((r) => r.startsWith("ho-so:")).map((r) => `_acceptance/${r.slice(6)}/contract.md`);

const tam = [];
after(() => { for (const d of tam) rmSync(d, { recursive: true, force: true }); });

/** Kho tạm đủ để bộ sinh tra căn cứ; `sua` đột biến khối source_rights đã phân tích. */
function kho(sua = () => {}) {
  const d = mkdtempSync(join(tmpdir(), "bt11-so-"));
  tam.push(d);
  for (const p of ["CONTEXT.md", "AGENTS.md", "docs/ROADMAP.md", ...HO_SO, ...DICH]) {
    mkdirSync(dirname(join(d, p)), { recursive: true });
    cpSync(join(GOC, p), join(d, p));
  }
  const y = YAML.parse(SO);
  sua(y.source_rights, y);
  writeFileSync(join(d, "pipeline", "mappings.yaml"), YAML.stringify(y));
  return d;
}
const chay = (d, lenh) => spawnSync(process.execPath, [join(GOC, "pipeline", "vocab.mjs"), "--root", d, lenh], { encoding: "utf8" });
const bam = (d) => DICH.map((p) => createHash("sha256").update(readFileSync(join(d, p))).digest("hex"));
const muc = (so, ma) => so.find((m) => m.code === ma);

// Bảng kỳ vọng chép tay từ thiết kế §2, dùng chung với app/tests/quyen-nguon.test.tsx; thứ tự cột = LOAI.
const TEP_BANG = "pipeline/scripts/fixtures/quyen-nguon-bang.json";
const { bang: BANG, nhom_duong: NHOM } = JSON.parse(doc(TEP_BANG));
const NGHIA = { CA: ["portal", "api"], C: ["portal"], A: ["api"], H: ["calibration"], N: ["internal"], "-": [] };

test("BT11-AC-1 sổ thật: 17 nguồn, 85 ô bằng bảng thiết kế; bốn đích mang đúng sổ trên một dòng", () => {
  assert.deepEqual(LOAI, ["listings", "media", "project_info", "developer_price", "aggregate_index"]);
  assert.deepEqual(QUYEN.map((m) => m.code), MA_BAT_BUOC);
  assert.deepEqual(SOURCE_RIGHTS.map((m) => m.code), Object.keys(BANG));
  let n = 0;
  for (const [ma, chu] of Object.entries(BANG)) chu.split(" ").forEach((k, i) => {
    assert.deepEqual(muc(SOURCE_RIGHTS, ma)[LOAI[i]], NGHIA[k], `${ma} · ${LOAI[i]}: sổ khác bảng kỳ vọng — đổi quyền có chủ đích thì sửa cả dòng ${ma} của ${TEP_BANG}`);
    n++;
  });
  assert.equal(n, 85);
  console.log(`BT11-AC-1 ô đã so: ${n}`);
  const dong = DICH.slice(0, 4).map((p) => doc(p).match(/^export const SOURCE_RIGHTS = (?:Object\.freeze\()?(\[.*?\])(?:\)| as const);$/m)?.[1]);
  for (const [i, x] of dong.entries()) assert.equal(x, dong[0], `${DICH[i]} khác đích thứ nhất hoặc không nằm trên một dòng`);
  assert.ok(dong[0]);
  for (const [i, loai] of LOAI.entries()) for (const mat of ["portal", "api"]) {
    assert.deepEqual(sourcesAllowed(loai, mat), Object.keys(BANG).filter((ma) => NGHIA[BANG[ma].split(" ")[i]].includes(mat)), `${loai} · ${mat}`);
  }
});

test("BT11-AC-1 mọi căn cứ trỏ tới chỗ có thật; --write rồi --check sạch", () => {
  assert.deepEqual(kiemCanCu(GOC, QUYEN), []);
  const d = kho();
  const w = chay(d, "--write");
  assert.equal(w.status, 0, w.stderr);
  const c = chay(d, "--check");
  assert.equal(c.status, 0, c.stderr);
  assert.match(c.stdout, /5\/5 đích khớp sổ/);
});

/** Đặt trọn một ô, để ca đỏ không dựa vào quyền hôm nay của nguồn. */
const dat = (so, ma, loai, quyen, canCu) => { const m = muc(so, ma); m[loai] = quyen; m.basis = { ...m.basis, [loai]: canCu }; };
const HONG = [
  ["thiếu căn cứ ở một ô công khai", (so) => { dat(so, "S06", "media", ["api"], {}); }, /S06: thiếu căn cứ cho media · api/],
  ["căn cứ trỏ hồ sơ không có", (so) => { dat(so, "S09", "developer_price", ["portal"], { portal: "ho-so:khong-co-ho-so-nay" }); }, /S09: căn cứ developer_price · portal trỏ ho-so:khong-co-ho-so-nay: không có hồ sơ này/],
  ["căn cứ trỏ luật không có", (so) => { dat(so, "S07", "project_info", ["api"], { api: "luat:99" }); }, /S07: căn cứ project_info · api trỏ luat:99: không có mục này/],
  ["căn cứ trỏ mục ROADMAP nói chuyện khác", (so) => { dat(so, "S04", "project_info", ["api"], { api: "roadmap:82" }); }, /S04: căn cứ project_info · api trỏ roadmap:82: mục ấy không nói về quyền của nguồn/],
  ["căn cứ sai khuôn", (so) => { dat(so, "S03", "listings", ["api"], { api: "luật 6" }); }, /S03: căn cứ listings · api sai khuôn/],
  ["căn cứ cho quyền không có", (so) => { dat(so, "S01", "media", ["portal"], { portal: "luat:5", api: "luat:5" }); }, /S01: basis khai media · api nhưng ô ấy không có quyền này/],
  ["mã thường", (so) => { muc(so, "S05").code = "s05"; }, /s05: code phải là mã nguồn/],
  ["mã trùng", (so) => { so.push(structuredClone(muc(so, "S11"))); }, /S11: mã trùng/],
  ["loại dữ liệu lạ", (so) => { muc(so, "S03").photos = ["portal"]; }, /S03: loại dữ liệu lạ «photos»/],
  ["giá trị lạ", (so) => { muc(so, "S16").listings = ["public"]; }, /S16: listings có giá trị lạ «public»/],
  ["internal đứng cùng api", (so) => { muc(so, "S10").project_info = ["internal", "api"]; }, /S10: project_info: internal không đứng chung với api/],
  ["calibration đứng cùng portal", (so) => { muc(so, "S02").listings = ["portal", "calibration"]; }, /S02: listings: calibration không đứng chung với portal/],
  ["thiếu hẳn một nguồn", (so) => { so.splice(so.findIndex((m) => m.code === "S14"), 1); }, /chưa khai S14/],
  ["sổ rỗng", (so) => { so.length = 0; }, /chưa khai S01, S02/],
];
for (const [ten, sua, mau] of HONG) {
  test(`BT11-AC-1 chiều đỏ: ${ten} → --write từ chối, không ghi tệp nào`, () => {
    const d = kho(sua);
    const truoc = bam(d);
    for (const lenh of ["--write", "--check"]) {
      const r = chay(d, lenh);
      assert.equal(r.status, 1, `${lenh} phải thoát 1: ${r.stdout}`);
      assert.match(r.stderr, mau);
    }
    assert.deepEqual(bam(d), truoc, "--write đã ghi tệp");
  });
}

test("BT11-AC-1 chiều đỏ: hồ sơ được trỏ chưa có người duyệt; hai mục ROADMAP cùng số", () => {
  const d = kho();
  const hs = join(d, "_acceptance/data-api-tin-hien-thi/contract.md");
  writeFileSync(hs, readFileSync(hs, "utf8").replace(/^approved_by:.*$/m, "approved_by:"));
  assert.match(chay(d, "--write").stderr, /S\d\d: căn cứ \w+ · \w+ trỏ ho-so:data-api-tin-hien-thi: hồ sơ chưa có người duyệt/);
  const e = kho();
  const rm = join(e, "docs/ROADMAP.md");
  const chu = readFileSync(rm, "utf8");
  writeFileSync(rm, chu.replace(/^84\. /m, "84. **Mục khác lấy cùng số**\n84. "));
  assert.match(chay(e, "--check").stderr, /trỏ roadmap:84: có 2 mục cùng số/);
  writeFileSync(rm, chu.replace(/^84\. [\s\S]*?(?=^## 4\. )/m, "84. Chuyện khác.\n\n"));
  assert.match(chay(e, "--check").stderr, /S\d\d: căn cứ \w+ · \w+ trỏ roadmap:84: mục ấy không nói về quyền của nguồn/);
});

test("BT11-AC-1 chiều đỏ: sửa tay từng đích → --check nêu đúng tệp", () => {
  const d = kho();
  assert.equal(chay(d, "--write").status, 0);
  for (const p of DICH.slice(0, 4)) {
    const goc = readFileSync(join(d, p), "utf8");
    const hong = goc.replace(/\{ code: "S05",[^}]*\}/, '{ code: "S05" }');
    assert.notEqual(hong, goc, p);
    writeFileSync(join(d, p), hong);
    const r = chay(d, "--check");
    assert.equal(r.status, 1);
    assert.match(r.stderr, new RegExp(`lệch sổ — ${p.replace(/[.]/g, "\\.")}`));
    assert.equal(r.stderr.match(/lệch sổ —/g).length, 1, "chỉ tệp bị sửa được nêu");
    writeFileSync(join(d, p), goc);
  }
});

// ------------------------------------------------------------------------------------------------ AC-9
const ten = (c) => `${c.code} · ${c.loai} · ${c.mat}`;
/** Đường đọc của các cặp đang mở. Cặp đã tắt ở đường có lọc được giữ dòng của nó trong DUONG_DOC. */
const MO = new Set(capCongKhai(QUYEN).map(ten));
const DANG_MO = DUONG_DOC.filter((d) => MO.has(ten(d)));
/** Tắt một cặp trong sổ: bỏ giá trị và căn cứ của nó. */
const tat = (c) => (so) => {
  const m = muc(so, c.code);
  m[c.loai] = m[c.loai].filter((x) => x !== c.mat);
  delete m.basis[c.loai][c.mat];
};

test("BT11-AC-9 mỗi cặp công khai đúng một nhóm: lọc theo sổ, chưa lọc, chưa có đường", () => {
  const cap = capCongKhai(QUYEN);
  const tong = Object.values(BANG).join(" ").split(" ").reduce((n, k) => n + NGHIA[k].filter((x) => x === "portal" || x === "api").length, 0);
  assert.equal(cap.length, tong);
  assert.deepEqual(DANG_MO.map(ten).sort(), cap.map(ten).sort());
  assert.deepEqual(DUONG_DOC.filter((d) => d.nhom === "chua-loc" && !MO.has(ten(d))), [], "cặp đã tắt mà đường chưa lọc");
  const dem = (n) => DUONG_DOC.filter((d) => d.nhom === n).length;
  console.log(`BT11-AC-9 lọc ${dem("loc")} · chưa lọc ${dem("chua-loc")} · chưa có đường ${dem("chua-co")}`);
  assert.deepEqual(Object.fromEntries(Object.keys(NHOM).map((n) => [n, dem(n)])), NHOM, `số cặp mỗi nhóm đổi — sửa nhom_duong của ${TEP_BANG}`);
  assert.equal(dem("loc") + dem("chua-loc") + dem("chua-co"), DUONG_DOC.length);
  console.log(`BT11-AC-9 cặp công khai: ${cap.length}`);
});

test("BT11-AC-9 tắt lần lượt mọi cặp: chưa lọc, hay còn số tổng hợp tính từ nó, thì --check đỏ nêu đường; còn lại xanh", () => {
  let n = 0, nSuy = 0;
  for (const d of DANG_MO) {
    const suy = DUONG_SUY.filter((s) => ten(s) === ten(d));
    const k = kho(tat(d));
    const w = chay(k, "--write");
    assert.equal(w.status, 0, `${ten(d)}: ${w.stderr}`);
    const c = chay(k, "--check");
    if (d.nhom === "chua-loc") {
      assert.equal(c.status, 1, ten(d));
      assert.ok(c.stderr.includes(`${ten(d)}: sổ đã tắt nhưng đường này chưa lọc theo sổ — sửa «${d.duong}»`), c.stderr);
    } else if (suy.length) {
      nSuy++;
      assert.equal(c.status, 1, ten(d));
      for (const x of suy) assert.ok(c.stderr.includes(`${ten(d)}: sổ đã tắt nhưng số tổng hợp còn tính nguồn này — sửa ${x.duong} ở ${x.tep.join(", ")}`), c.stderr);
    } else assert.equal(c.status, 0, `${ten(d)}: ${c.stderr}`);
    n++;
  }
  assert.equal(n, capCongKhai(QUYEN).length);
  assert.equal(nSuy, 7);
  console.log(`BT11-AC-9 đã tắt thử ${n} cặp, ${nSuy} cặp đỏ vì số tổng hợp`);
});

/** Tệp đọc tin của mọi nguồn mà không hỏi sổ. Bảng số tính sẵn thì hỏi ở câu dựng, không ở route. */
const DOC_TIN = /\b(?:FROM|JOIN)\s+(?:listings|sale_offers)\b/, HOI_SO = /sourcesAllowed|SOURCE_RIGHTS/;
const chuaHoi = (tep) => tep.filter((p) => DOC_TIN.test(doc(p)) && !HOI_SO.test(doc(p))).sort();
const suyTep = (suy) => [...new Set(suy.flatMap((d) => d.tep))].sort();

test("BT11-AC-9 số tổng hợp chưa hỏi sổ đều khai trong DUONG_SUY; đã hỏi sổ thì phải bỏ khai", () => {
  const route = readdirSync(join(GOC, "data-api/src/routes")).map((f) => `data-api/src/routes/${f}`);
  assert.ok(route.some((p) => DOC_TIN.test(doc(p)) && HOI_SO.test(doc(p))), "không route nào hỏi sổ — phép đo rỗng");
  const that = chuaHoi([...route, "pipeline/sql/500_asset_stats.sql", "pipeline/xep-hang-gia.mjs"]);
  const theoTep = DUONG_SUY.filter((s) => !s.view);
  assert.deepEqual(that, suyTep(theoTep));
  assert.deepEqual(DUONG_SUY.filter((s) => DUONG_DOC.find((d) => ten(d) === ten(s))?.nhom !== "loc"), [], "chỉ khai số tổng hợp cho cặp lọc theo sổ");
  for (const s of theoTep) assert.notDeepEqual(suyTep(theoTep.filter((x) => x.duong !== s.duong)), that, `bỏ «${s.duong}» mà không đỏ`);
  console.log(`BT11-AC-9 số tổng hợp chưa hỏi sổ: ${that.join(", ")}`);
});

/** View có GROUP BY và đọc tin rao, kể cả qua view khác — định nghĩa mới nhất trong migration. */
function viewSoTin(migration) {
  const view = new Map();
  for (const chu of migration) for (const m of chu.replace(/--[^\n]*/g, "").matchAll(/CREATE\s+(?:OR\s+REPLACE\s+)?(?:MATERIALIZED\s+)?VIEW\s+(?:IF\s+NOT\s+EXISTS\s+)?(\w+)([\s\S]*?);/gi)) view.set(m[1], m[2]);
  const tin = new Set(["listings", "sale_offers"]);
  for (let truoc = -1; truoc !== tin.size;) {
    truoc = tin.size;
    for (const [t, than] of view) if ([...than.matchAll(/\b(?:FROM|JOIN)\s+(\w+)/gi)].some((m) => tin.has(m[1]))) tin.add(t);
  }
  return [...tin].filter((t) => /GROUP\s+BY/i.test(view.get(t) ?? ""));
}
/** Cặp «view · mặt» mà mã của mặt công khai đọc. */
const viewCongKhai = (ds, tep) => [...new Set(ds.flatMap((v) => tep.filter((p) => new RegExp(`\\b(?:FROM|JOIN)\\s+${v}\\b`).test(doc(p))).map((p) => `${v} · ${p.startsWith("data-api/") ? "api" : "portal"}`)))].sort();

test("BT11-AC-9 view gộp số từ tin rao mà mặt công khai đọc đều khai trong DUONG_SUY", () => {
  const sql = readdirSync(join(GOC, "db/migrations")).filter((f) => /^\d+_.*\.sql$/.test(f)).sort().map((f) => doc(`db/migrations/${f}`));
  const tep = [...["routes", "lib"].flatMap((d) => readdirSync(join(GOC, "data-api/src", d)).filter((f) => f.endsWith(".ts")).map((f) => `data-api/src/${d}/${f}`)), "app/src/lib/offers-public.ts", "app/src/lib/projects-public.ts", "app/src/lib/queries.ts"];
  const that = viewCongKhai(viewSoTin(sql), tep), khai = (suy) => [...new Set(suy.filter((s) => s.view).map((s) => `${s.view} · ${s.mat}`))].sort();
  assert.ok(that.length > 0, "không view nào — phép đo rỗng");
  assert.deepEqual(that, khai(DUONG_SUY));
  for (const v of new Set(DUONG_SUY.map((s) => s.view).filter(Boolean))) assert.notDeepEqual(khai(DUONG_SUY.filter((s) => s.view !== v)), that, `bỏ «${v}» mà không đỏ`);
  // Bảng chép tay: view nào còn gộp tin của nguồn nào. Sửa view để bỏ một nguồn thì bỏ mã ở đây cùng PR — test không đọc được điều kiện lọc trong view.
  const con = Object.fromEntries(that.map((v) => [v, DUONG_SUY.filter((s) => `${s.view} · ${s.mat}` === v).map((s) => s.code).join(" ")]));
  assert.deepEqual(con, {
    "project_public_profiles · api": "S03 S05 S06", "project_public_profiles · portal": "S03 S05 S06",
    "registry_building_listing_counts · api": "S03", "v_ruler_p2 · api": "S03 S05 S06",
  });
  for (const t of new Set(DUONG_SUY.filter((s) => s.view).flatMap((s) => s.tep))) assert.ok(existsSync(join(GOC, t)), `khai sai tệp: ${t}`);
  assert.deepEqual(viewSoTin(["CREATE VIEW a AS SELECT 1 FROM sale_offers;", "CREATE OR REPLACE VIEW b AS SELECT count(*) FROM a GROUP BY x;", "CREATE VIEW c AS SELECT 1 FROM areas GROUP BY y;"]), ["b"]);
  console.log(`BT11-AC-9 view gộp số từ tin ở mặt công khai: ${that.join(", ")}`);
});

test("BT11-AC-9 chiều đỏ của bảng: bỏ một dòng, khai hai lần, mở ô mới chưa có đường đọc", () => {
  for (const d of DANG_MO) {
    assert.deepEqual(kiemDuongDoc(QUYEN, DUONG_DOC.filter((x) => x !== d)), [`đường đọc · ${ten(d)}: đang công khai mà chưa khai trong DUONG_DOC (pipeline/lib/quyen-nguon.mjs)`]);
  }
  assert.match(kiemDuongDoc(QUYEN, [...DUONG_DOC, DUONG_DOC[0]]).join(), /khai hai lần/);
  const [ma, loai] = QUYEN.flatMap((m) => LOAI.map((l) => [m.code, l])).find(([c, l]) => !DUONG_DOC.some((d) => d.code === c && d.loai === l));
  const k = kho((so) => dat(so, ma, loai, ["portal"], { portal: "roadmap:84" }));
  assert.equal(chay(k, "--write").status, 0);
  const c = chay(k, "--check");
  assert.equal(c.status, 1);
  assert.ok(c.stderr.includes(`${ma} · ${loai} · portal: đang công khai mà chưa khai`), c.stderr);
});

/** Cặp nhóm «lọc theo sổ» mà không phép đo nào tắt thử, và cặp được đo mà bảng không xếp nhóm ấy. */
function lechOdo(bang, capDo) {
  const loc = bang.filter((d) => d.nhom === "loc").map(ten), do1 = Object.values(capDo).flat();
  return { chuaDo: loc.filter((c) => !do1.includes(c)), thua: do1.filter((c) => !loc.includes(c)) };
}

test("BT11-AC-9 mỗi cặp lọc theo sổ nằm trong ma trận của E2, E3 hoặc E5; thiếu một ô đo thì đỏ", () => {
  assert.deepEqual(lechOdo(DUONG_DOC, CAP_DO), { chuaDo: [], thua: [] }, "sửa _acceptance/quyen-dung-cua-nguon-mot-cho/rang/o-do.mjs cho khớp DUONG_DOC");
  const n = Object.values(CAP_DO).flat().length;
  console.log(`BT11-AC-9 cặp lọc theo sổ đã đo: E2 ${CAP_DO.E2.length} · E3 ${CAP_DO.E3.length} · E5 ${CAP_DO.E5.length}`);
  assert.equal(n, NHOM.loc);
  for (const [e, ds] of Object.entries(CAP_DO)) for (const c of ds) {
    assert.deepEqual(lechOdo(DUONG_DOC, { ...CAP_DO, [e]: ds.filter((x) => x !== c) }).chuaDo, [c], `bỏ ${c} khỏi ${e} mà không đỏ`);
  }
});

/** Bốn mã của câu chọn tên toà: view mới nhất trong migration, và thứ tự ở API. */
function maTenToa(sqlView, tsToa) {
  const view = sqlView.match(/CREATE OR REPLACE VIEW registry_buildings AS[\s\S]*?;/)?.[0] ?? "";
  const cua = (chu) => [...new Set([...chu.matchAll(/'(S\d{2})'|"(S\d{2})"/g)].map((m) => m[1] ?? m[2]))];
  return { portal: cua(view), api: cua(tsToa.match(/THU_TU_TEN = \[[^\]]*\]/)?.[0] ?? "") };
}
function thieuQuyenTenToa(ma, quyen) {
  return Object.entries(ma).flatMap(([mat, ds]) => ds.filter((c) => !quyen.find((m) => m.code === c)?.project_info?.includes(mat)).map((c) => `${c} · project_info · ${mat}`));
}
const TEP_VIEW = readdirSync(join(GOC, "db/migrations")).filter((f) => /^\d+_.*\.sql$/.test(f)).sort()
  .filter((f) => /CREATE OR REPLACE VIEW registry_buildings AS/.test(doc(`db/migrations/${f}`))).at(-1);

test("BT11-AC-9 mọi nguồn được chọn làm tên toà đều có quyền thông tin dự án ở mặt đọc nó", () => {
  const view = doc(`db/migrations/${TEP_VIEW}`);
  const toa = doc("data-api/src/lib/ten-toa.ts");
  const ma = maTenToa(view, toa);
  assert.equal(ma.portal.length, 4, `rút được ${ma.portal.length} mã từ ${TEP_VIEW}`);
  assert.equal(ma.api.length, 4);
  assert.deepEqual(thieuQuyenTenToa(ma, QUYEN), []);
  const la = QUYEN.find((m) => !(m.project_info ?? []).includes("portal")).code;
  const them = maTenToa(view.replaceAll("'S03']", `'S03', '${la}']`), toa);
  assert.deepEqual(thieuQuyenTenToa(them, QUYEN), [`${la} · project_info · portal`]);
});

test("BT11-AC-1 kho tạm không có AGENTS.md: nói rõ không tra căn cứ, không im lặng", () => {
  const d = kho();
  rmSync(join(d, "AGENTS.md"));
  const r = chay(d, "--write");
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /không tra căn cứ quyền nguồn/);
  assert.ok(existsSync(join(GOC, "AGENTS.md")), "kho thật phải có AGENTS.md");
  assert.equal(GIA_TRI.length, 4);
});

test("BT11-AC-8 lệnh đo tin S03 lấy nguồn được hiện từ sổ: đổi quyền thì đổi theo, ghi cứng thì đỏ, danh sách rỗng thì dừng", () => {
  const TEP = "pipeline/scripts/do-s03-len-cong.mjs";
  /** Bản sao đủ để chạy bộ đọc luật hiện tin của cổng; không nối DB. Trả danh sách nguồn, dòng điều kiện nguồn, lời ném khi rỗng. */
  const doc1 = (sua, suaTep = (s) => s) => {
    const d = kho(sua);
    cpSync(join(GOC, "pipeline"), join(d, "pipeline"), { recursive: true, filter: (f) => !/[/\\](node_modules|mappings\.yaml)$/.test(f) });
    cpSync(join(GOC, "db/migrations"), join(d, "db/migrations"), { recursive: true });
    symlinkSync(join(GOC, "pipeline", "node_modules"), join(d, "pipeline", "node_modules"));
    for (const p of ["app/src/lib/offers-public.ts", "app/src/lib/offers-filters.ts"]) cpSync(join(GOC, p), join(d, p));
    const w = chay(d, "--write");
    assert.equal(w.status, 0, w.stderr);
    writeFileSync(join(d, TEP), suaTep(readFileSync(join(d, TEP), "utf8")));
    const r = spawnSync(process.execPath, ["--input-type=module", "-e", `const m = await import(${JSON.stringify(pathToFileURL(join(d, TEP)).href)});
      let nem = ""; try { m.nguonHien([]); } catch (e) { nem = e.message; }
      console.log("KQ " + JSON.stringify([m.nguonHien(), m.dieuKienVisible().filter((x) => x.includes("source")), nem]));`],
    { cwd: join(d, "pipeline"), encoding: "utf8", env: { ...process.env, DATABASE_URL: "postgres://127.0.0.1:1/bt11" } });
    const dong = r.stdout.split("\n").find((l) => l.startsWith("KQ "));
    assert.ok(dong, r.stderr.slice(-800));
    return JSON.parse(dong.slice(3));
  };
  const dung = (ds) => { const q = ds.map((s) => `'${s}'`).join(", "); return [q, [`o.source = ANY(ARRAY[${q}]::text[])`], "SL1: không nguồn nào được hiện tin ở cổng"]; };
  const goc = sourcesAllowed("listings", "portal");
  assert.ok(goc.includes("S06") && !goc.includes("S02") && !goc.includes("S08"));
  assert.deepEqual(doc1(), dung(goc));
  const tat = (so) => { muc(so, "S06").listings = ["calibration"]; delete muc(so, "S06").basis.listings; };
  assert.deepEqual(doc1(tat), dung(goc.filter((s) => s !== "S06")));
  // Chiều đỏ: ghi cứng danh sách hiện nay thì tắt S06 mà lệnh vẫn đếm S06.
  const A = 'nguonHien(ds = sourcesAllowed("listings", "portal"))';
  const cung = doc1(tat, (s) => { assert.equal(s.split(A).length, 2); return s.replace(A, `nguonHien(ds = ${JSON.stringify(goc)})`); });
  assert.deepEqual(cung, dung(goc));
  assert.notDeepEqual(cung, dung(goc.filter((s) => s !== "S06")));
});
