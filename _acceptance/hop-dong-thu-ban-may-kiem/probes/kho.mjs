#!/usr/bin/env node
// kho.mjs <BT3-AC-2|BT3-AC-3|BT3-AC-6|BT3-AC-7|BT3-AC-10> — đo trên KHO THẬT của máy thu, chỉ đọc; sổ nguồn đọc bằng một câu SELECT.
// Thiếu kho hay không nối được sổ thì ĐỎ, không bỏ qua. Mọi dòng in ra đã che tên thư mục nguồn (kho git công khai): chỉ mã S0x.
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync, readdirSync, existsSync, symlinkSync, chmodSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir, homedir, cpus } from "node:os";
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";

const AC = process.argv[2];
if (!/^BT3-AC-([2367]|10)$/.test(AC ?? "")) { console.error("dùng: kho.mjs <BT3-AC-2|BT3-AC-3|BT3-AC-6|BT3-AC-7|BT3-AC-10>"); process.exit(2); }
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
// tên thư mục kiểu sNN-<việc> được phép ghi trong kho công khai: danh sách viết tay, thêm tên mới là một quyết định
const CHO_PHEP = ["s03-tu-lieu-drive", "s07-danh-muc", "s08-danh-muc", "s09-danh-ba", "s09-du-an", "s10-bang-hang", "s11-nn1-du-an", "s16-thuoc-tinh", "s17-thua-dinh-gia"];
const tenKin = [...theoTen.keys()].filter((t) => !CHO_PHEP.includes(t)).sort((a, b) => b.length - a.length);
// dấu tên nguồn: tên thư mục trọn vẹn và từ đầu của nó (loại bản ghi của S02 mở bằng từ ấy); từ ba chữ phải đứng riêng
const dauTen = [...new Set(tenKin.filter((t) => !/^s\d\d-/.test(t)).map((t) => t.split("-")[0]).filter((t) => t.length >= 3))];
const mauTen = new RegExp([...tenKin, ...dauTen.filter((t) => t.length > 3), ...dauTen.filter((t) => t.length === 3).map((t) => `(?<![a-z0-9])${t}(?![a-z0-9])`)].join("|"), "gi");
const che = (s) => s.replace(mauTen, "<tên ẩn>"); const demTen = (s) => (s.match(mauTen) ?? []).length;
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
  doi(dinh(`${trongMa}\n// ${kin[0]}`) > 0 && dinh(`${trongMa}\n"${kin[0]}": {`) > 0, "chiều đỏ: cấy một tên thật vào bản chép, trong ghi chú hay làm khoá có ngoặc kép, đều bắt được");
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
  const tam = mkdtempSync(join(tmpdir(), "bt3-quet-")); const tepBang = join(tam, "bang.json"); writeFileSync(tepBang, JSON.stringify({ kho: KHO, bang: [...bang] }));
  const chay = (args, moi) => new Promise((x) => { const c = spawn("nice", ["-n", "10", process.execPath, ...args], { env: { ...process.env, ZK_SNAPSHOT_ROOT: KHO, ...moi } }); let stdout = ""; c.stdout.on("data", (b) => { stdout += b; }); c.stderr.on("data", (b) => { stdout += b; }); c.on("exit", (status) => x({ status, stdout })); });
  const quet = async (n, cac, ten, moi) => {
    const r = await Promise.all(cac.map((i) => chay([join(ROOT, "_acceptance/hop-dong-thu-ban-may-kiem/probes/quet-tron.mjs"), i, n, tepBang, join(tam, `${ten}${i}.json`)].map(String), moi)));
    if (r.some((x) => x.status !== 0)) { console.log(che(r.map((x) => x.stdout).join("")).slice(0, 600)); return null; }
    const g = { nhom: {}, giao: {}, hong: [] };
    for (const i of cac) { const j = JSON.parse(readFileSync(join(tam, `${ten}${i}.json`), "utf8")); g.hong.push(...j.hong);
      for (const [k, e] of Object.entries(j.nhom)) for (const q in e) (g.nhom[k] ??= {})[q] = (g.nhom[k][q] ?? 0) + e[q];
      for (const [k, e] of Object.entries(j.giao)) g.giao[k] = g.giao[k] ? g.giao[k].filter((x) => e.con.includes(x)) : e.con; }
    return { ...g, thua: Object.entries(g.giao).filter(([, c]) => c.length) };
  };
  const nTT = Math.max(4, Math.min(8, Math.floor(cpus().length / 2))); const quetTron = quet(nTT, [...Array(nTT).keys()], "q");
  const r = await chay(["--test", "--test-reporter=tap", join(HD, "contract-kho.test.mjs")]);
  const q = await quetTron;
  if (!q) doi(false, "quét trọn kho không chạy hết");
  else {
    const { "ngoài bảng": ngoai, ...trong } = q.nhom; const cong = (k) => Object.values(trong).reduce((a, e) => a + e[k], 0);
    for (const [k, e] of Object.entries(trong).sort()) console.log(`  ${k}: ${e.ban} bản, ${e.item} bản ghi — ĐẠT ${e.dat}, BỎ QUA ${e["bo-qua"]}, HỎNG ${e.hong}`);
    doi(cong("ban") > 60000 && cong("hong") === 0 && cong("bo-qua") === 12, `trọn kho, nguồn trong bảng: ${cong("ban")} bản, ĐẠT ${cong("dat")}, BỎ QUA ${cong("bo-qua")}, HỎNG ${cong("hong")}`);
    doi(ngoai?.hong === 0 && ngoai.dat === 0, `ngoài bảng: ${ngoai?.ban} bản cũ, BỎ QUA hết`);
    doi(trong["S03 v6 tải bù ảnh"]?.dat === 35, `S03 tải bù ảnh 25/11: ${trong["S03 v6 tải bù ảnh"]?.dat} trên 35 bản ĐẠT`);
    doi(q.thua.length === 0, `trường payload có ở mọi bản ghi thật mà bảng không khai: ${q.thua.length} loại bản ghi${q.thua.length ? ` — ${q.thua.map(([k, c]) => `${k}: ${c.slice(0, 5)}`).join("; ")}` : ""}`);
    for (const h of q.hong.slice(0, 8)) console.log(`  ${h.k} ${h.ngay}: ${che(h.lech.join(" | ")).slice(0, 300)}`);
    // chiều đỏ của phép so trường: bảng thiếu payload S10 thì phần 1 trên 40 kho đã thấy
    mkdirSync(join(tam, "c")); writeFileSync(join(tam, "c", "kiem.mjs"), readFileSync(join(HD, "kiem.mjs")));
    const pha = trongMa.replace('stock_table: tenTruong("s10-bang-hang", "stock_table", "payload"),', "stock_table: [],"); if (pha === trongMa) throw new Error("KHÔNG TÌM THẤY CHỖ PHÁ");
    writeFileSync(join(tam, "c", "hop-dong.mjs"), pha);
    const d = await quet(40, [0], "d", { BT3_HOP_DONG: join(tam, "c") });
    doi(d?.thua.some(([k, c]) => k.startsWith("S10") && c.includes("total_record")), "chiều đỏ: bảng bỏ khai payload S10 thì phép so gọi tên total_record");
  }
  rmSync(tam, { recursive: true, force: true });
  doi(r.status === 0 && so(r, "fail") === 0 && so(r, "skipped") === 0 && so(r, "pass") >= 38, `test kho: ${so(r, "pass")} xanh, ${so(r, "fail")} đỏ, ${so(r, "skipped")} bỏ qua`);
  inDo(r);
  const cap = /bảng (\d+) lượt kiểm trên (\d+) cặp/.exec(r.stdout); const luot = r.stdout.split("\n").filter((l) => / · v\d+ · .* · (dat|bo-qua)$/.test(l));
  const boQua = luot.filter((l) => l.endsWith("bo-qua")).length;
  doi(cap && luot.length === Number(cap[1]) && luot.length - boQua > 0, `mọi cặp thành phố × nguồn × phiên bản: ${cap?.[1]} lượt trên ${cap?.[2]} cặp, ${luot.length - boQua} ĐẠT, ${boQua} BỎ QUA có lý do khai, 0 HỎNG`);
  const v1 = /trọn hai họ v1: (\d+) bản — ĐẠT (\d+) · BỎ QUA (\d+) · HỎNG (\d+)/.exec(r.stdout);
  doi(v1 && Number(v1[1]) >= 3000 && v1[4] === "0", `trọn bản phiên bản 1 của S02, S03: ${v1?.[1]} bản, ĐẠT ${v1?.[2]}, BỎ QUA ${v1?.[3]}, HỎNG ${v1?.[4]}`);
  ket();
}

if (AC === "BT3-AC-10") {
  // bản hỏng cấy từ bản THẬT của từng nguồn, giữ nguyên tên thư mục thật, đặt trong một kho tạm; app/ nối về kho thật để mượn pg
  const g = mkdtempSync(join(tmpdir(), "bt3-kin-")); const khoTam = join(g, "collector", "snapshots");
  try {
    mkdirSync(khoTam, { recursive: true }); symlinkSync(join(KHO, "../../app"), join(g, "app"));
    const banHong = [];
    for (const [ma, khai] of Object.entries(HOP_DONG.nguon)) {
      const ban = [...theoTen].filter(([t]) => maCua(t) === ma).flatMap(([, x]) => x).sort((a, b) => (a.luc < b.luc ? 1 : -1)); let m = null; let x = null;
      for (const y of ban) { try { const mm = JSON.parse(readFileSync(join(y.d, "manifest.json"), "utf8")); if (!m || (mm.counts.items > 0 && !(m.counts.items > 0))) { m = mm; x = y; } if (m.counts.items > 0) break; } catch { /* bản không có manifest */ } }
      if (!x) { doi(false, `${khai.ma}: không có bản để cấy`); continue; }
      const f = m.files.find((y) => /^items-/.test(y.name)); let items = [];
      if (f) { const a = JSON.parse(gunzipSync(readFileSync(join(x.d, f.name))).toString("utf8")); items = (Array.isArray(a) ? a : a.items).slice(0, 30); }
      if (!items.length) items = [{ source: m.source, kind: khai.kinds[0] }];
      for (const it of items) { it.meta = {}; it.payload = {}; delete it.fetchedAt; }
      const d = join(khoTam, m.city, x.d.split("/").pop()); mkdirSync(d, { recursive: true });
      const z = gzipSync(JSON.stringify(items)); writeFileSync(join(d, "items-0001.json.gz"), z); writeFileSync(join(d, "khoa.bin"), "x"); chmodSync(join(d, "khoa.bin"), 0);
      writeFileSync(join(d, "manifest.json"), JSON.stringify({ ...m, counts: { items: 9 }, files: [{ name: "items-0001.json.gz", bytes: 1, sha256: createHash("sha256").update(z).digest("hex") }, { name: "khoa.bin", bytes: 1, sha256: "0" }, { name: `${m.source}.txt` }] }));
      banHong.push({ ma: khai.ma, d });
    }
    // hai bản chép: nguyên bản, và bản bỏ bước che (chiều đỏ)
    const banMa = (ten, sua) => { const c = join(g, ten); mkdirSync(c); for (const t of ["hop-dong.mjs", "kiem.mjs", "contract-kho.test.mjs"]) { const chu = readFileSync(join(HD, t), "utf8"); writeFileSync(join(c, t), sua && t === "kiem.mjs" ? sua(chu) : chu); } return c; };
    const goChe = (chu) => { const p = chu.replace("export function cheTen(chu, cacTen) {", "export function cheTen(chu, cacTen) { return chu;"); if (p === chu) throw new Error("KHÔNG TÌM THẤY CHỖ PHÁ"); return p; };
    const nguyen = banMa("nguyen"); const boChe = banMa("bo-che", goChe);
    const lenh = (c, d) => { const r = spawnSync(process.execPath, [join(c, "kiem.mjs"), d], { encoding: "utf8", timeout: 60000, env: { ...process.env, ZK_SNAPSHOT_ROOT: khoTam } }); return { ...r, chu: r.stdout + r.stderr }; };
    const kq = banHong.map((x) => ({ ma: x.ma, r: lenh(nguyen, x.d) }));
    for (const { ma, r } of kq) doi(r.status === 1 && /^LỆCH /m.test(r.stdout) && demTen(r.chu) === 0, `lệnh kiểm trên bản hỏng ${ma}: ${r.stdout.split("\n").filter((l) => l.startsWith("LỆCH")).length} dòng lệch, ${demTen(r.chu)} chỗ in tên thật`);
    doi(kq.some((x) => x.r.stdout.includes("'S02-v2-") || x.r.stdout.includes("S02v2-") || /kind '[^']*S02[^']*v2-/.test(x.r.stdout)), "loại bản ghi S02 in bằng mã S02");
    const khoTest = (c, kho) => new Promise((xong) => { // ba lượt chạy song song
      const p = spawn(process.execPath, ["--test", "--test-reporter=spec", join(c, "contract-kho.test.mjs")], { env: { ...process.env, ZK_SNAPSHOT_ROOT: kho } }); let chu = "";
      for (const o of [p.stdout, p.stderr]) { o.setEncoding("utf8"); o.on("data", (b) => { chu += b; }); }
      p.on("close", (status) => xong({ status, chu, so: (k) => Number(new RegExp(`ℹ ${k} (\\d+)`).exec(chu)?.[1] ?? -1) }));
    });
    const [that, doKho, lo] = await Promise.all([khoTest(HD, KHO), khoTest(nguyen, khoTam), khoTest(boChe, khoTam)]);
    doi(that.status === 0 && that.so("pass") >= 38 && demTen(that.chu) === 0, `lệnh kiểm kho trên kho thật: ${that.so("pass")} ca xanh, ${that.chu.length} ký tự in ra, ${demTen(that.chu)} chỗ in tên thật`);
    doi(doKho.status !== 0 && doKho.so("fail") >= 8 && demTen(doKho.chu) === 0, `lệnh kiểm kho trên kho hỏng: ${doKho.so("fail")} ca đỏ, ${doKho.chu.length} ký tự in ra, ${demTen(doKho.chu)} chỗ in tên thật`);
    const d1 = banHong.reduce((a, x) => a + demTen(lenh(boChe, x.d).chu), 0); const d2 = demTen(lo.chu);
    doi(d1 > 0 && d2 > 0, `chiều đỏ, bỏ bước che: lệnh kiểm lộ ${d1} chỗ, lệnh kiểm kho lộ ${d2} chỗ`);
  } finally { rmSync(g, { recursive: true, force: true }); }
  ket();
}

// BT3-AC-6: mọi thư mục nguồn có bản trong 30 ngày phải có khuôn; kho thật xanh, bốn kho giả đỏ gọi đúng tên, một kho giả xanh
const a = chayTest(HD, "^\\(1b\\)");
doi(a.status === 0 && so(a, "pass") === 1, "kho thật: không nguồn nào có bản mới trong 30 ngày mà thiếu khuôn");
inDo(a);
console.log(`ghi nhận: ${[...theoTen].filter(([t]) => maCua(t) === null).length} tên thư mục chưa có trong sổ nguồn, đều chỉ có bản cũ hơn 30 ngày`);
const tam = mkdtempSync(join(tmpdir(), "bt3-kho-"));
try {
  // kho giả kèm sổ nguồn giả: bộ kiểm mượn pg ở <gốc kho>/app, nên đặt một pg giả ở đó
  const caGia = (nhan, { ten, ngay, soNguon = [], go, khongMoc, gio = "gia" }) => {
    const g = mkdtempSync(join(tam, "g-")); const pg = join(g, "app", "node_modules", "pg"); mkdirSync(pg, { recursive: true });
    writeFileSync(join(g, "app", "package.json"), "{}"); writeFileSync(join(pg, "package.json"), '{"name":"pg","main":"i.js"}');
    writeFileSync(join(pg, "i.js"), `exports.Client = class { async connect() {} async end() {} async query() { return { rows: ${JSON.stringify(soNguon.map(([code, t]) => ({ code, source_ids: [t] })))} }; } };`);
    const id = `vn__${ten}__${gio}`; const luc = khongMoc ? null : new Date(Date.now() - ngay * 864e5).toISOString(); mkdirSync(join(g, "collector", "snapshots", "vn", id), { recursive: true });
    writeFileSync(join(g, "collector", "snapshots", "vn", id, "manifest.json"), JSON.stringify({ snapshotId: id, city: "vn", source: ten, startedAt: luc, finishedAt: luc, schemaVersion: 1, counts: { items: 0 }, coverage: {}, files: [] }));
    const c = join(g, "c"); mkdirSync(c); for (const t of ["kiem.mjs", "contract-kho.test.mjs"]) writeFileSync(join(c, t), readFileSync(join(HD, t)));
    const ma = go ? trongMa.replace(`\n    "${go}": {`, `\n    "S9${go[2]}": {`) : trongMa; if (go && ma === trongMa) throw new Error("KHÔNG TÌM THẤY CHỖ PHÁ");
    writeFileSync(join(c, "hop-dong.mjs"), ma);
    return spawnSync(process.execPath, ["--test", "--test-reporter=tap", "--test-name-pattern=^\\(1b\\)", join(c, "contract-kho.test.mjs")], { encoding: "utf8", timeout: 60000, env: { ...process.env, ZK_SNAPSHOT_ROOT: join(g, "collector", "snapshots") } });
  };
  const doPhai = (nhan, ca, chu) => { const r = caGia(nhan, ca); doi(r.status !== 0 && so(r, "fail") === 1 && r.stdout.includes(chu), `chiều đỏ, ${nhan}: đỏ và gọi «${chu}»`); };
  doPhai("nguồn mới có mã trong sổ", { ten: "bo-gia-moi", ngay: 1, soNguon: [["S98", "bo-gia-moi"]] }, "S98");
  doPhai("thư mục mới chưa có trong sổ", { ten: "bo-gia-la", ngay: 1 }, "chưa có trong sổ nguồn");
  doPhai("nguồn đã ngừng thu lại", { ten: "s07-danh-muc", ngay: 1 }, "S07");
  const tenGio = (n) => new Date(Date.now() - n * 864e5).toISOString().replace(/[:.Z]/g, "");
  doPhai("nguồn mới, manifest không có mốc giờ nào", { ten: "bo-gia-moi", soNguon: [["S98", "bo-gia-moi"]], khongMoc: true }, "S98");
  doPhai("nguồn mới, chỉ tên thư mục có ngày (hôm qua)", { ten: "bo-gia-moi", soNguon: [["S98", "bo-gia-moi"]], khongMoc: true, gio: tenGio(1) }, "S98");
  doPhai("bảng mất S03", { ten: "bo-gia-s03", ngay: 1, soNguon: [["S03", "bo-gia-s03"]], go: "S03" }, "S03");
  doPhai("bảng mất S06", { ten: "bo-gia-s06", ngay: 1, soNguon: [["S06", "bo-gia-s06"]], go: "S06" }, "S06");
  for (const [nhan, ca] of [["nguồn đã khai, bản mới", { ten: "bo-gia-s03", ngay: 1, soNguon: [["S03", "bo-gia-s03"]] }], ["thư mục lạ, bản 60 ngày trước", { ten: "bo-gia-la", ngay: 60 }], ["thư mục lạ, không mốc giờ, tên thư mục ghi 60 ngày trước", { ten: "bo-gia-la", khongMoc: true, gio: tenGio(60) }]]) {
    const r = caGia(nhan, ca); doi(r.status === 0 && so(r, "pass") === 1 && so(r, "skipped") === 0, `không đỏ oan, ${nhan}: xanh`); }
} finally { rmSync(tam, { recursive: true, force: true }); }
ket();
