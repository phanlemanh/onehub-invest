#!/usr/bin/env node
// bao-cao.mjs <bao-cao|bac-dich-dung|bac-dich-that> — DO5 E5, E10: chạy lệnh báo cáo thật (scripts/bao-cao-ngay.mjs) rồi đọc chữ nó in ra.
// Ghi thật (COMMIT) lên DB của riêng lượt, vì lệnh báo cáo mở kết nối riêng. Bản thử sai chạy trên một cây tạm, không đụng cây đang chấm.
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ghiAnhChup } from "../../../pipeline/bac-du-lieu.mjs";
import { DA_DO, PHUONG, dungNoiCan, ghiPhatBieu, sql194, sqlLui } from "../../../pipeline/tests/noi-can-fixture.mjs";
import { GOC, KhongKetLuan, khoang, phepDo, tepTai } from "./chung.mjs";
import { demRieng } from "./dem-rieng.mjs";

const TAM = mkdtempSync(join(tmpdir(), "do5-bao-cao-"));
process.on("exit", () => rmSync(TAM, { recursive: true, force: true }));
const ngayVn = (lech = 0) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(Date.now() + lech * 864e5));
const ngayChu = (n) => n.split("-").reverse().join("/");
const so = (s) => Number(String(s).replaceAll(".", "").replaceAll(",", "."));
let lanChay = 0;

/** Chạy báo cáo, trả chữ in ra. `homQua` = tệp trạng thái của hôm qua { so, ngu }. */
function chayBaoCao({ goc = GOC, homQua = null } = {}) {
  const dir = join(TAM, `tt-${++lanChay}`);
  mkdirSync(dir);
  if (homQua) writeFileSync(join(dir, `${ngayVn(-1)}.json`), JSON.stringify({ ngay: ngayVn(-1), ...homQua }));
  const r = spawnSync(process.execPath, [join(goc, "scripts/bao-cao-ngay.mjs"), "--state-dir", dir], { encoding: "utf8", env: process.env, maxBuffer: 64 << 20, timeout: 300000 });
  if (r.status !== 0) throw new Error(`lệnh báo cáo thoát ${r.status}: ${(r.stderr || r.stdout).trim().slice(0, 600)}`);
  return r.stdout;
}

/** Cây tạm có bản `scripts/` sửa `thay` = [tệp, từ, thành]; mọi thư mục khác nối về cây đang chấm. */
function cayThu(...thay) {
  const t = mkdtempSync(join(TAM, "cay-"));
  for (const d of readdirSync(GOC)) if (d !== "scripts" && d !== ".git") symlinkSync(join(GOC, d), join(t, d));
  cpSync(join(GOC, "scripts"), join(t, "scripts"), { recursive: true });
  for (const [tep, tu, thanh] of thay) {
    const p = join(t, tep), s = readFileSync(p, "utf8");
    if (s.split(tu).length !== 2) throw new KhongKetLuan(`bản thử: «${tu.slice(0, 60)}» không có đúng một lần trong ${tep}`);
    writeFileSync(p, s.replace(tu, () => thanh));
  }
  return t;
}

/** Bóc số trong chữ báo cáo. */
function boc(md) {
  const o = (id) => {
    const l = md.split("\n").find((x) => x.startsWith(`| ${id} |`));
    if (!l) throw new Error(`báo cáo thiếu dòng ${id}`);
    const [, , , ten, homNay, soVoi, dich, han, tt] = l.split("|").map((x) => x.trim());
    return { ten, homNay, soVoi, dich, han, tt };
  };
  const loai = {};
  for (const m of md.matchAll(/^- (.+?) \((?:đạt từ (B\d)|không đạt)\): ([\d.]+) trên ([\d.]+)$/gm)) loai[m[1]] = [so(m[3]), so(m[4]), m[2] ?? null];
  const ngoai = {};
  const dn = md.match(/^- Không cộng: (.+)$/m);
  for (const x of dn ? dn[1].split(" · ") : []) { const m = x.match(/^(.+) ([\d.]+)$/); ngoai[m[1]] = so(m[2]); }
  return { NS1: o("NS1"), NS1b: o("NS1b"), NS2: o("NS2"), loai, ngoai, chua: md.match(/^- Tin S03 gắn căn chưa được tính: (.+)$/m)?.[1] ?? null,
    cauNgay: md.match(/^- Nối căn vào thang bậc ngày (\S+): số nhảy vì đổi cách đếm/m)?.[1] ?? null, phan: md.includes("### Đạt bậc đích theo khung 08/11") };
}
const chuaNoi = (b) => b.NS1.homNay === "chưa nối" && b.NS1.tt === "chưa nối" && b.phan && !Object.keys(b.loai).length && !Object.keys(b.ngoai).length && b.cauNgay === null;

/** So phần từng loại với kết quả viết trước hay câu đếm riêng; trả các dòng lệch, gọi tên loại. */
function lechLoai(b, mong) {
  const ra = [];
  for (const [ten, [dat, tong]] of Object.entries(mong.loai)) if (b.loai[ten]?.[0] !== dat || b.loai[ten]?.[1] !== tong) ra.push(`lệch ở «${ten}»: báo cáo ${b.loai[ten]?.slice(0, 2).join(" trên ") ?? "không có dòng"}, đúng ${dat} trên ${tong}`);
  for (const [ten, n] of Object.entries(mong.ngoai)) if (b.ngoai[ten] !== n) ra.push(`lệch ở «${ten}»: báo cáo ${b.ngoai[ten] ?? "không có"}, đúng ${n}`);
  const tong = Object.values(mong.loai).reduce((s, [d]) => s + d, 0);
  if (so(b.NS1.homNay) !== tong) ra.push(`lệch ở dòng NS1: báo cáo ${b.NS1.homNay}, đúng ${tong}`);
  return ra;
}

const lui = (c) => c.query(sqlLui());
const ap = (c) => c.query(sql194());
const luiNgayNoi = (c, n) => c.query(`UPDATE ops_audit SET at = at - make_interval(days => $1) WHERE action = 'thang-bac:noi-can'`, [n]);
async function chup(c) { await c.query("BEGIN"); await ghiAnhChup(c); await c.query("COMMIT"); }

/** E5 trên bản chép DB máy thu. */
async function baoCao({ c, can, hang }) {
  await lui(c);
  let b = boc(chayBaoCao());
  can(chuaNoi(b), "(1) chưa áp 194: báo cáo chạy, ghi «chưa nối», không câu ngày nối");

  await ap(c); await chup(c);
  const rieng = await demRieng(c);
  if (!rieng.size) throw new KhongKetLuan("phép đếm riêng ra 0 căn");
  const [{ n: canAnh }] = await hang("SELECT coalesce(sum(n), 0)::int AS n FROM data_level_snapshot WHERE snap_date = current_date AND unit = 'can' AND data_level >= 'B3'");
  const [{ n: gan }] = await hang(`SELECT count(*)::int AS n FROM sale_offer_records r WHERE r.source = 'S03' AND r.retired_at IS NULL
    AND r.offer_id IN (SELECT offer_id FROM offer_unit WHERE muc = 'can')`);
  const trong = new Set([...rieng.values()].flatMap((x) => x.tin));
  const ngoai = (await hang(`SELECT r.offer_id, r.area_m2::float8 AS dt, r.price_vnd::float8 AS gia, r.property_type AS loai, a.region_type AS rt FROM sale_offer_records r
    LEFT JOIN areas a ON a.id = r.area_id WHERE r.source = 'S03' AND r.retired_at IS NULL AND r.offer_id IN (SELECT offer_id FROM offer_unit WHERE muc = 'can')`)).filter((r) => !trong.has(r.offer_id));
  const thieu = { "thiếu diện tích": ngoai.filter((r) => !(r.dt > 0)).length, "thiếu giá": ngoai.filter((r) => !(r.gia > 0)).length, "chưa tới phường": ngoai.filter((r) => r.rt !== "submarket").length,
    "chưa rõ loại nhà": ngoai.filter((r) => !r.loai || r.loai === "unknown").length };
  b = boc(chayBaoCao());
  can(b.cauNgay === ngayChu(ngayVn()), `(2) ngày áp: có câu ngày nối (${b.cauNgay})`);
  can(so(b.NS1b.homNay) === canAnh && canAnh === rieng.size, `«Đơn vị ở B3 trở lên» ${b.NS1b.homNay} = ${canAnh} căn của ảnh = ${rieng.size} căn đếm riêng`);
  can(so(b.NS2.homNay) === gan && gan > 0, `«Tin S03 đã gắn căn» ${b.NS2.homNay} = ${gan}`);
  const dau = `${ngoai.length.toLocaleString("vi-VN")} trên ${gan.toLocaleString("vi-VN")}`;
  can(b.chua?.startsWith(dau) && Object.entries(thieu).every(([t, n]) => (n ? b.chua.includes(`${t} ${n.toLocaleString("vi-VN")}`) : !b.chua.includes(t))), `tin chưa được tính: «${b.chua}», đếm riêng ${dau} ${JSON.stringify(thieu)}`);

  const gocSai = cayThu(["scripts/bao-cao-ngay.mjs", "FROM offer_unit ou JOIN sale_offers o USING (offer_id) WHERE ou.muc = 'can' AND o.source = 'S03'`);", "FROM property_offers ou JOIN sale_offers o USING (offer_id) WHERE o.source = 'S03'`);"]);
  const s = boc(chayBaoCao({ goc: gocSai }));
  can(so(s.NS2.homNay) !== gan, `chiều đỏ: trả nguồn về property_offers → lệch ở «${s.NS2.ten}»: ${s.NS2.homNay}, đúng ${gan}`);

  await luiNgayNoi(c, 7);
  b = boc(chayBaoCao());
  can(b.cauNgay === null && so(b.NS1b.homNay) === canAnh, "(3) ngày thứ tám: không còn câu ngày nối, số vẫn in");

  await lui(c);
  b = boc(chayBaoCao());
  can(chuaNoi(b), "(4) đã lùi: «chưa nối», không câu ngày nối");
  await luiNgayNoi(c, -7);
  const chiSo = cayThu(["scripts/bao-cao-ngay.mjs", "const ngayNoi = r.da_noi ? r.ngay_noi : null;", "r.da_noi = Boolean(r.ngay_noi); const ngayNoi = r.ngay_noi;"]);
  can(!chuaNoi(boc(chayBaoCao({ goc: chiSo }))), "chiều đỏ: bản chỉ đọc ops_audit vẫn nói đã nối sau khi lùi");

  await luiNgayNoi(c, 3); await ap(c);
  b = boc(chayBaoCao());
  can(b.cauNgay === ngayChu(ngayVn()), `(5) áp lại: ngày nối là ngày áp lại (${b.cauNgay}), dù sổ còn dòng cũ hơn ba ngày`);
}

/** Bảng viết trước: [tên, nguồn, loại nhà, có dự án, số nhà]. Cùng mười một đơn vị của noi-can-fixture (căn hộ) và một căn nhà phố ở B4. */
const THEM = [
  ["ch-le", "S03", "apartment", false, null], ["np-b2", "S03", "house", true, null], ["dat-b2", "S03", "land", true, null], ["np-b1", "S03", "house", false, null],
  ["np-so", "S03", "house", true, "12"], ["dat-so", "S03", "land", false, "7"], ["phong", "S03", "room", true, null], ["tm", "S03", "commercial", true, null],
  ["chua-ro", "S03", "unknown", false, null], ["s05-np", "S05", "house", true, null], ["s06-np", "S06", "house", false, null], ["s06-ch", "S06", "apartment", false, null],
];
const MONG = {
  loai: { "căn hộ gắn đúng căn": [1, 3], "căn hộ gắn tới trục": [1, 3], "căn hộ chưa tới trục": [0, 4], "nhà phố, đất có số nhà": [1, 3], "nhà phố, đất không có số nhà": [2, 3],
    "tin đã gắn căn nhưng căn chưa được tính": [0, 2] },
  ngoai: { "loại nhà khung không đặt bậc": 3, S05: 1, S06: 2 }, ns1b: 4, ns2: 7, chua: "2 trên 7 — thiếu diện tích 1 · loại nhà do máy ghi tạm 1",
};
async function dungBang(c) {
  const q = async (sql, p = []) => (await c.query(sql, p)).rows;
  const { o, bai, can } = await dungNoiCan(c);
  const [{ id: nut }] = await q("SELECT id::text FROM asset_nodes WHERE slug = 'oug-thu'");
  await ghiPhatBieu(c, bai.toa, "project_node_id", nut, "do5");   // tin căn hộ mới tới toà mà đã ở B2
  for (const [ten, nguon, loai, duAn, soNha] of THEM) {
    await q(`INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen, post_ids, source, property_type, price_vnd, area_m2, area_id, offer_status, street_number)
      VALUES ($1, 'sale', now(), now(), $2, $3, $4, 2000000000, 50, $5, 'active', $6)`, [`do5-${ten}`, [`do5-${ten}-1`], nguon, loai, PHUONG, soNha]);
    if (!duAn) continue;
    await q(`INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at)
      VALUES ('Property', $1, 'project_node_id', $2, 'inferred', 'e1_rule', 'do5@1', 'do5', '{}', now())`, [`${nguon}:do5-${ten}-1`, nut]);
  }
  // Căn nhà phố ở B4: trục S1 tầng 9.
  const [{ stack_key: s1, building_key: toa, upi }] = await q("SELECT u.stack_key, u.building_key, b.upi FROM units u JOIN buildings b USING (building_key) WHERE u.unit_key = $1", [can["can-tra-tang"]]);
  const u9 = can["can-tra-tang"].replace(/.$/, "9");
  await q(`INSERT INTO units (unit_key, building_key, stack_key, floor, sub_id, catalog_tier) VALUES ($1, $2, $3, '9', $3 || ':9', 'xac_minh')`, [u9, toa, s1]);
  await q(`INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen, post_ids, source, property_type, price_vnd, area_m2, area_id, offer_status, field_provenance)
    VALUES ('do5-np-can', 'sale', now(), now(), '{do5-np-can-1}', 'S03', 'house', 9000000000, 80, $1, 'active', $2)`, [PHUONG, DA_DO]);
  await ghiPhatBieu(c, "do5-np-can-1", "universal_property_id", upi, "ghep-toa-cot");
  await ghiPhatBieu(c, "do5-np-can-1", "universal_property_sub_id", `${s1}:9`, "ghep-can-ma", { unit: u9 });
  await q("DELETE FROM history_transactional WHERE resource_record_key = ANY ($1)", [[...Object.values(o), "do5-np-can"]]);
}

/** E10 trên DB trống dựng theo bảng viết trước. */
async function bacDichDung({ c, can, hang }) {
  await c.query("BEGIN"); await dungBang(c); await c.query("COMMIT");
  await chup(c);
  const cachCu = { so: { NS1: 9, NS1b: 1, NS2: 9 }, ngu: {} };
  const cachMoi = { so: { NS1: 3, NS1b: 1, NS2: 5 }, ngu: { cachDem: { NS1: "khung-0811", NS2: "offer_unit" } } };
  let b = boc(chayBaoCao({ homQua: cachCu }));
  for (const l of lechLoai(b, MONG)) can(false, l);
  can(!lechLoai(b, MONG).length, `(1) ${Object.keys(MONG.loai).length + Object.keys(MONG.ngoai).length} loại bằng số viết trước, tổng đạt ${b.NS1.homNay}`);
  const [{ n: b5 }] = await hang("SELECT count(*)::int AS n FROM unit_data_level() WHERE data_level = 'B5'");
  can(b5 === 1, "có đúng một căn ở B5 trong bảng dựng");
  can(so(b.NS1b.homNay) === MONG.ns1b && so(b.NS2.homNay) === MONG.ns2 && b.chua === MONG.chua, `NS1b ${b.NS1b.homNay}, NS2 ${b.NS2.homNay}, chưa được tính «${b.chua}»`);

  const mt = JSON.parse(tepTai(null, "scripts/bao-cao-ngay/muc-tieu.json")).chi_so.NS1;
  can(mt.ten.includes("khung 08/11") && mt.dich === null && mt.han === null, `(3) muc-tieu.json: «${mt.ten}», đích ${mt.dich}, hạn ${mt.han}`);
  can(b.NS1.ten.includes("khung 08/11") && /theo dõi/.test(b.NS1.tt) && !/đạt đích|trượt|chưa đạt/.test(b.NS1.tt), `báo cáo không chấm dòng ấy: «${b.NS1.tt}»`);

  can(b.cauNgay === ngayChu(ngayVn()) && b.NS1.soVoi === "—" && b.NS2.soVoi === "—", `(4) ngày nối: có câu đổi cách đếm, không so với số cũ (NS1 «${b.NS1.soVoi}», NS2 «${b.NS2.soVoi}»)`);
  can(b.NS1b.soVoi.startsWith("+3"), `NS1b không đổi cách đếm nên vẫn so («${b.NS1b.soVoi}»)`);
  await luiNgayNoi(c, 1);
  b = boc(chayBaoCao({ homQua: cachMoi }));
  can(b.cauNgay !== null && b.NS1.soVoi.startsWith("+2") && b.NS2.soVoi.startsWith("+2"), `ngày thứ hai: có biến động (NS1 «${b.NS1.soVoi}», NS2 «${b.NS2.soVoi}»)`);
  await luiNgayNoi(c, 6);
  b = boc(chayBaoCao({ homQua: cachMoi }));
  can(b.cauNgay === null && !lechLoai(b, MONG).length, "ngày thứ tám: hết câu ấy, số giữ nguyên");

  // Chiều đỏ: mỗi bản thử phải lệch ở đúng loại.
  const L = "scripts/lib/bao-cao-ngay.mjs";
  for (const [ten, tu, thanh, loai] of [
    ["nhận mọi tin căn hộ ở B2", `muc === "truc" && status === "gan" ? "can-ho-toi-truc" : "can-ho-chua-toi-truc"`, `"can-ho-toi-truc"`, "căn hộ chưa tới trục"],
    ["cộng S06", `if (source === "S06") return "s06";`, "", "S06"],
    ["coi tin có số nhà ở B2 là đạt", `{ ten: "nhà phố, đất có số nhà", tu: 4 }`, `{ ten: "nhà phố, đất có số nhà", tu: 2 }`, "nhà phố, đất có số nhà"],
    ["hạ căn hộ đúng căn xuống B3", `{ ten: "căn hộ gắn đúng căn", tu: 5 }`, `{ ten: "căn hộ gắn đúng căn", tu: 3 }`, "căn hộ gắn đúng căn"],
  ]) {
    const l = lechLoai(boc(chayBaoCao({ goc: cayThu([L, tu, thanh]) })), MONG);
    can(l.some((x) => x.startsWith(`lệch ở «${loai}»`)), `chiều đỏ «${ten}»: ${l.join(" | ") || "không lệch"}`);
  }

  await lui(c);
  can(chuaNoi(boc(chayBaoCao({ homQua: cachMoi }))), "(5) đã lùi: «chưa nối», không số nào của khung");

  // (6) Ca đã ký: chỉ một dòng kỳ vọng đổi, và chỉ ở số NS1.
  const [tu, toi] = khoang(), T = "scripts/bao-cao-ngay.test.mjs";
  const dong = (s) => s.split("\n").filter((x) => x.trim() && !/^import /.test(x));
  const moi = dong(tepTai(toi, T)), con = new Map();
  for (const l of moi) con.set(l, (con.get(l) ?? 0) + 1);
  const mat = dong(tepTai(tu, T)).filter((l) => { const n = con.get(l) ?? 0; if (n) con.set(l, n - 1); return !n; });
  const thay = mat[0]?.replace("{ NS1: 5, NS1b: 5 }", "{ NS1: 2, NS1b: 5 }");
  can(mat.length === 1 && thay !== mat[0] && moi.includes(thay), `(6) so với ${tu.slice(0, 9)}: ${mat.length} dòng cũ đổi, chỉ NS1 từ 5 thành 2`);
  const r = spawnSync(process.execPath, ["--test", "--test-reporter=spec", "--test-name-pattern=TB-AC-6|DO5", join(GOC, T)], {
    encoding: "utf8", cwd: GOC, timeout: 120000,
    env: { ...process.env, DATABASE_URL: "postgres://khong:khong@127.0.0.1:1/khong" },   // tệp kiểm mở kết nối lúc nạp, chỉ đóng trong ca bị bộ lọc tên bỏ qua: có DB là treo
  });
  can(r.status === 0 && /TB-AC-6/.test(r.stdout) && Number(r.stdout.match(/^ℹ pass (\d+)/m)?.[1]) > 0, `nhóm TB-AC-6 và nhóm DO5: ${r.stdout.match(/^ℹ pass \d+/m)?.[0]} · ${r.stdout.match(/^ℹ fail \d+/m)?.[0]}`);
}

/** E10 (2): bản chép DB máy thu, so với một câu SQL viết riêng, không gọi mã báo cáo. */
async function bacDichThat({ c, can, hang }) {
  await lui(c); await ap(c);
  const [{ l: toi }] = await hang("SELECT max(last_seen)::text AS l FROM sale_offer_records WHERE source = 'S03'");
  const r = await hang(`
    WITH u AS MATERIALIZED (SELECT * FROM data_level_units()), g AS MATERIALIZED (SELECT offer_id, muc, status FROM offer_unit),
    x AS (SELECT u.data_level AS b, CASE
        WHEN u.source IN ('S05', 'S06') THEN u.source
        WHEN u.unit = 'tin_le' AND g.muc = 'can' THEN 'tin đã gắn căn nhưng căn chưa được tính'
        WHEN u.property_type = 'apartment' AND u.unit = 'can' THEN 'căn hộ gắn đúng căn'
        WHEN u.property_type = 'apartment' AND g.muc = 'truc' AND g.status = 'gan' THEN 'căn hộ gắn tới trục'
        WHEN u.property_type = 'apartment' THEN 'căn hộ chưa tới trục'
        WHEN u.property_type IN ('house', 'land') AND (u.unit = 'can' OR btrim(coalesce(s.street_number, '')) <> '') THEN 'nhà phố, đất có số nhà'
        WHEN u.property_type IN ('house', 'land') THEN 'nhà phố, đất không có số nhà' ELSE 'loại nhà khung không đặt bậc' END AS loai
      FROM u LEFT JOIN g ON g.offer_id = substr(u.unit_key, 5) LEFT JOIN sale_offer_records s ON s.offer_id = substr(u.unit_key, 5))
    SELECT loai, count(*)::int AS tong, count(*) FILTER (WHERE (loai = 'căn hộ gắn đúng căn' AND b = 'B5') OR (loai = 'nhà phố, đất có số nhà' AND b IN ('B4', 'B5'))
        OR (loai IN ('căn hộ gắn tới trục', 'nhà phố, đất không có số nhà') AND b >= 'B2'))::int AS dat FROM x GROUP BY 1`);
  const cua = (t) => r.find((x) => x.loai === t) ?? { dat: 0, tong: 0 };
  const mong = { loai: Object.fromEntries(Object.keys(MONG.loai).map((t) => [t, [cua(t).dat, cua(t).tong]])), ngoai: Object.fromEntries(Object.keys(MONG.ngoai).map((t) => [t, cua(t).tong])) };
  if (!r.some((x) => x.tong)) throw new KhongKetLuan("mọi ô ra 0");
  const b = boc(chayBaoCao());
  console.log(`bản chép tới ${toi}`);
  for (const [t, [d, n]] of Object.entries(mong.loai)) console.log(`  ${t}: SQL riêng ${d} trên ${n} · báo cáo ${b.loai[t]?.slice(0, 2).join(" trên ") ?? "không có"}`);
  for (const [t, n] of Object.entries(mong.ngoai)) console.log(`  ${t}: SQL riêng ${n} · báo cáo ${b.ngoai[t] ?? "không có"}`);
  const l = lechLoai(b, mong);
  for (const x of l) can(false, x);
  can(!l.length, `(2) bản chép: mọi loại khớp, tổng đạt ${b.NS1.homNay}`);
}

const PHAN = { "bao-cao": baoCao, "bac-dich-dung": bacDichDung, "bac-dich-that": bacDichThat };
const phan = process.argv[2];
if (!PHAN[phan]) { console.log("bao-cao.mjs: phần phải là bao-cao, bac-dich-dung hoặc bac-dich-that"); process.exit(2); }
await phepDo(phan, PHAN[phan]);
