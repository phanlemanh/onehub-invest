/**
 * Test s10-bang-hang (0112-2 giai đoạn 2): docKetQua tách items/dừng/xong khỏi
 * JSONL (bỏ dòng HTML không parse được); khoá một-bộ-một-lúc chặn khi tươi;
 * MÃ THOÁT bộ thu trong ánh xạ lỗi MAT-PHIEN/CHAN-403.
 * EGO_CMD giả = node chạy một script con in JSONL rồi thoát với mã chỉ định.
 */
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { mkdtemp, writeFile, rm, writeFile as ghi } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const GOC = new URL("../collectors/s10-bang-hang.js", import.meta.url);

test("docKetQua: tách items JSONL, bỏ dòng HTML, nhận dừng và xong", async () => {
  const { docKetQua } = await import(GOC.href);
  const thu = await mkdtemp(join(tmpdir(), "s10-test-"));
  const f = join(thu, "kq.jsonl");
  await ghi(f, "<html>trang</html>\n" +
    JSON.stringify({ project_tree: 5 }) + "\n" +
    JSON.stringify({ source: "s10-bang-hang", sourceId: "p1-bt177", kind: "stock_table", fetchedAt: "2026-12-01T00:00:00Z", payload: { a: 1 } }) + "\n" +
    JSON.stringify({ id: 5, rows: 12 }) + "\n" +
    JSON.stringify({ dung: "http-403", id: 6 }) + "\n" +
    JSON.stringify({ xong: true, dem: 2 }) + "\n", "utf8");
  const { items, dung, xong } = docKetQua(f);
  assert.equal(items.length, 1);
  assert.equal(items[0].sourceId, "p1-bt177");
  assert.equal(dung, "http-403");
  assert.equal(xong, true);
  await rm(thu, { recursive: true, force: true });
});

test("khoá một-bộ-một-lúc: tươi chặn, thoát trả", async (t) => {
  const thu = await mkdtemp(join(tmpdir(), "s10-test2-"));
  process.env.S10_BANG_HANG_BASE = "https://base-fake";
  const gia = join(thu, "ego-gia.sh");
  await ghi(gia, '#!/bin/sh\nprintf \'%s\\n\' \'{"xong":true,"dem":0}\' > "$S10_OUT_JSONL"\nexit 0\n', { mode: 0o755 });
  process.env.S10_EGO_CMD = gia; // bộ thu giả: ghi dòng xong rồi thoát 0
  const { s10BangHang } = await import(GOC.href);
  const ctx: any = { city: { id: "vn", name: "VN", country: "vn", center: [0, 0] }, checkpoint: { get: () => undefined, set: () => {}, save: async () => {} }, rateLimit: { take: async () => {} }, log: () => {}, paths: { snapshotRoot: thu, stateDir: thu } };
  const r1 = await s10BangHang.collect(ctx);
  assert.equal(r1.items.length, 0, "bộ thu giả không ra item");
  // khoá đã trả sau collect → chạy lần hai được ngay
  const r2 = await s10BangHang.collect(ctx);
  assert.equal(r2.coverage.notes.length >= 1, true);
  await rm(thu, { recursive: true, force: true });
  delete process.env.S10_BANG_HANG_BASE;
  delete process.env.S10_EGO_CMD;
});

test("S10_BANG_HANG_BASE thiếu → ném rõ", async () => {
  const { s10BangHang } = await import(GOC.href);
  const luu = process.env.S10_BANG_HANG_BASE;
  delete process.env.S10_BANG_HANG_BASE;
  const ctx: any = { paths: { snapshotRoot: "/tmp", stateDir: "/tmp" } };
  await assert.rejects(() => s10BangHang.collect(ctx as never), /S10_BANG_HANG_BASE/);
  if (luu !== undefined) process.env.S10_BANG_HANG_BASE = luu;
});

test("khoá 60′ tuổi vẫn chặn (ngưỡng trần + 10′)", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s10-test3-"));
  process.env.S10_BANG_HANG_BASE = "https://base-fake";
  process.env.S10_EGO_CMD = "true";
  const { s10BangHang } = await import(GOC.href);
  const khoa = join(thu, "s10-bang-hang.khoa");
  await ghi(khoa, JSON.stringify({ script: "s10-bang-hang", startedAt: "2026-12-01T00:00:00Z" }), "utf8");
  const du = new Date(Date.now() - 60 * 60000);
  const { utimesSync } = await import("node:fs");
  utimesSync(khoa, du, du);
  const ctx: any = { city: { id: "vn", name: "VN", country: "vn", center: [0, 0] }, checkpoint: { get: () => undefined, set: () => {}, save: async () => {} }, rateLimit: { take: async () => {} }, log: () => {}, paths: { snapshotRoot: thu, stateDir: thu } };
  await assert.rejects(() => s10BangHang.collect(ctx), /một-bộ-một-lúc/);
  await rm(thu, { recursive: true, force: true });
  delete process.env.S10_BANG_HANG_BASE;
  delete process.env.S10_EGO_CMD;
});

// 0312-23/24: chạy SCRIPT CON THẬT (từ sinhScriptTrong) trong vm với taskSpace/page giả,
// page.fetch trả JSON bảng hàng; đọc qua docKetQua — nhận đủ item, dừng giữa chừng giữ
// phần đã thu và báo đúng mã. Đỏ trên mã main (script con cũ không ghi item JSONL).
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
const require2 = createRequire(import.meta.url);
const vm2 = require2("node:vm");

async function chayScriptCon(script: string, thu: string, kichBan403: boolean): Promise<number> {
  const vm = vm2;
  const goiDu = [];
  const page = {
    async goto() { return null; },
    async waitForLoadState() { return null; },
    async evaluate(fnOrSrc: any) {
      const src = typeof fnOrSrc === "function" ? fnOrSrc.toString() : String(fnOrSrc);
      // trang bảng hàng: liệt kê 3 dự án (đủ dùng, không cần 119)
      if (src.includes("querySelectorAll")) {
        return [{ id: "11", t: "A" }, { id: "22", t: "B" }, { id: "33", t: "C" }];
      }
      if (src.includes("Đăng xuất")) return true;
      return null;
    },
    async fetch(duong: string) {
      goiDu.push(duong);
      const goiThu = goiDu.length;
      if (kichBan403 && goiThu === 3) return { status: 403, body: "blocked" };
      return { status: 200, body: JSON.stringify({ html: '<div class="p_row"></div>'.repeat(goiThu) + '<td>123456789</td>', total_record: goiThu }) };
    },
  };
  const taskSpace = async () => ({ page: () => page, finish: async () => {} });
  const fsGia: any = await import("node:fs/promises");
  const ctxGia: any = {
    taskSpace, console, fsGia, setTimeout, clearTimeout,
    URLSearchParams, // script trong dựng body POST — global Node, vm không tự có
    process: { exit: (ma: number) => { throw Object.assign(new Error("EXIT:" + ma), { EXIT: ma }); } },
  };
  ctxGia.globalThis = ctxGia;
  const scriptChay = script
    .replace('await import("node:fs/promises")', "fsGia")
    .replaceAll('import("node:fs")', 'fsGia');
  const wrapper = "(async () => {\n" + scriptChay + "\n})()";
  const scriptObj = new vm.Script(wrapper, { filename: "script-con-s10.js" });
  const promise = scriptObj.runInContext(vm.createContext(ctxGia));
  try { return await promise; } catch (e: any) {
    if (e?.EXIT !== undefined) return e.EXIT as number;
    throw e;
  }
}

test("S10 script con thật: 3 dự án × 2 khối → docKetQua nhận đủ 6 item stock_table", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s10-script-"));
  process.env.S10_BANG_HANG_BASE = "https://base-fake";
  process.env.S10_OUT_JSONL = join(thu, "kq.jsonl");
  const { sinhScriptTrong, docKetQua } = await import(GOC.href);
  const script = sinhScriptTrong("https://base-fake", null, process.env.S10_OUT_JSONL);
  const ma = await chayScriptCon(script, thu, false);
  assert.equal(ma, 0, "lượt lành thoát 0");
  const { items } = docKetQua(process.env.S10_OUT_JSONL);
  console.log("DEBUG jsonl:", readFileSync(process.env.S10_OUT_JSONL, "utf8").split("\n").filter(Boolean).map((l) => l.slice(0, 80)).join(" || "));
  assert.equal(items.length, 6, "3 dự án × 2 khối = 6 item stock_table");
  assert.equal(items[0].kind, "stock_table");
  assert.equal((items[0].payload as any).html?.length > 0, true, "payload nguyên văn");
  await rm(thu, { recursive: true, force: true });
  delete process.env.S10_BANG_HANG_BASE;
  delete process.env.S10_OUT_JSONL;
});

test("S10 script con thật: 403 giữa chừng → giữ 2 item đã thu, notes báo đúng mã dừng", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s10-script2-"));
  process.env.S10_BANG_HANG_BASE = "https://base-fake";
  process.env.S10_OUT_JSONL = join(thu, "kq.jsonl");
  const { sinhScriptTrong, docKetQua } = await import(GOC.href);
  const script = sinhScriptTrong("https://base-fake", null, process.env.S10_OUT_JSONL);
  const ma = await chayScriptCon(script, thu, true);
  console.log("DEBUG 403 jsonl:", readFileSync(process.env.S10_OUT_JSONL!, "utf8").split("\n").filter(Boolean).map((l) => l.slice(0, 110)).join(" || "));
  assert.equal(ma, 5, "bộ chạy trong thoát 5 khi 403");
  const { items, dung } = docKetQua(process.env.S10_OUT_JSONL);
  assert.equal(items.length, 2, "giữ 2 item đã thu trước 403");
  assert.equal(dung, "http-403", "báo đúng mã dừng http-403");
  await rm(thu, { recursive: true, force: true });
  delete process.env.S10_BANG_HANG_BASE;
  delete process.env.S10_OUT_JSONL;
});
