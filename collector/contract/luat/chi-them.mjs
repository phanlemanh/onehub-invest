#!/usr/bin/env node
// chi-them.mjs — lệnh luật «CHỈ THÊM» cho bảng khuôn (BT4 lần 1; bản chép từ
// chi-them-tham-khao.mjs của phiên P1 — chạy đủ 26/26). So HOP_DONG qua khuonCua
// theo từng cặp nguồn × phiên bản + so từng ô mẫu/vàng với gốc; qua khi mọi khác
// biệt có dòng trong sua-khai-sai.json khớp khoa + cu + moi (lyDo/bangChung/ngay
// không rỗng). Dòng đầu in «gốc <sha> · <n> cặp khuôn · <m> mẫu».
//   node collector/contract/luat/chi-them.mjs --goc <ref> | --goc-ci
// Khuôn chung (mọi khoá của HOP_DONG ngoài BO_QUA_GOC: manifest, item, seller) áp ngược lên mọi bản cũ, nên THÊM một ô ở
// đó, kể cả ô tuỳ chọn, cũng cần một dòng trong sua-khai-sai.json. Khoá mới trong bảng tự vào phép so.
// Thoát: 0 xanh · 1 có thay đổi trái luật · 2 không so được (0 cặp khuôn hay gốc hỏng).
import { execSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os"; import { join, resolve } from "node:path"; import { pathToFileURL } from "node:url";
const git = (...a) => {
  const lenh = a.map((x) => `'${String(x).replaceAll("'", `'\''`)}'`).join(" ");
  return execSync(`git ${lenh}`, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 1 << 30 });
};
const hong = (c) => { console.error(c); process.exit(2); };
let ref = process.argv[process.argv.indexOf("--goc") + 1];
if (process.argv.includes("--goc-ci")) {
  // PR (và bộ chạy lại CI ở máy) có GITHUB_BASE_REF; lượt đẩy thì gốc nằm trong tệp sự kiện. Thiếu cả hai: dừng, không đoán gốc.
  const { GITHUB_BASE_REF: nen, GITHUB_EVENT_PATH: tep, GITHUB_REF: nhanh } = process.env;
  if (!nen && !tep) hong("--goc-ci: thiếu GITHUB_EVENT_PATH và GITHUB_BASE_REF, không biết gốc");
  const ev = nen ? null : JSON.parse(readFileSync(tep, "utf8"));
  ref = nen ? `origin/${nen}` : nhanh === `refs/heads/${ev.repository?.default_branch}` ? ev.before : "origin/main";
}
let sha; try { sha = git("rev-parse", "--verify", `${ref}^{commit}`).trim(); } catch { hong("không đọc được gốc"); }
const chuoi = (x) => JSON.stringify(x, (_, y) => (y instanceof RegExp ? String(y) : y));
const la = (o, p = "", ra = new Map()) => { if (o && typeof o === "object" && Object.keys(o).length) for (const [k, v] of Object.entries(o)) la(v, `${p}.${k}`, ra); else ra.set(p, chuoi(o)); return ra; };
const d = mkdtempSync(join(tmpdir(), "ref-")); writeFileSync(join(d, "h.mjs"), git("show", `${sha}:collector/contract/hop-dong.mjs`));
const A = await import(pathToFileURL(join(d, "h.mjs"))), B = await import(pathToFileURL(resolve("collector/contract/hop-dong.mjs")));
function trai(M, khoa, v) {
  const khai = M.HOP_DONG.nguon[khoa], ra = new Map();
  const loai = Array.isArray(khai.kinds) ? khai.kinds.map((k) => [k, { kind: k }]) : [["*", { kind: "v2-mau" }]];
  for (const [k, { nhanh, truong }] of Object.entries(khai.nhanhTheoMeta ?? {})) for (const x of Object.keys(nhanh)) loai.push([`${k}/${x}`, { kind: k, meta: { [truong]: x } }]);
  for (const l of Object.keys(khai.khuonTheoLoai ?? {})) loai.push([l, { loai: l }]);
  for (const [ten, x] of loai) { const k = M.khuonCua(khoa, { version: v, ...x }); ra.set(`${khoa}@${v}/${ten}`, "có"); if (k.khongKind) ra.set(`${khoa}@${v}/${ten}/khongKind`, "có");
    for (const nh of ["meta", "payload"]) { const kieu = nh === "meta" ? k.kieuMeta : k.kieuPayload; for (const t of new Set([...k[nh], ...Object.keys(kieu)])) ra.set(`${khoa}@${v}/${ten}/${nh}.${t}`, `${k[nh].includes(t) ? "bắt buộc" : "tuỳ chọn"}, ${kieu[t] ?? "khác null"}`); } }
  for (const [t, g] of Object.entries(khaiCua(khai, v))) ra.set(`${khoa}@${v}/*/${t}`, chuoi(g));
  return ra;
}
/** Khoá cố ý không so thẳng, kèm lý do. Mọi khoá khác của bảng đều vào phép so. */
const BO_QUA_GOC = {
  nguon: "so theo từng cặp nguồn × phiên bản",
  khongThu: "nguồn đã ngừng thu, không mang khuôn nào; ngừng thêm nguồn là việc thường",
};
const TRUONG = "đã vào khuonCua, so theo từng trường";
const BO_QUA_NGUON = {
  schemaVersions: "so theo từng cặp: bỏ phiên bản là đỏ, thêm thì xanh",
  metaBatBuoc: TRUONG, metaTheoVersion: TRUONG, payloadBatBuoc: TRUONG, payloadBatBuocTheoVersion: TRUONG, khuonTheoLoai: TRUONG,
  city: "gộp với cityTheoVersion thành một ô theo phiên bản", cityTheoVersion: "gộp vào city",
};
/** Khai ngoài khuôn trường, chiếu theo phiên bản: khoá đánh số phiên bản chỉ lấy phần của `v`, nên thêm phiên bản mới không đụng bản cũ. */
function khaiCua(khai, v) {
  const ra = {};
  for (const [t, g] of Object.entries(khai)) {
    if (t in BO_QUA_NGUON) continue;
    if (t === "kinds") { if (!Array.isArray(g)) ra.kinds = g; continue; }
    if (t === "nhanhTheoMeta") { for (const [k, x] of Object.entries(g)) ra[`${t}.${k}`] = x.truong; continue; }
    if (t === "metaTuyChonVersion") { if (g.includes(v)) ra[t] = true; continue; }
    const theoSo = g && typeof g === "object" && !Array.isArray(g) && Object.keys(g).length > 0 && Object.keys(g).every((k) => /^\d+$/.test(k));
    if (!theoSo) ra[t] = g; else if (g[v] !== undefined) ra[t] = g[v];
  }
  ra.city = khai.cityTheoVersion?.[v] ?? khai.city;
  return ra;
}
/** Khuôn chung áp cho mọi cặp: trải từng ô. */
function chung(M) {
  const ra = new Map();
  for (const [n, o] of Object.entries(M.HOP_DONG)) if (!(n in BO_QUA_GOC)) for (const [k, x] of la(o)) ra.set(`*/${n}${k}`, x);
  return ra;
}
const khac = []; let cap = 0;
for (const [k, x] of Object.entries(A.HOP_DONG.nguon)) for (const v of x.schemaVersions) { cap++;
  if (!B.HOP_DONG.nguon[k]?.schemaVersions.includes(v)) { khac.push([`${k}@${v}`, "có", "vắng"]); continue; }
  const a = trai(A, k, v), b = trai(B, k, v); for (const t of new Set([...a.keys(), ...b.keys()])) if (a.get(t) !== b.get(t)) khac.push([t, a.get(t) ?? "vắng", b.get(t) ?? "vắng"]); }
if (!cap) hong("0 cặp");
{ const a = chung(A), b = chung(B); if (!a.size) hong("0 ô khuôn chung"); for (const t of new Set([...a.keys(), ...b.keys()])) if (a.get(t) !== b.get(t)) khac.push([t, a.get(t) ?? "vắng", b.get(t) ?? "vắng"]); }
let mau = 0;
for (const t of git("ls-tree", "-r", "--name-only", sha, "--", "collector/contract/mau", "pipeline/lib/hop-dong-thu/vang").split("\n")) {
  const m = t.match(/(?:mau\/(.+)\/v(\d+)|vang\/(.+)@(\d+))\.json$/); if (!m) continue; mau++;
  const ten = `${m[1] ?? m[3]}@${m[2] ?? m[4]}/${m[1] ? "mau" : "vang-nap"}`;
  if (!existsSync(t)) { khac.push([ten, "có", "vắng"]); continue; }
  const a = la(JSON.parse(git("show", `${sha}:${t}`))), b = la(JSON.parse(readFileSync(t, "utf8"))); for (const [k, v] of a) if (b.get(k) !== v) khac.push([`${ten}${k}`, v, b.get(k) ?? "vắng"]); }
console.log(`gốc ${sha} · ${cap} cặp khuôn · ${mau ? `${mau} mẫu` : "0 cặp mẫu ở gốc"}`);
const S = "collector/contract/luat/sua-khai-sai.json", so = existsSync(S) ? JSON.parse(readFileSync(S, "utf8")) : [];
const do_ = khac.filter(([k, c, m]) => !so.some((d) => d.khoa === k && d.cu === c && d.moi === m && d.lyDo && d.bangChung && d.ngay));
for (const [k, c, m] of do_) console.error(`${k}: ${c} → ${m}`);
process.exit(do_.length ? 1 : 0);
