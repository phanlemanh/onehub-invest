#!/usr/bin/env node
// dien-tich-suy-ra.mjs — GC2: lệnh tay cho phát biểu diện tích suy ra dạng dải (pipeline/lib/dien-tich-suy-ra.mjs).
//   node pipeline/scripts/dien-tich-suy-ra.mjs                     # chạy khô: in số sẽ chèn, rút, theo mức
//   node pipeline/scripts/dien-tich-suy-ra.mjs --write             # ghi (một giao dịch)
//   node pipeline/scripts/dien-tich-suy-ra.mjs --thu-nguoc         # thử ngược, chỉ đọc; thoát 1 khi dưới ngưỡng
//   node pipeline/scripts/dien-tich-suy-ra.mjs --doi-chieu-danh-muc [--write]   # thẻ /ops khi danh mục lệch dải
//   node pipeline/scripts/dien-tich-suy-ra.mjs --kiem-phat         # chỉ đọc; thoát 1 khi có ô đang phát dải mà thử ngược dưới ngưỡng
//   --khong-chan (đi cùng --write)                                 # CHỈ cho chiều đỏ của E6 trên bản chép: ghi không chặn ô
//   node pipeline/scripts/dien-tich-suy-ra.mjs --dem-man [--bo-dai] # HT64: đếm tin thuê S03 trên danh sách công khai; --bo-dai chỉ cho chiều đỏ
// DB: DATABASE_URL (mặc định máy thu :5433). Không in giá trị nào ngoài số đếm, khoá toà và số m².
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { chuChan, demMan, doiChieuDanhMuc, ghiDai, kiemPhat, NGUONG, thuNguoc } from "../lib/dien-tich-suy-ra.mjs";

const TEN = "dien-tich-suy-ra";

export async function chay(client, argv, { out = console.log } = {}) {
  const write = argv.includes("--write");
  if (argv.includes("--thu-nguoc")) {
    const r = await thuNguoc(client);
    out(`${TEN} thử ngược (dải p10–p90, ≥ 5 mẫu; ngưỡng ${NGUONG.trung * 100} % theo loại và mức ≥ ${NGUONG.toiThieuMuc} tin):`);
    for (const b of r.bang) out(`  ${b.kind} · ${b.muc}: ${b.trung}/${b.n_thu} trúng (${b.n_thu ? ((100 * b.trung) / b.n_thu).toFixed(1) : "—"} %), rộng trung vị ${b.rong_tv} m²`);
    out(r.ma ? `${TEN}: dưới ngưỡng — ${r.duoi.join("; ")}` : `${TEN}: đạt ngưỡng`);
    return r.ma;
  }
  if (argv.includes("--dem-man")) {
    const r = await demMan(client, { boDai: argv.includes("--bo-dai") });
    out(`${TEN}: thuê dài hạn S03 trên danh sách công khai: có số ${r.coSo} · có dải ${r.coDai} · tổng ${r.coSo + r.coDai}${argv.includes("--bo-dai") ? " (bỏ vế dải)" : ""}`);
    return 0;
  }
  if (argv.includes("--kiem-phat")) {
    const r = await kiemPhat(client);
    out(`${TEN} kiểm ô đang phát: ${chuChan(r.chan)}`);
    for (const p of r.phat) out(`  phát ${p.o}: ${p.n} tin`);
    out(r.ma ? `${TEN}: ô đang phát mà dưới ngưỡng — ${r.xau.map((x) => `${x.o} (${x.n} tin)`).join("; ")}` : `${TEN}: mọi ô đang phát đạt ngưỡng`);
    return r.ma;
  }
  if (argv.includes("--doi-chieu-danh-muc")) {
    const r = await doiChieuDanhMuc(client, { write });
    out(`${TEN} đối chiếu danh mục: ${r.nhom_lech} nhóm toà × PN lệch dải${write ? `, thẻ mới ${r.the_moi}` : " (khô, không ghi thẻ)"}`);
    return 0;
  }
  const r = await ghiDai(client, { write, khongChan: argv.includes("--khong-chan") });
  out(`${TEN}: ${chuChan(r.chan)}`);
  const ly = Object.entries(r.rut_theo_ly_do).map(([k, n]) => `${k} ${n}`).join(", ") || "0";
  out(`${TEN}${write ? "" : " (khô)"}: chèn ${r.chen}, rút ${r.rut} (${ly}); dải sống theo mức: trục ${r.theo_muc.truc}, toà ${r.theo_muc.toa}, phân khu ${r.theo_muc.phan_khu}`);
  return 0;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  await c.connect();
  try {
    process.exitCode = await chay(c, process.argv.slice(2));
  } catch (e) {
    console.error(`${TEN}: lỗi ${e.message}`);
    process.exitCode = 1;
  } finally {
    await c.end();
  }
}
