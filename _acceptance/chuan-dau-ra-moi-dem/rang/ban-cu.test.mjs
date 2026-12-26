// ban-cu.test.mjs — E2: thêm `measures` không đổi gì người đọc cũ thấy. Cùng một thế giới thử, lệnh ở commit 1f98ef2bb và bản hiện tại: chữ, mã thoát
// trùng từng byte; JSON bỏ `measures` trùng nhau. Chiều đỏ: đổi một chữ trong bản mới thì phép so phải thấy.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { REPO, TAM, SO, chay, db, ghiBan, test, theGioi, truoc } from "../../../scripts/chuan-dau-ra/fixtures/the-gioi-thu.mjs";

/** Cây chép có lệnh ở commit cũ; phần còn lại của kho là bản hiện tại, để chỉ khác đúng thư mục lệnh. */
function cayCu() {
  const t = mkdtempSync(path.join(TAM, "cu-"));
  mkdirSync(path.join(t, "scripts/chuan-dau-ra"), { recursive: true });
  const git = (...a) => execFileSync("git", ["-C", REPO, ...a], { encoding: "utf8", maxBuffer: 1 << 26 });
  for (const f of git("ls-tree", "--name-only", "1f98ef2bb", "scripts/chuan-dau-ra/").trim().split("\n")) writeFileSync(path.join(t, f), git("show", `1f98ef2bb:${f}`));
  symlinkSync(path.join(REPO, "scripts/lib"), path.join(t, "scripts/lib"));
  for (const d of ["pipeline", "collector", "app"]) symlinkSync(path.join(REPO, d), path.join(t, d));
  return t;
}
const boMoi = (j) => JSON.parse(JSON.stringify(j, (k, v) => (k === "measures" ? undefined : v)));
const lech = async (w, cu, moi) => {
  const ra = [];
  for (const chu of [true, false]) {
    const [a, b] = [chay(w, { goc: cu, chu }), chay(w, { goc: moi, chu })];
    if (a.ma !== b.ma) ra.push(`mã thoát ${a.ma} và ${b.ma}`);
    if (a.err !== b.err) ra.push("stderr");
    if (chu ? a.out !== b.out : JSON.stringify(a.j) !== JSON.stringify(boMoi(b.j))) ra.push(chu ? "chữ" : "json");
    if (!chu && b.j) assert.ok(JSON.stringify(b.j).includes('"measures"'), "bản mới phải có measures");
  }
  return ra;
};
/** Sáu thế giới đi qua đủ bốn kết luận, tệp mức sai khuôn và đầu vào không đọc được. */
async function cacTheGioi() {
  const ds = [];
  const them = async (ten, sua) => { const w = await theGioi({ so: [...SO, { code: "S05", status: "paused", reason: "x" }] }); await sua?.(w); ds.push([ten, w]); };
  await them("mọi ô đạt");
  await them("mỗi ô một nguồn lệch", async (w) => {
    ghiBan(w.goc, "S10", truoc(1), { sua: (m, i) => { delete i[0].sourceId; } }); ghiBan(w.goc, "S02", truoc(1), { n: 9 });
    w.muc.S01.completeness[0].min = 99; w.muc.S08.completeness[0].min = 100;
    await db.query(`UPDATE "${w.s}".source_registry SET cadence_hours = 1 WHERE code IN ('S08','S02')`);
  });
  await them("chưa khai chuẩn", (w) => { delete w.muc.S01; w.muc.S06.pacing.pop(); w.muc.S09.completeness[0].approved = " "; w.muc.S02.pacing = []; });
  await them("không đo được", async (w) => {
    for (const f of ["zalo-watchdog.log", "zalo-watchdog-alerts.log"]) rmSync(path.join(w.goc, "pipeline/logs", f));
    await db.query(`DELETE FROM "${w.s}".stg_s10_stock`); await db.query(`DELETE FROM "${w.s}".airbnb_snapshots WHERE source LIKE 's08%'`);
  });
  await them("tệp mức sai khuôn", (w) => { w.muc.S01.completeness[0].min = -1; w.muc.S99 = {}; });
  await them("tệp mức không phải JSON", (w) => { w.muc = "{ vỡ"; });
  return ds;
}
test("C2-E2 chữ, mã thoát, JSON trùng bản cũ", async () => {
  const cu = cayCu(), thay = new Set();
  for (const [ten, w] of await cacTheGioi()) {
    const r = chay(w, { goc: cu });
    thay.add(`mã ${r.ma}`);
    for (const s of r.j?.sources ?? []) for (const c of Object.values(s.cells ?? {})) thay.add(c.verdict);
    assert.deepEqual(await lech(w, cu, REPO), [], ten);
  }
  assert.deepEqual([...thay].sort(), ["chua-khai", "dat", "khong-do-duoc", "lech", "mã 0", "mã 1", "mã 2"]);
});
test("C2-E2 chiều đỏ: đổi một chữ", async () => {
  const t = mkdtempSync(path.join(TAM, "doi-"));
  mkdirSync(path.join(t, "scripts"));
  cpSync(path.join(REPO, "scripts/chuan-dau-ra"), path.join(t, "scripts/chuan-dau-ra"), { recursive: true });
  symlinkSync(path.join(REPO, "scripts/lib"), path.join(t, "scripts/lib"));
  for (const d of ["pipeline", "collector", "app"]) symlinkSync(path.join(REPO, d), path.join(t, d));
  const f = path.join(t, "scripts/chuan-dau-ra/xet.mjs"), s = readFileSync(f, "utf8");
  assert.equal(s.split('"căn thấy trong 35 ngày"').length, 2);
  writeFileSync(f, s.replace('"căn thấy trong 35 ngày"', '"căn thấy trong 35  ngày"'));
  assert.deepEqual(await lech(await theGioi(), cayCu(), t), ["chữ", "json"]);
});
