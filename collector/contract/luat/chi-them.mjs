#!/usr/bin/env node
// chi-them.mjs — lệnh luật «CHỈ THÊM» cho bảng khuôn (BT4 lần 1, claudedp-2512-8):
// so bảng khuôn hiện hành với bảng ở gốc, mọi thay đổi TRỪ THÊM khoá mới đều trái luật.
//   node collector/contract/luat/chi-them.mjs --goc <ref>
//   node collector/contract/luat/chi-them.mjs --goc-ci
// Thoát: 0 xanh (chỉ thêm, hoặc không đổi) · 1 có thay đổi trái luật · 2 không so được
// (không đọc được gốc, hay 0 cặp khuôn).
// Đọc bảng ở <ref> bằng `git show <ref>:collector/contract/hop-dong.mjs` rồi import.
// In: «gốc <sha> · <n> cặp khuôn · <m> tệp mẫu»; gốc chưa có mẫu thì in «0 cặp mẫu ở gốc».
// So cả `collector/contract/mau/**/v*.json` và `pipeline/lib/hop-dong-thu/vang/*.json`.
// Dòng đỏ nêu khoá phẳng: `<nguồn>@<phiên bản>/<loại>/<nhóm>.<trường>: <cũ> → <mới>`.
import { readFileSync, writeFileSync, mkdtempSync, rmSync, existsSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

const GIA_BANG = "collector/contract/hop-dong.mjs";
const MAU_NHOM = ["collector/contract/mau/**/v*.json", "pipeline/lib/hop-dong-thu/vang/*.json"];

const gai = (m) => { console.error(m); };

/** Chạy git, trả chuỗi; lỗi thì null. */
const git = (args) => {
  try { return execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }); }
  catch { return null; }
};

/** Chọn gốc theo --goc-ci (GitHub Actions) hay tham số --goc. */
function chonGoc(argv) {
  const chiMuc = argv.includes("--goc-ci");
  const i = argv.indexOf("--goc");
  const gocRo = i >= 0 ? argv[i + 1] : null;
  const suKien = process.env.GITHUB_EVENT_PATH ? (() => {
    try { return JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8")); } catch { return {}; }
  })() : {};
  const nhanh = process.env.GITHUB_REF_NAME ?? "";
  if (chiMuc) {
    if (process.env.GITHUB_BASE_REF) return { ref: `origin/${process.env.GITHUB_BASE_REF}`, ten: `origin/${process.env.GITHUB_BASE_REF}` };
    if (nhanh === process.env.GITHUB_DEFAULT_BRANCH || suKien.ref === `refs/heads/${process.env.GITHUB_DEFAULT_BRANCH}`)
      return { ref: suKien.before ?? "origin/main", ten: "before (push main)" };
    if (nhanh.startsWith("ci-probe/")) return { ref: "origin/main", ten: "origin/main" };
    return { ref: "origin/main", ten: "origin/main" };
  }
  if (!gocRo) return null;
  return { ref: gocRo, ten: gocRo };
}

/** Nhập bảng từ chữ nguồn (ghi tệp tạm rồi import — ESM không import từ chuỗi). */
async function nhapBang(nguon, nhan) {
  const tmp = mkdtempSync(join(tmpdir(), "chi-them-"));
  const tep = join(tmp, "hop-dong.mjs");
  writeFileSync(tep, nguon);
  try {
    const mod = await import(pathToFileURL(tep).href);
    if (!mod.KIEU_TRUONG) throw new Error("không có KIEU_TRUONG");
    return { bang: mod.KIEU_TRUONG, tmp };
  } catch (e) {
    gai(`không nhập được bảng ${nhan}: ${String(e?.message ?? e).slice(0, 200)}`);
    rmSync(tmp, { recursive: true, force: true });
    return null;
  }
}

/** Trải bảng thành khoá phẳng `nguon/loai/nhóm.trường` → kiểu. Khoá @version ở
 *  cấp kind (vd "quy-can@17") giữ nguyên dạng riêng (chỉ-thêm giữa hai bảng). */
function phang(bang) {
  const kq = new Map();
  for (const [nguon, cacLoai] of Object.entries(bang ?? {})) {
    for (const [loai, nhom] of Object.entries(cacLoai ?? {})) {
      for (const [nhomTen, kieuDs] of Object.entries(nhom ?? {})) {
        if (nhomTen === "null-qua-loi") { // khối điều kiện đặc biệt: giữ nguyên cả khối
          kq.set(`${nguon}/${loai}/${nhomTen}`, JSON.stringify(kieuDs));
          continue;
        }
        for (const [kieu, cacTruong] of Object.entries(kieuDs ?? {})) {
          for (const truong of cacTruong ?? []) kq.set(`${nguon}/${loai}/${nhomTen}.${truong}`, kieu);
        }
      }
    }
  }
  return kq;
}

/** Đếm tệp mẫu: trên cây hiện hành bằng readdir đệ quy; ở gốc bằng git ls-tree.
 *  Khuôn đếm: mau/<khoá>/v<n>.json và pipeline/lib/hop-dong-thu/vang/<bộ>.json. */
function demMau(gocRef) {
  const khop = (ten) => /^v\d+\.json$/.test(ten);
  const demCay = (thu) => {
    let n = 0;
    if (!existsSync(thu)) return 0;
    for (const t of readdirSync(thu, { withFileTypes: true })) {
      if (t.isDirectory()) n += demCay(join(thu, t.name));
      else if (khop(t.name)) n++;
    }
    return n;
  };
  const demGoc = (thu) => {
    const out = git(["ls-tree", "-r", "--name-only", gocRef, "--", thu]);
    if (out === null) return 0;
    return out.split("\n").filter(Boolean).filter((d) => khop(d.split("/").pop() ?? "")).length;
  };
  const mau1 = join("collector", "contract", "mau");
  const mau2 = join("pipeline", "lib", "hop-dong-thu", "vang");
  return { cay: demCay(mau1) + demCay(mau2), goc: demGoc(mau1) + demGoc(mau2) };
}

async function main() {
  const argv = process.argv.slice(2);
  const goc = chonGoc(argv);
  if (!goc) { gai("dùng: chi-them.mjs --goc <ref>  |  --goc-ci"); process.exit(2); }

  const sha = git(["rev-parse", "--verify", `${goc.ref}^{commit}`]);
  if (sha === null) { gai(`không đọc được gốc ${goc.ten}`); process.exit(2); }
  const nguonGoc = git(["show", `${goc.ref}:${GIA_BANG}`]);
  if (nguonGoc === null) { gai(`không đọc được bảng ở gốc ${goc.ten}:${GIA_BANG}`); process.exit(2); }

  const bangGoc = await nhapBang(nguonGoc, goc.ten);
  if (!bangGoc) process.exit(2);
  const bangMoi = await nhapBang(readFileSync(GIA_BANG, "utf8"), "hiện hành");
  if (!bangMoi) process.exit(2);

  const mau = demMau(goc.ref);
  console.log(`gốc ${sha.trim()} · ${mau.goc} cặp khuôn · ${mau.cay} tệp mẫu`);
  if (mau.goc === 0) console.log("0 cặp mẫu ở gốc");

  const cu = phang(bangGoc.bang);
  const moi = phang(bangMoi.bang);
  const doi = [];
  for (const [khoa, kieuCu] of [...cu].sort()) {
    if (!moi.has(khoa)) doi.push(`${khoa}: ${kieuCu} → (xoá)`);
    else if (moi.get(khoa) !== kieuCu) doi.push(`${khoa}: ${kieuCu} → ${moi.get(khoa)}`);
  }
  const them = [...moi].filter(([khoa]) => !cu.has(khoa)).map(([khoa]) => khoa);

  if (doi.length) {
    gai(`TRÁI LUẬT CHỈ-THÊM — ${doi.length} khoá đổi/xoá:`);
    for (const d of doi) gai(`  ${d}`);
    gai(`(thêm mới được phép: ${them.length} khoá)`);
    process.exit(1);
  }
  console.log(`CHỈ THÊM — 0 khoá đổi/xoá · ${them.length} khoá mới`);
  for (const k of them.slice(0, 20)) console.log(`  + ${k}`);
  rmSync(bangGoc.tmp, { recursive: true, force: true });
  rmSync(bangMoi.tmp, { recursive: true, force: true });
  process.exit(0);
}

await main();
