// doc-tay.mjs — E4 (AC-4): bảng hai người đọc tay mọi nhóm tin cùng căn, có mở ảnh.
//   --kiem                          xét doc-tay.tsv; trước đó tự chạy các chiều đỏ ở đúng biên. Không cần DB.
//   --xuat <thư mục ngoài kho> <bản chụp luật GT19>   (DB của lượt E3; dem-that.sh gọi khi có GT21_BAI_DOC) bài đọc cho hai người, mỗi người một thứ tự; khung.json, anh.json; quyền 600
//   --gop <thư mục> <người 1> <người 2>   ghép doc-1.tsv, doc-2.tsv (mã dòng, phân loại, loại ảnh) thành doc-tay.tsv
// Bảng trong kho chỉ có mã tin, phân loại, loại bằng chứng, loại ảnh, danh tính người đọc; không chữ bài.
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { dauLuat, dauTap, soLuot, TEP_E3, TEP_LUOT } from "./dau-thue.mjs";
import { xetNhan } from "./nhan-luot.mjs";

const BANG = fileURLToPath(new URL("../doc-tay.tsv", import.meta.url));
const COT = ["ma_nhom", "loai_tin", "nhom_moi", "bang_chung", "chung_anh", "ma_tin_goc", "ma_tin_so", "nguoi_1", "phan_loai_1", "loai_anh_1", "nguoi_2", "phan_loai_2", "loai_anh_2"];
const LOAI = new Set(["cùng căn", "khác căn", "chưa chắc"]), ANH = new Set(["trong căn", "toà hay tiện ích", "ảnh mẫu"]), TRAN = 0.1, TRAN_CHI_ANH = 2;
/** Cận trên Wilson 95% của tỉ lệ k/n. */
const wilson = (k, n) => { const z = 1.96, p = k / n; return (p + (z * z) / (2 * n) + z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / (1 + (z * z) / n); };
const dauBang = (d) => dauTap(d.flatMap((x) => [[x.ma_nhom, x.ma_tin_goc], [x.ma_nhom, x.ma_tin_so]]));
/** Dòng sai theo người `i`: không phải «cùng căn», hoặc nhóm chỉ dựa vào ảnh mà ảnh chung không phải ảnh trong căn. */
const dongSai = (x, i) => x[`phan_loai_${i}`] !== "cùng căn" || (x.bang_chung === "ảnh" && x[`loai_anh_${i}`] !== "trong căn");

/** @returns {{ loi: string[], dong: string[] }} */
function xet(d, luot) {
  const loi = [], dong = [];
  if (!d.length) return { loi: ["bảng rỗng"], dong };
  if (dauBang(d) !== luot.dau) loi.push("bảng thiếu tin hoặc khác tập nhóm của lượt đo");
  if (dauLuat() !== luot.luat) loi.push("luật gom đã đổi sau lượt đọc tay, phải đọc lại");
  for (const x of d) for (const i of ["1", "2"]) {
    if (!LOAI.has(x[`phan_loai_${i}`])) loi.push(`${x.ma_tin_so}: phân loại ${i} «${x[`phan_loai_${i}`]}» không hợp lệ`);
    if (x.chung_anh === "có" ? !ANH.has(x[`loai_anh_${i}`]) : x[`loai_anh_${i}`] !== "—") loi.push(`${x.ma_tin_so}: loại ảnh ${i} «${x[`loai_anh_${i}`]}» không hợp lệ`);
  }
  const ten = (k) => [...new Set(d.map((x) => x[k]))], [a, b] = [ten("nguoi_1"), ten("nguoi_2")];
  if (a.length !== 1 || b.length !== 1 || !a[0] || !b[0] || a[0] === b[0]) loi.push("phải có đúng hai danh tính người đọc khác nhau");
  const nhom = [...Map.groupBy(d, (x) => x.ma_nhom).values()], thue = nhom.filter((g) => g[0].loai_tin === "thuê"), banMoi = nhom.filter((g) => g[0].loai_tin === "bán" && g[0].nhom_moi === "có"), chiAnh = nhom.filter((g) => g[0].bang_chung === "ảnh");
  if (!thue.length) return { loi: [...loi, "không có nhóm thuê nào"], dong };
  let xau = 0;
  for (const i of ["1", "2"]) {
    const saiO = (ds) => ds.filter((g) => g.some((x) => dongSai(x, i))).length, k = saiO(thue), w = wilson(k, thue.length), ca = saiO(chiAnh), bm = saiO(banMoi);
    xau = Math.max(xau, w);
    dong.push(`người đọc ${i} (${d[0][`nguoi_${i}`]}): thuê ${k}/${thue.length} nhóm có tin lạ hoặc chưa chắc, cận trên 95% là ${(100 * w).toFixed(1)}%; bán có tin mới ${bm}/${banMoi.length}; chỉ dựa vào ảnh ${ca}/${chiAnh.length}`);
    dong.push(`  theo bằng chứng, nhóm thuê: ${[...Map.groupBy(thue, (g) => g[0].bang_chung)].sort().map(([b1, g]) => `${b1} ${saiO(g)}/${g.length}`).join(" · ")}`);
    if (bm) loi.push(`${bm} nhóm bán có tin mới sai theo người đọc ${i}`);
    if (ca > TRAN_CHI_ANH) loi.push(`${ca} nhóm chỉ dựa vào ảnh sai theo người đọc ${i}, quá ${TRAN_CHI_ANH}`);
  }
  if (xau > TRAN) loi.push(`cận trên ${(100 * xau).toFixed(1)}% quá ${100 * TRAN}%`);
  return { loi, dong };
}

/** Bảng bịa: `n` nhóm thuê, `k` nhóm sai theo người 2; kèm năm nhóm bán có tin mới. */
function bia(n, k, { bang = "chữ", banSai = 0, anh = "trong căn" } = {}) {
  const o = (p, loai, i, sai) => ({ ma_nhom: `${p}${i}`, loai_tin: loai, nhom_moi: "có", bang_chung: bang, chung_anh: bang === "ảnh" ? "có" : "không", ma_tin_goc: `${p}${i}`, ma_tin_so: `${p}s${i}`, nguoi_1: "A", phan_loai_1: "cùng căn", loai_anh_1: bang === "ảnh" ? anh : "—",
    nguoi_2: "B", phan_loai_2: sai ? (i % 2 ? "khác căn" : "chưa chắc") : "cùng căn", loai_anh_2: bang === "ảnh" ? anh : "—" });
  const d = [...Array.from({ length: n }, (_, i) => o("t", "thuê", i, i < k)), ...Array.from({ length: 5 }, (_, i) => o("b", "bán", i, i < banSai))];
  return [d, { dau: dauBang(d), luat: dauLuat() }];
}
function chieuDo() {
  const ca = [], thu = (ten, [d, l], mau) => { const { loi } = xet(d, l), dung = mau ? loi.length >= 1 && loi.every((x) => mau.test(x)) : loi.length === 0; ca.push(dung); console.log(`  ${dung ? "đúng" : "ĐỎ: sai"}: ${ten} → ${loi[0] ?? "đạt"}`); };
  const [d0, l0] = bia(84, 0);
  thu("84 nhóm, 3 nhóm sai", bia(84, 3), null);
  thu("84 nhóm, 4 nhóm sai", bia(84, 4), /quá 10%/);
  thu("bớt một tin", [d0.slice(1), l0], /thiếu tin/);
  thu("một người đọc cả hai cột", [d0.map((x) => ({ ...x, nguoi_2: "A" })), l0], /hai danh tính/);
  thu("một nhóm bán có tin mới sai", bia(84, 0, { banSai: 1 }), /nhóm bán có tin mới sai/);
  thu("ba nhóm chỉ dựa vào ảnh sai", bia(84, 3, { bang: "ảnh" }), /chỉ dựa vào ảnh sai/);
  thu("nhóm chỉ dựa vào ảnh toà", bia(84, 0, { bang: "ảnh", anh: "toà hay tiện ích" }), /nhóm bán có tin mới sai|chỉ dựa vào ảnh sai|quá 10%/);
  thu("dòng có ảnh mà không ghi loại ảnh", (([d, l]) => [d.map((x, i) => (i ? x : { ...x, loai_anh_1: "" })), l])(bia(84, 0, { bang: "ảnh" })), /loại ảnh 1 «» không hợp lệ|sai theo người đọc/);
  thu("luật gom đổi sau khi đọc", [d0, { ...l0, luat: "0" }], /luật gom đã đổi/);
  // Nối bảng với lượt E3: cùng bản DB mà khác tập thì đỏ, khác bản DB thì chỉ nói; đổi dấu luật chỉ khi tập đúng bằng bảng.
  const L = { ...l0, db: "x", nhom: 89, tin: 178 }, so = (ten, loi, mau) => { const dung = mau ? loi.length === 1 && mau.test(loi[0]) : !loi.length; ca.push(dung); console.log(`  ${dung ? "đúng" : "ĐỎ: sai"}: ${ten} → ${loi[0] ?? "đạt"}`); };
  so("lượt E3 đúng tập đã đọc", soLuot(L, L).loi, null);
  so("lượt E3 khác tập, cùng bản DB", soLuot({ ...L, dau: "0" }, L).loi, /khác tập đã đọc tay/);
  so("lượt E3 khác tập, bản DB khác", soLuot({ ...L, dau: "0", db: "y" }, L).loi, null);
  so("lượt E3 chạy luật khác luật ghi cạnh bảng", soLuot({ ...L, luat: "0" }, L).loi, /dấu luật/);
  const bang = (d) => [COT, ...d.map((x) => COT.map((k) => x[k]))].map((x) => x.join("\t")).join("\n");
  so("nhận dấu luật khi tập đúng bằng bảng", xetNhan(L, { ...L, luat: "0" }, bang(d0), dauLuat()), null);
  so("nhận dấu luật khi bảng thiếu một tin", xetNhan(L, L, bang(d0.slice(1)), dauLuat()), /phải đọc lại/);
  so("nhận lượt E3 của luật cũ", xetNhan({ ...L, luat: "0" }, L, bang(d0), dauLuat()), /không chạy bằng luật/);
  return ca.every(Boolean);
}
const docBang = (s) => s.split("\n").filter((x) => x && !x.startsWith("#")).slice(1).map((x) => Object.fromEntries(x.split("\t").map((v, i) => [COT[i], v])));
function kiem() {
  if (!chieuDo()) return 1;
  if (!existsSync(BANG) || !existsSync(TEP_E3)) { console.log("ĐỎ: chưa có doc-tay.tsv hay luot-e3.json"); return 1; }
  const s = readFileSync(BANG, "utf8"), { loi, dong } = xet(docBang(s), JSON.parse(readFileSync(TEP_E3, "utf8")));
  for (const x of [s.split("\n")[0].slice(2), ...dong]) console.log(`  ${x}`);
  for (const x of loi.slice(0, 6)) console.log(`ĐỎ: ${x}`);
  if (!loi.length) console.log("XANH: đọc tay");
  return loi.length ? 1 : 0;
}

/** Xáo theo khoá cố định để hai người đọc hai thứ tự khác nhau mà lượt nào cũng dựng lại được. */
const xao = (ds, khoa) => ds.map((x) => [dauTap([[khoa, x.ma]]), x]).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map((x) => x[1]);
async function xuat(ra, tepGoc) {
  if (!/\/oneinvest_suite_gt19_thue_[a-z]+_\d+$/.test(process.env.DATABASE_URL ?? "")) throw new Error("không phải DB của lượt");
  if (!ra || path.resolve(ra).startsWith(path.resolve(".") + path.sep)) throw new Error("thư mục bài đọc phải nằm ngoài kho");
  mkdirSync(ra, { recursive: true, mode: 0o700 });
  const { bangChung, docHet } = await import("./kiem-lap.mjs"), cu = JSON.parse(readFileSync(tepGoc, "utf8")).nhom;
  const pg = createRequire(path.resolve("pipeline/package.json"))("pg"), c = new pg.Client({ connectionString: process.env.DATABASE_URL, options: "-c default_transaction_read_only=on -c jit=off" });
  await c.connect();
  const T = new Map((await docHet(c)).ds.map((t) => [t.id, t]));
  const { rows } = await c.query(`SELECT h.offer_id, h.kind, h.same_home_group AS g, o.price_vnd::float8 AS gia, o.area_m2::float8 AS m2, o.bedrooms AS pn, h.computed_at::text AS xep, b.bai, b.tep
    FROM offer_price_rank h JOIN sale_offers o USING (offer_id) CROSS JOIN LATERAL (SELECT array_agg(z.text ORDER BY z.posted_at) AS bai, jsonb_agg(z.media_files) FILTER (WHERE jsonb_typeof(z.media_files) = 'array') AS tep
      FROM (SELECT DISTINCT ON (post_id) text, posted_at, media_files FROM stg_zalo_posts WHERE post_id = ANY(o.post_ids) ORDER BY post_id, captured_at DESC) z) b
    WHERE h.same_home_group IS NOT NULL ORDER BY o.last_seen DESC, h.offer_id`);
  await c.end();
  const k19 = JSON.parse(readFileSync(path.join(ra, "gt19/khung.json"), "utf8")).dong, dong = [], nhom = [], anh = {};
  const tepAnh = new Map(rows.map((r) => [r.offer_id, (r.tep ?? []).flat().filter((e) => e?.sha256 && e.file).map((e) => ({ sha: e.sha256, file: e.file, snap: e.snapshotId }))]));
  for (const [g, ds] of Map.groupBy(rows, (r) => r.g)) {
    const t = ds.map((r) => T.get(r.offer_id)), by = new Map(ds.map((r) => [r.offer_id, r])), goc = ds[0];
    const s = new Set(t.flatMap((x, i) => t.slice(0, i).map((y) => bangChung(x, y)))); s.delete(null); s.delete("ảnh tràn");
    const cap = ds.slice(1).map((x) => [goc, x]);
    for (const d of k19) if (d.ma_nhom === g && !cap.some(([x, y]) => x.offer_id === d.ma_tin_goc && y.offer_id === d.ma_tin_so)) cap.push([by.get(d.ma_tin_goc), by.get(d.ma_tin_so)]);
    const moi = ds.some((r) => (cu[r.offer_id] ?? r.offer_id) !== (cu[goc.offer_id] ?? goc.offer_id)) ? "có" : "không";
    nhom.push({ ma: g, cap: cap.map(([x, y]) => {
      const ma = `H${String(dong.length + 1).padStart(3, "0")}`, khac = t.filter((z) => z.id !== y.offer_id), chung = [...T.get(y.offer_id).anhTot].filter((a) => khac.some((z) => z.anhTot.has(a)));
      dong.push({ ma, ma_nhom: g, loai_tin: x.kind === "sale" ? "bán" : "thuê", nhom_moi: moi, bang_chung: [...s].sort().join("+"), chung_anh: chung.length ? "có" : "không", ma_tin_goc: x.offer_id, ma_tin_so: y.offer_id });
      anh[ma] = { chung: tepAnh.get(y.offer_id).filter((e) => chung.includes(e.sha)).slice(0, 4), a: tepAnh.get(x.offer_id).slice(0, 6), b: tepAnh.get(y.offer_id).slice(0, 6) };
      return { ma, x, y, nChung: chung.length };
    }) });
  }
  const ghi = (ten, s) => { const p = path.join(ra, ten); writeFileSync(p, s, { mode: 0o600 }); chmodSync(p, 0o600); };
  const tin = (r) => `${r.kind === "sale" ? `bán ${(r.gia / 1e9).toFixed(3)} tỷ` : `thuê ${(r.gia / 1e6).toFixed(1)} triệu/tháng`} · ${r.m2 ?? "?"} m² · ${r.pn ?? "?"} phòng ngủ · ${tepAnh.get(r.offer_id).length} ảnh\n${chuGon(r.bai ?? [])}`;
  /** Bài đăng lại chỉ in những dòng chưa có ở bài trước của cùng tin: không mất dòng nào, không bắt đọc lại. */
  const chuGon = (bai) => { const co = new Set(); return bai.map((b) => (b ?? "").split("\n").map((d) => d.trim()).filter((d) => d && !co.has(d) && co.add(d)).join("\n")).filter(Boolean).map((b, i) => `${i ? "--- bài đăng lại, chỉ các dòng mới ---\n" : ""}«${b}»`).join("\n"); };
  for (const i of ["1", "2"]) ghi(`bai-${i}.txt`, xao(nhom, `nguoi-${i}`).map((n) => n.cap.map(({ ma, x, y, nChung }, k, moi) => `===== ${ma} =====${nChung ? ` (ảnh chung: ${nChung})` : ""}\n[Tin A] ${k && moi[k - 1].x === x ? "y nguyên Tin A của cặp ngay trên" : tin(x)}\n\n[Tin B] ${tin(y)}\n`).join("\n")).join("\n"));
  ghi("anh.json", JSON.stringify(anh));
  ghi("khung.json", JSON.stringify({ xep: rows[0].xep.slice(0, 16), nhom: nhom.length, tin: rows.length, luot: JSON.parse(readFileSync(TEP_LUOT, "utf8")), dong }));
  console.log(`  xuất ${nhom.length} nhóm, ${rows.length} tin, ${dong.length} cặp cần đọc; ${new Set(dong.filter((d) => d.loai_tin === "bán" && d.nhom_moi === "có").map((d) => d.ma_nhom)).size} nhóm bán có tin mới; ${dong.filter((d) => d.chung_anh === "có").length} cặp có ảnh chung`);
}
function gop(ra, n1, n2) {
  const k = JSON.parse(readFileSync(path.join(ra, "khung.json"), "utf8"));
  const tra = [1, 2].map((i) => new Map(readFileSync(path.join(ra, `doc-${i}.tsv`), "utf8").trim().split("\n").map((x) => { const [ma, pl, an] = x.split("\t").map((v) => v.trim()); return [ma, [pl, an]]; })));
  for (const [i, m] of tra.entries()) if (m.size !== k.dong.length || k.dong.some((d) => !m.has(d.ma))) throw new Error(`tệp trả lời ${i + 1} không khớp ${k.dong.length} cặp`);
  const d = k.dong.map((x) => ({ ...x, nguoi_1: n1, phan_loai_1: tra[0].get(x.ma)[0], loai_anh_1: tra[0].get(x.ma)[1], nguoi_2: n2, phan_loai_2: tra[1].get(x.ma)[0], loai_anh_2: tra[1].get(x.ma)[1] }));
  writeFileSync(BANG, `# lượt xếp hạng ${k.xep} · ${k.nhom} nhóm · ${k.tin} tin\n${COT.join("\t")}\n${d.map((x) => COT.map((c) => x[c]).join("\t")).join("\n")}\n`);
  writeFileSync(TEP_E3, `${JSON.stringify(k.luot)}\n`);
}
const [viec, ...a] = process.argv.slice(2);
try {
  if (viec === "--kiem") process.exitCode = kiem();
  else if (viec === "--xuat") await xuat(...a);
  else if (viec === "--gop") gop(...a);
  else throw new Error("dùng --kiem, --xuat <thư mục> <bản chụp> hoặc --gop <thư mục> <người 1> <người 2>");
} catch (e) { console.log(`ĐỎ: ${e.message}`); process.exitCode = 2; }
