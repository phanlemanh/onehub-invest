// sync-cloud-bat-lai-pg.test.mjs — HT85 bat-lai-dong-bo-tang-dan (E1, E2, E3, E4, E5 phần sổ, E6, E12). Lượt sync thật (runMain, và ở E6 cả
// tiến trình sync-cloud.mjs) giữa hai DB của cụm PostGIS dùng một lần; không lời gọi nào ra khỏi máy. CHỈ chạy trong cụm ấy:
//   bash db/db-thu.sh oneinvest_suite_ht85 --chay-trong node --test --test-concurrency=1 pipeline/sync-cloud-bat-lai-pg.test.mjs
// Tên nguồn, khoá cloud trong tệp này là giả.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test, { after } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as SC from "./sync-cloud.mjs";
import {
  BAT, chay, dau, dauSo, dotBien, dungCum, FILL_CLOUD, GOC, lechHaiPhia, moCap, moLocal, NGAY2, NGAY3_0300, NGAY3_1000, q, t, themTin, TRONG_CUM, TU_DIEN, urlDb,
} from "./tests-lib/cum-cloud.mjs";
import { chayLenh } from "../scripts/cloud-sync-kieu.mjs";

dungCum();
const DIR = path.dirname(fileURLToPath(import.meta.url));
const tam = [];
after(() => tam.forEach((d) => rmSync(d, { recursive: true, force: true })));
const thuMuc = (ten) => {
  const d = mkdtempSync(path.join(tmpdir(), ten));
  tam.push(d);
  return d;
};

test("HT85-AC-0 chạy trong cụm dùng một lần, không có khoá cloud trong môi trường", () => {
  assert.ok(TRONG_CUM, "thiếu DB_THU_CONTAINER/DATABASE_URL: chạy bằng bash db/db-thu.sh oneinvest_suite_ht85 --chay-trong …");
  for (const k of ["SUPABASE_MGMT_TOKEN", "SYNC_SWAP_PASSWORD", "SYNC_SWAP_URL"]) assert.equal(process.env[k], undefined, `môi trường còn ${k}`);
});

// ---------------------------------------------------------------- dùng chung
const tong = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const env = (them = {}) => ({ ...BAT, ...them });
const nghi = (cap, ids) => cap.lc.query("UPDATE sale_offer_records SET retired_at = now(), retired_reason = 'het_trong_luot' WHERE offer_id = ANY($1)", [ids]);
const thayTin = (cap, id, ngay) => cap.lc.query("UPDATE sale_offer_records SET last_seen = $2 WHERE offer_id = $1", [id, `2026-12-${String(ngay).padStart(2, "0")}T00:00:00Z`]);
async function xong(cap, o, kieu, khop = null) {
  const r = await chay(cap, o);
  assert.equal(r.code, 0, r.log.slice(-900));
  assert.equal(r.kq.kieu, kieu, r.log.slice(0, 600));
  if (khop) assert.match(r.log, khop);
  return r;
}
async function hong(cap, o, khop) {
  const r = await chay(cap, o);
  assert.equal(r.code, 1, `lượt phải hỏng mà xong: ${r.log.slice(-400)}`);
  assert.match(r.log, khop);
  return r;
}
const khop = async (cap, ten = "") => assert.deepEqual(await lechHaiPhia(cap), [], `${ten} hai phía lệch`);
/** Cặp đã qua một lượt trọn (sổ tốt, đã đối soát ngày 02/12). */
async function capSan(chuan = null) {
  const cap = await moCap();
  if (chuan) await chuan(cap);
  await xong(cap, {}, "tron");
  return cap;
}
/** Kết nối máy thu có móc trước mỗi câu: `moc(sql)` ném, chờ, hay trả { rows } thay cho DB. */
async function localMoc(cap, moc) {
  const c = await moLocal(cap);
  return new Proxy(c, {
    get(o, k) {
      if (k !== "query") return typeof o[k] === "function" ? o[k].bind(o) : o[k];
      return async (sql, ...p) => (await moc(String(sql), o, p)) ?? o.query(sql, ...p);
    },
  });
}
/** Đường hoán đổi có móc: `truoc(sql)` chạy trước khi gửi, `sau()` chạy sau COMMIT. */
function swapMoc(cap, { truoc, sau, noi }) {
  const that = cap.swapConn();
  return {
    async connect() {
      await noi?.();
      const c = await that.connect();
      return { query: async (s) => { await truoc?.(s); const r = await c.query(s); await sau?.(s); return r; }, lui: c.lui, dong: c.dong };
    },
  };
}
const DUT = () => new Error("Connection terminated unexpectedly");
const catTruoc = (cap) => swapMoc(cap, { truoc: () => { throw DUT(); } });
const catSau = (cap) => swapMoc(cap, { sau: () => { throw DUT(); } });

/** Sổ dự án công khai: mỗi mục [mã, tên]. Thay trọn sổ của máy thu. */
async function gieoDuAn(cap, muc) {
  await cap.lc.query("DELETE FROM danh_ba_so_du_an");
  for (const [id, ten] of muc) {
    await cap.lc.query(`INSERT INTO danh_ba_so_du_an (project_node_id, name, slug, building_count, unit_count, status, modified_at)
      VALUES ($1, $2, $3, 1, 1, 'active', '2026-12-01T00:00:00Z')`, [id, ten, `du-an-${id}`]);
  }
  await cap.lc.query(`INSERT INTO danh_ba_so_du_an_phien (lam_luc, so_dong, so_doi) VALUES (now(), $1, 0)
    ON CONFLICT (mot_dong) DO UPDATE SET lam_luc = now(), so_dong = EXCLUDED.so_dong`, [muc.length]);
}
/** Cloud thật có khoá chính ở sổ dự án và dải diện tích (docs/ops/cloud-schema-catchup-*); cloud mẫu chép từ view nên chưa có. */
const themKhoa = (cap, bang, cot) => cap.admin.query(`ALTER TABLE public.${q(bang)} ADD PRIMARY KEY (${q(cot)})`);
const MA_GIA = "MANGUONGIA85";
const khoaPty = (n) => `pty_01HT85${String(n).padStart(20, "0")}`;

// ---------------------------------------------------------------- AC-1
t("HT85-AC-1/bien: đổi đúng N dòng thì tăng dần, N+1 thì chép trọn ngay trong lượt, không đọc lại máy thu; khoá xoá cũng tính", async () => {
  const cap = await capSan();
  const demDoc = async (o) => {
    let n = 0;
    const local = await localMoc(cap, (s) => void (s.match(/^SELECT row_to_json\(x\)::text AS j FROM \(SELECT[\s\S]*? FROM "([a-z0-9_]+)"/)?.[1] === "sale_offers" && n++));
    const r = await chay(cap, { local, ...o });
    assert.equal(r.code, 0, r.log.slice(-900));
    return { r, n };
  };
  for (const id of ["o1", "o2", "o3"]) await thayTin(cap, id, 5);
  const a = await demDoc({ env: env({ CLOUD_SYNC_DOI_TOI_DA: "3" }) });
  assert.equal(a.r.kq.kieu, "tang-dan");
  assert.equal(tong(a.r.kq.soGui), 3);
  assert.equal(a.n, 1, "tiền đề: phép đếm câu đọc phải thấy đúng một câu đọc tin rao");
  assert.match(a.r.log, /kiểu lượt: tang-dan; trần 100 s; đổi quá 3 dòng thì chép trọn/);
  await khop(cap, "N dòng");
  for (const id of ["o1", "o2", "o3", "o4"]) await thayTin(cap, id, 6);
  const b = await demDoc({ env: env({ CLOUD_SYNC_DOI_TOI_DA: "3" }) });
  assert.equal(b.r.kq.kieu, "tron");
  assert.match(b.r.log, /^ {2}đổi kiểu: tron \(đổi 4 dòng, quá 3\); trần 1500 s$/m);
  assert.equal(b.n, a.n, "chép trọn vì đổi quá nhiều mà đọc lại máy thu");
  assert.equal(b.r.kq.soGui.sale_offers, 6, "lượt trọn gửi mọi tin");
  await khop(cap, "N+1 dòng");
  const c = await xong(cap, {}, "tang-dan");
  assert.equal(tong(c.kq.soGui) + tong(c.kq.soXoa), 0, "sổ dựng lại sau khi đổi kiểu phải tả đúng cloud");
  // Khoá xoá: một tin nghỉ kéo theo hạng giá của nó = 2 khoá xoá, 0 dòng gửi.
  await nghi(cap, ["o5"]);
  const d = await xong(cap, { env: env({ CLOUD_SYNC_DOI_TOI_DA: "1" }) }, "tron", /đổi kiểu: tron \(đổi 2 dòng, quá 1\)/);
  assert.equal(d.kq.soGui.sale_offers, 5);
  await khop(cap, "khoá xoá");
  // Không khai biến: mặc định 200000.
  assert.match((await xong(cap, {}, "tang-dan")).log, /đổi quá 200000 dòng thì chép trọn/);
});

t("HT85-AC-1/keo-con: N−1 dòng cha kéo theo hai dòng con thì chép trọn; chiều đỏ bỏ phép đếm sau khi kéo con → gửi quá N", async () => {
  const doi = (cap) => cap.lc.query("UPDATE properties SET verification = CASE verification WHEN 'pending' THEN 'verified' ELSE 'pending' END WHERE id = $1", [GOC.p1]);
  const DAT = { env: env({ CLOUD_SYNC_DOI_TOI_DA: "2" }) };
  const kiem = async (cap, mod) => {
    await doi(cap);
    const r = await chay(cap, { ...DAT, ...(mod ? { mod } : {}) });
    assert.equal(r.code, 0, r.log.slice(-600));
    assert.match(r.log, /gửi lại 2 dòng con của dòng cha đổi/, "tiền đề: căn p1 phải có hai dòng con");
    if (r.kq.kieu === "tang-dan") assert.ok(tong(r.kq.soGui) + tong(r.kq.soXoa) <= 2, `gửi quá N: ${tong(r.kq.soGui)} dòng`);
    return r;
  };
  const cap = await capSan();
  assert.equal((await kiem(cap)).kq.kieu, "tron");
  await khop(cap);
  const mut = await dotBien([["    const dong = [...data].reduce(", "    const dong = -keo + [...data].reduce("]]);
  await assert.rejects(kiem(cap, mut), /gửi quá N: 3 dòng/);
});

t("HT85-AC-1/khu-doi: sửa tên một khu có tin, listing, căn trỏ vào → gửi đúng một dòng; sửa một listing → gửi lại cả đêm của nó, đêm không mất", async () => {
  const cap = await capSan();
  await cap.lc.query("UPDATE areas SET name = 'A sửa' WHERE id = 'vn-a'");
  const a = await xong(cap, {}, "tang-dan");
  assert.equal(tong(a.kq.soGui), 1, JSON.stringify(a.kq.soGui));
  await khop(cap, "sửa khu");
  await cap.lc.query("UPDATE listing_records SET last_seen = current_date - 1 WHERE id = 'l1'");
  const b = await xong(cap, {}, "tang-dan", /gửi lại \d+ dòng con của dòng cha đổi/);
  assert.equal(b.kq.soGui.nights, 2, "xoá listing trên cloud kéo mất đêm: phải gửi lại đủ");
  await khop(cap, "sửa listing");
});

t("HT85-AC-1/cham: pha đọc đã ăn gần hết trần, phần gửi ước không kịp → chép trọn trong lượt, không phải quá trần", async () => {
  const cap = await capSan();
  for (const id of ["o1", "o2", "o3"]) await thayTin(cap, id, 7);
  let da = false;
  const local = await localMoc(cap, async (s) => {
    if (!da && /FROM "sale_offers"/.test(s)) { da = true; await new Promise((r) => setTimeout(r, 6000)); }
  });
  const r = await xong(cap, { local, env: env({ CLOUD_SYNC_TRAN_GIAY: "20", CLOUD_SYNC_GIAY_NGHIN_DONG: "6000" }) }, "tron",
    /đổi kiểu: tron \(không đủ thời gian: đã \d+\.\d s, ước thêm 18\.0 s, trần 20 s\); trần 1500 s/);
  assert.doesNotMatch(r.log, /SYNC FAIL/);
  await khop(cap);
});

// ---------------------------------------------------------------- AC-2
t("HT85-AC-2/moi-kieu-doi: danh bạ, đêm, tin, tin nghỉ, hạng giá: gửi đúng dòng đổi, băm mọi bảng hai phía bằng nhau; chỉ đổi giờ và mã lượt thì gửi 0", async () => {
  const cap = await capSan((c) => c.lc.query("INSERT INTO asset_nodes (node_type, name, slug) VALUES ('project', 'ht85-nut', 'ht85-nut')"));
  await cap.lc.query("UPDATE asset_nodes SET name = 'ht85-nut-moi' WHERE slug = 'ht85-nut'");
  await cap.lc.query("UPDATE nights SET available = false WHERE listing_id = 'l1' AND night = '2026-12-10'");
  await thayTin(cap, "o3", 8);
  await nghi(cap, ["o6"]);
  await cap.lc.query("UPDATE offer_price_rank SET computed_at = '2026-12-02T01:00:00Z', run_id = 'r1'");
  await cap.lc.query("UPDATE offer_price_rank SET can_xac_minh = NOT coalesce(can_xac_minh, false) WHERE offer_id IN ('o1', 'o2')");
  const r = await xong(cap, {}, "tang-dan");
  const gui = Object.fromEntries(Object.entries(r.kq.soGui).filter(([, n]) => n));
  assert.deepEqual(gui, { asset_nodes: 1, nights: 1, offer_price_rank: 2, sale_offers: 1 });
  assert.deepEqual(Object.fromEntries(Object.entries(r.kq.soXoa).filter(([, n]) => n)), { offer_price_rank: 1, property_offers: 1, sale_offers: 1 });
  await khop(cap);
  await cap.lc.query("UPDATE offer_price_rank SET computed_at = '2026-12-02T02:00:00Z', run_id = 'r2'");
  assert.equal(tong((await xong(cap, {}, "tang-dan")).kq.soGui), 0, "tính lại hạng giá mà số không đổi thì không gửi");
});

t("HT85-AC-2/them-cot: cột chỉ có ở máy thu thì gửi 0 và cảnh báo; thêm cột ở cloud thì mọi tin được gửi với đúng giá trị", async () => {
  const cap = await capSan((c) => c.admin.query("ALTER TABLE public.sale_offers DROP COLUMN stories CASCADE"));
  await cap.lc.query("UPDATE sale_offer_records SET stories = 3 WHERE offer_id = 'o1'");
  const a = await xong(cap, {}, "tang-dan", /lệch schema: cloud thiếu cột sale_offers\.stories/);
  assert.equal(tong(a.kq.soGui), 0);
  await cap.admin.query("ALTER TABLE public.sale_offers ADD COLUMN stories integer");
  const b = await xong(cap, {}, "tang-dan");
  assert.equal(b.kq.soGui.sale_offers, 6);
  assert.equal((await cap.admin.query("SELECT stories FROM sale_offers WHERE offer_id = 'o1'")).rows[0].stories, 3);
  await khop(cap);
});

t("HT85-AC-2/sua-tay: dòng sửa tay trên cloud: lượt tăng dần để nguyên, lượt trọn sau 03:00 kéo về", async () => {
  const cap = await capSan();
  await cap.admin.query("UPDATE nights SET available = NOT available WHERE night = '2026-12-10'");
  assert.equal(tong((await xong(cap, {}, "tang-dan")).kq.soGui), 0);
  assert.equal((await lechHaiPhia(cap)).length, 1);
  await xong(cap, { now: NGAY3_0300 }, "tron", /đối soát ngày 2026-12-03/);
  await khop(cap);
});

/** Giá trị thử theo kiểu cột, khác NULL. Kiểu lạ thì ném: ca không được bỏ qua cột nào. */
const MAU = { text: "ht85", varchar: "ht85", bpchar: "h", name: "ht85", bool: true, int2: 7, int4: 7, int8: 7, numeric: 7.5, float4: 7.5, float8: 7.5, date: "2026-01-02",
  timestamptz: "2026-01-02T00:00:00Z", timestamp: "2026-01-02T00:00:00", jsonb: { ht85: 1 }, json: { ht85: 1 },
  "hinh:point": "SRID=4326;POINT(100 20)", "hinh:polygon": "SRID=4326;POLYGON((100 20,101 20,101 21,100 20))",
  "hinh:multipolygon": "SRID=4326;MULTIPOLYGON(((100 20,101 20,101 21,100 20)))", bytea: "\\x01", uuid: "00000000-0000-4000-8000-000000000085" };
function giaTri(udt, enums) {
  if (enums[udt]) return enums[udt];
  if (udt.startsWith("_")) return [giaTri(udt.slice(1), enums)];
  assert.ok(udt in MAU, `kiểu cột chưa có giá trị thử: ${udt}`);
  return MAU[udt];
}
/** Mỗi bảng được gửi một dòng thử (mọi cột NULL trừ khoá), dựng bằng chính danh sách cột và biểu thức mà lượt đồng bộ đọc. Mỗi vòng đổi một cột ở
 *  mọi bảng cùng lúc; trả { sai: [bảng.cột không được gửi], cot, bang }. Lượt khô: không cloud. */
async function doTungCot(cap, mod) {
  const { rows: cot } = await cap.lc.query(`SELECT c.relname t, a.attname c, CASE WHEN y.typname IN ('geometry', 'geography')
      THEN 'hinh:' || lower(coalesce(substring(format_type(a.atttypid, a.atttypmod) from '\\((\\w+)'), 'point')) ELSE y.typname END u
    FROM pg_attribute a JOIN pg_class c ON c.oid = a.attrelid JOIN pg_type y ON y.oid = a.atttypid
    WHERE c.relnamespace = 'public'::regnamespace AND a.attnum > 0 AND NOT a.attisdropped AND c.relname = ANY($1)`, [SC.FILL]);
  const kieu = new Map(cot.map((r) => [`${r.t}.${r.c}`, r.u]));
  const enums = Object.fromEntries((await cap.lc.query("SELECT t.typname n, min(e.enumlabel) v FROM pg_type t JOIN pg_enum e ON e.enumtypid = t.oid GROUP BY 1")).rows.map((r) => [r.n, r.v]));
  const dongThu = new Map(SC.FILL.map((b) => [b, {}]));
  const local = await localMoc(cap, async (s, o) => {
    if (dongThu.has(s.match(/^SELECT count\(\*\)::int AS n FROM "?([a-z0-9_]+)"?$/)?.[1])) return { rows: [{ n: 1 }] };
    // Người thử đến từ S06, nên dòng của nó không phải «chỉ có ở tin đọc từ ảnh».
    if (/^SELECT party_key, source, status, merged_into FROM parties$/.test(s)) return { rows: [NGUOI, khacDi(NGUOI)].map((party_key) => ({ party_key, source: "S06", status: "active", merged_into: null })) };
    const m = s.match(/^SELECT row_to_json\(x\)::text AS j FROM \(SELECT ([\s\S]*?) FROM "([a-z0-9_]+)"(?: |\)|$)/);
    if (!m || !dongThu.has(m[2])) return undefined;
    return o.query(`SELECT row_to_json(x)::text AS j FROM (SELECT ${m[1]} FROM jsonb_populate_record(NULL::public.${q(m[2])}, $1::jsonb) AS ${q(m[2])}) x`, [JSON.stringify(dongThu.get(m[2]))]);
  });
  const luot = (o) => mod.syncOnce({ local, exec: SC.execKho, log: () => {}, kho: true, sourceEntries: TU_DIEN, batNguoi: true, ...o });
  const so0 = { trangThai: "rong", bang: new Map() };
  const khoa = await SC.khoaMayThu(cap.lc, SC.FILL, new Map(SC.FILL.map((b) => [b, SC.RENAME(b)])));
  for (const b of SC.FILL) {
    const pk = khoa[SC.RENAME(b)]?.length ? khoa[SC.RENAME(b)] : SC.KHOA_VIEW[SC.RENAME(b)];
    for (const c of pk ?? []) dongThu.get(b)[c] = giaTri(kieu.get(`${b}.${c}`), enums);
  }
  Object.assign(dongThu.get("sale_offers"), { source: "S06" });
  Object.assign(dongThu.get("party_aliases"), { object_key: NGUOI });
  Object.assign(dongThu.get("party_roles"), { party_key: NGUOI, subject_key: "S06:85" });
  Object.assign(dongThu.get("party_contacts"), { party_key: NGUOI });
  const goc = await luot({ kieu: "tron", so: so0 });
  const thieu = FILL_CLOUD.filter((b) => goc.counts[b] !== 1);
  assert.deepEqual(thieu, [], `bảng không có dòng thử: ${thieu.join(", ")}`);
  const so = { trangThai: "tot", tuDien: goc.tuDien, bang: new Map([...goc.bangSo].map(([b, x]) => [b, x.moi])) };
  assert.equal(tong((await luot({ kieu: "tang-dan", so })).soGui) - (FILL_CLOUD.length - goc.bangSo.size), 0, "tiền đề: không đổi gì thì không bảng có khoá nào gửi");
  const sai = [];
  let dem = 0;
  const nhieuNhat = Math.max(...FILL_CLOUD.map((b) => goc.columns[b].length));
  for (let i = 0; i < nhieuNhat; i++) {
    const giu = [];
    const doi = [];
    for (const b of SC.FILL) {
      const ct = SC.RENAME(b);
      const c = goc.columns[ct][i];
      if (!c || !goc.bangSo.has(ct)) continue;
      const d = dongThu.get(b);
      giu.push([b, { ...d }]);
      const v = giaTri(kieu.get(`${b}.${c}`), enums);
      d[c] = c in d ? khacDi(d[c]) : v;
      if (b === "sale_offers" && c === "seller_ref") d[c] = "x:85"; // cột gửi đi là «<source>:<dãy số cuối>»
      doi.push([ct, c]);
    }
    const r = await luot({ kieu: "tang-dan", so });
    for (const [ct, c] of doi) {
      const gio = (SC.COT_GIO_CHUNG[ct] ?? []).includes(c);
      dem++;
      if ((r.soGui[ct] > 0) === gio) sai.push(`${ct}.${c}`);
    }
    for (const [b, d] of giu) dongThu.set(b, d);
  }
  return { sai, cot: dem, bang: FILL_CLOUD.length };
}
const NGUOI = MAU.text; // khoá người thử, trùng giá trị mà vòng dựng dòng đặt cho parties.party_key
const khacDi = (v) => (typeof v === "number" ? v + 1 : typeof v === "boolean" ? !v : /^\d{4}-\d\d-\d\d/.test(v) ? v.replace(/^\d{4}/, "2027") : /^[0-9a-f-]{36}$/.test(v) ? v.replace(/85$/, "86") : `${v}2`);

t("HT85-AC-2/tung-cot: mỗi bảng, đổi lần lượt từng cột được gửi thì lượt nào cũng gửi dòng ấy; chiều đỏ bỏ một cột khỏi băm → nêu bảng.cột", async () => {
  const cap = await moCap();
  await cap.lc.query("INSERT INTO danh_ba_so_du_an_phien (lam_luc, so_dong, so_doi) VALUES (now(), 1, 0)");
  await cap.lc.query(`INSERT INTO danh_ba_chieu_phien (lam_luc, giay, so_dong, khoa_kiem) VALUES (now(), 1, '{"registry_units": 1}', 'thu')`);
  const r = await doTungCot(cap, SC);
  console.log(`HT85-AC-2/tung-cot: ${r.cot} cột của ${r.bang} bảng`);
  assert.ok(r.cot > 200, `chỉ đo ${r.cot} cột`);
  assert.deepEqual(r.sai, [], "cột đổi mà không gửi (hay cột giờ chung lại gửi)");
  const mut = await dotBien([[", COT_GIO_CHUNG[ct] ?? []);\n    } catch (e) {", `, [...(COT_GIO_CHUNG[ct] ?? []), "price_vnd"]);\n    } catch (e) {`]]);
  assert.deepEqual((await doTungCot(cap, mut)).sai, ["sale_offers.price_vnd"]);
});

// ---------------------------------------------------------------- AC-3
t("HT85-AC-3/lech-dem: dòng thừa hay thiếu trên cloud: lượt kế in bảng và hai số, chép trọn; lượt sau nữa tăng dần, gửi 0", async () => {
  const cap = await capSan();
  await cap.admin.query("INSERT INTO sale_offers SELECT (jsonb_populate_record(s, '{\"offer_id\": \"o-thua\"}')).* FROM sale_offers s WHERE offer_id = 'o1'");
  await xong(cap, {}, "tron", /kiểu lượt: tron \(cloud khác sổ: sale_offers 7 so 6\)/);
  await khop(cap, "dòng thừa");
  assert.equal(tong((await xong(cap, {}, "tang-dan")).kq.soGui), 0);
  await cap.admin.query("DELETE FROM nights WHERE night = '2026-12-11'");
  await xong(cap, {}, "tron", /kiểu lượt: tron \(cloud khác sổ: nights 1 so 2\)/);
  await khop(cap, "dòng thiếu");
  assert.equal(tong((await xong(cap, {}, "tang-dan")).kq.soGui), 0);
});

t("HT85-AC-3/bang-bo-qua: lượt trọn bỏ qua sổ dự án thì giữ sổ băm của nó; bảng có lại thì dòng đã bỏ rời cloud; chiều đỏ xoá cả sổ → cloud thừa", async () => {
  const kiem = async (mod) => {
    const cap = await moCap();
    await themKhoa(cap, "registry_projects", "project_node_id");
    await gieoDuAn(cap, [[1, "Du an mot"], [2, "Du an hai"], [3, "Du an ba"]]);
    const o = mod ? { mod } : {};
    await xong(cap, o, "tron");
    const dem = async () => (await cap.admin.query("SELECT count(*)::int n FROM registry_projects")).rows[0].n;
    assert.equal(await dem(), 3);
    // Tên trùng mã nguồn sống → bảng bị bỏ qua cả lượt trọn này.
    await cap.lc.query("ALTER TABLE registry_aliases DISABLE TRIGGER USER");
    await cap.lc.query("INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($2, 'ma_nguon', $1, 'S08')", [MA_GIA, khoaPty(9).replace('pty', 'bld')]);
    await cap.lc.query("UPDATE danh_ba_so_du_an SET name = $1 WHERE project_node_id = 1", [MA_GIA]);
    await xong(cap, { ...o, co: { tron: true } }, "tron", /bỏ qua registry_projects/);
    assert.equal(await dem(), 3, "bảng bị bỏ qua thì cloud giữ dòng cũ");
    if (!mod) assert.equal((await cap.lc.query("SELECT count(*)::int n FROM cloud_sync_ledger WHERE tbl = 'registry_projects'")).rows[0].n, 3, "lượt trọn không được xoá sổ của bảng nó bỏ qua");
    await gieoDuAn(cap, [[1, "Du an mot"], [2, "Du an hai"]]);
    await xong(cap, o, "tang-dan");
    const { rows } = await cap.admin.query("SELECT project_node_id::int id, name FROM registry_projects ORDER BY 1");
    assert.deepEqual(rows, [{ id: 1, name: "Du an mot" }, { id: 2, name: "Du an hai" }], "bảng bị bỏ qua rồi có lại: cloud khác máy thu");
  };
  await kiem();
  const mut = await dotBien([
    ["      await ghiSo(local, { runId, bang, tuDien,", "      if (kieu === \"tron\") await local.query(\"DELETE FROM cloud_sync_ledger\");\n      await ghiSo(local, { runId, bang, tuDien,"],
    ["const lechSo = dauCloud === undefined ? []", "const lechSo = true ? []"],
  ]);
  await assert.rejects(kiem(mut), /bảng bị bỏ qua rồi có lại/);
});

t("HT85-AC-3/nguoi: bảng Người bật, tắt, bật: dòng đã bỏ rời cloud; từ điển tên nguồn đổi lúc tắt thì mọi dòng được gửi lại", async () => {
  const cap = await moCap();
  await cap.lc.query("ALTER TABLE parties DISABLE TRIGGER USER");
  for (const n of [1, 2, 3]) await cap.lc.query("INSERT INTO parties (party_key, source) VALUES ($1, 'S06')", [khoaPty(n)]);
  const dem = async () => (await cap.admin.query("SELECT count(*)::int n FROM parties")).rows[0].n;
  const B = { batNguoi: true };
  await xong(cap, B, "tron");
  assert.equal(await dem(), 3);
  await xong(cap, { batNguoi: false, co: { tron: true } }, "tron", /bỏ qua \d bảng danh bạ Người/);
  await cap.lc.query("DELETE FROM parties WHERE party_key = $1", [khoaPty(3)]);
  const r = await xong(cap, B, "tang-dan");
  assert.equal(r.kq.soXoa.parties, 1);
  assert.equal(r.kq.soGui.parties, 2, "lượt trọn đã bỏ qua bảng: băm cũ không còn chắc đúng, mọi dòng gửi lại");
  assert.equal(await dem(), 2);
  const TD = { sourceEntries: [...TU_DIEN, { code: "S10", realName: "Nguonkhac Gia", wholeOnly: false }] };
  await xong(cap, { ...TD, batNguoi: false }, "tron", /từ điển che đổi/);
  const s = await xong(cap, { ...TD, ...B }, "tang-dan");
  assert.equal(s.kq.soGui.parties, 2, "từ điển đổi lúc bảng bị bỏ qua: mọi dòng của bảng phải được gửi lại");
  await khop(cap);
});

// ---------------------------------------------------------------- AC-4
const laNap = (s) => /^\s*INSERT INTO sync_stage\.rows/.test(s);
t("HT85-AC-4/gui: gửi 502, 429, đứt mạng: lượt kế vẫn tăng dần; ba lượt liền thì lượt thứ tư chép trọn; một lượt xong đặt lại số đếm", async () => {
  const cap = await capSan();
  const loiGui = (chu) => ({ ...cap, exec: async (s, o) => { if (laNap(s)) throw new Error(chu); return cap.exec(s, o); } });
  await thayTin(cap, "o1", 9);
  await hong(loiGui("mgmt 502: bad gateway"), {}, /kiểu lượt: tang-dan[\s\S]*SYNC FAIL \[stage\]/);
  assert.equal((await dauSo(cap)).meta.thu_lai, "1");
  await xong(cap, {}, "tang-dan");
  assert.equal((await dauSo(cap)).meta.thu_lai, undefined, "lượt xong đặt lại số đếm");
  await khop(cap, "sau một lần gửi hỏng");
  await thayTin(cap, "o1", 10);
  for (const chu of ["mgmt 502: bad gateway", "mgmt 429: too many requests", "fetch failed"]) await hong(loiGui(chu), {}, /kiểu lượt: tang-dan[\s\S]*SYNC FAIL \[stage\]/);
  await xong(cap, {}, "tron", /kiểu lượt: tron \(ba lượt liền gửi hỏng\)/);
  await khop(cap, "sau ba lần gửi hỏng");
  assert.equal((await dauSo(cap)).meta.thu_lai, undefined);
});

t("HT85-AC-4/dut-hoan-doi: cắt trước COMMIT thì lượt kế tăng dần; cắt sau COMMIT, hay cắt sau rồi lượt trọn cắt trước, thì lượt kế chép trọn; chiều đỏ → sót dòng thừa", async () => {
  const cap = await capSan();
  await thayTin(cap, "o1", 9);
  await hong(cap, { swapConn: catTruoc(cap) }, /SYNC FAIL \[swap\]/);
  assert.equal((await dauSo(cap)).meta.hong, undefined);
  await xong(cap, {}, "tang-dan");
  await khop(cap, "cắt trước COMMIT");
  // Cắt sau COMMIT; số dòng hai phía bằng nhau (chỉ sửa) nên chỉ mã lượt nói được.
  await thayTin(cap, "o1", 10);
  await hong(cap, { swapConn: catSau(cap) }, /SYNC FAIL \[swap\]/);
  await thayTin(cap, "o1", 9); // về đúng giá trị sổ đang ghi: so băm với sổ thì không thấy gì
  await xong(cap, {}, "tron", /mã lượt trên cloud khác sổ/);
  await khop(cap, "cắt sau COMMIT");
  // Chuỗi: cắt sau COMMIT → lượt trọn cắt trước COMMIT → lượt ba vẫn trọn.
  await thayTin(cap, "o2", 10);
  await hong(cap, { swapConn: catSau(cap) }, /SYNC FAIL \[swap\]/);
  await hong(cap, { swapConn: catTruoc(cap) }, /kiểu lượt: tron[\s\S]*SYNC FAIL \[swap\]/);
  await xong(cap, {}, "tron", /mã lượt trên cloud khác sổ/);
  await khop(cap, "chuỗi hai lần cắt");
  // Chiều đỏ: coi mọi lỗi hoán đổi là chưa ghi (không so mã lượt, không so số dòng).
  const mut = await dotBien([["env, co, dauCloud, lechSo }));", "env, co, dauCloud: so.luotNhan, lechSo: [] }));"], ["timeoutS, dauTruoc: dauCloud }", "timeoutS }"]]);
  const cap2 = await capSan();
  await themTin(cap2.lc, "o7");
  await hong(cap2, { mod: mut, swapConn: catSau(cap2) }, /SYNC FAIL \[swap\]/);
  await nghi(cap2, ["o7"]);
  await xong(cap2, { mod: mut }, "tang-dan");
  assert.ok((await lechHaiPhia(cap2)).some((x) => /^sale_offers thừa .*o7/.test(x)), "đối chứng: bỏ phép so mã lượt mà không sót dòng nào — ca không phân biệt");
});

t("HT85-AC-4/cau-cu-toi-muon: câu ghi của lượt cũ COMMIT sau khi lượt kế đã so sổ → lượt kế lùi, không ghi gì, lượt sau nữa chép trọn; chiều đỏ bỏ phép so trong giao dịch", async () => {
  const dung = async (mod) => {
    const cap = await capSan();
    await themTin(cap.lc, "o7");
    // Lượt A: đứt trước khi câu ghi tới; dòng nạp của nó còn trên cloud vì lời dọn cũng đứt.
    let cauA = null;
    const that = cap.swapConn();
    const giuA = { connect: async () => { const c = await that.connect(); return { query: async (s) => { cauA = s; throw DUT(); }, lui: c.lui, dong: c.dong }; } };
    await hong({ ...cap, exec: async (s, o) => (/^DELETE FROM sync_stage\.rows WHERE run_id/.test(s) ? [] : cap.exec(s, o)) }, { swapConn: giuA }, /SYNC FAIL \[swap\]/);
    assert.ok(cauA, "tiền đề: phải giữ được câu của lượt A");
    await nghi(cap, ["o7"]);
    await thayTin(cap, "o1", 11);
    // Lượt B: câu của A tới ngay trước câu của B.
    const swapConn = swapMoc(cap, { noi: async () => { await cap.admin.query(cauA); } });
    return { cap, b: await chay(cap, { swapConn, ...(mod ? { mod } : {}) }) };
  };
  const { cap, b } = await dung();
  assert.equal(b.code, 1, b.log.slice(-400));
  assert.match(b.log, /kiểu lượt: tang-dan[\s\S]*SYNC FAIL \[swap\] .*mã lượt trên cloud đổi từ lúc bắt đầu/);
  assert.equal((await cap.admin.query("SELECT count(*)::int n FROM sale_offers WHERE last_seen = '2026-12-11T00:00:00Z'")).rows[0].n, 0, "lượt B phải lùi trọn");
  await xong(cap, {}, "tron");
  await khop(cap);
  const mut = await dotBien([["timeoutS, dauTruoc: dauCloud }", "timeoutS }"]]);
  const m = await dung(mut);
  assert.equal(m.b.code, 0, m.b.log.slice(-400));
  assert.ok((await lechHaiPhia(m.cap)).some((x) => /^sale_offers thừa .*o7/.test(x)), "đối chứng: bỏ phép so trong giao dịch mà không sót dòng nào — ca không phân biệt");
});

t("HT85-AC-4/duong-quan-tri: hoán đổi qua cổng quản trị, lỗi khoá ngoại lặp lại không mã: chậm nhất lượt thứ tư chép trọn", async () => {
  const cap = await capSan();
  await thayTin(cap, "o1", 9);
  const quaCong = { ...cap, exec: async (s, o) => {
    if (/^BEGIN;/.test(s) && s.includes("DO $tang$")) throw new Error('mgmt 400: {"message":"ERROR:  23503: violates foreign key constraint"}');
    return cap.exec(s, o);
  } };
  for (let i = 0; i < 3; i++) await hong(quaCong, { swapConn: null }, /kiểu lượt: tang-dan[\s\S]*SYNC FAIL \[swap\]/);
  await xong(quaCong, { swapConn: null }, "tron", /ba lượt liền gửi hỏng/);
  await khop(cap);
});

/** Một lượt trong tiến trình riêng để giết thật (SIGKILL). `swap` là thân của câu hoán đổi, `may` chạy trước mỗi câu đọc máy thu (biến `s`). */
async function tienTrinhChet(cap, { swap = "await exec(s);", may = "" }) {
  const ma = `
    import pg from "pg";
    import * as SC from ${JSON.stringify(pathToFileURL(path.join(DIR, "sync-cloud.mjs")).href)};
    const [, MAY, CLOUD] = process.argv.slice(1); // chỗ đầu là đường dẫn có thật: các tệp nạp vào hỏi realpath của nó
    const local = new pg.Client({ connectionString: MAY, types: SC.localTypes });
    await local.connect();
    const goc = local.query.bind(local);
    local.query = async (s, ...p) => { ${may}; return goc(s, ...p); };
    const exec = async (sql) => { const c = new pg.Client({ connectionString: CLOUD }); await c.connect(); try { const r = await c.query(sql); return Array.isArray(r) ? (r.toReversed().find((x) => x.rows?.length)?.rows ?? []) : r.rows; } finally { await c.end(); } };
    const swapConn = { connect: async () => ({ query: async (s) => { ${swap} }, lui: async () => {}, dong: async () => {} }) };
    await SC.runMain({ local, exec, swapConn, sourceEntries: ${JSON.stringify(TU_DIEN)}, env: ${JSON.stringify(BAT)}, now: () => new Date(${JSON.stringify(NGAY2().toISOString())}) });`;
  return new Promise((ok) => {
    let ra = "";
    const p = spawn(process.execPath, ["--input-type=module", "-e", ma, DIR, urlDb(cap.may), urlDb(cap.ten)], { cwd: DIR, env: { PATH: process.env.PATH, HOME: thuMuc("ht85-nha-") } });
    p.stdout.on("data", (d) => (ra += d));
    p.stderr.on("data", (d) => (ra += d));
    p.on("close", (code, tin) => ok({ code, tin, ra }));
  });
}

t("HT85-AC-4/giet: tiến trình bị SIGKILL sau COMMIT, trước ghi sổ → lượt kế chép trọn", async () => {
  const cap = await capSan();
  const [truoc] = (await cap.admin.query(SC.DAU_CLOUD_SQL)).rows;
  await thayTin(cap, "o1", 9);
  const r = await tienTrinhChet(cap, { swap: `await exec(s); process.kill(process.pid, "SIGKILL"); await new Promise(() => {});` });
  assert.equal(r.tin, "SIGKILL", r.ra.slice(-800));
  assert.match(r.ra, /kiểu lượt: tang-dan/);
  assert.notEqual((await cap.admin.query(SC.DAU_CLOUD_SQL)).rows[0].run_id, truoc.run_id, "tiền đề: lượt bị giết phải đã COMMIT");
  assert.equal((await dauSo(cap)).meta.luot_nhan, truoc.run_id, "tiền đề: sổ chưa kịp ghi");
  await xong(cap, {}, "tron", /mã lượt trên cloud khác sổ/);
  await khop(cap);
});

t("HT85-AC-4/giet-truoc-gui: tiến trình bị SIGKILL lúc đọc máy thu → lượt kế chép trọn, nêu pha; chiều đỏ không đặt dấu → lượt kế vẫn tăng dần", async () => {
  const cap = await capSan();
  await thayTin(cap, "o1", 9);
  const giet = async () => {
    const r = await tienTrinhChet(cap, { may: `if (/FROM "nights"/.test(String(s))) { process.kill(process.pid, "SIGKILL"); await new Promise(() => {}); }` });
    assert.equal(r.tin, "SIGKILL", r.ra.slice(-800));
    assert.match(r.ra, /kiểu lượt: tang-dan/);
  };
  await giet();
  await xong(cap, {}, "tron", /kiểu lượt: tron \(lượt trước hỏng ở pha truoc-gui\)/);
  await khop(cap);
  await xong(cap, {}, "tang-dan");
  await giet();
  await boMeta(cap, "dang_chay");
  await xong(cap, {}, "tang-dan");
});

t("HT85-AC-4/khong-ro: dấu cloud không đọc được, sổ chưa có mã lượt → chép trọn; máy thu không có bảng sổ → chép trọn, vẫn xong", async () => {
  const cap = await capSan();
  await xong({ ...cap, exec: async (s, o) => { if (s === SC.DAU_CLOUD_SQL) throw new Error("mgmt 500: x"); return cap.exec(s, o); } }, {}, "tron", /không đọc được mã lượt trên cloud/);
  await cap.lc.query("DELETE FROM cloud_sync_ledger_meta WHERE k = 'luot_nhan'");
  await xong(cap, {}, "tron", /sổ chưa có mã lượt/);
  await xong(cap, {}, "tang-dan");
  await cap.lc.query("DROP TABLE cloud_sync_ledger, cloud_sync_ledger_meta");
  await thayTin(cap, "o1", 9);
  for (let i = 0; i < 2; i++) await xong(cap, {}, "tron", /sổ vang/);
  await hong(cap, { moc: { suaTrao: (s) => s.replace("\nEND $chk$;", "\n  PERFORM 1 / 0;\nEND $chk$;") } }, /SYNC FAIL \[swap\]/);
  await khop(cap);
});

t("HT85-AC-4/pha: hỏng ở pha danh mục cloud, đọc, soát tên nguồn, che tên nguồn, quá trần, hoán đổi có mã lỗi, soát sau khi ghi → lượt kế chép trọn và nêu pha", async () => {
  const cap = await capSan();
  let daTrao = false;
  const ca = {
    catalog: async () => ({ c: { ...cap, exec: async () => { throw new Error("mgmt 429: x"); } }, o: {} }),
    read: async () => ({ o: { local: await localMoc(cap, (s) => { if (/FROM "nights"/.test(s)) throw new Error("đọc hỏng (thử)"); }) } }),
    scan: async () => { await cap.lc.query("UPDATE areas SET name = 'Nguonthu Gia' WHERE id = 'vn-b'"); return { o: { che: false } }; },
    che: async () => ({ o: { sourceTokens: ["khongdaucatokennay"], sourceEntries: [] } }), // có token để soát nhưng từ điển che rỗng
    tran: async () => ({ o: { env: env({ CLOUD_SYNC_TRAN_GIAY: "0.001" }) } }),
    swap: async () => ({ o: { moc: { suaTrao: (s) => s.replace("\nEND $tang$;", "\n  PERFORM 1 / 0;\nEND $tang$;") } } }),
    gate: async () => { daTrao = false; return { c: { ...cap, exec: async (s, o) => { if (daTrao) throw new Error("soát hỏng (thử)"); return cap.exec(s, o); } }, o: { swapConn: swapMoc(cap, { sau: () => { daTrao = true; } }) } }; },
  };
  let ngay = 9;
  for (const [pha, dung] of Object.entries(ca)) {
    await thayTin(cap, "o1", ngay++);
    const { c = cap, o } = await dung();
    await hong(c, o, new RegExp(`kiểu (?:đặt|lượt): tang-dan[\\s\\S]*SYNC FAIL \\[${pha}\\]`));
    if (pha === "scan") await cap.lc.query("UPDATE areas SET name = 'B' WHERE id = 'vn-b'");
    await xong(cap, {}, "tron", new RegExp(`kiểu lượt: tron \\(lượt trước hỏng ở pha ${pha}\\)`));
    await khop(cap, pha);
    await xong(cap, {}, "tang-dan");
  }
});

// ---------------------------------------------------------------- AC-5 (phần sổ)
const KHOA_GIA = Array.from({ length: 8 }, (_, i) => `khoa-gia-ht85-${i}-${"y".repeat(10)}`);
/** Thư mục nhà giả với tệp cấu hình quyền 600, tám khoá giả; `them` là các dòng nối thêm. */
function nhaGia(them = "") {
  const n = thuMuc("ht85-nha-");
  mkdirSync(path.join(n, ".oneinvest"));
  const tep = path.join(n, ".oneinvest/cloud.env");
  writeFileSync(tep, `SUPABASE_MGMT_TOKEN=${KHOA_GIA[0]}\n${KHOA_GIA.slice(1).map((v, i) => `KHOA_${i}=${v}`).join("\n")}\n${them}`);
  chmodSync(tep, 0o600);
  return { n, tep };
}
async function lenh(cap, args, { tep, now = NGAY2(), logTep = "/khong-co" } = {}) {
  const ra = [];
  const ma = await chayLenh(args, { tep, dbUrl: urlDb(cap.may), logTep, now, out: (s) => ra.push(s), err: (s) => ra.push(s) });
  const chu = ra.join("\n");
  for (const k of KHOA_GIA) assert.ok(!chu.includes(k), `lệnh ${args[0]} in giá trị khoá`);
  return { ma, chu };
}

t("HT85-AC-5/ep-tron: ép rồi hai lượt: trọn, tăng dần; ép giữa lượt thì lượt kế mới trọn, đúng một lần", async () => {
  const cap = await capSan();
  assert.equal((await lenh(cap, ["ep-tron"])).ma, 0);
  await xong(cap, {}, "tron", /ép một lượt trọn/);
  await xong(cap, {}, "tang-dan");
  await thayTin(cap, "o1", 9);
  await xong(cap, { swapConn: swapMoc(cap, { noi: async () => { assert.equal((await lenh(cap, ["ep-tron"])).ma, 0); } }) }, "tang-dan");
  await xong(cap, {}, "tron", /ép một lượt trọn/);
  await xong(cap, {}, "tang-dan");
});

t("HT85-AC-5/xem: in sáu ý, không in giá trị khoá nào", async () => {
  const cap = await capSan();
  const { tep, n } = nhaGia();
  const logTep = path.join(n, "cloud-sync.log");
  writeFileSync(logTep, (await chay(cap)).log + "\nJOB STEP [cloud-sync] bước sync-cloud mã 0 giây 3 nhanh 0\n");
  await cap.lc.query("INSERT INTO cloud_sync_ledger_meta (k, v) VALUES ('chan', $1)", [JSON.stringify({ sale_offers: { xoa: 4, so: 6, tu: "2026-12-02T03:00:00.000Z" } })]);
  assert.equal((await lenh(cap, ["bat"], { tep })).ma, 0);
  const x = await lenh(cap, ["xem"], { tep, logTep });
  assert.equal(x.ma, 0, x.chu);
  for (const re of [/^kiểu đặt: tăng dần \(tang-dan\)$/m, /^trần lượt tăng dần: 240 giây; đổi quá 200000 dòng thì chép trọn$/m, /^sổ: tốt; \d+ dòng; đối soát gần nhất 2026-12-02;/m,
    /^bảng đang bị chặn xoá: sale_offers 4 khoá trên 6 từ 2026-12-02/m, /^lượt gần nhất: tang-dan, mã 0, bắt đầu /m, /^lượt tăng dần hỏng trong 24 giờ: 0$/m]) assert.match(x.chu, re);
  await cap.lc.query("INSERT INTO cloud_sync_ledger_meta (k, v) VALUES ('mo:sale_offers', $1)", [JSON.stringify({ xoa: 4, ly_do: "thử", luc: "2020-01-01T00:00:00.000Z" })]);
  assert.match((await lenh(cap, ["xem"], { tep, logTep })).chu, /^bảng đang bị chặn xoá: sale_offers 4 khoá trên 6 .* \(lệnh mở 4 khoá đã hết hiệu lực/m);
  const hongLuot = (h) => `sync bắt đầu 2026-12-02T0${h}:00:00.000Z\n  kiểu đặt: tang-dan\nSYNC FAIL [read] 2026-12-02T0${h}:01:00.000Z: thử\nJOB STEP [cloud-sync] bước sync-cloud mã 1 giây 60 nhanh 0\n`;
  writeFileSync(logTep, hongLuot(1) + hongLuot(2));
  assert.match((await lenh(cap, ["xem"], { tep, logTep })).chu, /^lượt tăng dần hỏng trong 24 giờ: 2$/m);
  writeFileSync(tep, readFileSync(tep, "utf8").replace("CLOUD_SYNC_KIEU=tang-dan", "CLOUD_SYNC_KIEU=tangdan"));
  assert.match((await lenh(cap, ["xem"], { tep, logTep })).chu, /^kiểu đặt: CLOUD_SYNC_KIEU sai khuôn, lượt sẽ dừng ngay/m);
});

// ---------------------------------------------------------------- AC-6
/** Chạy sync-cloud.mjs như launchd chạy: một tiến trình, thư mục nhà giả, `fetch` thay bằng DB đóng vai cloud (tệp nạp trước). */
function tienTrinh(cap, n, tep = path.join(DIR, "sync-cloud.mjs")) {
  const dem = path.join(n, "so-loi-goi");
  const gia = path.join(n, "fetch-gia.mjs");
  writeFileSync(gia, `import { createRequire } from "node:module";
import { appendFileSync } from "node:fs";
const pg = createRequire(${JSON.stringify(path.join(DIR, "package.json"))})("pg");
globalThis.fetch = async (url, { body }) => {
  appendFileSync(${JSON.stringify(dem)}, "1\\n");
  const c = new pg.Client({ connectionString: ${JSON.stringify(urlDb(cap.ten))} });
  await c.connect();
  try {
    const r = await c.query(JSON.parse(body).query);
    const rows = Array.isArray(r) ? ([...r].reverse().find((x) => x.rows?.length)?.rows ?? []) : r.rows;
    return new Response(JSON.stringify(rows), { status: 200 });
  } catch (e) {
    return new Response(JSON.stringify({ message: "Failed to run sql query: ERROR:  " + e.code + ": " + e.message }), { status: 400 });
  } finally {
    await c.end();
  }
};\n`);
  writeFileSync(dem, "");
  return new Promise((ok) => {
    let ra = "";
    const p = spawn(process.execPath, ["--import", pathToFileURL(gia).href, tep], { cwd: DIR, env: { PATH: process.env.PATH, HOME: n, DATABASE_URL: urlDb(cap.may) } });
    p.stdout.on("data", (d) => (ra += d));
    p.stderr.on("data", (d) => (ra += d));
    p.on("close", (code) => {
      for (const k of KHOA_GIA) assert.ok(!ra.includes(k), "nhật ký lượt in giá trị khoá");
      ok({ code, log: ra, loiGoi: readFileSync(dem, "utf8").split("\n").length - 1 });
    });
  });
}

t("HT85-AC-6/tep: lệnh đồng bộ chạy như một tiến trình đọc kiểu, trần, N từ tệp cấu hình; trần sai khuôn thì dừng trước mọi lời gọi; chiều đỏ → trần 100 s", async () => {
  const cap = await moCap();
  const { n, tep } = nhaGia();
  const a = await tienTrinh(cap, n);
  assert.equal(a.code, 0, a.log.slice(-900));
  assert.match(a.log, /kiểu lượt: tron \(CLOUD_SYNC_KIEU=\(vắng\)\); trần 1500 s/);
  assert.ok(a.loiGoi > 5, "tiền đề: lời gọi cloud phải đi qua fetch giả");
  assert.equal((await lenh(cap, ["bat"], { tep })).ma, 0);
  // Sổ đã dựng ở lượt trước, nhưng trước 03:00 thì chưa đối soát: cho một lượt nữa nếu cần rồi mới đòi tăng dần.
  let b = await tienTrinh(cap, n);
  if (/đối soát ngày/.test(b.log)) b = await tienTrinh(cap, n);
  assert.equal(b.code, 0, b.log.slice(-900));
  assert.match(b.log, /kiểu lượt: tang-dan; trần 240 s; đổi quá 200000 dòng thì chép trọn/);
  assert.doesNotMatch(b.log, /SYNC FAIL/);
  const chu = readFileSync(tep, "utf8");
  writeFileSync(tep, `${chu}CLOUD_SYNC_DOI_TOI_DA=4321\n`);
  assert.match((await tienTrinh(cap, n)).log, /kiểu lượt: tang-dan; trần 240 s; đổi quá 4321 dòng/);
  writeFileSync(tep, chu.replace("CLOUD_SYNC_TRAN_GIAY=240", "CLOUD_SYNC_TRAN_GIAY=hai-tram"));
  const d = await tienTrinh(cap, n);
  assert.equal(d.code, 1);
  assert.match(d.log, /SYNC FAIL \[env\] .*CLOUD_SYNC_TRAN_GIAY/);
  assert.equal(d.loiGoi, 0, "trần sai khuôn mà vẫn gọi cloud");
  writeFileSync(tep, chu.replace("CLOUD_SYNC_KIEU=tang-dan", "CLOUD_SYNC_KIEU=tangdan"));
  const e = await tienTrinh(cap, n);
  assert.equal(e.code, 1);
  assert.match(e.log, /SYNC FAIL \[env\] .*CLOUD_SYNC_KIEU/);
  assert.equal(e.loiGoi, 0, "kiểu sai khuôn mà vẫn gọi cloud");
  assert.equal((await lenh(cap, ["tat"], { tep })).ma, 0);
  assert.match((await tienTrinh(cap, n)).log, /kiểu lượt: tron \(CLOUD_SYNC_KIEU=\(vắng\)\)/);
  // N gõ sai: tăng dần bật thì dừng nêu tên biến, trước mọi lời gọi; `tat` là chạy lại được dù dòng N sai còn trong tệp.
  const chuTat = readFileSync(tep, "utf8");
  writeFileSync(tep, `${chuTat.replace(/\n?$/, "\n")}CLOUD_SYNC_DOI_TOI_DA=20O000\n`);
  assert.equal((await lenh(cap, ["bat"], { tep })).ma, 0);
  const f = await tienTrinh(cap, n);
  assert.equal(f.code, 1);
  assert.match(f.log, /SYNC FAIL \[env\] .*CLOUD_SYNC_DOI_TOI_DA/);
  assert.equal(f.loiGoi, 0, "N sai khuôn mà vẫn gọi cloud");
  assert.equal((await lenh(cap, ["tat"], { tep })).ma, 0);
  const g = await tienTrinh(cap, n);
  assert.equal(g.code, 0, g.log.slice(-900));
  assert.match(g.log, /kiểu lượt: tron \(CLOUD_SYNC_KIEU=\(vắng\)\)/);
  writeFileSync(tep, chuTat);
  // Chiều đỏ: bản sao chỉ đọc trần từ môi trường tiến trình.
  assert.equal((await lenh(cap, ["bat"], { tep })).ma, 0);
  const goc = readFileSync(path.join(DIR, "sync-cloud.mjs"), "utf8");
  const doan = "{ ...docCauHinhTep(env), ...process.env }";
  assert.equal(goc.split(doan).length, 2);
  const ban = path.join(DIR, `.dot-bien-${process.pid}-ht85-ac6-sync-cloud.mjs`);
  writeFileSync(ban, goc.replace(doan, "{ CLOUD_SYNC_KIEU: docCauHinhTep(env).CLOUD_SYNC_KIEU, ...process.env }"));
  try {
    assert.match((await tienTrinh(cap, n, ban)).log, /kiểu lượt: tang-dan; trần 100 s/, "đối chứng: bản sao phải in trần 100 s");
  } finally {
    rmSync(ban, { force: true });
  }
});

t("HT85-AC-6/qua-tran: giữ bước ghi quá trần: SYNC FAIL [tran], cloud không đổi, có cờ hỏng, lượt kế chép trọn", async () => {
  const cap = await capSan();
  await thayTin(cap, "o1", 9);
  const truoc = await dau(cap);
  await hong(cap, { env: env({ CLOUD_SYNC_TRAN_GIAY: "20", CLOUD_SYNC_GIAY_NGHIN_DONG: "0.001" }), swapPause: 40 }, /kiểu lượt: tang-dan; trần 20 s[\s\S]*SYNC FAIL \[tran\]/);
  assert.deepEqual(await dau(cap), truoc);
  assert.equal((await dauSo(cap)).meta.hong, "pha tran");
  await xong(cap, {}, "tron", /lượt trước hỏng ở pha tran/);
  await khop(cap);
});

t("HT85-AC-6/qua-tran-quan-tri: hoán đổi qua cổng quản trị quá trần: cũng là SYNC FAIL [tran], cloud không đổi, lượt kế chép trọn", async () => {
  const cap = await capSan();
  await thayTin(cap, "o1", 9);
  const truoc = await dau(cap);
  const cong = SC.mgmtExec("khoa-gia", { fetchImpl: async (_url, { body }) => {
    try {
      return new Response(JSON.stringify((await cap.exec(JSON.parse(body).query)) ?? []), { status: 200 });
    } catch (e) {
      return new Response(JSON.stringify({ message: `Failed to run sql query: ERROR:  ${e.code}: ${e.message}` }), { status: 400 });
    }
  } });
  await hong({ ...cap, exec: cong }, { swapConn: null, env: env({ CLOUD_SYNC_TRAN_GIAY: "20", CLOUD_SYNC_GIAY_NGHIN_DONG: "0.001" }), swapPause: 40 }, /kiểu lượt: tang-dan; trần 20 s[\s\S]*SYNC FAIL \[tran\]/);
  assert.deepEqual(await dau(cap), truoc);
  await xong(cap, {}, "tron", /lượt trước hỏng ở pha tran/);
  await khop(cap);
});

// ---------------------------------------------------------------- AC-11
const MAT = {
  // 4 tin nghỉ, 4 tin mới (kèm căn ↔ tin): mất 67 % khoá mà tổng mỗi bảng không tụt.
  "tong-khong-tut": async (cap) => {
    await nghi(cap, ["o1", "o2", "o3", "o4"]);
    for (const id of ["n1", "n2", "n3", "n4"]) await themTin(cap.lc, id);
    await cap.lc.query("INSERT INTO property_offers (property_id, offer_id) VALUES ($1, 'n1'), ($1, 'n2')", [GOC.p1]);
  },
  "tong-tut": (cap) => nghi(cap, ["o1", "o2", "o3", "o4"]),
};
const datMeta = (cap, k, v) => cap.lc.query("INSERT INTO cloud_sync_ledger_meta (k, v) VALUES ($1, $2) ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v", [k, v]);
const boMeta = (cap, k) => cap.lc.query("DELETE FROM cloud_sync_ledger_meta WHERE k = $1", [k]);
const BAY_LUOT = [
  ["tăng dần", {}],
  ["đổi quá nhiều", { env: { ...BAT, CLOUD_SYNC_DOI_TOI_DA: "1" } }],
  ["cờ hỏng", {}, (cap) => datMeta(cap, "hong", "pha swap"), (cap) => boMeta(cap, "hong")],
  ["sau 03:00", { now: NGAY3_0300 }],
  ["ép trọn", {}, (cap) => datMeta(cap, "ep_tron", "x"), (cap) => boMeta(cap, "ep_tron")],
  ["--tron", { co: { tron: true } }],
  ["đã tắt", { env: { CLOUD_SYNC_KIEU: "tron" } }],
];

for (const [loai, mat] of Object.entries(MAT)) {
  t(`HT85-AC-11/${loai}: máy thu mất 67 % tin: bảy kiểu lượt đều dừng, 0 lời gọi gửi, cloud không đổi${loai === "tong-khong-tut" ? "; chiều đỏ chỉ chặn lượt tăng dần → lượt sau 03:00 đẩy lên" : ""}`, async () => {
    const cap = await capSan();
    await mat(cap);
    const truoc = await dau(cap);
    const ngayTron = (await dauSo(cap)).meta.tron_ngay;
    for (const [ten, o, dat, go] of BAY_LUOT) {
      await dat?.(cap);
      cap.ghiMgmt.length = 0;
      const pgTruoc = cap.ghiPg.length;
      const r = await chay(cap, o);
      assert.equal(r.code, 1, `lượt ${ten} đẩy việc xoá quá nửa lên cloud`);
      assert.match(r.log, /SYNC FAIL \[shrink\] .*sale_offers \(4 khoá trên 6\)/, ten);
      assert.match(r.log, /^ {2}CHẶN XOÁ sale_offers: 4 khoá trên 6; mở: node scripts\/cloud-sync-kieu\.mjs mo-chan --bang sale_offers --xoa 4 --ly-do/m, ten);
      assert.equal(cap.ghiMgmt.filter(laNap).length, 0, `lượt ${ten} đã gửi dòng`);
      assert.equal(cap.ghiPg.length, pgTruoc, `lượt ${ten} đã hoán đổi`);
      assert.deepEqual(await dau(cap), truoc, `lượt ${ten} đổi cloud`);
      const so = await dauSo(cap);
      assert.equal(so.meta.tron_ngay, ngayTron, `lượt ${ten} ghi ngày đối soát`);
      assert.deepEqual([JSON.parse(so.meta.chan).sale_offers.xoa, so.meta.thu_lai], [4, undefined]);
      await go?.(cap);
    }
    if (loai !== "tong-khong-tut") return;
    const mut = await dotBien([["  if (xet.chan.length) {", "  if (xet.chan.length && kieu === \"tang-dan\") {"]]);
    const m = await chay(cap, { mod: mut, now: NGAY3_0300 });
    assert.equal(m.code, 0, `đối chứng: bản chỉ chặn lượt tăng dần phải đẩy lên ở lượt sau 03:00 — ${m.log.slice(-400)}`);
    assert.notDeepEqual(await dau(cap), truoc);
  });
}

t("HT85-AC-11/so-day: sổ băm đầy mà máy thu chỉ còn 3 tin thì lượt trọn và tăng dần đều dừng, không gửi gì; chiều đỏ bỏ đếm khoá theo sổ → lượt trọn đẩy lên", async () => {
  const cap = await capSan();
  // 30.000 khoá sổ không còn tin nào ở máy thu (quá một khúc đọc sổ). Cloud 6 tin, máy thu 3: tổng dòng không tụt dưới nửa nên chỉ sổ băm thấy.
  await cap.lc.query("INSERT INTO cloud_sync_ledger (tbl, pk, h, run_id) SELECT 'sale_offers', 'cu-' || i, h, run_id FROM generate_series(1, 30000) i, (SELECT h, run_id FROM cloud_sync_ledger WHERE tbl = 'sale_offers' LIMIT 1) m");
  await nghi(cap, ["o3", "o4", "o5"]);
  const truoc = await dau(cap);
  for (const [ten, o] of [["trọn", { co: { tron: true } }], ["đã tắt", { env: { CLOUD_SYNC_KIEU: "tron" } }], ["tăng dần", {}]]) {
    cap.ghiMgmt.length = 0;
    const pgTruoc = cap.ghiPg.length;
    const r = await chay(cap, o);
    assert.equal(r.code, 1, `lượt ${ten} đẩy việc xoá quá nửa lên cloud`);
    assert.match(r.log, /SYNC FAIL \[shrink\] .*sale_offers \(30003 khoá trên 30006\)/, ten);
    assert.equal(cap.ghiMgmt.filter(laNap).length, 0, `lượt ${ten} đã gửi dòng`);
    assert.equal(cap.ghiPg.length, pgTruoc, `lượt ${ten} đã hoán đổi`);
    assert.deepEqual(await dau(cap), truoc, `lượt ${ten} đổi cloud`);
  }
  const mut = await dotBien([["xoaTheoSo = so?.soDong > 0 ? await demXoaTheoSo(local, bangSo) : new Map();", "xoaTheoSo = new Map();"]]);
  const m = await chay(cap, { mod: mut, co: { tron: true } });
  assert.equal(m.code, 0, `đối chứng: bản không đếm khoá theo sổ phải đẩy lên — ${m.log.slice(-400)}`);
  assert.notDeepEqual(await dau(cap), truoc);
});

t("HT85-AC-11/mo-chan: mở sai bảng, thiếu số, thiếu lý do, quá 24 giờ thì vẫn chặn; mở đúng thì qua một lượt, có dòng ops_audit; lần sau lại chặn", async () => {
  const cap = await capSan();
  await MAT["tong-tut"](cap);
  const mo = (bang, xoa, o = {}, lyDo = ["--ly-do", "thu"]) => lenh(cap, ["mo-chan", "--bang", bang, "--xoa", String(xoa), ...lyDo], o);
  assert.equal((await mo("sale_offers", 4)).ma, 2, "chưa bị chặn lần nào thì không có gì để mở");
  await hong(cap, {}, /\[shrink\]/);
  const chan = JSON.parse((await dauSo(cap)).meta.chan);
  assert.deepEqual(Object.keys(chan).sort(), ["offer_price_rank", "property_offers", "sale_offers"]);
  for (const r of [await mo("nights", 4), await mo("sale_offers", 3), await mo("sale_offers", 4, {}, [])]) assert.equal(r.ma, 2, r.chu);
  assert.equal(Object.keys((await dauSo(cap)).meta).filter((k) => k.startsWith("mo:")).length, 0);
  const moHet = async (now, tru = []) => {
    for (const [b, x] of Object.entries(chan)) {
      if (tru.includes(b)) continue;
      const m = await mo(b, x.xoa, { now });
      assert.equal(m.ma, 0, m.chu);
    }
  };
  await moHet(new Date(NGAY2().getTime() - 25 * 3600_000));
  await hong(cap, {}, /\[shrink\]/);
  // Chỉ mở một bảng: cả lượt vẫn đứng.
  assert.equal((await mo("sale_offers", 4)).ma, 0);
  await hong(cap, {}, /\[shrink\] .*offer_price_rank/);
  await moHet(NGAY2(), ["sale_offers"]); // bảng đã mở không còn trong danh sách chặn, lệnh mở của nó vẫn chờ
  const r = await xong(cap, {}, "tang-dan", /xoá quá nửa sale_offers: đi tiếp vì có lệnh mở của người \(thu\)/);
  assert.equal(r.kq.soXoa.sale_offers, 4);
  await khop(cap);
  const meta = (await dauSo(cap)).meta;
  assert.deepEqual(Object.keys(meta).filter((k) => k === "chan" || k.startsWith("mo:")), [], "lệnh mở chỉ dùng một lần");
  const { rows } = await cap.lc.query("SELECT detail FROM ops_audit WHERE action = 'cloud-sync:mo-chan' ORDER BY id DESC LIMIT 1");
  assert.equal(rows[0].detail.ly_do, "thu");
  await nghi(cap, ["o5", "o6"]);
  await hong(cap, {}, /\[shrink\] .*sale_offers \(2 khoá trên 2\)/);
  // Trả lại tin: tự hết chặn.
  await cap.lc.query("UPDATE sale_offer_records SET retired_at = NULL, retired_reason = NULL WHERE offer_id IN ('o5', 'o6')");
  await xong(cap, {}, "tang-dan");
  assert.equal((await dauSo(cap)).meta.chan, undefined);
  await khop(cap);
});

t("HT85-AC-11/bang-co-lai: bảng bị bỏ qua một lượt trọn rồi có lại với 67 % khoá khác vẫn bị chặn", async () => {
  const cap = await moCap();
  await themKhoa(cap, "registry_projects", "project_node_id");
  await gieoDuAn(cap, [[1, "Du an mot"], [2, "Du an hai"], [3, "Du an ba"]]);
  await xong(cap, {}, "tron");
  await gieoDuAn(cap, []);
  await xong(cap, { co: { tron: true } }, "tron", /bỏ qua registry_projects/);
  await gieoDuAn(cap, [[1, "Du an mot"], [4, "Du an bon"], [5, "Du an nam"]]);
  for (const o of [{}, { co: { tron: true } }]) await hong(cap, o, /SYNC FAIL \[shrink\] .*registry_projects \(2 khoá trên 3\)/);
});

t("HT85-AC-11/lop-cu: dải diện tích có dòng sổ hợp lệ thì qua; tên nguồn hay quyền đọc công khai cấy vào thì dừng ở cả hai kiểu", async () => {
  const cap = await moCap();
  await themKhoa(cap, "offer_area_band", "offer_id");
  await cap.lc.query("CREATE TABLE dai_thu AS SELECT * FROM offer_area_band");
  await cap.lc.query("DROP VIEW offer_area_band CASCADE");
  await cap.lc.query("ALTER TABLE dai_thu RENAME TO offer_area_band");
  for (let i = 1; i <= 6; i++) await cap.lc.query("INSERT INTO offer_area_band (offer_id, area_low, area_high, muc, n, rule_id) VALUES ($1, 40, 50, 'toa', 3, 'dtsr-toa')", [`o${i}`]);
  const a = await xong(cap, {}, "tron");
  assert.equal(a.kq.soGui.offer_area_band, 6);
  await cap.lc.query("DELETE FROM offer_area_band WHERE offer_id IN ('o1', 'o2', 'o3', 'o4')");
  await hong(cap, {}, /\[shrink\] .*offer_area_band \(4 khoá trên 6\)/);
  await cap.lc.query("INSERT INTO ops_audit (actor, action, env, detail) VALUES ('thu', 'dtsr:dai', 'local', '{\"remaining\": 2}')");
  await xong(cap, {}, "tang-dan", /xoá offer_area_band: 4 khoá trên 6/);
  await khop(cap);
  await cap.lc.query("UPDATE areas SET name = 'Nguonthu Gia' WHERE id = 'vn-b'");
  for (const tron of [false, true]) {
    await boMeta(cap, "hong");
    await hong(cap, { che: false, co: { tron } }, /SYNC FAIL \[scan\]/);
  }
  await cap.lc.query("UPDATE areas SET name = 'B' WHERE id = 'vn-b'");
  await boMeta(cap, "hong");
  await cap.admin.query("GRANT SELECT ON public.sale_offers TO anon");
  for (const tron of [false, true]) await hong(cap, { co: { tron } }, /SYNC FAIL \[[a-z-]+\] .*anon/);
});
