// sync-cloud-nam-bang-pg.test.mjs — HT109: năm bảng danh bạ mà máy thu giữ dưới dạng view, không có khoá, nên ca HT85-AC-2/tung-cot (lượt khô, khoá lấy
// ở máy thu) không đo được chúng. Ở đây lượt đồng bộ THẬT (runMain) chạy giữa hai DB của cụm PostGIS dùng một lần; lược đồ và quyền năm bảng phía
// cloud dựng từ chính các tệp docs/ops/cloud-schema-catchup-* và cloud-grant-* đã áp trên cloud thật. Không lời gọi nào ra khỏi máy.
//   bash db/db-thu.sh oneinvest_suite_ht109 --chay-trong node --test --test-concurrency=1 pipeline/sync-cloud-nam-bang-pg.test.mjs
// Tên nguồn trong bộ dựng là giả.
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { donCum, DUNG_MOT_LAN } from "./tests/cum-rieng.mjs"; // phải đứng trước cum-cloud.mjs
import * as SC from "./sync-cloud.mjs";
import { BAT, chay, dotBien, dungCum, moCap, moLocal, q, t, themTin, TRONG_CUM, TU_DIEN } from "./tests/cum-cloud.mjs";
import { docNho, ghiNho, inKetQua, KHOA, NAM_BANG, soNamBang } from "./scripts/so-nam-bang-cloud.mjs";

dungCum();
donCum();
const OPS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../docs/ops");
const CUA_TIN = ["offer_registry_link", "offer_area_band"];

// Trên CI và trong hai nửa test:a, test:b (CI=true) thì phải chạy thật: không được bỏ qua mà vẫn xanh.
test("HT109/0 chạy trong cụm dùng một lần, không có khoá cloud trong môi trường", { skip: !DUNG_MOT_LAN && process.env.CI !== "true" && "không phải cụm dùng một lần: chạy bằng bash db/db-thu.sh oneinvest_suite_ht109 --chay-trong …" }, () => {
  assert.ok(TRONG_CUM, "CI mà bộ thử không nhận ra cụm dùng một lần");
  for (const k of ["SUPABASE_MGMT_TOKEN", "SYNC_SWAP_PASSWORD", "SYNC_SWAP_URL"]) assert.equal(process.env[k], undefined, `môi trường còn ${k}`);
});

// Ca thuần, không DB, nên chạy ở mọi nơi.
test("HT109/ma-thoat: 0 khớp có mốc so · 1 lệch, có mốc hay không · 3 lượt chen vào · 4 chưa có mốc so, còn hay không còn dòng khác sổ", () => {
  const xem = (o) => {
    const chu = [];
    return [inKetQua({ luot: "l", chen: false, bang: { registry_projects: { cloud: 5, daSo: 4, doiSau: o.khac ?? 1, gui: 0 } }, lech: [], soi: false, ...o }, (s) => chu.push(s)), chu.at(-1)];
  };
  assert.deepEqual([xem({}), xem({ khac: 0 }), xem({ soi: true }), xem({ soi: true, khac: 0 }), xem({ lech: ["x"] }), xem({ lech: ["x"], soi: true }), xem({ chen: true })].map((x) => x[0]), [4, 4, 0, 0, 1, 1, 3]);
  assert.match(xem({})[1], /^CHƯA KẾT LUẬN ĐƯỢC: .*1 dòng đang khác sổ/);
  assert.match(xem({ soi: true })[1], /^khớp: .*1 dòng vừa đổi, lần đo kế soi tiếp$/);
  assert.match(xem({ chen: true })[1], /^KHÔNG KẾT LUẬN: có lượt đồng bộ/);
});

// ---------------------------------------------------------------- dữ liệu thử
/** Cột có ràng buộc CHECK trên cloud: chỉ nhận các giá trị này. */
const CHON = {
  "registry_projects.status": ["active", "retired"], "offer_registry_link.muc": ["toa", "can"], "offer_registry_link.xung_dot_muc": ["toa", "truc"],
  "offer_area_band.muc": ["toa", "truc"], "project_public_profiles.development_status": ["Complete"], "project_public_profiles.sales_status": ["OnSale"],
  "project_public_profiles.status_badge": ["dang_mo_ban", "da_ban_giao"],
};
const khoaThu = (b, i) => (CUA_TIN.includes(b) ? `o${i}` : b === "registry_buildings" ? `bld_thu_${i}` : 1000 + i);
/** Giá trị thứ `lan` của cột `c` ở dòng `i`; undefined = cột không có giá trị khác. Chữ có nháy, gạch chéo, dấu tiếng Việt; số có số 0 cuối. */
function giaTri(b, c, u, i, lan) {
  if (c === KHOA[b]) return khoaThu(b, i);
  const chon = CHON[`${b}.${c}`];
  if (chon) return chon[lan];
  const n = i * 10 + lan;
  const m = { text: `Thử "${c}" \\ số ${n}`, int2: n, int4: n, int8: n, numeric: `${n}.50`, bool: lan % 2 === 1, date: `2026-11-${10 + n % 18}`,
    timestamptz: `2026-12-01T0${i % 10}:00:0${lan}.125Z`, _text: [`tên, ${n}`, `khác "${n}"`] };
  assert.ok(u in m, `kiểu cột chưa có giá trị thử: ${b}.${c} ${u}`);
  return m[u];
}
const them = (cap, b, dong) => {
  const c = Object.keys(dong);
  return cap.lc.query(`INSERT INTO thu_${b} (${c.map(q).join(", ")}) VALUES (${c.map((_, k) => `$${k + 1}`).join(", ")})`, Object.values(dong));
};
const sua = async (cap, b, i, c, v) => {
  const r = await cap.lc.query(`UPDATE thu_${b} SET ${q(c)} = $1 WHERE ${q(KHOA[b])} = $2`, [v, khoaThu(b, i)]);
  assert.equal(r.rowCount, 1, `${b}.${c}: sửa ${r.rowCount} dòng ${i}`);
};
const daySau = (cot, i, bo = () => false) => Object.fromEntries([...cot].map(([c, x]) => [c, bo(x, c) ? null : giaTri(x.b, c, x.u, i, 0)]));

/** Cặp máy thu và cloud. Ở máy thu, năm view đọc từ bảng thu_<tên> để sửa được từng cột; vẫn là view, vẫn không khoá. Sáu dòng mỗi bảng: dòng 2 để
 *  NULL mọi cột được phép NULL. Trả kèm `cot`: bảng → Map(cột → { b, u, rong }). */
async function capNam({ cotLa } = {}) {
  const cap = await moCap();
  const tep = readdirSync(OPS);
  for (const b of NAM_BANG) await cap.admin.query(`DROP TABLE public.${q(b)} CASCADE`);
  for (const f of ["cloud-schema-catchup-2026-12-01-gan-tin.sql", "cloud-schema-catchup-2026-12-02-offer-area-band.sql", "cloud-schema-catchup-2026-12-05-trang-du-an.sql", "cloud-schema-catchup-2026-12-21-so-du-an.sql",
    "cloud-grant-2026-12-01-gan-tin-sync-swap.sql", "cloud-grant-2026-12-02-offer-area-band-sync-swap.sql", "cloud-grant-2026-12-05-trang-du-an-sync-swap.sql", "cloud-grant-2026-12-21-so-du-an-sync-swap.sql"]) {
    assert.ok(tep.includes(f), `thiếu docs/ops/${f}`);
    await cap.admin.query(readFileSync(path.join(OPS, f), "utf8"));
  }
  for (const i of [7, 8, 9]) await themTin(cap.lc, `o${i}`);
  await cap.lc.query("INSERT INTO danh_ba_so_du_an_phien (lam_luc, so_dong, so_doi) VALUES (now(), 6, 0)");
  cap.cot = {};
  if (cotLa) { // cột lạ: chỉ ở view của máy thu, hay ở cả hai phía với kiểu mà bộ thử chưa có giá trị
    const { rows: [{ d }] } = await cap.lc.query("SELECT pg_get_viewdef('registry_projects'::regclass) AS d");
    await cap.lc.query(`CREATE OR REPLACE VIEW registry_projects AS SELECT v.*, NULL::${cotLa.kieu} AS cot_la FROM (${d.replace(/;\s*$/, "")}) v`);
    if (cotLa.haiPhia) await cap.admin.query(`ALTER TABLE registry_projects ADD COLUMN cot_la ${cotLa.kieu}`);
  }
  for (const b of NAM_BANG) {
    await cap.lc.query(`CREATE TABLE thu_${b} AS SELECT * FROM ${q(b)} WITH NO DATA`);
    await cap.lc.query(`CREATE OR REPLACE VIEW ${q(b)} AS SELECT * FROM thu_${b}`);
    const COT = `SELECT a.attname c, y.typname u, NOT a.attnotnull rong FROM pg_attribute a JOIN pg_type y ON y.oid = a.atttypid
      WHERE a.attrelid = '${b}'::regclass AND a.attnum > 0 AND NOT a.attisdropped ORDER BY a.attnum`;
    const may = (await cap.lc.query(COT)).rows;
    const cloud = (await cap.admin.query(COT)).rows;
    assert.deepEqual(may.map((x) => x.c).sort(), cloud.map((x) => x.c).sort(), `${b}: cột máy thu khác lược đồ cloud`);
    assert.equal((await cap.lc.query("SELECT 1 FROM pg_index WHERE indrelid = $1::regclass", [b])).rowCount, 0, `tiền đề: ${b} không có khoá ở máy thu`);
    cap.cot[b] = new Map(cloud.map((x) => [x.c, { b, u: x.u, rong: x.rong }]));
    for (let i = 1; i <= 6; i++) await them(cap, b, daySau(cap.cot[b], i, (x) => i === 2 && x.rong));
  }
  return cap;
}

// ---------------------------------------------------------------- chạy và so
async function luot(cap, kieu, thu = {}) {
  const r = await chay(cap, { env: BAT, ...thu });
  assert.equal(r.code, 0, r.log.slice(-900));
  assert.equal(r.kq.kieu, kieu, r.log.slice(0, 600));
  const lay = (o) => Object.fromEntries(NAM_BANG.map((b) => [b, o[b] ?? 0]));
  return { gui: lay(r.kq.soGui), xoa: lay(r.kq.soXoa), log: r.log };
}
/** Phép so thứ hai, không dùng băm, sổ hay lượt khô: đọc thẳng hai DB bằng to_jsonb. Trả ["bảng.cột" | "bảng thiếu/thừa khoá"]. */
async function soThang(cap) {
  const ra = [];
  for (const b of NAM_BANG) {
    const doc = async (c, loc) => new Map((await c.query(`SELECT ${q(KHOA[b])}::text k, to_jsonb(x)::text j FROM ${q(b)} x${loc}`)).rows.map((r) => [r.k, JSON.parse(r.j)]));
    const may = await doc(cap.lc, CUA_TIN.includes(b) ? " WHERE offer_id IN (SELECT offer_id FROM sale_offers)" : "");
    const cloud = await doc(cap.admin, "");
    for (const k of may.keys()) if (!cloud.has(k)) ra.push(`${b} thiếu ${k}`);
    for (const [k, y] of cloud) {
      if (!may.has(k)) ra.push(`${b} thừa ${k}`);
      else for (const c of cap.cot[b].keys()) if (JSON.stringify(may.get(k)[c]) !== JSON.stringify(y[c])) ra.push(`${b}.${c}`);
    }
  }
  return [...new Set(ra)].sort();
}
/** Kết nối chỉ đọc tới máy thu, như lệnh so mở khi chạy thật. */
const chiDoc = async (cap) => {
  if (cap.doc) return cap.doc;
  const c = await moLocal(cap);
  await c.query("SET default_transaction_read_only = on");
  return (cap.doc = c);
};
const soHai = async (cap, boCot, them = {}) => soNamBang({ sc: SC, local: await chiDoc(cap), exec: cap.exec, sourceEntries: TU_DIEN, ...(boCot ? { boCot } : {}), ...them });
/** Phần nhớ của một lần đo ở lượt trước, khi không dòng nào khác sổ. */
const NHO_RONG = { luot: "luot-truoc", doi: {} };
/** Hai phép so phải cùng nói một điều; trả danh sách ấy. */
async function lech(cap, boCot) {
  const [a, b] = [await soThang(cap), await soHai(cap, boCot)];
  assert.equal(b.chen, false, "không lượt nào chen vào mà phép so lại nói có");
  const cot = Object.entries(b.bang).flatMap(([t2, x]) => Object.keys(x.cot ?? {}).map((c) => `${t2}.${c}`)).sort();
  assert.deepEqual(cot, a.filter((x) => x.includes(".")), "hai phép so nêu cột khác nhau");
  assert.equal(b.lech.length > 0, a.length > 0, `hai phép so khác nhau: ${a.join(", ")} | ${b.lech.join(", ")}`);
  for (const n of NAM_BANG) assert.ok(b.bang[n].daSo > 0, `${n}: không dòng nào được so`);
  return a;
}
const moi = (n) => Object.fromEntries(NAM_BANG.map((b) => [b, n]));
const CONG = 20; // số vòng = số cột của bảng rộng nhất, kiểm ở ca tung-cot

t("HT109/tung-cot: sửa lần lượt từng cột của năm bảng (giá trị khác, NULL thành giá trị, giá trị thành NULL) → gửi đúng dòng ấy, hai phía bằng nhau", async () => {
  const cap = await capNam();
  await luot(cap, "tron");
  assert.deepEqual(await lech(cap), [], "sau lượt trọn");
  assert.deepEqual((await luot(cap, "tang-dan")).gui, moi(0), "không đổi gì thì không gửi");
  const ds = Object.fromEntries(NAM_BANG.map((b) => [b, [...cap.cot[b].keys()]]));
  assert.equal(Math.max(...NAM_BANG.map((b) => ds[b].length)), CONG);
  const sai = [];
  const dem = moi(0);
  const kieu = { "giá trị khác": 0, "trống thành có": 0, "có thành trống": 0, "đổi khoá": 0 };
  for (let k = 0; k < CONG; k++) {
    const [phaiGui, phaiXoa] = [moi(0), moi(0)];
    for (const b of NAM_BANG) {
      const c = ds[b][k];
      if (!c) continue;
      const { u, rong } = cap.cot[b].get(c);
      dem[b]++;
      if (c === KHOA[b]) { // đổi khoá của dòng 6 sang khoá chưa dùng: xoá dòng cũ, gửi dòng mới
        await sua(cap, b, 6, c, khoaThu(b, 7));
        phaiGui[b]++;
        phaiXoa[b]++;
        kieu["đổi khoá"]++;
        continue;
      }
      const khac = giaTri(b, c, u, 1, 1);
      if (khac !== undefined) { await sua(cap, b, 1, c, khac); phaiGui[b]++; kieu["giá trị khác"]++; }
      if (rong) {
        await sua(cap, b, 2, c, giaTri(b, c, u, 2, 0));
        await sua(cap, b, 3, c, null);
        phaiGui[b] += 2;
        kieu["trống thành có"]++;
        kieu["có thành trống"]++;
      }
      assert.ok(phaiGui[b] > 0, `${b}.${c}: không có thay đổi nào để thử`);
    }
    const r = await luot(cap, "tang-dan");
    for (const b of NAM_BANG) if (r.gui[b] !== phaiGui[b] || r.xoa[b] !== phaiXoa[b]) sai.push(`${b}.${ds[b][k]}: gửi ${r.gui[b]}/${phaiGui[b]}, xoá ${r.xoa[b]}/${phaiXoa[b]}`);
    sai.push(...(await lech(cap)).map((x) => `vòng ${k}: ${x}`));
  }
  const tongCot = NAM_BANG.reduce((n, b) => n + dem[b], 0);
  console.log(`HT109/tung-cot: ${tongCot} cột (${NAM_BANG.map((b) => `${b} ${dem[b]}`).join(" · ")}), ${Object.values(kieu).reduce((a, n) => a + n, 0)} thay đổi: ${Object.entries(kieu).map(([k, n]) => `${k} ${n}`).join(", ")}`);
  assert.equal(kieu["đổi khoá"], NAM_BANG.length);
  assert.equal(kieu["trống thành có"], NAM_BANG.reduce((n, b) => n + [...cap.cot[b]].filter(([c, x]) => x.rong && c !== KHOA[b]).length, 0), "mọi cột cho phép trống phải thử đủ hai chiều");
  for (const b of NAM_BANG) assert.equal(dem[b], ds[b].length, `${b}: chưa thử đủ cột`);
  assert.deepEqual(sai, []);
});

t("HT109/cot-la: view máy thu thêm cột mà cloud chưa có, hay cột có kiểu chưa khai giá trị thử → đỏ, nêu đúng bảng và cột", async () => {
  await assert.rejects(capNam({ cotLa: { kieu: "text" } }), (e) => /registry_projects: cột máy thu khác lược đồ cloud/.test(e.message) && e.actual.includes("cot_la") && !e.expected.includes("cot_la"));
  await assert.rejects(capNam({ cotLa: { kieu: "inet", haiPhia: true } }), /kiểu cột chưa có giá trị thử: registry_projects\.cot_la inet/);
});

t("HT109/chieu-do: bỏ một cột khỏi phần băm rồi sửa cột ấy → phép thử nêu đúng bảng.cột, lần lượt mọi cột không phải khoá", async () => {
  const cap = await capNam();
  const mod = await dotBien([[", COT_GIO_CHUNG[ct] ?? []);\n    } catch (e) {", ", [...(COT_GIO_CHUNG[ct] ?? []), ...(globalThis.HT85_BO?.[ct] ?? [])]);\n    } catch (e) {"],
    // Đồng bộ thật dừng khi một cột ngoài băm mang hơn một giá trị (chỉ dành cho cột giờ chung). Gỡ chốt ấy ở bản đột biến để đo riêng phép so.
    ['if (kieu === "tang-dan" && r.gioKhac.length) {', "if (false) {"]]);
  const ds = Object.fromEntries(NAM_BANG.map((b) => [b, [...cap.cot[b].keys()].filter((c) => c !== KHOA[b])]));
  let dem = 0;
  try {
    for (let k = 0; k < CONG - 1; k++) {
      const bo = Object.fromEntries(NAM_BANG.filter((b) => ds[b][k]).map((b) => [b, [ds[b][k]]]));
      globalThis.HT85_BO = bo;
      await luot(cap, "tron", { mod, co: { tron: true } });
      const boCot = { ...SC.COT_GIO_CHUNG, ...bo };
      assert.deepEqual(await lech(cap, boCot), [], `vòng ${k}: sau lượt trọn`);
      for (const [b, [c]] of Object.entries(bo)) await sua(cap, b, 1, c, giaTri(b, c, cap.cot[b].get(c).u, 1, 1) ?? null);
      const r = await luot(cap, "tang-dan", { mod });
      assert.deepEqual(r.gui, moi(0), `vòng ${k}: tiền đề, cột ngoài băm thì đổi mà không gửi`);
      assert.deepEqual(await lech(cap, boCot), Object.entries(bo).map(([b, [c]]) => `${b}.${c}`).sort());
      dem += Object.keys(bo).length;
    }
  } finally {
    delete globalThis.HT85_BO;
  }
  console.log(`HT109/chieu-do: ${dem} cột, cột nào cũng bị nêu đúng tên`);
  assert.equal(dem, NAM_BANG.reduce((n, b) => n + ds[b].length, 0));
});
t("HT109/them-xoa: thêm một dòng, xoá một dòng, tin nghỉ, tin đổi mà nơi gắn không đổi → đúng số gửi và xoá, hai phía bằng nhau", async () => {
  const cap = await capNam();
  await luot(cap, "tron");
  for (const b of NAM_BANG) await them(cap, b, daySau(cap.cot[b], 8));
  let r = await luot(cap, "tang-dan");
  assert.deepEqual([r.gui, r.xoa], [moi(1), moi(0)], "thêm một dòng");
  assert.deepEqual(await lech(cap), []);
  for (const b of NAM_BANG) assert.equal((await cap.admin.query(`SELECT 1 FROM ${q(b)} WHERE ${q(KHOA[b])} = $1`, [khoaThu(b, 8)])).rowCount, 1);
  for (const b of NAM_BANG) await cap.lc.query(`DELETE FROM thu_${b} WHERE ${q(KHOA[b])} = $1`, [khoaThu(b, 4)]);
  r = await luot(cap, "tang-dan");
  assert.deepEqual([r.gui, r.xoa], [moi(0), moi(1)], "xoá một dòng");
  assert.deepEqual(await lech(cap), []);
  for (const b of NAM_BANG) assert.equal((await cap.admin.query(`SELECT 1 FROM ${q(b)} WHERE ${q(KHOA[b])} = $1`, [khoaThu(b, 4)])).rowCount, 0);
  await cap.lc.query("UPDATE sale_offer_records SET retired_at = now(), retired_reason = 'het_trong_luot' WHERE offer_id = 'o5'");
  r = await luot(cap, "tang-dan");
  assert.deepEqual(r.xoa, { ...moi(0), offer_registry_link: 1, offer_area_band: 1 }, "tin nghỉ kéo theo nơi gắn và dải diện tích");
  assert.deepEqual(await lech(cap), []);
  await cap.lc.query("UPDATE sale_offer_records SET last_seen = '2026-12-08T00:00:00Z' WHERE offer_id = 'o1'");
  await luot(cap, "tang-dan");
  assert.deepEqual(await lech(cap), [], "tin cha gửi lại thì nơi gắn của nó còn nguyên");
});

t("HT109/duy-nhat: hai dòng đổi chéo giá trị duy nhất, dòng mới dùng lại giá trị của dòng vừa xoá → lượt tăng dần không vỡ ràng buộc", async () => {
  const cap = await capNam();
  await luot(cap, "tron");
  const DN = { registry_buildings: "universal_property_id", project_public_profiles: "slug" };
  // Đủ ràng buộc: mọi chỉ mục duy nhất ngoài khoá chính và mọi khoá ngoại của năm bảng, đọc từ lược đồ cloud.
  const { rows: rb } = await cap.admin.query(`SELECT i.indrelid::regclass::text b, pg_get_indexdef(i.indexrelid) d FROM pg_index i WHERE i.indisunique AND NOT i.indisprimary AND i.indrelid = ANY($1::text[]::regclass[])
    UNION ALL SELECT conrelid::regclass::text, pg_get_constraintdef(oid) FROM pg_constraint WHERE contype = 'f' AND (conrelid = ANY($1::text[]::regclass[]) OR confrelid = ANY($1::text[]::regclass[]))`, [NAM_BANG]);
  console.log(`HT109/duy-nhat: đã thử ${Object.keys(DN).length} trên ${rb.length} ràng buộc duy nhất và khoá ngoại`);
  assert.deepEqual(rb.map((x) => `${x.b} ${x.d.match(/\(([^)]*)\)/)[1]}`).sort(), Object.entries(DN).map(([b, c]) => `${b} ${c}`).sort());
  for (const [b, c] of Object.entries(DN)) {
    const g = (i) => giaTri(b, c, "text", i, 0);
    await sua(cap, b, 4, c, g(5));
    await sua(cap, b, 5, c, g(4));
  }
  let r = await luot(cap, "tang-dan");
  assert.deepEqual([r.gui.registry_buildings, r.gui.project_public_profiles], [2, 2]);
  assert.deepEqual(await lech(cap), []);
  for (const [b, c] of Object.entries(DN)) {
    await cap.lc.query(`DELETE FROM thu_${b} WHERE ${q(KHOA[b])} = $1`, [khoaThu(b, 6)]);
    await them(cap, b, { ...daySau(cap.cot[b], 9), [c]: giaTri(b, c, "text", 6, 0) });
  }
  r = await luot(cap, "tang-dan");
  assert.deepEqual([r.gui.registry_buildings, r.xoa.registry_buildings, r.gui.project_public_profiles, r.xoa.project_public_profiles], [1, 1, 1, 1]);
  assert.deepEqual(await lech(cap), []);
});

t("HT109/lenh-so: lệnh so chỉ đọc nêu đúng dòng sửa tay, dòng thiếu, dòng thừa trên cloud; dòng máy thu đổi sau lượt không tính là lệch; lượt chen vào thì không kết luận", async () => {
  const cap = await capNam();
  await luot(cap, "tron");
  await sua(cap, "registry_projects", 1, "investor", "đổi sau lượt");
  let r = await soHai(cap);
  const chua = [];
  assert.equal(inKetQua(r, (s) => chua.push(s)), 4, "không có lần đo trước thì không được thoát 0");
  assert.match(chua.at(-1), /^CHƯA KẾT LUẬN ĐƯỢC: .*1 dòng đang khác sổ/);
  r = await soHai(cap, undefined, { nho: NHO_RONG });
  assert.deepEqual([r.lech, r.bang.registry_projects.doiSau, r.bang.registry_projects.daSo], [[], 1, 5]);
  const noi = [];
  assert.equal(inKetQua(r, (s) => noi.push(s)), 0);
  assert.match(noi.at(-1), /^khớp: .*1 dòng vừa đổi, lần đo kế soi tiếp$/);
  cap.ghiMgmt.length = 0;
  await cap.admin.query("UPDATE registry_buildings SET building_name = 'sửa tay' WHERE building_key = 'bld_thu_1'");
  await cap.admin.query("DELETE FROM offer_area_band WHERE offer_id = 'o2'");
  await cap.admin.query("INSERT INTO offer_registry_link (offer_id) VALUES ('o-la')");
  r = await soHai(cap);
  assert.deepEqual(r.lech, ["registry_buildings.building_name: 1 dòng khác nội dung", "offer_registry_link: cloud thừa 1 dòng ngoài sổ", "offer_area_band: cloud thiếu 1 dòng của sổ"]);
  const chu = [];
  assert.equal(inKetQua(r, (s) => chu.push(s)), 1);
  assert.doesNotMatch(chu.join("\n"), /sửa tay|bld_thu|o-la/, "không in giá trị hay khoá");
  assert.ok(cap.ghiMgmt.length > 5 && cap.ghiMgmt.every((s) => /^BEGIN READ ONLY; SET LOCAL TimeZone = '[^']+'; SELECT /.test(s)), "mọi câu gửi cloud đều chỉ đọc");
  await cap.lc.query("INSERT INTO cloud_sync_ledger_meta (k, v) VALUES ('dang_chay', 'x')");
  r = await soHai(cap);
  const im = [];
  assert.equal(inKetQua(r, (s) => im.push(s)), 3);
  assert.match(im.join("\n"), /^KHÔNG KẾT LUẬN/);
  assert.doesNotMatch(im.join("\n"), /khớp/);
  // Kết nối ghi được ở một phía thì từ chối chạy.
  await assert.rejects(soNamBang({ sc: SC, local: await moLocal(cap), exec: cap.exec, sourceEntries: TU_DIEN }), /không ở chế độ chỉ đọc \(máy thu off, cloud on\)/);
  await assert.rejects(soNamBang({ sc: SC, local: await chiDoc(cap), exec: (s) => cap.exec(s.replace("BEGIN READ ONLY; ", "")), sourceEntries: TU_DIEN }), /không ở chế độ chỉ đọc \(máy thu on, cloud off\)/);
});

t("HT109/chen-vao: một lượt đồng bộ chạy trọn ở giữa lúc so → không kết luận, không nói khớp hay lệch", async () => {
  const cap = await capNam();
  await luot(cap, "tron");
  let da = false;
  const exec = async (s) => {
    if (!da && /FROM public\."offer_area_band"/.test(s)) { // sổ đã đọc xong, ba bảng đầu đã so
      da = true;
      await sua(cap, "offer_area_band", 1, "muc", giaTri("offer_area_band", "muc", "text", 1, 1));
      await luot(cap, "tang-dan");
    }
    return cap.exec(s);
  };
  const r = await soHai(cap, undefined, { exec });
  assert.ok(da, "tiền đề: lượt đã chen vào");
  const chu = [];
  assert.equal(inKetQua(r, (s) => chu.push(s)), 3);
  assert.match(chu.join("\n"), /^KHÔNG KẾT LUẬN/);
  assert.doesNotMatch(chu.join("\n"), /khớp|LỆCH/);
  assert.equal(r.nho, undefined, "lần đo không kết luận thì không được nhớ");
});

/** Bản đồng bộ thấy dòng đổi, thêm, bớt ở các bảng nêu trong globalThis.HT109_SOT mà không gửi và không ghi sổ: đúng lỗi «bỏ sót». */
const dongBoSot = () => dotBien([["    bangSo.set(ct, { pkCols, ...r });\n", "    bangSo.set(ct, { pkCols, ...r, ...(globalThis.HT109_SOT?.includes(ct) ? { gui: [], guiPk: [], xoa: [] } : {}) });\n"]]);
async function luotSot(cap, mod, bang) {
  globalThis.HT109_SOT = bang;
  try {
    const r = await luot(cap, "tang-dan", { mod });
    for (const b of bang) assert.deepEqual([r.gui[b], r.xoa[b]], [0, 0], `tiền đề: lượt bỏ sót ${b}`);
    return r;
  } finally {
    delete globalThis.HT109_SOT;
  }
}
/** Một cột mỗi bảng để đổi nhiều lần: không phải khoá, không ràng buộc, kiểu chữ hay số. */
const cotDoi = (cap, b) => [...cap.cot[b]].find(([c, x]) => c !== KHOA[b] && !CHON[`${b}.${c}`] && !["universal_property_id", "slug"].includes(c) && ["text", "int4", "int8", "numeric"].includes(x.u));
async function doiDong(cap, i, lan) {
  for (const b of NAM_BANG) {
    const [c, x] = cotDoi(cap, b);
    await sua(cap, b, i, c, giaTri(b, c, x.u, i, lan));
  }
}
const demKhac = (r) => Object.fromEntries(NAM_BANG.map((b) => [b, r.bang[b].doiSau]));

t("HT109/bo-sot: lượt tăng dần thấy dòng đổi, thêm, bớt mà không gửi, không ghi sổ, lần lượt ở cả năm bảng → lần đo ở lượt sau đỏ, gọi đúng tên bảng", async () => {
  const cap = await capNam();
  const mod = await dongBoSot();
  await luot(cap, "tron");
  // Cả năm bảng cùng lúc: một dòng đổi, một dòng mất, một dòng thêm.
  await doiDong(cap, 1, 1);
  for (const b of NAM_BANG) {
    await cap.lc.query(`DELETE FROM thu_${b} WHERE ${q(KHOA[b])} = $1`, [khoaThu(b, 3)]);
    await them(cap, b, daySau(cap.cot[b], 8));
  }
  const dau = await soHai(cap);
  assert.deepEqual([dau.lech, demKhac(dau)], [[], moi(3)]);
  assert.equal(inKetQua(dau, () => {}), 4, "lần đo đầu chưa kết luận");
  const lai = await soHai(cap, undefined, { nho: dau.nho });
  assert.deepEqual([lai.lech, inKetQua(lai, () => {})], [[], 4], "đo lại khi chưa có lượt mới thì vẫn chưa kết luận");
  await luotSot(cap, mod, NAM_BANG);
  let r = await soHai(cap, undefined, { nho: dau.nho });
  assert.deepEqual(r.lech, NAM_BANG.map((b) => `${b}: lượt đồng bộ bỏ sót 3 dòng đã đổi từ trước lần đo trước`));
  assert.equal(inKetQua(r, () => {}), 1);
  assert.equal(inKetQua(await soHai(cap), () => {}), 4, "mất phần nhớ thì không thấy bỏ sót, nên không được thoát 0");
  await luot(cap, "tang-dan");
  r = await soHai(cap, undefined, { nho: r.nho });
  assert.deepEqual([r.lech, inKetQua(r, () => {})], [[], 0], "gửi đủ rồi thì hết bỏ sót");
  // Từng bảng một: chỉ bảng ấy bị gọi tên.
  let lan = 2;
  for (const b of NAM_BANG) {
    await doiDong(cap, 1, lan++);
    const truoc = await soHai(cap);
    await luotSot(cap, mod, [b]);
    r = await soHai(cap, undefined, { nho: truoc.nho });
    assert.deepEqual(r.lech, [`${b}: lượt đồng bộ bỏ sót 1 dòng đã đổi từ trước lần đo trước`]);
    await luot(cap, "tang-dan");
  }
  assert.deepEqual(await soThang(cap), []);
});

t("HT109/khong-bao-oan: dòng đổi thật giữa hai lần đo, đổi hai lần liên tiếp, đổi rồi đổi lại → không bị tính là bỏ sót", async () => {
  const cap = await capNam();
  await luot(cap, "tron");
  await doiDong(cap, 1, 1);
  await doiDong(cap, 4, 1);
  const dau = await soHai(cap);
  assert.deepEqual(demKhac(dau), moi(2));
  await doiDong(cap, 1, 2); // đổi lần hai trước khi lượt kế chạy
  await luot(cap, "tang-dan");
  await doiDong(cap, 1, 1); // đổi lại đúng giá trị lúc đo lần trước
  await doiDong(cap, 4, 2); // dòng đã được gửi, nay đổi tiếp
  await doiDong(cap, 5, 1); // dòng đổi lần đầu
  let r = await soHai(cap, undefined, { nho: dau.nho });
  assert.deepEqual([r.lech, demKhac(r), inKetQua(r, () => {})], [[], moi(3), 0]);
  await luot(cap, "tang-dan");
  r = await soHai(cap, undefined, { nho: r.nho });
  assert.deepEqual([r.lech, demKhac(r), inKetQua(r, () => {})], [[], moi(0), 0]);
});

t("HT109/tep-nho: tệp nhớ quyền 600, chỉ có mã lượt, tên bảng và băm; mất, hỏng hay sai khuôn thì coi như không có", async () => {
  const cap = await capNam();
  await luot(cap, "tron");
  await doiDong(cap, 1, 1);
  const { nho } = await soHai(cap);
  const goc = mkdtempSync(path.join(tmpdir(), "ht109-nho-"));
  try {
    const tep = path.join(goc, "a/khac-so.json");
    assert.equal(docNho(tep), null, "mất tệp");
    ghiNho(tep, nho);
    assert.equal(statSync(tep).mode & 0o777, 0o600);
    assert.equal(statSync(path.dirname(tep)).mode & 0o777, 0o700);
    assert.equal(existsSync(`${tep}.tam`), false);
    assert.deepEqual(docNho(tep), nho);
    const chu = readFileSync(tep, "utf8");
    for (const b of NAM_BANG) assert.equal(nho.doi[b].length, 1);
    assert.equal(chu.replace(nho.luot, "").replace(/"[0-9a-f]{32}"/g, "").replace(new RegExp(NAM_BANG.join("|"), "g"), "").replace(/[{}[\]:,"]/g, ""), "luotdoi", "còn chữ nào khác ngoài tên bảng và băm");
    for (const hong of ["{", "{}", JSON.stringify({ luot: "x", doi: { registry_projects: [["1001", "giá trị"]] } }), JSON.stringify({ luot: "x", doi: { bang_la: [] } })]) {
      writeFileSync(tep, hong);
      assert.equal(docNho(tep), null, hong);
    }
    assert.throws(() => ghiNho(tep, { luot: "x", doi: { registry_projects: [["1001", "giá trị"]] } }), /sai khuôn/);
  } finally {
    rmSync(goc, { recursive: true, force: true });
  }
});
