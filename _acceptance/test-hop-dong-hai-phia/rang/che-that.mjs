// che-that.mjs — BT4 E12 · AC-8: bản thu có tệp mô tả hỏng thì lệnh kiểm và lệnh kiểm kho không in tên nguồn thật, kể cả S16 đời trước.
// Chép một bản thật của mỗi tên thư mục nguồn ra kho tạm, làm hỏng tệp mô tả, chạy hai lệnh. Chỉ in số. Chạy ở máy thu, khi giữ khoá.
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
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

const goc = tam("bt4-che-");
const kho = join(goc, "collector/snapshots");
symlinkSync(join(CHINH, "app"), join(goc, "app")); // docBangTen mượn pg từ app của gốc kho
for (const b of chon.values()) {
  const dich = join(kho, b.thuMuc.split("__")[0], b.thuMuc);
  mkdirSync(dich, { recursive: true });
  for (const f of readdirSync(b.duong)) if (statSync(join(b.duong, f)).isFile() && statSync(join(b.duong, f)).size < 5e6) cpSync(join(b.duong, f), join(dich, f));
  writeFileSync(join(dich, "manifest.json"), "{ hong");
}
const dem = (chu) => that.reduce((n, t) => n + (chu.toLowerCase().split(t.toLowerCase()).length - 1), 0);
function thu(contract) {
  const env = { ...process.env, ZK_SNAPSHOT_ROOT: kho };
  let lenh = 0, coDong = 0;
  for (const b of chon.values()) {
    const r = spawnSync(process.execPath, [join(contract, "kiem.mjs"), join(kho, b.thuMuc.split("__")[0], b.thuMuc)], { env, encoding: "utf8", cwd: goc });
    if (/KẾT QUẢ: HỎNG/.test(r.stdout)) coDong++;
    lenh += dem(r.stdout + r.stderr);
  }
  const r = spawnSync(process.execPath, ["--test", join(contract, "contract-kho.test.mjs")], { env, encoding: "utf8", cwd: goc, maxBuffer: 1 << 28 });
  return { lenh, coDong, kho: dem(r.stdout + r.stderr), khoCoDong: (r.stdout.match(/^\s*✖|^ℹ tests/gm) ?? []).length };
}
const cu = rutContract();
const m = thu(join(GOC, "collector/contract"));
const c = thu(cu);
rmSync(goc, { recursive: true, force: true });
rmSync(cu, { recursive: true, force: true });
console.log(`đã thử ${that.length} tên thật, ${chon.size - that.length} khoá hợp lệ; lệnh kiểm kết luận hỏng ở ${m.coDong}/${chon.size} bản`);
console.log(`nhánh: lệnh kiểm in ${m.lenh} chỗ, lệnh kiểm kho in ${m.kho} chỗ · hàm che ở ${TRUOC}: ${c.lenh} và ${c.kho} chỗ`);
if (m.coDong !== chon.size || m.khoCoDong === 0) thoat(2, "lệnh không chạy tới chỗ in: phép đo mù");
if (c.lenh + c.kho === 0) thoat(2, "hàm che cũ không lộ chỗ nào: đối chứng mất nghĩa");
if (m.lenh + m.kho > 0) thoat(1, "ĐỎ: còn chỗ in tên thật");
console.log("XANH: 0 chỗ in tên thật");
