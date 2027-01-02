// tin-gia.mjs — BT37 dữ liệu giả của phép đo vòng phút: tin S03 với giờ đăng, giờ đủ trường viết trước, và nhật ký đồng bộ mỗi 15 phút. Chỉ ghi vào DB dùng một lần.
// Lượt đồng bộ bắt đầu đúng 00, 15, 30, 45 phút, xong sau một phút. Thêm hai lượt quanh nửa đêm để thử mốc cắt: 23:59:00 → 23:59:59 và 23:59:30 → 00:00:00.
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { lyDoTuChoi } from "../../../pipeline/lib/db-thu-chot.mjs";

export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
export const vn = (s) => new Date(Date.parse(`${s.length === 16 ? `${s}:00` : s}+07:00`));
const AREA = "vn-bt37-phuong-thu", SNAP = "bt37-snap";

/** Nhật ký lượt đồng bộ từ ngày `tu` tới hết ngày `den`; `moc`: ngày D có hai lượt quanh nửa đêm đầu ngày D. */
export function nhatKy(tu, den, moc = []) {
  const luot = [];
  for (let t = vn(`${tu}T00:00`).getTime(); t <= vn(`${den}T23:45`).getTime(); t += 15 * 60e3) luot.push([t, t + 60e3]);
  for (const d of moc) { const t0 = vn(`${d}T00:00`).getTime(); luot.push([t0 - 60e3, t0 - 1e3], [t0 - 30e3, t0]); }
  return luot.map(([a, b], i) => `sync xong ${new Date(b).toISOString()} (run ${new Date(a).toISOString().replace(/[-:T]/g, "").slice(0, 14)}-${i.toString(16).padStart(4, "0")})\n`).join("");
}

/** Dọn sạch rồi dựng nền. Bảng phát biểu chỉ cho thêm, nên tắt trigger của riêng phiên này trong lúc dọn DB dùng một lần. */
export async function donSach(c) {
  await chotDbThu(c);
  await c.query(`SET session_replication_role = replica; DROP TABLE IF EXISTS luu;
    TRUNCATE sale_offer_records, field_assertions, stg_zalo_posts, dq_check_results, ops_audit, airbnb_snapshots CASCADE; SET session_replication_role = origin`);
  await caiNen(c);
}
async function chotDbThu(c) {
  const { rows: [{ db }] } = await c.query("SELECT current_database() AS db");
  if (lyDoTuChoi(`postgres://x/${db}`)) throw new Error(`DB ${db} không phải DB dùng một lần`);
}
export async function caiNen(c) {
  await chotDbThu(c);
  await c.query("INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ($1, 'bt37', 'S03', '{}'::jsonb) ON CONFLICT DO NOTHING", [SNAP]);
  await c.query("INSERT INTO areas (id, region_type, name, country_code) VALUES ($1, 'ward', 'Phường thử BT37', 'VN') ON CONFLICT (id) DO NOTHING", [AREA]);
}

/** @param {any} c
 * @param {{ id: string, dang: string, du: string | null, chu?: string, nhom?: string | null, nguoi?: string | null }} t
 * Một tin S03. `du`: giờ đủ trường; null là cổng chưa hiện được (thiếu khu vực) nhưng đã có dữ kiện từ lúc đăng. */
export async function caiTin(c, { id, dang, du, chu = "tin thử", nhom = null, nguoi = null }) {
  const post = `p-${id}`;
  await c.query("INSERT INTO stg_zalo_posts (post_id, snapshot_id, text, posted_at, group_name) VALUES ($1, $2, $3, $4, $5)", [post, SNAP, chu, vn(dang), nhom]);
  await c.query(`INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, observed_at, created_at)
    VALUES ('Property', $1, 'property_type', 'apartment', 'observed', 'parser', $2, $2)`, [`S03:${post}`, vn(du ?? dang)]);
  await c.query(`INSERT INTO sale_offer_records (offer_id, kind, property_type, price_vnd, area_m2, area_id, source, post_ids, first_seen, last_seen, seller_name)
    VALUES ($1, 'sale', 'apartment', 3000000000, 70, $2, 'S03', $3, $4, now(), $5)`, [id, du === null ? null : AREA, [post], new Date(vn(dang).getTime() + 60e3), nguoi]);
}
/** Đổi công tắc bằng CHÍNH hàm của đường nhanh, ở một tiến trình riêng (tệp ấy có await ở tầng ngoài, test của app không nạp thẳng được), rồi đặt giờ. */
export async function doiCongTacThat(c, url, toi, luc) {
  const r = spawnSync(process.execPath, ["--input-type=module", "-e", `import { createRequire } from "node:module";
import { doiCheDo } from ${JSON.stringify(path.join(REPO, "pipeline/lan-nhanh-s03.mjs"))};
const { Client } = createRequire(${JSON.stringify(path.join(REPO, "app/package.json"))})("pg");
const c = new Client({ connectionString: process.env.DATABASE_URL }); await c.connect();
await doiCheDo(c, { toi: ${JSON.stringify(toi)}, lyDo: "thử" }); await c.end();`], { encoding: "utf8", timeout: 60e3, env: { ...process.env, DATABASE_URL: url } });
  if (r.status !== 0) throw new Error(`đổi công tắc hỏng: ${r.stderr}`);
  await c.query("UPDATE ops_audit SET at = $1 WHERE id = (SELECT max(id) FROM ops_audit)", [vn(luc)]);
}
export const choHien = (c, id) => c.query("UPDATE sale_offer_records SET area_id = $2 WHERE offer_id = $1", [id, AREA]);
export const goTin = (c, ids) => c.query("DELETE FROM sale_offer_records WHERE offer_id = ANY ($1::text[])", [ids]);
/** `n` bài trần của một ngày, không thành tin. */
export const caiBai = (c, ngay, n, dau = "b") => c.query(
  "INSERT INTO stg_zalo_posts (post_id, snapshot_id, text, posted_at) SELECT $1 || '-' || $2::text || '-' || i, $3, 'bài thử', $4::timestamptz + i * interval '1 second' FROM generate_series(1, $5) i",
  [dau, ngay, SNAP, vn(`${ngay}T08:00`), n]);

/** Cây chép của kho với mã BT37 và do-lam-giau.mjs là tệp thật, phần còn lại trỏ về kho. `pha`: [tệp, chữ cũ, chữ mới]; chữ cũ có đúng một lần. */
export function cay(...pha) {
  const t = mkdtempSync(path.join(tmpdir(), "bt37-cay-"));
  for (const [m, rieng] of [["scripts", ["vong-phut", "chuan-dau-ra"]], ["pipeline", ["do-lam-giau.mjs", "logs"]]]) {
    mkdirSync(path.join(t, m));
    for (const x of readdirSync(path.join(REPO, m))) if (!rieng.includes(x)) symlinkSync(path.join(REPO, m, x), path.join(t, m, x));
  }
  mkdirSync(path.join(t, "pipeline/logs"));
  cpSync(path.join(REPO, "pipeline/do-lam-giau.mjs"), path.join(t, "pipeline/do-lam-giau.mjs"));
  cpSync(path.join(REPO, "scripts/vong-phut"), path.join(t, "scripts/vong-phut"), { recursive: true });
  symlinkSync(path.join(REPO, "app"), path.join(t, "app"));
  mkdirSync(path.join(t, "scripts/chuan-dau-ra"));
  // Bước C2 giả: ghi một dòng, để thấy nó vẫn chạy trước bước vòng phút.
  writeFileSync(path.join(t, "scripts/chuan-dau-ra/moi-dem.mjs"), `import { createRequire } from "node:module";
const { Client } = createRequire(new URL("../../app/package.json", import.meta.url))("pg");
const c = new Client({ connectionString: process.env.DATABASE_URL }); await c.connect();
await c.query("INSERT INTO dq_check_results (check_name, entity, status, detail) VALUES ('scorecard:chuan-dau-ra', 'S03', 'pass', '{}')"); await c.end();\n`);
  for (const [tep, cu, moi] of pha) {
    const f = path.join(t, tep), chu = readFileSync(f, "utf8");
    if (chu.split(cu).length !== 2) throw new Error(`chỗ phá phải có đúng một lần trong ${tep}: ${cu}`);
    writeFileSync(f, chu.replace(cu, () => moi));
  }
  return t;
}

/** Gọi một lệnh của cây `t` với đồng hồ giả. */
export function goi(t, url, tep, args, { now, log, env = {} }) {
  const r = spawnSync(process.execPath, [path.join(t, tep), ...args], { encoding: "utf8", timeout: 200e3, maxBuffer: 1 << 26,
    env: { ...process.env, DATABASE_URL: url, VP_NOW: vn(now).toISOString(), VP_LOGS: path.join(t, "pipeline/logs"), CLOUD_SYNC_LOG: log, S03_NHAT_KY_DAY: path.join(t, "khong-co.jsonl"), ...env } });
  return { ma: r.status, out: r.stdout, err: r.stderr };
}
export const LENH = "scripts/vong-phut/do-ngay.mjs";
export const docDong = async (c, them = "") => (await c.query(`SELECT id, entity, detail, md5(d::text) AS bam FROM dq_check_results d WHERE check_name = 's03-vong-phut' ${them} ORDER BY entity, checked_at, id`)).rows.map((r) => ({ ...r, d: JSON.parse(r.detail) }));
