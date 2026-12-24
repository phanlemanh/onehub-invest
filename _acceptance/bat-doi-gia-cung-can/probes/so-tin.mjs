// GT17: ảnh chụp tin S03 sống theo TẬP BÀI và phép so hai ảnh chụp. Chỉ in số đếm và offer_id, không chữ bài, tên, SĐT.
//   so-tin.mjs chup <tệp> [nhãn]        DATABASE_URL phải trỏ DB thử oneinvest_gt6_*; MOC = mốc 45 ngày của Căn giá tốt, một mốc cho cả lượt
//   so-tin.mjs so <a> <b> [--khong f,f] [--toi-da f=n,f=n] [--man <%>] [--lich-su bang] [--gia-m2-theo-dt] [--chi-chu]     vượt thì thoát 1
// So theo tập bài vì tin tách ra có thể nhận offer_id khác lúc trước (có đường nối, như AC-7 của GT5).
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

/** Trường của một tin trong ảnh chụp: tên ngắn → cột nguồn (đọc ở `chup`). */
export const TRUONG = ["loai", "gia", "gia_m2", "dt", "khu", "tin_cay", "pn", "du_an", "goc", "truoc", "luc"];
const TRAN_GIA_M2 = 1e9; // AC-2; viết lại ở đây, không đọc hằng của mã đang chấm
const kieu = (ds) => ds.slice(0, 5).join(", ") + (ds.length > 5 ? ", …" : "");
const nhom = (ds) => { const m = new Map(); for (const [k, v] of ds) m.set(k, [...(m.get(k) ?? []), v]); return m; };
// Dòng có khoá bài là dữ liệu dựng lại: nhận ra bằng (tin, bài, giá cũ, giá mới, giờ). Dòng của trigger 059: nguyên id và mọi cột.
const khoaDong = (d) => (d.bai != null ? ["bai", d.tin, d.bai, d.cu, d.moi, d.gio] : ["059", d.id, d.offer_id, d.cu, d.moi, d.gio]).join("|");

/**
 * So hai ảnh chụp.
 * @param {{tin: Array<[string, object]>, ls: object[]}} A
 * @param {{tin: Array<[string, object]>, ls: object[]}} B
 * @param {{khong?: string[], toiDa?: Record<string, number>, man?: number, lichSu?: boolean, giaM2TheoDt?: boolean, chiChu?: boolean}} luat
 * @returns {{loi: string[], dong: string[]}} loi rỗng là đạt; dong là số đếm để in
 */
export function soSanh(A, B, luat) {
  const { khong = [], toiDa = {}, man, lichSu, giaM2TheoDt, chiChu } = luat;
  for (const f of [...khong, ...Object.keys(toiDa)]) if (!TRUONG.includes(f)) throw new Error(`trường lạ: ${f}`);
  const lay = (X) => new Map(X.tin.filter(([, v]) => !chiChu || v.chu));
  const [a, b] = [lay(A), lay(B)], loi = [], dong = [];
  if (!a.size) return { loi: ["ĐỎ: ảnh chụp trước không có tin nào — không có gì để so"], dong };
  const mat = [...a.keys()].filter((k) => !b.has(k)), them = [...b.keys()].filter((k) => !a.has(k)), chung = [...a.keys()].filter((k) => b.has(k));
  dong.push(`${a.size} → ${b.size} tin · cùng tập bài ${chung.length}`);
  if (mat.length + them.length) {
    loi.push(`ĐỎ: khác tập bài ${mat.length + them.length} tin (mất ${mat.length}, thêm ${them.length}): ${kieu([...mat.map((k) => a.get(k).offer_id), ...them.map((k) => b.get(k).offer_id)])}`);
  }
  const khac = (f) => chung.filter((k) => String(a.get(k)[f] ?? "") !== String(b.get(k)[f] ?? ""));
  const ma = (ds) => kieu(ds.map((k) => b.get(k).offer_id));
  for (const f of TRUONG) {
    const d = khac(f);
    if (d.length) dong.push(`khác ${f} ${d.length}`);
    if (khong.includes(f) && d.length) loi.push(`ĐỎ: khác ${f} ${d.length} tin: ${ma(d)}`);
    if (f in toiDa && d.length > toiDa[f]) loi.push(`ĐỎ: khác ${f} ${d.length} tin (tối đa ${toiDa[f]}): ${ma(d)}`);
  }
  if (giaM2TheoDt) {
    const d = khac("gia_m2"), dtKhac = new Set(khac("dt"));
    const tran = d.filter((k) => b.get(k).gia_m2 == null && Number(a.get(k).gia_m2) > TRAN_GIA_M2);
    const sai = d.filter((k) => !dtKhac.has(k) && !tran.includes(k)), dung = d.filter((k) => dtKhac.has(k));
    dong.push(`giá/m² đổi vì có thêm diện tích ${dung.length} · trống vì quá trần ${tran.length}`);
    if (sai.length) loi.push(`ĐỎ: khác gia_m2 mà cùng diện tích ${sai.length} tin: ${ma(sai)}`);
    if (!dung.length) loi.push("ĐỎ: không tin nào có thêm diện tích — phép so không có ô dương");
  }
  if (man != null) {
    const [x, y] = [a, b].map((m) => [...m.values()].filter((t) => t.tren_man).length), lech = x ? (100 * Math.abs(y - x)) / x : NaN;
    dong.push(`Căn giá tốt ${x} → ${y}`);
    if (!x) loi.push("ĐỎ: Căn giá tốt trước là 0 tin — không có gì để so");
    else if (lech > man) loi.push(`ĐỎ: Căn giá tốt ${x} → ${y} tin, lệch ${lech.toFixed(2)}% (tối đa ${man}%)`);
  }
  if (lichSu) {
    const [x, y] = [A, B].map((X) => X.ls.filter((d) => !chiChu || d.chu !== false)), [mx, my] = [x, y].map((ds) => nhom(ds.map((d) => [khoaDong(d), d])));
    const du = (m, n) => [...m].flatMap(([k, ds]) => ds.slice(n.get(k)?.length ?? 0));
    const [m, t] = [du(mx, my), du(my, mx)];
    dong.push(`dòng price_change ${x.length} → ${y.length} (có khoá bài ${x.filter((d) => d.bai != null).length} → ${y.filter((d) => d.bai != null).length})`);
    if (m.length + t.length) loi.push(`ĐỎ: khác tập dòng price_change ${x.length} → ${y.length} (mất ${m.length}, thêm ${t.length}): ${kieu([...new Set([...m, ...t].map((d) => d.offer_id))])}`);
  }
  return { loi, dong };
}

/** Đọc cờ của lệnh `so` thành luật. */
function docLuat(argv) {
  const gt = (c) => (argv.includes(c) ? argv[argv.indexOf(c) + 1] : null);
  return { khong: gt("--khong")?.split(","), toiDa: Object.fromEntries((gt("--toi-da")?.split(",") ?? []).map((x) => x.split("=")).map(([f, n]) => [f, Number(n)])),
    man: gt("--man") == null ? undefined : Number(gt("--man")), lichSu: gt("--lich-su") === "bang", giaM2TheoDt: argv.includes("--gia-m2-theo-dt"), chiChu: argv.includes("--chi-chu") };
}

async function chup(tep, nhan = "") {
  if (!/\/oneinvest_gt6_[a-z0-9_]+$/.test(process.env.DATABASE_URL ?? "")) throw new Error("cần DATABASE_URL trỏ DB thử oneinvest_gt6_*");
  if (!process.env.MOC) throw new Error("thiếu MOC (mốc 45 ngày, một mốc cho cả lượt)");
  const { laChiAnh } = await import(pathToFileURL(`${process.cwd()}/pipeline/lib/gop-anh.mjs`));
  const pg = createRequire(`${process.cwd()}/pipeline/`)("pg"), c = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  try {
    const cot = new Set((await c.query(`SELECT table_name || '.' || column_name AS c FROM information_schema.columns WHERE table_schema = 'public'
      AND table_name IN ('sale_offer_records', 'history_transactional')`)).rows.map((r) => r.c));
    const co = (bang, ten, thay) => (cot.has(`${bang}.${ten}`) ? thay : "NULL");
    const { rows } = await c.query(`SELECT o.offer_id, o.post_ids, o.retired_at IS NULL AS song, o.kind AS loai, o.price_vnd::text AS gia, o.price_perm2::text AS gia_m2, o.area_m2::text AS dt,
        o.area_id AS khu, o.confidence AS tin_cay, o.bedrooms AS pn, op.project_node_id::text AS du_an,
        ${co("sale_offer_records", "original_list_price", "o.original_list_price::text")} AS goc, ${co("sale_offer_records", "previous_list_price", "o.previous_list_price::text")} AS truoc,
        ${co("sale_offer_records", "price_change_timestamp", "o.price_change_timestamp")} AS luc,
        (SELECT min(p.property_id)::text FROM property_offers p WHERE p.offer_id = o.offer_id) AS nha,
        coalesce(o.kind = 'sale' AND h.nhan IS NOT NULL AND o.last_seen >= $1::timestamptz - interval '45 days' AND h.duoi_trung_vi_pct BETWEEN 5 AND 50, false) AS tren_man
      FROM sale_offer_records o LEFT JOIN offer_price_rank h ON h.offer_id = o.offer_id LEFT JOIN offer_project op ON op.offer_id = o.offer_id
      WHERE o.source = 'S03'`, [process.env.MOC]);
    const chiAnh = new Set((await c.query("SELECT DISTINCT ON (post_id) post_id, text FROM stg_zalo_posts ORDER BY post_id, captured_at DESC")).rows.filter((r) => laChiAnh(r.text)).map((r) => r.post_id));
    const kh = (r) => [...r.post_ids].sort().join(","), chu = (r) => !r.post_ids.every((p) => chiAnh.has(p)), theoMa = new Map(rows.map((r) => [r.offer_id, r]));
    const song = rows.filter((r) => r.song);
    const ls = (await c.query(`SELECT h.id::text AS id, h.resource_record_key AS offer_id, ${co("history_transactional", "originating_system_history_key", "h.originating_system_history_key")} AS bai,
        h.previous_value AS cu, h.new_value AS moi, h.modification_timestamp AS gio
      FROM history_transactional h WHERE h.field_name = 'ListPrice' AND h.change_type = 'price_change' ORDER BY h.id`)).rows.filter((d) => theoMa.has(d.offer_id))
      .map((d) => { const r = theoMa.get(d.offer_id); return { ...d, gio: new Date(d.gio).toISOString(), tin: r.song ? kh(r) : `nghi:${d.offer_id}`, chu: chu(r) }; });
    const ra = { moc: process.env.MOC, ls, tin: song.map((r) => { const { post_ids, song: _, ...x } = r; return [kh({ post_ids }), { ...x, luc: x.luc ? new Date(x.luc).toISOString() : null, bai: post_ids.length, chu: chu(r) }]; }) };
    if (new Set(ra.tin.map(([k]) => k)).size !== ra.tin.length) throw new Error("hai tin sống trùng tập bài — khoá so không dùng được");
    writeFileSync(tep, JSON.stringify(ra));
    const T = ra.tin.map(([, v]) => v), dem = (f) => T.filter(f).length, man = T.filter((t) => t.tren_man);
    console.log(`  [${nhan}] tin S03 sống ${T.length} (có chữ ${dem((t) => t.chu)} · chỉ có ảnh ${dem((t) => !t.chu)}) · từ hai bài ${dem((t) => t.bai > 1)} · nghỉ ${rows.length - song.length} · ` +
      `Căn giá tốt ${man.length} tin, ${new Set(man.map((t) => t.nha ?? t.offer_id)).size} dòng · quá 1 tỷ/m² ${dem((t) => Number(t.gia_m2) > TRAN_GIA_M2)} · ` +
      `giá/m² trống dù giá chia diện tích quá trần ${dem((t) => t.gia_m2 == null && t.gia != null && Number(t.dt) > 0 && Number(t.gia) / Number(t.dt) > TRAN_GIA_M2)} · ` +
      `tin có tín hiệu đổi giá ${dem((t) => t.truoc != null)} · dòng price_change ${ls.length}, có khoá bài ${ls.filter((d) => d.bai != null).length}`);
  } finally { await c.end(); }
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [lenh, x, y, ...co] = process.argv.slice(2);
  try {
    if (lenh === "chup" && x) await chup(x, y);
    else if (lenh === "so" && x && y) {
      const { loi, dong } = soSanh(JSON.parse(readFileSync(x, "utf8")), JSON.parse(readFileSync(y, "utf8")), docLuat(co));
      console.log(`  ${dong.join(" · ")}`);
      for (const l of loi) console.log(l);
      if (loi.length) process.exitCode = 1; else console.log("  đạt");
    } else throw new Error("dùng: so-tin.mjs chup <tệp> [nhãn] | so <a> <b> [cờ]");
  } catch (e) { console.error(`LỖI: ${e.message}`); process.exitCode = 2; }
}
