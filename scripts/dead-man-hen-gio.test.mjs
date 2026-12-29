// HT114 (_acceptance/bao-may-thu-chet-dung-hen) E4–E8: lịch Vercel, canh chính bộ hẹn giờ, mức hẹn trên số liệu thật, lệnh đo
// nhịp. Thuần: không DB, không mạng ngoài, `gh` luôn là bản giả ghi sổ lời gọi. Chiều đỏ chạy trên bản chép.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { MSG, MUTATIONS, checkApiSurface, loadEntries, loadFiles } from "./check-api-surface.mjs";
import { MODES } from "./check-mcp-tools.mjs";
import { evaluate } from "./smoke-api-matrix.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const GOC = path.join(HERE, "..");
const doc = (tep) => readFileSync(path.join(GOC, tep), "utf8");

// ================================================================= AC-4: lịch Vercel, sổ bề mặt API
const ROUTE_HEN = "v1/ops/dead-man-timer";

/** Lỗi có tên của app/vercel.json; rỗng = đạt. */
function soatVercel(vercel, { entries, files }) {
  const loi = [];
  if (JSON.stringify(vercel.regions) !== '["hnd1"]') loi.push(`vùng chạy đổi: ${JSON.stringify(vercel.regions)}`);
  const crons = vercel.crons ?? [];
  if (crons.length !== 1) loi.push(`${crons.length} cron, muốn đúng 1: ${crons.map((c) => c.path).join(", ")}`);
  for (const c of crons) {
    if (c.schedule !== "*/15 * * * *") loi.push(`lịch lạ của ${c.path}: ${c.schedule}`);
    const route = String(c.path).replace(/^\/api\//, "");
    if (!(`app/src/app/api/${route}/route.ts` in files)) loi.push(`cron trỏ route không có: ${c.path}`);
    if (entries.find((e) => e.route === route)?.mode !== "cron") loi.push(`route của cron không khai chế độ cron: ${c.path}`);
  }
  return loi;
}
const cheDoTrongSo = () => [...doc("app/src/lib/api-surface.ts").match(/export type ApiMode = ([^;]+);/)[1].matchAll(/"([\w-]+)"/g)].map((m) => m[1]);
/** Chế độ lệch giữa sổ bề mặt và bộ kiểm công cụ MCP. */
const lechCheDo = (modes) => {
  const so = cheDoTrongSo();
  return [...so.filter((m) => !modes.includes(m)).map((m) => `bộ kiểm MCP thiếu chế độ ${m}`), ...modes.filter((m) => !so.includes(m)).map((m) => `sổ không có chế độ ${m}`)];
};

test("HT114-AC-4 vercel.json: đúng một cron 15 phút trỏ route có thật khai chế độ cron, vùng chạy giữ nguyên", async () => {
  assert.deepEqual(soatVercel(JSON.parse(doc("app/vercel.json")), { entries: await loadEntries(), files: loadFiles() }), []);
});

test("HT114-AC-4 sổ bề mặt nhận route cron đúng khuôn, và chỉ một route khai chế độ ấy", async () => {
  const entries = await loadEntries();
  assert.deepEqual(entries.filter((e) => e.mode === "cron").map((e) => [e.route, ...e.methods]), [[ROUTE_HEN, "GET"]]);
  assert.deepEqual(checkApiSurface({ entries, files: loadFiles() }).violations, []);
});

test("HT114-AC-4 danh sách chế độ của bộ kiểm MCP bằng danh sách của sổ", () => {
  assert.ok(cheDoTrongSo().includes("cron"));
  assert.deepEqual(lechCheDo(MODES), []);
});

test("HT114-AC-4 ma trận hành vi: route cron từ chối khách và bearer chung (401, hay 503 khi máy chưa đặt khoá) là đúng sổ; cho qua là vi phạm", async () => {
  const entries = await loadEntries();
  const kq = (status, body) => ["khách", "bearer"].map((caller) => ({ route: ROUTE_HEN, method: "GET", caller, status, body }));
  assert.deepEqual(evaluate(kq(401, '{"error":"unauthorized"}'), entries), { violations: [], notes: [] });
  assert.deepEqual(evaluate(kq(503, '{"error":"not_configured"}'), entries), { violations: [], notes: [] });
  assert.equal(evaluate(kq(200, '{"ok":true}'), entries).violations.length, 2);
  assert.equal(evaluate(kq(502, '{"ok":false,"ma":"401"}'), entries).violations.length, 2, "đã gọi GitHub rồi mới hỏng vẫn là cho qua");
  // Chữ ấy ở route chế độ khác không phải là từ chối quyền.
  assert.equal(evaluate([{ route: "v1/ops/audit", method: "GET", caller: "khách", status: 503, body: '{"error":"not_configured"}' }], entries).violations.length, 1);
});

test("chiều đỏ HT114-AC-4: cron sai một chữ, cron thứ hai, ba đột biến của route cron, bộ kiểm MCP thiếu chế độ", async () => {
  const base = { entries: await loadEntries(), files: loadFiles() };
  const that = JSON.parse(doc("app/vercel.json"));
  const [c] = that.crons;
  const saiChu = `${c.path.slice(0, -1)}x`;
  assert.deepEqual(soatVercel({ ...that, crons: [{ ...c, path: saiChu }] }, base), [`cron trỏ route không có: ${saiChu}`, `route của cron không khai chế độ cron: ${saiChu}`]);
  assert.ok(soatVercel({ ...that, crons: [c, { path: "/api/v1/markets", schedule: c.schedule }] }, base).includes(`2 cron, muốn đúng 1: ${c.path}, /api/v1/markets`));
  for (const [id, msg] of [["M30", MSG.cron], ["M31", MSG.cronSession], ["M32", MSG.cronBearer]]) {
    const m = MUTATIONS.find((x) => x[0] === id);
    assert.ok(m, `thiếu đột biến ${id}`);
    const hong = m[3](base);
    assert.ok(hong, `${id} không áp được`);
    assert.deepEqual(checkApiSurface(hong).violations, [`${ROUTE_HEN}: ${msg}`], id);
  }
  assert.deepEqual(lechCheDo(MODES.filter((x) => x !== "cron")), ["bộ kiểm MCP thiếu chế độ cron"]);
});
