// dem-man.mjs — đếm bằng đúng câu của màn Căn giá tốt (app/src/lib/deals.ts, deals-toa.ts) và của cổng Invest trên DB của lượt. Chạy bằng tsx. Chỉ in số đếm.
//   (không cờ) --ti-le <từ> <tới>   in đủ số của E3; dòng/tin ngoài khoảng thì thoát 1
//   --co-gom                        số dòng phải ít hơn số tin
//   --moi-tin-mot-dong              mọi câu của màn chạy được, số dòng bằng số tin
//   --doc-thang                     chạy bản sao deals.ts đọc thẳng tên cột (chiều đỏ của E11)
//   --cong                          số thẻ Căn giá tốt và số tin công khai của cổng Invest
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
if (!/\/oneinvest_suite_gt19_[a-z_]+_\d+$/.test(process.env.DATABASE_URL ?? "")) { console.log("ĐỎ: không phải DB của lượt"); process.exit(2); }
const nap = async (t) => { const m = await import(pathToFileURL(path.resolve(t)).href); return m.default && Object.keys(m).length <= 2 ? { ...m.default, ...m } : m; };
const co = process.argv[2] ?? "", LIB = "app/src/lib";
const { pool } = await nap(`${LIB}/db.ts`);
const { NGAY_TOI_DA, NGUONG_LOAI_PCT, NGUONG_VAO_PCT } = await nap(`${LIB}/deals-chi-tiet.ts`);
const c = await pool.connect();
await c.query("SET jit = off");
await c.query("BEGIN READ ONLY"); // now() đứng yên trong một giao dịch: số tin và số dòng cùng một lúc
const rows = async (q, v) => (await c.query(q, v)).rows;
const sai = (s) => { console.log(`ĐỎ: ${s}`); process.exitCode = 1; };
const CHIN = (kind) => [kind, NGUONG_VAO_PCT, null, null, null, null, null, null, null];

/** Tin bán S03 đủ điều kiện của danh sách, đếm bằng câu viết riêng. */
const tinS03 = async () => (await rows(`SELECT h.offer_id FROM offer_price_rank h JOIN sale_offers o USING (offer_id) WHERE h.kind = 'sale' AND h.nhan IS NOT NULL AND o.source = 'S03'
  AND o.last_seen >= now() - interval '${NGAY_TOI_DA} days' AND h.duoi_trung_vi_pct BETWEEN $1 AND $2`, [NGUONG_VAO_PCT, NGUONG_LOAI_PCT])).map((r) => r.offer_id);
async function danhSach(deals) {
  const ds = await rows(deals.dealsNheSql({ dacDiem: true }), CHIN("sale"));
  const s03 = new Set((await rows(`SELECT offer_id FROM sale_offers WHERE source = 'S03' AND offer_id = ANY($1)`, [ds.map((r) => r.offer_id)])).map((r) => r.offer_id));
  return { moi: ds.length, s03: ds.filter((r) => s03.has(r.offer_id)) };
}

async function chinh() {
  if (co === "--cong") {
    const { parseOfferFilters } = await nap(`${LIB}/offers-filters.ts`), O = await nap(`${LIB}/offers-public.ts`);
    if ((await rows("SELECT now() = pg_catalog.now() AS that"))[0].that) return sai("chưa đặt đồng hồ cố định, hai lần đếm không so được với nhau");
    for (const kind of ["sale", "rent_lt"]) {
      const f = parseOfferFilters(new URLSearchParams({ deal: "1", kind }));
      console.log(`cổng Invest ${kind}: ${await O.countDealOffers(null, f)} thẻ Căn giá tốt · ${await O.countPublicOffers(null, { ...f, deal: false })} tin công khai`);
    }
    return;
  }
  if (co === "--doc-thang") {
    const goc = readFileSync(`${LIB}/deals.ts`, "utf8"), tu = "`to_jsonb(${h}) ->> 'same_home_group'`";
    if (goc.split(tu).length !== 2) throw new Error("đột biến rỗng");
    const nha = mkdtempSync(path.join(tmpdir(), "gt19-")), tep = path.join(nha, "deals.ts");
    writeFileSync(tep, goc.replace(tu, "`${h}.same_home_group`").replace(/from "\.\/([\w./-]+)"/g, (_m, x) => `from "${pathToFileURL(path.resolve(LIB, `${x}.ts`)).href}"`));
    try { await danhSach(await nap(tep)); } catch (e) { sai(e.message); } finally { rmSync(nha, { recursive: true, force: true }); }
    return;
  }
  const deals = await nap(`${LIB}/deals.ts`);
  const tin = await tinS03(), { moi, s03 } = await danhSach(deals);
  if (!tin.length) return sai("không có tin bán S03 nào trên màn");
  if (co === "--co-gom") return s03.length < tin.length ? console.log(`  ${tin.length} tin, ${s03.length} dòng`) : sai(`số dòng ${s03.length} không ít hơn số tin ${tin.length}`);
  if (co === "--moi-tin-mot-dong") {
    const toa = await nap(`${LIB}/deals-toa.ts`);
    const cau = [];
    for (const cloud of [false, true]) for (const kind of ["sale", "rent_lt"]) cau.push([deals.dealsNheSql({ cloud, dacDiem: true }), CHIN(kind)], [deals.dealsSoCanSql({ cloud }), CHIN(kind)], [deals.dealsSoCanTabSql({ cloud }), CHIN(kind)], [deals.dealsCaySql({ cloud }), [kind, NGUONG_VAO_PCT, null]]);
    for (const cloud of [false, true]) cau.push([deals.dealsSql({ cloud, coBang: true }), [NGUONG_VAO_PCT, 30]], [toa.dealsToaSql({ cloud }), ["toa", "khong-co", null, null, 30]]);
    cau.push([deals.khoaCanTinSql(), [tin[0]]], [deals.tinCungCanSql(), [...CHIN("sale").slice(0, 3), tin[0]]], [toa.tinCungCanToaSql(), ["toa", "khong-co", tin[0]]]);
    for (const [q, v] of cau) await c.query(q, v);
    const { rows: mot } = await c.query(deals.khoaCanTinSql(), [tin[0]]);
    if (!mot.length) sai("câu khoá căn không trả dòng nào");
    if (s03.length !== tin.length) return sai(`số dòng ${s03.length} khác số tin ${tin.length}`);
    return console.log(`  ${cau.length} câu của màn chạy được; ${tin.length} tin, ${s03.length} dòng`);
  }
  // Số của E3.
  const tong = s03.reduce((a, r) => a + Number(r.so_tin), 0);
  const ti = (100 * s03.length) / tin.length;
  console.log(`  bản chép: xếp hạng ${(await rows("SELECT max(computed_at)::text AS m FROM offer_price_rank"))[0].m.slice(0, 16)}, tin S03 mới nhất ${(await rows("SELECT max(last_seen)::text AS m FROM sale_offers WHERE source = 'S03'"))[0].m.slice(0, 16)}`);
  console.log(`  tin bán S03 ${tin.length} · dòng ${s03.length} · ${ti.toFixed(1)}% · mọi nguồn ${moi} dòng · cộng số tin trên các dòng S03 ${tong}`);
  const g = await rows(`SELECT h.same_home_group AS g, count(*)::int AS n, count(DISTINCT coalesce(o.seller_phone_hash, NULLIF(o.seller_ref, ''), o.offer_id))::int AS nguoi
    FROM offer_price_rank h JOIN sale_offers o USING (offer_id) WHERE h.same_home_group IS NOT NULL AND h.kind = 'sale' GROUP BY 1`);
  const dem = (f) => JSON.stringify(Object.fromEntries([...Map.groupBy(g, f)].sort((a, b) => a[0] - b[0]).map(([k, v]) => [k, v.length])));
  console.log(`  nhóm trên màn ${s03.filter((r) => Number(r.so_tin) > 1).length} · nhóm trong bảng hạng ${g.length} · cỡ nhóm ${dem((x) => x.n)} · số người mỗi nhóm ${dem((x) => x.nguoi)}`);
  if (!g.length) sai("không có nhóm nào");
  const { docTinCungCan } = await nap("pipeline/lib/doc-tin-cung-can.mjs"), { traiNhau } = await nap("pipeline/lib/nhom-cung-can.mjs"), { doGiong } = await nap("pipeline/lib/gom-tin-hai-tang.mjs");
  const T = await docTinCungCan(c), theoMa = new Map();
  for (const t of T) for (const m of t.maHang) theoMa.set(m, (theoMa.get(m) ?? 0) + 1);
  console.log(`  tin có mã hàng ${T.filter((t) => t.maHang.size).length} (nền 148) · số mã ${theoMa.size} (nền 48) · nhóm lớn nhất theo mã ${Math.max(0, ...theoMa.values())} (nền 9)`);
  // Dòng còn lặp: cùng chỗ, loại, phòng, giá, diện tích, không trái dấu nào mà chữ giống từ mức thấp hơn ngưỡng gom.
  const by = new Map(T.map((t) => [t.offerId, t])), dau = s03.slice(0, 100).map((r) => by.get(r.offer_id)).filter(Boolean);
  const gan = (a, b, p) => a != null && b != null && Math.abs(a - b) <= p * Math.max(a, b);
  for (const muc of [0.5, 0.3]) {
    const goc = dau.map((_, i) => i), tim = (i) => (goc[i] === i ? i : (goc[i] = tim(goc[i])));
    dau.forEach((a, i) => dau.slice(0, i).forEach((b, j) => {
      if ((a.duAn ?? a.phuong) !== (b.duAn ?? b.phuong) || a.loaiNha !== b.loaiNha || (a.pn != null && b.pn != null && a.pn !== b.pn) || !gan(a.gia, b.gia, 0.05) || !gan(a.m2, b.m2, 0.03) || traiNhau(a, b).length) return;
      if (Math.max(0, ...a.chu.slice(0, 4).flatMap((x) => b.chu.slice(0, 4).map((y) => doGiong(x, y)))) >= muc) goc[tim(i)] = tim(j);
    }));
    console.log(`  ${dau.length} dòng S03 đầu: ước tính còn ${dau.length - new Set(dau.map((_, i) => tim(i))).size} dòng lặp (chữ giống từ ${muc})`);
  }
  if (co === "--ti-le") { const [tu, toi] = process.argv.slice(3).map(Number); if (!(ti >= tu && ti <= toi)) sai(`tỉ lệ ${ti.toFixed(1)}% ngoài khoảng ${tu}–${toi}%`); }
}
try { await chinh(); } catch (e) { console.log(`ĐỎ: ${e.message}`); process.exitCode = 2; } finally { c.release(); await pool.end(); }
