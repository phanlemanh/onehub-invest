#!/usr/bin/env node
// E3 (AC-3): ca mật khẩu lộ (E7 AC-7 của pipeline/sync-cloud-swap-pg.test.mjs, dòng lỗi ClientNhac) giữ sức kiểm sau khi địa chỉ
// giả được ghép lúc chạy.
//  1. Địa chỉ ghép lúc chạy bằng địa chỉ cũ (đọc từ git show 798a7c734) từng ký tự — so giá trị, không in.
//  2. Ca xanh trên cây này: đúng một ca E7 chạy thật, 0 đỏ, 0 bỏ qua.
//  3. Worktree git tạm ở HEAD, gỡ bộ ẩn mật khẩu của sync-cloud.mjs: chính ca ấy đỏ ở phép kiểm dấu ***.
//  4. Bỏ thêm riêng phép kiểm ấy trong bản thử: đỏ với «mật khẩu lộ ra đầu ra».
// Chỉ chạy dưới cụm dùng một lần:
//   bash db/db-thu.sh oneinvest_suite_ht50 --chay-trong node _acceptance/chuoi-ket-noi-gia-khong-bi-git-secrets-bat/probes/mat-khau-lo.mjs
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const GOC = "798a7c734";
const TEP_TEST = "pipeline/sync-cloud-swap-pg.test.mjs";
const TEN_CA = "E7 AC-7 mật khẩu và chuỗi kết nối không lộ ở stdout, stderr, trạng thái heartbeat, kho git; chiều đỏ bỏ bộ ẩn → lộ";
const BO_AN = 'return matKhau ? t.split(matKhau).join("***") : t;';
const KIEM_SAO = "  assert.match(rd.log, /WARN swap qua mgmt: .*\\*\\*\\*/);\n";
const DAU_SAO = "/WARN swap qua mgmt: .*\\*\\*\\*/";
const DAU_LO = "mật khẩu lộ ra đầu ra";

function loi(msg) {
  console.log(`E3 FAIL — ${msg}`);
  process.exit(1);
}

/** Biểu thức chuỗi trong `throw new Error(...)` của dòng ClientNhac, tính với một mật khẩu mẫu. */
function giaTriLoiNhac(nguon, nhan) {
  const dong = nguon.split("\n").find((l) => l.includes("class ClientNhac"));
  if (!dong) loi(`${nhan}: không thấy dòng ClientNhac`);
  const bt = dong.match(/throw new Error\((`.*`)\);/)?.[1];
  if (!bt) loi(`${nhan}: không tách được chuỗi lỗi của ClientNhac`);
  return new Function(`return ${bt};`).call({ o: { password: "mk-mau-ht50" } });
}

/**
 * Chạy ca E7, chạy lại tối đa 3 lần (cách 5 giây) khi ca đỏ ở hook before() vì CREATE DATABASE … TEMPLATE gặp mã 55006
 * («source database … is being accessed by other users»): hook chỉ gọi pg_terminate_backend rồi CREATE ngay, không chờ phiên
 * thoát hẳn, nên đôi khi đỏ trước khi tới phép kiểm cần đo. Mỗi lần chạy lại in một dòng; lỗi khác không chạy lại.
 */
function chayCa(cay, nhan) {
  for (let lan = 1; ; lan++) {
    const r = chayCaMotLan(cay);
    const dua = r.doCa && /code: '55006'|55006/.test(r.ra) && /hookFailed/.test(r.ra);
    if (!dua || lan >= 4) return r;
    console.log(`   ${nhan}: ca đỏ ở hook before() vì 55006 (DB nguồn còn phiên) — chạy lại lần ${lan + 1}/4 sau 5 giây`);
    spawnSync("sleep", ["5"]);
  }
}

/** Chạy riêng ca E7 trong `cay`; trả trạng thái ca, số đỏ, số bỏ qua, và toàn văn TAP (không in ra). */
function chayCaMotLan(cay) {
  const ten = TEN_CA.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const r = spawnSync(process.execPath, ["--test", "--test-reporter=tap", `--test-name-pattern=^${ten}$`, TEP_TEST],
    { cwd: cay, env: process.env, encoding: "utf8", maxBuffer: 1 << 28, timeout: 30 * 60_000 });
  const ra = `${r.stdout ?? ""}\n${r.stderr ?? ""}`;
  const so = (k) => Number(ra.match(new RegExp(`^# ${k} (\\d+)`, "m"))?.[1] ?? NaN);
  const xanh = new RegExp(`^ok \\d+ - ${ten}$`, "m").test(ra);
  const doCa = new RegExp(`^not ok \\d+ - ${ten}$`, "m").test(ra);
  return { xanh, doCa, qua: so("pass"), hong: so("fail"), boQua: so("skipped"), ra };
}

function main() {
  const url = process.env.DATABASE_URL ?? "";
  if (!process.env.DB_THU_CONTAINER || !/\/oneinvest_suite_[a-z0-9_]+$/.test(url)) {
    loi("chỉ chạy dưới bash db/db-thu.sh oneinvest_suite_ht50 --chay-trong (cụm dùng một lần)");
  }

  // 1. Địa chỉ ghép lúc chạy bằng địa chỉ cũ.
  const cu = giaTriLoiNhac(execFileSync("git", ["-C", ROOT, "show", `${GOC}:${TEP_TEST}`], { encoding: "utf8" }), GOC);
  const moi = giaTriLoiNhac(readFileSync(path.join(ROOT, TEP_TEST), "utf8"), "cây này");
  if (cu !== moi) loi(`chuỗi lỗi ClientNhac khác chuỗi ở ${GOC} (độ dài ${moi.length} và ${cu.length})`);
  console.log(`1. chuỗi lỗi ClientNhac ghép lúc chạy bằng chuỗi ở ${GOC} từng ký tự (độ dài ${moi.length})`);

  // 2. Ca xanh trên cây này.
  const goc = chayCa(ROOT, "bước 2");
  if (!goc.xanh || goc.hong !== 0 || goc.boQua !== 0 || goc.qua !== 1) loi(`ca E7 phải xanh, chạy thật: qua ${goc.qua}, đỏ ${goc.hong}, bỏ qua ${goc.boQua}`);
  console.log("2. ca E7 AC-7 xanh: 1 ca chạy thật, 0 đỏ, 0 bỏ qua");

  // 3, 4. Worktree git tạm ở HEAD.
  const d = mkdtempSync(path.join(tmpdir(), "ckng-e3-"));
  const wt = path.join(d, "cay");
  execFileSync("git", ["-C", ROOT, "worktree", "add", "--detach", "--quiet", wt, "HEAD"]);
  try {
    for (const m of ["app", "pipeline"]) {
      const nm = path.join(ROOT, m, "node_modules");
      if (!existsSync(nm)) loi(`${m}/node_modules vắng ở cây chạy`);
      symlinkSync(realpathSync(nm), path.join(wt, m, "node_modules"));
    }
    const sc = path.join(wt, "pipeline/sync-cloud.mjs");
    const ndSc = readFileSync(sc, "utf8");
    if (ndSc.split(BO_AN).length !== 2) loi("không thấy đúng một bộ ẩn mật khẩu trong sync-cloud.mjs");
    writeFileSync(sc, ndSc.replace(BO_AN, "return t;"));
    const a = chayCa(wt, "bước 3");
    const doSao = a.doCa && a.ra.includes(DAU_SAO);
    console.log(`3. gỡ bộ ẩn: ca E7 ${a.doCa ? "đỏ" : "KHÔNG đỏ"}${doSao ? " ở phép kiểm dấu ***" : " — không phải ở phép kiểm dấu ***"}`);
    if (!doSao) {
      // In đuôi đầu ra của ca để thấy chỗ đỏ thật; thay mật khẩu mẫu bằng *** trước khi in.
      const mk = process.env.PGPASSWORD || (url.match(/:\/\/[^:/@]+:([^@]+)@/)?.[1] ?? "");
      const duoi = a.ra.split("\n").slice(-60).join("\n");
      console.log((mk ? duoi.split(mk).join("***") : duoi).replace(/(:\/\/[^:/@\s]+:)[^@\s]+@/g, "$1***@"));
      loi("gỡ bộ ẩn phải làm ca đỏ ở phép kiểm dấu ***");
    }

    const tt = path.join(wt, TEP_TEST);
    const ndTt = readFileSync(tt, "utf8");
    if (ndTt.split(KIEM_SAO).length !== 2) loi("không thấy đúng một phép kiểm dấu *** trong tệp test");
    writeFileSync(tt, ndTt.replace(KIEM_SAO, ""));
    const b = chayCa(wt, "bước 4");
    const doLo = b.doCa && b.ra.includes(DAU_LO) && !b.ra.includes(DAU_SAO);
    console.log(`4. bỏ thêm phép kiểm dấu ***: ca E7 ${b.doCa ? "đỏ" : "KHÔNG đỏ"}${doLo ? " với «mật khẩu lộ ra đầu ra»" : " — không phải với «mật khẩu lộ ra đầu ra»"}`);
    if (!doLo) loi("bỏ phép kiểm dấu *** thì ca phải đỏ với «mật khẩu lộ ra đầu ra»");
  } finally {
    spawnSync("git", ["-C", ROOT, "worktree", "remove", "--force", wt]);
    rmSync(d, { recursive: true, force: true });
  }
  console.log("E3 OK");
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); } catch (e) { loi(e?.stack ?? String(e)); }
}
