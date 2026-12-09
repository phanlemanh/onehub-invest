#!/usr/bin/env node
// hai-chieu.mjs — hồ sơ ci-main-do-sau-pb16-pb18: ma trận hai chiều trên cùng tệp cho hai chỗ sửa main đỏ, KHÔNG chạm DB.
// Ma trận viết trước (6 ô), mỗi ô một dòng JSON rồi dòng tổng «hai-chieu: đủ 6 ô» (thoát 0) hoặc «hai-chieu: N ô sai» (thoát 1).
//   pb16-khong-db   bản sửa, không DATABASE_URL        → thoát 0, 7 ca bỏ qua «# cần DATABASE_URL trỏ DB thử», 0 đỏ
//   pb16-db-la      bản sửa, DATABASE_URL không phải DB thử → thoát ≠ 0, «PB16 từ chối chạy» (rào cũ giữ nguyên)
//   pb16-ban-cu     bản main 7180644e, không DATABASE_URL  → thoát ≠ 0, «PB16 từ chối chạy» (đúng ca CI đỏ)
//   pb5-hien-tai    bộ soát PB5 trên data-api/ hiện tại → 0 cụm ngoài định danh đã biết, 0 tên tệp
//   pb5-ban-cu      bốn tệp data-api của main 7180644e → đúng 8 cụm, đều S03: 3 chu-thich + 5 chuoi
//   pb5-mot-cho     lien-he.ts hiện tại, cấy lại tên S03 vào đúng chú thích đã sửa → đúng 1 cụm S03 chu-thich
// Không in tên nguồn thật: bộ soát chỉ trả mã S0x; tên cấy lấy lúc chạy từ db/migrations.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { quet } from "../../../scripts/data-api-ten-nguon.mjs";
import { sourceRegistrySeeds } from "../../../scripts/lib/tier-a-source-names.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const GOC_MAIN = "7180644e28da2d524bb8b61abb79c94da76e5e4f";
const TEP_PB16 = "app/tests/khach-api-ops.test.tsx";
const TEP_PB18 = ["data-api/CLAUDE.md", "data-api/src/contract/listing.ts", "data-api/src/lib/lien-he.ts", "data-api/test/lien-he-nguoi-ban.test.ts"];
const LY_DO = "# cần DATABASE_URL trỏ DB thử";
const entries = sourceRegistrySeeds(ROOT);

const gitShow = (rel) => {
  const r = spawnSync("git", ["show", `${GOC_MAIN}:${rel}`], { cwd: ROOT, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`hai-chieu: không đọc được ${rel} ở ${GOC_MAIN}`);
  return r.stdout;
};
function chayPb16(rel, env) {
  const e = { ...process.env, ...env };
  if (!("DATABASE_URL" in env)) delete e.DATABASE_URL;
  delete e.CI;
  const r = spawnSync(process.execPath, ["--import", "tsx", "--test", rel.replace(/^app\//, "")], { cwd: path.join(ROOT, "app"), env: e, encoding: "utf8", timeout: 120_000 });
  return { rc: r.status, ra: `${r.stdout}\n${r.stderr}` };
}
const so = (ra, k) => Number((ra.match(new RegExp(`^ℹ ${k} (\\d+)$`, "m")) ?? [])[1] ?? NaN);
const ngoaiBiet = (kq) => kq.cum.filter((c) => !c.hop_le);

const o = [];
function ghi(ten, dung, chiTiet) { o.push({ o: ten, dung, ...chiTiet }); console.log(JSON.stringify({ o: ten, dung, ...chiTiet })); }

// pb16-khong-db
{
  const { rc, ra } = chayPb16(TEP_PB16, {});
  const lyDo = ra.split("\n").filter((l) => l.startsWith("﹣ PB16-AC-") && l.includes(LY_DO)).length;
  ghi("pb16-khong-db", rc === 0 && so(ra, "skipped") === 7 && so(ra, "fail") === 0 && so(ra, "pass") === 0 && lyDo === 7, { rc, skipped: so(ra, "skipped"), fail: so(ra, "fail"), ly_do: lyDo });
}
// pb16-db-la
{
  const { rc, ra } = chayPb16(TEP_PB16, { DATABASE_URL: "postgres://u:p@127.0.0.1:1/oneinvest" });
  ghi("pb16-db-la", rc !== 0 && ra.includes("PB16 từ chối chạy"), { rc, tu_choi: ra.includes("PB16 từ chối chạy") });
}
// pb16-ban-cu — bản main đặt cạnh tệp thật (import tương đối), xoá trong finally
{
  const tam = `app/tests/.cimd-cu-${process.pid}.test.tsx`;
  try {
    writeFileSync(path.join(ROOT, tam), gitShow(TEP_PB16));
    const { rc, ra } = chayPb16(tam, {});
    ghi("pb16-ban-cu", rc !== 0 && ra.includes("PB16 từ chối chạy"), { rc, tu_choi: ra.includes("PB16 từ chối chạy") });
  } finally { rmSync(path.join(ROOT, tam), { force: true }); }
}
// pb5-hien-tai
{
  const kq = quet(ROOT, { entries });
  const n = ngoaiBiet(kq);
  ghi("pb5-hien-tai", n.length === 0 && kq.tenTep.length === 0 && kq.soTep > 0, { so_tep: kq.soTep, ngoai_biet: n.length, ten_tep: kq.tenTep.length });
}
// pb5-ban-cu và pb5-mot-cho — cây tạm ngoài kho, chỉ các tệp cần soát
const tmp = mkdtempSync(path.join(os.tmpdir(), "cimd-"));
try {
  for (const rel of TEP_PB18) { mkdirSync(path.join(tmp, path.dirname(rel)), { recursive: true }); writeFileSync(path.join(tmp, rel), gitShow(rel)); }
  const kq = quet(tmp, { entries, files: TEP_PB18 });
  const n = ngoaiBiet(kq);
  const dem = (l) => n.filter((c) => c.loai === l).length;
  ghi("pb5-ban-cu", n.length === 8 && n.every((c) => c.code === "S03") && dem("chu-thich") === 3 && dem("chuoi") === 5, { ngoai_biet: n.length, ma: [...new Set(n.map((c) => c.code))], chu_thich: dem("chu-thich"), chuoi: dem("chuoi") });

  const s03 = entries.find((e) => e.code === "S03");
  const rel = "data-api/src/lib/lien-he.ts";
  const hien = readFileSync(path.join(ROOT, rel), "utf8");
  const cay = hien.replace("giới tính, mã tài khoản nhắn tin) không bao giờ", `giới tính, mã ${s03.realName}) không bao giờ`);
  if (cay === hien) throw new Error("hai-chieu: không cấy được — chú thích lien-he.ts đã đổi");
  writeFileSync(path.join(tmp, rel), cay);
  const n2 = ngoaiBiet(quet(tmp, { entries, files: [rel] }));
  ghi("pb5-mot-cho", n2.length === 1 && n2[0].code === "S03" && n2[0].loai === "chu-thich", { ngoai_biet: n2.length, ma: n2.map((c) => c.code), loai: n2.map((c) => c.loai) });
} finally { rmSync(tmp, { recursive: true, force: true }); }

const sai = o.filter((x) => !x.dung);
if (o.length !== 6) { console.log(`hai-chieu: thiếu ô (${o.length}/6)`); process.exit(1); }
if (sai.length) { console.log(`hai-chieu: ${sai.length} ô sai: ${sai.map((x) => x.o).join(", ")}`); process.exit(1); }
console.log("hai-chieu: đủ 6 ô");
