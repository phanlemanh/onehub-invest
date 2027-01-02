#!/usr/bin/env node
/**
 * bao-cao-ngay.mjs — báo cáo số liệu hằng ngày theo bảng mục tiêu (`scripts/bao-cao-ngay/muc-tieu.json`).
 *
 * CHỈ ĐỌC: mọi truy vấn chạy trong một giao dịch READ ONLY rồi ROLLBACK; không gọi model trả tiền; không đọc tên
 * nguồn thật (độ tươi dùng đúng `scripts/lib/freshness.mjs`, vốn chỉ in mã S0x). Thứ duy nhất được ghi
 * là ảnh chụp số của ngày (JSON) vào thư mục trạng thái gitignored, để hôm sau so.
 *
 * Số đọc lại từ chỗ đã có, không đo lại: `data_level_snapshot` (bậc), `data_flow_snapshot` (phễu, job đêm),
 * `dq_check_results`, `silver_labels`/`ai_calls`/`ai_model_prices`, `review_queue`, `eval_labels`, độ tươi của
 * liên lạc (lib freshness), mốc GCM1 (lo-trinh.json + _acceptance/).
 *
 * Dùng:
 *   node scripts/bao-cao-ngay.mjs                 # in markdown, lưu ảnh chụp ngày
 *   node scripts/bao-cao-ngay.mjs --json          # in JSON {ngay, so, bang, goiY, ...}
 *   node scripts/bao-cao-ngay.mjs --out <tệp.md>  # ghi markdown ra tệp
 *   --audit        chạy thêm scripts/audit-all.sh, lấy dòng tổng kết + dòng FAIL
 *   --no-save      không lưu ảnh chụp ngày
 *   --state-dir    thư mục ảnh chụp (mặc định <checkout chính>/state/bao-cao-ngay)
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isBad, readFreshness } from "./lib/freshness.mjs";
import { VOCAB } from "../pipeline/lib/vocab.generated.mjs";
import { CACH_DEM, DAU_NOI_CAN, KIEM_CHUAN_DAU_RA, chamBang, demBacDich, demNs1, dongDoQ1, dungMarkdown, goiY, oBacGiam, soHomQua, tachDaBiet, theoNguonDangThu, tongDat, trongBayNgay } from "./lib/bao-cao-ngay.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const TZ = "Asia/Ho_Chi_Minh";

/** Thẻ Ghép căn đóng băng (V7) — chép NGUYÊN VĂN từ app/src/lib/ops/review-dong-bang.ts (test ops-local-dong-bang so chuỗi). */
export const THE_DONG_BANG_SQL = "(item_type = 'entity_match' AND status = 'pending')";

/** Thẻ do NGƯỜI quyết — chép NGUYÊN VĂN từ app/src/lib/ops/review-dau-trang.ts (test NB9 E9 so chuỗi). */
export const THE_NGUOI_QUYET_SQL = "NOT (coalesce(decided_by, '') LIKE ANY (ARRAY['may:%', 'transform:%', 'may-da37', 'dung-nguoi', 'nap-lai-nguoi', 'kich-ban-K1']))";

/** Công người (H1 chờ, H1b quyết 24 giờ, thẻ vào 24 giờ): thẻ Ghép căn đang chờ đóng băng không tính; chỉ thẻ do người quyết
 *  (THE_NGUOI_QUYET_SQL, NB9) tính là quyết. */
export const CONG_NGUOI_SQL = `
      SELECT count(*) FILTER (WHERE status = 'pending')::int cho,
             count(*) FILTER (WHERE decided_at >= now() - interval '24 hours' AND ${THE_NGUOI_QUYET_SQL})::int quyet,
             count(*) FILTER (WHERE created_at >= now() - interval '24 hours')::int vao
        FROM review_queue WHERE NOT ${THE_DONG_BANG_SQL}`;

export function ngayVN(d = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** Thư mục trạng thái mặc định: state/ của checkout chính (worktree dùng chung), như audit-all.sh tìm gốc log. */
export function stateDirMacDinh() {
  try {
    const chung = execFileSync("git", ["-C", ROOT, "rev-parse", "--path-format=absolute", "--git-common-dir"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    if (path.basename(chung) === ".git") return path.join(path.dirname(chung), "state", "bao-cao-ngay");
  } catch {
    /* không phải kho git — dùng cây hiện tại */
  }
  return path.join(ROOT, "state", "bao-cao-ngay");
}

/** 00:00 giờ VN của ngày sau `day` (YYYY-MM-DD), dạng epoch ms. */
export function ngayTron(day) {
  return Date.parse(`${day}T00:00:00+07:00`) + 24 * 3.6e6;
}

/** Căn đã nối vào thang bậc chưa (dấu 194 trong thân hai hàm) và ngày nối gần nhất, giờ VN. Ngày chỉ có nghĩa khi đã nối. */
async function docNoiCan(q, ngay) {
  const [r] = await q(`
    SELECT (SELECT bool_and(coalesce(position($1 IN pg_get_functiondef(to_regprocedure(f))) > 0, false))
              FROM unnest(ARRAY['unit_data_level()', 'data_level_units()']) f) AS da_noi,
           (SELECT ((at AT TIME ZONE '${TZ}')::date)::text FROM ops_audit WHERE action = 'thang-bac:noi-can' ORDER BY at DESC, id DESC LIMIT 1) AS ngay_noi`,
  [DAU_NOI_CAN]);
  const ngayNoi = r.da_noi ? r.ngay_noi : null;
  return { daNoi: r.da_noi, ngayNoi, trongBayNgay: trongBayNgay(ngayNoi, ngay) };
}

/** Đơn vị của thang bậc kèm nơi gắn và số nhà của tin S03, gom sẵn — mỗi view đọc đúng một lần. */
const SQL_BAC_DICH = `
  WITH dv AS MATERIALIZED (SELECT unit, source, property_type, data_level, offer_ids FROM data_level_units()),
       ou AS MATERIALIZED (SELECT offer_id, muc, status FROM offer_unit)
  SELECT dv.unit, dv.source, dv.property_type, dv.data_level, ou.muc, ou.status,
         coalesce(btrim(o.street_number), '') <> '' AS co_so_nha, count(*)::int AS n
    FROM dv
    LEFT JOIN ou ON dv.unit = 'tin_le' AND dv.source = 'S03' AND ou.offer_id = dv.offer_ids[1]
    LEFT JOIN sale_offer_records o ON dv.unit = 'tin_le' AND dv.source = 'S03' AND o.offer_id = dv.offer_ids[1]
   GROUP BY 1, 2, 3, 4, 5, 6, 7`;

/** Tin S03 gắn đúng căn mà không nằm trong căn nào của thang bậc, và thiếu gì. Một tin thiếu hai trường thì đếm ở cả hai. */
const SQL_CAN_CHUA_TINH = `
  WITH trong AS MATERIALIZED (SELECT unnest(offer_ids) AS offer_id FROM unit_data_level()),
  t AS (
    SELECT tr.offer_id IS NOT NULL AS tinh, coalesce(o.kind, '') = '' AS loai_tin, coalesce(o.property_type, 'unknown') = 'unknown' AS loai_nha,
           coalesce(o.price_vnd, 0) <= 0 AS gia, coalesce(o.area_m2, 0) <= 0 AS dien_tich, a.id IS NULL AS phuong
      FROM offer_unit ou JOIN sale_offers o USING (offer_id) LEFT JOIN trong tr USING (offer_id)
      LEFT JOIN areas a ON a.id = o.area_id AND a.region_type = 'submarket'
     WHERE ou.muc = 'can' AND o.source = 'S03')
  SELECT count(*)::int AS tong, count(*) FILTER (WHERE NOT tinh)::int AS chua,
         count(*) FILTER (WHERE NOT tinh AND dien_tich)::int AS dien_tich, count(*) FILTER (WHERE NOT tinh AND gia)::int AS gia,
         count(*) FILTER (WHERE NOT tinh AND phuong)::int AS phuong, count(*) FILTER (WHERE NOT tinh AND loai_nha)::int AS loai_nha,
         count(*) FILTER (WHERE NOT tinh AND loai_tin)::int AS loai_tin,
         count(*) FILTER (WHERE NOT tinh AND NOT (dien_tich OR gia OR phuong OR loai_nha OR loai_tin))::int AS ghi_tam
    FROM t`;

const pct = (a, b) => (b > 0 ? Math.round((1000 * a) / b) / 10 : null);
const num = (v) => (v === null || v === undefined ? null : Number(v));

/** Gom mọi số trong một giao dịch chỉ đọc. Trả { so, ngu, lat, oGiam, homQuaSnap }. */
export async function gom(client, { now = new Date(), daBietCfg = [] } = {}) {
  const q = async (sql, args = []) => (await client.query(sql, args)).rows;
  const so = {};
  const ngu = {};
  await client.query("BEGIN READ ONLY");
  try {
    await client.query("SET LOCAL statement_timeout = '180s'");

    // North star — hai ảnh chụp bậc gần nhất.
    const snaps = (await q(`SELECT DISTINCT snap_date::text d FROM data_level_snapshot ORDER BY 1 DESC LIMIT 2`)).map((r) => r.d);
    // scale (087) đọc qua to_jsonb: DB chưa áp 087 không có cột — trả null, oBacGiam coi là thang-2310.
    const lay = (d) => q(`SELECT market_id, property_type, unit, data_level, n, to_jsonb(s) ->> 'scale' AS scale
      FROM data_level_snapshot s WHERE snap_date = $1`, [d]);
    const sau = snaps[0] ? await lay(snaps[0]) : [];
    const truoc = snaps[1] ? await lay(snaps[1]) : [];
    ngu.snapNgay = snaps[0] ?? null;
    ngu.snapTruoc = snaps[1] ?? null;
    so.NS1b = demNs1(sau).NS1b;
    ngu.tongDonVi = sau.reduce((s, r) => s + r.n, 0);
    ngu.phanBo = Object.fromEntries(VOCAB.data_level.map((b) => [b, sau.filter((r) => r.data_level === b).reduce((s, r) => s + r.n, 0)]));
    const oGiam = truoc.length ? oBacGiam(truoc, sau) : { nghi: [], roi: [] };
    so.NS3 = truoc.length && !oGiam.doiThang ? oGiam.nghi.length : null;

    // Tin S03 gắn đúng căn đếm ở view offer_unit (DO5); «đạt bậc đích» theo khung 08/11 đọc thẳng đơn vị của thang bậc,
    // chỉ khi căn đã nối (194). Chưa nối thì null và báo cáo ghi «chưa nối».
    const [g] = await q(`SELECT count(*)::int n FROM offer_unit ou JOIN sale_offers o USING (offer_id) WHERE ou.muc = 'can' AND o.source = 'S03'`);
    so.NS2 = g.n;
    ngu.cachDem = CACH_DEM;
    ngu.noiCan = await docNoiCan(q, ngayVN(now));
    so.NS1 = null;
    if (ngu.noiCan.daNoi) {
      ngu.bacDich = demBacDich(await q(SQL_BAC_DICH));
      so.NS1 = tongDat(ngu.bacDich);
      const [t] = await q(SQL_CAN_CHUA_TINH);
      ngu.canChuaTinh = { tong: t.tong, chua: t.chua, thieu: {
        "thiếu diện tích": t.dien_tich, "thiếu giá": t.gia, "chưa tới phường": t.phuong, "chưa rõ loại nhà": t.loai_nha,
        "chưa rõ bán hay cho thuê": t.loai_tin, "loại nhà do máy ghi tạm": t.ghi_tam } };
    }

    // Độ tươi — đọc lại định nghĩa của liên lạc, không đo lại. Ô liên lạc đã nhận (muc-tieu.json `da_biet`) tách riêng.
    const fr = await readFreshness(client, { now });
    const { tinh, daBiet } = tachDaBiet(fr.filter(isBad).map((r) => ({ ...r, nhan: `${r.code}/${r.city ?? "-"}` })), "P1", daBietCfg, ngayVN(now));
    so.P1 = tinh.length;
    ngu.freshnessBad = tinh.map((r) => `${r.nhan} ${r.ageHours ?? "?"}h>${r.sloHours}h`);
    ngu.daBiet = daBiet.map((r) => `${r.nhan} ${r.ageHours ?? "?"}h>${r.sloHours}h — ${r.ly_do} (tới ${r.den})`);
    const s06Thu = fr.filter((r) => r.code === "S06" && r.last).map((r) => new Date(r.last).getTime());
    const s06ThuCuoi = s06Thu.length ? Math.max(...s06Thu) : null;

    // Phễu — data_flow_snapshot (job đêm, ngày theo giờ VN). «Ngày đủ gần nhất» = ngày < hôm nay.
    const homNay = ngayVN(now);
    const [df] = await q(`SELECT facts->'days' days, computed_at::text c FROM data_flow_snapshot WHERE time_window = '7d' ORDER BY computed_at DESC LIMIT 1`);
    const days = (df?.days ?? []).filter((d) => d.day < homNay);
    const lastDay = (src) => days.filter((d) => d.source === src).sort((a, b) => (a.day < b.day ? 1 : -1));
    const s03 = lastDay("S03");
    const s06 = lastDay("S06");
    ngu.phieuNgay = s03[0]?.day ?? null;
    so.F1 = s03[0] ? num(s03[0].received) : null;
    so.F2 = s03[0] ? num(s03[0].offers) : null;
    // S06 đếm theo ngày đăng; ngày d chỉ trọn khi lần thu cuối đã qua 00:00 (giờ VN) của ngày d+1 — lượt thu 14:05 của
    // chính ngày d để lại phần chiều chưa thu (báo nhầm «S06 tụt» 07/11).
    const s06Tron = s06.filter((d) => s06ThuCuoi !== null && s06ThuCuoi >= ngayTron(d.day));
    if (s06Tron.length) {
      const nen = s06Tron.slice(1, 8);
      const tb = nen.reduce((s, d) => s + Number(d.received), 0) / Math.max(1, nen.length);
      so.P3 = tb > 0 ? pct(Number(s06Tron[0].received), tb) : null;
      ngu.s06Ngay = s06Tron[0].day;
      ngu.s06Nhan = Number(s06Tron[0].received);
    }

    // Tin S03 sống: bậc, thiếu diện tích, tới phường.
    const [t] = await q(`
      SELECT count(*)::int tong,
             count(*) FILTER (WHERE l.data_level = 'B1')::int b1,
             count(*) FILTER (WHERE o.area_m2 IS NULL OR o.area_m2 <= 0)::int thieu_dt,
             count(*) FILTER (WHERE a.region_type = 'submarket')::int co_phuong
        FROM sale_offers o
        LEFT JOIN areas a ON a.id = o.area_id
       CROSS JOIN LATERAL offer_data_level(o.kind, o.property_type, o.price_vnd, o.area_m2, o.area_id, false) l
       WHERE o.source = 'S03' AND o.retired_at IS NULL`);
    so.F3 = pct(t.b1, t.tong);
    so.F3b = pct(t.thieu_dt, t.tong);
    so.F5 = pct(t.co_phuong, t.tong);
    so.P2b = t.tong;

    // Lượng theo kênh (định nghĩa bảng mục tiêu ra mắt 31/10).
    const [v] = await q(`
      SELECT (SELECT count(*) FROM sale_offers WHERE source = 'S06' AND kind = 'sale' AND retired_at IS NULL)::int s06,
             (SELECT count(*) FROM listing_records)::int s01,
             (SELECT count(DISTINCT project_id) FROM stg_s08_inventory)::int s08`);
    so.P2a = v.s06;
    so.P2c = v.s01;
    so.P2d = v.s08;

    // DQ: trạng thái mới nhất mỗi (check, entity) trong 26 giờ — chỉ tên kiểm + entity, không in detail.
    const dqGoc = await q(`
      SELECT DISTINCT ON (check_name, entity) check_name, entity, status
        FROM dq_check_results WHERE checked_at >= now() - interval '26 hours'
       ORDER BY check_name, entity, checked_at DESC`);
    // Chuẩn đầu ra (C2): một dòng mỗi nguồn ĐANG THU, kể cả nguồn không có số trong 26 giờ.
    const chuan = await q(`
      SELECT s.code, (SELECT d.status FROM dq_check_results d WHERE d.check_name = $1 AND d.entity = s.code
                         AND d.checked_at >= $2::timestamptz - interval '26 hours' AND d.checked_at <= $2 ORDER BY d.checked_at DESC, d.id DESC LIMIT 1) status
        FROM source_registry s WHERE s.status = 'active' ORDER BY s.code`, [KIEM_CHUAN_DAU_RA, now]);
    const dq = theoNguonDangThu(dqGoc, chuan);
    const dqTach = tachDaBiet(dongDoQ1(dq), "Q1", daBietCfg, ngayVN(now));
    so.Q1 = dqTach.tinh.length;
    ngu.dqDo = dqTach.tinh.map((r) => r.nhan);
    ngu.daBiet.push(...dqTach.daBiet.map((r) => `${r.nhan} — ${r.ly_do} (tới ${r.den})`));

    // Đọc tin — silver_labels của ngày VN gần nhất có số (trước hôm nay).
    const [sl] = await q(`
      WITH d AS (SELECT max((labeled_at AT TIME ZONE '${TZ}')::date) d FROM silver_labels
                  WHERE (labeled_at AT TIME ZONE '${TZ}')::date < $1::date)
      SELECT d.d::text ngay, count(s.*)::int n,
             round(100.0 * avg((NOT coalesce(s.json_ok, false))::int), 2)::float json_hong,
             round(100.0 * avg((s.quote_ok IS FALSE)::int), 2)::float trich_sai,
             coalesce(sum(s.cost_usd), 0)::float usd
        FROM d LEFT JOIN silver_labels s ON (s.labeled_at AT TIME ZONE '${TZ}')::date = d.d GROUP BY d.d`, [homNay]);
    ngu.docTinNgay = sl?.ngay ?? null;
    ngu.docTinN = sl?.n ?? 0;
    so.D3a = sl?.n ? sl.json_hong : null;
    so.D3b = sl?.n ? sl.trich_sai : null;
    so.C1 = sl?.n ? Math.round(sl.usd * 1000) / 1000 : null;
    so.C2 = sl?.n ? Math.round((sl.usd / sl.n) * 100000) / 100000 : null;

    const [c4] = await q(`
      SELECT count(DISTINCT a.model)::int n FROM ai_calls a LEFT JOIN ai_model_prices p USING (model)
       WHERE a.at >= now() - interval '7 days' AND (p.model IS NULL OR (coalesce(p.gia_vao, 0) = 0 AND coalesce(p.gia_ra, 0) = 0))
         AND a.model NOT LIKE '%local%' AND a.model NOT LIKE 'mtplx:%'`);
    so.C4 = c4.n;

    // Công người.
    const [h] = await q(CONG_NGUOI_SQL);
    so.H1 = h.cho;
    so.H1b = h.quyet;
    ngu.theVao24h = h.vao;
    const [e] = await q(`
      SELECT count(DISTINCT item_id)::int the,
             count(*) FILTER (WHERE (labeled_at AT TIME ZONE '${TZ}')::date = ($1::date - 1))::int hom_qua
        FROM eval_labels`, [homNay]);
    so.D2 = e.the;
    so.H2 = e.hom_qua;

    // Lát: phường của tin S03, dự án, toà.
    const s03Phuong = await q(`
      SELECT coalesce(CASE WHEN a.region_type = 'submarket' THEN a.name END, 'chưa tới phường') ten,
             count(*)::int n, count(*) FILTER (WHERE l.data_level = 'B1')::int b1
        FROM sale_offers o LEFT JOIN areas a ON a.id = o.area_id
       CROSS JOIN LATERAL offer_data_level(o.kind, o.property_type, o.price_vnd, o.area_m2, o.area_id, false) l
       WHERE o.source = 'S03' AND o.retired_at IS NULL
       GROUP BY 1 ORDER BY 2 DESC LIMIT 8`);
    const [lt] = await q(`
      SELECT (SELECT count(*) FILTER (WHERE project_node IS NOT NULL) FROM properties)::int can_co_du_an,
             (SELECT count(*) FROM properties)::int tong_can,
             (SELECT count(*) FROM asset_nodes WHERE node_type = 'building')::int toa,
             (SELECT count(*) FROM sale_offers WHERE source = 'S03' AND retired_at IS NULL AND block_raw IS NOT NULL)::int s03_toa`);
    const lat = { s03Phuong, canCoDuAn: lt.can_co_du_an, tongCan: lt.tong_can, toaDanhMuc: lt.toa, s03CoChuToa: lt.s03_toa };

    return { so, ngu, lat, oGiam };
  } finally {
    await client.query("ROLLBACK");
  }
}

/** Mốc GCM1: số hàng có contract status signed-off trong _acceptance/. */
export function demHangGCM1(root = ROOT) {
  const lt = JSON.parse(readFileSync(path.join(root, "docs/plan/lo-trinh.json"), "utf8"));
  const moc = lt.moc.find((m) => m.ma === "GCM1");
  if (!moc) return null;
  const rows = {};
  (function w(o) {
    if (Array.isArray(o)) return o.forEach(w);
    if (o && typeof o === "object") {
      if (o.ma && o.slug) rows[o.ma] = o;
      Object.values(o).forEach(w);
    }
  })(lt.hang);
  let ky = 0;
  for (const ma of moc.hang) {
    const slug = rows[ma]?.slug;
    const f = slug && path.join(root, "_acceptance", slug, "contract.md");
    if (f && existsSync(f) && /status:\s*signed-off/.test(readFileSync(f, "utf8"))) ky++;
  }
  return { ky, tong: moc.hang.length };
}

/** Ảnh chụp gần nhất trước `ngay` trong thư mục trạng thái. */
export function docHomQua(dir, ngay) {
  if (!existsSync(dir)) return null;
  const f = readdirSync(dir).filter((x) => /^\d{4}-\d{2}-\d{2}\.json$/.test(x) && x.slice(0, 10) < ngay).sort().pop();
  return f ? JSON.parse(readFileSync(path.join(dir, f), "utf8")) : null;
}

function chayAudit() {
  let out = "";
  try {
    out = execFileSync("bash", [path.join(ROOT, "scripts/audit-all.sh")], { encoding: "utf8", timeout: 300000, stdio: ["ignore", "pipe", "ignore"] });
  } catch (e) {
    out = e.stdout ?? "";
  }
  const lines = out.split("\n");
  const tong = lines.find((l) => l.includes("TỔNG KẾT")) ?? "không đọc được dòng tổng kết";
  const fails = lines.filter((l) => l.includes("❌")).map((l) => `- ${l.replace("❌", "").trim()}`);
  return [tong.trim(), ...fails].join("\n");
}

function parseArgs(argv) {
  const a = { json: false, out: null, save: true, audit: false, stateDir: null };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === "--json") a.json = true;
    else if (k === "--out") a.out = argv[++i];
    else if (k === "--no-save") a.save = false;
    else if (k === "--audit") a.audit = true;
    else if (k === "--state-dir") a.stateDir = argv[++i];
    else throw new Error(`cờ lạ: ${k}`);
  }
  return a;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const require = createRequire(new URL("../app/package.json", import.meta.url));
  const pg = require("pg");
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  await client.connect();
  const now = new Date();
  const mucTieu = JSON.parse(readFileSync(path.join(HERE, "bao-cao-ngay/muc-tieu.json"), "utf8"));
  let kq;
  try {
    kq = await gom(client, { now, daBietCfg: mucTieu.da_biet ?? [] });
  } finally {
    await client.end();
  }
  const gcm = demHangGCM1();
  kq.so.H3 = gcm ? gcm.ky : null;

  const ngay = ngayVN(now);
  const stateDir = args.stateDir ?? stateDirMacDinh();
  const homQua = docHomQua(stateDir, ngay);
  const bang = chamBang(kq.so, soHomQua(homQua, kq.ngu.cachDem), mucTieu);
  const ctxNgu = { ...kq.ngu, mucTieuTrangThai: mucTieu.trang_thai };
  const gy = goiY(bang, ctxNgu);
  const doLuc = new Intl.DateTimeFormat("vi-VN", { timeZone: TZ, dateStyle: "short", timeStyle: "short" }).format(now);
  const ctx = {
    ngay,
    doLuc,
    mucTieuTrangThai: mucTieu.trang_thai,
    homQuaNgay: homQua?.ngay ?? null,
    bang,
    goiY: gy,
    lat: kq.lat,
    oGiam: kq.oGiam,
    daBiet: kq.ngu.daBiet,
    noiCan: kq.ngu.noiCan,
    bacDich: kq.ngu.bacDich,
    canChuaTinh: kq.ngu.canChuaTinh,
    audit: args.audit ? chayAudit() : null,
  };
  const md = dungMarkdown(ctx);
  if (args.save) {
    mkdirSync(stateDir, { recursive: true });
    writeFileSync(path.join(stateDir, `${ngay}.json`), JSON.stringify({ ngay, do_luc: now.toISOString(), so: kq.so, ngu: kq.ngu }, null, 2));
  }
  if (args.out) writeFileSync(args.out, md);
  process.stdout.write(args.json ? JSON.stringify({ ngay, so: kq.so, ngu: kq.ngu, bang, goiY: gy, lat: kq.lat, oGiam: kq.oGiam }, null, 2) + "\n" : md + "\n");
}

const isMain = (() => {
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();
if (isMain) {
  main().catch((e) => {
    console.error(`bao-cao-ngay: ${e.message}`);
    process.exit(1);
  });
}
