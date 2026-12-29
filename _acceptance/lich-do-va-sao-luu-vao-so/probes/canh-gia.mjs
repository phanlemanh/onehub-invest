// canh-gia.mjs — BT31: nhà giả và lệnh giả cho hai tệp bọc, dùng chung bởi truoc-sau.mjs (E1) và vao-so.mjs (E5).
// Mọi lệnh ngoài (node con, docker, git, restic, security, osascript, sleep, date, mount, sysctl, nice, taskpolicy, df) là bản giả ghi lại lời gọi;
// ổ sao lưu là thư mục trong nhà giả. Không chạm ổ SSD, Keychain, kênh tin, mạng hay DB.
import { spawn } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

export const HO = import.meta.dirname, KHO = path.resolve(HO, "../../..");
export const doc = (t) => readFileSync(path.join(KHO, t), "utf8");
const TMP = mkdtempSync(path.join(realpathSync(os.tmpdir()), "bt31-"));
process.on("exit", () => rmSync(TMP, { recursive: true, force: true }));

/** Tệp bọc của từng lịch và đối số lịch launchd truyền. */
export const LICH = {
  "do-chi-tieu-thu": { tep: "do-chi-tieu-thu.sh", doi: ["--dang"] }, "sao-luu-ssd": { tep: "sao-luu-ssd.sh", doi: ["chay"] },
  "sao-luu-ssd-kiem": { tep: "sao-luu-ssd.sh", doi: ["kiem"] }, "sao-luu-ssd-kiem-db": { tep: "sao-luu-ssd.sh", doi: ["kiem-db", "--dau-thang"] },
  "goi-tay": { tep: "sao-luu-ssd.sh" },
};
/** Bảng cảnh viết sẵn: [lịch, cảnh, gọi từ, mã cũ, mã mới, dãy bước:mã, trạng thái sổ]. */
export const BANG = readFileSync(path.join(HO, "canh.tsv"), "utf8").trim().split("\n").filter((d) => !d.startsWith("#")).map((d) => {
  const [lich, canh, tu, maCu, maMoi, buoc, so] = d.split("\t");
  return { lich, canh, tu, maCu: Number(maCu), maMoi: Number(maMoi), buoc: buoc === "-" ? [] : buoc.split(" "), so, khoa: `${lich} · ${canh}` };
});

const KHOA_S4 = "dev/onehub-invest/.acceptance-runs/dieu-phoi-hien-tai/khoa/s4/chu.json", PHAM_VI = "onehub-backups/bin/pham-vi-tu-lieu.txt";
const khoa = (n) => writeFileSync(path.join(n, KHOA_S4), "{}\n");
const xoa = (t) => (n) => rmSync(path.join(n, t), { recursive: true, force: true });
/** Cảnh → biến cho lệnh giả, sửa nhà, đối số khác. Cảnh vắng ở đây là chạy lành. */
const CANH = {
  "do-chi-tieu-thu": {
    "lành có đăng": {}, "lành không đăng": { doi: [] }, "có nguồn quá hạn": { env: { TUOI: "qua-han" } }, "có ô trễ đỏ": { env: { TRE: "do" } },
    "không nối được DB": { env: { TUOI: "chet", TRE: "2", DEM: "2" } }, "câu đếm lỗi": { env: { DEM: "loi-cau" } }, "phép đo trễ lỗi": { env: { TRE: "2" } },
    "thước trễ chết lúc nạp": { env: { TRE: "chet" } }, "bước đăng hỏng": { env: { DANG: "1" } },
  },
  "sao-luu-ssd": {
    "lành": {}, "khung giờ ưu tiên": { env: { GIO: "1415" } }, "khoá giữ suốt": { sua: khoa }, "khoá nhả giữa chừng": { sua: khoa, env: { NHA_SAU: "2" } },
    "không thấy đợt": { sua: xoa("dev/onehub-invest/.acceptance-runs/dieu-phoi-hien-tai") }, "chạy ép": { doi: ["chay", "--ep"], sua: khoa, env: { GIO: "0500" } },
    "ổ vắng": { sua: xoa("o") }, "gói mã lỗi": { env: { GOI_MA: "1" } }, "bản phụ lỗi": { env: { HONG_NHAN: "onehub-phu" } },
    "tư liệu lỗi": { env: { HONG_NHAN: "onehub-tu-lieu" } }, "danh sách tư liệu rỗng": { sua: (n) => writeFileSync(path.join(n, PHAM_VI), "# trống\n\n") },
    "bản chính lỗi": { env: { CHINH: "1" } }, "bản chính và bản phụ cùng lỗi": { env: { CHINH: "1", HONG_NHAN: "onehub-phu" } },
  },
  "sao-luu-ssd-kiem": { "lành": {}, "ổ vắng": { sua: xoa("o") }, "kiểm lỗi": { env: { KIEM: "1" } } },
  "sao-luu-ssd-kiem-db": {
    "lành": {}, "không phải Chủ nhật đầu tháng": { env: { NGAY: "13" } }, "khoá giữ suốt": { sua: khoa }, "ổ vắng": { sua: xoa("o") },
    "tải cao": { env: { TAI: "14.20" } }, "khôi phục lỗi": { env: { KIEM_DB: "1" } },
  },
  "goi-tay": { "xem trạng thái": { doi: ["trang-thai"] }, "lập kho khi đã có kho": { doi: ["init"] }, "lệnh lạ": { doi: ["la"] } },
};
const khai = Object.entries(CANH).flatMap(([l, d]) => Object.keys(d).map((c) => `${l} · ${c}`)).sort();
if (JSON.stringify(khai) !== JSON.stringify(BANG.map((b) => b.khoa).sort())) throw new Error("cảnh giả không khớp probes/canh.tsv");

// ---- lệnh giả. Mỗi lệnh ghi một dòng vào $SO rồi làm phần tối thiểu mà tệp bọc cần; date và node -e không ghi (đọc giờ, và bộ đọc JSON chạy thật).
const JSON_TUOI = JSON.stringify([
  { code: "S03", city: "vn", ageHours: 4.2, sloHours: 72 }, { code: "S06", city: "vn", ageHours: 5, sloHours: 30 }, { code: "S09", city: "vn", ageHours: 300, sloHours: 192 }]);
const LENH = {
  node: `[ "$1" = "-e" ] && exec "${process.execPath}" "$@"
ghi node "$@"
case "$*" in
  *check-freshness.mjs*)
    case "\${TUOI:-}" in
      chet) echo "không nối được DB" >&2; exit 1 ;;
      qua-han) echo '${JSON_TUOI.replace('"ageHours":5,', '"ageHours":90,')}'; echo "Nhịp sống S03: đứt — 400 phút không có bản thu mới" >&2; exit 1 ;;
      *) echo '${JSON_TUOI}'; echo "Nhịp sống S03: sống — bản thu mới nhất 12 phút trước" >&2 ;;
    esac ;;
  *thuoc-dang-den-invest.mjs*)
    case "\${TRE:-}" in
      2) echo "không đo được" >&2; exit 2 ;;
      chet) echo "SyntaxError: hỏng lúc nạp" >&2; exit 1 ;;
      do) printf 'Thước\\nS03  2026-12-28  90  40  95  5  0  0  1  đỏ\\nS03  2026-12-29  9  4  9  5  0  0  1  dở ngày\\n'; exit 1 ;;
      *) printf 'Thước\\nS03  2026-12-28  90  9  30  5  0  0  1  xanh\\nS06  2026-12-28  80  9  30  5  0  0  1  xanh\\nS03  2026-12-29  9  4  9  5  0  0  1  dở ngày\\n' ;;
    esac ;;
  *xu-ly.mjs*--dang) cat "$2" > "$HOME/ban-doc"; echo "đăng"; [ "\${DANG:-0}" = 0 ] || { echo "hỏng khi đăng" >&2; exit "$DANG"; } ;;
  *xu-ly.mjs*) echo "tóm tắt" ;;
  *sao-luu-ngoai-may.mjs\\ chay) echo "lượt chính"; exit "\${CHINH:-0}" ;;
  *sao-luu-ngoai-may.mjs\\ kiem) echo "khôi phục thử"; exit "\${KIEM:-0}" ;;
  *sao-luu-ngoai-may.mjs\\ trang-thai) echo "sao-luu-ngoai-may: Sao lưu ngoài máy: ok" ;;
  *kiem-db-container.mjs) echo "so số dòng"; exit "\${KIEM_DB:-0}" ;;
  *) exit 99 ;;
esac`,
  docker: `ghi docker "$@"
case "$*" in
  *" -f -"*) cat >> "$SO"
    case "\${DEM:-}" in 2) echo "không nối được DB" >&2; exit 2 ;; loi-cau) echo "ERROR:  câu đếm lỗi" >&2; case "$*" in *ON_ERROR_STOP=1*) exit 3 ;; esac ;; *) echo "S06|tin mới|9" ;; esac ;;
  *stg_s09_danh_ba*) [ "\${DEM:-}" = 2 ] && { echo "không nối được DB" >&2; exit 2; }; echo 40 ;;
  *) echo "oneinvest_thu" ;;
esac`,
  git: `ghi git "$@"
case "$*" in
  *"bundle create"*) [ "\${GOI_MA:-0}" = 0 ] || exit "$GOI_MA"; echo goi > "$5" ;;
  *"worktree list"*) printf 'worktree %s\\nHEAD a\\n\\nworktree %s\\nHEAD b\\n' "$HOME/dev/onehub-invest" "$HOME/dev/khac" ;;
  *khac*diff*) echo "đang sửa" ;;
esac`,
  restic: `ghi "restic[$RESTIC_REPOSITORY|$RESTIC_PASSWORD_COMMAND|$GOMAXPROCS|$RESTIC_READ_CONCURRENCY]" "$@"
[ "$1" = backup ] && for a in "$@"; do case "$a" in */phu-*) (cd "$a" && find . -type f | LC_ALL=C sort) >> "$SO" ;; esac; done
echo "restic $1"
case "$1 $*" in "backup "*"--tag \${HONG_NHAN:-khong} "*) exit 3 ;; esac`,
  security: `ghi security "$@"; echo x`, osascript: `ghi osascript "$@"`, mount: `ghi mount "$@"; [ -d "$HOME/o" ] && echo "/dev/gia on $HOME/o (apfs, local)"`,
  sysctl: `ghi sysctl "$@"; echo "{ \${TAI:-3.10} 3.00 3.00 }"`, df: `ghi df "$@"; printf 'Filesystem Size Used\\n/dev/gia 1Ti 100Gi\\n'`,
  nice: `ghi nice "$@"; shift 2; exec "$@"`, taskpolicy: `ghi taskpolicy "$@"; shift; exec "$@"`,
  sleep: `ghi sleep "$@"; [ "$(grep -c '^sleep ' "$SO")" = "\${NHA_SAU:-0}" ] && rm -f "$HOME/${KHOA_S4}"`,
  date: `case "$*" in *+%s) echo 1000 ;; *+%H%M) echo "\${GIO:-1030}" ;; *+%H:%M) echo 07:00 ;; *+%d) echo "\${NGAY:-06}" ;; *+%F) echo 2026-12-29 ;; -u*) echo 2026-12-29T00:00:00Z ;; *) exit 99 ;; esac`,
};
const GHI = `ghi() { printf '%s' "$1" >> "$SO"; shift; for a in "$@"; do printf ' %s' "$a" >> "$SO"; done; echo >> "$SO"; }`;

const NHAN_SACH = [/phu-[A-Za-z0-9]{4}/g, "phu-<tam>"];
function tepDeLai(goc, d = "") {
  return readdirSync(path.join(goc, d)).sort().flatMap((t) => {
    const p = path.join(d, t);
    if (["bin-gia", "so", "dev/onehub-invest/scripts"].includes(p)) return [];
    return statSync(path.join(goc, p)).isDirectory() ? [p, ...tepDeLai(goc, p)] : [p];
  });
}

let stt = 0;
/** Chạy `chu` (nội dung tệp bọc) ở cảnh `b` của BANG. `gop`: nhập stderr vào stdout. */
export async function chay(b, chu, { coThuVien = true, gop = false } = {}) {
  const { env = {}, sua, doi = LICH[b.lich].doi } = CANH[b.lich][b.canh], nha = path.join(TMP, String(++stt)), kho = "dev/onehub-invest";
  for (const d of ["bin-gia", `${kho}/scripts/lib`, `${kho}/research-local/ops`, `${kho}/.acceptance-runs/dieu-phoi-hien-tai/khoa/s4`, "dev/khac", "dev/onehub-coord", "onehub-backups/bin",
    ".oneinvest/sao-luu-ssd/tam", "o/restic-onehub", "tl/a", "tl/phien-token", "Library/Application Support/Claude/side-session-notes/local_PHIEN-GIAM-SAT"]) mkdirSync(path.join(nha, d), { recursive: true });
  const ghi = (t, n, che = 0o644) => { writeFileSync(path.join(nha, t), n); chmodSync(path.join(nha, t), che); };
  for (const [ten, than] of Object.entries(LENH)) ghi(`bin-gia/${ten}`, `#!/bin/bash\n${GHI}\n${than}\n`, 0o755);
  ghi("o/restic-onehub/config", "x"); ghi(PHAM_VI, "# tư liệu\n~/tl/a\n~/tl/vang   # không có\n\n~/tl/phien-token\n");
  ghi(".oneinvest/sao-luu-ssd.env", `RESTIC_REPOSITORY=${nha}/o/restic-onehub\nGHI_CHU_GS=local_PHIEN-GIAM-SAT-CU local_PHIEN-GIAM-SAT\n`); ghi(".oneinvest/sao-luu-ssd/trang-thai.json", '{"ban_tot":"2026-12-28"}\n');
  ghi(`${kho}/research-local/ops/do-chi-tieu-thu.sql`, "select 1;\n"); ghi("so", "");
  if (coThuVien) ghi(`${kho}/scripts/lib/job-step.sh`, doc("scripts/lib/job-step.sh"));
  sua?.(nha);
  // Hai chỗ thay như nhau ở cả hai bản: gốc ổ sao lưu, và thư mục lệnh đứng đầu PATH mà tệp bọc tự đặt.
  const boc = path.join(nha, "boc.sh"), thay = chu.replace(/^V=\/Volumes\/\w+$/m, `V=${nha}/o`).replace('export PATH="$HOME/.local/bin:', 'export PATH="$HOME/bin-gia:');
  writeFileSync(boc, thay);
  const r = await new Promise((xong) => {
    const con = spawn("/bin/bash", gop ? ["-c", 'exec /bin/bash "$0" "$@" 2>&1', boc, ...doi] : [boc, ...doi], {
      cwd: nha, env: { PATH: `${nha}/bin-gia:/usr/bin:/bin`, HOME: nha, SO: path.join(nha, "so"), TMPDIR: TMP, LANG: "en_US.UTF-8", ...env }, stdio: ["ignore", "pipe", "pipe"], timeout: 60_000,
    });
    let ra = "", loi = "";
    con.stdout.on("data", (x) => { ra += x; }); con.stderr.on("data", (x) => { loi += x; });
    con.on("close", (ma) => xong({ ma, ra, loi }));
  });
  rmSync(boc);
  const sach = (s) => s.replaceAll(nha, "<nha>").replaceAll("boc.sh", "<boc>").replace(...NHAN_SACH);
  const tep = Object.fromEntries(tepDeLai(nha).map((t) => [t.replace(...NHAN_SACH), statSync(path.join(nha, t)).isDirectory() ? null : sach(readFileSync(path.join(nha, t), "utf8")).replace(/"lan_chay": "[^"]+"/, '"lan_chay": "<gio>"')]));
  const goi = sach(readFileSync(path.join(nha, "so"), "utf8")).split("\n").filter(Boolean);
  if (existsSync(nha)) rmSync(nha, { recursive: true, force: true });
  return { ...r, ra: sach(r.ra), loi: sach(r.loi), tep, goi };
}

/** Dòng giờ trong một luồng, dạng «bước:mã». */
export const buocCua = (chu) => [...chu.matchAll(/^JOB STEP \[([\w-]+)\] bước ([\w-]+) mã (\d+) /gm)].map((m) => ({ job: m[1], chu: `${m[2]}:${m[3]}` }));
/** Chạy tối đa bốn việc cùng lúc, giữ thứ tự kết quả. */
export async function theoLo(ds, viec, n = 4) {
  const ra = Array(ds.length); let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < ds.length) { const k = i++; ra[k] = await viec(ds[k]); } }));
  return ra;
}
