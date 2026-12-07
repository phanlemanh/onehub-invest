#!/usr/bin/env node
// GT8 (ro-quang-cao-ngoai-so-tin) — thước DB cho AC-4, AC-5 (E4, E5).
//
//   bash db/db-thu.sh oneinvest_suite_gt8 --chay node pipeline/scripts/do-ro-quang-cao-db.mjs --kiem [--ghi-evidence] [--doi-chung]
//
// Hai bản chép giống nhau của DB máy thu: cùng một DB thử, hai giao dịch BEGIN…ROLLBACK bắt đầu từ cùng trạng thái. Nền chạy
// transform-zalo của gốc cắt nhánh (git show 2fedfce9e, đặt cạnh mã để import tương đối chạy), nhánh chạy của HEAD; cả hai rồi
// chấm hạng giá (xepHangGia — 420/422 không đổi trên nhánh) trong cùng giao dịch. Nhãn tin = nhãn bài nguồn theo chính nhanBaiS03.
// Chỉ in số đếm; 20 tin rời mẫu ghi ra .acceptance-runs/ (gạt SĐT), không vào kho. Chỉ nhận DB oneinvest_<…>; DB chung → thoát 2.
// Thoát 1: «CON TIN RO» (nhánh còn tin mà mọi bài nguồn là rổ/quảng cáo), «ROI KHONG NHAN» (tin rời không bài nào mang nhãn),
// «DOI CHUNG RONG» (nền không có tin nhãn ro/quang-cao hay tim — thước không phân biệt được).
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import pg from "pg";

import { loadStgPosts } from "../lib/test-posts.mjs";
import { chuDocS03, gatSo, nhanBaiS03, runTransformZalo } from "../transform-zalo.mjs";
import { xepHangGia } from "../xep-hang-gia.mjs";
import { dieuKienVisible } from "./do-s03-len-cong.mjs";

const HERE = import.meta.dirname;
const GOC = join(HERE, "../..");
export const GOC_CAT = "2fedfce9e";
const DB_URL = process.env.DATABASE_URL ?? "";
// Số chạy thử ghi ra thư mục chạy, KHÔNG vào evidence/ của hồ sơ đã ký (Mạnh 02/12: «Đồng ý cho E4 ghi ra .acceptance-runs»):
// evidence/chay-thu.md là bản đã ký ở Cổng Bằng chứng, giữ nguyên; lượt ghim lại không được chạm cây hồ sơ đã ký.
const TEP_CHAY_THU = join(GOC, ".acceptance-runs/ro-quang-cao-ngoai-so-tin/chay-thu.md");
const TEP_MAU = join(GOC, ".acceptance-runs/ro-quang-cao-ngoai-so-tin/mau-roi-kho.md");
const in_ = (...a) => process.stdout.write(`${a.join(" ")}\n`);
const loi = (ma, m) => Object.assign(new Error(m), { maThoat: ma });

export function canDbThu(url = DB_URL) {
  if (!/\/oneinvest_[a-z0-9_]+$/.test(url)) throw loi(2, "cần DATABASE_URL trỏ DB thử oneinvest_<…> (db-thu --chay), không chạy trên DB chung");
}

async function trongGiaoDich(fn) {
  const c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  try {
    await c.query("BEGIN");
    await c.query("SELECT pg_advisory_xact_lock(33033)");
    return await fn(c);
  } finally {
    await c.query("ROLLBACK").catch(() => {});
    await c.end();
  }
}
async function imLog(fn) {
  const g = [console.log, console.warn];
  console.log = () => {}; console.warn = () => {};
  try { return await fn(); } finally { [console.log, console.warn] = g; }
}
async function transformGoc() {
  const src = execFileSync("git", ["-C", GOC, "show", `${GOC_CAT}:pipeline/transform-zalo.mjs`], { encoding: "utf8", maxBuffer: 1 << 28 });
  const f = join(HERE, `../.gt8-nen-${process.pid}.mjs`);
  writeFileSync(f, src);
  try { return (await import(pathToFileURL(f).href)).runTransformZalo; } finally { rmSync(f, { force: true }); }
}

/** Một lượt: transform + chấm hạng giá, đọc tin S03 sống, qua VISIBLE, trong offer_price_rank. */
async function motLuot(chay, dkVisible) {
  return trongGiaoDich(async (c) => {
    const kq = await imLog(() => chay(c));
    await imLog(() => xepHangGia(c, { savepoint: true, log: () => {} }));
    const song = (await c.query("SELECT offer_id, post_ids FROM sale_offers WHERE source = 'S03'")).rows;
    const visible = new Set((await c.query(`SELECT o.offer_id FROM sale_offers o WHERE o.source = 'S03' AND ${dkVisible.join(" AND ")}`)).rows.map((r) => r.offer_id));
    const hang = new Set((await c.query("SELECT r.offer_id FROM offer_price_rank r JOIN sale_offers o USING (offer_id) WHERE o.source = 'S03'")).rows.map((r) => r.offer_id));
    return { song, visible, hang, yeuCau: kq?.bai_yeu_cau?.length ?? null };
  });
}

const UU_TIEN = ["quang-cao", "ro", "tim"];
/** Nhãn của tin theo bài nguồn: nhãn ưu tiên cao nhất trong các bài; `toanRo` khi MỌI bài là rổ/quảng cáo. */
export function nhanTin(postIds, nhanBai) {
  const ds = postIds.map((id) => nhanBai.get(id) ?? null);
  const co = UU_TIEN.find((n) => ds.includes(n)) ?? null;
  return { nhan: co, toanRo: ds.length > 0 && ds.every((n) => n === "ro" || n === "quang-cao") };
}

/** So hai lượt. Trả số đếm + lỗi rào. */
export function soHaiLuot(nen, nhanh, nhanBai) {
  const dem = (song, loc = () => true) => {
    const out = { ro: 0, "quang-cao": 0, tim: 0, toan_ro: 0 };
    for (const o of song) if (loc(o)) { const t = nhanTin(o.post_ids, nhanBai); if (t.nhan) out[t.nhan]++; if (t.toanRo) out.toan_ro++; }
    return out;
  };
  const idNhanh = new Set(nhanh.song.map((o) => o.offer_id));
  const roi = nen.song.filter((o) => !idNhanh.has(o.offer_id));
  const roiTheoNhan = { ro: 0, "quang-cao": 0, tim: 0, khong_nhan: 0 };
  for (const o of roi) roiTheoNhan[nhanTin(o.post_ids, nhanBai).nhan ?? "khong_nhan"]++;
  const s = {
    nen: { song: nen.song.length, theo_nhan: dem(nen.song), yeu_cau: nen.yeuCau },
    nhanh: {
      song: nhanh.song.length,
      toan_ro_song: dem(nhanh.song).toan_ro,
      toan_ro_visible: dem(nhanh.song, (o) => nhanh.visible.has(o.offer_id)).toan_ro,
      toan_ro_hang: dem(nhanh.song, (o) => nhanh.hang.has(o.offer_id)).toan_ro,
      yeu_cau: nhanh.yeuCau,
    },
    roi: roi.length, roi_theo_nhan: roiTheoNhan,
  };
  const rao = [];
  if (s.nen.theo_nhan.ro + s.nen.theo_nhan["quang-cao"] === 0 || s.nen.theo_nhan.tim === 0) rao.push(`DOI CHUNG RONG (nền ro+qc ${s.nen.theo_nhan.ro + s.nen.theo_nhan["quang-cao"]}, tim ${s.nen.theo_nhan.tim})`);
  if (s.nhanh.toan_ro_song || s.nhanh.toan_ro_visible || s.nhanh.toan_ro_hang) rao.push(`CON TIN RO (sống ${s.nhanh.toan_ro_song}, VISIBLE ${s.nhanh.toan_ro_visible}, offer_price_rank ${s.nhanh.toan_ro_hang})`);
  if (roiTheoNhan.khong_nhan) rao.push(`ROI KHONG NHAN ${roiTheoNhan.khong_nhan}`);
  return { s, roi, rao };
}

const gatSdt = (t) => gatSo(t).replace(/\d{4,}/g, "…");

async function kiem({ ghiEvidence, doiChung }) {
  canDbThu();
  const dk = dieuKienVisible();
  const { posts } = await trongGiaoDich((c) => loadStgPosts(c, "zalo"));
  const nhanBai = new Map(posts.map((p) => [p.post_id, nhanBaiS03(chuDocS03(p.text))]));
  const chuBai = new Map(posts.map((p) => [p.post_id, p.text]));
  const nen = await motLuot(await transformGoc(), dk);
  const nhanh = await motLuot(doiChung ? (c) => runTransformZalo(c, { nhanBai: () => null }) : runTransformZalo, dk);
  const { s, roi, rao } = soHaiLuot(nen, nhanh, nhanBai);
  const dong = [
    `nền (${GOC_CAT}): tin S03 sống ${s.nen.song} · mang nhãn ro ${s.nen.theo_nhan.ro}, quang-cao ${s.nen.theo_nhan["quang-cao"]}, tim ${s.nen.theo_nhan.tim} · toàn rổ/quảng cáo ${s.nen.theo_nhan.toan_ro}`,
    `nhánh: tin S03 sống ${s.nhanh.song} · toàn rổ/quảng cáo: sống ${s.nhanh.toan_ro_song}, VISIBLE ${s.nhanh.toan_ro_visible}, offer_price_rank ${s.nhanh.toan_ro_hang}`,
    `hiệu nhánh − nền: tin S03 sống ${s.nhanh.song - s.nen.song} · tin rời ${s.roi} (ro ${s.roi_theo_nhan.ro}, quang-cao ${s.roi_theo_nhan["quang-cao"]}, tim ${s.roi_theo_nhan.tim}, không nhãn ${s.roi_theo_nhan.khong_nhan})` +
      ` · bài vào Yêu cầu ${s.nen.yeu_cau == null || s.nhanh.yeu_cau == null ? "không đo" : `+${s.nhanh.yeu_cau - s.nen.yeu_cau}`}`,
  ];
  for (const d of dong) in_(d);
  mkdirSync(join(TEP_MAU, ".."), { recursive: true });
  writeFileSync(TEP_MAU, `# GT8 — 20 tin rời mẫu (chữ đã gạt SĐT; KHÔNG vào kho)\n\n` + roi.slice(0, 20).map((o) =>
    `## ${o.offer_id} · ${nhanTin(o.post_ids, nhanBai).nhan ?? "không nhãn"}\n\n${o.post_ids.map((id) => `- ${gatSdt(chuBai.get(id) ?? "").slice(0, 300).replace(/\n/g, " ¶ ")}`).join("\n")}\n`).join("\n"));
  if (ghiEvidence && !doiChung) {
    writeFileSync(TEP_CHAY_THU, `# Số chạy thử GT8 (do-ro-quang-cao-db --kiem, chỉ số đếm)\n\nĐo lúc ${new Date().toISOString()} trên bản chép DB máy thu, mã nhánh ${execFileSync("git", ["-C", GOC, "rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim()}.\n\n` + dong.map((d) => `- ${d}`).join("\n") + "\n");
  }
  if (rao.length) throw loi(1, rao.join(" · "));
}

const laChinh = process.argv[1] && import.meta.filename === (await import("node:fs")).realpathSync(process.argv[1]);
if (laChinh) {
  if (!process.argv.includes("--kiem")) { console.error("dùng: do-ro-quang-cao-db.mjs --kiem [--ghi-evidence] [--doi-chung]"); process.exit(3); }
  kiem({ ghiEvidence: process.argv.includes("--ghi-evidence"), doiChung: process.argv.includes("--doi-chung") })
    .catch((e) => { console.error(`do-ro-quang-cao-db: ${e.message}`); process.exit(e.maThoat ?? 1); });
}
