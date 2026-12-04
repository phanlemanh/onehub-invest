// nhanh-bai-s03.mjs — DF6 `bai-nhan-tru-bai-chi-anh`: nhánh của từng bài S03 cho «Dòng chảy dữ liệu» (600_data_flow.sql),
// tính bằng CHÍNH các hàm của transform — không chép luật sang SQL (parsePost là regex JS, \b chỉ ASCII):
//   - `anh-da-ghep`  bài chỉ-ảnh mà PL28 gán vào một tin S03 (`baiAnhCuaTin` của transform-media.mjs);
//   - `anh-chua-ghep` bài chỉ-ảnh còn lại (`laChiAnh` của lib/gop-anh.mjs);
//   - `yeu-cau`      bài tìm theo `nhanBaiS03` (GT8, Hỏi-2: bài tìm có loại cũng là Yêu cầu) — đúng bước nhãn của transform;
//   - `ro`, `quang-cao` (GT8) bài rổ hàng, bảng giá quảng cáo theo `nhanBaiS03` — transform không cho chúng thành tin.
// Bài khác không có dòng. «Đọc được» (bài trong post_ids của tin) do 600 tự đếm và THẮNG mọi nhánh ở đây, nên tin đọc từ
// lượt transform cũ vẫn là tin. Kết quả nạp vào bảng TẠM `flow_s03_branch` của phiên và bật `oneinvest.flow_branch`;
// 600 chạy trên cùng phiên đọc bảng ấy (bộ chạy: refresh-data-flow.mjs). Chỉ đọc bảng thật.
import { baiAnhCuaTin } from "../transform-media.mjs";
import { LUAT_PL44, chuDocS03, laYeuCau as laYeuCauGoc, nhanBaiS03, parsePost as parsePostGoc } from "../transform-zalo.mjs";

// PL43, PL44: luật Yêu cầu cũ (parsePost không ra loại + laYeuCau) giữ ở đây CHỈ để đột biến DF6-AC-1
// (app/tests/data-flow-bai-chi-anh.test.tsx) thay dòng quyết nhánh bằng luật cũ; từ GT8 nhánh dùng nhanBaiS03.
const parsePost = (text) => parsePostGoc(text, { luat: LUAT_PL44 });
const laYeuCau = (text) => laYeuCauGoc(text, LUAT_PL44);
import { laChiAnh } from "./gop-anh.mjs";
import { loadStgPosts } from "./test-posts.mjs";

/** Nhãn nhánh — khớp từng chữ với 600_data_flow.sql. */
export const NHANH = Object.freeze({ anhDaGhep: "anh-da-ghep", anhChuaGhep: "anh-chua-ghep", yeuCau: "yeu-cau", ro: "ro", quangCao: "quang-cao" });

/**
 * Nhánh của một bài (hàm thuần). `daGhep` = tập post_id bài chỉ-ảnh đã vào một tin.
 * @param {{ post_id: string, text: string|null }} bai
 * @param {Set<string>} daGhep
 * @param {{ nhanBai?: (chu: string) => string|null }} [opts] `nhanBai` chỉ để test đột biến (GT8 AC-6)
 * @returns {string|null}
 */
export function nhanhCuaBai(bai, daGhep, { nhanBai = nhanBaiS03 } = {}) {
  // PL46: đọc chữ NFKC như transform S03 (chữ kiểu Unicode «𝐊𝐇𝐀́𝐂𝐇 𝐂𝐀̂̀𝐍»); bọc ở đầu để dòng quyết nhánh giữ nguyên văn.
  if (bai.text != null) bai = { ...bai, text: chuDocS03(bai.text) };
  if (laChiAnh(bai.text)) return daGhep.has(bai.post_id) ? NHANH.anhDaGhep : NHANH.anhChuaGhep;
  // GT8: rổ, quảng cáo theo chính hàm nhãn của transform (bài nằm trong tin cũ vẫn «đọc được» — 600 cho «đọc được» thắng).
  const nhan = bai.text == null ? null : nhanBai(bai.text);
  if (nhan === "ro") return NHANH.ro;
  if (nhan === "quang-cao") return NHANH.quangCao;
  if (nhan === "tim") return NHANH.yeuCau;
  return null;
}

/**
 * Nhánh mọi bài S03 thật (đã gạt bài thử) trên DB của `c`.
 * @param {import("pg").Client} c
 * @param {{ nhanBai?: (chu: string) => string|null }} [opts]
 * @returns {Promise<Map<string, string>>} post_id → nhánh
 */
export async function tinhNhanhBai(c, opts = {}) {
  const daGhep = new Set();
  for (const rows of (await baiAnhCuaTin(c)).values()) for (const r of rows) daGhep.add(r.post_id);
  const { posts } = await loadStgPosts(c, "zalo");
  const out = new Map();
  for (const p of posts) {
    const n = nhanhCuaBai(p, daGhep, opts);
    if (n) out.set(p.post_id, n);
  }
  return out;
}

const LO = 20000;

// do-duoi-600: số giây của lần nạp gần nhất (đọc bằng giayNapCuoi) — refresh-data-flow.mjs tách phần Node khỏi thân SQL.
// Chỉ đo, không đổi logic nạp. DO_600_TRE_NAP_MS (chỉ test đặt) cấy một khoảng chờ trong vùng đếm giờ để chứng cột nhanh_bai.
let giayNap = 0;
/** @returns {number} giây của lần gọi napNhanhBai gần nhất (0 khi chưa gọi) */
export function giayNapCuoi() {
  return giayNap;
}

/**
 * Nạp nhánh vào bảng tạm `flow_s03_branch` của phiên `c` và bật cờ `oneinvest.flow_branch` (mức phiên) — gọi ngay trước
 * khi chạy 600 trên CÙNG client. Trả số dòng theo nhánh.
 * @param {import("pg").Client} c
 * @param {{ nhanBai?: (chu: string) => string|null }} [opts]
 */
export async function napNhanhBai(c, opts = {}) {
  const t0 = performance.now();
  try {
    const tre = Number(process.env.DO_600_TRE_NAP_MS ?? 0);
    if (tre > 0) await new Promise((r) => setTimeout(r, tre));
    return await napNhanhBaiLoi(c, opts);
  } finally {
    giayNap = (performance.now() - t0) / 1000;
  }
}

async function napNhanhBaiLoi(c, opts) {
  const nhanh = await tinhNhanhBai(c, opts);
  await c.query("CREATE TEMP TABLE IF NOT EXISTS flow_s03_branch (post_id text PRIMARY KEY, branch text NOT NULL)");
  await c.query("TRUNCATE flow_s03_branch");
  const ds = [...nhanh];
  for (let i = 0; i < ds.length; i += LO) {
    const lo = ds.slice(i, i + LO);
    await c.query("INSERT INTO flow_s03_branch (post_id, branch) SELECT * FROM unnest($1::text[], $2::text[])", [
      lo.map(([id]) => id),
      lo.map(([, n]) => n),
    ]);
  }
  await c.query("ANALYZE flow_s03_branch");
  await c.query("SELECT set_config('oneinvest.flow_branch', 'on', false)");
  const dem = Object.fromEntries(Object.values(NHANH).map((n) => [n, 0]));
  for (const n of nhanh.values()) dem[n]++;
  return dem;
}
