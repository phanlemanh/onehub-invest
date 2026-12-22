#!/usr/bin/env node
// kho.mjs <BT3-AC-2|BT3-AC-3|BT3-AC-6|BT3-AC-7> — đo trên KHO THẬT của máy thu, chỉ đọc; sổ nguồn đọc bằng một câu SELECT.
// Thiếu kho hay không nối được sổ thì ĐỎ, không bỏ qua. Mọi dòng in ra đã che tên thư mục nguồn (kho git công khai): chỉ mã S0x.
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir, homedir } from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const AC = process.argv[2];
if (!/^BT3-AC-[2367]$/.test(AC ?? "")) { console.error("dùng: kho.mjs <BT3-AC-2|BT3-AC-3|BT3-AC-6|BT3-AC-7>"); process.exit(2); }
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const HD = join(ROOT, "collector/contract");
const KHO = process.env.ZK_SNAPSHOT_ROOT ?? "/Users/manhphan/dev/onehub-invest/collector/snapshots";
const { HOP_DONG } = await import(join(HD, "hop-dong.mjs"));
const { kiemSnapshot, docBangTen } = await import(join(HD, "kiem.mjs"));
const loi = []; const doi = (b, t) => { console.log(`${b ? "đạt" : "ĐỎ"}: ${t}`); if (!b) loi.push(t); };
const ket = () => { if (loi.length) { console.log(`ĐỎ ${AC}: ${loi.length} điều`); process.exit(1); } console.log(`${AC} đạt`); process.exit(0); };

if (!existsSync(KHO)) { doi(false, "không có kho bản thu — phép đo này chỉ chạy ở máy thu"); ket(); }
const theoTen = new Map();
for (const c of readdirSync(KHO)) { let ds = []; try { ds = readdirSync(join(KHO, c)); } catch { continue; }
  for (const t of ds) { const p = t.split("__"); if (p.length < 3 || p[0] !== c) continue; if (!theoTen.has(p[1])) theoTen.set(p[1], []); theoTen.get(p[1]).push({ d: join(KHO, c, t), luc: p[2] }); } }
const trongMa = readFileSync(join(HD, "hop-dong.mjs"), "utf8");
const tenKin = [...theoTen.keys()].filter((t) => !trongMa.includes(`"${t}"`)).sort((a, b) => b.length - a.length);
const che = (s) => tenKin.reduce((x, t) => x.split(t).join("<tên ẩn>"), s);
const so = (r, k) => Number(new RegExp(`^# ${k} (\\d+)`, "m").exec(r.stdout)?.[1] ?? -1);
const chayTest = (thuMuc, mau) => spawnSync(process.execPath, ["--test", "--test-reporter=tap", ...(mau ? [`--test-name-pattern=${mau}`] : []), join(thuMuc, "contract-kho.test.mjs")],
  { encoding: "utf8", timeout: 170000, maxBuffer: 1 << 26, env: { ...process.env, ZK_SNAPSHOT_ROOT: KHO } });
const inDo = (r) => { for (const l of r.stdout.split("\n").filter((x) => /^not ok|^\s+error:/.test(x)).slice(0, 12)) console.log(che(l).slice(0, 300)); };

if (AC === "BT3-AC-7") {
  const tep = readdirSync(HD).filter((t) => t.endsWith(".mjs"));
  const kin = tenKin.filter((t) => !/^s\d\d-/.test(t)); const dauTen = [...new Set(kin.map((t) => t.split("-")[0]).filter((t) => t.length > 3))];
  const dinh = (chu) => [...tenKin, ...dauTen].filter((t) => chu.toLowerCase().includes(t.toLowerCase())).length;
  const n = tep.reduce((a, t) => a + dinh(readFileSync(join(HD, t), "utf8")), 0);
  doi(kin.length >= 5, `đối chiếu với ${tenKin.length} tên thư mục nguồn có thật`);
  doi(tep.length === 4 && n === 0, `${tep.length} tệp của hợp đồng thu: ${n} chỗ khớp tên nguồn thật`);
  doi(dinh(`${trongMa}\n// ${kin[0]}`) > 0, "chiều đỏ: cấy một tên thật vào bản chép thì bắt được");
  ket();
}

const bang = await docBangTen(KHO);
if (bang === null) { doi(false, "không nối được sổ nguồn — S01, S02, S03, S06 không kiểm được"); ket(); }
const maCua = (t) => (t in HOP_DONG.nguon ? t : bang.get(t) ?? null);

if (AC === "BT3-AC-2") {
  const co = [];
  for (const [ma, khai] of Object.entries(HOP_DONG.nguon)) {
    const ban = [...theoTen].filter(([t]) => maCua(t) === ma).flatMap(([, x]) => x).filter((x) => existsSync(join(x.d, "manifest.json"))).sort((a, b) => (a.luc < b.luc ? 1 : -1));
    if (!ban.length) { doi(false, `${khai.ma}: không có bản thu nào trong kho`); continue; }
    const xet = (x) => { const m = JSON.parse(readFileSync(join(x.d, "manifest.json"), "utf8")); return { m, r: kiemSnapshot(x.d, bang) }; };
    const moi = xet(ban[0]);
    const coItem = ban.find((x) => { try { return JSON.parse(readFileSync(join(x.d, "manifest.json"), "utf8")).counts?.items > 0; } catch { return false; } });
    const ci = coItem ? xet(coItem) : null;
    if (ci?.r.trangThai === "dat") co.push(khai.ma);
    doi(moi.r.trangThai === "dat" && (!ci || ci.r.trangThai === "dat"),
      `${khai.ma}: ${ban.length} bản; mới nhất ${ban[0].luc.slice(0, 13)} v${moi.m.schemaVersion} ${moi.m.counts?.items ?? "?"} bản ghi → ${moi.r.trangThai}; ` +
      (ci ? `mới nhất có bản ghi ${coItem.luc.slice(0, 13)} v${ci.m.schemaVersion} ${ci.m.counts.items} bản ghi → ${ci.r.trangThai}` : "CHƯA CÓ bản nào mang bản ghi"));
    for (const x of [moi, ci]) if (x && x.r.trangThai !== "dat") for (const l of x.r.stdout.split("\n").filter((y) => /^LỆCH|^KẾT/.test(y)).slice(0, 3)) console.log("  " + che(l));
  }
  // kênh số người bán S06 ghi kho riêng ngoài collector/snapshots
  const KS = join(homedir(), ".oneinvest", "thu-so-s06", "seller-v5", "vn");
  const cacSo = existsSync(KS) ? readdirSync(KS).filter((t) => existsSync(join(KS, t, "manifest.json"))).sort((a, b) => (a.split("__")[2] < b.split("__")[2] ? 1 : -1)) : [];
  const soKq = cacSo.map((t) => ({ t, r: kiemSnapshot(join(KS, t), bang), m: JSON.parse(readFileSync(join(KS, t, "manifest.json"), "utf8")) }));
  doi(soKq.length > 0 && soKq.every((x) => x.r.trangThai === "dat"), `S06 kênh số: ${soKq.filter((x) => x.r.trangThai === "dat").length} trên ${soKq.length} bản ĐẠT; mới nhất ${cacSo[0]?.split("__")[2]?.slice(0, 13)} v${soKq[0]?.m.schemaVersion} ${soKq[0]?.m.counts.items} bản ghi`);
  doi(co.length >= 7, `${co.length} trên 8 nguồn có bản mang bản ghi thật và ĐẠT: ${co.join(", ")}`);
  ket();
}

if (AC === "BT3-AC-3") {
  const r = chayTest(HD);
  doi(r.status === 0 && so(r, "fail") === 0 && so(r, "skipped") === 0 && so(r, "pass") >= 38, `test kho: ${so(r, "pass")} xanh, ${so(r, "fail")} đỏ, ${so(r, "skipped")} bỏ qua`);
  inDo(r);
  const cap = /bảng (\d+) lượt kiểm trên (\d+) cặp/.exec(r.stdout); const luot = r.stdout.split("\n").filter((l) => / · v\d+ · .* · (dat|bo-qua)$/.test(l));
  const boQua = luot.filter((l) => l.endsWith("bo-qua")).length;
  doi(cap && luot.length === Number(cap[1]) && luot.length - boQua > 0, `mọi cặp thành phố × nguồn × phiên bản: ${cap?.[1]} lượt trên ${cap?.[2]} cặp, ${luot.length - boQua} ĐẠT, ${boQua} BỎ QUA có lý do khai, 0 HỎNG`);
  const v1 = /trọn hai họ v1: (\d+) bản — ĐẠT (\d+) · BỎ QUA (\d+) · HỎNG (\d+)/.exec(r.stdout);
  doi(v1 && Number(v1[1]) >= 3000 && v1[4] === "0", `trọn bản phiên bản 1 của S02, S03: ${v1?.[1]} bản, ĐẠT ${v1?.[2]}, BỎ QUA ${v1?.[3]}, HỎNG ${v1?.[4]}`);
  ket();
}

// BT3-AC-6: mọi nguồn có bản trong 30 ngày phải nằm trong bảng hay danh sách không thu; thiếu thì đỏ và gọi tên mã
const thieu = [...theoTen].filter(([t]) => maCua(t) === null).length;
const a = chayTest(HD, "^\\(1b\\)");
doi(a.status === 0 && so(a, "pass") === 1, "ca (1b) xanh: không nguồn nào đang có bản mới mà nằm ngoài bảng");
inDo(a);
console.log(`ghi nhận: ${thieu} tên thư mục chưa có trong sổ nguồn${thieu ? ` (${(a.stdout.match(/CẢNH BÁO: \d+ nguồn/) ?? ["không có bản trong 30 ngày"])[0]})` : ""}`);
const tam = mkdtempSync(join(tmpdir(), "bt3-kho-"));
try {
  mkdirSync(join(tam, "c")); for (const t of ["kiem.mjs", "contract-kho.test.mjs"]) writeFileSync(join(tam, "c", t), readFileSync(join(HD, t)));
  const pha = trongMa.replace('\n    "S06": {', '\n    "S96": {'); if (pha === trongMa) throw new Error("KHÔNG TÌM THẤY CHỖ PHÁ");
  writeFileSync(join(tam, "c", "hop-dong.mjs"), pha);
  const r = chayTest(join(tam, "c"), "^\\(1b\\)");
  doi(r.status !== 0 && r.stdout.includes("S06: không có trong bảng hợp đồng"), "chiều đỏ: gỡ S06 khỏi bảng của bản chép thì ca (1b) đỏ và gọi tên S06");
} finally { rmSync(tam, { recursive: true, force: true }); }
ket();
