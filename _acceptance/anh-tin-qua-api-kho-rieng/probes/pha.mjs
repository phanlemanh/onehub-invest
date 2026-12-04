#!/usr/bin/env node
// pha.mjs — chiều đỏ của PB4 (AC-5, eval E5). Chép data-api/ sang thư mục tạm của hệ thống (KHÔNG ghi cây nguồn), chạy
// test/anh-kho-rieng.test.ts trên bản chép ở tám ô, mỗi ô một DB thử riêng (db/db-thu.sh --chay):
//   goc        — không đổi: bốn ca PB4 xanh.
//   bo-khoa    — bỏ kiểm mẫu object_key: PB4-AC-2 đỏ «PB4 dòng hỏng lọt».
//   url-nguon  — dựng mediaUrl từ media.media_url thay vì từ bảng ánh xạ: PB4-AC-2 đỏ «PB4 lọt host nguồn».
//   mang-rong  — trả [] thay null cho tin không ánh xạ: PB4-AC-1 đỏ «PB4 ảnh <listingKey> … ≠ null (tin không ánh xạ)».
//   bo-bang    — bỏ kiểm có bảng media_public: PB4-AC-3 đỏ «PB4 ô môi trường a».
//   bo-goc     — bỏ kiểm MEDIA_PUBLIC_BASE_URL (gốc thiếu thì dùng chuỗi rỗng): PB4-AC-3 đỏ «PB4 ô môi trường b».
//   bo-https   — bỏ kiểm gốc phải https: PB4-AC-3 đỏ «PB4 ô môi trường c».
//   bo-query   — bỏ kiểm gốc không có query: PB4-AC-3 đỏ «PB4 ô môi trường d».
// In mỗi ô một dòng JSON, cuối «pha: đủ 8 ô; cây nguồn data-api/ không đổi» (thoát 0) hoặc «pha: ô <tên> sai» (thoát 1);
// không cấy được (mẫu sửa không khớp mã) → thoát 2 gọi tên ô. Cuối lượt soát `git status --porcelain data-api` không đổi.
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const trangThai = () => execFileSync("git", ["-C", ROOT, "status", "--porcelain", "--untracked-files=all", "--", "data-api"], { encoding: "utf8" });
const truoc = trangThai();
const LIB = "src/lib/anh-kho-rieng.ts";
const ROUTE = "src/routes/listings.ts";
const KIEM_KHOA = ["    if (!khoaHopLe(k)) continue;\n", ""];
const CA = ["PB4-AC-1", "PB4-AC-2", "PB4-AC-3", "PB4-AC-4"];

const O = [
  { o: "goc" },
  { o: "bo-khoa", ca: ["PB4-AC-2"], sua: [[LIB, ...KIEM_KHOA]], mong: ["PB4 dòng hỏng lọt:"] },
  { o: "url-nguon", ca: ["PB4-AC-2"], sua: [
      [LIB, "       FROM media_public m\n",
        "       FROM (SELECT media_key, originating_system_name, resource_record_key, media_order, media_url AS object_key,\n" +
        "                    NULL::int AS image_width, NULL::int AS image_height FROM media) m\n"],
      [LIB, ...KIEM_KHOA],
      [LIB, "    const url = dungUrl(g, k);\n", "    const url: string | null = k;\n"]],
    mong: ["PB4 lọt host nguồn:"] },
  { o: "mang-rong", ca: ["PB4-AC-1"], sua: [[ROUTE, "    media: anh && anh.length ? anh : null,\n", "    media: anh ?? [],\n"]],
    mong: ["≠ null (tin không ánh xạ)"] },
  { o: "bo-bang", ca: ["PB4-AC-3"], sua: [[LIB, "  if (g === null || !(await coBangAnh())) return ra;\n", "  if (g === null) return ra;\n"]],
    mong: ["PB4 ô môi trường a:"] },
  { o: "bo-goc", ca: ["PB4-AC-3"], sua: [
      [LIB, "  if (!v) return null;\n", "  if (!v) return \"\";\n"],
      [LIB, "  if (g === null || !(await coBangAnh())) return ra;\n", "  if (!(await coBangAnh())) return ra;\n"]],
    mong: ["PB4 ô môi trường b:"] },
  { o: "bo-https", ca: ["PB4-AC-3"], sua: [[LIB, "  if (u.protocol !== \"https:\") return null;\n", ""]], mong: ["PB4 ô môi trường c:"] },
  { o: "bo-query", ca: ["PB4-AC-3"], sua: [[LIB, "  if (u.search || u.hash || v.includes(\"?\") || v.includes(\"#\")) return null;\n", ""]],
    mong: ["PB4 ô môi trường d:"] },
];

const env = { ...process.env };
delete env.DATABASE_URL;
delete env.MEDIA_PUBLIC_BASE_URL;
let sai = "";
let ma = 0;
for (const o of O) {
  const tam = mkdtempSync(path.join(os.tmpdir(), "pb4-pha-"));
  try {
    for (const p of ["src", "test", "api", "package.json", "tsconfig.json"]) cpSync(path.join(ROOT, "data-api", p), path.join(tam, p), { recursive: true });
    symlinkSync(path.join(ROOT, "data-api", "node_modules"), path.join(tam, "node_modules"));
    for (const [tep, a, b] of o.sua ?? []) {
      const f = path.join(tam, tep);
      const s = readFileSync(f, "utf8");
      if (s.split(a).length !== 2) { console.log(`pha: không cấy được ô ${o.o} (${tep}: chuỗi gốc gặp ${s.split(a).length - 1} lần)`); sai = o.o; ma = 2; break; }
      writeFileSync(f, s.replace(a, b));
    }
    if (ma === 2) break;
    const r = spawnSync("bash", [path.join(ROOT, "db", "db-thu.sh"), `oneinvest_suite_dapi_pb4${o.o.replace(/-/g, "")}`, "--chay", "sh", "-c",
      `cd '${tam}' && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/anh-kho-rieng.test.ts`],
      { cwd: ROOT, env, encoding: "utf8", maxBuffer: 64 << 20 });
    const ra = `${r.stdout ?? ""}\n${r.stderr ?? ""}`;
    const fail = Number(/^ℹ fail (\d+)/m.exec(ra)?.[1] ?? -1);
    const dong = { o: o.o, rc: r.status, fail };
    let dat;
    if (!o.sua) dat = r.status === 0 && fail === 0 && CA.every((c) => new RegExp(`^\\s*✔ ${c} `, "m").test(ra));
    else {
      dong.ca_do = o.ca.every((c) => new RegExp(`^\\s*✖ ${c} `, "m").test(ra));
      dong.thieu = o.mong.filter((m) => !ra.includes(m));
      dat = r.status !== 0 && dong.ca_do && dong.thieu.length === 0;
    }
    dong.dat = dat;
    console.log(JSON.stringify(dong));
    if (!dat) {
      console.log(ra.split("\n").filter((l) => /^\s*[✔✖] |PB4 |ℹ (tests|pass|fail)|db-thu|Error/.test(l)).slice(0, 30).join("\n"));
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
