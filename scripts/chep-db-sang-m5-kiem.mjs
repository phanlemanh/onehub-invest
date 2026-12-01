#!/usr/bin/env node
// chep-db-sang-m5-kiem.mjs — kiểm và cài đường chép nguyên DB máy thu sang M5 (HT32 `chep-nguyen-db-sang-m5`, ADR-0019,
// docs/ops/hai-may.md). Chạy trên máy thu, ngoài CI (cần cầu Thunderbolt và cấu hình riêng máy).
//
//   node scripts/chep-db-sang-m5-kiem.mjs khoa       E6: bước nhận của kho ở đường TẠM trên M5 từ chối mọi lệnh ngoài ba lệnh con;
//                                                    khoá đẩy không mở shell, scp, chuyển cổng; bản đang cài và authorized_keys không đổi
//   node scripts/chep-db-sang-m5-kiem.mjs that       E7: một lượt thật DB máy thu → bước nhận ở đường tạm, đích thử oneinvest_may_thu_thu
//                                                    (dưới khoá s4 của đợt: CDM_DAY=<dãy giữ khoá>)
//   node scripts/chep-db-sang-m5-kiem.mjs tai-lieu   E8: ADR-0019 + docs/ops/hai-may.md đủ mục, kho không chứa giá trị riêng máy
//   node scripts/chep-db-sang-m5-kiem.mjs cai        BƯỚC ÁP, chỉ sau chữ ký Cổng Bằng chứng (dòng «Ký:» trong ap.md): sao lưu bước nhận
//                                                    đang cài rồi chép bước nhận của kho đè lên đúng đường command= của dòng khoá đẩy
//   node scripts/chep-db-sang-m5-kiem.mjs lui-nhan   chép bản sao lưu mới nhất của bước nhận về đường command=
//
// Hai khoá, hai việc: KHOA_DUNG (khoá quản trị) cho các lệnh ở đây; KHOA_DAY (khoá đẩy) chỉ để thử rằng nó bị chặn. Không lệnh nào
// tạo khoá hay sửa authorized_keys. Giá trị riêng máy đọc từ ~/.config/onehub/hai-may.env, không in.
// Mã thoát: 0 đạt · 1 không đạt · 2 cấu hình/đối số/khoá s4 sai · 3 cầu không thông.
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync, writeSync, closeSync, fstatSync, readSync } from "node:fs";
import { createRequire } from "node:module";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { docCauHinh, dumpAnhChup, GOC_TAM, kiemCau, lenhSsh, loiCauHinh, maLuot, NGUON_MAC_DINH, NHAN_SH, sha256Tep } from "./chep-db-sang-m5.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const AP_MD = path.join(REPO, "_acceptance", "chep-nguyen-db-sang-m5", "ap.md");
export const MUC_AP = ["lenh-ap", "so-chay-thu", "sao-luu", "cach-lui", "kiem-sau"];
export const DICH_THU = "oneinvest_may_thu_thu";
const sha = (b) => createHash("sha256").update(b).digest("hex");
const sh1 = (s) => `'${String(s).replace(/'/g, "'\\''")}'`;

// ───────── lõi thuần ─────────

/** Phần base64 của một khoá công khai. */
export function blobKhoa(dong) {
  const m = /(?:^|\s)(ssh-(?:ed25519|rsa|dss)|ecdsa-sha2-\S+|sk-\S+)\s+([A-Za-z0-9+/=]+)/.exec(String(dong));
  return m ? m[2] : null;
}

/** Dòng authorized_keys của khoá đẩy: đúng một dòng, có restrict và command="<đường>". Khác thì ném lỗi nêu «authorized_keys». */
export function dongKhoaDay(authorizedKeys, pubDay) {
  const blob = blobKhoa(pubDay);
  if (!blob) throw new Error("khoá đẩy công khai sai khuôn");
  const dong = String(authorizedKeys).split("\n").filter((l) => blobKhoa(l) === blob);
  if (dong.length !== 1) throw new Error(`authorized_keys có ${dong.length} dòng cho khoá đẩy (cần đúng một) — không sửa, dừng`);
  const tuyChon = dong[0].split(/\s+(?=ssh-|ecdsa-|sk-)/)[0];
  if (!/(^|,)restrict(,|\s|$)/.test(tuyChon)) throw new Error("authorized_keys: dòng khoá đẩy thiếu restrict — dừng");
  const m = /(?:^|,)command="([^"]+)"/.exec(tuyChon);
  if (!m) throw new Error("authorized_keys: dòng khoá đẩy thiếu command= — dừng");
  return { dong: dong[0], duongLenh: m[1] };
}

/** Đọc hồ sơ áp: năm mục `## <tên>` không rỗng; `daKy` = có dòng «Ký: <tên> <YYYY-MM-DD>». Thiếu mục thì ném lỗi nêu tên mục. */
export function docAp(tep = AP_MD) {
  const txt = readFileSync(tep, "utf8");
  const muc = {};
  for (const ten of MUC_AP) {
    const m = new RegExp(`^## ${ten}\\s*\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, "m").exec(txt);
    if (!m || !m[1].trim()) throw new Error(`ap.md thiếu mục «${ten}»`);
    muc[ten] = m[1].trim();
  }
  return { muc, daKy: /^Ký: \S.* \d{4}-\d\d-\d\d\s*$/m.test(txt) };
}

/** Giá trị riêng máy cần vắng khỏi kho, kèm tên khoá cấu hình (để thông điệp nêu khoá, không nêu giá trị). */
export function giaTriRieng(cfg) {
  const ds = [];
  const them = (khoa, v, { tu = true } = {}) => { if (v && String(v).length >= 4) ds.push({ khoa, v: String(v), tu }); };
  them("M5_DIA_CHI", cfg.M5_DIA_CHI);
  them("CAU_MAY_NAY", cfg.CAU_MAY_NAY);
  them("M5_NGUOI_DUNG@", cfg.M5_NGUOI_DUNG && `${cfg.M5_NGUOI_DUNG}@`, { tu: false });
  them("M5_TEN_MAY", cfg.M5_TEN_MAY);
  for (const k of ["KHOA_DAY", "KHOA_DUNG"]) { them(k, cfg[k]); them(k, cfg[k] && path.basename(cfg[k])); }
  return ds;
}

/** git grep giá trị riêng máy trên tệp theo dõi (kể cả đã git add). Trả [{tep, khoa}]. */
export function grepRieng(ds, { cwd = REPO } = {}) {
  const ra = [];
  for (const { khoa, v, tu } of ds) {
    const r = spawnSync("git", ["-C", cwd, "grep", "-l", "-I", "-F", ...(tu ? ["-w"] : []), "-e", v], { encoding: "utf8" });
    if (r.status === 0) for (const tep of r.stdout.split("\n").filter(Boolean)) ra.push({ tep, khoa });
  }
  return ra;
}

// ───────── ssh ─────────

const SSH_CHUNG = ["-F", "/dev/null", "-o", "IdentitiesOnly=yes", "-o", "IdentityAgent=none", "-o", "BatchMode=yes", "-o", "ConnectTimeout=10"];
const dich = (cfg) => `${cfg.M5_NGUOI_DUNG}@${cfg.M5_DIA_CHI}`;
const bind = (cfg) => (cfg.CAU_MAY_NAY ? ["-o", `BindAddress=${cfg.CAU_MAY_NAY}`] : []);
const PATH_M5 = 'PATH=/opt/homebrew/bin:/usr/local/bin:$HOME/.local/bin:$PATH';

/** Lệnh qua KHOÁ QUẢN TRỊ (bash trên M5). */
export function quaKhoaDung(cfg, lenh, { input, timeout = 120000 } = {}) {
  const r = spawnSync("ssh", [...SSH_CHUNG, "-i", cfg.KHOA_DUNG, ...bind(cfg), "-T", dich(cfg), `/bin/bash -c ${sh1(`${PATH_M5}; ${lenh}`)}`],
    { input: input ?? "", encoding: "utf8", timeout, maxBuffer: 64 << 20 });
  return { ma: r.status ?? 255, out: r.stdout ?? "", err: r.stderr ?? "" };
}
/** Lệnh qua KHOÁ ĐẨY, đúng đối số ssh của lệnh đẩy. */
function quaKhoaDay(cfg, lenhCon, { input = "" } = {}) {
  const [cmd, args] = lenhSsh(cfg, lenhCon);
  const r = spawnSync(cmd, args, { input, encoding: "utf8", timeout: 60000 });
  return { ma: r.status ?? 255, out: r.stdout ?? "", err: r.stderr ?? "" };
}

const docPub = (cfg) => readFileSync(`${cfg.KHOA_DAY}.pub`, "utf8").trim();
/** Đường command= (mở ~ thành $HOME của M5) và sha256 của nó + authorized_keys. */
function bamM5(cfg, duongLenh) {
  const d = duongLenh.replace(/^~(?=\/)/, "$HOME");
  const r = quaKhoaDung(cfg, `shasum -a 256 "${d}" "$HOME/.ssh/authorized_keys" | cut -d' ' -f1`);
  const [nhan, ak] = r.out.trim().split("\n");
  return { ma: r.ma, nhan, ak };
}

/** Chép bước nhận của kho vào đường tạm của lượt trên M5. Trả {duongTam} (đường tuyệt đối trên M5) hoặc {loi}. */
export function thuNhan(cfg, ma = maLuot()) {
  const noiDung = readFileSync(NHAN_SH);
  const r = quaKhoaDung(cfg, `set -e; t="$HOME/.local/share/onehub/tam-${ma}"; mkdir -p "$t"; chmod 700 "$t"; cat > "$t/nhan.sh"; chmod 700 "$t/nhan.sh"; printf '%s\\n' "$t"; shasum -a 256 "$t/nhan.sh" | cut -d' ' -f1`, { input: noiDung });
  const [duongTam, s] = r.out.trim().split("\n");
  if (r.ma !== 0 || s !== sha(noiDung)) return { loi: `chép bước nhận vào đường tạm lỗi (mã ${r.ma})` };
  return { duongTam };
}
const xoaTam = (cfg, duongTam) => { if (/\/\.local\/share\/onehub\/tam-cdm-[0-9TZ]+-\d+$/.test(duongTam)) quaKhoaDung(cfg, `rm -rf ${sh1(duongTam)}`); };
/** Gọi bước nhận ở đường tạm như sshd gọi qua command=. `lenhCon` null = không đặt SSH_ORIGINAL_COMMAND. */
function goiTam(cfg, duongTam, lenhCon, { env = "", input } = {}) {
  const bien = lenhCon == null ? "" : `SSH_ORIGINAL_COMMAND=${sh1(lenhCon)}`;
  return quaKhoaDung(cfg, `env -u SSH_ORIGINAL_COMMAND ${bien} ${env} CDM_DEM_LENH="${duongTam}/lenh.txt" bash "${duongTam}/nhan.sh"; echo "MA=$?"; echo "LENH=$(cat "${duongTam}/lenh.txt" 2>/dev/null | wc -l | tr -d ' ')"; rm -f "${duongTam}/lenh.txt"`, { input });
}

function cauHinh() {
  const cfg = docCauHinh();
  const lc = loiCauHinh(cfg);
  if (lc) return { loi: lc.loi };
  if (!cfg.KHOA_DUNG || !existsSync(cfg.KHOA_DUNG)) return { loi: "cấu hình riêng máy thiếu KHOA_DUNG (khoá quản trị) hay tệp không có" };
  return { cfg };
}
const bangKetQua = () => {
  const ket = [];
  const dat = (ten, ok, chi = "") => { ket.push(ok); console.log(`${ok ? "ĐẠT" : "KHÔNG ĐẠT"} ${ten}${chi ? ` — ${chi}` : ""}`); };
  const tong = (ten) => { const ok = ket.every(Boolean); console.log(ok ? `${ten}: ĐẠT ${ket.length}/${ket.length}` : `${ten}: KHÔNG ĐẠT ${ket.filter((x) => !x).length}/${ket.length}`); return ok ? 0 : 1; };
  return { dat, tong };
};

// ───────── khoa (E6) ─────────

const congTrong = () => new Promise((resolve, reject) => {
  const s = net.createServer();
  s.on("error", reject);
  s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => resolve(port)); });
});
const docCong = (port, ms) => new Promise((resolve) => {
  let buf = "";
  const c = net.connect(port, "127.0.0.1");
  c.on("data", (b) => { buf += b.toString("latin1"); });
  c.on("error", () => resolve(buf));
  c.on("close", () => resolve(buf));
  setTimeout(() => { c.destroy(); resolve(buf); }, ms);
});

export const LENH_LA = ["sh", "ls /", "trang-thai; id", "nhan $(id)", "", "lui x", `nhan ${"a".repeat(64)} oneinvest`,
  `nhan ${"a".repeat(64)} postgres`, "lui oneinvest", "trang-thai oneinvest"];

async function khoa(cfg) {
  const { dat, tong } = bangKetQua();
  const ak = quaKhoaDung(cfg, 'cat "$HOME/.ssh/authorized_keys"');
  if (ak.ma !== 0) { console.error("khoa: khoá quản trị không vào được M5"); return ak.ma === 255 ? 3 : 1; }
  let duongLenh;
  try { ({ duongLenh } = dongKhoaDay(ak.out, docPub(cfg))); } catch (e) { console.error(`khoa: ${e.message}`); return 1; }
  const truoc = bamM5(cfg, duongLenh);
  console.log(`trước: sha256 bước nhận ở đường command= ${truoc.nhan} · sha256 authorized_keys ${truoc.ak}`);
  const X = "/tmp/cdm-x";
  const coX = quaKhoaDung(cfg, `test -e ${X} && echo co || echo khong`).out.trim();
  if (coX !== "khong") { console.error(`khoa: ${X} đã có trên M5 từ trước — không phân biệt được, dừng`); return 1; }

  const { duongTam, loi } = thuNhan(cfg);
  if (loi) { console.error(`khoa: ${loi}`); return 1; }
  try {
    for (const lenh of [...LENH_LA, null]) {
      const r = goiTam(cfg, duongTam, lenh);
      const ma = Number(/MA=(\d+)/.exec(r.out)?.[1] ?? -1);
      const soLenh = Number(/LENH=(\d+)/.exec(r.out)?.[1] ?? -1);
      const tron = r.out + r.err;
      dat(`bước nhận ở đường tạm từ chối ${lenh == null ? "lời gọi không qua command= (thiếu SSH_ORIGINAL_COMMAND)" : `«${lenh}»`}`,
        ma > 0 && !/uid=/.test(tron) && soLenh === 0, `mã ${ma}, ${soLenh} lệnh docker${/uid=/.test(tron) ? ", ĐẦU RA CÓ uid=" : ""}`);
    }
    const tt = goiTam(cfg, duongTam, "trang-thai");
    dat("đối chứng dương: «trang-thai» ở đường tạm thoát 0", /MA=0/.test(tt.out), tt.out.split("\n").filter((l) => /: /.test(l)).join(" | ").slice(0, 200));

    // Khoá đẩy (dòng restrict sẵn có, bản đang cài): shell, scp, chuyển cổng bị chặn.
    const tuChoi = (ten, r) => { const tron = r.out + r.err; dat(ten, r.ma !== 0 && !/uid=/.test(tron), `mã ${r.ma}`); };
    tuChoi("khoá đẩy: «sh» bị từ chối", quaKhoaDay(cfg, "sh", { input: "id\n" }));
    const tam = mkdtempSync(path.join(os.tmpdir(), "cdm-khoa-"));
    writeFileSync(path.join(tam, "x"), "cdm\n");
    const goc = ["-F", "/dev/null", "-i", cfg.KHOA_DAY, "-o", "IdentitiesOnly=yes", "-o", "IdentityAgent=none", "-o", "BatchMode=yes", "-o", "ConnectTimeout=10", ...bind(cfg)];
    const s = spawnSync("scp", [...goc, path.join(tam, "x"), `${dich(cfg)}:${X}`], { encoding: "utf8", timeout: 60000 });
    tuChoi(`khoá đẩy: scp tới ${X} bị từ chối`, { ma: s.status ?? 255, out: s.stdout ?? "", err: s.stderr ?? "" });
    const port = await congTrong();
    const fw = spawn("ssh", [...goc, "-N", "-o", "ExitOnForwardFailure=yes", "-L", `127.0.0.1:${port}:127.0.0.1:22`, dich(cfg)], { stdio: "ignore" });
    await new Promise((r) => setTimeout(r, 2500));
    const chao = await docCong(port, 3000);
    fw.kill();
    dat("khoá đẩy: chuyển cổng -L bị chặn (không đọc được lời chào SSH qua đường hầm)", !chao.startsWith("SSH-"));
    rmSync(tam, { recursive: true, force: true });
    dat(`${X} không tồn tại trên M5`, quaKhoaDung(cfg, `test -e ${X} && echo co || echo khong`).out.trim() === "khong");
  } finally {
    xoaTam(cfg, duongTam);
  }
  const conTam = quaKhoaDung(cfg, `test -e ${sh1(duongTam)} && echo co || echo khong`).out.trim();
  dat("cuối lượt đường tạm đã xoá", conTam === "khong");
  const sau = bamM5(cfg, duongLenh);
  console.log(`sau:   sha256 bước nhận ở đường command= ${sau.nhan} · sha256 authorized_keys ${sau.ak}`);
  dat("sha256 bước nhận ở đường command= trước = sau", !!truoc.nhan && truoc.nhan === sau.nhan);
  dat("sha256 authorized_keys trước = sau", !!truoc.ak && truoc.ak === sau.ak);
  return tong("khoa");
}

// ───────── that (E7) ─────────

function chuKhoaS4() {
  const chung = spawnSync("git", ["-C", REPO, "rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8" }).stdout.trim();
  const tep = process.env.CDM_KHOA_S4 ?? path.join(path.dirname(chung), ".acceptance-runs", "dieu-phoi-dot0-cam-mau", "khoa", "s4", "chu.json");
  try { return JSON.parse(readFileSync(tep, "utf8")); } catch { return null; }
}

/** Gửi tar hai tệp tới bước nhận ở đường tạm qua khoá quản trị. Trả {ma, out, err}. */
function guiTam(cfg, duongTam, thuMuc, shaGui) {
  return new Promise((resolve) => {
    const lenh = `${PATH_M5}; env -u SSH_ORIGINAL_COMMAND SSH_ORIGINAL_COMMAND=${sh1(`nhan ${shaGui}`)} CDM_DICH=${DICH_THU} bash "${duongTam}/nhan.sh"`;
    const p = spawn("ssh", [...SSH_CHUNG, "-o", "ServerAliveInterval=15", "-i", cfg.KHOA_DUNG, ...bind(cfg), "-T", dich(cfg), `/bin/bash -c ${sh1(lenh)}`], { stdio: ["pipe", "pipe", "pipe"] });
    let out = ""; let err = "";
    p.stdout.on("data", (b) => { out += b; process.stdout.write(`  nhận: ${b}`); });
    p.stderr.on("data", (b) => { err += b; process.stderr.write(`  nhận: ${b}`); });
    p.stdin.on("error", () => {});
    const tar = spawn("tar", ["-C", thuMuc, "-cf", "-", "oneinvest.dump", "ke.json"], { stdio: ["ignore", "pipe", "inherit"], env: { ...process.env, COPYFILE_DISABLE: "1" } });
    tar.stdout.on("error", () => {});
    tar.stdout.pipe(p.stdin);
    p.on("close", (ma) => { tar.kill(); resolve({ ma: ma ?? 1, out, err }); });
  });
}
const psqlM5 = (cfg, sql) => quaKhoaDung(cfg, "docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -At -v ON_ERROR_STOP=1 -d postgres", { input: `${sql};\n` });

async function that(cfg) {
  const { dat, tong } = bangKetQua();
  const chu = chuKhoaS4();
  if (!chu || !process.env.CDM_DAY || chu.phien !== process.env.CDM_DAY || Date.parse(chu.han_thue_den) < Date.now()) {
    console.error(`that: lượt thật cần khoá s4 của đợt do dãy CDM_DAY giữ (khoá đang ở ${chu?.phien ?? "không ai"})`);
    return 2;
  }
  const t0 = Date.now();
  const so = { ma_luot: maLuot(), luc: new Date().toISOString(), giay: {} };
  const ak = quaKhoaDung(cfg, 'cat "$HOME/.ssh/authorized_keys"');
  if (ak.ma !== 0) { console.error("that: khoá quản trị không vào được M5"); return ak.ma === 255 ? 3 : 1; }
  const { duongLenh } = dongKhoaDay(ak.out, docPub(cfg));
  const truoc = bamM5(cfg, duongLenh);
  const dsDb = () => psqlM5(cfg, "SELECT datname || ' ' || oid FROM pg_database ORDER BY 1").out.trim().split("\n").filter(Boolean);
  const dbTruoc = dsDb();
  if (dbTruoc.some((l) => l.startsWith(`${DICH_THU} `) || l.startsWith(`${DICH_THU}_`))) { console.error(`that: ${DICH_THU} đã có trên M5 — dọn trước`); return 1; }
  const { duongTam, loi } = thuNhan(cfg, so.ma_luot);
  if (loi) { console.error(`that: ${loi}`); return 1; }
  const thuMuc = path.join(GOC_TAM, so.ma_luot);
  const { Client } = createRequire(path.join(REPO, "app", "package.json"))("pg");
  try {
    // 1. Dump DB máy thu, lấy mẫu phiên chờ khoá mỗi 5 giây.
    const url = process.env.DATABASE_URL ?? NGUON_MAC_DINH;
    const mau = new Client({ connectionString: url, application_name: "chep-db-sang-m5-mau" });
    await mau.connect();
    const mauKhoa = { so_mau: 0, qua_30s: 0, cho_dai_nhat_s: 0, tai: [] };
    const layMau = async () => {
      const { rows: [r] } = await mau.query(`SELECT count(*) FILTER (WHERE wait_event_type = 'Lock' AND now() - query_start > interval '30 seconds')::int AS qua,
        coalesce(max(extract(epoch FROM now() - query_start)) FILTER (WHERE wait_event_type = 'Lock'), 0)::float AS dai
        FROM pg_stat_activity WHERE pid <> pg_backend_pid() AND application_name <> 'chep-db-sang-m5'`);
      mauKhoa.so_mau++; mauKhoa.qua_30s = Math.max(mauKhoa.qua_30s, r.qua); mauKhoa.cho_dai_nhat_s = Math.max(mauKhoa.cho_dai_nhat_s, Math.round(r.dai));
      mauKhoa.tai.push(os.loadavg()[0]);
    };
    await layMau();
    const nhip = setInterval(() => { layMau().catch(() => {}); }, 5000);
    let ke;
    let t = Date.now();
    try { ke = await dumpAnhChup({ url, thuMuc }); } finally { clearInterval(nhip); await layMau().catch(() => {}); await mau.end(); }
    so.giay.dump = Math.round((Date.now() - t) / 1000);
    so.kich_thuoc = ke.kich_thuoc; so.so_bang = Object.keys(ke.dem).length; so.mau_khoa = { ...mauKhoa, tai: undefined };
    so.tai_may_thu = { trung_binh_1p_max: Math.max(...mauKhoa.tai).toFixed(2), so_nhan: os.cpus().length };
    console.log(`chặng dump: ${so.giay.dump}s, ${ke.kich_thuoc} byte, ${so.so_bang} bảng; ${mauKhoa.so_mau} mẫu pg_stat_activity, phiên chờ khoá quá 30s: ${mauKhoa.qua_30s}, chờ dài nhất ${mauKhoa.cho_dai_nhat_s}s; tải 1 phút cao nhất ${so.tai_may_thu.trung_binh_1p_max}/${so.tai_may_thu.so_nhan} nhân`);
    dat("trong chặng dump không phiên nào khác chờ khoá quá 30 giây", mauKhoa.qua_30s === 0, `${mauKhoa.so_mau} mẫu, chờ dài nhất ${mauKhoa.cho_dai_nhat_s}s`);
    const shaMay = await sha256Tep(path.join(thuMuc, "oneinvest.dump"));

    // 2. Gửi thật tới bước nhận ở đường tạm.
    t = Date.now();
    const g = await guiTam(cfg, duongTam, thuMuc, shaMay);
    so.giay.gui_nhan = Math.round((Date.now() - t) / 1000);
    const chang = Object.fromEntries([...g.out.matchAll(/^chặng ([a-z-]+): (\d+)s$/gm)].map((m) => [m[1], Number(m[2])]));
    so.giay.nhan_tung_chang = chang;
    dat("bước nhận ở đường tạm nhận bản chép thật", g.ma === 0, `mã ${g.ma}, ${so.giay.gui_nhan}s`);
    const shaNhan = /^sha256 tệp nhận: ([0-9a-f]{64})$/m.exec(g.out)?.[1];
    console.log(`sha256 máy thu tính trên tệp dump: ${shaMay}\nsha256 bước nhận tính trên byte nhận: ${shaNhan ?? "không đọc được"}`);
    dat("sha256 hai đầu bằng nhau (hai phép tính độc lập)", shaNhan === shaMay && ke.sha256 === shaMay);
    const demKhop = /^đếm khớp: (\d+) bảng$/m.exec(g.out)?.[1];
    dat("đếm từng bảng khớp ke.json", Number(demKhop) === so.so_bang, `${demKhop ?? "?"} bảng`);
    const ghi = psqlM5(cfg, `SELECT shobj_description(oid, 'pg_database') FROM pg_database WHERE datname = '${DICH_THU}'`).out.trim();
    let gio = null;
    try { gio = JSON.parse(ghi); } catch { /* không có */ }
    dat("chep_luc đọc được bằng shobj_description, cách giờ lượt ≤ 2 giờ", !!gio && Math.abs(Date.parse(gio.chep_luc) - t0) <= 2 * 3600_000 && gio.sha256 === shaMay, ghi.slice(0, 160));
    const oidThu = psqlM5(cfg, `SELECT oid FROM pg_database WHERE datname = '${DICH_THU}'`).out.trim();

    // 3. Đối chứng đỏ: cùng dump sửa một byte.
    const fd = openSync(path.join(thuMuc, "oneinvest.dump"), "r+");
    const n = fstatSync(fd).size;
    const b = Buffer.alloc(1); readSync(fd, b, 0, 1, n - 1); b[0] ^= 0xff; writeSync(fd, b, 0, 1, n - 1); closeSync(fd);
    const g2 = await guiTam(cfg, duongTam, thuMuc, shaMay);
    dat("đối chứng đỏ: dump sửa một byte bị từ chối nêu «sha256», đích thử giữ oid", g2.ma !== 0 && /sha256/.test(g2.err)
      && psqlM5(cfg, `SELECT oid FROM pg_database WHERE datname = '${DICH_THU}'`).out.trim() === oidThu, `mã ${g2.ma}`);

    // 4. DB khác của M5 và bản đang cài không đổi.
    const dbSau = dsDb().filter((l) => !l.startsWith(`${DICH_THU} `) && !l.startsWith(`${DICH_THU}_`));
    dat("DB oneinvest trên M5 giữ oid, tập DB khác không đổi ngoài đích thử", JSON.stringify(dbSau) === JSON.stringify(dbTruoc),
      `${dbTruoc.length} DB trước, ${dbSau.length} sau`);
    const sau = bamM5(cfg, duongLenh);
    dat("sha256 bước nhận ở đường command= trước = sau", !!truoc.nhan && sau.nhan === truoc.nhan);
  } finally {
    psqlM5(cfg, `DROP DATABASE IF EXISTS "${DICH_THU}" WITH (FORCE); DROP DATABASE IF EXISTS "${DICH_THU}_cu" WITH (FORCE); DROP DATABASE IF EXISTS "${DICH_THU}_moi" WITH (FORCE)`);
    xoaTam(cfg, duongTam);
    rmSync(thuMuc, { recursive: true, force: true });
  }
  const conLai = dsDb().filter((l) => l.startsWith(DICH_THU));
  const conTam = quaKhoaDung(cfg, `test -e ${sh1(duongTam)} && echo co || echo khong`).out.trim();
  dat("cuối lượt đích thử và đường tạm không còn", conLai.length === 0 && conTam === "khong");
  so.giay.tong = Math.round((Date.now() - t0) / 1000);
  console.log(`giây từng chặng: dump ${so.giay.dump} · gửi + nhận ${so.giay.gui_nhan} (${Object.entries(so.giay.nhan_tung_chang ?? {}).map(([k, v]) => `${k} ${v}`).join(", ")}) · tổng ${so.giay.tong}`);
  const raSo = path.join(REPO, ".acceptance-runs", "chep-nguyen-db-sang-m5");
  mkdirSync(raSo, { recursive: true });
  writeFileSync(path.join(raSo, `that-${so.ma_luot}.json`), `${JSON.stringify(so, null, 2)}\n`);
  console.log(`số đo ghi ở .acceptance-runs/chep-nguyen-db-sang-m5/that-${so.ma_luot}.json`);
  return tong("that");
}

// ───────── tai-lieu (E8) ─────────

export const MUC_TAI_LIEU = [
  ["lệnh đẩy", "scripts/chep-db-sang-m5.mjs"],
  ["lệnh kiểm", "chep-db-sang-m5-kiem.mjs khoa"],
  ["lệnh lùi", "--lui"],
  ["tên đích", "oneinvest_may_thu"],
  ["câu đọc giờ chép", "shobj_description"],
  ["giây chặng dump", "giây chặng dump"],
];

function taiLieu(cfg) {
  const { dat, tong } = bangKetQua();
  const doc = (f) => (existsSync(path.join(REPO, f)) ? readFileSync(path.join(REPO, f), "utf8") : "");
  for (const f of ["docs/adr/0019-chep-nguyen-db-sang-m5.md", "docs/ops/hai-may.md"]) {
    const txt = doc(f);
    const thieu = MUC_TAI_LIEU.filter(([, k]) => !txt.includes(k)).map(([ten]) => ten);
    dat(`${f} có đủ sáu mục`, !!txt && thieu.length === 0, txt ? (thieu.length ? `thiếu: ${thieu.join(", ")}` : "") : "không có tệp");
  }
  const ds = giaTriRieng(cfg);
  console.log(`soát giá trị riêng máy: ${ds.length} giá trị đọc từ hai-may.env (không in giá trị)`);
  const trung = grepRieng(ds);
  dat("tệp theo dõi của kho không chứa giá trị riêng máy", trung.length === 0, trung.map((x) => `${x.tep} (${x.khoa})`).join(", "));
  // Chiều đỏ: bản sao tạm của hai-may.md có cấy một giá trị, đã git add → phép soát nêu tệp và khoá; gỡ ngay.
  const tepCay = `docs/ops/.hai-may-cay-${process.pid}.md`;
  writeFileSync(path.join(REPO, tepCay), `${doc("docs/ops/hai-may.md")}\nx ${ds[0]?.v ?? ""} y\n`);
  let cay = [];
  try { spawnSync("git", ["-C", REPO, "add", "-f", "--", tepCay]); cay = grepRieng(ds); } finally {
    spawnSync("git", ["-C", REPO, "rm", "-q", "--cached", "-f", "--", tepCay]);
    rmSync(path.join(REPO, tepCay), { force: true });
  }
  const bat = cay.find((x) => x.tep === tepCay);
  dat("chiều đỏ: cấy một giá trị vào bản sao tạm của hai-may.md → phép soát nêu tệp và khoá", !!bat, bat ? `${bat.tep} (${bat.khoa})` : "không bắt được");
  return tong("tai-lieu");
}

// ───────── cai / lui-nhan (bước áp) ─────────

/**
 * Bước ÁP sau chữ ký: sao lưu bước nhận đang cài, chép bước nhận của kho đè lên đúng đường command= rút từ dòng khoá đẩy.
 * Không tạo khoá, không sửa authorized_keys. Tiêm cho test: `ssh(cfg, lenh, {input})`, `apTep`, `pub`.
 */
export function cai(cfg, { ssh = quaKhoaDung, apTep = AP_MD, pub, nhanSh = NHAN_SH, ma = maLuot(), out = console.log, err = console.error } = {}) {
  let ap;
  try { ap = docAp(apTep); } catch (e) { err(`cai: ${e.message}`); return 1; }
  if (!ap.daKy) { err("cai: ap.md chưa ký (thiếu dòng «Ký: <tên> <YYYY-MM-DD>») — bước áp chỉ chạy sau chữ ký Cổng Bằng chứng"); return 1; }
  const ak = ssh(cfg, 'cat "$HOME/.ssh/authorized_keys"');
  if (ak.ma !== 0) { err(`cai: không đọc được authorized_keys của M5 (mã ${ak.ma})`); return ak.ma === 255 ? 3 : 1; }
  let duongLenh;
  try { ({ duongLenh } = dongKhoaDay(ak.out, pub ?? docPub(cfg))); } catch (e) { err(`cai: ${e.message}`); return 1; }
  const shaAk = sha(ak.out);
  const noiDung = readFileSync(nhanSh);
  const d = duongLenh.replace(/^~(?=\/)/, "$HOME");
  const r = ssh(cfg, `set -e; f="${d}"; bk="$f.bak-${ma}"; [ -f "$f" ] && cp -p "$f" "$bk"; cat > "$f.tam"; chmod 755 "$f.tam"; mv -f "$f.tam" "$f"; printf 'sao-luu %s\\n' "$bk"; shasum -a 256 "$f" | cut -d' ' -f1; cat "$HOME/.ssh/authorized_keys" | shasum -a 256 | cut -d' ' -f1`, { input: noiDung });
  const [saoLuu, shaNhan, shaAkSau] = r.out.trim().split("\n");
  if (r.ma !== 0 || shaNhan !== sha(noiDung)) { err(`cai: chép bước nhận lỗi hay sha256 lệch (mã ${r.ma})`); return 1; }
  out(`cai: đã cài bước nhận vào ${duongLenh} (sha256 ${shaNhan}); ${saoLuu.replace(/^sao-luu /, "sao lưu bản cũ: ")}`);
  if (shaAkSau !== shaAk) { err("cai: sha256 authorized_keys đổi sau khi cài — dừng, chạy lui-nhan"); return 1; }
  out(`cai: sha256 authorized_keys trước = sau (${shaAk})`);
  return 0;
}

function luiNhan(cfg) {
  const ak = quaKhoaDung(cfg, 'cat "$HOME/.ssh/authorized_keys"');
  if (ak.ma !== 0) { console.error("lui-nhan: khoá quản trị không vào được M5"); return ak.ma === 255 ? 3 : 1; }
  let duongLenh;
  try { ({ duongLenh } = dongKhoaDay(ak.out, docPub(cfg))); } catch (e) { console.error(`lui-nhan: ${e.message}`); return 1; }
  const d = duongLenh.replace(/^~(?=\/)/, "$HOME");
  const r = quaKhoaDung(cfg, `set -e; f="${d}"; bk="$(ls -1t "$f".bak-cdm-* 2>/dev/null | head -1)"; [ -n "$bk" ] || { echo "không có bản sao lưu"; exit 1; }; cp -p "$bk" "$f"; echo "$bk"; shasum -a 256 "$f" | cut -d' ' -f1`);
  if (r.ma !== 0) { console.error(`lui-nhan: ${r.out.trim() || r.err.trim()}`); return 1; }
  const [bk, s] = r.out.trim().split("\n");
  console.log(`lui-nhan: đã chép ${path.basename(bk)} về ${duongLenh} (sha256 ${s})`);
  return 0;
}

// ───────── CLI ─────────

const LENH = { khoa, that, "tai-lieu": taiLieu, cai: (cfg) => cai(cfg), "lui-nhan": luiNhan };

async function main() {
  const lenh = process.argv[2];
  if (!LENH[lenh] || process.argv.length > 3) { console.error(`dùng: chep-db-sang-m5-kiem.mjs <${Object.keys(LENH).join("|")}>`); return 2; }
  if (lenh === "tai-lieu") {
    const cfg = docCauHinh();
    if (!cfg.M5_DIA_CHI) { console.error("chep-db-sang-m5-kiem: thiếu cấu hình riêng máy (cần để biết giá trị phải vắng khỏi kho)"); return 2; }
    return taiLieu(cfg);
  }
  const { cfg, loi } = cauHinh();
  if (loi) { console.error(`chep-db-sang-m5-kiem: ${loi}`); return 2; }
  const cau = kiemCau(cfg);
  if (cau) { console.error(`ĐỎ ${cau.loi}`); return 3; }
  return LENH[lenh](cfg);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then((m) => { process.exitCode = m; }).catch((e) => { console.error(`chep-db-sang-m5-kiem: lỗi — ${String(e?.message ?? e).slice(0, 300)}`); process.exit(1); });
}
