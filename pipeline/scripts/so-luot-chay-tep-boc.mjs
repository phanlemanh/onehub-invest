// so-luot-chay-tep-boc.mjs — BT6 so-luot-chay-moi-job: phần dùng chung của hai bộ thử. Đọc tệp bọc và tệp lịch CÓ THẬT trong kho để rút dãy bước,
// tên tác vụ, nhãn lịch lúc chạy, nên bộ thử không viết tên nguồn ra chữ.
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { MUC } from "../so-luot-chay/job-theo-lich.mjs";
import { khopTen } from "../so-luot-chay/lich.mjs";

export const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

// `buoc` là hàm riêng của tệp bọc S03 và cũng là chữ thường trong câu in ra, nên chỉ nhận khi đứng ở đầu lệnh.
const GOI = String.raw`(?:\b(?:job_run|job_step|job_step_ghi)|(?<=(?:^|[;&{]|then|else|do)[ \t]*)buoc)[ \t]+`;

/**
 * Tệp bọc ghi dòng vào sổ đệm (khai `TAC_VU=`, gọi `buoc_ghi <bước>` và `buoc <bước> <lệnh>`; ZC36) viết lại thành lời gọi có tên tác vụ. Bỏ thân
 * hai hàm ấy và `thoat_som`: nhánh thoát sớm chỉ gọi lại bước đã có trong dãy. Một bước ghi ở hai nhánh liền nhau tính một lần.
 */
function moSoDem(ma) {
  const tacVu = /^TAC_VU=([\w-]+)/m.exec(ma)?.[1];
  if (!tacVu || !/^buoc_ghi\(\)/m.test(ma)) return ma;
  let truoc = null;
  return ma
    .replace(/^(?:buoc_ghi|buoc|thoat_som)\(\) \{[^\n]*\n[\s\S]*?^\}$/gm, "")
    .replace(/(?<=^|[\s;&{])(?:buoc_ghi|buoc)[ \t]+([a-z][\w-]*)[ \t]+/gm, (_, buoc) => {
      const lap = buoc === truoc;
      truoc = buoc;
      return lap ? "" : `job_step_ghi ${tacVu} ${buoc} `;
    });
}

/**
 * Mọi lời gọi ghi dòng JOB STEP của một tệp bọc, theo thứ tự trong tệp: [tác vụ, bước]. Trong thân hàm, lời gọi truyền tên qua biến là hàm
 * trung gian nên bỏ; ngoài thân hàm thì giữ, để tên lạ lộ ra ở phép so. Tên viết trong nháy kép (tệp bọc của ZC37) là chính tên ấy.
 */
const boNhay = (t) => t.replace(/^"([\w-]+)"$/, "$1");
export function bocBuoc(chu) {
  const ma = moSoDem(chu.replace(/(^|\s)#.*$/gm, "$1"));
  const quaBien = new RegExp(`${GOI}"?\\$\\S*`, "gm");
  const sach = ma.replace(/^\w+\(\) \{.*\}$/gm, (h) => h.replace(quaBien, "")).replace(/^\w+\(\) \{\n[\s\S]*?^\}$/gm, (h) => h.replace(quaBien, ""));
  return [...sach.matchAll(new RegExp(`${GOI}(["$]?[\\w$-]\\S*)[ \\t]+(\\S+)`, "gm"))].map((m) => [boNhay(m[1]), boNhay(m[2])]);
}

/** Phần của tệp bọc mà lượt 15 phút chạy: tới dòng thoát của lượt nhanh. */
export function phanLuotNhanh(chu) {
  const dau = chu.indexOf("lượt nhanh: bỏ đọc gộp");
  const cuoi = chu.indexOf("\nfi", dau);
  if (dau === -1 || cuoi === -1) throw new Error("không thấy chỗ lượt nhanh dừng trong tệp bọc");
  return chu.slice(0, cuoi);
}

/** Phần của scripts/sao-luu-ssd.sh mà một lịch chạy: đúng nhánh `case` của lệnh ấy, tới dòng mở nhánh kế. */
export function phanLenhSaoLuu(chu, lenh) {
  const nhanh = [...chu.matchAll(/^  ([a-z-]+|\*)\)/gm)], i = nhanh.findIndex((m) => m[1] === lenh);
  if (i === -1 || i === nhanh.length - 1) throw new Error(`không thấy nhánh «${lenh}» trong tệp bọc sao lưu`);
  return chu.slice(nhanh[i].index, nhanh[i + 1].index);
}

const tepSh = ["scripts", "scripts/s08-danh-muc", "pipeline", "pipeline/scripts", "pipeline/so-luot-chay"].flatMap((d) => readdirSync(path.join(GOC, d)).filter((f) => f.endsWith(".sh")).map((f) => `${d}/${f}`));
const TEP_BOC = tepSh.map((tep) => ({ tep, chu: readFileSync(path.join(GOC, tep), "utf8") })).map((t) => ({ ...t, goi: bocBuoc(t.chu) }));

/** Tệp bọc của một mục: đúng một tệp trong kho gọi tác vụ ấy. */
export function tepBocCua(muc) {
  const thay = TEP_BOC.filter((t) => t.goi.some(([job]) => khopTen(job, muc.job)));
  if (thay.length !== 1) throw new Error(`${muc.ten ?? muc.schedule}: đợi một tệp bọc, thấy ${thay.length}`);
  return thay[0];
}

const chuThat = [...new Set(TEP_BOC.flatMap((t) => t.goi.flat()))];
const nhanThat = (function tim(d) {
  return readdirSync(d, { withFileTypes: true }).flatMap((e) => {
    if (e.name === "node_modules" || e.name.startsWith(".")) return [];
    if (e.isDirectory()) return tim(path.join(d, e.name));
    return e.name.endsWith(".plist") ? [/<key>Label<\/key>\s*<string>([^<]*)/.exec(readFileSync(path.join(d, e.name), "utf8"))?.[1]] : [];
  });
})(path.join(GOC)).filter(Boolean);
const giai = (khai, trong) => {
  const chu = trong.find((x) => khopTen(x, khai));
  if (!chu) throw new Error(`không rút được tên thật cho ${khai.slice(0, 16)}…`);
  return chu;
};

/** Lịch có tệp .plist chỉ ở máy thu: nhãn chép từ ~/Library/LaunchAgents ngày 26/12 và 29/12. Mọi nhãn khác phải có tệp lịch trong kho. */
const NHAN_NGOAI_KHO = [
  "com.oneinvest.thu-so-s06", "com.oneinvest.s09-danh-ba", "com.oneinvest.s10-bang-hang",
  "com.oneinvest.do-chi-tieu-thu", "com.oneinvest.sao-luu-ssd", "com.oneinvest.sao-luu-ssd-kiem", "com.oneinvest.sao-luu-ssd-kiem-db",
];

/** Mọi mục với tên thật, rút lúc chạy: `job`, `steps`, `oldSteps`, `shortForms`, `label` đều là chữ có trong log và tệp lịch. */
export const MUC_THAT = MUC.map((m) => {
  const buoc = (ds) => ds && ds.map((b) => giai(b, chuThat));
  return {
    ...m, khai: m, ten: m.ten ?? m.schedule, job: giai(m.job, chuThat), steps: buoc(m.steps), oldSteps: buoc(m.oldSteps),
    shortForms: m.shortForms?.map(buoc), label: giai(m.label, [...nhanThat, ...NHAN_NGOAI_KHO]),
  };
});

/** Tệp lịch XML tối thiểu, đủ hai khoá bộ nạp đọc. */
export const chuPlist = (label, log) => `<?xml version="1.0" encoding="UTF-8"?>\n<plist version="1.0"><dict>
  <key>Label</key>\n  <string>${label}</string>\n  <key>StandardOutPath</key>\n  <string>${log}</string>\n</dict></plist>\n`;
