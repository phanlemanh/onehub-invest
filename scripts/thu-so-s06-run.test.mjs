// thu-so-s06-run.test.mjs — test wrapper lịch thu số S06 (claudedp-0312-19 phần B + claudedp-0312-21).
// Không đòi DB, mạng, trình duyệt: `node` là SHIM ghi lời gọi và đáp theo kịch bản; môi trường
// dựng tường minh (KHÔNG kế thừa env của máy — luật 1511-3). Mỗi nhóm ca có ca «-đỏ»: chạy lại
// đúng phần kiểm trên bản wrapper ĐỘT BIẾN ở thư mục tạm và chứng minh ca dương phải đỏ.
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync, chmodSync, copyFileSync, symlinkSync, statSync, utimesSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = new URL("../", import.meta.url).pathname.replace(/\/$/, "");
const WRAPPER_GOC = fileURLToPath(new URL("./thu-so-s06-run.sh", import.meta.url));
const BASH = "/bin/bash";
const NGAY = "2026-12-03"; // ngày cố định qua THU_SO_S06_NGAY — tên tệp dấu đo được trước
const GIA_TRI_COI = "https://goc-vi-du.invalid"; // địa chỉ GIẢ của fixture env — không phải nguồn nào
const DONG = `S06_WEB_BASE=${GIA_TRI_COI}`;
const DUONG_THU = "/trong-kho/pipeline/thu-so-s06.mjs"; // giá trị THU_SO_S06_SCRIPT: shim nhận nó làm argv[0]
const TAT_CA = [];      // thư mục tạm để dọn
const TIEN_TRINH = [];  // tiến trình nền đã mở: KILL khi test thoát
process.on("exit", () => {
  for (const p of TIEN_TRINH) { try { p.kill("SIGKILL"); } catch {} }
  for (const d of TAT_CA) rmSync(d, { recursive: true, force: true });
});
// dọn xong mọi ca, TRƯỚC khi tiến trình test chờ sự kiện cuối: một wrapper còn sống giữ ống là cả bộ treo
after(() => {
  for (const p of TIEN_TRINH) { try { p.kill("SIGKILL"); } catch {} }
});

// SHIM node: wrapper chỉ gọi node đúng một lần (chạy bộ thu) — ghi đối số và ba biến truyền sang,
// rồi đáp theo kịch bản SHIM_*. Không in giá trị nào khác.
const SHIM = (logGoi) => `#!/bin/bash
case "$*" in *quyen-thu.mjs*) exec "${process.execPath}" "$@" ;; esac
echo "$*" >> "${logGoi}.argv"
echo "base=\${S06_WEB_BASE:-<trong>}|nguong=\${S06_NGUONG_CAPTCHA:-<trong>}|wrapper=\${S06_TU_WRAPPER:-<trong>}" >> "${logGoi}.env"
echo "viec can thu: shim"
if [ "\${SHIM_IN_DAU:-0}" = "1" ]; then
  echo "DUNG — loi chan lien tiep dat nguong \${S06_NGUONG_CAPTCHA} (chan-captcha) · S06_DUNG_CAPTCHA=\${S06_NGUONG_CAPTCHA}"
fi
if [ -n "\${SHIM_IN_NGAY:-}" ]; then
  echo "DUNG NGAY — chan-\${SHIM_IN_NGAY} (Retry-After 69743 giay) · S06_DUNG_NGAY=\${SHIM_IN_NGAY}"
fi
# ép trễ (W17): 0.5 → chậm rồi ghi dấu đã chậm; giu → đứng yên trong khe (chưa gắn bẫy) tới khi bị giết, trần 20 giây
case "\${SHIM_TRE:-}" in
  0.5) sleep 0.5; : > "${logGoi}.cham-thu" ;;
  giu) for _ in $(seq 400); do sleep 0.05; done ;;
esac
# tệp pid ghi SAU khi gắn bẫy: nó là dấu «sẵn sàng nhận tín hiệu» mà guiTERM chờ
case "\${SHIM_TREO:-0}" in
  1) trap 'exit 143' TERM INT; echo "$$" > "${logGoi}.pid"; sleep 60 >/dev/null 2>&1 & wait $!; exit 0 ;;
  2) trap '' TERM INT; echo "$$" > "${logGoi}.pid"; while :; do sleep 1; done ;;
  3) trap 'sleep 2 >/dev/null 2>&1; exit 130' TERM INT; echo "$$" > "${logGoi}.pid"; sleep 60 >/dev/null 2>&1 & wait $!; exit 0 ;;
esac
if [ "\${SHIM_GOI_GIU:-0}" = "1" ]; then ( sleep 25 ) & fi   # tiến trình cháu giữ stdout (ống) 25 giây
exit "\${SHIM_RC:-0}"
`;

// STAT giả kiểu GNU (chỉ dựng trên macOS): -c in quyền/mtime; -f là «trạng thái hệ tệp» → thoát 0 với chữ không phải số (như Linux thật)
const STAT_GNU = `#!/bin/bash
if [ "$1" = "-c" ]; then
  case "$2" in '%a') /usr/bin/stat -f '%Lp' "$3" ;; %Y) /usr/bin/stat -f %m "$3" ;; *) exit 1 ;; esac
  exit 0
fi
if [ "$1" = "-f" ]; then echo "khong-phai-so"; exit 0; fi
exec /usr/bin/stat "$@"
`;

// Mốc gắn bẫy của script: đúng hai dòng liền nhau, TERM trước INT. Bản chép ghi dấu `.bay` ngay sau mốc để
// guiTERM biết script đã gắn bẫy; mốc thiếu, thừa hay đảo thứ tự thì ném lỗi THƯỜNG gọi tên mốc.
const MOC_BAY = "trap 'chuyen_tin_hieu TERM' TERM\ntrap 'chuyen_tin_hieu INT' INT\n";
const TRE_SCRIPT = {
  "0.5": 'sleep 0.5; : > "$LOG_GOI.cham-script"\n',
  giu: "for _ in $(seq 400); do sleep 0.05; done\n", // đứng yên trong khe tới khi bị giết, trần 20 giây
};

function moiTruong(doi = [], { gnuStat = false, envThem = {}, treScript = "" } = {}) {
  const home = mkdtempSync(join(tmpdir(), "thusos06-"));
  TAT_CA.push(home);
  const bin = join(home, "bin");
  mkdirSync(bin);
  mkdirSync(join(home, "tmp"));
  const root = join(home, "repo"); // wrapper ROOT = thư mục cha của scripts/
  mkdirSync(join(root, "scripts"), { recursive: true });
  mkdirSync(join(root, "state"), { recursive: true });
  let ma = readFileSync(WRAPPER_GOC, "utf8");
  for (const [tim, thay] of doi) {
    // lỗi THƯỜNG, không phải lỗi khẳng định: ca «-đỏ» chỉ công nhận khi chính phần kiểm ném
    if (!ma.includes(tim)) throw new Error(`mốc đột biến không còn trong wrapper: «${tim.slice(0, 44)}»`);
    ma = ma.replace(tim, thay);
  }
  const soMoc = ma.split(MOC_BAY).length - 1;
  if (soMoc !== 1) throw new Error(`mốc gắn bẫy phải có đúng một chỗ (hai dòng trap TERM rồi INT liền nhau), thấy ${soMoc}`);
  ma = ma.replace(MOC_BAY, `${treScript ? TRE_SCRIPT[treScript] : ""}${MOC_BAY}: > "$LOG_GOI.bay"\n`);
  const wrapper = join(root, "scripts", "thu-so-s06-run.sh");
  writeFileSync(wrapper, ma, { mode: 0o755 });
  const logGoi = join(home, "goi");
  writeFileSync(join(bin, "node"), SHIM(logGoi), { mode: 0o755 });
  // BT12 nấc 2 (claudedp-2912-11): cổng quyền gọi collector/contract/quyen-thu.mjs —
  // chép người đọc vào cây và cho node giả cho nó chạy thật; tệp quyền tạm bật S06 mặc định.
  mkdirSync(join(root, "collector", "contract"), { recursive: true });
  copyFileSync(fileURLToPath(new URL("../collector/contract/quyen-thu.mjs", import.meta.url)), join(root, "collector", "contract", "quyen-thu.mjs"));
  const tepQuyen = join(home, "quyen.json");
  writeFileSync(tepQuyen, JSON.stringify({ schemaVersion: 1, phat_luc: new Date().toISOString(), nguon: { S06: { chay: true, ly_do: "", don_vi: [] } } }));
  if (gnuStat && process.platform === "darwin") writeFileSync(join(bin, "stat"), STAT_GNU, { mode: 0o755 }); // Linux đã có GNU thật
  const goc = join(root, "state", "thu-so-s06");
  const khoa = join(goc, "khoa-luot");
  const markDir = join(home, "dau");
  const log = join(home, "log", "thu-so-s06.log");
  const tepEnv = join(home, "env", "s06-thu-so.env");
  const mark = join(markDir, `thu-so-s06-dung-ngay-${NGAY}`);
  for (const d of [markDir, join(home, "env"), join(home, "log")]) mkdirSync(d);
  writeFileSync(tepEnv, `${DONG}\n`, { mode: 0o600 });
  const envCoSo = {
    PATH: `${bin}:/usr/bin:/bin:/usr/sbin:/sbin`,
    HOME: home,
    TMPDIR: join(home, "tmp"),
    ONEHUB_TRINH_DUYET: "cft",
    ONEHUB_BROWSER_CFT: join(bin, "node"), // tệp thật, chạy được
    S06_TIN_TRONG_NGAY: "4",
    THU_SO_S06_GOC: goc,
    THU_SO_S06_KHOA: khoa,
    THU_SO_S06_MARK_DIR: markDir,
    THU_SO_S06_LOG: log,
    THU_SO_S06_ENV_TEP: tepEnv,
    THU_SO_S06_SCRIPT: DUONG_THU,
    THU_SO_S06_NGAY: NGAY,
    THU_SO_S06_TRUC_TIEN: "1",
    LOG_GOI: logGoi,
    QUYEN_THU_TEP: tepQuyen,
    ...envThem,
  };
  const doc = (f) => (existsSync(f) ? readFileSync(f, "utf8") : "");
  const mt = {
    home, bin, root, wrapper, goc, khoa, markDir, log, tepEnv, mark, logGoi, envCoSo,
    ghiEnv(noiDung, che) { writeFileSync(mt.tepEnv, noiDung); chmodSync(mt.tepEnv, che); },
    chay(thamSo, kich = {}, suEnv = {}) {
      return spawnSync(BASH, [wrapper, ...thamSo], { env: { ...envCoSo, ...suEnv, ...kich }, encoding: "utf8", timeout: 40_000 });
    },
    mo(thamSo, kich = {}) {
      const p = spawn(BASH, [wrapper, ...thamSo], { env: { ...envCoSo, ...kich }, stdio: ["ignore", "pipe", "pipe"] });
      TIEN_TRINH.push(p);
      return p;
    },
    argv() { return doc(`${logGoi}.argv`).trim() ? doc(`${logGoi}.argv`).trim().split("\n") : []; },
    argvCuoi() { return mt.argv().at(-1) ?? ""; },
    envCuoi() { const a = doc(`${logGoi}.env`).trim(); return a ? a.split("\n").at(-1) : ""; },
    soGoi() { return mt.argv().length; },
    log() { return doc(log); },
    cheDo(f) { return (statSync(f).mode & 0o777).toString(8).padStart(3, "0"); }, // quyền đọc bằng Node: đúng trên macOS lẫn Linux
    pidCon() { return Number(doc(`${logGoi}.pid`).trim()); },
    async doiGoi(n) {
      for (let i = 0; i < 200 && mt.soGoi() < n; i++) await new Promise((r) => setTimeout(r, 50));
      assert.ok(mt.soGoi() >= n, "bộ thu giả phải được gọi");
    },
    doi(p, ms = 15_000) {
      return new Promise((res, rej) => {
        const t = setTimeout(() => {
          const nhan = /wrapper nhận (TERM|INT)/.test(mt.log()) ? "đã" : "chưa";
          rej(new assert.AssertionError({ message: `quá hạn chờ wrapper thoát · ${nhan} nhận tín hiệu` }));
        }, ms);
        p.once("close", (code) => { clearTimeout(t); res(code); });
      });
    },
    // chỗ DUY NHẤT gửi TERM: chờ bộ thu giả (tệp pid) và script (dấu .bay) đều gắn bẫy xong, rồi mới gửi.
    // Quá hạn là lỗi THƯỜNG — ca đối chứng không bao giờ tính nó là bắt được lỗi.
    async guiTERM(p, { doiSanSang = true } = {}) {
      if (doiSanSang) {
        const dau = [`${logGoi}.pid`, `${logGoi}.bay`];
        for (let i = 0; i < 600 && !dau.every((f) => existsSync(f)); i++) await new Promise((r) => setTimeout(r, 50));
        const thieu = dau.filter((f) => !existsSync(f));
        if (thieu.length) throw new Error(`quá hạn chờ dấu sẵn sàng (30 s): thiếu ${thieu.map((f) => f.slice(logGoi.length)).join(", ")}`);
      }
      p.kill("SIGTERM");
    },
    // dọn sau một kịch bản: diệt bộ thu giả (nó lờ TERM) → wrapper tự kết thúc; vẫn sống thì KILL
    async donSau(p) {
      const pid = mt.pidCon();
      if (pid) { try { process.kill(pid, "SIGKILL"); } catch {} }
      for (let i = 0; i < 40 && p.exitCode === null && p.signalCode === null; i++) await new Promise((r) => setTimeout(r, 50));
      if (p.exitCode === null && p.signalCode === null) { try { p.kill("SIGKILL"); } catch {} }
    },
  };
  return mt;
}

/** Chữ của một lỗi khẳng định: lời, kèm «thật !== mong đợi» khi có (assert.equal có lời riêng thì lời không mang hai số). */
// Gộp về một dòng để mẫu chữ và lời báo lệch đọc được trên một dòng nhật ký.
const chuLoi = (e) => {
  if (!e) return "";
  const cap = `${e.actual} !== ${e.expected}`;
  const them = (e.actual !== undefined || e.expected !== undefined) && !String(e.message).includes(cap);
  return `${e.message}${them ? ` · ${cap}` : ""}`.replace(/\s+/g, " ").trim();
};

/** Ca «-đỏ»: `hamKiem` (đúng phần kiểm của ca dương, nhận hàm dựng môi trường) phải NÉM lỗi khẳng định trên bản đột biến.
 *  `tuy.chu` (mẫu) ghim chữ của lỗi: đỏ vì chữ khác thì ca đối chứng không đạt. */
function chungMinhDoi(ten, doi, hamKiem, tuy = {}) {
  const boQua = tuy.chiDarwin && process.platform !== "darwin"
    ? "đột biến thứ tự stat tương đương trên GNU coreutils 9.1 (stat -f <dạng BSD> thoát 1 nên vẫn rơi về -c) — chỉ có ý nghĩa nơi GNU thoát 0 với chữ rác (ZC27), mô phỏng bằng stat giả trên macOS"
    : false;
  test(`${ten}-đỏ: bản đột biến ${doi.map(([t]) => `«${t.slice(0, 34)}»`).join(" · ")} → ca dương phải đỏ`, { skip: boQua }, async () => {
    let loi = null;
    try { await hamKiem(() => moiTruong(doi, tuy)); } catch (e) { loi = e; }
    assert.equal(loi?.code, "ERR_ASSERTION", loi ? `lệch kiểu khác (${loi.code ?? loi.name}): ${loi.message}` : "bản đột biến vẫn qua — test không bắt được lỗi này");
    if (tuy.chu) assert.match(chuLoi(loi), tuy.chu, `chữ lỗi lệch mẫu ${tuy.chu}: «${chuLoi(loi)}»`);
  });
}

// ─── W1 tham số ───
const kiemW1 = (moi) => {
  const mt = moi();
  const r0 = mt.chay([]);
  assert.equal(r0.status, 0, r0.stderr);
  assert.equal(mt.argvCuoi(), `${DUONG_THU} --minutes 60 --threads 2 --limit 460`, "mặc định: đúng script, 60 phút, 2 luồng, trần 460 tin");
  assert.equal(mt.envCuoi(), `base=${GIA_TRI_COI}|nguong=2|wrapper=1`, "mặc định: ngưỡng 2, dấu wrapper, địa chỉ từ tệp env đi sang bộ thu");
  assert.equal(existsSync(mt.mark), false, "lượt lành không ghi dấu");
  assert.equal(existsSync(mt.khoa), false, "xong lượt thì nhả khoá");
  const r1 = mt.chay(["--tran-tin", "25", "--nguong-captcha", "1"]);
  assert.equal(r1.status, 0);
  assert.equal(mt.argvCuoi(), `${DUONG_THU} --minutes 60 --threads 2 --limit 25`, "trần tin đi vào --limit");
  assert.equal(mt.envCuoi(), `base=${GIA_TRI_COI}|nguong=1|wrapper=1`, "ngưỡng captcha đi vào S06_NGUONG_CAPTCHA");
  assert.match(r1.stdout, /viec can thu: shim/, "TRUC_TIEN=1: chữ của bộ thu ra thẳng stdout");
};
test("W1 tham số: mặc định 460 tin và ngưỡng 2; --tran-tin 25 --nguong-captcha 1 truyền đúng vào bộ thu; dấu wrapper và địa chỉ env đi sang; lượt lành không ghi dấu, nhả khoá", () => { kiemW1(moiTruong); });
chungMinhDoi("W1", [['--limit "$TRAN_TIN"', "--limit 460"]], kiemW1);
chungMinhDoi("W1", [['S06_NGUONG_CAPTCHA="$NGUONG" S06_TU_WRAPPER=1', "S06_NGUONG_CAPTCHA=2 S06_TU_WRAPPER=1"]], kiemW1);
chungMinhDoi("W1", [['S06_NGUONG_CAPTCHA="$NGUONG" S06_TU_WRAPPER=1', 'S06_NGUONG_CAPTCHA="$NGUONG" S06_TU_WRAPPER=0']], kiemW1);

// ─── W2 ngoài khoảng ───
const kiemW2 = (moi) => {
  const mt = moi();
  const cac = [
    ["--tran-tin", "461"], ["--tran-tin", "0"], ["--tran-tin", "-5"], ["--tran-tin", "abc"], ["--tran-tin", "2.5"], ["--tran-tin"],
    ["--nguong-captcha", "3"], ["--nguong-captcha", "0"], ["--nguong-captcha", "x"], ["--nguong-captcha"],
    ["--tran-tin=1000"], ["--nguong-captcha=7"], ["--bat-tat"],
  ];
  for (const t of cac) assert.equal(mt.chay(t).status, 64, t.join(" "));
  for (const kich of [{ THU_SO_S06_CHO_THU: "0" }, { THU_SO_S06_CHO_THU: "601" }, { THU_SO_S06_CHO_THU: "x" }, { THU_SO_S06_TREO_PHUT: "x" }, { THU_SO_S06_TREO_PHUT: "-1" }]) {
    assert.equal(mt.chay([], kich).status, 64, JSON.stringify(kich));
  }
  assert.equal(mt.soGoi(), 0, "không giá trị sai nào tới tay bộ thu");
  assert.equal(existsSync(mt.mark), false);
  assert.equal(existsSync(mt.khoa), false);
  assert.equal(mt.chay(["--tran-tin", "460", "--nguong-captcha", "2"]).status, 0, "đúng biên trên vẫn nhận");
  assert.equal(mt.soGoi(), 1);
};
test("W2 ngoài khoảng: trần tin > 460 hoặc < 1, ngưỡng > 2 hoặc < 1, không phải số nguyên, cờ lạ, thiếu giá trị, hạn chờ sai → thoát 64, bộ thu không được gọi, không ghi dấu", () => { kiemW2(moiTruong); });
chungMinhDoi("W2", [['[ "$TRAN_TIN" -gt 460 ]', '[ "$TRAN_TIN" -gt 4600 ]']], kiemW2);
chungMinhDoi("W2", [['[ "$NGUONG" -gt 2 ]', '[ "$NGUONG" -gt 20 ]']], kiemW2);

// ─── W3 dấu dừng ngày ───
const kiemW3 = (moi) => {
  const mt = moi();
  writeFileSync(mt.mark, `${NGAY}\n`, { mode: 0o600 });
  const r = mt.chay(["--tran-tin", "25", "--nguong-captcha", "1"]);
  assert.equal(r.status, 0);
  assert.equal(mt.soGoi(), 0, "có dấu thì không gọi bộ thu dù tham số hợp lệ");
  assert.match(mt.log(), /dừng theo ngày .*dấu luôn thắng tham số/);
  assert.equal(existsSync(mt.khoa), false);
  rmSync(mt.mark);
  assert.equal(mt.chay([]).status, 0);
  assert.equal(mt.soGoi(), 1, "người gỡ dấu bằng tay thì lượt sau chạy lại được");
};
test("W3 dấu dừng ngày luôn thắng tham số: có dấu → không chạy dù tham số hợp lệ (thoát 0); gỡ dấu tay → lượt sau chạy lại được", () => { kiemW3(moiTruong); });
chungMinhDoi("W3", [['if [ -f "$MARK" ]; then', 'if [ -f "$MARK.khong-bao-gio-co" ]; then']], kiemW3);

// ─── W4 ghi dấu theo mã thoát ───
const O_W4 = [[2, 0, true], [130, 0, true], [143, 0, true], [0, 1, true], [0, 0, false], [1, 0, false], [3, 0, false], [4, 0, false], [137, 0, false]];
const kiemW4 = (moi) => {
  for (const [rc, inDau, coDau] of O_W4) {
    const m = moi(); // mỗi ô một môi trường sạch — dấu của ô trước không được làm ô sau qua oặt
    const r = m.chay([], { SHIM_RC: String(rc), SHIM_IN_DAU: String(inDau) });
    assert.equal(r.status, rc, `rc ${rc}, báo captcha ${inDau}: mã thoát truyền nguyên`);
    assert.equal(existsSync(m.mark), coDau, `rc ${rc}, báo captcha ${inDau}: ${coDau ? "phải" : "không"} ghi dấu`);
    if (coDau) {
      assert.equal(readFileSync(m.mark, "utf8"), `${NGAY}\n`, "dấu ghi đúng ngày của lượt");
      assert.equal(m.cheDo(m.mark), "600", "dấu chỉ người dùng đọc được");
      assert.match(m.log(), /ghi dấu dừng ngày/);
    } else assert.doesNotMatch(m.log(), /ghi dấu dừng ngày/, `rc ${rc}`);
    assert.equal(existsSync(m.khoa), false, "khoá nhả sau mọi lượt");
  }
};
test("W4 ghi dấu dừng ngày: bộ thu thoát 2, 130, 143 hoặc báo captcha đạt ngưỡng → ghi dấu (đúng ngày, quyền 600); thoát 0, 1, 3, 4, 137 → không ghi; mã thoát truyền nguyên", () => { kiemW4(moiTruong); });
chungMinhDoi("W4", [["130) LY_DO=", "9130) LY_DO="]], kiemW4);
chungMinhDoi("W4", [["143) LY_DO=", "9143) LY_DO="]], kiemW4);
chungMinhDoi("W4", [[`if grep -Eq 'S06_DUNG_(CAPTCHA|NGAY)=' "$XUAT"; then`, "if false; then"]], kiemW4);
chungMinhDoi("W4", [['exit "$CODE"', "exit 0"]], kiemW4);
test("W4 không trực tiếp: TRUC_TIEN khác 1 thì chữ bộ thu không ra màn hình nhưng dấu captcha vẫn dò được, dấu ngày vẫn ghi", () => {
  const mt = moiTruong();
  const r = mt.chay([], { SHIM_RC: "0", SHIM_IN_DAU: "1", THU_SO_S06_TRUC_TIEN: "0" });
  assert.equal(r.status, 0);
  assert.doesNotMatch(r.stdout, /viec can thu/);
  assert.equal(existsSync(mt.mark), true);
  assert.match(mt.log(), /dấu dừng máy đọc được/);
});

// ─── W5 chống chạy chồng ───
const kiemW5 = (moi) => {
  const mt = moi();
  mkdirSync(mt.khoa, { recursive: true }); // lượt trước đang giữ khoá
  writeFileSync(join(mt.khoa, "pid"), String(process.pid)); // tiến trình của test = đang sống
  let r = mt.chay([]);
  assert.equal(r.status, 0);
  assert.equal(mt.soGoi(), 0, "lượt trước còn chạy → không gọi bộ thu");
  assert.match(mt.log(), /bỏ lượt — lượt trước còn chạy/);
  writeFileSync(join(mt.khoa, "pid"), "99999999"); // pid không tồn tại = khoá sót
  r = mt.chay([]);
  assert.equal(r.status, 0);
  assert.equal(mt.soGoi(), 1, "khoá sót được nhận lại rồi chạy");
  assert.match(mt.log(), /khoá sót/);
  assert.equal(existsSync(mt.khoa), false);
};
test("W5 chống chạy chồng: khoá còn giữ bởi tiến trình sống → bỏ lượt, bộ thu không được gọi; khoá sót (pid chết) → nhận lại và chạy", () => { kiemW5(moiTruong); });
chungMinhDoi("W5", [['kill -0 "$PID_CU" 2>/dev/null; then', "false; then"]], kiemW5, { chu: /lượt trước còn chạy → không gọi bộ thu/ });
// lượt trước vừa lấy khoá (mkdir xong) nhưng chưa ghi pid — dựng bằng tiến trình nền ghi pid sau 0,4 giây
const moCuaSoKhoa = (moi) => {
  const mt = moi();
  mkdirSync(mt.khoa, { recursive: true }); // lượt trước đang giữ khoá
  const giup = spawn(BASH, ["-c", `sleep 0.4; echo $$ > "${mt.khoa}/pid"; sleep 3`], { stdio: "ignore" });
  TIEN_TRINH.push(giup);
  const r = mt.chay([]);
  assert.equal(r.status, 0);
  assert.equal(mt.soGoi(), 0, "không được coi là khoá sót khi lượt trước mới lấy khoá — sẽ chạy chồng");
  assert.match(mt.log(), /bỏ lượt — lượt trước còn chạy/);
};
test("W5 cửa sổ khoá: lượt trước vừa lấy khoá, chưa kịp ghi pid → chờ một nhịp rồi đọc lại, không giật khoá", () => { moCuaSoKhoa(moiTruong); });
chungMinhDoi("W5 cửa sổ khoá", [["{ sleep 1; PID_CU=", "{ PID_CU="]], moCuaSoKhoa, { chu: /không được coi là khoá sót khi lượt trước mới lấy khoá/ });
const kiemW5Treo = (moi) => {
  const mt = moi();
  mkdirSync(mt.khoa, { recursive: true }); // lượt trước đang giữ khoá
  writeFileSync(join(mt.khoa, "pid"), String(process.pid));
  const r = mt.chay([], { THU_SO_S06_TREO_PHUT: "0" }); // hạn 0 phút = lượt trước nào cũng coi là quá hạn
  assert.equal(r.status, 3, "quá hạn thì thoát 3 để launchd thấy, không bỏ lượt im lặng");
  assert.equal(mt.soGoi(), 0);
  assert.match(mt.log(), /nghi treo/);
};
test("W5 nghi treo: lượt trước còn sống quá hạn TREO_PHUT → không chạy chồng, thoát 3, log ghi rõ", () => { kiemW5Treo(moiTruong); });
chungMinhDoi("W5 nghi treo", [['[ "$TUOI_PHUT" -ge "$TREO_PHUT" ]', "false"]], kiemW5Treo, { chu: /quá hạn thì thoát 3 để launchd thấy/ });
// `gui` là bước gửi TERM: mặc định chờ cả hai bên gắn bẫy; ca W17-đỏ/W18-đỏ truyền bước chờ cũ để tái hiện trượt
const GUI_MOI = (mt, p) => mt.guiTERM(p);
const GUI_CU = (mt, p) => mt.guiTERM(p, { doiSanSang: false });
const kiemW5ChayChong = async (moi, gui = GUI_MOI) => {
  const mt = moi();
  const a = mt.mo([], { SHIM_TREO: "1" });
  try {
    await mt.doiGoi(1);
    const b = mt.chay([]);
    assert.equal(b.status, 0);
    assert.equal(mt.soGoi(), 1, "wrapper sau không gọi bộ thu");
    assert.match(mt.log(), /bỏ lượt — lượt trước còn chạy/);
    await gui(mt, a);
    assert.equal(await mt.doi(a), 143);
    assert.equal(existsSync(mt.mark), true);
    assert.equal(existsSync(mt.khoa), false);
  } finally { await mt.donSau(a); }
};
test("W5 chạy chồng thật: hai wrapper cùng lúc, bộ thu đầu còn treo → wrapper sau bỏ lượt; dừng wrapper đầu bằng TERM → bộ thu nhận tín hiệu, thoát 143, ghi dấu", async () => { await kiemW5ChayChong(moiTruong); });

// ─── W6 tệp env tầng A ───
const kiemW6 = (moi, ten = "644") => {
  const mt = moi();
  mt.ghiEnv(`${DONG}\n`, 0o644);
  const r = mt.chay([]);
  assert.equal(r.status, 1, ten);
  assert.equal(mt.soGoi(), 0, `${ten}: bộ thu không được gọi`);
  assert.match(mt.log(), /phải quyền 600/);
  assert.ok(!(r.stdout + r.stderr + mt.log()).includes(GIA_TRI_COI), "không lộ giá trị");
};
test("W6 tệp env tầng A: thiếu tệp, quyền 644/640/777, hai dòng, rỗng, sai khoá, không https, có khoảng trắng, liên kết mềm → thoát 1, bộ thu không được gọi; 600 một dòng → chạy, giá trị đi nguyên", () => {
  const doiLoi = [
    ["thiếu tệp", (mt) => rmSync(mt.tepEnv), /thiếu tệp env/],
    ["640", (mt) => mt.ghiEnv(`${DONG}\n`, 0o640), /phải quyền 600/],
    ["777", (mt) => mt.ghiEnv(`${DONG}\n`, 0o777), /phải quyền 600/],
    ["hai dòng", (mt) => mt.ghiEnv(`${DONG}\n# ghi chu\n`, 0o600), /đúng một dòng/],
    ["rỗng", (mt) => mt.ghiEnv("", 0o600), /đúng một dòng/],
    ["sai khoá", (mt) => mt.ghiEnv("S06_WEB_ROOT=https://goc-vi-du.invalid\n", 0o600), /đúng một dòng/],
    ["không https", (mt) => mt.ghiEnv("S06_WEB_BASE=http://goc-vi-du.invalid\n", 0o600), /đúng một dòng/],
    ["có khoảng trắng", (mt) => mt.ghiEnv(`${DONG} x\n`, 0o600), /đúng một dòng/],
    ["liên kết mềm", (mt) => { rmSync(mt.tepEnv); writeFileSync(join(mt.home, "that.json"), `${DONG}\n`, { mode: 0o600 }); symlinkSync(join(mt.home, "that.json"), mt.tepEnv); }, /thiếu tệp env/],
  ];
  for (const [ten, lam, re] of doiLoi) {
    const mt = moiTruong();
    lam(mt);
    const r = mt.chay([]);
    assert.equal(r.status, 1, ten);
    assert.equal(mt.soGoi(), 0, ten);
    assert.match(mt.log(), re, ten);
    assert.ok(!(r.stdout + r.stderr + mt.log()).includes(GIA_TRI_COI), `${ten}: không lộ giá trị`);
  }
  kiemW6(moiTruong);
  const mt = moiTruong();
  assert.equal(mt.chay([]).status, 0);
  assert.equal(mt.envCuoi(), `base=${GIA_TRI_COI}|nguong=2|wrapper=1`, "600 một dòng: giá trị đi nguyên sang bộ thu");
});
chungMinhDoi("W6", [['if [ "$CHE" != "600" ]; then', "if false; then"]], kiemW6);
chungMinhDoi("W6", [[`grep -Eq '^https://[^[:space:]]+$'`, "grep -Eq '.'"]], (moi) => {
  const mt = moi();
  mt.ghiEnv("S06_WEB_BASE=http://goc-vi-du.invalid\n", 0o600);
  const r = mt.chay([]);
  assert.equal(r.status, 1, "không phải https phải bị từ chối");
  assert.equal(mt.soGoi(), 0);
});

// ─── W7 rào cft và 4 ngày ───
const kiemW7 = (moi, suEnv = { ONEHUB_TRINH_DUYET: "chrome" }) => {
  const mt = moi();
  const r = mt.chay([], {}, suEnv);
  assert.equal(r.status, 1);
  assert.equal(mt.soGoi(), 0, "sai cấu hình thì bộ thu không được gọi");
  assert.match(mt.log(), /rào/);
};
test("W7 rào cft và 4 ngày: ứng viên khác cft, thiếu hoặc không chạy được tệp trình duyệt, số ngày khác 4 → thoát 1 trước khi gọi bộ thu", () => {
  const giu = moiTruong();
  writeFileSync(join(giu.home, "trinh-khong-chay"), "");
  chmodSync(join(giu.home, "trinh-khong-chay"), 0o644);
  const cac = [
    { ONEHUB_TRINH_DUYET: "chrome" }, { ONEHUB_TRINH_DUYET: "beta" }, { ONEHUB_TRINH_DUYET: "" },
    { ONEHUB_BROWSER_CFT: "" }, { ONEHUB_BROWSER_CFT: "/khong/co/trinh" }, { ONEHUB_BROWSER_CFT: join(giu.home, "trinh-khong-chay") },
    { S06_TIN_TRONG_NGAY: "3" }, { S06_TIN_TRONG_NGAY: "0" }, { S06_TIN_TRONG_NGAY: "" }, { S06_TIN_TRONG_NGAY: "40" },
  ];
  for (const su of cac) kiemW7(moiTruong, su);
});
chungMinhDoi("W7", [['if [ "${ONEHUB_TRINH_DUYET:-}" != "cft" ]; then', "if false; then"]], kiemW7);
chungMinhDoi("W7", [['[ ! -x "${ONEHUB_BROWSER_CFT}" ]', "false"]], (moi) => kiemW7(moi, { ONEHUB_BROWSER_CFT: "/khong/co/trinh" }));
chungMinhDoi("W7", [['if [ "${S06_TIN_TRONG_NGAY:-}" != "4" ]; then', "if false; then"]], (moi) => kiemW7(moi, { S06_TIN_TRONG_NGAY: "3" }));

// ─── W8 wrapper nhận tín hiệu ───
const kiemW8 = async (moi, gui = GUI_MOI) => {
  const don = [];
  try {
    // (a) bộ thu nhận TERM, flush rồi thoát 130 — wrapper chờ, không KILL
    let mt = moi();
    let a = mt.mo([], { SHIM_TREO: "3", THU_SO_S06_CHO_THU: "4" });
    const donA = () => mt.donSau(a);
    don.push(donA);
    await mt.doiGoi(1);
    await gui(mt, a);
    assert.equal(await mt.doi(a), 130, "tín hiệu phải tới được bộ thu; nó flush xong rồi thoát 130");
    assert.match(mt.log(), /wrapper nhận TERM — chuyển cho bộ thu/);
    assert.doesNotMatch(mt.log(), /KILL/, "bộ thu dừng kịp hạn thì không bị KILL");
    assert.equal(existsSync(mt.mark), true);
    assert.equal(readFileSync(mt.mark, "utf8"), `${NGAY}\n`);
    assert.equal(existsSync(mt.khoa), false);
    // (b) bộ thu lờ TERM → hết hạn chờ thì KILL, thoát 137, vẫn ghi dấu, nhả khoá
    mt = moi();
    const b = mt.mo([], { SHIM_TREO: "2", THU_SO_S06_CHO_THU: "1" });
    don.push(() => mt.donSau(b));
    await mt.doiGoi(1);
    await gui(mt, b);
    const t0 = Date.now();
    assert.equal(await mt.doi(b, 8000), 137);
    assert.ok(Date.now() - t0 < 6000, "hết hạn phải KILL — wrapper không được treo giữ khoá");
    assert.match(mt.log(), /KILL để nhả khoá/);
    assert.equal(existsSync(mt.mark), true, "wrapper đã nhận TERM → vẫn ghi dấu");
    assert.equal(existsSync(mt.khoa), false);
  } finally { for (const d of don) await d(); }
};
test("W8 wrapper nhận TERM → chuyển cho bộ thu rồi chờ nó xong: flush xong thoát 130, ghi dấu; bộ thu lờ TERM thì hết hạn chờ bị KILL (137), vẫn ghi dấu, nhả khoá", async () => { await kiemW8(moiTruong); });
// mẫu chữ ghim của hai ca đối chứng W8 (probe ghim-chu.sh tráo hai hằng này để chứng phép ghim có răng)
const CHU_W8_KHONG_CHUYEN = /137 !== 130/;
const CHU_W8_KHONG_KILL = /quá hạn chờ wrapper thoát · đã nhận tín hiệu/;
chungMinhDoi("W8", [['kill -s "$1" "$CON_PID" 2>/dev/null', ":"]], kiemW8, { chu: CHU_W8_KHONG_CHUYEN });
chungMinhDoi("W8", [['kill -KILL "$CON_PID" 2>/dev/null', ":"]], kiemW8, { chu: CHU_W8_KHONG_KILL });

// ─── W17, W18 ép trễ: TERM chỉ đi khi hai bên đã gắn bẫy, máy chậm cũng vậy ───
// Ba bước gửi TERM: W5 chạy chồng, W8 (a) bộ thu dừng kịp, W8 (b) bộ thu lờ TERM — gọi đúng hai hàm kiểm của W5, W8.
const chayBaBuoc = async (tuy, gui = GUI_MOI) => {
  const cac = [];
  const moi = () => { const mt = moiTruong([], tuy); cac.push(mt); return mt; };
  await kiemW5ChayChong(moi, gui);
  await kiemW8(moi, gui);
  return cac;
};
test("W17 ép trễ bộ thu giả: chậm 0,5 giây giữa «đã được gọi» và gắn bẫy → W5 chạy chồng, W8 dừng kịp, W8 lờ TERM đều xanh, cả ba đã thật sự bị chậm", async () => {
  const cac = await chayBaBuoc({ envThem: { SHIM_TRE: "0.5" } });
  assert.equal(cac.length, 3, "ba bước gửi TERM");
  for (const mt of cac) assert.ok(existsSync(`${mt.logGoi}.cham-thu`), "bộ thu giả phải đã bị chậm ở bước này");
});
test("W17-đỏ: bước chờ cũ, bộ thu giả đứng trong khe tới khi TERM tới → W8 đỏ «143 !== 130» như CI ngày 21/12", async () => {
  let loi = null;
  const cac = [];
  try {
    await kiemW8(() => { const mt = moiTruong([], { envThem: { SHIM_TRE: "giu" } }); cac.push(mt); return mt; }, GUI_CU);
  } catch (e) { loi = e; }
  assert.equal(loi?.code, "ERR_ASSERTION", loi ? `lệch kiểu khác: ${loi.message}` : "bước chờ cũ vẫn qua — ca không tái hiện được trượt");
  assert.match(chuLoi(loi), /143 !== 130/);
  assert.equal(existsSync(`${cac[0].logGoi}.pid`), false, "bộ thu giả chưa gắn bẫy khi TERM tới — lỗi đến từ khe gắn bẫy");
});
test("W18 ép trễ script: chậm 0,5 giây giữa khởi bộ thu và gắn bẫy → ba bước đều xanh, cả ba đã thật sự bị chậm", async () => {
  const cac = await chayBaBuoc({ treScript: "0.5" });
  assert.equal(cac.length, 3, "ba bước gửi TERM");
  for (const mt of cac) assert.ok(existsSync(`${mt.logGoi}.cham-script`), "script phải đã bị chậm ở bước này");
});
test("W18-đỏ: bước chờ cũ, script đứng trong khe tới khi TERM tới → W5 và W8 đỏ «quá hạn chờ wrapper thoát · chưa nhận tín hiệu»", async () => {
  const moi = () => moiTruong([], { treScript: "giu" });
  for (const [ten, kiem] of [["W5", kiemW5ChayChong], ["W8", kiemW8]]) {
    let loi = null;
    try { await kiem(moi, GUI_CU); } catch (e) { loi = e; }
    assert.equal(loi?.code, "ERR_ASSERTION", loi ? `${ten} lệch kiểu khác: ${loi.message}` : `${ten}: bước chờ cũ vẫn qua`);
    assert.match(chuLoi(loi), /quá hạn chờ wrapper thoát · chưa nhận tín hiệu/, ten);
  }
});
test("W18 mất mốc: hai dòng gắn bẫy của script thiếu, thừa hay đảo thứ tự → dựng môi trường ném lỗi gọi tên mốc", () => {
  const term = "trap 'chuyen_tin_hieu TERM' TERM\n";
  const int = "trap 'chuyen_tin_hieu INT' INT\n";
  for (const [ten, doi] of [
    ["thiếu dòng INT", [[term + int, term]]],
    ["thừa một cặp", [[term + int, term + int + term + int]]],
    ["đảo thứ tự", [[term + int, int + term]]],
  ]) {
    assert.throws(() => moiTruong(doi), (e) => e.code !== "ERR_ASSERTION" && /mốc gắn bẫy/.test(e.message), ten);
  }
});

// ─── W9 không chứa địa chỉ nguồn ───
const kiemW9 = (moi) => {
  const mt = moi();
  const r = mt.chay([], { SHIM_RC: "2" });
  assert.equal(r.status, 2);
  for (const [ten, vanBan] of [["stdout", r.stdout], ["stderr", r.stderr], ["log", mt.log()], ["dấu", readFileSync(mt.mark, "utf8")]]) {
    assert.ok(!vanBan.includes("goc-vi-du.invalid"), `${ten} lộ địa chỉ tầng A`);
  }
};
test("W9 không chứa địa chỉ nguồn: wrapper không có URL mang tên máy nào; chữ ra, log, tệp dấu đều không chứa giá trị tầng A", () => {
  const ma = readFileSync(WRAPPER_GOC, "utf8");
  assert.doesNotMatch(ma, /https?:\/\/[A-Za-z0-9]/, "chỉ được có lược đồ trong phép kiểm, không có tên máy");
  assert.doesNotMatch(ma, /\b\d{1,3}(\.\d{1,3}){3}\b/, "không có địa chỉ IP");
  kiemW9(moiTruong);
});
chungMinhDoi("W9", [['export S06_WEB_BASE="$GIA_TRI" S06_NGUONG_CAPTCHA', 'say "co so $GIA_TRI"; export S06_WEB_BASE="$GIA_TRI" S06_NGUONG_CAPTCHA']], kiemW9);

// ─── W10 tĩnh: đúng một đường tới bộ thu, wrapper là đường đó ───
test("W10 tĩnh: wrapper chỉ gọi bộ thu một lần với --minutes 60 --threads 2; bộ thu đòi đúng dấu wrapper đặt, đọc đúng biến ngưỡng, in đúng cụm wrapper dò", () => {
  const ma = readFileSync(WRAPPER_GOC, "utf8");
  assert.equal((ma.match(/^node "/gm) ?? []).length, 1, "đúng một lời gọi node");
  assert.match(ma, /node "\$SCRIPT" --minutes 60 --threads 2 --limit "\$TRAN_TIN"/, "60 phút, 2 luồng như lịch đã duyệt");
  assert.match(ma, /trap don_khoa EXIT/, "mọi đường ra đều nhả khoá");
  const boThu = readFileSync(join(REPO, "pipeline", "thu-so-s06.mjs"), "utf8");
  assert.match(boThu, /process\.env\.S06_TU_WRAPPER !== "1"/, "bộ thu đòi đúng dấu wrapper đặt");
  assert.match(boThu, /env\.S06_NGUONG_CAPTCHA/, "bộ thu đọc đúng biến ngưỡng wrapper truyền");
  assert.match(boThu, /S06_DUNG_CAPTCHA=\$\{NGUONG\}/, "bộ thu in đúng cụm wrapper dò");
  assert.match(ma, /grep -Eq 'S06_DUNG_\(CAPTCHA\|NGAY\)=' "\$XUAT"/, "wrapper dò cả dấu captcha lẫn dấu 403/429");
  assert.match(boThu, /console\.log\(`DỪNG NGAY — [^\n]*S06_DUNG_NGAY=\$\{[^}]+\}\`\);/, "bộ thu in dấu 403/429 bằng một dòng máy đọc được");
});

// ─── W11 không chờ không đáy ───
const kiemW11 = (moi) => {
  const mt = moi();
  const t0 = Date.now();
  const r = mt.chay([], { SHIM_RC: "3", SHIM_GOI_GIU: "1" }); // bộ thu thoát 3, nhưng một tiến trình cháu còn giữ ống
  assert.equal(r.status, 3, "mã của bộ thu vẫn truyền nguyên");
  assert.ok(Date.now() - t0 < 15000, "cháu giữ ống không được làm wrapper treo tới khi cháu tự thoát");
  assert.equal(existsSync(mt.khoa), false);
  assert.equal(existsSync(mt.mark), false, "thoát 3 không ghi dấu");
};
test("W11 không chờ không đáy: tiến trình cháu còn giữ ống ghi chữ sau khi bộ thu thoát → wrapper dừng hẳn trong ~10 giây, nhả khoá", () => { kiemW11(moiTruong); });
chungMinhDoi("W11", [['[ "$VONG" -lt 50 ]', '[ "$VONG" -lt 100000 ]']], kiemW11);

// ─── W12 kiểu GNU: CI chạy scripts/*.test.mjs trên Ubuntu ───
const kiemW12 = (moi) => {
  const mt = moi();
  const r = mt.chay([]);
  assert.equal(r.status, 0, `quyền tệp env phải đọc đúng kiểu GNU: ${mt.log()}`);
  assert.equal(mt.soGoi(), 1);
  // tuổi khoá tính từ mtime của tệp pid: 2 giờ cũ + hạn 60 phút → nghi treo; mới toanh → nhường
  mkdirSync(mt.khoa, { recursive: true });
  const tepPid = join(mt.khoa, "pid");
  writeFileSync(tepPid, String(process.pid));
  const cachDay2Gio = new Date(Date.now() - 2 * 3600 * 1000);
  utimesSync(tepPid, cachDay2Gio, cachDay2Gio);
  assert.equal(mt.chay([], { THU_SO_S06_TREO_PHUT: "60" }).status, 3, "mtime của tệp pid đọc đúng → tính được tuổi khoá");
  assert.match(mt.log(), /còn chạy 1[12][0-9] phút/);
  utimesSync(tepPid, new Date(), new Date());
  assert.equal(mt.chay([], { THU_SO_S06_TREO_PHUT: "60" }).status, 0, "khoá mới toanh, dưới hạn → nhường");
  assert.equal(mt.soGoi(), 1, "hai lượt nhường / nghi treo đều không gọi bộ thu");
};
test("W12 kiểu GNU: stat -f là trạng thái hệ tệp (thoát 0 với chữ không phải số) → wrapper vẫn đọc đúng quyền 600 và tuổi khoá", () => { kiemW12(() => moiTruong([], { gnuStat: true })); });
chungMinhDoi("W12 quyền tệp", [[`kq="$(stat -c '%a' "$1" 2>/dev/null)" || kq="$(stat -f '%Lp' "$1" 2>/dev/null)"`, `kq="$(stat -f '%Lp' "$1" 2>/dev/null)" || kq="$(stat -c '%a' "$1" 2>/dev/null)"`]], kiemW12, { gnuStat: true, chiDarwin: true });
chungMinhDoi("W12 tuổi khoá", [[`kq="$(stat -c %Y "$1" 2>/dev/null)" || kq="$(stat -f %m "$1" 2>/dev/null)"`, `kq="$(stat -f %m "$1" 2>/dev/null)" || kq="$(stat -c %Y "$1" 2>/dev/null)"`]], kiemW12, { gnuStat: true, chiDarwin: true });

// ─── Vòng 4 (MỞ LẠI lần ba, 03/12) ───
// ─── W13 · CHẶN của LL: số DÀI hơn chỗ cho phép → từ chối TRƯỚC khi so ───
// bash so số 64-bit: số 20 chữ số làm tràn, cả hai phép so thành sai (mã 2), giá trị lọt qua rào tới bộ thu.
const SO_LON = "99999999999999999999";
const kiemW13 = (moi) => {
  const mt = moi();
  const cac = [
    ["--tran-tin", SO_LON], ["--tran-tin", "9223372036854775808"], ["--tran-tin", "1000"], ["--tran-tin", "0460"],
    ["--nguong-captcha", SO_LON], ["--nguong-captcha", "10"],
    ["--tran-tin=" + SO_LON], ["--nguong-captcha=" + SO_LON],
  ];
  for (const t of cac) assert.equal(mt.chay(t).status, 64, t.join(" "));
  for (const kich of [{ THU_SO_S06_CHO_THU: SO_LON }, { THU_SO_S06_CHO_THU: "601" }, { THU_SO_S06_CHO_THU: "0600" }, { THU_SO_S06_TREO_PHUT: SO_LON }, { THU_SO_S06_TREO_PHUT: "1000000" }]) {
    assert.equal(mt.chay([], kich).status, 64, JSON.stringify(kich));
  }
  assert.equal(mt.soGoi(), 0, "không số quá dài nào tới tay bộ thu");
  assert.equal(existsSync(mt.mark), false);
  assert.equal(existsSync(mt.khoa), false);
  // biên trong khoảng vẫn nhận
  const r = mt.chay(["--tran-tin", "460", "--nguong-captcha", "2"], { THU_SO_S06_CHO_THU: "600", THU_SO_S06_TREO_PHUT: "100000" });
  assert.equal(r.status, 0, "đúng biên trên của cả bốn vẫn chạy");
  assert.equal(mt.argvCuoi(), `${DUONG_THU} --minutes 60 --threads 2 --limit 460`);
};
test("W13 số quá dài: trần tin, ngưỡng, hạn chờ, hạn treo nhiều chữ số hơn chỗ cho phép → thoát 64, bộ thu không được gọi", () => { kiemW13(moiTruong); });
chungMinhDoi("W13 trần tin", [['if ! la_so_nho "$TRAN_TIN" 3 ||', 'if ! la_so_nguyen "$TRAN_TIN" ||']], kiemW13);
chungMinhDoi("W13 ngưỡng", [['if ! la_so_nho "$NGUONG" 1 ||', 'if ! la_so_nguyen "$NGUONG" ||']], kiemW13);
chungMinhDoi("W13 hạn chờ", [['if ! la_so_nho "$CHO_THU" 3 ||', 'if ! la_so_nguyen "$CHO_THU" ||']], kiemW13);
chungMinhDoi("W13 hạn treo", [['if ! la_so_nho "$TREO_PHUT" 6 ||', 'if ! la_so_nguyen "$TREO_PHUT" ||']], kiemW13);

// ─── W14 · hạn chờ mặc định của wrapper phải dài hơn TỔNG hạn chờ của bộ thu ───
// bộ thu cần tới 25 s đợi main chạy xong phần kết + 20 s nạp + 10 s tắt trình duyệt; wrapper chờ 15 s là giết bộ thu giữa lúc nạp.
const kiemW14 = (moi) => {
  const ma = readFileSync(moi().wrapper, "utf8"); // bản trong môi trường: thật hoặc bản đột biến
  const m = ma.match(/CHO_THU="\$\{THU_SO_S06_CHO_THU:-(\d+)\}"/);
  assert.ok(m, "wrapper khai hạn chờ mặc định đúng một chỗ");
  const boThu = readFileSync(join(REPO, "pipeline", "thu-so-s06.mjs"), "utf8");
  const han = [...boThu.matchAll(/(?:voiHan\([^,\n]+,\s*|han(?:Cho|Flush|Tat)\s*=\s*)(\d+)/g)].map((x) => Number(x[1]));
  assert.ok(han.length >= 2, `đọc được các hạn chờ của bộ thu trong mã (đọc ${han.length})`);
  const tongGiay = han.reduce((a, b) => a + b, 0) / 1000;
  assert.ok(Number(m[1]) > tongGiay, `hạn chờ mặc định ${m[1]} giây phải dài hơn tổng hạn của bộ thu ${tongGiay} giây`);
};
test("W14 hạn chờ: mặc định của wrapper dài hơn tổng hạn chờ của bộ thu (đợi main về đích + nạp + tắt trình duyệt)", () => { kiemW14(moiTruong); });
chungMinhDoi("W14", [["THU_SO_S06_CHO_THU:-75}", "THU_SO_S06_CHO_THU:-15}"]], kiemW14);

// ─── W15 · không ghi được dấu dừng ngày → log nói CHƯA ghi, thoát 5 ───
const kiemW15 = (moi) => {
  const mt = moi();
  writeFileSync(join(mt.home, "tep-thuong"), "không phải thư mục"); // cha của thư mục dấu là một TỆP → mkdir thất bại (kể cả với root)
  const r = mt.chay([], { SHIM_RC: "2", THU_SO_S06_MARK_DIR: join(mt.home, "tep-thuong", "dau") });
  assert.equal(r.status, 5, "không ghi được dấu thì thoát khác 0");
  assert.equal(existsSync(join(mt.home, "tep-thuong", "dau")), false);
  assert.match(mt.log(), /KHÔNG ghi được dấu dừng ngày .*lượt sau VẪN SẼ CHẠY/, "log nói rõ là chưa ghi và hệ quả");
  assert.doesNotMatch(mt.log(), /\[wrapper\] ghi dấu dừng ngày/, "log không được nói là đã ghi");
  assert.equal(existsSync(mt.khoa), false, "khoá vẫn được nhả");
};
test("W15 không ghi được dấu: thư mục dấu không tạo được → log nói CHƯA ghi, thoát 5, nhả khoá", () => { kiemW15(moiTruong); });
chungMinhDoi("W15", [['if [ "$DA_GHI" = 1 ]; then', "if true; then"]], kiemW15);

// ─── W16 · dấu 403/429 của bộ thu → vẫn có dấu dừng ngày kể cả khi bộ thu thoát 1 (bước ghi ném lỗi) ───
const kiemW16 = (moi) => {
  for (const ma of ["403", "429"]) {
    const mt = moi();
    const r = mt.chay([], { SHIM_RC: "1", SHIM_IN_NGAY: ma }); // bộ thu in dấu rồi «chết» ở bước ghi → thoát 1
    assert.equal(r.status, 1, `mã ${ma}: mã của bộ thu truyền nguyên`);
    assert.equal(existsSync(mt.mark), true, `mã ${ma}: có dấu máy đọc được là phải có dấu dừng ngày`);
    assert.equal(readFileSync(mt.mark, "utf8"), `${NGAY}\n`);
    assert.match(mt.log(), /ghi dấu dừng ngày .*dấu dừng máy đọc được/);
  }
  const mt = moi();
  const r = mt.chay([], { SHIM_RC: "1" }); // không dấu, thoát 1: lỗi thường, không ghi dấu
  assert.equal(r.status, 1);
  assert.equal(existsSync(mt.mark), false, "thoát 1 không dấu không phải là bị chặn");
};
test("W16 dấu 403/429: bộ thu in dấu máy đọc được rồi chết ở bước ghi (thoát 1) → wrapper vẫn ghi dấu dừng ngày", () => { kiemW16(moiTruong); });
chungMinhDoi("W16", [[`grep -Eq 'S06_DUNG_(CAPTCHA|NGAY)='`, "grep -q 'S06_DUNG_CAPTCHA='"]], kiemW16);
