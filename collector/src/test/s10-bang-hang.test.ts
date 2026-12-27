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

// 0312-23 MỞ LẠI: collect() THẬT với EGO giả thoát 4/5/6/mã lạ — phần đã thu phải đính
// trên lỗi (err.items) và scheduler ghi vào snapshot; đỏ trên f8cbea54f (ném không đính
// items, mã lạ trả như lượt lành, snapshot giuTam 0 items).
process.env.CONDUCT_WINDOW = "off"; // test scheduler chạy tay ngoài cửa sổ giờ hoạt động
// BẪY: scheduler đọc WINDOW lúc load module — import scheduler ĐỘNG bên trong test sau khi env đặt.

const EGO_THOAT = (ma: number) => `#!/bin/sh
cat >> "$S10_OUT_JSONL" <<'J'
{"source":"s10-bang-hang","sourceId":"p1-bt177","kind":"stock_table","fetchedAt":"2026-12-03T00:00:00Z","payload":{"a":1}}
{"source":"s10-bang-hang","sourceId":"p1-bt178","kind":"stock_table","fetchedAt":"2026-12-03T00:00:01Z","payload":{"a":2}}
J
exit ${ma}
`;

for (const [ma, moTa] of [[4, "MAT-PHIEN"], [5, "CHAN-403"], [6, "CAPTCHA"], [7, "LOI (mã lạ)"]] as const) {
  test(`collect() thật: ego giả thoát ${ma} → ném ${moTa} kèm phần đã thu`, async () => {
    const thu = await mkdtemp(join(tmpdir(), "s10-collect-"));
    process.env.S10_BANG_HANG_BASE = "https://base-fake";
    const gia = join(thu, "ego-gia.sh");
    await writeFile(gia, EGO_THOAT(ma), { mode: 0o755 });
    process.env.S10_EGO_CMD = gia;
    const { s10BangHang } = await import(GOC.href);
    const ctx: any = { city: { id: "vn", name: "VN", country: "vn", center: [0, 0] }, checkpoint: { get: () => undefined, set: () => {}, save: async () => {} }, rateLimit: { take: async () => {} }, log: () => {}, paths: { snapshotRoot: thu, stateDir: thu } };
    await assert.rejects(() => s10BangHang.collect(ctx), (e: any) => {
      if (ma === 4 && e?.MAT_PHIEN !== true) return false;
      if (ma === 5 && !/^CHAN-403/.test(String(e?.message))) return false;
      if (ma === 6 && !/^CAPTCHA/.test(String(e?.message))) return false;
      if (ma === 7 && !/^LOI/.test(String(e?.message))) return false;
      return Array.isArray(e?.items) && e.items.length === 2 && e?.coverage && typeof e.coverage === "object";
    }, `thoát ${ma} phải ném ${moTa} kèm 2 item đã thu trên lỗi`);
    await rm(thu, { recursive: true, force: true });
    delete process.env.S10_BANG_HANG_BASE;
    delete process.env.S10_EGO_CMD;
  });
}

test("scheduler giữ phần đã thu khi ego giả thoát 5 — snapshot có 2 item, không giuTam", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s10-sched-"));
  process.env.S10_BANG_HANG_BASE = "https://base-fake";
  const gia = join(thu, "ego-gia.sh");
  await writeFile(gia, EGO_THOAT(5), { mode: 0o755 });
  process.env.S10_EGO_CMD = gia;
  const { s10BangHang } = await import(GOC.href);
  const { runCollector: chayThuc } = await import("../core/scheduler.js"); // import động sau khi env đã đặt
  await assert.rejects(
    () => chayThuc({ city: { id: "vn", name: "VN", country: "vn", center: [0, 0] }, collector: s10BangHang, snapshotRoot: thu, stateDir: thu }),
    /CHAN-403/,
    "scheduler phải ném lại CHAN-403 cho cli ánh xạ 45",
  );
  // snapshot đã finalize (không .partial ẩn), manifest error, và CÓ 2 item đã thu
  const ds = readdirSync(join(thu, "vn")).filter((d) => !d.startsWith("."));
  assert.equal(ds.length, 1, "một thư mục snapshot đã finalize");
  const manifest = JSON.parse(readFileSync(join(thu, "vn", ds[0], "manifest.json"), "utf8"));
  assert.ok(manifest.error, "manifest phải khai error (lượt hỏng khai trong tệp kê)");
  const tepItems = readdirSync(join(thu, "vn", ds[0])).filter((f) => /^items-\d+\.json\.gz$/.test(f));
  assert.equal(tepItems.length, 1, "có tệp items");
  const n = JSON.parse((await import("node:zlib")).gunzipSync(readFileSync(join(thu, "vn", ds[0], tepItems[0]))).toString()).length;
  assert.equal(n, 2, "2 item đã thu nằm trong snapshot");
  await rm(thu, { recursive: true, force: true });
  delete process.env.S10_BANG_HANG_BASE;
  delete process.env.S10_EGO_CMD;
});

// 0312-23 LẦN 3 điểm (4): S10 nhánh thoát 0 phải dùng soDuAnHong cho coverage.failed —
// một dự án hỏng (bỏ qua, không dừng lượt) không được làm lượt giống lượt lành.
test("s10 một dự án hỏng (fetch ném cả 2 khối) — lượt thoát 0 nhưng failed = 1", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s10-hong-"));
  const outJsonl = join(thu, "kq.jsonl");
  const { sinhScriptTrong, docKetQua } = await import(GOC.href);
  const script = sinhScriptTrong("https://base-fake", null, outJsonl);
  const demSoGui = { n: 0 };
  const page = {
    async goto() { return null; },
    async waitForLoadState() { return null; },
    async evaluate(fnOrSrc: any) {
      const src = typeof fnOrSrc === "function" ? fnOrSrc.toString() : String(fnOrSrc);
      if (src.includes("querySelectorAll")) {
        return [{ id: "11", t: "A" }, { id: "22", t: "B (hỏng)" }];
      }
      if (src.includes("Đăng xuất")) return true;
      return null;
    },
    async fetch(duong: string) {
      void duong;
      demSoGui.n++;
      // dự án 11 (lời 1,2) 200; dự án 22 (lời 3,4) NÉM — catch nuốt thành failed của dự án
      if (demSoGui.n >= 3) throw new Error("quá giờ/mất mạng (mô phỏng)");
      return { status: 200, body: JSON.stringify({ html: '<div class="p_row"></div>', total_record: 1 }) };
    },
  };
  const taskSpace = async () => ({ page: () => page, finish: async () => {} });
  const fsGia: any = await import("node:fs/promises");
  const vm = require2("node:vm");
  const ctxGia: any = {
    taskSpace, console, fsGia, setTimeout, clearTimeout, URLSearchParams,
    process: { exit: (ma: number) => { throw Object.assign(new Error("EXIT:" + ma), { EXIT: ma }); } },
  };
  ctxGia.globalThis = ctxGia;
  const scriptChay = script.replace('await import("node:fs/promises")', "fsGia").replaceAll('import("node:fs")', 'fsGia');
  const obj = new vm.Script("(async () => {\n" + scriptChay + "\n})()", { filename: "s10-hong.js" });
  const ma = await (async () => { try { return await obj.runInContext(vm.createContext(ctxGia)); } catch (e: any) { if (e?.EXIT !== undefined) return e.EXIT; throw e; } })();
  assert.equal(ma, 0, "lượt thoát 0 (dự án hỏng không dừng lượt)");
  const { items, soDuAnHong } = docKetQua(outJsonl);
  assert.equal(items.length, 2, "dự án 11 đủ 2 item");
  assert.equal(soDuAnHong, 1, "soDuAnHong = 1 (dự án 22 hỏng)");
  // collect thật với EGO giả in đúng JSONL đó → coverage.failed phải là soDuAnHong
  process.env.S10_BANG_HANG_BASE = "https://base-fake";
  const gia = join(thu, "ego-gia.sh");
  await writeFile(gia, `#!/bin/sh\ncp "$1" /dev/null 2>/dev/null || true\nawk '{print}' /dev/null\nexit 0\n`, { mode: 0o755 });
  process.env.S10_EGO_CMD = gia;
  const { s10BangHang } = await import(GOC.href);
  // ego giả đơn giản: thoát 0 với JSONL đã chép sẵn từ outJsonl (ghi trước bằng env)
  await writeFile(gia, `#!/bin/sh\ncat "${outJsonl}" > "$S10_OUT_JSONL"\nexit 0\n`, { mode: 0o755 });
  const ctx: any = { city: { id: "vn", name: "VN", country: "vn", center: [0, 0] }, checkpoint: { get: () => undefined, set: () => {}, save: async () => {} }, rateLimit: { take: async () => {} }, log: () => {}, paths: { snapshotRoot: thu, stateDir: thu } };
  try {
    const { coverage } = await s10BangHang.collect(ctx);
    assert.equal(coverage.failed, 1, "coverage.failed = soDuAnHong (1 dự án hỏng) trên nhánh thoát 0");
  } finally {
    delete process.env.S10_BANG_HANG_BASE;
    delete process.env.S10_EGO_CMD;
    await rm(thu, { recursive: true, force: true });
  }
});

// claudedp-0312-38 hai điểm nhỏ: (a) dự án hỏng bt 177 rồi bt 178 gặp chặn — thoát
// trước dòng tổng kết → dự án không vào failed; (b) rows trong dòng tổng kết luôn 0.
test("s10 chặn tại bt sau: dự án dở vẫn có dòng tổng kết trước dung; rows tổng = tổng bt thành công", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s10-chan-sau-"));
  const outJsonl = join(thu, "kq.jsonl");
  const { sinhScriptTrong, docKetQua } = await import(GOC.href);
  const script = sinhScriptTrong("https://base-fake", null, outJsonl);
  const demSoGui = { n: 0 };
  const page = {
    async goto() { return null; },
    async waitForLoadState() { return null; },
    async evaluate(fnOrSrc: any) {
      const src = typeof fnOrSrc === "function" ? fnOrSrc.toString() : String(fnOrSrc);
      if (src.includes("querySelectorAll")) {
        return [{ id: "11", t: "A" }, { id: "22", t: "B" }, { id: "33", t: "C" }];
      }
      if (src.includes("Đăng xuất")) return true;
      return null;
    },
    async fetch(duong: string) {
      void duong;
      demSoGui.n++;
      // dự án 11: 2 lời 200 (mỗi html 2 p_row) → rows tổng 4
      // dự án 22: bt 177 ném (hỏng), bt 178 → 403 (chặn tại bt sau)
      if (demSoGui.n === 3) throw new Error("mạng lỗi bt 177");
      if (demSoGui.n === 4) return { status: 403, body: "blocked" };
      return { status: 200, body: JSON.stringify({ html: '<div class="p_row"></div>'.repeat(2), total_record: 2 }) };
    },
  };
  const taskSpace = async () => ({ page: () => page, finish: async () => {} });
  const fsGia: any = await import("node:fs/promises");
  const vm = require2("node:vm");
  const ctxGia: any = {
    taskSpace, console, fsGia, setTimeout, clearTimeout, URLSearchParams,
    process: { exit: (ma: number) => { throw Object.assign(new Error("EXIT:" + ma), { EXIT: ma }); } },
  };
  ctxGia.globalThis = ctxGia;
  const scriptChay = script.replace('await import("node:fs/promises")', "fsGia").replaceAll('import("node:fs")', 'fsGia');
  const obj = new vm.Script("(async () => {\n" + scriptChay + "\n})()", { filename: "s10-chan-sau.js" });
  const ma = await (async () => { try { return await obj.runInContext(vm.createContext(ctxGia)); } catch (e: any) { if (e?.EXIT !== undefined) return e.EXIT; throw e; } })();
  assert.equal(ma, 5, "403 tại bt sau → thoát 5");
  const raw = readFileSync(outJsonl, "utf8");
  const dongDung = raw.split("\n").findIndex((l) => l.includes('"http-403"'));
  const dongTongKet22 = raw.split("\n").find((l) => l.includes('"id":"22"') && l.includes('"failed"'));
  assert.ok(dongTongKet22, "dự án 22 phải có dòng tổng kết TRƯỚC dòng dung");
  assert.ok(dongDung > raw.split("\n").indexOf(dongTongKet22), "tổng kết đứng trước dung");
  const kq = docKetQua(outJsonl);
  assert.equal(kq.soDuAnHong, 1, "dự án 22 dở vào soDuAnHong (failed=1)");
  assert.equal(kq.dung, "http-403");
  const dongTongKet11 = JSON.parse(raw.split("\n").find((l) => l.includes('"id":"11"') && l.includes('"failed"'))!);
  assert.equal(dongTongKet11.rows, 4, "rows tổng kết = tổng số hàng các bt thành công (2+2)");
  await rm(thu, { recursive: true, force: true });
});

// — ZC39 (claudedp-2612-36, hồ sơ s10-bao-xong-khi-thu-do): thoát 0 mà chưa đi hết
// danh sách là dừng giữa chừng — collect() THẬT với ego giả; JSONL do script con THẬT
// (sinhScriptTrong) chạy trong vm trang giả sinh ra; nhịp nghỉ 8–15 s thay bằng hẹn giờ
// giả ở môi trường chạy giả (không sửa script). Ca ngắt giữa vòng thoát 0 mà KHÔNG có
// dòng báo xong: hẹn giờ giả ném EXIT:0 tại nhịp thứ N — đúng cách chạy dở thật.

const EGO_SCRIPT_CON_GIA = `#!/usr/bin/env node
// ego giả ZC39: đọc script con từ stdin, chạy trong vm trang giả, thoát mã như trình duyệt.
const SO_DU_AN = Number(process.env.EG_SO_DU_AN ?? "120");
const NGAT_NHIP = Number(process.env.EG_NGAT_NHIP ?? "0"); // >0: EXIT:0 tại nhịp hẹn giờ thứ N
const HONG_DAU = Number(process.env.EG_HONG_DAU ?? "0");   // N dự án đầu hỏng (body không phải JSON)
let script = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (c) => (script += c));
process.stdin.on("end", async () => {
  let soLgoi = 0;
  let demNhip = 0;
  const page = {
    async goto() {},
    async waitForLoadState() {},
    async evaluate(fnOrSrc) {
      const src = typeof fnOrSrc === "function" ? fnOrSrc.toString() : String(fnOrSrc);
      if (src.includes("querySelectorAll")) return Array.from({ length: SO_DU_AN }, (_, i) => ({ id: String(100 + i), t: "D" + i }));
      if (src.includes("Đăng xuất")) return true;
      return null;
    },
    async fetch() {
      soLgoi++;
      if (soLgoi <= HONG_DAU * 2) return { status: 200, body: "khong-phai-json" };
      return { status: 200, body: JSON.stringify({ html: '<div class="p_row"></div>', total_record: 1 }) };
    },
  };
  const taskSpace = async () => ({ page: () => page, finish: async () => {} });
  const fsGia = await import("node:fs/promises");
  const vm = (await import("node:module")).createRequire(import.meta.url)("node:vm");
  const ctxGia = {
    taskSpace, console, fsGia, URLSearchParams, clearTimeout,
    setTimeout: (cb, ms, ...a) => {
      demNhip++;
      if (NGAT_NHIP > 0 && demNhip >= NGAT_NHIP) throw Object.assign(new Error("EXIT:0"), { EXIT: 0 });
      return setTimeout(cb, 0, ...a);
    },
    process: { exit: (ma) => { throw Object.assign(new Error("EXIT:" + ma), { EXIT: ma }); } },
  };
  ctxGia.globalThis = ctxGia;
  const scriptChay = script.replace('await import("node:fs/promises")', "fsGia").replaceAll('import("node:fs")', 'fsGia');
  // ZC39 MỞ LẠI (soát lần 1): chạy HẾT script thật rồi chỉ sửa số dem ở dòng báo
  // xong cuối tệp theo EG_SUA_DEM — mọi dòng kết quả khác vẫn do script thật sinh.
  // Script con luôn kết thúc process.exit(0) → ctxGia giả ném EXIT:0 → phải sửa ở
  // NHÁNH EXIT 0 của catch, không phải sau runInContext.
  const suaDemCuoi = async () => {
    if (process.env.EG_SUA_DEM === undefined) return;
    const fs2 = await import("node:fs/promises");
    const cacDong = (await fs2.readFile(process.env.S10_OUT_JSONL, "utf8")).split("\\n");
    const viCuoi = cacDong.map((d, i) => [d, i]).filter(([d]) => d.includes('"xong"')).pop();
    if (viCuoi) {
      const so = Number(process.env.EG_SUA_DEM);
      cacDong[viCuoi[1]] = JSON.stringify({ xong: true, dem: Number.isNaN(so) ? process.env.EG_SUA_DEM : so });
      await fs2.writeFile(process.env.S10_OUT_JSONL, cacDong.join("\\n"));
    }
  };
  try {
    await new vm.Script("(async () => {\\n" + scriptChay + "\\n})()", { filename: "s10-script-con.js" }).runInContext(vm.createContext(ctxGia));
    process.exit(0);
  } catch (e) {
    if (e && e.EXIT !== undefined) {
      if (e.EXIT === 0) await suaDemCuoi();
      process.exit(e.EXIT);
    }
    console.error(String(e && e.stack || e)); process.exit(1);
  }
});
`;

async function collectZc39(thu: string, ego: string, envThem: Record<string, string> = {}) {
  for (const [k, v] of Object.entries(envThem)) process.env[k] = v; // ego đọc env lúc spawn — đặt trước collect
  process.env.S10_BANG_HANG_BASE = "https://base-fake";
  const gia = join(thu, "ego-gia-zc39");
  await ghi(gia, ego, { mode: 0o755 });
  process.env.S10_EGO_CMD = gia;
  const { s10BangHang } = await import(GOC.href);
  const ctx: any = { city: { id: "vn", name: "VN", country: "vn", center: [0, 0] }, checkpoint: { get: () => undefined, set: () => {}, save: async () => {} }, rateLimit: { take: async () => {} }, log: () => {}, paths: { snapshotRoot: thu, stateDir: thu } };
  return { s10BangHang, ctx };
}

function donZc39(envThem: Record<string, string>) {
  delete process.env.S10_BANG_HANG_BASE;
  delete process.env.S10_EGO_CMD;
  for (const k of Object.keys(envThem)) delete process.env[k];
}

test("ZC39 AC-1: script thật bị ngắt giữa vòng, thoát 0, không dòng báo xong → ném «dừng giữa chừng» kèm số bảng đã thu > 0", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s10-zc39-ngat-"));
  const envThem = { EG_SO_DU_AN: "120", EG_NGAT_NHIP: "3" };
  const { s10BangHang, ctx } = await collectZc39(thu, EGO_SCRIPT_CON_GIA, envThem);
  try {
    await assert.rejects(() => s10BangHang.collect(ctx), (e: any) => {
      const tin = String(e?.message ?? "");
      if (!tin.startsWith("DO-DANG: dừng giữa chừng")) return false;
      const m = /số bảng đã thu (\d+)/.exec(tin);
      return m !== null && Number(m[1]) > 0 && Array.isArray(e?.items) && e.items.length === Number(m![1]);
    }, "phải ném DO-DANG kèm số bảng đã thu > 0");
  } finally { donZc39(envThem); await rm(thu, { recursive: true, force: true }); }
});

test("ZC39 AC-1: báo xong 1 trên 120 → ném DO-DANG duyệt 1/120, đủ 240 bảng script thật ghi", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s10-zc39-1tren120-"));
  const envThem = { EG_SO_DU_AN: "120", EG_SUA_DEM: "1" };
  const { s10BangHang, ctx } = await collectZc39(thu, EGO_SCRIPT_CON_GIA, envThem);
  try {
    await assert.rejects(() => s10BangHang.collect(ctx), (e: any) =>
      /^DO-DANG: dừng giữa chừng/.test(String(e?.message)) && /duyệt 1\/120/.test(String(e?.message)) && Array.isArray(e?.items) && e.items.length === 240,
    );
  } finally { donZc39(envThem); await rm(thu, { recursive: true, force: true }); }
});

test("ZC39 AC-1: báo xong 119 trên 120 → ném DO-DANG duyệt 119/120, đủ 240 bảng", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s10-zc39-119tren120-"));
  const envThem = { EG_SO_DU_AN: "120", EG_SUA_DEM: "119" };
  const { s10BangHang, ctx } = await collectZc39(thu, EGO_SCRIPT_CON_GIA, envThem);
  try {
    await assert.rejects(() => s10BangHang.collect(ctx), (e: any) =>
      /^DO-DANG: dừng giữa chừng/.test(String(e?.message)) && /duyệt 119\/120/.test(String(e?.message)) && Array.isArray(e?.items) && e.items.length === 240,
    );
  } finally { donZc39(envThem); await rm(thu, { recursive: true, force: true }); }
});

test("ZC39 AC-1: số đã duyệt không phải số (dem chữ) → không được lọt, ném DO-DANG", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s10-zc39-dem-chu-"));
  const envThem = { EG_SO_DU_AN: "120", EG_SUA_DEM: "nhiều" };
  const { s10BangHang, ctx } = await collectZc39(thu, EGO_SCRIPT_CON_GIA, envThem);
  try {
    await assert.rejects(() => s10BangHang.collect(ctx), (e: any) =>
      /^DO-DANG: dừng giữa chừng/.test(String(e?.message)) && /duyệt /.test(String(e?.message)),
    );
  } finally { donZc39(envThem); await rm(thu, { recursive: true, force: true }); }
});

test("ZC39 AC-2: báo xong 120 trên 120 (script thật chạy hết) → không ném, 240 bảng", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s10-zc39-du120-"));
  const envThem = { EG_SO_DU_AN: "120" };
  const { s10BangHang, ctx } = await collectZc39(thu, EGO_SCRIPT_CON_GIA, envThem);
  try {
    const r = await s10BangHang.collect(ctx);
    assert.equal(r.items.length, 240, "120 dự án × 2 khối");
    assert.equal(r.coverage.failed, 0);
  } finally { donZc39(envThem); await rm(thu, { recursive: true, force: true }); }
});

test("ZC39 AC-2: 120 trên 120, 4 dự án hỏng → không ném, coverage failed = 4", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s10-zc39-4hong-"));
  const envThem = { EG_SO_DU_AN: "120", EG_HONG_DAU: "4" };
  const { s10BangHang, ctx } = await collectZc39(thu, EGO_SCRIPT_CON_GIA, envThem);
  try {
    const r = await s10BangHang.collect(ctx);
    assert.equal(r.items.length, 232, "4 dự án hỏng mất 8 bảng");
    assert.equal(r.coverage.failed, 4, "4 dự án hỏng vào coverage.failed");
  } finally { donZc39(envThem); await rm(thu, { recursive: true, force: true }); }
});

test("ZC39 AC-2: trần 5 dự án, duyệt đủ 5 → không ném (lượt đúng trần không tính dở)", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s10-zc39-tran5-"));
  const envThem = { EG_SO_DU_AN: "120", S10_GIOI_HAN: "5" };
  const { s10BangHang, ctx } = await collectZc39(thu, EGO_SCRIPT_CON_GIA, envThem);
  try {
    const r = await s10BangHang.collect(ctx);
    assert.equal(r.items.length, 10, "5 dự án × 2 khối (danh sách đã cắt trần)");
    assert.equal(r.coverage.failed, 0);
  } finally { donZc39(envThem); await rm(thu, { recursive: true, force: true }); }
});

test("ZC39 AC-2: thoát 0 không có tệp kết quả → vẫn ném (mã khác 0 như trước vòng, lý do đọc tệp)", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s10-zc39-khong-tep-"));
  process.env.S10_BANG_HANG_BASE = "https://base-fake";
  process.env.S10_EGO_CMD = "true";
  const { s10BangHang } = await import(GOC.href);
  const ctx: any = { city: { id: "vn", name: "VN", country: "vn", center: [0, 0] }, checkpoint: { get: () => undefined, set: () => {}, save: async () => {} }, rateLimit: { take: async () => {} }, log: () => {}, paths: { snapshotRoot: thu, stateDir: thu } };
  try {
    await assert.rejects(() => s10BangHang.collect(ctx), (e: any) => {
      const tin = String(e?.message ?? "");
      return !tin.startsWith("DO-DANG") && tin.length > 0; // ném lỗi đọc tệp như cũ, không phải DO-DANG
    });
  } finally { donZc39({}); await rm(thu, { recursive: true, force: true }); }
});

// ZC39 (phán zk-2612-11, bảng sáu dòng 27/12): dòng một — project_tree 0 (trang
// không liệt kê dự án nào) là ô NGOÀI PHẠM VI (ZC37 từ chối bản rỗng trước nạp)
// → không ném kể cả không có dòng báo xong.
test("ZC39 AC-1 bảng dòng 1: project_tree 0, không dòng báo xong → không ném (ô ngoài phạm vi)", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s10-zc39-pt0-"));
  const ego = `#!/bin/sh\nprintf '%s\\n' '{"project_tree":0}' >> "$S10_OUT_JSONL"\nexit 0\n`;
  const { s10BangHang, ctx } = await collectZc39(thu, ego);
  try {
    const r = await s10BangHang.collect(ctx);
    assert.equal(r.items.length, 0);
    assert.equal(r.coverage.failed, 0);
  } finally { donZc39({}); await rm(thu, { recursive: true, force: true }); }
});

// ZC39 dòng năm — không có dòng project_tree VÀ không có dòng báo xong → ném.
test("ZC39 AC-1 bảng dòng 5: không dòng project_tree, không dòng báo xong → ném DO-DANG", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s10-zc39-khong-pt-"));
  const ego = `#!/bin/sh
cat >> "$S10_OUT_JSONL" <<'J'
{"source":"s10-bang-hang","sourceId":"p100-bt177","kind":"stock_table","fetchedAt":"2026-12-27T00:00:00Z","payload":{"a":1}}
{"source":"s10-bang-hang","sourceId":"p100-bt178","kind":"stock_table","fetchedAt":"2026-12-27T00:00:01Z","payload":{"a":2}}
J
exit 0
`;
  const { s10BangHang, ctx } = await collectZc39(thu, ego);
  try {
    await assert.rejects(() => s10BangHang.collect(ctx), (e: any) =>
      /^DO-DANG: dừng giữa chừng/.test(String(e?.message)) && /số dự án không rõ/.test(String(e?.message)) && /số bảng đã thu 2/.test(String(e?.message)));
  } finally { donZc39({}); await rm(thu, { recursive: true, force: true }); }
});
