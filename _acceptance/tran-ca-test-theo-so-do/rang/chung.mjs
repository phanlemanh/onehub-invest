// chung.mjs — phần dùng chung của phép đo hồ sơ tran-ca-test-theo-so-do.
import { execFileSync, spawn } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

export const RANG = import.meta.dirname;
export const GOC = path.resolve(RANG, "../../..");
export const POSTS = "pipeline/scripts/test-posts.test.mjs";
export const KDM = "scripts/kiem-tin-rao-gan-khu-vuc.test.mjs";
export const MOC = JSON.parse(readFileSync(path.join(RANG, "moc.json"), "utf8"));
export const SO_DO = JSON.parse(readFileSync(path.join(RANG, "so-do.json"), "utf8"));
export const docTep = (t) => readFileSync(path.join(GOC, t), "utf8");
export const git = (kho, ...a) => execFileSync("git", ["-C", kho, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 26 });
export const banGoc = (t) => git(GOC, "show", `${MOC.goc}:${t}`);
/** Thay đúng một chỗ; không đúng một chỗ thì dừng, để bản sao hỏng không lặng lẽ bằng bản thật. */
export function thay(s, a, b) {
  if (s.split(a).length !== 2) throw new Error(`thay: «${a.slice(0, 80)}» có ${s.split(a).length - 1} chỗ, phải 1`);
  return s.replace(a, () => b);
}
const DIR = mkdtempSync(path.join(tmpdir(), "ht78-"));
process.on("exit", () => rmSync(DIR, { recursive: true, force: true }));

// docker giả đứng đầu PATH: db/db-thu.sh THẬT chạy trọn (chép, bẫy tín hiệu, xoá) mà không chạm container nào.
const DK = path.join(DIR, "docker");
writeFileSync(DK, `#!/usr/bin/env bash
case "$*" in
  *db-thu-cat-chep*) echo 0 ;;
  inspect*) echo true ;;
  *shobj_description*) echo "d1 $(date +%s)" ;;
  *md5*) echo d1 ;;
  *" df "*) printf 'Avail\\n100G\\n' ;;
esac
exit 0
`);
chmodSync(DK, 0o755);

let so = 0;
/** Chạy một tệp test qua nap.mjs. Trả { ma, ra, dong } với `dong` là các dòng nap/kiem-gia đã ghi. `khiChay(ghi)` được gọi mỗi 150 ms. */
export function chayTep(tep, { nguon = null, url = null, khiChay = null, thoat = false, ...cau } = {}) {
  const n = ++so;
  const p = (d) => path.join(DIR, `${n}.${d}`);
  if (nguon != null) writeFileSync(p("mjs"), nguon);
  writeFileSync(p("ghi"), "");
  writeFileSync(p("json"), JSON.stringify({ chia: 1, than: "khong", ...cau, dich: path.join(GOC, tep), nguon: nguon == null ? null : p("mjs"), ghi: p("ghi") }));
  const env = { ...process.env, RANG_CFG: p("json"), PATH: `${DIR}:${process.env.PATH}`, HAI_MAY_ENV: p("khong"), DB_THU_KHOA: p("khoa"),
    DATABASE_URL: url ?? "" };
  if (!url) delete env.DATABASE_URL;
  const doc = () => readFileSync(p("ghi"), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
  return new Promise((xong) => {
    const c = spawn(process.execPath, ["--import", path.join(RANG, "nap.mjs"), "--test-reporter=spec", ...(thoat ? ["--test-force-exit"] : []), path.join(GOC, tep)],
      { cwd: GOC, env, stdio: ["ignore", "pipe", "pipe"] });
    let ra = "";
    c.stdout.on("data", (d) => { ra += d; }); c.stderr.on("data", (d) => { ra += d; });
    const nhip = khiChay ? setInterval(() => khiChay(doc()), 150) : null;
    c.on("close", (ma) => { clearInterval(nhip); xong({ ma, ra, dong: doc() }); });
  });
}
/** Trần đã khai của từng ca, theo mã ca đứng đầu tên. Hai ca cùng mã (vd AC-4) thì lấy ca có trần. */
export const tranCa = (dong) => Object.fromEntries(dong.filter((o) => o.k === "ca" && o.tran != null).map((o) => [o.ten.split(" ")[0], o.tran]));
/** Khối chú thích đứng liền trên dòng đầu tiên khớp `re`, nối thành một chuỗi. */
export function chuThichTren(nguon, re) {
  const l = nguon.split("\n");
  let i = l.findIndex((x) => re.test(x));
  const ra = [];
  while (i > 0 && /^\/\//.test(l[--i])) ra.unshift(l[i].replace(/^\/\/ ?/, ""));
  return ra.join(" ");
}
/** Lỗi của luật «số thật nhân 1,25, số bị cắt nhân 1,5» và của dòng nguồn cạnh trần. */
export function loiNguon(tep, chuThich, tran) {
  const loi = [];
  for (const d of SO_DO.ca.filter((x) => x.tep === tep)) {
    const co = tran(d);
    if (!(co >= d.giay * 1000 * (d.cat ? SO_DO.luat.cat : SO_DO.luat.that))) loi.push(`${d.ca}: trần ${co} ms dưới luật của số đo ${d.giay} giây${d.cat ? " (bị cắt)" : ""}`);
    if (co !== d.tran_moi * 1000) loi.push(`${d.ca}: trần ${co} ms khác so-do.json (${d.tran_moi} giây)`);
    const giay = String(d.giay).replace(/\B(?=(\d{3})+$)/g, "[.]?");
    if (!new RegExp(`${giay} s[^;(]*\\([^)]*${d.may}, ${d.ngay}\\)`).test(chuThich)) loi.push(`${d.ca}: thiếu nguồn số đo cạnh trần (${d.giay} s, ${d.may}, ${d.ngay})`);
  }
  return loi;
}
export function ket(e, loi, xanh) {
  for (const l of loi) console.log(`${e} ĐỎ: ${l}`);
  if (!loi.length) console.log(`${e} xanh — ${xanh}`);
  process.exitCode = loi.length ? 1 : 0;
}
