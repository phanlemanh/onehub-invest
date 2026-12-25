// danh-ba-nguoi-len-cloud.itest.mjs — NG5 E1 (AC-1): view party_aliases của migration 177 trên DB của riêng lượt.
// Chạy: bash db/db-thu.sh oneinvest_suite_ng5v --chay node --test --test-concurrency=1 pipeline/tests/danh-ba-nguoi-len-cloud.itest.mjs
// before() bỏ view nếu bản chép đã có, chụp danh mục + băm nội dung, áp 177 hai lần. Ca cấy dữ liệu chạy trong BEGIN … ROLLBACK:
// phần Người ghi bằng chính câu của bộ dựng danh bạ (SQL của lib/danh-ba-nguoi.mjs), bí danh vật thể chèn thẳng (không bộ dựng
// nào của vòng này ghi chúng). Đếm đối chứng viết lại trên registry_aliases, không đọc view. Thông điệp ghim «NG5-AC-1 …».
// Không in tên, SĐT hay tên nguồn: chỉ số đếm và mã.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";

import pg from "pg";

import { SQL } from "../lib/danh-ba-nguoi.mjs";

const CI = process.env.CI === "true";
const DB_URL = process.env.DATABASE_URL ?? (CI ? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" : "");
// Cùng luật với db/db-thu.sh --chay: chỉ từ chối DB chung (`oneinvest` ở :5433 máy này).
const laDbChung = (u) => {
  try {
    const x = new URL(u);
    return x.pathname.replace(/^\//, "") === "oneinvest" && ["localhost", "127.0.0.1"].includes(x.hostname) && x.port === "5433";
  } catch {
    return true;
  }
};
if (!DB_URL || (!CI && laDbChung(DB_URL))) {
  throw new Error("danh-ba-nguoi-len-cloud.itest: cần DATABASE_URL trỏ DB riêng lượt (db/db-thu.sh oneinvest_suite_* --chay), không phải DB chung");
}
const TEP = new URL("../../db/migrations/177_party_aliases.sql", import.meta.url);
const MIG = readFileSync(TEP, "utf8");
const LUI = readFileSync(new URL("../../db/migrations/lui/177_party_aliases.sql", import.meta.url), "utf8");
const BANG_DANH_BA = ["registry_aliases", "parties", "registry_events", "party_roles"];

let c;
const dong = async (sql, p = []) => (await c.query(sql, p)).rows;
async function ca(fn) {
  await c.query("BEGIN");
  try { await fn(); } finally { await c.query("ROLLBACK"); }
}

/** Danh mục lược đồ public: cột, ràng buộc, index, trigger của mọi bảng; định nghĩa mọi view trừ party_aliases. */
async function danhMuc() {
  const bang = await dong(`
    SELECT c.relname,
           (SELECT string_agg(a.attname || ':' || format_type(a.atttypid, a.atttypmod) || ':' || a.attnotnull, ',' ORDER BY a.attnum)
              FROM pg_attribute a WHERE a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped) AS cot,
           (SELECT string_agg(pg_get_constraintdef(k.oid), ';' ORDER BY k.conname) FROM pg_constraint k WHERE k.conrelid = c.oid) AS rang_buoc,
           (SELECT string_agg(pg_get_indexdef(i.indexrelid), ';' ORDER BY i.indexrelid::regclass::text) FROM pg_index i WHERE i.indrelid = c.oid) AS chi_muc,
           (SELECT string_agg(t.tgname, ';' ORDER BY t.tgname) FROM pg_trigger t WHERE t.tgrelid = c.oid AND NOT t.tgisinternal) AS trigger_
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p')
     ORDER BY c.relname`);
  const view = await dong(`
    SELECT c.relname, pg_get_viewdef(c.oid, true) AS dinh_nghia
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public' AND c.relkind IN ('v', 'm') AND c.relname <> 'party_aliases'
     ORDER BY c.relname`);
  return JSON.stringify({ bang, view });
}

/** Băm nội dung các bảng danh bạ (md5 theo dòng, xếp theo chữ của dòng). */
async function bamNoiDung() {
  const ra = {};
  for (const b of BANG_DANH_BA) {
    const [{ bam }] = await dong(`SELECT md5(coalesce(string_agg(md5(t::text), '' ORDER BY md5(t::text)), '')) AS bam FROM ${b} t`);
    ra[b] = bam;
  }
  return ra;
}

const coView = async () => (await dong("SELECT to_regclass('public.party_aliases') IS NOT NULL AS co"))[0].co;

let mucTruoc;
let bamTruoc;
let mucSau1;
before(async () => {
  c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  // CI dựng DB từ mọi migration (đã có 177) — bỏ view để đo đúng lần áp đầu; bản chép máy thu chưa có thì không làm gì.
  if (await coView()) await c.query("DROP VIEW party_aliases");
  mucTruoc = await danhMuc();
  bamTruoc = await bamNoiDung();
  await c.query(MIG);
  mucSau1 = await danhMuc();
  await c.query(MIG); // áp lần hai
});
after(async () => { await c?.end(); });

test("NG5-AC-1/tep: dòng đầu tệp là lệnh lùi, thân migration không có câu ghi dữ liệu", () => {
  assert.match(MIG.split("\n")[0], /^-- Lùi: DROP VIEW IF EXISTS party_aliases;/, "NG5-AC-1 dòng đầu tệp không ghi lệnh lùi");
  const than = MIG.replace(/--[^\n]*/g, "");
  assert.doesNotMatch(than, /\b(INSERT|UPDATE|DELETE|TRUNCATE|COPY|ALTER\s+TABLE|DROP\s+TABLE)\b/i, "NG5-AC-1 migration có câu ghi hay đổi bảng");
});

test("NG5-AC-1/ap-lai: áp hai lần không lỗi, danh mục và nội dung bảng có sẵn không đổi", async () => {
  assert.ok(await coView(), "NG5-AC-1 sau khi áp không có view party_aliases");
  assert.equal(mucSau1, mucTruoc, "NG5-AC-1 migration đổi danh mục bảng hay view có sẵn");
  assert.equal(await danhMuc(), mucSau1, "NG5-AC-1 áp lần hai đổi danh mục");
  assert.deepEqual(await bamNoiDung(), bamTruoc, "NG5-AC-1 migration ghi dòng vào bảng danh bạ có sẵn");
  const cot = (await dong(`SELECT attname FROM pg_attribute WHERE attrelid = 'party_aliases'::regclass AND attnum > 0 ORDER BY attnum`))
    .map((r) => r.attname);
  assert.deepEqual(cot, ["id", "object_key", "kind", "value", "source", "first_seen", "retired_at"], "NG5-AC-1 cột view lệch thiết kế");
});

test("NG5-AC-1/lui: chạy tệp lùi → danh mục về như trước khi áp", async () => {
  await ca(async () => {
    await c.query(LUI);
    assert.equal(await coView(), false, "NG5-AC-1 tệp lùi không bỏ view");
    assert.equal(await danhMuc(), mucTruoc, "NG5-AC-1 sau khi lùi danh mục khác trước khi áp");
  });
});

// ---------- ma trận: năm loại khoá × bốn loại bí danh × hai nguồn × sống/nghỉ ----------
const HAT = String(process.pid % 100000).padStart(5, "0");
const LOAI = ["pty", "prc", "bld", "stk", "unt"];
const KIND = ["ten", "tai_khoan_nguon", "sdt", "sdt_bam"];
const NGUON = ["S03", "S06"];
const TRANG = ["song", "nghi"];
const khoa = (loai, n) => `${loai}_01NG5V${HAT}${String(n).padStart(15, "0")}`;

/** SĐT chưa có trong registry_aliases (chỉ số hợp khuôn E.164; tránh đụng index định danh của dòng sống). */
async function soMoi(i) {
  for (let k = 0; ; k++) {
    const so = `+8459${HAT.slice(-3)}${String((i * 37 + k) % 100000).padStart(5, "0")}`;
    if (!(await dong("SELECT 1 FROM registry_aliases WHERE value = $1", [so])).length) return so;
  }
}

/** Cấy ma trận; trả danh sách ô { ten, object_key, kind, source, trang, value }. */
async function cayMaTran() {
  const o = [];
  let i = 0;
  for (const loai of LOAI) {
    for (const kind of KIND) {
      for (const source of NGUON) {
        for (const trang of TRANG) {
          i++;
          const value = kind === "sdt" ? await soMoi(i) : `ng5v-${HAT}-${loai}-${kind}-${source}-${trang}`;
          o.push({ ten: `${loai}/${kind}/${source}/${trang}`, object_key: khoa(loai, i), kind, source, trang, value });
        }
      }
    }
  }
  const nguoi = o.filter((x) => x.object_key.startsWith("pty_"));
  const vat = o.filter((x) => !x.object_key.startsWith("pty_"));
  // Người: đúng ba câu ghi của bộ dựng danh bạ (người, định danh, tên).
  await c.query(SQL.themNguoi, [nguoi.map((x) => x.object_key), nguoi.map((x) => x.source)]);
  const cot = (ds) => [ds.map((x) => x.object_key), ds.map((x) => x.source), ds.map((x) => x.kind), ds.map((x) => x.value)];
  await c.query(SQL.themDinhDanh, cot(nguoi.filter((x) => x.kind !== "ten")));
  await c.query(SQL.themTen, cot(nguoi.filter((x) => x.kind === "ten")));
  for (const x of vat) {
    await c.query("INSERT INTO registry_aliases (object_key, source, kind, value) VALUES ($1, $2, $3, $4)", [x.object_key, x.source, x.kind, x.value]);
  }
  // Nghỉ: chỉ đặt retired_at, đúng luật 055 (như bước nghỉ SĐT băm của bộ dựng).
  await c.query("UPDATE registry_aliases SET retired_at = now() WHERE object_key = ANY($1::text[]) AND value = ANY($2::text[])",
    [o.filter((x) => x.trang === "nghi").map((x) => x.object_key), o.filter((x) => x.trang === "nghi").map((x) => x.value)]);
  return o;
}

const muonCo = (x) => x.object_key.startsWith("pty_") && ["ten", "tai_khoan_nguon", "sdt"].includes(x.kind);

/** Mọi lỗi của view trên ma trận vừa cấy, mỗi lỗi một thông điệp ghim. */
async function kiemView(o) {
  const loi = [];
  const trongView = new Set((await dong("SELECT object_key, kind, value FROM party_aliases WHERE object_key = ANY($1::text[])",
    [o.map((x) => x.object_key)])).map((r) => `${r.object_key}|${r.kind}|${r.value}`));
  const co = (x) => trongView.has(`${x.object_key}|${x.kind}|${x.value}`);
  if (o.some((x) => x.kind === "sdt_bam" && co(x))) loi.push("NG5-AC-1 sdt_bam lọt party_aliases");
  if (o.some((x) => !x.object_key.startsWith("pty_") && co(x))) loi.push("NG5-AC-1 bí danh vật khác lọt party_aliases");
  if (o.some((x) => x.object_key.startsWith("pty_") && x.kind === "tai_khoan_nguon" && x.source === "S03" && !co(x))) {
    loi.push("NG5-AC-1 view lọc mã tài khoản S03, máy thu mất kết quả");
  }
  const [{ n: nView }] = await dong("SELECT count(*)::int AS n FROM party_aliases");
  // Đếm thẳng viết lại, không đọc view: tiền tố khoá bằng left(), loại bằng mảng.
  const [{ n: nThang }] = await dong(`SELECT count(*)::int AS n FROM registry_aliases
     WHERE left(object_key, 4) = 'pty_' AND kind = ANY(ARRAY['ten', 'tai_khoan_nguon', 'sdt'])`);
  if (nView !== nThang) loi.push(`NG5-AC-1 số dòng view ${nView} lệch đếm thẳng ${nThang}`);
  return { loi, co };
}

test("NG5-AC-1/ma-tran: 80 ô, mỗi ô đúng có hay không trong view; tổng bằng đếm thẳng", async () => {
  await ca(async () => {
    const o = await cayMaTran();
    assert.equal(o.length, 80, "NG5-AC-1 ma trận cấy thiếu ô");
    const { loi, co } = await kiemView(o);
    for (const x of o) assert.equal(co(x), muonCo(x), `NG5-AC-1/${x.ten}: mong ${muonCo(x) ? "có" : "không có"} trong view`);
    assert.deepEqual(loi, [], loi.join("; "));
  });
});

/** Đổi đúng một đoạn của câu view; đoạn vắng thì ném (đột biến không được lặng lẽ thành câu gốc). */
function dotBien(cu, moi) {
  assert.ok(MIG.includes(cu), `đột biến: không thấy đoạn «${cu}» trong migration`);
  return MIG.replace(cu, moi);
}
const DOT_BIEN = [
  ["bỏ điều kiện kind", dotBien("\n   AND kind IN ('ten', 'tai_khoan_nguon', 'sdt')", ""), "NG5-AC-1 sdt_bam lọt party_aliases"],
  ["bỏ điều kiện object_key", dotBien("WHERE object_key LIKE 'pty\\_%'\n   AND ", "WHERE "), "NG5-AC-1 bí danh vật khác lọt party_aliases"],
  ["thêm vế lọc S03", dotBien("'sdt');", "'sdt')\n   AND NOT (kind = 'tai_khoan_nguon' AND source = 'S03');"),
    "NG5-AC-1 view lọc mã tài khoản S03, máy thu mất kết quả"],
];
for (const [ten, sql, thongDiep] of DOT_BIEN) {
  test(`NG5-AC-1/chieu-do: đột biến ${ten} → «${thongDiep}»`, async () => {
    await ca(async () => {
      await c.query(sql);
      const o = await cayMaTran();
      const { loi } = await kiemView(o);
      assert.ok(loi.includes(thongDiep), `NG5-AC-1 chiều đỏ «${ten}» không ra thông điệp ghim; ra: ${loi.join("; ") || "(không lỗi)"}`);
    });
  });
}
