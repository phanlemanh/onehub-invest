#!/usr/bin/env node
// do-them-buoc-cuoi.mjs — BT35, bước phạm vi. Khai giả thêm một bước ở CUỐI mọi dạng của từng lịch rồi đếm lượt đang «Xong» bị đổi trạng thái, theo
// luật hôm nay và theo luật đề xuất ở §3 của bản thiết kế. Chỉ đọc nhật ký thật ở máy thu, không hỏi DB, không ghi tệp. Chạy từ gốc kho.
//   node _acceptance/them-buoc-cuoi-khong-hong-luot-cu/probes/do-them-buoc-cuoi.mjs
import { readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { docLog } from "../../../pipeline/so-luot-chay/doc.mjs";
import { ganLuot } from "../../../pipeline/so-luot-chay/gom.mjs";
import { MUC } from "../../../pipeline/so-luot-chay/job-theo-lich.mjs";
import { docLich, giaiTen, logCua, tenThat } from "../../../pipeline/so-luot-chay/lich.mjs";

const KHO = path.resolve(import.meta.dirname, "../../..");
const CHO_BUOC_MOI_MS = 100 * 60_000;
const MOI = "buoc-moi";
const bang = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

function cacLuot(dong, can) {
  return [...Map.groupBy(dong, (r) => r.runKey).entries()].map(([khoa, ds]) => ({
    khoa, day: ds.filter((r) => r.stepNo).map((r) => r.step), so: new Set(ds.flatMap((r) => r.stepNo ?? [])).size, can,
    hong: ds.some((r) => r.exitCode !== 0), ket: ds.at(-1).endsRun, cuoi: ds.at(-1).endedAt,
  }));
}
const trangThai = (l) => (l.hong ? "hong" : l.so >= l.can || l.ket ? "xong" : "do");

const cai = docLich(path.join(os.homedir(), "Library/LaunchAgents"));
const tong = { luot: 0, xong: 0, hongLuatNay: 0, hongLuatMoi: 0, lichThu: 0, lichHongLuotMoiNap: 0 };
for (const khai of MUC) {
  const ten = khai.ten ?? khai.schedule;
  let buf;
  try {
    buf = readFileSync(logCua(khai, cai, KHO));
  } catch {
    console.log(`${ten}: nhật ký vắng`);
    continue;
  }
  const { rows } = docLog(buf, tenThat(buf, khai.job) ?? khai.job);
  if (rows.length === 0) {
    console.log(`${ten}: chưa có dòng nào`);
    continue;
  }
  const thay = [...new Set(rows.map((r) => r.step))];
  const giai = (ds) => ds && giaiTen(ds, thay);
  const steps = giai(khai.steps);
  const ngan = (khai.shortForms ?? []).map(giai);
  const chung = { dauKet: khai.dauKet, cuoi: null, daCo: new Set() };
  const nay = ganLuot(rows, { ...chung, steps, oldSteps: giai(khai.oldSteps), shortForms: ngan });
  // Dạng ngắn nào hôm nay chạy tới bước cuối thì cũng chạy bước mới.
  const nganMoi = ngan.map((d) => (d.at(-1) === steps.at(-1) ? [...d, MOI] : d));
  const gia = { dauKet: khai.dauKet, steps: [...steps, MOI], oldSteps: steps, shortForms: nganMoi };
  const dangCu = [steps, ...nganMoi.filter((d) => d.includes(MOI)).map((d) => d.filter((s) => s !== MOI))];

  // 1. Nạp lại sổ từ đầu.
  const a = cacLuot(nay, steps.length);
  const b = cacLuot(ganLuot(rows, { ...chung, ...gia }), steps.length + 1);
  const c = b.map((l, i) => ({ ...l, ket: l.ket || (dangCu.some((d) => bang(d, l.day)) && (i < b.length - 1 || (l.cuoi && Date.now() - l.cuoi >= CHO_BUOC_MOI_MS))) }));
  const xong = a.map(trangThai).map((t, i) => (t === "xong" ? i : -1)).filter((i) => i >= 0);
  const hongNay = xong.filter((i) => trangThai(b[i]) !== "xong").length;
  const conLai = xong.filter((i) => trangThai(c[i]) !== "xong");
  const doiKhac = a.filter((l, i) => trangThai(l) !== "xong" && trangThai(c[i]) !== trangThai(l)).length;

  // 2. Sổ đã có mọi lượt trước; lượt «Xong» gần nhất nạp sau khi khai báo mới về.
  const dich = a[xong.at(-1)];
  const i = nay.findIndex((r) => r.runKey === dich.khoa);
  const truoc = a[xong.at(-1) - 1];
  const dongTruoc = truoc ? nay.filter((r) => r.runKey === truoc.khoa) : [];
  const cuoi = truoc ? { runKey: truoc.khoa, stepNo: Math.max(...dongTruoc.map((r) => r.stepNo ?? 0)), endedAt: truoc.cuoi, steps: dongTruoc.map((r) => r.step), ket: truoc.ket } : null;
  const sau = ganLuot(rows.slice(i), { ...gia, cuoi, daCo: new Set(a.slice(0, xong.at(-1)).map((l) => l.khoa)) });
  const dongDich = sau.filter((r) => r.runKey === sau[0].runKey);
  const moiNap = dongDich.at(-1).endsRun ? "xong" : "do";

  tong.luot += a.length;
  tong.xong += xong.length;
  tong.hongLuatNay += hongNay;
  tong.hongLuatMoi += conLai.length;
  tong.lichThu += 1;
  tong.lichHongLuotMoiNap += moiNap === "do" ? 1 : 0;
  console.log(`${ten}: ${a.length} lượt, ${xong.length} xong · nạp lại từ đầu, luật nay làm dở ${hongNay}, luật mới còn dở ${conLai.length}`
    + `${conLai.length ? ` (trong đó lượt mới nhất: ${conLai.includes(a.length - 1) ? 1 : 0})` : ""} · lượt dở hay hỏng đổi nhãn ${doiKhac} · lượt mới nạp theo luật nay: ${moiNap}`);
}
console.log(JSON.stringify(tong));
