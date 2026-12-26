// node --test scripts/so-nguon-s08.test.mjs — HT11 so-nguon-s11-s08-dung-trang-thai: migration 179 và lui-179 trên sổ cấy trong lược đồ
// tạm (AC-1, AC-2, AC-6, AC-9). Chạy trên cụm dùng một lần: `bash _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/db.sh HT11-AC-<n>`.
// Dòng S08, S07 của sổ cấy lấy từ probes/s08-truoc.json, s07-truoc.json (chụp từ sổ máy thu); source_ids là mã giả «ht11-gia-<mã>».
// So toàn dòng của mọi mã, lệch thì gọi tên «mã.cột». Từ chối DB chung `oneinvest`. Mỗi ca một giao dịch, xong thì hoàn lại.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { after, before, describe, test } from "node:test";

import { ap122VaoSchema } from "./lib/so-nguon-122.mjs";

const require = createRequire(new URL("../app/package.json", import.meta.url));
const pg = require("pg");
const DB_URL = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";

const GOC = new URL("../", import.meta.url);
const doc = (tep) => readFileSync(new URL(tep, GOC), "utf8");
const HO_SO = "_acceptance/so-nguon-s11-s08-dung-trang-thai/probes/";
const SQL_149 = doc("db/migrations/149_source_registry_khop_ban_thu.sql");
const SQL_179 = doc("db/migrations/179_so_nguon_s08_s07.sql");
const SQL_LUI = doc("db/migrations/lui/lui-179.sql");
const S08_TRUOC = JSON.parse(doc(`${HO_SO}s08-truoc.json`));
const S07_TRUOC = JSON.parse(doc(`${HO_SO}s07-truoc.json`));

// Giá trị viết trước, không đọc từ migration.
const MONG_S08 = {
  stg_tables: ["stg_s08_inventory", "stg_s08_project"],
  reason: null,
  note: "Thu mỗi tuần một lượt, chỉ đọc (AGENTS.md luật 5)",
};
const MONG_S07 = {
  status: "paused",
  reason: "ngừng thu theo lời Mạnh 04/12/2026, nhắc lại 11/12/2026",
  resume_when: "chỉ khi Mạnh có lời riêng cho thu lại S07",
};
const O_S08 = ["S08.note", "S08.reason", "S08.stg_tables"];
const O_S07 = ["S07.reason", "S07.resume_when", "S07.status"];
const MA = Array.from({ length: 17 }, (_, i) => `S${String(i + 1).padStart(2, "0")}`);
const BANG_S07 = ["stg_s07_project", "stg_s07_project_card", "stg_s07_sitemap_url"];
const MUI_GIO = ["UTC", "Asia/Ho_Chi_Minh"];

/** Bản SQL có `tu` thay bằng `sang` — khuôn không khớp thì ném, để ca đỏ không xanh vì đột biến rỗng. */
function pha(sql, tu, sang) {
  const ra = sql.replaceAll(tu, sang);
  assert.notEqual(ra, sql, "bản phá: khuôn không khớp tệp SQL");
  return ra;
}

const schema = `ht11_${process.pid}`;
let c = null;
let loiDb = null;

const thieuDb = (t) => {
  if (!c) t.skip(`BỎ QUA — ${loiDb}`);
  return !c;
};

/** Map mã → toàn dòng của sổ (mọi cột). */
async function anhChup() {
  const { rows } = await c.query("SELECT code, to_jsonb(s) AS dong FROM source_registry s ORDER BY code");
  return new Map(rows.map((r) => [r.code, r.dong]));
}

/** Ô lệch giữa hai ảnh chụp, dạng «mã.cột», xếp theo chữ. */
function lech(a, b) {
  const ra = [];
  for (const ma of new Set([...a.keys(), ...b.keys()])) {
    if (!a.has(ma) || !b.has(ma)) { ra.push(`${ma}.(cả dòng)`); continue; }
    const x = a.get(ma), y = b.get(ma);
    for (const cot of new Set([...Object.keys(x), ...Object.keys(y)])) {
      if (JSON.stringify(x[cot] ?? null) !== JSON.stringify(y[cot] ?? null)) ra.push(`${ma}.${cot}`);
    }
  }
  return ra.sort();
}

/** Ô của một dòng khác giá trị viết trước. */
const saiO = (dong, ma, mong) =>
  Object.entries(mong).filter(([cot, v]) => JSON.stringify(dong?.[cot] ?? null) !== JSON.stringify(v)).map(([cot]) => `${ma}.${cot}`).sort();

/** Một giao dịch trên sổ cấy: `sua` chỉnh sổ, chụp, chạy lần lượt các bước, chụp sau mỗi bước. Trả [trước, sau bước 1, …]. */
async function trongSo({ sua, buoc = [SQL_179], muiGio = "UTC" } = {}) {
  await c.query("BEGIN");
  try {
    await c.query(`SET LOCAL search_path TO "${schema}"`);
    await c.query(`SET LOCAL TimeZone TO '${muiGio}'`);
    await sua?.();
    const anh = [await anhChup()];
    for (const b of buoc) {
      if (typeof b === "string") await c.query(b);
      else await b();
      anh.push(await anhChup());
    }
    return anh;
  } finally {
    await c.query("ROLLBACK");
  }
}

const datO = (ma, o) => {
  const cot = Object.keys(o);
  return c.query(`UPDATE source_registry SET ${cot.map((k, i) => `${k} = $${i + 2}`).join(", ")} WHERE code = $1`, [ma, ...cot.map((k) => o[k])]);
};
const xoaDong = (ma) => c.query("DELETE FROM source_registry WHERE code = $1", [ma]);
const themBanThu = (id, luc, source = "ht11-gia-S07") =>
  c.query("INSERT INTO airbnb_snapshots (snapshot_id, city, source, collected_at, manifest) VALUES ($1, 'vn', $2, $3, '{}')", [id, source, luc]);
const themLenhBatLai = (outcome) =>
  c.query(`INSERT INTO change_request_applies (idempotency_key, change_request_id, type, target, outcome)
           VALUES ($1, gen_random_uuid(), 'source.resume', 'S07', $2)`, [`ht11-${outcome}`, outcome]);

before(async () => {
  try {
    c = new pg.Client({ connectionString: DB_URL });
    await c.connect();
  } catch (e) {
    loiDb = `DB không tới (${e.message})`;
    c = null;
    return;
  }
  const { rows: [{ db }] } = await c.query("SELECT current_database() AS db");
  if (db === "oneinvest" && process.env.CI !== "true") {
    await c.end();
    c = null;
    throw new Error("so-nguon-s08.test: không cấy sổ trên DB chung oneinvest — chạy qua probes/db.sh hoặc db/db-thu.sh");
  }
  await c.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE; CREATE SCHEMA "${schema}"`);
  // Khuôn bảng lấy từ chính migration của kho (DB lượt dựng từ migration), dòng thì cấy ở đây.
  await c.query(`CREATE TABLE "${schema}".source_registry (LIKE public.source_registry INCLUDING ALL)`);
  await c.query(`CREATE TABLE "${schema}".airbnb_snapshots (LIKE public.airbnb_snapshots INCLUDING ALL)`);
  await c.query(`CREATE TABLE "${schema}".change_request_applies (LIKE public.change_request_applies INCLUDING ALL)`);
  for (const b of BANG_S07) await c.query(`CREATE TABLE "${schema}".${b} AS SELECT * FROM public.${b} WITH NO DATA`);
  for (const ma of MA) {
    await c.query(
      `INSERT INTO "${schema}".source_registry (code, label_vi, status, source_ids, note) VALUES ($1, $2, $3, $4, $5)`,
      [ma, `Nguồn ${ma} (giả)`, ["S07", "S17"].includes(ma) ? "draft" : "active", [`ht11-gia-${ma}`], `ghi chú ${ma} (giả)`],
    );
  }
  await ap122VaoSchema(c, schema); // 122 rồi 140
  await c.query(`SET search_path TO "${schema}"; ${SQL_149}`);
  // Hai dòng đang sửa: đúng trạng thái máy thu trước khi áp.
  await datO("S08", { status: S08_TRUOC.status, stg_tables: S08_TRUOC.stg_tables, reason: S08_TRUOC.reason, note: S08_TRUOC.note, resume_when: S08_TRUOC.resume_when });
  await datO("S07", { status: S07_TRUOC.status, stg_tables: S07_TRUOC.stg_tables, reason: S07_TRUOC.reason, resume_when: S07_TRUOC.resume_when, cadence_hours: S07_TRUOC.cadence_hours });
  await themBanThu("ht11-cu", S07_TRUOC.ban_thu_cuoi);
  await c.query("INSERT INTO stg_s07_project (snapshot_id) VALUES ('ht11-cu')");
  await c.query("RESET search_path");
});
after(async () => {
  if (!c) return;
  await c.query("ROLLBACK").catch(() => {});
  await c.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
  await c.end();
  c = null;
});

/** Lỗi của một bản 179 trên sổ như máy thu: ô đổi phải đúng sáu ô, ba ô S08 đúng giá trị viết trước. */
async function loiAc1(sql) {
  const [a, b] = await trongSo({ buoc: [sql] });
  assert.equal(a.size, MA.length, "sổ cấy thiếu mã");
  const mong = [...O_S07, ...O_S08];
  const doi = lech(a, b);
  return [...doi.filter((o) => !mong.includes(o)), ...O_S08.filter((o) => !doi.includes(o)), ...saiO(b.get("S08"), "S08", MONG_S08)];
}

describe("HT11 179 vế S08", () => {
  test("HT11-AC-1 ba ô S08 đúng giá trị viết trước, ô khác và mã khác (trừ S07) giữ nguyên", async (t) => {
    if (thieuDb(t)) return;
    assert.equal(createHash("md5").update(S08_TRUOC.reason).digest("hex"), S08_TRUOC.md5_reason, "s08-truoc.json: reason lệch md5");
    assert.equal(createHash("md5").update(S08_TRUOC.note).digest("hex"), S08_TRUOC.md5_note, "s08-truoc.json: note lệch md5");
    assert.deepEqual(await loiAc1(SQL_179), []);
  });
  test("HT11-AC-1 chiều đỏ: bỏ điều kiện code = 'S08' thì gọi tên mã bị đổi", async (t) => {
    if (thieuDb(t)) return;
    const loi = await loiAc1(pha(SQL_179, "WHERE code = 'S08'\n     AND cardinality", "WHERE cardinality"));
    assert.ok(loi.includes("S01.stg_tables"), `phải gọi S01.stg_tables, có: ${loi.join(", ")}`);
  });
  test("HT11-AC-1 chiều đỏ: chỉ khai stg_s08_inventory thì gọi «S08.stg_tables»", async (t) => {
    if (thieuDb(t)) return;
    assert.deepEqual(await loiAc1(pha(SQL_179, "ARRAY['stg_s08_inventory', 'stg_s08_project']", "ARRAY['stg_s08_inventory']")), ["S08.stg_tables"]);
  });

  test("HT11-AC-2 áp lần hai không đổi ô nào", async (t) => {
    if (thieuDb(t)) return;
    const [a, b, d] = await trongSo({ buoc: [SQL_179, SQL_179] });
    assert.deepEqual(lech(a, b), [...O_S07, ...O_S08], "lần một phải đổi đúng sáu ô");
    assert.deepEqual(lech(b, d), []);
  });
  const caGiu = [
    ["người đã khai bảng khác thì giữ", { stg_tables: ["stg_khac"] }, ["S08.note", "S08.reason"]],
    ["người đã sửa reason thì giữ", { reason: "lý do người vận hành ghi" }, ["S08.note", "S08.stg_tables"]],
    ["người đã sửa note thì giữ", { note: "ghi chú người vận hành" }, ["S08.reason", "S08.stg_tables"]],
    ["S08 paused: reason và note giữ, bảng nạp vẫn khai", { status: "paused" }, ["S08.stg_tables"]],
  ];
  for (const [ten, o, doi] of caGiu) {
    test(`HT11-AC-2 ${ten}`, async (t) => {
      if (thieuDb(t)) return;
      const [a, b] = await trongSo({ sua: () => datO("S08", o) });
      assert.deepEqual(lech(a, b), [...O_S07, ...doi]);
      const mong = Object.fromEntries(Object.entries(MONG_S08).filter(([cot]) => doi.includes(`S08.${cot}`)));
      assert.deepEqual(saiO(b.get("S08"), "S08", mong), []);
    });
  }
  test("HT11-AC-2 không có dòng S08 thì bỏ vế S08, không lỗi", async (t) => {
    if (thieuDb(t)) return;
    const [a, b] = await trongSo({ sua: () => xoaDong("S08") });
    assert.equal(b.has("S08"), false, "179 không được tạo dòng S08");
    assert.deepEqual(lech(a, b), O_S07);
  });
  test("HT11-AC-2 không có source_registry thì thoát sạch, không tạo bảng", async (t) => {
    if (thieuDb(t)) return;
    const dem = async () => (await c.query("SELECT relname FROM pg_class WHERE relnamespace = $1::regnamespace ORDER BY 1", [schema])).rows.map((r) => r.relname);
    await c.query("BEGIN");
    try {
      await c.query(`SET LOCAL search_path TO "${schema}"`);
      await c.query("DROP TABLE source_registry");
      const a = await dem();
      await c.query(SQL_179);
      await c.query(SQL_LUI);
      assert.deepEqual(await dem(), a);
      assert.ok(a.length > 0 && !a.includes("source_registry"));
    } finally {
      await c.query("ROLLBACK");
    }
  });
  test("HT11-AC-2 chiều đỏ: bỏ điều kiện còn rỗng / bỏ điều kiện chữ cũ thì gọi tên ô", async (t) => {
    if (thieuDb(t)) return;
    const [a, b] = await trongSo({ sua: () => datO("S08", { stg_tables: ["stg_khac"] }), buoc: [pha(SQL_179, "\n     AND cardinality(stg_tables) = 0", "")] });
    assert.ok(lech(a, b).includes("S08.stg_tables"));
    const [x, y] = await trongSo({ sua: () => datO("S08", { note: "ghi chú người vận hành" }), buoc: [pha(SQL_179, "\n     AND note LIKE 'Chưa thu — đổi active khi%'", "")] });
    assert.ok(lech(x, y).includes("S08.note"));
  });
});

/** Chạy một ca ở cả hai múi giờ của phiên. */
async function haiMuiGio(opt, kiem) {
  for (const muiGio of MUI_GIO) await kiem(await trongSo({ ...opt, muiGio }), muiGio);
}
const phaiDung = async (opt, them = O_S08) => haiMuiGio(opt, ([a, b], g) => {
  assert.deepEqual(lech(a, b), [...O_S07, ...them].sort(), `phiên ${g}`);
  assert.deepEqual(saiO(b.get("S07"), "S07", MONG_S07), [], `phiên ${g}`);
});
const phaiGiu = async (opt) => haiMuiGio(opt, ([a, b], g) => assert.deepEqual(lech(a, b), O_S08, `phiên ${g}: dòng S07 không được đổi`));

describe("HT11 179 vế S07", () => {
  test("HT11-AC-9 active, bản thu cuối 03/12 → paused, đúng ba giá trị, nhịp 48 và ô khác giữ", async (t) => {
    if (thieuDb(t)) return;
    await haiMuiGio({ buoc: [SQL_179, SQL_179] }, ([a, b, d], g) => {
      assert.deepEqual(lech(a, b), [...O_S07, ...O_S08], `phiên ${g}`);
      assert.deepEqual(saiO(b.get("S07"), "S07", { ...MONG_S07, cadence_hours: 48, stg_tables: S07_TRUOC.stg_tables }), [], `phiên ${g}`);
      assert.deepEqual(lech(b, d), [], `phiên ${g}: áp lần hai`);
    });
  });
  test("HT11-AC-9 bản thu 2026-12-04T23:59:59+07:00 → vẫn dừng", async (t) => {
    if (thieuDb(t)) return;
    await phaiDung({ sua: () => themBanThu("ht11-moi", "2026-12-04T23:59:59+07:00") });
  });
  test("HT11-AC-9 bản thu 2026-12-05T00:00:00+07:00 → không đổi", async (t) => {
    if (thieuDb(t)) return;
    await phaiGiu({ sua: () => themBanThu("ht11-moi", "2026-12-05T00:00:00+07:00") });
  });
  test("HT11-AC-9 bản thu mới chỉ khớp source_ids / chỉ khớp bảng nạp → không đổi", async (t) => {
    if (thieuDb(t)) return;
    await phaiGiu({ sua: () => themBanThu("ht11-moi", "2026-12-10T08:00:00+07:00") });
    for (const b of BANG_S07) {
      await phaiGiu({ sua: async () => {
        await themBanThu("ht11-moi", "2026-12-10T08:00:00+07:00", "ht11-gia-la");
        await c.query(`INSERT INTO ${b} (snapshot_id) VALUES ('ht11-moi')`);
      } });
    }
    // Bản thu mới của nguồn khác, không dòng nào ở bảng nạp S07: không phải dấu thu lại.
    await phaiDung({ sua: () => themBanThu("ht11-moi", "2026-12-10T08:00:00+07:00", "ht11-gia-S09") });
  });
  test("HT11-AC-9 đã có source.resume outcome applied → không đổi; failed → vẫn dừng", async (t) => {
    if (thieuDb(t)) return;
    // Áp, người bật lại bằng nút, áp lại khi chưa có bản thu mới: S07 vẫn đang thu.
    await haiMuiGio({ buoc: [SQL_179, async () => {
      await datO("S07", { status: "active", reason: null, resume_when: null });
      await themLenhBatLai("applied");
    }, SQL_179] }, ([, , d, e], g) => {
      assert.equal(d.get("S07").status, "active");
      assert.deepEqual(lech(d, e), [], `phiên ${g}: áp lại đè lệnh bật lại`);
    });
    await phaiDung({ sua: () => themLenhBatLai("failed") });
  });
  test("HT11-AC-9 đã paused với lý do khác → không đổi", async (t) => {
    if (thieuDb(t)) return;
    await phaiGiu({ sua: () => datO("S07", { status: "paused", reason: "lý do khác" }) });
  });
  test("HT11-AC-9 thiếu dòng S07 vẫn sửa S08; thiếu dòng S08 vẫn dừng S07", async (t) => {
    if (thieuDb(t)) return;
    await phaiGiu({ sua: () => xoaDong("S07") });
    await phaiDung({ sua: () => xoaDong("S08") }, []);
  });
  test("HT11-AC-9 bảng nạp khai mà DB không có, hay thiếu change_request_applies, airbnb_snapshots → không lỗi", async (t) => {
    if (thieuDb(t)) return;
    for (const b of ["stg_s07_project_card", "change_request_applies", "airbnb_snapshots"]) await phaiDung({ sua: () => c.query(`DROP TABLE ${b}`) });
    // Thiếu một bảng nạp thì các bảng còn lại vẫn được xét.
    await phaiGiu({ sua: async () => {
      await c.query("DROP TABLE stg_s07_project");
      await themBanThu("ht11-moi", "2026-12-10T08:00:00+07:00", "ht11-gia-la");
      await c.query("INSERT INTO stg_s07_sitemap_url (snapshot_id) VALUES ('ht11-moi')");
    } });
  });
  test("HT11-AC-9 chiều đỏ: bỏ điều kiện bản thu mới / xoá cadence_hours thì gọi tên ô", async (t) => {
    if (thieuDb(t)) return;
    const boMoc = pha(SQL_179, "to_regclass('airbnb_snapshots') IS NOT NULL", "false");
    const [a, b] = await trongSo({ sua: () => themBanThu("ht11-moi", "2026-12-05T00:00:00+07:00"), buoc: [boMoc] });
    assert.ok(lech(a, b).includes("S07.status"));
    const [x, y] = await trongSo({ buoc: [pha(SQL_179, "SET status = 'paused',", "SET status = 'paused', cadence_hours = NULL,")] });
    assert.deepEqual(saiO(y.get("S07"), "S07", { ...MONG_S07, cadence_hours: 48 }), ["S07.cadence_hours"]);
    assert.ok(lech(x, y).includes("S07.cadence_hours"));
  });
});

describe("HT11 lui-179", () => {
  test("HT11-AC-6 179 rồi lui-179: toàn sổ bằng trước áp", async (t) => {
    if (thieuDb(t)) return;
    const [a, b, d, e] = await trongSo({ buoc: [SQL_179, SQL_LUI, SQL_LUI] });
    assert.deepEqual(lech(a, b), [...O_S07, ...O_S08], "179 phải đổi sáu ô thì lùi mới có nghĩa");
    assert.deepEqual(lech(a, d), []);
    assert.deepEqual(lech(d, e), [], "lùi lần hai");
  });
  test("HT11-AC-6 người sửa note S08, khai thêm bảng sau áp → lui giữ hai ô ấy", async (t) => {
    if (thieuDb(t)) return;
    const nguoi = { note: "ghi chú người vận hành", stg_tables: [...MONG_S08.stg_tables, "stg_khac"] };
    const [a, , , d] = await trongSo({ buoc: [SQL_179, () => datO("S08", nguoi), SQL_LUI] });
    assert.deepEqual(lech(a, d), ["S08.note", "S08.stg_tables"]);
    assert.deepEqual(saiO(d.get("S08"), "S08", nguoi), []);
  });
  test("HT11-AC-6 người sửa reason, hoặc chỉ resume_when của S07 → lui không đổi ô nào của S07", async (t) => {
    if (thieuDb(t)) return;
    for (const o of [{ reason: "lý do người vận hành ghi" }, { resume_when: "điều kiện người vận hành ghi" }]) {
      const [, , b, d] = await trongSo({ buoc: [SQL_179, () => datO("S07", o), SQL_LUI] });
      assert.deepEqual(lech(b, d), O_S08, `sau khi sửa ${Object.keys(o)[0]}`);
    }
  });
  test("HT11-AC-6 chữ trong lui-179 khớp md5 của s08-truoc.json", () => {
    const lay = (cot) => SQL_LUI.match(new RegExp(`SET ${cot} = '([^']*)'\\n   WHERE code = 'S08'`))?.[1] ?? "";
    for (const cot of ["reason", "note"]) assert.equal(createHash("md5").update(lay(cot)).digest("hex"), S08_TRUOC[`md5_${cot}`], `chữ ${cot} trong lui-179`);
  });
  test("HT11-AC-6 chiều đỏ: lui bỏ điều kiện giá trị thì gọi tên ô", async (t) => {
    if (thieuDb(t)) return;
    const lui = pha(SQL_LUI, `\n     AND note = '${MONG_S08.note}'`, "");
    const [, , b, d] = await trongSo({ buoc: [SQL_179, () => datO("S08", { note: "ghi chú người vận hành" }), lui] });
    assert.ok(lech(b, d).includes("S08.note"));
  });
});
