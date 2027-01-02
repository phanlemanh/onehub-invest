// doc-tay.mjs — E4 (AC-4): bảng hai người đọc tay mọi nhóm tin cùng căn.
//   --kiem                          xét doc-tay.tsv; trước đó tự chạy các chiều đỏ ở đúng biên. Không cần DB.
//   --xuat <thư mục ngoài kho>      (DB của lượt E3, sau kiem-nhom.mjs --ghi-luot; dem-that.sh gọi khi có GT19_BAI_DOC) ghi bài đọc cho hai người, mỗi người một thứ tự, và khung.json; quyền 600; không ghi mức giống, dấu nhận
//   --gop <thư mục> <người 1> <người 2>   ghép hai tệp trả lời doc-1.tsv, doc-2.tsv (mã dòng, phân loại) thành doc-tay.tsv
// Bảng trong kho chỉ có mã tin, phân loại, danh tính người đọc; không chữ bài.
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
// <<<GIOI-HAN-0201
import { createHash } from "node:crypto";
// GIOI-HAN-0201>>>
import { fileURLToPath } from "node:url";
import { dauLuat, dauTap, TEP_E3, TEP_LUOT } from "./dau.mjs";

const BANG = fileURLToPath(new URL("../doc-tay.tsv", import.meta.url));
const COT = ["ma_nhom", "ma_tin_goc", "ma_tin_so", "nhom_chi_dua_vao_chu", "nguoi_1", "phan_loai_1", "nguoi_2", "phan_loai_2"];
const LOAI = new Set(["cùng căn", "khác căn", "chưa chắc"]), TRAN = 0.1;
/** Cận trên Wilson 95% của tỉ lệ k/n. */
export const wilson = (k, n) => { const z = 1.96, p = k / n; return (p + (z * z) / (2 * n) + z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / (1 + (z * z) / n); };
/** Dấu tập nhóm của bảng, cùng công thức với E3. */
export const dauLuot = (d) => dauTap(d.flatMap((x) => [[x.ma_nhom, x.ma_tin_goc], [x.ma_nhom, x.ma_tin_so]]));

/** @returns {{ loi: string[], dong: string[] }} */
export function xet(d, luot) {
  const loi = [], dong = [];
  if (!d.length) return { loi: ["bảng rỗng"], dong };
  if (dauLuot(d) !== luot.dau) loi.push("bảng thiếu tin hoặc khác tập nhóm của lượt đo");
  if (dauLuat() !== luot.luat) loi.push("luật gom đã đổi sau lượt đọc tay, phải đọc lại");
  for (const x of d) for (const k of ["phan_loai_1", "phan_loai_2"]) if (!LOAI.has(x[k])) loi.push(`${x.ma_tin_so}: ${k} «${x[k]}» không hợp lệ`);
  const ten = (k) => [...new Set(d.map((x) => x[k]))];
  const [a, b] = [ten("nguoi_1"), ten("nguoi_2")];
  if (a.length !== 1 || b.length !== 1 || !a[0] || !b[0] || a[0] === b[0]) loi.push("phải có đúng hai danh tính người đọc khác nhau");
  const nhom = [...Map.groupBy(d, (x) => x.ma_nhom).values()], chiChu = nhom.filter((g) => g[0].nhom_chi_dua_vao_chu === "có");
  let xau = 0;
  for (const i of ["1", "2"]) {
    const saiO = (ds) => ds.filter((g) => g.some((x) => x[`phan_loai_${i}`] !== "cùng căn")).length;
    const k = saiO(nhom), w = wilson(k, nhom.length);
    xau = Math.max(xau, w);
    dong.push(`người đọc ${i} (${d[0][`nguoi_${i}`]}): ${k}/${nhom.length} nhóm có tin lạ hoặc chưa chắc, cận trên 95% là ${(100 * w).toFixed(1)}%; nhóm chỉ dựa vào chữ ${saiO(chiChu)}/${chiChu.length}`);
  }
  if (xau > TRAN) loi.push(`cận trên ${(100 * xau).toFixed(1)}% quá ${100 * TRAN}%`);
  return { loi, dong };
}

/** Bảng bịa `n` nhóm hai tin, `k` nhóm sai theo người 2. */
function bia(n, k) {
  const d = Array.from({ length: n }, (_, i) => ({ ma_nhom: `n${i}`, ma_tin_goc: `n${i}`, ma_tin_so: `m${i}`, nhom_chi_dua_vao_chu: "có", nguoi_1: "A", phan_loai_1: "cùng căn", nguoi_2: "B", phan_loai_2: i < k ? (i % 2 ? "khác căn" : "chưa chắc") : "cùng căn" }));
  return [d, { dau: dauLuot(d), luat: dauLuat() }];
}
function chieuDo() {
  const ca = [];
  const thu = (ten, d, l, mau) => { const { loi } = xet(d, l); const dung = mau ? loi.length === 1 && mau.test(loi[0]) : loi.length === 0; ca.push(dung); console.log(`  ${dung ? "đúng" : "ĐỎ: sai"}: ${ten} → ${loi[0] ?? "đạt"}`); };
  const [d3, l3] = bia(94, 3), [d4, l4] = bia(94, 4), [d0, l0] = bia(94, 0);
  thu("94 nhóm, 3 nhóm sai", d3, l3, null);
  thu("94 nhóm, 4 nhóm sai", d4, l4, /quá 10%/);
  thu("bớt một tin", d0.slice(1), l0, /thiếu tin/);
  thu("một người đọc cả hai cột", d0.map((x) => ({ ...x, nguoi_2: "A" })), l0, /hai danh tính/);
  thu("một ô bỏ trống", d0.map((x, i) => (i ? x : { ...x, phan_loai_1: "" })), l0, /không hợp lệ/);
  thu("bảng của lượt đo khác", d0, { ...l0, dau: l3.dau.replace(/^./, (x) => (x === "0" ? "1" : "0")) }, /khác tập nhóm/);
  thu("luật gom đổi sau khi đọc", d0, { ...l0, luat: "0" }, /luật gom đã đổi/);
  return ca.every(Boolean);
}
const docBang = (s) => s.split("\n").filter((x) => x && !x.startsWith("#")).slice(1).map((x) => Object.fromEntries(x.split("\t").map((v, i) => [COT[i], v])));

function kiem() {
  if (!chieuDo()) return 1;
  if (!existsSync(BANG)) { console.log("ĐỎ: chưa có doc-tay.tsv"); return 1; }
  if (!existsSync(TEP_E3)) { console.log("ĐỎ: chưa có luot-e3.json của lượt E3"); return 1; }
  const s = readFileSync(BANG, "utf8");
  const { loi, dong } = xet(docBang(s), JSON.parse(readFileSync(TEP_E3, "utf8")));
  console.log(`  ${s.split("\n")[0].slice(2)}`);
  for (const x of dong) console.log(`  ${x}`);
  // <<<GIOI-HAN-0201
  if (!thuGioiHan(s, JSON.parse(readFileSync(TEP_E3, "utf8")))) return 1;
  if (trongGioiHan(s, loi)) { const sai = Math.max(...dong.map((x) => Number(/: (\d+)\//.exec(x)[1]))), n = /\/(\d+) nhóm/.exec(dong[0])[1]; console.log(`GIỚI HẠN ĐÃ BIẾT, không phải đạt: ${sai} trên ${n} nhóm, ${loi[0].replace(/ quá .*/, "")}, trần ${100 * TRAN}%; ${GIOI_HAN.loi}; sửa ở ${GIOI_HAN.hang}`); return 3; }
  // GIOI-HAN-0201>>>
  for (const x of loi.slice(0, 5)) console.log(`ĐỎ: ${x}`);
  if (!loi.length) console.log("XANH: đọc tay");
  return loi.length ? 1 : 0;
}

// <<<GIOI-HAN-0201
/** Giới hạn đã biết Mạnh đồng ý cho đúng MỘT bảng đọc tay, khoá theo mã băm của cả tệp. Đây không phải trần mới: bảng khác mà quá trần thì vẫn đỏ. GT25 xong thì gỡ khối này. */
const GIOI_HAN = Object.freeze({ bang: "5f505ebbab4e0673302cdf228252f4f64f045df0610fb929a9eb9c1a76412820", loi: "Mạnh «Đồng ý» 2027-01-02T02:14:40Z", hang: "GT25 siết dấu chữ tin bán" });
const bam = (s) => createHash("sha256").update(s).digest("hex");
/** Chỉ tha lỗi quá trần, và chỉ khi đó là lỗi duy nhất của đúng bảng ấy. */
const trongGioiHan = (s, loi) => bam(s) === GIOI_HAN.bang && loi.length === 1 && loi[0].startsWith("cận trên ");
function thuGioiHan(s, luot) {
  const ca = [], thu = (ten, s2, l2) => { const { loi } = xet(docBang(s2), l2), dung = loi.some((x) => x.startsWith("cận trên ")) && !trongGioiHan(s2, loi); ca.push(dung); console.log(`  ${dung ? "đúng" : "ĐỎ: sai"}: ${ten} → vẫn đỏ, ${loi.join("; ")}`); };
  const viet = (d) => `# bịa\n${COT.join("\t")}\n${d.map((x) => COT.map((c) => x[c]).join("\t")).join("\n")}\n`;
  for (const [n, k] of [[98, 4], [115, 6]]) { const [d, l] = bia(n, k); thu(`bảng khác, ${k}/${n} nhóm sai`, viet(d), l); }
  if (bam(s) === GIOI_HAN.bang) {
    thu("đúng bảng ấy nhưng đổi một nhãn, số nhóm sai như cũ", s.replace("chưa chắc", "khác căn"), luot);
    thu("đúng bảng ấy nhưng luật gom đã đổi", s, { ...luot, luat: "0" });
  }
  return ca.every(Boolean);
}
// GIOI-HAN-0201>>>
/** Xáo theo khoá cố định để hai người đọc hai thứ tự khác nhau mà lượt nào cũng dựng lại được. */
const xao = (ds, khoa) => ds.map((x) => [dauTap([[khoa, x.ma]]), x]).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map((x) => x[1]);
async function xuat(ra) {
  if (!/\/oneinvest_suite_gt19_[a-z_]+_\d+$/.test(process.env.DATABASE_URL ?? "")) throw new Error("không phải DB của lượt");
  if (!ra || path.resolve(ra).startsWith(path.resolve(".") + path.sep)) throw new Error("thư mục bài đọc phải nằm ngoài kho");
  mkdirSync(ra, { recursive: true, mode: 0o700 });
  const { docTinCungCan } = await import("../../../pipeline/lib/doc-tin-cung-can.mjs"), { cungCan } = await import("../../../pipeline/lib/nhom-cung-can.mjs");
  const pg = createRequire(path.resolve("pipeline/package.json"))("pg");
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL, options: "-c default_transaction_read_only=on -c jit=off" });
  await c.connect();
  const T = new Map((await docTinCungCan(c)).map((t) => [t.offerId, t]));
  const { rows } = await c.query(`SELECT h.offer_id, h.same_home_group AS g, o.price_vnd::float8 AS gia, o.area_m2::float8 AS m2, o.bedrooms AS pn, (o.last_seen)::text AS thay, h.computed_at::text AS xep,
      (SELECT array_agg(z.text ORDER BY z.posted_at) FROM (SELECT DISTINCT ON (post_id) text, posted_at FROM stg_zalo_posts WHERE post_id = ANY(o.post_ids) ORDER BY post_id, captured_at DESC) z) AS bai
    FROM offer_price_rank h JOIN sale_offers o USING (offer_id) WHERE h.same_home_group IS NOT NULL AND h.kind = 'sale' ORDER BY o.last_seen DESC, h.offer_id`);
  await c.end();
  const soTu = (id) => Math.min(...T.get(id).chu.map((x) => x.split(" ").length));
  const dong = [], nhom = [];
  for (const [g, ds] of Map.groupBy(rows, (r) => r.g)) {
    const goc = ds[0], khac = ds.slice(1); // tin thấy sau cùng làm đại diện, như trên màn
    let coMa = false;
    ds.forEach((x, i) => ds.slice(0, i).forEach((y) => { const k = cungCan(T.get(x.offer_id), T.get(y.offer_id)); if (k && k !== "chu") coMa = true; }));
    const cap = khac.map((x) => [goc, x]);
    // Bài ngắn dễ giống nhau tình cờ: cặp nối bằng chữ mà một bên dưới 20 từ thì đọc cả khi không có tin đại diện.
    khac.forEach((x, i) => khac.slice(0, i).forEach((y) => { if (cungCan(T.get(x.offer_id), T.get(y.offer_id)) === "chu" && Math.min(soTu(x.offer_id), soTu(y.offer_id)) < 20) cap.push([y, x]); }));
    nhom.push({ ma: g, cap: cap.map(([x, y]) => { const ma = `D${String(dong.length + 1).padStart(3, "0")}`; dong.push({ ma, ma_nhom: g, ma_tin_goc: x.offer_id, ma_tin_so: y.offer_id, nhom_chi_dua_vao_chu: coMa ? "không" : "có" }); return { ma, x, y }; }) });
  }
  const ghi = (ten, s) => { const p = path.join(ra, ten); writeFileSync(p, s, { mode: 0o600 }); chmodSync(p, 0o600); };
  const tin = (r) => `${(r.gia / 1e9).toFixed(3)} tỷ · ${r.m2} m² · ${r.pn ?? "?"} phòng ngủ\n${[...new Set(r.bai ?? [])].map((b) => `«${b.trim()}»`).join("\n--- bài khác của cùng tin ---\n")}`;
  for (const i of ["1", "2"]) ghi(`bai-${i}.txt`, xao(nhom, `nguoi-${i}`).map((n) => n.cap.map(({ ma, x, y }) => `===== ${ma} =====\n[Tin A] ${tin(x)}\n\n[Tin B] ${tin(y)}\n`).join("\n")).join("\n"));
  ghi("khung.json", JSON.stringify({ xep: rows[0].xep.slice(0, 16), nhom: nhom.length, tin: rows.length, luot: JSON.parse(readFileSync(TEP_LUOT, "utf8")), dong }));
  console.log(`  xuất ${nhom.length} nhóm, ${rows.length} tin, ${dong.length} cặp cần đọc; ${nhom.filter((n) => dong.find((d) => d.ma === n.cap[0].ma).nhom_chi_dua_vao_chu === "có").length} nhóm chỉ dựa vào chữ`);
}
function gop(ra, n1, n2) {
  const k = JSON.parse(readFileSync(path.join(ra, "khung.json"), "utf8"));
  const tra = [1, 2].map((i) => new Map(readFileSync(path.join(ra, `doc-${i}.tsv`), "utf8").trim().split("\n").map((x) => x.split("\t").map((v) => v.trim()))));
  for (const [i, m] of tra.entries()) if (m.size !== k.dong.length || k.dong.some((d) => !m.has(d.ma))) throw new Error(`tệp trả lời ${i + 1} không khớp ${k.dong.length} cặp`);
  const d = k.dong.map((x) => ({ ...x, nguoi_1: n1, phan_loai_1: tra[0].get(x.ma), nguoi_2: n2, phan_loai_2: tra[1].get(x.ma) }));
  writeFileSync(BANG, `# lượt xếp hạng ${k.xep} · ${k.nhom} nhóm · ${k.tin} tin\n${COT.join("\t")}\n${d.map((x) => COT.map((c) => x[c]).join("\t")).join("\n")}\n`);
  writeFileSync(TEP_E3, `${JSON.stringify(k.luot)}\n`);
}
const [viec, ...a] = process.argv.slice(2);
try {
  if (viec === "--kiem") process.exitCode = kiem();
  else if (viec === "--xuat") await xuat(a[0]);
  else if (viec === "--gop") gop(...a);
  else throw new Error("dùng --kiem, --xuat <thư mục> hoặc --gop <thư mục> <người 1> <người 2>");
} catch (e) { console.log(`ĐỎ: ${e.message}`); process.exitCode = 2; }
