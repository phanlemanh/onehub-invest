#!/usr/bin/env node
// pha.mjs — chiều đỏ của PB14 (AC-9, eval E9). Chép data-api (src, test, scripts, cấu hình) sang thư mục tạm của hệ thống (KHÔNG ghi
// cây nguồn), cấy một lỗi mỗi ô, rồi chạy test/khoa-khach.test.ts + test/auth-dong.test.ts của bản chép trên một cụm PostGIS dùng một
// lần (db/db-thu.sh --chay-trong, dựng từ migration của kho — có 141). Mười một ô:
//   goc          — không đổi: mọi ca PB14 xanh.
//   bo-thu-hoi   — bỏ `revoked_at IS NULL`: AC-3 đỏ «PB14 khoá không dùng được vẫn qua: thu-hoi».
//   bo-het-han   — bỏ điều kiện expires_at: AC-3 đỏ «… vẫn qua: qua-han».
//   bo-hieu-luc  — bỏ valid_from/valid_to của thoả thuận: AC-3 đỏ «PB14 thoả thuận sai: dong».
//   bo-lop       — layerGrant luôn cho qua: AC-2 đỏ «PB14 lớp sai: L0 GET /v1/listings 200».
//   chan-sau     — layerGrant chạy handler rồi mới đổi phản hồi thành 403: AC-2 đỏ «PB14 handler chạy khi 403».
//   nuot-loi     — lỗi tra khoá rơi về cho qua: AC-5 đỏ «PB14 kho khoá hỏng mà mở: thieu-bang 200».
//   dem-lau      — KHOA_DEM_MS = 120.000: AC-4 đỏ «PB14 thu hồi quá 60 s».
//   so-chuoi     — so DATA_API_KEYS chạy trước kiểm cấu hình: AC-6 đỏ «PB14 môi trường sai: production/VERCEL-vắng/AUTH-vắng/KEYS=có Bearer 200».
//   bo-khach-tat — bỏ `c.status = 'active'`: AC-3 đỏ «… vẫn qua: khach-disabled».
//   in-khoa      — middleware console.log khoá: AC-7 đỏ «PB14 lộ khoá: console.log trong tiến trình».
// Mỗi ô một dòng JSON; cuối «pha: đủ 11 ô; cây nguồn không đổi» (thoát 0) hay «pha: ô <tên> sai» (thoát 1); mẫu cấy không khớp đúng
// một chỗ → thoát 2 gọi tên ô.
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const VUNG = ["data-api/src", "data-api/test", "data-api/scripts", "data-api/package.json", "data-api/tsconfig.json"];
const trangThai = () => execFileSync("git", ["-C", ROOT, "status", "--porcelain", "--untracked-files=all", "--", ...VUNG], { encoding: "utf8" });
const truoc = trangThai();
const AUTH = "data-api/src/middleware/auth.ts";
const LG = "data-api/src/middleware/layer-grant.ts";
const CA_TEST = ["PB14-AC-1", "PB14-AC-2", "PB14-AC-3", "PB14-AC-4", "PB14-AC-5", "PB14-AC-8", "PB14-AC-7", "PB14-AC-6", "PB14-AC-6b", "PB14-AC-6c", "PB14-AC-6d"];

const O = [
  { o: "goc" },
  { o: "bo-thu-hoi", sua: [[AUTH, "   AND k.revoked_at IS NULL\n", ""]], ca: ["PB14-AC-3"], mong: ["PB14 khoá không dùng được vẫn qua: thu-hoi"] },
  { o: "bo-het-han", sua: [[AUTH, "   AND (k.expires_at IS NULL OR k.expires_at > now())\n", ""]], ca: ["PB14-AC-3"], mong: ["PB14 khoá không dùng được vẫn qua: qua-han"] },
  { o: "bo-hieu-luc", sua: [[AUTH, " AND x.valid_from <= now() AND (x.valid_to IS NULL OR x.valid_to > now())", ""]], ca: ["PB14-AC-3"], mong: ["PB14 thoả thuận sai: dong"] },
  { o: "bo-lop", sua: [[LG, "if (!k.layers.includes(lop)) {", "if (false) {"]], ca: ["PB14-AC-2"], mong: ["PB14 lớp sai: L0 GET /v1/listings 200"] },
  { o: "chan-sau", sua: [[LG, /  if \(!k\.layers\.includes\(lop\)\) \{[\s\S]*?\n  \}\n/,
      "  if (!k.layers.includes(lop)) {\n    await next();\n    c.res = c.json({ error: { code: LAYER_NOT_GRANTED, message: \"x\" } }, 403);\n    return;\n  }\n"]],
    ca: ["PB14-AC-2"], mong: ["PB14 handler chạy khi 403"] },
  { o: "nuot-loi", sua: [[AUTH, "      } catch (e) {\n        const code = e instanceof KeyStoreError", "      } catch (e) {\n        if (e) return next();\n        const code = e instanceof KeyStoreError"]],
    ca: ["PB14-AC-5"], mong: ["PB14 kho khoá hỏng mà mở: thieu-bang 200"] },
  { o: "dem-lau", sua: [[AUTH, "export const KHOA_DEM_MS = 30_000;", "export const KHOA_DEM_MS = 120_000;"]], ca: ["PB14-AC-4"], mong: ["PB14 thu hồi quá 60 s"] },
  { o: "so-chuoi", sua: [[AUTH, "    const mode = authMode();\n",
      "    const ek = (process.env.DATA_API_KEYS ?? \"\").split(\",\").map((x) => x.trim()).filter(Boolean);\n    if (ek.includes((c.req.header(\"authorization\") ?? \"\").replace(/^Bearer /, \"\"))) return next();\n    const mode = authMode();\n"]],
    ca: ["PB14-AC-6"], mong: ["PB14 môi trường sai: production/VERCEL-vắng/AUTH-vắng/KEYS=có Bearer 200"] },
  { o: "bo-khach-tat", sua: [[AUTH, "\n   AND c.status = 'active'`", "`"]], ca: ["PB14-AC-3"], mong: ["PB14 khoá không dùng được vẫn qua: khach-disabled"] },
  { o: "in-khoa", sua: [[AUTH, "    if (!khoa) return c.json(", "    console.log(\"khoa nhan\", khoa);\n    if (!khoa) return c.json("]], ca: ["PB14-AC-7"], mong: ["PB14 lộ khoá: console.log trong tiến trình"] },
];

function thayMot(s, a, b) {
  if (typeof a === "string") return s.split(a).length === 2 ? s.split(a).join(b) : null;
  const g = new RegExp(a.source, a.flags.includes("g") ? a.flags : `${a.flags}g`);
  return [...s.matchAll(g)].length === 1 ? s.replace(a, () => b) : null;
}

const env = { ...process.env };
delete env.DATABASE_URL;
let sai = "";
let ma = 0;
for (const o of O) {
  const tam = mkdtempSync(path.join(os.tmpdir(), "pb14-pha-"));
  try {
    for (const p of VUNG) {
      mkdirSync(path.dirname(path.join(tam, p)), { recursive: true });
      cpSync(path.join(ROOT, p), path.join(tam, p), { recursive: true });
    }
    symlinkSync(path.join(ROOT, "data-api", "node_modules"), path.join(tam, "data-api", "node_modules"));
    for (const [tep, a, b] of o.sua ?? []) {
      const f = path.join(tam, tep);
      const moi = thayMot(readFileSync(f, "utf8"), a, b);
      if (moi === null) { console.log(`pha: không cấy được ô ${o.o} (${tep}: mẫu sửa không khớp đúng một chỗ)`); sai = o.o; ma = 2; break; }
      writeFileSync(f, moi);
    }
    if (ma === 2) break;
    const k = o.o.replace(/-/g, "");
    const r = spawnSync("bash", [path.join(ROOT, "db", "db-thu.sh"), `oneinvest_suite_pb14pha${k}`, "--chay-trong", "sh", "-c",
      `cd '${path.join(tam, "data-api")}' && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/khoa-khach.test.ts test/auth-dong.test.ts`],
      { cwd: ROOT, env, encoding: "utf8", maxBuffer: 64 << 20 });
    const ra = `${r.stdout ?? ""}\n${r.stderr ?? ""}`;
    const coCa = (dau, c) => new RegExp(`^\\s*${dau} ${c.replace(/[-]/g, "\\-")} `, "m").test(ra);
    const dong = { o: o.o, rc: r.status };
    let dat;
    if (!o.sua) dat = r.status === 0 && CA_TEST.every((c) => coCa("✔", c));
    else {
      dong.ca_do = o.ca.every((c) => coCa("✖", c));
      dong.thieu = o.mong.filter((m) => !ra.includes(m));
      dat = r.status !== 0 && dong.ca_do && dong.thieu.length === 0;
    }
    dong.dat = dat;
    console.log(JSON.stringify(dong));
    if (!dat) {
      console.log(ra.split("\n").filter((l) => /^\s*[✔✖] |PB14 |ℹ (pass|fail)|db-thu|Error/.test(l)).slice(0, 40).join("\n"));
      sai = o.o; ma = 1;
    }
  } finally {
    rmSync(tam, { recursive: true, force: true });
  }
  if (sai) break;
}
if (trangThai() !== truoc) { console.log("pha: probe để tạo phẩm trong cây nguồn"); ma = ma || 1; sai = sai || "cay-nguon"; }
if (sai) { console.log(`pha: ô ${sai} sai`); process.exitCode = ma; }
else console.log(`pha: đủ ${O.length} ô; cây nguồn không đổi`);
