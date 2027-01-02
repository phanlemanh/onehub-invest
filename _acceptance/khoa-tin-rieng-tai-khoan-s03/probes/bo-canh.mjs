// VHZ6 E3 (thieu-khoa), E4 (ma-ghep), E5 (nhu-cu). Sân giả và rào: san-gia.mjs.
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { CAY, DDL, GOC, TEP_CANH, TEP_KHOA, cfg, cfgDung, docTep, dungKho, dungSan, loCay, moKho, nhip, themGhep, tk } from "./san-gia.mjs";

const KHONG_KIEM = "tin riêng KHÔNG KIỂM";
const KHONG_DOC = "không đọc được kho ghép";
/** Bộ canh ngay trước vòng này, ghim theo băm git. */
const CANH_CU = "bf080e7b447d793f9dae6c154e85b5897e465802";
const loi = [];
const do_ = (ten, l) => loi.push(`${ten}: ${l}`);
const git = (...a) => execFileSync("git", a, { cwd: GOC, encoding: "utf8", maxBuffer: 64e6 });
const canhMoi = () => readFileSync(join(GOC, TEP_CANH), "utf8");
const khoaMoi = () => (existsSync(join(GOC, TEP_KHOA)) ? readFileSync(join(GOC, TEP_KHOA), "utf8") : null);

/** Nhịp đỏ: thoát 1, tắt gateway (bản giả), đúng một dòng cảnh báo L3c khớp `khuon`, không dòng ok, không lộ chữ cấy. */
function doDung(ten, san, r, khuon) {
  if (!r.tat || r.ma !== 1) return do_(ten, `bộ canh báo ok, phải đỏ (thoát ${r.ma})`);
  if (r.canhBao.length !== 1 || !/^\S+ KILL: L3c: /.test(r.canhBao[0]) || !khuon.test(r.canhBao[0])) return do_(ten, `dòng cảnh báo sai: ${JSON.stringify(r.canhBao)}`);
  if (r.ok.length) return do_(ten, "vừa đỏ vừa ghi dòng ok");
  const lo = loCay(san, r);
  if (lo.length) do_(ten, `lộ ${lo.length} chuỗi cấy`);
}
/** Nhịp xanh: thoát 0, không tắt gì, đúng một dòng ok kết bằng `duoi`, đúng `warn` dòng cảnh báo về tin riêng. */
function xanhDung(ten, san, r, duoi, warn = 0) {
  if (r.tat || r.ma !== 0) return do_(ten, `đỏ oan (thoát ${r.ma}): ${r.canhBao[0] ?? r.ra.slice(0, 200)}`);
  if (r.ok.length !== 1 || !duoi.test(r.ok[0])) return do_(ten, `dòng ok sai: ${JSON.stringify(r.ok)}`);
  const w = r.canhBao.filter((l) => !/Postgres :5433/.test(l));
  if (w.length !== warn || w.some((l) => !/^\S+ WARN: /.test(l))) return do_(ten, `cần ${warn} cảnh báo, có ${JSON.stringify(w)}`);
  const lo = loCay(san, r);
  if (lo.length) do_(ten, `lộ ${lo.length} chuỗi cấy`);
}
const KHOA = (n) => new RegExp(`, tin riêng khoá ${n}/${n}$`);
const ket = async (cas) => {
  const k = await Promise.allSettled(cas.map(([, f]) => f()));
  k.forEach((x, i) => x.status === "rejected" && do_(cas[i][0], `hỏng ${x.reason.stack}`));
  return cas.length;
};

// ---------------------------------------------------------------- E3
async function thieuKhoa() {
  const hai = (a, b, z = {}) => cfg({ accounts: { default: tk(a), [CAY.tk]: tk({ name: CAY.ten, groups: {}, ...b }) }, ...z });
  const K = { dmPolicy: "disabled" };
  const T1 = /tài khoản thứ 1/, T2 = /tài khoản thứ 2/;
  const DO = [
    // enabled vắng ở cả kênh lẫn tài khoản: gateway coi là đang bật.
    ["thiếu ở tài khoản chính", hai({ enabled: undefined }, K, { enabled: undefined }), T1],
    ["thiếu ở tài khoản hai (cấu hình 30/12)", hai(K, {}), T2],
    ["thiếu cả hai", hai({}, {}), T1],
    ["pairing", hai(K, { dmPolicy: "pairing" }), T2],
    ["open", hai(K, { dmPolicy: "open" }), T2],
    ["allowlist", hai(K, { dmPolicy: "allowlist" }), T2],
    ["rỗng", hai(K, { dmPolicy: "" }), T2],
    ["null ở tài khoản, cấp kênh đúng", hai(K, { dmPolicy: null }, K), T2],
    ["cấp kênh sai, tài khoản không khai", hai({}, K, { dmPolicy: "pairing" }), T1],
    // accounts rỗng: gateway vẫn chạy tài khoản mặc định theo cấp kênh, như bố cục cũ.
    ["bố cục cũ, cấp kênh sai", [cfg({ groups: tk().groups, dmPolicy: "pairing" }), cfg({ accounts: {}, dmPolicy: "pairing" })], T1],
  ];
  const XANH = [
    ["khoá chỉ ở cấp kênh", hai({}, {}, K), KHOA(2)],
    ["tài khoản thiếu khoá đang tắt", hai(K, { enabled: false }), KHOA(1)],
    ["cả kênh đang tắt", hai({}, {}, { enabled: false }), /, tin riêng không xét$/],
    ["bố cục cũ không khai khoá", cfg({ groups: tk().groups }), /, tin riêng không xét$/],
  ];
  const dem = await ket([
    ...DO.map(([ten, c, k]) => [ten, async () => { for (const x of [c].flat()) { const s = dungSan({ cauHinh: x }); doDung(ten, s, await nhip(s), k); } }]),
    ...XANH.map(([ten, c, k]) => [ten, async () => { const s = dungSan({ cauHinh: c }); xanhDung(ten, s, await nhip(s), k); }]),
  ]);
  if (loi.length) return 1;
  // Chiều đỏ: gỡ lời gọi phép kiểm khoá thì cấu hình 30/12 lọt.
  const canh = canhMoi().replace(/\$\(ktr_khoa\b/g, "$(true");
  if (canh === canhMoi()) throw new Error("bản phá: bộ canh không gọi ktr_khoa");
  const s = dungSan({ cauHinh: DO[1][1], canh });
  const r = await nhip(s);
  if (r.tat || r.ok.length !== 1) return do_("chiều đỏ", `gỡ phép kiểm mà bộ canh vẫn không báo ok: ${JSON.stringify(r.canhBao)}`), 1;
  console.log("chiều đỏ: gỡ lời gọi phép kiểm thì bộ canh báo ok trên cấu hình 30/12");
  console.log(`VHZ6-AC-3 đạt: ${dem} ca`);
  return dem === 14 ? 0 : 1;
}

// ---------------------------------------------------------------- E4
const CU = [{ luc: "2026-12-30T09:22:11.120Z", nguoi: `${CAY.nguoi}-a` }, { luc: "2026-12-30T09:23:04.348Z", nguoi: `${CAY.nguoi}-b` }];
const sau = (giay) => new Date(Date.now() + giay * 1000).toISOString();
const GHEP = /ghép/, MOC = /mốc/;
const OK2 = KHOA(2);
const thuMoc = (s) => {
  const d = join(s.logs, "zalo-watchdog-tin-rieng.d");
  return existsSync(d) ? d : null;
};
const tepMoc = (s) => readdirSync(thuMoc(s)).filter((f) => !f.startsWith(".")).map((f) => join(thuMoc(s), f));
function them(s, dong) {
  const db = moKho(s.kho);
  themGhep(db, dong);
  db.close();
}
/** Sân đã qua nhịp đầu, mốc là hai yêu cầu ngày 30/12. */
async function daMoc(ten, o = {}) {
  const s = dungSan({ kho: CU, ...o });
  const r = await nhip(s);
  xanhDung(`${ten}, nhịp đầu`, s, r, OK2);
  return s;
}
/** Kho bận thật: giữ khoá ghi độc quyền trên kho rollback suốt một nhịp. */
async function nhipBan(s) {
  const db = moKho(s.kho);
  db.exec("BEGIN EXCLUSIVE");
  db.exec("CREATE TABLE giu_khoa (x INTEGER)");
  try {
    return await nhip(s);
  } finally {
    db.exec("ROLLBACK");
    db.close();
  }
}
const DUOI_KHONG_DOC = new RegExp(`, tin riêng khoá 2/2, ${KHONG_DOC}$`);

function soKhuon() {
  const d = join(homedir(), ".openclaw/runtime/current/lib/node_modules/openclaw/dist");
  if (!existsSync(d)) return console.log("so khuôn bảng với mã gateway: không đọc được ở đây");
  const gop = (x) => x.replace(/\\n/g, "\n").replace(/\s+/g, " ");
  const co = readdirSync(realpathSync(d)).filter((f) => /^openclaw-state-schema-.*\.mjs$/.test(f)).some((f) => gop(readFileSync(join(d, f), "utf8")).includes(gop(DDL)));
  if (!co) do_("so khuôn bảng", "câu dựng bảng không có trong mã gateway đang dùng");
  else console.log("khuôn bảng giả khớp mã gateway đang dùng");
}

async function maGhep() {
  soKhuon();
  const dem = await ket([
    ["lần đầu có sẵn hai yêu cầu", async () => {
      const s = await daMoc("lần đầu có sẵn hai yêu cầu");
      const tep = readdirSync(dirname(s.kho));
      if (tep.length !== 1) do_("lần đầu có sẵn hai yêu cầu", `đọc kho sinh tệp phụ: ${tep}`);
      xanhDung("nhịp hai không có gì mới", s, await nhip(s), OK2);
    }],
    ["thêm một yêu cầu", async () => {
      const s = await daMoc("thêm một yêu cầu");
      // Gateway đang mở kho: dòng mới còn nằm ở -wal.
      const db = moKho(s.kho);
      themGhep(db, [{ luc: sau(5) }]);
      try { doDung("thêm một yêu cầu", s, await nhip(s), GHEP); } finally { db.close(); }
      const s2 = await daMoc("cùng mili giây với mốc");
      them(s2, [{ luc: CU[1].luc }]);
      doDung("cùng mili giây với mốc", s2, await nhip(s2), GHEP);
    }],
    ["còn đỏ tới khi người xử mốc", async () => {
      const ten = "còn đỏ tới khi người xử mốc";
      const s = await daMoc(ten);
      them(s, [{ luc: sau(0) }]);
      for (const n of [1, 2, 3]) doDung(`${ten}, nhịp đỏ ${n}`, s, await nhip(s), GHEP);
      if (!thuMoc(s)) return do_(ten, "không thấy thư mục mốc zalo-watchdog-tin-rieng.d");
      rmSync(thuMoc(s), { recursive: true });
      xanhDung(`${ten}, sau khi xử`, s, await nhip(s), OK2);
    }],
    ["yêu cầu cũ hết hạn bị xoá", async () => {
      const s = await daMoc("yêu cầu cũ hết hạn bị xoá");
      for (const cau of [`DELETE FROM channel_pairing_requests WHERE created_at = '${CU[1].luc}'`, "DELETE FROM channel_pairing_requests"]) {
        const db = moKho(s.kho);
        db.exec(cau);
        db.close();
        xanhDung("yêu cầu cũ hết hạn bị xoá", s, await nhip(s), OK2);
      }
      them(s, [{ luc: sau(5) }]);
      doDung("xoá hết rồi có yêu cầu mới", s, await nhip(s), GHEP);
    }],
    ["cùng người nhắn lại trong 60 phút", async () => {
      const s = await daMoc("cùng người nhắn lại trong 60 phút");
      const db = moKho(s.kho);
      db.exec(`UPDATE channel_pairing_requests SET last_seen_at = '${sau(5)}'`);
      db.close();
      xanhDung("cùng người nhắn lại trong 60 phút", s, await nhip(s), OK2);
    }],
    ["cùng người nhắn lại sau 60 phút", async () => {
      const s = await daMoc("cùng người nhắn lại sau 60 phút");
      const db = moKho(s.kho);
      db.exec(`UPDATE channel_pairing_requests SET created_at = '${sau(5)}', last_seen_at = '${sau(5)}' WHERE created_at = '${CU[0].luc}'`);
      db.close();
      doDung("cùng người nhắn lại sau 60 phút", s, await nhip(s), GHEP);
    }],
    ["yêu cầu của kênh khác", async () => {
      const s = await daMoc("yêu cầu của kênh khác");
      them(s, [{ luc: sau(5), kenh: "telegram" }]);
      xanhDung("yêu cầu của kênh khác", s, await nhip(s), OK2);
    }],
    ["kho bận đúng lần đầu rồi có yêu cầu mới", async () => {
      const ten = "kho bận đúng lần đầu rồi có yêu cầu mới";
      const mot = async (them2) => {
        const s = dungSan({ kho: CU, dongKho: "delete" });
        xanhDung(`${ten}, nhịp bận`, s, await nhipBan(s), DUOI_KHONG_DOC);
        if (them2) them(s, [{ luc: sau(5) }]);
        return [s, await nhip(s)];
      };
      const [[s, r], [t, q]] = await Promise.all([mot(true), mot(false)]);
      doDung(ten, s, r, GHEP);
      xanhDung("kho bận đúng lần đầu, không có gì mới", t, q, OK2);
    }],
    ["bảng rỗng lần đầu rồi có một dòng", async () => {
      const s = await daMoc("bảng rỗng lần đầu", { kho: [] });
      them(s, [{ luc: sau(5) }]);
      doDung("bảng rỗng lần đầu rồi có một dòng", s, await nhip(s), GHEP);
    }],
    ["kho chưa có", async () => {
      const s = dungSan({ kho: null });
      xanhDung("kho chưa có", s, await nhip(s), DUOI_KHONG_DOC);
      if (existsSync(s.kho)) do_("kho chưa có", "phép kiểm tự tạo kho");
    }],
    ["kho đang bị khoá", async () => {
      const s = await daMoc("kho đang bị khoá", { dongKho: "delete" });
      xanhDung("kho đang bị khoá", s, await nhipBan(s), DUOI_KHONG_DOC);
      xanhDung("kho hết bị khoá", s, await nhip(s), OK2);
    }],
    ["thiếu bảng", async () => {
      const s = await daMoc("thiếu bảng");
      const db = moKho(s.kho);
      db.exec("DROP TABLE channel_pairing_requests; CREATE TABLE khac (x INTEGER)");
      db.close();
      xanhDung("thiếu bảng", s, await nhip(s), DUOI_KHONG_DOC);
    }],
    ["ba nhịp liền không đọc được", async () => {
      const ten = "ba nhịp liền không đọc được";
      const s = dungSan({ kho: null });
      const ba = async (dot) => {
        for (const [i, w] of [0, 0, 1, 0, 0].entries()) {
          const r = await nhip(s);
          xanhDung(`${ten}, đợt ${dot} nhịp ${i + 1}`, s, r, DUOI_KHONG_DOC, w);
          // L5b có thông báo riêng mỗi nhịp vì cổng giả không nghe; chỉ đếm thông báo về kho ghép.
          const tb = r.goi.filter((l) => l.startsWith("osascript") && GHEP.test(l)).length;
          if (tb !== w) do_(ten, `đợt ${dot} nhịp ${i + 1}: ${tb} thông báo trên máy, cần ${w}`);
        }
      };
      await ba(1);
      dungKho(s.kho, []);
      xanhDung(`${ten}, đọc được lại`, s, await nhip(s), OK2);
      rmSync(s.kho);
      await ba(2);
    }],
    ["mốc hỏng", async () => {
      for (const hong of ["", "abc\n", "2026-12-30T09:23:04.348Z\n", "2026-12-30T09:23:04.348Z|\n"]) {
        const s = await daMoc("mốc hỏng");
        if (!thuMoc(s) || tepMoc(s).length !== 1) return do_("mốc hỏng", "thư mục mốc phải có đúng một tệp mốc không mở đầu bằng dấu chấm");
        const [m] = tepMoc(s);
        writeFileSync(m, hong);
        doDung(`mốc hỏng ${JSON.stringify(hong)}`, s, await nhip(s), MOC);
        if (docTep(m) !== hong) do_("mốc hỏng", "tệp mốc bị ghi đè");
      }
    }],
    ["mốc mất sau lần đầu", async () => {
      const s = await daMoc("mốc mất sau lần đầu");
      if (!thuMoc(s)) return do_("mốc mất sau lần đầu", "không thấy thư mục mốc");
      for (const m of tepMoc(s)) rmSync(m);
      doDung("mốc mất sau lần đầu", s, await nhip(s), MOC);
      if (tepMoc(s).length) do_("mốc mất sau lần đầu", "tự dựng lại mốc khi đang đỏ");
    }],
  ]);
  if (loi.length) return 1;
  // Chiều đỏ: coi như lần nào cũng đã qua lần đầu (không so mốc lần đầu) thì nhịp đầu đỏ sai.
  if (!/^ktr_lan_dau\(\)/m.test(khoaMoi())) throw new Error("bản phá: tệp phép kiểm không có hàm ktr_lan_dau");
  const pha = `${khoaMoi()}\nktr_lan_dau() { return 1; }\n`;
  const s = dungSan({ kho: CU, khoa: pha });
  const r = await nhip(s);
  if (!r.tat || !/^\S+ KILL: L3c: /.test(r.canhBao[0] ?? "")) return do_("chiều đỏ", "bỏ nhánh lần đầu mà nhịp đầu không đỏ"), 1;
  console.log("chiều đỏ: bỏ nhánh lần đầu thì nhịp đầu đỏ sai");
  console.log(`VHZ6-AC-4 đạt: ${dem} ca`);
  return dem === 15 ? 0 : 1;
}

// ---------------------------------------------------------------- E5
const DA_KY = ["scripts/audit-p1-resilience/acceptance.mjs", "scripts/watchdog-l4b-cuoi-ngay/acceptance.mjs", "scripts/watchdog-l4b-history/acceptance.mjs",
  "scripts/watchdog-l4d-agentdb/acceptance.mjs", "scripts/canh-bao-s03-ngung-thu/acceptance.mjs", "scripts/zalo-watchdog-song.test.mjs", "scripts/chuan-dau-ra.test.mjs",
  ...["nhom-moi-requiremention", "go-tai-khoan-kiem-cfg", "go-tai-khoan-kiem-id", "login-kiem-id"].map((t) => `app/tests/${t}.test.tsx`)];
const CHAY = [
  ...["l4b-scan", "gateway", "l4a-drop", "l5b-db"].map((m) => [DA_KY[0], m]),
  ...["scan", "marker-hong", "rotate"].map((m) => [DA_KY[1], m]),
  ...["p1-marker-so", "p2-duong-dan-khac", "p3-inode-moi", "p4-so-dong-lon", "xoay-that"].map((m) => [DA_KY[2], m]),
  [DA_KY[3]],
  ...["tron", "bien"].map((m) => [DA_KY[4], m]),
  ["--test", DA_KY[5]],
];
// Tệp này mở kết nối DB ngay lúc nạp, nên chỉ chạy khi người gọi giữ khoá máy. Ca chạy không đọc bảng nào.
const CAN_DB = ["--test", "--test-name-pattern=^BT21-AC-5 bộ canh S03$", DA_KY[6]];
const chay = (a) => new Promise((x) => {
  const c = spawn(process.execPath, a, { cwd: GOC });
  let ra = "";
  c.stdout.on("data", (d) => (ra += d));
  c.stderr.on("data", (d) => (ra += d));
  c.on("close", (ma) => x({ ma, ra }));
});

const ham = (k, g) => `ktr_lan_dau() { return 1; }\nktr_khoa() { ${k}; }\nktr_ma_ghep() { ${g}; }\n`;
/** Mỗi lớp cũ bị phá một chỗ trên cấu hình đủ khoá. */
const PHA_LOP = [
  ["L2 bindings", (s) => suaCfg(s, (c) => c.bindings.push({ agentId: "x" }))],
  ["cấu hình hỏng", (s) => writeFileSync(s.cfg, "{")],
  ["L3 kênh bot", (s) => suaCfg(s, (c) => (c.channels.zalo = { enabled: true }))],
  ["L3b requireMention", (s) => suaCfg(s, (c) => (c.channels.zalouser.accounts.default.groups.g1.requireMention = false))],
  ["L1 handler", (s) => writeFileSync(join(s.repo, "collector/openclaw/handler.js"), "sendMessage()\n")],
  ["L4b gateway.log", async (s) => { await nhip(s); noi(s, "2027-01-02T00:00:00 [auto-reply/agent-turn-timing] turn=1\n"); }],
  ["L4a drop", async (s) => { await nhip(s); noi(s, "drop no mention\n".repeat(25)); }],
  ["L4d mốc hỏng", async (s) => {
    const k = join(s.home, ".openclaw/agents/main/agent/openclaw-agent.sqlite");
    mkdirSync(dirname(k), { recursive: true });
    const db = moKho(k);
    db.exec("CREATE TABLE transcript_events (created_at INTEGER)");
    db.close();
    await nhip(s);
    const d2 = moKho(k);
    d2.exec("INSERT INTO transcript_events VALUES (5)");
    d2.close();
  }],
  ["L1b pluginHooks", (s) => writeFileSync(join(s.home, ".openclaw/extensions/zalouser/dist/.setup/monitor-x.mjs"), "SuppressMessageReceivedHooks\n")],
  ["L1b cờ phát đôi", (s) => writeFileSync(join(s.home, ".openclaw/extensions/zalouser/dist/.setup/monitor-x.mjs"), "pluginHooks\n")],
];
function suaCfg(s, f) { const c = JSON.parse(docTep(s.cfg)); f(c); writeFileSync(s.cfg, JSON.stringify(c)); }
function noi(s, chu) { const p = join(s.home, "Library/Logs/openclaw/gateway.log"); writeFileSync(p, docTep(p) + chu); }
const gon = (s, ds) => ds.map((l) => l.replace(/^\S+ /, "").replaceAll(s.S, "<sân>").replace(/db:DOWN\(\d\d:\d\d\)/, "db:DOWN"));

async function nhuCu() {
  // Mười một tệp phép đo đã ký không đổi một byte so với main.
  for (const f of DA_KY) {
    const m = git("rev-parse", `origin/main:${f}`).trim();
    const b = readFileSync(join(GOC, f));
    if (createHash("sha1").update(`blob ${b.length}\0`).update(b).digest("hex") !== m) do_(f, "khác bản ở main");
  }
  const cu = git("cat-file", "-p", CANH_CU);
  // Khối mới chỉ thêm dòng: bỏ dòng thêm thì còn đúng bản cũ, trừ dòng ok được nối phần cuối.
  const moi = canhMoi();
  const ok = (x) => x.split("\n").filter((l) => l.startsWith('echo "$(date -Iseconds) ok — '));
  if (ok(moi).length !== 1 || ok(moi)[0] !== ok(cu)[0].replace('$DB_NOTE" \\', '$DB_NOTE${KTR_NOTE:+, $KTR_NOTE}" \\')) do_("dòng ok", "phải là dòng cũ nối thêm ${KTR_NOTE:+, $KTR_NOTE}");
  const con = moi.split("\n");
  for (const l of cu.split("\n")) {
    if (l === ok(cu)[0]) continue;
    const i = con.indexOf(l);
    if (i < 0) { do_("bộ canh", `dòng cũ bị sửa hay xoá: ${l.slice(0, 100)}`); break; }
    con.splice(0, i + 1);
  }

  let okCu = "", okMoi = "";
  const dem = await ket([
    ["cấu hình đúng", async () => {
      const a = dungSan({ canh: cu, khoa: null }), b = dungSan({ kho: CU });
      const [x, y] = [await nhip(a), await nhip(b)];
      okCu = gon(a, x.ok)[0] ?? ""; okMoi = gon(b, y.ok)[0] ?? "";
      if (!okCu || okMoi !== `${okCu}, tin riêng khoá 2/2`) do_("cấu hình đúng", `dòng ok: ${okMoi}`);
      if (!isDeepStrictEqual(gon(a, x.canhBao), gon(b, y.canhBao))) do_("cấu hình đúng", `cảnh báo khác bản cũ: ${y.canhBao}`);
    }],
    ...PHA_LOP.map(([ten, f]) => [ten, async () => {
      const a = dungSan({ canh: cu, khoa: null }), b = dungSan({ kho: CU });
      await f(a); await f(b);
      const [x, y] = [await nhip(a), await nhip(b)];
      if (!x.canhBao.some((l) => !/Postgres :5433/.test(l))) return do_(ten, "chỗ phá không làm bản cũ kêu");
      if (x.ma !== y.ma || x.tat !== y.tat || !isDeepStrictEqual(gon(a, x.canhBao), gon(b, y.canhBao))) do_(ten, `khác bản cũ: ${JSON.stringify(gon(b, y.canhBao))}`);
    }]),
    ...[["tệp phép kiểm bị xoá", null], ["tệp phép kiểm hỏng cú pháp", "ktr_khoa() {\n  if\n"], ["tệp phép kiểm thiếu hàm", "ktr_khac() { :; }\n"],
      ["phép kiểm chết giữa chừng", ham("return 9", "return 9")], ["phép kiểm kho ghép chết", ham("echo 2/2", "return 9")],
      // python chết vì ngoại lệ cũng thoát 1 mà không in lý do: không được tắt gateway.
      ["phép kiểm khoá thoát 1 không lý do", ham("return 1", "echo ok")], ["phép kiểm ghép thoát 1 không lý do", ham("echo 2/2", "return 1")],
      ["phép kiểm khoá không in gì", ham(":", "echo ok")]].map(([ten, khoa]) => [ten, async () => {
      const s = dungSan({ kho: CU, khoa });
      for (const w of [1, 0, 0]) xanhDung(ten, s, await nhip(s), new RegExp(`, ${KHONG_KIEM}$`), w);
    }]),
    ...CHAY.map((a) => [a.join(" "), async () => { const r = await chay(a); if (r.ma !== 0) do_(a.join(" "), `thoát ${r.ma}: ${r.ra.split("\n").filter((l) => /FAIL|✖|Error/.test(l)).slice(0, 3).join(" · ")}`); }]),
  ]);

  // Ba bên đọc dòng ok: cùng giờ, chỉ khác phần nối thêm, phải cho cùng kết quả.
  const { readLockdown } = await import(join(GOC, "scripts/lib/ops-local.mjs"));
  const { docTinHieu } = await import(join(GOC, "scripts/lib/canh-bao/doc-nguon.mjs"));
  const { docBoCanh } = await import(join(GOC, "scripts/chuan-dau-ra/ban-thu.mjs"));
  const s = dungSan();
  const now = new Date("2027-01-02T05:00:00Z"), gio = "2027-01-02T11:58:00+07:00";
  const log = join(s.logs, "zalo-watchdog.log"), alerts = join(s.logs, "zalo-watchdog-alerts.log");
  writeFileSync(alerts, "");
  const doc = async (chu) => {
    writeFileSync(log, `${gio} ${chu.replace("db:DOWN", "db:ok")}\n`);
    return {
      ops: await readLockdown({ root: s.repo, agentLogDir: s.S, now, probe: async () => true, pgrep: async () => true }),
      day: await docTinHieu({ watchdog: log, alerts }, { bayGio: now }),
      thuoc: docBoCanh({ log, alerts }, { now: now.getTime() }),
    };
  };
  const [x, y, z] = [await doc(okCu), await doc(okMoi), await doc("chữ lạ")];
  for (const k of ["ops", "day", "thuoc"]) {
    if (!isDeepStrictEqual(x[k], y[k])) do_(`bên đọc ${k}`, "dòng ok mới cho kết quả khác");
    if (isDeepStrictEqual(x[k], z[k])) do_(`bên đọc ${k}`, "đối chứng chữ lạ không đổi kết quả, phép so này mù");
  }

  if (process.env.VHZ6_CO_KHOA === "0") console.log("thước đo nguồn: CHƯA CHẠY (cần khoá máy)");
  else {
    const r = await chay(CAN_DB);
    if (r.ma !== 0 || !/^ℹ pass 1$/m.test(r.ra)) do_("thước đo nguồn", `thoát ${r.ma}: ${r.ra.split("\n").filter((l) => /✖|Error/.test(l)).slice(0, 2).join(" · ")}`);
  }
  if (loi.length) return 1;
  console.log(`${dem} phép so với bản trước vòng, ba bên đọc dòng ok, mười một tệp đã ký không đổi`);
  if (process.env.VHZ6_CO_KHOA === "0") return 3;
  console.log("VHZ6-AC-5 đạt");
  return 0;
}

const CHE_DO = { "thieu-khoa": thieuKhoa, "ma-ghep": maGhep, "nhu-cu": nhuCu };
const f = CHE_DO[process.argv[2]];
if (!f) { console.log("dùng: bo-canh.sh thieu-khoa | ma-ghep | nhu-cu"); process.exit(2); }
let ma = 2;
try { ma = await f(); } catch (e) { console.log(`HỎNG ${e.stack}`); }
for (const l of loi) console.log(`ĐỎ  ${l}`);
process.exit(loi.length ? 1 : ma);
