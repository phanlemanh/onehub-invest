#!/usr/bin/env node
// pha.mjs — chiều đỏ của PB16 (AC-9, eval E9d). Chép app (src, tests, cấu hình, plugin lint), data-api/src và CONTEXT.md sang
// thư mục tạm (KHÔNG ghi cây nguồn), cấy một lỗi mỗi ô, rồi chạy tests/khach-api-ops.test.tsx của bản chép trên một cụm PostGIS
// dùng một lần (db/db-thu.sh --chay-trong); ô bo-thuat-ngu chạy test slug route của bản chép.
//   goc                — không đổi: bảy ca PB16 xanh.
//   lo-khoa-audit      — ghi khoá thô vào chi tiết audit của create: AC-2 đỏ «PB16 lộ khoá: ops_audit».
//   admin-cap          — hạ quyền issue_key xuống admin: AC-3 đỏ «PB16 quyền sai: admin issue_key 200».
//   xoay-hai-giao-dich — cấp khoá mới và COMMIT, rồi mới đặt hạn khoá cũ ở giao dịch hai; ca AC-4 cấy lỗi ở bước hai: còn khoá mới mà
//                        khoá cũ chưa có hạn → AC-4 đỏ «PB16 xoay sai: hai giao dịch (500, khoá 1→2, hạn khoá cũ chưa đặt)», không
//                        phải vì lock_timeout. Ô goc chạy cùng lỗi cấy: lùi cả hai bước, xanh.
//   dem-ca-hom-qua     — lượt dùng không lọc ngày: AC-6 đỏ «PB16 lượt dùng sai».
//   ngay-utc, ngay-may — lấy ngày theo UTC hay theo máy chủ DB: AC-6 đỏ ở giờ đóng băng, mọi giờ chạy.
//   bearer-mo          — bearer chung nhận issue_key và bỏ chốt «cần một người»: AC-3 đỏ «PB16 quyền sai: bearer issue_key».
//   trang-mo           — bỏ cổng vai của trang: AC-3 đỏ «PB16 quyền sai: viewer read 200».
//   bo-thuat-ngu       — bỏ Slug URL `api-clients` khỏi CONTEXT.md: test slug route đỏ gọi tên api-clients.
// Mỗi ô một dòng JSON; cuối «pha: đủ 10 ô; cây nguồn không đổi» (thoát 0) hay «pha: ô <tên> sai» (thoát 1); mẫu cấy không khớp
// đúng một chỗ → thoát 2.
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const VUNG = ["app/src", "app/tests", "app/package.json", "app/tsconfig.json", "app/next.config.ts", "app/eslint-plugin-onehub-ui", "data-api/src", "data-api/package.json", "CONTEXT.md", "pipeline/scripts"];
const trangThai = () => execFileSync("git", ["-C", ROOT, "status", "--porcelain", "--untracked-files=all", "--", ...VUNG], { encoding: "utf8" });
const truoc = trangThai();
const KH = "app/src/lib/khach-api.ts";
const OA = "app/src/lib/ops-access.ts";
const RT = "app/src/app/api/v1/ops/api-clients/route.ts";
const CA_TEST = ["PB16-AC-1", "PB16-AC-2", "PB16-AC-3", "PB16-AC-4", "PB16-AC-5", "PB16-AC-6", "PB16-AC-7"];

const O = [
  { o: "goc" },
  { o: "lo-khoa-audit", sua: [[KH, "agreementId: String(ag.rows[0].id), keyId: k.keyId, prefix: k.prefix,", "agreementId: String(ag.rows[0].id), keyId: k.keyId, prefix: k.prefix, key: k.khoa,"]],
    ca: ["PB16-AC-2"], mong: ["PB16 lộ khoá: ops_audit"] },
  { o: "admin-cap", sua: [[OA, '"api_client.issue_key": { vai: "owner", bearer: false },', '"api_client.issue_key": { vai: "admin", bearer: false },']],
    ca: ["PB16-AC-3"], mong: ["PB16 quyền sai: admin issue_key 200"] },
  { o: "xoay-hai-giao-dich", sua: [[KH, "      const k = await khoaMoi(c, clientId, email, null);\n      const h = await c.query(", "      const k = await khoaMoi(c, clientId, email, null);\n      await c.query(\"COMMIT\");\n      await c.query(\"BEGIN\");\n      const h = await c.query("]],
    ca: ["PB16-AC-4"], mong: ["PB16 xoay sai: hai giao dịch (500, khoá 1→2, hạn khoá cũ chưa đặt)"], cam: ["lock timeout", "statement timeout"] },
  { o: "dem-ca-hom-qua", sua: [[KH, " AND d.day = (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date", ""]], ca: ["PB16-AC-6"], mong: ["PB16 lượt dùng sai"] },
  // Phép đo thêm: lấy ngày theo UTC, và lấy ngày của máy chủ DB — đỏ ở mọi giờ chạy nhờ giờ đóng băng.
  { o: "ngay-utc", sua: [[KH, "(now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date", "(now() AT TIME ZONE 'UTC')::date"]], ca: ["PB16-AC-6"], mong: ["PB16 lượt dùng sai: giờ đóng băng 17:00Z 7 ≠ 5", "PB16 lượt dùng sai: giờ đóng băng 23:59Z 7 ≠ 5"] },
  { o: "ngay-may", sua: [[KH, "(now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date", "CURRENT_DATE"]], ca: ["PB16-AC-6"], mong: ["PB16 lượt dùng sai: giờ đóng băng 16:59Z 0 ≠ 7"] },
  { o: "bearer-mo", sua: [[OA, '"api_client.issue_key": { vai: "owner", bearer: false },', '"api_client.issue_key": { vai: "owner", bearer: true },'],
      [RT, '  if (!q.nguoi) return NextResponse.json({ error: "forbidden" }, { status: 403 });\n', ""]],
    ca: ["PB16-AC-3"], mong: ["PB16 quyền sai: bearer issue_key"] },
  { o: "trang-mo", sua: [["app/src/app/ops/api-clients/page.tsx", 'if (!user || !coQuyen(user, "api_client.read")) notFound()', 'if (!user) notFound()']],
    ca: ["PB16-AC-3"], mong: ["PB16 quyền sai: viewer read 200", "PB16 quyền sai: ops read 200"] },
  { o: "bo-thuat-ngu", sua: [["CONTEXT.md", "- Slug URL: `api-clients`\n", ""]], slug: true, mong: ["api-clients"] },
];

function thayMot(s, a, b) {
  return s.split(a).length === 2 ? s.split(a).join(b) : null;
}

const env = { ...process.env };
delete env.DATABASE_URL;
// Trần của từng ô: câu SQL chờ khoá quá 10 s hay chạy quá 60 s thì lỗi; cả ô quá 5 phút thì dừng (db-thu nhận TERM, tự gỡ cụm).
env.PGOPTIONS = "-c lock_timeout=10s -c statement_timeout=60s";
const TRAN_O_MS = 300_000;
let sai = "";
let ma = 0;
for (const o of O) {
  const tam = mkdtempSync(path.join(os.tmpdir(), "pb16-pha-"));
  try {
    for (const p of VUNG) {
      mkdirSync(path.dirname(path.join(tam, p)), { recursive: true });
      cpSync(path.join(ROOT, p), path.join(tam, p), { recursive: true });
    }
    for (const m of ["app", "data-api", "pipeline"]) symlinkSync(path.join(ROOT, m, "node_modules"), path.join(tam, m, "node_modules"));
    for (const [tep, a, b] of o.sua ?? []) {
      const f = path.join(tam, tep);
      const moi = thayMot(readFileSync(f, "utf8"), a, b);
      if (moi === null) { console.log(`pha: không cấy được ô ${o.o} (${tep}: mẫu sửa không khớp đúng một chỗ)`); sai = o.o; ma = 2; break; }
      writeFileSync(f, moi);
    }
    if (ma === 2) break;
    const r = o.slug
      ? spawnSync("node", ["--test", path.join(tam, "app/eslint-plugin-onehub-ui/tests/route-slugs.test.mjs")], { cwd: tam, encoding: "utf8", maxBuffer: 64 << 20, timeout: TRAN_O_MS, killSignal: "SIGTERM" })
      : spawnSync("bash", [path.join(ROOT, "db", "db-thu.sh"), `oneinvest_suite_pb16pha${o.o.replace(/-/g, "")}`, "--chay-trong", "sh", "-c",
          `cd '${path.join(tam, "app")}' && node --import tsx --test --test-reporter=spec --test-concurrency=1 tests/khach-api-ops.test.tsx`],
          { cwd: ROOT, env, encoding: "utf8", maxBuffer: 64 << 20, timeout: TRAN_O_MS, killSignal: "SIGTERM" });
    const ra = `${r.stdout ?? ""}\n${r.stderr ?? ""}`;
    const coCa = (dau, c) => new RegExp(`^\\s*${dau} ${c.replace(/-/g, "\\-")} `, "m").test(ra);
    const dong = { o: o.o, rc: r.status };
    if (r.error?.code === "ETIMEDOUT" || r.signal) { console.log(JSON.stringify({ ...dong, qua_tran: true, dat: false })); sai = o.o; ma = 1; break; }
    let dat;
    if (!o.sua) dat = r.status === 0 && CA_TEST.every((c) => coCa("✔", c));
    else {
      dong.ca_do = (o.ca ?? []).every((c) => coCa("✖", c));
      dong.thieu = o.mong.filter((m) => !ra.includes(m));
      dong.cam = (o.cam ?? []).filter((m) => ra.includes(m));
      dat = r.status !== 0 && dong.ca_do && dong.thieu.length === 0 && dong.cam.length === 0;
    }
    dong.dat = dat;
    console.log(JSON.stringify(dong));
    if (!dat) {
      console.log(ra.split("\n").filter((l) => /^\s*[✔✖] |PB16 |ℹ (pass|fail)|db-thu|Error|api-clients/.test(l)).slice(0, 40).join("\n"));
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
