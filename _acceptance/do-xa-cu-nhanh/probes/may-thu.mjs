// HT98 trên bản chép DB máy thu; chạy qua may-thu.sh (M5). Chỉ in số đếm, giây, mã tin. Mỗi dòng ĐẠT/ĐỎ là một điều kiện; một ĐỎ thì thoát 1.
//   không đối số: E1 (mỗi lần gọi thật chạy hai hàm) · E4, E5 (bốn lượt xen kẽ và một lượt cấy lỗi) · E2 (mọi chữ bài × mọi thị trường)
//   sau-gop: E11, bốn ca chưa đo được, ca không đổi gì, bốn ca hàm sai (bài cũ, bài mới tự thành tin, bài đã rời tin, bài mới vào tin cũ), ca đổi do việc khác
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { appendFileSync, mkdirSync, readFileSync, utimesSync, writeFileSync } from "node:fs";
import os from "node:os";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";

const GOI = /(?<![\p{L}\d])(?:phường|xã|thị trấn|p\.|x\.)\s*/gu;
const MO = (f) => new URL(f, new URL("../../../pipeline/", import.meta.url));
if (!isMainThread) {
  const { cu } = await import("./ham-cu.mjs"), { matchXaCuCoTienTo: moi } = await import(MO("lib/dvhc.mjs"));
  const tatCa = (text, bd, het) => { // mọi tên khớp, dài trước, để dựng bản hỏng
    const chu = text.normalize("NFC").toLowerCase(), ra = [], dai = new Set([...bd.keys()].map((t) => t.length));
    for (const m of chu.matchAll(GOI)) for (const n of dai) { const i = m.index + m[0].length, id = bd.get(chu.slice(i, i + n)); if (id !== undefined && n >= 2 && (!het || !/^[\p{L}\d]/u.test(chu.slice(i + n)))) ra.push([n, id]); }
    return ra.sort((a, b) => b[0] - a[0]);
  };
  const HONG = { "bỏ soát hết tên": (t, b) => tatCa(t, b, false)[0]?.[1] ?? null, "lấy tên ngắn nhất": (t, b) => tatCa(t, b, true).at(-1)?.[1] ?? null, "không nhường khi hai xã cùng độ dài": (t, b) => tatCa(t, b, true)[0]?.[1] ?? null };
  const s = { goi: 0, co: 0, lech: 0, msCu: 0, msMoi: 0, hong: Object.fromEntries(Object.keys(HONG).map((k) => [k, 0])) };
  parentPort.on("message", (lo) => {
    if (!lo) { parentPort.postMessage({ xong: s }); parentPort.close(); return; }
    for (const bd of workerData.values()) {
      let t = performance.now(); const a = lo.map((x) => cu(x, bd)); s.msCu += performance.now() - t;
      t = performance.now(); const b = lo.map((x) => moi(x, bd)); s.msMoi += performance.now() - t; s.goi += lo.length;
      for (let i = 0; i < lo.length; i++) { if (a[i]) s.co++; if (a[i] !== b[i]) s.lech++; for (const k in HONG) if (HONG[k](lo[i], bd) !== a[i]) s.hong[k]++; }
    }
    parentPort.postMessage({ can: true });
  });
} else await chinh();

async function chinh() {
  const u = process.env.DATABASE_URL;
  if (!/\/oneinvest_ht98_mt$/.test(u ?? "")) { console.error("sai DB"); process.exit(2); }
  const { S, md5 } = await import("./moc-ham.mjs"), { soVoiGit, BAN_CU } = await import("./ham-cu.mjs");
  const { __thanCay } = await import(MO("lib/dvhc.mjs")), { runTransformZalo } = await import(MO("transform-zalo.mjs"));
  const { docBiDanhAnToan, docThiTruongCoXa } = await import(MO("lib/osm.mjs"));
  const pg = createRequire(MO("package.json"))("pg"), c = new pg.Client({ connectionString: u }); await c.connect();
  let hong = 0; const xet = (ma, dk, noi) => { console.log(`${dk ? "ĐẠT" : "ĐỎ "} ${ma} ${noi}`); if (!dk) hong++; };
  const chuan = (x) => x.replace(/\s+/g, " ").replace(/^export /, "").replace(/matchXaCuCoTienTo|matchCay/, "F");
  xet("E1", chuan(__thanCay) !== chuan(BAN_CU), `hàm của cây khác thân hàm cũ; hàm cũ là bản chép nguyên văn của ${soVoiGit()}`);
  const tai = () => os.loadavg().map((x) => x.toFixed(1)).join(" "), log0 = console.log, warn0 = console.warn;
  const gom = process.argv[2] === "sau-gop" ? { gom: "bat" } : {}; // E11 chạy như máy thu sau khi bật gom hai tầng: một tin gồm được nhiều bài chữ khác nhau
  const luot = async (che, them = {}) => {
    Object.assign(S, { che, goi: 0, co: 0, lech: 0, ms: 0, chu: null, ...them }); console.log = () => {}; console.warn = () => {};
    const t = performance.now(), t0 = tai();
    try { await runTransformZalo(c, { bangDoi: "/tmp/ht98-bang-doi.tsv", ...gom }); } finally { console.log = log0; console.warn = warn0; }
    return { giay: (performance.now() - t) / 1000, ham: S.ms / 1000, goi: S.goi, co: S.co, lech: S.lech, tai: t0 };
  };
  const ghi = async (che, them) => { await c.query("BEGIN"); const r = await luot(che, them); await c.query("COMMIT"); console.log(`  lượt «${che}» có ghi: ${r.giay.toFixed(1)} s, ${r.goi} lần gọi · tải ${r.tai}`); return r; };
  // Tin đã có dự án thì cột khu vực bị kéo về tỉnh của dự án (143), cấy gì cũng có thể không đổi: mọi ca cấy chỉ chọn tin chưa có dự án.
  const KHONG_DA = `AND NOT EXISTS (SELECT 1 FROM field_assertions f WHERE f.field = 'project_node_id' AND f.retracted_at IS NULL AND f.subject_key IN (SELECT 'S03:' || b::text FROM unnest(o.post_ids) b))`;
  const soBaiCungChu = async (bai) => (await c.query("SELECT count(DISTINCT post_id)::int n FROM stg_zalo_posts WHERE text = (SELECT text FROM stg_zalo_posts WHERE post_id::text = $1 ORDER BY captured_at DESC LIMIT 1)", [bai])).rows[0].n;
  // Một tin một bài, hôm nay chỉ gắn cấp thị trường: chữ của nó đã đi vào hàm mà không ra xã.
  const chonTin = async (daGoi) => {
    const { chuDocS03 } = await import(MO("transform-zalo.mjs"));
    const { rows } = await c.query(`SELECT o.offer_id tin, o.area_id kv, o.post_ids[1]::text bai, (SELECT p.text FROM stg_zalo_posts p WHERE p.post_id::text = o.post_ids[1]::text ORDER BY captured_at DESC LIMIT 1) chu
      FROM sale_offer_records o JOIN areas a ON a.id = o.area_id AND a.region_type = 'market' WHERE o.source = 'S03' AND o.retired_at IS NULL AND cardinality(o.post_ids) = 1 ${KHONG_DA} ORDER BY o.offer_id LIMIT 200`);
    let so = null; for (const r of rows.map((r) => ({ ...r, chu: chuDocS03(r.chu) }))) if (r.chu.trim() && daGoi.has(r.chu) && (await soBaiCungChu(r.bai)) === 1) { so = r; break; } // chữ ấy ở bài khác nữa thì ca cấy chạm nhiều tin
    if (!so) throw new Error("không tìm được tin để cấy");
    const xa = (await c.query(`SELECT id FROM areas WHERE parent_id = $1 AND region_type = 'submarket' ORDER BY id LIMIT 1`, [so.kv])).rows[0].id;
    return { tin: so.tin, dich: md5(so.chu), sai: xa };
  };
  // Một tin nhiều bài, chỉ gắn cấp thị trường; bài `moi` có chữ không bài nào khác của tin mang, và chữ ấy đã đi vào hàm.
  const chonTinNhieuBai = async (daGoi) => {
    const { chuDocS03 } = await import(MO("transform-zalo.mjs"));
    const { rows } = await c.query(`SELECT o.offer_id tin, o.area_id kv, (SELECT json_agg(json_build_object('bai', b::text, 'chu', (SELECT p.text FROM stg_zalo_posts p WHERE p.post_id::text = b::text ORDER BY captured_at DESC LIMIT 1))) FROM unnest(o.post_ids) b) ds
      FROM sale_offer_records o JOIN areas a ON a.id = o.area_id AND a.region_type = 'market' WHERE o.source = 'S03' AND o.retired_at IS NULL AND cardinality(o.post_ids) BETWEEN 2 AND 6 ${KHONG_DA} ORDER BY o.offer_id LIMIT 500`);
    for (const r of rows) {
      const ds = r.ds.map((x) => ({ bai: x.bai, chu: chuDocS03(x.chu) })), moi = ds.find((x) => x.chu.trim() && daGoi.has(x.chu) && ds.filter((y) => y.chu === x.chu).length === 1), cu = ds.find((x) => x !== moi);
      if (!moi || !cu) continue;
      if ((await soBaiCungChu(moi.bai)) !== 1) continue;
      const xa = (await c.query(`SELECT id FROM areas WHERE parent_id = $1 AND region_type = 'submarket' ORDER BY id LIMIT 1`, [r.kv])).rows[0].id;
      return { tin: r.tin, kv: r.kv, n: ds.length, baiCu: cu.bai, baiMoi: moi.bai, dich: md5(moi.chu), sai: xa };
    }
    throw new Error("không tìm được tin nhiều bài để cấy");
  };
  await c.query("ANALYZE");
  try { if (process.argv[2] === "sau-gop") await sauGop(); else await doChinh(); } catch (e) { console.log = log0; xet("đo", false, e.stack ?? e.message); } finally { await c.end().catch(() => {}); }
  console.log(hong ? `ĐỎ: ${hong} điều kiện` : "ĐẠT mọi điều kiện"); process.exitCode = hong ? 1 : 0;

  async function doChinh() {
    const daGoi = new Set(), so = await ghi("so", { chu: daGoi });
    console.log(`[1] lượt gọi thật: ${so.goi} lần gọi, ${so.co} lần ra xã, LỆCH ${so.lech}`);
    const chup = async () => {
      const o = (await c.query(`SELECT offer_id k, md5((to_jsonb(o) - 'updated_at' - 'modification_timestamp' - 'field_provenance' - 'retired_at')::text || (retired_at IS NULL)::text) h FROM sale_offer_records o WHERE source = 'S03'`)).rows;
      const f = (await c.query(`SELECT subject_key k, md5(string_agg(concat_ws('|', field, value, method, rule_id), ',' ORDER BY field, value, method, rule_id)) h FROM field_assertions WHERE retracted_at IS NULL AND subject_key LIKE 'S03:%' GROUP BY 1`)).rows;
      return [new Map(o.map((r) => [r.k, r.h])), new Map(f.map((r) => [r.k, r.h]))];
    };
    const khac = (a, b) => [...new Set([...a.keys(), ...b.keys()])].filter((k) => a.get(k) !== b.get(k)).length;
    const cay = await chonTin(daGoi), r = [], anh = []; let rut = -1;
    for (const che of ["cu", "moi", "cu", "moi", "hong"]) {
      await c.query("BEGIN"); const x = await luot(che, che === "hong" ? cay : {}); anh.push(await chup());
      if (che === "hong") { await c.query("UPDATE field_assertions SET retracted_at = clock_timestamp(), retract_reason = 'ht98-doi-chung' WHERE id = (SELECT max(id) FROM field_assertions WHERE retracted_at IS NULL AND subject_key LIKE 'S03:%')"); rut = khac(anh.at(-1)[1], (await chup())[1]); }
      await c.query("ROLLBACK"); r.push(x);
      console.log(`[2] ${{ cu: "hàm cũ", moi: "hàm mới", hong: "cấy một bài sai xã" }[che]}: cả lượt dựng tin ${x.giay.toFixed(1)} s, riêng hàm ${x.ham.toFixed(1)} s, ${x.goi} lần gọi, ${x.co} ra xã · tải ${x.tai}`);
    }
    xet("E1", so.goi > 0 && so.goi === r[0].goi && so.lech === 0, `${so.goi} lần gọi, bằng lượt chỉ chạy hàm cũ ${r[0].goi}, lệch ${so.lech}`);
    for (const [ten, i, j] of [["cũ và cũ (đối chứng)", 0, 2], ["cũ và mới", 0, 1], ["cũ và mới, lần hai", 2, 3]]) {
      const a = khac(anh[i][0], anh[j][0]), b = khac(anh[i][1], anh[j][1]);
      xet("E4", anh[i][0].size > 0 && anh[i][1].size > 0 && a === 0 && b === 0, `so ${ten}: ${anh[i][0].size} tin, khác ${a}; ${anh[i][1].size} bài có phát biểu, khác ${b}`);
    }
    const do1 = khac(anh[1][0], anh[4][0]); xet("E4", r[4].co > 0 && do1 > 0, `chiều đỏ: cấy một bài sai xã thì phép so thấy ${do1} tin khác`);
    xet("E4", rut === 1, `chiều đỏ: rút một phát biểu trường thì phép so thấy ${rut} bài khác`);
    const tb = (i, j) => (r[i].giay + r[j].giay) / 2, bot = tb(0, 2) - tb(1, 3);
    xet("E5", r[1].ham <= 5 && r[3].ham <= 5 && bot >= 60, `hàm mới ${r[1].ham.toFixed(1)} và ${r[3].ham.toFixed(1)} s; cả lượt ${tb(0, 2).toFixed(1)} s còn ${tb(1, 3).toFixed(1)} s, bớt ${bot.toFixed(1)} s`);
    const bd = await docBiDanhAnToan(c, await docThiTruongCoXa(c));
    const chu = (await c.query("SELECT DISTINCT text FROM stg_zalo_posts WHERE coalesce(text, '') <> ''")).rows.map((x) => x.text);
    let vi = 0; const lo = () => (vi < chu.length ? chu.slice(vi, (vi += 2000)) : null), t = performance.now();
    const kq = await Promise.all(Array.from({ length: 8 }, () => new Promise((ok, loi) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: bd }); w.on("error", loi); w.on("message", (m) => (m.xong ? ok(m.xong) : w.postMessage(lo()))); w.postMessage(lo()); })));
    const cong = (f) => kq.reduce((a, x) => a + f(x), 0), cap = cong((x) => x.goi);
    xet("E2", cap > 0 && cap === chu.length * bd.size && cong((x) => x.lech) === 0, `[3] ${chu.length} chữ bài × ${bd.size} thị trường = ${cap} cặp, ra xã ${cong((x) => x.co)}, lệch ${cong((x) => x.lech)} · giây hàm cũ ${(cong((x) => x.msCu) / 1000).toFixed(0)}, hàm mới ${(cong((x) => x.msMoi) / 1000).toFixed(1)} · ${((performance.now() - t) / 1000).toFixed(0)} s đồng hồ`);
    for (const k of Object.keys(kq[0].hong)) { const n = cong((x) => x.hong[k]); if (k === "lấy tên ngắn nhất") xet("E2", n > 0, `bản hỏng «${k}» lệch ${n}`); else console.log(`    bản hỏng «${k}» lệch ${n}${n ? "" : " — dữ liệu thật không phân biệt được, ca của test lo"}`); }
  }

  async function sauGop() {
    const TEP = `/tmp/ht98-khu-vuc-${process.pid}.json`, TEP2 = `${TEP}.moi`, NK = `/tmp/ht98-nhat-ky-${process.pid}.log`, MA = fileURLToPath(MO("lib/dvhc.mjs")), CU = `/tmp/ht98-cu-${process.pid}/pipeline/lib`;
    const kiem = fileURLToPath(new URL("./sau-gop.mjs", import.meta.url)), moc = new URL("./moc-ham.mjs", import.meta.url).href, goc = fileURLToPath(MO("../"));
    const goi = (doi, cay) => { const r = spawnSync(process.execPath, [...(cay ? ["--import", moc] : []), kiem, ...doi], { encoding: "utf8", env: { ...process.env, ...(cay ? { HT98_HONG: cay.dich, HT98_SAI: cay.sai } : {}) } }); console.log(((r.stdout ?? "") + (r.stderr ?? "")).trim().replace(/^/gm, "    ")); return { ma: r.status, ra: (r.stdout ?? "") + (r.stderr ?? "") }; };
    // Dòng nhật ký do chính bộ ghi của bộ nạp in ra (scripts/lib/job-step.sh), giây tính như job_step: hai mốc giây tròn trừ nhau.
    const giayTron = () => Math.floor(Date.now() / 1000), nghi = (s) => new Promise((ok) => setTimeout(ok, s * 1000));
    const buoc = async (viec, maThoat = 0) => {
      const t0 = giayTron(), ra = await viec(), g = giayTron() - t0;
      const w = spawnSync("bash", ["-c", 'source scripts/lib/job-step.sh; job_step_ghi zalo-import-daily transform-zalo "$1" "$2"', "_", String(maThoat), String(g)], { cwd: goc, encoding: "utf8", env: { ...process.env, S03_LUOT_NHANH: "1" } });
      if (w.status !== 0 || !w.stderr.startsWith("JOB STEP ")) throw new Error("bộ ghi nhật ký của bộ nạp không in dòng nào");
      appendFileSync(NK, w.stderr); return ra;
    };
    const NK0 = `${NK}.0`; writeFileSync(NK0, ""); // như ap.md: truyền hai nhật ký, lượt ban ngày và lượt nửa đêm
    const so = (tep = TEP, ma = MA) => ["so", "--truoc", tep, "--nhat-ky", `${NK0},${NK}`, "--ma", ma];
    const bam = async () => (await c.query("SELECT md5(string_agg(o::text, '' ORDER BY offer_id)) h FROM sale_offer_records o WHERE source = 'S03'")).rows[0].h;
    const daGoi = new Set(); writeFileSync(NK, ""); await ghi("moi", { chu: daGoi });
    const b0 = await bam(), chup = goi(["chup", "--out", TEP]); let k;
    const cau = (r, m, ...khuon) => r.ma === m && khuon.every((x) => (typeof x === "string" ? r.ra.includes(x) : x.test(r.ra)));
    const t0 = readFileSync(TEP, "utf8"), lai = goi(["chup", "--out", TEP]); xet("E11", lai.ma === 2 && readFileSync(TEP, "utf8") === t0, `chụp đè lên ảnh cũ: thoát ${lai.ma}, ảnh cũ còn nguyên`);
    k = goi(so()); xet("E11", chup.ma === 0 && cau(k, 2, "sau khi mã mới đã về máy; không còn mốc trước"), `ảnh chụp lấy sau khi mã mới đã về máy: thoát ${k.ma}, không kết luận`);
    await nghi(4); await buoc(async () => {}); await nghi(4); utimesSync(MA, new Date(), new Date()); // lượt mã 0 nằm giữa lúc chụp và lúc mã mới về
    k = goi(so()); xet("E11", cau(k, 2, "chưa có lượt dựng tin nào bắt đầu sau lúc mã mới về máy"), `chỉ có lượt dựng tin chạy trước lúc mã mới về: thoát ${k.ma}, không kết luận`);
    await nghi(4); await buoc(async () => {}, 1); k = goi(so()); xet("E11", cau(k, 2, "chưa có lượt dựng tin nào bắt đầu sau lúc mã mới về máy"), `lượt dựng tin sau lúc mã mới về bị lỗi: thoát ${k.ma}, không kết luận`);
    mkdirSync(CU, { recursive: true }); for (const f of ["dvhc.mjs", "osm.mjs"]) writeFileSync(`${CU}/${f}`, spawnSync("git", ["show", `f173b6062:pipeline/lib/${f}`], { cwd: goc, encoding: "utf8" }).stdout);
    k = goi(so(TEP, `${CU}/dvhc.mjs`)); xet("E11", cau(k, 2, "còn hàm cũ, main chưa được kéo về"), `checkout còn mã cũ: thoát ${k.ma}, không kết luận`);
    await nghi(4); await buoc(() => ghi("moi")); const b1 = await bam(); k = goi(so()); const b2 = await bam();
    xet("E11", cau(k, 0, /; 0 tin đổi khu vực, 0 bài không còn trong tin nào, 0 bài mới vào tin;/, /khác hàm cũ: 0 tin · do việc khác: 0 tin/), `dựng lại không bài mới: thoát ${k.ma}`);
    xet("E11", b1 === b2 && b0.length === 32, "lệnh không đổi bảng tin");
    // Hàm sai ở một bài đã có trong ảnh chụp; rồi cùng bài ấy, bỏ khỏi ảnh chụp: bài mới tự thành một tin.
    const cay = await chonTin(daGoi); await buoc(() => ghi("hong", cay)); k = goi(so(), cay);
    xet("E11", cau(k, 1, `LÙI: ${cay.tin}`, /khác hàm cũ: 1 tin/), `hàm mới trả sai một bài: thoát ${k.ma}, gọi đúng mã tin`);
    const boBai = (dk) => { const a = JSON.parse(readFileSync(TEP, "utf8")), n = a.dong.length; a.dong = a.dong.filter((r) => !dk(r)); writeFileSync(TEP2, JSON.stringify(a)); return n - a.dong.length; };
    const bo1 = boBai((r) => r.tin === cay.tin); k = goi(so(TEP2), cay);
    xet("E11", bo1 === 1 && cau(k, 1, `LÙI: ${cay.tin}`, "0 tin đổi khu vực", "1 bài mới vào tin"), `hàm mới trả sai một bài mới tự thành tin: thoát ${k.ma}, gọi đúng mã tin`);
    // Bài có trong ảnh chụp mà nay không còn trong tin nào: lấy một bài có chữ đang ngoài mọi tin, thêm vào ảnh chụp; hàm sai đúng ở bài ấy.
    const { chuDocS03 } = await import(MO("transform-zalo.mjs"));
    const ngoai = (await c.query(`SELECT p.post_id::text bai, p.text chu FROM stg_zalo_posts p WHERE p.conversation_id IS NOT NULL AND length(btrim(p.text)) > 20 AND NOT EXISTS (SELECT 1 FROM sale_offer_records o WHERE o.source = 'S03' AND o.retired_at IS NULL AND p.post_id::text = ANY(o.post_ids::text[]))
      AND (SELECT count(*) FROM stg_zalo_posts q WHERE q.text = p.text) = 1 LIMIT 1`)).rows[0];
    boBai(() => false); { const a = JSON.parse(readFileSync(TEP2, "utf8")); a.dong.push({ bai: ngoai.bai, tin: "offer_ht98_da_roi", kv: null }); writeFileSync(TEP2, JSON.stringify(a)); }
    k = goi(so(TEP2), { dich: md5(chuDocS03(ngoai.chu)), sai: cay.sai });
    xet("E11", cau(k, 1, "LÙI: offer_ht98_da_roi", "1 bài không còn trong tin nào", /khác hàm cũ: 1 tin/), `hàm mới trả sai một bài đã rời tin: thoát ${k.ma}, gọi đúng mã tin cũ`);
    // Bài mới vào một tin cũ: tin nhiều bài, chữ khác nhau, chỉ gắn cấp thị trường; hàm sai đúng ở một bài, bài ấy không có trong ảnh chụp.
    const nhieu = await chonTinNhieuBai(daGoi); await buoc(() => ghi("hong", nhieu));
    const kv = async (bai) => (await c.query("SELECT offer_id tin, area_id kv FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL AND $1 = ANY(post_ids::text[])", [bai])).rows[0] ?? {};
    const cuA = await kv(nhieu.baiCu), cuB = await kv(nhieu.baiMoi), bo2 = boBai((r) => r.bai === nhieu.baiMoi); k = goi(so(TEP2), nhieu);
    xet("E11", cuA.tin === cuB.tin && cuA.kv !== nhieu.kv, `cấy bài mới sai xã làm đổi khu vực của cả tin có bài cũ (${nhieu.n} bài)`);
    xet("E11", bo2 === 1 && cau(k, 1, "LÙI: ", cuA.tin, /khác hàm cũ: 1 tin · do việc khác: 0 tin/, "1 bài mới vào tin"), `hàm mới trả sai một bài mới vào tin cũ: thoát ${k.ma}, gọi đúng mã tin`);
    // Sổ nhóm có thể mang hai dòng cho một nhóm (khoá trần, khoá có tiền tố), thẻ địa chỉ đã duyệt có ghi phường thì đè thị trường khai: đổi mọi dòng
    // của năm nhóm ít tin nhất mà thẻ không ghi phường.
    const { khoaNhomThat } = await import(MO("lib/eval-labels.mjs")), { docTheDaDuyet } = await import(MO("lib/dia-chi-the-nhom.mjs"));
    const coThe = (await docTheDaDuyet(c, khoaNhomThat)).the;
    const docBai = async (loc) => (await c.query(`SELECT p.conversation_id g, o.area_id kv, count(DISTINCT o.offer_id)::int n FROM sale_offer_records o JOIN stg_zalo_posts p ON p.post_id::text = o.post_ids[1]::text
      WHERE o.source = 'S03' AND o.retired_at IS NULL AND cardinality(o.post_ids) = 1 AND p.conversation_id IS NOT NULL ${loc} GROUP BY 1, 2`)).rows;
    const soNhom = (await c.query("SELECT group_key g, market_codes m FROM collection_units WHERE source_code = 'S03' AND cardinality(market_codes) = 1")).rows, chon = new Map();
    // Ưu tiên nhóm có tin chưa có dự án; bản chép không có nhóm nào như vậy thì lấy mọi nhóm.
    for (const loc of [KHONG_DA, ""]) if (!chon.size) for (const b of await docBai(loc)) { const g = khoaNhomThat(b.g), d = soNhom.filter((x) => khoaNhomThat(x.g) === g); if (d.length && d.every((x) => x.m[0] === b.kv) && !coThe.get(g)?.areaId) chon.set(g, { d, m: b.kv, n: (chon.get(g)?.n ?? 0) + b.n }); }
    console.log(`  nhóm khai một thị trường: ${soNhom.length} dòng sổ · thẻ đã duyệt ${coThe.size} · nhóm có tin cấp thị trường khớp ${chon.size}`);
    const nhom = [...chon.values()].sort((a, b) => a.n - b.n).slice(0, 5); if (!nhom.length) throw new Error("không có nhóm để cấy ca thẻ nhóm đổi");
    for (const x of nhom) await c.query("UPDATE collection_units SET market_codes = ARRAY[$2]::text[] WHERE source_code = 'S03' AND group_key = ANY($1)", [x.d.map((y) => y.g), x.m === "vn-hanoi" ? "vn-hcmc" : "vn-hanoi"]);
    await buoc(() => ghi("moi")); k = goi(so()); const n = Number(/do việc khác: (\d+) tin/.exec(k.ra)?.[1] ?? -1);
    xet("E11", k.ma === 0 && n >= 1, `${nhom.length} nhóm đổi thị trường khai (${nhom.reduce((a, x) => a + x.n, 0)} tin một bài): ${n} tin đổi do việc khác, thoát ${k.ma}`);
  }
}
