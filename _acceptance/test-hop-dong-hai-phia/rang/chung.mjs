// chung.mjs — phần dùng chung của các phép đo BT4. Chỉ đọc kho bản thu; không in tên nguồn thật (mọi chữ ra ngoài đi qua cheTen).
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Worker } from "node:worker_threads";

export const GOC = join(dirname(fileURLToPath(import.meta.url)), "../../..");
/** Bảng khuôn lúc trước vòng: đầu main mà các phép đo đối chứng so vào. */
export const TRUOC = "a37af9331";
export const git = (...a) => execFileSync("git", ["-C", GOC, ...a], { encoding: "utf8", maxBuffer: 1 << 28 });
/** Checkout chính của máy: nơi giữ kho bản thu và node_modules. */
export const CHINH = dirname(git("rev-parse", "--path-format=absolute", "--git-common-dir").trim());
export const KHO = process.env.ZK_SNAPSHOT_ROOT ?? join(CHINH, "collector/snapshots");
export const thoat = (ma, chu) => { console.log(chu); process.exit(ma); };

/** Mọi thư mục bản thu của kho: { duong, nguon, thuMuc }. Thư mục không có tệp mô tả đếm riêng (lượt đứt giữa chừng). */
export function lietKho(kho = KHO) {
  if (!existsSync(kho)) thoat(2, "phép đo này chỉ chạy ở máy thu: không thấy kho bản thu");
  const ban = [];
  let moCoi = 0;
  for (const tp of readdirSync(kho, { withFileTypes: true })) {
    if (!tp.isDirectory() || tp.name.startsWith(".")) continue;
    for (const t of readdirSync(join(kho, tp.name))) {
      const p = t.split("__");
      if (p.length < 3 || p[0] !== tp.name) continue;
      const duong = join(kho, tp.name, t);
      if (!existsSync(join(duong, "manifest.json"))) { moCoi++; continue; }
      ban.push({ duong, nguon: p[1], thuMuc: t });
    }
  }
  return { ban, moCoi };
}

/** Rút các tệp .mjs của collector/contract ở một commit ra thư mục tạm, để chạy bảng và lệnh kiểm cũ. */
export function rutContract(ref = TRUOC) {
  const ra = tam("bt4-contract-");
  for (const f of git("ls-tree", "--name-only", `${ref}:collector/contract`).split("\n").filter((x) => x.endsWith(".mjs"))) writeFileSync(join(ra, f), git("show", `${ref}:collector/contract/${f}`));
  return ra;
}

export const napTep = (p) => import(pathToFileURL(p).href);

/** Sổ tên của máy thu qua chính docBangTen của BT3. Không nối được thì dừng: phép đo không được chạy mù. */
export async function soTen() {
  const { docBangTen } = await napTep(join(GOC, "collector/contract/kiem.mjs"));
  const b = await docBangTen(KHO);
  if (!b || b.size === 0) thoat(2, "không đọc được sổ nguồn của DB máy thu");
  return b;
}

/** Chia việc cho `so` luồng, gọi `nhan(tin)` với mỗi tin; xong khi mọi luồng dừng. Luồng lỗi thì phép đo lỗi. */
export async function chiaLuong(tep, viec, data, nhan, so = 4) {
  const phan = Array.from({ length: so }, () => []);
  viec.forEach((v, i) => phan[i % so].push(v));
  await Promise.all(phan.map((ds) => new Promise((xong, hong) => {
    const w = new Worker(tep, { workerData: { ...data, ds }, resourceLimits: { maxOldGenerationSizeMb: 6144 } });
    w.on("message", nhan);
    w.on("error", hong);
    w.on("exit", (ma) => (ma === 0 ? xong() : hong(new Error(`luồng thoát ${ma}`))));
  })));
}

export const tenTep = basename;
/** Thư mục tạm của lượt đo, tự xoá khi tiến trình thoát. */
const cacTam = [];
process.on("exit", () => { for (const d of cacTam) rmSync(d, { recursive: true, force: true }); });
export const tam = (t) => { const d = mkdtempSync(join(tmpdir(), t)); cacTam.push(d); return d; };
