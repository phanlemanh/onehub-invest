// soat-chu.mjs — phần soát chữ của E10 (BT31): mọi tệp vòng này thêm hoặc đổi không mang địa chỉ nguồn hay kho từ xa, khoá, mật khẩu, email, mã phiên
// hay tên nguồn thật. Tệp mới soát trọn, tệp có sẵn soát dòng vòng này thêm. Chỉ in tệp:dòng, loại và số đếm, không in chữ khớp.
// Dùng: node soat-chu.mjs [<gốc so>]   soát ở HEAD (gốc mặc định: merge-base của origin/main và HEAD), kèm chiều đỏ; pham-vi.sh gọi dạng này.
//       node soat-chu.mjs --tung-commit   soát cây và lời ghi của từng commit chưa có trên origin; chạy trước mỗi lần đẩy.
// Thoát: 0 sạch và mọi chữ cấy bị bắt · 1 còn chữ cấm hoặc chiều đỏ lọt · 2 không đo được.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { findSourceNames, sourceRegistrySeeds } from "../../../scripts/lib/tier-a-source-names.mjs";

const GOC_KHO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const git = (...a) => execFileSync("git", a, { cwd: GOC_KHO, encoding: "utf8", maxBuffer: 1 << 28 });
const HO_SO = "_acceptance/lich-do-va-sao-luu-vao-so";
/** Tệp máy sinh từ mọi hồ sơ của kho: chữ trong đó thuộc hồ sơ khác, có lưới riêng của kho. */
const MAY_SINH = new Set(["PRODUCT-MAP.md", "LO-TRINH.html"]);
const PHAI_CO = ["scripts/do-chi-tieu-thu.sh", "scripts/sao-luu-ssd.sh", `${HO_SO}/probes/cu/do-chi-tieu-thu.sh.txt`, `${HO_SO}/probes/cu/sao-luu-ssd.sh.txt`];
const TEN = sourceRegistrySeeds().filter((s) => /^S0[1-6]$/.test(s.code));
if (TEN.length !== 6) { console.error(`BT31-AC-5 sổ tên rút được ${TEN.length} trên 6 nguồn`); process.exit(2); }

/** Hai loại miễn, khớp đúng nguyên chuỗi (giám sát phán 30/12): mật khẩu mặc định của DB localhost, và lệnh hỏi Keychain qua biến. */
const MIEN = [
  "postgres://oneinvest:oneinvest@localhost:5433/oneinvest",
  "postgres://oneinvest:oneinvest@localhost:5432/oneinvest",
  "docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d postgres -Atc",
  'RESTIC_PASSWORD_COMMAND="security find-generic-password -s $SAO_LUU_KEYCHAIN_MUC -w"',
];
/** Ngoài hai loại ấy: dòng owner của hợp đồng, và tên bảng bản thu dùng chung. */
const boPhep = (d, tep) => {
  if (tep === `${HO_SO}/contract.md` && /^owner: \S+$/.test(d)) return "";
  for (const m of MIEN) d = d.split(m).reduce((a, x) => (/^[\w@.:/-]/.test(x) ? a + m + x : a + x));
  return d.replace(/\bair[b]nb_snapshots\b/g, "");
};
const LUAT = [
  ["dia-chi", /\b(?:https?|ssh|sftp|s3|b2|rest|rclone|postgres(?:ql)?):\/{0,2}[A-Za-z0-9]|[A-Za-z0-9-]+\.(?:com|vn|net|org|io|co)(?![A-Za-z0-9_.-]|\()/],
  ["dia-chi-may", /\b(?:10|172|192)\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/],
  ["email", /[\w.+-]+@[\w-]+\.[A-Za-z]{2,}/],
  ["khoa", /\b\w*(?:TOKEN|SECRET|PASSWORD|COOKIE|API_KEY)\w*\s*[=:]\s*["']?[^$"'\s<]|-{5}BEGIN|\bgh[pousr]_[A-Za-z0-9]{20}|\bsk-[A-Za-z0-9-]{16}/],
  ["ma-phien", /\blocal_[0-9a-f]{8}-/],
];
const soat = (dong, tep) => dong.flatMap(({ so, chu }) => {
  const d = boPhep(chu, tep);
  return [...LUAT.filter(([, re]) => re.test(d)).map(([ten]) => ten), ...new Set(findSourceNames(d, TEN).map((h) => `ten-${h.code}`))].map((loai) => ({ so, loai }));
});

/** Soát mọi tệp vòng này đổi giữa `goc` và `den`; trả số chữ cấm, số tệp, số dòng và danh sách tệp. */
function soatCay(goc, den) {
  const doi = git("diff", "--no-renames", "--name-status", "--diff-filter=AM", goc, den).trim().split("\n").filter(Boolean).map((l) => l.split("\t"));
  let xau = 0, soDong = 0, soTep = 0;
  for (const [kieu, tep] of doi) {
    if (MAY_SINH.has(tep)) continue;
    let dong = git("show", `${den}:${tep}`).split("\n").map((chu, i) => ({ so: i + 1, chu }));
    if (kieu === "M") {
      const them = new Set();
      let n = 0;
      for (const l of git("diff", "-U0", goc, den, "--", tep).split("\n")) {
        const m = /^@@ -\S+ \+(\d+)/.exec(l);
        if (m) n = Number(m[1]);
        else if (n && l.startsWith("+")) them.add(n++);
      }
      dong = dong.filter((d) => them.has(d.so));
    }
    soTep += 1; soDong += dong.length;
    for (const l of soat(dong, tep)) { xau += 1; console.log(`BT31-AC-5 chữ cấm: ${den === "HEAD" ? "" : `${den.slice(0, 9)} `}${tep}:${l.so} ${l.loai}`); }
  }
  return { xau, soTep, soDong, tep: doi.map(([, x]) => x) };
}

if (process.argv[2] === "--tung-commit") {
  const ds = git("rev-list", "--reverse", "HEAD", "--not", "--remotes=origin").trim().split("\n").filter(Boolean);
  let xau = 0;
  for (const c of ds) {
    xau += soatCay(git("merge-base", "origin/main", c).trim(), c).xau;
    // Lời ghi của commit gộp main hay dòng Co-Authored-By mang email máy, không phải của người.
    const loi = git("log", "-1", "--format=%B", c).split("\n").filter((l) => !/^Co-Authored-By: Claude [\w. ]+ <noreply@anthropic\.com>$/.test(l)).map((chu, i) => ({ so: i + 1, chu }));
    for (const l of soat(loi, "")) { xau += 1; console.log(`BT31-AC-5 chữ cấm: ${c.slice(0, 9)} lời ghi:${l.so} ${l.loai}`); }
  }
  console.log(`BT31-AC-5 soát từng commit: ${ds.length} commit chưa đẩy, ${xau} chữ cấm`);
  process.exit(xau ? 1 : 0);
}

const { xau, soTep, soDong, tep: tepDoi } = soatCay(process.argv[2] ?? git("merge-base", "origin/main", "HEAD").trim(), "HEAD");
const vang = PHAI_CO.filter((t) => !tepDoi.includes(t));
if (vang.length) { console.error(`BT31-AC-5 vắng tệp phải soát: ${vang.join(", ")}`); process.exit(2); }

// Chiều đỏ: cấy từng loại vào từng tệp phải soát; mọi loại phải bị bắt đúng tên loại.
// Chữ cấy ghép từ hai mảnh để chính tệp này qua được phép soát của nó.
const CAY = [["dia-chi", "BASE=https:", "//vi-du/x"], ["dia-chi", "MAY=goc.vi-du.", "com"], ["dia-chi", "KHO=sftp:", "nguoi/duong"], ["dia-chi", "KHO=postgres:", "//ai:x@may-khac/oneinvest"],
  ["dia-chi-may", "MAY=10.1.", "2.3"], ["email", "LH=ai@vi-du", ".vn"], ["khoa", "X_TOKEN", '="abc123"'], ["khoa", "RESTIC_PASSWORD", "=abc"], ["khoa", "PGPASSWORD", "=khac"],
  ["ma-phien", "local_01234567", "-89ab-cdef-0123-456789abcdef"], ...TEN.map((s) => [`ten-${s.code}`, "# ", s.realName])].map(([loai, x, y]) => [loai, x + y]);
let lot = 0;
for (const tep of PHAI_CO) {
  const sach = git("show", `HEAD:${tep}`).split("\n");
  for (const [loai, chu] of CAY) {
    const dong = [...sach, chu].map((c, i) => ({ so: i + 1, chu: c }));
    if (!soat(dong, tep).some((l) => l.so === dong.length && l.loai === loai)) { lot += 1; console.log(`BT31-AC-5 chiều đỏ lọt: ${loai} ở ${tep}`); }
  }
}
// Chiều đỏ của chỗ miễn: ngay trên dòng thật, đổi máy chủ khỏi localhost hoặc ghi thẳng giá trị thay cho biến thì phải đỏ.
const BE = [["may-chu", /localhost/g, "may-khac"], ["gia-tri", /\$SAO_LUU_KEYCHAIN_MUC/g, "gia-tri-that"]];
const daBe = new Set();
for (const tep of PHAI_CO) {
  git("show", `HEAD:${tep}`).split("\n").forEach((chu, i) => {
    for (const m of MIEN.filter((x) => chu.includes(x))) for (const [ten, re, thay] of BE) {
      const be = m.replace(re, thay);
      if (be === m) continue;
      daBe.add(m);
      if (!soat([{ so: i + 1, chu: chu.replace(m, () => be) }], tep).length) { lot += 1; console.log(`BT31-AC-5 chiều đỏ lọt: miễn ${ten} ở ${tep}:${i + 1}`); }
    }
  });
}
if (daBe.size !== MIEN.length) { console.error(`BT31-AC-5 chỉ thử được ${daBe.size} trên ${MIEN.length} chuỗi miễn`); process.exit(2); }
console.log(`BT31-AC-5 soát chữ: ${soTep} tệp, ${soDong} dòng, ${xau} chữ cấm; cấy ${CAY.length} chữ vào ${PHAI_CO.length} tệp, bẻ ${daBe.size} chuỗi miễn, lọt ${lot}`);
process.exit(xau || lot ? 1 : 0);
