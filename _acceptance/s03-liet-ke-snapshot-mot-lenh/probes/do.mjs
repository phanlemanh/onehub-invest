#!/usr/bin/env node
// s03-liet-ke-snapshot-mot-lenh — phép đo của hai commit làn ZV (0412-6 khối liệt kê một lệnh awk; 0412-5 thu-duoi-s06.sh
// gọi bộ transform --phan-moi trước exit). Không DB (xoá DATABASE_URL khỏi môi trường con), không mạng, không ghi vào cây kho.
// Đầu ra chỉ in SỐ ĐẾM và băm, không in đường thư mục.
//
//   --mau      (E2) khối liệt kê CŨ (blob scripts/zalo-import-daily.sh ở 73d009f85) và MỚI (HEAD, cả hai script) chạy trên
//              cây thư mục mẫu dựng dưới os.tmpdir(): mốc giây, mili-giây, hậu tố -n, Z, TS lạ, dir ẩn '.<id>.partial', hai
//              vùng. Đòi stdout (danh sách) và stderr (cảnh báo TS lạ) trùng từng dòng giữa cũ và mới.
//   --that [--goc <thư mục snapshots>]  (E3) cùng phép so trên cây snapshot thật của máy thu (mặc định
//              ~/dev/onehub-invest/collector/snapshots), chỉ đọc hệ tệp. Đòi danh sách và cảnh báo trùng từng dòng, số dòng
//              > 0, bản mới ≤ 5 giây; in thời gian cũ/mới. Thiếu thư mục gốc → thoát 2 (không đo được ở máy này).
//   --cay-s06  (E4) chép `git archive HEAD scripts` ra thư mục tạm, xoá khối gọi bộ transform --phan-moi khỏi
//              scripts/thu-duoi-s06.sh rồi chạy scripts/thu-duoi-s06.test.mjs: đúng ba ca 0412-5 phải ✖ (ca RC=1 có sẵn cũng
//              đòi bước vẫn chạy một lần) — ba ca mới bắt được việc bỏ bước (c). Đối chứng: bản chép chưa cấy xanh 38/38.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync, readFileSync, mkdirSync, existsSync, symlinkSync } from "node:fs";
import { tmpdir, homedir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const SHA_CU = "73d009f85"; // main trước hai commit làn ZV
const git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { maxBuffer: 1 << 28 }).toString();
const tam = [];
const thuMucTam = (p) => { const d = mkdtempSync(join(tmpdir(), p)); tam.push(d); return d; };
const bam = (s) => createHash("sha256").update(s).digest("hex").slice(0, 16);
const soDong = (s) => (s === "" ? 0 : s.replace(/\n$/, "").split("\n").length);

/** Khối liệt kê trích nguyên văn từ một bản script: [dòng đầu, dòng cuối] theo khuôn. */
function trich(van, dau, cuoi) {
  const d = van.split("\n");
  const i = d.findIndex((l) => dau.test(l));
  if (i < 0) throw new Error(`không thấy dòng đầu ${dau}`);
  const j = d.findIndex((l, k) => k > i && cuoi.test(l));
  if (j < 0) throw new Error(`không thấy dòng cuối ${cuoi}`);
  return d.slice(i, j + 1).join("\n");
}
const TS_RE = (van) => (van.match(/^TS_RE=.*$/m) || [])[0];
function khoi() {
  const cu = git("show", `${SHA_CU}:scripts/zalo-import-daily.sh`);
  const moiZ = readFileSync(join(ROOT, "scripts/zalo-import-daily.sh"), "utf8");
  const moiA = readFileSync(join(ROOT, "scripts/apify-facebook-daily.sh"), "utf8");
  const kMoi = (v) => trich(v, /^LOC=\$\(printf '%s\\n' "\$DS_DIR"/, /^DANH_SACH=\$\(printf '%s\\n' "\$LOC"/);
  // Dòng cắt mốc ở đầu vòng nạp (ngay sau `for SNAP in $DANH_SACH; do`) — chạy cho MỌI thư mục, kể cả đã nạp.
  const vong = (v) => trich(v, /^for SNAP in \$DANH_SACH; do$/, /^  TS=/).split("\n").pop();
  return {
    cu: { ts: TS_RE(cu), k: trich(cu, /^for SNAP in \$\(printf '%s\\n' "\$DS_DIR"/, /^done$/), vong: vong(cu) },
    zalo: { ts: TS_RE(moiZ), k: kMoi(moiZ), vong: vong(moiZ) },
    apify: { ts: TS_RE(moiA), k: kMoi(moiA), vong: vong(moiA) },
  };
}
/** Chạy một khối trên gốc snapshot; trả danh sách (stdout), cảnh báo (stderr), giây. `voiVong`: chạy thêm vòng lọc mốc của
 *  vòng nạp với LAST = mốc mới nhất (mọi thư mục đều đã nạp, không nạp gì) — đo trọn phần trước nạp như một nhịp 15 phút. */
function chayKhoi(b, goc, { lc = null, voiVong = false, dsTep = null } = {}) {
  const vong = voiVong ? `LAST=$(printf '%s\\n' "$DANH_SACH" | tail -1); LAST=\${LAST##*__}
for SNAP in $DANH_SACH; do
${b.vong}
  [[ "$TS" > "$LAST" ]] && :
done
true` : "";
  const sh = `set -uo pipefail
${b.ts}
${dsTep ? 'DS_DIR=$(cat "$DS_TEP") || exit 9' : `DS_DIR=$(find "$GOC" -maxdepth 2 -type d -name '*__zalo-agent__*') || exit 9`}
DANH_SACH=""
${b.k}
printf '%s\\n' "$DANH_SACH"
${vong}
`;
  const env = { ...process.env, GOC: goc }; delete env.DATABASE_URL;
  if (dsTep) env.DS_TEP = dsTep;
  if (lc) { env.LC_ALL = lc; delete env.LANG; }
  const t0 = process.hrtime.bigint();
  const r = spawnSync("/bin/bash", ["-c", sh], { env, encoding: "utf8", maxBuffer: 1 << 28 });
  const giay = Number(process.hrtime.bigint() - t0) / 1e9;
  return { code: r.status, out: r.stdout || "", err: r.stderr || "", giay };
}

const arg = process.argv.slice(2);
let loi = 0;
const bao = (dk, dongDo) => { if (!dk) { loi++; console.log(dongDo); } };
const tomR = (ten, r) => `${ten}: exit ${r.code} · ${soDong(r.out)} dòng danh sách (băm ${bam(r.out)}) · ${soDong(r.err)} dòng cảnh báo (băm ${bam(r.err)}) · ${r.giay.toFixed(3)} s`;
function inAwk() {
  const r = spawnSync("/bin/bash", ["-c", "command -v awk; awk --version 2>&1 | head -1 || awk -V 2>&1 | head -1"], { encoding: "utf8" });
  console.log(`awk: ${(r.stdout || "").trim().replace(/\n/g, " · ")}`);
}
/** So cũ ↔ hai bản mới dưới một locale. Bản mới chạy TRƯỚC bản cũ (cache thư mục không thiên lệch cho bản mới).
 *  `chiMoi`: bỏ bản cũ (đã so ở locale khác). `tran`: trần giây cho bản mới chạy trọn phần trước nạp (voiVong). */
function soBa(goc, { lc = null, tran = null, chiMoi = false, dsTep: dsCo = null } = {}) {
  const k = khoi();
  const nhan = lc ? `LC_ALL=${lc}` : "locale phiên chấm";
  bao(k.cu.ts === k.zalo.ts && k.zalo.ts === k.apify.ts, "TS-RE-LECH: TS_RE khác giữa bản cũ và hai bản mới");
  bao(k.zalo.k === k.apify.k, "KHOI-LECH: khối liệt kê hai script mới không giống hệt");
  // Cây thật đang sống (bộ thu ghi snapshot mới mỗi phút): mọi phép so đọc CÙNG một danh sách `find` chụp một lần.
  const dsTep = dsCo || join(thuMucTam("s03lk-ds-"), "ds.txt");
  if (!dsCo) writeFileSync(dsTep, execFileSync("find", [goc, "-maxdepth", "2", "-type", "d", "-name", "*__zalo-agent__*"], { maxBuffer: 1 << 28 }).toString().replace(/\n$/, ""));
  const moi = chayKhoi(k.zalo, goc, { lc, dsTep }), moiA = chayKhoi(k.apify, goc, { lc, dsTep });
  const ds = [["mới", moi], ["mới-apify", moiA]];
  let cu = null;
  if (!chiMoi) { cu = chayKhoi(k.cu, goc, { lc, dsTep }); ds.push(["cũ (chỉ khối liệt kê)", cu]); }
  console.log(`[${nhan}] cùng một danh sách find chụp một lần`);
  for (const [ten, r] of ds) { console.log(`  ${tomR(ten, r)}`); bao(r.code === 0, `THOAT-KHAC-0: bản ${ten} (${nhan}) thoát ${r.code}`); }
  bao(moi.out === moiA.out && moi.err === moiA.err, `MOI-HAI-BAN-LECH (${nhan}): hai bản mới cho đầu ra khác nhau`);
  if (cu) {
    bao(cu.out === moi.out, `DANH-SACH-LECH (${nhan}): danh sách cũ và mới không trùng từng dòng`);
    bao(cu.err === moi.err, `CANH-BAO-LECH (${nhan}): cảnh báo cũ và mới không trùng từng dòng`);
  }
  if (tran != null) {
    // Đo trọn phần trước nạp như một nhịp thật: find sống + khối liệt kê + vòng lọc mốc.
    const t = chayKhoi(k.zalo, goc, { lc, voiVong: true }), tA = chayKhoi(k.apify, goc, { lc, voiVong: true });
    console.log(`  phần trước nạp (find + liệt kê + vòng lọc mốc, LAST = mốc mới nhất): mới ${t.giay.toFixed(3)} s · mới-apify ${tA.giay.toFixed(3)} s · trần ${tran} s`);
    bao(t.code === 0 && tA.code === 0, `THOAT-KHAC-0: lượt đo phần trước nạp thoát ${t.code}/${tA.code}`);
    bao(t.giay <= tran && tA.giay <= tran, `TRUOC-NAP-CHAM (${nhan}): phần trước nạp của bản mới quá ${tran} s`);
  }
  return { cu, moi, dsTep };
}

try {
  if (arg[0] === "--mau") {
    inAwk();
    const g = thuMucTam("s03lk-mau-");
    const dirs = [
      "hanoi/hanoi__zalo-agent__2026-12-04T132454912",
      "hanoi/hanoi__zalo-agent__2026-12-04T132454912-2",
      "hanoi/hanoi__zalo-agent__2026-12-04T010101",
      "hanoi/hanoi__zalo-agent__2026-12-04T010101Z",
      "hanoi/hanoi__zalo-agent__khong-phai-moc",
      "hanoi/.hanoi__zalo-agent__2026-12-04T020202.partial",
      "da-nang/da-nang__zalo-agent__2026-12-03T235959",
      "da-nang/da-nang__zalo-agent__2026-12-04T132454912",
      "da-nang/da-nang__s03-ho-so__2026-12-04T010101",
    ];
    for (const d of dirs) mkdirSync(join(g, d), { recursive: true });
    for (const lc of [null, "C"]) {
      const { cu } = soBa(g, { lc, tran: 5 });
      bao(soDong(cu.out) === 6 && soDong(cu.err) === 1, `MAU-SAI-SO: mong 6 dòng danh sách, 1 cảnh báo; có ${soDong(cu.out)}, ${soDong(cu.err)}`);
    }
    // Cây rỗng (lượt đầu, chưa snapshot nào): bản cũ đọc một dòng rỗng và in một cảnh báo rỗng — bản mới phải y vậy.
    const rong = thuMucTam("s03lk-rong-");
    console.log("cây rỗng:");
    soBa(rong, { lc: "C" });
    console.log(loi === 0 ? "MAU OK" : `MAU DO (${loi})`);
  } else if (arg[0] === "--that") {
    const i = arg.indexOf("--goc");
    const goc = i > 0 ? arg[i + 1] : join(homedir(), "dev/onehub-invest/collector/snapshots");
    if (!existsSync(goc)) { console.log(`KHONG-CO-GOC: máy này không có cây snapshot — đo ở máy thu`); process.exit(2); }
    inAwk();
    // launchd không đặt LANG → sort chạy ở locale C: so cũ ↔ mới ở C, đo trọn phần trước nạp ở C (trần 10 s).
    const { cu, dsTep } = soBa(goc, { lc: "C", tran: 10 });
    bao(soDong(cu.out) > 0, "THAT-RONG: danh sách rỗng");
    // Locale phiên chấm: chỉ bản mới (bản cũ ~5 phút mỗi lần chạy), đối chiếu với bản mới ở C để thấy locale có đổi thứ tự không.
    const { moi: moiL } = soBa(goc, { chiMoi: true, dsTep });
    console.log(`  thứ tự ở locale phiên chấm ${moiL.out === cu.out ? "trùng" : "KHÁC"} locale C (thông tin, không chấm)`);
    console.log(loi === 0 ? "THAT OK" : `THAT DO (${loi})`);
  } else if (arg[0] === "--cay-s06") {
    const chay = (goc) => {
      const env = { ...process.env }; delete env.DATABASE_URL;
      const r = spawnSync(process.execPath, ["--test", "--test-reporter=spec", "scripts/thu-duoi-s06.test.mjs"],
        { cwd: goc, env, encoding: "utf8", maxBuffer: 1 << 26 });
      const out = (r.stdout || "") + (r.stderr || "");
      const than = out.split("✖ failing tests:")[0];
      const ten = (dau) => [...new Set([...than.matchAll(new RegExp(`^\\s*${dau} (.+?) \\([0-9.]+ms\\)$`, "gm"))].map((m) => m[1]))];
      const so = (k) => Number((out.match(new RegExp(`ℹ ${k} (\\d+)`)) || [])[1] ?? NaN);
      return { code: r.status, out, pass: so("pass"), fail: so("fail"), hong: ten("✖") };
    };
    const banChep = () => {
      const d = thuMucTam("s03lk-s06-");
      execFileSync("tar", ["x", "-C", d], { input: execFileSync("git", ["-C", ROOT, "archive", "HEAD", "scripts", "pipeline/lib", "pipeline/cron"], { maxBuffer: 1 << 28 }), maxBuffer: 1 << 28 });
      const nm = join(ROOT, "app/node_modules");
      if (existsSync(nm)) { mkdirSync(join(d, "app"), { recursive: true }); symlinkSync(nm, join(d, "app/node_modules")); }
      return d;
    };
    // Khớp theo ĐẦU tên ca: ZV được thêm chú thích vào tên (133a49bb9 thêm «(sau import cuối)»), ý ca không đổi.
    const A = "0412-5: lượt lành gọi transform --phan-moi";
    const B = "0412-5: transform lỗi → thoát 1";
    const C = "0412-5: RC=1 có sẵn";
    const co = (ds, t) => ds.some((h) => h.startsWith(t));
    const g0 = banChep(); const x = chay(g0);
    console.log(`bản chép HEAD: exit ${x.code} · pass ${x.pass} · fail ${x.fail}`);
    bao(x.code === 0 && x.fail === 0, `CHEP-DO: bản chép HEAD không xanh\n${x.out.slice(-3000)}`);
    const g1 = banChep(); const p = join(g1, "scripts/thu-duoi-s06.sh");
    const s = readFileSync(p, "utf8");
    const KHOI = /^if ! node "\$ROOT\/pipeline\/transform-chotot\.mjs" --phan-moi; then\n  \[ "\$RC" = "0" \] && RC=1\nfi\n/m;
    if (!KHOI.test(s)) { console.log("CAY-KHONG-TRUNG: không thấy khối gọi transform --phan-moi — script đã đổi"); process.exit(1); }
    writeFileSync(p, s.replace(KHOI, ""));
    const y = chay(g1);
    const dung = y.hong.length === 3 && [A, B, C].every((t) => co(y.hong, t));
    console.log(`cấy bỏ bước (c): exit ${y.code} · pass ${y.pass} · fail ${y.fail} · ✖ = [${y.hong.join(" | ")}] · đúng ba ca 0412-5: ${dung ? "có" : "KHÔNG"}`);
    bao(dung, `CAY-KHONG-DO: bỏ bước (c) không làm đúng ba ca 0412-5 đỏ\n${y.out.slice(-3000)}`);
    // Cấy hai: DỜI khối lên ngay trước vòng thu theo vùng (`for CITY in $CITIES; do`) — bước (c) chạy trước khi nạp. Ca «lượt
    // lành … ở cuối» phải đỏ: test phải bắt được bước (c) đặt sai chỗ, không chỉ bắt khi thiếu hẳn.
    const g2 = banChep(); const p2 = join(g2, "scripts/thu-duoi-s06.sh");
    const khoiVan = s.match(KHOI)[0];
    const VONG = /^for CITY in \$CITIES; do$/m;
    if (!VONG.test(s)) { console.log("CAY2-KHONG-TRUNG: không thấy dòng `for CITY in $CITIES; do` — script đã đổi"); process.exit(1); }
    writeFileSync(p2, s.replace(KHOI, "").replace(VONG, (m) => khoiVan + m));
    const z = chay(g2);
    const dung2 = co(z.hong, A);
    console.log(`cấy dời bước (c) lên trước vòng thu: exit ${z.code} · pass ${z.pass} · fail ${z.fail} · ✖ = [${z.hong.join(" | ")}] · ca lượt lành đỏ: ${dung2 ? "có" : "KHÔNG"}`);
    bao(dung2, `CAY2-KHONG-DO: dời bước (c) lên trước vòng thu mà ca lượt lành vẫn xanh — test không kiểm «ở cuối»`);
    console.log(loi === 0 ? "CAY OK" : `CAY DO (${loi})`);
  } else { console.error("dùng: do.mjs --mau | --that [--goc <dir>] | --cay-s06"); process.exit(2); }
  process.exit(loi === 0 ? 0 : 1);
} finally {
  for (const d of tam) rmSync(d, { recursive: true, force: true });
}
