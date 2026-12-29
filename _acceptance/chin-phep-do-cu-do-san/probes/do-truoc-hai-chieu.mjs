#!/usr/bin/env node
// do-truoc-hai-chieu.mjs — E13 (AC-7) của HT99: phép 11 xanh trên cây đang đứng, và đỏ đúng chỗ khi mã cũ bị thay bằng mã mới hay khi mã
// hôm nay làm hỏng một ca. Biên dịch trong thư mục tạm, không DB, không mạng.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chay, cuoi, khoTam, ROOT, songSong } from "./lib/kho-tam.mjs";

const P = "_acceptance/s01-luat-tuan-ghim-danh-sach/probes/do-truoc.mjs";
const TEP = readFileSync(join(ROOT, "_acceptance/s01-luat-tuan-ghim-danh-sach/probes/cay-tam.mjs"), "utf8").match(/GIOI_HAN = "([^"]+)"/)[1];
let hong = 0;
const kiem = (dk, dong, out = "") => { console.log(`${dk ? "đạt" : "HỎNG"} ${dong}`); if (!dk) { hong++; if (out) console.log(cuoi(out, 1500)); } };
const kho = khoTam("ht99-do-truoc-");
try {
  const t = join(kho.dir, TEP), s = readFileSync(t, "utf8");
  const mo = /(export (?:async )?function pickDiscoveryDir\([\s\S]*?\)[^{;]*\{\n)/;
  if (!mo.test(s)) throw new Error("không thấy hàm pickDiscoveryDir để phá");
  writeFileSync(t, s.replace(mo, '$1  if (Date.now() > 0) throw new Error("HT99 pha");\n'));
  const cu = "đạt: mã cũ: đúng 10 ca đỏ", giu = "đạt: mã cũ: đúng 4 ca xanh", moi = "đạt: mã mới: 14/14 xanh";
  const [that, thay, pha] = await songSong([() => chay("node", [P], { cwd: ROOT }), () => chay("node", [P], { cwd: ROOT, env: { DO_TRUOC_MA_CU: "ef37bcc6a" } }),
    () => chay("node", [P], { cwd: kho.dir })], 3);
  kiem(that.ma === 0 && [cu, giu, moi].every((x) => that.out.includes(x)) && /DO-TRUOC OK\s*$/.test(that.out), `cây đang đứng · thoát ${that.ma} · 10 đỏ, 4 xanh, 14/14`, that.out);
  kiem(thay.ma === 1 && /ĐỎ: mã cũ: đúng 10 ca đỏ.*— 0 ca đỏ/.test(thay.out) && thay.out.includes(moi), `đưa mã mới vào chỗ mã cũ · thoát ${thay.ma} · 0 ca đỏ`, thay.out);
  kiem(pha.ma === 1 && /ĐỎ: mã mới: 14\/14 xanh/.test(pha.out) && pha.out.includes(cu) && !/0 xanh, 0 đỏ/.test(pha.out), `phá pickDiscoveryDir của cây hôm nay · thoát ${pha.ma} · dòng «mã mới» đỏ, mã cũ vẫn đúng`, pha.out);
  kiem(![that, thay, pha].some((r) => r.out.includes("KHONG BIEN DICH")), "mã cũ biên dịch được ở cả ba lượt");
} finally { kho.xoa(); }
console.log(hong ? `DO TRUOC HAI CHIEU HONG (${hong})` : "DO TRUOC HAI CHIEU OK");
process.exit(hong ? 1 : 0);
