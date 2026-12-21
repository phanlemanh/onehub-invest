#!/usr/bin/env node
// GT6 doi-gia-cung-can — lệnh con đo trên BẢN CHÉP DB máy thu. Lệnh đọc/ghi dữ liệu chỉ nhận DATABASE_URL trỏ oneinvest_gt6_* hay
// oneinvest_suite_*; DB chung bị từ chối. Đầu ra chỉ con số và offer_id (không chữ bài, tên, SĐT).
//   ap <tệp.sql>                              chạy một tệp SQL (migration 176 hay tệp lùi) trên DB thử
//   cong-tac gom|doi-gia bat|tat <lý do>      ghi một dòng ops_audit gom-tin:hai-tang hay gom-tin:doi-gia, in mã dòng
//   dem-cong-tac doi-gia                      in số dòng ops_audit gom-tin:doi-gia (ca «vắng» của E1 cần 0)
//   chup <tệp.json>                           tin S03 sống: offer_id → [post_ids đã sắp, price_vnd, dòng price_change có khoá bài, không khoá];
//                                             kèm <tệp>.ban-ghi.json (mọi bản ghi S03, khuôn của GT5) cho `treo`
//   so-sanh <a> <b> bang|khac|thanh-phan      bang: thoát 1 ghim offer_id lệch; khac: thoát 1 khi giống hệt (đối chứng dương);
//                                             thanh-phan: thoát 1 khi tập bộ bài của tin khác (bỏ qua offer_id)
//   treo [--chuoi] <truoc.json>               luật đường nối AC-7 (hàm thuần chép từ GT5: duong-noi-luat.mjs)
//   treo-do <truoc.json>                      chiều đỏ E7 trong giao dịch ROLLBACK: xoá superseded_by của một tin nghỉ có nối → treo phải ghim nó
//   bai-mau <ra.json>                         E5: chọn một bài S03 thật có mã căn đầy đủ, dựng chữ giá A và chữ giá B (bộ đọc của transform
//                                             đọc ra đúng hai giá, các trường khác bằng nhau); ghi vào <ra.json> ở thư mục tạm, không in chữ
//   cay-bai <ra.json> A|B <giờ cộng thêm>     E5: chèn một bản nhân của bài mẫu (người gửi riêng của probe) với chữ giá A hay B
//   dem-ls <ra.json> [--mong N]               E5: tin chứa các bản nhân; in số tin, giá, dòng price_change; --mong N lệch thì thoát 1
//   s06-trigger                               E5: trong giao dịch ROLLBACK, đổi price_vnd một tin S06: không biến phiên +1 dòng, biến bat +0
//   dem-cap [--kiem]                          E8: SQL + hàm đọc riêng (không gọi gomHaiTang/gomDoiGia): cặp (người, loại, mã căn đầy đủ) có ≥ 2 tin
//                                             sống, tách theo độ đủ trường; tin gộp có diện tích trống mà một bài ghi diện tích. Không cờ: số nền
//                                             phần gộp được phải lớn hơn 0, in kèm ngày bản chép. --kiem: phần ấy phải 0 và diện tích trống phải 0
//   kiem-lich-su [--tu <ISO>] [--pha xoa|them] E9: đếm độc lập trên mọi tin S03 sống (số dòng price_change = số lần giá đổi trong chuỗi bài,
//                                             price_vnd = giá bài mới nhất, previous_list_price ↔ có đổi), view có ba cột, 0 dòng không khoá bài
//                                             từ --tu, căn B5 nhờ lịch sử có hai mốc giá khác nhau. --pha: phá trong giao dịch ROLLBACK → phải thoát 1
//   nhan <nguồn> <đích> · xoa [--cho <giây>] <tên> · du-cho [--bo-staging] <nguồn> · ghi-so <tên> · quet
//                                             quản lý DB thử oneinvest_gt6_* (khuôn gt5-db.mjs: kiểm ổ ≥ 2 × bản chép + 2G, sổ DB thử để dọn)
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const nap = (p) => import(pathToFileURL(join(ROOT, p)).href);
const pg = (await nap("pipeline/node_modules/pg/lib/index.js")).default;
const URL_ = process.env.DATABASE_URL ?? "";
const TEN_DB = (u) => u.replace(/\?.*$/, "").split("/").pop();
const laThu = (t) => /^oneinvest_gt6_[a-z0-9_]+$/.test(t);
const laDbDo = (t) => laThu(t) || /^oneinvest_suite_[a-z0-9_]+$/.test(t);
const [lenh, ...a] = process.argv.slice(2);
const docJson = (p) => JSON.parse(readFileSync(p, "utf8"));
const bam = (o) => createHash("sha256").update(JSON.stringify(Object.entries(o).sort())).digest("hex").slice(0, 16);
const ket = async (fn, url = URL_) => {
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try { return await fn(c); } finally { await c.end(); }
};
const giaoDichLui = (fn) => ket(async (c) => { await c.query("BEGIN"); try { return await fn(c); } finally { await c.query("ROLLBACK"); } });
const ACTION = { gom: "gom-tin:hai-tang", "doi-gia": "gom-tin:doi-gia" };

const LENH_DB = ["ap", "cong-tac", "dem-cong-tac", "chup", "treo", "treo-do", "kiem-gop", "bai-mau", "cay-bai", "dem-ls", "s06-trigger", "dem-cap", "kiem-lich-su"];
if (LENH_DB.includes(lenh) && !laDbDo(TEN_DB(URL_))) {
  console.error(`ĐỎ: DATABASE_URL phải trỏ DB thử oneinvest_gt6_* hay oneinvest_suite_* (đang: ${TEN_DB(URL_) || "vắng"})`); process.exit(2);
}

// ---------- bộ đọc dùng chung: bài của tin theo đúng bộ đọc chữ của transform (không qua bước gom) ----------
async function docBo() {
  const T = await nap("pipeline/transform-zalo.mjs");
  const M = await nap("pipeline/lib/gom-tin-ma.mjs");
  const PK = await nap("pipeline/lib/gom-tin-phan-khu.mjs");
  return { T, M, PK };
}
/** Tin S03 sống kèm bài (chữ, ngày, người gửi) — một câu SQL, bài lấy bản mới nhất mỗi post_id như loadStgPosts. */
async function tinVaBai(c) {
  const tin = (await c.query(`SELECT offer_id, kind, post_ids, price_vnd, area_m2, previous_list_price, original_list_price
                                FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL`)).rows;
  const ids = [...new Set(tin.flatMap((t) => t.post_ids ?? []))];
  const bai = new Map((await c.query(
    `SELECT DISTINCT ON (post_id) post_id, text, posted_at, sender_id FROM stg_zalo_posts WHERE post_id = ANY($1::text[])
      ORDER BY post_id, captured_at DESC`, [ids])).rows.map((b) => [b.post_id, b]));
  return { tin, bai };
}
// Thứ tự bài trong chuỗi: posted_at (vắng xếp cuối) rồi post_id — viết lại ở đây, không dùng sapBai của lib.
const sapNgay = (x, y) => (x.at ?? Infinity) - (y.at ?? Infinity) || String(x.id).localeCompare(String(y.id));

// ---------- quản lý DB thử (khuôn gt5-db.mjs) ----------
const QUAN_TRI = URL_.replace(/\/[^/?]+(\?|$)/, "/postgres$1") || "postgres://oneinvest:oneinvest@localhost:5433/postgres";
const SO = process.env.GT6_SO_DB ?? join(homedir(), ".local/share/onehub/gt6-db-thu");
const CHU = process.env.GT6_CHU_PID ?? String(process.ppid);
const soGhi = (t) => { mkdirSync(SO, { recursive: true }); writeFileSync(join(SO, t), `${CHU}\n`); };
const soGach = (t) => rmSync(join(SO, t), { force: true });
const conSong = (pid) => { try { process.kill(Number(pid), 0); return true; } catch (e) { return e.code === "EPERM"; } };
const gb = (n) => `${(Number(n) / 2 ** 30).toFixed(1)}G`;
const ngu = (ms) => new Promise((r) => setTimeout(r, ms));
async function duCho(nguon, boStaging = false) {
  const tong = await ket(async (c) => (await c.query("SELECT pg_database_size($1)::bigint AS n", [nguon])).rows[0]?.n, QUAN_TRI);
  let bo = 0;
  if (boStaging && tong != null) {
    bo = await ket(async (c) => Number((await c.query(
      "SELECT COALESCE(sum(pg_total_relation_size(to_regclass(t))), 0)::bigint AS n FROM unnest($1::text[]) t WHERE to_regclass(t) IS NOT NULL",
      [["stg_calendar", "stg_abnb_nights"]])).rows[0].n), QUAN_TRI.replace(/\/postgres(\?|$)/, `/${nguon}$1`));
  }
  const co = tong == null ? null : Number(tong) - bo;
  let trong = NaN;
  try {
    trong = Number(execFileSync("docker", ["exec", process.env.GT6_CONTAINER ?? "one-invest-db", "df", "-B1", "--output=avail", "/var/lib/postgresql"],
      { encoding: "utf8" }).trim().split("\n").pop());
  } catch { /* đo không được → dừng dưới đây */ }
  if (!Number.isFinite(trong) || co == null) { console.error(`ĐỎ: không đo được chỗ trống ổ DB hay cỡ ${nguon} — dừng, không chép`); process.exit(2); }
  const can = 2 * co + 2 * 2 ** 30;
  if (trong < can) { console.error(`ĐỎ: ổ DB còn ${gb(trong)} · bản chép ${gb(co)} · cần ${gb(can)} — dừng, không chép`); process.exit(2); }
  console.log(`chỗ trống: ổ DB còn ${gb(trong)} · bản chép ${gb(co)} · cần ${gb(can)}`);
}
async function xoaDb(ten, choGiay) {
  const han = Date.now() + choGiay * 1000;
  for (;;) {
    try { await ket(async (c) => c.query(`DROP DATABASE IF EXISTS ${ten} WITH (FORCE)`), QUAN_TRI); soGach(ten); return true; }
    catch (e) {
      if (Date.now() >= han) { console.error(`ĐỎ: chưa xoá được DB thử ${ten} (${e.message}) — còn trong sổ ${SO}, lượt probe kế tự dọn`); return false; }
      await ngu(15_000);
    }
  }
}

// =====================================================================================================================
if (lenh === "ap") {
  await ket((c) => c.query(readFileSync(a[0], "utf8")));
  console.log(`áp ${a[0].split("/").pop()} trên ${TEN_DB(URL_)}`);
} else if (lenh === "cong-tac") {
  const action = ACTION[a[0]]; const bat = a[1] === "bat";
  if (!action || !["bat", "tat"].includes(a[1])) { console.error("cong-tac gom|doi-gia bat|tat <lý do>"); process.exit(2); }
  const id = await ket(async (c) => (await c.query(
    `INSERT INTO ops_audit (actor, action, env, detail) VALUES ('gt6-probe', $1, 'local', $2::jsonb) RETURNING id`,
    [action, JSON.stringify({ bat, ly_do: a[2] ?? "probe" })])).rows[0].id);
  console.log(`công tắc ${action}: dòng ${id} bat=${bat}`);
} else if (lenh === "dem-cong-tac") {
  const n = await ket(async (c) => Number((await c.query("SELECT count(*) AS n FROM ops_audit WHERE action = $1", [ACTION[a[0]]])).rows[0].n));
  console.log(n);
} else if (lenh === "chup") {
  const [tin, ls, banGhi] = await ket(async (c) => [
    (await c.query(`SELECT offer_id, post_ids, price_vnd FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL`)).rows,
    (await c.query(`SELECT h.resource_record_key AS k, count(*) FILTER (WHERE h.originating_system_history_key IS NOT NULL) AS co,
                           count(*) FILTER (WHERE h.originating_system_history_key IS NULL) AS khong
                      FROM history_transactional h JOIN sale_offer_records r ON r.offer_id = h.resource_record_key AND r.source = 'S03'
                     WHERE h.field_name = 'ListPrice' AND h.change_type = 'price_change' GROUP BY 1`)).rows,
    (await c.query(`SELECT offer_id, originating_system_key, retired_at, post_ids FROM sale_offer_records WHERE source = 'S03'`)).rows,
  ]);
  const dl = new Map(ls.map((r) => [r.k, [Number(r.co), Number(r.khong)]]));
  const o = Object.fromEntries(tin.map((t) => [t.offer_id, [[...t.post_ids].sort(), t.price_vnd == null ? null : String(t.price_vnd), ...(dl.get(t.offer_id) ?? [0, 0])]]));
  writeFileSync(a[0], JSON.stringify(o));
  // Khuôn bản ghi của GT5 (gt5-db.mjs chup): offer_id → [khoá gốc, nghỉ 0|1, post_ids] — `treo` dùng lại hàm thuần của GT5.
  writeFileSync(`${a[0]}.ban-ghi.json`, JSON.stringify(Object.fromEntries(banGhi.map((x) =>
    [x.offer_id, [x.originating_system_key, x.retired_at == null ? 0 : 1, (x.post_ids ?? []).map(String)]]))));
  writeFileSync(`${a[0]}.song.json`, JSON.stringify(Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v[0]]))));
  const tong = Object.values(o).reduce((s, v) => [s[0] + v[2], s[1] + v[3]], [0, 0]);
  console.log(`chụp ${tin.length} tin · ${tin.reduce((s, t) => s + t.post_ids.length, 0)} bài · lịch sử giá có khoá bài ${tong[0]} · không khoá ${tong[1]} · băm ${bam(o)}`);
} else if (lenh === "so-sanh") {
  const [A, B] = [docJson(a[0]), docJson(a[1])];
  const lech = [...new Set([...Object.keys(A), ...Object.keys(B)])].filter((k) => JSON.stringify(A[k] ?? null) !== JSON.stringify(B[k] ?? null));
  console.log(`so sánh: ${Object.keys(A).length} tin → ${Object.keys(B).length} tin · offer_id lệch (bài, giá, lịch sử) ${lech.length}`);
  if (a[2] === "bang" && lech.length) { console.log(`ĐỎ: khác đường chuẩn, offer_id lệch: ${lech.slice(0, 5).join(", ")}`); process.exit(1); }
  if (a[2] === "khac" && !lech.length) { console.log("ĐỎ: giống hệt đường chuẩn (đối chứng dương hỏng)"); process.exit(1); }
  if (a[2] === "thanh-phan") {
    // Tập thành phần tin (bộ bài của từng tin), bỏ qua offer_id, giá, lịch sử — «tắt lại thì về khoá GT5» của AC-7.
    const tp = (o) => new Set(Object.values(o).map((v) => v[0].join(",")));
    const [ta, tb] = [tp(A), tp(B)];
    const n = [...ta].filter((x) => !tb.has(x)).length + [...tb].filter((x) => !ta.has(x)).length;
    if (n) { console.log(`ĐỎ: tập thành phần tin khác: ${n} thành phần lệch`); process.exit(1); }
    console.log("đạt: tập thành phần tin giống hệt"); process.exit(0);
  }
  console.log(a[2] === "bang" ? "đạt: giống hệt đường chuẩn" : "đạt: khác đường chuẩn (đối chứng dương)");
} else if (lenh === "kiem-gop") {
  // AC-8, số tin giảm khớp số tin đã gộp: ảnh chụp lúc GT6 tắt (tệp .song.json của `chup`) so với tin đang sống sau lượt bật. Mỗi tin cũ
  // phải nằm TRỌN trong đúng một tin mới, mỗi tin mới là hợp đúng các tin cũ của nó; số tin giảm = Σ(số tin cũ − 1) trên các tin gộp, > 0.
  // --pha: chuyển một bài của tin đã gộp sang tin cũ khác trong ảnh chụp (bộ nhớ) → phải thoát 1 ghim offer_id.
  const cu = docJson(`${a[0]}.song.json`); const pha = a.includes("--pha");
  const { song, ngay } = await ket(async (c) => ({
    song: (await c.query(`SELECT offer_id, post_ids FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL`)).rows,
    ngay: (await c.query("SELECT max(captured_at) AS t FROM stg_zalo_posts")).rows[0].t,
  }));
  const moi = new Map(song.map((t) => [t.offer_id, new Set((t.post_ids ?? []).map(String))]));
  const cua = new Map(); for (const [k, ds] of moi) for (const p of ds) cua.set(p, [...(cua.get(p) ?? []), k]);
  const chua = (ds) => (cua.get(ds[0]) ?? []).filter((k) => ds.every((p) => moi.get(k).has(p)));
  let phaId = null;
  if (pha) {
    const dem = new Map(); for (const ds of Object.values(cu)) for (const k of chua(ds).slice(0, 1)) dem.set(k, (dem.get(k) ?? 0) + 1);
    const nguon = Object.keys(cu).sort().find((k) => cu[k].length >= 2 && dem.get(chua(cu[k])[0]) >= 2);
    phaId = Object.keys(cu).sort().find((k) => k !== nguon && chua(cu[k])[0] !== chua(cu[nguon] ?? [])[0]);
    if (!nguon || !phaId) { console.log("ĐỎ: không có tin gộp để phá"); process.exit(1); }
    cu[phaId] = [...cu[phaId], cu[nguon][0]]; cu[nguon] = cu[nguon].slice(1);
  }
  const tach = [], nhieu = [], cuCua = new Map();
  for (const [k, ds] of Object.entries(cu)) {
    const n = chua(ds);
    if (!n.length) { tach.push(k); continue; }
    if (n.length > 1) nhieu.push(k);
    const d = n.includes(k) ? k : n[0]; cuCua.set(d, [...(cuCua.get(d) ?? []), k]);
  }
  const lechHop = [...moi].filter(([k, ds]) => { const h = new Set((cuCua.get(k) ?? []).flatMap((x) => cu[x])); return h.size !== ds.size || [...ds].some((p) => !h.has(p)); }).map(([k]) => k);
  const gop = [...cuCua.values()].filter((x) => x.length >= 2);
  const daGop = gop.reduce((t, x) => t + x.length - 1, 0), giam = Object.keys(cu).length - moi.size;
  console.log(`gộp khớp: bài mới nhất của bản chép ${new Date(ngay).toISOString()} · tin ${Object.keys(cu).length} → ${moi.size} (giảm ${giam}) · ${gop.length} tin gộp ` +
    `từ ${daGop + gop.length} tin cũ (bớt ${daGop}) · tin cũ bị tách ${tach.length} · tin mới lệch hợp ${lechHop.length} · tin cũ khớp nhiều tin ${nhieu.length}`);
  const loi = [];
  if (tach.length) loi.push(`tin cũ không nằm trọn trong một tin mới, offer_id: ${[...tach].sort((x, y) => (y === phaId) - (x === phaId)).slice(0, 5).join(", ")}`);
  if (lechHop.length) loi.push(`tin mới không bằng hợp các tin cũ của nó, offer_id: ${lechHop.slice(0, 5).join(", ")}`);
  if (nhieu.length) loi.push(`tin cũ nằm trong nhiều tin mới, offer_id: ${nhieu.slice(0, 5).join(", ")}`);
  if (giam !== daGop || giam <= 0) loi.push(`số tin giảm ${giam} khác số tin đã gộp ${daGop}, hoặc không giảm`);
  for (const l of loi) console.log(`ĐỎ: ${l}`);
  if (pha) console.log(`phá: chuyển một bài sang ${phaId}`);
  process.exit(loi.length ? 1 : 0);
} else if (lenh === "treo" || lenh === "treo-do") {
  const { xetNoi, xetThuaKe } = await nap("_acceptance/doi-gia-cung-can/probes/duong-noi-luat.mjs");
  const chuoi = a[0] === "--chuoi"; const tep = chuoi ? a[1] : a[0];
  const truoc = docJson(`${tep}.song.json`);
  const doc = async (c) => {
    const ban = (await c.query(`SELECT offer_id, retired_at, superseded_by FROM sale_offer_records WHERE source = 'S03'`)).rows;
    const song = new Map((await c.query(`SELECT offer_id, post_ids FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL`)).rows
      .map((t) => [t.offer_id, (t.post_ids ?? []).map(String)]));
    return { ban, song };
  };
  if (lenh === "treo") {
    const { ban, song } = await ket(doc);
    const { nghi, treo, saiDich, roiKho } = xetNoi(truoc, ban, song, chuoi);
    const giu = Object.keys(truoc).filter((k) => song.has(k)).length;
    console.log(`đường nối: ${Object.keys(truoc).length} offer_id cũ · giữ ${giu} · nghỉ có nối ${nghi - roiKho.length - treo.length - saiDich.length} · ` +
      `rời kho ${roiKho.length} · mất nối ${treo.length} · nối sai đích ${saiDich.length}${chuoi ? " · theo chuỗi" : ""}`);
    let thuaKe = [];
    if (!chuoi) { const r = xetThuaKe(docJson(`${tep}.ban-ghi.json`), song); thuaKe = r.viPham; console.log(`thừa kế đa số: ${thuaKe.length} vi phạm`); }
    if (treo.length) console.log(`ĐỎ: offer_id cũ mất nối: ${treo.slice(0, 5).join(", ")}`);
    if (saiDich.length) console.log(`ĐỎ: superseded_by nối sai đích: ${saiDich.slice(0, 5).join(", ")}`);
    if (thuaKe.length) console.log(`ĐỎ: tin sống không thừa kế khoá đa số: ${thuaKe.slice(0, 5).join(", ")}`);
    if (treo.length || saiDich.length || thuaKe.length) process.exit(1);
    console.log("đạt: mọi offer_id cũ còn sống, rời kho, hoặc nghỉ với superseded_by trỏ tin sống");
  } else {
    const kq = await giaoDichLui(async (c) => {
      const id = (await c.query(`SELECT offer_id FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NOT NULL AND superseded_by IS NOT NULL
                                   AND offer_id = ANY($1::text[]) ORDER BY offer_id LIMIT 1`, [Object.keys(truoc)])).rows[0]?.offer_id;
      if (!id) return null;
      await c.query("UPDATE sale_offer_records SET superseded_by = NULL WHERE offer_id = $1", [id]);
      const { ban, song } = await doc(c);
      return { id, treo: xetNoi(truoc, ban, song, false).treo };
    });
    if (!kq) { console.log("ĐỎ: không có tin nghỉ có superseded_by để phá — chiều đỏ không đo được"); process.exit(1); }
    if (!kq.treo.some((x) => x.startsWith(kq.id))) { console.log(`ĐỎ: thước mù — xoá superseded_by của ${kq.id} mà vẫn xanh`); process.exit(1); }
    console.log(`đạt: chiều đỏ «xoá superseded_by» ghim ${kq.id} (giao dịch đã lùi)`);
  }
} else if (lenh === "bai-mau") {
  const { T, M } = await docBo();
  // Bài đi đúng đường transform bước 2–3; trả pr khi bài tới bước gom với giá đồng, không thì null.
  const doc = (text) => {
    const { chu, pr } = T.docBaiS03(text);
    if (T.nhanBaiS03(chu)) return null;
    T.suyLoaiBaiS03(pr, chu, {});
    if (pr.kind !== "sale" || pr.priceVnd == null || T.lyDoGiaPhiLy(pr)) return null;
    return pr;
  };
  const maCua = (text, pr) => [...new Set([...M.maMoi(T.gatSo(text)), ...(pr.unit ? [String(pr.unit).toUpperCase()] : [])])].sort();
  const GIA = /(\d+(?:[.,]\d+)?)\s*(tỷ|tỉ|ty)\b/iu;
  const mau = await ket(async (c) => {
    const ung = (await c.query(
      `SELECT r.offer_id, p.post_id, p.text, p.posted_at FROM sale_offer_records r
         JOIN LATERAL (SELECT DISTINCT ON (post_id) post_id, text, posted_at FROM stg_zalo_posts s WHERE s.post_id = r.post_ids[1]
                        ORDER BY post_id, captured_at DESC) p ON true
        WHERE r.source = 'S03' AND r.retired_at IS NULL AND r.kind = 'sale' AND cardinality(r.post_ids) = 1 AND r.price_vnd IS NOT NULL
          AND p.posted_at IS NOT NULL ORDER BY r.offer_id LIMIT 3000`)).rows;
    for (const u of ung) {
      const pA = doc(u.text ?? "");
      if (!pA) continue;
      const ma = maCua(u.text, pA);
      if (!ma.some((m) => M.MA_DAY_DU.has(M.lopMa(m)))) continue;
      const m = GIA.exec(u.text);
      if (!m) continue;
      const so = Number(m[1].replace(",", "."));
      if (!(so > 0.5)) continue;
      const moi = String(Math.round((so - 0.1) * 10) / 10).replace(".", ",");
      const textB = u.text.slice(0, m.index) + m[0].replace(m[1], moi) + u.text.slice(m.index + m[0].length);
      const pB = doc(textB);
      if (!pB || pB.priceVnd === pA.priceVnd || maCua(textB, pB).join() !== ma.join()) continue;
      if (["areaM2", "bedrooms", "floor"].some((k) => (pA[k] ?? null) !== (pB[k] ?? null))) continue;
      return { src: u.post_id, textA: u.text, textB, giaA: pA.priceVnd, giaB: pB.priceVnd, ung: ung.length };
    }
    return null;
  });
  if (!mau) { console.log("ĐỎ: không tìm được bài S03 thật có mã căn đầy đủ và giá đổi được — E5 không dựng được tin"); process.exit(1); }
  writeFileSync(a[0], JSON.stringify({ ...mau, sender: `gt6-probe-${process.pid}`, goc: Date.UTC(2099, 0, 1), cay: [] }));
  console.log(`bài mẫu: chọn trong ${mau.ung} tin một bài · giá A ${mau.giaA} · giá B ${mau.giaB}`);
} else if (lenh === "cay-bai") {
  const ra = docJson(a[0]); const loai = a[1]; const gio = Number(a[2]);
  if (!["A", "B"].includes(loai) || !Number.isFinite(gio)) { console.error("cay-bai <ra.json> A|B <giờ>"); process.exit(2); }
  const id = `${ra.src}_gt6_${ra.cay.length + 1}`;
  const at = new Date(ra.goc + gio * 3_600_000).toISOString();
  await ket(async (c) => {
    // INSERT … SELECT từ bản mới nhất của bài gốc, đè sáu cột; cột có mặc định nextval (khoá tự tăng) để DB tự cấp.
    const cot = (await c.query(`SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'stg_zalo_posts'
                                  AND coalesce(column_default, '') NOT LIKE 'nextval%' ORDER BY ordinal_position`)).rows.map((r) => r.column_name);
    const de = { post_id: "$2", posted_at: "$3::timestamptz", captured_at: "now()", sender_id: "$4", text: "$5", sender_name: "NULL", author_hash: "NULL" };
    await c.query(`INSERT INTO stg_zalo_posts (${cot.map((k) => `"${k}"`).join(", ")})
                   SELECT ${cot.map((k) => de[k] ?? `"${k}"`).join(", ")} FROM stg_zalo_posts WHERE post_id = $1 ORDER BY captured_at DESC LIMIT 1`,
      [ra.src, id, at, ra.sender, loai === "A" ? ra.textA : ra.textB]);
  });
  ra.cay.push({ id, at, loai });
  writeFileSync(a[0], JSON.stringify(ra));
  console.log(`cấy bản nhân ${ra.cay.length} (giá ${loai})`);
} else if (lenh === "dem-ls") {
  const ra = docJson(a[0]); const ids = ra.cay.map((x) => x.id);
  const mong = a[1] === "--mong" ? Number(a[2]) : null; const dao = a.includes("--dao-gia"); // chiều đỏ: đảo giá trước/sau của dòng đọc ra
  const kq = await ket(async (c) => {
    const tin = (await c.query(`SELECT offer_id, price_vnd, original_list_price, previous_list_price, price_change_timestamp, post_ids
                                  FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL AND post_ids && $1::text[]`, [ids])).rows;
    const khoa = (await c.query(`SELECT offer_id FROM sale_offer_records WHERE source = 'S03' AND post_ids && $1::text[]`, [ids])).rows.map((r) => r.offer_id);
    const ls = (await c.query(`SELECT resource_record_key, previous_value, new_value, modification_timestamp, originating_system_history_key AS k
                                 FROM history_transactional WHERE field_name = 'ListPrice' AND change_type = 'price_change'
                                  AND resource_record_key = ANY($1::text[]) ORDER BY id`, [khoa])).rows;
    return { tin, ls };
  });
  const { tin, ls } = kq;
  if (dao) for (const l of ls) [l.previous_value, l.new_value] = [l.new_value, l.previous_value];
  const giaCua = (x) => (x.loai === "A" ? ra.giaA : ra.giaB);
  console.log(`tin chứa bản nhân: ${tin.length} · bài trong tin ${tin[0]?.post_ids.filter((p) => ids.includes(p)).length ?? 0}/${ids.length} · ` +
    `giá ${tin[0]?.price_vnd ?? "—"} · dòng price_change ${ls.length} (có khoá bài ${ls.filter((r) => r.k).length}, không khoá ${ls.filter((r) => !r.k).length})`);
  let loi = 0;
  const sai = (m) => { console.log(`ĐỎ: ${m}`); loi++; };
  if (tin.length !== 1) sai(`bản nhân phải nằm trong đúng một tin sống, thấy ${tin.length}`);
  const cuoi = ra.cay.at(-1);
  if (tin[0] && Number(tin[0].price_vnd) !== (cuoi.loai === "A" ? ra.giaA : ra.giaB)) sai(`giá tin ${tin[0].price_vnd} ≠ giá bài mới nhất`);
  if (mong != null) {
    if (ls.length !== mong) sai(`số dòng price_change của tin = ${ls.length}, mong ${mong}`);
    // Mỗi lần giá đổi trong chuỗi bản nhân là một dòng mang post_id và posted_at của bài mang giá mới.
    const doi = ra.cay.filter((x, i) => i > 0 && x.loai !== ra.cay[i - 1].loai);
    for (const x of doi) {
      const r = ls.find((l) => l.k === x.id);
      if (!r) sai(`thiếu dòng lịch sử có khoá bài cho lần đổi giá ở bản nhân ${ra.cay.indexOf(x) + 1}`);
      else if (new Date(r.modification_timestamp).toISOString() !== x.at) sai(`dòng của bản nhân ${ra.cay.indexOf(x) + 1} sai posted_at`);
      const truoc = ra.cay[ra.cay.indexOf(x) - 1];
      if (r && (Number(r.previous_value) !== giaCua(truoc) || Number(r.new_value) !== giaCua(x)))
        sai(`dòng của bản nhân ${ra.cay.indexOf(x) + 1} ghi giá ${r.previous_value} → ${r.new_value}, mong ${giaCua(truoc)} → ${giaCua(x)}`);
    }
  }
  process.exit(loi ? 1 : 0);
} else if (lenh === "s06-trigger") {
  const kq = await giaoDichLui(async (c) => {
    const s06 = (await c.query(`SELECT offer_id FROM sale_offer_records WHERE source = 'S06' AND price_vnd IS NOT NULL ORDER BY offer_id LIMIT 1`)).rows[0];
    if (!s06) return null;
    const dem = async () => Number((await c.query(`SELECT count(*) AS n FROM history_transactional WHERE resource_record_key = $1
                                                    AND field_name = 'ListPrice' AND change_type = 'price_change'`, [s06.offer_id])).rows[0].n);
    const n0 = await dem();
    await c.query("UPDATE sale_offer_records SET price_vnd = price_vnd + 1000000 WHERE offer_id = $1", [s06.offer_id]);
    const n1 = await dem();
    await c.query("SELECT set_config('onehub.gia_tu_bai', 'bat', true)");
    await c.query("UPDATE sale_offer_records SET price_vnd = price_vnd + 1000000 WHERE offer_id = $1", [s06.offer_id]);
    return { id: s06.offer_id, khong: n1 - n0, bat: (await dem()) - n1 };
  });
  if (!kq) { console.log("ĐỎ: bản chép không có tin S06 có giá"); process.exit(1); }
  console.log(`tin S06 ${kq.id}: đổi giá không biến phiên +${kq.khong} dòng · có biến bat +${kq.bat} dòng (giao dịch đã lùi)`);
  if (kq.khong !== 1 || kq.bat !== 0) { console.log("ĐỎ: trigger 059 sau 176 phải ghi đúng 1 dòng khi không biến phiên, 0 khi có biến bat"); process.exit(1); }
} else if (lenh === "dem-cap") {
  const kiem = a.includes("--kiem");
  const { T, M, PK } = await docBo();
  const { capTrongNhom } = await nap("_acceptance/doi-gia-cung-can/probes/cap-con-sot.mjs");
  const kq = await ket(async (c) => {
    const tuDien = await PK.docTuDienPhanKhu(c);
    const { tin, bai } = await tinVaBai(c);
    const nhom = new Map(); let dtRong = 0, tuHaiBai = 0;
    for (const t of tin) {
      const ds = (t.post_ids ?? []).map((id) => bai.get(id)).filter(Boolean).map((b) => ({ id: b.post_id, at: b.posted_at ? new Date(b.posted_at).getTime() : null, b, pr: T.docBaiS03(b.text ?? "").pr }))
        .sort(sapNgay);
      if (!ds.length) continue;
      if (ds.length >= 2) {
        tuHaiBai++;
        if (t.area_m2 == null && ds.some((x) => x.pr.areaM2 != null)) dtRong++;
      }
      const s = ds[0].b.sender_id == null ? "" : String(ds[0].b.sender_id).trim();
      if (!s) continue;
      const ma = [...new Set(ds.flatMap((x) => [...M.maMoi(T.gatSo(x.b.text ?? "")), ...(x.pr.unit ? [String(x.pr.unit).toUpperCase()] : [])]))].sort();
      const lop = new Set(ma.map(M.lopMa));
      const motVal = (f) => [...new Set(ds.map(f).filter((v) => v != null))];
      const pn = motVal((x) => x.pr.bedrooms ?? null), dt = motVal((x) => x.pr.areaM2 ?? null), tang = motVal((x) => x.pr.floor ?? null);
      const pk = motVal((x) => { const p = PK.tapPhanKhu(x.b.text ?? "", tuDien); return p.length ? p.join(",") : null; });
      const du = [...lop].some((l) => M.MA_DAY_DU.has(l));
      const moiBai = ds.every((x) => x.pr.floor != null);
      const theoTang = !du && (lop.has("toa-truc") || (lop.has("toa-hoac-can") && moiBai)) && tang.length === 1;
      if (!du && !theoTang) continue;
      const k = [s, t.kind ?? "?", ma.join(","), ...(theoTang ? [tang[0]] : [])].join("|");
      nhom.set(k, [...(nhom.get(k) ?? []), { gia: t.price_vnd == null ? null : String(t.price_vnd), pn, dt, pk }]);
    }
    const dem = { cap_tu_hai_tin: 0, gop_duoc: 0, gop_du_truong: 0, gop_thieu_phan_khu: 0, gop_thieu_pn_dt: 0, con_lai: 0, nhom_con_sot: 0 };
    const lyDo = {};
    for (const ds of nhom.values()) {
      if (ds.length < 2) continue;
      dem.cap_tu_hai_tin++;
      const r = capTrongNhom(ds);
      for (const [l, n] of Object.entries(r.lyDo)) { lyDo[l] = (lyDo[l] ?? 0) + n; dem.con_lai += n; }
      if (r.chiKhacGia.length) dem.nhom_con_sot++;
      for (const cap of r.chiKhacGia) {
        dem.gop_duoc++;
        if (cap.every((x) => x.pn.length && x.dt.length && x.pk.length)) dem.gop_du_truong++;
        else if (cap.every((x) => x.pn.length && x.dt.length)) dem.gop_thieu_phan_khu++;
        else dem.gop_thieu_pn_dt++;
      }
    }
    const ngay = new Date((await c.query("SELECT max(captured_at) AS t FROM stg_zalo_posts")).rows[0].t).toISOString();
    return { tin: tin.length, tuHaiBai, dtRong, dem, lyDo, ngay };
  });
  console.log(`tin S03 đang sống: ${kq.tin} · tin từ hai bài trở lên ${kq.tuHaiBai} · tin gộp diện tích trống mà có bài ghi diện tích: ${kq.dtRong}`);
  console.log(`nhóm (người, loại, mã nhận ra căn) có ≥ 2 tin: ${kq.dem.cap_tu_hai_tin} · cặp tin chỉ khác giá (Hỏi-5 cho gộp) ${kq.dem.gop_duoc} ở ${kq.dem.nhom_con_sot} nhóm ` +
    `[đủ trường ${kq.dem.gop_du_truong} · thiếu phân khu ${kq.dem.gop_thieu_phan_khu} · thiếu số phòng hay diện tích ${kq.dem.gop_thieu_pn_dt}] · ` +
    `cặp tin tách vì lý do ${kq.dem.con_lai} ${JSON.stringify(kq.lyDo)}`);
  if (kiem) {
    if (kq.dem.gop_duoc) { console.log(`ĐỎ: còn ${kq.dem.gop_duoc} cặp chỉ khác giá sau lượt GT6 (mong 0)`); process.exit(1); }
    if (kq.dtRong) { console.log(`ĐỎ: ${kq.dtRong} tin gộp diện tích trống dù có bài ghi diện tích (mong 0)`); process.exit(1); }
    console.log("đạt: 0 cặp chỉ khác giá · 0 tin gộp mất diện tích");
  } else if (!kq.dem.gop_duoc) {
    console.log("ĐỎ: số nền cặp chỉ khác giá bằng 0 — không có gì để GT6 gộp, phép đo không có ô dương"); process.exit(1);
  } else console.log(`đạt: số nền ${kq.dem.gop_duoc} lớn hơn 0 · bản chép có bài mới nhất ${kq.ngay}`);
} else if (lenh === "kiem-lich-su") {
  const tu = a.includes("--tu") ? a[a.indexOf("--tu") + 1] : null;
  const pha = a.includes("--pha") ? a[a.indexOf("--pha") + 1] : null;
  const { T } = await docBo();
  // `phaTin`: offer_id của tin bị phá (chiều đỏ) — chọn trong các tin có đổi giá mà đếm khớp ở lượt đếm đầu, để phép phá rơi vào ô được đếm.
  const chay = async (c, phaTin = null, b5Them = null) => {
    let phaId = b5Them;
    if (phaTin) {
      const r = (await c.query(`SELECT id FROM history_transactional WHERE resource_record_key = $1 AND field_name = 'ListPrice'
                                   AND change_type = 'price_change' AND originating_system_history_key IS NOT NULL ORDER BY id LIMIT 1`, [phaTin])).rows[0];
      phaId = phaTin;
      if (pha === "xoa") await c.query("DELETE FROM history_transactional WHERE id = $1", [r.id]);
      else await c.query(`INSERT INTO history_transactional (resource_record_key, field_name, previous_value, new_value, change_type, modification_timestamp,
                            originating_system_history_key) SELECT resource_record_key, field_name, previous_value, new_value, change_type, modification_timestamp,
                            originating_system_history_key || '#trung' FROM history_transactional WHERE id = $1`, [r.id]);
    }
    const { tin, bai } = await tinVaBai(c);
    const ls = new Map((await c.query(
      `SELECT h.resource_record_key AS k, count(*) AS n FROM history_transactional h
         JOIN sale_offer_records r ON r.offer_id = h.resource_record_key AND r.source = 'S03' AND r.retired_at IS NULL
        WHERE h.field_name = 'ListPrice' AND h.change_type = 'price_change' AND h.originating_system_history_key IS NOT NULL GROUP BY 1`)).rows
      .map((r) => [r.k, Number(r.n)]));
    let coDoi = 0, ngoai = 0; const lech = [], lechGia = [], lechTruoc = [], khop = [];
    for (const t of tin) {
      const ds = (t.post_ids ?? []).map((id) => bai.get(id)).filter(Boolean)
        .map((b) => ({ id: b.post_id, at: b.posted_at ? new Date(b.posted_at).getTime() : null, pr: T.docBaiS03(b.text ?? "").pr })).sort(sapNgay);
      // Bài không đọc được giá lẫn giá/m² từ chữ (bài ảnh GT9 đọc qua nhãn): tin ngoài phép đếm độc lập, in số.
      if (ds.some((x) => x.pr.priceVnd == null && x.pr.pricePerm2Vnd == null)) { ngoai++; continue; }
      let truoc = null, n = 0;
      for (const x of ds) { if (x.pr.priceVnd == null || x.at == null) continue; if (truoc != null && x.pr.priceVnd !== truoc) n++; truoc = x.pr.priceVnd; }
      if (n) coDoi++;
      if ((ls.get(t.offer_id) ?? 0) !== n) lech.push(t.offer_id);
      else if (n) khop.push(t.offer_id);
      const coNgay = ds.filter((x) => x.pr.priceVnd != null && x.at != null);
      const moiNhat = (coNgay.length ? coNgay : ds.filter((x) => x.pr.priceVnd != null)).at(-1)?.pr.priceVnd ?? null;
      if (moiNhat != null && Number(t.price_vnd) !== moiNhat) lechGia.push(t.offer_id);
      if ((t.previous_list_price != null) !== (n > 0)) lechTruoc.push(t.offer_id);
    }
    const cot = Number((await c.query(`SELECT count(*) AS n FROM information_schema.columns WHERE table_name = 'sale_offers'
                                        AND column_name IN ('original_list_price', 'previous_list_price', 'price_change_timestamp')`)).rows[0].n);
    const khongKhoa = tu ? Number((await c.query(
      `SELECT count(*) AS n FROM history_transactional h JOIN sale_offer_records r ON r.offer_id = h.resource_record_key AND r.source = 'S03'
        WHERE h.field_name = 'ListPrice' AND h.change_type = 'price_change' AND h.originating_system_history_key IS NULL AND h.modification_timestamp >= $1`,
      [tu])).rows[0].n) : null;
    // Bậc căn (087 unit_data_level): B5 khi có ≥ 2 dòng giá (new_listing, price_change) hoặc ≥ 2 tin. Căn B5 chỉ một tin thì B5 đến từ
    // lịch sử giá: xét mọi căn như vậy của tin S03 (và căn bị phá ở chiều đỏ «b5»), các dòng giá phải mang hai mốc giá khác nhau thật.
    const b5 = (await c.query(
      `SELECT u.unit_key AS property_id,
              (SELECT count(DISTINCT v) FROM history_transactional h
                 CROSS JOIN LATERAL unnest(ARRAY[h.new_value, CASE WHEN h.change_type = 'price_change' THEN h.previous_value END]) v
                WHERE h.resource_record_key = ANY(u.offer_ids) AND h.change_type IN ('new_listing', 'price_change') AND v IS NOT NULL) AS moc
         FROM unit_data_level() u
        WHERE u.data_level = 'B5' AND cardinality(u.offer_ids) = 1 AND (u.source = 'S03' OR u.unit_key = $1)`, [b5Them])).rows;
    return { tin: tin.length, coDoi, ngoai, lech, lechGia, lechTruoc, cot, khongKhoa, b5, phaId, khop };
  };
  if (pha && !["xoa", "them", "b5"].includes(pha)) { console.error(`ĐỎ: --pha chỉ nhận xoa, them, b5 (${pha})`); process.exit(2); }
  const kq = !pha ? await ket(chay) : await giaoDichLui(async (c) => {
    if (pha === "b5") {
      // Đối chứng dương của phép B5: trên bản chép 21/12 chưa căn nào có bậc (offer_unit_key của 087 còn trả NULL tới hàng gắn căn), nên
      // phần kiểm ở dữ liệu thật xét 0 căn. Dựng một căn ngay trong giao dịch lùi: một tin S03 đang rao, còn tươi, đủ năm trường lõi, mọi
      // mốc giá đã ghi đều bằng giá hiện hành → nối vào một căn danh bạ đang hiệu lực, đánh dấu năm trường là đo được, thêm hai dòng
      // price_change cùng mốc giá → căn lên B5 mà chỉ có một mốc giá; phép kiểm phải đỏ và ghim mã căn.
      const r = (await c.query(`SELECT o.offer_id AS oid, o.price_vnd::text AS gia,
                                       (SELECT unit_key FROM units WHERE status = 'active' ORDER BY unit_key LIMIT 1) AS unit_key
                                  FROM sale_offers o
                                 WHERE o.source = 'S03' AND o.offer_status = 'active' AND o.last_seen >= now() - freshness_window()
                                   AND offer_core_complete(o.kind, o.property_type, o.price_vnd, o.area_m2, o.area_id)
                                   AND NOT EXISTS (SELECT 1 FROM history_transactional h WHERE h.resource_record_key = o.offer_id
                                                      AND h.change_type IN ('new_listing', 'price_change')
                                                      AND (h.new_value <> o.price_vnd::text OR h.previous_value <> o.price_vnd::text))
                                 ORDER BY o.offer_id LIMIT 1`)).rows[0];
      if (!r?.unit_key) return { phaLoi: `không dựng được đối chứng B5: ${r ? "danh bạ không có căn đang hiệu lực" : "không có tin S03 đang rao, một mốc giá"}` };
      const ham = (await c.query(`SELECT format('CREATE OR REPLACE FUNCTION offer_unit_key(p_offer_id text) RETURNS text LANGUAGE sql STABLE AS '
                                    || '$f$ SELECT CASE WHEN p_offer_id = %L THEN %L END $f$', $1::text, $2::text) AS q`, [r.oid, r.unit_key])).rows[0].q;
      await c.query(ham);
      await c.query(`UPDATE sale_offer_records SET field_provenance = coalesce(field_provenance, '{}'::jsonb) ||
                       (SELECT jsonb_object_agg(k, coalesce(field_provenance -> k, '{}'::jsonb) || '{"measured":true}'::jsonb)
                          FROM unnest(ARRAY['kind', 'property_type', 'price_vnd', 'area_m2', 'area_id']) AS k) WHERE offer_id = $1`, [r.oid]);
      for (let i = 0; i < 2; i++) await c.query(
        `INSERT INTO history_transactional (resource_record_key, field_name, previous_value, new_value, change_type, modification_timestamp)
         VALUES ($1, 'ListPrice', $2, $2, 'price_change', clock_timestamp())`, [r.oid, r.gia]);
      const sau = (await c.query("SELECT data_level FROM unit_data_level() WHERE unit_key = $1", [r.unit_key])).rows[0];
      if (sau?.data_level !== "B5") return { phaLoi: `căn ${r.unit_key} không lên B5 sau khi dựng (${sau?.data_level ?? "vắng"}) — đối chứng không dựng được` };
      return chay(c, null, r.unit_key);
    }
    const dau = await chay(c);
    return dau.khop.length ? chay(c, dau.khop[0]) : { phaLoi: "không có tin có đổi giá mà đếm khớp để phá" };
  });
  if (kq.phaLoi) { console.log(`ĐỎ: ${kq.phaLoi}`); process.exit(1); }
  const b5Sai = kq.b5.filter((r) => Number(r.moc) < 2).map((r) => r.property_id).sort((x, y) => (y === kq.phaId) - (x === kq.phaId));
  console.log(`tin S03 sống ${kq.tin} · có đổi giá ${kq.coDoi} · ngoài phép đếm (bài không có giá trong chữ) ${kq.ngoai} · lệch số dòng ${kq.lech.length} · ` +
    `lệch giá ${kq.lechGia.length} · lệch previous_list_price ${kq.lechTruoc.length} · view đủ cột ${kq.cot}/3 · dòng không khoá bài từ lượt bật ` +
    `${kq.khongKhoa ?? "—"} · căn B5 nhờ lịch sử ${kq.b5.length} (thiếu hai mốc ${b5Sai.length})${pha ? ` · phá «${pha}» ở ${kq.phaId} (đã lùi)` : ""}`);
  const loi = [];
  if (!kq.coDoi) loi.push("không tin nào có đổi giá — phép đếm không có ô dương");
  if (kq.lech.length) loi.push(`số dòng price_change khác số lần giá đổi, offer_id: ${kq.lech.slice(0, 5).join(", ")}`);
  if (kq.lechGia.length) loi.push(`price_vnd khác giá bài mới nhất, offer_id: ${kq.lechGia.slice(0, 5).join(", ")}`);
  if (kq.lechTruoc.length) loi.push(`previous_list_price lệch với có đổi giá, offer_id: ${kq.lechTruoc.slice(0, 5).join(", ")}`);
  if (kq.cot !== 3) loi.push(`view sale_offers thiếu cột tín hiệu (${kq.cot}/3)`);
  if (kq.khongKhoa) loi.push(`${kq.khongKhoa} dòng price_change không khoá bài ghi trong lượt bật`);
  if (b5Sai.length) loi.push(`căn B5 nhờ lịch sử mà không có hai mốc giá khác nhau: ${b5Sai.slice(0, 5).join(", ")}`);
  for (const l of loi) console.log(`ĐỎ: ${l}`);
  process.exit(loi.length ? 1 : 0);
} else if (lenh === "xoa") {
  const cho = a[0] === "--cho" ? Number(a[1]) : 0; const ten = a[0] === "--cho" ? a[2] : a[0];
  if (!laThu(ten ?? "") || !Number.isFinite(cho)) { console.error(`ĐỎ: chỉ nhận DB oneinvest_gt6_* (${ten})`); process.exit(2); }
  if (!(await xoaDb(ten, cho))) process.exit(1);
  console.log(`xoá ${ten}`);
} else if (lenh === "nhan") {
  for (const t of a.slice(0, 2)) if (!laThu(t ?? "")) { console.error(`ĐỎ: chỉ nhận DB oneinvest_gt6_* (${t})`); process.exit(2); }
  await duCho(a[0]);
  await ket(async (c) => { await c.query(`DROP DATABASE IF EXISTS ${a[1]} WITH (FORCE)`); await c.query(`CREATE DATABASE ${a[1]} TEMPLATE ${a[0]}`); }, QUAN_TRI);
  soGhi(a[1]);
  console.log(`nhân ${a[0]} → ${a[1]}`);
} else if (lenh === "du-cho") {
  const bs = a[0] === "--bo-staging"; const ng = bs ? a[1] : a[0];
  if (!/^oneinvest(_[a-z0-9_]+)?$/.test(ng ?? "")) { console.error(`ĐỎ: DB nguồn phải là oneinvest hay oneinvest_* (${ng})`); process.exit(2); }
  await duCho(ng, bs);
} else if (lenh === "ghi-so") {
  if (!laThu(a[0] ?? "")) { console.error(`ĐỎ: chỉ nhận DB oneinvest_gt6_* (${a[0]})`); process.exit(2); }
  soGhi(a[0]);
} else if (lenh === "quet") {
  let ten = []; try { ten = readdirSync(SO).filter(laThu); } catch { /* chưa có sổ */ }
  const mo = ten.filter((t) => !conSong(readFileSync(join(SO, t), "utf8").trim()));
  let xong = 0; for (const t of mo) if (await xoaDb(t, 0)) xong++;
  if (mo.length) console.log(`quét sổ DB thử: ${mo.length} DB của chủ đã thoát · xoá ${xong}`);
} else {
  console.error(`lệnh: ${[...LENH_DB, "nhan", "xoa", "du-cho", "ghi-so", "quet"].join(" | ")}`); process.exit(2);
}
