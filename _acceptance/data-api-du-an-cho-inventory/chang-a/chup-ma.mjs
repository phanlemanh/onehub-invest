#!/usr/bin/env node
// PB41 chặng A: ngay sau khi vnre.io dựng lại, chụp mọi mã dự án API đang trả. Mã đã giao ra phải tra được mãi, nên tệp này là đầu
// vào `--them-ma` của bước làm tươi sổ (chặng B1).
//
//   VNRE_KHOA_DO=<khoá thật> node chup-ma.mjs [--base https://vnre.io] [--dich 706] [--ra <tệp>]
//
// Tốn khoảng 10 lượt gọi của khoá. Khoá chỉ đọc từ biến, không in. Có thêm MA_NGUON_THU (một mã nguồn có thật) thì kiểm luôn khoá
// danh bạ: API phải từ chối 400 SOURCE_CODE_NOT_ACCEPTED; trả 200 nghĩa là khoá dán vào Vercel khác khoá của máy thu. Mã ấy không in.
// Thoát: 0 đạt · 1 có ô không đạt (tệp vẫn ghi khi đọc trọn được) · 2 gọi sai.
import { mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

const a = process.argv.slice(2);
const lay = (k, md) => (a.includes(k) ? a[a.indexOf(k) + 1] : md);
const base = lay("--base", "https://vnre.io").replace(/\/+$/, "");
const dich = Number(lay("--dich", "706"));
const luc = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
const ra = lay("--ra", path.join(homedir(), ".local/share/onehub/pb41", `ma-da-giao-${luc}.json`));
const khoa = process.env.VNRE_KHOA_DO;
if (!khoa || !Number.isInteger(dich) || dich < 1) {
  console.error("chup-ma: cần VNRE_KHOA_DO, và --dich là số nguyên dương");
  process.exit(2);
}
let loi = 0;
const o = (dat, chu) => { console.log(`${dat ? "ĐẠT" : "KHÔNG ĐẠT"} ${chu}`); if (!dat) loi = 1; };
const goi = async (duong) => {
  try {
    const r = await fetch(`${base}${duong}`, { headers: { Authorization: `Bearer ${khoa}` }, signal: AbortSignal.timeout(20_000) });
    return { ma: r.status, than: await r.json().catch(() => null) };
  } catch (e) {
    return { ma: 0, than: { error: { code: e?.cause?.code ?? e?.name } } };
  }
};

const ma = [];
let tong = null;
let tron = true;
for (let offset = 0; tong === null || offset < tong; offset += 100) {
  const r = await goi(`/v1/projects?limit=100&offset=${offset}`);
  if (r.ma !== 200 || !Array.isArray(r.than?.data) || !Number.isInteger(r.than?.meta?.total)) {
    o(false, `/v1/projects offset ${offset}: ${r.ma} ${r.than?.error?.code ?? ""}`);
    tron = false;
    break;
  }
  tong = r.than.meta.total;
  ma.push(...r.than.data.map((d) => d.projectId));
}
if (tron) {
  const rieng = [...new Set(ma)].sort((x, y) => x - y);
  o(rieng.length === tong && ma.length === tong, `đọc trọn: ${rieng.length} mã khác nhau / tổng ${tong}`);
  o(Math.abs(tong - dich) <= Math.ceil(dich * 0.01), `số dự án ${tong}, đích ${dich} (±1%)`);
  if (rieng.length) {
    mkdirSync(path.dirname(ra), { recursive: true });
    writeFileSync(ra, `${JSON.stringify(rieng)}\n`, { flag: "wx" });
    console.log(`đã ghi ${rieng.length} mã: ${ra}`);
  }
}
if (process.env.MA_NGUON_THU) {
  const r = await goi(`/v1/projects?q=${encodeURIComponent(process.env.MA_NGUON_THU)}`);
  o(r.ma === 400 && r.than?.error?.code === "SOURCE_CODE_NOT_ACCEPTED", `khoá danh bạ khớp máy thu: ${r.ma} ${r.than?.error?.code ?? ""}`);
} else console.log("BỎ QUA khoá danh bạ khớp máy thu: chưa đặt MA_NGUON_THU");
process.exit(loi);
