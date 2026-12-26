// che-that.mjs — BT4 E12 · AC-8: bản thu có tệp mô tả hỏng thì lệnh kiểm và lệnh kiểm kho không in tên nguồn thật, kể cả S16 đời trước.
// Chép một bản thật của mỗi tên thư mục nguồn ra kho tạm riêng, làm hỏng tệp mô tả theo hai kiểu, chạy hai lệnh. Chỉ in số. Chạy ở máy thu, khi giữ khoá.
import { spawn } from "node:child_process";
import { chmodSync, cpSync, mkdirSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { CHINH, GOC, lietKho, napTep, rutContract, soTen, tam, thoat, TRUOC } from "./chung.mjs";

const TOI_THIEU = 9;
await soTen();
const { HOP_DONG } = await napTep(join(GOC, "collector/contract/hop-dong.mjs"));
const { ban } = lietKho();
// Bản nhẹ nhất của mỗi tên: chỉ cần tên thư mục và tệp mô tả hỏng.
const chon = new Map();
for (const b of ban) {
  const n = readdirSync(b.duong).length;
  if (!chon.has(b.nguon) || n < chon.get(b.nguon).n) chon.set(b.nguon, { ...b, n });
}
// Khoá hợp lệ của bảng không phải tên thật: chúng phải vẫn hiện.
const that = [...chon.keys()].filter((t) => !(t in HOP_DONG.nguon) && !(t in HOP_DONG.khongThu));
if (that.length < TOI_THIEU) thoat(2, `chỉ ${that.length} tên thật để thử, cần từ ${TOI_THIEU}`);

// Mỗi nguồn một kho tạm: lệnh kiểm kho dừng ở bản hỏng đầu tiên, gộp chung thì các nguồn sau không tới chỗ in.
// Hai kiểu hỏng: chữ không phải JSON, và tệp không có quyền đọc (lỗi của hệ thống mang cả đường dẫn, tức mang tên thư mục).
const goc = tam("bt4-che-");
const HONG = { "không phải JSON": (t) => writeFileSync(t, "{ hong"), "không đọc được": (t) => { writeFileSync(t, "{}"); chmodSync(t, 0); } };
const viec = [];
for (const b of chon.values()) for (const [kieu, lam] of Object.entries(HONG)) {
  const nha = join(goc, String(viec.length)), kho = join(nha, "collector/snapshots");
  const dich = join(kho, b.thuMuc.split("__")[0], b.thuMuc);
  mkdirSync(dich, { recursive: true });
  symlinkSync(join(CHINH, "app"), join(nha, "app")); // docBangTen mượn pg từ app của gốc kho
  for (const f of readdirSync(b.duong)) if (f !== "manifest.json" && statSync(join(b.duong, f)).isFile() && statSync(join(b.duong, f)).size < 5e6) cpSync(join(b.duong, f), join(dich, f));
  lam(join(dich, "manifest.json"));
  viec.push({ nguon: b.nguon, kieu, nha, kho, dich });
}
const dem = (chu) => that.reduce((n, t) => n + (chu.toLowerCase().split(t.toLowerCase()).length - 1), 0);
const chay = (doi, v) => new Promise((xong) => {
  const p = spawn(process.execPath, doi, { cwd: v.nha, env: { ...process.env, ZK_SNAPSHOT_ROOT: v.kho }, stdio: ["ignore", "pipe", "pipe"] });
  let chu = "";
  p.stdout.on("data", (d) => { chu += d; });
  p.stderr.on("data", (d) => { chu += d; });
  p.on("close", () => xong(chu));
});
async function thu(contract) {
  const ra = { lenh: 0, kho: 0, coDong: 0, khoDo: 0, loNguon: new Set() };
  const cho = [...viec];
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (cho.length) {
      const v = cho.shift();
      const a = await chay([join(contract, "kiem.mjs"), v.dich], v), b = await chay(["--test", join(contract, "contract-kho.test.mjs")], v);
      if (/KẾT QUẢ: HỎNG/.test(a)) ra.coDong++;
      if (/^ℹ fail [1-9]/m.test(b)) ra.khoDo++;
      ra.lenh += dem(a);
      ra.kho += dem(b);
      if (dem(a) + dem(b) > 0) ra.loNguon.add(v.nguon);
    }
  }));
  return ra;
}
const cu = rutContract();
const m = await thu(join(GOC, "collector/contract"));
const c = await thu(cu);
rmSync(goc, { recursive: true, force: true });
rmSync(cu, { recursive: true, force: true });
console.log(`đã thử ${that.length} tên thật, ${chon.size - that.length} khoá hợp lệ, mỗi tên ${Object.keys(HONG).length} kiểu hỏng; lệnh kiểm kết luận hỏng ở ${m.coDong}/${viec.length} bản, lệnh kiểm kho đỏ ở ${m.khoDo}/${viec.length} kho`);
console.log(`nhánh: lệnh kiểm in ${m.lenh} chỗ, lệnh kiểm kho in ${m.kho} chỗ · hàm che ở ${TRUOC}: ${c.lenh} và ${c.kho} chỗ, ở ${c.loNguon.size} tên`);
if (m.coDong !== viec.length || m.khoDo === 0) thoat(2, "lệnh không chạy tới chỗ in: phép đo mù");
if (c.lenh + c.kho === 0) thoat(2, "hàm che cũ không lộ chỗ nào: đối chứng mất nghĩa");
if (m.lenh + m.kho > 0) thoat(1, "ĐỎ: còn chỗ in tên thật");
console.log("XANH: 0 chỗ in tên thật");
