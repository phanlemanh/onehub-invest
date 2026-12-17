#!/usr/bin/env node
// E3–E5: đo trên BẢN DỰNG thật (`next start`, cổng trống) ba chỗ 16.4.3–16.4.6 chạm tới.
// Dùng: node soi-ban-dung.mjs nen|proxy|ban-do   (cần app/.next đã build; MAP_PATH đổi trang có bản đồ)
import { execFileSync, spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import http from "node:http";
import { createServer } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync, brotliDecompressSync } from "node:zlib";
import { isDeepStrictEqual } from "node:util";

const phan = process.argv[2];
if (!["nen", "proxy", "ban-do"].includes(phan)) { console.error("Dùng: soi-ban-dung.mjs nen|proxy|ban-do"); process.exit(2); }
const ROOT = execFileSync("git", ["-C", path.dirname(fileURLToPath(import.meta.url)), "rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const APP = path.join(ROOT, "app");
const MA_API_KHONG_PHIEN = 401; // đo trên 16.4.2 trước khi nâng
const hong = [];
const kt = (ok, msg) => { console.log(`${ok ? "ok  " : "FAIL"} ${msg}`); if (!ok) hong.push(msg); };

const congTrong = () => new Promise((res, rej) => { const s = createServer(); s.once("error", rej); s.listen(0, () => { const { port } = s.address(); s.close(() => res(port)); }); });
const PORT = await congTrong();
const srv = spawn("npx", ["next", "start", "-p", String(PORT)], { cwd: APP, stdio: "ignore", detached: true });
const dung = () => { try { process.kill(-srv.pid, "SIGTERM"); } catch {} };
process.on("exit", dung);

// http thô: không tự giải nén, không tự theo chuyển hướng.
const goi = (p, headers = {}, method = "GET") => new Promise((res, rej) => {
  const r = http.request({ port: PORT, path: p, method, headers }, (m) => { const c = []; m.on("data", (b) => c.push(b)); m.on("end", () => res({ status: m.statusCode, headers: m.headers, body: Buffer.concat(c) })); });
  r.setTimeout(60000, () => r.destroy(new Error(`quá giờ ${p}`))); r.on("error", rej); r.end();
});
for (let i = 0; ; i++) { try { await goi("/maplibre-gl-worker.mjs"); break; } catch { if (i > 120) { console.error("next start không lên"); process.exit(2); } await new Promise((r) => setTimeout(r, 500)); } }

// So NỘI DUNG của hai lần gọi, không so dấu giờ của từng lần: asset-stats trả `generatedAt` mới mỗi lần, và `ORDER BY a.name` không duy
// nhất (một phường nhiều `kind`) nên thứ tự các dòng cùng tên đổi giữa hai lần gọi (CG12 đo vòng 1 HT14). Bỏ `generatedAt` ở gốc, xếp mọi
// mảng theo chuỗi JSON của phần tử; mọi trường khác vẫn phải bằng nhau.
const chuan = (v) => Array.isArray(v) ? v.map(chuan).sort((x, y) => (JSON.stringify(x) < JSON.stringify(y) ? -1 : JSON.stringify(x) > JSON.stringify(y) ? 1 : 0))
  : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, chuan(x)])) : v;
const noiDung = (j) => { const c = chuan(j); if (c && typeof c === "object" && !Array.isArray(c)) delete c.generatedAt; return c; };
const giaiNen = (r) => { const e = r.headers["content-encoding"]; return e === "gzip" ? gunzipSync(r.body) : e === "br" ? brotliDecompressSync(r.body) : r.body; };

if (phan === "nen") {
  for (const p of ["/api/v1/markets", "/api/v1/listings?limit=50", "/api/v1/asset-stats?market=vn-hanoi"]) {
    const tho = await goi(p, { "accept-encoding": "identity" });
    kt(tho.status === 200, `${p}: mã 200 (được ${tho.status})`);
    kt(!tho.headers["content-encoding"], `${p}: khách không nhận nén thì không bị nén (status ${tho.status})`);
    // Đối chứng dương: thân rỗng hay API lỗi thì không có gì để nén, phép đo nén vô hiệu.
    let so = -1; try { const j = JSON.parse(tho.body.toString("utf8")); const ds = Array.isArray(j) ? j : Object.values(j).find(Array.isArray); so = ds?.length ?? -1; } catch {}
    kt(so > 0, `${p}: có dữ liệu để nén (${so} dòng, ${tho.body.length} byte)`);
    // AC-3 sửa 05/12 (Mạnh «HT14 AC-3: duyệt»): bộ nén của `next start` ở 16.4.6 chỉ có gzip, deflate, identity — khách chỉ nhận br
    // được bản không nén; khách gzip và khách giống trình duyệt nhận gzip. Chiều đỏ trên 16.4.2 nằm ở hai ca gzip.
    for (const [enc, can] of [["gzip", "gzip"], ["gzip, deflate, br", "gzip"], ["br", undefined]]) {
      const r = await goi(p, { "accept-encoding": enc });
      const e = r.headers["content-encoding"];
      kt(r.status === tho.status, `${p} ${enc}: cùng mã ${tho.status}`);
      if (can) kt(e === can, `${p} ${enc}: phản hồi thật sự nén bằng ${can} (được «${e ?? "không nén"}»; không nén thì phép đo vô hiệu)`);
      else kt(!e, `${p} ${enc}: khách chỉ nhận br nhận bản không nén (được «${e}»)`);
      let a, b; try { a = JSON.parse(giaiNen(r).toString("utf8")); b = JSON.parse(tho.body.toString("utf8")); } catch (x) { kt(false, `${p} ${enc}: giải nén một lần ra JSON (${x.message})`); continue; }
      kt(isDeepStrictEqual(noiDung(a), noiDung(b)), `${p} ${enc}: giải nén một lần bằng đúng nội dung bản không nén, bỏ generatedAt và thứ tự dòng (${tho.body.length} byte)`);
      if (r.headers["content-length"]) kt(Number(r.headers["content-length"]) === r.body.length, `${p} ${enc}: content-length khớp số byte`);
    }
  }
  const media = await goi("/api/zalo-media", { "accept-encoding": "gzip" });
  kt(media.status === 404, `/api/zalo-media chưa đăng nhập vẫn 404 (được ${media.status})`);
}

if (phan === "proxy") {
  for (const p of ["/ops", "/ops/review", "/ops/sources?x=1"]) {
    const r = await goi(p);
    kt(r.status === 307 && new URL(r.headers.location ?? "/", "http://x").pathname === "/login", `${p} không phiên → 307 /login (được ${r.status} ${r.headers.location ?? ""})`);
  }
  const ops = await goi("/api/v1/ops/audit");
  kt(ops.status === MA_API_KHONG_PHIEN, `/api/v1/ops/audit không phiên trả đúng ${MA_API_KHONG_PHIEN} (được ${ops.status})`);
  const cases = [["/deals", 307, "/ops/deals"], ["/so-sanh", 301, "/compare"], ["/phuong-phap", 301, "/methodology"]];
  for (const [p, st, dich] of cases) { const r = await goi(p); kt(r.status === st && (r.headers.location ?? "").startsWith(dich), `${p} → ${st} ${dich} (được ${r.status} ${r.headers.location ?? ""})`); }
  const q = await goi("/so-sanh?areas=a,b"); kt((q.headers.location ?? "").includes("areas=a"), `/so-sanh giữ query (được ${q.headers.location ?? ""})`);
  const home = await goi("/"); kt(home.status === 200, `/ công khai 200 (được ${home.status})`);
  // Đối chứng dương: proxy phải NHẬN phiên hợp lệ. Chỉ đo chiều chặn thì Ops bị khoá hoàn toàn vẫn xanh.
  // Tài khoản thử chỉ ở DB local (scripts/dev-ops-account.mjs); mật khẩu không in ra.
  execFileSync("node", [path.join(ROOT, "scripts/dev-ops-account.mjs")], { stdio: "ignore" });
  const cred = JSON.parse(readFileSync(path.join(ROOT, ".claude/ops-test-account.json"), "utf8"));
  const form = (await goi("/login")).body.toString("utf8");
  const aid = form.match(/name="(\$ACTION_ID_[0-9a-f]+)"/)?.[1];
  kt(!!aid, "/login có form đăng nhập");
  const fd = new FormData(); fd.set(aid ?? "x", ""); fd.set("email", cred.email); fd.set("password", cred.password); fd.set("next", "/ops/review");
  const dn = await fetch(`http://localhost:${PORT}/login`, { method: "POST", body: fd, redirect: "manual" });
  const phien = dn.headers.getSetCookie().map((c) => c.split(";")[0]).find((c) => c.startsWith("oi_session="));
  kt(dn.status === 303 && !!phien, `đăng nhập tài khoản thử: 303 kèm phiên (được ${dn.status})`);
  const cookie = { cookie: phien ?? "" };
  const tr = await goi("/ops/review", cookie);
  kt(tr.status === 200, `/ops/review có phiên → 200, không về /login (được ${tr.status} ${tr.headers.location ?? ""})`);
  const api = await goi("/api/v1/ops/audit", cookie);
  kt(api.status === 200, `/api/v1/ops/audit có phiên → 200 (được ${api.status})`);
}

if (phan === "ban-do") {
  const f = await goi("/maplibre-gl-worker.mjs", { "accept-encoding": "identity" });
  kt(f.status === 200 && /javascript/.test(f.headers["content-type"] ?? ""), `worker 200, kiểu JS (${f.status} ${f.headers["content-type"]})`);
  kt(f.body.equals(readFileSync(path.join(APP, "public/maplibre-gl-worker.mjs"))), "worker phục vụ đúng từng byte tệp public/");
  const S = `nextjs-${process.pid}`; const cli = (...a) => execFileSync("playwright-cli", [`-s=${S}`, ...a], { encoding: "utf8", timeout: 120000 });
  const trang = process.env.MAP_PATH ?? "/vn/hanoi";
  try {
    cli("open", `http://localhost:${PORT}${trang}`);
    const out = cli("eval", `async () => { const t0 = Date.now(); while (Date.now() - t0 < 30000 && !document.querySelector('canvas.maplibregl-canvas')) await new Promise((r) => setTimeout(r, 300)); await new Promise((r) => setTimeout(r, 3000)); const c = document.querySelector('canvas.maplibregl-canvas'); return JSON.stringify({ canvas: !!c, rong: c?.width ?? 0, worker: performance.getEntriesByType('resource').filter((e) => e.name.includes('maplibre-gl-worker')).length }); }`);
    const m = out.match(/\{\\?"canvas[^\n]*\}/); const kq = m ? JSON.parse(m[0].replace(/\\"/g, '"')) : {};
    kt(kq.canvas === true && kq.rong > 0, `${trang}: bản đồ vẽ canvas (rộng ${kq.rong ?? "?"})`);
    kt(kq.worker >= 1, `${trang}: trình duyệt tải worker (${kq.worker ?? 0} lượt)`);
    const log = cli("console", "error");
    kt(!/Worker failed to load|maplibre-gl-worker/i.test(log), `${trang}: console không có lỗi worker`);
  } finally { try { cli("close"); } catch {} }
}
dung();
console.log(hong.length ? `FAIL ${hong.length} chỗ` : `ok   ${phan}: đạt`);
process.exit(hong.length ? 1 : 0);
