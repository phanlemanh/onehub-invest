// danh-ba-ddl.itest.mjs — DN4 danh-ba-len-cloud E9 (AC-8): tệp DDL cloud của danh bạ khớp cột payload sync đọc ở máy thu, chỉ tạo mười
// bảng (project_attributes chờ DA15) cùng khoá chính và ba chỉ mục đọc, không khoá ngoại, khoá quyền đọc công khai, áp lại được; tệp cấp
// quyền sync_swap tách riêng; ap.md đủ năm mục.
// Chạy: bash db/db-thu.sh oneinvest_suite_dn4d --chay-trong node --test --test-concurrency=1 pipeline/tests/danh-ba-ddl.itest.mjs
// Cột payload lấy từ chính lượt khô syncOnce (kho:true, mọi lời gọi cloud bị chặn) trên DB của riêng lượt; kiểu lấy từ quan hệ máy thu
// (bảng, view v_toa_nut_vung; registry_catalog_counts là view tạm dựng từ câu BANG_CHIEU). Tệp catchup áp vào lược đồ tạm dn4d_<pid>
// trong BEGIN … ROLLBACK, không đụng public.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";

import pg from "pg";

import { BANG_CHIEU, BANG_CHIEU_DN4, CATCHUP_DN4, DANH_BA_DN4, RENAME, execKho, syncOnce } from "../sync-cloud.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) throw new Error("danh-ba-ddl.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*");
const CATCHUP = readFileSync(new URL(`../../${CATCHUP_DN4}`, import.meta.url), "utf8");
const GRANT = readFileSync(new URL("../../docs/ops/cloud-grant-2026-12-05-danh-ba-sync-swap.sql", import.meta.url), "utf8");
const AP = readFileSync(new URL("../../_acceptance/danh-ba-len-cloud/ap.md", import.meta.url), "utf8");
const FILL = [...DANH_BA_DN4, ...BANG_CHIEU_DN4];
const BANG = FILL.map(RENAME).sort();
const CHI_MUC = ["registry_object_aliases_object_idx", "stacks_building_idx", "units_building_idx"];
const SCH = `dn4d_${process.pid}`;

/** So cột (tên → kiểu) của payload máy thu với bảng cloud; trả danh sách lệch có tên cột. */
export function soCot(payload, bang) {
  const lech = [];
  const b = new Map(bang.map((r) => [r.column_name, r.data_type]));
  const p = new Map(payload.map((r) => [r.column_name, r.data_type]));
  for (const [ten, kieu] of p) if (b.get(ten) !== kieu) lech.push(`${ten}: máy thu ${kieu} · cloud ${b.get(ten) ?? "thiếu"}`);
  for (const ten of b.keys()) if (!p.has(ten)) lech.push(`${ten}: chỉ có ở cloud`);
  return lech;
}

let c;
before(async () => {
  c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  for (const r of ["anon", "authenticated"]) {
    if (!(await c.query(`SELECT 1 FROM pg_roles WHERE rolname = $1`, [r])).rowCount) await c.query(`CREATE ROLE ${r} NOLOGIN`);
  }
});
after(async () => { await c?.end(); });

async function ca(fn) {
  await c.query("BEGIN");
  try {
    await c.query(`CREATE SCHEMA ${SCH}`);
    await c.query(`SET LOCAL search_path TO ${SCH}, public`);
    await fn();
  } finally {
    await c.query("ROLLBACK");
  }
}
const cot = async (schema, bang) => (await c.query(
  `SELECT column_name, data_type FROM information_schema.columns WHERE table_schema = $1 AND table_name = $2 ORDER BY ordinal_position`,
  [schema, bang])).rows;
const quanHe = async () => (await c.query(
  `SELECT c.relname, c.relkind FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = $1 ORDER BY 1`, [SCH])).rows;

/** Cột payload từng bảng cloud: tên từ lượt khô syncOnce, kiểu từ quan hệ máy thu. Lượt khô chạy trên client riêng (nó tự mở giao dịch). */
async function cotPayload() {
  const l = new pg.Client({ connectionString: DB_URL });
  await l.connect();
  try {
    const r = await syncOnce({ local: l, exec: execKho, log: () => {}, kho: true, fill: FILL, kieu: "tron", so: { trangThai: "rong", bang: new Map() } });
    const kq = new Map();
    for (const t of FILL) {
      const ct = RENAME(t);
      assert.ok(r.columns[ct]?.length, `lượt khô không đọc ${t} (bỏ qua vì thiếu quan hệ?)`);
      let kieu;
      if (BANG_CHIEU[t]) {
        await l.query("BEGIN");
        try {
          await l.query(`CREATE TEMP VIEW dn4d_chieu AS ${BANG_CHIEU[t]}`);
          kieu = new Map((await l.query(`SELECT a.attname AS c, format_type(a.atttypid, NULL) AS k FROM pg_attribute a
                                          WHERE a.attrelid = 'dn4d_chieu'::regclass AND a.attnum > 0`)).rows.map((x) => [x.c, x.k]));
        } finally {
          await l.query("ROLLBACK");
        }
      } else {
        kieu = new Map((await cot("public", t)).map((x) => [x.column_name, x.data_type]));
      }
      kq.set(ct, r.columns[ct].map((x) => ({ column_name: x, data_type: kieu.get(x) ?? "không rõ" })));
    }
    return kq;
  } finally {
    await l.end();
  }
}

test("DN4-AC-8/ap-hai-lan", async () => {
  await ca(async () => { await c.query(CATCHUP); await c.query(CATCHUP); });
});

test("DN4-AC-8/chi-muoi-bang", async () => {
  await ca(async () => {
    assert.equal((await quanHe()).length, 0);
    await c.query(CATCHUP);
    const q = await quanHe();
    const bang = q.filter((r) => ["r", "v", "m", "p", "S", "f"].includes(r.relkind)).map((r) => r.relname);
    assert.deepEqual(bang, BANG, `tệp chỉ được tạo đúng mười bảng, có: ${bang.join(", ")}`);
    // Chỉ mục: khoá chính của mười bảng + ba chỉ mục đọc có tên (ba chỉ mục cần lời riêng — sổ d-20261205T145023Z-32).
    const { rows: pk } = await c.query(`SELECT i.relname FROM pg_index x JOIN pg_class i ON i.oid = x.indexrelid
                                         JOIN pg_namespace n ON n.oid = i.relnamespace WHERE n.nspname = $1 AND x.indisprimary`, [SCH]);
    assert.equal(pk.length, BANG.length, "mỗi bảng một khoá chính");
    const chiMuc = q.filter((r) => r.relkind === "i").map((r) => r.relname).filter((n) => !pk.some((p) => p.relname === n)).sort();
    assert.deepEqual(chiMuc, CHI_MUC);
    const khac = q.filter((r) => !["r", "i", "t"].includes(r.relkind));
    assert.deepEqual(khac, [], "tệp không được tạo quan hệ loại khác");
  });
});

test("DN4-AC-8/cot-khop-payload", async () => {
  const payload = await cotPayload();
  await ca(async () => {
    await c.query(CATCHUP);
    for (const ct of BANG) assert.deepEqual(soCot(payload.get(ct), await cot(SCH, ct)), [], `cột ${ct} lệch giữa payload máy thu và bảng cloud`);
  });
});

// Chiều đỏ: thêm một cột vào bảng máy thu (câu đọc của sync gửi nó) mà tệp DDL không có → ca nêu đúng tên cột. DB của lượt là cụm dùng
// một lần, ALTER được COMMIT rồi gỡ ở finally.
test("DN4-AC-8/cot-khop-payload-chieu-do", async () => {
  await c.query("ALTER TABLE public.units ADD COLUMN cot_moi_dn4 text");
  try {
    const payload = await cotPayload();
    await ca(async () => {
      await c.query(CATCHUP);
      assert.deepEqual(soCot(payload.get("units"), await cot(SCH, "units")), ["cot_moi_dn4: máy thu text · cloud thiếu"]);
    });
  } finally {
    await c.query("ALTER TABLE public.units DROP COLUMN IF EXISTS cot_moi_dn4");
  }
});

test("DN4-AC-8/khong-fk", async () => {
  await ca(async () => {
    await c.query(CATCHUP);
    const { rows } = await c.query(`SELECT conname FROM pg_constraint k JOIN pg_namespace n ON n.oid = k.connamespace
                                      WHERE n.nspname = $1 AND k.contype = 'f'`, [SCH]);
    assert.deepEqual(rows, [], "bảng cloud không được có khoá ngoại");
  });
});

// Quyền mặc định như Supabase: bảng mới trong lược đồ tự cấp SELECT cho anon, authenticated. Tệp thật → REVOKE gỡ được; đột biến bỏ
// dòng REVOKE → anon đọc được (phép đo phân biệt được tệp có và không có REVOKE).
async function anonDoc(sql) {
  const doc = {};
  await ca(async () => {
    await c.query(`ALTER DEFAULT PRIVILEGES IN SCHEMA ${SCH} GRANT SELECT ON TABLES TO anon, authenticated`);
    await c.query(sql);
    for (const t of BANG) for (const r of ["anon", "authenticated"]) {
      const { rows: [x] } = await c.query(`SELECT has_table_privilege($1, $2, 'SELECT') AS ok`, [r, `${SCH}.${t}`]);
      doc[`${r}:${t}`] = x.ok;
    }
  });
  return doc;
}
test("DN4-AC-8/revoke", async () => {
  const REVOKE = /^REVOKE ALL ON [^;]+ FROM anon, authenticated;$/m;
  assert.match(CATCHUP, REVOKE);
  const that = await anonDoc(CATCHUP);
  for (const [k, ok] of Object.entries(that)) assert.equal(ok, false, `tệp thật: ${k} đọc được`);
  const dotBien = await anonDoc(CATCHUP.replace(REVOKE, ""));
  assert.ok(Object.values(dotBien).every(Boolean), `đột biến bỏ REVOKE phải để anon, authenticated đọc được: ${JSON.stringify(dotBien)}`);
});

test("DN4-AC-8/quyen-sync-swap", async () => {
  // Bước tráo đi pooler bằng role sync_swap (HT47, 139): mười bảng mới phải được cấp đọc, chèn, xoá, không UPDATE. Cấp quyền role là
  // lời riêng, tách khỏi tệp DDL.
  assert.doesNotMatch(CATCHUP.replace(/^--.*$/gm, ""), /sync_swap/, "tệp DDL không được cấp quyền sync_swap");
  const m = GRANT.match(/GRANT SELECT, INSERT, DELETE ON ([^;]+) TO sync_swap;/);
  assert.ok(m, "tệp GRANT thiếu dòng cấp quyền sync_swap");
  assert.deepEqual(m[1].split(",").map((s) => s.trim()).sort(), BANG);
  assert.doesNotMatch(GRANT, /GRANT[^;]*UPDATE/, "bảng danh bạ không phải bảng giữ-chỗ — không cấp UPDATE");
  // Áp thật trong lược đồ tạm khi role có mặt: sync_swap đọc, chèn, xoá được, không UPDATE.
  await ca(async () => {
    if (!(await c.query(`SELECT 1 FROM pg_roles WHERE rolname = 'sync_swap'`)).rowCount) await c.query("CREATE ROLE sync_swap NOLOGIN");
    await c.query(CATCHUP);
    await c.query(GRANT);
    for (const t of BANG) {
      const { rows: [x] } = await c.query(`SELECT has_table_privilege('sync_swap', $1, 'SELECT') AND has_table_privilege('sync_swap', $1, 'INSERT')
        AND has_table_privilege('sync_swap', $1, 'DELETE') AS du, has_table_privilege('sync_swap', $1, 'UPDATE') AS sua`, [`${SCH}.${t}`]);
      assert.deepEqual(x, { du: true, sua: false }, `quyền sync_swap trên ${t}`);
    }
  });
});

test("DN4-AC-8/ap-md-nam-muc", () => {
  for (const muc of ["Lệnh áp", "Số chạy thử", "Sao lưu trước", "Cách lùi", "Lệnh kiểm sau"]) {
    assert.match(AP, new RegExp(`^## ${muc}$`, "m"), `ap.md thiếu mục «${muc}»`);
  }
});
