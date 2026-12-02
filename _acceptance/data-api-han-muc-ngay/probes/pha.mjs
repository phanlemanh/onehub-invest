#!/usr/bin/env node
// pha.mjs — chiều đỏ của PB15 (AC-6 b, eval E6c). Chép data-api sang thư mục tạm (KHÔNG ghi cây nguồn), cấy một lỗi mỗi ô vào
// src/middleware/quota.ts, rồi chạy test/han-muc.test.ts của bản chép trên một cụm PostGIS dùng một lần (db/db-thu.sh --chay-trong).
//   goc         — không đổi: năm ca PB15 xanh.
//   bo-tran     — luôn tăng đếm và cho qua: AC-1 đỏ «PB15 trần sai: lượt 6 200».
//   doc-roi-ghi — bỏ khoá khách, đọc tổng rồi ghi ở hai câu riêng: AC-3 đỏ «PB15 đồng thời vượt trần».
//   bo-khoa-khach — bỏ khoá tư vấn theo khách: AC-3 đỏ «PB15 vượt trần khác khoá».
//   mo-khi-loi  — lỗi đếm cho qua: AC-5 đỏ «PB15 đếm hỏng mà mở: thieu-bang 200».
//   gio-utc     — ngày theo UTC: AC-4 đỏ «PB15 ngày sai».
//   bo-header   — không gắn header hạn mức: AC-2 đỏ «PB15 header sai».
//   dem-ca-429  — lời gọi 429 vẫn tăng calls: AC-1 đỏ «PB15 đếm sai: calls=6».
// Mỗi ô một dòng JSON; cuối «pha: đủ 8 ô; cây nguồn không đổi» (thoát 0) hay «pha: ô <tên> sai» (thoát 1); mẫu cấy không khớp đúng
// một chỗ → thoát 2.
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const VUNG = ["data-api/src", "data-api/test", "data-api/scripts", "data-api/package.json", "data-api/tsconfig.json"];
const trangThai = () => execFileSync("git", ["-C", ROOT, "status", "--porcelain", "--untracked-files=all", "--", ...VUNG], { encoding: "utf8" });
const truoc = trangThai();
const QT = "data-api/src/middleware/quota.ts";
const CA_TEST = ["PB15-AC-1", "PB15-AC-2", "PB15-AC-3", "PB15-AC-4", "PB15-AC-5"];
// Bỏ trần mà giữ tham số $4 trong câu (xoá hẳn $4 làm Postgres không suy được kiểu tham số → 503, ô đỏ sai lý do).
const DIEU_KIEN = [[QT, "SELECT $1, $3::date, 1 FROM khac WHERE khac.n < $4", "SELECT $1, $3::date, 1 FROM khac WHERE khac.n < $4 + 1000000000"], [QT, " WHERE t.calls + (SELECT n FROM khac) < $4\n", " WHERE t.calls + (SELECT n FROM khac) < $4 + 1000000000\n"]];
const KHOA = [QT, "    await c.query(\"SELECT pg_advisory_xact_lock(hashtextextended($1, 15))\", [clientId]);\n", ""];
const DOC_GHI = `    const r0 = await c.query("SELECT coalesce(sum(u.calls),0)::int n FROM api_usage_daily u JOIN api_keys k ON k.id = u.key_id WHERE k.client_id = $1 AND u.day = $2::date", [clientId, ngay]);
    const n = Number(r0.rows[0].n);
    if (n >= tran) { await c.query("COMMIT"); return null; }
    await new Promise((ok) => setTimeout(ok, 5));
    await c.query("INSERT INTO api_usage_daily (key_id, day, calls) VALUES ($1, $2::date, 1) ON CONFLICT (key_id, day) DO UPDATE SET calls = api_usage_daily.calls + 1", [keyId, ngay]);
    await c.query("COMMIT");
    return n + 1;`;

const O = [
  { o: "goc" },
  { o: "bo-tran", sua: DIEU_KIEN, ca: ["PB15-AC-1"], mong: ["PB15 trần sai: lượt 6 200"] },
  { o: "doc-roi-ghi", sua: [KHOA, [QT, "    const r = await c.query(CAU_DEM, [keyId, clientId, ngay, tran]);\n    await c.query(\"COMMIT\");\n    return r.rows[0] ? Number(r.rows[0].tong) : null;", DOC_GHI]],
    ca: ["PB15-AC-3"], mong: ["PB15 đồng thời vượt trần"] },
  // Bỏ khoá + nới cửa sổ chạy đua trong câu (ảnh chụp lấy đầu câu, ngủ 50 ms rồi mới đếm) để ô đỏ ổn định, không tuỳ may rủi.
  { o: "bo-khoa-khach", sua: [KHOA, [QT, "  SELECT coalesce(sum(u.calls), 0)::int AS n\n", "  SELECT coalesce(sum(u.calls), 0)::int + (SELECT 0 FROM pg_sleep(0.05)) AS n\n"]], ca: ["PB15-AC-3"], mong: ["PB15 vượt trần khác khoá"] },
  { o: "mo-khi-loi", sua: [[QT, "    } catch {\n      return c.json(", "    } catch {\n      if (tran) return next();\n      return c.json("]], ca: ["PB15-AC-5"], mong: ["PB15 đếm hỏng mà mở: thieu-bang 200"] },
  { o: "gio-utc", sua: [[QT, "const LECH_VN_MS = 7 * 3600_000;", "const LECH_VN_MS = 0;"]], ca: ["PB15-AC-4"], mong: ["PB15 ngày sai"] },
  { o: "bo-header", sua: [[QT, "    await next();\n    c.header(\"X-RateLimit-Limit\", String(tran));\n    c.header(\"X-RateLimit-Remaining\", String(Math.max(0, tran - tong)));\n", "    await next();\n"]],
    ca: ["PB15-AC-2"], mong: ["PB15 header sai"] },
  { o: "dem-ca-429", sua: [...DIEU_KIEN, [QT, "    return r.rows[0] ? Number(r.rows[0].tong) : null;", "    return r.rows[0] && Number(r.rows[0].tong) <= tran ? Number(r.rows[0].tong) : null;"]],
    ca: ["PB15-AC-1"], mong: ["PB15 đếm sai: calls=6"] },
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
  const tam = mkdtempSync(path.join(os.tmpdir(), "pb15-pha-"));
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
    const r = spawnSync("bash", [path.join(ROOT, "db", "db-thu.sh"), `oneinvest_suite_pb15pha${k}`, "--chay-trong", "sh", "-c",
      `cd '${path.join(tam, "data-api")}' && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/han-muc.test.ts`],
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
      console.log(ra.split("\n").filter((l) => /^\s*[✔✖] |PB15 |ℹ (pass|fail)|db-thu|Error/.test(l)).slice(0, 40).join("\n"));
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
