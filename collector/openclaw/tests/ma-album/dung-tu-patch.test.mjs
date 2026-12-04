// Bài thử của dung-tu-patch.sh, chay-extension.sh (E1), dien-tap-lui.sh (E9) trên KHO OPENCLAW GIẢ và MÁY GIẢ — không đọc ~/dev/openclaw,
// ~/.openclaw, /tmp/openclaw, không gọi launchctl thật. Kho giả có bước so đường của bộ build thật: đường gói người gọi đưa so với đường
// thật của tệp (script A đỏ 03/12 vì /tmp là lối tắt). Chạy: node --test collector/openclaw/tests/ma-album/dung-tu-patch.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const git = (d, ...a) => execFileSync("git", ["-C", d, "-c", "user.email=t@t", "-c", "user.name=t", ...a], { encoding: "utf8" });
const ghi = (p, s, x) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, s); if (x) chmodSync(p, 0o755); };

const BO_BUILD = `import { appendFileSync, copyFileSync, mkdirSync, realpathSync } from "node:fs";
import { join, sep } from "node:path";
export async function buildPluginNpmRuntime({ repoRoot, packageDir }) {
  const goi = join(repoRoot, packageDir);
  const tep = realpathSync(join(goi, "setup-plugin-api.ts"));
  if (!tep.startsWith(goi + sep)) throw new Error("Inventory companion leaves its plugin package: " + tep);
  appendFileSync(process.env.GIA_GHI, "build registry=" + process.env.npm_config_registry + " notifier=" + process.env.npm_config_update_notifier + "\\n");
  mkdirSync(join(goi, "dist/.setup"), { recursive: true });
  copyFileSync(join(goi, "src/monitor.ts"), join(goi, "dist/.setup/monitor-a.mjs"));
  copyFileSync(join(goi, "src/zalo-js.ts"), join(goi, "dist/.setup/zalo-js-a.mjs"));
  return true;
}
`;
// vitest giả: ghi JSON theo GIA_VITEST (du | khong | hong | vang)
const VITEST = `#!/bin/bash
mkdir -p node_modules/.vite; echo ghi > node_modules/.vite/r
for a in "$@"; do case "$a" in --outputFile=*) ra="\${a#--outputFile=}";; esac; done
echo "vitest registry=$npm_config_registry" >> "$GIA_GHI"
case "\${GIA_VITEST:-du}" in
  du) echo '{"numTotalTests":10,"numPassedTests":10}' > "$ra";;
  khong) echo '{"numTotalTests":0,"numPassedTests":0}' > "$ra";;
  hong) echo '{"numTotalTests":10,"numPassedTests":9}' > "$ra"; exit 1;;
  lech) echo '{"numTotalTests":10,"numPassedTests":9}' > "$ra";;
  vang) :;;
esac
`;

// openclaw giả ghi log như bản thật: theo khoá logging.file của cấu hình ở HOME, không có thì ra log chung. Dòng log không mang HOME hay pid.
// GIA_LOG: theo (mặc định) | chung (bỏ qua khoá) | ca-hai | cam (không ghi gì) | nhan (ghi đúng chỗ, thêm đường HOME vào log chung)
const ghiLog = (logRt, cau) => `
F=$(sed -n 's/.*"file": "\\([^"]*\\)".*/\\1/p' "$HOME/.openclaw/openclaw.json")
D='{"time":"'$RANDOM'","hostname":"may","message":"${cau}"}'
K="$(cat "${logRt}.kieu" 2>/dev/null || echo theo)"
case "$K" in
  theo|nhan) echo "$D" >> "\${F:-${logRt}/hom-nay.log}";;
  chung) echo "$D" >> "${logRt}/hom-nay.log";;
  chung-moi) echo "$D" >> "${logRt}/moi.log";;
  ca-hai) echo "$D" >> "\${F:-/dev/null}"; echo "$D" >> "${logRt}/hom-nay.log";;
esac
[ "$K" = nhan ] && echo "{\\"message\\":\\"mo $HOME/x\\"}" >> "${logRt}/hom-nay.log"
[ -f "${logRt}.nhip" ] && echo '{"message":"nhip gateway that"}' >> "${logRt}/hom-nay.log"
`;

function dung(t) {
  const g = realpathSync(mkdtempSync(join(tmpdir(), "mas3-gia-")));
  t.after(() => rmSync(g, { recursive: true, force: true }));
  const oc = join(g, "oc"), z = join(oc, "extensions/zalouser");
  ghi(join(oc, ".gitignore"), "node_modules\ndist\n");
  ghi(join(z, "src/monitor.ts"), "export const m = 1;\n");
  ghi(join(z, "src/zalo-js.ts"), "export const z = 1;\n");
  ghi(join(z, "setup-plugin-api.ts"), "export const s = 1;\n");
  ghi(join(z, "package.json"), "{}");
  ghi(join(z, "openclaw.plugin.json"), '{"id":"z"}');
  ghi(join(oc, "scripts/tsx.mjs"), "");
  ghi(join(oc, "scripts/lib/plugin-npm-runtime-build.mts"), BO_BUILD);
  ghi(join(oc, "node_modules/.bin/vitest"), VITEST, true);
  ghi(join(z, "node_modules/zod/i.js"), "1");
  git(oc, "init", "-q"); git(oc, "add", "-A"); git(oc, "commit", "-qm", "base");
  const base = git(oc, "rev-parse", "HEAD").trim();
  const patch = (monitor) => {
    writeFileSync(join(z, "src/monitor.ts"), `export const m = 1;\n${monitor}\n`);
    writeFileSync(join(z, "src/zalo-js.ts"), "export const z = 1;\nexport function extractAlbumMeta() {}\n");
    writeFileSync(join(z, "src/zalo-js.album.test.ts"), "x\n");
    git(oc, "add", "-A");
    const p = git(oc, "diff", "--cached");
    git(oc, "reset", "-q", "--hard");
    return p;
  };
  const dungP = patch("export const albumMeta = 1;"), thieu = patch("export const khac = 1;");
  // checkout nguồn để sẵn mã album: phép đo phải theo .patch, không theo checkout
  writeFileSync(join(z, "src/monitor.ts"), "export const albumMeta = 1;\n");
  const kho = join(g, "kho/collector/openclaw"), tt = join(kho, "tests/ma-album");
  cpSync(HERE, tt, { recursive: true });
  const suaTep = (f, sua) => { const p = join(tt, f); const s = readFileSync(p, "utf8"); const m = sua(s); assert.notEqual(m, s, `${f}: sửa bản chép không áp được`); writeFileSync(p, m); };
  suaTep("dung-tu-patch.sh", (s) => s.replace(/^MAS3_BASE=.*$/m, `MAS3_BASE=${base}`));
  // PATH giả: npm, npx, launchctl ghi lại lời gọi
  const bin = join(g, "bin"), dauGoi = join(g, "goi.txt");
  for (const l of ["npm", "npx", "pnpm", "curl"]) ghi(join(bin, l), `#!/bin/bash\necho ${l} >> "${dauGoi}"\nexit 1\n`, true);
  ghi(join(bin, "launchctl"), '#!/bin/bash\nprintf "4242\\t0\\tai.openclaw.gateway\\n"\n', true);
  // hai gốc thư mục tạm: thật và lối tắt
  mkdirSync(join(g, "tam")); symlinkSync(join(g, "tam"), join(g, "tam-tat"));
  // máy giả cho E9
  const home = join(g, "home"), rt = join(home, ".openclaw/runtime/current"), logRt = join(g, "rt");
  // bun giả (đường chạy gateway): có ai gọi là ghi dấu — E9 không được bật gateway nào
  ghi(join(rt, "bin/bun"), `#!/bin/bash\necho "bun $*" >> "${dauGoi}"\n${ghiLog(logRt, "Gateway up")}echo "startup phase ready"\n`, true);
  mkdirSync(join(rt, "lib/node_modules/openclaw/dist"), { recursive: true });
  ghi(join(home, ".openclaw/bin/openclaw"), `#!/bin/bash\n[[ "$HOME" == */home && "$HOME" != "$GIA_HOME" ]] || exit 1\n[ "$1 $2" = "config validate" ] || echo "openclaw $*" >> "${dauGoi}"\n${ghiLog(logRt, "Config valid")}[ -f "${logRt}.pha" ] && { echo x > "${home}/.openclaw/pha" && echo GHI-DUOC; cat "${home}/.openclaw/credentials/k"; } > "${logRt}.pha"\nexit 0\n`, true);
  ghi(join(home, "Library/Logs/openclaw/gateway.log"), "x\n");
  ghi(join(logRt, "hom-nay.log"), "a\n");
  suaTep("dien-tap-lui.sh", (s) => s.replace(/^HERE=.*$/m, `HERE=${join(HERE, "../..")}`).replace(/^RT_LOG_DIR=.*$/m, `RT_LOG_DIR=${logRt}`));
  const chay = (tep, { p = dungP, tam = "tam", env = {} } = {}) => {
    writeFileSync(join(kho, "ma-album-s03-extension.patch"), p);
    const r = spawnSync("bash", [join(tt, tep)], { encoding: "utf8", env: { PATH: `${bin}:${process.env.PATH}`, HOME: home, GIA_HOME: home, OPENCLAW_SRC: oc,
      MAS3_TMP_GOC: join(g, tam), MAS3_DIEN_TAP_DIR: join(g, "tt"), GIA_GHI: join(g, "ghi.txt"), ...env } });
    return { rc: r.status, out: r.stdout + r.stderr };
  };
  const goi = () => (existsSync(dauGoi) ? readFileSync(dauGoi, "utf8") : "");
  return { g, oc, z, thieu, tt, suaTep, chay, goi, rt, logRt };
}
const dat = (r) => assert.equal(r.rc, 0, r.out);
const hong = (r, ...mau) => { assert.notEqual(r.rc, 0, r.out); for (const m of mau) assert.match(r.out, m); };
const boDuongThat = (s) => s.replace('&& (cd "$d" && pwd -P)', '&& echo "$d"');

test("E1: .patch đúng thì xanh, in số ca; kho nguồn không bị ghi; không gọi npm, npx, pnpm, curl", (t) => {
  const f = dung(t);
  const r = f.chay("chay-extension.sh");
  dat(r);
  assert.match(r.out, /vitest: 10\/10 ca đạt/);
  assert.match(r.out, /E1 PASS/);
  assert.equal(f.goi(), "", "đã gọi công cụ mạng");
  assert.ok(!existsSync(join(f.oc, "node_modules/.vite")) && !existsSync(join(f.z, "node_modules/.vite")) && !existsSync(join(f.z, "dist")), "kho nguồn bị ghi");
  assert.deepEqual(readdirSync(join(f.g, "tam")), [], "còn thư mục tạm");
  const g = readFileSync(join(f.g, "ghi.txt"), "utf8");
  assert.match(g, /vitest registry=http:\/\/127\.0\.0\.1:9/);
  assert.match(g, /build registry=http:\/\/127\.0\.0\.1:9 notifier=false/);
});
test("E1: thư mục tạm là lối tắt — bản mới xanh; bản cũ (không lấy đường thật) đỏ ở bước build", (t) => {
  const f = dung(t);
  dat(f.chay("chay-extension.sh", { tam: "tam-tat" }));
  f.suaTep("dung-tu-patch.sh", boDuongThat);
  hong(f.chay("chay-extension.sh", { tam: "tam-tat" }), /Inventory companion leaves its plugin package/, /E1 FAIL: build plugin/);
  dat(f.chay("chay-extension.sh", { tam: "tam" })); // đối chứng: bản cũ chỉ hỏng ở lối tắt
});
test("E1: vitest không ra số ca, 0 ca, có ca hỏng, hay mã thoát 0 mà thiếu ca đạt → đỏ", (t) => {
  const f = dung(t);
  for (const [k, mau] of [["vang", /không đọc được số ca/], ["khong", /vitest: 0\/0 ca/], ["hong", /vitest: 9\/10 ca/], ["lech", /vitest: 9\/10 ca/]]) {
    const r = f.chay("chay-extension.sh", { env: { GIA_VITEST: k } });
    hong(r, mau); assert.match(r.out, /E1 FAIL: test album đỏ/, k);
  }
});
test("E1: .patch thiếu albumMeta (checkout nguồn vẫn có), hỏng, rỗng → đỏ", (t) => {
  const f = dung(t);
  hong(f.chay("chay-extension.sh", { p: f.thieu }), /monitor dist không có albumMeta/);
  hong(f.chay("chay-extension.sh", { p: "hong\n" }), /không dựng được từ \.patch/);
  hong(f.chay("chay-extension.sh", { p: "" }), /không dựng được từ \.patch/);
});
test("E9: thư mục tạm là lối tắt — bản mới xanh, không gọi mạng; bản cũ đỏ ở bước build", (t) => {
  const f = dung(t);
  const r = f.chay("dien-tap-lui.sh", { tam: "tam-tat" });
  dat(r); assert.match(r.out, /E9 PASS/); assert.equal(f.goi(), "");
  f.suaTep("dung-tu-patch.sh", boDuongThat);
  hong(f.chay("dien-tap-lui.sh", { tam: "tam-tat" }), /leaves its plugin package/, /E9 FAIL: build từ \.patch/);
});
test("E9: log riêng có dòng, gateway thật ghi nhịp vào log chung trong lượt → vẫn xanh", (t) => {
  const f = dung(t);
  ghi(`${f.logRt}.nhip`, "");
  const r = f.chay("dien-tap-lui.sh");
  dat(r); assert.match(r.out, /0 dòng của lượt thử trong 1 dòng mới, 1 tệp · log riêng 1 dòng/);
});
test("E9: bản cũ (không đặt logging.file) ghi vào log chung → đỏ", (t) => {
  const f = dung(t);
  f.suaTep("dien-tap-lui.sh", (s) => s.replace(', "logging": { "file": "$LOG_RIENG" }', ""));
  hong(f.chay("dien-tap-lui.sh"), /log riêng của lượt không có dòng mới sau validate/);
  // cả khi bỏ chốt log riêng, phép dò log chung vẫn phải đỏ: câu báo của lượt thử có ở log chung
  const g = dung(t);
  ghi(`${g.logRt}.kieu`, "ca-hai");
  hong(g.chay("dien-tap-lui.sh"), /log runtime thật có dòng của lượt thử \(1 dòng\)/);
});
test("E9: runtime bỏ qua khoá, ghi tệp chung mới, hay không ghi log nào → đỏ", (t) => {
  for (const kieu of ["chung", "chung-moi", "cam"]) {
    const f = dung(t);
    ghi(`${f.logRt}.kieu`, kieu);
    hong(f.chay("dien-tap-lui.sh"), /log riêng của lượt không có dòng mới/);
  }
});
test("E9: dòng log chung mang đường thư mục thử → đỏ", (t) => {
  const f = dung(t);
  ghi(`${f.logRt}.kieu`, "nhan");
  hong(f.chay("dien-tap-lui.sh"), /log runtime thật có dòng của lượt thử/);
});
test("E9: câu báo cũ của lượt trước nằm sẵn trong log chung → không tính vào lượt này", (t) => {
  const f = dung(t);
  ghi(join(f.logRt, "hom-nay.log"), '{"message":"Gateway up"}\n{"message":"Config valid"}\n');
  dat(f.chay("dien-tap-lui.sh"));
});
test("E9: không thấy tệp log chung nào (0 tệp, hay thiếu thư mục) → đỏ, không coi là sạch", (t) => {
  const f = dung(t);
  rmSync(join(f.logRt, "hom-nay.log"));
  hong(f.chay("dien-tap-lui.sh"), /không thấy tệp log runtime thật nào/);
  rmSync(f.logRt, { recursive: true });
  hong(f.chay("dien-tap-lui.sh"), /không dò được log runtime thật/);
});
test("E9: phép dò bị làm mù → đỏ ngay ở đối chứng của chính lượt", (t) => {
  for (const sua of [(s) => s.replace("cuaThu.has(cau(d))", "false"), (s) => s.replace("d.includes(nhan)", "false"), (s) => s.replace("ds.length < n0 ? 0 : n0", "0")]) {
    const f = dung(t);
    f.suaTep("dien-tap-lui.sh", sua);
    hong(f.chay("dien-tap-lui.sh"), /phép đo mù: đối chứng/);
  }
});
test("E9: không bật gateway nào — bun của runtime và openclaw chỉ được gọi cho config validate; thêm lời gọi gateway thì bài thử thấy", (t) => {
  const f = dung(t);
  const r = f.chay("dien-tap-lui.sh");
  dat(r); assert.equal(f.goi(), "");
  assert.match(r.out, /chua chung gateway thu qua het startup phases/);
  f.suaTep("dien-tap-lui.sh", (s) => s.replace("# — KHÔI PHỤC:", '"$RUNTIME/bin/bun" x gateway --port 0\n# — KHÔI PHỤC:')); // đối chứng
  f.chay("dien-tap-lui.sh");
  assert.match(f.goi(), /bun x gateway --port 0/);
});
test("E9: mã OpenClaw chạy trong rào — không ghi được ~/.openclaw thật, không đọc được khoá phiên; bỏ rào thì làm được", (t) => {
  const f = dung(t);
  const kq = () => readFileSync(`${f.logRt}.pha`, "utf8"), khoa = join(f.rt, "../../credentials/k"), pha = join(f.rt, "../../pha");
  ghi(khoa, "KHOA-GIA"); ghi(`${f.logRt}.pha`, "");
  dat(f.chay("dien-tap-lui.sh"));
  assert.equal(kq(), ""); assert.ok(!existsSync(pha));
  f.suaTep("dien-tap-lui.sh", (s) => s.replace('shift; /usr/bin/sandbox-exec -D CAM="$cam" -p "$RAO" "$@"', 'shift; "$@"')); // đối chứng
  dat(f.chay("dien-tap-lui.sh"));
  assert.match(kq(), /GHI-DUOC[\s\S]*KHOA-GIA/);
});
test("E9: rào thiếu một vế → đỏ ngay ở đối chứng của chính lượt", (t) => {
  for (const ve of ["(deny network*)", '(deny file-write* (subpath (param "CAM")))', '(deny file-read* (subpath (string-append (param "CAM") "/credentials")))']) {
    const f = dung(t);
    f.suaTep("dien-tap-lui.sh", (s) => s.replace(ve, ""));
    hong(f.chay("dien-tap-lui.sh"), /rào không chứng được/);
  }
});
test("E9: validate đỏ, monitor mới không nạp được, khôi phục sót một tệp → đỏ", (t) => {
  for (const [sua, mau] of [
    [(s) => s.replace('config validate >/dev/null', 'config validate >/dev/null 2>&1 && false >/dev/null'), /validate trên cấu hình thử đỏ/],
    [(s) => s.replace('import(\'file://$CHO', 'import(\'file://$CHO/khong-co'), /monitor mới không import động được/],
    [(s) => s.replace('cp "$SL/handler.js" "$HOOK/handler.js"', ":"), /diff handler sau khôi phục không rỗng/],
    [(s) => s.replace('cp -R "$SL/dist" "$CHO/dist"', 'cp -R "$MOI/dist" "$CHO/dist"'), /diff -r dist sau khôi phục không rỗng/],
  ]) {
    const f = dung(t);
    f.suaTep("dien-tap-lui.sh", sua);
    hong(f.chay("dien-tap-lui.sh"), mau);
  }
});
