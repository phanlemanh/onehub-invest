// khai-so-nhom.mjs — hồ sơ _acceptance/s03-len-cong (SL1): khai market_codes và thẻ nhóm (note) của đơn vị S03.
//   node khai-so-nhom.mjs --tep <tệp> [--ghi]   mặc định chỉ in số đếm; --ghi mới ghi, một giao dịch.
// Tệp đã duyệt nằm ở research-local/ (không vào kho): nhom[].{unit_code, market_codes, the, the_ma}. Sai là dừng trước
// khi ghi: đơn vị lạ, thiếu đơn vị của sổ, mã thị trường lạ, thẻ thiếu một vế, hay nhóm cùng tên nơi có thẻ nơi không.
// Không đổi enabled, status. Stdout và nhật ký chỉ mang số đếm, mã đơn vị: không khoá nhóm, không tên nhóm.
//   node khai-so-nhom.mjs --quy-uoc <tệp> [--ghi]   GCQ1 (_acceptance/quy-uoc-nhom-do-theo-nhom AC-1, AC-2): kiểm tệp quy ước viết
//     theo nhóm (khuôn lib/quy-uoc-nhom.mjs), nạp có phiên bản vào group_writing_conventions (152). Băm đổi → phiên bản + 1, mọi trường
//     về chua_do; băm y nguyên → không dòng mới. Sai một ô → thoát 1, không ghi; chưa áp 152 → in «chưa áp 152», có --ghi thì thoát 2.
//     Stdout chỉ số đếm và mã thẻ TN-xxx.
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

import pg from "pg";

import { coBangThe } from "./lib/dia-chi-the-nhom.mjs";
import { bamMuc, kiemTep, noiDungChuan, TRUONG, chuanChu } from "./lib/quy-uoc-nhom.mjs";

const ACTOR = "machine:khai-so-nhom";

const baoLoi = (loi) => {
  if (loi.length) throw new Error(`khai-so-nhom: ${loi.length} lỗi, không ghi gì\n${loi.join("\n")}`);
};
const cungTap = (a, b) => a.length === b.length && [...a].sort().join("\n") === [...b].sort().join("\n");
export const noteThe = (n) => (n.the ? `[${n.the_ma}] ${n.the}` : null);

export async function khaiSoNhom(client, tep, { ghi = false, out = console.log } = {}) {
  const nhom = JSON.parse(readFileSync(tep, "utf8")).nhom;
  if (!Array.isArray(nhom)) throw new Error("khai-so-nhom: tệp thiếu khoá nhom");
  const { rows: so } = await client.query(
    "SELECT unit_code, group_key, market_codes, note FROM collection_units WHERE source_code = 'S03'");
  const theoMa = new Map(so.map((r) => [r.unit_code, r]));
  // Tên nhóm lấy từ bài đã thu: cột name của sổ còn là tên giữ chỗ, trùng cho nhiều đơn vị.
  const { rows: ten } = await client.query(
    `SELECT DISTINCT ON (conversation_id) conversation_id, group_name FROM stg_zalo_posts
      WHERE conversation_id = ANY ($1) ORDER BY conversation_id, posted_at DESC`, [so.map((r) => r.group_key)]);
  const tenNhom = new Map(ten.map((r) => [r.conversation_id, r.group_name]));
  const tenCua = (r) => tenNhom.get(r.group_key) ?? r.group_key;
  const { rows: tt } = await client.query("SELECT id FROM areas WHERE region_type = 'market'");
  const maTT = new Set(tt.map((r) => r.id));

  const loi = [];
  const daGap = new Set();
  for (const n of nhom) {
    if (!theoMa.has(n.unit_code)) loi.push(`đơn vị không có trong sổ S03: ${n.unit_code}`);
    if (daGap.has(n.unit_code)) loi.push(`đơn vị khai hai lần: ${n.unit_code}`);
    daGap.add(n.unit_code);
    for (const m of n.market_codes ?? []) if (!maTT.has(m)) loi.push(`${n.unit_code}: mã thị trường lạ ${m}`);
    if (!n.the !== !n.the_ma) loi.push(`${n.unit_code}: thẻ thiếu một vế`);
  }
  for (const r of so) if (!daGap.has(r.unit_code)) loi.push(`thiếu đơn vị: ${r.unit_code}`);
  const coThe = new Set(nhom.filter((n) => n.the && theoMa.has(n.unit_code)).map((n) => tenCua(theoMa.get(n.unit_code))));
  for (const n of nhom) {
    const r = theoMa.get(n.unit_code);
    if (r && !n.the && coThe.has(tenCua(r))) loi.push(`thiếu thẻ: ${n.unit_code} (nhóm cùng tên đã có thẻ)`);
  }
  baoLoi(loi);

  const doi = nhom.filter((n) => {
    const r = theoMa.get(n.unit_code);
    return !cungTap(r.market_codes, n.market_codes ?? []) || r.note !== noteThe(n);
  });
  if (ghi) {
    for (const n of doi) {
      await client.query(
        "UPDATE collection_units SET market_codes = $2, note = $3, updated_at = now() WHERE source_code = 'S03' AND unit_code = $1",
        [n.unit_code, n.market_codes ?? [], noteThe(n)]);
      await client.query(
        "INSERT INTO ops_audit (actor, action, env, detail) VALUES ($1, 'unit.update_meta', 'local', $2::jsonb)",
        [ACTOR, JSON.stringify({ thao_tac: "set-meta", unit_code: n.unit_code })]);
    }
  }
  const dem = {
    don_vi: nhom.length,
    don_vi_co_the: nhom.filter((n) => n.the).length,
    ten_nhom_co_the: coThe.size,
    don_vi_co_thi_truong: nhom.filter((n) => n.market_codes?.length).length,
    can_doi: doi.length,
    da_ghi: ghi ? doi.length : 0,
  };
  out(JSON.stringify(dem));
  return dem;
}

// ---- GCQ1: quy ước viết theo nhóm ----

const ACTOR_QUY_UOC = "machine:khai-so-nhom:quy-uoc";

/** DB đã áp 152 chưa (bảng phiên bản + bảng trạng thái). */
export async function coBang152(client) {
  const { rows } = await client.query(
    `SELECT to_regclass('public.group_writing_conventions') IS NOT NULL
        AND to_regclass('public.group_writing_convention_status') IS NOT NULL AS co`);
  return rows[0].co;
}

/**
 * Ngữ cảnh kiểm quy ước: thẻ địa chỉ đã duyệt còn sống và toà danh bạ của các dự án của thẻ. Khoá nhóm chỉ nằm trong bộ nhớ (`khoa`)
 * cho lệnh đo, lệnh nháp — không bao giờ in.
 * Toà của một dự án: nút `building` con hay cháu của nút dự án (tên + bí danh), và toà của danh bạ vật thể (082) có vùng là dự án hay
 * con, cháu của dự án (tên `registry_aliases` kind `ten`). Tên so bằng `chuanChu`.
 * @returns {Promise<{ theDaDuyet: Map<string, { duAn: string[], purpose: string|null, khoa: string }>, toaCuaDuAn: Map<string, Set<string>> }>}
 */
export async function docNguCanh(client) {
  const theDaDuyet = new Map();
  const toaCuaDuAn = new Map();
  if (!(await coBangThe(client))) return { theDaDuyet, toaCuaDuAn };
  const { rows: the } = await client.query(
    `SELECT card_code, group_key, purpose, project_node_ids::text[] AS du_an
       FROM group_address_cards WHERE status = 'da_duyet' AND retired_at IS NULL ORDER BY card_code`);
  for (const r of the) theDaDuyet.set(r.card_code, { duAn: r.du_an ?? [], purpose: r.purpose, khoa: r.group_key });
  const duAn = [...new Set(the.flatMap((r) => r.du_an ?? []))];
  if (!duAn.length) return { theDaDuyet, toaCuaDuAn };
  const coVatThe = (await client.query("SELECT to_regclass('public.buildings') IS NOT NULL AS co")).rows[0].co;
  const { rows } = await client.query(
    `WITH d AS (SELECT unnest($1::bigint[]) AS id),
          nut AS (SELECT d.id AS du_an, n.name, n.aliases FROM d
                    JOIN asset_nodes n ON n.node_type = 'building'
                    LEFT JOIN asset_nodes p ON p.id = n.parent_id
                   WHERE d.id IN (n.parent_id, p.parent_id))
     SELECT du_an::text, name AS ten FROM nut
     UNION SELECT du_an::text, unnest(aliases) FROM nut
     ${coVatThe ? `UNION
     SELECT d.id::text, a.value FROM d
       JOIN buildings b ON b.status = 'active'
       JOIN asset_nodes n ON n.id = b.region_node_id
       LEFT JOIN asset_nodes p ON p.id = n.parent_id
       LEFT JOIN asset_nodes g ON g.id = p.parent_id
       JOIN registry_aliases a ON a.object_key = b.building_key AND a.kind = 'ten' AND a.retired_at IS NULL
      WHERE d.id IN (n.id, p.id, g.id)` : ""}`, [duAn]);
  for (const r of rows) {
    if (!r.ten || !String(r.ten).trim()) continue;
    if (!toaCuaDuAn.has(r.du_an)) toaCuaDuAn.set(r.du_an, new Set());
    toaCuaDuAn.get(r.du_an).add(chuanChu(r.ten));
  }
  return { theDaDuyet, toaCuaDuAn };
}

/**
 * Nạp tệp quy ước có phiên bản. Không ghi gì khi có lỗi; `ghi = false` chỉ đếm. Người gọi giữ giao dịch.
 * @param {{ ghi?: boolean, out?: (s: string) => void, _dotBien?: "khong-xep-khoa"|"giu-trang-thai"|"bo-kiem-toa-dich" }} [opts]
 *   `_dotBien` chỉ cho ca đột biến của itest.
 * @returns {Promise<{ nhom: number, phien_ban_moi: number, giu_nguyen: number, loi: string[], chua_ap?: boolean, the_moi: string[] }>}
 */
export async function khaiQuyUoc(client, tep, { ghi = false, out = console.log, _dotBien } = {}) {
  if (!(await coBang152(client))) {
    out("chưa áp 152");
    return { nhom: 0, phien_ban_moi: 0, giu_nguyen: 0, loi: [], chua_ap: true, the_moi: [] };
  }
  let noiDung;
  try {
    noiDung = JSON.parse(readFileSync(tep, "utf8"));
  } catch (e) {
    return { nhom: 0, phien_ban_moi: 0, giu_nguyen: 0, loi: [`tep: không đọc được JSON (${e.code ?? e.name})`], the_moi: [] };
  }
  const ctx = await docNguCanh(client);
  const loi = kiemTep(noiDung, ctx, { _dotBien: _dotBien === "bo-kiem-toa-dich" ? _dotBien : undefined });
  if (loi.length) return { nhom: Array.isArray(noiDung?.quy_uoc) ? noiDung.quy_uoc.length : 0, phien_ban_moi: 0, giu_nguyen: 0, loi, the_moi: [] };

  const bamOpts = { _dotBien: _dotBien === "khong-xep-khoa" ? _dotBien : undefined };
  let giu = 0;
  const moi = [];
  for (const muc of noiDung.quy_uoc) {
    const bam = bamMuc(muc, bamOpts);
    const { rows: [cu] } = await client.query(
      "SELECT version, content_hash FROM group_writing_conventions WHERE card_code = $1 ORDER BY version DESC LIMIT 1", [muc.card_code]);
    if (cu && cu.content_hash === bam) { giu++; continue; }
    const version = (cu?.version ?? 0) + 1;
    moi.push(muc.card_code);
    if (!ghi) continue;
    await client.query(
      `INSERT INTO group_writing_conventions (card_code, version, content, content_hash, actor) VALUES ($1, $2, $3::jsonb, $4, $5)`,
      [muc.card_code, version, noiDungChuan(muc, bamOpts), bam, ACTOR_QUY_UOC]);
    if (_dotBien === "giu-trang-thai" && cu) {
      await client.query(
        `INSERT INTO group_writing_convention_status (card_code, version, truong, trang_thai, n_doi, n_dung, can_duoi, lam_sai_chu_neu, ly_do, do_luc, run_id)
         SELECT card_code, $2, truong, trang_thai, n_doi, n_dung, can_duoi, lam_sai_chu_neu, ly_do, do_luc, run_id
           FROM group_writing_convention_status WHERE card_code = $1 AND version = $3`, [muc.card_code, version, cu.version]);
    }
    // Phiên bản mới: mọi trường về chua_do — không trường nào bật tới khi đo lại (AC-6).
    await client.query(
      `INSERT INTO group_writing_convention_status (card_code, version, truong)
       SELECT $1, $2, t FROM unnest($3::text[]) t ON CONFLICT DO NOTHING`, [muc.card_code, version, [...TRUONG]]);
  }
  const dem = { quy_uoc: noiDung.quy_uoc.length, phien_ban_moi: moi.length, giu_nguyen: giu, da_ghi: ghi ? moi.length : 0 };
  out(JSON.stringify(dem));
  if (moi.length) out(`phiên bản mới: ${moi.join(", ")}`);
  return { nhom: noiDung.quy_uoc.length, phien_ban_moi: moi.length, giu_nguyen: giu, loi: [], the_moi: moi };
}

/**
 * Trạng thái ba trường của phiên bản mới nhất một thẻ; phiên bản chưa có dòng trạng thái thì chua_do.
 * @returns {Promise<{ version: number|null, truong: Record<string, string>, dangBat: string[] }>}
 */
export async function docTrangThai(client, cardCode) {
  const { rows: [m] } = await client.query(
    "SELECT max(version) AS version FROM group_writing_conventions WHERE card_code = $1", [cardCode]);
  const truong = Object.fromEntries(TRUONG.map((t) => [t, "chua_do"]));
  if (m?.version == null) return { version: null, truong, dangBat: [] };
  const { rows } = await client.query(
    "SELECT truong, trang_thai FROM group_writing_convention_status WHERE card_code = $1 AND version = $2", [cardCode, m.version]);
  for (const r of rows) truong[r.truong] = r.trang_thai;
  const { rows: bat } = await client.query(
    "SELECT truong FROM v_quy_uoc_dang_bat WHERE card_code = $1 ORDER BY truong", [cardCode]);
  return { version: m.version, truong, dangBat: bat.map((r) => r.truong) };
}

/**
 * Chạy dòng lệnh, trả mã thoát (0 ổn · 1 lỗi tệp/DB · 2 sai cách gọi hay chưa áp 152 mà đòi ghi). Test gọi thẳng với client đang
 * mở giao dịch (`trongGiaoDich`) — khi ấy ghi trong SAVEPOINT.
 */
export async function chayCli(argv, { client: c0 = null, out = console.log, err = console.error, trongGiaoDich = false } = {}) {
  const iq = argv.indexOf("--quy-uoc");
  const it = argv.indexOf("--tep");
  const tep = iq >= 0 ? argv[iq + 1] : it >= 0 ? argv[it + 1] : null;
  if (!tep) {
    err("cách dùng: node khai-so-nhom.mjs --tep <tệp> [--ghi] | --quy-uoc <tệp> [--ghi]");
    return 2;
  }
  const ghi = argv.includes("--ghi");
  const client = c0 ?? new pg.Client({ connectionString: process.env.DATABASE_URL });
  if (!c0) await client.connect();
  const [mo, xong, lui] = trongGiaoDich
    ? ["SAVEPOINT khai_so_nhom", "RELEASE SAVEPOINT khai_so_nhom", "ROLLBACK TO SAVEPOINT khai_so_nhom"]
    : ["BEGIN", "COMMIT", "ROLLBACK"];
  try {
    await client.query(mo);
    if (iq >= 0) {
      const kq = await khaiQuyUoc(client, tep, { ghi, out });
      if (kq.chua_ap && ghi) {
        await client.query(lui);
        err("khai-so-nhom: chưa áp 152 — không ghi");
        return 2;
      }
      if (kq.loi.length) {
        await client.query(lui);
        err(`khai-so-nhom: ${kq.loi.length} lỗi, không ghi gì\n${kq.loi.join("\n")}`);
        return 1;
      }
    } else {
      await khaiSoNhom(client, tep, { ghi, out });
    }
    await client.query(xong);
    return 0;
  } catch (e) {
    await client.query(lui).catch(() => {});
    err(e.message);
    return 1;
  } finally {
    if (!c0) await client.end();
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await chayCli(process.argv.slice(2));
}
