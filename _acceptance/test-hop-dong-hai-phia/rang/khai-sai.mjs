// khai-sai.mjs — BT4 E9 · AC-7: bảng khuôn chỉ khác lúc trước vòng ở đúng những khoá đã ghi trong sua-khai-sai.json; bản giả thiếu người
// gửi S03, trang quỹ căn S09 gọi hỏng được nhận đúng chỗ; văn bản hợp đồng nói cùng một tập trường với bảng ở ba loại S09.
// Tự trải bảng khuôn bằng đường riêng, không dùng hàm trải của chi-them.mjs. Chạy được ở mọi máy, chỉ dùng bản thu giả.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

import { GOC, napTep, rutContract, tam, thoat, TRUOC } from "./chung.mjs";

const moi = await napTep(join(GOC, "collector/contract/hop-dong.mjs"));
const cu = await napTep(join(rutContract(), "hop-dong.mjs"));
const { kiemSnapshot } = await napTep(join(GOC, "collector/contract/kiem.mjs"));
const loi = [];

/** Trải khuôn của một cặp: khoá phẳng `<khoá>@<v>/<loại>/<nhóm>.<trường>` → «bắt buộc|tuỳ chọn, kiểu». */
function trai(M, khoa, v) {
  const khai = M.HOP_DONG.nguon[khoa];
  const ra = new Map();
  const loai = Array.isArray(khai.kinds) ? khai.kinds.map((k) => [k, { kind: k }]) : [["*", { kind: "v2-mau" }]];
  for (const [k, { nhanh, truong }] of Object.entries(khai.nhanhTheoMeta ?? {})) for (const g of Object.keys(nhanh)) loai.push([`${k}/${g}`, { kind: k, meta: { [truong]: g } }]);
  for (const l of Object.keys(khai.khuonTheoLoai ?? {})) loai.push([l, { loai: l }]);
  for (const [ten, x] of loai) {
    const k = M.khuonCua(khoa, { version: v, ...x });
    ra.set(`${khoa}@${v}/${ten}`, "có");
    for (const nhom of ["meta", "payload"]) {
      const kieu = nhom === "meta" ? k.kieuMeta : k.kieuPayload;
      for (const t of new Set([...k[nhom], ...Object.keys(kieu)])) ra.set(`${khoa}@${v}/${ten}/${nhom}.${t}`, `${k[nhom].includes(t) ? "bắt buộc" : "tuỳ chọn"}, ${kieu[t] ?? "khác null"}`);
    }
  }
  const { kinds, schemaVersions, metaBatBuoc, metaTheoVersion, payloadBatBuoc, payloadBatBuocTheoVersion, khuonTheoLoai, nhanhTheoMeta, city, cityTheoVersion, metaTuyChonVersion, ...con } = khai;
  void [schemaVersions, metaBatBuoc, metaTheoVersion, payloadBatBuoc, payloadBatBuocTheoVersion, khuonTheoLoai];
  // Khai đánh số phiên bản chỉ tính cho đúng phiên bản ấy, như lệnh luật.
  const theoSo = (g) => g && typeof g === "object" && !Array.isArray(g) && Object.keys(g).length > 0 && Object.keys(g).every((k) => /^\d+$/.test(k));
  const rieng = { ...Object.fromEntries(Object.entries(con).map(([t, g]) => [t, theoSo(g) ? g[v] : g])), city: cityTheoVersion?.[v] ?? city, kinds: Array.isArray(kinds) ? undefined : kinds,
    metaTuyChonVersion: metaTuyChonVersion?.includes(v) || undefined, ...Object.fromEntries(Object.entries(nhanhTheoMeta ?? {}).map(([k, x]) => [`nhanhTheoMeta.${k}`, x.truong])) };
  for (const [t, g] of Object.entries(rieng)) if (g !== undefined) ra.set(`${khoa}@${v}/*/${t}`, JSON.stringify(g));
  return ra;
}
const cap = (M) => Object.entries(M.HOP_DONG.nguon).flatMap(([k, x]) => x.schemaVersions.map((v) => [k, v]));
const capCu = cap(cu), tenCu = new Set(capCu.map(String));
if (capCu.length !== 21) thoat(2, `bảng ở ${TRUOC} có ${capCu.length} cặp, cần 21`);
const them = cap(moi).filter((c) => !tenCu.has(String(c)));
if (them.length) console.log(`cặp thêm sau vòng, không tính: ${them.map((c) => c.join("@")).join(", ")}`);
const khac = [];
const chuoi = (x) => JSON.stringify(x, (_, y) => (y instanceof RegExp ? String(y) : y));
for (const [k, v] of capCu) {
  if (!moi.HOP_DONG.nguon[k]?.schemaVersions.includes(v)) { loi.push(`${k}@${v}: bảng của nhánh bỏ mất cặp này`); continue; }
  const a = trai(cu, k, v), b = trai(moi, k, v);
  for (const t of new Set([...a.keys(), ...b.keys()])) if (a.get(t) !== b.get(t)) khac.push({ khoa: t, cu: a.get(t) ?? "vắng", moi: b.get(t) ?? "vắng" });
}
for (const n of ["manifest", "item", "seller"]) if (chuoi(cu.HOP_DONG[n]) !== chuoi(moi.HOP_DONG[n])) khac.push({ khoa: `*/*/${n}`, cu: "khuôn chung", moi: "khuôn chung khác" });

let dong = [];
try { dong = JSON.parse(readFileSync(join(GOC, "collector/contract/luat/sua-khai-sai.json"), "utf8")); } catch (e) { loi.push(`không đọc được sua-khai-sai.json: ${e.code ?? e.message}`); }
if (!Array.isArray(dong)) dong = dong.sua ?? [];
const co = new Map(dong.map((d) => [d.khoa, d]));
for (const d of khac) {
  const x = co.get(d.khoa);
  console.log(`  ${d.khoa}: ${d.cu} → ${d.moi}${x ? "" : "  (không có dòng)"}`);
  if (!x) loi.push(`${d.khoa}: bảng đổi mà không có dòng sửa khai sai`);
  else for (const t of ["cu", "moi", "lyDo", "bangChung", "ngay"]) if (x[t] === undefined || x[t] === "") loi.push(`${d.khoa}: dòng thiếu «${t}»`);
  if (!/^S03@\d+\/post\/payload\.(senderId|senderName|conversationId)$|^s09-danh-ba@16\/quy-can\/|^s09-danh-ba@16\/\*\/payloadNullQuaLoi$/.test(d.khoa)) loi.push(`${d.khoa}: ngoài phạm vi sửa của vòng`);
}
// Lệnh kiểm chỉ xét kiểu của trường bắt buộc (nếp của BT3), nên bảng là chỗ duy nhất giữ kiểu của trường thôi bắt buộc.
for (const d of khac) if (/, any$/.test(d.moi) && !/, any$/.test(d.cu)) loi.push(`${d.khoa}: bảng bỏ mất kiểu (${d.cu} → ${d.moi})`);
// Dòng miễn không ứng với chỗ đổi nào là giấy phép để ngỏ: ai nới đúng khoá ấy về sau thì lệnh luật vẫn xanh.
const daDoi = new Set(khac.map((d) => `${d.khoa}|${d.cu}|${d.moi}`));
const thuoc21 = (k) => tenCu.has(k.split("/")[0].replace("@", ","));
for (const d of dong) if (thuoc21(d.khoa) && !daDoi.has(`${d.khoa}|${d.cu}|${d.moi}`)) loi.push(`${d.khoa}: dòng miễn thừa, bảng không đổi thành «${d.moi}»`);
if (khac.length === 0) loi.push("bảng không khác lúc trước vòng ở khoá nào");
if (!loi.length) console.log(`khác đúng ${khac.length} khoá, cả ${khac.length} có dòng sửa khai sai của vòng này`);

// Bản thu giả: tên nguồn cũng giả, bảng tên truyền thẳng vào hàm kiểm.
const goc = tam("bt4-khai-sai-");
let so = 0;
function kiem(khoa, v, item, loai) {
  const ten = khoa.startsWith("s0") || khoa.startsWith("s1") ? khoa : "mau-nguon";
  const khai = moi.HOP_DONG.nguon[khoa];
  const tp = [khai.cityTheoVersion?.[v] ?? khai.city].flat()[0];
  const id = `${tp}__${ten}__2001-01-01T0000000${String(++so).padStart(2, "0")}`;
  const d = join(goc, id);
  mkdirSync(d, { recursive: true });
  const it = { source: ten, sourceId: "mau-1", fetchedAt: "2001-01-01T00:00:00.000Z", ...item };
  const gz = gzipSync(JSON.stringify([it]));
  writeFileSync(join(d, "items-0001.json.gz"), gz);
  writeFileSync(join(d, "manifest.json"), JSON.stringify({
    schemaVersion: v, snapshotId: id, city: tp, source: ten, startedAt: "2001-01-01T00:00:00.000Z", finishedAt: "2001-01-01T00:01:00.000Z", counts: { items: 1, failed: 0 },
    coverage: { discovered: 1, captured: 1, failed: 0, methods: {}, notes: [], ...(loai ? { loai } : {}) },
    files: [{ name: "items-0001.json.gz", sha256: createHash("sha256").update(gz).digest("hex"), bytes: gz.length }],
  }));
  return kiemSnapshot(d, new Map([["mau-nguon", khoa]]));
}
const post = (p) => ({ kind: "post", meta: { agent: "mau-1", city: "vn", group: "mau-2", ts: "2001-01-01T00:00:00.000Z", kev: { p: null } }, payload: { agent_id: "mau-1", group: "mau-2", text: "mau-3", media: null, senderId: "mau-4", senderName: "mau-5", conversationId: "mau-6", ...p } });
const quyCan = (kind, loiGoi, payload) => ({ kind, payload, meta: { duAnId: "mau-1", duAnTen: "mau-2", duong: "/mau-1", status: 200, soToa: 1, trang: 0, size: 200, soCanNhan: 0, tongNguon: 0, loi: loiGoi } });
const { duong, status, ...metaThieu } = quyCan("quy-can", null, {}).meta;
void [duong, status];
const CA = [
  ["tin S03 đủ người gửi", true, ["S03", 6, post({})]],
  ["tin S03 thiếu người gửi", true, ["S03", 6, post({ senderId: null, senderName: null, conversationId: null })]],
  ["tin S03 chữ bài null", false, ["S03", 6, post({ text: null })]],
  ["trang quỹ căn thiếu đường và trạng thái", true, ["s09-danh-ba", 16, { kind: "quy-can", meta: metaThieu, payload: { data: [], meta: {} } }]],
  ["trang quỹ căn payload null có lỗi", true, ["s09-danh-ba", 16, quyCan("quy-can", "http 500", null)]],
  ["trang quỹ căn payload null không lỗi", false, ["s09-danh-ba", 16, quyCan("quy-can", null, null)]],
  ["trang quỹ căn payload null, lỗi là chữ rỗng", false, ["s09-danh-ba", 16, quyCan("quy-can", "", null)]],
  ["trang quỹ căn data và meta null, không lỗi", false, ["s09-danh-ba", 16, quyCan("quy-can", null, { data: null, meta: null })]],
  ["trang quỹ căn payload null có lỗi, thiếu mã dự án", false, ["s09-danh-ba", 16, { kind: "quy-can", payload: null, meta: (({ duAnId, ...m }) => (void duAnId, m))(quyCan("quy-can", "http 500", null).meta) }]],
  ["loại toà payload null có lỗi", false, ["s09-danh-ba", 15, quyCan("toa", "http 500", null)]],
  ["loại toà phiên bản 16, payload null có lỗi", false, ["s09-danh-ba", 16, quyCan("toa", "http 500", null)]],
  ["trang quỹ căn phiên bản 15, payload null có lỗi", false, ["s09-danh-ba", 15, quyCan("quy-can", "http 500", null)]],
];
for (const [ten, muon, doi] of CA) {
  const r = kiem(...doi);
  const dat = r.trangThai === "dat";
  console.log(`${dat === muon ? "ok  " : "SAI "} ${ten}: ${dat ? "ĐẠT" : "HỎNG"}`);
  if (dat !== muon) loi.push(`${ten}: cần ${muon ? "ĐẠT" : "HỎNG"}${muon ? ` — ${r.stdout.split("\n").filter((x) => x.startsWith("LỆCH")).slice(0, 2).join(" | ")}` : ""}`);
}

// Luật payload null phải nằm trong bảng khuôn, để lệnh luật chỉ thêm thấy được khi ai nới nó. Gỡ khỏi bảng thì lệnh kiểm phải đổi theo:
// kiem.mjs nhập cùng một bản hop-dong.mjs nên sửa đối tượng ở đây là sửa đúng bảng nó đọc.
const s09 = moi.HOP_DONG.nguon["s09-danh-ba"], luatNull = s09.payloadNullQuaLoi;
if (!luatNull) loi.push("s09-danh-ba: bảng không có payloadNullQuaLoi, luật payload null còn nằm ngoài bảng");
else {
  delete s09.payloadNullQuaLoi;
  const r = kiem("s09-danh-ba", 16, quyCan("quy-can", "http 500", null));
  s09.payloadNullQuaLoi = luatNull;
  console.log(`${r.trangThai === "dat" ? "SAI " : "ok  "} gỡ payloadNullQuaLoi khỏi bảng: trang payload null có lỗi ${r.trangThai === "dat" ? "vẫn ĐẠT" : "thành HỎNG"}`);
  if (r.trangThai === "dat") loi.push("gỡ payloadNullQuaLoi khỏi bảng mà lệnh kiểm vẫn nhận trang payload null: lệnh không đọc luật từ bảng");
}

// Văn bản: cột meta của bảng Markdown, tên đầu tiên trong dấu ` của mỗi ô tách bằng ·; dấu ? là không bắt buộc.
const khaiS09 = moi.HOP_DONG.nguon["s09-danh-ba"];
function soVanBan(chu) {
  const sai = [];
  const truong = (s) => s.split("·").map((x) => x.match(/`([^`]+`\??)/)?.[1].replace("`", "")).filter((x) => x && !x.endsWith("?")).sort();
  for (const k of ["quy-can", "can-cao-tang", "can-thap-tang"]) {
    const cacDong = chu.split("\n").filter((d) => d.startsWith(`| \`${k}\` |`)).map((d) => d.split("|").map((x) => x.trim()));
    if (!cacDong.length) { sai.push(`${k}: văn bản không có dòng`); continue; }
    const theoV16 = khaiS09.metaTheoVersion?.["16"]?.[k];
    const bo = khaiS09.metaMotTrongHai?.[k];
    const bg = (bo ?? [theoV16 ?? khaiS09.metaBatBuoc[k]]).map((x) => [...x].sort());
    // Mọi dòng nói về loại ấy phải khớp bảng: hai dòng nói khác nhau là văn bản tự trái.
    cacDong.forEach((o, i) => {
      const ten = cacDong.length > 1 ? `${k} (dòng ${i + 1}/${cacDong.length})` : k;
      const vb = bo ? o[4].split("—").map(truong) : [truong(o[4])];
      if (JSON.stringify(vb) !== JSON.stringify(bg)) sai.push(`${ten}: meta văn bản [${vb.map((x) => x.join(", ")).join(" / ")}], bảng [${bg.map((x) => x.join(", ")).join(" / ")}]`);
      const than = o[3].match(/`\{(.*?)\}`/)?.[1] ?? "";
      const pl = than.replace(/\{[^}]*\}?|\[[^\]]*\]/g, "").split(",").map((x) => x.trim()).filter((x) => x && !x.endsWith("?")).sort();
      if (JSON.stringify(pl) !== JSON.stringify([...khaiS09.payloadBatBuoc[k]].sort())) sai.push(`${ten}: payload văn bản [${pl.join(", ")}], bảng [${khaiS09.payloadBatBuoc[k].join(", ")}]`);
    });
  }
  return sai;
}
const vanBan = readFileSync(join(GOC, "collector/docs/DATA-CONTRACT.md"), "utf8");
const saiVb = soVanBan(vanBan);
loi.push(...saiVb);
const dongQc = vanBan.split("\n").find((d) => d.startsWith("| `quy-can` |")) ?? "";
const bot = soVanBan(vanBan.replace(dongQc, dongQc.replace("`tongNguon`", "")));
if (dongQc.includes("`tongNguon`") && bot.length > saiVb.length || (saiVb.length && bot.length)) console.log("chiều đỏ, bỏ một trường khỏi bản chép văn bản: bị bắt");
else loi.push("bỏ một trường khỏi bản chép văn bản mà không bị bắt");
if (!saiVb.length) console.log("văn bản khớp bảng ở ba loại S09");
thoat(loi.length ? 1 : 0, loi.length ? `ĐỎ:\n${loi.join("\n")}` : "XANH");
