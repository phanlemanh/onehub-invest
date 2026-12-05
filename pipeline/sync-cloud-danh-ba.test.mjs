// sync-cloud-danh-ba.test.mjs — DN4 danh-ba-len-cloud E1, E2, E3: tám bảng danh bạ lên cloud, lọc toà L4 và bí danh người, che tên
// nguồn, bộ soát rò không nới.
// Chạy: bash db/db-thu.sh oneinvest_suite_dn4 --chay node --test --test-concurrency=1 pipeline/sync-cloud-danh-ba.test.mjs
// DB của riêng lượt (chép máy thu, bỏ khi lệnh dừng) + migration 167. Ô cấy ghi THẲNG vào DB lượt (COMMIT) qua pipeline/tests/
// danh-ba-fixture.mjs; sync chạy lượt khô thật (`syncOnce({ kho: true })` — đọc, che, soát, so sổ; không một lời gọi cloud). Tập toà bị
// lọc so với SELECT building_key FROM v_toa_l4 của cùng DB, không danh sách viết tay. Tên nguồn: đọc từ source_registry của DB lượt;
// thông điệp ca không in token. Ca E3 chạy thuần (exec giả), không cần DB.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import pg from "pg";
import { findSourceNames } from "./lib/mask-source-names.mjs";
import { docSourceNameEntries } from "./lib/source-name-entries.mjs";
import { cayDanhBa, lamL4 } from "./tests/danh-ba-fixture.mjs";
import { BANG_TUY_CHON, CATCHUP_DN4, DANH_BA_DN4, FILL, LEAK_CHECKS, NGUON_DOC, RENAME, leakGate, localTypes, syncOnce } from "./sync-cloud.mjs";

const DB = process.env.DATABASE_URL;
const coDb = { skip: DB ? false : "thiếu DATABASE_URL — chạy qua db/db-thu.sh oneinvest_suite_dn4 --chay" };
const MIG167 = readFileSync(new URL("../db/migrations/167_v_toa_l4.sql", import.meta.url), "utf8");
const DOC = [...DANH_BA_DN4, "registry_buildings"];
const LOC_L4 = ["buildings", "stacks", "units", "registry_aliases", "registry_buildings"];

let c, o, entries;
before(async () => {
  if (!DB) return;
  c = new pg.Client({ connectionString: DB, types: localTypes });
  await c.connect();
  const { rows: [{ db }] } = await c.query("SELECT current_database() AS db");
  if (!/^oneinvest_suite_/.test(db)) throw new Error(`DATABASE_URL trỏ ${db} — chỉ chạy trên DB của riêng lượt oneinvest_suite_* (db/db-thu.sh)`);
  await c.query(MIG167);
  entries = await docSourceNameEntries(c);
  o = await cayDanhBa(c, { entries });
});
after(async () => { await c?.end(); });

const khoKhoa = (data, ct, cot) => new Set((data.get(ct) ?? []).map((j) => String((typeof j === "string" ? JSON.parse(j) : j)[cot])));
const dong = (data, ct) => (data.get(ct) ?? []).map((j) => (typeof j === "string" ? JSON.parse(j) : j));
async function luotKho(opts = {}) {
  return syncOnce({ local: c, exec: async () => { throw new Error("lượt khô gọi cloud"); }, log: () => {}, kho: true, fill: DOC,
    kieu: "tron", so: { trangThai: "rong", bang: new Map() }, sourceEntries: entries, ...opts });
}
/** Vi phạm L4 và pty_ của payload, so với v_toa_l4 của cùng DB. Mỗi dòng «<bảng cloud>: <khoá>» hay «registry_aliases pty_». */
async function viPhamL4(data) {
  const l4 = new Set((await c.query("SELECT building_key FROM v_toa_l4")).rows.map((r) => r.building_key));
  const vat = new Set((await c.query(`SELECT building_key AS k FROM v_toa_l4 UNION ALL SELECT stack_key FROM stacks WHERE building_key IN
    (SELECT building_key FROM v_toa_l4) UNION ALL SELECT unit_key FROM units WHERE building_key IN (SELECT building_key FROM v_toa_l4)`)).rows.map((r) => r.k));
  const ra = [];
  for (const t of ["buildings", "stacks", "units", "registry_buildings"]) {
    for (const d of dong(data, RENAME(t))) if (l4.has(d.building_key)) ra.push(`${t}: ${d.building_key}`);
  }
  for (const d of dong(data, RENAME("registry_aliases"))) {
    if (/^pty_/.test(d.object_key)) ra.push("registry_aliases pty_");
    else if (vat.has(d.object_key)) ra.push(`registry_aliases: ${d.object_key}`);
  }
  return [...new Set(ra)];
}

// ───── E1 (AC-1) ─────
test("DN4-AC-1/fill", () => {
  for (const t of DANH_BA_DN4) {
    assert.ok(FILL.includes(t), `FILL thiếu ${t}`);
    assert.equal(BANG_TUY_CHON.get(RENAME(t)), CATCHUP_DN4, `${t}: bảng tuỳ chọn phải trỏ ${CATCHUP_DN4}`);
  }
  for (const t of LOC_L4) assert.match(NGUON_DOC[t], /v_toa_l4/, `${t}: câu đọc phải lọc L4 qua v_toa_l4`);
  assert.equal(RENAME("registry_aliases"), "registry_object_aliases");
});

let r1;
const ca1 = (ten, fn) => test(`DN4-AC-1/${ten}`, coDb, async () => {
  r1 ??= await luotKho();
  await fn(r1.data);
});
ca1("toa-thuong", (d) => {
  assert.ok(khoKhoa(d, "buildings", "building_key").has(o.thuong.building_key), "toà thường phải có ở buildings");
  assert.ok(khoKhoa(d, "registry_buildings", "building_key").has(o.thuong.building_key), "toà thường phải có ở registry_buildings");
});
ca1("toa-l4", async (d) => {
  for (const t of ["buildings", "registry_buildings", "stacks", "units"]) {
    assert.ok(!khoKhoa(d, RENAME(t), "building_key").has(o.l4.building_key), `toà L4 có ở ${t}`);
  }
  assert.ok(!khoKhoa(d, "registry_object_aliases", "object_key").has(o.l4.building_key), "bí danh toà L4 lên cloud");
  assert.deepEqual(await viPhamL4(d), [], "payload còn vật của toà L4 hay bí danh người");
});
ca1("toa-hon-hop", (d) => {
  assert.ok(o.honHop.laL4, "tiền đề: toà cấy một căn nhà riêng phải vào v_toa_l4");
  assert.ok(!khoKhoa(d, "buildings", "building_key").has(o.honHop.building_key), "toà hỗn hợp (căn hộ + nhà riêng) phải bị lọc như L4");
  assert.ok(!khoKhoa(d, "units", "unit_key").has(o.honHop.unit_can_ho), "căn hộ của toà hỗn hợp lên cloud");
});
ca1("truc", (d) => assert.ok(khoKhoa(d, "stacks", "stack_key").has(o.thuong.stack_key), "trục của toà thường phải có"));
ca1("can-active", (d) => assert.ok(khoKhoa(d, "units", "unit_key").has(o.thuong.unit_key), "căn active phải có"));
ca1("can-merged", (d) => {
  const u = dong(d, "units").find((x) => x.unit_key === o.merged.unit_key);
  assert.ok(u, "căn merged của toà thường phải có (cloud phản chiếu trạng thái)");
  assert.equal(u.status, "merged");
});
for (const loai of ["bld", "stk", "unt", "node"]) {
  ca1(`bi-danh-${loai}`, (d) => assert.ok(khoKhoa(d, "registry_object_aliases", "object_key").has(o.biDanh[loai]), `bí danh ${loai} phải có`));
}
for (const kind of ["ten", "sdt", "sdt_bam", "tai_khoan_nguon"]) {
  ca1(`pty-${kind}`, (d) => {
    assert.ok(o.pty[kind], `tiền đề: cấy bí danh người kind ${kind}`);
    assert.ok(!dong(d, "registry_object_aliases").some((x) => x.object_key === o.pty[kind]), `bí danh người ${kind} lên cloud`);
  });
}
ca1("khong-pty", (d) => assert.equal(dong(d, "registry_object_aliases").filter((x) => /^pty_/.test(x.object_key)).length, 0, "0 bí danh pty_"));
for (const [bang, khoa] of [["project_links", "s06"], ["project_links", "s09"], ["s08_project_links", "s08"]]) {
  for (const tt of ["noi", "chua_noi"]) {
    ca1(`noi-${khoa}-${tt}`, (d) => {
      const k = o.noi[`${khoa}_${tt}`];
      assert.ok(k, `tiền đề: cấy dòng nối ${khoa} ${tt}`);
      const co = dong(d, bang).some((x) => (x.source_project_id ?? x.project_id) === k && x.status === tt);
      assert.ok(co, `dòng nối ${khoa} ${tt} phải có ở ${bang}`);
    });
  }
}
ca1("the-luat", (d) => assert.ok(khoKhoa(d, "project_link_rules", "id").has(o.theLuat), "thẻ luật phải có"));
ca1("nguon-la-ma", (d) => {
  const sai = dong(d, "registry_object_aliases").filter((x) => !/^S[0-9]{2}$/.test(x.source));
  assert.equal(sai.length, 0, "cột source của bí danh phải là mã S0x");
});
ca1("quan-he-v_toa_l4", async (d) => {
  const tatCa = new Set((await c.query("SELECT building_key FROM buildings")).rows.map((r) => r.building_key));
  const gui = khoKhoa(d, "buildings", "building_key");
  const loc = [...tatCa].filter((k) => !gui.has(k)).sort();
  const l4 = (await c.query("SELECT building_key FROM v_toa_l4 ORDER BY 1")).rows.map((r) => r.building_key);
  assert.deepEqual(loc, l4, "tập toà bị lọc của sync phải bằng v_toa_l4");
});

// Chiều đỏ trên cùng fixture: bỏ lọc L4 ở registry_buildings, bỏ lọc pty_.
test("DN4-AC-1/chieu-do", coDb, async () => {
  const goc = { ...NGUON_DOC };
  try {
    delete NGUON_DOC.registry_buildings;
    const a = await luotKho({ fill: ["registry_buildings"] });
    assert.ok((await viPhamL4(a.data)).includes(`registry_buildings: ${o.l4.building_key}`), "bỏ lọc L4 ở registry_buildings mà ca không nêu toà");
    NGUON_DOC.registry_buildings = goc.registry_buildings;
    NGUON_DOC.registry_aliases = goc.registry_aliases.replace(/^"object_key" !~ '\^pty_' AND /, "");
    assert.notEqual(NGUON_DOC.registry_aliases, goc.registry_aliases, "tiền đề: bản đột biến phải bỏ được vế pty_");
    const b = await luotKho({ fill: ["registry_aliases"] });
    assert.ok((await viPhamL4(b.data)).includes("registry_aliases pty_"), "bỏ lọc pty_ mà ca không nêu registry_aliases pty_");
  } finally {
    Object.assign(NGUON_DOC, goc);
  }
});

// Cloud có sẵn dòng L4 (sổ lượt trước mang khoá L4) → lượt tăng dần xoá; toà thành L4 giữa hai lượt → lượt hai gỡ.
test("DN4-AC-1/l4-co-san-va-thanh-l4", coDb, async () => {
  const a = await luotKho();
  const bang = new Map([...a.bangSo].map(([t, b]) => [t, new Map(b.moi)]));
  // L4 có sẵn trên cloud: sổ mang khoá toà, căn L4 như thể một lượt cũ đã gửi.
  bang.get("buildings").set(JSON.stringify({ building_key: o.l4.building_key }), "cu");
  bang.get("units").set(JSON.stringify({ unit_key: o.l4.unit_key }), "cu");
  await lamL4(c, o.seL4);
  const so = { trangThai: "tot", tuDien: a.tuDien, tronNgay: null, bang };
  const b = await luotKho({ kieu: "tang-dan", so });
  const xoaB = b.bangSo.get("buildings").xoa.map((k) => JSON.parse(k).building_key);
  const xoaU = b.bangSo.get("units").xoa.map((k) => JSON.parse(k).unit_key);
  assert.ok(xoaB.includes(o.l4.building_key), "toà L4 có sẵn trên cloud không bị xoá ở lượt tăng dần");
  assert.ok(xoaU.includes(o.l4.unit_key), "căn L4 có sẵn trên cloud không bị xoá");
  assert.ok(xoaB.includes(o.seL4.building_key), "toà thành L4 giữa hai lượt không bị gỡ ở lượt hai");
  assert.ok(!b.bangSo.has("registry_buildings"), "registry_buildings (view, không khoá) phải tráo trọn — dòng L4 sẵn trên cloud mất theo");
  assert.ok(!khoKhoa(b.data, "registry_buildings", "building_key").has(o.seL4.building_key), "toà thành L4 còn ở registry_buildings");
});

// ───── E2 (AC-2): token tên nguồn cấy vào ba bảng ─────
test("DN4-AC-2/che", coDb, async () => {
  const r = await luotKho();
  const json = JSON.stringify(DOC.map((t) => dong(r.data, RENAME(t))));
  assert.equal(findSourceNames(json, entries).length, 0, "payload đã che còn tên nguồn");
  for (const [t, cot, khoa, gt] of o.tokenO) {
    const d = dong(r.data, RENAME(t)).find((x) => String(x[khoa]) === String(gt));
    assert.ok(d, `ô cấy ${t}.${cot} phải có trong payload`);
    assert.match(d[cot], new RegExp(o.tokenMa), `${t}.${cot} phải mang mã nguồn thay tên thật`);
  }
});
// Tắt che: lược đồ phủ chỉ giữ ĐÚNG dòng cấy của bảng (bảng thật có thể có dòng mang tên nguồn đứng trước — bộ chặn dừng ở dòng đầu
// tiên trúng, nên không chứng được ô cấy). Các quan hệ khác (v_toa_l4, stacks, units) đọc từ public qua search_path.
for (const [i, [t, cot]] of [["registry_aliases", "value"], ["project_links", "ly_do"], ["project_link_rules", "can_cu"]].entries()) {
  test(`DN4-AC-2/tat-che/${t}`, coDb, async () => {
    const [, , khoa, gt] = o.tokenO.find((x) => x[0] === t);
    const sc = `dn4che${i}`;
    await c.query(`DROP SCHEMA IF EXISTS ${sc} CASCADE; CREATE SCHEMA ${sc}`);
    await c.query(`CREATE TABLE ${sc}.${t} AS SELECT * FROM public.${t} WHERE ${khoa}::text = $1`.replace("$1", c.escapeLiteral(String(gt))));
    const l = new pg.Client({ connectionString: DB, types: localTypes, options: `-c search_path=${sc},public` });
    await l.connect();
    let goi = 0;
    let loi = null;
    try {
      await syncOnce({ local: l, exec: async () => { goi++; return []; }, log: () => {}, kho: true, fill: [t], che: false,
        kieu: "tron", so: { trangThai: "rong", bang: new Map() }, sourceEntries: entries });
    } catch (e) { loi = e; } finally { await l.end(); }
    assert.equal(loi?.phase, "scan", `tắt che mà lượt không dừng ở scan (${t})`);
    assert.ok(loi.message.includes(`${RENAME(t)}.${cot}`), `thông điệp phải nêu ${RENAME(t)}.${cot}`);
    assert.equal(findSourceNames(loi.message, entries).length, 0, "thông điệp không được chứa tên nguồn");
    assert.equal(goi, 0, "cloud không được nhận lời gọi nào");
  });
}

// ───── E3 (AC-3): bộ soát rò không nới ─────
const CAM3 = ["stg_s08_project", "field_assertions", "source_registry", "offer_project", "v_toa_nut_vung"];
function execGia(bang, trangThai) {
  return async (sql) => {
    if (/table_name LIKE 'stg_%'/.test(sql)) return bang.startsWith("stg_") && trangThai !== "vang" ? [{ table_name: bang }] : [];
    const reg = sql.match(/to_regclass\('(?:public\.)?([a-z_0-9]+)'\)/);
    if (reg) return [{ r: reg[1] === bang && trangThai !== "vang" ? bang : null }];
    if (new RegExp(`FROM public\\."${bang}"`).test(sql)) return [{ n: trangThai === "co-dong" ? 7 : 0 }];
    if (/FROM pg_roles WHERE rolname = 'anon'/.test(sql)) return [{ n: 1 }];
    if (/count\(\*\)/.test(sql)) return [{ n: 0 }];
    return [];
  };
}
for (const bang of CAM3) {
  for (const tt of ["vang", "rong", "co-dong"]) {
    test(`DN4-AC-3/${bang}/${tt}`, async () => {
      const leaks = (await leakGate(execGia(bang, tt))).filter((x) => x.startsWith(`${bang}=`));
      assert.deepEqual(leaks, tt === "co-dong" ? [`${bang}=7`] : [], `${bang} ${tt}`);
    });
  }
}
test("DN4-AC-3/khong-noi-so-main", () => {
  let main;
  try { main = execFileSync("git", ["show", "origin/main:pipeline/sync-cloud.mjs"], { encoding: "utf8" }); }
  catch { return; }
  const m = main.match(/export const LEAK_CHECKS = Object\.freeze\(\[([^\]]+)\]/) ?? main.match(/const checks = \[([^\]]+)\]/);
  assert.ok(m, "không đọc được danh sách bảng của leakGate ở origin/main");
  const dsMain = [...m[1].matchAll(/"([a-z_0-9]+)"/g)].map((x) => x[1]);
  assert.ok(dsMain.length >= 9, "tiền đề: danh sách main có ít nhất 9 bảng");
  const thieu = dsMain.filter((t) => !LEAK_CHECKS.includes(t));
  assert.deepEqual(thieu, [], `leakGate nhánh nới so với main: thiếu ${thieu.join(", ")}`);
});
test("DN4-AC-3/chieu-do-go-field_assertions", async () => {
  const bot = LEAK_CHECKS.filter((t) => t !== "field_assertions");
  const leaks = (await leakGate(execGia("field_assertions", "co-dong"), { bangCam: bot })).filter((x) => x.startsWith("field_assertions="));
  assert.deepEqual(leaks, [], "đối chứng: gỡ field_assertions khỏi danh sách thì bộ soát không còn bắt — chính ô «có dòng» thật phải đỏ");
  const that = (await leakGate(execGia("field_assertions", "co-dong"))).filter((x) => x.startsWith("field_assertions="));
  assert.deepEqual(that, ["field_assertions=7"], "danh sách thật phải bắt field_assertions có dòng");
});
test("DN4-AC-3/pty-tren-cloud", async () => {
  const ex = async (sql) => {
    if (sql.includes("to_regclass('public.registry_object_aliases')")) return [{ r: "registry_object_aliases" }];
    if (sql.includes("FROM public.registry_object_aliases WHERE object_key ~ '^pty_'")) return [{ n: 3 }];
    if (/table_name LIKE 'stg_%'/.test(sql)) return [];
    if (/to_regclass/.test(sql)) return [{ r: null }];
    if (/FROM pg_roles WHERE rolname = 'anon'/.test(sql)) return [{ n: 1 }];
    if (/count\(\*\)/.test(sql)) return [{ n: 0 }];
    return [];
  };
  assert.ok((await leakGate(ex)).includes("registry_object_aliases.pty_=3"), "bí danh người trên cloud không bị bắt");
});
