#!/usr/bin/env node
// bay-ca.mjs — điều kiện để bảy ca PB16 được nhường trong suite chung (GS 03/12): chạy tests/khach-api-ops.test.tsx trên cụm dùng
// một lần có 141, đòi ĐÚNG TÊN bảy ca dưới đây đều xanh, pass ≥ 7, skipped = 0, fail = 0. Thiếu bảng, thiếu ca, đổi tên, ca bị bỏ qua
// → thoát 1. `--tu-kiem`: không chạm DB, chấm năm bản in giả (một xanh, bốn hỏng) — bộ chấm phải nhận đúng từng bản.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
export const BAY_CA = {
  E1: "PB16-AC-1 tạo khách nội bộ đầu tiên, ô đếm, mặc định, đầu vào sai",
  E2: "PB16-AC-2 khoá hiện một lần, audit bảy hành động",
  E3: "PB16-AC-3 vai × hành động 5 × 8",
  E4: "PB16-AC-4 thu hồi, xoay, khoá của khách khác",
  E5: "PB16-AC-5 sửa thoả thuận và đầu vào sai",
  E6: "PB16-AC-6 lượt dùng hôm nay, tắt và bật khách",
  E7: "PB16-AC-7 kho chưa dựng",
};
function cham(ra) {
  const loi = [];
  for (const [e, ten] of Object.entries(BAY_CA)) {
    if (!ra.split("\n").some((l) => l.startsWith(`✔ ${ten} (`) && !l.includes("# "))) loi.push(`${e} không xanh: ${ten}`);
  }
  const so = (k) => Number((ra.match(new RegExp(`^ℹ ${k} (\\d+)$`, "m")) ?? [])[1] ?? NaN);
  if (!(so("pass") >= 7)) loi.push(`pass ${so("pass")} < 7`);
  for (const k of ["fail", "skipped", "cancelled", "todo"]) if (so(k) !== 0) loi.push(`${k} ${so(k)} ≠ 0`);
  return loi;
}
if (process.argv.includes("--tu-kiem")) {
  const dong = Object.values(BAY_CA).map((t) => `✔ ${t} (1.5ms)`);
  const ket = (p, s, f = 0) => `ℹ pass ${p}\nℹ fail ${f}\nℹ cancelled 0\nℹ skipped ${s}\nℹ todo 0`;
  const ban = [
    ["xanh", [...dong, ket(7, 0)], 0],
    ["thieu-ca", [...dong.slice(1), ket(7, 0)], 1],
    ["doi-ten", [dong[0].replace("đầu tiên", "thứ hai"), ...dong.slice(1), ket(7, 0)], 1],
    ["bo-qua", [...dong.slice(0, 6), `﹣ ${BAY_CA.E7} (0.1ms) # chưa có 141`, ket(6, 1)], 1],
    ["khong-chay-gi", [""], 1],
  ];
  const sai = ban.filter(([, d, mong]) => (cham(d.join("\n")).length ? 1 : 0) !== mong).map(([t]) => t);
  console.log(sai.length ? `bay-ca tự kiểm SAI: ${sai.join(", ")}` : "bay-ca tự kiểm: 5/5 bản đúng");
  process.exit(sai.length ? 1 : 0);
}
const env = { ...process.env };
delete env.ONEHUB_SUITE_CHUNG; // còn biến này thì ca được phép nhường — ở đây không
delete env.DATABASE_URL;
const r = spawnSync("bash", [path.join(ROOT, "db", "db-thu.sh"), "oneinvest_suite_pb16", "--chay-trong", "sh", "-c",
  "cd app && node --import tsx --test --test-reporter=spec --test-concurrency=1 tests/khach-api-ops.test.tsx"],
  { cwd: ROOT, env, encoding: "utf8", maxBuffer: 64 << 20, timeout: 600_000, killSignal: "SIGTERM" });
const ra = `${r.stdout ?? ""}\n${r.stderr ?? ""}`;
console.log(ra);
const loi = cham(ra);
if (r.status !== 0) loi.push(`lệnh test mã ${r.status ?? r.signal}`);
console.log(loi.length ? `bay-ca ĐỎ:\n- ${loi.join("\n- ")}` : "bay-ca: 7/7 đúng tên, skipped 0");
process.exit(loi.length ? 1 : 0);
