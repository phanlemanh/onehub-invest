// E7/AC-7 (ma-album-s03) — LỆNH TIỀN KIỂM trước khi khởi động lại gateway.
//   node tien-kiem.mjs          (chạy thật: ZV chạy theo lời giao triển khai, sau gộp — đọc ~/.openclaw, CHỈ ĐỌC)
// Tám điều kiện; thiếu BẤT KỲ điều nào → in rõ «KHÔNG ĐƯỢC KHỞI ĐỘNG LẠI GATEWAY» và thoát 1. Đủ cả → thoát 0.
// Cuối lượt luôn in mốc cho lệnh phán lùi (E8): MAS3_TR_MOC=<json>, MAS3_TR_MOC_LUC=<ISO giờ lượt này>, MAS3_CFG_SHA=<sha256> —
// ba biến lượt sau nhận lại.
// Chạy TRƯỚC khi cài: điều kiện 6 so dist gốc chưa vá với dist đang cài, cài bản mới rồi thì điều kiện này đỏ.
// Mọi đường dẫn đổi được qua env CHỈ để test chạy trên cây fixture (S4 không đọc máy thật — GS phán vòng 2):
//   MAS3_OC_DIR (mặc định ~/.openclaw) · MAS3_SRC (mặc định ~/dev/openclaw) · MAS3_WD_SCRIPT · MAS3_WD_LOG · MAS3_GW_LOG ·
//   MAS3_DIST_GOC (dist build từ 568ed825b chưa vá) · MAS3_PATCH · MAS3_SQLITE · MAS3_NOW (ms, giờ phán).
// Hai mốc người chạy đưa vào: MAS3_CFG_SHA (băm cấu hình ghi sau việc đóng tin riêng, Notes hợp đồng) và MAS3_TR_MOC
// (giá trị MAS3_TR_MOC lượt trước in ra) kèm MAS3_TR_MOC_LUC (giờ lượt trước in ra): hai lượt phải cách nhau ≥ 60′ — máy
// kiểm, không tin lời người chạy (GT0 tự soát #7). Thiếu mốc, thiếu giờ, giờ hỏng, giờ ở tương lai hay chưa đủ 60′ = ĐỎ.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = join(dirname(fileURLToPath(import.meta.url)), "../../../..");

export function cauHinh(env = process.env) {
  const HOME = homedir();
  return {
    oc: env.MAS3_OC_DIR ?? join(HOME, ".openclaw"),
    src: env.MAS3_SRC ?? join(HOME, "dev/openclaw"),
    wdScript: env.MAS3_WD_SCRIPT ?? join(HOME, "dev/onehub-invest/scripts/zalo-watchdog.sh"),
    wdLog: env.MAS3_WD_LOG ?? join(HOME, "dev/onehub-invest/pipeline/logs/zalo-watchdog.log"),
    gwLog: env.MAS3_GW_LOG ?? join(HOME, "Library/Logs/openclaw/gateway.log"),
    distGoc: env.MAS3_DIST_GOC ?? join(env.MAS3_SRC ?? join(HOME, "dev/openclaw"), "dist/extensions/zalouser"),
    patch: env.MAS3_PATCH ?? join(REPO, "collector/openclaw/ma-album-s03-extension.patch"),
    sqlite: env.MAS3_SQLITE ?? "/usr/bin/sqlite3",
    now: env.MAS3_NOW ? Number(env.MAS3_NOW) : Date.now(),
    cfgShaMoc: env.MAS3_CFG_SHA ?? "",
    trMoc: env.MAS3_TR_MOC ?? "",
    trMocLuc: env.MAS3_TR_MOC_LUC ?? "",
  };
}

const sha = (p) => (existsSync(p) ? createHash("sha256").update(readFileSync(p)).digest("hex") : "(không)");
const docTep = (p) => (existsSync(p) ? readFileSync(p, "utf8") : "");
const tachT = (l) => { const m = l.match(/^(\S+)/); return m ? Date.parse(m[1]) : NaN; };

// đếm transcript_events MỌI agent — mode=ro khi kho đang mở, immutable khi đóng sạch (cùng cách bộ canh đã vá)
export function demTranscript(c) {
  const out = {};
  const dir = join(c.oc, "agents");
  for (const ag of existsSync(dir) ? readdirSync(dir) : []) {
    const db = join(dir, ag, "agent/openclaw-agent.sqlite");
    if (!existsSync(db)) continue;
    const mode = existsSync(`${db}-wal`) || existsSync(`${db}-journal`) ? "mode=ro" : "immutable=1";
    try {
      out[ag] = execFileSync(c.sqlite, [`file:${db}?${mode}`, "SELECT COUNT(*) || '|' || COALESCE(MAX(created_at),0) FROM transcript_events;"],
        { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim() || "(lỗi đọc)";
    } catch { out[ag] = "(lỗi đọc)"; }
  }
  return out;
}

export function tienKiem(c) {
  const ket = [];
  const ghi = (ok, ten, chiTiet = "") => ket.push({ ok: Boolean(ok), ten, chiTiet });

  // (1) openclaw config validate trên BẢN CHÉP cấu hình thật — thư mục tạm 0700, tệp 0600, xoá ngay
  const tam = mkdtempSync(join(tmpdir(), "mas3-tien-kiem-"));
  try {
    const ban = join(tam, "openclaw.json");
    writeFileSync(ban, readFileSync(join(c.oc, "openclaw.json"), "utf8"), { mode: 0o600 });
    const r = execFileSync(join(c.oc, "bin/openclaw"), ["config", "validate", "--json"],
      { encoding: "utf8", env: { ...process.env, OPENCLAW_CONFIG_PATH: ban }, stdio: ["ignore", "pipe", "ignore"] });
    ghi(JSON.parse(r).valid === true, "1. validate bản chép cấu hình thật");
  } catch (e) { ghi(false, "1. validate bản chép cấu hình thật", String(e.message).slice(0, 80)); }
  finally { rmSync(tam, { recursive: true, force: true }); }

  // (2) marker bộ canh trong monitor ĐANG CÀI
  const setup = join(c.oc, "extensions/zalouser/dist/.setup");
  const mon = existsSync(setup) ? readdirSync(setup).find((f) => /^monitor-.*\.mjs$/.test(f)) ?? "" : "";
  const noiMon = mon ? docTep(join(setup, mon)) : "";
  ghi(mon && noiMon.includes("pluginHooks") && noiMon.includes("SuppressMessageReceivedHooks"), "2. marker bộ canh trong monitor", mon || "không thấy monitor");

  // (3) script bộ canh là bản đã vá đếm transcript_events + lần chạy gần nhất ≤ 10′ đạt («ok —»)
  const wd = docTep(c.wdScript);
  const daVa = wd.includes("l4d_read_db") && wd.includes("transcript_events");
  const dongWd = docTep(c.wdLog).trim().split("\n").filter(Boolean);
  const cuoi = dongWd[dongWd.length - 1] ?? "";
  const tuoi = (c.now - tachT(cuoi)) / 60_000;
  ghi(daVa && cuoi.includes("ok —") && tuoi >= 0 && tuoi <= 10, "3. bộ canh đã vá đang chạy + lần chạy gần nhất ≤10′ đạt",
    `đã vá=${daVa} · lần gần nhất ${Number.isFinite(tuoi) ? Math.round(tuoi) + "′" : "không đọc được"} · ${cuoi.slice(0, 40)}`);

  // (4) băm cấu hình không đổi so mốc — thiếu mốc = ĐỎ
  const bam = sha(join(c.oc, "openclaw.json"));
  ghi(Boolean(c.cfgShaMoc) && c.cfgShaMoc === bam, "4. băm cấu hình OpenClaw không đổi", c.cfgShaMoc ? (c.cfgShaMoc === bam ? "" : "băm đã đổi") : "chưa có mốc MAS3_CFG_SHA");

  // (5) mã mới không lấy tin cũ, không thêm đường gửi: nguồn extension không có requestOldMessages/old_messages,
  //     và bản vá (.patch — đúng phần đã đổi) không thêm dòng gọi hàm gửi nào
  const tepNguon = ["monitor.ts", "zalo-js.ts", "types.ts", "channel.runtime.ts", "send.ts"].map((f) => join(c.src, "extensions/zalouser/src", f)).filter(existsSync);
  const nguon = tepNguon.map(docTep).join("\n");
  const themVao = docTep(c.patch).split("\n").filter((l) => l.startsWith("+") && !l.startsWith("+++"));
  const tinCu = /requestOldMessages|old_messages/.test(nguon) || themVao.some((l) => /requestOldMessages|old_messages/.test(l));
  const guiMoi = themVao.filter((l) => /\bsend[A-Z]?\w*\s*\(/.test(l));
  ghi(tepNguon.length > 0 && themVao.length > 0 && !tinCu && guiMoi.length === 0, "5. mã mới không lấy tin cũ / không thêm đường gửi",
    !tepNguon.length ? `không thấy nguồn extension ở ${c.src}` : !themVao.length ? "không đọc được .patch" : tinCu ? "có lấy tin cũ" : guiMoi.length ? `bản vá thêm lời gọi gửi: ${guiMoi[0].slice(0, 60)}` : "");

  // (6) bản build CHƯA vá khớp dist ĐANG CHẠY (diff -r rỗng) — không có dist gốc = ĐỎ
  const distChay = join(c.oc, "extensions/zalouser/dist");
  let khop = false;
  if (existsSync(c.distGoc) && existsSync(distChay)) {
    try { khop = execFileSync("/usr/bin/diff", ["-r", "-q", c.distGoc, distChay], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }) === ""; } catch { khop = false; }
  }
  ghi(khop, "6. build chưa vá khớp dist đang chạy", existsSync(c.distGoc) ? (khop ? "" : "lệch") : `không có dist gốc ở ${c.distGoc}`);

  // (7) không phiên agent dở: 60′ gần nhất của log gateway không có dòng lượt agent (agent-turn, restart-recovery) — runbook bước 4–5
  const gw = docTep(c.gwLog).split("\n").filter((l) => { const t = tachT(l); return Number.isFinite(t) && c.now - t <= 60 * 60_000; });
  const do7 = gw.filter((l) => /agent-turn|restart-recovery/i.test(l));
  ghi(existsSync(c.gwLog) && do7.length === 0, "7. không phiên agent dở (log gateway 60′)", !existsSync(c.gwLog) ? "không đọc được log gateway" : do7.length ? `${do7.length} dòng lượt agent` : "");

  // (8) transcript_events mọi agent không tăng trong 60′: bằng mốc chụp ≥ 60′ trước — thiếu mốc, agent lệch, đọc lỗi = ĐỎ
  const dem = demTranscript(c);
  const docDu = Object.keys(dem).length > 0 && Object.values(dem).every((v) => /^\d+\|\d+$/.test(v));
  const lucMoc = Date.parse(c.trMocLuc);
  const cachPhut = Number.isFinite(lucMoc) ? (c.now - lucMoc) / 60_000 : NaN;
  const du60 = Number.isFinite(cachPhut) && cachPhut >= 60;
  ghi(docDu && Boolean(c.trMoc) && c.trMoc === JSON.stringify(dem) && du60, "8. transcript_events mọi agent không tăng trong 60′ (ghi mốc cho phán lùi)",
    !docDu ? `không đọc đủ: ${JSON.stringify(dem)}`
      : !c.trMoc ? "chưa có mốc 60′ MAS3_TR_MOC"
      : c.trMoc !== JSON.stringify(dem) ? `mốc ${c.trMoc} → ${JSON.stringify(dem)}`
      : !c.trMocLuc ? "thiếu MAS3_TR_MOC_LUC (giờ lượt trước in ra) — không kiểm được khoảng 60′"
      : !Number.isFinite(lucMoc) ? `MAS3_TR_MOC_LUC hỏng: «${c.trMocLuc}»`
      : !du60 ? `hai lượt cách ${Math.round(cachPhut)}′ — cần ≥ 60′` : "");

  return { ket, moc: { transcript: dem, cfgSha: bam } };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { ket, moc } = tienKiem(cauHinh());
  for (const k of ket) console.log(`${k.ok ? "ok  " : "ĐỎ  "} E7 ${k.ten}${k.chiTiet ? " — " + k.chiTiet : ""}`);
  console.log(`MAS3_TR_MOC=${JSON.stringify(moc.transcript)}`);
  console.log(`MAS3_TR_MOC_LUC=${new Date(cauHinh().now).toISOString()}`);
  console.log(`MAS3_CFG_SHA=${moc.cfgSha}`);
  const do_ = ket.filter((k) => !k.ok);
  if (do_.length) {
    console.log(`E7 TIỀN KIỂM THẤT BẠI (${do_.length}/${ket.length} đỏ): ${do_.map((k) => k.ten.split(".")[0]).join(" · ")}`);
    console.log("→ KHÔNG ĐƯỢC KHỞI ĐỘNG LẠI GATEWAY cho tới khi mọi điều kiện xanh.");
    process.exit(1);
  }
  console.log("E7 ĐẠT — đủ điều kiện khởi động lại theo hồ sơ.");
}
