#!/usr/bin/env node
// PB40 anh-tin-chay-that-qua-api — bước 6 (AC-8): đo tỉ lệ tin S03 có ảnh qua /v1/listings trên vnre.io bằng khoá thật.
//
//   node buoc-6.mjs cap-khoa --da-co-loi-manh --by <người cấp>
//       GHI CLOUD (lời riêng của Mạnh): cấp MỘT khoá nội bộ chỉ lớp L0,L1,L2 (không L3 → phản hồi không chở liên hệ người bán),
//       trần 200 lời gọi/ngày, 0 tin có liên hệ, hết hạn sau 7 ngày, bằng data-api/scripts/tao-khoa.ts của checkout chính. Khoá
//       đi thẳng từ stdout của lệnh vào ~/.oneinvest/pb40-do-api.key (quyền 600) — không bao giờ in ra màn, nhật ký hay tệp kho.
//       Mã khách, thoả thuận, khoá (không phải bí mật) ghi vào luot-6.json để thu hồi.
//   node buoc-6.mjs do            CHỈ ĐỌC — chạy dưới khoá s4 (đọc host nguồn từ máy thu)
//       1. /v1/me: môi trường live, lớp của khoá;
//       2. mỗi ô (sale, rent_lt): SO_TRANG trang × CO_TRANG tin ở vị trí rải theo hạt trên tổng tin hiển thị (tổng đọc từ cloud);
//          giữ tin S03 (originatingSystemName), đếm tin có `media` khác null;
//       3. tỉ lệ kỳ vọng: trong CÙNG các tin S03 ấy, tin có dòng media_public trên cloud (listingKey = offer_id); in hai số cạnh nhau;
//       4. soát mọi mediaUrl: bắt đầu bằng gốc thùng, cùng host; 0 URL mang host nguồn (host và nhãn host đọc LÚC CHẠY từ
//          media.media_url máy thu, không in ra); tin không phải S03 không có ảnh;
//       5. tải SO_URL_THU URL lấy theo hạt: 200 image/webp.
//       Thoát 1 khi: một ô có 0 tin S03 có ảnh; lệch API − kỳ vọng quá LECH_TOI_DA điểm; một URL sai gốc, sai host, mang host
//       nguồn; tin không phải S03 có ảnh; URL thử không 200 webp. Thoát 2 khi thiếu khoá. Số đo ghi vào luot-6.json.
//   node buoc-6.mjs kiem-ket-qua  CHỈ ĐỌC TỆP — không mạng, không DB, không khoá: đọc luot-6.json đã commit của lượt đo thật,
//       đối băm với BAM_LUOT_6, kiểm lại mọi ngưỡng của `do` và việc thu hồi khoá. Dùng cho làn chấm sau khi khoá đã thu hồi.
//   node buoc-6.mjs thu-hoi --da-co-loi-manh
//       GHI CLOUD: thu hồi khoá đã cấp (revoked_at), tắt khách (status disabled), xoá tệp khoá.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = dirname(fileURLToPath(import.meta.url));
const ROOT = join(DIR, "../../..");
const REF = "smqpqiigzulwpmrsrhci";
export const GOC_THUNG = `https://${REF}.supabase.co/storage/v1/object/public/anh-tin/`;
export const API = "https://vnre.io";
export const TEP_KHOA = join(homedir(), ".oneinvest/pb40-do-api.key");
export const TEP_LUOT = join(DIR, "luot-6.json");
export const SO_TRANG = 8;
export const CO_TRANG = 200;
export const SO_URL_THU = 20;
export const LECH_TOI_DA = 5;
export const HAT = "pb40-buoc6";
/** Băm sha256 của luot-6.json lúc lượt đo thật 19/12 ghi xong (commit 3380d561e) — kiem-ket-qua đỏ khi tệp đổi sau đó. */
export const BAM_LUOT_6 = "cdc869e0eb918a3dd48e083200d87421818be8adb3b3c7d438418602625ea37d";
const KIND = ["sale", "rent_lt"];
const NHAN_MIN = 5;
const NHAN_CHUNG = new Set(["www", "static", "images", "image", "media", "photos", "photo", "cdn"]);

/** Vị trí trang rải theo hạt trên [0, tong − co): mỗi phần một trang, chỗ trong phần lấy từ băm. */
export function viTriTrang(tong, soTrang = SO_TRANG, co = CO_TRANG, hat = HAT) {
  const cuoi = Math.max(0, tong - co);
  const phan = cuoi / soTrang;
  return Array.from({ length: soTrang }, (_, i) => {
    const r = parseInt(createHash("sha256").update(`${hat}:${i}`).digest("hex").slice(0, 8), 16) / 0x100000000;
    return Math.min(cuoi, Math.floor(i * phan + r * phan));
  });
}

/** Chuỗi dò từ host nguồn: host đầy đủ + nhãn riêng (bỏ nhãn cuối và nhãn chung, từ NHAN_MIN ký tự). */
export function chuoiDo(host) {
  const s = new Set();
  for (const h of host.map((x) => String(x).toLowerCase()).filter(Boolean)) {
    s.add(h);
    for (const n of h.split(".").slice(0, -1)) if (n.length >= NHAN_MIN && !NHAN_CHUNG.has(n)) s.add(n);
  }
  return [...s].filter((x) => !GOC_THUNG.toLowerCase().includes(x));
}

/** Soát ảnh của một tin; lỗi gọi tên listingKey, không chứa host nguồn. */
export function soatAnh(tin, goc, doHost) {
  const loi = [];
  const hostGoc = new URL(goc).host;
  for (const m of Array.isArray(tin.media) ? tin.media : []) {
    const u = typeof m?.mediaUrl === "string" ? m.mediaUrl : "";
    let host = null;
    try { host = new URL(u).host; } catch { /* sai khuôn */ }
    if (!u.startsWith(goc) || host !== hostGoc) loi.push(`tin ${tin.listingKey}: mediaUrl sai gốc thùng`);
    const chu = JSON.stringify(m).toLowerCase();
    if (doHost.some((h) => chu.includes(h))) loi.push(`tin ${tin.listingKey}: ảnh mang host nguồn`);
  }
  return loi;
}

const pct = (a, b) => (b ? (100 * a) / b : 0);
const f1 = (x) => x.toFixed(1);

async function mgmt(sql) {
  const env = readFileSync(join(homedir(), ".oneinvest/cloud.env"), "utf8");
  const token = env.match(/SUPABASE_MGMT_TOKEN=(\S+)/)?.[1];
  if (!token) throw new Error("thiếu SUPABASE_MGMT_TOKEN trong ~/.oneinvest/cloud.env");
  const res = await fetch(`https://api.supabase.com/v1/projects/${REF}/database/query`, {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify({ query: sql }),
  });
  const body = await res.text();
  if (!res.ok) throw new Error(`mgmt ${res.status}: ${body.slice(0, 200)}`);
  return JSON.parse(body);
}
const docCloud = async (sql) => (await mgmt(`BEGIN READ ONLY;\n${sql};\nROLLBACK;`))[0].r;
const lit = (xs) => `ARRAY[${xs.map((x) => `'${String(x).replace(/'/g, "''")}'`).join(",")}]::text[]`;

const cloudThat = {
  tong: (kind) => docCloud(`SELECT count(*)::int AS r FROM sale_offers o WHERE o.kind = '${kind}' AND o.source <> ALL(ARRAY['S02','S08'])`),
  coAnh: async (keys) => keys.length ? await docCloud(`SELECT coalesce(json_agg(DISTINCT resource_record_key), '[]') AS r FROM media_public WHERE resource_record_key = ANY(${lit(keys)})`) : [],
  // Một câu (CTE) = một giao dịch; Management API trả kết quả của câu này.
  thuHoi: async (khoaId, khachId) => {
    if (![khoaId, khachId].every((x) => UUID.test(String(x)))) throw new Error("mã khoá hay mã khách sai khuôn uuid");
    return (await mgmt(`WITH k AS (UPDATE api_keys SET revoked_at = now(), revoked_by = 'pb40-buoc6'
  WHERE id = '${khoaId}' AND revoked_at IS NULL RETURNING id),
c AS (UPDATE api_clients SET status = 'disabled' WHERE id = '${khachId}' RETURNING status)
SELECT json_build_object('thu_hoi', (SELECT count(*) FROM k) = 1, 'khach', (SELECT status FROM c)) AS r`))[0]?.r ?? null;
  },
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

async function hostMayThu() {
  const { createRequire } = await import("node:module");
  const pg = createRequire(join(ROOT, "pipeline/package.json"))("pg");
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  await c.connect();
  try {
    await c.query("BEGIN READ ONLY");
    const h = (await c.query(`SELECT DISTINCT lower(substring(media_url FROM '^[a-zA-Z]+://([^/:?#]+)')) AS h FROM media WHERE media_url ~ '^[a-zA-Z]+://'`)).rows.map((r) => r.h);
    await c.query("ROLLBACK");
    return h.filter(Boolean);
  } finally { await c.end(); }
}

function taoKhoaThat(by, hetHan) {
  const main = join(homedir(), "dev/onehub-invest");
  const env = readFileSync(join(homedir(), ".oneinvest/cloud.env"), "utf8");
  const db = env.match(/^POOLER_SESSION=["']?([^"'\n]+)/m)?.[1];
  if (!db) throw new Error("thiếu POOLER_SESSION trong ~/.oneinvest/cloud.env");
  const r = spawnSync(join(main, "data-api/node_modules/.bin/tsx"), ["scripts/tao-khoa.ts", "--org", "PB40 do anh qua API (noi bo)", "--kind", "internal",
    "--by", by, "--layers", "L0,L1,L2", "--quota-goi", "200", "--quota-lien-he", "0", "--het-han", hetHan], {
    cwd: join(main, "data-api"), env: { ...process.env, DATABASE_URL: db }, encoding: "utf8",
  });
  return { ma: r.status, khoa: (r.stdout ?? "").trim(), loi: (r.stderr ?? "").trim() };
}

const docJson = (p, macDinh) => (existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : macDinh);

export async function chay(argv, d = {}) {
  const { http = fetch, cloud = cloudThat, host = hostMayThu, taoKhoa = taoKhoaThat, bayGio = () => new Date(),
    docTep = (p) => (existsSync(p) ? readFileSync(p, "utf8") : null),
    ghiTep = (p, s, mode) => writeFileSync(p, s, mode ? { mode } : undefined), xoaTep = (p) => rmSync(p, { force: true }),
    log = console.log, loi: inLoi = console.error } = d;
  const [lenh, ...co] = argv;
  const coLoi = co.includes("--da-co-loi-manh");
  const opt = (k) => { const i = co.indexOf(k); return i >= 0 ? co[i + 1] : undefined; };
  const luot = () => JSON.parse(docTep(TEP_LUOT) ?? "{}");

  if (lenh === "cap-khoa") {
    if (!coLoi) { inLoi("từ chối: cap-khoa ghi cloud, cần --da-co-loi-manh (lời riêng của Mạnh gõ ở phiên giữ việc PB40)"); return 2; }
    const by = opt("--by");
    if (!by) { inLoi("thiếu --by <người cấp>"); return 2; }
    if (docTep(TEP_KHOA) !== null) { inLoi(`dừng: đã có tệp khoá ${TEP_KHOA} — thu hồi trước khi cấp khoá khác`); return 1; }
    const hetHan = new Date(bayGio().getTime() + 7 * 86400000).toISOString();
    const r = taoKhoa(by, hetHan);
    const ids = r.loi.match(/khách (\S+) · thoả thuận (\S+) · khoá (\S+)/);
    if (r.ma !== 0 || !/^vnre_live_\S+$/.test(r.khoa) || !ids) { inLoi(`cấp khoá hỏng (mã ${r.ma}); không ghi tệp khoá`); return 1; }
    ghiTep(TEP_KHOA, `${r.khoa}\n`, 0o600);
    ghiTep(TEP_LUOT, JSON.stringify({ ...luot(), khoa: { khach: ids[1], thoa_thuan: ids[2], khoa_id: ids[3], lop: ["L0", "L1", "L2"], het_han: hetHan, cap_luc: bayGio().toISOString() } }, null, 2) + "\n");
    log(`cap-khoa: khoá nội bộ L0,L1,L2 · hết hạn ${hetHan} · mã khoá ${ids[3]} · tệp khoá ${TEP_KHOA} (600, không in)`);
    return 0;
  }

  if (lenh === "thu-hoi") {
    if (!coLoi) { inLoi("từ chối: thu-hoi ghi cloud, cần --da-co-loi-manh"); return 2; }
    const k = luot().khoa;
    if (!k?.khoa_id) { inLoi("không có khoá nào trong luot-6.json"); return 1; }
    const r = await cloud.thuHoi(k.khoa_id, k.khach);
    xoaTep(TEP_KHOA);
    ghiTep(TEP_LUOT, JSON.stringify({ ...luot(), thu_hoi: { luc: bayGio().toISOString(), ...r } }, null, 2) + "\n");
    log(`thu-hoi: khoá ${k.khoa_id} thu hồi ${r?.thu_hoi === true ? "đạt" : "CHƯA"} · khách ${r?.khach} · đã xoá tệp khoá`);
    return r?.thu_hoi === true ? 0 : 1;
  }

  if (lenh === "do") {
    const khoa = (docTep(TEP_KHOA) ?? process.env.VNRE_API_KEY ?? "").trim();
    if (!khoa) { inLoi(`thiếu khoá: ${TEP_KHOA} hoặc VNRE_API_KEY`); return 2; }
    let goi = 0;
    const getApi = async (duong) => {
      goi++;
      const r = await http(`${API}${duong}`, { headers: { Authorization: `Bearer ${khoa}` } });
      if (r.status !== 200) throw new Error(`${duong.split("?")[0]} trả ${r.status}`);
      return r.json();
    };
    const me = (await getApi("/v1/me")).data ?? {};
    log(`do: /v1/me môi trường ${me.environment} · lớp ${(me.layers ?? []).join(",")}`);
    const doHost = chuoiDo(await host());
    if (!doHost.length) { inLoi("không đọc được host nguồn từ máy thu — không soát được, dừng"); return 1; }
    const loi = [];
    const ketQua = {};
    const urls = [];
    for (const kind of KIND) {
      const tong = await cloud.tong(kind);
      const s03 = [];
      let khac = 0, tinTrang = 0;
      for (const off of viTriTrang(tong)) {
        const trang = (await getApi(`/v1/listings?kind=${kind}&limit=${CO_TRANG}&offset=${off}`)).data ?? [];
        tinTrang += trang.length;
        for (const t of trang) {
          loi.push(...soatAnh(t, GOC_THUNG, doHost));
          if (t.originatingSystemName === "S03") s03.push(t);
          else if (Array.isArray(t.media) && t.media.length) { khac++; loi.push(`tin ${t.listingKey}: nguồn ${t.originatingSystemName} có ảnh`); }
          for (const m of Array.isArray(t.media) ? t.media : []) if (typeof m?.mediaUrl === "string") urls.push(m.mediaUrl);
        }
      }
      const coAnhApi = s03.filter((t) => Array.isArray(t.media) && t.media.length);
      const kyVong = new Set(await cloud.coAnh(s03.map((t) => String(t.listingKey))));
      const thieu = s03.filter((t) => kyVong.has(String(t.listingKey)) && !(Array.isArray(t.media) && t.media.length)).length;
      const thua = coAnhApi.filter((t) => !kyVong.has(String(t.listingKey))).length;
      const a = pct(coAnhApi.length, s03.length), e = pct(kyVong.size, s03.length);
      ketQua[kind] = { tong, tin_trang: tinTrang, s03: s03.length, co_anh_api: coAnhApi.length, ty_le_api: +f1(a), co_anh_cloud: kyVong.size, ty_le_ky_vong: +f1(e), thieu, thua, khac_s03_co_anh: khac };
      log(`do: ${kind} · ${SO_TRANG} trang × ${CO_TRANG} = ${tinTrang} tin · S03 ${s03.length} · có ảnh qua API ${coAnhApi.length} (${f1(a)}%) · kỳ vọng từ cloud ${kyVong.size} (${f1(e)}%) · thiếu ${thieu} · thừa ${thua}`);
      if (!coAnhApi.length) loi.push(`${kind}: 0 tin S03 có ảnh qua API`);
      if (Math.abs(a - e) > LECH_TOI_DA) loi.push(`${kind}: lệch API − kỳ vọng ${f1(a - e)} điểm > ${LECH_TOI_DA}`);
    }
    const chon = [...new Set(urls)].map((u) => [createHash("sha256").update(`${HAT}:${u}`).digest("hex"), u]).sort().slice(0, SO_URL_THU).map((x) => x[1]);
    let dat = 0;
    for (const u of chon) {
      const r = await http(u, {});
      const ct = r.headers?.get?.("content-type") ?? "";
      if (r.status === 200 && ct.startsWith("image/webp")) dat++;
      else loi.push(`URL thử ${new URL(u).pathname.split("/").at(-1)}: ${r.status} ${ct}`);
    }
    log(`do: URL thử ${dat}/${chon.length} trả 200 image/webp · soát ${doHost.length} chuỗi host nguồn · lời gọi API ${goi}`);
    ghiTep(TEP_LUOT, JSON.stringify({ ...luot(), do: { luc: bayGio().toISOString(), lop: me.layers ?? null, moi_truong: me.environment ?? null, ket_qua: ketQua, url_thu: { dat, tong: chon.length }, loi_goi_api: goi, loi: loi.length } }, null, 2) + "\n");
    if (!chon.length) loi.push("không có URL ảnh nào để thử");
    for (const l of loi.slice(0, 20)) log(`ĐỎ  ${l}`);
    log(`do: ${loi.length ? `ĐỎ (${loi.length})` : "ĐẠT"}`);
    return loi.length ? 1 : 0;
  }

  if (lenh === "kiem-ket-qua") {
    const tho = docTep(TEP_LUOT);
    if (tho === null) { inLoi(`thiếu ${TEP_LUOT}`); return 2; }
    const loi = [];
    const bam = createHash("sha256").update(tho).digest("hex");
    if (bam !== (d.bam ?? BAM_LUOT_6)) loi.push(`luot-6.json đổi sau lượt đo (băm ${bam.slice(0, 12)}…, ghim ${(d.bam ?? BAM_LUOT_6).slice(0, 12)}…)`);
    const l = JSON.parse(tho);
    const o = l.do ?? {};
    if (o.moi_truong !== "live") loi.push(`môi trường ${o.moi_truong}, không phải live`);
    if (!Array.isArray(o.lop) || o.lop.includes("L3")) loi.push("khoá đo có L3 hoặc không ghi lớp");
    for (const kind of KIND) {
      const k = o.ket_qua?.[kind];
      if (!k) { loi.push(`${kind}: không có kết quả`); continue; }
      log(`kiem-ket-qua: ${kind} · S03 ${k.s03} · có ảnh qua API ${k.co_anh_api} (${k.ty_le_api}%) · kỳ vọng cloud ${k.co_anh_cloud} (${k.ty_le_ky_vong}%) · thiếu ${k.thieu} · thừa ${k.thua} · nguồn khác có ảnh ${k.khac_s03_co_anh}`);
      if (!(k.co_anh_api > 0)) loi.push(`${kind}: 0 tin S03 có ảnh qua API`);
      if (Math.abs(k.ty_le_api - k.ty_le_ky_vong) > LECH_TOI_DA) loi.push(`${kind}: lệch API − kỳ vọng ${f1(k.ty_le_api - k.ty_le_ky_vong)} điểm > ${LECH_TOI_DA}`);
      if (k.khac_s03_co_anh !== 0) loi.push(`${kind}: ${k.khac_s03_co_anh} tin không phải S03 có ảnh`);
    }
    const u = o.url_thu ?? {};
    log(`kiem-ket-qua: URL thử ${u.dat}/${u.tong} trả 200 image/webp · lỗi soát URL (gốc thùng, host nguồn) ${o.loi} · lời gọi API ${o.loi_goi_api} · thu hồi ${l.thu_hoi?.thu_hoi === true ? "đạt" : "CHƯA"}`);
    if (!(u.tong >= SO_URL_THU && u.dat === u.tong)) loi.push(`URL thử ${u.dat}/${u.tong}`);
    if (o.loi !== 0) loi.push(`lượt đo ghi ${o.loi} lỗi`);
    if (!(o.loi_goi_api <= 200)) loi.push(`lời gọi API ${o.loi_goi_api} vượt trần 200`);
    if (l.thu_hoi?.thu_hoi !== true) loi.push("khoá đo chưa thu hồi");
    for (const x of loi) log(`ĐỎ  ${x}`);
    log(`kiem-ket-qua: ${loi.length ? `ĐỎ (${loi.length})` : "ĐẠT"}`);
    return loi.length ? 1 : 0;
  }

  inLoi("dùng: cap-khoa --da-co-loi-manh --by <người cấp> | do | thu-hoi --da-co-loi-manh | kiem-ket-qua");
  return 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  chay(process.argv.slice(2)).then((m) => process.exit(m), (e) => { console.error(`buoc-6: ${e.message}`); process.exit(1); });
}
