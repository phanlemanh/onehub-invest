// truoc-sau.mjs — ZC36: chạy tệp bọc CŨ (sha gốc) và MỚI trên hai cây giả giống hệt, so mã thoát, dãy lời gọi, stdout, stderr đã bỏ dòng JOB.
//   node truoc-sau.mjs ZC36-AC-1   so năm tệp ở mọi cảnh, kèm chiều đỏ trên bản phá
//   node truoc-sau.mjs ZC36-AC-2   mã trong dòng ghim khớp mã thoát; nhịp không việc im lặng
// Không mạng, không DB, không gọi nguồn: node, npm, curl, sleep, pgrep, ls đều đứng sau lệnh giả ở đầu PATH.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const GOC_SHA = "f2457e785158c4f4f9d44983dd5d27db4493b506";
const KHO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const TMP = mkdtempSync(path.join(realpathSync(os.tmpdir()), "zc36-"));
process.on("exit", () => rmSync(TMP, { recursive: true, force: true }));
const LIB = "scripts/lib/job-step.sh";
const doc = (tep) => readFileSync(path.join(KHO, tep), "utf8");
const docCu = (tep) => execFileSync("git", ["show", `${GOC_SHA}:${tep}`], { cwd: KHO, encoding: "utf8" });

// Lệnh node giả: đặt tên lời gọi theo vai, trả mã theo HONG="<vai>:<mã>[,…]"; vai lạ thoát 70 để cảnh thiếu lộ ra.
const NODE = `#!/bin/bash
a="$*"
case "$a" in
  *source_groups*) v=vung;; *airbnb_snapshots*) v=chon-nap;; *import-chotot*) v=nap;; *transform-chotot*) v=transform;;
  *vong-doi.mjs*) v=cong;; *thu-duoi-moc*) v=cat-moc;; *collect-s06-duoi*) v=thu;; *-rotate.mjs*) v=chon-vung;;
  *cli.js*) v=thu;; *import-*) v=nap;; *transform-*) v=transform;; *dq-*) v=do-phu;; *) v=la;; esac
echo "$v|\${CONDUCT_WINDOW:-}|\${CONDUCT_JITTER:-}|\${AIRDNA_MARKETS:-}|$(printf '«%s»' "\${@//$GOC_CAY/<cay>}")" | tr '\\n' ' ' >> "$SO"; echo >> "$SO"
echo "ra $v"; echo "loi $v" >&2
m=0; for h in \${HONG//,/ }; do [ "\${h%%:*}" = "$v" ] && m="\${h#*:}"; done
[ "$v" = la ] && exit 70
[ "$v" = thu ] && [ "\${TREO:-0}" = 1 ] && exec /bin/sleep 60 >/dev/null 2>&1
exit "$m"
`;
// Vai có đầu ra được tệp bọc đọc: chỉ in đúng chữ nó đọc.
const NODE_DOC = NODE.replace('echo "ra $v";', 'case "$v" in vung) printf "%s\\n" "${VUNG-hcmc}";; chon-nap) printf "%s\\n" "${CHON-}";; chon-vung) printf "%s\\n" "${LAT-v1}";; cong) echo "S0x ly-do";; *) echo "ra $v";; esac;');
const NPM = `#!/bin/bash
echo "npm|\${CONDUCT_WINDOW:-}|\${CONDUCT_JITTER:-}|\${AIRBNB_DISCOVERY_MAX_PAGES:-}|$(printf '«%s»' "$@")" >> "$SO"
[ "\${TREO:-0}" = 1 ] && exec /bin/sleep 60 >/dev/null 2>&1
echo "page 1: \${SO_THE-12} cards"; echo "loi npm" >&2
for h in \${HONG//,/ }; do [ "\${h%%:*}" = npm ] && exit "\${h#*:}"; done; exit 0
`;
const GIA = {
  node: NODE_DOC, npm: NPM,
  curl: '#!/bin/bash\necho "curl" >> "$SO"\n', pgrep: '#!/bin/bash\n[ "${QUET:-0}" = 1 ]\n',
  mktemp: '#!/bin/bash\nexec /usr/bin/mktemp "$GOC_CAY/tam.XXXXXX"\n',
  // ZC42: tệp bọc S01 nay chọn lượt theo thứ trong tuần. Đồng hồ giả đứng ở thứ Năm để kết quả không đổi theo ngày chạy; câu hỏi giờ khác chuyển cho date thật.
  date: '#!/bin/bash\ncase "$*" in +%u) echo 4;; +%F) echo 2027-01-07;; *) exec /bin/date "$@";; esac\n',
  sleep: '#!/bin/bash\ncase "$1" in 1|0.*) exec /bin/sleep "$1";; esac\necho "ngu" >> "$SO"\n',
};

let stt = 0;
function cay(tep, chu, { thuMuc = [], tepThem = {} } = {}) {
  const goc = path.join(TMP, String(++stt));
  const ghi = (rel, noiDung) => { mkdirSync(path.dirname(path.join(goc, rel)), { recursive: true }); writeFileSync(path.join(goc, rel), noiDung); };
  ghi(tep, chu);
  ghi(LIB, doc(LIB));
  for (const d of ["pipeline/lib", "collector", ".home/.oneinvest", ...thuMuc]) mkdirSync(path.join(goc, d), { recursive: true });
  for (const [t, n] of Object.entries(tepThem)) ghi(t, n);
  for (const [t, n] of Object.entries(GIA)) { ghi(`.bin/${t}`, n); chmodSync(path.join(goc, `.bin/${t}`), 0o755); }
  writeFileSync(path.join(goc, "so"), "");
  return goc;
}
/** Tệp bọc tự đặt PATH của máy thu lên đầu: thay đúng chỗ ấy bằng lệnh giả, ở cả hai bản như nhau. */
const chanPath = (chu) => chu.replace(/^export PATH="\$HOME\/[^"]*"$/gm, 'export PATH="$PATH"');

const lam = (goc, tep, env, doiSo, { tin } = {}) => new Promise((xong) => {
  // Nhóm tiến trình riêng, như launchd: tiến trình chính chết thì phần còn lại của nhóm bị giết.
  const p = spawn("/bin/bash", [path.join(goc, tep), ...doiSo], {
    detached: true, cwd: goc, env: { PATH: `${goc}/.bin:/usr/bin:/bin`, HOME: `${goc}/.home`, SO: `${goc}/so`, GOC_CAY: goc, THU_DUOI_S06_GOC: `${goc}/state/thu-duoi`, ...env },
  });
  let ra = "", loi = "";
  p.stdout.on("data", (d) => { ra += d; });
  p.stderr.on("data", (d) => { loi += d; });
  if (tin) {
    const cho = setInterval(() => {
      if (/^(?:thu|npm|tuan)\|/m.test(readFileSync(`${goc}/so`, "utf8"))) { clearInterval(cho); setTimeout(() => p.kill("SIGTERM"), 300); }
    }, 50);
  }
  p.on("exit", () => { try { process.kill(-p.pid, "SIGKILL"); } catch { /* nhóm đã hết */ } });
  p.on("close", (maThoat, tinHieu) => {
    const ma = maThoat ?? 128 + os.constants.signals[tinHieu];
    const sach = (s) => s.replaceAll(goc, "<cay>").replace(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:Z|[+-]\d\d:?\d\d)/g, "<gio>").replace(/<cay>\/tam\.\w+/g, "<tam>")
      .replace(/(tiến trình|PID|pid) \d+/g, "$1 <so>").replace(/line \d+:|dòng \d+:/g, "<dong>:").replace(/[^\n]*Terminated[^\n]*\n/g, "");
    const dong = loi.split("\n");
    xong({
      ma, goi: sach(readFileSync(`${goc}/so`, "utf8")), ra: sach(ra), loi: sach(dong.filter((l) => !l.startsWith("JOB ")).join("\n")),
      ghim: dong.filter((l) => l.startsWith("JOB ")), khoa: existsSync(`${goc}/state/thu-duoi.lock`),
    });
  });
});

const S02 = "scripts/airdna-daily.sh", TUAN = "pipeline/scripts/weekly-with-jitter.sh", S08 = "scripts/s08-danh-muc/s08-weekly.sh";
const KHOI = "scripts/smoke-daily.sh", DUOI = "scripts/thu-duoi-s06.sh";
const ban = (ten) => `collector/snapshots/vn/vn__${ten}__20261224T000000`;
const cS02 = { thuMuc: [ban("airdna-research")], tepThem: { "collector/dist/cli.js": "" } };
const cS08 = { thuMuc: [ban("s08-danh-muc")], tepThem: { ".home/.oneinvest/s08.env": "" } };
const cTuan = { tepThem: { "pipeline/scripts/weekly-collect.sh": '#!/bin/bash\necho "tuan|$(printf "«%s»" "$@")" >> "$SO"\n[ "${TREO:-0}" = 1 ] && { /bin/sleep 60; echo "tuan-tiep" >> "$SO"; }\necho ra; echo loi >&2\nexit "${TUAN:-0}"\n' } };
const cDuoi = { thuMuc: ["state/thu-duoi"] };
const CO = { CHON: "/x/ban-moi" };
const CONG = [["cổng đóng", { HONG: "cong:3" }, 0], ["cổng lỗi", { HONG: "cong:2" }, 1]];
// [tệp, tên cảnh, biến, mã thoát của bản cũ, dãy «bước:mã» của bản mới, cây, đối số, tuỳ chọn]
// «zc42»: hai cảnh mà ZC42 (s01-quet-them-giua-tuan, Mạnh duyệt 29/12/2026) cố ý đổi so với bản cũ: số thẻ in ra là số thật, và 0 thẻ thì báo hỏng.
// Ở hai cảnh ấy bản mới phải ra ĐÚNG các giá trị ghi trong «zc42», không phải «khác bản cũ thì bỏ qua».
export const CANH = [
  [S02, "lành", {}, 0, "chon-vung:0 thu:0 transform:0 do-phu:0", cS02],
  [S02, "chưa có bản dựng", {}, 0, "dung:0 chon-vung:0 thu:0 transform:0 do-phu:0", { thuMuc: cS02.thuMuc, tepThem: { "collector/x": "" } }],
  [S02, "dựng hỏng", { HONG: "npm:9" }, 9, "dung:9", { thuMuc: cS02.thuMuc, tepThem: { "collector/x": "" } }],
  [S02, "hết thị trường", { LAT: "" }, 0, "chon-vung:0", cS02],
  [S02, "chọn vùng hỏng", { HONG: "chon-vung:4" }, 4, "chon-vung:4", cS02],
  [S02, "thu hỏng", { HONG: "thu:41" }, 41, "chon-vung:0 thu:41", cS02],
  [S02, "transform hỏng", { HONG: "transform:2" }, 2, "chon-vung:0 thu:0 transform:2", cS02],
  [S02, "bước đo hỏng", { HONG: "do-phu:5" }, 5, "chon-vung:0 thu:0 transform:0 do-phu:5", cS02],
  [S02, "thu xong mà không có bản mới", {}, 1, "chon-vung:0 thu:0", { tepThem: cS02.tepThem }],
  ...CONG.map(([t, e, m]) => [S02, t, e, m, "", cS02]),
  [TUAN, "lành", {}, 0, "thu-tuan:0", cTuan, ["hanoi", "a b"]],
  [TUAN, "thu tuần hỏng", { TUAN: "137" }, 137, "thu-tuan:137", cTuan, ["hanoi"]],
  ...CONG.map(([t, e, m]) => [TUAN, t, e, m, "", cTuan]),
  [S08, "lành", {}, 0, "thu:0 nap:0", cS08],
  [S08, "thu hỏng", { HONG: "thu:2" }, 1, "thu:2", cS08],
  [S08, "nạp hỏng", { HONG: "nap:3" }, 1, "thu:0 nap:3", cS08],
  [S08, "không có bản mới", {}, 1, "thu:0", { tepThem: cS08.tepThem }],
  [S08, "thiếu tệp cấu hình", {}, 1, "", { thuMuc: cS08.thuMuc }],
  ...CONG.map(([t, e, m]) => [S08, t, e, m, "", cS08]),
  [KHOI, "lành", {}, 0, "thu-br:0", {}, [], { zc42: { ma: 0, goi: "npm|off|0|1|", ra: "smoke: OK (12 cards trang 1)\n", loi: "" } }],
  [KHOI, "bộ thu đổ vỡ", { HONG: "npm:7", WEBHOOK_URL: "http://x.invalid" }, 1, "thu-br:7", {}],
  [KHOI, "0 thẻ", { SO_THE: "0", WEBHOOK_URL: "http://x.invalid" }, 0, "thu-br:1", {}, [], { zc42: { ma: 1, goi: "npm|off|0|1|", ra: "", loi: "0 thẻ ở trang 1" } }],
  ...CONG.map(([t, e, m]) => [KHOI, t, e, m, "", {}]),
  [DUOI, "có nạp", CO, 0, "cat-moc:0 doc-vung:0 thu:0 chon-nap:0 nap:0 transform:0", cDuoi],
  [DUOI, "không có việc", {}, 0, "", cDuoi],
  [DUOI, "không vùng nào chạy được", { VUNG: "" }, 0, "", cDuoi],
  [DUOI, "vùng ngoài tập", { VUNG: "hanoi" }, 0, "", cDuoi],
  [DUOI, "nhường lượt quét đủ", { QUET: "1" }, 0, "", cDuoi],
  [DUOI, "cắt mốc hỏng", { HONG: "cat-moc:1" }, 0, "cat-moc:1 doc-vung:0 thu:0 chon-nap:0 transform:0", cDuoi],
  [DUOI, "đọc vùng hỏng", { HONG: "vung:1" }, 1, "cat-moc:0 doc-vung:1", cDuoi],
  ...[1, 3, 4, 5].map((m) => [DUOI, `thu thoát ${m}`, { HONG: `thu:${m}` }, m, `cat-moc:0 doc-vung:0 thu:${m}`, cDuoi]),
  [DUOI, "tra bản để nạp hỏng", { HONG: "chon-nap:1" }, 1, "cat-moc:0 doc-vung:0 thu:0 chon-nap:1", cDuoi],
  [DUOI, "nạp hỏng", { ...CO, HONG: "nap:2" }, 1, "cat-moc:0 doc-vung:0 thu:0 chon-nap:0 nap:2 transform:0", cDuoi],
  [DUOI, "transform hỏng", { ...CO, HONG: "transform:3" }, 1, "cat-moc:0 doc-vung:0 thu:0 chon-nap:0 nap:0 transform:3", cDuoi],
  [DUOI, "có bản hỏng bị bỏ qua", { CHON: "BO-QUA-MOI" }, 1, "cat-moc:0 doc-vung:0 thu:0 chon-nap:1 transform:0", cDuoi],
  [DUOI, "bỏ bản hỏng, nạp được bản khác", { CHON: "BO-QUA-MOI\n/x/ban-moi" }, 1, "cat-moc:0 doc-vung:0 thu:0 chon-nap:1 nap:0 transform:0", cDuoi],
  [DUOI, "mở hai vùng", { ...CO, VUNG: "hcmc hanoi", THU_DUOI_S06_VUNG: "hcmc hanoi" }, 0,
    "cat-moc:0 doc-vung:0 thu:0 chon-nap:0 nap:0 thu:0 chon-nap:0 nap:0 transform:0", cDuoi],
  [DUOI, "bộ thu treo quá hạn", { TREO: "1", THU_DUOI_S06_HAN_THU_GIAY: "2" }, 7, "cat-moc:0 doc-vung:0 thu:7", cDuoi],
  [DUOI, "bị dừng giữa lúc thu", { TREO: "1" }, 1, "cat-moc:0 doc-vung:0", cDuoi, [], { tin: true }],
  ...CONG.map(([t, e, m]) => [DUOI, t, e, m, "", cDuoi]),
  [S02, "bị dừng giữa lúc thu", { TREO: "1" }, 143, "chon-vung:0", cS02, [], { tin: true }],
  [TUAN, "bị dừng giữa lúc thu", { TREO: "1" }, 143, "", cTuan, ["hanoi"], { tin: true }],
  [S08, "bị dừng giữa lúc thu", { TREO: "1" }, 143, "", cS08, [], { tin: true }],
  [KHOI, "bị dừng giữa lúc thu", { TREO: "1" }, 143, "", {}, [], { tin: true }],
];
const TAC_VU = { [S02]: "s02-ngay", [TUAN]: "collector", [S08]: "s08-danh-muc", [KHOI]: "smoke", [DUOI]: "thu-duoi-s06" };
const TEP = Object.keys(TAC_VU);
export const ten = (tep) => TAC_VU[tep];

export async function chayCanh([tep, , env, , , cauHinh, doiSo = [], tuyChon = {}], chu) {
  return lam(cay(tep, chanPath(chu), cauHinh), tep, { HONG: "", ...env }, doiSo, tuyChon);
}
/** Chạy theo lô nhỏ cho xong trong khoảng một phút mà không dồn tải. */
export async function theoLo(ds, viec, lo = 6) {
  const ra = [];
  for (let i = 0; i < ds.length; i += lo) ra.push(...await Promise.all(ds.slice(i, i + lo).map(viec)));
  return ra;
}

/** Mảng câu lệch giữa bản cũ và `banMoi`. */
async function soTruocSau(canh, chuMoi) {
  const cu = Object.fromEntries(TEP.map((t) => [t, docCu(t)]));
  const kq = await theoLo(canh, async (c) => {
    const [a, b] = await Promise.all([chayCanh(c, cu[c[0]]), chayCanh(c, chuMoi[c[0]])]);
    const lech = [];
    const dich = c[7]?.zc42;
    for (const k of ["ma", "goi", "ra", "loi", "khoa"]) {
      const dung = !dich || k === "khoa" ? a[k] === b[k]
        : k === "ma" ? b.ma === dich.ma
        : k === "ra" ? b.ra === dich.ra
        : k === "goi" ? b.goi.split("\n").filter((d) => d.startsWith("npm|")).length === 1 && b.goi.includes(dich.goi) && /^curl$/m.test(b.goi) === (dich.ma !== 0)
        : dich.loi ? b.loi.includes(dich.loi) : b.loi === a.loi;
      if (!dung) lech.push(k);
    }
    if (dich && a.ma === b.ma && a.ra === b.ra) lech.push("cảnh ZC42 mà bản mới y bản cũ");
    if (a.ghim.length) lech.push("bản cũ có dòng JOB");
    if (a.ma !== c[3]) lech.push(`cảnh giả sai: bản cũ thoát ${a.ma}, đợi ${c[3]}`);
    if (/^la\|/m.test(a.goi + b.goi)) lech.push("lời gọi lạ");
    return lech.length ? `${ten(c[0])} · ${c[1]}: ${lech.join(", ")}${process.env.CHI_TIET ? `\n${JSON.stringify({ a, b }, null, 1)}` : ""}` : null;
  });
  return kq.filter(Boolean);
}

export const moi = Object.fromEntries(TEP.map((t) => [t, doc(t)]));
export const pha = (tep, tu, thanh) => {
  assert.ok(moi[tep].includes(tu), `bản phá không thấy chỗ sửa: ${ten(tep)}`);
  return { ...moi, [tep]: moi[tep].replace(tu, () => thanh) };
};

async function ac1() {
  const lech = await soTruocSau(CANH, moi);
  assert.deepEqual(lech, [], "ZC36-AC-1 bản mới khác bản cũ");
  // Chiều đỏ: mỗi bản phá làm lệch đúng những cảnh và trường ghi ở đây, không thừa cảnh nào.
  const PHA = [
    [S02, 'dist/cli.js collect --city vn --source airdna-research \\\n  || exit $?', "dist/cli.js collect --city vn --source airdna-research || true", ["thu hỏng: ma, goi, ra, loi"]],
    [TUAN, '"$@" || exit $?', '"$@" || exit 1', ["thu tuần hỏng: ma"]],
    [TUAN, '"$@" || exit $?', '$@ || exit $?', ["lành: goi"]],
    [S08, "CONDUCT_WINDOW=off CONDUCT_JITTER=0", "CONDUCT_WINDOW=off", ["lành: goi", "thu hỏng: goi", "nạp hỏng: goi", "không có bản mới: goi"]],
    [KHOI, "if ! job_step smoke thu-br buoc_thu_br; then", "job_step smoke thu-br buoc_thu_br; if false; then", ["bộ thu đổ vỡ: ma, loi", "0 thẻ: ma, goi, ra, loi"]],
    [DUOI, 'if buoc nap node "$ROOT/pipeline/import-chotot.mjs" "$SNAP"; then', 'buoc nap node "$ROOT/pipeline/import-chotot.mjs" "$SNAP"; if true; then', ["nạp hỏng: ma, ra"]],
  ];
  for (const [tep, tu, thanh, doi] of PHA) {
    const do_ = await soTruocSau(CANH.filter((c) => c[0] === tep && !c[2].TREO), pha(tep, tu, thanh));
    assert.deepEqual(do_, doi.map((d) => `${ten(tep)} · ${d}`), `ZC36-AC-1 chiều đỏ lọt hay lệch khác chỗ: ${ten(tep)}`);
  }
  console.log(`ZC36-AC-1 đạt: ${CANH.length} cảnh trên năm tệp, bản mới y bản cũ; ${PHA.length} bản phá đều bị bắt`);
}

const KHUON = /^JOB STEP \[([\w-]+)\] bước ([\w-]+) mã (\d+) giây (\d+) nhanh 0 luc \d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/;
async function kiemGhim(canh, chu) {
  const kq = await theoLo(canh, async (c) => {
    const r = await chayCanh(c, chu[c[0]]);
    const buoc = r.ghim.filter((l) => l.startsWith("JOB STEP")).map((l) => KHUON.exec(l));
    const loi = [];
    if (buoc.some((b) => !b || b[1] !== ten(c[0]))) loi.push("dòng sai khuôn hay sai tác vụ");
    const day = buoc.map((b) => b && `${b[2]}:${b[3]}`).join(" ");
    if (day !== c[4]) loi.push(`dãy «${day}», đợi «${c[4]}»`);
    const hong = buoc.filter((b) => b && b[3] !== "0").map((b) => `JOB FAIL [${b[1]}] bước ${b[2]} mã ${b[3]}`);
    if (r.ghim.filter((l) => l.startsWith("JOB FAIL")).join("\n") !== hong.join("\n")) loi.push("JOB FAIL không khớp bước hỏng");
    // Bước hỏng làm tệp bọc thoát khác 0. Ngoại lệ có sẵn từ bản cũ: cắt mốc hỏng chỉ cảnh báo.
    if (hong.length && r.ma === 0 && !day.startsWith("cat-moc:1")) loi.push("bước hỏng mà thoát 0");
    return loi.length ? `${ten(c[0])} · ${c[1]}: ${loi.join(", ")}` : null;
  });
  return kq.filter(Boolean);
}
async function ac2() {
  assert.deepEqual(await kiemGhim(CANH, moi), [], "ZC36-AC-2 dòng ghim sai");
  const duoi = CANH.filter((c) => c[0] === DUOI && !c[2].TREO);
  const luonIn = await kiemGhim(duoi, pha(DUOI, `|| [ "$1" -ne 0 ] || return 0`, `|| true`));
  assert.ok(luonIn.some((d) => d.includes("không có việc")), "ZC36-AC-2 chiều đỏ lọt: nhịp không việc in dòng");
  const nuot = await kiemGhim(CANH.filter((c) => c[0] === S08), pha(S08, "job_step s08-danh-muc nap node", "node"));
  assert.ok(nuot.some((d) => d.includes("lành")), "ZC36-AC-2 chiều đỏ lọt: bước nạp không ghim");
  console.log(`ZC36-AC-2 đạt: ${CANH.length} cảnh, dãy bước và mã đúng, nhịp không việc im lặng; hai bản phá đều bị bắt`);
}

const dem = Object.entries(Object.groupBy(CANH, (c) => ten(c[0]))).map(([t, d]) => `${t} ${d.length}`).join(" · ");
if (realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const viec = { "ZC36-AC-1": ac1, "ZC36-AC-2": ac2 }[process.argv[2]];
  if (!viec) { console.error("dùng: truoc-sau.mjs ZC36-AC-1 | ZC36-AC-2"); process.exit(2); }
  try { await viec(); console.log(`cảnh theo lịch: ${dem}`); } catch (e) { console.error(e.message); process.exit(1); }
}
