#!/usr/bin/env node
/**
 * BT22 E8 (AC-8) — thước vòng phút trên DB máy thu thật và nhật ký sync thật, chỉ đọc. Eval tự phán, không theo mã thoát của
 * lệnh đo (số thật đang đỏ).
 *
 *   node scripts/thuoc-vong-phut/that.mjs [--so-ngay N] [--doi-chung-nhan]
 *
 * Đạt khi: đủ 7 ngày trọn, mỗi dòng đủ bốn chặng (số hoặc «chưa tới»), xong dưới 120 s; mọi ngày lệch tổng = 0 và bốn nhóm cộng
 * bằng n; mọi ngày trọn p50 chặng model đọc ≥ 60′ hoặc «chưa tới» (bước đọc còn chạy ở lượt 00:00); ngày trọn từ D-3 trở về trước
 * có tin xong; đầu ra chỉ mã S03; số nhãn khớp vị từ nhãn của 461 bằng số nhãn đọc gộp đếm độc lập, và lớn hơn 0.
 * `--so-ngay 0` là chiều đỏ «thiếu ngày trọn»; `--doi-chung-nhan` cho vị từ 461 một phiên bản prompt không có → «không nhãn nào khớp».
 * Thoát 0 khi đạt, 1 khi có điều kiện đỏ (in tên), 2 khi không đo được ở đây (DB không phải DB máy thu, hoặc dữ liệu cũ).
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { tenDbThu } from "../../pipeline/lib/db-thu-chot.mjs";
import { moClient, ngayVN } from "../thuoc-dang-den-invest.mjs";
import { docPromptVersion, trongChiDoc, viTuNhan461 } from "./thuoc-vong-phut.mjs";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const LENH = path.join(DIR, "thuoc-vong-phut.mjs");
const TRAN_GIAY = 120;
const SO_NGAY_TRON = 7;
const SAN_MODEL_DOC = 60;
/** Dữ liệu máy thu phải còn tươi: bài S03 mới nhất trong vòng này (giờ). DB cũ ở máy khác cùng tên thì không đo. */
const TUOI_TOI_DA_GIO = 24;

const url = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
if (tenDbThu(url) !== "oneinvest") {
  console.error(`E8: chờ máy thu — buộc DB máy thu 'oneinvest', đang trỏ '${tenDbThu(url) || "?"}'`);
  process.exit(2);
}
const args = process.argv.slice(2);
const iSo = args.indexOf("--so-ngay");
const soNgay = iSo >= 0 ? args[iSo + 1] : null;
const doiChungNhan = args.includes("--doi-chung-nhan");

const loi = [];
const pv = docPromptVersion();
const client = moClient(url);
try {
  await client.connect();
} catch (e) {
  console.error(`E8: chờ máy thu — không nối được DB (${e.code ?? "lỗi nối"})`);
  process.exit(2);
}
let tuoi;
let nhan;
try {
  ({ tuoi, nhan } = await trongChiDoc(client, async (c) => {
    const { rows: [t] } = await c.query(`SELECT extract(epoch FROM now() - max(captured_at)) / 3600 AS gio FROM stg_zalo_posts`);
    // đếm độc lập: chỉ ba điều kiện của đọc gộp ghi ở bộ ghi (nguồn S03, phiên bản prompt, JSON đọc được), cửa sổ 8 ngày
    const cua = "s.labeled_at >= now() - interval '8 days'";
    const { rows: [a] } = await c.query(
      `SELECT count(*)::int AS n FROM silver_labels s WHERE s.source_code = 'S03' AND s.prompt_version = $1 AND s.json_ok AND ${cua}`,
      [pv],
    );
    const { rows: [b] } = await c.query(`SELECT count(*)::int AS n FROM silver_labels s WHERE ${viTuNhan461()} AND ${cua}`, [
      doiChungNhan ? `${pv}-khong-co` : pv,
    ]);
    return { tuoi: t?.gio == null ? null : Number(t.gio), nhan: { docGop: a.n, khop461: b.n } };
  }));
} catch (e) {
  console.error(`E8: chờ máy thu — DB này thiếu bảng hoặc cột cần đo (${e.code ?? "lỗi truy vấn"})`);
  process.exit(2);
} finally {
  await client.end().catch(() => {});
}
if (tuoi == null || tuoi > TUOI_TOI_DA_GIO) {
  console.error(`E8: chờ máy thu — bài S03 mới nhất cách ${tuoi == null ? "?" : tuoi.toFixed(0)} giờ (> ${TUOI_TOI_DA_GIO}), DB này không phải máy thu đang chạy`);
  process.exit(2);
}

console.log(`E8 nhãn: khớp vị từ 461 ${nhan.khop461}, đọc gộp đếm độc lập ${nhan.docGop} (8 ngày)`);
if (nhan.khop461 === 0) loi.push("không nhãn nào khớp vị từ nhãn của 461");
else if (nhan.khop461 !== nhan.docGop) loi.push(`nhãn lệch: 461 khớp ${nhan.khop461}, đọc gộp ${nhan.docGop}`);

const t0 = Date.now();
const r = spawnSync(process.execPath, [LENH, ...(soNgay != null ? ["--so-ngay", soNgay] : []), "--json"], {
  encoding: "utf8",
  timeout: 300_000,
  env: process.env,
});
const giay = (Date.now() - t0) / 1000;
if (r.status !== 0 && r.status !== 1) {
  console.error(`E8: lệnh đo thoát ${r.status}: ${(r.stderr || "").trim()}`);
  process.exit(2);
}
const dongs = JSON.parse(r.stdout);
console.log(`E8 lệnh: ${giay.toFixed(1)} s, thoát ${r.status}`);
if (giay >= TRAN_GIAY) loi.push(`chậm: ${giay.toFixed(1)} s ≥ ${TRAN_GIAY} s`);

const khac = [...new Set(r.stdout.match(/S\d{2}/g) ?? [])].filter((x) => x !== "S03");
if (khac.length) loi.push(`đầu ra có mã nguồn khác S03: ${khac.join(", ")}`);

const tron = dongs.filter((d) => d.phan !== "dở ngày");
if (tron.length < SO_NGAY_TRON) loi.push(`thiếu ngày trọn: ${tron.length} < ${SO_NGAY_TRON}`);
const moc = (() => {
  const t = new Date(`${ngayVN()}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() - 3);
  return t.toISOString().slice(0, 10);
})();
const laO = (x) => typeof x === "number" || (typeof x === "string" && x.includes("chưa tới"));
for (const d of dongs) {
  const nh = d.nhom;
  console.log(
    `E8 ${d.ngay} n ${d.n} · ${d.chang.map((c) => `${c.ten} ${c.p50 ?? "—"}/${c.p90 ?? "—"}`).join(" · ")} · đầu cuối ${d.dau_cuoi.p50 ?? "—"}/${d.dau_cuoi.p90 ?? "—"}` +
      ` · nhóm ${nh.chua_thanh_tin}/${nh.chua_doc}/${nh.cho_len_cloud}/${nh.xong} · lệch ${d.kiem_tong.lech} · ${d.phan}`,
  );
  if (d.chang.length !== 4 || d.chang.some((c) => !laO(c.p50) || !laO(c.p90))) loi.push(`${d.ngay}: thiếu chặng`);
  if (d.kiem_tong.lech !== 0) loi.push(`${d.ngay}: lệch tổng ${d.kiem_tong.lech}`);
  if (nh.chua_thanh_tin + nh.chua_doc + nh.cho_len_cloud + nh.xong !== d.n) loi.push(`${d.ngay}: bốn nhóm không cộng bằng n`);
  if (d.phan === "dở ngày") continue;
  const p = d.chang[2]?.p50;
  if (!(typeof p === "string" || (typeof p === "number" && p >= SAN_MODEL_DOC))) {
    loi.push(`${d.ngay}: p50 model đọc ${p}′ dưới ${SAN_MODEL_DOC}′ — tin chưa đọc bị cắt khỏi mẫu?`);
  }
  if (d.ngay <= moc && nh.xong === 0) loi.push(`${d.ngay}: không tin nào xong`);
}

if (loi.length) {
  for (const l of loi) console.log(`E8 ĐỎ: ${l}`);
  process.exit(1);
}
console.log("E8 ĐẠT");
