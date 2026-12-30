// sync-cloud-nam-bang-pg.test.mjs — HT109: năm bảng danh bạ mà máy thu giữ dưới dạng view, không có khoá, nên ca HT85-AC-2/tung-cot (lượt khô, khoá lấy
// ở máy thu) không đo được chúng. Ở đây lượt đồng bộ THẬT (runMain) chạy giữa hai DB của cụm PostGIS dùng một lần; lược đồ và quyền năm bảng phía
// cloud dựng từ chính các tệp docs/ops/cloud-schema-catchup-* và cloud-grant-* đã áp trên cloud thật. Không lời gọi nào ra khỏi máy.
//   bash db/db-thu.sh oneinvest_suite_ht109 --chay-trong node --test --test-concurrency=1 pipeline/sync-cloud-nam-bang-pg.test.mjs
// Tên nguồn trong bộ dựng là giả.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { donCum, DUNG_MOT_LAN } from "./tests/cum-rieng.mjs"; // phải đứng trước cum-cloud.mjs
import * as SC from "./sync-cloud.mjs";
import { khoaVaBam } from "./lib/so-bam-cloud.mjs";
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

/** Hai phía giả cho phép so, không DB, không mạng. Mỗi bảng có dòng "a" mang giá trị nêu ở may, so, cloud (null = không có dòng) và dòng "z" không đổi.
 *  soLuot, soLuotZ: lượt đã ghi dòng "a", dòng "z" vào sổ · dangGiu: có lượt đang giữ khoá đồng bộ · tuDien: từ điển che lúc đo, lượt nào cũng dùng "T" · giua: số lượt xong kể từ lần đo trước (null = cloud không còn dòng của lượt trước) ·
 *  boQua: lượt khô bỏ qua bảng · lechCot: cloud thừa một cột · rong: bảng trống ở cả ba nơi · xoaBam: băm trong sổ của bảng bị xoá trống · matLai: đọc lại dòng khác nhau thì cloud không trả gì. */
function doGia({ luot, may = {}, so = {}, soLuot = "L0", soLuotZ = "L0", giua = 1, dangGiu, tuDien = "T", cloud = so, boQua, lechCot, rong, matLai, xoaBam }, nho = null) {
  const dong = (b, v, k = "a") => JSON.stringify({ [KHOA[b]]: k, v });
  const cua = (o, b) => (b === rong ? [] : [...(o[b] === null ? [] : [dong(b, o[b] ?? 0)]), dong(b, 9, "z")]);
  const tra = (rows) => ({ rows });
  const local = { query: async (sql) => {
    if (sql === "SHOW TimeZone") return tra([{ TimeZone: "UTC" }]);
    if (/default_transaction_read_only/.test(sql)) return tra([{ v: "on" }]);
    if (/'tu_dien'/.test(sql)) return tra([{ v: "T" }]);
    if (/FROM cloud_sync_ledger_meta/.test(sql)) return tra([{ k: "luot_nhan", v: luot }, ...(dangGiu && /pg_locks/.test(sql) ? [{ k: "dang_giu_khoa", v: "1" }] : [])]);
    if (/FROM cloud_sync_ledger /.test(sql)) return tra(NAM_BANG.flatMap((b) => cua(so, b).map((j) => { const x = khoaVaBam(j, [KHOA[b]]); return { tbl: b, pk: x.pk, h: b === xoaBam ? "" : x.h, run_id: JSON.parse(j)[KHOA[b]] === "z" ? soLuotZ : soLuot }; })));
    return tra(cua(may, NAM_BANG.find((b) => sql.includes(` FROM "${b}"`))).map((j) => ({ j })));
  } };
  const sc = { DAU_CLOUD_SQL: "SELECT dau", syncOnce: async (o) => {
    const [columns, data] = [{}, new Map()];
    for (const b of NAM_BANG.filter((x) => x !== boQua)) {
      data.set(b, (await o.local.query(`SELECT row_to_json(x)::text AS j FROM (SELECT * FROM "${b}") x`)).rows.map((x) => x.j));
      columns[b] = [KHOA[b], "v"];
    }
    return { columns, data, tuDien };
  } };
  const exec = async (sql) => {
    if (/transaction_read_only/.test(sql)) return [{ v: "on" }];
    if (sql.endsWith("SELECT dau")) return [{ run_id: luot }];
    if (/FROM sync_stage\.swaps m WHERE m\.run_id = 'L1'$/.test(sql)) return giua === null ? [] : [{ n: String(giua) }];
    if (/information_schema/.test(sql)) return NAM_BANG.flatMap((b) => [KHOA[b], "v", ...(b === lechCot ? ["cot_la"] : [])].map((c) => ({ t: b, c })));
    const b = NAM_BANG.find((x) => sql.includes(`public."${x}"`));
    if (/^.*; SELECT row_to_json/.test(sql)) return matLai ? [] : cua(cloud, b).filter((j) => sql.includes(`'${JSON.parse(j)[KHOA[b]]}'`)).map((j) => ({ j }));
    return cua(cloud, b).map((j) => { const k = JSON.parse(j)[KHOA[b]]; return { k: JSON.stringify(k), c: k, m: createHash("md5").update(j).digest("hex") }; });
  };
  return soNamBang({ sc, local, exec, nho, boCot: {} });
}

// Ca thuần, không DB, nên chạy ở mọi nơi.
test("HT109/ma-thoat: 0 khớp có mốc so · 1 lệch, có mốc hay không · 3 lượt chen vào · 4 chưa có mốc so, hay không loại được bỏ sót; không lối nào ra «khớp» giả", async () => {
  const xem = (o) => {
    const chu = [];
    return [inKetQua({ luot: "l", chen: false, bang: { registry_projects: { cloud: 5, daSo: 4, doiSau: o.khac ?? 1, gui: 0 } }, lech: [], soi: false, ...o }, (s) => chu.push(s)), chu.at(-1)];
  };
  assert.deepEqual([xem({}), xem({ khac: 0 }), xem({ soi: true }), xem({ soi: true, khac: 0 }), xem({ lech: ["x"] }), xem({ lech: ["x"], soi: true }), xem({ chen: true })].map((x) => x[0]), [4, 4, 0, 0, 1, 1, 3]);
  assert.match(xem({})[1], /^CHƯA KẾT LUẬN ĐƯỢC: .*1 dòng đang khác sổ/);
  assert.match(xem({ soi: true })[1], /^khớp: .*1 dòng đang khác sổ, lần đo kế soi tiếp$/);
  assert.match(xem({ chen: true })[1], /^KHÔNG KẾT LUẬN: có lượt đồng bộ/);

  // Các lối từng ra, hay có thể ra «khớp» giả: qua chính phép so, hai phía giả. Mỗi ca: lần đo 1 ở lượt L1, lần đo 2 ở lượt L2.
  const [P, T] = ["registry_projects", "registry_buildings"];
  const noi = (r) => { const chu = []; return [inKetQua(r, (s) => chu.push(s)), chu.at(-1)]; };
  const hai = async (l1, l2) => {
    const a = await doGia({ luot: "L1", ...l1 });
    return [a, await doGia({ luot: "L2", ...l2 }, a.nho)];
  };
  let [a, b] = await hai({}, {});
  assert.deepEqual([noi(a)[0], noi(b)[0]], [4, 0], "đối chứng: không dòng nào đổi");
  [a, b] = await hai({ may: { [P]: 1 } }, { may: { [P]: 1 } });
  assert.deepEqual([noi(a)[0], b.lech, noi(b)[0]], [4, [`${P}: lượt đồng bộ bỏ sót 1 dòng đã đổi từ trước lần đo trước`], 1], "đối chứng: dòng bị sót, y nguyên");
  for (const hut of [{ boQua: P }, { lechCot: P }]) {
    [a, b] = await hai({ may: { [P]: 1 }, ...hut }, { may: { [P]: 1 } });
    assert.deepEqual([noi(a)[0], Object.hasOwn(a.nho.doi, P)], [1, false], "bảng không so được thì không để lại mốc");
    assert.equal(noi(b)[0], 4, `bảng chưa từng có mốc mà nói khớp: ${noi(b)[1]}`);
    assert.match(noi(b)[1], /^CHƯA KẾT LUẬN ĐƯỢC: chưa có lần đo ở lượt trước .*registry_projects/);
    [a, b] = await hai({ may: { [P]: 1, [T]: 1 }, ...hut }, { may: { [P]: 1, [T]: 1 } });
    assert.deepEqual([b.lech, noi(b)[0]], [[`${T}: lượt đồng bộ bỏ sót 1 dòng đã đổi từ trước lần đo trước`], 1], "bảng khác có mốc thì vẫn bị gọi tên");
  }
  // Lượt giữa hai lần đo không ghi gì cho dòng ấy, mà dòng đổi tiếp: đổi rồi đổi, thêm rồi đổi, đổi rồi mất.
  for (const [ten, so, v1, v2] of [["đổi rồi đổi tiếp", 0, 1, 2], ["thêm rồi đổi tiếp", null, 1, 2], ["đổi rồi mất", 0, 1, null]]) {
    [a, b] = await hai({ may: { [P]: v1 }, so: { [P]: so } }, { may: { [P]: v2 }, so: { [P]: so } });
    assert.deepEqual([b.lech, b.bang[P].ngo, noi(b)[0]], [[], 1, 4], `${ten}: ${noi(b)[1]}`);
    assert.match(noi(b)[1], /^CHƯA KẾT LUẬN ĐƯỢC: .*registry_projects 1 dòng/);
    assert.doesNotMatch(noi(b)[1], /khớp|không dòng nào bị bỏ sót/);
  }
  [a, b] = await hai({ may: { [P]: 1 } }, { may: { [P]: 2 }, so: { [P]: 1 } });
  assert.deepEqual([b.bang[P].ngo, noi(b)[0]], [0, 0], "lượt đã gửi rồi dòng đổi tiếp thì không ngờ");
  [a, b] = await hai({ may: { [P]: 1 } }, {});
  assert.deepEqual([b.bang[P].ngo, noi(b)[0]], [0, 0], "dòng đổi về đúng giá trị trong sổ thì hai phía bằng nhau");
  // Nhiều lượt ở giữa, lượt nào cũng gửi đúng, mà sổ quay về giá trị cũ: mã lượt của dòng sổ đã khác, nên không phải bỏ sót, cũng không ngờ.
  for (const v of [1, 2]) {
    [a, b] = await hai({ may: { [P]: 1 } }, { may: { [P]: v }, soLuot: "L1b", giua: 2 });
    assert.deepEqual([b.lech, b.bang[P].doiSau, b.bang[P].ngo, noi(b)[0]], [[], 1, 0, 0], `đổi, đổi về, rồi thành ${v}: ${noi(b)[1]}`);
  }
  // Dòng vắng sổ không mang mã lượt. Một lượt ở giữa thì chắc là bỏ sót; nhiều lượt, hay không biết mấy lượt, thì có thể nó đã được gửi rồi xoá rồi thêm lại.
  for (const [giua, lechMay, ngo, ma] of [[1, 1, 0, 1], [2, 0, 1, 4], [null, 0, 1, 4]]) {
    [a, b] = await hai({ may: { [P]: 1 }, so: { [P]: null } }, { may: { [P]: 1 }, so: { [P]: null }, giua });
    assert.deepEqual([b.lech.length, b.bang[P].sot, b.bang[P].ngo, noi(b)[0]], [lechMay, lechMay, ngo, ma], `dòng thêm, ${giua} lượt ở giữa: ${noi(b)[1]}`);
  }
  [a, b] = await hai({ may: { [P]: 1 } }, { may: { [P]: 1 }, giua: 5 });
  assert.deepEqual([b.bang[P].sot, noi(b)[0]], [1, 1], "dòng có trong sổ mà nhiều lượt không ghi lại thì vẫn là bỏ sót");
  // Lượt chép trọn ở giữa ghi lại mọi dòng sổ: dòng khác sổ ở lần đo trước hết dấu vết, dù lượt tăng dần trước đó bỏ sót nó.
  for (const [ten, l2] of [["đã vá", { may: { [P]: 1 }, so: { [P]: 1 } }], ["đã vá rồi đổi tiếp", { may: { [P]: 2 }, so: { [P]: 1 } }]]) {
    [a, b] = await hai({ may: { [P]: 1 } }, { ...l2, soLuot: "L1t", soLuotZ: "L1t", giua: 3 });
    assert.deepEqual([b.lech, b.bang[P].chepLai, b.bang[T].chepLai, noi(b)[0]], [[], 1, 0, 4], `${ten}: ${noi(b)[1]}`);
    assert.match(noi(b)[1], /^CHƯA KẾT LUẬN ĐƯỢC: .*lượt chép trọn .*registry_projects 1 dòng/);
  }
  [a, b] = await hai({}, { soLuot: "L1t", soLuotZ: "L1t", giua: 3 });
  assert.equal(noi(b)[0], 0, "lần đo trước không có dòng nào khác sổ thì chép trọn ở giữa không che gì");
  [a, b] = await hai({ may: { [P]: 1 } }, { may: { [P]: 1 }, so: { [P]: 1 }, soLuot: "L2" });
  assert.deepEqual([b.bang[P].chepLai, noi(b)[0]], [0, 0], "lượt tăng dần gửi dòng ấy thì không phải chép trọn");
  assert.doesNotMatch(noi(b)[1], /không dòng nào bị bỏ sót/, "chỉ nói được về dòng khác sổ ở lần đo trước");
  // Có lượt đang giữ khoá đồng bộ, hay từ điển che đã đổi sau lượt: không kết luận, không nhớ.
  for (const l2 of [{ dangGiu: true, may: { [P]: 1 } }, { tuDien: "T2", cloud: { [P]: 5 } }]) {
    [a, b] = await hai({}, l2);
    assert.deepEqual([b.lech, b.nho, noi(b)[0]], [[], undefined, 3], noi(b)[1]);
    assert.match(noi(b)[1], /^KHÔNG KẾT LUẬN: /);
  }
  assert.match(noi(b)[1], /từ điển che/);
  // Có dòng trong sổ mà dòng nào cũng khác sổ (lượt chép trọn bỏ qua bảng thì xoá băm của cả bảng): chưa kết luận, không phải lệch.
  const caHai = doGia.bind(null, { luot: "L2", may: { [P]: 1 }, xoaBam: P });
  b = await caHai((await doGia({ luot: "L1" })).nho);
  assert.deepEqual([b.lech, b.bang[P].daSo, noi(b)[0]], [[], 0, 4], noi(b)[1]);
  assert.match(noi(b)[1], /^CHƯA KẾT LUẬN ĐƯỢC: .*registry_projects/);
  // Đọc ra trống không phải là bằng nhau.
  [a, b] = await hai({}, { rong: P });
  assert.deepEqual([b.lech, noi(b)[0]], [[`${P}: không dòng nào so được (0 dòng trong sổ), không kết luận được`], 1]);
  [a, b] = await hai({}, { cloud: { [P]: 5 }, matLai: true });
  assert.deepEqual([b.lech, noi(b)[0]], [[`${P}: 1 dòng khác nội dung nhưng đọc lại không thấy`], 1]);
  [a, b] = await hai({}, { cloud: { [P]: 5 } });
  assert.deepEqual([b.lech, noi(b)[0]], [[`${P}.v: 1 dòng khác nội dung`], 1], "đối chứng: đọc lại được thì nêu cột");
  // Tệp nhớ hỏng, thiếu trường, hay của bản cũ (không có băm sổ, hay băm sổ chưa gồm mã lượt nên không mang số khuôn): coi như không có, nên lần đo ấy không kết luận.
  const goc = mkdtempSync(path.join(tmpdir(), "ht109-moc-"));
  try {
    const tep = path.join(goc, "khac-so.json");
    const h = "0".repeat(32);
    for (const hong of ["", "{", "null", "{}", JSON.stringify({ luot: "L1" }), JSON.stringify({ khuon: 3, luot: "L1", doi: { [P]: [[h, h]] } }), JSON.stringify({ luot: "L1", doi: { [P]: [[h, h, h]] } }), JSON.stringify({ khuon: 3, luot: "L1", doi: { [P]: null }, ma: {} }), JSON.stringify({ khuon: 3, luot: "L1", doi: { [P]: [[h, h, h]] }, ma: {} })]) {
      writeFileSync(tep, hong);
      assert.equal(docNho(tep), null, hong);
    }
    assert.throws(() => docNho(goc), /EISDIR/, "đọc lỗi thì ném, lệnh thoát 2, không coi như không có gì khác sổ");
    writeFileSync(tep, JSON.stringify({ khuon: 3, luot: "L1", doi: {}, ma: {} }));
    assert.notEqual(docNho(tep), null, "đối chứng: đúng khuôn thì đọc được");
    assert.equal(noi(await doGia({ luot: "L2" }, docNho(tep)))[0], 4, "phần nhớ thiếu bảng thì không kết luận");
  } finally {
    rmSync(goc, { recursive: true, force: true });
  }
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
  return { gui: lay(r.kq.soGui), xoa: lay(r.kq.soXoa), guiTin: r.kq.soGui.sale_offers ?? 0, log: r.log };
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
const NHO_RONG = { luot: "luot-truoc", doi: Object.fromEntries(NAM_BANG.map((b) => [b, []])) };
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
/** Cột có CHECK liệt kê giá trị trên cloud, đọc từ lược đồ: Map("bảng.cột" → giá trị được nhận). */
async function choPhep(cap) {
  const { rows } = await cap.admin.query(`SELECT c.conrelid::regclass::text b, a.attname c, pg_get_constraintdef(c.oid) d FROM pg_constraint c
    JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1] WHERE c.contype = 'c' AND cardinality(c.conkey) = 1 AND c.conrelid = ANY($1::text[]::regclass[])`, [NAM_BANG]);
  return new Map(rows.map((x) => [`${x.b}.${x.c}`, [...x.d.matchAll(/'([^']*)'/g)].map((m) => m[1])]));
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
  // Cột chỉ thử được một giá trị: phải đúng là những cột mà CHECK của lược đồ chỉ nhận một giá trị, không phải vì bảng CHON khai thiếu.
  const motGiaTri = [];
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
      else motGiaTri.push(`${b}.${c}`);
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
  const nhan = await choPhep(cap);
  assert.deepEqual(motGiaTri.sort(), [...nhan].filter(([, v]) => v.length === 1).map(([k]) => k).sort(), "cột bỏ kiểu «giá trị khác» phải đúng là cột chỉ nhận một giá trị");
  assert.equal(kieu["giá trị khác"], tongCot - NAM_BANG.length - motGiaTri.length, "mọi cột nhận từ hai giá trị phải được thử giá trị khác");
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
  r = await luot(cap, "tang-dan");
  assert.deepEqual([r.guiTin, r.gui, r.xoa], [1, moi(0), moi(0)], "tiền đề: chỉ tin cha được gửi lại");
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
  assert.match(noi.at(-1), /^khớp: .*1 dòng đang khác sổ, lần đo kế soi tiếp$/);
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
  await cap.lc.query("DELETE FROM cloud_sync_ledger_meta WHERE k = 'dang_chay'");
  // Lượt chép trọn đang đọc chưa để dấu nào ngoài khoá tư vấn; từ điển che đổi sau lượt thì bản che ở hai phía khác nhau.
  const giu = await moLocal(cap);
  await giu.query(`SELECT pg_advisory_lock(${SC.KHOA_CLOUD_MAY_THU})`);
  r = await soHai(cap);
  assert.deepEqual([inKetQua(r, () => {}), r.nho], [3, undefined], "có lượt giữ khoá đồng bộ");
  await giu.query(`SELECT pg_advisory_unlock(${SC.KHOA_CLOUD_MAY_THU})`);
  assert.equal((await soHai(cap)).chen, false, "đối chứng: nhả khoá thì so được");
  r = await soHai(cap, undefined, { sourceEntries: [...TU_DIEN, { ...TU_DIEN[0], realName: "Nguongia Moi" }] });
  assert.deepEqual([inKetQua(r, (s) => im.push(s)), r.lech], [3, []], "từ điển che đã đổi");
  assert.match(im.at(-1), /từ điển che/);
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
const demNgo = (r) => Object.fromEntries(NAM_BANG.map((b) => [b, r.bang[b].ngo]));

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
  // Bị bỏ sót rồi đổi tiếp trước lần đo sau: không nêu là bỏ sót, cũng không được nói khớp.
  await doiDong(cap, 1, 9);
  const kia = await soHai(cap);
  await luotSot(cap, mod, ["registry_buildings"]);
  await doiDong(cap, 1, 10);
  r = await soHai(cap, undefined, { nho: kia.nho });
  assert.deepEqual([r.lech, demNgo(r), inKetQua(r, () => {})], [[], { ...moi(0), registry_buildings: 1 }, 4]);
  await luot(cap, "tang-dan");
  r = await soHai(cap, undefined, { nho: r.nho });
  assert.deepEqual([r.lech, inKetQua(r, () => {})], [[], 0], "gửi đủ rồi thì hết ngờ");
  // Bị bỏ sót, rồi lượt chép trọn vá: hai phía bằng nhau, nhưng không được nói là không bỏ sót.
  await doiDong(cap, 1, 11);
  const truocTron = await soHai(cap);
  await luotSot(cap, mod, NAM_BANG);
  await cap.lc.query("INSERT INTO cloud_sync_ledger_meta (k, v) VALUES ('ep_tron', 'thử') ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v");
  await luot(cap, "tron");
  assert.deepEqual(await soThang(cap), [], "tiền đề: lượt chép trọn đã vá");
  r = await soHai(cap, undefined, { nho: truocTron.nho });
  assert.deepEqual([r.lech, Object.fromEntries(NAM_BANG.map((b) => [b, r.bang[b].chepLai])), inKetQua(r, () => {})], [[], moi(1), 4]);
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
  // Bảng không so được ở một lần đo thì lần ấy không để lại mốc cho nó: lượt kế bỏ sót dòng của nó thì lần đo sau chưa kết luận, không nói khớp.
  // Bảng khác có mốc thì vẫn bị gọi tên.
  const [H, K] = ["offer_area_band", "registry_buildings"];
  for (const bang of [[H], [H, K]]) {
    await doiDong(cap, 1, lan++);
    await cap.admin.query(`ALTER TABLE ${q(H)} ADD COLUMN cot_la text`);
    const hut = await soHai(cap);
    assert.deepEqual([hut.lech, inKetQua(hut, () => {})], [[`${H}: hai phía không cùng cột (cot_la)`], 1], "tiền đề: bảng không so được");
    assert.deepEqual(Object.keys(hut.nho.doi).sort(), NAM_BANG.filter((b) => b !== H).sort(), "không nhớ gì cho bảng chưa so được");
    await cap.admin.query(`ALTER TABLE ${q(H)} DROP COLUMN cot_la`);
    await luotSot(cap, mod, bang);
    r = await soHai(cap, undefined, { nho: hut.nho });
    assert.deepEqual([r.lech, r.bang[H].doiSau, inKetQua(r, () => {})], bang.includes(K) ? [[`${K}: lượt đồng bộ bỏ sót 1 dòng đã đổi từ trước lần đo trước`], 1, 1] : [[], 1, 4]);
    await luotSot(cap, mod, [H]);
    r = await soHai(cap, undefined, { nho: r.nho });
    assert.ok(r.lech.includes(`${H}: lượt đồng bộ bỏ sót 1 dòng đã đổi từ trước lần đo trước`), "đo lại sau lượt kế thì thấy");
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
  // Hai lượt ở giữa, lượt nào cũng gửi: đổi, đổi về, rồi đổi lại. Sổ và máy thu đều quay về đúng như lần đo trước.
  await doiDong(cap, 1, 3);
  const mot = await soHai(cap);
  assert.deepEqual((await luot(cap, "tang-dan")).gui, moi(1));
  await doiDong(cap, 1, 1);
  assert.deepEqual((await luot(cap, "tang-dan")).gui, moi(1));
  await doiDong(cap, 1, 3);
  r = await soHai(cap, undefined, { nho: mot.nho });
  assert.deepEqual([r.lech, demKhac(r), demNgo(r), inKetQua(r, () => {})], [[], moi(1), moi(0), 0]);
  // Cùng vậy với dòng thêm, xoá, rồi thêm lại y nguyên: sổ không giữ dấu của dòng đã xoá, nên chưa kết luận, không báo bỏ sót.
  await luot(cap, "tang-dan");
  const themXoa = async (bot) => {
    for (const b of NAM_BANG) {
      if (bot) await cap.lc.query(`DELETE FROM thu_${b} WHERE ${q(KHOA[b])} = $1`, [khoaThu(b, 8)]);
      else await them(cap, b, daySau(cap.cot[b], 8));
    }
  };
  await themXoa(false);
  const hai = await soHai(cap);
  assert.deepEqual((await luot(cap, "tang-dan")).gui, moi(1));
  await themXoa(true);
  assert.deepEqual((await luot(cap, "tang-dan")).xoa, moi(1));
  await themXoa(false);
  r = await soHai(cap, undefined, { nho: hai.nho });
  assert.deepEqual([r.lech, demKhac(r), demNgo(r), inKetQua(r, () => {})], [[], moi(1), moi(1), 4]);
  await luot(cap, "tang-dan");
  r = await soHai(cap, undefined, { nho: r.nho });
  assert.deepEqual([r.lech, demNgo(r), inKetQua(r, () => {})], [[], moi(0), 0], "gửi rồi thì hết ngờ");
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
    for (const b of NAM_BANG) assert.deepEqual([nho.doi[b].length, nho.doi[b][0].length], [1, 3]);
    assert.equal(chu.replace(nho.luot, "").replace(/"[0-9a-f]{32}"/g, "").replace(new RegExp(NAM_BANG.join("|"), "g"), "").replace(/[{}[\]:,"]/g, ""), "khuon3luotdoima", "còn chữ nào khác ngoài tên bảng và băm");
    for (const hong of ["{", "{}", JSON.stringify({ khuon: 3, luot: "x", doi: { registry_projects: [["1001", "giá trị", "x"]] }, ma: { registry_projects: [] } }), JSON.stringify({ khuon: 3, luot: "x", doi: { bang_la: [] }, ma: { bang_la: [] } })]) {
      writeFileSync(tep, hong);
      assert.equal(docNho(tep), null, hong);
    }
    assert.throws(() => ghiNho(tep, { khuon: 3, luot: "x", doi: { registry_projects: [["1001", "giá trị", "x"]] }, ma: { registry_projects: [] } }), /sai khuôn/);
  } finally {
    rmSync(goc, { recursive: true, force: true });
  }
});
