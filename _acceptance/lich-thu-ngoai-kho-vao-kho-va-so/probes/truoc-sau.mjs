// truoc-sau.mjs — ZC37-AC-1: chạy tệp bọc CŨ và MỚI của ba lịch trên hai nhà giả giống hệt; so mã thoát, dãy lời gọi, dấu dừng ngày và nhật ký.
// Bản cũ của S09, S10 là bản chép nguyên văn tệp đang chạy ngoài kho ngày 26/12 (probes/cu/); bản cũ của S06 lấy từ git. Khác biệt DUY NHẤT
// được phép: bản mới gọi bộ nạp khi có bản thu mới, và in dòng JOB. Không mạng, không DB, không gọi nguồn.
import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const GOC_SHA = "1f98ef2bb"; // main trước vòng
const HO = import.meta.dirname, KHO = path.resolve(HO, "../../..");
const TMP = mkdtempSync(path.join(realpathSync(os.tmpdir()), "zc37-"));
process.on("exit", () => rmSync(TMP, { recursive: true, force: true }));
// Suốt phép đo có hai tiến trình mang đúng đối số của bộ thu S09, S10: rào pgrep của bản cũ hỏi pgrep THẬT mà vẫn chạy lượt, nên bỏ rào ấy
// không đổi hành vi.
const DANG_CHAY = ["s09-danh-ba", "s10-bang-hang"].map((n) => spawn("/bin/bash", ["-c", "sleep 300; :", "cli.js", "collect", "--source", n], { detached: true, stdio: "ignore" }));
// Đối chứng dương: hỏi đúng cú pháp thì pgrep thấy cả hai, nên bản cũ không chặn là do mẫu hỏng chứ không phải do vắng tiến trình.
for (const n of ["s09-danh-ba", "s10-bang-hang"]) assert.equal(spawnSync("/usr/bin/pgrep", ["-f", "--", `--source ${n}`]).status, 0, `pgrep không thấy tiến trình giả của ${n}`);
process.on("exit", () => { for (const p of DANG_CHAY) try { process.kill(-p.pid, "SIGKILL"); } catch { /* đã hết */ } });
const doc = (t) => readFileSync(path.join(KHO, t), "utf8");
const TEP = { s09: "scripts/s09-danh-ba-run.sh", s10: "scripts/s10-bang-hang-run.sh", s06: "scripts/thu-so-s06-run.sh" };
const LICH = { s09: "s09-danh-ba", s10: "s10-bang-hang", s06: "thu-so-s06" };
const cu = {
  s09: readFileSync(path.join(HO, "cu/s09-danh-ba-run.sh.txt"), "utf8"), s10: readFileSync(path.join(HO, "cu/s10-bang-hang-run.sh.txt"), "utf8"),
  s06: execFileSync("git", ["show", `${GOC_SHA}:${TEP.s06}`], { cwd: KHO, encoding: "utf8" }),
};
const moi = Object.fromEntries(Object.entries(TEP).map(([k, t]) => [k, doc(t)]));

// Lệnh node giả: ghi vai kèm đối số; THU = mã thoát của bước thu, BAN=1 thì ra một bản thu hoàn tất kể cả khi thu hỏng, NAP = mã thoát của bộ nạp.
const BAN_LANH = JSON.stringify([
  { kind: "quy-can", meta: { duAnId: "gia", trang: 0, tongNguon: 1 }, payload: { code: 200, data: [{ id: "a", property_code: "A-01", min_selling_price: 1 }], meta: { total: 1 } } },
  { kind: "stock_table", payload: { html: `<tr class="p_row"> <td><a data-url="/x?act=y&stock_id=71&stock_type=177">A-01</a></td> ${"<td> Khu </td> ".repeat(28)}</tr>` },
    meta: { request: { project_id: "9", block_type: "177", block_id: "0", block_is_project: "", price_min: "0", price_max: "999.000.000.000", area_min: "0", area_max: "100000" } } }]);
const NODE = `#!/bin/bash
case "$*" in *kiem-ban-kho.mjs*) exec "${process.execPath}" "$@";; esac # phép kiểm bản rỗng chạy thật
case "$*" in *import-*) v=nap; m=\${NAP:-0};; *) v=thu; m=\${THU:-0};; esac
echo "$v $*" >> "$SO"
if [ $v = thu ] && [ "\${BAN:-0}" = 1 ]; then
  d="$HOME/dev/onehub-invest/collector/snapshots/vn/vn__\${LICH}__2026-12-26T010000001"; mkdir -p "$d"; echo '{"counts":{"items":2,"failed":0}}' > "$d/manifest.json"
  echo '${BAN_LANH}' | gzip > "$d/items-0001.json.gz"
fi
[ -n "\${IN:-}" ] && echo "$IN"
exit "$m"
`;
const ENV_NGUON = {
  s09: "S09_CHANNEL_BASE=x\nS09_EP_INVENTORIES=y\nS09_EP_BODY_MAU=z\nS09_QUY_CAN_DU_AN=<NHA>/du-an.tsv\n",
  s10: "S10_BASE=gia\n", s06: "S06_WEB_BASE=https://goc-vi-du.invalid\n",
};
const TEN_ENV = { s09: "s09.env", s10: "s10.env", s06: "s06-thu-so.env" };
const HOM = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);

// [cảnh, biến, sửa nhà, mã thoát đợi, có nạp]
const xoaEnv = (n, k) => rmSync(path.join(n, ".config/onehub", TEN_ENV[k]));
const CHUNG = [
  ["lành, có bản mới", { BAN: "1" }, null, 0, true],
  ["lành, không bản mới", {}, null, 0, false],
  ["thu hỏng", { THU: "1" }, null, 1, false],
  ["thu hỏng mà có bản mới", { THU: "1", BAN: "1" }, null, 1, false],
  ["thiếu tệp cấu hình", {}, xoaEnv, 1, false],
];
const CANH = {
  s09: [...CHUNG, ["bị chặn 45", { THU: "45" }, null, 45, false], ["thoát 46", { THU: "46" }, null, 46, false],
    ["có dấu dừng ngày", {}, (n) => writeFileSync(path.join(n, ".config/onehub", `s09-dung-ngay-${HOM}`), ""), 0, false],
    ["thiếu biến", {}, (n) => writeFileSync(path.join(n, ".config/onehub/s09.env"), "S09_CHANNEL_BASE=x\n"), 1, false],
    ["thiếu danh sách dự án", {}, (n) => rmSync(path.join(n, "du-an.tsv")), 1, false]],
  s10: [...CHUNG, ["bị chặn 45", { THU: "45" }, null, 45, false], ["gặp captcha 46", { THU: "46" }, null, 46, false],
    ["có dấu dừng ngày", {}, (n) => writeFileSync(path.join(n, ".config/onehub", `s10-dung-ngay-${HOM}`), ""), 0, false],
    ["băm tệp cấu hình lệch", {}, (n) => writeFileSync(path.join(n, ".config/onehub/s10.env"), "S10_BASE=khac\n"), 1, false]],
  s06: [["lành", {}, null, 0, false], ["thu hỏng", { THU: "1" }, null, 1, false], ["bị chặn", { THU: "2" }, null, 2, false], ["bị ngắt", { THU: "130" }, null, 130, false],
    ["thoát 0 mà in dấu captcha", { IN: "S06_DUNG_CAPTCHA=1" }, null, 0, false],
    ["có dấu dừng ngày", {}, (n) => writeFileSync(path.join(n, ".config/onehub", `thu-so-s06-dung-ngay-${HOM}`), ""), 0, false],
    ["thiếu tệp cấu hình", {}, xoaEnv, 1, false], ["tham số lạ", { DOI: "--la" }, null, 64, false]],
};

let stt = 0;
function chay(k, chu, [, env, sua], coThuVien) {
  const nha = path.join(TMP, String(++stt)), goc = path.join(nha, "dev/onehub-invest");
  for (const d of [".config/onehub", "bin", "dev/onehub-invest/scripts/lib", "dev/onehub-invest/pipeline/logs", "dev/onehub-invest/collector/snapshots/vn"]) mkdirSync(path.join(nha, d), { recursive: true });
  const ghi = (t, n, che = 0o644) => { writeFileSync(t, n); chmodSync(t, che); };
  const cauHinh = ENV_NGUON[k].replace("<NHA>", nha), node = path.join(nha, "bin/node");
  ghi(path.join(nha, ".config/onehub", TEN_ENV[k]), cauHinh, 0o600);
  ghi(path.join(nha, "du-an.tsv"), "du_an\n");
  ghi(node, NODE, 0o755);
  symlinkSync(path.join(KHO, "pipeline/kiem-ban-kho.mjs"), path.join(goc, "pipeline/kiem-ban-kho.mjs"));
  if (coThuVien) ghi(path.join(goc, "scripts/lib/job-step.sh"), doc("scripts/lib/job-step.sh"));
  // Hai chỗ ghim của máy thu thay như nhau ở cả hai bản: đường node và băm tệp cấu hình S10.
  const boc = path.join(goc, TEP[k]);
  ghi(boc, chu.replaceAll("/Users/manhphan/.local/bin/node", node).replaceAll("633fc274e1077b92", createHash("sha256").update(cauHinh).digest("hex").slice(0, 16)));
  sua?.(nha, k);
  const so = path.join(nha, "so");
  writeFileSync(so, "");
  const { DOI, ...bien } = env;
  const r = spawnSync("/bin/bash", [boc, ...(DOI ? [DOI] : [])], {
    encoding: "utf8", timeout: 60_000,
    env: { PATH: `${nha}/bin:/usr/bin:/bin`, HOME: nha, SO: so, LICH: LICH[k], TZ: "Asia/Ho_Chi_Minh", ONEHUB_TRINH_DUYET: "cft", ONEHUB_BROWSER_CFT: "/bin/sh", S06_TIN_TRONG_NGAY: "4", ...bien },
  });
  const sach = (s) => s.replaceAll(nha, "<nha>").replace(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d{4}/g, "<gio>").replace(/pid \d+/g, "pid <so>");
  const log = path.join(goc, "pipeline/logs", `${LICH[k]}.log`);
  return {
    ma: r.status, goi: sach(readFileSync(so, "utf8")).trimEnd().split("\n").filter(Boolean), log: existsSync(log) ? sach(readFileSync(log, "utf8")) : "",
    dau: readdirSync(path.join(nha, ".config/onehub")).sort(), ra: sach(r.stdout), loi: sach(r.stderr.split("\n").filter((l) => !l.startsWith("JOB ")).join("\n")),
    ghim: r.stderr.split("\n").filter((l) => l.startsWith("JOB ")),
  };
}
/** Dòng nhật ký chỉ bản mới có: về bước nạp, hay báo vắng thư viện in giờ. */
const DONG_NAP = /bản mới hoàn tất:|bản rỗng|bộ nạp xong|nạp hỏng|không có snapshot hoàn tất mới|thư viện in giờ vắng/;
function lech(k, chuMoi, coThuVien = true) {
  const ra = [];
  for (const c of CANH[k]) {
    const a = chay(k, cu[k], c, coThuVien), b = chay(k, chuMoi, c, coThuVien), sai = [];
    const nap = b.goi.filter((g) => g.startsWith("nap "));
    if (a.ma !== c[3]) sai.push(`cảnh giả sai: bản cũ thoát ${a.ma}, đợi ${c[3]}`);
    if (b.ma !== a.ma) sai.push("mã thoát");
    if (JSON.stringify(b.goi.filter((g) => !g.startsWith("nap "))) !== JSON.stringify(a.goi)) sai.push("lời gọi bộ thu");
    if (nap.length !== (c[4] ? 1 : 0) || (c[4] && !nap[0].endsWith(`vn__${LICH[k]}__2026-12-26T010000001`))) sai.push("lời gọi bộ nạp");
    if (b.log.split("\n").filter((l) => !DONG_NAP.test(l)).join("\n") !== a.log) sai.push("nhật ký");
    if (JSON.stringify(b.dau) !== JSON.stringify(a.dau)) sai.push("dấu dừng ngày");
    if (b.ra !== a.ra || b.loi !== a.loi) sai.push("chữ in ra");
    const buoc = coThuVien && a.goi.length ? ["thu", ...(c[4] ? ["nap"] : [])] : [];
    if (JSON.stringify(b.ghim.filter((l) => l.startsWith("JOB STEP")).map((l) => /bước ([\w-]+) mã/.exec(l)?.[1])) !== JSON.stringify(buoc)) sai.push("dòng JOB STEP");
    if (sai.length) ra.push(`${LICH[k]} · ${c[0]}: ${sai.join(", ")}`);
    if (process.env.CHI_TIET && sai.length) console.log(JSON.stringify({ a, b }, null, 1));
  }
  return ra;
}
try {
  assert.deepEqual(Object.keys(TEP).flatMap((k) => lech(k, moi[k])), [], "ZC37-AC-1 bản mới khác bản cũ");
  assert.deepEqual(Object.keys(TEP).flatMap((k) => lech(k, moi[k], false)), [], "ZC37-AC-1 vắng thư viện in giờ thì bản mới khác bản cũ");
  const PHA = [
    ["s09", 'say "kết thúc lượt · mã $CODE"\nexit "$CODE"', 'say "kết thúc lượt · mã $CODE"\nexit 0', ["thu hỏng: mã thoát", "thu hỏng mà có bản mới: mã thoát", "bị chặn 45: mã thoát", "thoát 46: mã thoát"]],
    ["s09", 'date +%F > "$MARK"', ":", ["bị chặn 45: dấu dừng ngày", "thoát 46: dấu dừng ngày"]],
    ["s10", 'if [ "$CODE" -eq 0 ] && [ -n "$NAP_SCRIPT" ]; then', "if false; then", ["lành, có bản mới: lời gọi bộ nạp, dòng JOB STEP"]],
    ["s06", 'job_step_ghi "thu-so-s06" "thu" "$CODE" "$THU_GIAY"', ":", ["lành", "thu hỏng", "bị chặn", "bị ngắt", "thoát 0 mà in dấu captcha"].map((x) => `${x}: dòng JOB STEP`)],
  ];
  const vang = (n) => `say "thư viện in giờ vắng — chạy bước thu như thường"\n  "$NODE" "$CLI" collect --city vn --source ${n}\n  CODE=$?`;
  for (const k of ["s09", "s10"]) {
    PHA.push([k, 'if [ "$CODE" -eq 0 ] && [ -n "$NAP_SCRIPT" ]; then', 'if [ -n "$NAP_SCRIPT" ]; then', ["thu hỏng mà có bản mới: lời gọi bộ nạp, dòng JOB STEP"]]);
    const chan = { s09: ["bị chặn 45", "thoát 46"], s10: ["bị chặn 45", "gặp captcha 46"] }[k];
    PHA.push([k, vang(LICH[k]), vang(LICH[k]).replace("CODE=$?", "CODE=0"), ["thu hỏng: mã thoát, nhật ký", "thu hỏng mà có bản mới: mã thoát, lời gọi bộ nạp, nhật ký",
      ...chan.map((c) => `${c}: mã thoát, nhật ký, dấu dừng ngày`)], false]);
  }
  for (const [k, tu, thanh, doi, coThuVien = true] of PHA) {
    assert.equal(moi[k].split(tu).length, 2, `bản phá không thấy đúng một chỗ: ${LICH[k]} «${tu.slice(0, 40)}»`);
    assert.deepEqual(lech(k, moi[k].replace(tu, () => thanh), coThuVien), doi.map((d) => `${LICH[k]} · ${d}`), `ZC37-AC-1 chiều đỏ lọt hay lệch khác chỗ: ${LICH[k]}`);
  }
  const so = Object.entries(CANH).map(([k, d]) => `${LICH[k]} ${d.length}`);
  console.log(`ZC37-AC-1 đạt: ${Object.values(CANH).flat().length} cảnh (${so.join(" · ")}), có và vắng thư viện in giờ, bản mới y bản cũ trừ bước nạp; ${PHA.length} bản phá đều bị bắt`);
} catch (e) { console.error(e.message); process.exit(1); }
process.exit(0);
