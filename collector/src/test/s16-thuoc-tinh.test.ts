/**
 * Test s16-thuoc-tinh (0112-2 giai đoạn 2): docKetQua tách items/dừng/hết-việc;
 * thiếu env state → ném rõ; bộ thu giả (EGO_CMD) ghi hàng-đợi-rỗng → hetViec.
 * Env state S16 tạm trỏ thư mục test có đủ tệp state giả.
 */
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { mkdtemp, writeFile, rm, chmod } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const GOC = new URL("../collectors/s16-thuoc-tinh.js", import.meta.url);

test("sinhScriptTrong: nhúng giá trị base/cookie, không còn chữ BASE(", async () => {
  const mod = await import(GOC.href);
  const s = (mod as any).sinhScriptTrong("https://base-fake", "ck-gia", "/tmp/state", 5, "/tmp/out.jsonl");
  assert.ok(!s.includes("BASE("), "không còn gọi BASE( trong script con");
  assert.ok(s.includes('"https://base-fake"'), "base nhúng giá trị");
  assert.ok(s.includes('"ck-gia"'), "cookie nhúng giá trị");
  // vòng 5: CK chỉ được dùng để TRUYỀN đối số (ck: CK), thân callback dùng
  // tenCookie — không tham chiếu biến ngoài ngữ cảnh trình duyệt
  for (const dong of (s as string).split("\n")) {
    if (dong.includes("CK") && !/\b(ck|tenCookie): CK\b/.test(dong) && !dong.includes("const CK =")) {
      assert.fail("CK dùng sai chỗ: " + dong.trim().slice(0, 100));
    }
  }
  assert.ok(!s.includes("\\s*"), "không còn \\s bị nuốt trong mẫu");

  // chạy THÂN callback thật (lấy từ script sinh ra) qua new Function với
  // document giả — xác minh token decode đúng mà không cần trình duyệt
  const dongCookie = (s as string).split("\n").find((d: string) => d.includes('document.cookie.split("; ")'));
  assert.ok(dongCookie, "thân callback có dòng lấy cookie");
  const loiCookie = dongCookie.trim();
  const fn = new Function("tenCookie", "document", loiCookie + "\nreturn ck ? decodeURIComponent(ck) : null;");
  const taiLieuGia = { cookie: "ck-gia=a%2Bb; khac=x" };
  assert.equal(fn("ck-gia", taiLieuGia), "a+b", "decode a%2Bb → a+b");
  assert.equal(fn("ten-khac", taiLieuGia), null, "tên cookie khác → không có token");
});

test("docKetQua: tách items/dung/hetViec/hangDoi khỏi JSONL", async () => {
  const { docKetQua } = await import(GOC.href);
  const thu = await mkdtemp(join(tmpdir(), "s16-test-"));
  const f = join(thu, "kq.jsonl");
  await writeFile(f, [
    JSON.stringify({ hangDoi: 7 }),
    JSON.stringify({ source: "s16-mngt", sourceId: "p|u", kind: "mngt-can-chi-tiet", fetchedAt: "2026-12-01T00:00:00Z", meta: {}, payload: {} }),
    JSON.stringify({ hetViec: true }),
    JSON.stringify({ xong: true }),
  ].join("\n"), "utf8");
  const { items, hetViec, xong, hangDoi } = docKetQua(f);
  assert.equal(items.length, 1);
  assert.equal(items[0].sourceId, "p|u");
  assert.equal(hetViec, true);
  assert.equal(xong, true);
  assert.equal(hangDoi, 7);
  await rm(thu, { recursive: true, force: true });
});

test("thiếu env S16_THU_MUC → ném rõ", async () => {
  const { s16ThuocTinh } = await import(GOC.href);
  const luu = process.env.S16_THU_MUC;
  delete process.env.S16_THU_MUC;
  const ctx: any = { paths: { snapshotRoot: "/tmp", stateDir: "/tmp" } };
  await assert.rejects(() => s16ThuocTinh.collect(ctx as never), /S16_THU_MUC/);
  if (luu !== undefined) process.env.S16_THU_MUC = luu;
});

test("thiếu env S16_BASE / S16_COOKIE_NAME → ném rõ", async () => {
  const { s16ThuocTinh } = await import(GOC.href);
  const thu = await mkdtemp(join(tmpdir(), "s16-test3-"));
  const luuB = process.env.S16_BASE, luuC = process.env.S16_COOKIE_NAME;
  delete process.env.S16_BASE; delete process.env.S16_COOKIE_NAME;
  process.env.S16_THU_MUC = thu;
  const ctx: any = { paths: { snapshotRoot: thu, stateDir: thu } };
  await assert.rejects(() => s16ThuocTinh.collect(ctx as never), /S16_BASE/);
  process.env.S16_BASE = "https://base-fake";
  await assert.rejects(() => s16ThuocTinh.collect(ctx as never), /S16_COOKIE_NAME/);
  await rm(thu, { recursive: true, force: true });
  delete process.env.S16_THU_MUC; delete process.env.S16_BASE; delete process.env.S16_COOKIE_NAME;
});

test("bộ thu giả hết-việc → collect trả 0 item, notes ghi rõ", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s16-test2-"));
  // state tối thiểu: ket-qua rỗng (0 mã hợp lệ) → hàng đợi rỗng → hetViec
  await writeFile(join(thu, "ma-kich-ket-qua.jsonl"), "", "utf8");
  await writeFile(join(thu, "todo-9-du-an.json"), JSON.stringify({ todo: {} }), "utf8");
  await writeFile(join(thu, "da-lap-db.jsonl"), "", "utf8");
  process.env.S16_THU_MUC = thu;
  process.env.S16_BASE = "https://base-fake";
  process.env.S16_COOKIE_NAME = "ck-gia";
  process.env.S16_KHOA_TUOI_PHUT = "190";
  const gia = join(thu, "ego-gia.sh");
  await writeFile(gia, '#!/bin/sh\nprintf \'%s\\n\' \'{"hangDoi":0}\' \'{"hetViec":true}\' \'{"xong":true}\' > "$S16_OUT_JSONL"\nexit 0\n', { mode: 0o755 });
  process.env.S16_EGO_CMD = gia;
  const { s16ThuocTinh } = await import(GOC.href);
  const ctx: any = { city: { id: "vn", name: "VN", country: "vn", center: [0, 0] }, checkpoint: { get: () => undefined, set: () => {}, save: async () => {} }, rateLimit: { take: async () => {} }, log: () => {}, paths: { snapshotRoot: thu, stateDir: thu } };
  const { items, coverage } = await s16ThuocTinh.collect(ctx);
  assert.equal(items.length, 0);
  assert.ok(coverage.notes.some((n: string) => /hàng đợi rỗng/.test(n)));
  await rm(thu, { recursive: true, force: true });
  delete process.env.S16_THU_MUC;
  delete process.env.S16_EGO_CMD;
  delete process.env.S16_BASE;
  delete process.env.S16_COOKIE_NAME;
  delete process.env.S16_KHOA_TUOI_PHUT;
});

test("bộ thu trong exit 1 → ném LOI (không trả im lặng)", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s16-loi-"));
  process.env.S16_THU_MUC = thu;
  process.env.S16_BASE = "https://base-fake";
  process.env.S16_COOKIE_NAME = "ck-gia";
  const gia = join(thu, "ego-gia.sh");
  await writeFile(gia, '#!/bin/sh\nprintf \'%s\\n\' \'{"xong":true}\' > "$S16_OUT_JSONL"\nexit 1\n', { mode: 0o755 });
  process.env.S16_EGO_CMD = gia;
  const { s16ThuocTinh } = await import(GOC.href);
  const ctx: any = { city: { id: "vn", name: "VN", country: "vn", center: [0, 0] }, checkpoint: { get: () => undefined, set: () => {}, save: async () => {} }, rateLimit: { take: async () => {} }, log: () => {}, paths: { snapshotRoot: thu, stateDir: thu } };
  await assert.rejects(() => s16ThuocTinh.collect(ctx), /LOI: bộ thu trong thoát 1/);
  await rm(thu, { recursive: true, force: true });
  delete process.env.S16_THU_MUC;
  delete process.env.S16_BASE;
  delete process.env.S16_COOKIE_NAME;
  delete process.env.S16_EGO_CMD;
});

// 0312-23 mở lại điểm (5): S16 cùng lớp lỗi mất item với S10 — collect() ném
// (mã 4/5/mã lạ) phải ĐÍNH items + coverage để scheduler ghi phần đã thu.
test("collect() thật: ego giả thoát 4 → ném MAT-PHIEN kèm phần đã thu", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s16-collect-"));
  process.env.S16_THU_MUC = thu;
  process.env.S16_BASE = "https://base-fake";
  process.env.S16_COOKIE_NAME = "ck-gia";
  const gia = join(thu, "ego-gia.sh");
  await writeFile(gia, `#!/bin/sh
cat >> "$S16_OUT_JSONL" <<'J'
{"source":"s16-mngt","kind":"mngt-can-chi-tiet","sourceId":"da|ma1","fetchedAt":"2026-12-03T00:00:00Z","meta":{"duAn":"da"},"payload":{"a":1}}
J
exit 4
`, { mode: 0o755 });
  process.env.S16_EGO_CMD = gia;
  const { s16ThuocTinh } = await import(GOC.href);
  const ctx: any = { city: { id: "vn", name: "VN", country: "vn", center: [0, 0] }, checkpoint: { get: () => undefined, set: () => {}, save: async () => {} }, rateLimit: { take: async () => {} }, log: () => {}, paths: { snapshotRoot: thu, stateDir: thu } };
  try {
    await assert.rejects(() => s16ThuocTinh.collect(ctx), (e: any) =>
      e?.MAT_PHIEN === true && Array.isArray(e?.items) && e.items.length === 1 && e?.coverage && e.coverage.methods["property-prepare"] === 1,
      "thoát 4 phải ném MAT-PHIEN kèm 1 item đã thu + coverage",
    );
  } finally {
    await rm(thu, { recursive: true, force: true });
    delete process.env.S16_THU_MUC;
    delete process.env.S16_BASE;
    delete process.env.S16_COOKIE_NAME;
    delete process.env.S16_EGO_CMD;
  }
});

// 0312-23 LẦN 2: aggregate gửi 1–2 lời trong MỘT evaluate — trần phải kiểm TRƯỚC
// TỪNG lời (truyền ngân sách vào callback); nguồn giả lỗi liên tiếp, trần 1, 2, 600:
// tổng lời gọi thật KHÔNG BAO GIỜ quá trần; lượt chạm trần phải có dấu (hetTran)
// đi tới JSONL xong → collect notes → manifest. Đỏ trên 5b91fe221.
import { createRequire as taoRequireS16 } from "node:module";
const requireS16 = taoRequireS16(import.meta.url);
const vmS16 = requireS16("node:vm");

async function dungMucS16(thu: string): Promise<void> {
  const fs = await import("node:fs/promises");
  await fs.mkdir(thu, { recursive: true });
  await fs.writeFile(join(thu, "ma-kich-ket-qua.jsonl"), '{"k":"da|ma1","hopLe":true}\n', "utf8");
  await fs.writeFile(join(thu, "todo-9-du-an.json"), '{"todo":{"da":[{"proj":"da","unit":"ma1","khuAlias":"khu-a","tower":"T1"}]}}', "utf8");
  await fs.writeFile(join(thu, "da-lap-db.jsonl"), "", "utf8");
  await fs.writeFile(join(thu, "so-khu-chan.jsonl"), "", "utf8");
  await fs.writeFile(join(thu, "unit-fails.ndjson"), "", "utf8");
}

async function chayScriptS16(script: string, thu: string, outJsonl: string, kichBanLoi: boolean, dem: { soGui: number }): Promise<number> {
  const fsGia: any = await import("node:fs/promises");
  const fetchGia = async (duong: string): Promise<{ status: number; body: string }> => {
    dem.soGui++;
    if (duong.includes("users/me")) return { status: 200, body: '{"code":0,"data":{}}' };
    if (duong.includes("aggregate-fields")) return { status: 200, body: '{"code":0,"data":{"heightType":[{"value":"HIGH_RISE"}],"propertyType":[{"value":"APARTMENT"}]}}' };
    if (duong.includes("property-prepare")) {
      if (kichBanLoi) return { status: 500, body: "err" };
      return { status: 200, body: '{"code":0,"data":{"unitNumber":"ma1","areaUsing":10,"areaBuilding":10}}' };
    }
    return { status: 404, body: "{}" };
  };
  const page = {
    async goto() { return null; },
    async waitForLoadState() { return null; },
    async evaluate(fnOrSrc: any, doiSo?: any) {
      const src = typeof fnOrSrc === "function" ? fnOrSrc.toString() : String(fnOrSrc);
      const fetchBoc = async (duong: string, init?: any) => {
        void init;
        const r = await fetchGia(duong);
        return { status: r.status, json: async () => JSON.parse(r.body), text: async () => r.body };
      };
      const setTimeoutNho = (cb: any) => { Promise.resolve().then(() => cb()); return 0; };
      const ham = new Function("fetch", "AbortSignal", "document", "setTimeout", "return (" + src + ")")(fetchBoc, { timeout: () => ({}) }, { cookie: "ck-gia=abc" }, setTimeoutNho);
      return await ham(doiSo ?? {}); // callback nhận đúng đối số thứ hai của page.evaluate
    },
  };
  const taskSpace = async () => ({ page: () => page, finish: async () => {} });
  const ctxGia: any = {
    taskSpace, console, fsGia,
    setTimeout: (cb: any) => { Promise.resolve().then(() => cb()); return 0; }, // nhịp về 0 cho test
    clearTimeout: () => {},
    AbortSignal: { timeout: () => ({}) },
    URLSearchParams,
    process: { exit: (ma: number) => { throw Object.assign(new Error("EXIT:" + ma), { EXIT: ma }); } },
  };
  ctxGia.globalThis = ctxGia;
  const scriptChay = script
    .replace('await import("node:fs/promises")', "fsGia")
    .replaceAll('import("node:fs")', 'fsGia');
  const obj = new vmS16.Script("(async () => {\n" + scriptChay + "\n})()", { filename: "script-con-s16.js" });
  try { return await obj.runInContext(vmS16.createContext(ctxGia)); }
  catch (e: any) { if (e?.EXIT !== undefined) return e.EXIT as number; throw e; }
}

for (const trầnS16 of [1, 2, 600]) {
  test(`s16 script con thật: trần ${trầnS16} + nguồn lỗi liên tiếp — tổng lời gọi <= trần`, async () => {
    const thu = await mkdtemp(join(tmpdir(), "s16-tran-"));
    await dungMucS16(join(thu, "state"));
    const outJsonl = join(thu, "kq.jsonl");
    const { sinhScriptTrong } = await import(GOC.href);
    const script = sinhScriptTrong("https://base-fake", "ck-gia", join(thu, "state"), trầnS16, outJsonl);
    const dem = { soGui: 0 };
    const ma = await chayScriptS16(script, thu, outJsonl, true, dem);
    assert.equal(ma, 0, "lỗi liên tiếp → mỗi mã rl rồi hết vòng, thoát 0");
    assert.ok(dem.soGui <= trầnS16, `tổng lời gọi ${dem.soGui} phải <= trần ${trầnS16}`);
    const { docKetQua } = await import(GOC.href);
    const kq = docKetQua(outJsonl);
    if (trầnS16 <= 2) assert.ok(kq.xong, "hết trần vẫn ghi dòng xong");
    await rm(thu, { recursive: true, force: true });
  });
}

test("s16 lượt chạm trần — hetTran ghi JSONL xong, docKetQua đọc, collect notes có dấu trần", async () => {
  const thu = await mkdtemp(join(tmpdir(), "s16-hettran-"));
  await dungMucS16(join(thu, "state"));
  const outJsonl = join(thu, "kq.jsonl");
  const { sinhScriptTrong, docKetQua } = await import(GOC.href);
  const script = sinhScriptTrong("https://base-fake", "ck-gia", join(thu, "state"), 1, outJsonl);
  const dem = { soGui: 0 };
  await chayScriptS16(script, thu, outJsonl, true, dem);
  const kq = docKetQua(outJsonl);
  assert.ok((kq as any).chamTran === true && (kq as any).soLoiGui !== undefined, "docKetQua phải đọc được dấu chạm trần + tổng lời gọi thật");
  // collect(): ego giả ghi bản xong hetTran → coverage notes phải có dấu trần (manifest)
  process.env.S16_THU_MUC = thu;
  process.env.S16_BASE = "https://base-fake";
  process.env.S16_COOKIE_NAME = "ck-gia";
  const gia = join(thu, "ego-gia.sh");
  await writeFile(gia, `#!/bin/sh
cat >> "$S16_OUT_JSONL" <<'J'
{"xong":true,"ok":0,"hong":0,"so403":0,"soLoiGui":1,"hetTran":true}
J
exit 0
`, { mode: 0o755 });
  process.env.S16_EGO_CMD = gia;
  const { s16ThuocTinh } = await import(GOC.href);
  const ctx: any = { city: { id: "vn", name: "VN", country: "vn", center: [0, 0] }, checkpoint: { get: () => undefined, set: () => {}, save: async () => {} }, rateLimit: { take: async () => {} }, log: () => {}, paths: { snapshotRoot: thu, stateDir: thu } };
  try {
    const { coverage } = await s16ThuocTinh.collect(ctx);
    assert.ok(coverage.notes.join(" ").includes("trần"), `coverage notes phải ghi dấu chạm trần (đi vào manifest): ${coverage.notes.join(" | ")}`);
  } finally {
    delete process.env.S16_THU_MUC;
    delete process.env.S16_BASE;
    delete process.env.S16_COOKIE_NAME;
    delete process.env.S16_EGO_CMD;
    await rm(thu, { recursive: true, force: true });
  }
});

// 0312-23 LẦN 3: (1) cộng soLoiGui TRƯỚC khi gửi — lời prepare NÉM (quá giờ/mất mạng)
// cũng là một lời gọi; (2) 429 ở prepare dừng NGAY (exit 5 kèm dung, như aggregate);
// 5xx/timeout LIÊN TIẾP dừng sau 3 lần. 700 mã, trần 600. Đỏ trên 728802fb0.
async function dungMuc700(thu: string): Promise<void> {
  const fs = await import("node:fs/promises");
  await fs.mkdir(thu, { recursive: true });
  const maKich = [...Array(700)].map((_, i) => `{"k":"da|ma${i + 1}","hopLe":true}`).join("\n") + "\n";
  await fs.writeFile(join(thu, "ma-kich-ket-qua.jsonl"), maKich, "utf8");
  const todo = [...Array(700)].map((_, i) => ({ proj: "da", unit: `ma${i + 1}`, khuAlias: "khu-a", tower: "T1" }));
  await fs.writeFile(join(thu, "todo-9-du-an.json"), JSON.stringify({ todo: { da: todo } }), "utf8");
  await fs.writeFile(join(thu, "da-lap-db.jsonl"), "", "utf8");
  await fs.writeFile(join(thu, "so-khu-chan.jsonl"), "", "utf8");
  await fs.writeFile(join(thu, "unit-fails.ndjson"), "", "utf8");
}

async function chayScriptS16Loi(script: string, outJsonl: string, kichBan: "nem" | "429" | "500", dem: { soGui: number }): Promise<number> {
  const fsGia: any = await import("node:fs/promises");
  const fetchGia = async (duong: string): Promise<{ status: number; body: string }> => {
    dem.soGui++;
    if (duong.includes("users/me")) return { status: 200, body: '{"code":0,"data":{}}' };
    if (duong.includes("aggregate-fields")) return { status: 200, body: '{"code":0,"data":{"heightType":[{"value":"HIGH_RISE"}],"propertyType":[{"value":"APARTMENT"}]}}' };
    if (duong.includes("property-prepare")) {
      if (kichBan === "nem") throw new Error("quá giờ/mất mạng (mô phỏng)");
      if (kichBan === "429") return { status: 429, body: "too many" };
      return { status: 500, body: "err" };
    }
    return { status: 404, body: "{}" };
  };
  const page = {
    async goto() { return null; },
    async waitForLoadState() { return null; },
    async evaluate(fnOrSrc: any, doiSo?: any) {
      const src = typeof fnOrSrc === "function" ? fnOrSrc.toString() : String(fnOrSrc);
      const fetchBoc = async (duong: string) => {
        const r = await fetchGia(duong);
        return { status: r.status, json: async () => JSON.parse(r.body), text: async () => r.body };
      };
      const setTimeoutNho = (cb: any) => { Promise.resolve().then(() => cb()); return 0; };
      const ham = new Function("fetch", "AbortSignal", "document", "setTimeout", "return (" + src + ")")(fetchBoc, { timeout: () => ({}) }, { cookie: "ck-gia=abc" }, setTimeoutNho);
      return await ham(doiSo ?? {});
    },
  };
  const taskSpace = async () => ({ page: () => page, finish: async () => {} });
  const ctxGia: any = {
    taskSpace, console, fsGia,
    setTimeout: (cb: any) => { Promise.resolve().then(() => cb()); return 0; },
    clearTimeout: () => {},
    AbortSignal: { timeout: () => ({}) },
    URLSearchParams,
    process: { exit: (ma: number) => { throw Object.assign(new Error("EXIT:" + ma), { EXIT: ma }); } },
  };
  ctxGia.globalThis = ctxGia;
  const scriptChay = script
    .replace('await import("node:fs/promises")', "fsGia")
    .replaceAll('import("node:fs")', 'fsGia');
  const obj = new vmS16.Script("(async () => {\n" + scriptChay + "\n})()", { filename: "script-con-s16-lan3.js" });
  try { return await obj.runInContext(vmS16.createContext(ctxGia)); }
  catch (e: any) { if (e?.EXIT !== undefined) return e.EXIT as number; throw e; }
}

for (const [kichBan, soGuiKyVong, maKyVong] of [["nem", 6, 5], ["429", 4, 5], ["500", 6, 5]] as const) {
  test(`s16 700 mã trần 600 — prepare ${kichBan}: tổng gửi ${soGuiKyVong}, thoát ${maKyVong} (1 phiên + 2 aggregate cặp duy nhất + prepare)`, async () => {
    const thu = await mkdtemp(join(tmpdir(), "s16-lan3-"));
    await dungMuc700(join(thu, "state"));
    const outJsonl = join(thu, "kq.jsonl");
    const { sinhScriptTrong, docKetQua } = await import(GOC.href);
    const script = sinhScriptTrong("https://base-fake", "ck-gia", join(thu, "state"), 600, outJsonl);
    const dem = { soGui: 0 };
    const ma = await chayScriptS16Loi(script, outJsonl, kichBan, dem);
    assert.equal(ma, maKyVong, `thoát ${maKyVong} (ném/500 = rl-liên-tiếp dừng sau 3; 429 dừng ngay)`);
    assert.equal(dem.soGui, soGuiKyVong, `tổng lời gọi thật phải đúng ${soGuiKyVong} (cộng TRƯỚC khi gửi, lời ném cũng đếm)`);
    if (kichBan === "429" || kichBan === "500") {
      const kq = docKetQua(outJsonl);
      assert.ok(kq.dung, "phải ghi dòng dung để outer ném kèm items (dấu lỗi vào manifest)");
    }
    await rm(thu, { recursive: true, force: true });
  });
}
