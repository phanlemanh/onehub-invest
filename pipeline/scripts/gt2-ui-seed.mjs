#!/usr/bin/env node
// gt2-ui-seed.mjs — hồ sơ _acceptance/lop-bai-dang-chung, E9 (AC-7): dữ liệu cho bước chấm thẻ gắn nhãn «M ảnh cùng album».
// Chỉ chạy trên DB thử tên đúng `oneinvest_suite_gt2_ui` ở máy này (db/db-thu.sh oneinvest_suite_gt2_ui --chay-trong …); tên khác thì từ chối.
// Đi đường thật: snapshot sinh bằng SnapshotWriter của collector → pipeline/import-airbnb.mjs (bộ nạp GT0, cột album_meta) →
// pipeline/label-ghep.mjs ghi cột ghep cho ba lát mới. Seed không tự ghi cột ghep của lát mới; riêng lát cũ là khuôn cột trước GT2
// (bốn khoá, không cach) chèn thẳng, đóng băng như dữ liệu thật đã ghi trước GT2.
// Bốn lát, mỗi lát một thẻ, mở bằng /ops/labels?lat=<lát>:
//   gt2-ui-album      bài chữ + 2 ảnh cùng album          → «Ghép suy ra · 2 ảnh» + «2 ảnh cùng album»
//   gt2-ui-suy-ra     bài chữ + 1 ảnh không album         → «Ghép suy ra · 1 ảnh»
//   gt2-ui-khong-chu  2 ảnh cùng album, không bài chữ     → «Không có tin chữ trong 2 phút» + «2 ảnh cùng album»
//   gt2-ui-cu         lát cũ: bài chữ + 2 ảnh, khuôn cũ    → «Ghép suy ra · 2 ảnh», không nhãn album
// Chỉ in số lát, số thẻ và cach; không in chữ bài hay mã bài. Ảnh trỏ tên miền thử example.test nên ô ảnh hiện «Ảnh không tải được».
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import pg from "pg";

import { textHash } from "../lib/eval-labels.mjs";

const GOC = join(dirname(fileURLToPath(import.meta.url)), "../..");
const TEN_DB = "oneinvest_suite_gt2_ui";
const LAT = ["gt2-ui-album", "gt2-ui-suy-ra", "gt2-ui-khong-chu", "gt2-ui-cu"];

/** Tên DB của chuỗi kết nối; chỉ nhận máy này. */
export function tenDbThu(url) {
  let u;
  try { u = new URL(String(url ?? "").replace(/^postgres(ql)?:/, "http:")); } catch { return null; }
  if (!["localhost", "127.0.0.1"].includes(u.hostname)) return null;
  return u.pathname.replace(/^\//, "") || null;
}

const URL_ANH = (ten) => `https://cdn.example.test/gt2-ui/${ten}.jpg`;

/** Tin kênh S03 tối thiểu cho bộ nạp; `album` → meta.albumMeta (khuôn v6 của GT0). */
function tin(id, giay, { nguoi, chu = null, album = null }, goc) {
  const ts = new Date(goc + giay * 1000).toISOString();
  return {
    source: "zalo-agent", sourceId: id, kind: "post", fetchedAt: ts,
    payload: {
      text: chu ?? URL_ANH(id), group: "Nhóm thử GT2", agent_id: "gt2-ui", senderName: `Người thử ${nguoi}`, senderId: `gt2-ui-${nguoi}`,
      conversationId: "gt2-ui-hoi-thoai", media: chu ? null : [{ url: URL_ANH(id) }],
    },
    meta: { city: "hanoi", agent: "gt2-ui", group: "Nhóm thử GT2", ts, ...(album ? { albumMeta: album } : {}) },
  };
}

/** Bốn nhóm bài, cách nhau 1000 giây (ngoài cửa sổ 2 phút của nhau). Mã bài mang tiền tố gt2-ui- để dọn lại được. */
export function baiSeed(goc) {
  const al = (gl, thu) => ({ group_layout_id: gl, id_in_group: String(thu), total_item_in_group: 2 });
  return [
    tin("gt2-ui-album-chu", 0, { nguoi: "a", chu: "Cho thuê căn 2PN thử GT2, nhận nhà ngay" }, goc),
    tin("gt2-ui-album-anh-1", 10, { nguoi: "a", album: al("gt2-ui-gl-1", 1) }, goc),
    tin("gt2-ui-album-anh-2", 11, { nguoi: "a", album: al("gt2-ui-gl-1", 2) }, goc),
    tin("gt2-ui-gio-chu", 1000, { nguoi: "b", chu: "Bán căn 1PN thử GT2, sổ đỏ chính chủ" }, goc),
    tin("gt2-ui-gio-anh", 1005, { nguoi: "b" }, goc),
    tin("gt2-ui-khong-chu-anh-1", 2000, { nguoi: "c", album: al("gt2-ui-gl-2", 1) }, goc),
    tin("gt2-ui-khong-chu-anh-2", 2001, { nguoi: "c", album: al("gt2-ui-gl-2", 2) }, goc),
    tin("gt2-ui-cu-chu", 3000, { nguoi: "d", chu: "Cho thuê studio thử GT2, lát cũ trước lớp lần đăng" }, goc),
    tin("gt2-ui-cu-anh-1", 3010, { nguoi: "d" }, goc),
    tin("gt2-ui-cu-anh-2", 3011, { nguoi: "d" }, goc),
  ];
}

/** SnapshotWriter của collector: bản build trong kho này, không có thì bản của checkout chính (worktree không build collector). */
async function napWriter() {
  for (const g of [GOC, join(homedir(), "dev/onehub-invest")]) {
    const p = join(g, "collector/dist/core/storage.js");
    if (existsSync(p)) return import(pathToFileURL(p).href);
  }
  throw new Error("gt2-ui-seed: thiếu collector/dist — chạy `cd collector && npm run build` trước");
}

function chay(tep, args, url) {
  const r = spawnSync(process.execPath, [join(GOC, tep), ...args], { encoding: "utf8", timeout: 300_000, env: { ...process.env, DATABASE_URL: url } });
  if (r.status !== 0) throw new Error(`gt2-ui-seed: ${tep} thoát ${r.status}`);
}

async function main() {
  const url = process.env.DATABASE_URL;
  const ten = tenDbThu(url);
  if (ten !== TEN_DB) {
    console.error(`gt2-ui-seed: chỉ chạy trên DB thử ${TEN_DB} ở máy này (đang: ${ten ?? "?"}) — từ chối`);
    process.exit(2);
  }
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  const thuMuc = mkdtempSync(join(tmpdir(), "gt2-ui-seed-"));
  try {
    await c.query(`DELETE FROM eval_label_items WHERE lat = ANY($1)`, [LAT]);
    await c.query(`DELETE FROM stg_zalo_posts WHERE post_id LIKE 'gt2-ui-%'`);
    const { SnapshotWriter, KENH_TIN_SCHEMA_VERSION } = await napWriter();
    const w = new SnapshotWriter(thuMuc, "hanoi", "zalo-agent", { schemaVersion: KENH_TIN_SCHEMA_VERSION });
    const bai = baiSeed(Date.now() - 3600_000);
    await w.write(bai);
    await w.finalize({ failed: 0 });
    chay("pipeline/import-airbnb.mjs", [join(thuMuc, "hanoi", w.snapshotId)], url);
    const { rows: [{ n, album }] } = await c.query(
      `SELECT count(*)::int AS n, count(album_meta)::int AS album FROM stg_zalo_posts WHERE post_id LIKE 'gt2-ui-%'`);
    if (n !== bai.length || album !== 4) throw new Error(`gt2-ui-seed: nạp ${n}/${bai.length} bài, ${album}/4 bài có album_meta`);
    const them = async (lat, ref, chu, ghep = null) => {
      await c.query(
        `INSERT INTO eval_label_items (lat, source_code, ref_id, text_hash, split, seed, ghep) VALUES ($1, 'S03', $2, $3, 'dev', 'gt2-ui', $4::jsonb)`,
        [lat, ref, textHash(chu), ghep ? JSON.stringify(ghep) : null]);
    };
    const chuCua = new Map(bai.map((b) => [b.sourceId, b.payload.text]));
    await them("gt2-ui-album", "gt2-ui-album-anh-1", chuCua.get("gt2-ui-album-anh-1"));
    await them("gt2-ui-suy-ra", "gt2-ui-gio-anh", chuCua.get("gt2-ui-gio-anh"));
    await them("gt2-ui-khong-chu", "gt2-ui-khong-chu-anh-1", chuCua.get("gt2-ui-khong-chu-anh-1"));
    // Lát cũ: khuôn cột ghep trước GT2 (PL28), đóng băng — label-ghep không chạy trên lát này.
    await them("gt2-ui-cu", "gt2-ui-cu-anh-1", chuCua.get("gt2-ui-cu-anh-1"),
      { chu_ref: "gt2-ui-cu-chu", anh_refs: ["gt2-ui-cu-anh-1", "gt2-ui-cu-anh-2"], so_chu_gan: 1, trung_voi: null });
    for (const lat of LAT.slice(0, 3)) chay("pipeline/label-ghep.mjs", ["--lat", lat], url);
    const { rows } = await c.query(
      `SELECT lat, ghep->>'cach' AS cach, (ghep->>'so_anh_album')::int AS so_album, ghep->>'chu_ref' IS NULL AS khong_chu
       FROM eval_label_items WHERE lat = ANY($1) ORDER BY lat`, [LAT]);
    const mong = { "gt2-ui-album": ["album", 2, false], "gt2-ui-suy-ra": ["suy-ra", 0, false], "gt2-ui-khong-chu": ["album", 2, true], "gt2-ui-cu": [null, null, false] };
    let lech = 0;
    for (const r of rows) {
      const ok = JSON.stringify([r.cach, r.so_album, r.khong_chu]) === JSON.stringify(mong[r.lat]);
      if (!ok) lech++;
      console.log(`  ${r.lat}: cach ${r.cach ?? "—"} · ảnh cùng album ${r.so_album ?? "—"} · ${r.khong_chu ? "không chữ" : "có chữ"}${ok ? "" : " · LỆCH"}`);
    }
    if (rows.length !== LAT.length || lech) throw new Error(`gt2-ui-seed: ${rows.length}/${LAT.length} lát, ${lech} lát lệch khuôn mong đợi`);
    console.log(`gt2-ui-seed: ${LAT.length} lát, mỗi lát 1 thẻ — mở /ops/labels?lat=<lát>`);
  } finally {
    rmSync(thuMuc, { recursive: true, force: true });
    await c.end();
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
