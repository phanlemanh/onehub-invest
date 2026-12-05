#!/usr/bin/env node
// Phép thử AC-9: chạy script con S16 do sinhScriptTrong() sinh ra, với taskSpace/page giả.
// page.evaluate giả lập ĐÚNG cách ly của trình duyệt: callback được tuần tự hoá bằng
// fn.toString() rồi chạy trong vm context mới chỉ có document, fetch, AbortSignal,
// setTimeout, console — không thấy biến nào của script con (BASE, CK, sleep…).
// Đây là loại lỗi đã lọt qua test soi chữ ở vòng 4–5 của 0112-2.
// Kỳ vọng: script thoát 0, ghi đúng 1 item, server giả nhận X-XSRF-TOKEN = "a+b"
// (cookie "a%2Bb" đứng SAU cookie khác) ở cả ba đường users/me, aggregate-fields,
// property-prepare.
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";

const GOC = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const { sinhScriptTrong } = await import(pathToFileURL(join(GOC, "collector/dist/collectors/s16-thuoc-tinh.js")).href);

const thu = mkdtempSync(join(tmpdir(), "s16-cach-ly-"));
const out = join(thu, "out.jsonl");
const nhat = join(thu, "fetch.jsonl");
writeFileSync(join(thu, "ma-kich-ket-qua.jsonl"), JSON.stringify({ k: "P1|U1", hopLe: true }) + "\n");
writeFileSync(join(thu, "todo-9-du-an.json"), JSON.stringify({ todo: { P1: [{ proj: "P1", unit: "U1", khuAlias: "K1", tower: "T1" }] } }));
writeFileSync(join(thu, "da-lap-db.jsonl"), "");

const mo = `
import vm from "node:vm";
import { appendFileSync } from "node:fs";
const NHAT = ${JSON.stringify(nhat)};
const traLoi = (url) => {
  if (url.endsWith("/api/v2/users/me")) return { code: 0 };
  if (url.endsWith("/aggregate-fields")) return { data: { heightType: [{ value: "HIGH_RISE" }], propertyType: [{ value: "APARTMENT" }] } };
  if (url.endsWith("/property-prepare")) return { data: { unitNumber: "U1", areaUsing: 50 } };
  return null;
};
const fetchGia = async (url, o = {}) => {
  appendFileSync(NHAT, JSON.stringify({ url, token: (o.headers || {})["X-XSRF-TOKEN"] ?? null }) + "\\n");
  const j = traLoi(url);
  return { status: j ? 200 : 404, json: async () => j };
};
const __trangGia = {
  goto: async () => {},
  waitForLoadState: async () => {},
  evaluate: async (fn, arg) => {
    const ctx = vm.createContext({ document: { cookie: "khac=x; ${"ck-gia"}=a%2Bb" }, fetch: fetchGia, AbortSignal, setTimeout, console, JSON });
    return vm.runInContext("(" + fn.toString() + ")", ctx)(arg);
  },
};
globalThis.taskSpace = async () => ({ page: () => __trangGia, finish: async () => {} });
`;
const tep = join(thu, "con.mjs");
// NHAP 2500 ms giữa các lời — giữ nguyên để chạy đúng script; tổng vài giây.
writeFileSync(tep, mo + sinhScriptTrong("https://base-fake", "ck-gia", thu, null, out));

const kq = spawnSync(process.execPath, [tep], { encoding: "utf8", timeout: 120000 });
let loi = 0;
const kiem = (dk, msg) => { console.log((dk ? "ĐẠT  " : "HỎNG ") + msg); if (!dk) loi++; };
kiem(kq.status === 0, `script con thoát ${kq.status}` + (kq.status === 0 ? "" : ` — ${String(kq.stderr).split("\n").find((d) => /Error/.test(d)) ?? ""}`));
const dong = (() => { try { return readFileSync(out, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } })();
kiem(dong.filter((x) => x.kind === "mngt-can-chi-tiet").length === 1, "ghi đúng 1 item mngt-can-chi-tiet");
const goi = (() => { try { return readFileSync(nhat, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } })();
for (const duong of ["/api/v2/users/me", "/aggregate-fields", "/property-prepare"]) {
  const g = goi.filter((x) => x.url.endsWith(duong));
  kiem(g.length > 0 && g.every((x) => x.token === "a+b"), `${duong}: ${g.length} lời, token ${[...new Set(g.map((x) => x.token))].join(",") || "-"}`);
}
rmSync(thu, { recursive: true, force: true });
console.log(loi ? `S16 CACH LY HONG (${loi})` : "S16 CACH LY OK");
process.exit(loi ? 1 : 0);
