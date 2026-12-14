#!/usr/bin/env node
// toa-quy-uoc-do.mjs — hồ sơ ghi-suy-ra-tu-quy-uoc-nhom (GCQ2) AC-9 / E9: thước dữ liệu thật trên DB thử chép từ DB máy thu.
// Gọi từ toa-quy-uoc-db.sh (đã chép DB, áp 152 + 155, quy ước GCQ1 đã nạp và đo). CHỈ chạy trên DB thử `oneinvest_<…>` (khác
// `oneinvest`), sai → thoát 2.
//   node scripts/toa-quy-uoc-do.mjs --tep-tat <tệp>   bốn mốc: trước · sau lần một · sau lần hai · sau tắt mọi quy ước; tắt = nạp phiên
//                                                     bản mới cho mọi thẻ có quy ước qua lệnh nạp GCQ1 (thêm một ngoại lệ không khớp
//                                                     bài nào → phiên bản + 1, mọi trường chua_do), không ghi tay bảng quy ước
//   node scripts/toa-quy-uoc-do.mjs --doi-chung-nhap <tệp nháp>   không nối DB: nháp phải đỏ «thước đang đo bằng nháp»
//   node scripts/toa-quy-uoc-do.mjs --doi-chung        trong ROLLBACK: cấy một phát biểu quy ước cho tin đã ghép toà → đếm đè = 1,
//                                                     thước phải đỏ «quy ước đè chữ bài»
// Quy ước phải là bản Mạnh đã duyệt ở GCQ1 (BAM_DA_DUYET): bảng rỗng hay phiên bản 1 mang băm khác (nháp) thì đỏ trước khi đo.
// Đếm bằng SQL riêng của thước (không qua mã của vòng): số tin S03 căn hộ muc='toa', tin quy ước đè ghép toà, băm phát biểu của tin nhóm
// chưa bật, tin nhóm chưa bật có dự án rule dia-chi-the-nhom. Stdout chỉ mã thẻ TN-xxx và số — không khoá nhóm, tên nhóm, tên nguồn.
// Mã thoát: 0 đạt · 1 đỏ (thông điệp ghim theo AC-9) · 2 sai cách gọi hay DB đích.
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import pg from "pg";

import { khaiQuyUoc } from "../khai-so-nhom.mjs";
import { khoaNhomThat } from "../lib/eval-labels.mjs";
import { bamMuc } from "../lib/quy-uoc-nhom.mjs";
import { buocToaQuyUoc, dangBat, RULE_ID } from "../lib/toa-quy-uoc-nhom.mjs";

export const THONG_DIEP = Object.freeze({
  khongBat: "0 nhóm bật toà — con số trên màn không đổi",
  batKhongLen: "bật mà không tin nào lên toà",
  de: "quy ước đè chữ bài",
  lanHai: "chạy lại đổi số tin mức toà",
  tat: "tắt mà số tin mức toà không về như trước",
  bamChuaBat: "nhóm chưa bật đổi phát biểu",
  nhap: "thước đang đo bằng nháp",
  thieu: "thiếu quy ước đã duyệt",
});

/** Băm (bamMuc) bản Mạnh duyệt 03/12 của thẻ đang bật trường toà: phiên bản 1 trên máy thu, 61 tên tắt (không «s1», «s2»). */
export const BAM_DA_DUYET = Object.freeze({ "TN-012": "e9a0d08ea8dcc384a0da3346c834d1905e589523ad7c3f6e47ff8fa02e51a1cb" });
/** Dòng quy ước của DB → thông điệp đỏ. Chỉ xét phiên bản 1: bản sau là người nạp thêm, bảng chỉ-thêm nên bản 1 không đổi được. */
export function kiemDaDuyet(dong) {
  const do_ = [];
  for (const [the, bam] of Object.entries(BAM_DA_DUYET)) {
    const v1 = dong.find((d) => d.card_code === the && Number(d.version) === 1);
    if (!v1) do_.push(`${THONG_DIEP.thieu}: ${the}`);
    else if (v1.content_hash !== bam) do_.push(`${THONG_DIEP.nhap}: ${the}`);
  }
  return do_;
}

/** Số tin S03 căn hộ mức toà trên view offer_building. */
export const SQL_TOA = `SELECT count(*)::int AS n FROM offer_building b JOIN sale_offers o USING (offer_id)
  WHERE o.source = 'S03' AND o.property_type = 'apartment' AND b.muc = 'toa'`;
/** Tin có phát biểu quy ước sống MÀ một bài của tin có toà ghép từ chữ bài sống — rào chữ bài thắng hỏng. Độc lập với mã của vòng. */
export const SQL_DE = `SELECT count(DISTINCT o.offer_id)::int AS n
  FROM sale_offers o CROSS JOIN LATERAL unnest(o.post_ids) AS p(post_id)
  JOIN field_assertions q ON q.subject_key = 'S03:' || p.post_id AND q.rule_id = 'quy-uoc-nhom-toa' AND q.retracted_at IS NULL
 WHERE o.source = 'S03' AND EXISTS (
   SELECT 1 FROM unnest(o.post_ids) AS r(post_id)
     JOIN field_assertions g ON g.subject_key = 'S03:' || r.post_id AND g.retracted_at IS NULL
      AND g.field = 'universal_property_id' AND g.rule_id LIKE 'ghep-toa-%')`;

/** Đánh giá thuần bốn mốc → danh sách thông điệp đỏ (rỗng = đạt). */
export function danhGia({ nhomBat, truoc, lan1, lan2, sauTat, de, bamTruoc, bamLan2, bamTat }) {
  const do_ = [];
  if (nhomBat === 0) do_.push(THONG_DIEP.khongBat);
  else if (!(lan1 > truoc)) do_.push(THONG_DIEP.batKhongLen);
  if (de > 0) do_.push(THONG_DIEP.de);
  if (lan2 !== lan1) do_.push(THONG_DIEP.lanHai);
  if (sauTat !== truoc) do_.push(THONG_DIEP.tat);
  if (bamLan2 !== bamTruoc || bamTat !== bamTruoc) do_.push(THONG_DIEP.bamChuaBat);
  return do_;
}

const mot = async (c, sql, p = []) => (await c.query(sql, p)).rows[0];

/** Nhóm (thẻ sống) bật toà theo Hỏi-2, kèm n và tỉ lệ điểm; và bài của tin S03 căn hộ thuộc thẻ CHƯA bật. */
async function docNhom(c) {
  const { rows: qu } = await c.query(
    `SELECT DISTINCT ON (g.card_code) g.card_code, coalesce(s.trang_thai, 'chua_do') AS trang_thai,
            coalesce(s.n_doi, 0) AS n_doi, coalesce(s.n_dung, 0) AS n_dung
       FROM group_writing_conventions g
       JOIN group_address_cards a ON a.card_code = g.card_code AND a.status = 'da_duyet' AND a.retired_at IS NULL
       LEFT JOIN group_writing_convention_status s ON s.card_code = g.card_code AND s.version = g.version AND s.truong = 'building'
      ORDER BY g.card_code, g.version DESC`);
  const bat = qu.filter((r) => dangBat(r));
  const maBat = new Set(bat.map((r) => r.card_code));
  const { rows: the } = await c.query(`SELECT card_code, group_key FROM group_address_cards WHERE status = 'da_duyet' AND retired_at IS NULL`);
  const theTheoKhoa = new Map(the.map((r) => [khoaNhomThat(r.group_key), r.card_code]));
  const { rows: bai } = await c.query(
    `SELECT DISTINCT ON (p.post_id) p.post_id, o.offer_id, s.conversation_id
       FROM sale_offers o CROSS JOIN LATERAL unnest(o.post_ids) AS p(post_id)
       JOIN stg_zalo_posts s ON s.post_id = p.post_id
      WHERE o.source = 'S03' AND o.property_type = 'apartment'
      ORDER BY p.post_id, s.captured_at DESC`);
  const chuaBat = bai.filter((b) => {
    const cc = b.conversation_id == null ? null : theTheoKhoa.get(khoaNhomThat(b.conversation_id));
    return cc != null && !maBat.has(cc);
  });
  return { bat, khoaChuaBat: chuaBat.map((b) => `S03:${b.post_id}`), tinChuaBat: [...new Set(chuaBat.map((b) => b.offer_id))] };
}

const bam = async (c, keys) => {
  const r = await mot(c, `SELECT count(*)::text || ':' || coalesce(sum(hashtextextended(t::text, 0)), 0)::text AS h
                            FROM field_assertions t WHERE subject_key = ANY ($1::text[])`, [keys]);
  return r.h;
};
const demToa = async (c) => (await mot(c, SQL_TOA)).n;
const demDe = async (c) => (await mot(c, SQL_DE)).n;

/** Tệp tắt: mọi thẻ có quy ước, nội dung phiên bản mới nhất + một ngoại lệ không khớp bài nào → phiên bản + 1 (chua_do). */
async function dungTepTat(c, tep) {
  const { rows } = await c.query(
    `SELECT DISTINCT ON (g.card_code) g.content FROM group_writing_conventions g
       JOIN group_address_cards a ON a.card_code = g.card_code AND a.status = 'da_duyet' AND a.retired_at IS NULL
      ORDER BY g.card_code, g.version DESC`);
  const quy_uoc = rows.map((r) => ({ ...r.content, ngoai_le: [...(r.content.ngoai_le ?? []), { mau: "(?!)", ly_do: "gcq2-thuoc-tat" }] }));
  writeFileSync(tep, JSON.stringify({ quy_uoc }));
  return quy_uoc.length;
}

async function buoc(c, out) {
  const dong = [];
  const kq = await buocToaQuyUoc(c, { log: (s) => dong.push(s), out: (s) => dong.push(s) });
  for (const d of dong) out(`  ${d}`);
  if (!kq) throw new Error(`bước ghi không chạy: ${dong.join(" | ")}`);
  return kq;
}

export async function chayCli(argv, { out = console.log, err = console.error } = {}) {
  const url = process.env.DATABASE_URL ?? "";
  const ten = url.split("/").pop()?.split("?")[0] ?? "";
  if (!/^oneinvest_[a-z0-9_]+$/.test(ten)) {
    err(`toa-quy-uoc-do: chỉ chạy trên DB thử oneinvest_<…> (DATABASE_URL), có «${ten}»`);
    return 2;
  }
  const j = argv.indexOf("--doi-chung-nhap");
  if (j >= 0) {
    let dong;
    try {
      dong = JSON.parse(readFileSync(argv[j + 1], "utf8")).quy_uoc.map((m) => ({ card_code: m.card_code, version: 1, content_hash: bamMuc(m) }));
    } catch (e) {
      err(`toa-quy-uoc-do: không đọc được tệp nháp (${e.code ?? e.name})`);
      return 2;
    }
    const do_ = kiemDaDuyet(dong);
    out(do_.length ? `ĐỎ (đúng chiều đối chứng): ${do_.join(" · ")}` : "KẾT: đối chứng KHÔNG đỏ — thước không phân biệt nháp");
    return do_.length ? 1 : 0;
  }
  const i = argv.indexOf("--tep-tat");
  const doiChung = argv.includes("--doi-chung");
  if (!doiChung && (i < 0 || !argv[i + 1])) { err("dùng: toa-quy-uoc-do.mjs --tep-tat <tệp> | --doi-chung | --doi-chung-nhap <tệp>"); return 2; }
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    if (doiChung) {
      await c.query("BEGIN");
      try {
        const truoc = await demDe(c);
        const g = await mot(c, `SELECT g.subject_key, b.upi FROM field_assertions g
            JOIN buildings b ON b.status = 'active' AND b.upi <> g.value
           WHERE g.retracted_at IS NULL AND g.field = 'universal_property_id' AND g.rule_id LIKE 'ghep-toa-%' LIMIT 1`);
        if (!g) { err("toa-quy-uoc-do: DB thử không có tin ghép toà nào để cấy đối chứng"); return 2; }
        await c.query(
          `INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at)
           VALUES ('Property', $1, 'universal_property_id', $2, 'inferred', 'e1_rule', 'quy-uoc-nhom-toa@1', $3, '{"the":"TN-000","version":1}', now())`,
          [g.subject_key, g.upi, RULE_ID]);
        const sau = await demDe(c);
        out(`doi-chung: đè trước ${truoc} · sau cấy ${sau}`);
        const do_ = sau - truoc === 1 ? [THONG_DIEP.de] : [];
        out(do_.length ? `ĐỎ (đúng chiều đối chứng): ${do_.join(" · ")}` : "KẾT: đối chứng KHÔNG đỏ — thước đè không nhạy");
        return do_.length ? 1 : 0;
      } finally {
        await c.query("ROLLBACK");
      }
    }

    const { rows: quyUoc } = await c.query("SELECT card_code, version, content_hash FROM group_writing_conventions");
    const sai = kiemDaDuyet(quyUoc);
    if (sai.length) { out(`ĐỎ: ${sai.join(" · ")}`); return 1; }
    for (const [the, b] of Object.entries(BAM_DA_DUYET)) out(`quy ước đã duyệt: ${the} v1 băm ${b.slice(0, 12)}`);

    const nhom = await docNhom(c);
    out(`nhóm bật toà: ${nhom.bat.length}`);
    for (const r of nhom.bat) out(`  ${r.card_code} n_doi=${r.n_doi} n_dung=${r.n_dung} ti_le=${(r.n_dung / r.n_doi).toFixed(4)}`);
    const { n: tinDuAnChuaBat } = await mot(c,
      `SELECT count(DISTINCT o.offer_id)::int AS n FROM sale_offers o CROSS JOIN LATERAL unnest(o.post_ids) AS p(post_id)
         JOIN field_assertions f ON f.subject_key = 'S03:' || p.post_id AND f.retracted_at IS NULL
          AND f.field = 'project_node_id' AND f.rule_id = 'dia-chi-the-nhom'
        WHERE o.offer_id = ANY ($1::text[])`, [nhom.tinChuaBat]);
    out(`tin nhóm chưa bật toà có dự án rule dia-chi-the-nhom (Hỏi-3, không chặn): ${tinDuAnChuaBat}`);

    const m = { nhomBat: nhom.bat.length };
    m.truoc = await demToa(c); m.bamTruoc = await bam(c, nhom.khoaChuaBat);
    out(`muc=toa trước: ${m.truoc}`);
    const k1 = await buoc(c, out);
    m.lan1 = await demToa(c);
    out(`muc=toa sau lần một: ${m.lan1} (chèn ${k1.chen}, rút ${k1.rut})`);
    const k2 = await buoc(c, out);
    m.lan2 = await demToa(c); m.bamLan2 = await bam(c, nhom.khoaChuaBat); m.de = await demDe(c);
    out(`muc=toa sau lần hai: ${m.lan2} (chèn ${k2.chen}, rút ${k2.rut}) · tin quy ước đè ghép toà: ${m.de}`);

    const soThe = await dungTepTat(c, argv[i + 1]);
    await c.query("BEGIN");
    try {
      const kq = await khaiQuyUoc(c, argv[i + 1], { ghi: true, out: () => {} });
      if (kq.loi.length) throw new Error(`tệp tắt không qua kiểm GCQ1 (${kq.loi.length} lỗi)`);
      await c.query("COMMIT");
      out(`tắt: nạp phiên bản mới cho ${soThe} thẻ (${kq.phien_ban_moi} phiên bản mới, mọi trường chua_do)`);
    } catch (e) {
      await c.query("ROLLBACK");
      throw e;
    }
    const k3 = await buoc(c, out);
    m.sauTat = await demToa(c); m.bamTat = await bam(c, nhom.khoaChuaBat);
    out(`muc=toa sau tắt: ${m.sauTat} (rút ${k3.rut} ${JSON.stringify(k3.rut_theo)}) · băm nhóm chưa bật trước=${m.bamTruoc === m.bamLan2 && m.bamTruoc === m.bamTat ? "sau" : "KHÁC"}`);

    const do_ = danhGia(m);
    out(do_.length ? `ĐỎ: ${do_.join(" · ")}` : `KẾT: đạt — muc=toa ${m.truoc} → ${m.lan1}, chạy lại ${m.lan2}, tắt ${m.sauTat}, đè ${m.de}`);
    return do_.length ? 1 : 0;
  } catch (e) {
    err(`toa-quy-uoc-do: ${e.message}`);
    return 1;
  } finally {
    await c.end();
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await chayCli(process.argv.slice(2));
}
