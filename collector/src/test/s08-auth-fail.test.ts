/**
 * Test s08-auth-fail (E2, AC-2 — dong-chuan-auth-fail VHZ4): S08 in ĐÚNG MỘT dòng
 * `AUTH FAIL [S08] <ISO>` ra stderr mỗi lượt hỏng xác thực (token vắng/rỗng,
 * HTTP 401, envelope code≠1 ở mọi lời gọi — Hỏi-1 A); KHÔNG in ở 403/429/mạng.
 * Cờ "đã báo" cấp LƯỢT (closure collect) — hai lượt cùng tiến trình vẫn mỗi lượt
 * 1 dòng. Máy chủ HTTP giả qua S08_API_BASE, tệp token tạm qua S08_TOKEN_FILE —
 * không đọc ~/.oneinvest. 13 ca + ca hai-lượt + đột biến đỏ (claudedp-0812-3 Task 2).
 */
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { createServer, type Server } from "node:http";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const GOC = new URL("../collectors/s08-danh-muc.js", import.meta.url);
process.env.S08_PAGE_LIMIT = "2"; // catalog phải tới được trang 2 (ca envelope code=500)

type BoGhi = { dong: string[]; bat(): void; tra(): void };
const batStderr = (): BoGhi => {
  const bo: BoGhi = { dong: [], bat: () => {}, tra: () => {} };
  bo.bat = () => {
    (process.stderr as any).write = (s: string | Uint8Array) => { bo.dong.push(String(s)); return true; };
  };
  bo.tra = () => {
    delete (process.stderr as any).write;
  };
  return bo;
};

const dongAuth = (b: BoGhi): number => b.dong.filter((d) => d.includes("AUTH FAIL [S08]")).length;

/** Máy chủ HTTP giả: trả theo đường ep (catalog/units/detail) theo bảng cấu hình. */
async function mayChu(bang: Record<string, { status?: number; body: string }>): Promise<{ server: Server; cong: number; tat: () => Promise<void> }> {
  const server = createServer((req, res) => {
    const ep = (req.url ?? "").split("?")[0].replace(/^\//, "").split("/")[0];
    const cai = bang[ep] ?? { status: 200, body: '{"code":1,"data":[]}' };
    res.writeHead(cai.status ?? 200, { "content-type": "application/json" });
    res.end(cai.body);
  });
  await new Promise<void>((hien) => server.listen(0, "127.0.0.1", () => hien()));
  const cong = (server.address() as { port: number }).port;
  return {
    server, cong,
    tat: () => new Promise<void>((hien) => {
      server.closeIdleConnections?.(); // undici keep-alive giữ socket — phải đá các kết nối nhàn rỗi
      server.close(() => hien());
    }),
  };
}

const MOI_TRUONG = async (cong: number, tepToken?: string, projects = "pa:ocp,pb:ocp"): Promise<() => Promise<void>> => {
  const thu = await mkdtemp(join(tmpdir(), "s08-auth-"));
  const token = tepToken ?? join(thu, "token.json");
  if (!tepToken) await writeFile(join(thu, "token.json"), '{"access_token":"token-gia"}', "utf8");
  process.env.S08_API_BASE = `http://127.0.0.1:${cong}`;
  process.env.S08_TOKEN_FILE = token;
  process.env.S08_EP_UNITS = "units";
  process.env.S08_EP_CATALOG = "catalog";
  process.env.S08_EP_DETAIL = "detail";
  process.env.S08_PROJECTS = projects;
  return async () => {
    delete process.env.S08_API_BASE;
    delete process.env.S08_TOKEN_FILE;
    delete process.env.S08_EP_UNITS;
    delete process.env.S08_EP_CATALOG;
    delete process.env.S08_EP_DETAIL;
    delete process.env.S08_PROJECTS;
    delete process.env.S08_PAGE_LIMIT;
    await rm(thu, { recursive: true, force: true });
  };
};

const CTX = (thu: string) => ({
  city: { id: "vn", name: "VN", country: "vn", center: [0, 0] },
  checkpoint: { get: () => undefined, set: () => {}, save: async () => {} },
  rateLimit: { take: async () => {} },
  log: () => {},
  paths: { snapshotRoot: thu, stateDir: thu },
});

const TOKEN_DU = '{"access_token":"token-gia"}';

test("E2.1 tệp token vắng → 1 dòng + ném", async () => {
  const { server, cong, tat } = await mayChu({});
  const don = await MOI_TRUONG(cong, join(await mkdtemp(join(tmpdir(), "s08-auth-")), "khong-ton-tai.json"));
  const { s08DanhMuc } = await import(GOC.href);
  const b = batStderr(); b.bat();
  try {
    await assert.rejects(() => s08DanhMuc.collect(CTX(tmpdir()) as never), /./, "collect phải ném");
    assert.equal(dongAuth(b), 1, `ca token-vắng phải đúng 1 dòng (thực tế ${dongAuth(b)})`);
  } finally { b.tra(); await tat(); await don(); }
});

test("E2.2 access_token rỗng → 1 dòng + ném", async () => {
  const { server, cong, tat } = await mayChu({});
  const thu = await mkdtemp(join(tmpdir(), "s08-auth-"));
  const don = await MOI_TRUONG(cong, join(thu, "token.json"));
  await writeFile(join(thu, "token.json"), '{"access_token":""}', "utf8");
  const { s08DanhMuc } = await import(GOC.href);
  const b = batStderr(); b.bat();
  try {
    await assert.rejects(() => s08DanhMuc.collect(CTX(thu) as never), /access_token/, "ném giữ thông điệp cũ");
    assert.equal(dongAuth(b), 1, "ca token-rỗng phải đúng 1 dòng");
  } finally { b.tra(); await tat(); await don(); }
});

test("E2.3 HTTP 401 ở danh mục trang 1 → 1 dòng + ném", async () => {
  const { server, cong, tat } = await mayChu({ catalog: { status: 401, body: "unauthorized" } });
  const don = await MOI_TRUONG(cong, undefined, "all");
  const { s08DanhMuc } = await import(GOC.href);
  const b = batStderr(); b.bat();
  try {
    await assert.rejects(() => s08DanhMuc.collect(CTX(tmpdir()) as never), /./);
    assert.equal(dongAuth(b), 1, "ca 401 danh mục phải đúng 1 dòng — bỏ ghiAuthFail ở nhánh 401 thì ca này ĐỎ");
  } finally { b.tra(); await tat(); await don(); }
});

test("E2.4 HTTP 401 ở quỹ căn (hai dự án đều 401) → 1 dòng + ném", async () => {
  const { server, cong, tat } = await mayChu({ units: { status: 401, body: "unauthorized" } });
  const don = await MOI_TRUONG(cong, undefined, "pa:ocp,pb:ocp");
  const { s08DanhMuc } = await import(GOC.href);
  const b = batStderr(); b.bat();
  try {
    await assert.rejects(() => s08DanhMuc.collect(CTX(tmpdir()) as never), /./);
    assert.equal(dongAuth(b), 1, "hai dự án đều 401 phải vẫn đúng 1 dòng (cờ cấp lượt, không trong vòng dự án)");
  } finally { b.tra(); await tat(); await don(); }
});

test("E2.5 401 ở chi tiết cả hai dự án (quỹ căn 200) → 1 dòng, collect KHÔNG ném, giữ log detail-lỗi", async () => {
  // máy riêng đếm trang catalog: trang 1 hai dự án, trang 2 rỗng (kết thúc) —
  // máy cố định trả lặp vô hạn trang 1 vì PAGE_LIMIT=2
  let trangCatalog = 0;
  const server2 = createServer((req, res) => {
    const ep = (req.url ?? "").split("?")[0].replace(/^\//, "").split("/")[0];
    if (ep === "catalog") {
      trangCatalog++;
      const body = trangCatalog === 1 ? '{"code":1,"data":[{"project_id":"pa"},{"project_id":"pb"}]}' : '{"code":1,"data":[]}';
      res.writeHead(200, { "content-type": "application/json" });
      res.end(body);
      return;
    }
    if (ep === "detail") { res.writeHead(401, { "content-type": "text/plain" }); res.end("unauthorized"); return; }
    res.writeHead(200, { "content-type": "application/json" });
    res.end('{"code":1,"data":[],"total_records":0}');
  });
  await new Promise<void>((hien) => server2.listen(0, "127.0.0.1", () => hien()));
  const cong = (server2.address() as { port: number }).port;
  const don = await MOI_TRUONG(cong, undefined, "all");
  const tat = () => new Promise<void>((hien) => { server2.closeIdleConnections?.(); server2.close(() => hien()); });
  const { s08DanhMuc } = await import(GOC.href);
  const b = batStderr(); b.bat();
  try {
    await s08DanhMuc.collect(CTX(tmpdir()) as never); // không ném
    assert.equal(dongAuth(b), 1, "401 chi tiết bị nuốt vẫn phải in đúng 1 dòng");
  } finally { b.tra(); await tat(); await don(); }
});

for (const code of [401, 0, -1]) {
  test(`E2 envelope code=${code} ở lời gọi đầu → 1 dòng + ném`, async () => {
    const { server, cong, tat } = await mayChu({ units: { body: `{"code":${code},"data":[]}` } });
    const don = await MOI_TRUONG(cong, undefined, "pa:ocp");
    const { s08DanhMuc } = await import(GOC.href);
    const b = batStderr(); b.bat();
    try {
      await assert.rejects(() => s08DanhMuc.collect(CTX(tmpdir()) as never), /./);
      assert.equal(dongAuth(b), 1, `envelope code=${code} (code≠1) phải in 1 dòng — chỉ bắt code===401 thì ô này ĐỎ (Hỏi-1 A)`);
    } finally { b.tra(); await tat(); await don(); }
  });
}

test("E2 envelope code=500 ở trang 2 danh mục sau trang 1 có dữ liệu → 1 dòng + ném", async () => {
  let goiCatalog = 0;
  const server2 = createServer((req, res) => {
    const ep = (req.url ?? "").split("?")[0].replace(/^\//, "").split("/")[0];
    if (ep === "catalog") {
      goiCatalog++;
      const body = goiCatalog === 1
        ? '{"code":1,"data":[{"project_id":"pa"},{"project_id":"pb"}]}'
        : '{"code":500,"data":[]}';
      res.writeHead(200, { "content-type": "application/json" });
      res.end(body);
      return;
    }
    res.writeHead(200, { "content-type": "application/json" });
    res.end('{"code":1,"data":[]}');
  });
  await new Promise<void>((hien) => server2.listen(0, "127.0.0.1", () => hien()));
  const cong2 = (server2.address() as { port: number }).port;
  const don = await MOI_TRUONG(cong2, undefined, "all");
  const { s08DanhMuc } = await import(GOC.href);
  const b = batStderr(); b.bat();
  try {
    await assert.rejects(() => s08DanhMuc.collect(CTX(tmpdir()) as never), /./);
    assert.equal(dongAuth(b), 1, "code=500 trang 2 (code≠1 ở lời gọi sau) cũng phải in đúng 1 dòng");
  } finally { b.tra(); server2.closeIdleConnections?.(); await new Promise<void>((hien) => server2.close(() => hien())); await don(); }
});

for (const [ten, cai] of [["403", { status: 403, body: "forbidden" }], ["429", { status: 429, body: "too many" }]] as const) {
  test(`E2 HTTP ${ten} → 0 dòng + ném như trước`, async () => {
    const { server, cong, tat } = await mayChu({ units: cai, detail: cai });
    const don = await MOI_TRUONG(cong);
    const { s08DanhMuc } = await import(GOC.href);
    const b = batStderr(); b.bat();
    try {
      await assert.rejects(() => s08DanhMuc.collect(CTX(tmpdir()) as never), new RegExp(`S08 (API|detail) ${ten}`), "ném giữ thông điệp cũ");
      assert.equal(dongAuth(b), 0, `${ten} KHÔNG được in AUTH FAIL`);
    } finally { b.tra(); await tat(); await don(); }
  });
}

test("E2 fetch ném lỗi mạng → 0 dòng + ném thông điệp cũ", async () => {
  const { server, cong, tat } = await mayChu({});
  const don = await MOI_TRUONG(cong);
  const { s08DanhMuc } = await import(GOC.href);
  const origFetch = globalThis.fetch;
  globalThis.fetch = (async () => { throw new TypeError("fetch failed (mạng)"); }) as typeof fetch;
  const b = batStderr(); b.bat();
  try {
    await assert.rejects(() => s08DanhMuc.collect(CTX(tmpdir()) as never), /fetch failed|mạng/, "ném giữ thông điệp cũ");
    assert.equal(dongAuth(b), 0, "lỗi mạng KHÔNG in AUTH FAIL");
  } finally {
    globalThis.fetch = origFetch; b.tra(); await tat(); await don();
  }
});

test("E2 lượt thành công → 0 dòng, không ném", async () => {
  const { server, cong, tat } = await mayChu({
    units: { body: '{"code":1,"data":[],"total_records":0}' },
  });
  const don = await MOI_TRUONG(cong, undefined, "pa:ocp");
  const { s08DanhMuc } = await import(GOC.href);
  const b = batStderr(); b.bat();
  try {
    await s08DanhMuc.collect(CTX(tmpdir()) as never);
    assert.equal(dongAuth(b), 0, "lượt lành không in dòng nào");
  } finally { b.tra(); await tat(); await don(); }
});

test("E2 hai lượt liền cùng tiến trình → mỗi lượt đúng 1 dòng (cờ cấp lượt, không biến module)", async () => {
  const { server, cong, tat } = await mayChu({ units: { status: 401, body: "unauthorized" } });
  const don = await MOI_TRUONG(cong);
  const { s08DanhMuc } = await import(GOC.href);
  const b = batStderr(); b.bat();
  try {
    await assert.rejects(() => s08DanhMuc.collect(CTX(tmpdir()) as never), /S08 API 401/);
    await assert.rejects(() => s08DanhMuc.collect(CTX(tmpdir()) as never), /S08 API 401/);
    assert.equal(dongAuth(b), 2, "hai lượt phải in đúng 2 dòng (mỗi lượt 1) — biến module thì lượt 2 mất dòng");
  } finally { b.tra(); await tat(); await don(); }
});
