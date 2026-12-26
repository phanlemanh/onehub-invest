// HT98 trên bản chép DB máy thu; chạy qua may-thu.sh (M5). Chỉ in số đếm, giây, mã tin. Mỗi dòng ĐẠT/ĐỎ là một điều kiện; một ĐỎ thì thoát 1.
//   không đối số: E1 (mỗi lần gọi thật chạy hai hàm) · E4, E5 (bốn lượt xen kẽ và một lượt cấy lỗi) · E2 (mọi chữ bài × mọi thị trường)
//   sau-gop: E11, ba ca của lệnh kiểm sau, và ca chưa có lượt dựng tin nào sau lúc chụp
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { appendFileSync, writeFileSync } from "node:fs";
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
  const luot = async (che, them = {}) => {
    Object.assign(S, { che, goi: 0, co: 0, lech: 0, ms: 0, chu: null, ...them }); console.log = () => {}; console.warn = () => {};
    const t = performance.now(), t0 = tai();
    try { await runTransformZalo(c, { bangDoi: "/tmp/ht98-bang-doi.tsv" }); } finally { console.log = log0; console.warn = warn0; }
    return { giay: (performance.now() - t) / 1000, ham: S.ms / 1000, goi: S.goi, co: S.co, lech: S.lech, tai: t0 };
  };
  const ghi = async (che, them) => { await c.query("BEGIN"); const r = await luot(che, them); await c.query("COMMIT"); console.log(`  lượt «${che}» có ghi: ${r.giay.toFixed(1)} s, ${r.goi} lần gọi · tải ${r.tai}`); return r; };
  // Một tin một bài, hôm nay chỉ gắn cấp thị trường: chữ của nó đã đi vào hàm mà không ra xã.
  const chonTin = async (daGoi) => {
    const { chuDocS03 } = await import(MO("transform-zalo.mjs"));
    const { rows } = await c.query(`SELECT o.offer_id tin, o.area_id kv, (SELECT p.text FROM stg_zalo_posts p WHERE p.post_id::text = o.post_ids[1]::text ORDER BY captured_at DESC LIMIT 1) chu
      FROM sale_offer_records o JOIN areas a ON a.id = o.area_id AND a.region_type = 'market' WHERE o.source = 'S03' AND o.retired_at IS NULL AND cardinality(o.post_ids) = 1 ORDER BY o.offer_id LIMIT 200`);
    const so = rows.map((r) => ({ ...r, chu: chuDocS03(r.chu) })).find((r) => r.chu.trim() && daGoi.has(r.chu));
    if (!so) throw new Error("không tìm được tin để cấy");
    const xa = (await c.query(`SELECT id FROM areas WHERE parent_id = $1 AND region_type = 'submarket' ORDER BY id LIMIT 1`, [so.kv])).rows[0].id;
    return { tin: so.tin, dich: md5(so.chu), sai: xa };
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
    const cay = await chonTin(daGoi), r = [], anh = [];
    for (const che of ["cu", "moi", "cu", "moi", "hong"]) {
      await c.query("BEGIN"); const x = await luot(che, che === "hong" ? cay : {}); anh.push(await chup()); await c.query("ROLLBACK"); r.push(x);
      console.log(`[2] ${{ cu: "hàm cũ", moi: "hàm mới", hong: "cấy một bài sai xã" }[che]}: cả lượt dựng tin ${x.giay.toFixed(1)} s, riêng hàm ${x.ham.toFixed(1)} s, ${x.goi} lần gọi, ${x.co} ra xã · tải ${x.tai}`);
    }
    xet("E1", so.goi > 0 && so.goi === r[0].goi && so.lech === 0, `${so.goi} lần gọi, bằng lượt chỉ chạy hàm cũ ${r[0].goi}, lệch ${so.lech}`);
    for (const [ten, i, j] of [["cũ và cũ (đối chứng)", 0, 2], ["cũ và mới", 0, 1], ["cũ và mới, lần hai", 2, 3]]) {
      const a = khac(anh[i][0], anh[j][0]), b = khac(anh[i][1], anh[j][1]);
      xet("E4", anh[i][0].size > 0 && anh[i][1].size > 0 && a === 0 && b === 0, `so ${ten}: ${anh[i][0].size} tin, khác ${a}; ${anh[i][1].size} bài có phát biểu, khác ${b}`);
    }
    const do1 = khac(anh[1][0], anh[4][0]); xet("E4", r[4].co > 0 && do1 > 0, `chiều đỏ: cấy một bài sai xã thì phép so thấy ${do1} tin khác`);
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
    const TEP = `/tmp/ht98-khu-vuc-${process.pid}.json`, NK = `/tmp/ht98-nhat-ky-${process.pid}.log`, kiem = fileURLToPath(new URL("./sau-gop.mjs", import.meta.url)), moc = new URL("./moc-ham.mjs", import.meta.url).href;
    const goi = (doi, cay) => { const r = spawnSync(process.execPath, [...(cay ? ["--import", moc] : []), kiem, ...doi], { encoding: "utf8", env: { ...process.env, ...(cay ? { HT98_HONG: cay.dich, HT98_SAI: cay.sai } : {}) } }); console.log(((r.stdout ?? "") + (r.stderr ?? "")).trim().replace(/^/gm, "    ")); return { ma: r.status, ra: (r.stdout ?? "") + (r.stderr ?? "") }; };
    // Dòng nhật ký chép đúng khuôn của scripts/zalo-import-daily.sh trên máy thu.
    const nk = (r, ma = 0) => appendFileSync(NK, `JOB STEP [zalo-import-daily] bước transform-zalo mã ${ma} giây ${Math.round(r.giay)} nhanh 1 luc ${new Date().toISOString().slice(0, 19)}Z\n`);
    const SO = ["so", "--truoc", TEP, "--nhat-ky", NK];
    const bam = async () => (await c.query("SELECT md5(string_agg(o::text, '' ORDER BY offer_id)) h FROM sale_offer_records o WHERE source = 'S03'")).rows[0].h;
    const daGoi = new Set(); writeFileSync(NK, ""); nk(await ghi("moi", { chu: daGoi }));
    const b0 = await bam(), chup = goi(["chup", "--out", TEP]);
    let k; if (process.argv[3] !== "chi-the") { // «chi-the»: chỉ chạy ca thẻ nhóm, để sửa thước cho nhanh; phép chấm không dùng
    k = goi(SO); xet("E11", chup.ma === 0 && k.ma === 2 && /chưa có lượt dựng tin nào/.test(k.ra), `chưa có lượt dựng tin sau lúc chụp: thoát ${k.ma}, không kết luận`);
    nk({ giay: 0 }, 1); k = goi(SO); xet("E11", k.ma === 2, `lượt dựng tin sau lúc chụp bị lỗi: thoát ${k.ma}, không kết luận`);
    nk(await ghi("moi")); const b1 = await bam(); k = goi(SO); const b2 = await bam();
    xet("E11", chup.ma === 0 && k.ma === 0 && /; 0 tin đổi khu vực, 0 bài/.test(k.ra), `dựng lại không bài mới: thoát ${k.ma}`);
    xet("E11", b1 === b2 && b0.length === 32, "lệnh không đổi bảng tin");
    const cay = await chonTin(daGoi); nk(await ghi("hong", cay)); k = goi(SO, cay);
    xet("E11", k.ma === 1 && k.ra.includes(`LÙI: ${cay.tin}`) && /khác hàm cũ: 1 tin/.test(k.ra), `hàm mới trả sai một bài: thoát ${k.ma}, gọi đúng mã tin`);
    }
    // Sổ nhóm có thể mang hai dòng cho một nhóm (khoá trần, khoá có tiền tố), thẻ địa chỉ đã duyệt có ghi phường thì đè thị trường khai: đổi mọi dòng
    // của năm nhóm ít tin nhất mà thẻ không ghi phường.
    const { khoaNhomThat } = await import(MO("lib/eval-labels.mjs")), { docTheDaDuyet } = await import(MO("lib/dia-chi-the-nhom.mjs"));
    const coThe = (await docTheDaDuyet(c, khoaNhomThat)).the;
    const bai = (await c.query(`SELECT p.conversation_id g, o.area_id kv, count(DISTINCT o.offer_id)::int n FROM sale_offer_records o JOIN stg_zalo_posts p ON p.post_id::text = o.post_ids[1]::text
      WHERE o.source = 'S03' AND o.retired_at IS NULL AND cardinality(o.post_ids) = 1 AND p.conversation_id IS NOT NULL GROUP BY 1, 2`)).rows;
    const so = (await c.query("SELECT group_key g, market_codes m FROM collection_units WHERE source_code = 'S03' AND cardinality(market_codes) = 1")).rows, chon = new Map();
    for (const b of bai) { const g = khoaNhomThat(b.g), d = so.filter((x) => khoaNhomThat(x.g) === g); if (d.length && d.every((x) => x.m[0] === b.kv) && !coThe.get(g)?.areaId) chon.set(g, { d, m: b.kv, n: (chon.get(g)?.n ?? 0) + b.n }); }
    console.log(`  nhóm khai một thị trường: ${so.length} dòng sổ · thẻ đã duyệt ${coThe.size} · nhóm có tin cấp thị trường khớp ${chon.size}`);
    const nhom = [...chon.values()].sort((a, b) => a.n - b.n).slice(0, 5); if (!nhom.length) throw new Error("không có nhóm để cấy ca thẻ nhóm đổi");
    for (const x of nhom) await c.query("UPDATE collection_units SET market_codes = ARRAY[$2]::text[] WHERE source_code = 'S03' AND group_key = ANY($1)", [x.d.map((y) => y.g), x.m === "vn-hanoi" ? "vn-hcmc" : "vn-hanoi"]);
    nk(await ghi("moi")); k = goi(SO); const n = Number(/do việc khác: (\d+) tin/.exec(k.ra)?.[1] ?? -1);
    xet("E11", k.ma === 0 && n >= 1, `${nhom.length} nhóm đổi thị trường khai (${nhom.reduce((a, x) => a + x.n, 0)} tin một bài): ${n} tin đổi do việc khác, thoát ${k.ma}`);
  }
}
