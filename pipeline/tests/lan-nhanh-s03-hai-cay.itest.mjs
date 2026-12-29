// lan-nhanh-s03-hai-cay.itest.mjs — PL22 Việc 4 (E1, E4): lượt nhanh so với MÃ TRƯỚC VÒNG chạy từ cây riêng, trên hai DB giống nhau.
// Chỉ chạy qua probe (dựng cây đối chứng, cụm dùng một lần):  bash _acceptance/duong-theo-tung-tin/probes/db.sh PL22-AC-1 [--nhap]
// So trọn tin, phát biểu (cả dòng đã rút), lịch sử giá, sổ bài ảnh, thẻ duyệt; trừ field_provenance, mã dòng dãy số và giờ đồng hồ của lượt.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";

import pg from "pg";

const URL_DB = process.env.DATABASE_URL ?? "";
const CAY_CU = process.env.PL22_CAY_CU ?? "";
const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const DIR = mkdtempSync(path.join(realpathSync(tmpdir()), "pl22-hai-cay-"));
const DB_LUOT = new URL(URL_DB || "postgres://x/x").pathname.slice(1);
const MAU = "pl22_hc_mau";
const BAT_DAU = Date.now() - 60_000; // giờ sau mốc này là giờ của lượt, không phải giờ của dữ liệu
const url = (db) => { const u = new URL(URL_DB); u.pathname = `/${db}`; return u.href; };

async function voi(db, fn) {
  const c = new pg.Client({ connectionString: url(db) });
  await c.connect();
  try { return await fn(c); } finally { await c.end(); }
}
let soDb = 0;
/** DB bản sao; DB nguồn phải không có ai nối vào. */
async function nhan(nguon) {
  const ten = `pl22_hc_${++soDb}`;
  await voi("postgres", (c) => c.query(`CREATE DATABASE ${ten} TEMPLATE ${nguon}`));
  return ten;
}

/** Bản chép pipeline/ của một cây, sửa từng chỗ; chỗ sửa phải khớp đúng một lần, không thì ca chiều đỏ không đo gì. */
function cayPha(goc, ten, sua) {
  const dich = path.join(DIR, ten);
  cpSync(path.join(goc, "pipeline"), path.join(dich, "pipeline"), { recursive: true, filter: (f) => !/\/pipeline\/(node_modules|logs)(\/|$)/.test(f) });
  cpSync(path.join(goc, "db/migrations"), path.join(dich, "db/migrations"), { recursive: true });
  symlinkSync(realpathSync(path.join(goc, "pipeline/node_modules")), path.join(dich, "pipeline/node_modules"));
  for (const [tep, tim, thay] of sua) {
    const p = path.join(dich, tep);
    const chu = readFileSync(p, "utf8");
    assert.equal(chu.split(tim).length, 2, `${ten}: ${tep} phải có đúng một chỗ «${tim}»`);
    writeFileSync(p, chu.replace(tim, () => thay));
  }
  return dich;
}

function chay(cay, lenh, db, them = {}) {
  const env = { ...process.env, DATABASE_URL: url(db), ...them };
  for (const k of Object.keys(env)) if (/^(SUPABASE_|SYNC_|CLOUD_)/.test(k)) delete env[k];
  return new Promise((ok, hong) => {
    execFile(process.execPath, [path.join(cay, "pipeline", lenh[0]), ...lenh.slice(1)], { cwd: path.join(cay, "pipeline"), env, maxBuffer: 64e6 }, (e, ra, loi) => {
      if (e) return hong(new Error(`${lenh.join(" ")} hỏng: ${loi.slice(-1500)}`));
      // Bước sau nạp hỏng chỉ in cảnh báo; hỏng ở cả hai bên thì hai DB vẫn bằng nhau, nên phải đỏ ở đây.
      if (/JOB WARN/.test(ra + loi)) return hong(new Error(`bước sau nạp hỏng: ${(ra + loi).match(/JOB WARN.*/)[0]}`));
      ok(ra);
    });
  });
}
let CAY_MOI;
const chayCu = (db, cay = CAY_CU) => chay(cay, ["transform-zalo.mjs"], db);
const chayMoi = (db, cay = CAY_MOI, them) => chay(cay, ["lan-nhanh-s03.mjs", "luot"], db, them);

const BO_COT = new Set(["id", "field_provenance", "assertion_ids"]);
const chuan = (v) => {
  if (Array.isArray(v)) return v.map(chuan);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).filter(([k]) => !BO_COT.has(k)).map(([k, x]) => [k, chuan(x)]));
  return typeof v === "string" && /^\d{4}-\d\d-\d\d[T ]\d\d:/.test(v) && Date.parse(v) >= BAT_DAU ? "GIỜ LƯỢT" : v;
};
const BANG = [["tin", "sale_offer_records", "offer_id", "WHERE source = 'S03'"], ["pb", "field_assertions", "subject_key", ""],
  ["ls", "history_transactional", "resource_record_key", ""], ["anh", "s03_image_post_reads", "post_id", ""], ["the", "review_queue", "id", ""]];
/** khoá «bảng:mã» → các dòng đã chuẩn hoá, xếp thứ tự. */
const chup = (db) => voi(db, async (c) => {
  const m = new Map();
  for (const [ten, bang, khoa, dk] of BANG) {
    for (const { k, j } of (await c.query(`SELECT ${khoa}::text AS k, to_jsonb(t) AS j FROM ${bang} t ${dk}`)).rows) {
      const kk = `${ten}:${ten === "the" ? "" : k}`;
      (m.get(kk) ?? m.set(kk, []).get(kk)).push(JSON.stringify(chuan(j)));
    }
  }
  for (const v of m.values()) v.sort();
  return m;
});
const khac = (a, b) => [...new Set([...a.keys(), ...b.keys()])].filter((k) => JSON.stringify(a.get(k)) !== JSON.stringify(b.get(k))).sort();
const moTa = (a, b, ds) => ds.slice(0, 3).map((k) => `${k}\n   cũ  ${a.get(k)}\n   mới ${b.get(k)}`).join("\n");
const xmin = (db) => voi(db, async (c) => new Map((await c.query("SELECT offer_id, xmin::text AS x, post_ids FROM sale_offer_records WHERE source = 'S03'")).rows.map((r) => [r.offer_id, r])));
const tinCuaBai = async (db, bai) => (await voi(db, (c) => c.query("SELECT offer_id FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL AND $1 = ANY (post_ids)", [bai]))).rows.map((r) => r.offer_id);

const CAN = "Bán căn hộ chung cư 2 phòng ngủ 71.3m2 giá 3.95 tỷ Phường Thử Nhất";
const them = (id, nguoi, text, luc, { nhom = "g1", tep = null } = {}) => (c) => c.query(
  `INSERT INTO stg_zalo_posts (post_id, snapshot_id, agent_id, group_name, author_hash, text, posted_at, captured_at, sender_id, sender_name, conversation_id, media_files)
   VALUES ($1, 'pl22-thu', 'openclaw-hook', 'Nhóm PL22', 'agent-pl22', $2, $3, $3, $4, 'Người thử', $5, $6)`,
  [id, text, luc, nguoi, nhom, tep && JSON.stringify([{ sha256: tep }])]);
const sua = (id, text) => (c) => c.query("UPDATE stg_zalo_posts SET text = $2 WHERE post_id = $1", [id, text]);
const congTac = (action, bat) => (c) => c.query("INSERT INTO ops_audit (actor, action, env, detail) VALUES ('test:pl22', $1, 'local', $2)", [action, JSON.stringify({ bat, ly_do: "thử" })]);

async function gieo(c) {
  await congTac("phat-bieu:cat-chuyen", true)(c);
  await c.query("INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('pl22-thu', 'hanoi', 's03-thu', '{}')");
  await c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code, meta) VALUES ('pl22-m', NULL, 'market', 'Tỉnh PL22', 'vn', '{}'),
    ('pl22-m-thu-nhat', 'pl22-m', 'submarket', 'Phường Thử Nhất', 'vn', '{"source":"osm-phuong"}'),
    ('pl22-m-thu-hai', 'pl22-m', 'submarket', 'Phường Thử Hai', 'vn', '{"source":"osm-phuong"}')`);
  await c.query("UPDATE s03_image_read_switch SET enabled = true, from_date = NULL");
  // Danh bạ một toà, một trục, một căn và thẻ nhóm g2 trỏ dự án: các bước sau nạp có tin để gắn, và tin nhận phường kế thừa từ dự án.
  const [toa, truc, can] = ["bld", "stk", "unt"].map((t) => `${t}_${"0".repeat(25)}1`);
  const { rows: [{ id: duAn }] } = await c.query(
    `INSERT INTO asset_nodes (node_type, name, slug, area_ids) VALUES ('project', 'Dự án PL22', 'vinhomes-ocean-park-1', '{pl22-m-thu-hai}')
     ON CONFLICT (slug) DO UPDATE SET area_ids = EXCLUDED.area_ids RETURNING id`);
  await c.query("INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1, $2, 'urn:vnre:upi:1:VN:VN-HN:' || $1, 'VN-HN', 'xac_minh')", [toa, duAn]);
  await c.query("INSERT INTO stacks (stack_key, building_key, catalog_tier) VALUES ($1, $2, 'xac_minh')", [truc, toa]);
  await c.query("INSERT INTO units (unit_key, building_key, stack_key, floor, sub_id, catalog_tier) VALUES ($1, $2, $3, '3', $3 || ':3', 'xac_minh')", [can, toa, truc]);
  await c.query("INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, 'ten', 'S10', 'S16'), ($2, 'ma_nguon', 'thu/S10/12', 'S16')", [toa, truc]);
  await c.query("INSERT INTO group_address_cards (group_key, status, project_node_ids) VALUES ('g2', 'da_duyet', ARRAY[$1]::bigint[])", [duAn]);
  for (const f of [
    them("a1", "u1", CAN, "2026-12-01T03:00:00Z"), them("a2", "u2", CAN, "2026-12-01T04:00:00Z", { nhom: "g2" }),
    them("b1", "u3", "Bán căn hộ chung cư 3 phòng ngủ 88.1m2 giá 5.15 tỷ", "2026-12-01T05:00:00Z"),
    them("c1", "u4", "Cho thuê căn hộ 1 phòng ngủ 45m2 giá 12 triệu/tháng Phường Thử Hai", "2026-12-01T06:00:00Z", { nhom: "g2" }),
    them("d1", "u5", "Bán căn hộ S10.0312 2 phòng ngủ 60m2 giá 3.1 tỷ", "2026-12-01T07:00:00Z", { nhom: "g2" }),
    them("e1", "u6", "Bán tập thể 2 phòng ngủ 50m2 giá 2.1 tỷ", "2026-12-01T08:00:00Z", { nhom: "g2" }),
    them("h1", "u8", "Bán căn hộ chung cư 4 phòng ngủ 120m2 giá 8.2 tỷ", "2026-12-01T09:00:00Z", { nhom: "g2" }),
    them("h2", "u8", "Bán căn hộ chung cư 4 phòng ngủ 121m2 giá 8.9 tỷ", "2026-12-01T10:00:00Z", { nhom: "g2" }),
    them("i1", "u9", "", "2026-12-01T11:00:00Z", { nhom: "g2", tep: "a".repeat(64) }),
  ]) await f(c);
}

/** Hai DB cùng nền, mỗi bên đã chạy một lượt bằng mã của mình. */
async function hai(gom, { cu, moi } = {}) {
  const n = await nhan(MAU);
  await voi(n, async (c) => {
    await gieo(c);
    if (gom === "bat") { await congTac("gom-tin:hai-tang", true)(c); await congTac("gom-tin:doi-gia", true)(c); }
  });
  const d = { cu: await nhan(n), moi: n };
  await Promise.all([chayCu(d.cu, cu), chayMoi(d.moi, moi)]);
  return d;
}
/** Áp cùng một thay đổi lên hai DB rồi chạy mỗi bên một lượt. Mốc phân xử dời lên trước, để biên hai giờ không che việc tìm thiếu tin. */
async function buoc(d, doi, { cu, moi, env } = {}) {
  await voi(d.moi, (c) => c.query(`UPDATE cloud_sync_ledger_meta SET v = jsonb_set(v::jsonb, '{moc}', to_jsonb(clock_timestamp() + interval '2 hours'))::text WHERE k = 's03_phan_xu'`));
  for (const db of [d.cu, d.moi]) await voi(db, (c) => doi(c));
  const [truoc, x0] = [await chup(d.moi), await xmin(d.moi)];
  await Promise.all([chayCu(d.cu, cu), chayMoi(d.moi, moi, env)]);
  const [a, b, x1] = [await chup(d.cu), await chup(d.moi), await xmin(d.moi)];
  const tinDoi = khac(truoc, b).filter((k) => k.startsWith("tin:")).map((k) => k.slice(4));
  const pbDoi = khac(truoc, b).filter((k) => k.startsWith("pb:"));
  const baiDoi = new Set(pbDoi.map((k) => k.slice("pb:S03:".length)));
  // Tin có phát biểu đổi được phân xử lại nên dòng có thể ghi lại dù mọi cột bằng cũ (chỉ xuất xứ đổi); tin khác thì không.
  const ghiLai = [...x1].filter(([id, r]) => x0.has(id) && x0.get(id).x !== r.x && !tinDoi.includes(id) && !(r.post_ids ?? []).some((p) => baiDoi.has(p))).map(([id]) => id);
  return { a, b, lech: khac(a, b), tinDoi, pbDoi, ghiLai };
}
/** soTin: 0 không tin nào đổi · 1 phải có tin đổi · "phat-bieu" phải có phát biểu đổi (thẻ nhóm chỉ ghi phát biểu, không ghi cột của tin). */
function bang(r, soTin) {
  assert.deepEqual(r.lech, [], `lệch mã trước vòng:\n${moTa(r.a, r.b, r.lech)}`);
  if (soTin === "phat-bieu") assert.ok(r.pbDoi.length > 0, "không phát biểu nào đổi, ca không đo gì");
  else if (soTin === 0) assert.deepEqual(r.tinDoi, [], "ca này không tin nào được đổi");
  else assert.ok(r.tinDoi.length > 0, "không tin nào đổi, ca không đo gì");
  assert.deepEqual(r.ghiLai, [], "tin không đổi phải giữ nguyên xmin");
}

before(async () => {
  assert.ok(URL_DB && CAY_CU, "chạy qua probes/db.sh: thiếu DATABASE_URL hay PL22_CAY_CU");
  assert.match(DB_LUOT, /^oneinvest_suite_/, "chỉ chạy trên cụm dùng một lần");
  CAY_MOI = cayPha(GOC, "moi", []);
  // Phiên nền của cụm (tiện ích chạy lịch) giữ DB lượt nên không chép thẳng được: ngắt phiên, chép một bản mẫu rồi khoá kết nối vào mẫu.
  await voi("postgres", async (c) => {
    await c.query("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND pid <> pg_backend_pid()", [DB_LUOT]);
    await c.query(`CREATE DATABASE ${MAU} TEMPLATE "${DB_LUOT}"`);
    await c.query(`ALTER DATABASE ${MAU} WITH ALLOW_CONNECTIONS false`);
  });
});
after(() => rmSync(DIR, { recursive: true, force: true }));

const BUOC_E1 = [
  ["mo-moi", them("n1", "u10", "Bán căn hộ chung cư 1 phòng ngủ 47.5m2 giá 2.35 tỷ", "2026-12-02T03:00:00Z"), 1],
  ["nhap-vao", them("a3", "u1", CAN, "2026-12-02T04:00:00Z"), 1],
  ["noi-hai-tin", sua("h2", "Bán căn hộ chung cư 4 phòng ngủ 120m2 giá 8.2 tỷ"), 1],
  ["doi-gia", async (c) => {
    await sua("c1", "Cho thuê căn hộ 1 phòng ngủ 45m2 giá 13 triệu/tháng Phường Thử Hai")(c);
    await them("d2", "u5", "Bán căn hộ S10.0312 2 phòng ngủ 60m2 giá 2.95 tỷ", "2026-12-02T07:00:00Z", { nhom: "g2" })(c);
  }, 1],
  ["tin-nghi", sua("n1", "Chúc cả nhà ngày mới vui vẻ"), 1],
  ["khong-thanh-tin", them("k1", "u11", "Chúc cả nhà cuối tuần vui vẻ", "2026-12-02T09:00:00Z"), 0],
];
for (const gom of ["tat", "bat"]) {
  test(`PL22-AC-1/gom-${gom}: sáu ca, lượt nhanh bằng mã trước vòng`, async (t) => {
    const d = await hai(gom);
    const [a, b] = [await chup(d.cu), await chup(d.moi)];
    assert.deepEqual(khac(a, b), [], `lượt đầu lệch:\n${moTa(a, b, khac(a, b))}`);
    assert.ok([...b.keys()].filter((k) => k.startsWith("tin:")).length >= 6, "nền phải có ít nhất sáu tin");
    const luat = new Set([...b].filter(([k]) => k.startsWith("pb:")).flatMap(([, v]) => v.map((x) => JSON.parse(x).rule_id)));
    for (const r of ["ghep-toa-cot", "ghep-can-ma"]) assert.ok(luat.has(r), `nền phải có tin gắn bằng ${r}, không thì các bước sau nạp không được đo: ${[...luat]}`);
    for (const [ten, doi, so] of BUOC_E1) await t.test(`PL22-AC-1/gom-${gom}/${ten}: bằng nhau`, async () => bang(await buoc(d, doi), so));
  });
}

test("PL22-AC-1/do-bo-sot: lượt nhanh bỏ sót một tin đổi giá thì phép so nêu đúng mã tin ấy", async () => {
  const pha = cayPha(GOC, "bo-sot", [["pipeline/lib/ghi-phan-doi.mjs", "for (const r of rows) ra.add(r.offer_id);", "for (const r of rows) if (r.offer_id !== process.env.PL22_BO) ra.add(r.offer_id);"]]);
  const d = await hai("tat");
  const [id] = await tinCuaBai(d.moi, "c1");
  const r = await buoc(d, BUOC_E1[3][1], { moi: pha, env: { PL22_BO: id } });
  assert.deepEqual(r.lech.filter((k) => k.startsWith("tin:")), [`tin:${id}`]);
});

test("PL22-AC-1/do-ham-chung: lỗi trong hàm dùng chung của mã mới thì phép so đỏ", async () => {
  const pha = cayPha(GOC, "ham-chung", [["pipeline/transform-zalo.mjs", "pr.pricePerm2Vnd = Math.round(pr.priceVnd / pr.areaM2);", "pr.pricePerm2Vnd = Math.round(pr.priceVnd / pr.areaM2) + 1;"]]);
  const d = await hai("tat", { moi: pha });
  const lech = khac(await chup(d.cu), await chup(d.moi)).filter((k) => k.startsWith("tin:"));
  assert.ok(lech.length > 0, "bên đối chứng đang dùng chung mã với bên mới");
});

const NHAN = (c) => c.query(
  `INSERT INTO silver_labels (source_code, post_id, text_hash, model, prompt_version, listing_intent, kind, json_ok, run_id, probabilities, labeled_at)
   VALUES ('S03', 'i1', 'h', 'm-thu', 'dg3-s03-v3', 'offer', 'sale', true, 'r', $1, '2026-12-02T10:00:00Z')`,
  [JSON.stringify({ o: { kind: { v: "sale" }, price_min_vnd: { v: 4_200_000_000 }, bedrooms: { v: 2 }, area_m2: { v: 66 } } })]);
const DOI_TEN_XA = (c) => c.query(`UPDATE areas SET name = 'Phường Đổi Tên', meta = meta || jsonb_build_object('ten_cu', name) WHERE id = 'pl22-m-thu-nhat'`);
const LUAT_MOI = [["pipeline/transform-zalo.mjs", "/(căn hộ|chung cư|chcc|studio)/iu", "/(căn hộ|chung cư|chcc|studio|tập thể)/iu"],
  ["pipeline/transform-zalo.mjs", 'LOAI_HINH_VERSION = "transform-zalo@sl1"', 'LOAI_HINH_VERSION = "transform-zalo@sl1-thu"']];

test("PL22-AC-2/doi-dau-vao: đổi thứ khác bài mới, lượt nhanh kế vẫn bằng mã trước vòng", async (t) => {
  const d = await hai("tat");
  const luat = { cu: cayPha(CAY_CU, "luat-cu", LUAT_MOI), moi: cayPha(GOC, "luat-moi", LUAT_MOI) };
  for (const [ten, doi, cay, so = 1] of [
    ["the-nhom", (c) => c.query(`INSERT INTO group_address_cards (group_key, status, project_node_ids, area_id, province_area_id, decided_by, decided_at)
        SELECT 'g1', 'da_duyet', project_node_ids, 'pl22-m-thu-hai', 'pl22-m', 'test', '2026-12-02T08:00:00Z' FROM group_address_cards WHERE group_key = 'g2'`), undefined, "phat-bieu"],
    // Trước ten-xa: a1 và a2 chung tin nhờ cùng phường, bật gom hai tầng thì tách theo người; đổi tên phường trước thì chúng đã tách sẵn.
    ["cong-tac-gom", congTac("gom-tin:hai-tang", true)],
    ["ten-xa", DOI_TEN_XA],
    ["ban-luat", async () => {}, luat],
    ["nhan-doc-gop", NHAN, luat],
  ]) await t.test(`PL22-AC-2/${ten}: bằng nhau và có thứ đổi`, async () => bang(await buoc(d, doi, cay), so));
});

test("PL22-AC-2/do-ten-xa: lượt nhanh dùng danh sách xã của lượt trước thì đỏ", async () => {
  const pha = cayPha(GOC, "xa-cu", [["pipeline/lib/osm.mjs", "`SELECT id, name, parent_id FROM areas", "`SELECT id, coalesce(meta->>'ten_cu', name) AS name, parent_id FROM areas"]]);
  const d = await hai("tat");
  const [id] = await tinCuaBai(d.moi, "a1");
  const r = await buoc(d, DOI_TEN_XA, { moi: pha });
  assert.ok(r.lech.includes(`tin:${id}`), "tin có phường đổi tên phải lệch");
});
