// nguon-kho.mjs — NK2 thước vận hành nguồn kho (_acceptance/thuoc-van-hanh-nguon-kho, ROADMAP §3 mục 58 lát B).
// Mỗi nguồn họ kho (`source_registry.family = 'stock'`) một dòng `dq_check_results` mỗi ngày VN, tên kiểm `kho-luot-thu`:
// lần thu gần nhất, số dòng nạp theo bảng, lần trước, biến động, tổng dòng và cảnh báo (nap-0-dong · bang-thieu · co-rut ·
// chua-khai-bang-nap). Đếm ở `pipeline/sql/605_kho_luot_thu.sql` (chỉ đọc bảng nạp); bước này gom, soát tầng A, ghi.
// Gọi cuối `do-lam-giau.mjs` (job đo giờ) bằng client + giao dịch riêng; KHÔNG BAO GIỜ làm đổi mã thoát của DO3 — người gọi
// bọc lỗi thành một dòng `JOB WARN [nguon-kho] …`. Không migration, không sửa đường đẩy cloud: `dq_check_results` đã trong FILL.
// Tầng A: `snapshot_id` có thể mang tên nguồn thật → không bao giờ vào detail; detail qua `chanLo` của DO1 với sổ tên nguồn.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

import { chanLo, ngayVn } from "./do-hang-ngay.mjs";
import { docSourceNameEntries } from "./source-name-entries.mjs";

export const TEN_KIEM = "kho-luot-thu";
/** Co rút: lần thu gần nhất ít hơn lần trước QUÁ 5% (đúng 5% không bật) — bản đề xuất đo nguồn kho 20/11, T3 «tổng co > 5%». */
export const NGUONG_CO_RUT = 5;
export const KHOA_NGUON_KHO = "nguon-kho";
const SQL_605 = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "sql", "605_kho_luot_thu.sql"), "utf8");

/** Đồng hồ: `NK2_NOW` (ISO, chỉ cho test mép ngày) hoặc bây giờ. */
export const dongHo = (env = process.env) => (env.NK2_NOW ? new Date(env.NK2_NOW) : new Date());

/** Ngày của dòng: ngày giờ VN (UTC+7) — lượt 00:00–07:00 VN thuộc ngày VN mới, không phải ngày UTC. */
export function ngayDo(now, { dotBien } = {}) {
  return dotBien === "ngay-utc" ? new Date(now).toISOString().slice(0, 10) : ngayVn(now);
}

/**
 * Gom số đếm (code, bang, snapshot_id, dong) thành các lần thu theo nguồn. Lần thu = một snapshot_id có dòng ở ít nhất một bảng
 * nạp (lần thu mới nạp 0 dòng thêm sau, `themLanRong`). Thứ tự: theo giờ thu (`airbnb_snapshots.collected_at`); snapshot không có giờ coi là cũ hơn mọi snapshot có giờ, giữa
 * chúng theo chuỗi snapshot_id — snapshot thiếu siêu dữ liệu không bao giờ thành «lần gần nhất» thay một lần có giờ.
 * @returns {Map<string, {snapshot_id: string, luc: string|null, theo_bang: Record<string, number>, dong: number}[]>}
 */
export function gomLanThu(dem, gio = new Map()) {
  const theoNguon = new Map();
  for (const r of dem) {
    const ds = theoNguon.get(r.code) ?? theoNguon.set(r.code, new Map()).get(r.code);
    const lan = ds.get(r.snapshot_id) ?? ds.set(r.snapshot_id, { snapshot_id: r.snapshot_id, luc: gio.get(r.snapshot_id) ?? null, theo_bang: {}, dong: 0 }).get(r.snapshot_id);
    const n = Number(r.dong);
    lan.theo_bang[r.bang] = (lan.theo_bang[r.bang] ?? 0) + n;
    lan.dong += n;
  }
  const ra = new Map();
  for (const [code, ds] of theoNguon) ra.set(code, [...ds.values()].sort(soLan));
  return ra;
}

/**
 * Lần thu mới nạp 0 dòng: snapshot đã đánh dấu nạp mà không để dòng nào ở mọi bảng nạp. Chỉ tính cái mới nhất, và chỉ khi nó mới
 * hơn mọi lần có dòng — nhờ vậy nó thành «lần gần nhất» 0 dòng và co-rut bật (−100%), còn «lần trước» vẫn là lần có dòng cuối
 * cùng; hai lần rỗng liền nhau không che nhau, và lần có dòng sau đó vẫn so với lần có dòng trước.
 * @param {{snapshot_id: string, luc: string}[]} rong snapshot 0 dòng có giờ, của một nguồn
 */
export function themLanRong(lanThu, rong = []) {
  const moi = [...rong].sort((a, b) => (a.luc < b.luc ? -1 : a.luc > b.luc ? 1 : 0)).at(-1);
  const gan = lanThu.at(-1);
  if (!moi || (gan?.luc && moi.luc <= gan.luc)) return lanThu;
  return [...lanThu, { snapshot_id: moi.snapshot_id, luc: moi.luc, theo_bang: {}, dong: 0 }];
}

function soLan(a, b) {
  if (a.luc && b.luc && a.luc !== b.luc) return a.luc < b.luc ? -1 : 1;
  if (!a.luc !== !b.luc) return a.luc ? 1 : -1;
  return a.snapshot_id < b.snapshot_id ? -1 : a.snapshot_id > b.snapshot_id ? 1 : 0;
}

/** «38.683» — số đếm theo vi-VN (chấm ngăn nghìn), cùng cách hiện của fmtInt trên thẻ. */
const soDem = (n) => new Intl.NumberFormat("vi-VN").format(n);

/** «5,1» — một chữ số thập phân, dấu phẩy. */
const phanTram = (x) => (Math.round(x * 10) / 10).toFixed(1).replace(".", ",");

/**
 * Một thẻ (dòng dq) của một nguồn. Hàm thuần — không snapshot_id nào trong kết quả.
 * @param {{code: string, status: string, stg_tables: string[]}} nguon
 * @param {ReturnType<typeof gomLanThu> extends Map<any, infer V> ? V : never} lanThu các lần thu, cũ → mới
 * @param {string[]} bangThieu bảng khai mà DB không có (hoặc không có cột snapshot_id)
 */
export function tinhThe(nguon, lanThu = [], bangThieu = [], { dotBien } = {}) {
  const bangKhai = [...new Set(nguon.stg_tables ?? [])];
  const theoBangTong = Object.fromEntries(bangKhai.filter((b) => !bangThieu.includes(b)).map((b) => [b, 0]));
  for (const l of lanThu) for (const [b, n] of Object.entries(l.theo_bang)) theoBangTong[b] = (theoBangTong[b] ?? 0) + n;
  const tong = Object.values(theoBangTong).reduce((a, n) => a + n, 0);
  const gan = lanThu.at(-1) ?? null;
  const truoc = lanThu.length >= 2 ? lanThu.at(-2) : null;
  const bienDong = gan && truoc ? { dong: gan.dong - truoc.dong, ti_le: truoc.dong ? Math.round(((gan.dong - truoc.dong) / truoc.dong) * 10000) / 10000 : null } : null;

  const canhBao = [];
  const active = nguon.status === "active" || (dotBien === "draft-la-active" && nguon.status === "draft");
  if (active) {
    if (!bangKhai.length) canhBao.push({ ma: "chua-khai-bang-nap", muc: "vang", ly_do: "chưa khai bảng nạp trong sổ nguồn" });
    if (bangThieu.length) canhBao.push({ ma: "bang-thieu", muc: "do", ly_do: `bảng nạp không có trong DB: ${bangThieu.join(", ")}` });
    if (bangKhai.length && tong === 0) canhBao.push({ ma: "nap-0-dong", muc: "do", ly_do: `đã khai ${bangKhai.length} bảng nạp, 0 dòng` });
    const nguong = dotBien === "nguong-10" ? 10 : NGUONG_CO_RUT;
    // So bằng số nguyên: gan < truoc × (100 − ngưỡng)/100 ⇔ gan·100 < truoc·(100 − ngưỡng). Đúng 5% không bật.
    if (gan && truoc && gan.dong * 100 < truoc.dong * (100 - nguong)) {
      canhBao.push({ ma: "co-rut", muc: "do", ly_do: `lần gần nhất ít hơn lần trước ${soDem(truoc.dong - gan.dong)} dòng (−${phanTram(((truoc.dong - gan.dong) / truoc.dong) * 100)}%)` });
    }
  }
  const status = !active ? "skip" : canhBao.some((c) => c.muc === "do") ? "fail" : canhBao.length ? "warn" : "pass";
  const lanNgoai = (l, chiTiet) => (l ? { luc: l.luc, ...(chiTiet ? { theo_bang: l.theo_bang } : {}), dong: l.dong, ...(dotBien === "snapshot-vao-detail" ? { snapshot_id: l.snapshot_id } : {}) } : null);
  return {
    code: nguon.code,
    status,
    detail: {
      trang_thai_nguon: nguon.status,
      ...(status === "skip" ? { ly_do: `nguồn ${nguon.status}` } : {}),
      bang_khai: bangKhai.length,
      bang_thieu: bangThieu,
      lan_thu: lanThu.length,
      lan_gan: lanNgoai(gan, true),
      lan_truoc: lanNgoai(truoc, false),
      bien_dong: bienDong,
      tong_dong: tong,
      theo_bang: theoBangTong,
      canh_bao: canhBao,
    },
  };
}

const THU_TU = { fail: 0, warn: 1, pass: 2, skip: 3 };
/** Đỏ → vàng → đạt → mờ, rồi theo mã nguồn. */
export const xepThe = (ds) => [...ds].sort((a, b) => THU_TU[a.status] - THU_TU[b.status] || (a.code < b.code ? -1 : a.code > b.code ? 1 : 0));

/** Đọc sổ + đếm + gom trên `client` (trong giao dịch của người gọi). Không ghi. */
export async function tinhNguonKho(client, { dotBien } = {}) {
  const { rows: [h] } = await client.query(`SELECT to_regclass('source_registry') IS NOT NULL AS bang,
    EXISTS (SELECT 1 FROM pg_attribute WHERE attrelid = to_regclass('source_registry') AND attname = 'family' AND NOT attisdropped) AS cot`);
  if (!h.bang || !h.cot) throw new Error("sổ nguồn chưa có cột family (migration 122) — bỏ qua");
  await client.query(SQL_605);
  const { rows: nguon } = await client.query("SELECT code, status, stg_tables FROM source_registry WHERE family = 'stock' ORDER BY code");
  const { rows: dem } = await client.query("SELECT code, bang, snapshot_id, dong FROM kho_dem");
  const { rows: thieu } = await client.query("SELECT code, bang FROM kho_bang_thieu ORDER BY bang");
  const { rows: gioRows } = await client.query(
    "SELECT snapshot_id, collected_at FROM airbnb_snapshots WHERE snapshot_id = ANY ($1::text[])", [[...new Set(dem.map((r) => r.snapshot_id))]]);
  const gio = new Map(gioRows.filter((r) => r.collected_at).map((r) => [r.snapshot_id, new Date(r.collected_at).toISOString()]));
  // Đột biến `dem-bo-bang` (chỉ cho thước AC-2, AC-9): mỗi nguồn bỏ số đếm của bảng nạp xếp cuối — phép so với câu đếm độc lập phải đỏ.
  const botBang = new Map();
  if (dotBien === "dem-bo-bang") for (const r of dem) if (!botBang.has(r.code) || r.bang > botBang.get(r.code)) botBang.set(r.code, r.bang);
  // Snapshot 0 dòng nhận theo `source_ids` của sổ nguồn. Nguồn có snapshot ghi dưới tên không nằm trong source_ids (S09, S16 —
  // giới hạn đã khai của hồ sơ) thì không thấy được ở đây. Nguồn chưa có bảng nạp nào có thật thì không xét: nap-0-dong,
  // bang-thieu, chua-khai-bang-nap đã nói.
  const { rows: rongRows } = await client.query(`SELECT s.code, a.snapshot_id, a.collected_at
      FROM source_registry s JOIN airbnb_snapshots a ON a.source = ANY (s.source_ids)
     WHERE s.family = 'stock' AND a.collected_at IS NOT NULL
       AND EXISTS (SELECT 1 FROM unnest(s.stg_tables) b WHERE NOT EXISTS (SELECT 1 FROM kho_bang_thieu t WHERE t.code = s.code AND t.bang = b))
       AND NOT EXISTS (SELECT 1 FROM kho_dem d WHERE d.code = s.code AND d.snapshot_id = a.snapshot_id)`);
  const rong = new Map();
  if (dotBien !== "bo-lan-rong") for (const r of rongRows) {
    (rong.get(r.code) ?? rong.set(r.code, []).get(r.code)).push({ snapshot_id: r.snapshot_id, luc: new Date(r.collected_at).toISOString() });
  }
  const lan = gomLanThu(dotBien === "dem-bo-bang" ? dem.filter((r) => r.bang !== botBang.get(r.code)) : dem, gio);
  return nguon.map((n) => tinhThe(n, themLanRong(lan.get(n.code) ?? [], rong.get(n.code)), thieu.filter((t) => t.code === n.code).map((t) => t.bang), { dotBien }));
}

/** Soát tầng A: sổ tên nguồn rỗng → dừng; một chuỗi (khoá hay giá trị) trúng tên thật → ném `LO TEN NGUON`. */
export async function chanLoNguonKho(client, the, { dotBien } = {}) {
  if (dotBien === "bo-chan-lo") return;
  const so = await docSourceNameEntries(client);
  if (!so.length) throw new Error("LO TEN NGUON: source_registry không có tên nào để soát — không ghi");
  const cam = so.map((e) => ({ nhan: "TEN NGUON", chuoi: e.realName, wholeOnly: e.wholeOnly }));
  for (const t of the) chanLo(t.detail, cam);
}

/** Xoá dòng `kho-luot-thu` của ngày VN rồi chèn dòng mới — chạy lại trong ngày thay số, ngày khác và kiểm khác không đụng. */
export async function ghiNguonKho(client, the, { now, ngay, dotBien }) {
  if (dotBien === "bo-dieu-kien-ngay") await client.query("DELETE FROM dq_check_results WHERE check_name = $1", [TEN_KIEM]);
  else await client.query(
    "DELETE FROM dq_check_results WHERE check_name = $1 AND (checked_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = $2::date", [TEN_KIEM, ngay]);
  for (const t of the) {
    await client.query("INSERT INTO dq_check_results (checked_at, check_name, entity, status, detail) VALUES ($1, $2, $3, $4, $5)",
      [now.toISOString(), TEN_KIEM, t.code, t.status, JSON.stringify({ ngay, ...t.detail })]);
  }
}

/**
 * Địa chỉ DB của bước. Chỉ job chạy bằng chính `process.env` mới có mặc định (DB máy thu, cùng địa chỉ với bước DO3); người gọi
 * đưa `env` riêng mà thiếu DATABASE_URL thì ném lỗi — không tự rơi về DB chung (DT-AC-7).
 */
export function diaChiDb(env) {
  if (env === process.env) return process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
  if (!env.DATABASE_URL) throw new Error("bước nguồn kho: env riêng thiếu DATABASE_URL — không tự trỏ về DB chung");
  return env.DATABASE_URL;
}

/** Đột biến nhận từ môi trường: chỉ «loi», còn lại bỏ. */
export const dotBienMoiTruong = (env) => (env.NK2_DOT_BIEN === "loi" ? "loi" : undefined);

/**
 * Bước đầy đủ. `client` có → chạy trong giao dịch của người gọi (test); vắng → client + giao dịch riêng, khoá tư vấn
 * `hashtext('nguon-kho')`, `write` thì COMMIT, không thì ROLLBACK. Lỗi ném ra — người gọi trong job đổi thành JOB WARN.
 * Đột biến của thước chỉ đi qua tham số `dotBien` (test truyền); biến môi trường NK2_DOT_BIEN chỉ nhận đúng «loi» (ép lỗi
 * để thước AC-6 chạy job thật) — mọi giá trị khác bị bỏ, để job thật không bao giờ tắt chanLo hay xoá lịch sử.
 */
export async function buocNguonKho({ client = null, write = false, env = process.env, now = dongHo(env), dotBien = dotBienMoiTruong(env) } = {}) {
  if (dotBien === "loi") throw new Error("đột biến NK2_DOT_BIEN=loi — ép lỗi bước nguồn kho");
  const ngay = ngayDo(now, { dotBien });
  const rieng = !client;
  const c = client ?? new pg.Client({ connectionString: diaChiDb(env) });
  if (rieng) await c.connect();
  try {
    if (rieng) {
      await c.query("BEGIN");
      await c.query("SELECT pg_advisory_xact_lock(hashtext($1))", [KHOA_NGUON_KHO]);
    }
    const the = xepThe(await tinhNguonKho(c, { dotBien }));
    await chanLoNguonKho(c, the, { dotBien });
    if (write) await ghiNguonKho(c, the, { now, ngay, dotBien });
    if (rieng) await c.query(write ? "COMMIT" : "ROLLBACK");
    return { ngay, the };
  } catch (e) {
    if (rieng) await c.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    if (rieng) await c.end();
  }
}

/** Dòng tóm tắt cho nhật ký job. */
export const tomTat = ({ ngay, the }, write) =>
  `nguon-kho ${ngay}: ${the.map((t) => `${t.code}=${t.status}${t.detail.canh_bao.length ? `(${t.detail.canh_bao.map((c) => c.ma).join(",")})` : ""}`).join(" ")}${write ? "" : " (không ghi)"}`;
