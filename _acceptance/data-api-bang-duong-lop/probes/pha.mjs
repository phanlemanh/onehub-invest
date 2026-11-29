#!/usr/bin/env node
// pha.mjs — chiều đỏ của PB12 (AC-4, eval E4). Chép data-api/ sang thư mục tạm của hệ thống (KHÔNG ghi cây nguồn),
// chạy test/bang-duong-lop.test.ts trên bản chép ở từng ô, mỗi ô một DB thử riêng (db/db-thu.sh --chay):
//   goc        — không đổi: mọi ca PB12 xanh.
//   bo-dong    — xoá dòng GET /v1/coverage khỏi bảng: AC-1 «đường chưa khai lớp», AC-2 «đường đã khai bị đóng».
//   thua       — thêm dòng GET /v1/khong-mount: AC-1 «bảng có đường không mount».
//   doi-lop    — GET /v1/listings L2 → L0: AC-1 «lớp sai», AC-3 «openapi lớp sai: /v1/listings».
//   bo-chot    — middleware cho route chưa khai đi qua: AC-2 «đường lạ không đóng» ở hai đường cấy.
//   bo-gan     — app.ts thôi gắn middleware lớp: AC-2 «đường lạ không đóng» ở hai đường cấy.
//   dao-thu-tu — middleware lớp gắn trước auth: AC-2 «khoá sai không bị chặn trước bảng lớp» ở hai đường cấy.
//   bo-in      — /openapi.json thôi in x-data-layer: AC-3 «openapi thiếu lớp» ở đủ 12 path.
// In mỗi ô một dòng JSON, cuối «pha: đủ <n> ô; cây nguồn data-api/ không đổi» (thoát 0) hoặc «pha: ô <tên> sai» (thoát 1);
// không cấy được → thoát 2. Cuối lượt soát `git status --porcelain data-api` không đổi so đầu lượt.
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const trangThai = () => execFileSync("git", ["-C", ROOT, "status", "--porcelain", "--untracked-files=all", "--", "data-api"], { encoding: "utf8" });
const truoc = trangThai();
const re = (s) => new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));

const BANG = "src/contract/route-layers.ts";
const MW = "src/middleware/route-layer.ts";
const APP = "src/app.ts";
const CAY = ["/v1/pb12-cay (", "/v1/pb12-cay-all/x ("];
const PATHS = ["/health", "/v1/markets", "/v1/markets/{id}", "/v1/markets/{id}/submarkets", "/v1/listings", "/v1/listings/{listingKey}",
  "/v1/price-stats", "/v1/coverage", "/v1/properties", "/v1/properties/lookup", "/v1/properties/{universalPropertyId}",
  "/v1/properties/{universalPropertyId}/units/{unitKey}"];

const O = [
  { o: "goc" },
  { o: "bo-dong", tep: BANG, a: `  "GET /v1/coverage": "L1",\n`, b: "", ca: ["PB12-AC-1", "PB12-AC-2"],
    mong: [re("PB12 đường chưa khai lớp: GET /v1/coverage"), re("PB12 đường đã khai bị đóng: GET /v1/coverage")] },
  { o: "thua", tep: BANG, a: `  "GET /v1/coverage": "L1",\n`, b: `  "GET /v1/coverage": "L1",\n  "GET /v1/khong-mount": "L2",\n`, ca: ["PB12-AC-1"],
    mong: [re("PB12 bảng có đường không mount: GET /v1/khong-mount")] },
  { o: "doi-lop", tep: BANG, a: `  "GET /v1/listings": "L2",`, b: `  "GET /v1/listings": "L0",`, ca: ["PB12-AC-1", "PB12-AC-3"],
    mong: [re("PB12 lớp sai: GET /v1/listings L0 ≠ L2"), /PB12 openapi lớp sai: \/v1\/listings$/m] },
  { o: "bo-chot", tep: MW, a: `if (lop === undefined) return c.json({ error: { ...ROUTE_LAYER_NOT_DECLARED } }, 503);`,
    b: `if (lop === undefined) return next();`, ca: ["PB12-AC-2"], mong: CAY.map((d) => re(`PB12 đường lạ không đóng: ${d}`)) },
  { o: "bo-gan", tep: APP, a: `app.use("*", routeLayer);`, b: `void routeLayer;`, ca: ["PB12-AC-2"],
    mong: CAY.map((d) => re(`PB12 đường lạ không đóng: ${d}`)) },
  { o: "dao-thu-tu", tep: APP, a: `app.use("*", auth);\n`, b: `app.use("*", routeLayer);\napp.use("*", auth);\n`, ca: ["PB12-AC-2"],
    mong: CAY.map((d) => re(`PB12 khoá sai không bị chặn trước bảng lớp: ${d}`)) },
  { o: "bo-in", tep: APP, a: `[p, { ...v, "x-data-layer": lopCuaPathOpenapi(p) }]`, b: `[p, { ...v }]`, ca: ["PB12-AC-3"],
    mong: PATHS.map((p) => new RegExp(`PB12 openapi thiếu lớp: ${p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m")),
    dem: { re: /PB12 openapi thiếu lớp: [^\s',]+/g, n: 12 } },
];

const env = { ...process.env };
delete env.DATABASE_URL; // db-thu.sh dựng DB riêng cho từng ô
delete env.TEST_DATABASE_URL_ADMIN;

let sai = "";
let ma = 0;
for (const o of O) {
  const tam = mkdtempSync(path.join(os.tmpdir(), "pb12-pha-"));
  try {
    for (const p of ["src", "test", "api", "package.json", "tsconfig.json"]) cpSync(path.join(ROOT, "data-api", p), path.join(tam, p), { recursive: true });
    symlinkSync(path.join(ROOT, "data-api", "node_modules"), path.join(tam, "node_modules"));
    if (o.tep) {
      const f = path.join(tam, o.tep);
      const s = readFileSync(f, "utf8");
      if (s.split(o.a).length !== 2) { console.log(`pha: không cấy được ở ${o.tep} (chuỗi gốc gặp ${s.split(o.a).length - 1} lần)`); sai = o.o; ma = 2; break; }
      writeFileSync(f, s.replace(o.a, o.b));
    }
    const r = spawnSync("bash", [path.join(ROOT, "db", "db-thu.sh"), `oneinvest_suite_dapi_pb12${o.o.replace(/-/g, "")}`, "--chay", "sh", "-c",
      `cd '${tam}' && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/bang-duong-lop.test.ts`],
      { cwd: ROOT, env, encoding: "utf8", maxBuffer: 64 << 20 });
    const ra = `${r.stdout ?? ""}\n${r.stderr ?? ""}`;
    const fail = Number(/^ℹ fail (\d+)/m.exec(ra)?.[1] ?? -1);
    const dong = { o: o.o, rc: r.status, fail };
    let dat;
    if (!o.tep) dat = r.status === 0 && fail === 0 && ["PB12-AC-1", "PB12-AC-2", "PB12-AC-3", "PB12-AC-5"].every((c) => new RegExp(`^\\s*✔ ${c} `, "m").test(ra));
    else {
      dong.ca_do = o.ca.every((c) => new RegExp(`^\\s*✖ ${c} `, "m").test(ra));
      dong.thieu = o.mong.filter((x) => !x.test(ra)).map(String);
      if (o.dem) dong.dem = new Set(ra.match(o.dem.re) ?? []).size;
      dat = r.status !== 0 && dong.ca_do && !dong.thieu.length && (!o.dem || dong.dem === o.dem.n);
    }
    dong.dat = dat;
    console.log(JSON.stringify(dong));
    if (!dat) {
      console.log(ra.split("\n").filter((l) => /^\s*[✔✖] |PB12 |ℹ (tests|pass|fail)|db-thu|Error/.test(l)).slice(0, 30).join("\n"));
      sai = o.o; ma = 1;
    }
  } finally {
    rmSync(tam, { recursive: true, force: true });
  }
  if (sai) break;
}
if (trangThai() !== truoc) { console.log("pha: probe để tạo phẩm trong cây nguồn data-api/"); ma = ma || 1; sai = sai || "cay-nguon"; }
if (sai) { console.log(`pha: ô ${sai} sai`); process.exitCode = ma; }
else console.log(`pha: đủ ${O.length} ô; cây nguồn data-api/ không đổi`);
