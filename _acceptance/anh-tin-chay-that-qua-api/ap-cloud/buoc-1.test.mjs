// PB40 bước 1 — thước thuần cho câu áp và bộ so «kiểm sau». Không DB, không mạng.
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { CAU_LUI, cauAp, chay, KY_VONG, soSau, triggerLa } from "./buoc-1.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const DDL = "docs/ops/cloud-schema-catchup-2026-12-02-media-public.sql";
const QUYEN = "docs/ops/cloud-grant-2026-12-02-media-public-sync-swap.sql";

test("PB40-AC-1 câu áp = BEGIN + hai tệp đã ký nguyên văn + COMMIT", () => {
  const c = cauAp();
  assert.ok(c.startsWith("BEGIN;\nSET LOCAL lock_timeout = '5s';\n"), "PB40 câu áp phải mở giao dịch");
  assert.ok(c.endsWith("COMMIT;\n"), "PB40 câu áp phải đóng bằng COMMIT");
  const iDdl = c.indexOf(readFileSync(join(ROOT, DDL), "utf8"));
  const iQuyen = c.indexOf(readFileSync(join(ROOT, QUYEN), "utf8"));
  assert.ok(iDdl > 0 && iQuyen > iDdl, "PB40 tệp DDL rồi tệp quyền, nguyên văn, cùng một giao dịch");
  assert.ok(cauAp({ ketThuc: "ROLLBACK" }).endsWith("ROLLBACK;\n"));
  assert.match(CAU_LUI, /DROP TABLE IF EXISTS media_public;/);
});

test("PB40-AC-1 tệp đã ký lệch một byte thì câu áp từ chối (cặp hai chiều trên cùng bản chép)", () => {
  const goc = mkdtempSync(join(tmpdir(), "pb40-"));
  try {
    for (const p of [DDL, QUYEN]) cpSync(join(ROOT, p), join(goc, p), { recursive: true });
    assert.doesNotThrow(() => cauAp({ goc }), "đối chứng dương: bản chép nguyên vẹn phải qua");
    const t = readFileSync(join(goc, DDL), "utf8");
    writeFileSync(join(goc, DDL), t.replace("REVOKE ALL ON media_public FROM anon, authenticated;", "-- bỏ REVOKE"));
    assert.throws(() => cauAp({ goc }), /cloud-schema-catchup-2026-12-02-media-public\.sql lệch bản đã ký/);
  } finally {
    rmSync(goc, { recursive: true, force: true });
  }
});

const lanh = () => ({
  bang: "media_public",
  cot: [...KY_VONG.cot],
  rang_buoc: [...KY_VONG.rang_buoc],
  rls: false,
  quyen: { ...KY_VONG.quyen },
  so_dong: 0,
});

test("PB40-AC-1 kiểm sau: ảnh chụp lành → 0 lệch; mỗi lần phá một chỗ → lệch gọi tên chỗ đó", () => {
  assert.deepEqual(soSau(lanh()), []);
  const ca = [
    [(r) => { r.bang = null; }, /bảng: null/],
    [(r) => { r.cot.pop(); }, /^cột:/],
    [(r) => { r.rang_buoc = r.rang_buoc.filter((x) => x !== "media_public_ma_nguon"); }, /^ràng buộc:/],
    [(r) => { r.quyen.anon = "SELECT"; }, /anon có quyền SELECT/],
    [(r) => { r.quyen.authenticated = "INSERT"; }, /authenticated có quyền INSERT/],
    [(r) => { r.quyen.sync_swap = "INSERT,SELECT"; }, /sync_swap: INSERT,SELECT ≠ DELETE,INSERT,SELECT/],
    [(r) => { delete r.quyen.sync_swap; }, /sync_swap: không ≠/],
    [(r) => { r.so_dong = 3; }, /số dòng 3 ≠ 0/],
  ];
  assert.equal(ca.length, 8, "ma trận viết trước: 8 chỗ phá");
  for (const [pha, ghim] of ca) {
    const r = lanh();
    pha(r);
    const lech = soSau(r);
    assert.equal(lech.length, 1, `PB40 kiểm sau phải lệch đúng một chỗ: ${JSON.stringify(lech)}`);
    assert.match(lech[0], ghim);
  }
  assert.deepEqual(soSau({ ...lanh(), so_dong: 42 }, { soDong: null }), [], "bỏ qua số dòng sau bước 4");
});

// Sáu event trigger đo trên cloud 16/12 (pg_event_trigger, chỉ đọc) — bản ghi tay đúng khuôn trường trigger_ddl của CAU_DOC.
const TRIGGER_CLOUD = [
  { ten: "issue_graphql_placeholder", su_kien: "sql_drop", tags: ["DROP EXTENSION"], ham: "set_graphql_placeholder" },
  { ten: "issue_pg_cron_access", su_kien: "ddl_command_end", tags: ["CREATE EXTENSION"], ham: "grant_pg_cron_access" },
  { ten: "issue_pg_graphql_access", su_kien: "ddl_command_end", tags: ["CREATE EXTENSION"], ham: "grant_pg_graphql_access" },
  { ten: "issue_pg_net_access", su_kien: "ddl_command_end", tags: ["CREATE EXTENSION"], ham: "grant_pg_net_access" },
  { ten: "pgrst_ddl_watch", su_kien: "ddl_command_end", tags: null, ham: "pgrst_ddl_watch" },
  { ten: "pgrst_drop_watch", su_kien: "sql_drop", tags: null, ham: "pgrst_drop_watch" },
];

test("PB40-AC-1 event trigger: sáu cái trên cloud không lạ; thêm một trigger ddl_command_end không thẻ thì gọi tên nó", () => {
  assert.deepEqual(triggerLa(TRIGGER_CLOUD), []);
  const la = { ten: "bat_rls_tu_dong", su_kien: "ddl_command_end", tags: null, ham: "public.bat_rls" };
  assert.deepEqual(triggerLa([...TRIGGER_CLOUD, la]), ["bat_rls_tu_dong (ddl_command_end, public.bat_rls)"]);
  const thePha = { ...TRIGGER_CLOUD[1], tags: ["CREATE EXTENSION", "CREATE TABLE"] };
  assert.equal(triggerLa([thePha]).length, 1, "thẻ có CREATE TABLE thì lạ");
});

// Đường `ap` với lời gọi Management API giả: đếm lời gọi, ghi lại thứ tự ảnh chụp ↔ câu áp.
function gia({ bang = null, trigger = TRIGGER_CLOUD } = {}) {
  const vet = [];
  const gui = async (sql) => {
    if (sql.startsWith("BEGIN READ ONLY;")) {
      vet.push("doc");
      return [{ r: { ...lanh(), bang, trigger_ddl: trigger, ten_trung: [] } }];
    }
    vet.push(sql === cauAp() ? "ap" : sql === CAU_LUI ? "lui" : "khac");
    return [];
  };
  const ghiAnh = () => { vet.push("anh"); return "/gia/anh.json"; };
  const loi = [];
  return { vet, loi, dep: { gui, ghiAnh, log: () => {}, loi: (m) => loi.push(m) } };
}

test("PB40-AC-2 ap: thiếu cờ lời → thoát 2, 0 lời gọi; bảng đã có → dừng, không gửi câu áp; đủ điều kiện → ảnh chụp trước rồi đúng một câu áp", async () => {
  const a = gia();
  assert.equal(await chay(["ap"], a.dep), 2);
  assert.deepEqual(a.vet, [], "thiếu cờ: không lời gọi nào");
  assert.match(a.loi[0], /cần --da-co-loi-manh/);

  const b = gia({ bang: "media_public" });
  assert.equal(await chay(["ap", "--da-co-loi-manh"], b.dep), 1);
  assert.deepEqual(b.vet, ["doc", "anh"], "bảng đã có: chỉ đọc + ảnh chụp, không câu áp");
  assert.match(b.loi[0], /đã có media_public/);

  const c = gia({ trigger: [...TRIGGER_CLOUD, { ten: "la", su_kien: "ddl_command_end", tags: null, ham: "x" }] });
  assert.equal(await chay(["ap", "--da-co-loi-manh"], c.dep), 1);
  assert.ok(!c.vet.includes("ap"), "trigger lạ: không câu áp");
  assert.match(c.loi[0], /trigger lạ trên cloud: la/);

  const d = gia();
  assert.equal(await chay(["ap", "--da-co-loi-manh"], d.dep), 0, "đối chứng dương");
  assert.deepEqual(d.vet, ["doc", "anh", "ap"], "ảnh chụp ghi TRƯỚC câu áp, đúng một câu áp");

  const e = gia({ bang: "media_public" });
  assert.equal(await chay(["lui"], e.dep), 2);
  assert.equal(await chay(["lui", "--da-co-loi-manh"], e.dep), 0);
  assert.deepEqual(e.vet, ["doc", "anh", "lui"]);
});
