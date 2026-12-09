// noi-du-an-nguon.itest.mjs — DA3 bang-noi-ma-du-an AC-3..AC-6 trên DB của riêng lượt (bản chép DB máy thu do db/db-thu.sh dựng).
// Chạy: bash ../db/db-thu.sh oneinvest_suite_ndn --chay node --test tests/noi-du-an-nguon.itest.mjs
// Mỗi ca chạy trong một giao dịch ngoài và lùi khi xong (lệnh dùng giaoDich 'ngoai' = savepoint), nên các ca không ảnh hưởng nhau.
import { strict as assert } from "node:assert";
import { after, before, test } from "node:test";

import pg from "pg";

import { apThe, daoLuat, dungThe, GHI_CHU_CON_CHA, luatCua, tenLuat, vietThe } from "../noi-du-an-nguon.mjs";
import { duoiDuAn, NOI_DU_AN_S16 } from "../lib/s16-danh-muc.mjs";
import { bamKetCuc, docNoiSan, docNut, xepNga } from "../lib/khop-du-an.mjs";
import { docBanGhi, docVung } from "../lib/ban-ghi-nguon.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) {
  throw new Error("noi-du-an-nguon.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*, không chạy trên oneinvest");
}
const c = new pg.Client({ connectionString: DB_URL });
before(() => c.connect());
after(() => c.end());

async function trongGiaoDich(fn) {
  await c.query("BEGIN");
  try { await fn(); } finally { await c.query("ROLLBACK"); }
}
const dem = async (bang, where = "true", p = []) => Number((await c.query(`SELECT count(*) FROM ${bang} WHERE ${where}`, p)).rows[0].count);
const bam = async (sql) => (await c.query(`SELECT md5(coalesce(string_agg(x::text, '|' ORDER BY x::text), '')) AS h FROM (${sql}) x`)).rows[0].h;
const BANG = ["project_links", "project_link_rules", "registry_aliases", "asset_nodes"];
/** Số chỗ lệch quan hệ dòng noi S07 ↔ bí danh: dòng thiếu hay thừa bí danh đúng (mã, nút), cộng bí danh sống không khớp dòng noi nào. */
const sqlKiemBiDanhS07 = async () => Number((await c.query(`
  WITH a AS (SELECT value, object_key FROM registry_aliases WHERE source = 'S07' AND kind = 'ma_nguon' AND retired_at IS NULL AND value LIKE 'du\\_an/%'),
       l AS (SELECT 'du_an/' || source_project_id AS value, 'node:' || asset_node_id AS object_key FROM project_links WHERE source = 'S07' AND status = 'noi')
  SELECT (SELECT count(*) FROM l WHERE (SELECT count(*) FROM a WHERE a.value = l.value AND a.object_key = l.object_key) <> 1)
       + (SELECT count(*) FROM a WHERE NOT EXISTS (SELECT 1 FROM l WHERE l.value = a.value AND l.object_key = a.object_key)) AS n`)).rows[0].n);
/** Mốc «bí danh DA3 ghi» của daoLuat cho S07: first_seen không sớm hơn luật DA3 sớm nhất của nguồn (chép từ noi-du-an-nguon.mjs). */
const MOC_DA3_S07 = ` AND a.first_seen >= (SELECT min(r0.decided_at) FROM project_link_rules r0 WHERE r0.source = 'S07'
    AND r0.can_cu IN (${Object.values(tenLuat("S07")).map((t) => `'${t}'`).join(", ")}))`;
const demBon = async () => Object.fromEntries(await Promise.all(BANG.map(async (b) => [b, await dem(b)])));
const banChup = async () => ({
  nut: await bam("SELECT id, node_type, name, slug, parent_id, aliases, area_ids, meta, catalog_tier FROM asset_nodes"),
  s08: await bam("SELECT * FROM s08_project_links"),
  s10: await bam("SELECT * FROM s10_project_links"),
  plKhac: await bam("SELECT * FROM project_links WHERE source IN ('S08', 'S09')"),
});

test("BN-AC-3 the-chi-doc-bam-on-dinh-khong-in-ma", async () => {
  const truoc = await demBon();
  const a = await dungThe(c, "S07");
  const b = await dungThe(c, "S07");
  assert.equal(a.bam, b.bam, "hai lần dựng thẻ cùng băm");
  assert.equal(a.bam, bamKetCuc(a.ds.map((d) => ({ ma: d.ma, kq: d.kq }))), "băm tính lại độc lập khớp");
  assert.deepEqual(await demBon(), truoc, "dựng thẻ không ghi gì");
  const md = a.markdown;
  // Mã không được nằm ở ô nào của bảng mẫu và bảng khác nối sẵn (phần sau tiêu đề «##»; bảng tổng chỉ có tên ngả và số đếm).
  const o = new Set(md.slice(md.indexOf("\n## ")).split("\n").filter((l) => l.startsWith("| ")).flatMap((l) => l.split("|").map((x) => x.trim())));
  const loMa = a.ds.filter((d) => o.has(d.ma));
  assert.equal(loMa.length, 0, `thẻ lộ mã nguồn: ${loMa.slice(0, 3).map((d) => d.ma).join(", ")}`);
  // Quét TRỌN tệp (mọi dòng, mọi bảng, chữ thường): thay mỗi mã bằng một chuỗi giả độc nhất rồi dựng lại thẻ bằng chính vietThe;
  // không chuỗi giả nào được có mặt ở bất kỳ đâu trong tệp (finding vòng 1: phép quét cũ chỉ xét ô bảng sau «##» đầu tiên).
  const gia = new Map(a.ds.map((d, i) => [d.ma, `ZZMA${i}ZZ`]));
  const doiMa = (d) => ({ ...d, ma: gia.get(d.ma) });
  const md2 = vietThe({ nguon: a.nguon, ds: a.ds.map(doiMa), tong: a.tong, mau: a.mau.map((x) => ({ ...x, mau: x.mau.map(doiMa) })),
    lech: a.lech.map(doiMa), bam: a.bam });
  const lo2 = md2.match(/ZZMA\d+ZZ/g) ?? [];
  assert.equal(lo2.length, 0, `thẻ in mã nguồn ở ${lo2.length} chỗ (quét trọn tệp)`);
  // Ô mẫu căn cứ × hạng × nguồn đúc: đếm độc lập bằng SQL trên nút đích, mỗi ô min(20, số cặp) mẫu.
  const { rows: nutDb } = await c.query(`SELECT id::int, catalog_tier AS hang, CASE WHEN catalog_tier = 'xac_minh' THEN '—'
    ELSE coalesce(meta ->> 'nguon', meta ->> 'nguon_ung_vien', '—') END AS nguon FROM asset_nodes WHERE node_type = 'project'`);
  const nm = new Map(nutDb.map((r) => [r.id, r]));
  const demDoc = {};
  for (const d of a.ds) if (d.kq.nga === "noi") { const n = nm.get(d.kq.node_id); const k = `${d.kq.can_cu}|${n.hang}|${n.nguon}`; demDoc[k] = (demDoc[k] ?? 0) + 1; }
  assert.deepEqual(Object.fromEntries(a.mau.map((x) => [x.khoa, x.dem])), demDoc, "số đếm mỗi ô bằng phép đếm độc lập");
  for (const x of a.mau) assert.equal(x.mau.length, Math.min(20, x.dem), `mẫu ${x.khoa}`);
  const noi = a.ds.findIndex((d) => d.kq.nga === "noi");
  const sua = (f) => bamKetCuc(a.ds.map((d, i) => ({ ma: d.ma, kq: i === noi ? f(d.kq) : d.kq })));
  assert.notEqual(sua((k) => ({ ...k, nga: "chua_noi", ly_do: "khac" })), a.bam, "đổi một kết cục thì băm khác");
  assert.notEqual(sua((k) => ({ ...k, node_id: -1 })), a.bam, "đổi nút đích thì băm khác");
  assert.notEqual(sua((k) => ({ ...k, can_cu: k.can_cu === "T" ? "K3" : "T" })), a.bam, "đổi căn cứ thì băm khác");
});

test("BN-AC-4 ap-bam-sai-khong-ghi-bam-dung-ghi-du-lan-hai-khong-doi", () => trongGiaoDich(async () => {
  const truoc = await demBon();
  const chup = await banChup();
  const SQL_BI_DANH_CU = "SELECT id, object_key, kind, value, source, retired_at FROM registry_aliases WHERE NOT (source = 'S07' AND kind = 'ma_nguon')";
  const biDanhCu = await bam(SQL_BI_DANH_CU);
  await assert.rejects(apThe(c, { nguon: "S07", bam: "0".repeat(64), nguoi: "thu", giaoDich: "ngoai" }), /bam-lech/);
  assert.deepEqual(await demBon(), truoc, "băm sai không ghi gì");
  const the = await dungThe(c, "S07");
  const kq = await apThe(c, { nguon: "S07", bam: the.bam, nguoi: "thu", giaoDich: "ngoai" });
  const luatKy = ["S07-trang-thai", ...["K2", "K3", "T"].filter((k) => the.tong[k]).map((k) => `S07-${k}`)].sort();
  assert.deepEqual(kq.rules.map((r) => r.can_cu).sort(), luatKy, "một luật mỗi căn cứ có nối, cộng trạng thái");
  assert.equal(await dem("project_links", "source = 'S07'"), the.ds.length, "mỗi bản ghi một dòng");
  assert.equal(await dem("project_links", "source = 'S07' AND rule_id IS NULL"), 0, "mọi dòng mang rule_id");
  const noi = await dem("project_links", "source = 'S07' AND status = 'noi'");
  assert.equal(noi, (the.tong.K2 ?? 0) + (the.tong.K3 ?? 0) + (the.tong.T ?? 0));
  // Quan hệ từng dòng (S4 vòng 3): mỗi dòng noi có ĐÚNG một bí danh sống S07 ma_nguon value = du_an/<mã>, object_key = node:<nút của
  // dòng>; không bí danh sống S07 du_an/ nào thiếu dòng noi cùng (mã, nút). Đếm tổng bằng nhau không đủ (bí danh trỏ sai nút vẫn qua).
  assert.equal(await sqlKiemBiDanhS07(), 0, "mỗi dòng nối đúng một bí danh node:<nút> du_an/<mã> (kể cả hai mã cùng nút)");
  assert.equal(await dem("registry_aliases", "source = 'S07' AND kind = 'ma_nguon' AND retired_at IS NULL AND value LIKE 'du\\_an/%'"), noi);
  // Chiều đỏ của phép join: trỏ một bí danh sang nút khác (tổng giữ nguyên) thì phép join đếm lệch.
  await c.query("SAVEPOINT do_bi_danh");
  // Bảng bí danh chỉ thêm (trigger danh_ba_chi_them: không đổi object_key, chỉ nghỉ một lần) — nên «trỏ sang nút khác» dựng bằng
  // đúng đường luật cho phép: nghỉ bí danh sống rồi thêm bí danh cùng (nguồn, loại, giá trị) trỏ nút khác.
  const { rows: [cu] } = await c.query(`UPDATE registry_aliases SET retired_at = now()
    WHERE id = (SELECT id FROM registry_aliases WHERE source = 'S07' AND kind = 'ma_nguon' AND retired_at IS NULL AND value LIKE 'du\\_an/%' ORDER BY id LIMIT 1)
    RETURNING object_key, kind, value, source`);
  await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source)
    SELECT 'node:' || (SELECT id FROM asset_nodes WHERE node_type = 'project' AND 'node:' || id <> $1 ORDER BY id LIMIT 1), $2, $3, $4`,
    [cu.object_key, cu.kind, cu.value, cu.source]);
  assert.ok(await sqlKiemBiDanhS07() > 0, "chiều đỏ: bí danh trỏ sai nút thì phép join bắt");
  await c.query("ROLLBACK TO SAVEPOINT do_bi_danh");
  assert.deepEqual(await banChup(), chup, "asset_nodes (kể cả catalog_tier), s08_project_links, s10_project_links, project_links S08 S09 không đổi");
  assert.equal(await bam(SQL_BI_DANH_CU), biDanhCu, "bí danh có sẵn không đổi");
  // Áp lần hai: đo TRẠNG THÁI DB (đếm bốn bảng + băm trọn các bảng lệnh ghi), không chỉ cờ khongDoi apThe tự khai (review vòng 4).
  const SQL_LAN2 = {
    rules: "SELECT * FROM project_link_rules",
    links: "SELECT * FROM project_links",
    biDanh: "SELECT id, object_key, kind, value, source, first_seen, retired_at FROM registry_aliases",
  };
  const bamLan2 = async () => Object.fromEntries(await Promise.all(Object.entries(SQL_LAN2).map(async ([k, s]) => [k, await bam(s)])));
  const demTruocLan2 = await demBon();
  const bamTruocLan2 = await bamLan2();
  const lan2 = await apThe(c, { nguon: "S07", bam: (await dungThe(c, "S07")).bam, nguoi: "thu", giaoDich: "ngoai" });
  assert.equal(lan2.khongDoi, true, "áp lần hai báo không đổi");
  assert.deepEqual(await demBon(), demTruocLan2, "áp lần hai: số dòng bốn bảng không đổi");
  assert.deepEqual(await bamLan2(), bamTruocLan2, "áp lần hai: băm project_link_rules, project_links, registry_aliases không đổi");
  // Chiều đỏ của phép băm: một lần ghi thêm dòng luật (như một apThe lỡ ghi trước khi trả khongDoi) làm băm khác.
  await c.query("SAVEPOINT do_lan2");
  await c.query("INSERT INTO project_link_rules (source, can_cu, mau_bam, so_ma, decided_by) VALUES ('S07', 'S07-T', $1, 0, 'thu')", ["0".repeat(64)]);
  assert.notDeepEqual(await bamLan2(), bamTruocLan2, "chiều đỏ: ghi thêm một dòng luật thì băm lần hai khác");
  await c.query("ROLLBACK TO SAVEPOINT do_lan2");
}));

test("BN-AC-4 mot-giao-dich: loi o bi danh thu 10 thi khong dong nao cua luot con lai", () => trongGiaoDich(async () => {
  const truoc = await demBon();
  const the = await dungThe(c, "S07");
  await assert.rejects(apThe(c, { nguon: "S07", bam: the.bam, nguoi: "thu", giaoDich: "ngoai",
    _sauBiDanh: async (n) => { if (n === 10) throw new Error("cay-loi-bi-danh-10"); } }), /cay-loi-bi-danh-10/);
  assert.deepEqual(await demBon(), truoc);
}));

test("BN-AC-4 stg-doi-sau-khi-dung-the-thi-bam-lech", () => trongGiaoDich(async () => {
  const the = await dungThe(c, "S07");
  const k3 = the.ds.find((d) => d.kq.nga === "noi" && d.kq.can_cu === "K3");
  await c.query("UPDATE stg_s07_project_card SET project_name = project_name || ' X' WHERE pj_id = $1::int", [k3.ma]);
  await c.query("UPDATE stg_s07_project SET project_name = project_name || ' X' WHERE pj_id = $1::int", [k3.ma]);
  await assert.rejects(apThe(c, { nguon: "S07", bam: the.bam, nguoi: "thu", giaoDich: "ngoai" }), /bam-lech/);
}));

test("BN-AC-5 dao-tung-luat-roi-lui-tron", () => trongGiaoDich(async () => {
  const biDanhSongTruoc = await bam("SELECT object_key, value, source FROM registry_aliases WHERE retired_at IS NULL");
  const the = await dungThe(c, "S07");
  const { rules } = await apThe(c, { nguon: "S07", bam: the.bam, nguoi: "thu", giaoDich: "ngoai" });
  const id = Object.fromEntries(rules.map((r) => [r.can_cu, r.id]));
  const demSau = await demBon();
  const k3Truoc = await bam(`SELECT * FROM project_links WHERE rule_id = ${id["S07-K3"]}`);
  const r = await daoLuat(c, { ruleId: id["S07-T"], nguoi: "thu", giaoDich: "ngoai" });
  assert.equal(r.soBiDanh, the.tong.T, "mọi bí danh của luật T nghỉ");
  assert.equal(await dem("project_links", "rule_id = $1 AND status = 'noi'", [id["S07-T"]]), 0);
  assert.equal(await dem("project_links", "rule_id = $1 AND ly_do = 'dao-luat'", [id["S07-T"]]), the.tong.T);
  assert.equal(await dem("project_link_rules", "id = $1 AND dao_by IS NOT NULL AND dao_at IS NOT NULL", [id["S07-T"]]), 1);
  assert.equal(await bam(`SELECT * FROM project_links WHERE rule_id = ${id["S07-K3"]}`), k3Truoc, "luật K3 không đổi");
  await assert.rejects(daoLuat(c, { ruleId: id["S07-T"], nguoi: "thu", giaoDich: "ngoai" }), /da-dao/);
  // Lùi theo đúng danh sách luật lệnh áp trả về (gồm S07-K2 khi có), không tự liệt luật từ DB.
  for (const r of rules.filter((x) => x.can_cu !== "S07-T")) await daoLuat(c, { ruleId: r.id, nguoi: "thu", giaoDich: "ngoai" });
  assert.equal(await dem("project_links", "source = 'S07' AND status = 'noi'"), 0, "lùi trọn: không còn dòng nối S07");
  const sauLui = await demBon();
  for (const b of BANG) assert.ok(sauLui[b] >= demSau[b], `lùi không xoá dòng ${b}`);
  assert.equal(await bam("SELECT object_key, value, source FROM registry_aliases WHERE retired_at IS NULL"), biDanhSongTruoc,
    "bí danh còn hiệu lực bằng trước áp");
}));

test("BN-AC-5 dao-khong-nghi-bi-danh-co-truoc-luot-ap", () => trongGiaoDich(async () => {
  // Cấy một bí danh sống đúng (mã, nút) cho một bản ghi bóng ra nối, ghi từ TRƯỚC lượt áp (first_seen lùi một ngày — mọi câu lệnh
  // của ca nằm trong một giao dịch nên now() không đổi). apThe thấy bí danh đúng nên không ghi bí danh mới cho mã ấy.
  const the0 = await dungThe(c, "S07");
  const d0 = the0.ds.find((x) => x.kq.nga === "noi" && x.kq.node_id != null);
  assert.ok(d0, "có bản ghi S07 bóng ra nối");
  await c.query(`UPDATE registry_aliases SET retired_at = now() WHERE source = 'S07' AND kind = 'ma_nguon' AND retired_at IS NULL AND value = $1`, [`du_an/${d0.ma}`]);
  const { rows: [cay] } = await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source, first_seen)
    VALUES ($1, 'ma_nguon', $2, 'S07', now() - interval '1 day') RETURNING id::int`, [`node:${d0.kq.node_id}`, `du_an/${d0.ma}`]);
  const biDanhSongTruoc = await bam("SELECT object_key, value, source FROM registry_aliases WHERE retired_at IS NULL");
  const the = await dungThe(c, "S07");
  const d = the.ds.find((x) => x.ma === d0.ma);
  const { rules } = await apThe(c, { nguon: "S07", bam: the.bam, nguoi: "thu", giaoDich: "ngoai" });
  const { rows: [pl] } = await c.query("SELECT status, rule_id::int FROM project_links WHERE source = 'S07' AND source_project_id = $1", [d0.ma]);
  assert.equal(pl?.status, "noi", `bản ghi cấy vẫn nối sau áp (ngả ${d.kq.nga})`);
  assert.equal(await dem("registry_aliases", "source = 'S07' AND retired_at IS NULL AND value = $1", [`du_an/${d0.ma}`]), 1, "áp không ghi bí danh thứ hai");
  // Chiều đỏ của phép chọn: khuôn cũ của daoLuat (không xét first_seen) bắt cả bí danh có trước; khuôn mới không.
  const khop = (moi) => dem(`registry_aliases a JOIN project_links pl ON a.value = 'du_an/' || pl.source_project_id AND a.object_key = 'node:' || pl.asset_node_id
    JOIN project_link_rules r ON r.id = pl.rule_id`, `pl.source = 'S07' AND pl.rule_id = $1 AND pl.status = 'noi' AND a.source = 'S07'
    AND a.kind = 'ma_nguon' AND a.retired_at IS NULL AND a.id = $2${moi ? MOC_DA3_S07 : ""}`, [pl.rule_id, cay.id]);
  assert.equal(await khop(false), 1, "chiều đỏ: khuôn cũ chọn bí danh có trước lượt áp");
  assert.equal(await khop(true), 0, "khuôn mới không chọn bí danh có trước lượt áp");
  for (const r of rules) await daoLuat(c, { ruleId: r.id, nguoi: "thu", giaoDich: "ngoai" });
  assert.equal(await dem("registry_aliases", "id = $1 AND retired_at IS NULL", [cay.id]), 1, "đảo đủ luật không nghỉ bí danh có trước lượt áp");
  assert.equal(await bam("SELECT object_key, value, source FROM registry_aliases WHERE retired_at IS NULL"), biDanhSongTruoc,
    "bí danh còn hiệu lực bằng trước áp");
}));

test("BN-AC-5 dao-du-luat-sau-hai-luot-ap-nghi-het-bi-danh-DA3", () => trongGiaoDich(async () => {
  // Hai lượt áp ở hai giao dịch (S4 vòng 5, soát độc lập): lượt hai chuyển dòng sang luật mới nhưng giữ bí danh lượt một ghi. Ca nằm
  // trong một giao dịch nên now() không đổi. registry_aliases chỉ thêm (trigger 055 chặn sửa first_seen), nên không lùi bí danh mà
  // đẩy decided_at của luật lượt hai lên một ngày (project_link_rules không có trigger chỉ thêm): bí danh lượt một có first_seen
  // bằng decided_at lượt một, sớm hơn luật lượt hai — đúng thứ tự thời gian của hai giao dịch thật.
  const biDanhSongTruoc = await bam("SELECT object_key, value, source FROM registry_aliases WHERE retired_at IS NULL");
  const the1 = await dungThe(c, "S07");
  const { rules: luot1 } = await apThe(c, { nguon: "S07", bam: the1.bam, nguoi: "thu", giaoDich: "ngoai" });
  assert.ok(await dem("registry_aliases", "source = 'S07' AND kind = 'ma_nguon' AND retired_at IS NULL AND first_seen = now()") > 0,
    "lượt một có ghi bí danh");
  // Đổi tên một bản ghi K3 để thẻ lượt hai khác băm (lượt hai ghi lại mọi dòng sang luật mới).
  const k3 = the1.ds.find((d) => d.kq.nga === "noi" && d.kq.can_cu === "K3");
  await c.query("UPDATE stg_s07_project_card SET project_name = project_name || ' X' WHERE pj_id = $1::int", [k3.ma]);
  await c.query("UPDATE stg_s07_project SET project_name = project_name || ' X' WHERE pj_id = $1::int", [k3.ma]);
  const d1 = the1.ds.find((d) => d.kq.nga === "noi" && d.kq.node_id != null && d.ma !== k3.ma);
  const { rows: [a1] } = await c.query(`SELECT id::int FROM registry_aliases WHERE source = 'S07' AND kind = 'ma_nguon' AND retired_at IS NULL
    AND value = $1 AND object_key = $2`, [`du_an/${d1.ma}`, `node:${d1.kq.node_id}`]);
  assert.ok(a1, "bí danh lượt một của bản ghi giữ nguyên còn sống");
  const the2 = await dungThe(c, "S07");
  assert.notEqual(the2.bam, the1.bam);
  const { rules: luot2 } = await apThe(c, { nguon: "S07", bam: the2.bam, nguoi: "thu", giaoDich: "ngoai" });
  assert.ok(luot2.length > 0, "lượt hai ghi luật mới");
  await c.query("UPDATE project_link_rules SET decided_at = decided_at + interval '1 day' WHERE id = ANY ($1::bigint[])", [luot2.map((r) => r.id)]);
  const { rows: [pl] } = await c.query("SELECT rule_id::int FROM project_links WHERE source = 'S07' AND source_project_id = $1 AND status = 'noi'", [d1.ma]);
  assert.ok(luot2.some((r) => r.id === pl.rule_id), "dòng của bản ghi giữ nguyên đã sang luật lượt hai");
  // Chiều đỏ của phép chọn: mốc theo luật đang đảo (khuôn vòng 4) không chọn bí danh lượt một; mốc luật DA3 sớm nhất thì chọn.
  const khop = (moc) => dem(`registry_aliases a JOIN project_links pl ON a.value = 'du_an/' || pl.source_project_id AND a.object_key = 'node:' || pl.asset_node_id
    JOIN project_link_rules r ON r.id = pl.rule_id`, `pl.source = 'S07' AND pl.rule_id = $1 AND pl.status = 'noi' AND a.source = 'S07'
    AND a.kind = 'ma_nguon' AND a.retired_at IS NULL AND a.id = $2${moc}`, [pl.rule_id, a1.id]);
  assert.equal(await khop(" AND a.first_seen >= r.decided_at"), 0, "chiều đỏ: khuôn vòng 4 bỏ sót bí danh lượt một");
  assert.equal(await khop(MOC_DA3_S07), 1, "khuôn mới chọn bí danh lượt một");
  for (const r of [...luot1, ...luot2]) await daoLuat(c, { ruleId: r.id, nguoi: "thu", giaoDich: "ngoai" });
  assert.equal(await dem("registry_aliases", "id = $1 AND retired_at IS NULL", [a1.id]), 0, "đảo đủ luật nghỉ bí danh lượt một");
  assert.equal(await dem("project_links", "source = 'S07' AND status = 'noi'"), 0, "lùi trọn: không còn dòng nối S07");
  assert.equal(await bam("SELECT object_key, value, source FROM registry_aliases WHERE retired_at IS NULL"), biDanhSongTruoc,
    "bí danh còn hiệu lực bằng trước lượt một");
}));

test("BN-AC-6 noi-san-thang-s08-tu-choi-s08-liet-6-ca",() => trongGiaoDich(async () => {
  const s16 = await dungThe(c, "S16");
  assert.equal(s16.tong.giu, 5, "S16 giữ 5 chép cứng");
  // Mỗi dòng giữ: nút đích là đúng nút của slug trong NOI_DU_AN_S16, luật ghi là S16-noi-san.
  const { rows: slugRows } = await c.query("SELECT id::int, slug FROM asset_nodes WHERE slug = ANY($1)", [Object.values(NOI_DU_AN_S16)]);
  const idSlug = new Map(slugRows.map((r) => [r.slug, r.id]));
  for (const d of s16.ds.filter((x) => x.kq.nga === "giu")) {
    const slug = NOI_DU_AN_S16[duoiDuAn(d.ma)];
    assert.ok(slug, `dòng giữ S16 «${d.ten}» có trong NOI_DU_AN_S16`);
    assert.equal(d.kq.node_id, idSlug.get(slug), `dòng giữ S16 «${d.ten}» trỏ đúng nút ${slug}`);
    assert.equal(luatCua("S16", d.kq), "S16-noi-san", `dòng giữ S16 «${d.ten}» mang căn cứ S16-noi-san`);
  }
  await assert.rejects(apThe(c, { nguon: "S08", bam: "0".repeat(64), nguoi: "thu", giaoDich: "ngoai" }), /S08 do thẻ luật DA55 nối/);
  const s08 = await dungThe(c, "S08");
  assert.equal(s08.lech.length, 6, "thẻ bóng S08 liệt 6 ca khác nối tay");
  // Mỗi ca trong 6 ca có đúng một dòng bảng mang ghi chú dự án con có cha.
  const dongLech = s08.markdown.split("\n").filter((l) => l.startsWith("| ") && l.includes(GHI_CHU_CON_CHA));
  assert.equal(dongLech.length, 6, "mỗi ca S08 lệch một dòng ghi «quy ước dự án con có cha (mục 39)»");
  for (const d of s08.lech) assert.ok(dongLech.some((l) => l.startsWith(`| ${d.ten} |`)), `ca S08 «${d.ten}» có ghi chú riêng`);
  // Cấy nút trùng tên, cùng xã với một dự án S16 chép cứng: bản ghi vẫn giữ nút chép cứng, có mặt ở danh sách khác nối sẵn.
  const g = s16.ds.find((d) => d.kq.nga === "giu" && d.xa) ?? s16.ds.find((d) => d.kq.nga === "giu" && d.tinh);
  assert.ok(g, "có một dự án S16 chép cứng mang xã hoặc tỉnh để cấy nút trùng");
  await c.query(`INSERT INTO asset_nodes (node_type, name, slug, aliases, area_ids, catalog_tier) VALUES ('project', $1, 'da3-thu-trung', '{}', ARRAY[$2], 'mot_loi_khai')`,
    [g.ten, g.xa ?? g.tinh]);
  const lai = await dungThe(c, "S16");
  const d = lai.ds.find((x) => x.ma === g.ma);
  assert.equal(d.kq.nga, "giu");
  assert.equal(d.kq.node_id, g.kq.node_id, "nối có sẵn thắng");
  assert.ok(lai.lech.some((x) => x.ma === g.ma), "có mặt ở danh sách khác nối sẵn");
}));

test("BN-AC-6 s09-do-da42-noi: ba duong ghi S09 deu bi tu choi, khong ghi gi; doi chung S07 van ap", () => trongGiaoDich(async () => {
  const truoc = await demBon();
  const s09Truoc = await bam("SELECT * FROM project_links WHERE source = 'S09'");
  // Đường 1: dựng thẻ S09.
  await assert.rejects(dungThe(c, "S09"), /S09 do DA42 nối/);
  // Đường 2: áp với cờ nguồn S09.
  await assert.rejects(apThe(c, { nguon: "S09", bam: "0".repeat(64), nguoi: "thu", giaoDich: "ngoai" }), /S09 do DA42 nối/);
  // Đường 3: áp bằng băm của một thẻ S09 (tính bằng chính các hàm thư viện thẻ dùng) dưới cờ nguồn khác.
  const ctx = await docVung(c);
  const nut = await docNut(c);
  const san = await docNoiSan(c, "S09", {});
  const bamS09 = bamKetCuc((await docBanGhi(c, "S09", ctx)).map((b) => ({ ma: b.ma, kq: xepNga(b, nut, san) })));
  await assert.rejects(apThe(c, { nguon: "S07", bam: bamS09, nguoi: "thu", giaoDich: "ngoai" }), /S09 do DA42 nối/);
  assert.deepEqual(await demBon(), truoc, "ba lần từ chối không ghi gì");
  assert.equal(await bam("SELECT * FROM project_links WHERE source = 'S09'"), s09Truoc, "dòng project_links S09 của DA42 không đổi");
  // Đối chứng dương: cùng đường áp bằng băm, thẻ S07 thì ghi.
  const s07 = await dungThe(c, "S07");
  const kq = await apThe(c, { nguon: "S07", bam: s07.bam, nguoi: "thu", giaoDich: "ngoai" });
  assert.ok(kq.rules.length > 0, "đối chứng: S07 áp được");
  assert.equal(await bam("SELECT * FROM project_links WHERE source = 'S09'"), s09Truoc, "áp S07 không đụng dòng S09");
}));

test("BN-AC-4 BN-AC-5 dong noi san cua hang khac: ap khong doi rule_id, lui trọn khong cham, bi danh con hieu luc", () => trongGiaoDich(async () => {
  // Cấy một dòng nối sẵn S07 của hàng khác (luật «S07-hang-khac») cho một bản ghi mà bóng ra nối, kèm bí danh của nó.
  const the0 = await dungThe(c, "S07");
  const d = the0.ds.find((x) => x.kq.nga === "noi");
  const { rows: [r] } = await c.query(
    "INSERT INTO project_link_rules (source, can_cu, mau_bam, so_ma, decided_by) VALUES ('S07', 'S07-hang-khac', $1, 1, 'thu') RETURNING id::int", ["0".repeat(64)]);
  await c.query(`INSERT INTO project_links (source, source_project_id, asset_node_id, status, can_cu, rule_id)
    VALUES ('S07', $1, $2, 'noi', 'S07-hang-khac', $3)`, [d.ma, d.kq.node_id, r.id]);
  await c.query("INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, 'ma_nguon', $2, 'S07')", [`node:${d.kq.node_id}`, `du_an/${d.ma}`]);
  const dong = () => bam(`SELECT pl.status, pl.asset_node_id, pl.rule_id, pl.can_cu, pl.ly_do FROM project_links pl WHERE pl.source = 'S07' AND pl.source_project_id = '${d.ma}'`);
  const biDanhSong = () => dem("registry_aliases", "source = 'S07' AND kind = 'ma_nguon' AND retired_at IS NULL AND value = $1", [`du_an/${d.ma}`]);
  const truoc = await dong();
  const the = await dungThe(c, "S07");
  assert.equal(the.ds.find((x) => x.ma === d.ma).kq.nga, "giu", "bản ghi có dòng nối sẵn ra giu");
  const { rules } = await apThe(c, { nguon: "S07", bam: the.bam, nguoi: "thu", giaoDich: "ngoai" });
  assert.equal(await dong(), truoc, "áp không đổi dòng nối sẵn của hàng khác (rule_id, nút, trạng thái)");
  for (const x of rules) await daoLuat(c, { ruleId: x.id, nguoi: "thu", giaoDich: "ngoai" });
  assert.equal(await dong(), truoc, "lùi trọn luật DA3 không chạm dòng nối sẵn của hàng khác");
  assert.equal(await biDanhSong(), 1, "bí danh của dòng nối sẵn còn hiệu lực sau lùi");
  assert.ok(!rules.some((x) => x.id === r.id), "luật của hàng khác không nằm trong danh sách luật DA3 lùi");
}));

test("BN-AC-5 dao-luat-chi-dao-luat-DA3: luat cua DA55, DA42, DA32, phan khu S16 bi tu choi co ten, 0 dong doi", () => trongGiaoDich(async () => {
  // Cấy một luật mỗi hàng khác (nguồn + tên luật đúng như hàng đó ghi), mỗi luật một dòng nối và một bí danh; cộng luật thật có sẵn.
  const { rows: [{ id: nutId }] } = await c.query("SELECT id::int AS id FROM asset_nodes WHERE node_type = 'project' ORDER BY id LIMIT 1");
  const HANG_KHAC = [["S08", "S08-danh-muc"], ["S09", "S09-da42"], ["S06", "S06-ma-nguon"], ["S16", "S16-danh-sach-khu"], ["S16", "S16-noi-nut-san"]];
  const cay = [];
  for (const [i, [nguon, can]] of HANG_KHAC.entries()) {
    const { rows: [r] } = await c.query(
      "INSERT INTO project_link_rules (source, can_cu, mau_bam, so_ma, decided_by) VALUES ($1, $2, $3, 1, 'thu') RETURNING id::int", [nguon, can, "0".repeat(64)]);
    await c.query(`INSERT INTO project_links (source, source_project_id, asset_node_id, status, can_cu, rule_id)
      VALUES ($1, $2, $3, 'noi', $4, $5)`, [nguon, `ZZTHU${i}`, nutId, can, r.id]);
    await c.query("INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, 'ma_nguon', $2, $3)", [`node:${nutId}`, `du_an/ZZTHU${i}`, nguon]);
    cay.push({ id: r.id, nguon, can });
  }
  const { rows: that } = await c.query(`SELECT id::int AS id, source AS nguon, can_cu AS can FROM project_link_rules
    WHERE dao_at IS NULL AND (source IN ('S06', 'S08', 'S09') OR can_cu IN ('S16-danh-sach-khu', 'S16-noi-nut-san')) AND id <> ALL($1)`, [cay.map((x) => x.id)]);
  const chup = () => bam(`SELECT 'l' AS t, source_project_id || '>' || coalesce(asset_node_id::text, ''), source, status, rule_id::text, ly_do FROM project_links
    UNION ALL SELECT 'a', id::text, source, value, retired_at::text, object_key FROM registry_aliases WHERE kind = 'ma_nguon'
    UNION ALL SELECT 'r', id::text, source, can_cu, dao_at::text, dao_by FROM project_link_rules`);
  const truoc = await chup();
  for (const x of [...cay, ...that]) {
    await assert.rejects(daoLuat(c, { ruleId: x.id, nguoi: "thu", giaoDich: "ngoai" }), new RegExp(`khong-phai-luat-da3: luật ${x.id}`),
      `đảo luật ${x.nguon} ${x.can} phải bị từ chối có tên`);
  }
  assert.equal(await chup(), truoc, "từ chối đảo luật hàng khác: 0 dòng nối, bí danh, luật đổi");
  // Lời từ chối gọi đúng tên hàng của nguồn DA3 không áp.
  await assert.rejects(daoLuat(c, { ruleId: cay[0].id, nguoi: "thu", giaoDich: "ngoai" }), /S08 do thẻ luật DA55 nối/);
  await assert.rejects(daoLuat(c, { ruleId: cay[1].id, nguoi: "thu", giaoDich: "ngoai" }), /S09 do DA42 nối/);
  // Đối chứng dương: luật DA3 vừa áp vẫn đảo được.
  const s07 = await dungThe(c, "S07");
  const { rules } = await apThe(c, { nguon: "S07", bam: s07.bam, nguoi: "thu", giaoDich: "ngoai" });
  assert.ok(rules.length > 0, "đối chứng: S07 áp được");
  await daoLuat(c, { ruleId: rules[0].id, nguoi: "thu", giaoDich: "ngoai" });
}));
