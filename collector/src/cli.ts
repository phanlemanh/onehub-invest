import { parseArgs } from "node:util";
import { spawnSync } from "node:child_process";
import { runCollector } from "./core/scheduler.js";
import { COLLECTORS } from "./collectors/index.js";
import { CITIES, cityById } from "./config/cities.js";
import type { Collector } from "./core/types.js";

const ROOT = new URL("..", import.meta.url).pathname;

/** BT12 nấc 1: hỏi quyền thu của một nguồn qua người đọc tệp (contract/quyen-thu.mjs).
 *  Mã sổ của nguồn: khóa sNN khớp thẳng, còn lại tra sổ nguồn lúc chạy (docBangTen —
 *  một truy vấn chỉ đọc). Sổ không nối được hay nguồn không xác định mã → fail-closed.
 *  Không đọc tệp quyền thật trong test — test gọi qua spawnSync với QUYEN_THU_TEP tạm. */
function hoiQuyenThu(ma: string): { code: number; run: boolean; ly_do: string; tuoi_giay: number; json: string; ma: string } {
  const duong = `${ROOT}contract/quyen-thu.mjs`;
  const r = spawnSync(process.execPath, [duong, ma], { encoding: "utf8", timeout: 20_000 });
  const json = (r.stdout ?? "").trim().split("\n").filter(Boolean).pop() ?? "{}";
  let dong: { code?: number; run?: boolean; ly_do?: string; tuoi_giay?: number } = {};
  try { dong = JSON.parse(json); } catch { /* hỏng coi như không đọc được */ }
  const code = r.status ?? dong.code ?? 2;
  return { code, run: dong.run === true, ly_do: String(dong.ly_do ?? ""), tuoi_giay: Number(dong.tuoi_giay ?? -1), json, ma };
}

function usage(): never {
  console.log(`one-invest-collector

Usage:
  npm run collect -- collect --city <id> --source <id>
  npm run collect -- login --source <id>     (nguồn có phiên đăng nhập: mở đúng profile của bộ thu để tự đăng nhập)
  npm run collect -- list-cities
  npm run collect -- list-sources

Cities:    ${CITIES.map((c) => c.id).join(", ")}
Sources:   ${[...COLLECTORS.keys()].join(", ")}`);
  process.exit(1);
}

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    city: { type: "string" },
    source: { type: "string" },
  },
});

const command = positionals[0];
if (command === "list-cities") {
  for (const c of CITIES) console.log(`${c.id.padEnd(10)} ${c.name} @ [${c.center.join(", ")}]`);
  process.exit(0);
}
if (command === "list-sources") {
  for (const c of COLLECTORS.values()) console.log(`${c.id.padEnd(16)} ${c.description}`);
  process.exit(0);
}
// 2511-s02: nguồn có phiên đăng nhập tự khai thêm lệnh login — CLI chỉ điều hướng, không biết profile nào.
// Hợp đồng Collector (core/types) không đổi: kiểm có lệnh rồi mới gọi.
// 2511-s02b: mỗi lệnh MỘT nhánh, đóng — lệnh login xong thì dừng, không rơi sang nhánh thu. Không gọi
// process.exit() ngay sau khi in chữ: stdout là đường ống thì chữ chưa kịp ra.
type NguonCoLogin = { login: () => Promise<void> };
const coLogin = (c: Collector | undefined): (() => Promise<void>) | null => {
  const login = (c as Partial<NguonCoLogin> | undefined)?.login;
  return typeof login === "function" ? login.bind(c) : null;
};

if (command === "login") {
  const login = coLogin(COLLECTORS.get(values.source ?? ""));
  if (!login) usage();
  await login().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
} else if (command === "collect") {
  const city = cityById(values.city ?? "");
  const collector = COLLECTORS.get(values.source ?? "");
  if (!city || !collector) usage();

  // BT12 nấc 1 (claudedp-2612-4): cổng quyền thu qua tệp (contract/quyen-thu.mjs) —
  // hỏi TRƯỚC mọi lượt thu theo trường `nguon` của bộ thu (không suy mã từ tên),
  // chặn cả lệnh gõ tay cho nguồn không bật (Hỏi-3): không được thu → thoát 3;
  // không đọc được quyền → thoát 1 (fail-closed). `nguon` null = bộ thu không phải
  // nguồn trong sổ (bộ mẫu, ranh giới bản đồ, bộ giả) — không bị chặn.
  if (collector.nguon !== null) {
    const kqQuyen = hoiQuyenThu(collector.nguon);
    if (kqQuyen.code === 3) {
      console.log(`${kqQuyen.json} — nguồn ${kqQuyen.ma} không được thu (${kqQuyen.ly_do})`);
      process.exit(3);
    }
    if (kqQuyen.code !== 0) {
      console.error(`❌ quyen-thu ${kqQuyen.ma}: không đọc được quyền (${kqQuyen.ly_do}) — dừng (fail-closed)`);
      process.exit(1);
    }
    if (kqQuyen.tuoi_giay >= 600) console.log(`quyền cũ ${kqQuyen.tuoi_giay} giây`);
  }

  runCollector({
    city,
    collector,
    snapshotRoot: `${ROOT}snapshots`,
    stateDir: `${ROOT}state`,
  }).catch((err) => {
    console.error(err);
    // 0112-2: mã thoát rõ cho lịch/watchdog — MAT-PHIEN 40 (KẸT, báo Mạnh
    // đăng nhập), chặn nguồn 45, CAPTCHA 46; còn lại 1.
    const e = err as Error & { MAT_PHIEN?: boolean };
    if (e?.MAT_PHIEN) process.exit(40);
    if (/^CHAN-\d{3}/.test(String(e?.message ?? ""))) process.exit(45);
    if (/^CAPTCHA/.test(String(e?.message ?? ""))) process.exit(46);
    process.exit(1);
  });
} else usage();
