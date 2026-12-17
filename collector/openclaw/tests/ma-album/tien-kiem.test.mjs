// E7/AC-7 (ma-album-s03) — chứng minh LỆNH TIỀN KIỂM tien-kiem.mjs trên cây fixture (không đọc ~/.openclaw, không chạm gateway,
// launchd hay dist đang chạy — GS phán vòng 2). Bản đúng qua (thoát 0); tám ca hỏng mỗi ca thoát ≠ 0, in «KHÔNG ĐƯỢC KHỞI ĐỘNG LẠI»
// và đỏ ĐÚNG điều kiện của nó (các điều kiện khác vẫn xanh — chứng minh ca hỏng chạm đúng chỗ, không đỏ vì fixture vỡ).
// Chạy tiền kiểm trên trạng thái thật là bước của lời giao triển khai cho ZV sau gộp (Notes hợp đồng) — ghi Known limits.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const CLI = join(HERE, "tien-kiem.mjs");
const NOW = Date.parse("2026-12-02T03:00:00Z");
const iso = (phutTruoc) => new Date(NOW - phutTruoc * 60_000).toISOString();
const DEM = "754|1793328829957";

// cây fixture «đúng»: mọi điều kiện xanh
function dung() {
  const g = mkdtempSync(join(tmpdir(), "mas3-e7-"));
  const oc = join(g, "oc");
  // (1) openclaw giả: valid khi cấu hình không chứa «HONG»
  mkdirSync(join(oc, "bin"), { recursive: true });
  writeFileSync(join(oc, "openclaw.json"), JSON.stringify({ channels: { zalouser: { requireMention: true } } }));
  writeFileSync(join(oc, "bin/openclaw"), '#!/bin/bash\nif grep -q HONG "$OPENCLAW_CONFIG_PATH"; then echo \'{"valid":false}\'; else echo \'{"valid":true}\'; fi\n');
  chmodSync(join(oc, "bin/openclaw"), 0o755);
  // (2) monitor đang cài có marker; (6) dist gốc = dist đang chạy
  const setup = join(oc, "extensions/zalouser/dist/.setup");
  mkdirSync(setup, { recursive: true });
  writeFileSync(join(setup, "monitor-abc.mjs"), "const pluginHooks = 1; const SuppressMessageReceivedHooks = true;\n");
  writeFileSync(join(oc, "extensions/zalouser/dist/index.mjs"), "export {};\n");
  const distGoc = join(g, "dist-goc");
  cpSync(join(oc, "extensions/zalouser/dist"), distGoc, { recursive: true });
  // (3) bộ canh đã vá + lần chạy gần nhất 3′ trước đạt
  writeFileSync(join(g, "watchdog.sh"), "l4d_read_db() { sqlite3 \"SELECT COUNT(*) FROM transcript_events\"; }\n");
  writeFileSync(join(g, "watchdog.log"), `${iso(8)} ok — L1..L6\n${iso(3)} ok — L1..L6\n`);
  // (5) nguồn extension sạch + bản vá chỉ thêm albumMeta
  mkdirSync(join(g, "src/extensions/zalouser/src"), { recursive: true });
  writeFileSync(join(g, "src/extensions/zalouser/src/monitor.ts"), "export function monitor() { return 1; }\n");
  writeFileSync(join(g, "src/extensions/zalouser/src/send.ts"), "export function sendMessage() {}\n");
  writeFileSync(join(g, "patch.patch"), "--- a/x\n+++ b/x\n@@\n+  const albumMeta = extractAlbumMeta(params);\n");
  // (7) log gateway 60′ không lượt agent
  writeFileSync(join(g, "gateway.log"), `${iso(30)} [gateway] startup phase: runtime.early starting provider\n`);
  // (8) agent sqlite + sqlite3 giả trả số đếm trong tệp đếm
  mkdirSync(join(oc, "agents/main/agent"), { recursive: true });
  writeFileSync(join(oc, "agents/main/agent/openclaw-agent.sqlite"), "");
  writeFileSync(join(g, "dem.txt"), DEM);
  writeFileSync(join(g, "sqlite3"), `#!/bin/bash\ncat "${join(g, "dem.txt")}"\n`);
  chmodSync(join(g, "sqlite3"), 0o755);
  const env = {
    MAS3_OC_DIR: oc, MAS3_SRC: join(g, "src"), MAS3_WD_SCRIPT: join(g, "watchdog.sh"), MAS3_WD_LOG: join(g, "watchdog.log"),
    MAS3_GW_LOG: join(g, "gateway.log"), MAS3_DIST_GOC: distGoc, MAS3_PATCH: join(g, "patch.patch"), MAS3_SQLITE: join(g, "sqlite3"),
    MAS3_NOW: String(NOW), MAS3_TR_MOC: JSON.stringify({ main: DEM }), MAS3_TR_MOC_LUC: iso(61),
    MAS3_CFG_SHA: createHash("sha256").update(readFileSync(join(oc, "openclaw.json"))).digest("hex"),
  };
  return { g, oc, env };
}

function chay(env) {
  const e = { PATH: "/usr/bin:/bin", HOME: "/nonexistent-e7", ...env };
  try { return { rc: 0, out: execFileSync(process.execPath, [CLI], { encoding: "utf8", env: e, stdio: ["ignore", "pipe", "pipe"] }) }; }
  catch (err) { return { rc: err.status ?? 1, out: String(err.stdout) }; }
}
const doCa = (out) => out.split("\n").filter((l) => l.startsWith("ĐỎ")).map((l) => l.match(/E7 (\d)\./)?.[1]);

test("E7: bản đúng qua tiền kiểm (thoát 0, 8/8 xanh, in mốc cho phán lùi)", () => {
  const { rc, out } = chay(dung().env);
  assert.equal(rc, 0, out);
  assert.deepEqual(doCa(out), [], out);
  assert.match(out, /MAS3_TR_MOC=\{"main":"754\|1793328829957"\}/);
  assert.ok(out.includes(`MAS3_TR_MOC_LUC=${new Date(NOW).toISOString()}`), out);
  assert.match(out, /MAS3_CFG_SHA=[0-9a-f]{64}/);
  assert.doesNotMatch(out, /KHÔNG ĐƯỢC KHỞI ĐỘNG LẠI/);
});

// mỗi ca: [tên, điều kiện phải đỏ, hàm làm hỏng cây]
const CA = [
  // cấu hình hỏng ghi lại mốc băm cho khớp — để chỉ validate đỏ, không lẫn với điều kiện 4
  ["validate đỏ", "1", (f) => { writeFileSync(join(f.oc, "openclaw.json"), JSON.stringify({ HONG: 1 })); f.env.MAS3_CFG_SHA = createHash("sha256").update(readFileSync(join(f.oc, "openclaw.json"))).digest("hex"); }],
  // dist gốc cũng thiếu marker (bản chưa vá khớp dist đang chạy) — để chỉ điều kiện 2 đỏ
  ["thiếu marker bộ canh trong monitor", "2", (f) => { for (const d of [join(f.oc, "extensions/zalouser/dist"), f.env.MAS3_DIST_GOC]) writeFileSync(join(d, ".setup/monitor-abc.mjs"), "const pluginHooks = 1;\n"); }],
  ["bộ canh chưa vá (không đếm transcript_events)", "3", (f) => writeFileSync(f.env.MAS3_WD_SCRIPT, "check_timing_lines() { grep agent-turn-timing; }\n")],
  ["bộ canh: lần chạy gần nhất không đạt", "3", (f) => appendFileSync(f.env.MAS3_WD_LOG, `${iso(1)} KILL: L4b marker hỏng\n`)],
  ["bộ canh: lần chạy gần nhất quá 10′", "3", (f) => writeFileSync(f.env.MAS3_WD_LOG, `${iso(25)} ok — L1..L6\n`)],
  ["cấu hình đổi băm", "4", (f) => { f.env.MAS3_CFG_SHA = "0".repeat(64); }],
  ["mã có lấy tin cũ", "5", (f) => writeFileSync(join(f.env.MAS3_SRC, "extensions/zalouser/src/monitor.ts"), "api.requestOldMessages(threadId);\n")],
  ["bản vá thêm đường gửi mới", "5", (f) => appendFileSync(f.env.MAS3_PATCH, "+  await sendGroupText(threadId, body);\n")],
  ["build chưa vá lệch dist đang chạy", "6", (f) => writeFileSync(join(f.env.MAS3_DIST_GOC, "index.mjs"), "export const khac = 1;\n")],
  ["có phiên agent dở (lượt agent trong 60′)", "7", (f) => appendFileSync(f.env.MAS3_GW_LOG, `${iso(12)} [agent] auto-reply/agent-turn-timing total=12000ms\n`)],
  ["transcript_events tăng trong 60′", "8", (f) => writeFileSync(join(f.g, "dem.txt"), "755|1793328829999")],
  ["thiếu mốc 60′", "8", (f) => { delete f.env.MAS3_TR_MOC; }],
  // GT0 tự soát #7: khoảng giữa hai lượt do MÁY kiểm, không tin lời người chạy
  ["thiếu giờ lượt trước", "8", (f) => { delete f.env.MAS3_TR_MOC_LUC; }],
  ["hai lượt cách 59′", "8", (f) => { f.env.MAS3_TR_MOC_LUC = iso(59); }],
  ["giờ lượt trước hỏng", "8", (f) => { f.env.MAS3_TR_MOC_LUC = "hom-qua"; }],
  ["giờ lượt trước ở tương lai", "8", (f) => { f.env.MAS3_TR_MOC_LUC = iso(-5); }],
];

for (const [ten, dieu, hong] of CA) {
  test(`E7 ca hỏng «${ten}» → thoát ≠ 0, in không được khởi động lại, đỏ đúng điều kiện ${dieu}`, () => {
    const f = dung();
    hong(f);
    const { rc, out } = chay(f.env);
    assert.notEqual(rc, 0, out);
    assert.match(out, /KHÔNG ĐƯỢC KHỞI ĐỘNG LẠI GATEWAY/, out);
    assert.deepEqual(doCa(out), [dieu], `chỉ điều kiện ${dieu} được đỏ:\n${out}`);
  });
}

test("E7: phủ đủ tám điều kiện của AC-7 bằng ca hỏng", () => {
  assert.deepEqual([...new Set(CA.map((c) => c[1]))].sort(), ["1", "2", "3", "4", "5", "6", "7", "8"]);
});
