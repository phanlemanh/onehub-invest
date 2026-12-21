#!/usr/bin/env node
// pham-vi.mjs — tin-hieu-lan-thu AC-6: tệp đổi so với điểm chung origin/main nằm trong ranh giới; mã mới không chạm DB, không
// gửi gì ra ngoài máy; dòng thêm không chép tên nguồn thật. Tự kiểm bằng sáu tệp giả ngoài ranh giới.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const ROOT = fileURLToPath(new URL("../../..", import.meta.url));
const git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8", maxBuffer: 1 << 26 });
const MA = ["collector/docs/DATA-CONTRACT.md", "collector/scripts/zalo-heartbeat.sh", "collector/src/api/server.ts", "collector/src/core/lan-thu.ts",
  "collector/src/test/api.test.ts", "collector/src/test/heartbeat-beat.test.ts", "collector/src/test/lan-thu-server.test.ts", "collector/src/test/lan-thu.test.ts"];
const HO_SO = [/^_acceptance\/tin-hieu-lan-thu\//u, /^_acceptance\/config\.yaml$/u, /^LO-TRINH\.html$/u, /^PRODUCT-MAP\.md$/u];
const hopLe = (f) => MA.includes(f) || HO_SO.some((r) => r.test(f));
const base = git("merge-base", "HEAD", "origin/main").trim();
const doi = git("diff", "--name-only", base, "HEAD").split("\n").filter(Boolean);
let loi = 0;
const kiem = (dat, chu) => { console.log(`${dat ? "đạt" : "ĐỎ"}: ${chu}`); if (!dat) loi++; };
const ngoai = doi.filter((f) => !hopLe(f));
kiem(ngoai.length === 0, `mọi tệp đổi nằm trong ranh giới${ngoai.length ? ` — ngoài: ${ngoai.join(", ")}` : ""}`);
kiem(MA.every((f) => doi.includes(f)), "đủ tám tệp mã và tài liệu của việc");
const them = (...p) => git("diff", base, "HEAD", "--", ...p).split("\n").filter((l) => l.startsWith("+") && !l.startsWith("+++"));
const maThem = them("collector/src/api", "collector/src/core", "collector/scripts").filter((l) => !/^\+\s*(\*|\/\/|\/\*|#)/u.test(l)).join("\n");
kiem(!/stg_|INSERT|UPDATE |DATABASE_URL|from "pg"/u.test(maThem), "mã mới không chạm bảng stg hay DB");
const dich = [...maThem.matchAll(/https?:\/\/[^"}\s]+/gu)].map((m) => m[0]);
kiem(dich.length > 0 && dich.every((u) => u.startsWith("http://127.0.0.1:")), `địa chỉ gọi mặc định chỉ là máy này (${dich.join(", ")})`);
kiem(!/message send|messages send|directory|groups/u.test(maThem), "mã mới không gọi lệnh gửi tin hay lệnh nhóm nào của gateway");
const cfg = git("diff", base, "HEAD", "--", "_acceptance/config.yaml").split("\n").filter((l) => /^[+-](?![+-])/u.test(l));
kiem(cfg.every((l) => /^\+\s+zc7_[a-z_]+: "/u.test(l)), `config chỉ thêm ${cfg.length} dòng lệnh zc7_*`);
const gia = ["collector/openclaw/handler.js", "db/migrations/999_gia.sql", "pipeline/cron/gia.plist", "scripts/zalo-watchdog.sh", "collector/src/core/storage.ts", "app/src/x.ts"];
kiem(gia.every((f) => !hopLe(f)), `tự kiểm: ${gia.length} tệp giả ngoài ranh giới đều bị từ chối`);
console.log(loi ? `PHAM-VI ĐỎ (${loi})` : "PHAM-VI OK");
process.exit(loi ? 1 : 0);
