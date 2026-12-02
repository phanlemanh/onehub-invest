// lich-nguon-kho AC-1, AC-2: snapshot do scheduler THẬT (collector/dist) sinh ra được bộ nạp THẬT của pipeline nhận ở bước
// kiểm manifest. S09: gọi docSnapshot (xuất từ import-s09-danh-ba.mjs, không mở DB). S16: chạy import-s16-chi-tiet.mjs với
// DATABASE_URL trỏ cổng đóng — qua hết bước kiểm manifest + sha256 thì lỗi kế là kết nối (ECONNREFUSED), không phải lỗi manifest.
// Đối chứng: sửa schemaVersion trong manifest thành 4 → bộ nạp phải từ chối (chứng probe biết đỏ).
import { mkdtempSync, writeFileSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
const GOC = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const b = spawnSync("npm", ["run", "build"], { cwd: join(GOC, "collector"), encoding: "utf8" });
if (b.status !== 0) { console.log("BUILD LOI"); process.exit(1); }
process.env.CONDUCT_WINDOW = "off";
const { runCollector } = await import(pathToFileURL(join(GOC, "collector/dist/core/scheduler.js")).href);
const city = { id: "vn", name: "VN", country: "vn", center: [0, 0] };
let fail = 0; const ok = (c, m) => { console.log(`${c ? "OK" : "SAI"} ${m}`); if (!c) fail = 1; };
const thu = mkdtempSync(join(tmpdir(), "lnk-nap-"));
try {
  // S09
  const tsv = join(thu, "du-an.tsv"); writeFileSync(tsv, "id\tten\tslug\ttinh\nid-A\tA\ta\tHN\n");
  Object.assign(process.env, { S09_CHANNEL_BASE: "https://channel-fake", S09_QUY_CAN_DU_AN: tsv, S09_EP_INVENTORIES: "/fake-ep", S09_EP_BODY_MAU: '{"pid":[<id>]}' });
  const of = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ code: 200, data: [{ ma: 1 }], meta: { total: 1 } }), { status: 200 });
  const { s09QuyCan } = await import(pathToFileURL(join(GOC, "collector/dist/collectors/s09-quy-can.js")).href);
  await runCollector({ city, collector: s09QuyCan, snapshotRoot: thu, stateDir: thu });
  globalThis.fetch = of;
  const d9 = readdirSync(join(thu, "vn")).find((n) => n.startsWith("vn__s09-danh-ba__"));
  ok(!!d9, "S09 sinh snapshot vn__s09-danh-ba__*");
  const { docSnapshot } = await import(pathToFileURL(join(GOC, "pipeline/import-s09-danh-ba.mjs")).href);
  try { const r = docSnapshot(join(thu, "vn", d9)); ok(r.items.length === 1, `S09 bộ nạp nhận manifest, ${r.items.length} item`); }
  catch (e) { ok(false, `S09 bộ nạp từ chối: ${e.message}`); }
  // đối chứng S09
  const m9 = join(thu, "vn", d9, "manifest.json"); const g9 = JSON.parse(readFileSync(m9, "utf8"));
  writeFileSync(m9, JSON.stringify({ ...g9, schemaVersion: 4 }));
  try { docSnapshot(join(thu, "vn", d9)); ok(false, "đối chứng S09 schema 4 vẫn được nhận"); }
  catch (e) { ok(/chưa hỗ trợ/.test(e.message), `đối chứng S09 schema 4 bị từ chối: ${e.message}`); }
  // S16
  const gia = join(thu, "ego-gia.sh");
  writeFileSync(gia, '#!/bin/sh\nprintf \'%s\\n\' \'{"source":"s16-mngt","sourceId":"p|u1","kind":"mngt-can-chi-tiet","fetchedAt":"2026-12-01T02:00:00Z","meta":{},"payload":{}}\' \'{"xong":true}\' > "$S16_OUT_JSONL"\nexit 0\n', { mode: 0o755 });
  Object.assign(process.env, { S16_THU_MUC: thu, S16_EGO_CMD: gia, S16_BASE: "https://base-fake", S16_COOKIE_NAME: "ck-gia" });
  const { s16ThuocTinh } = await import(pathToFileURL(join(GOC, "collector/dist/collectors/s16-thuoc-tinh.js")).href);
  await runCollector({ city, collector: s16ThuocTinh, snapshotRoot: thu, stateDir: thu });
  const d16 = readdirSync(join(thu, "vn")).find((n) => n.startsWith("vn__s16-thuoc-tinh__"));
  ok(!!d16, "S16 sinh snapshot vn__s16-thuoc-tinh__*");
  const nap16 = () => spawnSync("node", [join(GOC, "pipeline/import-s16-chi-tiet.mjs"), join(thu, "vn", d16)],
    { encoding: "utf8", env: { ...process.env, DATABASE_URL: "postgres://x:x@127.0.0.1:1/oneinvest_suite_probe_lnk" } });
  const r16 = nap16(); const out16 = r16.stdout + r16.stderr;
  ok(/ECONNREFUSED|connect/.test(out16) && !/chưa hỗ trợ|không phải nguồn|checksum sai|không có tệp items/.test(out16),
    "S16 bộ nạp qua kiểm manifest + sha256, dừng ở bước nối DB");
  const m16 = join(thu, "vn", d16, "manifest.json"); const g16 = JSON.parse(readFileSync(m16, "utf8"));
  writeFileSync(m16, JSON.stringify({ ...g16, schemaVersion: 4 }));
  const r16b = nap16();
  ok(/chưa hỗ trợ/.test(r16b.stdout + r16b.stderr), "đối chứng S16 schema 4 bị từ chối");
} finally { rmSync(thu, { recursive: true, force: true }); }
if (!fail) console.log("BO NAP NHAN OK"); process.exit(fail);
