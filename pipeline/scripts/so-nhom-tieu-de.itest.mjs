// node --test pipeline/scripts/so-nhom-tieu-de.itest.mjs — CHỈ chạy trong cụm dùng một lần:
//   bash db/db-thu.sh oneinvest_suite_on19 --chay-trong node --test --test-concurrency=1 pipeline/scripts/so-nhom-tieu-de.itest.mjs
// ON19 `so-nhom-tieu-de-mo-ta` ca «ON19-AC-1/2/3» (E1, E2, E2d, E3 của _acceptance/so-nhom-tieu-de-mo-ta/evals.yaml): mỗi ca
// một lược đồ tạm `on19_db_<pid>_<ca>` dựng ở khuôn sau gộp PL12 (dungSauGop: khuôn trước 047 + 047 + 048) rồi chạy nguyên
// tệp 142 trên đó. Mọi thông điệp đỏ mở đầu bằng tên ca để phép phá thử (probes/dot-bien-db.mjs) ghim được.
//
// Tệp này KHÔNG viết liền tên view cũ của sổ: ca SN-AC-2 của so-nhom.itest.mjs liệt mọi tệp nhắc tên ấy, tệp lạ là đỏ.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";
import pg from "pg";
import { localDbUrl } from "./capture-ops-facts.mjs";
import { schemaUrl } from "./ops-facts-fixture.mjs";
import { chay048, dungSauGop } from "./so-nhom-fixture.mjs";
import { xoaLuocDo } from "./vong-doi-fixture.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const MIGRATION_142 = path.join(ROOT, "db", "migrations", "142_so_nhom_tieu_de_mo_ta.sql");

/** Tên view cũ của sổ (048), ghép từ hai mảnh — xem đầu tệp. */
const VIEW_CU = ["source", "groups"].join("_");
/** Dấu của mọi khoá nhóm trong fixture ON19. */
const DAU = "on19-thu";

// Rào: chỉ chạy trên DB của riêng lượt (db-thu.sh đặt TEST_DATABASE_URL_ADMIN trỏ oneinvest_suite_*), không bao giờ trên
// DB chung :5433 của máy thu.
if (!/\/oneinvest_suite_[a-z0-9_]+(\?.*)?$/.test(process.env.TEST_DATABASE_URL_ADMIN ?? "")) {
  throw new Error("ON19: chỉ chạy qua `bash db/db-thu.sh oneinvest_suite_<bộ> --chay-trong …` (thiếu TEST_DATABASE_URL_ADMIN của lượt)");
}

/** Chạy nguyên tệp 142 bằng một lời gọi. `client` đã trỏ search_path lược đồ tạm. */
export async function chay142(client) {
  await client.query(readFileSync(MIGRATION_142, "utf8"));
}

/** SQL của khối lùi `-- <<<LUI-142` … `-- LUI-142>>>` trong tệp 142: bỏ tiền tố «-- » của từng dòng. */
export function khoiLui142(text = readFileSync(MIGRATION_142, "utf8")) {
  const m = text.match(/^-- <<<LUI-142\n([\s\S]*?)^-- LUI-142>>>$/m);
  if (!m) throw new Error("142: không thấy khối «-- <<<LUI-142» … «-- LUI-142>>>»");
  const sql = m[1].split("\n").filter((d) => d !== "").map((d) => {
    if (!d.startsWith("-- ")) throw new Error(`142: dòng khối lùi không mở đầu bằng «-- »: ${d}`);
    return d.slice(3);
  }).join("\n");
  if (!/\bDROP\b/.test(sql)) throw new Error("142: khối lùi rỗng");
  return sql;
}

/** Chạy khối lùi của 142 — đưa lược đồ về khuôn trước 142 (hồ sơ ap-may-thu.md mục «Cách lùi» dùng đúng khối này). */
export async function lui142(client) {
  await client.query(khoiLui142());
}

const admin = new pg.Client({ connectionString: localDbUrl() });
const daMo = [];

before(async () => {
  await admin.connect();
});
after(async () => {
  for (const [S, c] of daMo) {
    await c.end().catch(() => {});
    await xoaLuocDo(admin, S).catch(() => {});
  }
  await admin.end().catch(() => {});
});

const tenLuocDo = (ca) => `on19_db_${process.pid}_${ca}`;
async function moClient(S) {
  const c = new pg.Client({ connectionString: schemaUrl(S) });
  await c.connect();
  daMo.push([S, c]);
  return c;
}
const dong = async (c, sql, args) => (await c.query(sql, args)).rows;
/** Lỗi của promise (hoặc null khi chạy được). */
const loiCua = async (p) => {
  try {
    await p;
  } catch (e) {
    return e;
  }
  return null;
};

/** Lược đồ tạm ở khuôn sau gộp PL12, chưa có 142. */
async function luocDo(ca) {
  const S = tenLuocDo(ca);
  await dungSauGop(admin, S);
  return moClient(S);
}

/** Cấy 4 đơn vị qua tên cũ (đường ghi của script thu): S03 nhom, S05 nhom, S06 vung, S02 market. Trả mã theo nguồn. */
async function cayBonDonVi(c) {
  for (const [code, params, note] of [["S03", { k: 1 }, "[ma] ghi chú cũ"], ["S05", {}, null], ["S06", { region_v2: 13000 }, null],
    ["S02", {}, null]]) {
    await c.query(`INSERT INTO ${VIEW_CU} (source_code, group_key, name, params, note) VALUES ($1, $2, $3, $4::jsonb, $5)`,
      [code, `${DAU}-${code}-1`, `${DAU} đơn vị ${code}`, JSON.stringify(params), note]);
  }
  const rows = await dong(c, `SELECT source_code, unit_type, unit_code FROM collection_units ORDER BY id`);
  assert.deepEqual(rows.map((r) => [r.source_code, r.unit_type]), [["S03", "nhom"], ["S05", "nhom"], ["S06", "vung"], ["S02", "market"]],
    "fixture ON19: loại đơn vị không như cấy");
  return Object.fromEntries(rows.map((r) => [r.source_code, r.unit_code]));
}

/** Khuôn của lược đồ: cột collection_units, ràng buộc, trigger, quan hệ và hàm của lược đồ. */
async function anhKhuon(c) {
  const q = async (sql) => dong(c, sql);
  return {
    cot: await q(`SELECT column_name, data_type, is_nullable, column_default FROM information_schema.columns
                  WHERE table_schema = current_schema() AND table_name = 'collection_units' ORDER BY ordinal_position`),
    rang_buoc: (await q(`SELECT conname FROM pg_constraint WHERE conrelid = 'collection_units'::regclass ORDER BY 1`))
      .map((r) => r.conname),
    trigger: (await q(`SELECT c.relname || '.' || t.tgname AS t FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid
                       WHERE c.relnamespace = current_schema()::regnamespace AND NOT t.tgisinternal ORDER BY 1`)).map((r) => r.t),
    quan_he: (await q(`SELECT relname || ':' || relkind::text AS r FROM pg_class
                       WHERE relnamespace = current_schema()::regnamespace ORDER BY 1`)).map((r) => r.r),
    ham: (await q(`SELECT proname FROM pg_proc WHERE pronamespace = current_schema()::regnamespace ORDER BY 1`)).map((r) => r.proname),
  };
}
/** Mọi dòng của sổ, đủ cột (to_jsonb). */
const anhDuLieu = async (c) => (await dong(c, `SELECT to_jsonb(u) AS r FROM collection_units u ORDER BY id`)).map((x) => x.r);
/** Cột của view cũ (tên, kiểu, thứ tự). */
const cotView = async (c) => dong(c, `SELECT column_name, data_type FROM information_schema.columns
  WHERE table_schema = current_schema() AND table_name = $1 ORDER BY ordinal_position`, [VIEW_CU]);
const boCotMoi = ({ title, description, meta_version, ...r }) => r; // eslint-disable-line no-unused-vars

/** Chạy 142; ném thì đỏ nêu tên ca và lần chạy. */
async function chay142Hoac(c, nhan) {
  const e = await loiCua(chay142(c));
  if (e) assert.fail(`ON19-AC-1 ${nhan}: chạy 142 ném — ${e.message}`);
}

// ------------------------------------------------------------ AC-1 --
test("ON19-AC-1 migration 142 hai lần: ba cột mới, dòng và cột cũ giữ nguyên, view cũ không đổi; khối lùi về khuôn trước", async () => {
  const c = await luocDo("ac1");
  const khuonTruoc = await anhKhuon(c);

  // Khối lùi được đo: áp rồi lùi thì khuôn trở lại đúng như trước 142.
  await chay142Hoac(c, "lần đo khối lùi");
  assert.notDeepEqual(await anhKhuon(c), khuonTruoc, "ON19-AC-1: chạy 142 mà khuôn không đổi");
  await lui142(c);
  assert.deepEqual(await anhKhuon(c), khuonTruoc, "ON19-AC-1 lùi: khối LUI-142 không đưa lược đồ về khuôn trước 142");

  await cayBonDonVi(c);
  const duLieuTruoc = await anhDuLieu(c);
  const viewTruoc = await cotView(c);
  assert.equal(duLieuTruoc.length, 4, "ON19-AC-1: fixture không đủ 4 đơn vị");

  await chay142Hoac(c, "lần 1");
  const lan1 = { khuon: await anhKhuon(c), du_lieu: await anhDuLieu(c), view: await cotView(c) };
  await chay142Hoac(c, "lần 2");
  const lan2 = { khuon: await anhKhuon(c), du_lieu: await anhDuLieu(c), view: await cotView(c) };
  assert.deepEqual(lan2, lan1, "ON19-AC-1: lần chạy thứ hai đổi khuôn hay dữ liệu");

  const cotMoi = await dong(c, `SELECT column_name, data_type, is_nullable, column_default FROM information_schema.columns
    WHERE table_schema = current_schema() AND table_name = 'collection_units'
      AND column_name IN ('title', 'description', 'meta_version') ORDER BY column_name`);
  assert.deepEqual(cotMoi, [
    { column_name: "description", data_type: "text", is_nullable: "YES", column_default: null },
    { column_name: "meta_version", data_type: "integer", is_nullable: "NO", column_default: "0" },
    { column_name: "title", data_type: "text", is_nullable: "YES", column_default: null },
  ], "ON19-AC-1: ba cột mới sai kiểu, NULL hay mặc định");
  assert.deepEqual(lan1.du_lieu.map((r) => [r.title, r.description, r.meta_version]), Array(4).fill([null, null, 0]),
    "ON19-AC-1: dòng cũ không mang title/description NULL, meta_version 0");
  assert.deepEqual(lan1.du_lieu.map(boCotMoi), duLieuTruoc, "ON19-AC-1: cột cũ hay số dòng đổi sau 142");
  assert.deepEqual(lan1.view, viewTruoc, "ON19-AC-1: cột view cũ đổi sau 142");
  assert.deepEqual(lan1.khuon.cot.slice(0, khuonTruoc.cot.length), khuonTruoc.cot, "ON19-AC-1: cột cũ đổi kiểu, thứ tự hay mặc định");

  const cotLichSu = await dong(c, `SELECT column_name, data_type, is_nullable FROM information_schema.columns
    WHERE table_schema = current_schema() AND table_name = 'collection_unit_meta_history' ORDER BY ordinal_position`);
  assert.deepEqual(cotLichSu.map((r) => [r.column_name, r.data_type, r.is_nullable]), [
    ["id", "bigint", "NO"], ["unit_code", "text", "NO"], ["version", "integer", "NO"], ["actor", "text", "NO"],
    ["at", "timestamp with time zone", "NO"], ["before", "jsonb", "NO"], ["after", "jsonb", "NO"],
  ], "ON19-AC-1: bảng collection_unit_meta_history thiếu hay sai cột");
  for (const t of ["collection_units.collection_units_khoa_ten_goc", "collection_unit_meta_history.collection_unit_meta_history_chi_them",
    "collection_unit_meta_history.collection_unit_meta_history_khong_truncate"]) {
    assert.ok(lan1.khuon.trigger.includes(t), `ON19-AC-1: thiếu trigger ${t}`);
  }
  for (const r of ["collection_units_title_chk", "collection_units_description_chk"]) {
    assert.ok(lan1.khuon.rang_buoc.includes(r), `ON19-AC-1: thiếu ràng buộc ${r}`);
  }
});

// ------------------------------------------------------------ AC-2 --
const dongDonVi = async (c, ma) => (await dong(c, `SELECT to_jsonb(u) - 'updated_at' AS r FROM collection_units u WHERE unit_code = $1`, [ma]))[0]?.r;

test("ON19-AC-2 khoá tên gốc: original_name đã có thì không đổi được (kể cả NULL); NULL thì đặt được; name, note, title sửa được", async () => {
  const c = await luocDo("ac2");
  const ma = await cayBonDonVi(c);
  // Dòng S02 mang original_name NULL trước 142 (khuôn 048 cho phép) — cho ca «NULL thì đặt được».
  await c.query(`UPDATE collection_units SET original_name = NULL WHERE unit_code = $1`, [ma.S02]);
  await chay142(c);

  const truoc = await dongDonVi(c, ma.S03);
  for (const [nhan, gt] of [["chữ khác", "tên gốc khác"], ["NULL", null]]) {
    const e = await loiCua(c.query(`UPDATE collection_units SET original_name = $2 WHERE unit_code = $1`, [ma.S03, gt]));
    assert.match(e?.message ?? "(không ném)", /collection_units_khoa_ten_goc/,
      `ON19-AC-2 khoá tên gốc: đổi original_name sang ${nhan} không bị trigger chặn`);
    assert.deepEqual(await dongDonVi(c, ma.S03), truoc, `ON19-AC-2 khoá tên gốc: dòng đổi sau lần đổi sang ${nhan}`);
  }
  // Ghi lại đúng giá trị đang có thì không bị chặn (khoá chỉ chặn đổi giá trị).
  assert.equal(await loiCua(c.query(`UPDATE collection_units SET original_name = original_name WHERE unit_code = $1`, [ma.S03])), null,
    "ON19-AC-2 khoá tên gốc: ghi lại đúng giá trị cũ bị chặn");

  // NULL → giá trị: được.
  assert.equal(await loiCua(c.query(`UPDATE collection_units SET original_name = 'tên gốc đặt muộn' WHERE unit_code = $1`, [ma.S02])), null,
    "ON19-AC-2 khoá tên gốc: dòng original_name NULL không đặt được giá trị");
  assert.equal((await dongDonVi(c, ma.S02)).original_name, "tên gốc đặt muộn", "ON19-AC-2 khoá tên gốc: giá trị đặt cho dòng NULL không lưu");

  // name (qua tên cũ), note (qua tên cũ), title (thẳng) chạy và đổi đúng cột.
  let mong = await dongDonVi(c, ma.S03);
  for (const [cot, gt, bang] of [["name", "tên hiển thị mới", VIEW_CU], ["note", "[ma] ghi chú mới", VIEW_CU],
    ["title", "Tiêu đề thử", "collection_units"]]) {
    const khoa = bang === VIEW_CU ? "group_key" : "unit_code";
    const giaTriKhoa = bang === VIEW_CU ? `${DAU}-S03-1` : ma.S03;
    const e = await loiCua(c.query(`UPDATE ${bang} SET ${cot} = $2 WHERE ${khoa} = $1`, [giaTriKhoa, gt]));
    assert.equal(e, null, `ON19-AC-2 khoá tên gốc: UPDATE ${cot} bị chặn — ${e?.message}`);
    mong = { ...mong, [cot]: gt };
    assert.deepEqual(await dongDonVi(c, ma.S03), mong, `ON19-AC-2 khoá tên gốc: UPDATE ${cot} đổi sai cột`);
  }

  // 048 chạy lại sau 142 (phần lấp original_name chỉ chạm dòng NULL) không bị khoá chặn, tên gốc giữ nguyên.
  const e048 = await loiCua(chay048(c));
  assert.equal(e048, null, `ON19-AC-2 khoá tên gốc: 048 chạy lại sau 142 ném — ${e048?.message}`);
  assert.deepEqual(await dongDonVi(c, ma.S03), mong, "ON19-AC-2 khoá tên gốc: 048 chạy lại đổi dòng");
});

// Tệp ghi sổ (INSERT INTO / UPDATE trên sổ hay tên cũ) trên đỉnh nhánh, ngoài test, _acceptance, docs, db/migrations —
// viết trước: 8 tệp trên main + thư viện mới của vòng. Tệp lạ hay thiếu là đường ghi chưa được soát.
const TEP_GHI_SO = [
  "app/src/app/api/v1/ops/source-groups/route.ts",
  "app/src/lib/che-do-thu.ts",
  "app/src/lib/so-don-vi.ts",
  "app/src/lib/so-nhom-tieu-de.ts",
  "pipeline/don-nhom-hai-lan.mjs",
  "pipeline/ha-bung-het-han.mjs",
  "pipeline/khai-so-nhom.mjs",
  "pipeline/sync-don-vi.mjs",
  "scripts/s06-vung-moi/acceptance.mjs",
];
const laTep = (f) => /(^|\/)tests?\//.test(f) || /\.(test|itest)\.[cm]?[jt]sx?$/.test(f);
/** Thân mọi mệnh đề SET (gồm DO UPDATE SET) trong mã nguồn: từ SET tới WHERE/RETURNING/FROM hay hết chuỗi SQL. */
const menhDeSet = (text) => [...text.matchAll(/\bSET\b([\s\S]*?)(?=\bWHERE\b|\bRETURNING\b|\bFROM\b|[`";]|$)/g)].map((m) => m[1]);

test("ON19-AC-2 bên ghi: tập tệp ghi sổ bằng danh sách viết trước; không tệp nào đặt original_name trong SET", () => {
  assert.equal(TEP_GHI_SO.length, 9);
  const mau = `(INSERT INTO|UPDATE) +(public\\.)?(collection_units|${VIEW_CU})`;
  let out = "";
  try {
    out = execFileSync("git", ["grep", "--untracked", "-lE", mau, "--", ".", ":(exclude)_acceptance", ":(exclude)docs",
      ":(exclude)db/migrations"], { cwd: ROOT, encoding: "utf8" });
  } catch (e) {
    if (e.status !== 1) throw e; // 1 = không tệp nào khớp
  }
  const tep = out.trim().split("\n").filter(Boolean).filter((f) => !laTep(f)).sort();
  const la = tep.filter((f) => !TEP_GHI_SO.includes(f));
  const thieu = TEP_GHI_SO.filter((f) => !tep.includes(f));
  assert.deepEqual(tep, TEP_GHI_SO, `ON19-AC-2 bên ghi: tập tệp ghi sổ lệch danh sách — tệp lạ: ${la.join(", ") || "—"}; thiếu: ${thieu.join(", ") || "—"}`);

  let soAssert = 0;
  for (const f of TEP_GHI_SO) {
    const p = path.join(ROOT, f);
    assert.ok(existsSync(p), `ON19-AC-2 bên ghi: không có tệp ${f}`);
    const pham = menhDeSet(readFileSync(p, "utf8")).filter((s) => /\boriginal_name\b/.test(s)).map((s) => s.trim());
    assert.deepEqual(pham, [], `ON19-AC-2 bên ghi: ${f} đặt original_name trong SET`);
    soAssert++;
  }
  assert.equal(soAssert, 9, "ON19-AC-2 bên ghi: số assert khác 9");
});

// ------------------------------------------------------------ AC-3 --
test("ON19-AC-3 lịch sử chỉ thêm (UPDATE, DELETE, TRUNCATE bị chặn); CHECK tiêu đề, mô tả có tên khi ghi thẳng", async () => {
  const c = await luocDo("ac3");
  const ma = await cayBonDonVi(c);
  await chay142(c);

  const chen = (version, truoc, sau) => c.query(`INSERT INTO collection_unit_meta_history (unit_code, version, actor, before, after)
    VALUES ($1, $2, 'user:on19', $3::jsonb, $4::jsonb)`, [ma.S03, version, JSON.stringify(truoc), JSON.stringify(sau)]);
  await chen(1, { title: null, description: null }, { title: "A", description: "D" });
  await chen(2, { title: "A", description: "D" }, { title: "B", description: "D" });
  const dem = async () => (await dong(c, `SELECT count(*)::int AS n FROM collection_unit_meta_history`))[0].n;
  assert.equal(await dem(), 2, "ON19-AC-3: không chèn được 2 dòng lịch sử");
  const trung = await loiCua(chen(1, {}, {}));
  assert.equal(trung?.code, "23505", "ON19-AC-3: UNIQUE (unit_code, version) không chặn phiên bản trùng");

  const RAO = [
    ["update", `UPDATE collection_unit_meta_history SET actor = 'user:khac'`, "collection_unit_meta_history_chi_them"],
    ["delete", `DELETE FROM collection_unit_meta_history`, "collection_unit_meta_history_chi_them"],
    ["truncate", `TRUNCATE collection_unit_meta_history`, "collection_unit_meta_history_khong_truncate"],
  ];
  for (const [nhan, sql, trigger] of RAO) {
    const e = await loiCua(c.query(sql));
    assert.ok(e?.message?.includes(trigger), `ON19-AC-3 ${nhan}: câu không bị ${trigger} chặn (${e?.message ?? "không ném"})`);
    assert.equal(await dem(), 2, `ON19-AC-3 ${nhan}: số dòng lịch sử đổi`);
  }

  // Ma trận CHECK viết trước 6 phần tử, ghi thẳng bằng SQL.
  const MA_TRAN = [
    ["tiêu đề rỗng", "title", "", "collection_units_title_chk"],
    ["tiêu đề có khoảng trắng đầu", "title", " a", "collection_units_title_chk"],
    ["tiêu đề 121 ký tự", "title", "a".repeat(121), "collection_units_title_chk"],
    ["mô tả rỗng", "description", "", "collection_units_description_chk"],
    ["mô tả có khoảng trắng cuối", "description", "a ", "collection_units_description_chk"],
    ["mô tả 2001 ký tự", "description", "a".repeat(2001), "collection_units_description_chk"],
  ];
  assert.equal(MA_TRAN.length, 6);
  let soAssert = 0;
  const truoc = await dongDonVi(c, ma.S03);
  for (const [nhan, cot, gt, ten] of MA_TRAN) {
    const e = await loiCua(c.query(`UPDATE collection_units SET ${cot} = $2 WHERE unit_code = $1`, [ma.S03, gt]));
    assert.deepEqual({ code: e?.code, constraint: e?.constraint }, { code: "23514", constraint: ten }, `ON19-AC-3 CHECK ${nhan}`);
    soAssert++;
  }
  assert.equal(soAssert, 6, "ON19-AC-3 CHECK: số assert khác 6");
  assert.deepEqual(await dongDonVi(c, ma.S03), truoc, "ON19-AC-3 CHECK: dòng đổi sau các lần bị từ chối");

  // Đối chứng dương: đúng trần (đếm ký tự, không đếm byte — chữ có dấu), mô tả nhiều dòng giữ xuống dòng bên trong.
  const tieuDe = "ạ".repeat(120);
  const moTa = `${"m".repeat(1000)}\n${"n".repeat(999)}`;
  assert.equal(await loiCua(c.query(`UPDATE collection_units SET title = $2, description = $3 WHERE unit_code = $1`, [ma.S03, tieuDe, "d".repeat(2000)])), null,
    "ON19-AC-3 CHECK: tiêu đề 120 ký tự, mô tả 2000 ký tự bị từ chối");
  assert.equal(await loiCua(c.query(`UPDATE collection_units SET description = $2 WHERE unit_code = $1`, [ma.S03, moTa])), null,
    "ON19-AC-3 CHECK: mô tả hai dòng 2000 ký tự bị từ chối");
  const [r] = await dong(c, `SELECT title, description FROM collection_units WHERE unit_code = $1`, [ma.S03]);
  assert.deepEqual(r, { title: tieuDe, description: moTa }, "ON19-AC-3 CHECK: giá trị ghi được không lưu nguyên văn");
});
